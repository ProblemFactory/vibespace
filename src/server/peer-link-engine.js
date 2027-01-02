'use strict';
// THE LINK ENGINE (row B-98ea unit 1, lane A — the side that OWNS a profile; 主开发 r6913 / r6995; lane hub-loop-stalls). ONE WRITER
// of data/peer-links.json: the links a linked VibeSpace made with this one (each kept by the HASH its person's hub proved, never a
// secret), the one-time codes this side minted (the nonce's hash only), the ended links' tombstones (an ended link's hash, so a
// real former peer hears «link_ended» by name), and the LINKED HOLDERS (a holder key a linked conversation drives a profile here
// through — the keeper's witness of it). Read OFF the loop once at the start; written atomic through the process's store writer,
// off the loop; every change broadcast. The verdicts are commit 1's PURE src/peer-link.js; this file keeps and answers.
// A link admits nothing by itself: who may use what is the grants store's row, judged at every ask (src/server/browser-peer-door.js).
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const PL = require('../peer-link.js');
const GM = require('../grant-model.js');

const FILE = 'peer-links.json';
const V = 1;
const HOLDER_IDLE_MS = 30 * 60 * 1000;   // 主开发 r6995 (6): a linked holder unused this long is closed (its lease drops at the reconcile)
const HOLDERS_PER_LINK = 8;              // 主开发 r6995 (6): at most 8 leases (holders) a link
const ENDED_MAX = 200;                   // tombstones kept (the oldest leave first)
const RECENT_MAX = 5;                    // 主开发 r7022: a holder's newest commands kept for its row (the verb and the time only)
/** row B-98ea unit 2c (r8718 line 4): THE HAND-BACK's NOTE on the holder record — one a holder (the newest), its typed text bounded; a
 *  holder that ends with one untold leaves one line on its link (at most UNTOLD_MAX), for the owner's row */
const NOTE_TEXT_MAX = 500, UNTOLD_MAX = 4, NOTES_MAX = 4, WHYS = Object.freeze(['older', 'newer']);   // r20201: why it is not known, where there is a reason to say (an older VibeSpace says nothing; too many wait, and newer ones took its place)
/** row B-98ea unit 3 (主开发 r11078 / r11081): THE ASKED LIST — per link, the newest ASKED_MAX conversations of the linked VibeSpace that
 *  asked (admitted or refused), each by the key and the name THAT instance states (its own words: cleaned and bounded at the door, escaped
 *  wherever drawn, never matched, never handed to an agent here). Names come ONLY with asks: no roster is fetched, no card is filed.
 *  R1: the list never slows or fails an ask — kept in memory at once, never awaited; and the other instance's pace never drives this
 *  one's disk — at most ONE landing a link every ASKED_LAND_MS for it, whatever is sent (what lands is the state at the landing). */
const ASKED_MAX = 32, ASKED_LAND_MS = 60 * 1000, ASKED_NAME_MAX = 80;
const askedName = (x) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, ASKED_NAME_MAX);
/** an asked entry as this release keeps it, or null — {key, name, first, last, verdict, dead?: {at, now}} */
function askedOf(e) {
  if (!e || typeof e !== 'object' || !GM.CONVERSATION_KEY_RE.test(String(e.key || ''))) return null;
  const out = { key: String(e.key), name: askedName(e.name), first: Number(e.first) || 0, last: Number(e.last) || 0, verdict: e.verdict === 'admitted' ? 'admitted' : 'refused' };
  if (e.dead && typeof e.dead === 'object' && GM.CONVERSATION_KEY_RE.test(String(e.dead.now || ''))) out.dead = { at: Number(e.dead.at) || 0, now: String(e.dead.now) };
  const from = (Array.isArray(e.from) ? e.from : []).filter((k) => typeof k === 'string' && GM.CONVERSATION_KEY_RE.test(k)).slice(0, PL.FROM_MAX);   // unit 3 M3: its earlier ids, as stated
  if (from.length) out.from = from;
  return out;
}
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

