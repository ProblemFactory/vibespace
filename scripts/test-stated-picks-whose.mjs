#!/usr/bin/env node
// test-stated-picks-whose.mjs — WHOSE CONVERSATION A START'S STATED PICKS ARE FOR (row B-4480, 主开发 r16776 / r16791; lane lg-providers):
// what a start stated is saved for the conversation it begins, never for an older one that comes back in its window. Section ⑨ of
// test-stated-picks, cut from it for a fast row's ten seconds (r16791 S4 / r16813), its scenes moved word for word; the rig is the one
// world's (scripts/stated-picks-world.mjs over scripts/live-run-world.mjs): the REAL page, create, ws handler, parser, conversation-ops, hub
// reopen and user-state store, all in this process, nothing spawned.
//   RED beside each: the same scene over a copy of the product with that one step taken out.
// Run: node scripts/test-stated-picks-whose.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { REPO, J, tick } from './layout-dup-world.mjs';
import { quiet } from './live-run-world.mjs';
import { require, say, cry, read, M, startOf, SP, OPS_REL, OPS, WC_REL, PICK, NAME, same, CID, world, REAL_RULE, ruleWith, back, both } from './stated-picks-world.mjs';
import path from 'node:path';
const { ok, report } = checker({ log: say, err: cry });

