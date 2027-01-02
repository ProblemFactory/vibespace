'use strict';
/**
 * THE LINK BETWEEN TWO VIBESPACES — its PURE verdicts (row B-98ea unit 1, commit 1 — lane lg-vault-file, 主开发 r6912 / r6919; the memo
 * int359/board/cross-instance-profiles/memo-1.md «theForm», «oneCommandEndToEnd», «theLaws»).
 *
 *   · THE CODE (made by the owner of the profile's side, A): `vsil_` + base64url of {v:1, u: A's address, n: a 32-hex nonce,
 *     e: its expiry, m: A's name} — 10 minutes, single use, only the nonce's hash kept, at most 8 pending. The person of the other
 *     side (B) pastes it: the paste only DECODES; the press «Add» is what asks A.
 *   · THE PAIR (A's verdict on B's ask, BEFORE its one write): {v:1, nonce, proof: sha256(the link secret), name}. A keeps the proof
 *     (a hash) and nothing that opens anything; the row it writes is `pl-<8 hex>`.
 *   · THE ASK (A's verdict on one command): {v:1, ask, conversation:{key, name}, profile, argv}; the argv through the peer verb
 *     table (src/browser-peer-verbs.js), judged again here whatever B judged.
 *   · CODE_WORDS: the closed table of codes B speaks from (an unknown code: «refused by the linked VibeSpace (code …)»).
 *
 * A LINK ADMITS NOTHING BY ITSELF: no verdict here reads a grant — the grant is judged on A by src/grant-model.js `admits` (its peer
 * rules) at every ask. DARK in this commit: nothing mounts, nothing calls these. PURE: imports only PURE modules; the hash and the
 * randomness are handed in (`hash(text) → 64 hex`, the nonce and the link id), so the page and both hubs read one module.
 */
const GM = require('./grant-model.js');
const PV = require('./browser-peer-verbs.js');

const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs): a page words each key with t() — zh + ja in src/lib/i18n-*.js
const V = 1;
const CODE_PREFIX = 'vsil_';
const LINK_SECRET_PREFIX = 'vslk_';   // B's link secret (32 bytes, base64url): the prefix the doors' and the agent CLIs' withhold lists name
const CODE_RE = /^vsil_[A-Za-z0-9_-]{16,1400}$/;
const LINK_SECRET_RE = /^vslk_[A-Za-z0-9_-]{43}$/;
const CODE_TTL_MS = 10 * 60 * 1000;
const PENDING_MAX = 8;
const NAME_MAX = 64;
const URL_MAX = 200;
const NONCE_RE = /^[0-9a-f]{32}$/;
const PROOF_RE = /^[0-9a-f]{64}$/;
const PROFILE_ID_RE = /^bp-[0-9a-f]{8}$/;   // src/browser-profiles.js PROFILE_ID_RE, word for word (pinned by scripts/test-peer-link.mjs)
const CONVERSATION_NAME_MAX = 80;
const ASKS = Object.freeze(['status', 'browser.profiles', 'browser.run']);

