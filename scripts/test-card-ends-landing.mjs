#!/usr/bin/env node
// test-card-ends-landing — FAST (in-process: a real vault engine, the real grants store on a disk the suite holds, the run door, the paste door, the For-you store; the runs start fake tools).
// A CARD ENDS BY WHAT CAME OF THE RIGHT IT GAVE (row B-574d, 主开发 r17816). The grants store answers from memory and its write lands later, and a write that the disk refuses is taken back. Each door that
// ended its card, its record or the agent's receipt in the turn of the press said a thing the disk could still take away: «always allowed» over a permission that nobody has. Now:
//   ① a run's «Always» and «Allow for 1 hour»: the run goes at the press; the card stands without buttons while the permission is being saved, and ends as pressed once it is, or as allowed this time ·
//   ② a standing request's Allow has no run behind it: not saved, the card can be answered again, and the switch it turned on is off again · ③ a website login typed with the tick, and one already in the vault: the
//   login is stored either way, and the receipt says what the conversation may do · ④ what happens in between: ended by another road, the vault locked, a second press, taken back · (⑤ a hub that ends in between: test-card-ends-restart)
//   ⑥ a value stored under a name whose deletion waits · ⑦ the disk refuses the switches' own file, with the permission's or alone (both go by the store writer: 主开发 r18248); what is remembered of a run, the host a value may go to, and an entry that made room, each behind the landing ·
//   ⑧ the census: who writes a right and ends a card
// The card of an automation key: scripts/test-automation-key-writes.mjs ②. A write is held till it is lifted, or refused, by the file's name, never by a clock. Beside each rule the product without it, red.
// Run: node scripts/test-card-ends-landing.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { asked, until } from './lib/held-grants.mjs';
import { REPO, DF, PF, EF, JF, SF, ok, report, HOLD, srcOf, copy, H, turn, RUNS, PW, VALUE, CID, OTHER, SITE, world, endOf, notes, said, pressed, show, cardRun, answerRun, CURL, SHELL, STAND, standingFor, standing, holds, answerStanding } from './lib/card-ends-world.mjs';

console.log('① a run\'s card: the run goes at the press, and the card ends by what came of its standing half');
{
  const ALWAYS = "if (so && so.landed) return goesNow(q, so, { fact, said, what: 'always'", HOUR = "if (so.landed) return goesNow(q, so, { fact, said, what: 'window'";
  const SECOND = copy('src/user-todos.js', 'saving-said-second', ['const no = savingRefusal(item, status, by) || decisionRefusal(item, status, by)', 'const no = decisionRefusal(item, status, by) || savingRefusal(item, status, by)']).UserTodoManager;
  const MANY = copy('src/user-todos.js', 'many-ask-the-row-first', ["      if (savingRefusal(item, status, by)) continue;", '']).UserTodoManager;
  for (const [name, argv, answer, line, by, tail] of [['«Always»', CURL, 'always', ALWAYS, 'always', 'the standing permission could not be saved, so you will be asked again next time'], ['«Allow for 1 hour»', SHELL, 'window', HOUR, 'always', 'the 1-hour permission could not be saved, so you will be asked again next time']]) {
    const older = (w, x) => [w.userTodos.constructor, SECOND].map((T) => { try { return T.prototype.setStatus.call(w.userTodos, x.card.id, 'done').status; } catch (e) { return e.code; } }).concat([w.userTodos.constructor, MANY].map((T) => { const r = T.prototype.setStatusMany.call(w.userTodos, [x.card.id], 'done'); return `${r.changed.length}+${r.decisions.length}`; })).join(' '), lands = pressed(cardRun(argv), answerRun(answer), { meanwhile: older }), fails = pressed(cardRun(argv), answerRun(answer), { lands: false }), RED = copy(DF, `${answer}-ends-at-once`, [line, line.replace(/^if \([^)]*\)/, 'if (false)')]);
    const [a, b, c] = await Promise.all([lands(), fails(), fails({ D: RED })]);
    ok(a.x.b.r.ok === true && a.then === 'waiting, open (no answers, being saved)', `${name}: the run has ended while the disk still holds the permission, and the card stands without buttons and says that it is being saved`, show(a));
    ok(a.other === 'ask_saving decision_row 0+0 0+1', '…an older page\'s ✓ on it meanwhile is refused by that name, and «Mark all seen» passes it by (RED, the row\'s own law asked first: the one is told that only its buttons end it, the other that a decision is left, and it has no buttons)', a.other);
    ok(a.says === (answer === 'window' ? 'window' : 'always') && a.end === by && a.mem === CID && a.disk === CID, '…it lands: the card ends as it was pressed, and the permission is on the disk', show(a));
    ok(b.x.b.r.ok === true && b.says === `allowed without ${answer}` && b.end === `allowed «${tail}»` && b.mem === '-' && b.disk === '-', '…it does not: the run ran, the card ends as allowed this time and says in one sentence what was not saved', show(b));
    ok(c.then === 'answered, always' && c.end === 'always' && c.mem === '-' && c.disk === '-', 'RED (the end in the turn of the press): the record says that it is always allowed, and nobody is', show(c));
    const again = await H.leg(async () => { const w = await world(), x = await cardRun(argv)(w); w.g.lands(); w.g.fails(true); const r = await asked(() => answerRun(answer)(w, x)); await x.b.p; w.g.lands(); const n = await w.run(argv); return `${said(r)} | ${n.card ? 'asks again' : `ran: ${n.r.ok} ${n.r.by || n.r.code}`}`; })();
    ok(again === `allowed without ${answer} | asks again`, '…and the next run asks again, as the sentence says', again);
  }
}

