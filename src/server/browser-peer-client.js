'use strict';
// THE ASKING SIDE OF A LINKED VIBESPACE (row B-98ea unit 1, lane B — lane bl-tests-chrome, 主开发 r6914 / r6922 / r6996; the memo
// int359/board/cross-instance-profiles/memo-1.md «theForm», «oneCommandEndToEnd», «theLaws»). This hub (B) ASKS; the other
// instance (A) owns the profile and runs the driver. A never dials B and holds nothing of B's: every request goes from here,
// through the egress fence (src/egress-fence.js — the name resolved once, the address judged, no redirect followed).
//   · THE PASTE ONLY DECODES (decode): commit 1's PURE decodeCode; nothing is fetched because a text arrived.
//   · THE PRESS ASKS (pair — a person's press, a cookie door): this hub makes the 32-byte link secret, SEALS it as a vault entry of
//     the kind peer-link (no reveal, no agent door — src/vault-kinds.js) BEFORE anything leaves, POSTs {v:1, nonce, proof:
//     sha256(secret), name} to A's pair door, and writes its row ONLY on A's 200. A refusal or a lost answer drops the entry and
//     writes no row; a lost one says the outcome is unknown (the code is single use: Remove forgets this side's copy, and a NEW
//     code from the other side is needed — r6922 (a)). A locked vault refuses `vault_locked` by name; nothing is queued, nothing sent.
//   · THE ASK (ask — an agent's command, judged first): refused HERE by name, nothing sent — no such link, the vault locked, an
//     ask A did not state (`peer_ask_unstated`), a verb outside commit 1's PURE table or outside the verbs A stated
//     (`peer_verb_refused`), a copy whose own conversation is not known yet (`fork_pending`, row B-f7b2: the linked side can judge only
//     what it is told, and an older one would let it in where its source is left out); then ONE fenced request with the link secret as its bearer, the `command` bound set for a command
//     (75 s, 512 KiB — the longest a turn waits on one ask; the loop is never held). B never retries by itself.
//   · THE ANSWER TURNS TOWARD AN AGENT HERE ONLY (peerRunText / peerProfileLine / peerRefusalText): every string A supplied is
//     another party's text and passes THE belt (src/peer-text.js toAgentText); a code becomes THIS side's sentence (commit 1's
//     CODE_WORDS; an unknown one «refused by the linked VibeSpace (code …)»).
// THIS SIDE's COPY of a link lives in ITS OWN store (data/peer-link-copies.json, r6922 (5)): ONE writer (this module) through the
// store writer, off the loop; read once at the start through the hold (an unread or torn file is HELD, never replaced). It holds
// the link's id, the other side's stated name, its address and the asks / verbs / limits it stated — NEVER the link secret, which
// lives in the vault entry alone. data/peer-links.json is the owning side's, with its own writer.
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');
const { SyncStore } = require('../sync-store.js');
const PL = require('../peer-link.js');
const PV = require('../browser-peer-verbs.js');
const GM = require('../grant-model.js');
const EF = require('../egress-fence.js');
const { toAgentText } = require('../peer-text.js');
const PNG = require('../browser-peer-png.js');        // row B-98ea unit 2d C4b: a picture's header read before anything else
const PP = require('../browser-peer-picture.js');     // …and its bounds

const FILE_NAME = 'peer-link-copies.json';
const ENTRY_PREFIX = 'peer-link:';
// 主开发 r8234 (lane lg-vault-file, a named exception to this file): a lost answer names what the asker CAN do next — «snapshot» left
// the table (row B-98ea commit 3, r8087), so the sentence asks for «read», a verb the table admits; when unit (3) brings the tree back
// with its fields' values taken out, it may name the tree again
const LOST_WORDS = 'the command may or may not have run on the page; read the page before repeating it';
const OUT_MAX = 64 * 1024;          // a command's text toward an agent: the belt's block bound, a said cut line
const LINKS_MAX = 16;               // this side's copies at most (a person adds each by a press)
const HANDLE_RE = /^peer:(pl-[0-9a-f]{8})\/(bp-[0-9a-f]{8})$/;   // a pointer to a profile of a linked VibeSpace — never a local label
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, max = 200) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const SHAPE = (v) => isObj(v) && (v.links === undefined || Array.isArray(v.links));
const refused = (code, error, extra = {}) => ({ ok: false, code, error, ...extra });
/** row B-98ea unit 2d C5: a link's status is read again at most once in this span (r9191 (9)) */
const STATUS_REREAD_MS = 10 * 60 * 1000;
/** row B-98ea unit 2d C4b: THE OWNING SIDE's PICTURE judged here before anything reaches the agent — image/png, its line read from ONE
 *  header (exactly its fields), the PNG's own header matching that line, within the covered picture's bounds; a cut answer is too large.
 *  → {ok:true, picture, width, height, at} | {ok:false, code, error} */
