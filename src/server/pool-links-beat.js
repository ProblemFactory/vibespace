'use strict';
/**
 * THE POOLS' LINKS, READ EVERY HALF MINUTE (B-54e3 U1c, 主开发 r15972 / r16610 / r16656, lane hub-loop-stalls). ORCH.
 *
 * What this hub knows of its account pools' links is kept in memory with its age (src/pool-links-kept.js, inside src/accounts.js). Most of it
 * comes from this hub's own writes. What another hand writes (this machine's own helper while no hub was attached; a hand on the folder) is
 * seen here: each pool's default link, the names in each pool's link folder, and the link of each conversation this hub holds. A name in the
 * folder whose conversation is not held stays unread: nobody asks for it.
 *
 * THE BOUNDS. Each call goes through the file door in a lane of its own (src/safe-fs.js `links`: one worker thread, a call at a time) and has
 * 5 s. A folder where a call ran into that is left for that round; the other pools are read in it. The file door then refuses what hung by its
 * name, 30 s the first time and twice as long each time after, up to 8 minutes: a folder that hung is asked again only then, not at the next
 * beat, and what is known of its links grows older meanwhile. A round has 25 s: past it, it ends where it stands and the next begins there. One round at a time; a tick while one is out starts nothing. A thread ended with a call that
 * never came back stays until the system gives it back: with four of those nothing new is read, said once, and once when it reads again.
 *
 * EACH ANSWER LANDS BY ITSELF, with the start of its own read (accounts.linkLanded / linksListed judge whether it is new). An answer that did not
 * come leaves what was known: it only grows older, and whoever asks sees the age. What the lists show of a round's changes goes to the pages
 * ONCE, at the round's end (accounts.linksRound).
 */
const EVERY_MS = 30e3, CALL_MS = 5e3, ROUND_MS = 25e3, ENDS_MOST = 4, ASIDE_MS = 1e3;
const TEMP_NAME = /\.swap-[0-9a-f]+$/;   // a re-point's own name, there for a moment (src/account-material.js repointPoolSymlink)

/** the three calls, over the hub's file door (`safeFs`: its getter — the hub builds the door after this) */
function doorOver(safeFs, callMs = CALL_MS) {
  const call = async (op, p) => { const f = safeFs(); if (!f) throw Object.assign(new Error('the hub has no file door'), { code: 'no-file-door' }); return f.call(op, { path: p }, { lane: 'links', timeoutMs: callMs }); };
  return {
    readlink: async (p) => (await call('readlink', p)).to,
    names: async (p) => (await call('names', p)).names,
    ends: () => { const f = safeFs(); return f ? f.lane('links').stats().ending || 0 : 0; },   // threads ended with their call still out
  };
}

/**
 * accounts: the store. door: { readlink(path), names(path), ends() }. held(): [{ poolId, sessKey }] of the conversations this hub holds.
 * aside(): the pools' own deciding round is reading now. clock: a steady one, for the round's bound. set / clear: the timers.
 */
