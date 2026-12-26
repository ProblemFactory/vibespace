#!/usr/bin/env node
// test-vault-run-grants-ends — ⑩'s later B-a14b legs (fb-5a9b87b6e8: AN APPROVAL THAT ENDED IS SAID AS ITSELF) of `vibespace-vault run`,
// moved word for word, in their old order, out of test-vault-run-grants (主开发 r11254 (2): the fast row past the bound, one small
// split; lane bl-tests-a, 2026-12-11), over the ONE world scripts/vault-run-world.mjs: r1700's take-backs (a burned run, an entry
// deleted, a store not yet read), the 8-hour «Always» over the use-grants store as a standing member, the start's catch-up of every
// «Always» card (replaced, revoked, a gone scope), the ✕ and the Save that tell a card, the standing allow, a failed delete's tell,
// the locked vault's window and the ended run's words.
// THE CUT (a section-clock probe, never lined): these legs read nothing ⑩'s earlier legs leave behind — each builds its own world.
// From ⑩'s head they read only the entry they ask for (M1), the second conversation (c8, over a world of its own here), the door's
// text (SRCf, SRCa), the one store writer (SW), the start's swept fact (startSwept: no other leg reads it, so it moved here) and
// untilFact (now the world's).
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';   // FIRST after node's own (§113)
import { REPO, R, pass, fail, ok, editAnchor, DOOR, VR, M, BIN, GHBIN, EventEmitter, ROWS, sourceOf, world, runAnswered, openRow, ENV, untilFact } from './vault-run-world.mjs';   // THE ONE WORLD of the four suites (B-54a9, 主开发 r4355; this split, r11254 (2))
console.log('⑩c THE ENDS OF AN APPROVAL (B-a14b: r1700, r1823 / r1834, r2175, r2230 — moved out of test-vault-run-grants ⑩)');
{
  // the start's catch-up of the «Always» cards (src/server/vault-run-door.js endGrants) is the For-you store's deferred step
  // (userTodos.whenRead): it has run once the store is read and none of its deferred steps still waits
  const startSwept = (w) => !w.userTodos._unread && !(w.userTodos._readWaiters || []).length;
  const w = await world();   // ⑩'s head: c8 is read over a world's caller (its cwd); nothing else here reads it
  const M1 = 'vault://mounts/m1/secretKey';   // ⑩'s head: the entry the legs ask for
  // B-a14b (fb-5a9b87b6e8): AN APPROVAL THAT ENDED IS SAID AS ITSELF — its later legs (the first ones stay in test-vault-run-grants)
  {
    const c8 = { ...w.caller, conversationId: 'conv-8', sessionKey: 'claude:conv-8', name: 'Lane Eight', scope: 'webui-8' };
    const SRCf = fs.readFileSync(path.join(REPO, 'src/server/vault-run-door.js'), 'utf8');   // ⑩'s B-a14b head: the door's text (its g0 is read there only)
    const SRCa = fs.readFileSync(path.join(REPO, 'src/server/vault-run-door.js'), 'utf8');
    const SW = R('src/store-writer.js').storeWriter();
    // r1700 (1), its take-back: a BURNED run (nothing ran — its run folder never made) gives its once-grant back, and takes back the
    // «used» its spend wrote: a restart then ends that live approval «restart», never «used». RED: no take-back ⇒ «used» said of a
    // run that never ran
    const burnedRestart = async (mod) => {
      const wb3 = await world(); let burn = false;
      wb3.door = wb3.mk(mod, { runRoot: () => (burn ? path.join(wb3.dir, 'run-never-made') : wb3.runRoot), timers: { set: () => 0, clear: () => { } } });
      const qb3 = wb3.door.request({ caller: c8, entry: M1, purpose: 'a run that burns, then a restart' });
      wb3.door.answerRequest(qb3.askId, { answer: 'once', reauthed: true, person: true });
      burn = true;
      const code = (await runAnswered(wb3, ENV('env'), { caller: c8 })).r.code;
      burn = false;
      const givenBack = [...wb3.door._grants.values()].filter((g) => g.conv === c8.scope && g.once).length;
      await SW.durable(path.join(wb3.dataDir, 'vault-grant-ends.json'));
      wb3.door = wb3.mk(mod, { timers: { set: () => 0, clear: () => { } } });   // THE RESTART
      const recOf = () => (wb3.userTodos.resolvedOf('vault-grant-ask') || []).find((x) => x.resolvedBy === 'granted');
      await untilFact(() => !!((recOf() || {}).resolvedFact || {}).endedAt, "the burned run's record has its end after the restart");
      return { code, givenBack, recordEnd: ((recOf() || {}).resolvedFact || {}).endedBy || null, listed: wb3.door.usesFor(c8).ended.map((e) => e.endedBy) };
    };
    const brs = await burnedRestart(DOOR);
    ok(brs.code === 'spawn_failed' && brs.givenBack === 1 && brs.recordEnd === 'restart' && brs.listed.join() === 'restart', `r1700 (1): a burned run takes back the «used» its spend wrote — the approval given back ends «restart» at the restart — ${JSON.stringify(brs)}`, brs);
    const mbrs = M.load('src/server/vault-run-door.js', anchored(SRCa, ' if (burned) for (const a of spent) unsayUse(a.g);', '', 'test-vault-run r1700: no take-back'), 'a14b-burned-restart');
    const brsR = await burnedRestart(mbrs);
    ok(brsR.code === 'spawn_failed' && brsR.recordEnd === 'used' && brsR.listed.join() === 'used', `RED control: no take-back on a burned run ⇒ the restart says «its one run was used» of a run that never ran — ${JSON.stringify(brsR)}`, brsR);
    // r1700 (2): an entry DELETED while a grant to it is live: the grant and its record end there («deleted», its own word — r1825); a later restart writes
    // no end for the entry and `uses` offers no «ask again» for it. RED: the delete that leaves the live grant ⇒ «restart» listed
    const deletedLive = async (mod) => {
      const wd2 = await world();
      wd2.door = wd2.mk(mod, { timers: { set: () => 0, clear: () => { } } });
      const qd = wd2.door.request({ caller: c8, entry: M1, purpose: 'an entry deleted meanwhile' });
      wd2.door.answerRequest(qd.askId, { answer: '8h', reauthed: true, person: true });
      const g = [...wd2.door._grants.values()].find((x) => x.conv === c8.scope), todoId = g ? g.todoId : null;
      const recEnd = () => (((wd2.userTodos.get(todoId) || {}).resolvedFact || {}).endedBy) || null;
      wd2.door._seen.set('pair-seen-r1700', { at: Date.now(), entries: ['mounts:m1#secretKey'] });   // a shape the owner allowed once this unlock, naming the entry
      const fe = wd2.door.forgetEntry('mounts:m1#secretKey');   // the entry deleted (the door's forget — both of the paste door's deletes call it: a free entry's and an agent's own)
      const afterForget = { grants: [...wd2.door._grants.values()].filter((x) => x.conv === c8.scope).length, recordEnd: recEnd(), seen: wd2.door._seen.has('pair-seen-r1700') };
      wd2.door = wd2.mk(mod, { timers: { set: () => 0, clear: () => { } } });   // THE RESTART
      await untilFact(() => !!recEnd(), "the deleted entry's record has its end (at the delete, or at the start)");   // the record has its end (at the delete, or at the start)
      return { todo: !!todoId, forgot: !!(fe && fe.ok), afterForget, recordEnd: recEnd(), listed: wd2.door.usesFor(c8).ended.map((e) => e.endedBy) };
    };
    const dlv = await deletedLive(DOOR);
    ok(dlv.todo && dlv.forgot && dlv.afterForget.grants === 0 && !dlv.afterForget.seen && dlv.afterForget.recordEnd === 'deleted' && dlv.recordEnd === 'deleted' && dlv.listed.length === 0, `r1700 (2): an entry deleted while a grant to it is live — the grant and its record end there («deleted», its own word — r1825); after a restart \`uses\` offers nothing for the gone entry — ${JSON.stringify(dlv)}`, dlv);
    const mdlv = M.load('src/server/vault-run-door.js', anchored(SRCa, "    for (const [p, g] of [...grants]) if (g && Array.isArray(g.entries) && g.entries.includes(key)) { grants.delete(p); grantEnded(g, why); dropped++; }\n", '', 'test-vault-run r1700: the delete leaves the live grant'), 'a14b-deleted-live');
    const dlvR = await deletedLive(mdlv);
    ok(dlvR.afterForget.grants === 1 && dlvR.recordEnd === 'restart' && dlvR.listed.join() === 'restart', `RED control: the delete that leaves the live grant ⇒ after a restart «restart» is listed for an entry that no longer exists — ${JSON.stringify(dlvR)}`, dlvR);
    const mdls = M.load('src/server/vault-run-door.js', anchored(SRCa, "    for (const [p, x] of [...seen]) if (x && Array.isArray(x.entries) && x.entries.includes(key)) { seen.delete(p); dropped++; }", '', 'test-vault-run r1700 read: the delete leaves the seen shape'), 'a14b-deleted-seen');
    const dlsR = await deletedLive(mdls);
    ok(dlsR.afterForget.seen && dlsR.afterForget.grants === 0, `RED control: the delete that leaves the seen shape ⇒ a shape the owner allowed for the gone entry outlives it (a value pasted later under the name would run it with no card) — ${JSON.stringify(dlsR.afterForget)}`, dlsR);
    // r1700 (3): a For-you store with NO whenRead that is not read yet (every noteFact refused): the start's sweep says ONE line for
    // all its records, their count named. RED: a line a record
    const sweepLog = async (mod) => {
      const wl3 = await world(), lines = [];
      const t1 = Date.now(), recs = [1, 2, 3].map((n) => ({ id: `rec-${n}`, status: 'done', resolvedBy: 'granted', action: { type: 'vault-grant-ask', askId: `ask-${n}` }, resolvedFact: { grantedFor: '8h', until: t1 + 3600e3, conv: c8.scope, entry: 'mounts:m1#secretKey', at: t1 - 1000, purpose: 'p' } }));
      const ut = new Proxy(wl3.userTodos, { get: (tt, k) => (k === 'whenRead' ? undefined : k === 'noteFact' ? () => { throw new Error('the For-you store is not read yet'); } : k === 'resolvedOf' ? (type) => (type === 'vault-grant-ask' ? recs.map((x) => ({ ...x })) : tt.resolvedOf(type)) : typeof tt[k] === 'function' ? tt[k].bind(tt) : tt[k]) });
      wl3.mk(mod, { userTodos: ut, log: (m) => lines.push(String(m)), timers: { set: () => 0, clear: () => { } } });
      const said = lines.filter((m) => /could not be ended at the start/.test(m));
      return { said: said.length, lines: said };
    };
    const swl = await sweepLog(DOOR);
    ok(swl.said === 1 && /^3 of 3 live approval record\(s\) could not be ended at the start \(the first: the For-you store is not read yet\)$/.test(swl.lines[0] || ''), `r1700 (3): a store not read yet refuses every record — ONE line for the whole sweep, its count named — ${JSON.stringify(swl)}`, swl);
    const mswl = M.load('src/server/vault-run-door.js', anchored(SRCa, "catch (e) { if (!failed++) why = (e && e.message) || String(e); }", "catch (e) { if (!failed++) why = (e && e.message) || String(e); log(`a live approval's record could not be ended at the start (${(e && e.message) || e})`); }", 'test-vault-run r1700: a line a record'), 'a14b-sweep-log');
    const swlR = await sweepLog(mswl);
    ok(swlR.said === 4, `RED control: a line a record ⇒ the log says it four times for three records — ${JSON.stringify({ said: swlR.said })}`, swlR);
    // B-a14b's last remainder (r1823/r1834) (2): the run card's 8-hour «Always» on the road WITH the use-grants store (the hub's one
    // wiring, src/server/mounts-plugins-wiring.js) is a STANDING member — this conversation × the card's hosts × until — the store's
    // own row; its record NAMES that member (principal + entries) and keeps the row's OWN until (one value). A restart ends nothing:
    // the start asks the row, the card stays live, the same command runs with no card. A ✕ of the member in the Vault window then
    // tells the card «revoked». On the road WITHOUT the store (memory: no production wiring) the restart did end it — «restart»,
    // and the command draws its card again. REDs: the release's stamp (the start that asks no row); the ✕ that tells no card
    const alwaysRestart = async (mod, { store = true } = {}) => {
      const VUGa = R('src/server/vault-use-grants.js'), GSa = R('src/server/grants-store.js'), FAa = R('src/foryou-actions.js');
      const wa = await world(), gsa = GSa.create({ memory: true });
      const uga = store ? VUGa.create({ grants: () => gsa, vault: wa.vault, dataDir: wa.dataDir, log: (m) => wa.logs.push(String(m)) }) : null;
      const mkA = () => (uga ? wa.mk(mod, { useGrants: uga, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) }) : wa.mk(mod));
      wa.door = mkA(); openRow(wa);
      const a8 = await runAnswered(wa, ['--env', 'T=vault://mounts/m1/secretKey', '--', 'curl', '-s', 'https://api.example.com/v1/a'], { answer: 'always', reauthed: true, ttl: '8h' });
      const cardId = a8.card ? a8.card.id : null;
      const f0 = ((cardId ? wa.userTodos.get(cardId) : null) || {}).resolvedFact || {};
      let rowUntil = false;
      if (uga && typeof f0.principal === 'string') { const m = (uga.publicFor('mounts:m1#secretKey').to || []).find((x) => x.principal === f0.principal); rowUntil = !!(m && (m.scopes || []).some((x) => Number(x.until) === Number(f0.until))); }
      wa.door = mkA();   // THE RESTART: a new door over the same data (and the same grants store)
      await untilFact(() => startSwept(wa), "the start's catch-up of the «Always» cards ran (the For-you store read, no deferred step waiting)");   // the start's sweeps have run
      const it = cardId ? wa.userTodos.get(cardId) : null, f = (it && it.resolvedFact) || {};
      const after = await runAnswered(wa, ['--env', 'T=vault://mounts/m1/secretKey', '--', 'curl', '-s', 'https://api.example.com/v1/b'], { answer: 'deny' });
      const out = { always: !!(a8.r && a8.r.ok && a8.a && a8.a.ok), alwaysFor: f.alwaysFor || null, named: typeof f0.principal === 'string' && Array.isArray(f0.entries) && f0.entries.includes('mounts:m1#secretKey'), rowUntil, recordEnd: f.endedBy || null, state: it ? FAa.decisionCard(it).state : null, ranNoCard: !!(after.r && after.r.ok) && !after.card, cardAgain: !!after.card };
      if (uga && typeof f0.principal === 'string') {   // the ✕ in the Vault window (the owner's take-back of that member)
        const tb = wa.door.takeBack({ id: 'mounts:m1#secretKey', principal: f0.principal, by: 'user' });
        const it2 = cardId ? wa.userTodos.get(cardId) : null;
        out.takeBack = { ok: !!(tb && tb.ok), recordEnd: ((it2 && it2.resolvedFact) || {}).endedBy || null, state: it2 ? FAa.decisionCard(it2).state : null };
      }
      return out;
    };
    const arc = await alwaysRestart(DOOR);
    ok(arc.always && arc.alwaysFor === '8h' && arc.named && arc.rowUntil && !arc.recordEnd && arc.state !== 'ended' && arc.ranNoCard, `B-a14b's last remainder (2): the run card's 8-hour «Always» with the use-grants store — its record names its member and keeps the row's own until; a restart ends nothing: the card stays live, the same command runs with no card — ${JSON.stringify(arc)}`, arc);
    ok(arc.takeBack && arc.takeBack.ok && arc.takeBack.recordEnd === 'revoked' && arc.takeBack.state === 'revoked', `(r1834) the member's ✕ in the Vault window ⇒ its card says «revoked», as the 1-hour window's does — ${JSON.stringify(arc.takeBack)}`, arc.takeBack);
    const marc = M.load('src/server/vault-run-door.js', anchored(SRCa, "const end = says === 'memory' ? (f.alwaysFor === '8h' ? 'restart' : null) : says === 'replaced' ? 'replaced' : says === 'gone' ? 'revoked' : null;", "const end = f.alwaysFor === '8h' ? 'restart' : null;", "test-vault-run r1834: the release's stamp (the start asks no row)"), 'a14b-always-restart');
    const arcR = await alwaysRestart(marc);
    ok(arcR.always && arcR.recordEnd === 'restart' && arcR.state === 'ended' && arcR.ranNoCard, `RED control: the release's stamp — the start that asks no row says «ended · restart» while the member still lets the command run with no card — ${JSON.stringify(arcR)}`, arcR);
    const marc2 = M.load('src/server/vault-run-door.js', anchored(SRCa, "    let toldA = 0; if (r && r.ok && scope !== 'window') { try { toldA = alwaysTakenBack(String(id), 'revoked', pk); } catch { } }", '    let toldA = 0;', 'test-vault-run r1834: the ✕ that tells no card'), 'a14b-always-takeback');
    const arcR2 = await alwaysRestart(marc2);
    ok(arcR2.takeBack && arcR2.takeBack.ok && !arcR2.takeBack.recordEnd && arcR2.takeBack.state !== 'revoked', `RED control: the ✕ that tells no card ⇒ the card still reads «always allowed» after the owner took its member back — ${JSON.stringify(arcR2.takeBack)}`, arcR2);
    const arm = await alwaysRestart(DOOR, { store: false });
    ok(arm.always && !arm.named && arm.recordEnd === 'restart' && arm.state === 'ended' && arm.cardAgain, `(r1834) the road WITHOUT the store (memory — no production wiring): the restart did end the 8-hour «Always»: «ended · restart», and the command draws its card again — ${JSON.stringify(arm)}`, arm);
    // (r1834's reads) a member whose END MOVED by a road that told no card (here: the store written directly — as a change made while
    // For you was held unread): the START, at For you's read, catches up what the row says — «replaced». RED: the start that tells
    // only the memory road (the read's third form) ⇒ the card keeps «always allowed» over a grant the row no longer says
    const alwaysMoved = async (mod, { shift = -3600e3 } = {}) => {
      const VUGm = R('src/server/vault-use-grants.js'), GSm = R('src/server/grants-store.js'), FAm = R('src/foryou-actions.js');
      const wm = await world(), gsm = GSm.create({ memory: true });
      const ugm = VUGm.create({ grants: () => gsm, vault: wm.vault, dataDir: wm.dataDir, log: (m) => wm.logs.push(String(m)) });
      const mkM = () => wm.mk(mod, { useGrants: ugm, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) });
      wm.door = mkM(); openRow(wm);
      const ID = 'mounts:m1#secretKey';
      const a8 = await runAnswered(wm, ['--env', 'T=vault://mounts/m1/secretKey', '--', 'curl', '-s', 'https://api.example.com/v1/a'], { answer: 'always', reauthed: true, ttl: '8h' });
      const cardId = a8.card ? a8.card.id : null;
      const recOf = () => ((cardId ? wm.userTodos.get(cardId) : null) || {});
      const f0 = recOf().resolvedFact || {}, pk = f0.principal, later = Number(f0.until) + shift;   // r2175 (1): EARLIER by default (a later move is held)
      const moved = ugm.addMember(ID, { kind: 'conversation', key: wm.caller.conversationId, name: 'Lane X' }, { hosts: ['api.example.com'], until: later, source: 'owner' });
      const scopesNow = ((ugm.publicFor(ID).to || []).find((x) => x.principal === pk) || {}).scopes || [];
      const before = (recOf().resolvedFact || {}).endedBy || null;   // nothing told it: the store was written directly
      wm.door = mkM();   // THE RESTART (its read)
      await untilFact(() => startSwept(wm), "the start's catch-up of the «Always» cards ran (the For-you store read, no deferred step waiting)");
      return { pressed: !!(a8.a && a8.a.ok), moved: !!(moved && moved.ok) && scopesNow.some((x) => Number(x.until) === later) && !scopesNow.some((x) => Number(x.until) === Number(f0.until)), before, end: (recOf().resolvedFact || {}).endedBy || null, state: FAm.decisionCard(recOf()).state };
    };
    const amv = await alwaysMoved(DOOR), amvL = await alwaysMoved(DOOR, { shift: 30 * 86400e3 });
    ok(amvL.pressed && amvL.moved && !amvL.end && amvL.state !== 'ended', `r2175 (1): a member whose end moved LATER with no card told: the start leaves the card «always allowed» — ${JSON.stringify(amvL)}`, amvL);
    ok(amv.pressed && amv.moved && !amv.before && amv.end === 'replaced' && amv.state === 'ended', `(r1834's reads) a member whose end moved EARLIER with no card told: the start catches up what the row says — «replaced» — ${JSON.stringify(amv)}`, amv);
    const mamv = M.load('src/server/vault-run-door.js', anchored(SRCa, " : says === 'replaced' ? 'replaced' : says === 'gone' ? 'revoked' : null;", ' : null;', 'test-vault-run r1834 read 4: the start that tells only the memory road'), 'a14b-always-moved');
    const amvR = await alwaysMoved(mamv);
    ok(amvR.moved && !amvR.end, `RED control: the start that tells only the memory road ⇒ the card keeps «always allowed» over a grant the row no longer says — ${JSON.stringify(amvR)}`, amvR);
    // (the fifth read) the start's catch-up of a GONE scope, on a 30-day card (any «Always», not the 8-hour one alone): its
    // member revoked in the store directly (a road that told no card — as one made while For you was held unread), then a
    // restart ⇒ «revoked». RED: the catch-up that leaves a gone scope unsaid
    const alwaysGone = async (mod, { locked = false } = {}) => {
      const VUGg = R('src/server/vault-use-grants.js'), GSg = R('src/server/grants-store.js'), FAg = R('src/foryou-actions.js');
      const wg = await world(), gsg = GSg.create({ memory: true });
      const ugg = VUGg.create({ grants: () => gsg, vault: wg.vault, dataDir: wg.dataDir, log: (m) => wg.logs.push(String(m)) });
      const mkG = () => wg.mk(mod, { useGrants: ugg, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) });
      wg.door = mkG(); openRow(wg);
      const ID = 'mounts:m1#secretKey';
      const c30 = await runAnswered(wg, ['--env', 'T=vault://mounts/m1/secretKey', '--', 'curl', '-s', 'https://api.example.com/v1/a'], { answer: 'always', reauthed: true, ttl: '30d' });
      const cardId = c30.card ? c30.card.id : null, recOf = () => ((cardId ? wg.userTodos.get(cardId) : null) || {}), f0 = recOf().resolvedFact || {};
      if (locked) ugg.addMember(ID, { kind: 'conversation', key: 'cid-made-up-other' }, { hosts: ['api.example.com'], source: 'owner' });   // …and the row stands on, for another conversation
      const rv = ugg.revoke(ID, f0.principal, { by: 'user' });   // the store written directly: no card told
      const before = (recOf().resolvedFact || {}).endedBy || null;
      if (locked) wg.vault.lock('restart');
      wg.door = mkG();   // THE RESTART (its read)
      await untilFact(() => startSwept(wg), "the start's catch-up of the «Always» cards ran (the For-you store read, no deferred step waiting)");
      return { pressed: !!(c30.a && c30.a.ok), alwaysFor: f0.alwaysFor || null, revoked: !!(rv && rv.ok), before, end: (recOf().resolvedFact || {}).endedBy || null, state: FAg.decisionCard(recOf()).state };
    };
    const agn = await alwaysGone(DOOR);
    ok(agn.pressed && agn.alwaysFor === '30d' && agn.revoked && !agn.before && agn.end === 'revoked' && agn.state === 'revoked', `(the fifth read) a 30-day card whose scope is gone with no card told: the start catches it up — «revoked» — ${JSON.stringify(agn)}`, agn);
    const magn = M.load('src/server/vault-run-door.js', anchored(SRCa, " : says === 'gone' ? 'revoked' : null;", ' : null;', 'test-vault-run r1834 read 5: the catch-up that leaves a gone scope unsaid'), 'a14b-always-gone');
    // …and with the vault LOCKED, as after every start: the members cannot be checked, and one that does not stand in the row is in no checked row either (RED: a row nobody can check is no news)
    const agL = await alwaysGone(DOOR, { locked: true }), agLR = await alwaysGone(M.load('src/server/vault-run-door.js', anchored(SRCa, "if (!p || p.unknown) return 'held';", "if (!p || p.unknown || p.unverified) return 'held';", 'a row nobody can check is no news'), 'always-gone-locked'), { locked: true });
    ok(agL.revoked && agL.end === 'revoked' && agLR.revoked && !agLR.end, `the start's catch-up of a scope that is gone says so while the vault is locked too, as it is after every start (RED control: a row that cannot be checked is no news ⇒ the card keeps «always allowed») — ${JSON.stringify([agL.end, agLR.end])}`, { agL, agLR });
    const agnR = await alwaysGone(magn);
    ok(agnR.revoked && !agnR.end, `RED control: the catch-up that leaves a gone scope unsaid ⇒ the 30-day card keeps «always allowed» after its member was taken back — ${JSON.stringify(agnR)}`, agnR);
    // another member's ✕ tells the card nothing; its entry DELETED (its row dropped first, then the door's forget) tells it
    // «deleted». RED: the forget that tells no «Always» card
    const alwaysOther = async (mod) => {
      const VUGo = R('src/server/vault-use-grants.js'), GSo = R('src/server/grants-store.js'), FAo = R('src/foryou-actions.js');
      const wo = await world(), gso = GSo.create({ memory: true });
      const ugo = VUGo.create({ grants: () => gso, vault: wo.vault, dataDir: wo.dataDir, log: (m) => wo.logs.push(String(m)) });
      wo.door = wo.mk(mod, { useGrants: ugo, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) }); openRow(wo);
      const ID = 'mounts:m1#secretKey';
      const a8 = await runAnswered(wo, ['--env', 'T=vault://mounts/m1/secretKey', '--', 'curl', '-s', 'https://api.example.com/v1/a'], { answer: 'always', reauthed: true, ttl: '8h' });
      const cardId = a8.card ? a8.card.id : null;
      const recOf = () => ((cardId ? wo.userTodos.get(cardId) : null) || {});
      const other = ugo.addMember(ID, { kind: 'conversation', key: 'conv-y', name: 'Lane Y' }, { hosts: ['api.example.com'], source: 'owner' });
      const tbY = wo.door.takeBack({ id: ID, principal: 'conversation:conv-y', by: 'user' });   // ANOTHER member's ✕
      const afterOther = (recOf().resolvedFact || {}).endedBy || null;
      const dropped = ugo.drop(ID, { by: 'user' });   // the entry deleted: its row first …
      const fe = wo.door.forgetEntry(ID);   // … then the door's forget
      return { pressed: !!(a8.a && a8.a.ok), other: !!(other && other.ok), tbY: !!(tbY && tbY.ok), afterOther, dropped: !!(dropped && dropped.ok), forgot: !!(fe && fe.ok), end: (recOf().resolvedFact || {}).endedBy || null, state: FAo.decisionCard(recOf()).state };
    };
    const aot = await alwaysOther(DOOR);
    ok(aot.pressed && aot.other && aot.tbY && !aot.afterOther && aot.dropped && aot.forgot && aot.end === 'deleted' && aot.state === 'ended', `(r1834's reads) another member's ✕ tells the card nothing; its entry deleted tells it «deleted» — ${JSON.stringify(aot)}`, aot);
    const mamv2 = M.load('src/server/vault-run-door.js', anchored(SRCa, "    try { alwaysTakenBack(key, 'deleted'); } catch { }", '', 'test-vault-run r1834 read: the forget that tells no «Always» card'), 'a14b-always-deleted');
    const aotR = await alwaysOther(mamv2);
    ok(aotR.forgot && !aotR.end, `RED control: the forget that tells no «Always» card ⇒ the card still reads «always allowed» for a deleted entry — ${JSON.stringify(aotR)}`, aotR);
    // (the fourth read) EVERY scope the card wrote: a card over TWO entries, then the ✕ of its member on ONE of them ⇒ «revoked»
    // (its command no longer runs as pressed). And the PRESS road: a second card over both entries pressed «Always» (30 days)
    // moves the first card's end ⇒ the first says «replaced»; a second card on the other entry alone leaves it. REDs: one listed
    // scope read as enough; the press that tells no card
    const twoEntries = async (mod, { second = null, firstTtl = '8h', secondTtl = '30d' } = {}) => {
      const VUGt = R('src/server/vault-use-grants.js'), GSt = R('src/server/grants-store.js'), FAt = R('src/foryou-actions.js');
      const wt = await world(), gst = GSt.create({ memory: true });
      const ugt = VUGt.create({ grants: () => gst, vault: wt.vault, dataDir: wt.dataDir, log: (m) => wt.logs.push(String(m)) });
      wt.door = wt.mk(mod, { useGrants: ugt, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) }); openRow(wt); openRow(wt, 'app-secrets:app1#item.0.1');
      const BOTH = ['--env', 'T=vault://mounts/m1/secretKey', '--env', 'U=vault://app-secrets/app1/item.0.1', '--', 'curl', '-s', 'https://api.example.com/v1/a'];
      const ONE = ['--env', 'T=vault://mounts/m1/secretKey', '--', 'curl', '-s', 'https://api.example.com/v1/a'];
      const APP = ['--env', 'U=vault://app-secrets/app1/item.0.1', '--', 'curl', '-s', 'https://api.example.com/v1/b'];
      const c1 = await runAnswered(wt, second ? ONE : BOTH, { answer: 'always', reauthed: true, ttl: firstTtl });
      const id1 = c1.card ? c1.card.id : null, recOf = () => ((id1 ? wt.userTodos.get(id1) : null) || {}), f1 = recOf().resolvedFact || {};
      let act = null;
      if (!second) act = wt.door.takeBack({ id: 'app-secrets:app1#item.0.1', principal: f1.principal, by: 'user' });   // the ✕ on ONE of its two entries
      else { const c2 = await runAnswered(wt, second === 'both' ? BOTH : APP, { answer: 'always', reauthed: true, ttl: secondTtl }); act = c2.a; }
      return { pressed: !!(c1.a && c1.a.ok), entries: Array.isArray(f1.entries) ? f1.entries.length : 0, act: !!(act && act.ok), end: (recOf().resolvedFact || {}).endedBy || null, state: FAt.decisionCard(recOf()).state };
    };
    const tw1 = await twoEntries(DOOR);
    ok(tw1.pressed && tw1.entries === 2 && tw1.act && tw1.end === 'revoked' && tw1.state === 'revoked', `(the fourth read) a card over two entries, the ✕ on one of them ⇒ «revoked» (its command no longer runs as pressed) — ${JSON.stringify(tw1)}`, tw1);
    const mtw = M.load('src/server/vault-run-door.js', anchored(SRCa, "    return missing ? 'gone' : moved ? 'replaced' : 'held';", "    return (missing < want.length * f.entries.slice(0, 64).length) ? 'held' : 'gone';", 'test-vault-run r1834 read 4: one listed scope read as enough'), 'a14b-two-entries');
    const tw1R = await twoEntries(mtw);
    ok(tw1R.act && !tw1R.end, `RED control: one listed scope read as enough ⇒ the card keeps «always allowed» after the ✕ on one of its entries — ${JSON.stringify(tw1R)}`, tw1R);
    const tw2 = await twoEntries(DOOR, { second: 'both', firstTtl: '30d', secondTtl: '8h' }), tw3 = await twoEntries(DOOR, { second: 'app' }), tw2L = await twoEntries(DOOR, { second: 'both' });
    ok(tw2L.pressed && tw2L.act && !tw2L.end && tw2L.state !== 'ended', `r2175 (1): a second press over both entries moving the first card's end LATER (8 hours ⇒ 30 days) ⇒ the first keeps «always allowed» — ${JSON.stringify(tw2L)}`, tw2L);
    ok(tw2.pressed && tw2.act && tw2.end === 'replaced' && tw2.state === 'ended' && tw3.pressed && tw3.act && !tw3.end, `(the fourth read) the PRESS road: a second card over both entries moves the first card's end ⇒ «replaced»; a second card on the other entry alone leaves it — ${JSON.stringify({ tw2, tw3 })}`, { tw2, tw3 });
    const mtp = M.load('src/server/vault-run-door.js', anchored(SRCa, "      try { for (const e of held.entries) alwaysTakenBack(String(e), 'revoked', held.principal); } catch { }", '', 'test-vault-run r1834 read 4: the press that tells no card'), 'a14b-press-tells');
    const tw2R = await twoEntries(mtp, { second: 'both', firstTtl: '30d', secondTtl: '8h' });
    ok(tw2R.act && !tw2R.end, `RED control: the press that tells no card ⇒ the first card keeps «always allowed (8 hours)» while its end is now the second press's — ${JSON.stringify(tw2R)}`, tw2R);
    // …and BOTH roads that take a member back from the row (the ✕ — takeBack; the Save — saveRow) tell the «Always» cards: a census
    // of the door's text (the Save's leg needs the page's row stamp). RED: the Save without it ⇒ the census names it
    const takeBackCensus = (src) => { const fnOf = (name) => { const i = src.indexOf(`  function ${name}(`); return i < 0 ? '' : src.slice(i, src.indexOf('\n  }\n', i)); }; return { takeBack: fnOf('takeBack').includes('alwaysTakenBack('), saveRow: fnOf('saveRow').includes('alwaysTakenBack('), press: fnOf('answer').includes('alwaysTakenBack('), standing: fnOf('answerRequest').includes('alwaysTakenBack('), forget: fnOf('forgetEntry').includes("alwaysTakenBack(key, 'deleted')") }; };
    const tbc = takeBackCensus(SRCa);
    ok(tbc.takeBack && tbc.saveRow && tbc.press && tbc.standing && tbc.forget, `(r1834 + its reads) every road that changes the row tells the cards it touches (the ✕, the Save, a second press, a standing Allow, a delete) — ${JSON.stringify(tbc)}`, tbc);
    const tbcR = takeBackCensus(anchored(SRCa, "    if (r && r.ok) { try { told += alwaysTakenBack(String(id)); } catch { } }", '', 'test-vault-run r1834: the Save that tells no card'));
    ok(tbcR.takeBack && !tbcR.saveRow, `RED control: the Save without it ⇒ the census names the Save road — ${JSON.stringify(tbcR)}`, tbcR);
    // (r1834's third read) THE CARD IS JUDGED BY ITS OWN SCOPES — the owner's Save through the Vault window («Who may use it…»):
    // one that MOVES the card's end ⇒ «replaced» (the card's own sentence no longer the row's); one that keeps the conversation
    // but leaves the card's host out ⇒ «revoked» (it no longer says more than the row). And a 1-hour window card whose entry is
    // DELETED ⇒ «deleted». REDs: the Save that tells no card (each); the delete that tells no window card
    const alwaysSaved = async (mod, { keepHost = true, shift = 3600e3 } = {}) => {
      const VUGs = R('src/server/vault-use-grants.js'), GSs = R('src/server/grants-store.js'), FAs = R('src/foryou-actions.js');
      const ws = await world(), gss = GSs.create({ memory: true });
      const ugs = VUGs.create({ grants: () => gss, vault: ws.vault, dataDir: ws.dataDir, log: (m) => ws.logs.push(String(m)) });
      ws.door = ws.mk(mod, { useGrants: ugs, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) }); openRow(ws);
      const ID = 'mounts:m1#secretKey';
      const a8 = await runAnswered(ws, ['--env', 'T=vault://mounts/m1/secretKey', '--', 'curl', '-s', 'https://api.example.com/v1/a'], { answer: 'always', reauthed: true, ttl: '8h' });
      const cardId = a8.card ? a8.card.id : null, f0 = ((cardId ? ws.userTodos.get(cardId) : null) || {}).resolvedFact || {};
      const later = Number(f0.until) + shift;
      const to = [{ kind: 'conversation', key: ws.caller.conversationId, hosts: keepHost ? ['api.example.com'] : ['other.example.org'], ...(keepHost ? { until: later } : {}) }];
      const sv = ws.door.saveRow(ID, { to }, { by: 'user', reauthed: true });
      const it = cardId ? ws.userTodos.get(cardId) : null;
      return { pressed: !!(a8.a && a8.a.ok), scopes: Array.isArray(f0.scopeHosts) && f0.scopeHosts.includes('api.example.com'), saved: !!(sv && sv.ok), code: sv && sv.code, end: ((it && it.resolvedFact) || {}).endedBy || null, state: it ? FAs.decisionCard(it).state : null };
    };
    const asv = await alwaysSaved(DOOR), asvE = await alwaysSaved(DOOR, { shift: -3600e3 }), asd = await alwaysSaved(DOOR, { keepHost: false });
    ok(asv.pressed && asv.scopes && asv.saved && !asv.end && asv.state !== 'ended', `r2175 (1): the owner's Save that moves the card's end LATER ⇒ the card keeps «always allowed» (the runs it said are still admitted) — ${JSON.stringify(asv)}`, asv);
    const mlat = M.load('src/server/vault-run-door.js', anchored(SRCa, 'if (e < c) moved++;', 'if (e !== c) moved++;', 'test-vault-run r2175 (1): any moved end read as replaced'), 'a14b-end-later');
    const asvL = await alwaysSaved(mlat);
    ok(asvL.saved && asvL.end === 'replaced', `RED control: any moved end read as «replaced» ⇒ the later end says «ended» while its runs are admitted — ${JSON.stringify(asvL)}`, asvL);
    ok(asvE.pressed && asvE.scopes && asvE.saved && asvE.end === 'replaced' && asvE.state === 'ended', `(r1834's third read) the owner's Save that moves the card's end EARLIER ⇒ the card says «replaced» — ${JSON.stringify(asvE)}`, asvE);
    ok(asd.pressed && asd.saved && asd.end === 'revoked' && asd.state === 'revoked', `(r1834's third read) the owner's Save that keeps the conversation but leaves the card's host out ⇒ «revoked» — ${JSON.stringify(asd)}`, asd);
    const masv = M.load('src/server/vault-run-door.js', anchored(SRCa, "    if (r && r.ok) { try { told += alwaysTakenBack(String(id)); } catch { } }", '', 'test-vault-run r1834 read 3: the Save that tells no card'), 'a14b-always-saved');
    const asvR = await alwaysSaved(masv, { shift: -3600e3 }), asdR = await alwaysSaved(masv, { keepHost: false });
    ok(asvR.saved && !asvR.end && asdR.saved && !asdR.end, `RED control: the Save that tells no card ⇒ both cards still read «always allowed» — ${JSON.stringify({ moved: asvR.end, left: asdR.end })}`, { asvR, asdR });
    // r2175 (4): THE STANDING ALLOW's tell, by behaviour — a standing approval over the card's host writes a scope with NO end (later
    // than any card's): the card keeps «always allowed», as the runs it said are still admitted. RED: any moved end read as
    // «replaced» ⇒ «ended» over a member that still admits
    const standingOver = async (mod) => {
      const VUGs2 = R('src/server/vault-use-grants.js'), GSs2 = R('src/server/grants-store.js'), FAs2 = R('src/foryou-actions.js');
      const wst = await world(), gss2 = GSs2.create({ memory: true });
      const ugs2 = VUGs2.create({ grants: () => gss2, vault: wst.vault, dataDir: wst.dataDir, log: (m) => wst.logs.push(String(m)) });
      wst.door = wst.mk(mod, { useGrants: ugs2, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) }); openRow(wst);
      const c30 = await runAnswered(wst, ['--env', 'T=vault://mounts/m1/secretKey', '--', 'curl', '-s', 'https://api.example.com/v1/a'], { answer: 'always', reauthed: true, ttl: '30d' });
      const cardId = c30.card ? c30.card.id : null, recOf = () => ((cardId ? wst.userTodos.get(cardId) : null) || {});
      const sq = await wst.door.request({ caller: wst.caller, entry: M1, purpose: 'a standing approval over the card host', standing: true, hosts: ['api.example.com', 'other.example.org'], cwd: wst.work });   // one host past the card's (the card's member already holds its own: a request for it alone is held already, nothing to ask)
      const sa = sq && sq.askId ? await wst.door.answerRequest(sq.askId, { answer: 'standing', reauthed: true, person: true }) : null;
      const m = (ugs2.publicFor('mounts:m1#secretKey').to || []).find((x) => x.principal === (recOf().resolvedFact || {}).principal);
      return { pressed: !!(c30.a && c30.a.ok), asked: sq ? (sq.askId ? 'card' : sq.code || sq.already || 'none') : null, allowed: !!(sa && sa.ok), noEnd: !!(m && (m.scopes || []).some((x) => x.kind === 'host' && x.until == null)), end: (recOf().resolvedFact || {}).endedBy || null, state: FAs2.decisionCard(recOf()).state };
    };
    const sto = await standingOver(DOOR);
    ok(sto.pressed && sto.allowed && sto.noEnd && !sto.end && sto.state !== 'ended', `r2175 (4): a standing Allow over the card's host (no end — later than the card's) ⇒ the card keeps «always allowed» — ${JSON.stringify(sto)}`, sto);
    const stoR = await standingOver(mlat);
    ok(stoR.allowed && stoR.end === 'replaced', `RED control: any moved end read as «replaced» ⇒ the standing Allow ends the card over a member that still admits — ${JSON.stringify(stoR)}`, stoR);
    const windowDeleted = async (mod) => {
      const VUGw = R('src/server/vault-use-grants.js'), GSw = R('src/server/grants-store.js'), FAw = R('src/foryou-actions.js');
      const ww = await world(), gsw = GSw.create({ memory: true });
      const ugw = VUGw.create({ grants: () => gsw, vault: ww.vault, dataDir: ww.dataDir, log: (m) => ww.logs.push(String(m)) });
      ww.door = ww.mk(mod, { useGrants: ugw, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }) }); openRow(ww);
      const ID = 'mounts:m1#secretKey';
      const sh = await runAnswered(ww, ['--env', 'T=vault://mounts/m1/secretKey', '--', 'bash', '-c', 'curl https://api.example.com'], { answer: null });
      const win = sh.card && sh.card.action && sh.card.action.window === true;
      const yes = sh.card ? await ww.door.answer(sh.card.action.askId, { answer: 'window', reauthed: true, person: true }) : null;
      await sh.r;
      const cardId = sh.card ? sh.card.id : null, f0 = ((cardId ? ww.userTodos.get(cardId) : null) || {}).resolvedFact || {};
      const dropped = ugw.drop(ID, { by: 'user' });   // the entry deleted: its row first …
      const fe = ww.door.forgetEntry(ID);   // … then the door's forget
      const it = cardId ? ww.userTodos.get(cardId) : null;
      return { offered: !!win, windowed: !!(yes && yes.ok) && f0.windowFor === '1h', dropped: !!(dropped && dropped.ok), forgot: !!(fe && fe.ok), end: ((it && it.resolvedFact) || {}).endedBy || null, state: it ? FAw.decisionCard(it).state : null };
    };
    const wdl = await windowDeleted(DOOR);
    ok(wdl.offered && wdl.windowed && wdl.dropped && wdl.forgot && wdl.end === 'deleted' && wdl.state === 'ended', `(r1834's third read) a 1-hour window card whose entry is DELETED ⇒ «deleted» — ${JSON.stringify(wdl)}`, wdl);
    const mwdl = M.load('src/server/vault-run-door.js', anchored(SRCa, "      if (f.windowFor) { if (!windows) continue; says = ", "      if (f.windowFor) { continue; says = ", 'test-vault-run r1834 read 3: the delete that tells no window card'), 'a14b-window-deleted');
    const wdlR = await windowDeleted(mwdl);
    ok(wdlR.windowed && wdlR.forgot && !wdlR.end, `RED control: the delete that tells no window card ⇒ it still reads «until HH:MM» for a deleted entry — ${JSON.stringify(wdlR)}`, wdlR);
    // r2230 (3) + (1): A FAILED DELETE's TELL, END TO END — a real run door holding a card over a FREE entry (pressed «Always», or the
    // 1-hour window) and a real paste door whose vault drop fails AFTER it dropped the entry's use row: the card reads ended
    // («revoked») at once — the 1-hour card too (the row took its window: this door refuses its runs). REDs: the paste door that
    // tells nothing on that road (the card keeps «always allowed» over a gone row); the tell that judges no 1-hour card (it keeps
    // «until HH:MM» to its hour's end)
    const FREE_ID = 'secrets:secret:r2230-free#secret', FREE = { entry: 'secret:r2230-free', field: 'secret', label: 'a pasted key', bytes: 30, v: 'free-pasted-value-0123456789ab' };
    const FREE_REF = ['vault://secrets', FREE.entry, FREE.field].join('/');   // its run ref, built (a literal reads to the secret scan as an assignment)
    const SRCp = fs.readFileSync(path.join(REPO, 'src/server/vault-paste-door.js'), 'utf8');
    const freeSources = () => { const rows = [...ROWS.secrets, FREE]; return { ...Object.fromEntries(Object.keys(ROWS).map((st) => [st, () => sourceOf(st)])), secrets: () => ({ vaultRows: () => rows.map(({ v, ...r }) => r), vaultReveal: (e, fl) => { const r = rows.find((x) => x.entry === e && x.field === fl); return r ? r.v : null; } }) }; };
    const failingDrop = (v) => new Proxy(v, { get: (t, k) => (k === 'secretDrop' ? () => ({ ok: false, code: 'store_failed' }) : (typeof t[k] === 'function' ? t[k].bind(t) : t[k])) });   // the vault whose drop fails
    const failedDeleteTold = async (kind, { mod = DOOR, pasteMod = R('src/server/vault-paste-door.js') } = {}) => {
      const VUGf = R('src/server/vault-use-grants.js'), GSf = R('src/server/grants-store.js'), FAf = R('src/foryou-actions.js');
      const wf = await world(), gsf = GSf.create({ memory: true });
      const ugf = VUGf.create({ grants: () => gsf, vault: wf.vault, dataDir: wf.dataDir, log: (m) => wf.logs.push(String(m)) });
      wf.door = wf.mk(mod, { useGrants: ugf, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }), sources: freeSources() }); openRow(wf, FREE_ID);
      const REF = ['--env', 'T=' + FREE_REF, '--'];
      let card = null, pressed = false;
      if (kind === 'always') { const c = await runAnswered(wf, [...REF, 'curl', '-s', 'https://api.example.com/v1/a'], { answer: 'always', reauthed: true, ttl: '30d' }); card = c.card; pressed = !!(c.a && c.a.ok); }
      else { const sh = await runAnswered(wf, [...REF, 'bash', '-c', 'curl https://api.example.com'], { answer: null }); card = sh.card; const yes = sh.card && sh.card.action && sh.card.action.window === true ? await wf.door.answer(sh.card.action.askId, { answer: 'window', reauthed: true, person: true }) : null; await sh.r; pressed = !!(yes && yes.ok); }
      const cardId = card ? card.id : null, recOf = () => ((cardId ? wf.userTodos.get(cardId) : null) || {});
      const before = FAf.decisionCard(recOf()).state, members = ((ugf.publicFor(FREE_ID) || {}).to || []).length;
      const paste = pasteMod.create({ vault: failingDrop(wf.vault), useGrants: ugf, vaultRun: wf.door, log: (m) => wf.logs.push(String(m)) });
      const d = paste.dropEntry('r2230-free', { by: 'user' });
      const it = recOf();
      return { kind, pressed, window: (it.resolvedFact || {}).windowFor || null, before, members, code: (d && d.code) || null, rowGone: !ugf.rowsOf(FREE_ID).length, end: (it.resolvedFact || {}).endedBy || null, state: FAf.decisionCard(it).state };
    };
    const fdA = await failedDeleteTold('always'), fdW = await failedDeleteTold('window');
    ok(fdA.pressed && fdA.members >= 1 && fdA.before === 'approved' && fdA.code === 'store_failed' && fdA.rowGone && fdA.end === 'revoked' && fdA.state === 'revoked'
      && fdW.pressed && fdW.window === '1h' && fdW.before === 'approved' && fdW.code === 'store_failed' && fdW.rowGone && fdW.end === 'revoked' && fdW.state === 'revoked',
      `r2230 (3) + (1): a delete that FAILED after its use row was dropped, end to end through the real run door — the «Always» card AND the 1-hour card read «revoked» at once — ${JSON.stringify({ fdA, fdW })}`, { fdA, fdW });
    const mpsl = M.load('src/server/vault-paste-door.js', anchored(SRCp, "if (vaultRun && typeof vaultRun.useRowDropped === 'function') { try { vaultRun.useRowDropped(rid); } catch { } }", '', 'test-vault-run r2230 (3): the failed delete that tells nothing'), 'a14b-fail-silent');
    const fdAR = await failedDeleteTold('always', { pasteMod: mpsl });
    ok(fdAR.pressed && fdAR.code === 'store_failed' && fdAR.rowGone && !fdAR.end && fdAR.state === 'approved', `RED control: the paste door that tells nothing on that road ⇒ the card keeps «always allowed» over a gone row — ${JSON.stringify(fdAR)}`, fdAR);
    const mrwd = M.load('src/server/vault-run-door.js', anchored(SRCa, "'revoked', null, { windows: true })", "'revoked', null, { windows: false })", 'test-vault-run r2230 (1): the failed delete tell that judges no 1-hour card'), 'a14b-fail-nowindow');
    const fdWR = await failedDeleteTold('window', { mod: mrwd });
    ok(fdWR.pressed && fdWR.window === '1h' && fdWR.code === 'store_failed' && fdWR.rowGone && !fdWR.end && fdWR.state === 'approved', `RED control: the tell that judges no 1-hour card ⇒ it keeps «until HH:MM» while its runs are refused — ${JSON.stringify(fdWR)}`, fdWR);
    // r2230's read (its SHOULD, cured): while the vault is LOCKED no window can be read (windowOf reads no members) — a 1-hour card
    // over two entries, told that the free one's row went (its delete failing, the row gone before by another road), keeps the other
    // entry's window: no news, never «revoked» over a window that still admits once unlocked. RED: the judge that reads windows while
    // locked (every window reads null ⇒ the card ends). Its other half: a card over the deleted entry ALONE ends «revoked», locked
    // too (RED: anything locked read as no news ⇒ it keeps «until HH:MM» over a deleted entry)
    const lockedWindow = async (mod, { alone = false } = {}) => {
      const VUGl = R('src/server/vault-use-grants.js'), GSl = R('src/server/grants-store.js'), FAl = R('src/foryou-actions.js');
      const wl = await world(), gsl = GSl.create({ memory: true });
      const ugl = VUGl.create({ grants: () => gsl, vault: wl.vault, dataDir: wl.dataDir, log: (m) => wl.logs.push(String(m)) });
      wl.door = wl.mk(mod, { useGrants: ugl, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }), sources: freeSources() }); openRow(wl); openRow(wl, FREE_ID);
      const sh = await runAnswered(wl, [...(alone ? [] : ['--env', 'T=vault://mounts/m1/secretKey']), '--env', 'U=' + FREE_REF, '--', 'bash', '-c', 'curl https://api.example.com'], { answer: null });
      const yes = sh.card && sh.card.action && sh.card.action.window === true ? await wl.door.answer(sh.card.action.askId, { answer: 'window', reauthed: true, person: true }) : null;
      await sh.r;
      const cardId = sh.card ? sh.card.id : null, recOf = () => ((cardId ? wl.userTodos.get(cardId) : null) || {});
      const f0 = recOf().resolvedFact || {};
      const gone = ugl.drop(FREE_ID, { by: 'user' });   // the free entry's row went by another road (unlocked, nothing told: the setup)
      const otherHolds = alone ? null : ugl.windowOf('mounts:m1#secretKey', f0.principal) === Number(f0.until);
      wl.vault.lock('test');
      const paste = R('src/server/vault-paste-door.js').create({ vault: failingDrop(wl.vault), useGrants: ugl, vaultRun: wl.door, log: (m) => wl.logs.push(String(m)) });
      const d = paste.dropEntry('r2230-free', { by: 'user' });
      const it = recOf();
      return { pressed: !!(yes && yes.ok), window: f0.windowFor || null, entries: (f0.entries || []).length, gone: !!(gone && gone.ok), otherHolds, code: (d && d.code) || null, end: (it.resolvedFact || {}).endedBy || null, state: FAl.decisionCard(it).state };
    };
    const lkw = await lockedWindow(DOOR);
    ok(lkw.pressed && lkw.window === '1h' && lkw.entries === 2 && lkw.gone && lkw.otherHolds && lkw.code === 'store_failed' && !lkw.end && lkw.state === 'approved', `r2230's read: a LOCKED vault — the 1-hour card over two entries, told of the one whose row went, keeps the other's window (no news) — ${JSON.stringify(lkw)}`, lkw);
    const mlkw = M.load('src/server/vault-run-door.js', anchored(SRCa, "vaultState() !== 'unlocked' ? String(e) !== id : ", '', 'test-vault-run r2230 read: the window judge that reads windows while locked'), 'a14b-locked-window');
    const lkwR = await lockedWindow(mlkw);
    ok(lkwR.pressed && lkwR.entries === 2 && lkwR.otherHolds && lkwR.end === 'revoked', `RED control: the judge that reads windows while locked ⇒ every window reads none and the card ends «revoked» over a window that still admits — ${JSON.stringify(lkwR)}`, lkwR);
    const lka = await lockedWindow(DOOR, { alone: true });
    ok(lka.pressed && lka.window === '1h' && lka.entries === 1 && lka.gone && lka.code === 'store_failed' && lka.end === 'revoked' && lka.state === 'revoked', `r2230's read, its other half: a LOCKED vault — a 1-hour card over the deleted entry ALONE ends «revoked» (its row went: no window left to it) — ${JSON.stringify(lka)}`, lka);
    const mlka = M.load('src/server/vault-run-door.js', anchored(SRCa, "vaultState() !== 'unlocked' ? String(e) !== id : ", "vaultState() !== 'unlocked' ? true : ", 'test-vault-run r2230 read: anything locked read as no news'), 'a14b-locked-alone');
    const lkaR = await lockedWindow(mlka, { alone: true });
    ok(lkaR.pressed && lkaR.entries === 1 && lkaR.code === 'store_failed' && !lkaR.end && lkaR.state === 'approved', `RED control: anything locked read as no news ⇒ the card over the deleted entry alone keeps «until HH:MM» — ${JSON.stringify(lkaR)}`, lkaR);
    // (r1825's readers) a once-grant whose run BURNS after its entry was DELETED — or after a NEW approval of its pair — while its
    // spawn was failing: nothing ran, so its record says that event's own word («deleted» / «replaced», at the event), never «used»;
    // it is not given back. A stand-in spawn returns a child with NO pid (the spawn's error comes after); the event lands in between.
    // REDs: the in-flight ending that says «used» whatever ran (at the delete; at the new approval)
    const { EventEmitter } = await import('node:events');
    const burnAfter = async (mod, { again = false } = {}) => {
      const wz = await world(), clk = { t: Date.now() }; let atEvent = null;
      const failing = () => {
        const c = new EventEmitter(); c.pid = undefined; c.stdout = null; c.stderr = null; c.stdin = null; c.kill = () => false;
        setTimeout(() => {
          clk.t += 1000; atEvent = clk.t;
          if (again) { const q2 = wz.door.request({ caller: c8, entry: M1, purpose: 'a new approval while the spawn fails' }); wz.door.answerRequest(q2.askId, { answer: '8h', reauthed: true, person: true }); }
          else wz.door.forgetEntry('mounts:m1#secretKey');
          setTimeout(() => c.emit('error', Object.assign(new Error('spawn ENOENT'), { code: 'ENOENT' })), 5);
        }, 5);
        return c;
      };
      wz.door = wz.mk(mod, { now: () => clk.t, spawnImpl: failing, timers: { set: () => 0, clear: () => { } } });
      const qz = wz.door.request({ caller: c8, entry: M1, purpose: 'a run whose spawn fails' });
      wz.door.answerRequest(qz.askId, { answer: 'once', reauthed: true, person: true });
      const g = [...wz.door._grants.values()].find((x) => x.conv === c8.scope && x.once), todoId = g ? g.todoId : null;
      const ra = await runAnswered(wz, ENV('env'), { caller: c8 });
      const f = ((todoId ? wz.userTodos.get(todoId) : null) || {}).resolvedFact || {};
      return { code: ra.r && ra.r.code, recordEnd: f.endedBy || null, atEvent: atEvent != null && Number(f.endedAt) === atEvent, givenBack: [...wz.door._grants.values()].some((x) => x.conv === c8.scope && x.once) };
    };
    const bad = await burnAfter(DOOR);
    ok(bad.code === 'spawn_failed' && bad.recordEnd === 'deleted' && bad.atEvent && !bad.givenBack, `(r1825) a run that burns after its entry was deleted mid-spawn — its record says «deleted» at the delete, never «used»; not given back — ${JSON.stringify(bad)}`, bad);
    const mbad = M.load('src/server/vault-run-door.js', anchored(SRCa, "{ if (g.ran) grantEnded(g, 'used'); else if (!g.pendingEnd) g.pendingEnd = { by: why, at: now() }; dropped++; }", "{ grantEnded(g, 'used'); dropped++; }", 'test-vault-run r1825: the delete says «used» whatever ran'), 'a14b-burn-deleted');   // stale-pins: kept — a RED control: the shape before this unit restored on purpose
    const badR = await burnAfter(mbad);
    ok(badR.code === 'spawn_failed' && badR.recordEnd === 'used', `RED control: the delete that says «used» whatever ran ⇒ the record says the one run was used, for a run that never ran — ${JSON.stringify(badR)}`, badR);
    const baa = await burnAfter(DOOR, { again: true });
    ok(baa.code === 'spawn_failed' && baa.recordEnd === 'replaced' && baa.atEvent && !baa.givenBack, `(r1825) a run that burns after a new approval of its pair came mid-spawn — its record says «replaced» at the new approval, never «used» — ${JSON.stringify(baa)}`, baa);
    const mbaa = M.load('src/server/vault-run-door.js', anchored(SRCa, "{ if (g.ran) grantEnded(g, 'used'); else if (!g.pendingEnd) g.pendingEnd = { by: 'replaced', at: now() }; } }", "grantEnded(g, 'used'); }", 'test-vault-run r1825: the new approval says «used» whatever ran'), 'a14b-burn-replaced');   // stale-pins: kept — a RED control: the shape before this unit restored on purpose
    const baaR = await burnAfter(mbaa, { again: true });
    ok(baaR.code === 'spawn_failed' && baaR.recordEnd === 'used', `RED control: the new approval that says «used» whatever ran ⇒ «used» for a run that never ran — ${JSON.stringify(baaR)}`, baaR);
    // …and EVERY end the door can say has the agent CLI's words (data/bin/vibespace-vault `uses`): a census of the two lists.
    // RED: the CLI without the restart's words
    const endsSaidOf = (src) => { const m = /ENDS_SAID = new Set\(\[([^\]]*)\]\)/.exec(src); return m ? [...m[1].matchAll(/'([a-z]+)'/g)].map((x) => x[1]) : null; };
    const cliHowOf = (src) => { const m = /const how = \{([^}]*)\};/.exec(src); return m ? [...m[1].matchAll(/([a-z]+): '/g)].map((x) => x[1]) : null; };
    const CLIsrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-vault'), 'utf8');
    const saidAll = (doorSrc, cliSrc) => { const said = endsSaidOf(doorSrc) || [], how = cliHowOf(cliSrc) || []; return { said, how, unsaid: said.filter((k) => !how.includes(k)) }; };
    const cz = saidAll(SRCa, CLIsrc), czR = saidAll(SRCa, anchored(CLIsrc, ", restart: 'the hub restarted (the vault locks at each start)'", '', 'test-vault-run B-a14b remainder: the CLI without the restart'));
    const fallbackOf = (said) => said.filter((k) => /^it ended at /.test(VR.endedWhy({ by: k, at: '2026-11-21T12:00:00.000Z' })));   // an end the door says with no words of its own
    cz.wordless = fallbackOf(cz.said); cz.probe = fallbackOf(['gone']);   // the probe proves itself: an end with no words of its own IS found
    ok(cz.said.includes('restart') && cz.said.length >= 4 && cz.unsaid.length === 0 && cz.wordless.length === 0 && cz.probe.join() === 'gone', `B-a14b's remainder: every end the door can say has the agent CLI's words and its own words in the refusal — ${JSON.stringify(cz)}`, cz);
    ok(czR.unsaid.join() === 'restart', `RED control: the CLI without the restart's words ⇒ named — ${JSON.stringify(czR)}`, czR);
    // r13 should (the readers of batch 52): an approval the user gave while the entry was ALREADY switched OFF — its end is said
    // as itself (the OFF came before it: not the news) AND the switch as it is: «the entry itself is switched off (it already was
    // when they approved)», never «the entry was not switched off» (the door's `off` on the ended fact)
    const offFirst = async (mod) => {
      const wo = await world(), heldO = []; let clk = Date.now();   // r14 (主开发's read): the door's OWN clock orders the OFF and the approval — never a real wait
      wo.door = wo.mk(mod, { timers: { set: (fn, ms) => { heldO.push({ fn, ms }); return heldO.length; }, clear: () => { } }, now: () => clk });
      openRow(wo); wo.door.setRunnable({ id: 'mounts:m1#secretKey', on: false });   // the owner switched the entry OFF first
      clk += 1000;   // the approval comes a second AFTER the OFF on the door's clock (offAt < the grant's at)
      const qo = wo.door.request({ caller: c8, entry: M1, purpose: 'one upload' });
      wo.door.answerRequest(qo.askId, { answer: 'once', reauthed: true, person: true });
      const ro = await runAnswered(wo, ENV('env'), { caller: c8 });
      const again = await wo.door.run({ caller: c8, args: ENV('env'), cwd: wo.work });
      return { ran: !!(ro.r && ro.r.ok), code: again.code, words: again.words || '' };
    };
    const of1 = await offFirst(DOOR);
    ok(of1.ran && of1.code === 'grant_expired' && /its one run was used at \d{4}-\d\d-\d\d \d\d:\d\d UTC/.test(of1.words) && /the entry itself is switched off \(it already was when they approved\): ask them again/.test(of1.words) && !/was not switched off/.test(of1.words),
      'r13: a once-approval given while the entry was OFF, then spent ⇒ grant_expired says the end AND «the entry itself is switched off (it already was when they approved)» — never «the entry was not switched off»', of1);
    const offPlant = ', ...(suspended ? { off: true } : {})';
    const offN = SRCf.split(offPlant).length - 1;
    ok(offN === 1, 'the RED control\'s plant is where it claims: the door\'s `off` on the ended fact, once', offN);
    const mo = offN === 1 ? M.load('src/server/vault-run-door.js', editAnchor(SRCf, offPlant, '', "src/server/vault-run-door.js"), 'endoff') : null;
    const ro2 = mo ? await offFirst(mo) : null;
    ok(!!(mo && ro2 && ro2.code === 'grant_expired' && /the entry was not switched off/.test(ro2.words)), 'RED control: the door without `off` (the batch\'s shape) ⇒ the agent reads «the entry was not switched off» over an entry that IS off', ro2);
  }
}

try { fs.chmodSync(BIN, 0o755); } catch { }   // the read-only bin given back (the scratch dir is removed)
try { fs.chmodSync(GHBIN, 0o755); } catch { }   // B-f1d3: GHBIN too — left 0555 its gh could not be unlinked and the scratch dir outlived the suite (the test machine's LEFTOVERS)
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass})`);
process.exit(fail ? 1 : 0);
