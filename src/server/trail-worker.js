'use strict';
/**
 * THE BOOK OF DECISIONS, READ (src/server/trail.js, a pool of one, a deadline): data/trail.jsonl is read HERE, never on the hub's loop. A file that is not there is an empty book; one that cannot be read is thrown, and whoever asked says «not ready», never
 * «nobody decided it». The lines that wait in the hub's memory come along (`waiting`), and each number is taken once.
 *   · THE FILE IS GONE THROUGH ONCE, by slices, and what is kept of it is WHERE THE LINES OF EACH KEY STAND (`Filed`), never a line: a start's four beginnings are one reading, a question reads the few lines that it needs, and what was written since is read on from there.
 *     A file that is another one than it was (its end differs, a line is not where it stood) is gone through anew
 *   held   what stands in a store against the last word of each key → the lines to write: a beginning with what stood already, or what was found otherwise. They are made here, so the loop only hands them on
 *   walk   from one key up to whoever began it (src/trail.js walk) · why: one whole question of src/server/why.js · since: every line about the keys that begin so, from an hour on (src/server/team-went.js) · size: how large the file is now
 */
const fs = require('fs');
const { parentPort, isMainThread } = require('worker_threads');
const T = require('../trail.js');
const { readExactSync } = require('../read-exact.js');

const SLICE = 1024 * 1024, LINE = 512, NEAR = 200, LATEST = 8192, NL = 10;
const stale = () => Object.assign(new Error('the file is another one than it was'), { code: 'ESTALEBOOK' });

/** THE BOOK OF ONE FILE, as src/trail.js bookOf has it: the places of the lines that name a key, by their numbers, and the changed ids. `reading(fn)`: what came since is taken in first, and the file is open while `fn` asks */
class Filed {
  constructor(file) { this.file = file; this.forget(); }
  forget() { this.pos = 0; this.end = Buffer.alloc(0); this.at = new Map(); this.from = new Map(); this.to = new Map(); this.latest = []; this.top = 0; this.near = new Map(); this.size = 0; }   // `at`: key → [number, place, number, place, …], the smallest number first · `latest`: [number, time] of the last lines, `top`: the highest number in front of those
  reading(fn) {
    const again = () => { this.near.clear(); let fd = null; try { fd = fs.openSync(this.file, 'r'); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; this.forget(); } this.fd = fd; try { if (fd !== null) this.grow(); return fn(this); } finally { this.fd = null; this.near.clear(); if (fd !== null) fs.closeSync(fd); } };
    try { return again(); } catch (e) { if (!e || e.code !== 'ESTALEBOOK') throw e; this.forget(); return again(); }
  }
  /** the lines behind `pos`, whole ones alone: one whose end is not there yet is read with what follows it */
  grow() {
    const size = fs.fstatSync(this.fd).size, was = this.end.length ? this.bytes(this.pos - this.end.length, this.end.length) : null; if (size < this.pos || (was && !was.equals(this.end))) this.forget();
    this.size = size; if (size === this.pos) return;
    const buf = Buffer.allocUnsafe(Math.min(SLICE, size - this.pos)); let left = Buffer.alloc(0), at = this.pos;
    for (;;) {
      const n = fs.readSync(this.fd, buf, 0, buf.length, at); if (!n) break; at += n; const text = left.length ? Buffer.concat([left, buf.subarray(0, n)]) : buf.subarray(0, n); let a = 0;
      for (let z = text.indexOf(NL); z >= 0; z = text.indexOf(NL, a)) { if (z > a) this.take(text.toString('utf8', a, z), this.pos); this.pos += z + 1 - a; a = z + 1; }
      left = Buffer.from(text.subarray(a));
    }
    this.end = this.pos ? this.bytes(Math.max(0, this.pos - 64), Math.min(64, this.pos)) : Buffer.alloc(0);
  }
  take(raw, place) {
    const l = T.readLine(raw); if (!l) return; const put = (m, k, v) => { if (m.has(k)) m.get(k).push(v); else m.set(k, [v]); };
    this.latest.push([l.n, l.at]); if (this.latest.length > LATEST) for (const [n] of this.latest.splice(0, LATEST / 2)) this.top = Math.max(this.top, n);
    for (const s of l.sets) {
      if (l.act === 'renamed') { put(this.from, s.from, { n: l.n, at: l.at, to: s.to }); put(this.to, s.to, { n: l.n, at: l.at, from: s.from }); continue; } if (!s || typeof s.k !== 'string') continue;
      let p = this.at.get(s.k); if (!p) this.at.set(s.k, p = []); let i = p.length; p.push(l.n, place); for (; i > 0 && p[i - 2] > l.n; i -= 2) { p[i] = p[i - 2]; p[i + 1] = p[i - 1]; } p[i] = l.n; p[i + 1] = place;   // (a line that rode in a store's own file lands behind later ones)
    }
  }
  bytes(from, n) { const b = Buffer.allocUnsafe(n); return b.subarray(0, readExactSync(this.fd, b, 0, n, from)); }
  line(n, place) {
    const had = this.near.get(place); if (had) return had; let b = this.bytes(place, LINE), z = b.indexOf(NL); for (let more = LINE * 8; z < 0 && b.length >= more / 8; more *= 8) { b = this.bytes(place, more); z = b.indexOf(NL); }
    const l = z < 0 ? null : T.readLine(b.toString('utf8', 0, z)); if (!l || l.n !== n) throw stale(); this.near.set(place, l); if (this.near.size > NEAR) this.near.delete(this.near.keys().next().value); return l;
  }
  * newestFirst(k) { const p = this.at.get(k) || []; for (let i = p.length - 2; i >= 0; i -= 2) yield this.line(p[i], p[i + 1]); }
  last(k, below, may) { return T.lastOf(this.newestFirst(k), k, below === undefined ? Infinity : below, may); }
  of(k) { return [...this.newestFirst(k)].reverse(); }
  numbers(k) { return (this.at.get(k) || []).filter((_, i) => i % 2 === 0); }
  into(id) { return this.to.get(id) || []; }
  outOf(id) { return this.from.get(id) || []; }
  keys() { return this.at.keys(); }
  /** is this line there? */
  has(l) { return l.act === 'renamed' ? this.into(l.sets[0].to).some((c) => c.n === l.n) : (this.at.get(l.sets[0].k) || []).some((x, i) => i % 2 === 0 && x === l.n); }
}
let filed = null;
const reading = (file, fn) => { if (!filed || filed.file !== file) filed = new Filed(file); return filed.reading(fn); };

