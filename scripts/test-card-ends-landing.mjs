#!/usr/bin/env node
// test-card-ends-landing — FAST (in-process: a real vault engine, the real grants store on a disk the suite holds, the run door, the paste door, the For-you store; the runs start fake tools).
// A CARD ENDS BY WHAT CAME OF THE RIGHT IT GAVE (row B-574d, 主开发 r17816). The grants store answers from memory and its write lands later, and a write that the disk refuses is taken back. Each door that
// ended its card, its record or the agent's receipt in the turn of the press said a thing the disk could still take away: «always allowed» over a permission that nobody has. Now:
//   ① a run's «Always» and «Allow for 1 hour»: the run goes at the press; the card stands without buttons while the permission is being saved, and ends as pressed once it is, or as allowed this time ·
//   ② a standing request's Allow has no run behind it: not saved, the card can be answered again, and the switch it turned on is off again · ③ a website login typed with the tick, and one already in the vault: the
//   login is stored either way, and the receipt says what the conversation may do · ④ what happens in between: ended by another road, the vault locked, a second press, taken back · ⑤ a hub that ends in between ·
//   ⑥ a value stored under a name whose deletion waits · ⑦ the disk refuses the switches' own file, with the permission's or alone (both go by the store writer: 主开发 r18248); what is remembered of a run, the host a value may go to, and an entry that made room, each behind the landing ·
//   ⑧ the census: who writes a right and ends a card
// The card of an automation key: scripts/test-automation-key-writes.mjs ②. A write is held till it is lifted, or refused, by the file's name, never by a clock. Beside each rule the product without it, red.
// Run: node scripts/test-card-ends-landing.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { heldGrants, asked, until } from './lib/held-grants.mjs';
import { itemView } from '../src/lib/inbox-window-layout.js';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), R = (f) => require(path.join(REPO, f));
const DF = 'src/server/vault-run-door.js', PF = 'src/server/vault-paste-door.js', EF = 'src/server/automation-engine.js', JF = 'src/server/vault-job-door.js', SF = 'src/server/sign-in-notice.js', VE = R('src/server/vault-engine.js'), DOOR = R(DF), PASTE = R(PF), UG = R('src/server/vault-use-grants.js'), BLS = R('src/server/browser-logins.js'), VC = R('src/server/vault-contents.js'), SW = R('src/store-writer.js'), FA = R('src/foryou-actions.js'), VI = R('src/vault-inventory.js'), { UserTodoManager } = R('src/user-todos.js');
const { ok, report } = checker(), HOLD = setInterval(() => { }, 1 << 30);   // (what the doors wait on holds no process open; the suite ends by its report)
const ROOT = scratch('card-ends'); fs.rmSync(ROOT, { recursive: true, force: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
for (const t of ['curl', 'sh']) fs.writeFileSync(path.join(BIN, t), `#!/bin/sh\nprintf '%s ran\\n' '${t}'\n`, { mode: 0o555 });
fs.chmodSync(BIN, 0o555);   // (a program the agent cannot write: «Always» is offered for it)
process.prependListener('exit', () => { try { fs.chmodSync(BIN, 0o755); } catch { } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const M = mutantCopies('card-ends', REPO), srcOf = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), copy = (f, tag, ...edits) => M.load(f, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), srcOf(f)), tag);
const H = heldGrants(ROOT), quiet = { log() { }, warn() { }, error() { } }, turn = () => new Promise((n) => setImmediate(n));
const RUNS = 'vault-run.json', PW = 'the second password of this suite', VALUE = ['v', crypto.randomBytes(9).toString('hex')].join('-'), CID = 'cid-asker-1', OTHER = 'cid-other-2', SITE = 'https://shop.example.test', API = 'https://api.tts.example/v1/x', SID = 'secret:0123456789';

/** One hub: `dir` = the folder of one before it (a start after an end), `D` / `P` / `V`: a changed copy of the run door, the paste door, the engine; `more`: what the run door is made with beside */
async function world({ D = DOOR, P = PASTE, V = VE, dir, ...more } = {}) {
  const g = H.world(dir ? { dir } : {}), work = path.join(g.dir, 'work'), runRoot = path.join(g.dir, 'run'), logs = [], told = [], log = (m) => logs.push(String(m));
  for (const d of [work, runRoot]) fs.mkdirSync(d, { recursive: true });
  const vault = V.create({ dataDir: g.data, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, register: false, bcast: () => { } });
  if (!dir) await vault.setup(PW);
  const userTodos = new UserTodoManager({ dataDir: g.data, expirySweepMs: 0 }), useGrants = UG.create({ grants: () => g.g, vault, dataDir: g.data, log });
  const f = path.join(g.data, RUNS), rows = g.lands; g.lands = () => { g.S.failOn(RUNS, false); g.S.unhold(RUNS); rows(); if (g.W.pending(f)) g.W.flushSync([f], { waitedBy: 'a suite of the cards' }); };
  const door = D.create({ dataDir: g.data, writer: g.W, vault, userTodos, sources: { secrets: () => VC.secretSource({ vault }) }, instanceKind: () => 'cluster', runRoot: () => runRoot, home: g.dir, agentEnv: () => ({ ...process.env, PATH: `${BIN}:${process.env.PATH}` }), killGraceMs: 400, pipeGraceMs: 300, liveOf: () => true, log, useGrants, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }), isRootOwned: (p) => p === BIN || String(p).startsWith(BIN + '/'), ...more });
  const logins = BLS.create({ vault, grants: () => g.g, log }), paste = P.create({ vault, userTodos, deliver: { stashFor: (cid, e) => { told.push({ cid, ...e }); return { stored: true }; } }, vaultRun: door, logins, useGrants, log });
  if (!dir) { const p = vault.secretPut(SID, VALUE, { prov: 'owner', label: 'TTS API key', kind: 'api-key', hosts: [] }); if (!p.ok) throw new Error(`the harness: ${p.code}`); }
  const id = `secrets:${SID}#secret`, ref = `vault://secrets/${SID}/secret`, caller = (cid = CID) => ({ conversationId: cid, sessionKey: `claude:${cid}`, name: cid, cwd: work, scope: cid });
  const open = (type, cid = CID) => (userTodos.snapshot().open || []).find((i) => i.action && i.action.type === type && i.sessionKey === `claude:${cid}`) || null, item = (i) => userTodos.get(i.id);
  const cards = new Set();   // (one conversation may have several up)
  /** a run asked for: `r` once it ended, its card once it is up; `env`: which entries it uses, by the variable of each */
  const run = async (argv, cid = CID, env = { T: ref }) => { const b = { r: null }, up = () => (userTodos.snapshot().open || []).find((i) => i.action && i.action.type === 'vault-run-ask' && i.sessionKey === `claude:${cid}` && !cards.has(i.id)) || null; b.p = door.run({ caller: caller(cid), args: [...Object.entries(env).flatMap(([k, v]) => ['--env', `${k}=${v}`]), '--', ...argv], cwd: work }).then((r) => { b.r = r; return r; }); await until(() => b.r || up(), 'the run\'s card, or its end'); b.card = b.r ? null : { ...up() }; if (b.card) cards.add(b.card.id); return b; };
  /** what the disk's own file holds of the entry, and whether its switch is on */
  const rowOnDisk = () => (g.row('vault-use', id) || { to: [] }).to.map((m) => m.key).join('+') || '-', isOn = () => (door.rowFacts({ id }).open ? 'on' : 'off');
  return { g, vault, userTodos, useGrants, door, logins, paste, logs, told, id, ref, caller, open, item, run, rowOnDisk, isOn, members: () => (g.g.rowsFor('vault-use', id)[0] || { to: [] }).to.map((m) => m.key).join('+') || '-' };
}
const LV = { t: (s) => s }, ANSWER = /^(hub-|shape-|grant-|secret-)/;
/** a card as it is drawn, in For you and in the Vault window's band: how many answers it offers, and whether it says that it is being saved */
const drawn = (i) => { const n = itemView(i, LV).actions.filter((a) => ANSWER.test(a)).length + (i.action.saving ? VI.bandDoorsOf(i).length : 0); return `${n ? 'answers' : 'no answers'}${FA.savingWords(i, (s) => s) ? ', being saved' : ''}`; };
/** how a card ended, or that it is open; what its record says behind its own words */
const endOf = (w, i) => { const x = w.item(i), tail = FA.recordTail(x, (s) => s); return x.status === 'open' ? `open (${drawn(x)})` : `${x.resolvedBy}${tail ? ` «${tail}»` : ''}`; };
/** the notes of presses whose permission is on its way, in the switches' own file as the disk has it */
const notes = (w) => { const f = path.join(w.g.data, RUNS); w.g.W.flushSync([f]); try { return (JSON.parse(fs.readFileSync(f, 'utf8')).pressing || []).length; } catch { return 0; } };
const said = ({ status, body }) => (body.ok ? `${body.outcome}${body.notKept ? ` without ${body.notKept}` : ''}${body.allowed === undefined ? '' : body.allowed ? ' and allowed' : ' and not allowed'}` : `${status === 200 ? '' : `${status} `}${body.code}`);

