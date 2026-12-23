'use strict';
/**
 * THE POD UPDATE MODEL — PURE (CJS; imports nothing: no file call, no socket, no clock of its own). Row B-079b, slice 1,
 * unit U1 (主开发 r6762 / r6772; the design memo of the coordinator's round).
 *
 * A fleet's owner names ONE update target — the field `podUpdate` of fleet.json (the cluster presets, merged per field by
 * src/preset-layers.js: a release's override replaces the cluster's whole, and may carry a whole target for that one release).
 * THE STAGED FORM (design round 2, 主开发 r6791 / r6795): the target's `id` IS THE GENERATION. The owner's hand stages it into
 * every release beforehand (no restart): the pod's own release then names it as `podStaged` (its override layer only), and a
 * pod rebuilt from that template carries it as VIBESPACE_POD_GENERATION. «At the target» is judged from that generation ONLY —
 * never from the image's stamp, never from a remembered «done». A person on the pod's own page may say «it may restart»: the
 * hub writes one flag on the pod's own volume (data/pod-update.json) and the owner's hand (switch A) restarts the pods that
 * said yes. This module holds every rule of that road that is not an fs call, a socket or a clock — the hub's engine
 * (src/server/pod-update-engine.js, U2), the page (U4) and the owner's scripts (U5) all read it:
 *
 *   parseTarget(v)        the target: closed sub-fields, bounded lengths. A named field of the wrong shape or over its cap is
 *                         NO target (never trimmed into a shorter sentence); an unknown sub-field is dropped.
 *   noticeOf(facts)       THE ONE STATE TABLE: the first row that holds wins.
 *   viewOf(facts)         the read's body (GET /api/pod-update) — the `pod-update` push carries the same.
 *   REFUSALS / refusalOf  the presses' closed refusal codes, each with its status and its English words (the page words
 *                         them by code; the zh and ja rows come where they are drawn).
 *   parseFlag / flagBytes THE FLAG FILE: the one shape the hub writes and the round reads. The round reads it over the
 *                         cluster's exec road, so it is hostile input: capped, strict per field, an unknown key refused.
 *
 * THE CONTRACT (lines 2 to 4 of the unit's ten lines as r6791's delta amended them, stated word for word in U1's line; they never
 * move — a later unit may only ADD optional fields, by a unit of its own, r6775):
 *   TARGET  { id, image?, reason: {en, zh?, ja?}, deadline, paused, appFloor?, minutes?, contact?, callerKey? } — the id is
 *           the generation (lower-case letters, digits, dot, dash; 40 at most); the image a cross-check for the owner only;
 *           a reason or a contact of spaces only is refused (r6820)
 *   STAGED  fleet.json `podStaged`: an id, taken from a release's own override layer ONLY
 *   FACTS   { kind: 'cluster'|'local', target, generation: id | null (VIBESPACE_POD_GENERATION; absent or malformed = null:
 *           a pod never built on the road), staged: id | null, app: the running version, store: 'read'|'unread',
 *           wish: null | {targetId, by: 'person', at}, firstShownAt: null | {targetId, at} } — built by the hub only
 *   NOTICE  {state, variant}: none · app-first · asked · waiting (variant 'paused' | 'by-hand') · not-placed · done; the names
 *           overdue, announced, restarting, failed are RESERVED for their units, never renamed
 *   READ    {ok: true, state: 'none'} or {ok: true, state: 'done'} and nothing more, or {ok: true, state, variant, target:
 *           {id, image?, reason, deadline, minutes?, contact?}, wish: null | {by: 'person', at}, firstShownAt: ms | null} — never
 *           appFloor, callerKey, the stamp or a count; the wish only in waiting; firstShownAt null while no notice that asks
 *           has stood for the id (always in not-placed) — r6820
 *   FLAG    {v: 1, targetId, firstShownAt, wish: null | {by: 'person'|'quiet', at, nowAnyway?}, laterUntil?, doneAt?,
 *           doneBy?} — 1 KiB at most; it names no release, no version, no image and no value
 *
 * THE ROAD (unit K2, 主开发 r6837 / r6876; design round 3, the owner's standing service): a release's own override layer may name
 * `podRelease` {url, key} — the origin of the fleet's release service and the base64 of this pod's 32-byte Ed25519 seed. With it,
 * a person's consent is followed by ONE signed call (src/pod-release-wire.js; the hub's engine makes it). Its additions, each
 * OPTIONAL (the contract's lines above never move):
 *   parseRoad(v)          the road: an http(s) ORIGIN of 200 characters at most, written as the platform writes it back, and a
 *                         key of KEY_RE — anything else is NO road, never trimmed; frozen
 *   goOf(facts, now)      THE ONE FRESHNESS VERDICT: true (a person's wish for this target under ten minutes old), 'late' (older),
 *                         false (no such wish; a quiet wish waits for U7's own rule)
 *   FACTS + road: null | 'call', release: null | {targetId, state, code?, at} — built by the hub only, memory only; noticeOf
 *                         reads neither
 *   READ  + release: {state, code?, at} in the drawn body ONLY on a pod with the road, in «waiting», for this target — never a
 *                         count, a key, an address, a name or a word of the service
 *   RELEASE_STATES        asking · released · maybe · held · unreached · refused · late; RELEASE_CODES the service's own refusal
 *                         codes (a copy of the wire's REPLY_CODES, held equal by a leg, so the page's bundle carries no wire)
 *
 * THE OWNER's REASON AND CONTACT ARE ANOTHER PARTY's TEXT: capped here, drawn as text only, never through the dictionary,
 * never toward an agent, never in a journal line (src/preset-layers.js fleetWords says the id only).
 */