const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
/** base64url of UTF-8 text, both ways (TextEncoder / btoa are globals of node and of every page: no import) */
function b64urlOf(text) {
  const bytes = new TextEncoder().encode(String(text));
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function textOfB64url(s) {
  const b64 = String(s).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
/** A's address as a code carries it: http(s), a host, no user part, at most 200 characters → the address | null. */
function addressOf(u) {
  const s = String(u == null ? '' : u);
  if (!s || s.length > URL_MAX) return null;
  let x; try { x = new URL(s); } catch { return null; }
  if ((x.protocol !== 'https:' && x.protocol !== 'http:') || !x.hostname || x.username || x.password) return null;
  return x.origin;
}

/** THE MINT (A): → `{ok:true, code, keep:{nonceHash, e}}` | `{ok:false, code}` — `no_address` (A has no address others can reach),
 *  `bad_name`, `bad_nonce`. Only the nonce's hash is kept. */
function mintCode({ u, m, now, nonce, hash } = {}) {
  if (!Number.isFinite(Number(now))) return { ok: false, code: 'bad_time' };   // r6970 (c): no clock, no code (a missing time never expires)
  const addr = addressOf(u);
  if (!addr) return { ok: false, code: 'no_address' };
  const name = clean(m, NAME_MAX);
  if (!name) return { ok: false, code: 'bad_name' };
  if (!NONCE_RE.test(String(nonce || '')) || typeof hash !== 'function') return { ok: false, code: 'bad_nonce' };
  const e = Number(now) + CODE_TTL_MS;
  return { ok: true, code: CODE_PREFIX + b64urlOf(JSON.stringify({ v: V, u: addr, n: nonce, e, m: name })), keep: { nonceHash: String(hash(nonce)), e } };
}
/** A NEW MINT's room (A): at most PENDING_MAX codes live (unspent, unexpired) → `{ok:true, live}` | `{ok:false, code:'too_many_codes'}`. */
function pendingVerdict(pending, now) {
  if (!Number.isFinite(Number(now))) return { ok: false, code: 'bad_time', live: [] };   // r6970 (c)
  const live = (Array.isArray(pending) ? pending : []).filter((p) => p && !p.spent && Number(p.e) > Number(now));
  return live.length >= PENDING_MAX ? { ok: false, code: 'too_many_codes', live } : { ok: true, live };
}
/** THE PASTE (B) — it only DECODES: → `{ok:true, v, u, host, n, e, m}` | `{ok:false, code}` (`not_a_code`, `v_unknown`, `expired`,
 *  `bad_address`). Nothing is fetched because a text arrived. */
function decodeCode(s, { now } = {}) {
  if (!Number.isFinite(Number(now))) return { ok: false, code: 'bad_time' };   // r6970 (c): a missing or not-finite time refuses (it never meant «not expired»)
  const t = String(s == null ? '' : s).trim();
  if (!CODE_RE.test(t)) return { ok: false, code: 'not_a_code' };
  let o; try { o = JSON.parse(textOfB64url(t.slice(CODE_PREFIX.length))); } catch { return { ok: false, code: 'not_a_code' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, code: 'not_a_code' };
  if (o.v !== V) return { ok: false, code: 'v_unknown' };
  const addr = addressOf(o.u);
  if (!addr) return { ok: false, code: 'bad_address' };
  const name = clean(o.m, NAME_MAX);
  if (!NONCE_RE.test(String(o.n || '')) || !Number.isFinite(Number(o.e)) || !name) return { ok: false, code: 'not_a_code' };
  if (Number(o.e) <= Number(now)) return { ok: false, code: 'expired' };
  return { ok: true, v: V, u: addr, host: new URL(addr).host, n: String(o.n), e: Number(o.e), m: name };
}
/**
 * THE PAIR (A), BEFORE ITS ONE WRITE: B's {v, nonce, proof, name} against the pending codes. PURE — `pending` is never changed here;
 * a refusal carries no row to write. → `{ok:true, write:{id, proof, name, from, at}, spend: nonceHash}` | `{ok:false, code}`:
 * `v_unknown`, `bad_request`, `code_unknown`, `code_used`, `code_expired`, `bad_proof`, `bad_name`, `bad_link_id`.
 */
function pairVerdict({ body, pending, now, hash, linkId, from = null } = {}) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  if (!b) return { ok: false, code: 'bad_request' };
  if (!Number.isFinite(Number(now))) return { ok: false, code: 'bad_time' };   // r6970 (c)
  if (b.v !== V) return { ok: false, code: 'v_unknown' };
  if (!NONCE_RE.test(String(b.nonce || '')) || typeof hash !== 'function') return { ok: false, code: 'bad_request' };
  const nh = String(hash(String(b.nonce)));
  const p = (Array.isArray(pending) ? pending : []).find((x) => x && x.nonceHash === nh);
  if (!p) return { ok: false, code: 'code_unknown' };
  if (p.spent) return { ok: false, code: 'code_used' };
  if (!(Number(p.e) > Number(now))) return { ok: false, code: 'code_expired' };
  if (!PROOF_RE.test(String(b.proof || ''))) return { ok: false, code: 'bad_proof' };
  const name = clean(b.name, NAME_MAX);
  if (!name) return { ok: false, code: 'bad_name' };
  if (!GM.PEER_LINK_RE.test(String(linkId || ''))) return { ok: false, code: 'bad_link_id' };
  return { ok: true, write: { id: String(linkId), proof: String(b.proof), name, from: from == null ? null : clean(from, 120) || null, at: Number(now) }, spend: nh };
}
/**
 * THE ASK (A): one command of a linked conversation, after the link was found by the secret's hash (never by anything in the body).
 * `offered` = the asks this side states. → `{ok:true, ask, conversation:{key, name}, profile?, argv?}` | `{ok:false, code, why?}`:
 * `bad_request`, `v_unknown`, `ask_unknown`, `peer_verb_refused` (with the verb table's why).
 */
const NOTE_ID_RE = /^[0-9a-f]{16}$/, READ_MAX = 8;   // r20201: a hand-back note's name (src/server/peer-link-engine.js noteId), and how many one ask says it read
const SNAP_SEQ_RE = /^[1-9][0-9]{0,14}$/;   // r10717 (1): a snapshot's sequence as the door hands it (a string of digits)
function askVerdict({ body, offered = ASKS } = {}) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  if (!b) return { ok: false, code: 'bad_request' };
  if (b.v !== V) return { ok: false, code: 'v_unknown' };
  if (!(Array.isArray(offered) ? offered : ASKS).includes(b.ask) || !ASKS.includes(b.ask)) return { ok: false, code: 'ask_unknown' };
  const c = b.conversation && typeof b.conversation === 'object' ? b.conversation : null;
  const key = c ? String(c.key || '') : '';
  if (!GM.CONVERSATION_KEY_RE.test(key)) return { ok: false, code: 'bad_request', why: 'the asking conversation has no key' };
  // row B-98ea unit 3: «from» — the key this conversation had before its CLI replaced it (a lasting key of the same shape, never this key,
  // never a «webui:» one); any other value is no «from» (dropped, never a refusal: the ask itself stands)
  // unit 3 (主开发 r11207 / r11280): «from» is the LIST of earlier ids, newest first (a single id read as a list of one); each a lasting key of
  // the same shape, never this key, never repeated; at most FROM_MAX kept (the newest). Any other entry is dropped, never a refusal. It is
  // what ‹B› REPORTS, for the owner's eyes only (the asked list): no verdict reads it (r11280 H1, H2)
  const fromList = c ? (Array.isArray(c.from) ? c.from : typeof c.from === 'string' ? [c.from] : []) : [];
  const from = [...new Set(fromList.filter((k) => typeof k === 'string' && k !== key && !k.startsWith('webui:') && GM.CONVERSATION_KEY_RE.test(k)))].slice(0, FROM_MAX);
  const conversation = { key, name: clean(c.name, CONVERSATION_NAME_MAX) || null, ...(from.length ? { from } : {}) };
  if (b.ask === 'status' || b.ask === 'browser.profiles') return { ok: true, ask: b.ask, conversation };
  if (!PROFILE_ID_RE.test(String(b.profile || ''))) return { ok: false, code: 'bad_request', why: 'no profile id' };
  const v = PV.peerVerdict(b.argv);
  if (!v.ok) return { ok: false, code: 'peer_verb_refused', why: v.why };
  // r10717 (1): THE ASKER's OWN SNAPSHOT — the slot's sequence the door handed with that asker's last tree, carried by a picture of one
  // part (the door compares it); any other shape is no sequence, and a part asked with none is refused stale by name there
  const snap = typeof b.snap === 'string' && SNAP_SEQ_RE.test(b.snap) ? b.snap : null;
  // 主开发 r20201: «read» — the names of the hand-back notes that reached this conversation's agent; a side that says it at all (an empty list
  // too) says what it read, and an older one says nothing: there it is not known. Any other entry is dropped, never a refusal
  const read = Array.isArray(b.read) ? b.read.filter((x) => typeof x === 'string' && NOTE_ID_RE.test(x)).slice(0, READ_MAX) : null;
  return { ok: true, ask: b.ask, conversation, profile: String(b.profile), argv: b.argv.slice(), ...(snap ? { snap } : {}), ...(read ? { read } : {}) };
}

/** 主开发 r9071 (3): THE LINES BOTH SIDES READ — ONE PURE MAKER for each line the owning side writes and the asking side reads, its
 *  reader BESIDE it, both over ONE field list: a field added on one side alone is red (scripts/test-peer-link.mjs ④c). The route
 *  (src/routes/peer-link.js) answers the pair and the status asks by the makers; the client (src/server/browser-peer-client.js) reads
 *  them by the readers. Before this, the pair line stated no verbs while the client kept the verbs of the pair line and refused every
 *  run whose verb was not stated: between two real VibeSpaces no linked command ran (found by a plan check, not a suite). */
const LINE_FIELDS = Object.freeze({
  pair: Object.freeze(['ok', 'v', 'link', 'name', 'asks', 'verbs', 'forms', 'limits']),
  status: Object.freeze(['ok', 'v', 'asks', 'verbs', 'forms', 'limits']),
});
/** row B-98ea unit 2d C5 (主开发 r9191 (9)): THE FORMS of a picture this side takes, stated on BOTH lines with the verbs (unit 2e adds
 *  «ref»); an older owning side states none and is never asked a picture. Kept through lineList (one bound, the reload alike) */
const PICTURE_FORMS = Object.freeze(['viewport', 'ref']);   // unit 2e (主开发 r10255): one part by its ref, stated beside the viewport
/** row B-98ea unit 3 (主开发 r11081): THE ASKER's FORMS this side reads, stated on both lines beside the picture's — «from»: an ask may say the
 *  key its conversation had before its CLI replaced it at a resume that copied it (never a fork's parent), so this side's list marks that
 *  key's entry dead. An asking side sends it only to a side that states it (an older owning side states none and is never sent it). */
const ASKER_FORMS = Object.freeze(['from']);
const STATED_FORMS = Object.freeze([...PICTURE_FORMS, ...ASKER_FORMS]);
/** row B-98ea unit 3: at most this many earlier ids of one asking conversation are kept («from», newest first) — drawn for the owner, read by no verdict */
const FROM_MAX = 8;
/** 主开发 r9098 (2), (3): ONE BOUND for a stated list (asks, verbs) — the reader at the pair and the client's store at its reload keep
 *  the same (a list kept at the pair is never cut at the next load); the limits are their NAMED NUMBERS only (a safe whole number
 *  ≥ 0 each; any other key or value is not kept), at the maker, the reader and the reload alike */
const LINE_LIST_MAX = 40, LINE_WORD_MAX = 32;
const LIMIT_NAMES = Object.freeze(['commandMs', 'asksPerMinute', 'leasesPerLink', 'idleCloseMs', 'outBytes']);
const lineList = (x) => (Array.isArray(x) ? x : []).filter((w) => typeof w === 'string' && w.length > 0 && w.length <= LINE_WORD_MAX).slice(0, LINE_LIST_MAX);
function lineLimits(x) {
  const o = x && typeof x === 'object' && !Array.isArray(x) ? x : {}, out = {};
  for (const n of LIMIT_NAMES) if (Number.isSafeInteger(o[n]) && o[n] >= 0) out[n] = o[n];
  return out;
}
/** the owning side's answer to a pair (its link made) */
function pairLine({ link, name, limits = {} } = {}) {
  return { ok: true, v: V, link: String(link || ''), name: clean(name, NAME_MAX), asks: [...ASKS], verbs: PV.offeredVerbs(), forms: [...STATED_FORMS], limits: lineLimits(limits) };
}
/** the owning side's answer to a status ask */
function statusLine({ limits = {} } = {}) {
  return { ok: true, v: V, asks: [...ASKS], verbs: PV.offeredVerbs(), forms: [...STATED_FORMS], limits: lineLimits(limits) };
}
/** the asking side's read of a pair line → exactly LINE_FIELDS.pair, each judged (an unknown ask dropped, a verb a bounded word) */
function readPairLine(j) {
  const o = j && typeof j === 'object' && !Array.isArray(j) ? j : {};
  return { ok: o.ok === true, v: o.v, link: String(o.link || ''), name: clean(o.name, NAME_MAX), asks: lineList(o.asks).filter((a) => ASKS.includes(a)), verbs: lineList(o.verbs), forms: lineList(o.forms), limits: lineLimits(o.limits) };
}
/** the asking side's read of a status line → exactly LINE_FIELDS.status */
function readStatusLine(j) {
  const o = j && typeof j === 'object' && !Array.isArray(j) ? j : {};
  return { ok: o.ok === true, v: o.v, asks: lineList(o.asks).filter((a) => ASKS.includes(a)), verbs: lineList(o.verbs), forms: lineList(o.forms), limits: lineLimits(o.limits) };
}

/** row B-98ea unit 2d C4a (主开发 r9191 (10)): A PICTURE's ANSWER is its PNG as the body and ONE ASCII header — its small line (its size,
 *  the lease, this side's clock), base64url of its JSON: never a person's words (r9077 (1): a waiting hand-back note rides the holder's
 *  next answer WITH words). The maker writes exactly PICTURE_LINE_FIELDS; the reader (the asking side) reads exactly them, bounded */
const PICTURE_HEADER = 'x-vibespace-picture';
const PICTURE_LINE_FIELDS = Object.freeze(['v', 'width', 'height', 'lease', 'at']);
const PICTURE_HEADER_MAX = 512;
const wholeOf = (x) => (Number.isSafeInteger(x) && x >= 0 ? x : 0);
function pictureHeader({ width, height, lease, at } = {}) {
  return b64urlOf(JSON.stringify({ v: V, width: wholeOf(width), height: wholeOf(height), lease: lease === 'new' ? 'new' : 'kept', at: wholeOf(at) }));
}
/** → exactly PICTURE_LINE_FIELDS | null (absent, past its bound, not base64url JSON of an object) */
function readPictureHeader(h) {
  const s = typeof h === 'string' ? h : '';
  if (!s || s.length > PICTURE_HEADER_MAX || !/^[A-Za-z0-9_-]+$/.test(s)) return null;
  let o = null; try { o = JSON.parse(textOfB64url(s)); } catch { return null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  return { v: o.v, width: wholeOf(o.width), height: wholeOf(o.height), lease: o.lease === 'new' ? 'new' : 'kept', at: wholeOf(o.at) };
}

/** THE CODES the asking side (B) speaks from — its OWN words, never the other side's text (an English key each, worded by t()). */
const CODE_WORDS = Object.freeze({
  link_ended: i18nKey('That linked VibeSpace ended the link'),
  not_granted: i18nKey('That linked VibeSpace does not let this conversation use that profile'),
  open_instance: i18nKey('That linked VibeSpace runs with no sign-in, so it refuses every ask'),
  peer_verb_refused: i18nKey('That command is not offered through a linked VibeSpace'),
  vault_locked: i18nKey('The vault here is locked — unlock it, then ask again'),
  browser_paused: i18nKey('The owner of that profile is driving it now'),
  // row B-98ea unit 2c (r8718 line 3): a command in flight when the owner took over — it may or may not have taken effect
  browser_interrupted: i18nKey('The owner of that VibeSpace took over while this command ran — it may or may not have taken effect. Read the page before repeating it; if it answers that the owner is driving, the owner still drives'),
  browser_restarting: i18nKey('That browser is restarting — ask again in a moment'),
  profile_changed: i18nKey('That profile changed — read its page again before acting'),
  scope_unavailable: i18nKey('That profile cannot be used from a linked VibeSpace'),
  busy: i18nKey('The previous command of this conversation is still running there'),
  peer_rate: i18nKey('Too many asks to that linked VibeSpace this minute — wait, then ask again'),
  grant_ended: i18nKey('The use of that profile ended during the command — nothing came back'),
  tree_unreadable: i18nKey('That page\'s tree could not be read safely there — nothing of it was sent'),   // row B-98ea unit (3): the owning side's peerReply refused a reply of a shape it does not know
  tree_too_large: i18nKey('That page\'s tree is larger than a linked VibeSpace sends at once — ask «read» or «get text» for its text'),   // row B-98ea unit (3) (主开发 r8474 (b) / r8543): past the on-loop figure
  // row B-98ea unit 2d (r9191 (6)): a picture refused — one at a time hub-wide, past its size, or its cover not proven for the capture
  picture_busy: i18nKey('That linked VibeSpace is taking another picture — ask again in a moment'),
  picture_too_large: i18nKey('That page\'s picture is larger than a linked VibeSpace sends at once'),
  picture_unreadable: i18nKey('A picture of that page could not be taken safely there — nothing of it was sent'),
  // unit 2e (主开发 r10255 / r10301 (2) / r10432): ONE PART refused by its own name, each with what to ask instead
  picture_part_unconfirmed: i18nKey('That part could not be confirmed as the one the snapshot named (it has no name, it is of the generic role, or it reads now as another part) — nothing was sent. Take «snapshot -i» again and name a part that has a name, or ask for the whole view («screenshot <file.png>»)'),
  picture_part_not_found: i18nKey('That part was not found on the page — nothing was sent. A date, time, month, week, date-and-time or colour field is never found by its ref; ask for the whole view («screenshot <file.png>»)'),
  picture_part_field: i18nKey('That part is a field, or lies inside one — a picture never shows what a field holds, so nothing was sent. Ask for the whole view («screenshot <file.png>»), or for a part that holds the field'),
  picture_part_outside: i18nKey('That part is outside the page\'s window — nothing was sent. Scroll it into view («scrollintoview @eN»), then ask again'),
  picture_part_stale: i18nKey('The snapshot that named that part is no longer the newest there (the page changed, or another snapshot was taken since), or none was taken there — nothing was sent. Take «snapshot -i» again, then ask'),   // r10717 (1): a newer snapshot there is stale too
  picture_part_zoomed: i18nKey('That page is zoomed in (a pinch) — a picture of one part is not taken while it is, so nothing was sent. Ask for the whole view («screenshot <file.png>»)'),   // r10646 R3: a pinch, not measured, not served
  peer_needs_owner: i18nKey('This step needs the owner of that VibeSpace; it cannot be asked for from here'),
  too_old: i18nKey('That VibeSpace is too old to link'),
  v_unknown: i18nKey('That VibeSpace speaks another version of the link'),
  code_unknown: i18nKey('That code is not known there'),
  code_used: i18nKey('That code was already used — ask for a new one'),
  code_expired: i18nKey('That code has expired — ask for a new one'),
  no_address: i18nKey('This VibeSpace has no address another one can reach'),
  too_many_codes: i18nKey('Eight codes are waiting already — use one, or wait until they expire'),
  // r6970 (THE MUST): the codes THIS side's own verdicts answer — the paste's decode asks nobody, so its refusals are never the other side's
  not_a_code: i18nKey('That is not a link code — copy the whole code again'),
  bad_address: i18nKey('That code names an address this VibeSpace cannot use'),
  expired: i18nKey('That code has expired — ask for a new one'),   // the decode's expiry: the same words as the other side's
  bad_time: i18nKey('This VibeSpace could not read its own clock — nothing was done; try again'),
  bad_name: i18nKey('That VibeSpace name is empty or longer than 64 characters'),
  bad_nonce: i18nKey('The code could not be made — nothing was done; try again'),
  bad_request: i18nKey('That ask could not be read — nothing was done'),
  bad_proof: i18nKey('That link could not be proven — nothing was done'),
  bad_link_id: i18nKey('The link could not be recorded — nothing was done; try again'),
  ask_unknown: i18nKey('That ask is not offered by that linked VibeSpace'),
});
const UNKNOWN_CODE_WORDS = i18nKey('Refused by the linked VibeSpace (code {code})');
/** row B-98ea unit 2c (r8718 line 3): THE PAUSED ANSWER, SAID WITH ITS TIME — the owning side answers the moment its owner took over
 *  (`since`) and its own clock (`at`), so the minutes need no clock here; without both (an older release) the table's own sentence */
const PAUSED_WORDS = i18nKey('The owner of {name} has been driving this browser for {n} min. Nobody here can hand it back, and nothing will tell this conversation when it is handed back');
const PAUSED_NOW_WORDS = i18nKey('The owner of {name} has just taken over this browser. Nobody here can hand it back, and nothing will tell this conversation when it is handed back');   // r9069 (4): under a minute — never «1 min»
function pausedWords({ name = '', since = null, at = null } = {}) {
  const s = Number(since), a = Number(at);
  if (!Number.isFinite(s) || !Number.isFinite(a) || a < s || s <= 0) return { key: CODE_WORDS.browser_paused };
  const who = clean(name, 64) || 'that VibeSpace', m = Math.floor((a - s) / 60000);
  return m < 1 ? { key: PAUSED_NOW_WORDS, params: { name: who } } : { key: PAUSED_WORDS, params: { name: who, n: m } };
}
/** A code → this side's own words `{key, params?}`. Every code a verdict of THIS module returns has its own sentence (scripts/test-peer-link.mjs
 *  reads the census from the code); the fallback is used ONLY for a code the OTHER side sent that this release does not know. */
function wordsOf(code) {
  const c = String(code == null ? '' : code);
  if (Object.prototype.hasOwnProperty.call(CODE_WORDS, c)) return { key: CODE_WORDS[c] };
  return { key: UNKNOWN_CODE_WORDS, params: { code: clean(c, 40).replace(/[^\w.-]/g, '') || '?' } };
}

module.exports = {
  V, CODE_PREFIX, LINK_SECRET_PREFIX, CODE_RE, LINK_SECRET_RE, CODE_TTL_MS, PENDING_MAX, NAME_MAX, URL_MAX, PROFILE_ID_RE, ASKS,
  addressOf, mintCode, pendingVerdict, decodeCode, pairVerdict, askVerdict, CODE_WORDS, UNKNOWN_CODE_WORDS, wordsOf, PAUSED_WORDS, PAUSED_NOW_WORDS, pausedWords, LINE_FIELDS, LINE_LIST_MAX, LINE_WORD_MAX, LIMIT_NAMES, lineList, lineLimits, pairLine, statusLine, readPairLine, readStatusLine,
  PICTURE_FORMS, ASKER_FORMS, STATED_FORMS, FROM_MAX, NOTE_ID_RE, READ_MAX, PICTURE_HEADER, PICTURE_LINE_FIELDS, PICTURE_HEADER_MAX, pictureHeader, readPictureHeader,
};
