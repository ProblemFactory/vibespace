// channel-stretch-world.mjs — the scenes that test-channel-stretch and test-channel-stretch-refusals share (row B-7169): a scripted service that lists the
// newest message first and ends a catch-up at two hundred, a conversation held up to its twelfth message, and what is said to it since. Over
// scripts/channel-files-world.mjs (the REAL engine and store over a folder). No suite of its own.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import { require, REPO, M, ENG_SRC, ENG_REL, J, MIN, T0, NOW, A, ROOM, AGP, msg, talk, byLine, world, until } from './channel-files-world.mjs';

export const S = require(`${REPO}/src/channel-stretch.js`), OWN = 'src/server/channels-stretch.js', PURE = 'src/channel-stretch.js';
export const OWN_SRC = fs.readFileSync(`${REPO}/${OWN}`, 'utf8'), PURE_SRC = fs.readFileSync(`${REPO}/${PURE}`, 'utf8');
/** the engine over a copy of the part under test */
export const withOwn = (tag, from, to, src = OWN_SRC) => M.load(ENG_REL, anchored(ENG_SRC, "require('./channels-stretch.js')", `require(${J(M.write(OWN, anchored(src, from, to, tag), tag, { esm: false }))})`, 'the engine over that copy'), `${tag}-engine`);
export const withRules = (tag, from, to) => { const rules = M.write(PURE, anchored(PURE_SRC, from, to, tag), tag, { esm: false }); return withOwn(`${tag}-own`, "require('../channel-stretch.js')", `require(${J(rules)})`); };

export const inOrder = (list) => list.slice().sort((a, b) => a.at - b.at || (a.vendorId < b.vendorId ? -1 : 1));
/** A service that lists the newest message first and ends a catch-up at two hundred. `asked` = the places a page older than was asked from, `refuse` = (n) → the fault of that request */
export function service(said) {
  let walk = null;
  const s = { said, asked: [], refuse: null, catches: 0 };
  s.history = async (_conv, { anchor, limit }) => {
    s.catches++;
    const list = inOrder(s.said);
    if (!walk || walk.newest !== anchor) walk = { stop: anchor, end: list.length, newest: null, n: 0 };
    const w = walk, page = list.slice(Math.max(0, w.end - limit), w.end), i = page.findIndex((x) => x.vendorId === w.stop), fresh = i < 0 ? page : page.slice(i + 1);
    w.end -= page.length; w.n += fresh.length; if (!w.newest && fresh.length) w.newest = fresh.at(-1).vendorId;
    const reached = i >= 0, next = w.end > 0, done = reached || !next || w.n >= 200;
    if (done) walk = null;
    return { records: fresh, anchor: w.newest || w.stop, reachedAnchor: done, complete: done, newestFirst: true, ...(done && !reached && next ? { bounded: true } : {}) };
  };
  s.older = async (_conv, { before, limit }) => {
    s.asked.push(before);
    const no = s.refuse && s.refuse(s.asked.length); if (no) throw no;
    const list = inOrder(s.said).filter((x) => x.at < before.at || (x.at === before.at && x.vendorId < (before.vendorId || '')));
    return { records: list.slice(-limit), exhausted: list.length <= limit };
  };
  return s;
}
/** `n` messages, one a minute from minute `from` on; every hundredth names the person */
export const night = (n, from = 60, id = 'n') => Array.from({ length: n }, (_, i) => msg(ROOM, `${id}${String(i).padStart(4, '0')}`, from + i, ['ada', 'brook'][i % 2], `${i % 10 ? 'said' : 'urgent'} ${i}`, i % 100 === 50 ? { mentions: [{ id: 'u-own', name: 'Me' }] } : {}));
export const ONE = ['stretch', [[ROOM, talk(ROOM), byLine(ROOM)]]];
export const SIDE = 'side', TWO = ['stretch-two', [[ROOM, talk(ROOM), byLine(ROOM)], [SIDE, talk(SIDE), byLine(SIDE)]]];
export const LIMIT = { olderHistory: 'page', walk: 'older-pager' };