const LANGS = Object.freeze(['en', 'zh', 'ja']);
const REASON_MAX = 300;          // characters (code points) a language
const CONTACT_MAX = 120;         // characters (code points)
const FLAG_MAX = 1024;           // bytes of the flag file (it is ASCII by its patterns)
const MINUTES_MAX = 120;

// THE GENERATION (r6791 (1)): it stands as an env value and a chart value — lower-case letters, digits, dot and dash, at most
// 40, beginning and ending with a letter or a digit
const ID_RE = /^[a-z0-9](?:[a-z0-9.-]{0,38}[a-z0-9])?$/;
const IMAGE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const APP_RE = /^\d{1,4}\.\d{1,4}\.\d{1,6}$/;
const DEADLINE_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;
// an Ed25519 public key: base64 of 32 bytes — 42 free characters, a 43rd that carries only 4 bits, one '='
const KEY_RE = /^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=$/;
const DEV_RE = /^dev$/i;         // the image's development stamp (deploy/docker/Dockerfile: ARG VIBESPACE_IMAGE_VERSION=dev)
// no control character, no line or paragraph separator, no direction override or isolate, no byte-order mark
const CONTROL_RE = /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/;

const STATES = Object.freeze(['none', 'app-first', 'asked', 'waiting', 'not-placed', 'done', 'overdue', 'announced']);   // U7: the quiet road's two states
const RESERVED_STATES = Object.freeze(['restarting', 'failed']);   // U7 (r7872): overdue and announced are LIVE (STATES)
const VARIANTS = Object.freeze(['by-hand', 'paused', 'quiet', 'ended']);   // U7: waiting by a quiet wish; overdue where the service no longer releases
const BY = Object.freeze(['person', 'quiet']);

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const points = (s) => Array.from(s).length;
/** a text of another party: a string of 1..max characters, one of them not a space, no control character */
const textOk = (s, max) => typeof s === 'string' && /\S/.test(s) && points(s) <= max && !CONTROL_RE.test(s);
const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysIn = (y, m) => (m === 2 ? (leap(y) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31);
/** «YYYY-MM-DDTHH:MM:SSZ» that names a REAL instant (no 30th of February, no 25th hour, no 61st second) */
function deadlineOk(s) {
  const m = typeof s === 'string' ? DEADLINE_RE.exec(s) : null;
  if (!m) return false;
  const [y, mo, d, h, mi, se] = m.slice(1).map(Number);
  return y >= 1970 && mo >= 1 && mo <= 12 && d >= 1 && d <= daysIn(y, mo) && h <= 23 && mi <= 59 && se <= 59;
}
const imageOk = (s) => typeof s === 'string' && IMAGE_RE.test(s) && !DEV_RE.test(s);
/** an id (a generation, a staged mark) of the closed pattern, or null — a malformed one is NO id (r6795 (1)), never «another» */
const idOf = (v) => (typeof v === 'string' && ID_RE.test(v) ? v : null);
/** an application version's order (major, minor, patch as numbers) */
function appCompare(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
}

/** fleet.json `podUpdate` → the frozen target, or null = NO target (nothing is drawn, every press answers «none») */
function parseTarget(v) {
  if (!isObj(v)) return null;
  if (!idOf(v.id)) return null;
  if (v.image !== undefined && !imageOk(v.image)) return null;   // optional (r6791 (2)): the owner's cross-check, never the verdict
  if (!isObj(v.reason) || !textOk(v.reason.en, REASON_MAX)) return null;
  const reason = {};
  for (const l of LANGS) {
    if (!own(v.reason, l) || v.reason[l] === undefined) continue;
    if (!textOk(v.reason[l], REASON_MAX)) return null;
    reason[l] = v.reason[l];
  }
  if (!deadlineOk(v.deadline)) return null;
  if (typeof v.paused !== 'boolean') return null;
  const t = { id: v.id };
  if (v.image !== undefined) t.image = v.image;
  Object.assign(t, { reason: Object.freeze(reason), deadline: v.deadline, paused: v.paused });
  if (v.appFloor !== undefined) { if (typeof v.appFloor !== 'string' || !APP_RE.test(v.appFloor)) return null; t.appFloor = v.appFloor; }
  if (v.minutes !== undefined) { if (!Number.isInteger(v.minutes) || v.minutes < 1 || v.minutes > MINUTES_MAX) return null; t.minutes = v.minutes; }
  if (v.contact !== undefined) { if (!textOk(v.contact, CONTACT_MAX)) return null; t.contact = v.contact; }
  if (v.callerKey !== undefined) { if (typeof v.callerKey !== 'string' || !KEY_RE.test(v.callerKey)) return null; t.callerKey = v.callerKey; }
  return Object.freeze(t);
}

/** the image stamp's version of the image's shape, never «dev» — else null (src/image-stamp.js; the owner's cross-check only) */
const stampOf = (s) => (imageOk(s) ? s : null);

const NONE = Object.freeze({ state: 'none', variant: null });
/** THE ONE STATE TABLE (r6791 / r6795). facts → {state, variant}; the first row that holds wins:
 *   1 the instance is not of the cluster kind                        → none
 *   2 no target                                                      → none
 *   3 the store is unread                                            → none
 *   4 the pod's generation equals the target's id                    → done      (at the target: the generation ONLY)
 *   5 a generation stands and the staged mark is not the target's id → not-placed (drawn, no button: the owner has not staged
 *                                                                       it into this pod's release yet)
 *   6 the target's appFloor is above the app running                 → app-first (an app version of no known shape is below
 *                                                                       every floor: the in-place update stops nothing)
 *   7 a person's wish for this target's id                           → waiting (variant 'paused' while the target is paused,
 *                                                                       else 'by-hand')
 *   8 otherwise                                                      → asked   (a paused target still asks: while paused
 *                                                                       nothing starts, r6795 (a))
 *  A pod with NO generation (absent or malformed: never built on the road) passes row 5 by: round one's behaviour — a press
 *  records the wish and the owner's hand restarts the pod. The image stamp is no fact here. */
function noticeOf(facts) {
  const f = isObj(facts) ? facts : {};
  if (f.kind !== 'cluster') return NONE;
  const t = parseTarget(f.target);
  if (!t) return NONE;
  if (f.store !== 'read') return NONE;
  const generation = idOf(f.generation);
  if (generation !== null && generation === t.id) return Object.freeze({ state: 'done', variant: null });
  if (generation !== null && idOf(f.staged) !== t.id) return Object.freeze({ state: 'not-placed', variant: null });
  if (t.appFloor && !(typeof f.app === 'string' && APP_RE.test(f.app) && appCompare(f.app, t.appFloor) >= 0)) return Object.freeze({ state: 'app-first', variant: null });
  const w = f.wish;
  if (isObj(w) && w.targetId === t.id && w.by === 'person') return Object.freeze({ state: 'waiting', variant: t.paused ? 'paused' : 'by-hand' });
  // U7 (r7872): a QUIET wish for this target — the restart allowed by the quiet road (taken down at the first activity)
  if (isObj(w) && w.targetId === t.id && w.by === 'quiet') return Object.freeze({ state: 'waiting', variant: 'quiet' });
  // U7: past the road's opening (the later of the deadline and first notice + 48 h) — OVERDUE, or ANNOUNCED while the
  // ten minutes run; a pod given no clock (f.now) never opens the road (every caller before U7 reads as it did)
  const open = Number.isSafeInteger(f.now) ? roadOpenAt(t, f.firstShownAt) : null;
  if (open !== null && f.now >= open) {
    if (f.road !== 'call') return Object.freeze({ state: 'overdue', variant: t.paused ? 'paused' : 'by-hand' });   // U7 (r7875 (2)): NO RELEASE ROAD — no service restarts this pod; the administrator's hand, never «by itself»
    const a = f.announce;
    if (isObj(a) && a.targetId === t.id && msOk(a.until) && a.until > f.now && !t.paused && !endedOf(f, t)) return Object.freeze({ state: 'announced', variant: null });
    return Object.freeze({ state: 'overdue', variant: t.paused ? 'paused' : endedOf(f, t) ? 'ended' : null });
  }
  return Object.freeze({ state: 'asked', variant: null });
}

const msOk = (x) => Number.isSafeInteger(x) && x >= 0;
/** THE READ's BODY (GET /api/pod-update and the `pod-update` push): «none» and «done» say nothing more (r6795 (b)); a drawn state
 *  carries what the page draws — the id, the image when named, the reason in its languages, the deadline, the minutes, the
 *  contact — and never the appFloor, the callerKey, the stamp or a count */
function viewOf(facts) {
  const n = noticeOf(facts);
  // U7 (memo state 8): BACK AFTER A RESTART NOBODY PRESSED — one strip waits for the person, however long away, until its [OK]
  if (n.state === 'done' && facts.doneBy === 'quiet' && msOk(facts.doneAt) && !msOk(facts.ackAt)) return { ok: true, state: 'done', variant: 'quiet', doneAt: facts.doneAt };
  if (n.state === 'none' || n.state === 'done') return { ok: true, state: n.state };
  const t = parseTarget(facts.target);
  const target = { id: t.id };
  if (t.image !== undefined) target.image = t.image;
  Object.assign(target, { reason: { ...t.reason }, deadline: t.deadline });
  if (t.minutes !== undefined) target.minutes = t.minutes;
  if (t.contact !== undefined) target.contact = t.contact;
  const w = facts.wish;
  const wish = n.state === 'waiting' && msOk(w.at) ? { by: w.by === 'quiet' ? 'quiet' : 'person', at: w.at } : null;
  const s = facts.firstShownAt;
  // not-placed says NO stamp (the contract's part 3, r6820: «always null in not-placed»): a stamp recorded while the notice
  // asked stays on the flag, unsaid while the staged mark is elsewhere (主开发 r6903's round)
  const firstShownAt = n.state !== 'not-placed' && isObj(s) && s.targetId === t.id && msOk(s.at) ? s.at : null;
  const body = { ok: true, state: n.state, variant: n.variant, target, wish, firstShownAt };
  // U7: the quiet road's facts, in OVERDUE, ANNOUNCED and a quiet wish's waiting — what the strip says, never a count or a name
  // before the road opens (asked): only WHEN it opens and whether it can go by itself — what the strip's promise may say (r7875 (4))
  // the promise only where the road can still open BEFORE the service's end (主开发 r8207 (9): a pod that first shows the notice late)
  if (n.state === 'asked') { const open = roadOpenAt(t, facts.firstShownAt); body.quietRoad = { openAt: open, byItself: !t.paused && facts.road === 'call' && open !== null && open <= Date.parse(t.deadline) + SERVICE_END_MS && !endedOf(facts, t) }; }
  if (n.state === 'overdue' || n.state === 'announced' || n.variant === 'quiet') {
    const q = isObj(facts.quiet) ? facts.quiet : null, a = facts.announce;
    body.quietRoad = {
      openAt: roadOpenAt(t, facts.firstShownAt),
      quiet: q ? q.quiet === true : false,
      since: q && msOk(q.since) ? q.since : null,
      why: q && QUIET_WHY[q.why] ? q.why : null,
      heldBy: q && (q.why === 'screen' || q.why === 'terminal' || q.why === 'work') && typeof q.heldBy === 'string' ? q.heldBy.slice(0, 150) : null,   // r8242 / r8259: what holds it back, by name (the pod's own page only)
      laterUntil: msOk(facts.laterUntil) && Number.isSafeInteger(facts.now) && facts.laterUntil > facts.now ? facts.laterUntil : null,
      announceUntil: n.state === 'announced' && isObj(a) && msOk(a.until) ? a.until : null,
      byItself: (n.variant === null || n.variant === 'quiet') && facts.road === 'call',   // not paused, not past the service's end, a road at all
    };
  }
  // THE ROAD (K2): the call's state, on a pod with the road, in waiting, for this target only — memory, never the flag
  const r = facts.release;
  if (facts.road === 'call' && n.state === 'waiting' && isObj(r) && r.targetId === t.id && RELEASE_STATES.includes(r.state) && msOk(r.at)) {
    body.release = r.state === 'refused' && RELEASE_CODES.includes(r.code) ? { state: r.state, code: r.code, at: r.at } : { state: r.state, at: r.at };
  }
  return body;
}

/** THE PRESSES' REFUSALS — a closed list: each code its HTTP status and its English words (the page words them by code) */
// ── THE ROAD (unit K2) ────────────────────────────────────────────────────────────────────────────────────────────────────
// fleet.json `podRelease` {url, key}: the url an http or https ORIGIN (scheme, host, port) — a user part, a path, a query or a
// fragment is no road, and so is a form the platform's URL does not write back as it stands (the request always goes to the
// wire's fixed path); the key the base64 of the pod's 32-byte seed. The road is used AS WRITTEN and FROZEN (fleet() is a shallow
// copy: no reader can change the seed in the shared merge). The seed is never logged, stored, broadcast or handed to an agent.
const ORIGIN_MAX = 200;          // characters
function parseRoad(v) {
  if (!isObj(v) || typeof v.url !== 'string' || typeof v.key !== 'string' || v.url.length > ORIGIN_MAX || !KEY_RE.test(v.key)) return null;
  let u; try { u = new URL(v.url); } catch { return null; }
  if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.username || u.password || u.search || u.hash || u.pathname !== '/') return null;
  if (v.url !== u.origin && v.url !== u.origin + '/') return null;
  return Object.freeze({ url: v.url, key: v.key });
}
const RELEASE_STATES = Object.freeze(['asking', 'released', 'maybe', 'held', 'unreached', 'refused', 'late']);
// the service's closed refusal codes: a COPY of src/pod-release-wire.js REPLY_CODES (held equal by a leg; copied, not required)
const RELEASE_CODES = Object.freeze(['not-known', 'clock', 'not-the-target', 'paused', 'not-staged', 'closed', 'gone']);
const RELEASE_WORDS = Object.freeze({
  asking: 'Asking the update service to restart this VibeSpace.',   // ui-words: a release state's English key — the page words it by state through t() with its zh and ja rows (K6)
  released: 'The update service is restarting this VibeSpace.',   // ui-words: a release state's English key — the page words it by state through t() with its zh and ja rows (K6)
  maybe: 'The update service may be restarting this VibeSpace.',   // ui-words: a release state's English key — the page words it by state through t() with its zh and ja rows (K6)
  held: 'The update service is busy. It is asked again shortly.',   // ui-words: a release state's English key — the page words it by state through t() with its zh and ja rows (K6)
  unreached: 'The update service did not answer. This VibeSpace runs as before.',   // ui-words: a release state's English key — the page words it by state through t() with its zh and ja rows (K6)
  refused: 'The update service said no. Nothing was changed.',   // ui-words: a release state's English key — the page words it by state through t() with its zh and ja rows (K6)
  late: 'This was not done in time. Restart now, or cancel.',   // ui-words: a release state's English key — the page words it by state through t() with its zh and ja rows (K6)
});
// THE ONE FRESHNESS VERDICT (memo-3): a person's wish goes by itself for ten minutes from `wish.at`; older, it is late — the page
// offers [Restart now] (a fresh consent renews wish.at). A quiet wish answers false until U7's own rule exists.
const GO_MS = 600000;
function goOf(facts, now) {
  const t = parseTarget(facts && facts.target), w = facts && facts.wish;
  if (!t || !isObj(w) || w.targetId !== t.id || !msOk(w.at) || !Number.isSafeInteger(now)) return false;
  // U7 (memo-3 :204): a QUIET wish goes while the pod is quiet — judged LIVE before the call, every retry and the start; the
  // moment it is not (a person came back), it does not go (the engine takes the wish down)
  if (w.by === 'quiet') return isObj(facts.quiet) && facts.quiet.quiet === true;
  if (w.by !== 'person') return false;
  const age = now - w.at;
  return age >= 0 && age < GO_MS ? true : 'late';
}

