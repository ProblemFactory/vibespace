#!/usr/bin/env node
// THE REMOVERS ON THE RESTORE's OWN FACT (主开发 r10903 (2) / r10918, lane hub-loop-stalls; src/server/boot-restore.js roadOf / openRoads /
// onRoadClosed / whenRoadsKnown). A remover that reads the live set judges a conversation only once THAT conversation's own road into the
// live set is closed: a survivor of this hub at the restore's last batch and its own late registration; a paired machine's conversation
// at its machine's own answer at the re-adoption. Not known (the probe pass still held, the restore not reached): every road open.
//   ① BEFORE THE RESTORE's LAST BATCH (主开发 r11153 F7: said as what it proves): the roads read «not known» because the restore has not
//      run — the probe pass in flight then (its fuser answers after a second) changes nothing the asserts read. The per-session pool
//      links' sweep (src/accounts.js sweepSessionPoolLinks) and the window leases' boot drop (src/server/window-targets-engine.js),
//      asked on the roads, remove nothing. RED the same calls with no road: every link unlinked, every lease dropped — the live set is
//      empty then (a contrast inside this tip; the release ran its sweep after the restore's first batch — ② is the release's red).
//   ② A PAIRED MACHINE's CONVERSATION BEFORE ITS RE-ADOPTION (its record `<sock>.json.orphan`, its machine not asked yet): once the
//      restore ran, the local survivors' roads are closed, its road stays open («machine») and its browser key is among the open ones
//      — its link and its lease kept, while a conversation that is gone (no socket, no record) is judged and removed. RED this tip's
//      calls: its link unlinked and its lease dropped too.
//   (the late road — a survivor listed under its socket's name — is held in test-restore-reads ③; the try recovery in
//    test-pool-mark-proof-roads, the restart cell's roads — 主开发 r11343)
//   ③ THE CENSUS (r10918 (4), r11153 F6 / F7): every timer server.js arms and every step of the listen that reads the live set and can
//      remove, end, unlink or drop is a row — on the roads' fact, or named with why it cannot be reached; a timer line of server.js with
//      no row is red, and so is a row whose pin is gone; every read of the live set in the removers' files (server.js, src/server/*,
//      src/ws-*, src/accounts.js) is counted by a search and named per file — a new one (a planted remover) is red.
//   (主开发 r11153 — the follow: A ROAD IS OPEN ONLY WHILE SOMETHING OF THIS HUB CAN STILL BRING THE CONVERSATION BACK, AND «NOT JUDGED YET»
//    IS NEVER «NOT JUDGED FOR GOOD»)
//   ④ «NOT KNOWN» IS ONE FACT, BOUNDED (F4, F7): the restore, a later batch (34 survivors, the 34th refused) and the listing (EIO) that
//      throw — each «not known», REDs without each catch / with a failed listing read as «none»; the listing HELD past its bound (300 ms
//      placed) — «not known», RED the unbounded listing; the start's finish throwing after the listing began, then the listing landing —
//      the roads stay «not known», RED without the latch.
//   ⑥ THE KEEPER (F7, F6): its wiring's live keys carry the open roads' keys (RED the release's); the kept browsers' sweep on the same
//      fact, throwing while not known (RED this tip's); the keeper's reconcile keeps a lease nobody carries while the holders are not
//      known (RED without its rule).
//   ⑦ THE AGED FILES (server.js's own isActive), THE AGENT BROWSERS' END, THE WINDOW ATTACH, THE LAYOUT's SHRINK (F7, F6): each keeps
//      what belongs to a conversation whose road is open; each RED without the road.
//   (⑤ THE RE-ADOPTION's CLOSES and ⑧ THE SMALL FOLLOW's LEGS stand in test-live-set-readopt; the rig of both: scripts/live-roads-world.mjs)
// Run: node scripts/test-live-set-roads.mjs
import './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { require, REPO, DIR, BR, WTE, within, editAnchor, quietly, ORPHAN, GONE, sceneOf, linksOf, mkRec, leasesOf, bootOf, M, brCopy, withPath, roadsScene, restoreOf, holdReaddir } from './live-roads-world.mjs';
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError('ok(cond, name): the condition is not a boolean — the arguments are swapped'); if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n      ' + JSON.stringify(extra).slice(0, 1500) : '')); } return c; };

