'use strict';
/**
 * WHAT THIS HUB KNOWS OF THE POOLS' LINKS, AND SINCE WHEN (B-54e3 U1c, 主开发 r15972 / r16610 / r16656, lane hub-loop-stalls). PURE: no fs,
 * no accounts list, its clocks handed in. A pool's link says which account a conversation bills: a conversation's own link, and the pool's
 * default (its name here is ''). This module keeps, for each link, the raw name it carries and the start of the read that said it, and for
 * each pool the names of its link folder as the last WHOLE listing told them. Who may be named for what it says is src/accounts.js's
 * (`linkShown` for a list, `linkKnown` for an answer with its age); the reads are src/server/pool-links-beat.js's.
 *
 * ONE ORDER FOR EVERY LANDING. Four things write here: this hub's own write, the beat's read, the read a device's word asks for, and what a
 * reader that decides has just read. EACH LANDING CARRIES THE START OF ITS OWN READ on the steady clock; an entry's `floor` is the latest of
 * this hub's write, the arrival of a device's word that says something else, and the start of the read that landed last. A LANDING WHOSE
 * READ BEGAN AT OR BEFORE THE FLOOR LANDS NOTHING. No count of writes is kept. Of a name with no entry the pool's last whole listing is what is
 * known: a read that began before it lands nothing either (it would bring back a link that is gone, or say «not there» of one that was made).
 *
 * «NOT THERE» is judged by the names of the last whole listing. A name it holds whose link was never read is NOT KNOWN, never «not there»:
 * the pool's default would answer for a conversation whose program bills its own link's account.
 *
 * A REMOVAL IS A WRITE: «gone» stands with its floor until a whole listing that BEGAN after it. A removal HANDED OFF THE LOOP has two
 * instants (r16656): from the ask to the landing the link is not known (`writing`), and the floor is set at the landing. A conversation's end
 * hands its own so (r15881); the others are made in their step.
 *
 * A MOVE HANDED OFF THE LOOP (row B-f8f8, 主开发 r18220) has the same two instants: from the decision to the landing the link is not known (`moving`), and at the
 * landing it carries its new name; a move that failed leaves what the link says to be read again.
 */
const AGE = require('./kept-age');