// ── THE QUIET RULE (unit U7, 主开发 r7872 / r7875; memo «THE QUIET RULE», states 4 / 5 / 8; memo-3 :149-155, :204) ──────────────
// Decided IN THE POD from facts the hub holds in memory; nothing about anyone's use leaves it. No new setting: the numbers are here.
const QUIET_MS = 7200000;          // W: every fact held WITHOUT A BREAK for two hours
const QUIET_TICK_MS = 300000;      // the engine's one coarse look, every five minutes
const ANNOUNCE_MS = 600000;        // the announcement on every open page
const NOT_NOW_MS = 86400000;       // «Not now»: the road off for 24 hours
const ROAD_FLOOR_MS = 172800000;   // never sooner than 48 hours after this pod first showed the notice
const PING_MS = 300000;            // a page's activity ping: at most one in five minutes, while OVERDUE only
const SERVICE_END_MS = 604800000;  // the owner's decision (r7875 (2)): the release service releases until the deadline + 7 days
/** the quiet list IN ITS ORDER: each fact true (held), false (broken), null or absent (UNKNOWN — never quiet) */
const QUIET_FACTS = Object.freeze(['waiting', 'turn', 'queue', 'cli', 'task', 'schedule', 'terminal', 'unsaved', 'browser', 'transfer', 'updating', 'hours', 'work']);   // r8259 (A): work on the machine, by a measure
/** the stamps the window reads (an instant of activity within W breaks quiet): a person's input or draft, a terminal's byte, a page */
const QUIET_STAMPS = Object.freeze(['person', 'terminal', 'page', 'dav']);   // r8259 (B): a file carried through the DAV door
/** WHY a pod is not quiet: ONE closed word each (the page words it by key, en / zh / ja) */
const QUIET_WHY = Object.freeze({
  up: 'the hub started less than two hours ago',   // ui-words: a closed word — the page words it by key through t() with its zh and ja rows
  watch: 'it has been watched for less than two hours',   // ui-words: idem (主开发 r8207 (2): two hours of LOOKS — the first look is a break)
  waiting: 'a conversation is waiting for an answer',   // ui-words: idem
  turn: 'a conversation is working',   // ui-words: idem
  queue: 'a message is waiting to be handed to a conversation',   // ui-words: idem
  cli: 'a conversation has work of its own running',   // ui-words: idem
  task: 'a task is running',   // ui-words: idem
  schedule: 'a schedule is due soon',   // ui-words: idem
  terminal: 'a terminal is busy',   // ui-words: idem
  person: 'someone used this pod',   // ui-words: idem
  page: 'someone used this pod',   // ui-words: idem
  unsaved: 'a page holds unsaved work',   // ui-words: idem
  browser: 'a browser is in use',   // ui-words: idem
  transfer: 'a file transfer is running',   // ui-words: idem (r7875 (1))
  updating: 'VibeSpace is updating itself',   // ui-words: idem
  hours: 'it is within working hours',   // ui-words: idem
  unknown: 'something it cannot see may be running',   // ui-words: idem (an unknown is never quiet)
  screen: 'a conversation is open on its own terminal screen',   // ui-words: idem (主开发 r8242: its work cannot be seen)
  work: 'a program is working on this pod',   // ui-words: idem (主开发 r8259 (A): measured, no name needed)
  dav: 'files were copied over WebDAV',   // ui-words: idem (主开发 r8259 (B))
});
/** THE ROAD's OPENING: the later of the deadline and «this pod first showed the notice + 48 hours» — null while this pod has not
 *  shown the notice for this target (the 48 hours count from what THIS pod showed) */