try {
  console.log('① BEFORE THE RESTORE\'s LAST BATCH: the roads not known (the restore has not run; the probe pass in flight changes nothing read) — nothing removed; RED the same calls with no road');
  const sc = sceneOf('held');
  const p0 = process.env.PATH; process.env.PATH = sc.bin + ':' + p0;
  let probe = null;
  try { probe = quietly(() => sc.api.probeSockets()); } finally { /* PATH restored after the pass below */ }
  // the clocks fire while the pass is held: each remover, as its own timer would call it now
  const heldRoads = { road: sc.api.roadOf(sc.ids[0]), done: sc.api.openRoads().done }, heldAny = BR.mayRunYet('conv-anyone');
  const linksCure = linksOf(path.join(sc.d, 'cure'), sc.all), linksRed = linksOf(path.join(sc.d, 'red'), sc.all);
  const nCure = linksCure.am.sweepSessionPoolLinks(new Set(sc.active.keys()), { open: (k) => !!sc.api.roadOf(k) }), nRed = linksRed.am.sweepSessionPoolLinks(new Set(sc.active.keys()));
  const holders = [sc.ids[0], ORPHAN.id, GONE];
  const wCure = bootOf(leasesOf(path.join(sc.d, 'wc'), holders), sc.active, (id) => sc.api.roadOf(id)), wRed = bootOf(leasesOf(path.join(sc.d, 'wr'), holders), sc.active, null);
  const held = { live: sc.active.size, ...heldRoads };
  sc.go(); await probe; process.env.PATH = p0;
  ok(held.live === 0 && held.road === 'restore' && held.done === false, `while the pass is held the live set is empty and the roads are NOT KNOWN (a survivor's road «${held.road}»)`, held);
  ok(heldAny === true, '…and any conversation may run still, asked by the id its agent gave it (row B-0b2c: a judge of a stopped one asks that first)', { heldAny });
  ok(nCure === 0 && linksCure.left().length === 4, `the pool links' sweep on the roads removes NOTHING while they are not known (${linksCure.left().length} of 4 links kept)`, { nCure, left: linksCure.left() });
  ok(wCure.dropped === 0 && wCure.kept === 3, `the window leases' boot on the roads drops NOTHING while they are not known (${wCure.kept} of 3 kept)`, wCure);
  ok(nRed === 4 && wRed.dropped === 3, `RED (this tip's calls, no road): the sweep unlinks all ${nRed} links and the boot drops all ${wRed.dropped} leases — survivors' included, the pass still held`, { nRed, wRed });

  console.log('② A PAIRED MACHINE\'s CONVERSATION BEFORE ITS RE-ADOPTION: its road open, its link and lease kept; a gone one judged');
  await quietly(async () => { process.env.PATH = sc.bin + ':' + p0; try { sc.api.restoreSessions(); } finally { process.env.PATH = p0; } });
  const known = await within(sc.api.whenRoadsKnown(), 5000);
  const roads = { known: known && known.done, local: sc.ids.map((id) => sc.api.roadOf(id)), orphan: sc.api.roadOf(ORPHAN.id), gone: sc.api.roadOf(GONE), keys: [...sc.api.openRoads().keys], pays: [...sc.api.openRoads().accounts], live: [...sc.active.keys()].sort() };
  ok(roads.known === true && roads.local.every((r) => r === null) && roads.orphan === 'machine' && roads.gone === null && roads.keys.includes(ORPHAN.key) && roads.pays.join() === ORPHAN.pays && sc.ids.every((id) => sc.active.has(id)),
    `once the restore's last batch ran: the survivors live, their roads closed; the paired machine's conversation's road OPEN («${roads.orphan}» — its machine not asked yet), its browser key and the account it was started on open; the gone one's closed`, roads);
  const L2 = linksOf(path.join(sc.d, 'cure2'), sc.all), L2r = linksOf(path.join(sc.d, 'red2'), sc.all);
  const n2 = L2.am.sweepSessionPoolLinks(new Set(sc.active.keys()), { open: (k) => !!sc.api.roadOf(k) }), n2r = L2r.am.sweepSessionPoolLinks(new Set(sc.active.keys()));
  ok(n2 === 1 && L2.left().includes(ORPHAN.id) && !L2.left().includes(GONE) && sc.ids.every((id) => L2.left().includes(id)), `the pool links' sweep on the roads: the gone one's link unlinked (${n2}), the paired machine's conversation's kept with the survivors'`, L2.left());
  const w2 = bootOf(leasesOf(path.join(sc.d, 'wc2'), holders), sc.active, (id) => sc.api.roadOf(id)), w2r = bootOf(leasesOf(path.join(sc.d, 'wr2'), holders), sc.active, null);
  ok(w2.dropped === 1 && w2.kept === 2, `the window leases' boot on the roads: the gone holder's lease dropped (${w2.dropped}), the survivor's and the paired machine's kept (${w2.kept})`, w2);
  ok(n2r === 2 && !L2r.left().includes(ORPHAN.id) && w2r.dropped === 2, `RED (this tip's calls): the paired machine's conversation's link unlinked and its lease dropped too — judged before its machine answered`, { n2r, left: L2r.left(), w2r });


  console.log('④ «NOT KNOWN» IS ONE FACT, BOUNDED (r11153 F4, F7): a restore, a later batch or the listing that throws; a listing past its bound; a listing that lands after «not known»');
  {
    // a registration that throws: the live set's own map refuses the survivor registered past `limit` (a planted throw, never a load) —
    // which survivor that is follows the restore's own order (the sockets' folder), so the refusal is placed by the count
    class Refusing extends Map { constructor(limit) { super(); this.limit = limit; } set(k, v) { if (!this.has(k) && this.size >= this.limit) throw new Error(`planted: the registration of ${k} throws (past ${this.limit})`); return super.set(k, v); } }
    const throwScene = async (BRm, tag, survivors, limit) => {
      const sc = roadsScene(tag, { BRm, survivors, active: new Refusing(limit) });
      const heard = []; const onU = (e) => { if (e && /^planted:/.test(e.message)) heard.push(e.message); else throw e; };
      process.on('uncaughtException', onU);
      let syncThrew = false;
      try { await restoreOf(sc).catch((e) => { syncThrew = true; heard.push(e.message); }); return { known: await within(sc.api.whenRoadsKnown(), 400), heard: heard.length, syncThrew, road: sc.api.roadOf(sc.ids[0]) }; }
      finally { process.removeListener('uncaughtException', onU); }
    };
    const a = await throwScene(BR, 'throw-restore', 2, 1), aR = await throwScene(brCopy('no-restore-catch', [["  try { return restoreSessionsBody(); } catch (e) { roadsNotKnown(`the restore threw: ${(e && e.message) || e}`); throw e; }", '  return restoreSessionsBody();']]), 'throw-restore-red', 2, 1);
    ok(a.known !== 'late' && a.known.done === false && /the restore threw/.test(a.known.why) && a.road === 'restore', `the restore throws: the roads «not known» (${a.known && a.known.why}) — every road open («${a.road}»)`, a);
    ok(aR.known === 'late', 'RED (no catch around the restore): the roads never settle (read at 0.4 s; the cure settles in its own turn) — every remover waiting on the roads waits for ever', aR);
    const b = await throwScene(BR, 'throw-batch', 34, 32), bR = await throwScene(brCopy('no-batch-catch', [["  const oneBatch = () => { try { oneBatchNow(); } catch (e) { roadsNotKnown(`a registration batch threw: ${(e && e.message) || e}`); throw e; } };", '  const oneBatch = () => oneBatchNow();']]), 'throw-batch-red', 34, 32);
    ok(b.known !== 'late' && b.known.done === false && /a registration batch threw/.test(b.known.why) && b.heard === 1 && b.syncThrew === false, `a LATER registration batch throws (34 survivors, the 33rd registered refused — in the second batch): «not known» (${b.known && b.known.why})`, b);
    ok(bR.known === 'late', 'RED (no catch around a later batch): the roads never settle (read at 0.4 s)', bR);
    const listingScene = async (BRm, tag, how) => {
      const sc = roadsScene(tag, { BRm, orphans: [{ name: 'down', n: 61, host: 'down' }], extra: how.extra || {} });
      await withPath(() => quietly(() => sc.api.probeSockets()));
      const h = holdReaddir(sc.META, { code: how.code || null });
      try {
        await withPath(() => quietly(async () => sc.api.restoreSessions()));
        const known = await within(sc.api.whenRoadsKnown(), how.waitMs || 1500);
        if (how.afterNotKnown) await how.afterNotKnown(sc, h);
        return { known, asked: h.asked(), done: sc.api.openRoads().done, road: sc.api.roadOf(sc.O.down.id), sc, h };
      } finally { h.release(); await new Promise((r) => setTimeout(r, 30)); h.restore(); }
    };
    const c = await listingScene(BR, 'listing-eio', { code: 'EIO' }), cR = await listingScene(brCopy('listing-failure-read-as-none', [["catch (e) { read = !!e && e.code === 'ENOENT'; if (!read) roads.unlisted = `the records' folder could not be listed (${(e && e.code) || 'an error'})`; }", 'catch (e) { }']]), 'listing-eio-red', { code: 'EIO' });
    ok(c.asked && c.known.done === false && /could not be listed \(EIO\)/.test(c.known.why) && c.road === 'restore', `the listing of the paired machines' records fails (EIO): «not known» (${c.known && c.known.why}), never «no record»`, { known: c.known, road: c.road });
    ok(cR.known && cR.known.done === true && cR.road === null, 'RED (a failed listing read as «none»): the roads «known» with the paired machine\'s conversation closed — judged before its machine answered', { known: cR.known, road: cR.road });
    // F4 (ii): the listing HELD (its read never answers) — past its bound the roads are «not known», said once; the keeper's boot never waits for ever
    const d = await listingScene(BR, 'listing-held', { extra: { roadsListingMs: 300 } }), dR = await listingScene(brCopy('listing-unbounded', [['  roads.listing = Promise.race([past, (async () => {', '  roads.listing = Promise.race([(async () => {']]), 'listing-held-red', { extra: { roadsListingMs: 300 }, waitMs: 700 });
    ok(d.asked && d.known !== 'late' && d.known.done === false && /not listed within 300 ms/.test(d.known.why), `the listing's read HELD: past its bound (300 ms placed) the roads are «not known» (${d.known && d.known.why})`, d.known);
    // row B-0b2c: a judge of a stopped conversation goes by the records once they are read, also past that bound; a remover stays off, as it was told. `at` = the machine a start of its own would have to ask
    const DOWN = 'c0ffee00-0000-4000-8000-000000000061', slowScene = async (BRm, tag) => { const w = {}, x = await listingScene(BRm, tag, { extra: { roadsListingMs: 60 }, afterNotKnown: async (sc, h) => { const say = () => [BRm.mayRunYet('conv-anyone'), BRm.mayRunYet(DOWN), (BRm.mayRunAt(DOWN) || {}).host, sc.api.openRoads().done].join(); w.was = say(); h.release(); w.now = say(); for (let i = 0; i < 500 && w.now === w.was; i++) { await new Promise((r) => setTimeout(r, 2)); w.now = say(); } } }); return x.asked ? w : { was: 'NOT FORMED' }; };
    const sl = await slowScene(BR, 'listing-slow'), slR = [await slowScene(brCopy('slow-listing-for-life', [['    roads.listed = read;\n', '']]), 'listing-slow-red'), await slowScene(brCopy('not-known-is-stopped', [['return !roadsRead() || [...roads.convs', 'return [...roads.convs']]), 'listing-slow-red-2')];
    ok(sl.was === 'true,true,,false' && sl.now === 'false,true,down,false', 'until the records are read any conversation may run still; read after that bound, only the ones they name, and each says its machine; the removers stay off', sl);
    ok(slR[0].now === 'true,true,down,false' && slR[1].was === 'false,false,,false', 'RED twice: a slow folder makes every stopped conversation «may still run» for the hub\'s life; what is not known yet is taken for stopped', slR);
    ok(dR.known === 'late', 'RED (this tip\'s listing, no bound): the roads still not settled at 0.7 s, past twice its bound — the keeper\'s boot and the re-adoption wait for ever', dR.known);
    // F4 (i): «not known» is ONE fact — a listing that lands after the start said «not known» turns no remover back on. Placed: the listing held,
    // then the restore's finish throws after it began (its pids pass, asked right after the listing starts, refuses), then the listing is released
    const latchScene = async (BRm, tag) => {
      const sc0 = { started: () => false };
      const sc = roadsScene(tag, { BRm, orphans: [{ name: 'down', n: 62, host: 'down' }], extra: { refreshWebuiPids: () => { if (sc0.started()) throw new Error('planted: the pids pass after the listing began'); } } });
      await withPath(() => quietly(() => sc.api.probeSockets()));
      const h = holdReaddir(sc.META); sc0.started = h.asked;
      try {
        await withPath(() => quietly(async () => { try { sc.api.restoreSessions(); } catch { } }));
        const known = await within(sc.api.whenRoadsKnown(), 1500);
        h.release(); for (let i = 0; i < 20 && sc.api.openRoads().done === false; i++) await new Promise((r) => setTimeout(r, 10));
        return { known, done: sc.api.openRoads().done, road: sc.api.roadOf(sc.ids[0]) };
      } finally { h.release(); h.restore(); }
    };
    const e = await latchScene(BR, 'latch'), eR = await latchScene(brCopy('no-latch', [['    if (roads.unlisted || roads.notKnown) { roadsNotKnown(roads.unlisted || roads.notKnown); return; }', '    if (roads.unlisted) { roadsNotKnown(roads.unlisted); return; }']]), 'latch-red');
    ok(e.known !== 'late' && e.known.done === false && /the restore threw: planted/.test(e.known.why) && e.done === false && e.road === 'restore', `the start said «not known» (${e.known && e.known.why}); the listing that lands after it turns nothing back on — the roads stay «not known» («${e.road}»)`, e);
    ok(eR.known && eR.known.done === false && eR.done === true && eR.road === null, 'RED (no latch): the late listing turns the roads «known» — some removers judge again while the pool links\' sweep stays off: a two-faced fact', eR);
  }

  console.log('⑥ THE BROWSER KEEPER (r11153 F7, F6): its live keys carry the open roads\' keys; while the holders are not known every lease is carried; the kept browsers\' sweep on the same fact');
  {
    const MPW = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
    const fnOf = (src, re) => { const m = re.exec(src); return m ? m[1] : null; };
    const keeperKeys = fnOf(MPW, /\n      liveKeys: (\(\) => \{ const out = new Set\(\[\.\.\.activeSessions\.values\(\)\][^\n]*? return out; \}),\n/);
    const keptKeys = fnOf(MPW, /browserKept = require\('\.\/browser-kept'\)\.create\(\{[^\n]*?liveKeys: (\(\) => \{ const r = typeof openRoads[^\n]*? return out; \}) \/\*/);
    const wired = createRequire(path.join(REPO, 'src/server/mounts-plugins-wiring.js')), mk = (text) => (live2, roads2) => new Function('activeSessions', 'openRoads', 'require', `return (${text});`)(live2, roads2, wired);
    const live = new Map([['sess-live', { _browserKey: 'bk-live' }], ['sess-owed', { _browserKey: null, _browserKeyOwed: 'bk-owed' }]]);
    const known = () => ({ done: true, ids: new Set(['sess-far']), keys: new Set(['bk-far']) }), notYet = () => ({ done: false, ids: new Set(), keys: new Set() });
    const kk = keeperKeys ? [...mk(keeperKeys)(live, known)()] : null;
    ok(!!kk && kk.includes('bk-live') && kk.includes('bk-far'), `the keeper's live keys (its wiring's own line): the live set's AND the open roads' keys — ${JSON.stringify(kk)}`, kk);
    const kkR = [...mk('() => new Set([...activeSessions.values()].map((s) => s && s._browserKey).filter(Boolean))')(live, known)()];
    ok(!kkR.includes('bk-far'), 'RED (the release\'s live keys): an open road\'s key carried by nobody — its lease dropped at the boot\'s reconcile', kkR);
    ok(!!kk && kk.includes('bk-owed') && !kkR.includes('bk-owed'), 'row B-d63b: …and the key a start owes its conversation (its disk did not answer) while that conversation lives; RED (the same copy): the leases of a resumed conversation\'s key are carried by nobody', { kk, kkR });
    let kt = null, ktThrew = null; try { kt = keptKeys ? [...mk(keptKeys)(live, known)()] : null; mk(keptKeys)(live, notYet)(); } catch (e2) { ktThrew = e2.message; }
    ok(!!kt && kt.includes('bk-far') && kt.includes('bk-owed') && /not known yet/.test(String(ktThrew)), `the kept browsers' sweep (F6): the open roads' keys and an owed one carried; the roads not known yet ⇒ its live keys THROW — its own rule: a pass lacking a fact removes nothing («${ktThrew}»)`, { kt, ktThrew });
    let ktR = null, ktRThrew = null; try { ktR = [...mk('() => new Set([...activeSessions.values()].map((s) => s && s._browserKey).filter(Boolean))')(live, notYet)()]; } catch (e2) { ktRThrew = e2.message; }
    ok(!ktRThrew && !ktR.includes('bk-far'), 'RED (this tip\'s kept sweep): the roads not known, its pass reads an empty live set — a late conversation\'s kept folder in the size bound\'s line', { ktR, ktRThrew });
    // row B-d63b (主开发 r18325): a carried lease ends by its conversation's TURN, so a session that only owes its key answers for that turn; where another browses with it, that one does
    const facts = fnOf(MPW, /\n      conversationFacts: (\(bk\) => \{[\s\S]*?\n      \}),\n/), idle = { _browserKeyOwed: 'bk-one', mode: 'chat', name: 'owes' }, works = { _browserKey: 'bk-one', mode: 'chat', name: 'browses', _isStreaming: true };
    const turns = (text2, ...list) => { const a = mk(text2)(new Map(list.map((x, i) => [`s${i}`, x])), known)('bk-one'); return `${a.name} ${a.turn}`; }, asked = (text2) => [turns(text2, idle), turns(text2, idle, works), turns(text2, works, idle)].join(' · ');
    const told = facts ? asked(facts) : null, blind = facts ? asked(editAnchor(facts, 'keyOf(x) === bk', 'x && x._browserKey === bk', 'the turn by a browsed key')) : null, last = facts ? asked(editAnchor(facts, ' if (x._browserKey === bk) break;', '', 'whoever comes last')) : null;
    ok(told === 'owes idle · browses running · browses running', `the turn of a conversation whose key is only owed is known, so its earlier lease ends by the ordinary clock; one that browses with the key answers before one that owes it («${told}»)`, told);
    ok(blind === 'null null · browses running · browses running' && last === 'owes idle · browses running · owes idle', `RED (a browsed key alone): its turn is never known, and the lease ends by nothing («${blind}»); RED (whoever comes last): a window that owes it ends the browser of the one at work («${last}»)`, { blind, last });
    // the keeper's own rule while the holders are not known: a lease nobody carries is KEPT (every lease carried); known: dropped
    const Kk = require(path.join(REPO, 'src/server/browser-keeper.js')), Fk = require(path.join(REPO, 'src/browser-facts.js')), Bk = require(path.join(REPO, 'src/browser-profiles.js'));
    const KBIN = path.join(DIR, 'keeper-bin'); fs.mkdirSync(KBIN, { recursive: true });
    fs.writeFileSync(path.join(KBIN, 'agent-browser'), '#!/bin/sh\nif [ "$1" = "--version" ]; then echo "agent-browser 0.38.1"; exit 0; fi\necho \'{"success":true,"data":{}}\'\nexit 0\n', { mode: 0o755 });
    const kenv = { PATH: `${KBIN}:/usr/bin:/bin`, HOME: DIR };
    const leaseKept = async (Km, tag, hk) => {
      const dataDir = path.join(DIR, 'keeper-' + tag); fs.mkdirSync(dataDir, { recursive: true });
      const id = 'bp-77000001', key = 'bk-0000beef';
      const prof = Bk.newProfileRecord({ id, label: '(ephemeral) Chat', dir: null, ephemeral: true, owner: { kind: 'conversation', id: key }, now: 1790000000000 });
      try { require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync(); } catch { }
      fs.writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [prof], leases: [{ profileId: id, browserKey: key, sessionId: null, targetId: null, since: 1790000000000, input: 'agent', viewers: 0, carrierLostAt: null, alias: 'ephemeral' }],
        browsers: { [id]: { profileId: id, state: 'stopped', pid: null, starttime: null, cdpUrl: null, ns: 'vs-' + key, startedAt: 1790000000000, endedAt: 1790000001000, stoppedBy: 'idle', lastError: null } }, children: {}, told: {}, pins: {} }));
      const quiet = () => { };
      const execFileImpl = (bin, args, opts, cb) => { const c = typeof opts === 'function' ? opts : cb; setImmediate(() => c(null, '{"success":true,"data":{}}', '')); return { on() { }, kill() { } }; };
      const k = Km.create({ dataDir, homeDir: DIR, env: () => kenv, runtime: Fk.createBrowserRuntime({ env: kenv, execFileImpl }), liveKeys: () => new Set(), holdersKnown: () => hk, install: false, log: { log: quiet, warn: quiet, error: quiet, info: quiet }, broadcast: () => { }, tickMs: 3600e3 });
      try { await quietly(async () => { await k.reconcile({ graceMs: 0 }); }); return (k._reg().leases || []).length; } finally { try { k.shutdown && k.shutdown(); } catch { } }
    };
    const kept = await leaseKept(Kk, 'not-known', false), dropped = await leaseKept(Kk, 'known', true);
    const KSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const KkR = M.load('src/server/browser-keeper.js', editAnchor(KSRC, '    try { if (!holdersKnown()) { for (const l of reg.leases || []) if (l && l.browserKey) out.add(l.browserKey); for (const k of Object.keys(reg.children || {})) out.add(k); } } catch { /* none */ }\n', '', 'src/server/browser-keeper.js'), 'no-holders-rule');
    const keptR = await leaseKept(KkR, 'not-known-red', false);
    ok(kept === 1 && dropped === 0, `the keeper's reconcile: the holders NOT known ⇒ the lease nobody carries is kept (${kept}); known ⇒ dropped (${dropped} left)`, { kept, dropped });
    ok(keptR === 0, 'RED (the keeper without its not-known rule): the lease dropped while the start cannot tell which conversations came back', { keptR });
  }

  console.log('⑦ THE AGED FILES, THE AGENT BROWSERS\' END, THE WINDOW ATTACH, THE LAYOUT\'s SHRINK (r11153 F7, F6): each on the roads');
  {
    const SRVT = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
    const am = /sweepAgedWrapperFiles\(BUFFERS_DIR, \{ cutoff, isActive: (\(id\) => [^\n]*?) \}\);/.exec(SRVT);
    const srvRequire = createRequire(path.join(REPO, 'server.js'));
    const agedRun = async (lambdaText, tag) => {
      const BUF = path.join(DIR, 'aged-' + tag); fs.mkdirSync(BUF, { recursive: true });
      const old = Date.now() / 1000 - 8 * 86400;
      for (const id of ['sess-far-1', 'sess-gone-1']) for (const ext of ['.buf', '.json']) { const f = path.join(BUF, id + ext); fs.writeFileSync(f, ext === '.json' ? '{}' : '$ '); fs.utimesSync(f, old, old); }
      const isActive = new Function('activeSessions', 'require', 'roadOf', `return (${lambdaText});`)(new Map(), srvRequire, (id) => (id === 'sess-far-1' ? 'machine' : null));
      await quietly(() => require(path.join(REPO, 'src/server/wrapper-files.js')).sweepAgedWrapperFiles(BUF, { cutoff: Date.now() - 7 * 86400e3, isActive }));
      return fs.readdirSync(BUF).sort();
    };
    const aged = am ? await agedRun(am[1], 'cure') : null, agedR = am ? await agedRun(am[1].replace(' || !!roadOf(id)', ''), 'red') : null;
    ok(!!aged && aged.includes('sess-far-1.buf') && !aged.includes('sess-gone-1.buf'), `the aged files' sweep (server.js's own isActive): a conversation whose road is open keeps its buffer and side file; a gone one's go — left ${JSON.stringify(aged)}`, aged);
    ok(!!agedR && !agedR.includes('sess-far-1.buf'), 'RED (its isActive without the road): the open road\'s files swept with the gone one\'s', agedR);
    // r15331 (3): THE WALK IS OFF THE LOOP, so a conversation may come back while the disk answers — its owner is asked again right before the file goes
    const WREL = 'src/server/wrapper-files.js', WFSRC = fs.readFileSync(path.join(REPO, WREL), 'utf8'), WFN = require(path.join(REPO, WREL)), weekAgo = () => Date.now() - 7 * 86400e3;
    const planted = (dir, names) => { fs.mkdirSync(dir, { recursive: true }); const old = Date.now() / 1000 - 8 * 86400; for (const n of names) { fs.writeFileSync(path.join(dir, n), '{}'); fs.utimesSync(path.join(dir, n), old, old); } return dir; };
    const backRun = async (WF, tag) => {   // sess-back-1 is live again from the moment its file's age is asked
      const BUF = planted(path.join(DIR, 'back-' + tag), ['sess-back-1.buf', 'sess-gone-1.buf']), live = new Set(), real = fs.promises.stat; let asked = 0;
      fs.promises.stat = async function (p, ...x) { if (String(p) === path.join(BUF, 'sess-back-1.buf')) { asked++; live.add('sess-back-1'); } return real.call(fs.promises, p, ...x); };
      try { await quietly(() => WF.sweepAgedWrapperFiles(BUF, { cutoff: weekAgo(), isActive: (id) => live.has(id) })); } finally { fs.promises.stat = real; }
      return { asked, left: fs.readdirSync(BUF).sort().join() };
    };
    const back = await backRun(WFN, 'cure'), backR = await backRun(M.load(WREL, editAnchor(editAnchor(WFSRC, '      if (st.mtimeMs > cutoff || keeps(fn)) continue;\n', '      if (st.mtimeMs > cutoff) continue;\n', WREL), "      if (isActive(id)) throw Object.assign(new Error('it came back'), { code: 'EBUSY' });\n", '', WREL), 'asked-once'), 'red');
    ok(back.asked === 1 && back.left === 'sess-back-1.buf', `a conversation that comes back while its aged file is being looked at keeps the file; a gone one's goes — left ${back.left}`, back);
    ok(backR.asked === 1 && backR.left === '', 'RED (the owner asked only before the look): the file of the conversation that came back is removed', backR);
    // the attach configs' folder holds other files too (the paired machines' tokens): server.js's own `keeps`, driven
    const km = /sweepAgedFiles\(AGENTD_DIR, \{ cutoff, keeps: (\(fn\) => \{\n[\s\S]{0,400}?\n      \}) \}\);/.exec(SRVT);
    const cfgRun = async (lambdaText, tag) => {
      const dir = planted(path.join(DIR, 'attach-' + tag), ['dial-tokens.json', 'session-sess-far-1.json', 'session-sess-gone-1.json']);
      const keeps = new Function('activeSessions', 'require', 'roadOf', `return (${lambdaText});`)(new Map(), srvRequire, (id) => (id === 'sess-far-1' ? 'machine' : null));
      const n = await quietly(() => WFN.sweepAgedFiles(dir, { cutoff: weekAgo(), keeps }));
      return { n, left: fs.readdirSync(dir).sort().join() };
    };
    const cfg = km ? await cfgRun(km[1], 'cure') : null, cfgR = km ? await cfgRun(km[1].replace(' || !!roadOf(m[1])', ''), 'red') : null;
    ok(!!cfg && cfg.n === 1 && cfg.left === 'dial-tokens.json,session-sess-far-1.json', `the attach configs' sweep (server.js's own keeps): a gone conversation's config goes; one whose road is open, and every file that is no attach config, stay — left ${cfg && cfg.left}`, cfg);
    ok(!!cfgR && cfgR.left === 'dial-tokens.json', 'RED (its keeps without the road): the open road\'s attach config removed with the gone one\'s', cfgR);
    ok((SRVT.match(/\bsweepAgedFiles\(/g) || []).length === 2 && SRVT.includes("sweepAgedFiles(path.join(__dirname, 'data', 'chat-frames'), { cutoff: Date.now() - 48 * 3600 * 1000 })"), 'server.js sweeps two folders by the shared helper: the attach configs (with a keeps) and the handed-over chat frames, whose files name no owner — by age alone, 48 h');
    // the agent browsers' end: an agent browser opened by a conversation whose road is open is not ended at the boot's reconcile
    const agentRun = (roadOf, tag) => {
      const dir = path.join(DIR, 'agent-' + tag); fs.mkdirSync(dir, { recursive: true }); WTE.landedIn(dir);
      const stops = [];
      const rec = { ...mkRec('ab-1'), origin: 'agent-browser', by: { sessionId: ORPHAN.id } };
      const keeper = { listApps: () => [rec], get: (id) => (id === 'ab-1' ? rec : null), sessionPids: () => [4242], x11EnvFor: () => null, launch: async () => null, stop: async (id) => { stops.push(id); return { ok: true }; }, relaunch: async () => null, takeoverViewer: (id, v) => ({ ok: true, viewers: [v] }), registry: () => [] };
      const e = WTE.create({ keeper, dataDir: dir, env: () => ({}), activeSessions: new Map(), ...(roadOf ? { roadOf } : {}), bins: { xdotool: null, gdbus: null }, procExe: () => null, log: { warn() { }, log() { } }, broadcast: () => { } });
      try { e.boot(); } finally { e.shutdown(); }
      return new Promise((r) => setImmediate(() => r(stops.length)));
    };
    const ab = await agentRun((id) => (id === ORPHAN.id ? 'machine' : null), 'cure'), abR = await agentRun(null, 'red');
    ok(ab === 0, `the agent browsers' opener-ended sweep: the opener's road open — its agent browser not ended (${ab} stopped)`, ab);
    ok(abR === 1, 'RED (no road): the agent browser of a conversation not back yet ended at the boot', abR);
    // the window attach (F6): another conversation's attach does not take the lease of a holder whose road is open
    let lastAttach = null;
    const attachRun = (WTm, tag, road = 'machine') => {
      const dir = path.join(leasesOf(path.join(DIR, 'attach-' + tag), [ORPHAN.id])); const sessions = new Map([['sess-other', { agentToken: 'vsst_o', claudeSessionId: 'sess-other', backendSessionId: 'sess-other', backend: 'claude', name: 'other', mode: 'chat' }]]);
      (typeof WTm.landedIn === 'function' ? WTm : WTE).landedIn(dir);
      const records = new Map([['w-1', mkRec('w-1')]]);
      const keeper = { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: (r) => Object.values(r.pids).filter(Boolean), x11EnvFor: () => null, launch: async () => null, stop: async () => ({ ok: true }), relaunch: async () => null, takeoverViewer: (id, v) => ({ ok: true, viewers: [v] }), registry: () => [] };
      const e = WTm.create({ keeper, dataDir: dir, env: () => ({}), activeSessions: sessions, roadOf: (id) => (id === ORPHAN.id ? road : null), bins: { xdotool: null, gdbus: null }, procExe: () => null, log: { warn() { }, log() { } }, broadcast: () => { } });
      try { e.boot(); e.grantReach('w-1', { kind: 'session', id: 'sess-other', name: 'other' }); try { e.attach('w-1', e.factsForToken('vsst_o')); return 'taken'; } catch (er) { lastAttach = er; return er && er.code; } } finally { e.shutdown(); }
    };
    const WSRC = fs.readFileSync(path.join(REPO, 'src/server/window-targets-engine.js'), 'utf8');
    const at = attachRun(WTE, 'cure'), atR = attachRun(M.load('src/server/window-targets-engine.js', editAnchor(WSRC, 'if (sessionLive(cur.sessionId) || comes(cur.sessionId)) {', 'if (sessionLive(cur.sessionId)) {', 'src/server/window-targets-engine.js'), 'attach-no-road'), 'red');
    ok(at === 'window_leased', `the window attach: a holder whose road is open keeps its lease — another conversation is refused («${at}»)`, at);
    ok(atR === 'taken', 'RED (this tip\'s attach): the lease taken as «orphaned» from a conversation not back yet', atR);
    const atNK = attachRun(WTE, 'not-known', 'restore'), nkWords = String(lastAttach && lastAttach.message);
    ok(atNK === 'window_leased' && /cannot yet tell which conversations came back/.test(nkWords) && /else at the next start/.test(nkWords), `r11273 G4: on a start whose roads are not known the refusal names that cause and what ends it — «…${nkWords.slice(nkWords.indexOf(' — its holder'), nkWords.indexOf(' — its holder') + 90)}…»`, nkWords);
    // the layout's shrink (F6): ws-handler's own alive answer — a conversation whose road is open is alive to the shrink
    const WSH = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
    const al = /evidence: data\.evidence, alive: (\(sid\) => [^\n]*?), recent: recentArrivals/.exec(WSH);
    const aliveOf = (text, roadOf) => new Function('activeSessions', 'roadOf', `return (${text});`)(new Map(), roadOf);
    const shrinkAlive = al ? aliveOf(al[1], (id) => (id === ORPHAN.id ? 'machine' : null))(ORPHAN.id) : null;
    ok(shrinkAlive === true, 'the layout\'s shrink (ws-handler\'s own alive): a window of a conversation whose road is open stays in the layout', { shrinkAlive });
    ok(aliveOf('(sid) => activeSessions.has(sid)', null)(ORPHAN.id) === false, 'RED (this tip\'s alive): that window leaves the layout with no evidence');
  }

  console.log('③ THE CENSUS: every timer of server.js and every remover of the listen — on the roads, or named with why it cannot be reached');
  const SRV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8').split('\n');
  // each row: a pin (a text its line holds, once), what it is, and its answer: 'roads' (it waits on the roads' fact or judges by them) |
  // 'no-remove' (it reads the live set and removes nothing a conversation uses) | 'not-the-live-set' (it reads no live set) | a reason it
  // cannot be reached by a held pass or a late road
  const ROWS = [
    { pin: 'setTimeout(refreshAvailableModels, 3000);', what: 'the model catalogue', answer: 'not-the-live-set' },
    { pin: 'setInterval(refreshAvailableModels, 3600000);', what: 'the model catalogue, hourly', answer: 'not-the-live-set' },
    { pin: 'setTimeout(checkCredentialExpiry, 20000);', what: 'the sign-ins\' expiry notice', answer: 'not-the-live-set' },
    { pin: 'setInterval(checkCredentialExpiry, 6 * 3600e3);', what: 'the sign-ins\' expiry notice, six-hourly', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => rootFactsNow().then(checkAgentHookHealth)', what: 'the agent hooks\' health probe (a notice)', answer: 'no-remove' },
    { pin: 'setInterval(() => rootFactsNow().then(checkAgentHookHealth)', what: 'the agent hooks\' health probe, six-hourly', answer: 'no-remove' },
    { pin: 'setInterval(() => { // 1s cadence lag probe', what: 'the loop\'s lag probe', answer: 'not-the-live-set' },
    { pin: '  setInterval(() => {\n    try {\n      const mu = process.memoryUsage();', what: 'the memory metric', answer: 'not-the-live-set' },
    { pin: 'setInterval(() => { fsCanary.tick()', what: 'the file system canary', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => { try { usageHistory.scan();', what: 'the usage ledger\'s first walk', answer: 'not-the-live-set' },
    { pin: 'setInterval(() => { try {\n', what: 'the usage ledger\'s walks', answer: 'not-the-live-set' },
    { pin: '      setTimeout(async () => {', what: 'a machine\'s grade retry (asked by a device event)', answer: 'not-the-live-set' },
    { pin: 'discDirtyTimers.set(hostId, setTimeout(async () => {', what: 'a machine\'s discovery refresh (asked by its event)', answer: 'not-the-live-set' },
    { pin: 'dirtyTimers.set(hostId, setTimeout(() => {', what: 'a machine\'s device refresh (asked by its event)', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => { machineMounts.restore()', what: 'the mounts\' heal', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => { portForwards.restore()', what: 'the port forwards\' restore', answer: 'not-the-live-set' },
    { pin: 'const n = exitProxy.reconcileAsks();', what: 'the exit\'s «ask me» items from before the restart', answer: 'its asks are the process\'s own memory — empty after any restart, whatever the live set: nothing of a survivor is in it' },
    { pin: 'markTryRecoverOnRoads({ roadOf, onRoadClosed })', what: 'THE TRY RECOVERY (90 s): a held try judged at its road\'s close, else at its bound (r11153 F5)', answer: 'roads' },
    { pin: 'const { turnDigest } = require(\'./src/server/turn-facts.js\'); let lastTurns', what: 'the turns\' digest broadcast', answer: 'no-remove' },
    { pin: 'setInterval(() => { require(\'./src/reading-repair.js\').prefetchAnchorRows', what: 'the hourly identity repair (the accounts\' readings)', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => { try { bridgeWatch.bootSweep(); bridgeWatch.start();', what: 'the dead bridge\'s boot sweep', answer: 'armed after the restore\'s registration: it ends a dead server\'s attach clients found by their parent process, never by the live set, and waits for a live survivor\'s first byte first' },
    { pin: 'setTimeout(() => { const go = () => Promise.resolve().then(() => readoptOrphanKeeperSessions())', what: 'the re-adoption of paired machines\' conversations', answer: 'no-remove' },
    { pin: 'let swept = await require(\'./src/server/wrapper-files.js\').sweepAgedWrapperFiles(BUFFERS_DIR, { cutoff, isActive:', what: 'THE AGED FILES\' SWEEP (30 s): buffers, side files, attach configs', answer: 'roads', timer: 'setTimeout(() => {\n    const cutoff = Date.now() - 7 * 86400000;' },
  ];
  const LISTEN = [
    { pin: 'restoreSessions(); hub.turn(() => { bootBrowserKeeper(); bootWindowLeases();', what: 'THE BROWSER KEEPER\'s and THE WINDOW LEASES\' boot drops', answer: 'roads' },
    { pin: "whenRoadsKnown().then((f) => { if (!f.done) return; try { const n = require('./src/server/main-asks').sweep((id) => !activeSessions.has(id)", what: 'the questions in For you of conversations that ended while no hub ran (row B-5418): closed once no road brings their window back', answer: 'roads' },
    { pin: 'whenRoadsKnown().then((f) => { if (!f.done) return; try { const n = accounts.sweepSessionPoolLinks(new Set(activeSessions.keys()), { open: (k) => !!roadOf(k), on: new Set([...activeSessions.values()].map((x) => x && x._accountId)) });', what: 'THE PER-SESSION POOL LINKS\' sweep', answer: 'roads' },
    { pin: 'require(\'./src/server/local-index.js\').configure({', what: 'the person\'s CLI index (data/bin/vibespace)', answer: 'a derived view written from the live set: a survivor not live yet is a row that comes back as it joins; nothing of the conversation is removed' },
  ];
  const MODULE = [   // the removers inside modules, armed by their own create or boot (each read in its file)
    { file: 'src/ws-create.js', pin: 'await browserEnvOf()?.sweep(() => new Set([...activeSessions.values()].map(browserKeyMod.keyOf).filter(Boolean)));', what: 'the browser links\' sweep (20 s at the handler\'s registration)', answer: 'its own records\' half: every conversation record\'s browser key joins the live set, from the records\' one index (src/server/session-records.js: its fill after the start is waited for first); while they are not all read, or one does not read, it removes nothing (src/server/browser-env.js sweep) — a survivor\'s record stands all through the pass; a paired machine\'s conversation has no hub-side browser object (主开发 r10918 (1): not moved)' },
    { file: 'src/server/mounts-plugins-wiring.js', pin: 'for (const k of openRoads().keys) out.add(k);', what: 'the browser keeper\'s live keys (its lease reconcile at boot and at its tick, its children, its daemon census)', answer: 'roads' },
    { file: 'src/server/browser-keeper.js', pin: 'if (!holdersKnown()) {', what: 'the browser keeper while the roads are not known', answer: 'roads' },
    { file: 'src/server/window-targets-engine.js', pin: 'if (comes(l.sessionId)) continue;', what: 'the window leases\' reconcile (boot, tick)', answer: 'roads' },
    { file: 'src/server/window-targets-engine.js', pin: 'if (!own && !endedId && comes(opener)) continue;', what: 'the agent browsers\' opener-ended sweep', answer: 'roads' },
    { file: 'src/server/usage-pool-engine.js', pin: 'if (roadOf && t.sid && !s) {', what: 'the try recovery\'s judgement (r11273 G1: a live conversation\'s try is never held — its own turn judges it)', answer: 'roads' },
    { file: 'src/server/auto-resume.js', pin: 'restoreSettled()', what: 'the auto-resume tick\'s «gone»', answer: 'its own «restore settled» (the restore and the re-adoption settled) — a conversation not live before it is not «gone»' },
    // 主开发 r11153 (the follow)
    { file: 'src/server/usage-pool-engine.js', pin: 'const b = timer(() => { if (!held.length) return; try { markTryHeldEnd({ roadOf, only: held });', what: 'the held tries\' bound (F5 ii): judged in true words, never «trying» for good', answer: 'roads' },
    { file: 'src/server/boot-restore.js', pin: "if (!h || h.transport === 'dial') { closeRoad(orphanIdOf(f, meta), awaited(meta, h ? 'dial' : 'gone')); continue; }", what: 'a paired machine gone from the hosts, or on a dial link (F1): no road of this hub brings it back', answer: 'roads' },
    { file: 'src/server/boot-restore.js', pin: 'await whenRoadsKnown();   // r10918 / r11153 F2', what: 'the re-adoption waits for the roads\' fact (F2)', answer: 'roads' },
    { file: 'src/server/boot-restore.js', pin: "lateOrphanRoad(sockFile + '.json.orphan', { ...dm, orphanedAt: Date.now() });", what: 'a record made an orphan after the listing (F3): its road, with the date that record now has, while the re-adoption has not read its records; after that none — nothing of this hub brings it back before the next start, which lists it and asks its machine', answer: 'roads' },
    { file: 'src/server/mounts-plugins-wiring.js', pin: "if (r && !r.done) throw Object.assign(new Error('the roads into the live set are not known yet this start'), { code: 'roads-not-known' });", what: 'the kept browsers\' sweep (its boot, its interval, the size bound): its live keys (F6)', answer: 'roads' },
    { file: 'src/server/browser-keeper.js', pin: "(!holdersKnown() || B.keyCarried(conversation, live) ? 'running' : 'gone')", what: 'the keeper\'s daemon census while the holders are not known (F6): its conversation counts as running', answer: 'roads' },
    { file: 'src/server/browser-keeper.js', pin: 'if (v && !holdersKnown()) v.error =', what: 'a browser start refused at the ceiling while this start carries every browser (F4 iii)', answer: 'no-remove' },
    { file: 'src/server/window-targets-engine.js', pin: 'if (sessionLive(cur.sessionId) || comes(cur.sessionId)) {', what: 'the window attach that takes a lease from a holder not live (F6)', answer: 'roads' },
    { file: 'src/server/handed-sweep.js', pin: 'return liveNames(activeSessions).has(id) || verdict.keeps(id) || mayRun(id);', what: 'the pictures beside the handed records (30 s; row B-3a40): a conversation that may run keeps its own', answer: 'roads' },
    { file: 'src/ws-handler.js', pin: 'alive: (sid) => activeSessions.has(sid) || !!(roadOf && roadOf(sid))', what: 'the layout\'s shrink (a page\'s save, F6)', answer: 'roads' },
  ];
  // r11153 F7: THE CENSUS CLOSED BEYOND server.js's TIMERS — every read of the live set in the files the removers live in, counted by a
  // search; a file the search finds that this table does not name, or a count that moved, is red until the table says what it is
  const LIVE_READ = /activeSessions\.has\(|!activeSessions\.get\(|liveKeys\(\)|sessionLive\(/g;
  const SEARCHED = () => ['server.js', ...fs.readdirSync(path.join(REPO, 'src/server')).filter((f) => f.endsWith('.js')).map((f) => 'src/server/' + f), ...fs.readdirSync(path.join(REPO, 'src')).filter((f) => /^ws-.*\.js$/.test(f)).map((f) => 'src/' + f), 'src/accounts.js'];
  const READS = {
    'server.js': [4, 'the questions of conversations that are gone, on the roads (row above); the aged files\' sweep (its isActive, its attach configs\' loop) — on the roads (rows above); how far each chat was heard (row B-5418): a place of one that does not run now is kept two days all the same'],
    'src/server/account-usage-routes.js': [1, 'an answer to «the same account?» taken back asks which conversations run on the row the sign-in leaves: one a start has not brought back counts as running (roadOf beside it), so a miss refuses the press and removes nothing'],
    'src/server/boot-restore.js': [3, 'the daemon pipe re-open (no start calls it): a conversation already live is not opened twice — no remover; the hub\'s word on one session a page names (sessionWordOf, 主开发 r13614 / r13622: its id, then its socket, in the live map) — a read for a page, no remover'],
    'src/server/bridge-watch.js': [1, 'a catch-up poll of ONE conversation stops itself once that conversation is not live — its own timer'],
    'src/server/browser-keeper.js': [4, 'the keeper\'s own live keys (its list rows, the daemon census, the reconcile) — carrying the open roads\' keys and, while the holders are not known, every lease and handle (rows above)'],
    'src/server/browser-kept.js': [4, 'the kept browsers\' live keys — every read fails closed (a throw: nothing ends, nothing is removed); the wiring\'s keys are on the roads (row above)'],
    'src/server/conversation-delete-wiring.js': [2, 'row B-333c: a person\'s deletion: a window of it that lives is left alone, its files and its record (the press is refused before that; this is the belt)'],
    'src/server/conversation-deliver.js': [1, 'a wake for an ended conversation, while what its conversation is called now is not known (row B-8893): asked only of the session it was resumed as, and a miss, so also one a restart has not brought back yet, keeps the wake waiting and is asked again; nothing is dropped, nothing starts on it — no remover (a wake whose start was refused for an open terminal, row B-0848, reads what that terminal runs by its session: ended, or gone on, that start is asked again before its pause is over, and judges it anew — no remover either)'],
    'src/server/conversation-ops.js': [3, 'a person\'s verb resolving its own target id — a lookup, no remover'],
    'src/server/design-engine.js': [1, 'a design asset\'s conversation resolved by its id — a lookup, no remover'],
    'src/server/doc-engine.js': [2, 'a doc verb\'s asker and owner resolved — a verb path, no remover'],
    'src/server/draft-pictures.js': [1, 'row B-1e68: which box gives its pictures up for newer ones where all of them together are at their bound: one of a run that ended, and a run with an open road is none (its own `ended`; test-draft-pictures: with a road open, and without the road asked)'],
    'src/server/end-proposals.js': [1, 'the end proposals\' sweep resolves a card ONLY on the fact that every conversation on it ended (a stopped record) — never on a miss in the live set'],
    'src/server/history-trim.js': [1, 'the hourly rehearsal of the trim (主开发 r18227): the conversations it did not reach in the last hour come first, and one that is not live any more is left out of the round — it only looks and counts, no remover'],
    'src/server/inbox-reopen.js': [1, 'a reopen that finds its conversation already live — a lookup'],
    'src/server/memory-pressure-watch.js': [1, 'the note about a conversation\'s own Chrome processes asks whether THAT conversation is live before it is told: a miss tells nobody at this look and is asked again at the next — no remover (B-0bb2)'],
    'src/server/mounts-plugins-wiring.js': [4, 'row B-333c +2: whether a window runs, asked before what a killed one said is kept (a survivor not live yet has its files read, never removed); a plugin caller\'s scope looked up; the facts digest\'s own memory trimmed (the process\'s memory, empty after any restart)'],
    'src/server/queue-putback.js': [4, 'row B-cf46: the box of a conversation\'s ended run goes on with its next one unless the ended run is live (again), asked for the one run a create or the re-adoption names; a page\'s late save under it asks the same, and which of the runs that followed is live; what waited at an end (row B-b79a) goes into the box of the one that is — a miss moves words from one box to the next, never removes a run'],
    'src/server/search-index.js': [1, 'the one-time heal of doubled typed rows (row B-8685) hands the worker the conversations live right then, read before each step: one still coming back from the restore reads not live, and the heal removes ROWS OF THE DERIVED SEARCH INDEX ONLY, in that conversation — a hash-keyed row whose exact words a record-keyed row of the same person there already holds (at most 2000 a call), the row of a card drawn at a delivery whose words a record there is the record of (主开发 r16354), and, until its first flush after the restore, a same-words row of a send the program never took, which returns at that flush; no transcript, no card, no record-keyed row, no other conversation: a derived view, never a product loss (lane bl-chat-a\'s answer, 主开发 r12020 (D))'],   // r12020 (D)
    'src/server/session-stdout.js': [8, 'a conversation\'s own output and exit handlers asking whether IT is still the live one (replaced, torn down) — never another conversation\'s; the ended one\'s files are put away only where its id is not live again (buryEnd, asked again behind the keep of its lines: a miss there is the end this process just made, never a boot not back yet)'],
    'src/server/task-groups-wiring.js': [1, 'row B-f2a0: at the lift of a Task Groups file that could not be read at an id change, a fork that was live at that change, in this same process, and is not any more has ended: a mark nobody will take is dropped. Asked only of forks this hub had live itself, never of one a restart has not brought back'],
    'src/server/terminal-cards.js': [1, 'row B-1c52: the note of what each terminal ran last, kept in memory and bounded: over the bound one that is not live goes first — the process\'s own memory, empty after any restart, no file and no program'],
    'src/server/usage-pool-engine.js': [18, 'the sweep\'s own mark of what it wrote of a window that went on, trimmed of ended conversations (B-8c35: memory, empty after any restart), the pool\'s own memories trimmed of ended conversations (empty after any restart; + the strip\'s last way back, B-54e3 U1c; + how long a restart that gave way rests, and one its page did not make, B-4b27), a lift\'s look for the id a conversation runs under now (B-b189: none found, its own old link or the default is asked, and again in half a minute), whether one that follows the default, or one whose program held its account unsaid, still runs (B-b189, r18003: found ended, it is let go only at the tenth look in a row, five minutes; the place is memory, so a start of the hub begins with none), a restart\'s own exit wait, the ladders\' own ids, a turn\'s isAlive — the try recovery is on the roads (rows above), its bound sending a live conversation\'s try to its own turn (r11273 G1)'],
    'src/server/webui-pids.js': [2, 'the pids cache\'s own memory (the held pids of live conversations) — the process\'s memory'],
    'src/server/terminal-says.js': [2, 'row B-1c52: the item of a terminal that waits, taken back once this hub has seen the window live and it is gone, or two minutes after a start for one that never came; an item taken back so is filed again if that window comes back later and waits still'],
    'src/server/window-fill-engine.js': [2, 'a fill ask ends when its asker ended (sessionLive false; unknown is live) — an ask made in this process by a conversation of this hub'],
    'src/server/window-standing.js': [1, 'row B-9a0f: a Restart puts the new window\'s name on a list in the place of the ended one\'s: only of a window this hub has seen run and end (`seen`), never of one that a start has not brought back; of that one the name stays beside the new one'],
    'src/server/window-targets-engine.js': [10, 'the window leases: the reconcile, the agent browsers\' end and the attach on the roads (rows above; the attach\'s refusal names a holder not back yet, r11273 G4); the others skip a holder that is not live (nothing removed; row B-5418: also where a share of a team moves) or say it in a view (lane window-frames: also that a conversation on another machine has no stream)'],
    'src/ws-create.js': [4, 'row B-de11: the restart after an unexpected end names the run it follows, and a run that is live is never named to the look as one that ended (a miss lets that look end the one program that bears its mark and has nobody above it); a retry of ITS conversation\'s thread capture stops once that conversation is not live; the adoption guard of records 3933 and 3941 (lane lg-rewind) asks only about its own conversation before it adopts the thread; a restart that has begun a new terminal in the place of one nobody had spoken in (row B-9a0f) takes the name of that one off its Task Groups\' lists, and only while it is not live: a miss would take a live terminal out of a group somebody put it into, and the restart itself has just ended it — no remover'],   // r12020 (D): 1 -> 2
    'src/ws-handler.js': [4, 'a kill resolving its own target (row B-6cfa: that of a window whose conversation is not read yet too, by its listing), a pty\'s own exit handler, the layout\'s shrink (on the roads, row above)'],
  };
  const readsOf = (src) => (String(src).match(LIVE_READ) || []).length;
  // a pin matches where its first line is and the lines after it hold the rest (pins may span lines)
  const censusOf = (lines) => {
    const lineOf = (pin) => { const first = pin.split('\n')[0], n = pin.split('\n').length, hits = []; for (let i = 0; i < lines.length; i++) if (lines[i].includes(first) && lines.slice(i, i + n).join('\n').includes(pin)) hits.push(i + 1); return hits; };
    const timerLines = lines.map((l, i) => (/\bset(Timeout|Interval)\(/.test(l) ? i + 1 : 0)).filter(Boolean);
    const covered = new Set(); for (const r of [...ROWS, ...LISTEN]) for (const n of lineOf(r.timer || r.pin)) covered.add(n);
    return { timerLines, bare: timerLines.filter((n) => !covered.has(n)), lost: [...ROWS, ...LISTEN].filter((r) => !lineOf(r.timer || r.pin).length).map((r) => r.what), twice: [...ROWS, ...LISTEN].filter((r) => lineOf(r.timer || r.pin).length > 1).map((r) => r.what) };
  };
  const C = censusOf(SRV), unanswered = [...ROWS, ...LISTEN, ...MODULE].filter((r) => !r.answer).map((r) => r.what);
  ok(!C.bare.length && !C.lost.length && !C.twice.length && !unanswered.length, `every timer line of server.js (${C.timerLines.length}) has a row with its answer; every row's pin is in the file once`, { bare: C.bare.map((n) => `${n}: ${SRV[n - 1].trim().slice(0, 90)}`), lost: C.lost, twice: C.twice, unanswered });
  const modLost = MODULE.filter((r) => { try { return !fs.readFileSync(path.join(REPO, r.file), 'utf8').includes(r.pin); } catch { return true; } }).map((r) => `${r.file}: ${r.what}`);
  ok(!modLost.length, `every remover inside a module (${MODULE.length}) is where its row says`, modLost);
  ok([...ROWS, ...LISTEN, ...MODULE].filter((r) => r.answer === 'roads').length === 19, `nineteen rows wait on the roads (the questions of conversations that are gone; the unit's nine — the try recovery's timer and its judgement, the aged files, the keeper's and window leases' boot, the pool links, the keeper's live keys and its not-known rule, the window leases' reconcile, the agent browsers' end — and the follow's eight: the held tries' bound, F1, F2, F3, the kept browsers' sweep, the daemon census, the window attach, the layout's shrink; and the sweep of the pictures beside the handed records, B-3a40)`);
  {
    const found = Object.fromEntries(SEARCHED().map((f) => { let t = ''; try { t = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { } return [f, readsOf(t)]; }).filter(([, n]) => n > 0));
    const unnamed = Object.keys(found).filter((f) => !READS[f]), moved = Object.keys(READS).filter((f) => (found[f] || 0) !== READS[f][0]).map((f) => `${f}: ${found[f] || 0} (table ${READS[f][0]})`);
    ok(!unnamed.length && !moved.length && Object.values(READS).every(([, why]) => typeof why === 'string' && why.length > 20), `every read of the live set in the removers' files is counted and named (${Object.keys(found).length} files, ${Object.values(found).reduce((a, b) => a + b, 0)} reads) — a new one is red until this table says what it is`, { unnamed, moved });
    const planted = readsOf(fs.readFileSync(path.join(REPO, 'src/server/end-proposals.js'), 'utf8') + "\nfor (const k of keys) if (!activeSessions.has(k)) drop(k);\n");
    ok(planted === READS['src/server/end-proposals.js'][0] + 1, `RED (a remover planted in a module — a new read of the live set): the search counts it (${planted} where the table says ${READS['src/server/end-proposals.js'][0]})`);
  }
  // a NEW timer with no answer is red: the census over a planted server.js
  {
    const planted = [...SRV.slice(0, 1600), "setTimeout(() => { for (const k of fs.readdirSync('x')) if (!activeSessions.has(k)) fs.unlinkSync(k); }, 15000);", ...SRV.slice(1600)];
    const P = censusOf(planted);
    ok(P.bare.length === 1 && planted[P.bare[0] - 1].includes('fs.unlinkSync(k)'), `RED (a new timer planted that unlinks by the live set, no row): the census names it — line ${P.bare[0]}`, P.bare);
  }
} catch (e) {
  fail++; console.error('  ✗ the suite threw: ' + ((e && e.stack) || e));
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