console.log('② a standing request: no run behind it, so the card can be answered again');
{
  const RED = copy(DF, 'standing-ends-at-once', [STAND, 'return end();']), SWITCH = copy(DF, 'the-switch-stays', ['        pressBack(press);\n      };', '      };']);
  const [a, b, c, d] = await Promise.all([pressed(standing, answerStanding)(), ...[{}, { D: RED }, { D: SWITCH }].map((m) => pressed(standing, answerStanding, { lands: false })(m))]);
  ok(a.then === 'waiting, open (no answers, being saved)' && a.says === 'granted' && a.end === 'granted' && a.disk === CID && a.on === 'on' && a.notes === '1, then 0', 'it lands: the card waited without buttons, and ends as granted with the entry\'s switch on; the note of what the press changed has left the switches\' file', show(a));
  ok(b.says === 'not_written' && b.end === 'open (answers)' && b.mem === '-' && b.disk === '-' && b.on === 'off' && b.notes === '1, then 0', 'it does not: nothing is given, the switch that the press turned on is off again with its note gone, and the card can be answered again', show(b));
  ok(c.then === 'answered, granted' && c.end === 'granted' && c.mem === '-', 'RED (the end in the turn of the press): granted, and nobody holds anything', show(c));
  ok(d.end === 'open (answers)' && d.mem === '-' && d.on === 'on', 'RED (only the permission goes back): the entry stays switched on for a press that came to nothing', show(d));
  const twice = await H.leg(async () => { const w = await world(), x = await standing(w); w.g.lands(); w.g.fails(true); const one = said(await asked(() => answerStanding(w, x))); w.g.lands(); const two = said(await asked(() => answerStanding(w, x))); w.g.lands(); return `${one} | ${two} ${endOf(w, x.card)} ${w.rowOnDisk()} ${w.isOn()}`; })();
  ok(twice === `not_written | granted granted ${CID} on`, '…answered again once the disk takes writes: granted, on the disk, and switched on', twice);
}

console.log('③ a website login given with «Let it sign in»: stored either way, and each word says what the conversation may do');
{
  const ask = async (w) => { const q = w.paste.request({ caller: w.caller(), words: 'the shop login', purpose: 'to read the orders', kind: 'login', hosts: SITE }); if (!q.ok) throw new Error(`the harness: ${q.code}`); return { card: { ...w.open('secret-request') }, id: q.requestId }; };
  const typed = (w, x) => w.paste.answer(x.id, { answer: 'store', person: true, login: { username: 'owner', password: VALUE, allow: true } }), saved = async (w) => { const r = w.logins.addOwn({ origin: 'https://desk.example.test', username: 'owner', password: VALUE, expect: 'new' }, { who: 'user' }); if (!r.ok) throw new Error(`the harness: ${r.code}`); return { ...(await ask(w)), name: r.name }; }, picks = (w, x) => w.paste.answer(x.id, { answer: 'store', person: true, login: { useLogin: x.name, allow: true } });
  const RED = copy(PF, 'a-login-ends-at-once', ['if (!g || !g.ok || a.none) return end(!!(g && g.ok));', 'return end(!!(g && g.ok));']), rows = (w) => w.g.g.rowsOfDoor('browser-login').length, may = (r) => /allowed THIS conversation to sign in/.test(r.w.told[0].text), couldNot = (r) => /the permission could not be written/.test(r.w.told[0].text);
  for (const [name, form, press] of [['typed on the card', ask, typed], ['one already in the vault', saved, picks]]) {
    const meanwhile = (w) => `${w.told.length} receipts`, [a, b, c] = await Promise.all([pressed(form, press, { meanwhile })(), ...[{}, { P: RED }].map((m) => pressed(form, press, { lands: false, meanwhile })(m))]);
    ok(a.then === 'waiting, open (no answers, being saved)' && a.other === '0 receipts' && a.says === 'stored and allowed' && a.end === 'stored' && a.w.told.length === 1 && may(a) && rows(a.w) === 1, `${name}: the card and the agent's receipt wait for the disk; it lands, and both say that it may sign in`, { ...show(a), text: a.w.told.map((e) => e.text) });
    ok(b.says === 'stored and not allowed' && b.end === 'stored' && b.w.told.length === 1 && rows(b.w) === 0 && couldNot(b) && b.w.vault.secretNames().some((s) => /^web-login:/.test(s.name)), '…it does not: the login is in the vault, nobody may sign in with it, and the receipt says so', { ...show(b), text: b.w.told.map((e) => e.text) });
    ok(c.other === '1 receipts' && c.says === 'stored and allowed' && rows(c.w) === 0 && may(c), 'RED (the end in the turn of the press): the agent is told that it may sign in, and it may not', { ...show(c), text: c.w.told.map((e) => e.text) });
  }
  // …and what happens while it is being saved: a second press and a no, a lock, and the card ended by another road
  const lockIt = (w) => { w.vault.lock(); return w.vault.state(); }, shutIt = (w, x) => { w.userTodos.setStatus(x.card.id, 'done', 'ask-over'); return 'shut'; }, twice = async (w, x) => `${(await typed(w, x)).code} ${(await w.paste.answer(x.id, { answer: 'deny', person: true })).code}`;
  const [tw, lk, lkRed, sh, shRed] = await Promise.all([pressed(ask, typed, { meanwhile: twice })(), pressed(ask, typed, { meanwhile: lockIt })(), pressed(ask, typed, { meanwhile: lockIt })({ P: copy(PF, 'a-lock-withdraws-it', ["for (const q of [...open.values()]) if (!q.saving) settle(q, 'withdrawn'", "for (const q of [...open.values()]) settle(q, 'withdrawn'"]) }), pressed(ask, typed, { meanwhile: shutIt })(), pressed(ask, typed, { meanwhile: shutIt })({ P: copy(PF, 'nobody-asks-whether-it-stands', ['if (open.get(id) === q) return end(r.ok);', 'return end(r.ok);']) })]);
  ok(tw.other === 'ask_saving ask_saving' && tw.end === 'stored' && rows(tw.w) === 1, 'a login on its way: a second press and a no are told that it is being saved, and the first press stands', show(tw));
  ok(lk.end === 'stored' && lk.says === 'stored and allowed' && lkRed.end === 'vault_locked', '…the vault is locked meanwhile: the press came first, so it ends as stored (RED: the lock withdraws it)', { lk: show(lk), lkRed: show(lkRed) });
  ok(sh.says === 'stored and not allowed' && sh.end === 'ask-over' && rows(sh.w) === 0 && rows(shRed.w) === 1, '…its card is ended by another road meanwhile: the login is stored, and the permission is taken back although it landed (RED: a card that is over has let it sign in)', { sh: show(sh), shRed: show(shRed) });
}