function pictureAnswer(a) {
  const hd = (a && a.headers) || {};
  if (a.cut) return { ok: false, code: 'picture_too_large', error: 'the picture passed this side\'s bound and was cut: nothing was written' };
  const line = PL.readPictureHeader(hd[PL.PICTURE_HEADER]);
  const h = PNG.headerOf(a.body);
  if (!/^image\/png(?:;|$)/i.test(String(hd['content-type'] || '')) || !line || !h.ok || h.width !== line.width || h.height !== line.height) return { ok: false, code: 'picture_unreadable', error: 'the answer is not a picture this side can read: nothing was written' };
  const sv = PP.sizeVerdict({ width: h.width, height: h.height, bytes: a.body.length, covered: true });
  if (!sv.ok || h.width * h.height > PP.PICTURE_BOUNDS.maxPixels) return { ok: false, code: 'picture_too_large', error: 'the picture is larger than a linked picture may be: nothing was written' };
  return { ok: true, picture: a.body, width: h.width, height: h.height, at: line.at };
}

/** a handle `peer:<link id>/<profile id>` → { link, profile } | null */
function handleOf(h) { const m = HANDLE_RE.exec(String(h || '')); return m ? { link: m[1], profile: m[2] } : null; }

/** THE BELT ROWS (scripts/test-peer-text-census.mjs): every string the linked VibeSpace supplied, toward an agent */
function peerRunText(out) { return toAgentText(String(out == null ? '' : out), { max: OUT_MAX, kind: 'block' }); }
function peerProfileLine({ label, aName, handle }) { return `${handle}  «${toAgentText(label, { kind: 'line' })}» of ${toAgentText(aName, { kind: 'line' })} (linked VibeSpace)`; }
// 主开发 r6996: the linked side's vault locked is said where it is and whose it is. The other side answers it as the start of a profile
// whose proxy login is a vault entry, refused (lane A's read (5): proxy_credential_unreadable); this side's own lock is lockedRefusal below
const A_LOCKED_CODE = 'proxy_credential_unreadable';
const A_LOCKED_WORDS = 'The browser profile on {name} cannot start until its owner unlocks the vault there.';
/** a code the other side supplied, said only if this side knows it (the closed table, or the linked side's locked vault) — any other
 *  string is never repeated */
// r7199 (b): «vault_locked» is never repeated from the other side — its sentence points at THIS hub's vault (the other side states its own
// lock as proxy_credential_unreadable)
const saidCode = (c, fallback) => (typeof c === 'string' && c !== 'vault_locked' && (c === A_LOCKED_CODE || Object.prototype.hasOwnProperty.call(PL.CODE_WORDS, c)) ? c : fallback);
/** WHO MAY ASK A LINKED VIBESPACE (r6922 (b); 主开发 r7199 (3) — pinned with its two call sites in src/routes/browser.js by
 *  test-peer-link-client): a conversation's own token only. A job's token, an automation key and any other bearer are refused BY NAME,
 *  naming the door. PURE: null (a conversation's own) | the refusal's body */
function askerRefusal(token) {
  return String(token || '').startsWith('vsst_') ? null : { ok: false, code: 'peer_conversation_only', error: 'only a conversation\'s own token asks a linked VibeSpace: POST /api/agent/browser/peer-run refuses a job\'s token, an automation key and any other bearer' };
}
function peerRefusalText(code, { aName = '', since = null, at = null } = {}) {
  if (code === A_LOCKED_CODE) return toAgentText(A_LOCKED_WORDS.replace('{name}', () => aName || 'the linked VibeSpace'), { kind: 'line' });
  // row B-98ea unit 2c (r8718 line 3): the paused answer says WHO drives and for how long (the owning side's two instants)
  const paused = code === 'browser_paused' ? PL.pausedWords({ name: aName, since, at }) : null;
  const w = paused || (code === 'vault_locked' ? { key: PL.UNKNOWN_CODE_WORDS, params: { code: 'vault_locked' } } : PL.wordsOf(code));   // r7199 (b): said as the other side's code, never as THIS vault's lock
  const said = w.params ? String(w.key).replace(/\{(\w+)\}/g, (m, k) => (w.params[k] !== undefined ? w.params[k] : m)) : w.key;
  return toAgentText(`${said}${aName && !(paused && paused.params) ? ` (${aName})` : ''}`, { kind: 'line' });
}

/** row B-98ea unit 2c (r8718 line 4): THE OWNER's HAND-BACK, TOLD ONCE — the owning side keeps it on its holder's record and hands it with
 *  each answer until it is told that this side read it (`handedBack {id, at, heldMs, text, now}`: its own clock, so no clock of this side; 主开发
 *  r20201); ONE line through the belt (the owner's words are the other side's text), put before whatever the answer says. PURE */
/** r20201: on an answer that leads with a hand-back: call it with whether that answer reached the agent (an own symbol: never sent) */
const DELIVERED = Symbol('the hand-back reached its agent'), HEARD_MAX = 32;
/** …by the response that carries answer `a` to its command: gone already, or broken off, it reached nobody */
function toldBy(a, req, res) {
  const reached = a && a[DELIVERED], sock = req && req.socket; if (typeof reached !== 'function') return;
  if (res.destroyed || (sock && sock.destroyed)) { reached(false); return; }
  res.on('close', () => reached(res.writableFinished && !(sock && sock.errored)));
}
const HANDED_BACK_WORDS = 'The owner of {name} took this browser over and handed it back {when}, after {held} min — read the page before acting';
function handedBackLine(hb, aName = '') {
  if (!hb || typeof hb !== 'object' || Array.isArray(hb)) return '';
  const at = Number(hb.at), t = Number(hb.now);
  const ago = Number.isFinite(at) && Number.isFinite(t) && at > 0 && t >= at ? Math.round((t - at) / 60000) : null;
  const when = ago === null ? 'earlier' : ago < 1 ? 'just now' : `${ago} min ago`;
  const held = Math.max(1, Math.round((Number(hb.heldMs) || 0) / 60000));
  let line = HANDED_BACK_WORDS.replace('{name}', () => aName || 'that VibeSpace').replace('{when}', () => when).replace('{held}', () => String(held));
  if (typeof hb.text === 'string' && hb.text.trim()) line += `; the owner's note: «${hb.text.slice(0, 500)}»`;
  return toAgentText(line, { kind: 'line' });
}