/** row B-98ea unit 2c: a hand-back's note as kept — when, how long the owner held the tab, the owner's own text (bounded) or none; `sent`
 *  (主开发 r20201): since when an answer carried it, while the other side has not said that it read it */
const noteOf = (n) => ({ ...(Number(n && n.sent) > 0 ? { sent: Number(n.sent) } : {}), at: Number(n && n.at) || 0, heldMs: Math.max(0, Number(n && n.heldMs) || 0), text: n && typeof n.text === 'string' && n.text.trim() ? String(n.text).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, NOTE_TEXT_MAX) : null });
/** r20201: THE NAME A NOTE GOES BY between the two sides — made of what it says and when, so it is the same one behind a restart */
const noteId = (bk, n) => sha256([bk, n.at, n.heldMs, n.text || ''].join('\n')).slice(0, 16);
/** A record read back as this release keeps it, or null (a malformed one is dropped and SAID, never trusted) */
function readDoc(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== V) return null;
  const out = { v: V, links: {}, ended: {}, pending: [], holders: {}, asked: {} };
  for (const [id, l] of Object.entries(raw.links || {})) {
    if (!l || !/^pl-[0-9a-f]{8}$/.test(id) || !/^[0-9a-f]{64}$/.test(String(l.proof || ''))) continue;
    out.links[id] = { id, name: String(l.name || '').slice(0, 64), proof: String(l.proof), from: l.from ? String(l.from).slice(0, 120) : null, at: Number(l.at) || 0, lastUsedAt: Number(l.lastUsedAt) || 0 };
    const un = (Array.isArray(l.untold) ? l.untold : []).filter((u) => u && typeof u === 'object').slice(-UNTOLD_MAX).map((u) => ({ name: String(u.name || '').slice(0, 120), at: Number(u.at) || 0, endedAt: Number(u.endedAt) || 0, ...(u.unknown === true ? { unknown: true } : {}), ...(WHYS.includes(u.why) ? { why: u.why } : {}) }));
    if (un.length) out.links[id].untold = un;   // row B-98ea unit 2c: a hand-back note its holder never told
  }
  for (const [id, list] of Object.entries(raw.asked && typeof raw.asked === 'object' ? raw.asked : {})) {   // row B-98ea unit 3: the asked list (a link's own; an entry this release cannot read is dropped)
    if (!out.links[id] || !Array.isArray(list)) continue;
    const kept = list.map(askedOf).filter(Boolean).slice(0, ASKED_MAX);
    if (kept.length) out.asked[id] = kept;
  }
  for (const [h, t] of Object.entries(raw.ended || {})) if (/^[0-9a-f]{64}$/.test(h) && t) out.ended[h] = { id: String(t.id || ''), name: String(t.name || '').slice(0, 64), endedAt: Number(t.endedAt) || 0 };
  for (const p of Array.isArray(raw.pending) ? raw.pending : []) if (p && /^[0-9a-f]{64}$/.test(String(p.nonceHash || ''))) out.pending.push({ nonceHash: String(p.nonceHash), e: Number(p.e) || 0, spent: !!p.spent, at: Number(p.at) || 0, m: String(p.m || '').slice(0, 64) });
  for (const [bk, h] of Object.entries(raw.holders || {})) {
    if (!/^bk-[0-9a-f]{8}$/.test(bk) || !h || !out.links[h.link]) continue;
    out.holders[bk] = { link: String(h.link), key: String(h.key || ''), name: String(h.name || '').slice(0, 120), at: Number(h.at) || 0, lastUsedAt: Number(h.lastUsedAt) || 0, recent: (Array.isArray(h.recent) ? h.recent : []).filter((r) => r && typeof r.verb === 'string').slice(-RECENT_MAX).map((r) => ({ verb: String(r.verb).slice(0, 32), at: Number(r.at) || 0, ok: r.ok !== false })) };
    if (h.note && typeof h.note === 'object') out.holders[bk].note = noteOf(h.note);   // row B-98ea unit 2c: the hand-back's note, untold yet
    { const before = (h.note && Array.isArray(h.earlier) ? h.earlier : []).filter((n) => n && typeof n === 'object').slice(1 - NOTES_MAX).map(noteOf); if (before.length) out.holders[bk].earlier = before; }
  }
  return out;
}