console.log('④ what happens while it is being saved');
{
  const second = await pressed(standing, answerStanding, { meanwhile: (w, x) => `${answerStanding(w, x).code} ${w.door.answerRequest(x.card.action.askId, { answer: 'deny' }).code}` })();
  ok(second.other === 'ask_saving ask_saving' && second.says === 'granted' && second.disk === CID, 'a second press, and a no, are told that it is being saved, and the first press stands', show(second));
  const closed = await pressed(standing, answerStanding, { meanwhile: (w, x) => { w.userTodos.setStatus(x.card.id, 'done', 'ask-over'); return w.isOn(); } })();
  ok(closed.says === 'ask_settled' && closed.mem === '-' && closed.disk === '-' && closed.on === 'off', 'the card ended by another road meanwhile: the later act stands, and the permission and the switch are taken back although it landed', show(closed));
  const STILL = copy(DF, 'nobody-asks-whether-it-is-open', ['const open = still();', 'const open = true;']), closedRed = await pressed(standing, answerStanding, { meanwhile: (w, x) => { w.userTodos.setStatus(x.card.id, 'done', 'ask-over'); return w.isOn(); } })({ D: STILL });
  ok(closedRed.disk === CID && closedRed.on === 'on', 'RED (nobody asks whether the card is still open): a request that is over has given its permission', show(closedRed));
  const lock = (w) => { w.vault.lock(); return w.vault.state(); }, lockLands = await pressed(standing, answerStanding, { meanwhile: lock })(), lockFails = await pressed(standing, answerStanding, { lands: false, meanwhile: lock })();
  ok(lockLands.says === 'granted' && lockLands.end === 'granted' && lockLands.disk === CID, 'the vault is locked meanwhile and it lands: granted, for the press came first', show(lockLands));
  const unlocked = async (lands, mods) => H.leg(async () => { const w = await world(mods), x = await standing(w); w.g.lands(); w.g.hang(); const p = asked(() => answerStanding(w, x)); await w.g.hangs(); lock(w); if (!lands) w.g.S.failOn('grants.json', true); w.g.lift(); const s = said(await p); w.g.lands(); await w.vault.unlock(PW); return `${s} ${endOf(w, x.card)} ${w.isOn()}, ${notes(w)} notes`; })();
  const [un, unRed, kp, kpRed] = await Promise.all([unlocked(false), unlocked(false, { D: copy(DF, 'the-switch-is-forgotten', ['if (!d) { owed.push(() => pressBack(press)); return; }', 'if (!d) return;']) }), unlocked(true), unlocked(true, { D: copy(DF, 'the-note-is-forgotten', ['if (!d) { owed.push(() => pressKept(press)); return; }', 'if (!d) return;']) })]);
  ok(lockFails.says === 'vault_locked' && lockFails.end === 'vault_locked' && un === 'vault_locked vault_locked off, 0 notes' && unRed === 'vault_locked vault_locked on, 1 notes', 'locked meanwhile and it does not land: the card is withdrawn as at any lock, and the switch goes back at the next unlock (RED: nobody owes it, and the entry stays switched on)', { un, unRed, lockFails: show(lockFails) });
  ok(kp === 'granted granted on, 0 notes' && kpRed === 'granted granted on, 1 notes', 'locked meanwhile and it lands: at the next unlock the entry is on and the note of the press goes (RED: it stays in the file, and a later start judges by the rows of that day a press that was kept)', { kp, kpRed });
  // …and the unlock itself waits for none of it: what it ends there was pressed before, and another write of the permissions may hang by then
  const quick = H.leg(async (mods) => { const w = await world(mods), x = await standing(w); w.g.lands(); w.g.hang(); const p = asked(() => answerStanding(w, x)); await w.g.hangs(); lock(w); w.userTodos.setStatus(x.card.id, 'done', 'ask-over'); w.g.lift(); await p; w.g.lands(); w.g.hang(); let a = null; const u = asked(async () => ({ ok: (await w.vault.unlock(PW)).ok, outcome: 'unlocked' })).then((r) => { a = r; }); await w.g.hangs(); await turn(); await turn(); const early = a ? said(a) : 'waiting'; w.g.lift(); await u; w.g.lands(); return `${early} | ${w.rowOnDisk()} ${w.isOn()}`; });
  const ql = await Promise.all([quick(), quick({ D: copy(DF, 'the-unlock-waits-too', ['vault.onUnlock(() => GS.unasked(() => { for (const end of owed.splice(0)) end(); }));', 'vault.onUnlock(() => { for (const end of owed.splice(0)) end(); });']) })]);
  ok(ql[0] === 'unlocked | - off' && ql[1] === 'waiting | - off', 'an unlock takes back what a closed card had given, and is answered before the disk has that (RED: the person waits for the disk at their password)', ql);
  // two conversations press at one entry, and the first one's card is closed: the switch stays for the other one, and goes back where that one is not saved either
  const two = H.leg(async (lands) => {
    const w = await world(), x = await standing(w), y = await standingFor(OTHER)(w);
    w.g.lands(); w.g.hang(); const one = asked(() => answerStanding(w, x)); await w.g.hangs(); w.userTodos.setStatus(x.card.id, 'done', 'ask-over'); const other = asked(() => answerStanding(w, y)); await turn(); w.g.next(); await w.g.hangs(); await turn(); const mid = w.isOn(); if (!lands) w.g.S.failOn('grants.json', true); w.g.lift(); const r = said(await one), s = said(await other); w.g.lands();
    return `${r}, ${mid} | ${s} | ${w.rowOnDisk()} ${w.isOn()}`;
  }), tw = await Promise.all([two(true), two(false)]);
  ok(tw[0] === `ask_settled, on | granted | ${OTHER} on` && tw[1] === '503 not_written, on | not_written | - off', 'two requests on one entry, the first one over while both are being saved: the second keeps its permission and the switch, or, not saved either, the entry is off as before the two (and whoever pressed first hears that what was taken back is not off the disk yet)', tw);
  // …and one conversation's two presses there: what is taken back of the first one takes the second one's along, so that one is not said to stand
  const same = H.leg(async (mods) => {
    const w = await world(mods); w.door.setRunnable({ id: w.id, on: true, reauthed: true }); const x = await standingFor(CID, 'other.example')(w), b = await w.run(CURL);
    w.g.lands(); w.g.hang(); const one = asked(() => answerStanding(w, x)); await w.g.hangs(); w.userTodos.setStatus(x.card.id, 'done', 'ask-over'); const other = asked(() => answerRun('always')(w, b)); await b.p; await turn(); w.g.lift(); const r = `${said(await one)} | ${said(await other)}`; w.g.lands();
    return `${r} | ${w.rowOnDisk()}`;
  }), sm = await Promise.all([same(), same({ D: copy(DF, 'nobody-tells-the-other-press', ['o.taken.add(id); }), takeBack(', 'void 0; }), takeBack(']) })]);
  ok(sm[0] === 'ask_settled | allowed without always | -' && sm[1] === 'ask_settled | always | -', 'one conversation presses twice there, and the first card is over meanwhile: the second one hears that its permission was not kept (RED: «always», and nobody holds it)', sm);
  // three presses of one conversation there: what the first one's closed card takes back is taken once, and the third press, made after it, stands (the first one's answer waits till that is off the disk)
  const third = H.leg(async (mods) => {
    const w = await world(mods); w.door.setRunnable({ id: w.id, on: true, reauthed: true }); const x = await standingFor(CID, 'other.example')(w), b = await w.run(CURL), c = await w.run(SHELL);
    w.g.lands(); w.g.hang(); const one = asked(() => answerStanding(w, x)); await w.g.hangs(); w.userTodos.setStatus(x.card.id, 'done', 'ask-over'); const two2 = asked(() => answerRun('always')(w, b)); await b.p; await turn(); w.g.next(); await w.g.hangs(); await turn();
    const press3 = asked(() => answerRun('window')(w, c)); await c.p; await turn(); w.g.next(); await w.g.hangs(); await turn(); w.g.lift(); const r = [said(await one), said(await two2), said(await press3)]; w.g.lands(); return `${r.join(' | ')} | ${w.rowOnDisk()}`;
  }), th = await Promise.all([third(), third({ D: copy(DF, 'taken-back-twice', ['back = ids.filter((id) => !mine.taken.has(id) && there(id));', 'back = ids.filter(there);']) })]);
  ok(th[0] === `ask_settled | allowed without always | window | ${CID}` && th[1] === 'ask_settled | allowed without always | allowed without window | -', '…a third press there, after the first one\'s was taken back, is saved (RED: the second one\'s end takes it back as well, on a disk that works)', th);
  // the vault is locked, then the card is closed, then it lands: the permission goes at the next unlock. And a card of before that gave one there says that it was taken back
  const shut = H.leg(async (mods) => { const w = await world(mods), x = await standing(w); w.g.lands(); w.g.hang(); const p = asked(() => answerStanding(w, x)); await w.g.hangs(); lock(w); w.userTodos.setStatus(x.card.id, 'done', 'ask-over'); w.g.lift(); const r = said(await p); w.g.lands(); await w.vault.unlock(PW); w.g.lands(); return `${r} | ${w.rowOnDisk()} ${w.isOn()}`; });
  const sh = await Promise.all([shut(), shut({ D: copy(DF, 'not-taken-back-while-locked', ["    if (vaultState() !== 'unlocked') { owed.push(() => rowsBack(ids, snaps, revs, pk, by)); return; }\n", '']) })]);
  ok(sh[0] === 'ask_settled | - off' && sh[1] === `ask_settled | ${CID} off`, 'locked, and the card is closed before it lands: the permission is taken back at the next unlock (RED: nobody does, and a closed request has given it)', sh);
  const told = H.leg(async (mods) => {
    const w = await world(mods); w.door.setRunnable({ id: w.id, on: true, reauthed: true }); const b = await w.run(CURL); if (said(await asked(() => answerRun('always')(w, b))) !== 'always') throw new Error('the harness: the first «Always»'); await b.p; w.g.lands(); const x = await standingFor(CID, 'other.example')(w);
    w.g.hang(); const p = asked(() => answerStanding(w, x)); await w.g.hangs(); w.useGrants.addMember(w.id, { kind: 'conversation', key: OTHER, name: OTHER }, { hosts: ['api.tts.example'], until: null, source: 'request' }, { by: 'user' }); w.userTodos.setStatus(x.card.id, 'done', 'ask-over'); w.g.lift(); const r = said(await p); w.g.lands();
    return `${r} | ${w.rowOnDisk()} | the older card: ${w.item(b.card).resolvedBy} ${(w.item(b.card).resolvedFact || {}).endedBy || 'and stands'}`;
  }), to = await Promise.all([told(), told({ D: copy(DF, 'the-older-card-is-not-told', ['takeBack({ id, principal: pk, by: String(by).slice(0, 40) })', 'useGrants.revoke(id, pk, { by: String(by).slice(0, 40) })']) })]);
  ok(to[0] === `ask_settled | ${OTHER} | the older card: always revoked` && to[1] === `ask_settled | ${OTHER} | the older card: always and stands`, 'what a closed card takes back took an older «Always» of that conversation along, for somebody wrote the row since: its record says so (RED: it says «always allowed», and nobody holds it)', to);
  // a disk that takes neither file: the switch and the marker go back in memory all the same
  const neither = H.leg(async (mods) => {
    const w = await world(mods); holds(w); if (said(await asked(async () => answerStanding(w, await standingFor(OTHER)(w)))) !== 'granted') throw new Error('the harness: the other one'); w.g.lands(); const x = await standingFor(CID, 'other.example')(w), mac = w.vault.macOf.bind(w.vault);
    w.g.lands(); w.g.hang(); const p = asked(() => answerStanding(w, x)); await w.g.hangs(); w.vault.macOf = (label, body) => (label === 'vault-run-store-v1' ? null : mac(label, body)); w.g.S.failOn('grants.json', true); w.g.lift(); const r = said(await p), b = await w.run(CURL); w.vault.macOf = mac; w.g.lands();
    return `${r} | ${b.card ? 'asks' : b.r.ok ? 'ran' : b.r.code}`;
  }), ne = await Promise.all([neither(), neither({ D: copy(DF, 'the-marker-stays-in-memory', ['if (!signed && !back) return', 'if (!signed) return']) })]);
  ok(ne[0] === 'not_written | asks' && ne[1] === 'not_written | ran', 'neither the permission nor the switches\' file can be written: an older permission of that conversation, which the owner had paused, stays paused (RED: it runs, on a press that was not saved)', ne);
  // «Always» taken back in the Vault window before its card has ended: the record says so at once
  const back = await pressed(cardRun(CURL), answerRun('always'), { meanwhile: (w) => { const r = w.useGrants.revoke(w.id, w.useGrants.publicFor(w.id).to[0].principal, { by: 'user' }); return r.ok ? 'taken back' : r.code; } })(), f = back.w.item(back.x.card).resolvedFact || {};
  ok(back.other === 'taken back' && back.mem === '-' && back.disk === '-' && back.w.item(back.x.card).status !== 'open' && (f.endedBy === 'revoked' || f.notKept === 'always'), '«Always» is taken back in the Vault window while it is being saved: the card\'s record says that it no longer stands', { ...show(back), f });
}