function roadOpenAt(target, firstShownAt) {
  const t = parseTarget(target);
  if (!t) return null;
  const s = isObj(firstShownAt) && firstShownAt.targetId === t.id && msOk(firstShownAt.at) ? firstShownAt.at : null;
  return s === null ? null : Math.max(Date.parse(t.deadline), s + ROAD_FLOOR_MS);
}
/** the service NO LONGER RELEASES (r7875 (2)): its own answer said so (refused, closed or gone, for this target), or it is past its
 *  end (the deadline + 7 days). Then nothing promises «by itself»: the administrator does the update. `serviceEnd` (主开发 r8207 (3))
 *  is that answer KEPT by the hub for the target it named — a later act that drops the call's state (an activity taking the quiet wish
 *  down, a withdraw) never forgets it; a new target, or a start, reads anew (memory only) */
function endedOf(f, t) {
  const r = f && f.release, e = f && f.serviceEnd;
  if (isObj(r) && r.targetId === t.id && r.state === 'refused' && (r.code === 'closed' || r.code === 'gone')) return true;
  if (isObj(e) && e.targetId === t.id && (e.code === 'closed' || e.code === 'gone')) return true;
  return f && f.road === 'call' && Number.isSafeInteger(f.now) && f.now > Date.parse(t.deadline) + SERVICE_END_MS;
}
/** THE QUIET VERDICT (PURE). q = {upAt, brokenAt, brokenWhy, look: {fact: true|false|null}, stamps: {person, terminal, page}}:
 *  QUIET when every fact of the look HOLDS (an unknown does not), the hub is up W, and nothing broke within W. `since` = the latest
 *  of the start, the last look that found a fact broken and the stamps; `why` = the first fact not held, as a closed key. */