/** THE SCENE, one for every door: the disk has the write in its hands as the person presses. `press(w, x)` answers → [what was so while it waited, what came of it] */
const pressed = (form, press, { lands = true, meanwhile = null } = {}) => H.leg(async (mods = {}) => {
  const w = await world(mods), x = await form(w); w.g.lands();
  w.g.hang();
  let a = null; const p = asked(() => press(w, x)).then((r) => { a = r; });
  await w.g.hangs(); if (x.b) await until(() => x.b.r, 'the run to end while the disk is waited for'); await turn();
  const then = `${a ? 'answered' : 'waiting'}, ${endOf(w, x.card)}`, other = meanwhile ? await meanwhile(w, x) : null;
  if (!lands) w.g.S.failOn('grants.json', true);
  const early = !!a, noted = notes(w); w.g.lift(); await Promise.race([p, until(() => a, 'the door to answer once the disk has')]); if (!lands && early) { await w.g.failed(); await turn(); }   // (one that answered before the disk did: what the disk said afterwards is what counts)
  const r = { then, says: said(a), end: endOf(w, x.card), mem: w.members(), on: w.isOn(), ...(other == null ? {} : { other }) };
  w.g.S.failOn('grants.json', false); w.g.lands();
  return { ...r, disk: w.rowOnDisk(), notes: `${noted}, then ${notes(w)}`, w, x };
});
const show = ({ w: _w, x: _x, ...r }) => r, J = (o) => JSON.stringify(show(o));
const cardRun = (argv) => async (w) => { w.door.setRunnable({ id: w.id, on: true, reauthed: true }); const b = await w.run(argv); return { b, card: b.card }; }, answerRun = (answer) => (w, x) => w.door.answer(x.card.action.askId, { answer, reauthed: true, person: true });
const CURL = ['curl', API], SHELL = ['sh', '-c', 'true'];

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
const STAND = "if (!so.landed) return end();", standingFor = (cid, host = 'api.tts.example') => async (w) => { const q = await w.door.request({ caller: w.caller(cid), entry: w.ref, purpose: `to call ${host}`, standing: true, hosts: [host], cwd: w.caller().cwd }); if (!q.ok) throw new Error(`the harness: ${q.code}`); return { card: { ...w.open('vault-grant-ask', cid) } }; }, standing = standingFor(CID);
/** the conversation has a permission for one address already, with no end, given by hand while the entry is off */
const holds = (w) => { const r = w.useGrants.addMember(w.id, { kind: 'conversation', key: CID, name: CID }, { hosts: ['api.tts.example'], until: null, source: 'request' }, { by: 'user' }); if (!r.ok) throw new Error(`the harness: ${r.code}`); w.g.lands(); };
const answerStanding = (w, x) => w.door.answerRequest(x.card.action.askId, { answer: 'standing', reauthed: true, person: true });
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