/** two books read as one, each number once; `hides(x)`: what of them is not there for this reader (a line, or a changed id) */
function both(a, b, hides = () => false) {
  const ids = (f) => (id) => { const l = a[f](id), its = new Set(l.map((c) => c.n)); return [...l, ...b[f](id).filter((c) => !its.has(c.n))].filter((c) => !hides(c)); };
  return { last: (k, below, may) => { const can = (l, s) => !hides(l) && (!may || may(l, s)), x = a.last(k, below, can), y = b.last(k, below, can); return !x ? y : !y || y.line.n <= x.line.n ? x : y; },
    numbers: (k) => [...new Set([...a.numbers(k), ...b.numbers(k)])],   // (also of one that this reader passes by: a name it had is a name it had)
    of: (k) => { const l = a.of(k), its = new Set(l.map((x) => x.n)); return [...l, ...b.of(k).filter((x) => !its.has(x.n))].filter((x) => !hides(x)); }, into: ids('into'), outOf: ids('outOf'), keys: () => new Set([...a.keys(), ...b.keys()]) };
}
const linesOf = (waiting) => waiting.flatMap((t) => String(t).split('\n')).filter(Boolean).map(T.readLine).filter(Boolean);

/** the record of the grants before this one, oldest first → { given, taken }: key → { at, word } of the last line that put it there, and that took it away. Read at every start: a hub of an earlier release may have written there in between */
function oldRecord(files) {
  const given = new Map(), taken = new Map(), put = (m, k, v) => { const had = m.get(k); if (!had || had.at <= v.at) m.set(k, v); }, text = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { if (e && e.code === 'ENOENT') return ''; throw e; } };   // (at most 4 MB each: its own ring)
  for (const f of files) for (const raw of text(f).split('\n')) {
    let l; try { l = JSON.parse(raw); } catch { continue; } if (!l || typeof l.door !== 'string' || typeof l.resource !== 'string') continue;
    const v = { at: Number(l.at) || 0, word: String(l.by || '') }, key = (head, who) => T.safeKey(T.K[head](l.door, l.resource, String(who).replace(/ \(only\)$/, '')));
    for (const [side, head] of [['to', 'grant'], ['except', 'except']]) { const d = l[side]; if (!d || typeof d !== 'object') continue; for (const who of d.added || []) put(given, key(head, who), v); for (const who of d.removed || []) put(taken, key(head, who), v); }
    if (l.op === 'leave-out-along' && typeof l.to === 'string') put(given, key('except', `conversation:${l.to}`), v);
    if (l.op === 'move' && l.from && l.to) for (const [k, had] of [...given]) if (k.includes(`|${l.door}|${l.resource}|`) && T.idsIn(k).includes(l.from)) put(given, T.withId(k, l.from, l.to), { ...had });
  }
  return { given, taken };
}