function quietOf(q, now) {
  if (!isObj(q) || !Number.isSafeInteger(now) || !msOk(q.upAt)) return { quiet: false, since: null, why: 'unknown' };
  const look = isObj(q.look) ? q.look : {};
  for (const k of QUIET_FACTS) if (look[k] !== true) return { quiet: false, since: null, why: look[k] === false ? k : 'unknown' };
  const st = isObj(q.stamps) ? q.stamps : {};
  const at = (k) => (msOk(st[k]) ? st[k] : 0);
  const since = Math.max(q.upAt, msOk(q.brokenAt) ? q.brokenAt : 0, ...QUIET_STAMPS.map(at));
  if (now - q.upAt < QUIET_MS) return { quiet: false, since, why: 'up' };
  if (now - since < QUIET_MS) {
    const k = QUIET_STAMPS.find((x) => at(x) === since && now - at(x) < QUIET_MS);
    return { quiet: false, since, why: k || (QUIET_WHY[q.brokenWhy] ? q.brokenWhy : 'unknown') };
  }
  return { quiet: true, since, why: null };
}

const REFUSALS = Object.freeze({
  bearer: Object.freeze({ status: 403, words: 'Only a person on this page can answer this, never a program with a token.' }),   // ui-words: a refusal's English key — the page words it by code through t() with its zh and ja rows (U4)
  'not-the-page': Object.freeze({ status: 403, words: 'Only this page itself can answer this.' }),   // ui-words: a refusal's English key — the page words it by code through t() with its zh and ja rows (U4)
  none: Object.freeze({ status: 409, words: 'No update is waiting here.' }),   // ui-words: a refusal's English key — the page words it by code through t() with its zh and ja rows (U4)
  'not-the-target': Object.freeze({ status: 409, words: 'The update changed while this was open. Read it again.' }),   // ui-words: a refusal's English key — the page words it by code through t() with its zh and ja rows (U4)
  'app-first': Object.freeze({ status: 409, words: 'This update needs a newer VibeSpace first.' }),   // ui-words: a refusal's English key — the page words it by code through t() with its zh and ja rows (U4)
  'not-placed': Object.freeze({ status: 409, words: 'This update is not prepared here yet. Nothing was changed.' }),   // ui-words: a refusal's English key — the page words it by code through t() with its zh and ja rows (U4)
  'already-there': Object.freeze({ status: 409, words: 'This is already up to date. Nothing was changed.' }),   // ui-words: a refusal's English key — the page words it by code through t() with its zh and ja rows (U4)
  'store-unread': Object.freeze({ status: 503, words: 'The update record could not be read. Nothing was changed.' }),   // ui-words: a refusal's English key — the page words it by code through t() with its zh and ja rows (U4)
  'not-written': Object.freeze({ status: 503, words: 'The answer could not be saved. Nothing was changed.' }),   // ui-words: a refusal's English key — the page words it by code through t() with its zh and ja rows (U4)
  'bad-request': Object.freeze({ status: 400, words: 'The request was not understood.' }),   // ui-words: a refusal's English key — the page words it by code through t() with its zh and ja rows (U4)
});
/** a refusal by its code → {status, body: {ok: false, code, error, …extra}}; a code outside the list is a programming error */
function refusalOf(code, extra = {}) {
  if (!own(REFUSALS, code)) throw new TypeError(`not a pod update refusal: ${String(code).slice(0, 40)}`);
  const r = REFUSALS[code];
  return { status: r.status, body: { ok: false, code, error: r.words, ...(isObj(extra) ? extra : {}) } };
}