function create({ accounts, door, held = () => [], aside = () => false, clock = () => performance.now(), log = (m) => console.log(m), warn = (m) => console.warn(m), set = setTimeout, clear = clearTimeout } = {}) {
  let out = null, next = null, stopped = false;
  let from = null;           // the last step of a round that was cut: the next one begins after it
  let early = new Set();     // the links read since the start, until one pass went through whole (then null): what their first answers write says «start»
  let slowSaid = false, endsSaid = false;
  const silent = new Map();  // pool id → the code said of it, while its links do not answer (a call that ran into its bound is refused by another word the next time: one state)

  const codeOf = (e) => (e && (e.code || (e.safeFsTimeout ? 'timed-out' : e.name))) || 'error';
  const crowded = () => door.ends() >= ENDS_MOST;
  /** one link: read, and landed */
  async function readOne(poolId, sessKey, at, why, words = null) {
    const start = accounts.linkReadBegins();
    let ans, late = false;
    try { ans = { to: basename(await door.readlink(at)) }; } catch (e) { ans = e && e.code === 'ENOENT' ? { gone: true } : { code: codeOf(e) }; late = !!(e && e.safeFsTimeout); }
    return { ...accounts.linkLanded(poolId, sessKey, ans, start, { why, words }), code: ans.code || null, late };
  }
  const basename = (t) => { const s = String(t).replace(/\/+$/, ''); return s.slice(s.lastIndexOf('/') + 1); };

  /** what one whole pass asks, in its order: a pool's default, its folder, the links of its held conversations */
  function steps() {
    const all = [], mine = new Map();
    for (const h of held()) { if (!h || !h.poolId || !h.sessKey) continue; const l = mine.get(h.poolId) || []; l.push(h.sessKey); mine.set(h.poolId, l); }
    for (const p of accounts.linkPlaces()) {
      all.push({ key: `${p.poolId}|`, poolId: p.poolId, sessKey: null, at: p.link });
      if (!p.dir) continue;
      all.push({ key: `${p.poolId}/`, poolId: p.poolId, folder: p.dir });
      for (const k of mine.get(p.poolId) || []) all.push({ key: `${p.poolId}|${k}`, poolId: p.poolId, sessKey: k, at: accounts.sessionPoolLinkPath(p.poolId, k), dir: p.dir });
    }
    return all;
  }
  async function round() { const words = accounts.linksRound(); try { return await pass(words); } finally { words.told(); } }
  async function pass(words) {
    const all = steps(); if (!all.length) return { asked: 0 };
    const at0 = from ? all.findIndex((s) => s.key === from) + 1 : 0, line = [...all.slice(at0), ...all.slice(0, at0)];
    const t0 = clock(), left = new Set(), bad = new Map(), seen = new Set(), sum = { asked: 0, moved: 0, rowed: 0, crowded: false }; let cut = false, last = from;
    for (const s of line) {
      if (stopped) return sum;
      if (clock() - t0 >= ROUND_MS) { cut = true; break; }
      if (crowded()) { sum.crowded = true; break; }
      const place = s.folder || s.dir || null; last = s.key;
      if (place && left.has(place)) continue;   // a call in this folder ran into its bound: the rest of it waits for the next beat
      const first = !!early && !early.has(s.key); if (first) early.add(s.key);
      seen.add(s.poolId); sum.asked++;
      if (s.folder) {
        const start = accounts.linkReadBegins(); let names;
        try { names = (await door.names(s.folder)).filter((n) => !TEMP_NAME.test(n)); } catch (e) { names = e && e.code === 'ENOENT' ? [] : { code: codeOf(e) }; if (e && e.safeFsTimeout) left.add(place); }   // no folder: no conversation has a link of its own
        accounts.linksListed(s.poolId, names, start, { words });
        if (names.code && !bad.has(s.poolId)) bad.set(s.poolId, names.code);
        continue;
      }
      const r = await readOne(s.poolId, s.sessKey, s.at, first ? 'start-check' : 'beat-check', words);
      if (r.late && place) left.add(place);
      if (r.code && !bad.has(s.poolId)) bad.set(s.poolId, r.code);
      sum.moved += r.moved ? 1 : 0; sum.rowed += r.rowed ? 1 : 0;
    }
    from = cut || sum.crowded ? last : null; if (!cut && !sum.crowded) early = null;
    speak(sum, cut, bad, seen);
    return sum;
  }
  /** the journal: a state is said once when it begins and once when it ends — by pool id and code, never a name */
  function speak(sum, cut, bad, seen) {
    if (sum.crowded !== endsSaid && (sum.crowded || sum.asked)) { endsSaid = sum.crowded; if (endsSaid) warn(`[pool-links] nothing new is read of the pools' links: ${ENDS_MOST} reads were ended and have not come back from the system (what is known only grows older)`); else log('[pool-links] the pools\' links are read again'); }
    for (const [p, code] of bad) if (!silent.has(p)) { silent.set(p, code); warn(`[pool-links] ${p}: its links do not all answer (${code}) — what is known of them only grows older`); }
    for (const p of [...silent.keys()]) if (seen.has(p) && !bad.has(p) && !cut && !sum.crowded) { silent.delete(p); log(`[pool-links] ${p}: its links answer again`); }
    if (cut && !slowSaid) { slowSaid = true; warn(`[pool-links] one pass over the pools' links takes more than a round of ${ROUND_MS / 1000} s: it goes on in the next one`); }
    if (!cut && !sum.crowded && slowSaid) { slowSaid = false; log('[pool-links] a pass over the pools\' links fits one round again'); }
    if (sum.rowed) log(`[pool-links] ${sum.rowed} link(s) and the slot record differed: the link's row is written`);
  }
  /** ONE BEAT NOW (a suite's hand, and every tick's): the round that is out, or a new one */
  function beat() { if (!out) out = round().catch((e) => { warn(`[pool-links] a round ended by a fault of its own (${(e && (e.code || e.name)) || 'error'})`); return { asked: 0 }; }).finally(() => { out = null; }); return out; }
  function tick(again = false) {
    if (stopped) return;
    if (!again && !out && aside()) { next = later(() => tick(true), ASIDE_MS); return; }   // the pools' deciding round reads the same disk: a second later, whatever it does then
    if (!out) beat();
    next = later(() => tick(), EVERY_MS - (again ? ASIDE_MS : 0));
  }
  const later = (fn, ms) => { const t = set(fn, ms); if (t && t.unref) t.unref(); return t; };
  /** THE READ A DEVICE'S WORD ASKS FOR (accounts.setLinkReader): one link, off its turn; settles when it landed or its bound is over */
  async function ask(poolId, sessKey) {
    const p = accounts.linkPlaces().find((x) => x.poolId === poolId); if (!p) return;
    if (crowded()) { accounts.linkLanded(poolId, sessKey, { code: 'no-thread' }, accounts.linkReadBegins()); return; }
    await readOne(poolId, sessKey, sessKey == null ? p.link : accounts.sessionPoolLinkPath(poolId, sessKey), 'beat-check');
  }
  accounts.setLinkReader(ask);
  return { start: () => { if (!next && !stopped) next = later(() => tick(), 0); }, stop: () => { stopped = true; if (next) clear(next); next = null; accounts.setLinkReader(null); }, beat, ask, facts: () => ({ out: !!out, from, silent: [...silent.keys()], first: !!early }) };
}

module.exports = { create, doorOver, EVERY_MS, CALL_MS, ROUND_MS, ENDS_MOST, ASIDE_MS };