function held(file, { old, store, act = 'grant', heads, stays, standing, renames, back, waiting, n0, room, at }) {
  const end = n0 + room, came = (l) => l.n >= n0 && l.n < end + 600000 && l.at >= at, mem = linesOf(waiting), book = both(file, T.bookOf(mem), came);   // (`came`: of what came since this look, which `standing` has not heard of. One of far ahead is of a life whose clock stood ahead, and one of before this look by its own time is of a life that ended a moment ago: a beginning takes many numbers at once)
  let max = file.top; for (const [n, t] of [...file.latest, ...mem.map((l) => [l.n, l.at])]) if (n > max && !came({ n, at: t })) max = n;
  const begins = [...file.of(T.K.store(store)), ...mem.filter((l) => l.sets.some((s) => s.k === T.K.store(store)))].filter((l) => l.act === 'begins').pop() || null, began = begins ? begins.at : 0;
  const has = mem.filter((l) => back.includes(l.n) && file.has(l)).map((l) => l.n), out = []; let n = Math.max(n0, max + 1); const mint = () => n++;
  const was = oldRecord(old), unsaid = (word) => ({ kind: 'unknown', ...(word ? { said: word } : {}) }), groups = new Map(), put = (g, when, word, s) => { const k = `${g}\0${when}\0${word}`; if (!groups.has(k)) groups.set(k, { at: when, word, sets: [] }); groups.get(k).sets.push(s); };
  const said = (raw) => { for (const l of T.linesOf({ via: null, under: [], ...raw }, mint)) out.push(l); };
  // (what the last life could not say any more: an id that changed, known from the list of them)
  for (const r of renames) if (begins && r.at >= began && !book.outOf(r.from).some((c) => c.to === r.to)) said({ at: r.at, act: 'renamed', by: { kind: 'hub', id: 'id-change' }, sets: [{ from: r.from, to: r.to }], found: true });
  let found = 0, old1 = 0; const now = T.standsBy(both(book, T.bookOf(out)), heads, (door) => stays.includes(door));
  if (!begins) {
    const first = mint();   // (what this life has said already is not said again as something that stood before)
    for (const [k, to, when, word] of standing) { const t = now.get(T.safeKey(k)); if (t && JSON.stringify(t.to) === JSON.stringify(to)) continue; old1++; const h = was.given.get(T.safeKey(k)), p = T.partsOf(k); put(`${p.door || ''} ${p.resource || p.a || ''}`, h ? h.at : Number(when) || 0, h ? h.word : String(word || ''), { k, from: null, to }); }
    for (const g of groups.values()) said({ at: g.at, act, by: unsaid(g.word), sets: g.sets, old: true });
    out.push(T.lineOf({ n: first, at, act: 'begins', by: { kind: 'hub', id: 'begins' }, sets: [{ k: T.K.store(store), from: null, to: standing.length }] }));   // (last in the file: a hub that ends in between begins again)
  } else {
    // (a version of before this record ran in between, took a thing away and somebody gave it again: what stands is the same, and the older record names whoever gave it last)
    for (const [k, to] of standing) { const t = now.get(T.safeKey(k)), h = was.given.get(T.safeKey(k)); if (t && h && h.at > began && h.at > t.n && groups.size < 500 && JSON.stringify(t.to) === JSON.stringify(to)) { put('', h.at, h.word, { k, from: null, to }); found++; } }
    const all = T.differs(now, standing.map(([k, to]) => [k, to]), [...renames, ...[...file.from].flatMap(([from, l]) => l.filter((c) => !came(c)).map((c) => ({ from, to: c.to }))), ...mem.filter((l) => l.act === 'renamed' && !came(l)).flatMap((l) => l.sets)]);
    for (const d of all) { const h = (d.to === null ? was.taken : was.given).get(d.k), older = h && h.at > began; put('', older && groups.size < 500 ? h.at : at, older && groups.size < 500 ? h.word : '', d); found++; }
    for (const g of groups.values()) said({ at: g.at, act, by: unsaid(g.word), sets: g.sets, found: true });
  }
  const parts = []; for (let i = 0; i < out.length; i += 200) { const some = out.slice(i, i + 200); parts.push([some.map((l) => `${JSON.stringify(l)}\n`).join(''), some[0].n, some.length]); }
  return { max: Math.max(max, n - 1), begun: true, has, old: old1, found, lines: parts, size: file.size };
}

