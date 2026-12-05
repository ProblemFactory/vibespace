'use strict';
// THE PAIRED FRONTENDS' STORE (row B-3dc8 P2 U2a — lane bl-tests-chrome, 主开发 r8757 / r8764; the second ten lines, lines 1 and 6):
// data/frontends.json, ONE WRITER, built as src/server/connections-store.js is. A row is a frontend the person PINNED (by a press on
// the hub's own card page — the pair door and that press land with U2b) or REVOKED: its id (the hub's own mint), its name as it
// calls itself, the origin its browser stated (or none), its public key (32 raw bytes, base64url), when and by whom it was pinned,
// its request limit, its generation (a revoke bumps it), when it was revoked, when it was last seen (to the minute).
// It holds NO SECRET: the keys are public, the hub signs nothing for a frontend, and the ONE-TIME WORD lives only in memory as its
// hash (src/frontend-key.js wordHashOf) for its ten minutes — never on disk, in a mirror or in the journal. So no vault entry, and
// the vault's lock is not in its path (a frontend's base identity works while the vault is locked after a start).
//   · MEMORY IS AUTHORITATIVE; every change is handed to THE STORE WRITER (src/store-writer.js — temp, write, rename on its own
//     thread); a person's act waits for its landing (`durable`): not on disk ⇒ said, kept in memory, written again by the writer.
//   · THE STORE-READ LAW (src/store-read-hold.js): its one read at the start answers data / missing / torn / unreadable; HELD,
//     every act is refused by name (`store_unreadable`), no word is minted, and nothing is written over the file.
//   · A LIVE MIRROR (`frontends`, a server-owned SyncStore: no file of its own, no client write) carries every change to every
//     open page that keeps it. lastSeen reaches it only when its minute changes, and the disk at the writer's pace (never durable).
//   · A REVOKE holds in memory at the press (its state, a new generation; the request memory dropped) and then waits for its
//     landing: not on disk ⇒ said («stopped now, not yet saved») and written again. A revoked row is kept 30 days, then dropped
//     (or «Forget»); at most 32 pinned rows.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');
const { SyncStore } = require('../sync-store.js');
const FK = require('../frontend-key.js');

const SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && (v.frontends === undefined || Array.isArray(v.frontends));
const LIMITS = Object.freeze({ pinned: 32, revokedKeepMs: 30 * 24 * 3600 * 1000, originMax: 200 });
const ORIGIN_RE = /^https?:\/\/[^\s/?#]{1,190}$/;
const HANDLE_RE = /^[0-9a-f]{12}$/;

/** The server-owned mirror: no file of its own (the store persists through the writer), refuses client writes. */
class FrontendsSync extends SyncStore {
  constructor(wss) { super('frontends', null, wss, { clientWrites: false }); }
  flush() { /* the store writer owns the file: nothing is pending here */ }
}

function create({ dataDir, wss = { clients: new Set() }, writer = null, now = Date.now, cryptoImpl = crypto, log = console, pairingOn = () => true } = {}) {
  if (!dataDir) throw new Error('frontends-store: dataDir is required');
  const FILE = path.join(dataDir, 'frontends.json');
  const rows = new Map();     // id → the row
  const kept = [];            // rows on disk this release cannot read: kept as they are, written back, never served
  const requests = new Map(); // id → the admitted requests' times this minute (memory only: U3's door feeds it)
  const words = new Map();    // the live one-time words: hash → { endsAt } (memory only; at most 4)
  const sync = new FrontendsSync(wss);
  const W = () => writer || require('../store-writer.js').storeWriter();
  const hold = HOLD.create({
    file: FILE, valid: SHAPE, code: 'frontends_unread', aside: (mark) => FILE + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read the paired frontends right now (${h.code}); it reads them again by itself every few minutes. Nothing is written over them, and no frontend is added, changed or removed until they read`,
    log: (s) => { try { log.warn('[frontends] ' + s); } catch { } },
    onLift: (v) => { load(v); },
  });

  /** One row from the file, every field read again; a row of any other shape is kept aside, never served and never dropped. */
  function fromDisk(r) {
    if (!r || typeof r !== 'object' || !FK.isId(r.id) || !FK.isPub(r.pub) || (r.state !== 'pinned' && r.state !== 'revoked')) return null;
    const num = (v) => (Number.isFinite(v) && v >= 0 ? v : null);
    const lim = Number.isInteger(r.limitPerMinute) && r.limitPerMinute >= 1 && r.limitPerMinute <= FK.LIMIT_MAX ? r.limitPerMinute : null;
    return {
      id: r.id, pub: r.pub, state: r.state,
      name: FK.frontendNameOf(r.name),
      origin: typeof r.origin === 'string' && r.origin.length <= LIMITS.originMax && ORIGIN_RE.test(r.origin) ? r.origin : null,
      pinnedAt: num(r.pinnedAt), pinnedBy: typeof r.pinnedBy === 'string' && HANDLE_RE.test(r.pinnedBy) ? r.pinnedBy : null,
      gen: Number.isInteger(r.gen) && r.gen >= 0 ? r.gen : 0, limitPerMinute: lim,
      revokedAt: r.state === 'revoked' ? num(r.revokedAt) : null, lastSeen: num(r.lastSeen),
    };
  }
  /** What a page is told of a row: never its public key's bytes (its key words are what a person compares) */
  function publicRow(row) {
    const rq = FK.rateVerdict(requests.get(row.id) || [], now(), row.limitPerMinute);
    return {
      id: row.id, name: row.name, origin: row.origin, keyWords: FK.keyWordsOf(row.pub, cryptoImpl), state: row.state,
      pinnedAt: row.pinnedAt, revokedAt: row.revokedAt, lastSeen: row.lastSeen, limitPerMinute: row.limitPerMinute,
      requests: row.state === 'pinned' && row.limitPerMinute ? { count: rq.count, limit: row.limitPerMinute, freesAt: rq.ok ? null : rq.freesAt } : null,
    };
  }
  const aged = (row) => row.state === 'revoked' && Number.isFinite(row.revokedAt) && now() - row.revokedAt > LIMITS.revokedKeepMs;
  function load(doc) {
    for (const id of rows.keys()) sync.delete(id);
    rows.clear(); kept.length = 0; requests.clear();
    for (const r of (doc && Array.isArray(doc.frontends) ? doc.frontends : [])) { const row = fromDisk(r); if (row && !aged(row)) rows.set(row.id, row); else if (!row) kept.push(r); }
    for (const row of rows.values()) sync.set(row.id, publicRow(row));
    if (kept.length) { try { log.warn(`[frontends] ${kept.length} row(s) of ${path.basename(FILE)} this release cannot read — kept as they are, never served`); } catch { } }
  }
  function readStore() {
    let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: SHAPE });
    return hold.start(a0) === 'data' ? a0.value : null;
  }
  load(readStore());

  const docOf = () => JSON.stringify({ v: 1, frontends: [...rows.values(), ...kept] }, null, 1);
  /** Hand the store to its writer; `durable` waits for the landing (a person's act): true when on disk, false when not (kept, owed) */
  function land({ durable = true } = {}) {
    try {
      W().dirty(FILE, { name: 'frontends.write', mode: 0o600, makeDir: true, ...hold.firstLanding(), produce: docOf });
      if (!durable) return Promise.resolve(true);
      return Promise.resolve(W().durable(FILE)).then((ok) => ok !== false, () => false);
    } catch (e) { try { log.warn(`[frontends] not handed to the store writer (${e && e.message}) — kept in memory`); } catch { } return Promise.resolve(false); }
  }
  const unread = () => (hold.held && hold.held() ? hold.words() : null);
  const heldRefusal = () => ({ ok: false, code: 'store_unreadable', error: unread() || 'the paired frontends cannot be read right now; nothing was written' });
  const answer = (row, extra = {}) => land().then((landed) => (landed ? { ok: true, row: publicRow(row), ...extra } : { ok: false, code: 'not_written', row: publicRow(row), ...extra, error: 'kept, but not yet on disk: VibeSpace writes it again by itself' }));
  const pinnedCount = () => [...rows.values()].filter((r) => r.state === 'pinned').length;
  /** a revoked row past its 30 days leaves at the list's read too (a long-running hub honours «kept 30 days»), written at the store's pace */
  const dropAged = () => { let n = 0; for (const row of [...rows.values()]) if (aged(row)) { rows.delete(row.id); sync.delete(row.id); n++; } if (n && !unread()) land({ durable: false }); };
  // THE SWITCH (主开发 r8901 (3)): the store reads `frontends.pairing` ITSELF at every touch — while it is off every unspent word is
  // dropped (nothing can be paired with a word made before the switch went off), and a mint is refused at the route
  const switchOn = () => { try { return pairingOn() !== false; } catch { return false; } };
  const sweepWords = () => { if (!switchOn()) { words.clear(); return; } const t = now(); for (const [h, w] of words) if (w.endsAt <= t) words.delete(h); };

  const api = {
    list: () => (dropAged(), { frontends: [...rows.values()].map(publicRow), pinned: pinnedCount(), max: LIMITS.pinned, ...(unread() ? { unread: unread() } : {}), ...(kept.length ? { unreadable: kept.length } : {}) }),
    get: (id) => { const r = rows.get(String(id)); return r ? { ...r } : null; },
    /** THE ONE-TIME WORD (the person's «Add a frontend»): minted, shown ONCE by the caller's answer, only its hash kept here for
     *  ten minutes; at most 4 live; none while the store is held or 32 frontends are pinned. Nothing accepts a word until U2b. */
    mintWord() {
      if (unread()) return heldRefusal();
      sweepWords();
      if (pinnedCount() >= LIMITS.pinned) return { ok: false, code: 'too_many', error: `at most ${LIMITS.pinned} paired frontends` };
      if (words.size >= FK.WORD_MAX_PENDING) return { ok: false, code: 'too_many_words', error: `at most ${FK.WORD_MAX_PENDING} words at once: use one, or wait until one ends` };
      const word = FK.mintWord(cryptoImpl), endsAt = now() + FK.WORD_TTL_MS;
      words.set(FK.wordHashOf(word, cryptoImpl), { endsAt });
      return { ok: true, word, endsAt };
    },
    /** how many words are live (the pair door's «shut» reads it: no live word ⇒ one fixed answer, nothing read) */
    liveWords: () => { sweepWords(); return words.size; },
    setName(id, name) {
      if (unread()) return Promise.resolve(heldRefusal());
      const row = rows.get(String(id));
      if (!row) return Promise.resolve({ ok: false, code: 'no_such_frontend', error: 'no frontend by that id' });
      const n = FK.frontendNameOf(name);
      if (!n) return Promise.resolve({ ok: false, code: 'bad_name', error: 'a name of at least one visible character' });
      row.name = n; sync.set(row.id, publicRow(row));
      return answer(row);
    },
    /** THE REVOKE: held in memory at once (state, a new generation, its request memory dropped), then landed; `onRevoke` lets the
     *  doors drop their own memory of it (its nonces, its CORS echo — U2b / U3) */
    revoke(id) {
      if (unread()) return Promise.resolve(heldRefusal());
      const row = rows.get(String(id));
      if (!row) return Promise.resolve({ ok: false, code: 'no_such_frontend', error: 'no frontend by that id' });
      if (row.state === 'revoked') return Promise.resolve({ ok: true, row: publicRow(row), already: true });
      row.state = 'revoked'; row.gen += 1; row.revokedAt = now(); requests.delete(row.id);
      for (const fn of api.onRevoke) { try { fn(row.id, row.gen); } catch { } }
      sync.set(row.id, publicRow(row));
      return land().then((landed) => (landed ? { ok: true, row: publicRow(row) } : { ok: false, code: 'not_written', row: publicRow(row), error: 'stopped now, not yet saved: a restart before it is saved brings it back — VibeSpace writes it again by itself' }));
    },
    /** «Forget»: a REVOKED row only (a pinned one is revoked first) */
    forget(id) {
      if (unread()) return Promise.resolve(heldRefusal());
      const row = rows.get(String(id));
      if (!row) return Promise.resolve({ ok: false, code: 'no_such_frontend', error: 'no frontend by that id' });
      if (row.state !== 'revoked') return Promise.resolve({ ok: false, code: 'not_revoked', error: 'revoke it first: a pinned frontend is not forgotten while it can still act' });
      rows.delete(row.id); sync.delete(row.id);
      return land().then((landed) => (landed ? { ok: true, forgotten: row.id } : { ok: false, code: 'not_written', forgotten: row.id, error: 'forgotten, but not yet on disk: VibeSpace writes it again by itself' }));
    },
    /** the request limit a minute: a whole number in [1, 600] set by the person's press (no silent default) */
    setLimit(id, perMinute) {
      if (unread()) return Promise.resolve(heldRefusal());
      const row = rows.get(String(id));
      if (!row) return Promise.resolve({ ok: false, code: 'no_such_frontend', error: 'no frontend by that id' });
      const n = Number(perMinute);
      if (!Number.isInteger(n) || n < 1 || n > FK.LIMIT_MAX) return Promise.resolve({ ok: false, code: 'bad_limit', error: `a whole number of requests a minute, from 1 to ${FK.LIMIT_MAX}` });
      row.limitPerMinute = n; sync.set(row.id, publicRow(row));
      return answer(row);
    },
    /** U3's door: one admitted request of a pinned frontend → the rate's verdict (its memory only); lastSeen to the minute */
    admit(id, nowMs = now()) {
      const row = rows.get(String(id));
      if (!row || row.state !== 'pinned') return { ok: false, why: 'unknown' };
      const st = (requests.get(row.id) || []).filter((t) => t > nowMs - 60000);
      const v = FK.rateVerdict(st, nowMs, row.limitPerMinute);
      if (v.ok) { st.push(nowMs); requests.set(row.id, st); }
      const minute = Math.floor(nowMs / 60000) * 60000;
      if (row.lastSeen !== minute) { row.lastSeen = minute; sync.set(row.id, publicRow(row)); land({ durable: false }); }
      return v;
    },
    onRevoke: [],
    health: () => ({ readable: !unread(), rows: rows.size, pinned: pinnedCount(), unreadable: kept.length, words: words.size }),
    sync, file: FILE,
  };
  return api;
}

module.exports = { create };