const FLAG_KEYS = Object.freeze(['v', 'targetId', 'firstShownAt', 'wish', 'laterUntil', 'doneAt', 'doneBy', 'ackAt']);   // U7: ackAt — the person read «updated on {date}»
const WISH_KEYS = Object.freeze(['by', 'at', 'nowAnyway']);
const ASCII_RE = /^[\x20-\x7e\t\n\r]*$/;
const msOrNull = (x) => x === null || msOk(x);
/** a flag object → its normal frozen form, or null (any key outside the list, any field of another shape) */
function flagOf(o) {
  if (!isObj(o) || Object.keys(o).some((k) => !FLAG_KEYS.includes(k))) return null;
  if (o.v !== 1 || typeof o.targetId !== 'string' || !ID_RE.test(o.targetId) || !msOrNull(o.firstShownAt)) return null;
  let wish = null;
  if (o.wish !== null) {
    const w = o.wish;
    if (!isObj(w) || Object.keys(w).some((k) => !WISH_KEYS.includes(k)) || !BY.includes(w.by) || !msOk(w.at)) return null;
    if (own(w, 'nowAnyway') && typeof w.nowAnyway !== 'boolean') return null;
    wish = Object.freeze({ by: w.by, at: w.at, ...(own(w, 'nowAnyway') ? { nowAnyway: w.nowAnyway } : {}) });
  }
  const out = { v: 1, targetId: o.targetId, firstShownAt: o.firstShownAt, wish };
  for (const k of ['laterUntil', 'doneAt', 'ackAt']) if (own(o, k)) { if (!msOrNull(o[k])) return null; out[k] = o[k]; }
  if (own(o, 'doneBy')) { if (o.doneBy !== null && !BY.includes(o.doneBy)) return null; out.doneBy = o.doneBy; }
  return Object.freeze(out);
}
/** THE FLAG FILE's text (hostile when the round reads it) → its frozen form, or null: over 1 KiB, not ASCII, not JSON, or
 *  any field outside its pattern */