/** the conversation held up to the twelfth message, and what the service has beside */
export async function scene(E, tag, said, { settings = {}, anchor = `${ROOM}-m11`, caps = {}, verbs = {}, beside = null, limits = null } = {}) {
  const v = service([...talk(ROOM), ...said]), v2 = beside && service([...talk(SIDE), ...beside]), timers = [], of = (c) => (c === SIDE ? v2 : v);
  const w = await world(E, tag, beside ? TWO : ONE, { settings: { 'channels.pushCoalesceSeconds': 0, ...settings }, caps: { ...LIMIT, ...caps }, limits, verbs: (x, deps) => ({ history: (c, o) => of(c).history(c, o), older: (c, o) => of(c).older(c, o), ...(typeof verbs === 'function' ? verbs(x, deps) : verbs) }),
    deps: { walkLater: (key, ms, run) => { const i = key.startsWith('stretch:') ? timers.findIndex((x) => x.key === key) : -1; timers.splice(i < 0 ? timers.length : i, i < 0 ? 0 : 1, { key, ms, run }); }, diskRead: () => ({ free: 1e12, total: 2e12 }) } });
  Object.assign(w, { v, v2, timers, waits: [] });
  await w.eng.store.index.update(() => { const en = w.eng.store.index.entry(A, ROOM); if (anchor) Object.assign(en, { anchor, walkedAt: T0 + 12 * MIN }); else { delete en.anchor; delete en.walkedAt; } if (beside) Object.assign(w.eng.store.index.entry(A, SIDE), { anchor: `${SIDE}-m11`, walkedAt: T0 + 12 * MIN }); });
  /** the looks of this part run one after another, the clock moved on by what each waits; at most `most` */
  w.looks = async (most = 200) => { let n = 0; for (; n < most; n++) { const i = timers.findIndex((x) => x.key.startsWith('stretch:')); if (i < 0) break; const [x] = timers.splice(i, 1); w.waits.push(x.ms); w.now = (w.now || NOW) + x.ms; await x.run(); } await w.eng.settleWakes(); return n; };
  /** …until the service was asked `n` times (a look that waits asks nothing) */
  w.asks = async (n) => { for (let i = 0; i < 20 && v.asked.length < n; i++) await w.looks(1); return v.asked.length; };
  w.next = () => (timers.find((x) => x.key.startsWith('stretch:')) || {}).ms;
  /** the program is started again: what stands is what was written, and its first pass is over (live work goes first) */
  w.again = async () => { timers.length = 0; await w.restart(); w.eng.start(); await until(() => w.next() !== undefined); await w.eng.pass(A, { force: true }); };
  w.catch = async (c = ROOM) => { w.now = (w.now || NOW) + 5 * MIN; return w.eng.refresh(A, c); };
  /** the messages as they stand in the log */
  w.log = () => fs.readFileSync(w.file[ROOM].log, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x));
  w.holds = () => { const got = w.log(), ids = got.map((x) => x.vendorId), all = inOrder(v.said).map((x) => x.vendorId); return { n: ids.length, twice: ids.length - new Set(ids).size, missing: all.filter((x) => !ids.includes(x)).length, inOrder: ids.join() === inOrder(got).map((x) => x.vendorId).join() }; };
  w.gaps = () => S.read(w.row(ROOM));
  w.page = async (more = {}) => { const r = await w.eng.messagesAsync(A, ROOM, { limit: 50, ...more }); return { ids: r.map((x) => x.vendorId), gaps: r.gaps || [], first: r[0] }; };
  /** an agent follows the conversation: a message that says «urgent» wakes it */
  w.follow = async (rules = [{ kind: 'keyword', value: 'urgent' }]) => {
    const fr = await w.eng.setFilter(A, ROOM, { rules }), scope = { kind: 'conversation', convId: ROOM };
    const ac = await w.eng.setAccess(A, scope, [{ principal: AGP, authority: 'draft' }]), wt = await w.eng.setWatchers(A, scope, [{ principal: AGP, notify: 'wake', mode: 'filtered', filterId: fr.filter && fr.filter.id, dailyWakeCap: 100 }]);
    await w.eng.settleWakes(); w.woke.length = 0; return !!(fr.ok && ac.ok && wt.ok);
  };
  w.heard = () => { const out = { turns: w.woke.filter((x) => !x.stash).length, lines: w.woke.filter((x) => x.stash).map((x) => x.text) }; w.woke.length = 0; return out; };
  return w;
}
export const NIGHT = night(1000), id = (i) => `${ROOM}-n${String(i).padStart(4, '0')}`;
