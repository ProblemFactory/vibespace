// scripts/lib/reading-wakes-world.mjs — THE ONE WORLD of test-task-group-reading-kept and test-task-group-reading-told (row B-96a4, third piece; lane
// bl-fleet), and of test-notified-by-own-access (row B-88d0): the channels' real engine over a room of two conversations, what the roster says of each set by hand («its folder is still being read»), what
// the engine hands to them written down, and a patched copy of the engine for each red control. test-task-group-archived-doors, whose section ⑧ the two were
// until it stood past nine seconds, takes the three small helpers above the world from here.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from '../scratch.mjs';
import { mutantCopies } from '../mutant-copy.mjs';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(import.meta.url);
const src = (f) => require(path.join(REPO, 'src', f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
export const FEED = 'fake-poll', ROOM = 'fake-poll-ops', OTHER = 'fake-poll-announce', g = (id) => ({ kind: 'group', id }), everyone = { kind: 'everyone' };

/** the piece of `of` from `head` to the first `tail` after it, both in it; `head` stands once */
export function cut(of, head, tail, what) {
  const at = of.indexOf(head), end = at < 0 ? -1 : of.indexOf(tail, at + head.length);
  if (at < 0 || of.indexOf(head, at + 1) >= 0 || end < 0) throw new Error(`NOT FORMED: ${what} stands once in the hub's text (${at < 0 ? 'its head is gone' : end < 0 ? 'its end is gone' : 'its head stands twice'})`);
  return of.slice(at, end + tail.length);
}
/** A scene that is not formed, or a section that cannot go on, is a red by its name, and what comes after it is run all the same: one of them hid all that stood behind it.
 *  `NOTHING` = what such a scene answers: no leg is green over it */
export const whereOf = (e) => `${String((e && e.message) || e).slice(0, 600)} — at ${[...String((e && e.stack) || '').matchAll(/(?:task-group-[a-z-]+|notified-by-own-access|asleep-wake-held|not-woken-names|own-access-world|reading-wakes-world)\.mjs:(\d+)/g)].map((m) => m[1]).join(' < ')}`;
const NOTHING = new Proxy(function nothing() { }, { get: (_, k) => (k === 'then' ? [''] : k === 'toString' || k === Symbol.toPrimitive ? () => '' : NOTHING), apply: () => NOTHING });
/** one part of a suite: what throws in it is a red by its name, and its time is said */
export const sectionOf = (ok, tidy = () => { }) => async (name, run) => { const t = Date.now(); try { await run(); } catch (e) { ok(false, `${name} is run to its end`, whereOf(e)); } finally { tidy(); console.log(`  [${name}: ${Date.now() - t} ms]`); } };

/** `name` = this suite's own folder and its patched copies; `ok` = its check. Answers what its scenes are written with */
export function readingWorld({ name, ok }) {
  const ROOT = scratchDir(name.replace(/[^a-z]/g, '')), sub = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
  process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
  const GS = src('server/grants-store.js'), GM = src('grant-model.js'), { createChannelRegistry } = src('channels/index.js'), FAKE = src('channels/fake.js'), { UserTodoManager } = src('user-todos.js'), M8 = mutantCopies(name, REPO), ENGINE = 'src/server/channels-engine.js';
  let nth = 0; const dirOf = (what) => sub(`${what}${++nth}`);
  const CREW = 'T-261222-crew', HALF = { groups: [GM.markReading(CREW)], inherited: [], groupsReading: true }, FREE = { groups: [], inherited: [] }, MEMBER = { groups: [CREW], inherited: [] }, both = ['conv-far', 'conv-near'], DIGEST = src('stash-summary.js').REACTION_DIGEST_FROM, NOTE = 'Channels · recalls';
  const until = async (yes, ms) => { const t = Date.now(); while (!yes() && Date.now() - t < ms) await new Promise((r) => setTimeout(r, 10)); return yes(); }, engineWith = (from, to, why) => M8.load(ENGINE, anchored(text(ENGINE), from, to, why), why.replace(/[^a-z]+/g, '-'));
  /** `rows` = what the roster says of the two (null = not running); `to` = who has the room, and is woken by it (`notify`; `delivery`: told at its next turn instead) unless `watchers` is false; `except` =
   *  who is left out of the room, `watchExcept` = of the waking alone; `on(k, cid)` = the k-th wake is on its way, `answer(k)` = does it start a turn;
   *  `onStash(k, cid)` = the k-th word is laid beside a conversation's next turn; `whole` = the account's own row, not the room's, and conv-far has the other room by itself; `again` = the hub
   *  starts once more over what an earlier room left (`{ dir, grants, day }`; `day` = that room's own, for a midnight may fall between the two); `mail` = the hub's own list of waiting words, judged by this room; `more` = what else the engine is made with. To the scene: `last` = the room's two newest messages, `early` = the one before them; `drew(m)` = the pages were told of a reaction on that message (the batch it left in is over) */
  const roomOf = async (rows, run, { ENG = src('server/channels-engine.js'), to = everyone, watchers = true, notify = 'wake', delivery = null, on = () => { }, onStash = () => { }, answer = () => true, bound = null, whole = false, again = null, mail = null, more = {}, ...left } = {}) => {
    const dir = again ? again.dir : dirOf('room'), grants = again ? again.grants : GS.create({ memory: true }), at = (n) => { const d = path.join(dir, n); fs.mkdirSync(d, { recursive: true }); return d; }, REVS = path.join(dir, 'revisions.json'); fs.writeFileSync(REVS, '{"revisions":{}}');
    let ahead = 0, calls = 0; const words = [], drew = [], t0 = Date.now(), day = again && again.day ? again.day : Math.floor(t0 / 864e5) * 864e5 + 6e4, now = () => day + (Date.now() - t0) + ahead, woken = [], stashed = [], lines = [], took = (l) => lines.push(String(l)), registry = createChannelRegistry(); registry.register(FAKE.makeFakeAdapter({ kind: FEED, receive: 'poll', sendAs: ['user'], now, revisionsFile: REVS }));
    const eng = ENG.create({ dataDir: at('channels'), env: { VIBESPACE_CHANNELS_FAKE: '1' }, registry, grants, broadcast(m) { if (m && m.patches) drew.push(...Object.values(m.patches).flatMap((x) => Object.keys(x))); }, userTodos: new UserTodoManager({ dataDir: at('todos'), now }), now, log: { log: took, warn: took, error: took }, liveSessions: () => both.filter((cid) => rows[cid]).map((cid) => ({ cid, name: cid, ...rows[cid] })), ...(bound ? { heldBound: bound } : {}), ...more,
      deliver: { ...(mail ? { registerStashGate: mail.registerStashGate } : {}), deliverToConversation: async (cid, said) => { words.push(String(said)); const k = ++calls, yes = answer(k); if (yes) woken.push(cid); await on(k, cid, eng); return yes ? { ok: true, lane: 'message' } : { ok: false, reason: 'no turn was running', refused: 'no-wake' }; }, stashFor: (cid, e) => { words.push(String(e.text)); stashed.push(`${cid} ${e.fromName}`); onStash(stashed.length, cid); return { stored: true }; } } });
    try {
      if (again) eng.start(); else await eng.pass(FEED, { force: true });
      const grain = { access: [{ principal: to, authority: 'draft' }], watchers: watchers ? [{ principal: to, notify, ...(delivery ? { delivery } : {}) }] : [] }, here = { kind: 'conversation', convId: ROOM };
      const set = again ? { ok: true } : whole ? [await eng.setGrain(FEED, { kind: 'account' }, { ...grain, ...left }), await eng.setGrain(FEED, { kind: 'conversation', convId: OTHER }, { access: [{ principal: { kind: 'agent', id: 'conv-far', name: 'far' }, authority: 'draft' }] })].find((x, i, l) => !x.ok || i === l.length - 1) : await eng.setGrain(FEED, here, { ...grain, ...left }), got = eng.store.readTail(FEED, ROOM, { limit: 5 }), last = got.slice(-2), early = got.slice(-3, -2), far = eng.store.readTail(FEED, OTHER, { limit: 5 });
      if (!set.ok || last.length !== 2) throw new Error(`NOT FORMED: a room with two messages, and who it wakes (${JSON.stringify([set, last.length]).slice(0, 300)})`);
      const rec = eng.adapterRecords().adapters.find((r) => r.id === FEED), count = (list) => both.map((c) => list.filter((x) => x.split(' ')[0] === c).length).join();
      return await run({ eng, grants, last, early, other: far.slice(-1), rows, dir, day, lines, words, now, drew: (m) => drew.includes(String(m.vendorId)), said: (re) => lines.filter((l) => re.test(l)).length, counts: () => count(woken), stashes: () => count(stashed), given: (from) => count(stashed.filter((x) => x.endsWith(` ${from}`))), kept: (kind) => lines.filter((l) => l.includes(`a ${kind} judged on «still reading» for `)).length,
        who: (kind) => [...new Set(lines.flatMap((l) => { const m = l.split(`a ${kind} judged on «still reading» for `)[1]; return m ? m.split(' — ')[0].split(', ') : []; }))].sort().join(), later: (ms) => { ahead += ms; }, look: async () => { await eng.heldPass(); await eng.settleWakes(); },
        parked: (cid) => ((eng.store.index.peek(`${FEED}/${ROOM}`) || {}).pending || []).filter((p) => p && String(p.for).endsWith(`>${cid}`) && !p.aside).length,
        hours: (cid) => ((eng.store.index.peek(`${FEED}/${ROOM}`) || {}).pending || []).filter((p) => p && String(p.for).endsWith(`>${cid}`)).map((p) => Math.round((now() - p.at) / 36e5)).join(), cards: () => (eng.store.index.table('watchRequests') || []).filter((x) => x && x.kind === 'held').length,
        boot: async () => { for (const w of eng.pendingWindows().filter((x) => x.kind === 'boot')) await eng.flushPending(FEED, ROOM, { kind: 'boot', pk: w.principal }); await eng.settleWakes(); },
        fresh: async (m, where = ROOM) => { await eng.onFresh(rec, where, m, { origin: 'test' }); await eng.settleWakes(); }, landed: async (cid, as) => { rows[cid] = as; await eng.membershipChanged(); await eng.settleWakes(); }, owed: () => eng.pendingWindows().map((w) => `${w.kind} ${w.principal}`).join(),
        recall: async (m) => { fs.writeFileSync(REVS, JSON.stringify({ revisions: { [m.vendorId]: { state: 'recalled' } } })); ahead += 61 * 6e4; await eng.pass(FEED, { force: true }); },
        sent: async (by) => { await eng.store.index.update(() => { const e = eng.store.index.entry(FEED, ROOM, { create: false }); e.sentBy = Object.fromEntries(Object.entries(by).map(([c, m]) => [`agent:${c}`, [String(m.vendorId)]])); }, { durable: true }); for (const m of Object.values(by)) { const r = await eng.react(FEED, ROOM, m.vendorId, 'rocket'); if (!r || r.ok === false) throw new Error(`NOT FORMED: a reaction on what was sent (${JSON.stringify(r)})`); } } });
    } finally { await eng.stop(); }
  };
  // …and it comes to its end: the bound also keeps the process up while the disk is waited for (the store's own timer for that is one of those `ringing` takes)
  const clock = globalThis.setTimeout, room = async (...how) => { let bound = null; try { return await Promise.race([roomOf(...how), new Promise((_, no) => { bound = clock(() => no(new Error('NOT FORMED: the scene does not come to its end')), 60e3); })]); } catch (e) { ok(false, 'each scene is formed', whereOf(e)); return NOTHING; } finally { clearTimeout(bound); } };
  /** the timers of more than four seconds (a window's, a start's) end when the scene says so: `ring(r)`; those that come again and again (the 30 s look at what is
   *  kept) stand until they are stopped: `ring.look(r)` = each comes once, `ring.looks()` = how many stand */
  const ringing = async (scene) => {
    const rings = [], looks = new Map(), { setTimeout: real, setInterval: every, clearInterval: end } = globalThis;
    globalThis.setTimeout = (f, ms, ...more) => { if (!(ms > 4e3)) return real(f, ms, ...more); rings.push(f); return { unref() { } }; };
    globalThis.setInterval = (f, ms, ...more) => { if (!(ms > 4e3)) return every(f, ms, ...more); const h = { unref() { } }; looks.set(h, f); return h; }; globalThis.clearInterval = (h) => { if (!looks.delete(h)) end(h); };
    const all = (list) => async (r) => { for (const f of list()) f(); await r.eng.settleWakes(); };
    try { return await scene(Object.assign(all(() => rings.splice(0)), { look: all(() => [...looks.values()]), looks: () => looks.size })); } finally { Object.assign(globalThis, { setTimeout: real, setInterval: every, clearInterval: end }); }
  };
  const CREWS = `group:${CREW}`, BUT = { watchExcept: [g(CREW)] }, onFar = (cid) => `everyone:*>${cid}`, far1 = () => ({ 'conv-far': HALF, 'conv-near': FREE }), free2 = () => ({ 'conv-far': FREE, 'conv-near': FREE });
  return { src, text, dirOf, GM, M8, ENGINE, CREW, CREWS, HALF, FREE, MEMBER, both, DIGEST, NOTE, BUT, onFar, far1, free2, until, engineWith, room, ringing };
}
