// channel-old-gaps-world.mjs — the scenes that test-channel-old-gaps, its -told and test-channel-stop-topics share (rows B-7169, B-9692): the folder an older program left behind, whose catch-ups
// ended at two hundred messages and said nothing of the others, and a scripted service that has them all. Over scripts/channel-files-world.mjs (the REAL engine and store over a folder). No suite of its own.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import { CH, M, ENG_SRC, ENG_REL, J, MIN, T0, NOW, A, ROOM, AGP, msg, talk, byLine, world, until } from './channel-files-world.mjs';
import { S, OWN, PURE, OWN_SRC, PURE_SRC, SIDE, inOrder, service as paged } from './channel-stretch-world.mjs';

/** the engine over a copy (`src`) of the part under test */
export const over = (src, tag) => M.load(ENG_REL, anchored(ENG_SRC, "require('./channels-stretch.js')", `require(${J(M.write(OWN, src, tag, { esm: false }))})`, 'the engine over that copy'), `${tag}-engine`);
/** the part under test (`src`) over rules that say one thing otherwise */
export const overRules = (tag, from, to, src = OWN_SRC) => anchored(src, "require('../channel-stretch.js')", `require(${J(M.write(PURE, anchored(PURE_SRC, from, to, tag), tag, { esm: false }))})`, 'the rules');
export const sixADay = (tag, src) => overRules(tag, 'const OLD_A_DAY = 480;', 'const OLD_A_DAY = 6;', src);

export const said = (n, from, id = 'n', conv = ROOM) => Array.from({ length: n }, (_, i) => msg(conv, `${id}${String(i).padStart(4, '0')}`, from + i, ['ada', 'brook'][i % 2], `${i % 10 ? 'said' : 'urgent'} ${i}`));
/** ONE CATCH-UP OF THE FORMER PROGRAM, laid behind `log`: `missed` page by page, the newest first, two hundred at most; `by` = what came by itself between two pages */
export function walked(log, missed, { page = 50, by = {} } = {}) {
  const out = log.slice();
  for (let end = missed.length, k = 0; end > 0 && k * page < 200; k++) { const p = missed.slice(Math.max(0, end - page), end); out.push(...p, ...(by[k] || [])); end -= p.length; }
  return out;
}
export const HELD = talk(ROOM), NIGHT = said(1000, 60);

/** A service that lists what is older than a message, newest first. `asked` = each request's place */
export function service(all) {
  const s = { said: all, asked: [], shut: null }, no = (what) => { if (s.shut === 'all' || s.shut === what) throw new CH.ChannelError('forbidden', 'made up', { retryable: false }); };
  s.older = async (_c, { before, limit }) => { s.asked.push(before); no('older'); if (s.fault) { s.fault = false; throw new CH.ChannelError('vendor-error', 'made up', { retryable: true }); } const list = inOrder(s.said).filter((x) => x.at < before.at || (x.at === before.at && x.vendorId < (before.vendorId || ''))); return { records: list.slice(-limit), exhausted: list.length <= limit }; };
  const walk = paged(all);   // a catch-up, page by page: it ends at two hundred
  s.history = async (c, o) => { no('history'); walk.said = s.said; return walk.history(c, o); };
  return s;
}
/** an agent follows the conversation: a message that says «urgent» wakes it; `all`: any message */
export async function followed(w, { all = false } = {}) {
  const fr = await w.eng.setFilter(A, ROOM, { rules: [{ kind: 'keyword', value: 'urgent' }] }), scope = { kind: 'conversation', convId: ROOM };
  await w.eng.setAccess(A, scope, [{ principal: AGP, authority: 'draft' }]); await w.eng.setWatchers(A, scope, [{ principal: AGP, notify: 'wake', dailyWakeCap: 100, ...(all ? { mode: 'all' } : { mode: 'filtered', filterId: fr.filter && fr.filter.id }) }]); await w.eng.settleWakes(); w.woke.length = 0;
}
/** the folder of the former program: `log` as it wrote it, everything read; `all` = what the service has. Not started yet. `beside` = [the log, what the service has] of a second conversation (SIDE); `order` = whose
 *  older messages were asked for, one after another; `line` = the message with a side line: one of the log's newest, where it is long */
export async function scene(E, tag, name, log, all, { beside = null, settings = {}, caps = {}, deps = {}, line = 'm9' } = {}) {
  const v = service(all), v2 = beside && service(beside[1]), of = (c) => (c === SIDE ? v2 : v), timers = [], order = [], last = inOrder(log).at(-1);
  const w = await world(E, tag, [name, [[ROOM, log, byLine(ROOM, line)], ...(beside ? [[SIDE, beside[0], byLine(SIDE)]] : [])]], { cold: true, settings: { 'channels.pushCoalesceSeconds': 0, ...settings }, caps: { olderHistory: 'page', walk: 'older-pager', ...caps },
    verbs: () => ({ history: (c, o) => of(c).history(c, o), older: (c, o) => { order.push(c); return of(c).older(c, o); } }),
    deps: { walkLater: (key, ms, run) => { const i = key.startsWith('stretch:') ? timers.findIndex((x) => x.key === key) : -1; timers.splice(i < 0 ? timers.length : i, i < 0 ? 0 : 1, { key, ms, run }); }, diskRead: () => ({ free: 1e12, total: 2e12 }), ...deps } });
  Object.assign(w, { v, v2, timers, order, waits: [] });
  await w.eng.store.index.update(() => { for (const [c, z] of [[ROOM, last], ...(beside ? [[SIDE, inOrder(beside[0]).at(-1)]] : [])]) { const en = w.eng.store.index.entry(A, c); delete en.looked; Object.assign(en, { anchor: z.vendorId, walkedAt: T0, lastAt: z.at, readAt: z.at, unread: 0 }); } }, { durable: true });
  const next = () => timers.findIndex((x) => x.key.startsWith('stretch:'));
  w.start = async () => { w.eng.start(); await until(() => w.row(ROOM).looked === 1 && (!beside || w.row(SIDE).looked === 1)); for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 10)); await w.eng.pass(A, { force: true }); };
  w.again = async () => { timers.length = 0; await w.restart(); await w.start(); };
  w.looks = async (most = 300) => { let n = 0; for (; n < most; n++) { const i = next(); if (i < 0) break; const [x] = timers.splice(i, 1); w.waits.push(x.ms); w.now = (w.now || NOW) + x.ms; await x.run(); } await w.eng.settleWakes(); return n; };
  /** …up to the look that waits longer than `ms` */
  w.till = async (ms) => { for (let n = 0; n < 300; n++) { const i = next(); if (i < 0 || timers[i].ms > ms) return i < 0 ? null : timers[i].ms; await w.looks(1); } return null; };
  w.log = () => fs.readFileSync(w.file[ROOM].log, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x));
  w.holds = () => { const ids = w.log().map((x) => x.vendorId); return { n: ids.length, twice: ids.length - new Set(ids).size, missing: v.said.filter((x) => !ids.includes(x.vendorId)).length }; };
  w.gaps = () => S.read(w.row(ROOM));
  w.spots = async () => (await w.eng.messagesAsync(A, ROOM, { limit: 200 })).gaps || [];
  w.follow = (how) => followed(w, how);
  w.writes = []; const real = w.eng.store.prependRecordsAsync; w.eng.store.prependRecordsAsync = async (...a) => { const o = await real(...a); w.writes.push(o.appended); return o; };
  return w;
}
export const ALL = [...HELD, ...NIGHT], WAS = walked(HELD, NIGHT), id = (i) => `${ROOM}-n${String(i).padStart(4, '0')}`;