function create({ clocks = AGE.CLOCKS } = {}) {
  // pool id → { names: Set | null, listed: stamp | null, code, links: Map(name → entry) }
  // entry = { to: the raw name | null, seen: stamp | null, floor: steady ms, out: null | 'reading' | 'writing', since: stamp | null, code }
  //   to null with `seen`: it is not there. `out`: what the entry waits for. `code`: the last read's failure
  const pools = new Map();
  const slot = (pool) => { let p = pools.get(pool); if (!p) pools.set(pool, p = { names: null, listed: null, code: null, links: new Map() }); return p; };
  const entry = (pool, name) => { const p = pools.get(pool); return (p && p.links.get(name)) || null; };
  const now = () => AGE.stamp(clocks);
  const put = (pool, name, e) => { slot(pool).links.set(name, e); return e; };
  const after = (start, floor) => start.steady > floor;

  /** the start of a read that begins now */
  const begin = now;
  /** THIS HUB'S OWN WRITE, made in this step: the link carries `to` from now on; null: it is gone (the unlink answered, or nothing was there) */
  function wrote(pool, name, to) { const at = now(); put(pool, name, { to: to || null, seen: at, floor: at.steady, out: null, since: null, code: null }); }
  /** A WRITE OF THIS HUB THAT DID NOT DO WHAT IT ASKED (an unlink that failed): what the link says is not known, and it wants a read */
  function unsure(pool, name, code) { const was = entry(pool, name), at = now(); put(pool, name, { to: was ? was.to : null, seen: null, floor: at.steady, out: null, since: at, code: code || 'error' }); }
  /** A REMOVAL HANDED OFF THE LOOP: not known from now until `done(err)` is called at its landing */
  function writing(pool, name) {
    const was = entry(pool, name), at = now(), mine = put(pool, name, { to: was ? was.to : null, seen: null, floor: at.steady, out: 'writing', since: at, code: null });
    return (err = null) => { if (entry(pool, name) !== mine) return; if (err && err.code !== 'ENOENT') unsure(pool, name, err.code || err.name); else wrote(pool, name, null); };   // a write made since stands
  }
  /** A MOVE HANDED OFF THE LOOP: not known from now until `done(err)` at its landing; then the link carries `to`, or, where it failed, wants a read → false: a
   *  write made since stands, and nothing was changed here */
  function moving(pool, name, to) {
    const was = entry(pool, name), at = now(), mine = put(pool, name, { to: was ? was.to : null, seen: null, floor: at.steady, out: 'writing', since: at, code: null });
    return (err = null) => { if (entry(pool, name) !== mine) return false; if (err) unsure(pool, name, err.code || err.name); else wrote(pool, name, to); return true; };
  }
  /** A DEVICE'S WORD: it moved this link to `to`. Never the answer: a reason to read. Where it says what is kept, nothing changes here.
   *  Else the link is not known until a read that begins after this moment lands. → whether it said something else */
  function word(pool, name, to) {
    const was = entry(pool, name);
    if (was && was.out === 'writing') return false;
    if (was && was.seen && was.to === (to || null)) return false;
    const at = now();
    put(pool, name, { to: was ? was.to : null, seen: null, floor: at.steady, out: 'reading', since: at, code: null });
    return true;
  }
  /** A LINK'S READ LANDS: `{ to }`, `{ gone: true }` or `{ code }`, with the start of that read. → whether what is kept of the target changed */
  function landLink(pool, name, ans, start) {
    const was = entry(pool, name), p = pools.get(pool);
    if (!was && name !== '' && p && p.listed && (start.steady < p.listed.steady || (ans.code && !p.names.has(name)))) return false;   // the listing is newer; or it says the name is not there, and a read that does not answer changes nothing of that
    if (was && (was.out === 'writing' || !after(start, was.floor))) return false;
    if (ans.code) {   // it did not answer: what was known stays, and only grows older
      if (was) { was.code = ans.code; if (was.out === 'reading') was.out = null; } else put(pool, name, { to: null, seen: null, floor: -Infinity, out: null, since: start, code: ans.code });
      return false;
    }
    const to = ans.gone ? null : ans.to || null;
    put(pool, name, { to, seen: start, floor: start.steady, out: null, since: null, code: null });
    return !was || was.to !== to;
  }
  /** A POOL'S FOLDER WAS LISTED: `names` (whole), or `{ code }`. A name that is not in it is not there, unless something newer than the
   *  listing's start says otherwise; the default's link lies elsewhere and is not judged by it. → whether a kept target went */
  function landList(pool, ans, start) {
    const p = slot(pool);
    if (!Array.isArray(ans)) { p.code = (ans && ans.code) || 'error'; return false; }
    if (p.listed && !after(start, p.listed.steady)) return false;
    const names = new Set(ans); let went = false;
    p.names = names; p.listed = start; p.code = null;
    for (const [name, e] of [...p.links]) {
      if (name === '' || e.out === 'writing' || !after(start, e.floor)) continue;
      if (!names.has(name)) { p.links.delete(name); if (e.to) went = true; } else if (e.seen && !e.to) p.links.delete(name);   // kept as gone, and it is there again: its own read says what it carries
    }
    return went;
  }
  /** WHAT IS KNOWN of one link: `{ to, age }` · `{ gone: true, age }` · `{ unknown: 'never' | 'reading' | 'writing' | 'unread', since, code, last, age }` */
  function known(pool, name) {
    const p = pools.get(pool), e = p && p.links.get(name);
    if (e && e.seen && !e.out) return e.to ? { to: e.to, age: AGE.ageOf(e.seen, clocks) } : { gone: true, age: AGE.ageOf(e.seen, clocks) };
    if (e) return { unknown: e.out || (e.code ? 'unread' : 'never'), since: e.since, code: e.code, last: e.to, age: AGE.ageOf(e.since, clocks) };
    if (name !== '' && p && p.names && !p.names.has(name)) return { gone: true, age: AGE.ageOf(p.listed, clocks) };
    const code = (name !== '' && p && !p.names && p.code) || null;   // no listing was ever whole, and the last one failed
    return { unknown: code ? 'unread' : 'never', since: null, code, last: null, age: null };
  }
  /** THE NAMES OF A POOL'S LINK FOLDER, as known: the last whole listing's, with what this hub wrote or read since. A link that is being written, or that a
   *  device's word waits on, makes the listing not known: whoever asks it asks where each link leads next. → `{ names, age }` · `{ unknown, code, age }` */
  function listing(pool) {
    const p = pools.get(pool);
    if (!p || !p.names) return { unknown: p && p.code ? 'unread' : 'never', code: (p && p.code) || null, age: null };
    const names = new Set(p.names), age = AGE.ageOf(p.listed, clocks);
    for (const [name, e] of p.links) { if (name === '') continue; if (e.out) return { unknown: e.out, code: null, age }; if (e.seen) { if (e.to) names.add(name); else names.delete(name); } }
    return { names: [...names], age };
  }
  /** WHAT A LIST SHOWS of one link, however old: the raw name · null (it is not there, as far as anything told) · undefined (nothing told) */
  function shown(pool, name) {
    const p = pools.get(pool), e = p && p.links.get(name);
    if (e) return e.to ? e.to : e.seen ? null : undefined;
    return name !== '' && p && p.names && !p.names.has(name) ? null : undefined;
  }
  const drop = (pool) => pools.delete(pool);
  /** the pools something is kept of, and what a journal line or a suite counts */
  const facts = (pool) => { const p = pools.get(pool); return p ? { links: p.links.size, names: p.names ? p.names.size : null, listedAge: AGE.ageOf(p.listed, clocks), code: p.code } : null; };
  return { begin, wrote, unsure, writing, moving, word, landLink, landList, known, listing, shown, drop, facts, pools: () => [...pools.keys()] };
}

module.exports = { create };