console.log('⑥ a value stored under a name whose deletion waits is not deleted with the old one');
{
  const NAME = `agent:${CID}/api-key`, scene = H.leg(async (mods = {}) => {
    const w = await world(mods), first = w.vault.agentPut(NAME, VALUE, { actor: CID }); if (!first.ok) throw new Error(`the harness: ${first.code}`);
    const row = `secrets:${NAME}#secret`; w.useGrants.addMember(row, { kind: 'conversation', key: OTHER, name: OTHER }, { hosts: ['api.tts.example'], until: null, source: 'request' }, { by: 'user' }); w.g.lands();
    w.g.hang(); const p = asked(() => w.paste.dropAgentEntry(NAME, { by: 'user' })); await w.g.hangs(); const again = w.vault.agentPut(NAME, `${VALUE}-new`, { actor: CID }); w.g.lift(); const { body } = await p; w.g.lands();
    const v = w.vault.secretGet(NAME).value, now = v == null ? null : String(v); return `${again.ok} | ${body.ok ? 'deleted' : body.code}${body.newer ? ', a newer one stays' : ''} | ${now == null ? 'nothing' : now === `${VALUE}-new` ? 'the new value' : 'the old value'} | ${w.g.g.rowsFor('vault-use', row).length} rows`;
  });
  const now = await scene(), red = await scene({ P: copy(PF, 'dropped-by-its-name', ['const newer = stood != null && stamp() != null && stamp() !== stood', 'const newer = false']) });
  ok(now === 'true | deleted, a newer one stays | the new value | 0 rows', 'the conversation stores another value while the old one\'s permissions go off the disk: the new one stays, without the old permissions, and the answer says so', now);
  ok(red === 'true | deleted | nothing | 0 rows', 'RED (dropped by its name alone): the value that was stored a moment ago is gone', red);
}