function parseFlag(text) {
  if (typeof text !== 'string' || text.length > FLAG_MAX || !ASCII_RE.test(text)) return null;
  let o; try { o = JSON.parse(text); } catch { return null; }
  return flagOf(o);
}
/** a flag → the file's bytes (one line, a fixed key order); a flag of another shape is a programming error, never written */
function flagBytes(flag) {
  const f = flagOf(flag);
  if (!f) throw new TypeError('not a pod update flag');
  const text = JSON.stringify(f) + '\n';
  if (text.length > FLAG_MAX) throw new TypeError('the pod update flag is over its cap');
  return text;
}

module.exports = {
  parseTarget, noticeOf, viewOf, refusalOf, parseFlag, flagBytes, stampOf, idOf, appCompare, deadlineOk,
  REFUSALS, STATES, RESERVED_STATES, VARIANTS, BY, LANGS, FLAG_KEYS, WISH_KEYS,
  ID_RE, IMAGE_RE, APP_RE, KEY_RE, REASON_MAX, CONTACT_MAX, FLAG_MAX, MINUTES_MAX,
  parseRoad, goOf, RELEASE_STATES, RELEASE_CODES, RELEASE_WORDS, GO_MS, ORIGIN_MAX,
  // U7 — the quiet rule
  quietOf, roadOpenAt, QUIET_FACTS, QUIET_STAMPS, QUIET_WHY, QUIET_MS, QUIET_TICK_MS, ANNOUNCE_MS, NOT_NOW_MS, ROAD_FLOOR_MS, PING_MS, SERVICE_END_MS,
};