class PeerCopiesSync extends SyncStore {
  constructor(wss) { super('peer-link-copies', null, wss, { clientWrites: false }); }
  flush() { /* the store writer owns the file */ }
}

function create({ dataDir, wss = { clients: new Set() }, vault = () => null, writer = null, fenced = EF.fenceFetch, rand = () => crypto.randomBytes(32),
  now = Date.now, allowPrivate = () => false, entryId = () => crypto.randomBytes(8).toString('hex'), log = console, resolve = EF.resolveOnce } = {}) {
  if (!dataDir) throw new Error('browser-peer-client: dataDir is required');
  const FILE = path.join(dataDir, FILE_NAME);
  const rows = new Map();   // id → { id, name, address, asks, verbs, limits, addedAt, entry, last }
  const kept = [];          // rows this release cannot read: kept, written back, never served
  const sync = new PeerCopiesSync(wss);
  const W = () => writer || require('../store-writer.js').storeWriter();
  const hold = HOLD.create({
    file: FILE, valid: SHAPE, code: 'peer_links_unread', aside: (mark) => FILE + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read its linked VibeSpaces right now (${h.code}); it reads them again by itself every few minutes. Nothing is written over them, and an add or a removal waits until they read`,
    log: (s) => { try { log.warn('[peer-links] ' + s); } catch { } },
    onLift: (v) => { load(v); },
  });
  // 主开发 r20201: WHICH HAND-BACKS REACHED AN AGENT HERE — the other side carries a note with each answer until an ask says that it was read, so
  // each name is kept with the row (on disk: a start of this hub reads none of them out again), said with that conversation's every ask, and
  // a note that comes once more is not told once more. Only what reached the agent counts (`DELIVERED`): a command that was stopped while it
  // waited read nothing. `saying`: an answer that is on its way to its agent
  const heardFrom = (x) => (Array.isArray(x) ? x : []).filter((h) => isObj(h) && typeof h.id === 'string' && PL.NOTE_ID_RE.test(h.id) && GM.CONVERSATION_KEY_RE.test(String(h.key || ''))).slice(0, HEARD_MAX).map((h) => ({ id: h.id, key: String(h.key) }));
  const saying = new Set();
  const heardBy = (r, key) => (r.heard || []).filter((h) => h.key === key).map((h) => h.id).slice(0, PL.READ_MAX);
  function saysIt(r, key, id) {
    const k = `${r.id}\n${id}`; if (saying.has(k) || heardBy(r, key).includes(id)) return null;
    saying.add(k); let over = false;
    return (reached) => { if (over) return; over = true; saying.delete(k); if (reached === true && rows.get(r.id) === r) { r.heard = [{ id, key }, ...(r.heard || [])].slice(0, HEARD_MAX); land(); } };
  }
  function fromDisk(r) {
    if (!isObj(r) || !GM.PEER_LINK_RE.test(String(r.id || '')) || typeof r.address !== 'string' || typeof r.entry !== 'string' || !r.entry.startsWith(ENTRY_PREFIX)) return null;
    return { id: r.id, name: str(r.name, PL.NAME_MAX), address: str(r.address, PL.URL_MAX), asks: PL.lineList(r.asks).filter((a) => PL.ASKS.includes(a)), verbs: PL.lineList(r.verbs), forms: PL.lineList(r.forms) /* row B-98ea 2d C5: the picture forms stated */, limits: PL.lineLimits(r.limits),   /* 主开发 r9098 (2), (3): the pair's own bounds */ addedAt: Number(r.addedAt) || 0, entry: r.entry, last: isObj(r.last) ? r.last : null, ...((h) => (h.length ? { heard: h } : {}))(heardFrom(r.heard)) };
  }
  const pub = (r) => ({ id: r.id, name: r.name, address: r.address, host: (() => { try { return new URL(r.address).host; } catch { return ''; } })(), asks: [...r.asks], verbs: [...r.verbs], addedAt: r.addedAt, last: r.last });
  function load(doc) {
    for (const id of rows.keys()) sync.delete(id);
    rows.clear(); kept.length = 0;
    for (const r of (doc && Array.isArray(doc.links) ? doc.links : [])) { const row = fromDisk(r); if (row) rows.set(row.id, row); else kept.push(r); }
    for (const r of rows.values()) sync.set(r.id, pub(r));
  }
  function readStore() {
    let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: SHAPE });
    return hold.start(a0) === 'data' ? a0.value : null;
  }
  load(readStore());
  const docOf = () => JSON.stringify({ v: 1, links: [...rows.values(), ...kept], syncVersion: sync.version }, null, 1);
  // r7199 (a) / (f), r7348 (1): what the disk holds — each land() numbers the change (seq); the bytes a write carries are the state at
  // its produce (producedSeq); a landed write lands THAT number. Owed while the disk is behind memory: an earlier write's landing never
  // clears the mark of a change made after its bytes were taken (two Removes in a row)
  let seq = 0, producedSeq = 0, landedSeq = 0;
  const writeOwed = () => landedSeq < seq;
  const inFlight = new Set();       // r7199 (1): the entries an add in flight has sealed (no row names them yet)
  function land() {
    seq++;   // r7306 (2): owed from the write's START — nothing is swept while the disk may still name a row memory dropped
    try {
      W().dirty(FILE, { name: 'peer-link-copies.write', mode: 0o600, makeDir: true, ...hold.firstLanding(), produce: () => { producedSeq = seq; return docOf(); }, onWritten: (ok, e) => { if (ok) landedSeq = Math.max(landedSeq, producedSeq); else if (e && e.code === 'EEXIST') hold.appeared(); } });
      // r7306 (4): the sweep rides a write that LANDED (an add, a remove) — never a page's read
      return Promise.resolve(W().durable(FILE)).then((ok) => { if (ok === false) return false; sweepOrphans(V()); return true; }, () => false);
    } catch (e) { try { log.warn(`[peer-links] not handed to the store writer (${e && e.message}) — kept in memory`); } catch { } return Promise.resolve(false); }
  }
  /** r7199 (a): an entry of this kind that no row names (a hub that died between the seal and the row; a removed link once its file is
   *  on disk) is dropped at the next unlocked add or landed write (r7306 (4): never at a read) — never while the store is unread or a write is owed (the disk may still name
   *  it), never one an add in flight holds */
  function sweepOrphans(v) {
    if (!v || unread() || writeOwed() || typeof v.secretNames !== 'function') return 0;
    let st = null; try { st = typeof v.state === 'function' ? v.state() : null; } catch { st = null; }
    if (st !== 'unlocked') return 0;
    const named = new Set([...[...rows.values()].map((r) => r.entry), ...kept.map((r) => (isObj(r) ? r.entry : null)), ...inFlight]);
    let n = 0;
    for (const x of v.secretNames() || []) { const name = isObj(x) ? x.name : x; if (typeof name === 'string' && name.startsWith(ENTRY_PREFIX) && !named.has(name)) { try { v.secretDrop(name); n++; } catch { } } }
    return n;
  }
  const privateMode = () => (allowPrivate() === true ? 'network' : false);   // r7199 (e): a private network, never the loopback or the link
  /** 主开发 r12480 / r12579 F6: A DIAL THE FENCE REFUSED BEFORE IT LEFT, said by what is TRUE of it — 'private_off': the setting is off
   *  and would let it through (the address judged again as the «network» mode judges it: the name resolved once more, nothing sent);
   *  'http-public': plain http to an address no setting opens (the fence's own refusal with the setting on, or that judgement with it
   *  off) — it is asked over https only; 'loopback_or_link' (r12644 T3): an address the loopback-or-link verdict refuses in EVERY mode
   *  (with the setting on that verdict is the «network» mode's one «private-address»; with it off, the judgement again says it) — no
   *  setting reaches it, so its words never name one; null: the fence's own code stays */
  async function fenceWords(a, address) {
    if (!a || a.sent !== false) return null;
    if (a.code === 'http-public') return 'http-public';
    if (privateMode() === 'network' && a.code === 'private-address') return 'loopback_or_link';
    if (privateMode() !== false || (a.code !== 'private-address' && a.code !== 'bad-url')) return null;
    let u; try { u = new URL(String(address || '')); } catch { return null; }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    // r12579 F5: an address with a user or a pass word is never stored (src/peer-link.js addressOf refuses such a code: bad_address) —
    // and is never said to be cured by the setting here either
    if (u.username || u.password) return null;
    if (a.code === 'bad-url' && u.protocol !== 'http:') return null;   // the fence's «bad-url» with the setting off is plain http's alone
    let v; try { v = await resolve(u.hostname, { allowPrivate: 'network', plain: u.protocol === 'http:' }); } catch { v = null; }
    if (v && v.ok === true) return 'private_off';
    if (v && v.code === 'http-public') return 'http-public';
    return v && v.code === 'private-address' ? 'loopback_or_link' : null;   // r12644 T3: refused by the loopback-or-link verdict, setting or none
  }
  const OFF_WORDS = (name) => `${name} is on a private address, and reaching one is off on this VibeSpace (the setting «Let a linked VibeSpace be reached on a private address») — its owner turns it on in Settings`;
  const HTTPS_WORDS = (name) => `${name} has an address outside a private network, so it is reached over https only — its code names a plain http address`;   // r12644 T2
  const NEVER_WORDS = (name) => `${name} is on an address a linked VibeSpace never reaches (a loopback, link-local, unspecified or local translator address) — no setting changes that`;   // r12644 T3
  const unread = () => (hold.held && hold.held() ? hold.words() : null);
  const V = () => { try { return vault(); } catch { return null; } };
  const lockedRefusal = () => refused('vault_locked', 'the vault is locked — the owner has already been told; a person unlocks it on this instance\'s page (Unlock…); nothing was sent to the linked VibeSpace');
  const sealed = (r) => r && r.ok === true;
  const isLocked = (r) => r && /vault_locked|vault_not_set_up/.test(String(r.code || ''));

  /** THE PASTE: decode only — what it shows is the other side's own words, said so; nothing is fetched */
  function decode(code) {
    const d = PL.decodeCode(code, { now: now() });
    if (!d.ok) return refused(d.code, PL.wordsOf(d.code).key);
    return { ok: true, name: d.m, address: d.u, host: d.host, expiresAt: d.e, own: true };
  }

  /** THE PRESS «Add»: seal first, ask once, write only on the other side's 200. `name` = the name the person typed for this VibeSpace —
   *  the one the other person reads (r7199 (d): never a host name sent unseen) */
  // r7199: named «pair»: the For-you layout census reads any two-argument add call in src/ as a filed item
  async function pair(code, { name } = {}) {
    if (!hold.writable('an add')) return refused('peer_links_unread', unread() || 'the linked VibeSpaces cannot be read right now; nothing was written');
    if (rows.size >= LINKS_MAX) return refused('too_many_links', `at most ${LINKS_MAX} linked VibeSpaces`);
    const d = PL.decodeCode(code, { now: now() });
    if (!d.ok) return refused(d.code, PL.wordsOf(d.code).key);
    const myName = str(name, PL.NAME_MAX);
    if (!myName) return refused('name_needed', 'Type the name the other side will see for this VibeSpace: nothing was sent');
    const v = V();
    if (!v) return lockedRefusal();
    sweepOrphans(v);
    const secret = PL.LINK_SECRET_PREFIX + Buffer.from(rand()).toString('base64url');
    if (!PL.LINK_SECRET_RE.test(secret)) return refused('not_minted', 'a link secret could not be made; nothing was sent');
    // r7199 (1): a NEW entry name for each try — a code pasted again, or pressed in two tabs, never writes over or drops the entry a
    // standing row names; a failed try removes only what it made
    const entry = ENTRY_PREFIX + entryId();
    inFlight.add(entry);
    try { return await pairOnce(d, v, secret, entry, myName); } finally { inFlight.delete(entry); }
  }
  async function pairOnce(d, v, secret, entry, myName) {
    let put; try { put = v.secretPut(entry, secret, { prov: 'minted', label: `linked VibeSpace ${d.host}` }); } catch (e) { put = { ok: false, code: (e && e.message) || 'unwritable' }; }
    if (!sealed(put)) return isLocked(put) ? lockedRefusal() : refused('not_sealed', `the link secret could not be sealed (${put && put.code}); nothing was sent`);
    const proof = crypto.createHash('sha256').update(secret).digest('hex');
    const drop = () => { try { v.secretDrop(entry); } catch { } };
    let r; try { r = await fenced(`${d.u}/api/peer-link/pair`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ v: PL.V, nonce: d.n, proof, name: myName }), allowPrivate: privateMode() }); } catch (e) { r = { ok: false, code: 'refused', error: e && e.message, sent: false }; }
    if (!r || !r.ok) {
      drop();
      if (r && r.code === 'lost') return refused('outcome_unknown', 'The other VibeSpace did not answer after the request left: whether the link was made is unknown. Nothing was kept here. The code works once — ask its owner for a NEW code to try again.', { reason: 'lost' });
      let j = null; try { j = r && r.body ? JSON.parse(r.body) : null; } catch { j = null; }
      if (r && (r.status === 404 || r.status === 401) && !(j && j.code)) return refused('too_old', PL.wordsOf('too_old').key);
      const said = saidCode(j && j.code, null);
      if (said) return refused(said, PL.wordsOf(said).key);
      if (isObj(j) && typeof j.code === 'string') return refused('pair_refused', peerRefusalText(j.code));   // a code this release does not know: its cleaned word only
      const fw = await fenceWords(r, d.u);   // r12480 / r12579 F6: the setting is the act that cures it — or no setting does (https only)
      if (fw === 'private_off') return refused('private_off', `${OFF_WORDS(d.m || d.host)}: nothing was linked`, { name: d.m || d.host });
      if (fw === 'http-public') return refused('http-public', `${HTTPS_WORDS(d.m || d.host)}: nothing was linked`, { name: d.m || d.host });
      if (fw === 'loopback_or_link') return refused('loopback_or_link', `${NEVER_WORDS(d.m || d.host)}: nothing was linked`, { name: d.m || d.host });
      return refused((r && r.code) || 'pair_refused', `${d.host} could not be reached (${(r && r.error) || 'no answer'}) — nothing was linked`);   // the fence's own code and words
    }
    let j = null; try { j = JSON.parse(r.body); } catch { j = null; }
    // r7306 (3): a 2xx this side cannot read may carry a row the other side made: the outcome is unknown, and the code is spent
    if (!isObj(j)) { drop(); return refused('outcome_unknown', `${r.cut ? 'The other VibeSpace\'s answer passed its bound and was cut' : 'The other VibeSpace\'s answer could not be read'}: whether the link was made is unknown. Nothing was kept here. The code works once — ask its owner for a NEW code to try again.`, { reason: 'unread' }); }
    // 主开发 r9071 (3): the pair line read by its ONE reader (src/peer-link.js readPairLine — beside the route's maker pairLine)
    const pl = PL.readPairLine(j);
    if (pl.v !== PL.V || !GM.PEER_LINK_RE.test(pl.link) || rows.has(pl.link)) { drop(); return refused('v_unknown', PL.wordsOf('v_unknown').key); }
    const row = { id: pl.link, name: str(pl.name, PL.NAME_MAX) || d.m, address: d.u, asks: pl.asks, verbs: pl.verbs, forms: pl.forms, limits: pl.limits, addedAt: now(), entry, last: null };
    rows.set(row.id, row); sync.set(row.id, pub(row));
    const landed = await land();
    return landed ? { ok: true, link: pub(row) } : { ok: false, code: 'not_written', link: pub(row), error: 'kept, but not yet on disk: VibeSpace writes it again by itself' };
  }

  /** «Remove»: this side's copy and its vault entry go; the other side's row stays until its owner ends it */
  async function remove(id) {
    if (!hold.writable('a removal')) return refused('peer_links_unread', unread() || 'nothing was written');
    const r = rows.get(String(id));
    if (!r) return refused('no_such_link', 'no linked VibeSpace by that id');
    rows.delete(r.id); sync.delete(r.id);
    const landed = await land();
    // r7199 (f): the entry goes once the file no longer names the row; a write still owed keeps it (the disk may still name it) — the sweep
    // drops it after that write lands. Either way it IS removed here, and the answer says so
    if (landed) { const v = V(); if (v) { try { v.secretDrop(r.entry); } catch { } } }
    return { ok: true, removed: r.id, written: landed, note: landed ? `${r.name} keeps its row until its owner ends it` : `removed here; its file is written again by itself — ${r.name} keeps its row until its owner ends it` };
  }

  /** row B-98ea unit 2d C5: the stored line states the picture — its verb and the form this side asks (the viewport); unit 2e (主开发
   *  r10255 line 1): a picture of ONE PART (a ref word) is asked only of a side that states «ref» too — an older side is never asked it */
  const formOf = (argv) => (Array.isArray(argv) && argv.slice(1).some((w) => PV.PART_REF.test(String(w))) ? 'ref' : 'viewport');   // r10646: by the word's own shape (one source), never the count of words
  // r10717 (1): THE ASKER's OWN SNAPSHOT — the sequence the other side handed with this conversation's last tree of that profile (kept
  // in memory only, bounded); a picture of one part carries it, so a ref names the part THIS asker's snapshot gave (a newer snapshot
  // there — the holder's, another asker's — is refused stale by name). A snapshot answered with none, refused or lost forgets it
  const snaps = new Map(), SNAPS_MAX = 512;
  const snapKey = (r, conversation, profile) => `${r.id}\n${str(conversation && conversation.key, 200)}\n${String(profile || '')}`;
  // an ask whose reply is a TREE by the verb table's own reply rule (one source; no verb named in this file's words)
  const treeAsk = (what, argv) => { if (what !== 'browser.run' || !Array.isArray(argv)) return false; const pv = PV.peerVerdict(argv); const n = pv && pv.ok ? (pv.sub ? `${pv.verb} ${pv.sub}` : String(pv.verb || '')) : ''; return Object.prototype.hasOwnProperty.call(PV.REPLY_RULES, n) && PV.REPLY_RULES[n] === 'tree'; };
  const keepSnap = (key, seq) => { snaps.delete(key); if (typeof seq !== 'string' || !/^[1-9][0-9]{0,14}$/.test(seq)) return; snaps.set(key, seq); if (snaps.size > SNAPS_MAX) snaps.delete(snaps.keys().next().value); };
  const statesPicture = (r, argv = null) => r.verbs.includes('screenshot') && (Array.isArray(r.forms) ? r.forms : []).includes('viewport') && (formOf(argv) !== 'ref' || r.forms.includes('ref'));
  const statusReadAt = new Map();   // link id → the instant this side last read its status (memory only: a restart may read once more)
  /** 主开发 r9077 (2) / r9191 (9): A STATUS RE-READ IS AN ASK's STEP, NEVER A TIMER's — only inside an agent's own picture ask whose verb or
   *  form the stored line lacks, at most once a link in ten minutes; the line read by readStatusLine (its one caller) and kept with the row
   *  (asks, verbs, forms, limits as the other side states them now), written by the row's own writer. → true when the row was read again */
  async function rereadStatus(r, bearer, conversation) {
    if (now() - (statusReadAt.get(r.id) || 0) < STATUS_REREAD_MS) return false;
    statusReadAt.set(r.id, now());
    const body = JSON.stringify({ v: PL.V, ask: 'status', conversation: { key: str(conversation && conversation.key, 200), name: str(conversation && conversation.name, 80) } });
    let a = null; try { a = await fenced(`${r.address}/api/peer-link/ask`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${bearer}` }, body, bounds: 'reply', allowPrivate: privateMode() }); } catch { a = null; }
    let j = null; try { j = a && a.ok && a.body ? JSON.parse(a.body) : null; } catch { j = null; }
    if (!isObj(j) || j.ok !== true || rows.get(r.id) !== r) return false;
    const st = PL.readStatusLine(j);
    r.asks = st.asks; r.verbs = st.verbs; r.forms = st.forms; r.limits = st.limits;
    sync.set(r.id, pub(r)); land();
    return true;
  }
  /** ONE ASK of the linked VibeSpace (judged here first; nothing is sent on a local refusal). Its answer goes to an agent: a refusal's
   *  words name the other side by ITS name, so the whole sentence passes the belt here */
  async function ask(id, what, opts = {}) {
    const a = await askOnce(id, what, opts);
    return a && a.ok === false ? { ...a, error: toAgentText(String(a.error || ''), { kind: 'line' }) } : a;
  }
  async function askOnce(id, what, { conversation, profile = null, argv = null } = {}) {
    const r = rows.get(String(id));
    if (!r) return refused('no_such_link', 'no linked VibeSpace by that handle');
    if (conversation && conversation.waits) return refused('fork_pending', `${r.name} was not asked: this conversation is a copy, and while this copy's own conversation is not known it asks no linked VibeSpace`);
    if (!PL.ASKS.includes(what) || !r.asks.includes(what)) return refused('peer_ask_unstated', `${r.name} did not state that it answers «${what}»: nothing was asked`);
    if (what === 'browser.run') {
      const pv = PV.peerVerdict(argv);
      if (!pv || !pv.ok) return refused('peer_verb_refused', (pv && (pv.error || pv.why)) || 'that command is not one a linked VibeSpace runs');
      const verb = String(pv.verb || '');   // the verb is the command's first word (commit 1's table: no flag before it)
      if (!r.verbs.includes(verb) && verb !== 'screenshot') return refused('peer_verb_refused', `${r.name} did not state that it runs «${verb}»: nothing was asked`);   // a picture: its line may be re-read below (C5)
    }
    const v = V();
    if (!v) return lockedRefusal();
    let g; try { g = v.secretGet(r.entry); } catch (e) { g = { ok: false, code: e && e.message }; }
    if (!g || !g.ok) return isLocked(g) ? lockedRefusal() : refused('no_link_secret', 'this side\'s link secret cannot be read: Remove the link and add it again');
    if (!g.value) return refused('no_link_secret', 'this side\'s link secret is gone: Remove the link and add it again');
    const bearer = Buffer.from(g.value).toString('utf8'); try { g.value.fill(0); } catch { }
    const pictured = what === 'browser.run' && Array.isArray(argv) && argv[0] === 'screenshot';   // row B-98ea unit 2d C4b: its own bound set, its bytes
    // row B-98ea unit 2d C5 (主开发 r9077 (2), r9191 (9)): a picture is asked only of a side whose line states the verb AND its form; a line
    // that lacks them is read again HERE, inside this agent's own ask (at most once a link in ten minutes) — never from the links list or a clock
    if (pictured && !statesPicture(r, argv)) { await rereadStatus(r, bearer, conversation); if (!statesPicture(r, argv)) return refused('peer_verb_refused', formOf(argv) === 'ref' ? `${r.name} did not state that it takes a picture of one part (an older VibeSpace): nothing was asked — ask for the whole view («screenshot <file.png>»)` : `${r.name} did not state that it takes a picture of its viewport: nothing was asked`); }
    const sk = snapKey(r, conversation, profile), seqOut = pictured && formOf(argv) === 'ref' ? snaps.get(sk) : null;   // r10717 (1)
    const body = JSON.stringify({ v: PL.V, ask: what, conversation: { key: str(conversation && conversation.key, 200), name: str(conversation && conversation.name, 80), ...(conversation && Array.isArray(conversation.from) && conversation.from.length && (Array.isArray(r.forms) ? r.forms : []).includes('from') ? { from: conversation.from.slice(0, 8).map((x) => str(x, 200)) } : {}) }, ...(profile ? { profile } : {}), ...(argv ? { argv } : {}), ...(seqOut ? { snap: seqOut } : {}), ...(what === 'browser.run' ? { read: heardBy(r, str(conversation && conversation.key, 200)) } : {}) });   // r20201: what it read, said also where that is nothing
    let a; try { a = await fenced(`${r.address}/api/peer-link/ask`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${bearer}` }, body, ...(pictured ? { bounds: 'picture', as: 'bytes' } : { bounds: what === 'browser.run' ? 'command' : 'reply' }), allowPrivate: privateMode() }); } catch (e) { a = { ok: false, code: 'refused', sent: false, error: e && e.message }; }
    // row B-98ea unit 2d C4b: A PICTURE's ANSWER — its bytes and one header, judged before anything reaches the agent; a refusal is JSON text
    if (pictured && a && a.ok && Buffer.isBuffer(a.body)) { const pa = pictureAnswer(a); if (rows.get(r.id) === r) { r.last = { at: now(), outcome: pa.ok ? 'answered' : pa.code }; sync.set(r.id, pub(r)); } return pa.ok ? { ok: true, code: 0, out: null, picture: pa.picture, width: pa.width, height: pa.height, at: pa.at } : refused(pa.code, pa.error); }
    if (pictured && a && Buffer.isBuffer(a.body)) a = { ...a, body: a.body.toString('utf-8') };
    let j = null; try { j = a && a.body ? JSON.parse(a.body) : null; } catch { j = null; }
    // the row's state: answered, the other side's refusal by a code the closed table knows, or this side's fence code
    // row B-98ea unit 3 R7: the forms the other side states with THIS answer replace the stored ones (its next ask after it gained one)
    if (isObj(j) && Array.isArray(j.forms)) { const fs2 = PL.lineList(j.forms); if (fs2.join() !== (Array.isArray(r.forms) ? r.forms : []).join() && rows.get(r.id) === r) { r.forms = fs2; sync.set(r.id, pub(r)); land(); } }   // the row's own writer, as the status re-read does
    const unreadable = !!(a && a.ok && !isObj(j));   // r7199 (c): a 2xx this side could not read (cut at its bound, or not JSON) — it ran there, or not
    const fw = !(a && a.ok) && !isObj(j) ? await fenceWords(a, r.address) : null;   // 主开发 r12480 / r12579 F6: what is true of a refused dial
    // r12579 F3: written only while the row still stands (a Remove that landed in the awaits above never puts it back), as the forms line
    if (rows.get(r.id) === r) { r.last = { at: now(), outcome: a && a.ok && isObj(j) && j.ok === true ? 'answered' : unreadable ? 'lost' : fw || saidCode(isObj(j) ? j.code : null, null) || (a && a.code) || 'refused' }; sync.set(r.id, pub(r)); }
    if (treeAsk(what, argv)) keepSnap(sk, a && a.ok && isObj(j) && j.ok === true ? j.snap : null);   // r10717 (1): this asker's own snapshot
    if (a && a.code === 'lost') return refused('outcome_unknown', LOST_WORDS);
    if (unreadable) return refused('outcome_unknown', a.cut ? 'its answer passed the bound and was cut: the command may or may not have run there — look before you repeat it' : 'its answer could not be read: the command may or may not have run there — look before you repeat it');
    if (fw === 'private_off') return refused('private_off', `${OFF_WORDS(r.name)}: nothing ran there`);
    if (fw === 'http-public') return refused('http-public', `${HTTPS_WORDS(r.name)}: nothing ran there`);
    if (fw === 'loopback_or_link') return refused('loopback_or_link', `${NEVER_WORDS(r.name)}: nothing ran there`);
    if (!a || (!a.ok && !isObj(j))) return refused((a && a.code) || 'unreachable', (a && a.sent === false) ? `${r.name} could not be reached (${(a && a.error) || 'no answer'}) — nothing ran there` : LOST_WORDS);
    // row B-98ea unit 2c: the owner's hand-back, told once; r20201: and the ones before it that waited with it, in their order (an older side names none: told as it comes)
    const back = isObj(j) && isObj(j.handedBack) ? j.handedBack : null, told = [];
    for (const n of back ? [...(Array.isArray(back.earlier) ? back.earlier : []).filter(isObj).slice(-PL.READ_MAX), back] : []) {
      const named = typeof n.id === 'string' && PL.NOTE_ID_RE.test(n.id), reached = named ? saysIt(r, str(conversation && conversation.key, 200), n.id) : null;
      if (!named || reached) told.push({ line: handedBackLine({ ...n, now: back.now }, r.name), reached });
    }
    const lead = told.map((x) => (x.line ? x.line + '\n' : '')).join(''), named = told.filter((x) => x.reached), out = (x) => (named.length ? { ...x, [DELIVERED]: (ok) => { for (const n of named) n.reached(ok); } } : x);
    if (!isObj(j) || j.ok !== true) { const c = saidCode(j && j.code, 'refused'); return out(refused(c, lead + peerRefusalText(isObj(j) && typeof j.code === 'string' ? j.code : 'refused', { aName: r.name, since: isObj(j) ? j.since : null, at: isObj(j) ? j.at : null }))); }
    // 主开发 r9071: the run line's exit is `exit` (the owning door writes it, src/server/browser-peer-door.js) — `code` was read and never written
    const { exit: runExit } = j;   // the run line's exit status, as the owning door writes it
    return out({ ok: true, code: Number.isInteger(runExit) ? runExit : 0, out: what === 'browser.run' ? lead + peerRunText(j.out) : null, profiles: what === 'browser.profiles' && Array.isArray(j.profiles) ? j.profiles.filter((p) => isObj(p) && PL.PROFILE_ID_RE.test(String(p.id || ''))).slice(0, 64).map((p) => ({ handle: `peer:${r.id}/${p.id}`, line: peerProfileLine({ label: str(p.label, 80), aName: r.name, handle: `peer:${r.id}/${p.id}` }) })) : null, cut: j.cut === true });
  }

  return {
    decode, pair, remove, ask, handleOf,
    /** `vibespace-browser profiles`: every link that stated `browser.profiles`, asked once each (the reply bound, side by side) — POINTER
     *  rows (the belted lines), or that link's refusal by its belted name */
    linkedProfiles: (conversation) => Promise.all([...rows.values()].filter((r) => r.asks.includes('browser.profiles')).map(async (r) => {
      const a = await ask(r.id, 'browser.profiles', { conversation });
      const name = toAgentText(r.name, { kind: 'line' });
      return a.ok ? { link: r.id, name, rows: a.profiles || [] } : { link: r.id, name, code: a.code, error: a.error };
    })),
    list: () => ({ links: [...rows.values()].map(pub), ...(unread() ? { unread: unread() } : {}) }),   // r7306 (4): a read writes nothing
    get: (id) => { const r = rows.get(String(id)); return r ? pub(r) : null; },
    health: () => ({ readable: !unread(), rows: rows.size, unreadable: kept.length }),
    sync, file: FILE,
  };
}

module.exports = { STATUS_REREAD_MS, pictureAnswer, create, handleOf, askerRefusal, peerRunText, peerProfileLine, peerRefusalText, handedBackLine, HANDED_BACK_WORDS, DELIVERED, toldBy, HANDLE_RE, FILE_NAME, ENTRY_PREFIX, OUT_MAX, LOST_WORDS };