/**
 * @param dataDir    the data folder (data/peer-links.json)
 * @param keyTaken   (bk) => true when a browser key is ALREADY someone's here (the keeper's own `named()` ask): a holder key is
 *                   never one of this VibeSpace's conversations' keys, nor theirs one of its holders'
 * @param hasLease   (bk) => true while the keeper holds a lease of that holder key (主开发 r7319 M3: an idle holder with none is dropped)
 * @param writer     the process's store writer (a suite hands its own)
 */
function create({ dataDir, now = () => Date.now(), log = console, broadcast = () => { }, writer = null, keyTaken = () => false, hasLease = () => false, random = (n) => crypto.randomBytes(n), setTimer = (fn, ms) => { const t = setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; } } = {}) {
  const file = path.join(dataDir, FILE);
  let st = { v: V, links: {}, ended: {}, pending: [], holders: {}, asked: {} };
  let state = 'unread';   // 'unread' | 'read' | 'held' (a record there that could not be read: every door refuses by name)
  let heldWhy = null;
  const W = () => writer || require('../store-writer.js').storeWriter();
  const ready = fs.promises.readFile(file, 'utf8').then((text) => {
    let raw = null; try { raw = JSON.parse(text); } catch { raw = null; }
    const doc = readDoc(raw);
    if (!doc) { state = 'held'; heldWhy = 'data/peer-links.json does not read as this release keeps it'; log.warn?.(`[peer-link] ${heldWhy} — every linked VibeSpace is refused until it does (nothing is rewritten)`); return; }
    st = doc; state = 'read';
  }, (e) => {
    if (e && e.code === 'ENOENT') { state = 'read'; return; }
    state = 'held'; heldWhy = `data/peer-links.json could not be read (${(e && e.code) || 'an error'})`;
    log.warn?.(`[peer-link] ${heldWhy} — every linked VibeSpace is refused until the next start reads it`);
  });
  /** null while the record reads; else the refusal every door answers by name */
  const held = () => (state === 'read' ? null : { ok: false, code: state === 'unread' ? 'peer_links_unread' : 'peer_links_held', error: state === 'unread' ? 'the links are still being read — try again' : heldWhy });
  /** THE ONE WRITE: the whole record, atomic, off the loop; every change broadcast (the page's list redraws) → the landing */
  function persist(what, { press = false } = {}) {   // `press`: a page waits (src/store-writer.js); a code and a pairing are given out behind their landing
    W().dirty(file, { name: 'peer-links.write', mode: 0o600, produce: () => JSON.stringify(st) + '\n' });
    try { broadcast({ type: 'peer-links-changed', what }); } catch { /* a broadcast is never the write */ }
    return W().durable(file, { press }).then((x) => x === true, () => false);
  }
  const uniq = (prefix, taken) => { for (let i = 0; i < 64; i++) { const id = prefix + random(4).toString('hex'); if (!taken(id)) return id; } return null; };

  /** THE MINT (the owner's press on the who-dialog): a one-time code naming this VibeSpace's address and its stated name. */
  async function mint({ address, name } = {}) {
    const h = held(); if (h) return h;
    const t = now(), pv = PL.pendingVerdict(st.pending, t);
    if (!pv.ok) return { ok: false, code: pv.code };
    const nonce = random(16).toString('hex');
    const m = PL.mintCode({ u: address, m: name, now: t, nonce, hash: sha256 });
    if (!m.ok) return { ok: false, code: m.code };
    st.pending = [...pv.live, { nonceHash: m.keep.nonceHash, e: m.keep.e, spent: false, at: t, m: String(name || '').slice(0, 64) }];   // the spent and expired leave at a mint
    const landed = await persist('mint');
    if (!landed) return { ok: false, code: 'not_written', error: 'the code could not be kept on disk — it was not given out' };
    return { ok: true, code: m.code, e: m.keep.e };
  }
  /** THE PAIR (the linked VibeSpace's ask, the code's one use): judged BEFORE the one write; a refusal writes nothing */
  async function pair({ body, from = null } = {}) {
    const h = held(); if (h) return h;
    const id = uniq('pl-', (x) => !!st.links[x]);
    const v = PL.pairVerdict({ body, pending: st.pending, now: now(), hash: sha256, linkId: id, from });
    if (!v.ok) return v;
    st.pending = st.pending.map((p) => (p.nonceHash === v.spend ? { ...p, spent: true } : p));
    st.links[id] = { id, name: v.write.name, proof: v.write.proof, from: v.write.from, at: v.write.at, lastUsedAt: 0 };
    const landed = await persist('pair');
    if (!landed) { delete st.links[id]; st.pending = st.pending.map((p) => (p.nonceHash === v.spend ? { ...p, spent: false } : p)); return { ok: false, code: 'not_written', error: 'the link could not be kept on disk — nothing was made' }; }
    log.log?.(`[peer-link] ${id}: a linked VibeSpace was added (its own name and address are on its row, never in this journal) — it may use nothing until the owner ticks a profile for it`);
    const minted = st.pending.find((p) => p.nonceHash === v.spend);
    return { ok: true, link: id, name: (minted && minted.m) || '' };
  }
  /** THE LINK an ask names, by its SECRET's hash (constant time, every link compared): {link} | {ended} | null */
  function linkOf(secret) {
    const s = String(secret || '');
    if (!PL.LINK_SECRET_RE.test(s)) return null;
    const hsh = sha256(s);
    let hit = null;
    for (const l of Object.values(st.links)) if (same(l.proof, hsh) && !hit) hit = l;
    if (hit) return { link: hit };
    return st.ended[hsh] ? { ended: st.ended[hsh] } : null;
  }
  /** END A LINK (the owner's press): every holder of it goes (the caller detaches their leases), its hash becomes a tombstone.
   *  主开发 r7319 M4: the link is ENDED IN MEMORY BEFORE ANYTHING IS AWAITED — this call is synchronous; its write's landing is the
   *  answer's `landed` promise, so the caller detaches the leases and drops the grant entries first and awaits the write after
   *  → {ok, holders, name, landed: Promise<boolean>} | a refusal */
  function end(id) {
    const h = held(); if (h) return h;
    const l = st.links[id];
    if (!l) return { ok: false, code: 'not-found', error: 'no such linked VibeSpace' };
    const holders = Object.entries(st.holders).filter(([, x]) => x.link === id).map(([bk]) => bk);
    for (const bk of holders) delete st.holders[bk];
    delete st.links[id];
    delete st.asked[id];   // row B-98ea unit 3: the asked list goes with its link
    { const tm = landTimer.get(id); if (tm) { try { clearTimeout(tm); } catch { /* a stand-in timer */ } } landTimer.delete(id); landAt.delete(id); }   // R8: its two small maps too
    st.ended[l.proof] = { id, name: l.name, endedAt: now() };
    const keys = Object.keys(st.ended); if (keys.length > ENDED_MAX) for (const k of keys.sort((a, b) => st.ended[a].endedAt - st.ended[b].endedAt).slice(0, keys.length - ENDED_MAX)) delete st.ended[k];
    return { ok: true, holders, name: l.name, landed: persist('end', { press: true }) };
  }
  /** THE HOLDER a linked conversation drives through: the same one for the same (link, stated key); at most HOLDERS_PER_LINK a link */
  async function holderFor({ link, key, name = '' } = {}) {
    const h = held(); if (h) return h;
    if (!st.links[link]) return { ok: false, code: 'link_ended' };
    const t = now();
    const mine = Object.entries(st.holders).find(([, x]) => x.link === link && x.key === key);
    if (mine) { mine[1].lastUsedAt = t; if (name) mine[1].name = String(name).slice(0, 120); st.links[link].lastUsedAt = t; persist('use'); return { ok: true, browserKey: mine[0], created: false }; }
    // 主开发 r7319 M3: THE CAP COUNTS HOLDERS THAT LIVE — a holder unused past the idle bound whose key
    // holds no lease is dropped AT THE COUNT (the keeper's own ask; an ask that throws keeps it); one used within the bound, or with a
    // lease still standing, counts
    const leased = (bk) => { try { return !!hasLease(bk); } catch { return true; } };
    const idle = Object.entries(st.holders).filter(([bk, x]) => x.link === link && t - (x.lastUsedAt || x.at) >= HOLDER_IDLE_MS && !leased(bk));
    for (const [bk] of idle) { untoldOf(bk, t); delete st.holders[bk]; }
    if (Object.values(st.holders).filter((x) => x.link === link).length >= HOLDERS_PER_LINK) { if (idle.length) persist('holders-idle'); return { ok: false, code: 'peer_lease_cap', cap: HOLDERS_PER_LINK }; }
    const bk = uniq('bk-', (x) => !!st.holders[x] || !!keyTaken(x));
    if (!bk) return { ok: false, code: 'no_key', error: 'no free holder key' };
    st.holders[bk] = { link, key: String(key), name: String(name || '').slice(0, 120), at: t, lastUsedAt: t };
    st.links[link].lastUsedAt = t;
    await persist('holder');
    return { ok: true, browserKey: bk, created: true };
  }
  /** 主开发 r7022: what a linked holder did, for its row (the audit has no page today; the action trace lists it from unit 2 on) —
   *  the newest RECENT_MAX commands, the verb, the time and whether it ran */
  function noteCommand(bk, { verb, at, ok = true } = {}) {
    const x = st.holders[String(bk || '')];
    if (!x) return;
    x.recent = [...(Array.isArray(x.recent) ? x.recent : []), { verb: String(verb || '?').slice(0, 32), at: Number(at) || now(), ok: ok !== false }].slice(-RECENT_MAX);
    persist('command');
  }
  /** row B-98ea unit 2c (line 3): THE OWNER's DRIVING IS USE — a takeover, an input while the owner drives and the hand-back move the
   *  holder's lastUsedAt (and its link's), so the idle bound runs from the owner's last act and the tab is never taken from under the
   *  owner's hands; the keeper notes it (at most one note a key a minute) through the door (src/server/browser-peer-door.js) */
  function holderUsed(bk) {
    const x = st.holders[String(bk || '')];
    if (!x || !st.links[x.link]) return false;
    const t = now(); x.lastUsedAt = t; st.links[x.link].lastUsedAt = t;
    persist('use');
    return true;
  }
  /** row B-98ea unit 2c (r8718 line 4): THE HAND-BACK's NOTE — kept on the holder record (on disk with it) UNTIL THE OTHER SIDE SAYS THAT IT
   *  READ IT (主开发 r20201: an answer handed to the system is not an answer that arrived — a line that broke right then lost the owner's
   *  words, and nobody was told). Every answer with words carries what waits (noteSaid), each note always by one name; the next ask says
   *  the names it read (noteRead) and those go. A side that says nothing of it is an older one: it is told one in an answer, the oldest
   *  first, once, and its link says that it is not known (noteNotKnown). `note` is the newest, `earlier` the ones with words that wait before
   *  it, in their order (NOTES_MAX in all: the oldest leaves a line on the link). A holder that ends leaves their lines there too. */
  const notesOf = (x) => (x && x.note ? [...(Array.isArray(x.earlier) ? x.earlier : []), x.note] : []);
  const setNotes = (x, list) => { const rest = list.slice(0, -1); if (list.length) x.note = list[list.length - 1]; else delete x.note; if (rest.length) x.earlier = rest; else delete x.earlier; };
  function noteHandback(bk, n = {}) {
    const x = st.holders[String(bk || '')];
    if (!x || !st.links[x.link]) return false;
    const list = [...notesOf(x).filter((o) => o.text), noteOf({ at: n.at || now(), heldMs: n.heldMs, text: n.text })];   // (one with no words says no more than the newest does)
    while (list.length > NOTES_MAX) lineOf(x, list.shift(), now(), 'newer');
    setNotes(x, list);
    persist('note');
    return true;
  }
  /** what waits, as the answer that goes out now carries it → { id, at, heldMs, text, earlier?: [the ones before it] } | null. `one`: the oldest alone */
  function noteSaid(bk, { one = false } = {}) {
    const x = st.holders[String(bk || '')], list = notesOf(x).slice(0, one ? 1 : undefined);
    if (!list.length) return null;
    if (list.some((n) => !n.sent)) { for (const n of list) n.sent = n.sent || now(); persist('note-sent'); }
    const said = list.map((n) => ({ id: noteId(bk, n), at: n.at, heldMs: n.heldMs, text: n.text }));
    return { ...said[said.length - 1], ...(said.length > 1 ? { earlier: said.slice(0, -1) } : {}) };
  }
  /** the other side says which notes reached its agent → true when one that waits was among them: it goes */
  function noteRead(bk, ids) {
    const x = st.holders[String(bk || '')], list = notesOf(x), left = list.filter((n) => !Array.isArray(ids) || !ids.includes(noteId(bk, n)));
    if (left.length === list.length) return false;
    setNotes(x, left); persist('note-read');
    return true;
  }
  /** an older VibeSpace was handed note `id`, and never says whether it read one: it goes, and its link says that it is not known */
  function noteNotKnown(bk, id) {
    const x = st.holders[String(bk || '')], list = notesOf(x), n = list.find((o) => noteId(bk, o) === id);
    if (!n) return false;
    lineOf(x, n, now(), 'older'); setNotes(x, list.filter((o) => o !== n));
    persist('note-unknown');
    return true;
  }
  /** r9069 (3): a holder's lease dropped with a note waiting — the note leaves the record and its link says «never told», or that it never
   *  said it read it, now */
  function dropNote(bk) {
    const x = st.holders[String(bk || '')];
    if (!x || !x.note) return false;
    untoldOf(bk, now()); setNotes(x, []);
    persist('note-untold');
    return true;
  }
  /** a note about to go unread: one line on its link (bounded) — never told, or carried by an answer and not known to be read */
  function lineOf(x, n, t, why = null) {
    const l = x && st.links[x.link]; if (!l) return;
    l.untold = [...(Array.isArray(l.untold) ? l.untold : []), { name: x.name || '', at: n.at, endedAt: t, ...(n.sent ? { unknown: true } : {}), ...(why ? { why } : {}) }].slice(-UNTOLD_MAX);
  }
  function untoldOf(bk, t) { const x = st.holders[String(bk || '')]; for (const n of notesOf(x)) lineOf(x, n, t); }
  /** row B-98ea unit 3: AN ASK NOTED (the door, after its verdict; never awaited, never a verdict's input) — the asker's key and stated name,
   *  admitted or refused; `from` (the key that same conversation had before its CLI replaced it at a resume that copied it, as that instance
   *  states it) marks this link's entry of that key DEAD («now asks under a new id») — nothing is carried to the new key (主开发 r11081 R3).
   *  → true when the list changed (its landing is scheduled), false otherwise; never throws */
  const landAt = new Map(), landTimer = new Map();
  function landAsked(link) {
    if (landTimer.has(link)) return;   // a landing is already on its way: it writes the state AT its landing
    const t = now(), wait = Math.max(0, (landAt.get(link) || -Infinity) + ASKED_LAND_MS - t);
    const land = () => { landTimer.delete(link); landAt.set(link, now()); if (st.links[link]) { try { persist('asked'); } catch (e) { log.warn?.(`[peer-link] the asked list was not written (${e && e.message}) — no ask waits on it`); } } };
    if (!(wait > 0)) { land(); return; }
    landTimer.set(link, setTimer(land, wait));
  }
  function noteAsk({ link, key, name = '', admitted = false, from = null } = {}) {   // unit 3 M3: `from` the list of earlier ids (a single id read as a list of one)
    try {
      if (state !== 'read' || !st.links[link] || !GM.CONVERSATION_KEY_RE.test(String(key || ''))) return false;
      const t = now(), k = String(key), list = Array.isArray(st.asked[link]) ? st.asked[link] : [];
      const i = list.findIndex((e) => e.key === k);
      const was = i >= 0 ? list[i] : null;
      const fl = (Array.isArray(from) ? from : from == null ? [] : [from]).map(String).filter((f, i, all) => f && f !== k && !f.startsWith('webui:') && GM.CONVERSATION_KEY_RE.test(f) && all.indexOf(f) === i).slice(0, PL.FROM_MAX);   // the door's own cleaning again (askVerdict)
      const e = { key: k, name: askedName(name) || (was ? was.name : ''), first: was ? was.first : t, last: t, verdict: admitted ? 'admitted' : 'refused', ...(fl.length ? { from: fl } : {}) };   // a key that asks itself is not dead (its own ask clears the mark)
      const next = [e, ...list.filter((x) => x.key !== k)];
      for (const f of fl) { const j = next.findIndex((x) => x.key === f); if (j > 0 && !(next[j].dead && next[j].dead.now === k)) next[j] = { ...next[j], dead: { at: t, now: k } }; }
      st.asked[link] = next.slice(0, ASKED_MAX);
      landAsked(link);
      return true;
    } catch (e) { log.warn?.(`[peer-link] an ask was not noted (${e && e.message}) — its verdict stands`); return false; }
  }
  /** the keeper's two asks (src/server/browser-keeper.js peerHolders) */
  const heldKey = (bk) => !!st.holders[String(bk || '')];
  function live(bk, facts) {
    const x = st.holders[String(bk || '')];
    if (!x || !st.links[x.link] || !facts || facts.link !== x.link || facts.key !== x.key) return false;
    return now() - (x.lastUsedAt || x.at) < HOLDER_IDLE_MS;
  }
  /** the page's list (the owner's own view; every string a linked VibeSpace supplied is its own words, escaped where drawn) */
  function list() {
    return Object.values(st.links).map((l) => ({ id: l.id, name: l.name, from: l.from, at: l.at, lastUsedAt: l.lastUsedAt || null, asked: (Array.isArray(st.asked[l.id]) ? st.asked[l.id] : []).map((e) => ({ ...e, ...(e.dead ? { dead: { ...e.dead } } : {}) })), untold: Array.isArray(l.untold) ? l.untold.map((u) => ({ ...u })) : [], holders: Object.entries(st.holders).filter(([, x]) => x.link === l.id).map(([bk, x]) => ({ browserKey: bk, name: x.name, lastUsedAt: x.lastUsedAt, noteWaits: !!x.note, ...(x.note ? { noteAt: x.note.at, noteSent: notesOf(x).every((n) => n.sent) } : {}), recent: (x.recent || []).slice() })) }));
  }
  const holderOf = (bk) => { const x = st.holders[String(bk || '')]; return x ? { ...x } : null; };
  /** 主开发 r7041: the link ids that STAND — the grants store reads them at each write (a record not read: none stands) */
  const standingIds = () => (state === 'read' ? Object.keys(st.links) : []);
  return { ready: () => ready, held, mint, pair, linkOf, end, holderFor, heldKey, live, list, holderOf, noteCommand, holderUsed, noteHandback, noteSaid, noteRead, noteNotKnown, dropNote, noteAsk, standingIds, file, _state: () => st };
}

module.exports = { create, readDoc, HOLDER_IDLE_MS, HOLDERS_PER_LINK, RECENT_MAX, ASKED_MAX, ASKED_LAND_MS, ASKED_NAME_MAX, FILE, sha256 };