console.log('⑦ the disk refuses the switches\' own file, and what a press may leave behind');
{
  const noSwitches = (w) => { w.g.S.failOn(RUNS, true); return () => w.g.S.failOn(RUNS, false); };
  const SID2 = 'secret:1111111111', id2 = `secrets:${SID2}#secret`, ref2 = `vault://secrets/${SID2}/secret`, on2 = (w) => (w.door.rowFacts({ id: id2 }).open ? 'on' : 'off');
  const second = (w) => { const p = w.vault.secretPut(SID2, `${VALUE}-2`, { prov: 'owner', label: 'Billing key', kind: 'api-key', hosts: [] }); if (!p.ok) throw new Error(`the harness: ${p.code}`); };
  /** a run that uses two entries: the first one is switched on, the second one is off and open to this conversation for 8 hours */
  const twoEntries = (argv) => async (w) => {
    second(w); w.door.setRunnable({ id: w.id, on: true, reauthed: true }); const q = await w.door.request({ caller: w.caller(), entry: ref2, purpose: 'to read the invoices', cwd: w.caller().cwd }), r = q.ok ? w.door.answerRequest(q.askId, { answer: '8h', reauthed: true, person: true }) : q; if (!r.ok) throw new Error(`the harness: ${r.code}`);
    const b = await w.run(argv, CID, { T: w.ref, U: ref2 }); if (!b.card) throw new Error(`the harness: no card (${b.r.code || b.r.by})`); return { b, card: b.card };
  };
  const both = (form, press, { again = null, rows = false } = {}) => H.leg(async (mods = {}) => {   // `rows`: the disk takes the permission, and the switches alone are refused
    const w = await world(mods), x = await form(w); w.g.lands(); w.g.fails(!rows); const free = noSwitches(w);
    const says = said(await asked(() => press(w, x))), ran = x.b ? (await x.b.p) : null, end = endOf(w, x.card), mem = w.members(), switches = `${w.isOn()} ${on2(w)}`; free(); w.g.lands();
    return `${says} | ${ran ? (ran.ok ? 'ran' : ran.code) : 'no run'} | ${end} | ${mem} | ${switches}${rows ? ` | ${w.rowOnDisk()}` : ''}${again ? ` | ${await again(w, x)}` : ''}`;
  });
  const NOT_HEARD = copy(DF, 'the-switches-are-not-heard', ['if (GS.note(act) || pressActs) asked.add(act);', '']), ROWS_STAY = copy(DF, 'the-rows-stay', ['const there = (id) => r.ok || (own.some((a) => a.back) &&', 'const there = (id) => r.ok || (false &&']), once = async (w, x) => `${said(await asked(() => answerStanding(w, x)))} ${endOf(w, x.card)}`;
  const forms = [[standing, answerStanding, { again: once }], [twoEntries(CURL), answerRun('always')], [twoEntries(SHELL), answerRun('window')]], alone = forms.map(([f, p, o]) => [f, p, { ...o, rows: true }]);
  const [now, sole, deaf, stay] = await Promise.all([[forms, {}], [alone, {}], [alone, { D: NOT_HEARD }], [alone, { D: ROWS_STAY }]].map(([fs2, m]) => Promise.all(fs2.map((f) => both(...f)(m)))));
  ok(now[0] === 'not_written | no run | open (answers) | - | off off | granted granted', 'a standing request, its entry switched off, and the disk takes neither file: the card can be answered again, and is granted once the disk takes writes', now[0]);
  ok(now[1] === 'allowed without always | ran | allowed «the standing permission could not be saved, so you will be asked again next time» | - | on off' && now[2] === 'allowed without window | ran | allowed «the 1-hour permission could not be saved, so you will be asked again next time» | - | on off', 'a run\'s «Always» and its hour, over an entry that is on and one that is off: the run goes this once, and nothing of the press stands', now.slice(1));
  ok(sole[0] === 'not_written | no run | open (answers) | - | off off | - | granted granted' && sole[1] === `${now[1]} | -` && sole[2] === `${now[2]} | -`, '…and where it takes the permission and refuses the switches alone, the same: the permission is off the disk again', sole);
  ok(deaf[0].startsWith('granted | no run | granted | ') && deaf[1].startsWith('always | ran | always | ') && deaf[2].startsWith('window | ran | always'), 'RED (the press waits for the permission alone): the card says granted, over an entry whose switch is on no disk', deaf);
  ok(stay.every((r) => r.includes(` | ${CID}`)), 'RED (the permission stays where it landed): the person is told that nothing was saved, and the conversation has it at the next ON', stay);
  // …it takes the switches of the press and refuses the permission, and then their way back as well (主开发 r17996): the way back stands in memory, and the file has the press's note, for the next start or the next write that lands
  const eightHours = async (w, ref) => { const q = await w.door.request({ caller: w.caller(), entry: ref, purpose: 'to read the invoices', cwd: w.caller().cwd }), r = q.ok ? w.door.answerRequest(q.askId, { answer: '8h', reauthed: true, person: true }) : q; if (!r.ok) throw new Error(`the harness: ${r.code}`); };
  const half = H.leg(async (mods = {}) => {
    const w = await world(mods); second(w); for (const ref of [w.ref, ref2]) await eightHours(w, ref); const b = await w.run(CURL, CID, { T: w.ref, U: ref2 }); if (!b.card) throw new Error(`the harness: no card (${b.r.code || b.r.by})`); w.g.lands();
    const onFile = () => { const d = JSON.parse(fs.readFileSync(path.join(w.g.data, RUNS), 'utf8')); return `${d.runnable.length} on with ${(d.pressing || []).length} note`; };
    w.g.hang(); const p = asked(() => answerRun('always')(w, b)); await w.g.hangs(); const ran = await b.p, free = noSwitches(w); w.g.S.failOn('grants.json', true); w.g.lift(); const says = said(await p); await until(() => w.g.S.applied(RUNS).includes('fail') && (w.g.W.whyNotDurable(path.join(w.g.data, RUNS)) || {}).code === 'EIO', 'the way back to be refused'); await turn();
    const mem = `${w.isOn()} ${on2(w)}`, file = onFile(); free(); w.g.lands(); return `${says} | ${ran.ok ? 'ran' : ran.code} | ${endOf(w, b.card)} | ${mem} | ${file}, then ${onFile()}`;
  }), hf = await Promise.all([half(), half({ D: copy(DF, 'memory-as-the-disk-has-it', ['    if (!less) return;\n    const d = { ...way.low,', '    const d = { ...way.disk,']) })]);
  ok(hf[0] === 'allowed without always | ran | allowed «the standing permission could not be saved, so you will be asked again next time» | off off | 2 on with 1 note, then 0 on with 0 note', 'a run\'s «Always» over two entries, its permission refused, and the way back of the switches too: the run goes this once, both are off again in memory, and the next write of that file says so', hf[0]);
  ok(/ \| on on \| 2 on with 1 note, then 2 on /.test(hf[1]), 'RED (memory goes back to what the disk has): both entries are on again for a press that was not saved', hf[1]);
  // the entry is on by another conversation's press, and this one has an older permission there that the owner had paused: the switches' file is what says that it is usable
  const paused = async (w) => { holds(w); const y = await standingFor(OTHER)(w), r = said(await asked(() => answerStanding(w, y))); if (r !== 'granted') throw new Error(`the harness: ${r}`); w.g.lands(); const b = await w.run(CURL); if (!b.card) throw new Error('the harness: the older permission ran'); return { b, card: b.card }; };
  const marker = H.leg(async (mods = {}) => { const w = await world(mods), x = await paused(w), free = noSwitches(w), says = said(await asked(() => answerRun('always')(w, x))), ran = await x.b.p; free(); w.g.lands(); const n = await w.run(CURL); return `${says} | ${ran.ok ? 'ran' : ran.code} | ${endOf(w, x.card)} | ${n.card ? 'asks' : 'ran'}`; });
  const mk = await Promise.all([marker(), marker({ D: NOT_HEARD })]);
  ok(mk[0] === 'allowed without always | ran | allowed «the standing permission could not be saved, so you will be asked again next time» | asks' && mk[1] === 'always | ran | always | asks', '…and where only the word that it is usable is refused, the card says that it was not saved, and the next run asks (RED: «always», and the next run asks all the same)', mk);

  // ON A MACHINE OF ONE'S OWN a run that was allowed is remembered, and goes without a card: behind the landing as well, and not where the entry was switched off meanwhile
  const LOCAL = { instanceKind: () => 'local' }, goes = (n) => (n.card ? 'asks' : `ran by ${n.r.by || n.r.code}`), took = (w) => { const m = (w.useGrants.publicFor(w.id).to || [])[0]; if (m) w.door.takeBack({ id: w.id, principal: m.principal }); w.g.lands(); };
  const own = (lands, { meanwhile = null, after = null } = {}) => H.leg(async (mods = {}) => {
    const w = await world({ ...LOCAL, ...mods }), x = await cardRun(CURL)(w); w.g.lands(); w.g.hang(); const p = asked(() => answerRun('always')(w, x)); await w.g.hangs(); await x.b.p; if (meanwhile) meanwhile(w);
    if (!lands) w.g.S.failOn('grants.json', true); w.g.lift(); const r = said(await p); w.g.lands(); if (after) after(w); return `${r} | ${goes(await w.run(CURL))}`;
  });
  const AT_PRESS = copy(DF, 'remembered-at-the-press', ["if (so && so.landed) return goesNow(q, so, { fact, said, what: 'always'", "seenNow(); if (so && so.landed) return goesNow(q, so, { fact, said, what: 'always'"]), OFF = copy(DF, 'remembered-though-it-is-off', ['lockGen === lg && so.stays() && saysNow(fact)', 'lockGen === lg && saysNow(fact)']);
  const offAndOn = { meanwhile: (w) => w.door.setRunnable({ id: w.id, on: false }), after: (w) => { took(w); w.door.setRunnable({ id: w.id, on: true, reauthed: true }); } };
  const ow = await Promise.all([own(true)(), own(false)(), own(false)({ D: AT_PRESS }), own(true, { after: took })(), own(true, offAndOn)(), own(true, offAndOn)({ D: OFF })]);
  ok(ow[0] === 'always | ran by seen' && ow[1] === 'allowed without always | asks' && ow[2] === 'allowed without always | ran by seen', 'on a machine of one\'s own, not saved: the next run asks again there too (RED: the run is remembered at the press, and goes)', ow.slice(0, 3));
  ok(ow[3] === 'always | ran by seen' && ow[4] === 'always | asks' && ow[5] === 'always | ran by seen', '…the entry switched off while it was being saved, and on again after the permission was taken back: the run asks (RED: what the switch had taken back is remembered again behind the landing)', ow.slice(3));

  // a value that the agent made for one host, sent to another one beside the owner's entry: «Always» lets it go there from then on, once that is on the disk
  const toHost = (lands) => H.leg(async (mods = {}) => {
    const w = await world(mods), m = w.vault.agentMint(`agent:${CID}/deploy-key`, { length: 32, actor: CID, forHost: 'mint.example' }); if (!m.ok) throw new Error(`the harness: ${m.code}`);
    w.door.setRunnable({ id: w.id, on: true, reauthed: true }); const b = await w.run(CURL, CID, { T: w.ref, U: m.ref }); if (!b.card) throw new Error('the harness: it went without a card');
    w.g.lands(); w.g.fails(!lands); const r = said(await asked(() => answerRun('always')(w, b))); await b.p; w.g.lands(); took(w); return `${r} | ${goes(await w.run(CURL, CID, { U: m.ref }))}`;
  });
  const th = await Promise.all([toHost(true)(), toHost(false)(), toHost(false)({ D: copy(DF, 'the-host-at-the-press', ['if (a.kept) a.kept.then((ok) => { if (ok && !a.window) keepPasses(); }, () => { }); else if (!a.window) keepPasses();', 'if (!a.window) keepPasses();']) })]);
  ok(/^always \| ran by /.test(th[0]) && th[1] === 'allowed without always | asks' && /^allowed without always \| ran by /.test(th[2]), 'a value made for one host and sent to another beside it: kept, it goes there without a card; not saved, the next run asks (RED: the host is let through at the press)', th);

  // the most entries that can be on at once is one here: the press switches another one off for its own, and the disk refuses the permission afterwards
  const cap = H.leg(async (mods = {}) => {
    const w = await world({ entryMax: 1, ...mods }); second(w); w.door.setRunnable({ id: id2, on: true, reauthed: true }); const x = await standing(w); w.g.lands(); w.g.hang(); const p = asked(() => answerStanding(w, x)); await w.g.hangs(); const mid = `${w.isOn()} ${on2(w)}`; w.g.S.failOn('grants.json', true); w.g.lift(); const r = said(await p); w.g.lands();
    return `${mid} | ${r} | ${w.isOn()} ${on2(w)} | ${(w.userTodos.snapshot().open || []).filter((i) => /switched off/.test(i.text || '')).length} told`;
  }), cp = await Promise.all([cap(), cap({ D: copy(DF, 'the-other-stays-off', ['of n.evicted) if (!runnable.has(k)', 'of []) if (!runnable.has(k)']) })]);
  ok(cp[0] === 'on off | not_written | off on | 0 told' && cp[1] === 'on off | not_written | off off | 1 told', 'a press that had to switch another entry off for its own, and is not saved: that one is on again, and nobody is told that it is off (RED: it stays off for a press that came to nothing)', cp);
}

