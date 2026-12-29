#!/usr/bin/env node
// test-card-ends-restart — FAST (in-process, the world of test-card-ends-landing: a real vault engine, the real grants store on a disk the suite holds, the run door, the For-you store).
// A CARD WHOSE HUB ENDED WHILE THE RIGHT IT GAVE WAS BEING SAVED (row B-574d, 主开发 r17816): the next start ends it by what the disk holds. Section ⑤ of test-card-ends-landing, moved word for
// word (lane bl-ci, 主开发 r18795: that suite read 13.4 s of a quick test's ten). A write is held till it is lifted, or refused, by the file's name, never by a clock. Beside each rule the product without
// it, red. One world: scripts/lib/card-ends-world.mjs.
// Run: node scripts/test-card-ends-restart.mjs
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';
import { asked, until } from './lib/held-grants.mjs';
import { DF, PF, SW, ok, report, srcOf, copy, H, turn, PW, VALUE, CID, OTHER, SITE, world, endOf, notes, said, cardRun, answerRun, CURL, SHELL, standingFor, standing, holds, answerStanding } from './lib/card-ends-world.mjs';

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

report();
