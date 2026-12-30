'use strict';
// THE PAIRED FRONTENDS' STORE (row B-3dc8 P2 U2a — lane bl-tests-chrome, 主开发 r8757 / r8764; the second ten lines, lines 1 and 6):
// data/frontends.json, ONE WRITER, built as src/server/connections-store.js is. A row is a frontend the person PINNED (by a press on
// the hub's own card page, U2b) or REVOKED: its id (the hub's own mint), its name as it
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
//   · THE PAIRING REQUESTS (U2b) live in MEMORY ONLY, with their word: the pair door (src/routes/frontend-door.js) files one when a
//     frontend proves its key and names a live word (the word is spent); at most 4 (the words' own bound), each ending with its
//     word's ten minutes, judged at the press by the hub's clock. A decided one stays readable to its frontend's status read for two
//     minutes more (pinned: its id; refused: «gone»). Each files ONE For-you POINTER (`frontend-pair`, closer «Hide») to its card
//     page; a pin, a refusal, its end or a start (nothing in memory survives one) retracts it.
//   · THE PRESS (the second ten lines, line 5): every act — a word, a rename, a limit, a revoke, a forget, a pin, a refusal — is
//     refused unless it carries a press minted at its own door for this request (src/write-origin.js pressOf / isPress): the
//     routes mint it, a frontend's door never can.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');
const { SyncStore } = require('../sync-store.js');
const FK = require('../frontend-key.js');
const WO = require('../write-origin.js');   // isPress only: the press is minted at the owner's routes, never here

const SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && (v.frontends === undefined || Array.isArray(v.frontends));
const LIMITS = Object.freeze({ pinned: 32, revokedKeepMs: 30 * 24 * 3600 * 1000, originMax: 200 });
const ORIGIN_RE = /^https?:\/\/[^\s/?#]{1,190}$/;
const HANDLE_RE = /^[0-9a-f]{12}$/;
const REQUEST_ID_RE = /^fr-[0-9a-f]{12}$/;
const DECIDED_KEEP_MS = 2 * 60 * 1000;   // a decided request stays readable to its frontend's status read this long
/** what a pinned frontend reads (U3's read verbs; `hello` is no scope): in this row the For-you list and its items, nothing else —
 *  no tick on the card (主开发 r8798: a person cannot usefully choose between «list» and «read»); recorded on the row as a fact */
const SCOPES = Object.freeze(['foryou.list', 'foryou.read']);
const LIMIT_PROPOSED = 60;   // the pin card's proposal for the request limit, a minute — the press sets it, never a silent default
// THE POINTER ITEM (For you): one per pairing request, its words the hub's own with the frontend's name as a FIELD
const i18nKey = (s) => s;   // a DECLARED human-visible string (scripts/i18n-extract.mjs): zh + ja in src/lib/i18n-*.js
const ITEM_KEY = 'frontends';
const ITEM_TYPE = 'frontend-pair';
const ITEM_TEXT = i18nKey('A frontend that calls itself “{name}” asks to be paired');
const ITEM_TEXT_NONAME = i18nKey('A frontend with no name asks to be paired');
const ITEM_ORIGIN = i18nKey('It states the origin {origin}');   // r8944 (5): what the request said — a caller that is no browser states one too
const ITEM_NO_ORIGIN = i18nKey('Not a web page: no origin');
const ITEM_DETAIL = i18nKey('Compare its key words on the hub’s card page, then pin it or refuse it there. The request ends by itself ten minutes after its word was made.');
const fill = (key, params) => String(key).replace(/\{(\w+)\}/g, (m, n) => (params && n in params ? String(params[n]) : m));

/** The server-owned mirror: no file of its own (the store persists through the writer), refuses client writes. */
class FrontendsSync extends SyncStore {
  constructor(wss) { super('frontends', null, wss, { clientWrites: false }); }
  flush() { /* the store writer owns the file: nothing is pending here */ }
}

function create({ dataDir, wss = { clients: new Set() }, writer = null, now = Date.now, cryptoImpl = crypto, log = console, pairingOn = () => true, getUserTodos = () => null } = {}) {
  if (!dataDir) throw new Error('frontends-store: dataDir is required');
  const FILE = path.join(dataDir, 'frontends.json');
  const rows = new Map();     // id → the row
  const kept = [];            // rows on disk this release cannot read: kept as they are, written back, never served
  const requests = new Map(); // id → the admitted requests' times this minute (memory only: U3's door feeds it)
  const words = new Map();    // the live one-time words: hash → { endsAt } (memory only; at most 4)
  const pairing = new Map();  // the pairing requests: fr-<12hex> → { id, pub, keyWords, name, origin, at, until, state, frontendId, itemId, timer } (memory only)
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
      scopes: Array.isArray(r.scopes) ? SCOPES.filter((x) => r.scopes.includes(x)) : [],
    };
  }
  /** What a page is told of a row: never its public key's bytes (its key words are what a person compares) */
  function publicRow(row) {
    const rq = FK.rateVerdict(requests.get(row.id) || [], now(), row.limitPerMinute);
    return {
      id: row.id, name: row.name, origin: row.origin, keyWords: FK.keyWordsOf(row.pub, cryptoImpl), state: row.state,
      pinnedAt: row.pinnedAt, revokedAt: row.revokedAt, lastSeen: row.lastSeen, limitPerMinute: row.limitPerMinute, scopes: row.scopes || [],
      requests: row.state === 'pinned' && row.limitPerMinute ? { count: rq.count, limit: row.limitPerMinute, freesAt: rq.ok ? null : rq.freesAt } : null,
    };
  }
  const aged = (row) => row.state === 'revoked' && Number.isFinite(row.revokedAt) && now() - row.revokedAt > LIMITS.revokedKeepMs;
  function load(doc) {
    for (const id of rows.keys()) sync.delete(id);
    rows.clear(); kept.length = 0; requests.clear();
    for (const r of (doc && Array.isArray(doc.frontends) ? doc.frontends : [])) { const row = fromDisk(r); if (row && !aged(row)) rows.set(row.id, row); else if (!row) kept.push(r); }
    for (const row of rows.values()) sync.set(row.id, publicRow(row));
    if (kept.length) { try { log.warn(`[frontends] ${kept.length} row(s) of ${FILE} this release cannot read — kept as they are, never served`); } catch { } }
  }
  function readStore() {
    let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: SHAPE });
    return hold.start(a0) === 'data' ? a0.value : null;
  }
  load(readStore());

  const docOf = () => JSON.stringify({ v: 1, frontends: [...rows.values(), ...kept] }, null, 1);
  /** Hand the store to its writer; `durable` waits for the landing (a person's act): true when on disk, false when not (kept, owed) */
  function land({ durable = true, press = false } = {}) {   // `press`: a page waits (src/store-writer.js); a pairing's row lands first, its secret is given out behind it
    try {
      W().dirty(FILE, { name: 'frontends.write', mode: 0o600, makeDir: true, ...hold.firstLanding(), produce: docOf });
      if (!durable) return Promise.resolve(true);
      return Promise.resolve(W().durable(FILE, { press })).then((ok) => ok !== false, () => false);
    } catch (e) { try { log.warn(`[frontends] not handed to the store writer (${e && e.message}) — kept in memory`); } catch { } return Promise.resolve(false); }
  }
  const unread = () => (hold.held && hold.held() ? hold.words() : null);
  const heldRefusal = () => ({ ok: false, code: 'store_unreadable', error: unread() || 'the paired frontends cannot be read right now; nothing was written' });
  const answer = (row, extra = {}) => land({ press: true }).then((landed) => (landed ? { ok: true, row: publicRow(row), ...extra } : { ok: false, code: 'not_written', row: publicRow(row), ...extra, error: 'kept, but not yet on disk: VibeSpace writes it again by itself' }));
  const pinnedCount = () => [...rows.values()].filter((r) => r.state === 'pinned').length;
  /** a revoked row past its 30 days leaves at the list's read too (a long-running hub honours «kept 30 days»), written at the store's pace */
  const dropAged = () => { let n = 0; for (const row of [...rows.values()]) if (aged(row)) { rows.delete(row.id); sync.delete(row.id); n++; } if (n && !unread()) land({ durable: false }); };
  // THE SWITCH (主开发 r8901 (3)): the store reads `frontends.pairing` ITSELF at every touch — while it is off every unspent word is
  // dropped (nothing can be paired with a word made before the switch went off), and a mint is refused at the route
  const switchOn = () => { try { return pairingOn() !== false; } catch { return false; } };
  const sweepWords = () => { if (!switchOn()) { words.clear(); return; } const t = now(); for (const [h, w] of words) if (w.endsAt <= t) words.delete(h); };
  /** THE PRESS (line 5): a value minted by src/write-origin.js pressOf at the owner's own route, for THIS request's chain */
  const noPress = (pressed) => (WO.isPress(pressed) ? null : { ok: false, code: 'no_press', error: 'only a press on the person\'s own page changes the paired frontends' });

  // ── THE POINTER ITEM: ONE For-you item a pairing request, a door to its card page; retracted by this store alone ──
  const todos = () => { try { return getUserTodos(); } catch { return null; } };
  const heldTodos = (t) => !!(t && typeof t.isHeldUnread === 'function' && t.isHeldUnread());
  function fileItem(q) {
    const t = todos();
    if (!t || typeof t.add !== 'function') return;
    if (heldTodos(t)) { if (typeof t.whenRead === 'function') t.whenRead(() => { if (pairing.get(q.id) === q && q.state === 'pending' && !q.itemId) fileItem(q); }, 'a frontend\'s pairing pointer'); return; }
    const key = q.name ? ITEM_TEXT : ITEM_TEXT_NONAME, params = q.name ? { name: q.name } : {};
    const line = q.origin ? { key: ITEM_ORIGIN, params: { origin: q.origin } } : { key: ITEM_NO_ORIGIN };
    try {
      const it = t.add(ITEM_KEY, { origin: 'server', kind: 'action', urgency: 'normal', by: 'agent', sessionName: 'Paired frontends', text: fill(key, params), detail: `${fill(line.key, line.params)}\n${ITEM_DETAIL}`,
        i18n: { text: { key, params }, detail: [line, { key: ITEM_DETAIL }] }, action: { type: ITEM_TYPE, requestId: q.id }, itemKey: `pair:${q.id}` });
      if (it && it.id) q.itemId = it.id;
    } catch (e) { try { log.warn(`[frontends] the pairing pointer was not filed (${(e && e.message) || e}) — the request stands on the Paired frontends list`); } catch { } }
  }
  /** retract: the item of ONE request (its id), or — at a start — every open pointer an earlier run left (its requests died with it) */
  function retract(q) {
    const t = todos();
    if (!t || typeof t.forSession !== 'function') return;
    if (heldTodos(t)) { if (typeof t.whenRead === 'function') t.whenRead(() => retract(q), 'a frontend\'s pairing pointer'); return; }
    for (const i of (t.forSession([ITEM_KEY]) || []).filter((x) => x && x.status === 'open' && x.action && x.action.type === ITEM_TYPE && (!q || x.action.requestId === q.id))) {
      try { t.setStatus(i.id, 'done', 'frontends'); } catch (e) { try { log.warn(`[frontends] the pairing pointer ${i.id} was not retracted (${(e && e.message) || e})`); } catch { } }
    }
    if (q) q.itemId = null;
  }
  const tick = () => sync.set('pairing', { live: [...pairing.values()].filter((q) => q.state === 'pending').length, at: now() });   // the open lists read again
  /** the requests' clock: an ended pending request retracts its pointer; a decided one is forgotten after its two minutes */
  function sweepPairing() {
    const t = now(), off = !switchOn();   // the switch off ends every PENDING request too (r8901 (3)); a decided one stays readable
    for (const q of [...pairing.values()]) {
      if (q.until > t && !(off && q.state === 'pending')) continue;
      clearTimeout(q.timer); pairing.delete(q.id);
      if (q.state === 'pending') { retract(q); tick(); }
    }
  }
  const arm = (q) => { clearTimeout(q.timer); q.timer = setTimeout(sweepPairing, Math.max(0, q.until - now()) + 50); if (q.timer && q.timer.unref) q.timer.unref(); };
  const publicRequest = (q) => ({ id: q.id, name: q.name, origin: q.origin, at: q.at, endsAt: q.until, nameTaken: !!q.name && [...rows.values()].some((r) => r.state === 'pinned' && r.name === q.name) });
  setImmediate(() => retract(null));   // a start: no request survives it, so no pointer may stand

  const api = {
    list: () => { dropAged(); sweepPairing(); return { frontends: [...rows.values()].map(publicRow), pairing: [...pairing.values()].filter((q) => q.state === 'pending').map(publicRequest), pinned: pinnedCount(), max: LIMITS.pinned, ...(unread() ? { unread: unread() } : {}), ...(kept.length ? { unreadable: kept.length } : {}) }; },
    get: (id) => { const r = rows.get(String(id)); return r ? { ...r } : null; },
    /** THE ONE-TIME WORD (the person's «Add a frontend»): minted, shown ONCE by the caller's answer, only its hash kept here for
     *  ten minutes; at most 4 live; none while the store is held or 32 frontends are pinned. The pair door spends it. */
    mintWord({ pressed } = {}) {
      const np = noPress(pressed); if (np) return np;
      if (unread()) return heldRefusal();
      sweepWords();
      if (pinnedCount() >= LIMITS.pinned) return { ok: false, code: 'too_many', error: `at most ${LIMITS.pinned} paired frontends` };
      if (words.size >= FK.WORD_MAX_PENDING) return { ok: false, code: 'too_many_words', error: `at most ${FK.WORD_MAX_PENDING} words at once: use one, or wait until one ends` };
      const word = FK.mintWord(cryptoImpl), endsAt = now() + FK.WORD_TTL_MS;
      words.set(FK.wordHashOf(word, cryptoImpl), { endsAt });
      return { ok: true, word, endsAt };
    },
    /** how many words are live */
    liveWords: () => { sweepWords(); return words.size; },
    setName(id, name, { pressed } = {}) {
      const np = noPress(pressed); if (np) return Promise.resolve(np);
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
    revoke(id, { pressed } = {}) {
      const np = noPress(pressed); if (np) return Promise.resolve(np);
      if (unread()) return Promise.resolve(heldRefusal());
      const row = rows.get(String(id));
      if (!row) return Promise.resolve({ ok: false, code: 'no_such_frontend', error: 'no frontend by that id' });
      if (row.state === 'revoked') return Promise.resolve({ ok: true, row: publicRow(row), already: true });
      row.state = 'revoked'; row.gen += 1; row.revokedAt = now(); requests.delete(row.id);
      for (const fn of api.onRevoke) { try { fn(row.id, row.gen); } catch { } }
      sync.set(row.id, publicRow(row));
      return land({ press: true }).then((landed) => (landed ? { ok: true, row: publicRow(row) } : { ok: false, code: 'not_written', row: publicRow(row), error: 'stopped now, not yet saved: a restart before it is saved brings it back — VibeSpace writes it again by itself' }));
    },
    /** «Forget»: a REVOKED row only (a pinned one is revoked first) */
    forget(id, { pressed } = {}) {
      const np = noPress(pressed); if (np) return Promise.resolve(np);
      if (unread()) return Promise.resolve(heldRefusal());
      const row = rows.get(String(id));
      if (!row) return Promise.resolve({ ok: false, code: 'no_such_frontend', error: 'no frontend by that id' });
      if (row.state !== 'revoked') return Promise.resolve({ ok: false, code: 'not_revoked', error: 'revoke it first: a pinned frontend is not forgotten while it can still act' });
      rows.delete(row.id); sync.delete(row.id);
      return land({ press: true }).then((landed) => (landed ? { ok: true, forgotten: row.id } : { ok: false, code: 'not_written', forgotten: row.id, error: 'forgotten, but not yet on disk: VibeSpace writes it again by itself' }));
    },
    /** the request limit a minute: a whole number in [1, 600] set by the person's press (no silent default) */
    setLimit(id, perMinute, { pressed } = {}) {
      const np = noPress(pressed); if (np) return Promise.resolve(np);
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
    // ── THE PAIR DOOR's side (src/routes/frontend-door.js, U2b): it asks, this store decides ──
    /** the store is held (its start read failed): the door answers ONE «try again later», never «unknown» */
    held: () => !!unread(),
    /** the door is OPEN only while a word or a request lives: else it answers its one fixed refusal and reads nothing */
    doorOpen() { sweepWords(); sweepPairing(); return words.size > 0 || pairing.size > 0; },
    /** r8944 (2): a key the store KNOWS — its own request (any state, within its keep) or a pinned row; only such a key (or one
     *  naming a live word) reaches the door's per-key memory, so a stranger's throwaway keys fill nothing */
    knows(pub) { sweepPairing(); return [...pairing.values()].some((q) => q.pub === pub) || [...rows.values()].some((r) => r.state === 'pinned' && r.pub === pub); },
    /** a word that is live now (its hash among the unspent words) */
    wordLive(word) { sweepWords(); const h = FK.wordHashOf(word, cryptoImpl); return !!h && words.has(h); },
    /** a frontend that PROVED its key names a word → its request (the word spent) | its state when it asked before | a key
     *  already pinned answers its id (no word spent) | `pairing_closed` — an unknown, ended or spent word: ONE answer */
    fileRequest({ word, pub, name = null, origin = null } = {}) {
      if (unread()) return heldRefusal();
      sweepWords(); sweepPairing();
      if (!FK.isPub(pub)) return { ok: false, code: 'bad_body' };
      const pinned = [...rows.values()].find((r) => r.state === 'pinned' && r.pub === pub);
      if (pinned) return { ok: true, state: 'pinned', id: pinned.id };
      const asked = [...pairing.values()].find((q) => q.pub === pub && q.state === 'pending');
      if (asked) return { ok: true, state: 'pending', keyWords: asked.keyWords, endsAt: asked.until };
      const h = FK.wordHashOf(word, cryptoImpl), w = h ? words.get(h) : null;
      if (!w) return { ok: false, code: 'pairing_closed' };
      words.delete(h);
      for (const old of [...pairing.values()]) if (old.pub === pub && old.state !== 'pending') { clearTimeout(old.timer); pairing.delete(old.id); }   // a new request of the key replaces its decided one (the round's lens two)
      let id; do { id = 'fr-' + cryptoImpl.randomBytes(6).toString('hex'); } while (pairing.has(id));
      const q = { id, pub, keyWords: FK.keyWordsOf(pub, cryptoImpl), name: FK.frontendNameOf(name), origin: typeof origin === 'string' && ORIGIN_RE.test(origin) && origin.length <= LIMITS.originMax ? origin : null,
        at: now(), until: w.endsAt, state: 'pending', frontendId: null, itemId: null, timer: null };
      pairing.set(id, q); arm(q); fileItem(q); tick();
      return { ok: true, state: 'pending', keyWords: q.keyWords, endsAt: q.until };
    },
    /** a frontend's own signed status read: pending (its key words), pinned (its id), or gone (refused, ended or never) */
    statusOf(pub) {
      sweepPairing();
      const mine = [...pairing.values()].filter((x) => x.pub === pub);
      const q = mine.find((x) => x.state === 'pending' || x.state === 'saving') || mine[0];
      const pinnedRow = (id) => { const r = id ? rows.get(id) : null; return r && r.state === 'pinned' ? r : null; };
      if (q) {
        // «saving»: pinned here, its row not yet on disk — the frontend still hears pending (r8944 (4))
        if (q.state === 'pending' || q.state === 'saving') return { state: 'pending', keyWords: q.keyWords, endsAt: q.until };
        // r8944 (3): «pinned» only while its row IS pinned — a revoke holds at once
        if (q.state === 'pinned') { const r = pinnedRow(q.frontendId); return r ? { state: 'pinned', id: r.id } : { state: 'gone' }; }
        return { state: 'gone' };
      }
      const r = [...rows.values()].find((x) => x.state === 'pinned' && x.pub === pub);
      return r ? { state: 'pinned', id: r.id } : { state: 'gone' };
    },
    /** THE CARD's read (the owner's route): what the person compares before the press — never the key's bytes */
    requestView(id) {
      sweepPairing();
      const q = REQUEST_ID_RE.test(String(id)) ? pairing.get(String(id)) : null;
      if (!q) return null;
      return { ...publicRequest(q), keyWords: q.keyWords, state: q.state, frontendId: q.frontendId, limitProposed: LIMIT_PROPOSED, limitMax: FK.LIMIT_MAX };
    },
    /** «Pin this key» — the card page's press: the request still pending by the hub's clock, a limit set by the press; a new row
     *  with the hub's own id (it reads the For-you list and its items); the request answers its frontend «pinned» with that id */
    pin(id, { perMinute, by = null, pressed } = {}) {
      const np = noPress(pressed); if (np) return Promise.resolve(np);
      if (unread()) return Promise.resolve(heldRefusal());
      sweepPairing();
      const q = REQUEST_ID_RE.test(String(id)) ? pairing.get(String(id)) : null;
      if (!q || q.state !== 'pending') return Promise.resolve({ ok: false, code: 'request_ended', error: 'this request ended: add the frontend again' });
      const n = Number(perMinute);
      if (!Number.isInteger(n) || n < 1 || n > FK.LIMIT_MAX) return Promise.resolve({ ok: false, code: 'bad_limit', error: `a whole number of requests a minute, from 1 to ${FK.LIMIT_MAX}` });
      if (pinnedCount() >= LIMITS.pinned) return Promise.resolve({ ok: false, code: 'too_many', error: `at most ${LIMITS.pinned} paired frontends` });
      let fid; do { fid = FK.mintId(cryptoImpl); } while (rows.has(fid));
      const row = { id: fid, pub: q.pub, state: 'pinned', name: q.name, origin: q.origin, pinnedAt: now(), pinnedBy: typeof by === 'string' && HANDLE_RE.test(by) ? by : null,
        gen: 0, limitPerMinute: n, revokedAt: null, lastSeen: null, scopes: [...SCOPES] };
      rows.set(row.id, row); sync.set(row.id, publicRow(row));
      // r8944 (4): THE STATE FOLLOWS THE LANDING — «saving» until the row is on disk (the frontend hears pending meanwhile); not landed:
      // it stays «saving», the card says «not yet saved», the writer writes it again (and once the request is forgotten, the row answers)
      q.state = 'saving'; q.frontendId = row.id; q.until = Math.max(q.until, now() + DECIDED_KEEP_MS); arm(q); retract(q); tick();
      return land().then((landed) => {
        if (landed && q.state === 'saving') q.state = 'pinned';
        return landed ? { ok: true, row: publicRow(row) } : { ok: false, code: 'not_written', row: publicRow(row), error: 'pinned here, not yet saved: VibeSpace writes it again by itself' };
      });
    },
    /** «Refuse» — the card page's press: the request ends, its frontend hears «gone»; nothing is written */
    refuse(id, { pressed } = {}) {
      const np = noPress(pressed); if (np) return np;
      sweepPairing();
      const q = REQUEST_ID_RE.test(String(id)) ? pairing.get(String(id)) : null;
      if (!q || q.state !== 'pending') return { ok: false, code: 'request_ended', error: 'this request ended: add the frontend again' };
      q.state = 'refused'; q.until = Math.max(q.until, now() + DECIDED_KEEP_MS); arm(q); retract(q); tick();
      return { ok: true, refused: q.id };
    },
    // ── THE VERB DOOR's side (src/routes/frontend-door.js, U3) ──
    /** what the verb door judges by: the row's key, generation, state, stated origin, limit and scopes — or null (no such id) */
    forDoor(id) { const r = rows.get(String(id)); return r ? { id: r.id, pub: r.pub, gen: r.gen, state: r.state, origin: r.origin, name: r.name, limitPerMinute: r.limitPerMinute, scopes: r.scopes || [] } : null; },
    /** the origins pinned frontends stated (the verb door's preflight answers only these) */
    pinnedOrigins() { return new Set([...rows.values()].filter((r) => r.state === 'pinned' && r.origin).map((r) => r.origin)); },
    onRevoke: [],
    health: () => ({ readable: !unread(), rows: rows.size, pinned: pinnedCount(), unreadable: kept.length, words: words.size, pairing: pairing.size }),
    sync, file: FILE,
  };
  return api;
}

module.exports = { create, ITEM_KEY, ITEM_TYPE, SCOPES, LIMIT_PROPOSED };