console.log('⑧ the census: a function that writes a right and ends a card, a receipt or a run knows of the landing, or is named here (that the end itself waits is what the legs above show)');
{
  // the writers of a right (each through the one grants store) and the ends, as they are spelled in the hub's modules
  const WRITES = /\b(?:useGrants\.(?:addMember|setRow)|standOpen|logins\.grant|totp\.grant|gives\.(?:give|allow)|grantsOf\(\)[?.]*\.?set|grant\(q\.|setGrain|CG\.set|writeRows|\w+\.setMany|g\.set|setHubPolicy)\s*\(?/, ENDS = /\b(?:settle|settleRequest|settleAsk|wsettle|resolveAnswered|tell|endItem|q\.resolve)\s*\(/, BEHIND = /\b(?:watchLanded|GS\.answering|answering|landing|givenWith|goesNow|whenLanded)\s*\(|\.landed\b/;
  const NAMED = { 'vault-paste-door.js answerTotp': 'a two-step code\'s permission is a file of its own, written on the disk before it answers (src/server/vault-totp.js)',
    'hub-act-ask.js answer': '«Always on this machine» of an act on the hub sets that machine\'s own switch, which its list has in memory and writes a moment later; nothing takes it back, and the act was allowed either way' };
  /** the functions of a module that stand at its own level or one level in, each with its text; one that holds others (a module's maker) is read by them */
  const functionsOf = (src) => {
    const all = [...src.matchAll(/^( {0,2})(?:async )?function (\w+)\s*\(/gm)].map((m) => { const line = src.slice(m.index, src.indexOf('\n', m.index)), n = (c) => line.split(c).length, end = n('{') === n('}') && n('}') > 1 ? m.index + line.length : src.indexOf(`\n${m[1]}}`, m.index); return { name: m[2], from: m.index, to: end < 0 ? src.length : end }; });
    return all.filter((f) => !all.some((x) => x !== f && x.from > f.from && x.to <= f.to)).map((f) => ({ name: f.name, text: src.slice(f.from, f.to) }));
  };
  const judge = (list) => list.flatMap(([file, src]) => functionsOf(src).filter((f) => { const t = f.text.replace(/^\s*\/\/.*$|\s\/\/ .*$/gm, ''); return WRITES.test(t) && ENDS.test(t) && !BEHIND.test(t); }).map((f) => `${file} ${f.name}`));
  const hub = path.join(REPO, 'src/server'), files = fs.readdirSync(hub).filter((f) => f.endsWith('.js')).map((f) => [f, fs.readFileSync(path.join(hub, f), 'utf8')]), found = judge(files), strange = found.filter((f) => !NAMED[f]), idle = Object.keys(NAMED).filter((f) => !found.includes(f));
  ok(strange.length === 0 && idle.length === 0, `read over ${files.length} modules of the hub: no function writes a right and ends a card without a word of the landing in it`, { strange, idle });
  const RED = [['vault-run-door.js', anchored(srcOf(DF), STAND, 'return end();', 'census').replace(/\.landed\b/g, '.gone').replace(/goesNow\(/g, 'settle(')], ['vault-paste-door.js', srcOf(PF).replace(/givenWith\(/g, 'settle(')],
    ['automation-engine.js', srcOf(EF).replace(/GS\.answering\(|\.landed\b/g, 'settle(')], ['vault-job-door.js', srcOf(JF).replace(/\blanding\(/g, 'settle(')], ['sign-in-notice.js', srcOf(SF).replace(/\blanding\(/g, 'settle(')]], red = judge(RED);
  ok(['vault-run-door.js answer', 'vault-run-door.js answerWindow', 'vault-run-door.js answerRequest', 'vault-paste-door.js answerLogin', 'vault-paste-door.js answerUseLogin', 'automation-engine.js answer', 'automation-engine.js grant', 'vault-job-door.js answer', 'sign-in-notice.js answer'].every((f) => red.includes(f)), 'RED (the doors as they were): each of them is found by name', red);
}
clearInterval(HOLD); H.over();
report();