/** ONE QUESTION OF src/server/why.js IN ONE READ. `keys`: from each up to whoever began it · `near`: of these things (the beginning of their keys) the last word about the conversation `me`, under any name it had, about a Task Group and about everyone; of a Task Group with the way by
 *  which that one was of it (`way`: src/trail.js wayTo), as `group` asks of one alone · `at`: where it is now, by the door's own word { mine, cwds } · `said`: the answers for good on the cards of this key, the newest first · `stores`: when the record began for each
 *  · `whole`: of these beginnings every key counts, whomever it names
 *  → { walks: { key: steps }, near: [{ k, line, set, way? }], way, said: [{ line, set }], begun: { store: at }, now: { «id number of the line»: what that one is called now } of whoever acted or is named in one of those lines (one id may be two conversations', on two days) */
const SAID_MAX = 20;
function whyOf(book, { keys = [], near = [], me = '', at = {}, group = null, said = null, stores = [], whole = [] }) {
  const names = me ? [...new Set(T.namesOf(book, me).map((x) => x.id))] : [], seen = {}, walks = Object.fromEntries(keys.map((k) => [k, T.walk(book, k)])), its = new Set(), way = (g, only = false) => T.wayTo(book, g, { ...at, me, names, only }, seen);
  if (whole.length) for (const k of book.keys()) if (whole.some((h) => k.startsWith(h))) for (const x of T.nowKeys(book, k)) its.add(x);
  if (near.length) for (const k of book.keys()) { if (!near.some((h) => k.startsWith(h))) continue; const ids = T.idsIn(k); if (!ids.length) its.add(k); else if (!ids.some((id) => names.includes(id))) continue; else if (T.staysPut(k)) its.add(T.withIds(k, (id) => (names.includes(id) ? me : id))); else for (const x of T.nowKeys(book, k)) if (T.idsIn(x).includes(me)) its.add(x); }   // (an id that was opened again is another one's: the key of now says whose it is)
  const last = [...its].map((k) => ({ k, ...(T.newest(book, k) || {}) })).filter((x) => x.line).map((x) => { const g = /^group:(\S+)/.exec(T.partsOf(x.k).who); return g ? { ...x, way: way(g[1], !!x.set.to && x.set.to.only === true) } : x; });
  const answers = said ? T.allOf(book, said).filter((x) => x.set.to && ['always', 'folder'].includes(x.set.to.said)).slice(0, SAID_MAX) : [];
  const now = {}; for (const x of [...Object.values(walks).flat(), ...last, ...answers]) {
    if (!x.line) continue; const n = x.line.n, its = T.idsIn(T.nowKey(book, x.set.k, n)), asked = T.staysPut(x.set.k) && x.k ? T.idsIn(x.k) : [];
    if (['agent', 'program'].includes(x.line.by.kind)) now[`${x.line.by.id} ${n}`] = T.nowOf(book, x.line.by.id, n); T.idsIn(x.set.k).forEach((id, i) => { now[`${id} ${n}`] = asked.includes(id) ? id : its[i]; });
  }
  return { walks, near: last, way: group ? way(group) : null, said: answers, begun: Object.fromEntries(stores.map((s) => [s, book.of(T.K.store(s)).filter((l) => l.act === 'begins').map((l) => l.at).pop() || null])), now };
}