say('— ⑨ WHOSE CONVERSATION: what a start stated is for the one it begins, never for an older one that comes back in its window (row B-4480)');
{
  const SST = require(path.join(REPO, 'src/session-store.js')), asked = SST.transcriptBegunSince, at = Date.now;
  const ANY = () => ruleWith("|| word === 'own') return 'all';", "|| true) return 'all';", 'whosever it is'), few = async () => { for (let i = 0; i < 8; i++) await tick(0); };
  // a terminal of this computer: whether its conversation began there is a stand-in's answer here (the real reading of the transcript: test-older-conversation-start ⑫)
  const SAYS = { own: () => true, older: () => false, 'not now': () => null, never: (because) => { because('no-birth'); return null; } };
  const terminal = async (answers, o = {}, { ends = false, renames = null, restart = null } = {}) => { let n = 0; SST.transcriptBegunSince = async (_id, _cwd, _since, { because }) => SAYS[answers[Math.min(n++, answers.length - 1)]](because);
    try {
      const w = world(o), run = await w.H.create(await w.pageCreate(w.form(PICK, undefined, { tui: true }))); if (!run.session) return startOf(run);
      let s = run.session; const cid = CID(), key = 'claude:' + cid, names = []; s.claudeSessionId = s.backendSessionId = cid;
      for (let i = 0; i < answers.length; i++) { Date.now = () => at() + i * 5000; await quiet(async () => { w.notify(); await few(); }); names.push(w.nameOf(key));
        if (restart && i === 0) w.active.set(run.id, s = { ...s, _begunId: null, _begunNot: null, _picks: restart({ picks: JSON.parse(J(s._picks)) }) });   // (a new hub: the session anew, from its record)
        if (renames && i === 0) await quiet(async () => (o.ops || OPS).renameSession({ activeSessions: w.active, setCustomName: () => { throw Object.assign(new Error('held'), { code: 'store_unread' }); }, writeSessionMeta: () => Promise.resolve(true), readSessionMeta: () => ({}), broadcastActiveSessions() { }, getSessionKey: () => key }, { webuiId: run.id, name: renames })); }
      if (ends) await quiet(async () => { (o.ops || OPS).noteRun(w.active, run.id, s); w.active.delete(run.id); w.notify(); await few(); });
      w.active.delete(run.id);   // (its clock ends with it: no later leg hears it)
      return { names, owes: SP.owes(s), saved: w.saved(key), ...(ends ? { after: w.nameOf(key) } : {}) };
    } finally { SST.transcriptBegunSince = asked; Date.now = at; } };
  const T = { own: await terminal(['own']), older: await terminal(['older']), waits: await terminal(['not now']), thenOwn: await terminal(['not now', 'own']), thenOlder: await terminal(['not now', 'older']), never: await terminal(['never']) }, tRed = await terminal(['older'], { rule: ANY() });
  ok(same(T.own, { names: [NAME], owes: false, saved: {} }), 'a TERMINAL and the conversation its start began: the name given at the start is that conversation\'s', T.own);
  ok(same(T.older, { names: [null], owes: false, saved: {} }), '…an OLDER one, brought back in it before the hub had read its first id: nothing is written to it, not even the name, and nothing is owed any more', T.older);
  ok(same(T.waits, { names: [null], owes: true, saved: {} }) && same(T.thenOwn, { names: [null, NAME], owes: false, saved: {} }) && same(T.thenOlder, { names: [null, null], owes: false, saved: {} }), '…not known now: it waits, and is asked again; then as above', { waits: T.waits, own: T.thenOwn, older: T.thenOlder });
  ok(same(T.never, { names: [NAME], owes: false, saved: {} }), '…where nothing can ever tell: the name alone', T.never);
  ok(same(tRed.names, [NAME]), 'RED, a writer that does not ask whose it is: the older conversation takes the name', tRed);
  const chat = { mode: 'chat', _effort: PICK.effort, _picks: { ...PICK, name: NAME } }, lands = (word) => REAL_RULE.landingOf(chat, REAL_RULE.paysOf(chat, word));
  ok(same(lands('own'), { config: PICK, name: NAME, over: [], leaving: '' }) && same(lands('cannot'), { config: {}, name: NAME, over: [], leaving: '' }) && ['older', 'asking', 'none'].every((x) => lands(x) === null), 'THE RULE for a chat\'s four picks: all of them to its own; where nothing can tell the name, and no permission mode, no model, no effort; none to an older one, none while it is asked', { own: lands('own'), cannot: lands('cannot') });
  // a chat whose start holds a flag of the program's own that brings a conversation back
  const DEAF = () => M.load(WC_REL, anchored(read(WC_REL), " broughtBack: !data.fork && typeof adapter?.bringsBack === 'function' && adapter.bringsBack(extraArgs),", '', 'the flags are not read for the picks'), 'picks-deaf');
  const started = async (extraArgs, o = {}, press = null) => { const w = world(o), c = await w.open(await w.pageCreate(w.form(PICK, undefined, { extraArgs })), { before: press ? async ({ run }) => { await quiet(async () => { w.ops.handPick(run.session, press); }); } : null }); if (c.none) return c;
    await quiet(async () => w.notify()); return { flag: c.run.sp.args.includes('--resume'), saved: w.saved(c.key), name: w.nameOf(c.key), owes: SP.owes(c.run.session), back: press ? null : await w.resumed(c) }; };
  const BACK = '--resume ' + CID(), y = await started(BACK), y0 = await started(''), yRed = await started(BACK, { create: DEAF(), rule: ANY() });
  ok(y.flag === true && same(y.saved, {}) && y.name === null && y.owes === false && [y.back.page, y.back.hub].every((x) => x.model !== PICK.model && x.effort !== PICK.effort && x.permission !== PICK.permission && x.name !== NAME), 'a CHAT started with a typed flag that brings an older conversation back: the hub saves none of the new window\'s picks with that one, and it comes back later, by both roads, on none of them', y);
  ok(y0.flag === false && same(y0.saved, PICK) && y0.name === NAME && both(y0.back, back()), '…the same start without the flag: the conversation it begins has them all, and a resume runs what was picked', y0);
  ok(yRed.flag === true && same(yRed.saved, PICK) && yRed.back.page.permission === PICK.permission, 'RED, neither the create nor the writer asks: the older conversation comes back in the permission mode picked for the new window', yRed);
  const h = await started(BACK, {}, { permission: 'acceptEdits' }), hRed = await started(BACK, { create: DEAF() }, { permission: 'acceptEdits' });
  ok(same(h.saved, { permission: 'acceptEdits' }) && h.name === null, '…what a person presses in that window before it shows its id is meant for the conversation they brought back: that one press is saved, and nothing of the start', h);
  ok(same(hRed.saved, {}), 'RED, the create does not read the flag: the press goes with the start\'s picks', hRed);
  // a conversation opened by a resume, whose hand change the store could not take: still owed, and saved
  const pressed = async (o = {}) => { let bad = true; const w = world(o), real = w.save, cid = CID(); w.save = (rows) => (bad ? null : real(rows)); const s = w.live('back-1', 'claude', { claudeSessionId: cid, backendSessionId: cid, _begunNot: { id: cid, is: 'older', why: 'resumed', groups: [] } });
    await quiet(async () => { w.ops.handPick(s, { model: 'haiku' }); w.notify(); }); bad = false; await quiet(async () => w.notify()); return w.saved('claude:' + cid).model || null; };
  const p1 = await pressed(), p2 = await pressed({ rule: ruleWith('if (Array.isArray(p.over) || !Object', 'if (!Object', 'a press is a start\'s pick') });
  ok(p1 === 'haiku' && p2 === null, 'a model pressed in a RESUMED conversation while the store takes nothing is saved once it does, though its start began none of it (RED: taken for a start\'s pick, it is lost)', { p1, p2 });
  // a name typed by hand for what a terminal shows, while that is still being asked and the list of names takes nothing
  const HAND = 'Named by hand', m1 = await terminal(['not now', 'older'], {}, { renames: HAND }), m2 = await terminal(['not now', 'older'], { ops: M.load(OPS_REL, anchored(read(OPS_REL), " || PICKS.asksWhose(session) && session.mode !== 'chat') session._picks", ') session._picks', 'a rename goes with the start'), 'rename-with-start') }, { renames: HAND });
  ok(same(m1.names, [null, HAND]) && same(m2.names, [null, null]), 'a terminal renamed by hand while it is being asked and the list takes nothing: that name is for the conversation it shows, and lands though that is an older one (RED: it goes with the start\'s, and is lost)', { m1, m2 });
  // a run that ended while it still owed: asked no more
  const e1 = await terminal(['not now'], {}, { ends: true }), e2 = await terminal(['not now'], { ops: M.load(OPS_REL, anchored(read(OPS_REL), "whose = word === 'asking' ? 'cannot' : word;", 'whose = word;', 'an ended run is asked for ever'), 'ended-asked') }, { ends: true });
  ok(e1.names[0] === null && e1.after === NAME && same(e1.saved, {}) && e2.after === null, 'a terminal that ends while it is being asked: nobody asks after an end, so as where nothing can tell, the name alone (RED: it is owed for ever)', { e1, e2 });
  const idAt = (ms, n) => { const x = Math.floor(ms).toString(16).padStart(12, '0'); return `${x.slice(0, 8)}-${x.slice(8)}-7000-8000-${String(n).padStart(12, '0')}`; };
  const over = async (ms) => { const w = world(), id = idAt(ms, 1), s = w.live('cx-end', 'codex', { mode: 'terminal', backendSessionId: id, createdAt: at() - 60000, _picks: { name: NAME } }); await quiet(async () => { OPS.noteRun(w.active, 'cx-end', s); w.active.delete('cx-end'); w.notify(); await few(); }); return w.nameOf('codex:' + id); };
  const q = [await over(at() - 86400000), await over(at() - 30000)];
  ok(q[0] === null && q[1] === NAME, '…and a Codex terminal that ends before its pick landed, its id saying when its thread began: an older one takes nothing, its own the name', q);
  // S1 (主开发 r16791): A PICK THAT IS LET GO IS SAID, one journal line a window, the kinds alone
  const hears = async (fn) => { const said = [], own = Object.getOwnPropertyDescriptor(console, 'warn'); Object.defineProperty(console, 'warn', { configurable: true, get: () => (...a) => { said.push(a.join(' ').replace(/sess-\d+-\d+/, 'w')); }, set() { } });   // (quiet() sets its own: this one stands)
    try { await fn(); } finally { Object.defineProperty(console, 'warn', own); } return said.filter((l) => /^\[(picks|conversations)\]/.test(l)); };
  const shown = (o, s, end = false) => hears(async () => { const w = world(o), cid = CID(), x = w.live('w', 'claude', { claudeSessionId: cid, backendSessionId: cid, createdAt: at(), _effort: PICK.effort, _picks: { ...PICK, name: NAME }, ...s(cid) }); if (end) { (o.ops || OPS).noteRun(w.active, 'w', x); w.active.delete('w'); } w.notify(); await few(); w.notify(); });
  const GO = (code, kinds) => [`[picks] w: what was stated for this window is not saved with the conversation it shows (${code}): ${kinds}`], KINDS = 'model, effort, permission', never = (cid) => ({ _begunNot: { id: cid, is: 'cannot', why: 'no-birth', groups: [] } });
  const four = async (o) => ({ older: await hears(() => terminal(['older'], o)), back: await hears(() => started(BACK, o)), cannot: await shown(o, never), ended: await shown(o, () => ({ mode: 'terminal' }), true), own: await hears(() => terminal(['own'], o)) });
  const S = await four({}), sRed = await four({ ops: M.load(OPS_REL, anchored(read(OPS_REL), 'if (kinds.length) console.warn(PICKS.droppedLine(id, code, kinds));', '', 'a pick let go is not said'), 'drop-mute'), create: M.load(WC_REL, anchored(read(WC_REL), "if (held.letGo) console.warn(STATED.droppedLine(id, 'brought-back', held.letGo));", '', 'the create says nothing'), 'drop-mute-create') });
  ok(same(S, { older: GO('older', 'name'), back: GO('brought-back', KINDS + ', name'), cannot: GO('cannot-tell', KINDS), ended: GO('ended', KINDS), own: [] }), 'a pick let go is said once a window, by its code and its kinds, never a value: an older conversation, a typed flag that brings one back, where nothing can tell, a run that ended while it was asked (the last two on states made by hand: today a chat\'s start is answered at once and a terminal owes its name alone); nothing where all of them land', S);
  ok(Object.values(sRed).every((l) => l.length === 0), 'RED, neither the writer nor the create says it: the picks are gone without a word', sRed);
  const NOW = '[conversations] w: whether its conversation began in it is not known now; ', n1 = await hears(() => terminal(['not now'])), n2 = await hears(() => terminal(['not now'], { ops: M.load(OPS_REL, anchored(anchored(read(OPS_REL), 's._startedByKey !== false && ', '', 'a key, whoever opened it'), "[waits && 'the Task Groups it was started in,", "['the Task Groups it was started in,", '…and groups where there are none'), 'key-always') }));
  ok(same(n1, [NOW + 'what was stated for this window (name) is not saved until it is']) && /Task Groups .* a key that opened it/.test(n2[0]), 'a window a person opened, in no group, that waits for its name alone: the journal says that and speaks of no group and no key (RED: it speaks of both)', { n1, n2 });
  const n3 = await hears(async () => { SST.transcriptBegunSince = async () => null; try { const w = world(), cid = CID(); w.live('w', 'claude', { mode: 'terminal', claudeSessionId: cid, backendSessionId: cid, createdAt: at(), _startedByKey: null, _picks: { name: NAME }, _birthBind: { groupId: 'g', groupIds: ['g'] } }); w.notify(); await few(); w.active.delete('w'); } finally { SST.transcriptBegunSince = asked; } });
  ok(same(n3, [NOW + 'the Task Groups it was started in, or put in before it showed its id, count it meanwhile, and what was stated for this window (name) is not saved until it is, and a key that opened it, if one did, does not reach it until it is']), '…one that waits for all three, whether a key opened it not known: each is said, and none as more than is known', n3);
  // a start that is refused opened no window: nothing is said of its picks
  const NOREC = { harnessDeclares: () => false, harnessSetting: () => '', writeSessionMeta: Object.assign(() => Promise.resolve(true), { first: Object.assign(async () => ({ ok: false, code: 'EIO' }), { boundMs: 9000 }), dropFirst() { } }) }, EARLY = () => M.load(WC_REL, anchored(read(WC_REL), 'dropped: (kinds) => { held.letGo = kinds; },', "dropped: (kinds) => console.warn(STATED.droppedLine(id, 'brought-back', kinds)),", 'said before the window stands'), 'drop-early');
  let z = null; const z1 = await hears(async () => { z = await started(BACK, { held: NOREC }); }), z2 = await hears(() => started(BACK, { held: NOREC, create: EARLY() }));
  ok(!!(z && z.none) && same(z1, []) && same(z2, GO('brought-back', KINDS + ', name')), 'a start with such a flag that is refused (its record is not saved): no window opened, and nothing is said of its picks (RED, said while it is still being built: a line about a window that never was)', { z: z && z.none, z1, z2 });
  // S3: three scenes of the wait
  const hyd = (f) => new Function('meta', `return (${f((read('src/server/boot-restore.js').match(/^    _picks: (.*?), \/\/ /m) || [])[1])});`), RESTARTS = hyd((l) => l), LOSES = hyd(() => '{ saved: true }');
  const r1 = await terminal(['not now', 'own'], {}, { restart: RESTARTS }), r2 = await terminal(['not now', 'older'], {}, { restart: RESTARTS }), r3 = await terminal(['not now', 'own'], {}, { restart: LOSES });
  ok(same(r1.names, [null, NAME]) && r1.owes === false && same(r2.names, [null, null]) && r2.owes === false && same(r3.names, [null, null]), 'the hub restarts while a terminal\'s name waits: its record still owes it, the new hub asks again, and it lands with its own or goes with an older one (RED, a record that forgets it: the name is lost)', { r1, r2, r3 });
  const moved = async (next, o = {}) => { let give = null; const A = CID(), B = CID(), w = world(o), s = w.live('mv', 'claude', { mode: 'terminal', claudeSessionId: A, backendSessionId: A, createdAt: at(), _picks: { name: NAME } });
    SST.transcriptBegunSince = (id) => (id === A ? new Promise((r) => { give = r; }) : Promise.resolve(next));
    try { await quiet(async () => { w.notify(); await few(); s.claudeSessionId = s.backendSessionId = B; give(true); await few(); w.notify(); await few(); }); return { first: w.nameOf('claude:' + A), next: w.nameOf('claude:' + B) }; } finally { SST.transcriptBegunSince = asked; } };
  const v1 = await moved(false), v2 = await moved(true), v3 = await moved(false, { ops: M.load(OPS_REL, anchored(anchored(read(OPS_REL), '      if (addressableId(s) !== cid) { ask.again = 1; return null; }', '', 'the answer is taken for whatever is shown'), '        s._begunId = cid;', '        s._begunId = addressableId(s);', '…and kept under it'), 'answer-of-another') });
  ok(same(v1, { first: null, next: null }) && same(v2, { first: null, next: NAME }) && same(v3, { first: null, next: NAME }), 'the window shows another conversation between the ask and its answer: that answer is of the first one alone, the one shown now is asked about itself, and the name goes by that (RED, the answer taken for the one shown: an older one takes the name)', { v1, v2, v3 });
  const closes = async (o = {}, noted = false) => { let asks = 0; const T = globalThis.setTimeout, waiting = [], w = world(o), cid = CID(), s = w.live('cl', 'claude', { mode: 'terminal', claudeSessionId: cid, backendSessionId: cid, createdAt: at(), _picks: { name: NAME } });
    SST.transcriptBegunSince = async () => { asks++; return null; }; globalThis.setTimeout = (f, ms, ...a) => { if (!(ms >= 1000)) return T(f, ms, ...a); waiting.push(f); return { unref() { } }; };
    try { await quiet(async () => { w.notify(); await few(); if (noted) (o.ops || OPS).noteRun(w.active, 'cl', s); w.active.delete('cl'); w.notify(); await few(); for (let i = 0; i < 3 && waiting.length; i++) { waiting.shift()(); await few(); } }); return `${asks} ${waiting.length} ${w.nameOf('claude:' + cid)}`; } finally { SST.transcriptBegunSince = asked; globalThis.setTimeout = T; } };
  const k1 = await closes(), k2 = await closes({}, true), k3 = await closes({ ops: M.load(OPS_REL, anchored(read(OPS_REL), 'if (live && live.get(id) !== s) endedAsking(id, s); else if (live && addressableId(s)', 'if (live && addressableId(s)', 'the clock asks for a closed window'), 'clock-after-close') });
  ok(k1 === '1 0 null' && k2 === `1 0 ${NAME}` && k3 === '2 0 null', 'a window closed while a name alone keeps its clock: that clock ends with it, nobody is asked again, and a run whose end is noted has its name as where nothing can tell (RED, a clock that does not look: one ask for a window that is gone)', { k1, k2, k3 });
}
report();