console.log('⑤ the hub ends while a permission is being saved: the next start ends the card by what the disk holds');
{
  const flushed = (w) => { const W = SW.storeWriter(), f = path.join(w.g.data, 'user-todos.json'); W.flushSync([f]); return fs.existsSync(f); };
  const boots = (n) => { n.door.reconcile(); n.paste.reconcile(); };   // (the hub's own order at a start: src/server/mounts-plugins-wiring.js)
  /** it ends now: the next one in a folder of its own, with what the disk had (`grants`: from what it had of that file, what the next one finds) */
  const ended = async (w, mods, lands, { boot = boots, grants: other } = {}) => {
    if (!flushed(w)) throw new Error('the harness: the list of the cards is not on the disk');
    notes(w); const disk = () => { try { return fs.readFileSync(w.g.F); } catch { return null; } }, kept = fs.readFileSync(path.join(w.g.data, 'user-todos.json')); let grants = disk();
    if (lands) { w.g.lift(); await until(() => !w.g.W.pending(w.g.F), 'the permission to land'); w.g.lands(); grants = disk(); } if (other) grants = other(grants);
    const dir = H.folder('next-'); fs.mkdirSync(path.join(dir, 'data'), { recursive: true }); for (const f of fs.readdirSync(w.g.data)) if (fs.statSync(path.join(w.g.data, f)).isFile()) fs.copyFileSync(path.join(w.g.data, f), path.join(dir, 'data', f));
    fs.writeFileSync(path.join(dir, 'data', 'user-todos.json'), kept); if (grants) fs.writeFileSync(path.join(dir, 'data', 'grants.json'), grants); else fs.rmSync(path.join(dir, 'data', 'grants.json'), { force: true });   // (as the disk was when the hub ended)
    const n = await world({ ...mods, dir }); boot(n); return n;
  };
  const start = (form, press, lands, { then = null, ...how } = {}) => H.leg(async (mods) => {
    const w = await world(mods), x = await form(w); w.g.lands(); w.g.hang(); asked(() => press(w, x)); await w.g.hangs(); if (x.b) await x.b.p; await turn();
    const n = await ended(w, mods, lands, how); return then ? then(n, x) : ends(n, x);
  });
  const ends = (n, x) => `${endOf(n, x.card)}${x.id ? ` ${n.told.map((e) => (/allowed THIS conversation to sign in/.test(e.text) ? 'may sign in' : /the permission could not be written/.test(e.text) ? 'may not sign in' : e.text)).join(' and ') || 'not told'}` : ''}`;
  const login = async (w) => { const q = w.paste.request({ caller: w.caller(), words: 'the shop login', purpose: 'to read the orders', kind: 'login', hosts: SITE }); return { card: { ...w.open('secret-request') }, id: q.requestId }; }, typed = (w, x) => w.paste.answer(x.id, { answer: 'store', person: true, login: { username: 'owner', password: VALUE, allow: true } });
  const got = {}; for (const [k, form, press] of [['always', cardRun(CURL), answerRun('always')], ['hour', cardRun(SHELL), answerRun('window')], ['standing', standing, answerStanding], ['login', login, typed]]) got[k] = await Promise.all([start(form, press, true)({}), start(form, press, false)({})]);
  ok(got.always.join(' | ') === 'always | allowed «the standing permission could not be saved, so you will be asked again next time»' && got.hour.join(' | ') === 'always | allowed «the 1-hour permission could not be saved, so you will be asked again next time»', 'a run\'s card: as it was pressed where the permission is on the disk, as allowed this time where it is not', got);
  ok(got.standing[0] === 'granted' && got.standing[1] === 'vault_locked' && got.login.join() === 'stored may sign in,stored may not sign in', 'a standing request: granted, or withdrawn as every open request is at a start; a login: stored, and the agent gets its one receipt, which says what the disk holds', got);
  const stuck = await start(standing, answerStanding, false, { boot: (n) => { n.userTodos.setStatus = () => { throw Object.assign(new Error('held'), { code: 'todos-unread' }); }; boots(n); delete n.userTodos.setStatus; }, then: (n, x) => `${endOf(n, x.card)}, said ${n.logs.filter((l) => /could not end as vault_locked \(todos-unread\)/.test(l)).length}` })({});
  ok(stuck === 'open (no answers, being saved), said 1', '…where For you does not let that card end at the start, the journal names it', stuck);
  const lazy = await start(login, typed, true, { boot: (n) => n.door.reconcile() })({}), WIRED = /vaultPaste\.reconcile\(\)/.test(srcOf('src/server/mounts-plugins-wiring.js'));
  ok(lazy === 'open (no answers, being saved) not told' && WIRED, 'the hub asks the door for it at its start. RED (nobody asks): the card stands as being saved, and the agent is told nothing until somebody asks for another value', { lazy, WIRED });
  // an earlier login of the same site names the conversation already: its row is not this press's
  const beside = async (w) => { const one = await login(w); await asked(() => typed(w, one)); w.g.lands(); return login(w); }, second = (w, x) => w.paste.answer(x.id, { answer: 'store', person: true, login: { username: 'second', password: VALUE, allow: true } });
  const sides = await Promise.all([start(beside, second, true)({}), start(beside, second, false)({}), start(beside, second, false)({ P: copy(PF, 'any-row-of-the-site', ['const allowed = n > 0 && n >= s.rows;', 'const allowed = n > 0;']) })]);
  ok(sides.join() === 'stored may sign in,stored may not sign in,stored may sign in', '…and with an older login of that site given to it before: what counts is this press\'s own row (RED, any row of the site: told that it may, and it may not)', sides);
  const BLIND = copy(DF, 'a-start-that-does-not-look', ['if (before(it)) {', 'if (false) {']), blind = await start(cardRun(CURL), answerRun('always'), true)({ D: BLIND });
  ok(blind === 'ask-expired', 'RED (a start that does not look): «timed out» over a permission that stands', blind);
  // the conversation has a permission of before, for one address, and the owner has turned the entry's switch off; now a standing one for another address is given, and the hub ends in it
  const paused = async (w) => { holds(w); return standingFor(CID, 'other.example')(w); };
  const wakes = async (n) => { const u = await n.vault.unlock(PW); if (!u.ok) throw new Error(`the harness: ${u.code}`); const on = n.isOn(), b = await n.run(CURL); return `${on}, ${b.card ? 'asks' : b.r.ok ? 'ran' : b.r.code}, ${notes(n)} notes`; };
  const old = await Promise.all([start(paused, answerStanding, true, { then: wakes })({}), start(paused, answerStanding, false, { then: wakes })({}), start(paused, answerStanding, false, { then: wakes })({ D: copy(DF, 'nobody-judges-the-note', ['if (useGrants && db && !db.refused && db.pressing.length) notesOwed = pressesOfBefore();', '']) })]);
  ok(/^on, .*, 0 notes$/.test(old[0]) && /^off, (?!ran)[^,]*, 0 notes$/.test(old[1]), 'the hub ended while a standing permission was being saved that had turned the entry\'s switch on: there, it stays on; not there, it is off again, and an older permission that the owner had paused lets nothing run', old);
  ok(/^on, ran, 1 notes$/.test(old[2]), 'RED (the start does not judge the press\'s note): the switch stays on for a permission that nobody has, and the older one runs', old[2]);
  // the conversation's permission of before has no end and the owner paused it; another one's press switched the entry on; «Always» for the same address, with an end, and the hub ends in it
  const givenTo = async (w, cid) => { const y = await standingFor(cid)(w), r = said(await asked(() => answerStanding(w, y))); if (r !== 'granted') throw new Error(`the harness: ${r}`); w.g.lands(); }, older = async (w) => { holds(w); await givenTo(w, OTHER); const b = await w.run(CURL); if (!b.card) throw new Error('the harness: the older permission ran'); return { b, card: b.card }; };
  const LATER = 'kept = landedAs(fact, given.filter((s) => s !== it.action.saving && Number(s.at) >= Number(at)).map((s) => s.fact)); if (kept === null) continue;', both = async (n, x) => `${endOf(n, x.card)} | ${await wakes(n)}`, ROWS = copy(DF, 'an-older-one-passes-for-it', [LATER, "kept = saysNow(fact) === 'held';"], ['[pressFrom(r), landedAs(r.claim, claims.slice(i + 1)),', "[pressFrom(r), saysNow(r.claim) === 'held',"]);
  const al = await Promise.all([start(older, answerRun('always'), true, { then: both })({}), start(older, answerRun('always'), false, { then: both })({}), start(older, answerRun('always'), false, { then: both })({ D: ROWS })]);
  ok(al[0] === 'always | on, ran, 0 notes' && al[1] === 'allowed «the standing permission could not be saved, so you will be asked again next time» | on, asks, 0 notes', '«Always» with an end over an older permission with none, which the owner had paused: not on the disk, the card says so and the next run asks', al);
  ok(al[2] === 'always | on, ran, 0 notes', 'RED (judged by what the rows admit): the older one passes for the press, the card says «always», and it runs', al[2]);
  // two presses on one entry: the first one's end reached the disk, and the hub ended while the second one's permission was being saved
  const behind = H.leg(async (mods) => {
    const w = await world(mods), x = await standing(w), y = await standingFor(OTHER)(w); w.g.lands(); w.g.hang(); asked(() => answerStanding(w, x)); await w.g.hangs(); w.userTodos.setStatus(x.card.id, 'done', 'ask-over'); asked(() => answerStanding(w, y)); await turn(); w.g.next(); await w.g.hangs(); await turn();
    const n = await ended(w, mods, false); return `${endOf(n, y.card)} | ${await wakes(n)}`;
  }), bh = await Promise.all([behind({}), behind({ D: copy(DF, 'the-second-press-knows-no-switch', [': f && f.stamp === stamp ? f.was : null }; });', ': null }; });']) })]);
  ok(/^vault_locked \| off, (?!ran)[^,]*, 0 notes$/.test(bh[0]) && /^vault_locked \| on, /.test(bh[1]), '…of two conversations, the first one\'s card closed: the entry goes back to off, as it was before the two (RED: the second press does not know what the first one changed, and it stays on for nobody)', bh);
  const pair = H.leg(async (mods) => {
    const w = await world(mods); await givenTo(w, OTHER); const b = await w.run(CURL), y = await standingFor(CID, 'other.example')(w); w.g.lands(); w.g.hang(); const one = asked(() => answerRun('always')(w, b)); await w.g.hangs(); await b.p; asked(() => answerStanding(w, y)); await turn(); w.g.next(); const r = said(await one); await w.g.hangs();
    const n = await ended(w, mods, false); return `${r} | ${endOf(n, y.card)} | ${await wakes(n)}`;
  }), pr = await Promise.all([pair({}), pair({ D: copy(DF, 'the-kept-press-says-nothing', ['for (const x of notesNow()) for (const e of x.entries) if (mine.has(e.gid)) e.had = true;', '']) })]);
  ok(pr[0] === 'always | vault_locked | on, ran, 0 notes' && pr[1] === 'always | vault_locked | on, asks, 0 notes', '…of one conversation, the first one kept: that permission goes on working (RED: the second one\'s way back pauses it)', pr);
  // …for one address: the first one's end is on the disk, and the hub ended before it heard of it. What the row says there is the first press's end, and not the second one's
  const twoEnds = H.leg(async (mods) => {
    const w = await world(mods); w.door.setRunnable({ id: w.id, on: true, reauthed: true }); const b = await w.run(CURL), y = await standing(w); w.g.lands(); w.g.hang(); asked(() => answerRun('always')(w, b)); await w.g.hangs(); await b.p; const drawn2 = said(await asked(() => answerStanding(w, y))); asked(() => answerStanding(w, y)); await turn(); w.g.next();
    const n = await ended(w, mods, false); return `${drawn2} | ${endOf(n, b.card)} | ${endOf(n, y.card)}`;
  }), te = await Promise.all([twoEnds({}), twoEnds({ D: copy(DF, 'any-press-of-the-start', ["given.filter((s) => s !== it.action.saving && Number(s.at) >= Number(at))", 'given']) })]);
  ok(te[0].endsWith(' | always | vault_locked') && te[1].endsWith(' | always | granted'), '…for one address, with another end: the row has the first one\'s, so the first card ends as kept and the second one is withdrawn (RED: any press of that start counts, and the second one reads «granted»)', te);
  // a request may name a host and a command: both have to be there
  const job = async (w) => { fs.writeFileSync(path.join(w.caller().cwd, 'job.sh'), 'true\n'); const askFor = async (hosts) => { const q = await w.door.request({ caller: w.caller(), entry: w.ref, purpose: 'the nightly job', standing: true, command: 'sh ./job.sh', ...(hosts ? { hosts } : {}), cwd: w.caller().cwd }); if (!q.ok) throw new Error(`the harness: ${q.code}`); return { card: { ...w.open('vault-grant-ask') } }; }; const r = said(await asked(async () => answerStanding(w, await askFor()))); if (r !== 'granted') throw new Error(`the harness: ${r}`); w.g.lands(); return askFor(['other.example']); };
  const jb = await Promise.all([start(job, answerStanding, true)({}), start(job, answerStanding, false)({}), start(job, answerStanding, false)({ D: copy(DF, 'the-command-alone', ['...(!g.commands || (g.hosts || []).length ? { scopeHosts:', '...(!g.commands ? { scopeHosts:']) })]);
  ok(jb.join() === 'granted,vault_locked,granted', 'a standing permission for a host and a command, where the command was allowed before: not on the disk, it is withdrawn (RED, judged by the command alone: «granted», and the host is in no row)', jb);
  // the grants cannot be read at the start: the card says neither, and the next start ends it by the rows
  const blur = (form, press, mods = {}) => { let good = null; return start(form, press, true, { grants: (had) => { good = had; return '{'; }, then: async (n, x) => `${ends(n, x)} | ${ends(await ended(n, mods, false, { grants: () => good }), x)}` })(mods); };
  const bl = await Promise.all([blur(cardRun(CURL), answerRun('always')), blur(standing, answerStanding), blur(login, typed)]), blRed = await Promise.all([blur(cardRun(CURL), answerRun('always'), { D: copy(DF, 'unread-is-a-no', ['if (kept === null) continue;', '']) }), blur(login, typed, { P: copy(PF, 'unread-is-a-no-there', ['if (n === null) { q.saving = true; return; }', '']) })]);
  ok(bl[0] === 'open (no answers, being saved) | always' && bl[1] === 'open (no answers, being saved) | granted' && bl[2] === 'open (no answers, being saved) not told | stored may sign in', 'the grants cannot be read at a start: no card says yes or no and no agent is told, and the next start that reads them ends each by its row', bl);
  ok(/^allowed «the standing permission could not be saved/.test(blRed[0]) && blRed[1].startsWith('stored may not sign in'), 'RED (what cannot be read counts as a no): «not saved» and «may not sign in», and both are on the disk', blRed);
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