/** EVERY LINE ABOUT THE KEYS THAT BEGIN SO (`heads`), from `since` on, and of one conversation alone (`only`, by what it is called now) → { lines: [{ k: that key as its conversation is called now, line: what of it is asked for, set }] }, at most so many, the newest of them */
const SINCE_MAX = 5000;
const aboutOf = (book, { heads = [], since = 0, only = null }) => {
  const out = []; for (const k of book.keys()) { if (!heads.some((h) => k.startsWith(h))) continue; for (const l of book.of(k)) { if (l.at < since) continue; const set = l.sets.find((s) => s.k === k), is = T.nowKey(book, k, l.n); if (set && (!only || T.idsIn(is).includes(only))) out.push({ k: is, line: { n: l.n, at: l.at, by: l.by, ...(l.why ? { why: l.why } : {}), ...(l.how ? { how: l.how } : {}) }, set: { from: set.from, to: set.to, ...(set.fell ? { fell: true } : {}) } }); } }
  return out.sort((a, b) => b.line.n - a.line.n);
};
const sinceOf = (book, p) => ({ lines: aboutOf(book, p).slice(0, SINCE_MAX) });

function runOp(op, p = {}) {
  const asked = (fn) => reading(p.path, (file) => fn(both(file, T.bookOf(linesOf(p.waiting || [])))));
  switch (op) {
    case 'held': return reading(p.path, (file) => held(file, p));
    case 'walk': return asked((book) => ({ steps: T.walk(book, p.key, { ...(p.below ? { below: p.below } : {}), ...(p.max ? { max: p.max } : {}) }) }));
    case 'why': return asked((book) => whyOf(book, p));
    case 'since': return asked((book) => sinceOf(book, p));
    case 'stood': return asked((book) => { const at = new Map(), all = aboutOf(book, { heads: p.heads }); for (const x of all) if (x.line.at <= p.at && !at.has(x.k)) at.set(x.k, x.set.to); return { standing: [...at].filter(([, v]) => v !== null), first: all.length ? all[all.length - 1].line.at : null }; });   // (what each key said at a moment, and since when the book knows of it: the lines come the newest first)
    case 'changes': return asked((book) => { const C = require('../team-changes.js'); return C.changesOf({ ...p.of, lines: aboutOf(book, { heads: p.heads }), labels: new Map(p.labels || []) }); });   // (what was changed in a team, a page of it: all of its lines are read, for a name goes back from the newest one)
    case 'size': try { return { size: fs.statSync(p.path).size }; } catch (e) { if (e && e.code === 'ENOENT') return { size: 0 }; throw e; }
    default: throw Object.assign(new Error('unknown op of the book: ' + op), { code: 'EBADOP' });
  }
}

if (!isMainThread && parentPort) {
  const { answerMemory } = require('../worker-memory.js');
  parentPort.on('message', (msg) => {
    if (answerMemory(msg, parentPort)) return; // the memory census (src/worker-memory.js)
    const { id, op, payload } = msg || {};
    try { parentPort.postMessage({ id, ok: true, result: runOp(op, payload) }); }
    catch (e) { parentPort.postMessage({ id, ok: false, error: { message: e.message, code: e.code } }); }
  });
}

module.exports = { runOp };
