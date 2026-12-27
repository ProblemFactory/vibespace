'use strict';
/**
 * A PAGE WAITING FOR A PASSKEY MUST SAY SO — PURE (imports nothing; CJS so the dialog watch, the routes, the CLI and the
 * bundle share ONE set of rules and words; shipped beside the CLI as `vibespace-browser-passkey.js`, like browser-stuck).
 * Lane browser-passkey, 2026-10-05 (owner incident inc-muuvthv9-g69w, "刚才浏览器passkey界面我没办法操作/关闭"): an agent's
 * headed browser sat on a sign-in page that had called `navigator.credentials.get()`; Chrome's own WebAuthn window (a
 * browser window, NOT page pixels — invisible in the live view) was up on the box's desktop and, while it is up, the page
 * takes no input. The agent pressed Escape 4×, the owner clicked the picture twice; nobody could answer or close it.
 *
 * The agent's browser never holds the user's passkey. So a ceremony is a NAMED FACT with a way out: the dialog watch
 * wraps the page's own `navigator.credentials.get / .create` (`installHook`, injected in the MAIN world before any page
 * script), every publicKey ceremony is a record, `passkeyVerdict` says `passkey_open` after PENDING_SAID_MS, and the
 * product-held AbortController of each ceremony (composed with the caller's own signal) is how `passkey cancel` ends it:
 * the page's promise rejects with AbortError, Chrome closes its window, the page's own other way in becomes clickable.
 *
 * Every agent-facing sentence here is English and never t() (§16); the UI words (`passkeyWords`, the For-you item) take
 * the client's `t` — every key a literal with zh + ja entries.
 */

const PASSKEY_OPEN_CODE = 'passkey_open';
/** lane passkey-store-core: the page waits for the OWNER's answer on a card (a stored key whose policy is `ask`). */
const PASSKEY_ASK_CODE = 'passkey_ask';
const KINDS = Object.freeze(['get', 'create']);
const OUTCOMES = Object.freeze(['pending', 'ok', 'error', 'cancelled', 'aborted-by-page', 'refused']);
/** lane passkey-store-core: a refusal is said to the agent's verbs this long after it (the page already showed its words). */
const REFUSED_SAID_MS = 60 * 1000;
/** A ceremony pending this long is SAID. 3 s: a ceremony a present authenticator answers ends well inside it (the CDP
 *  virtual authenticator of the heavy control: < 0.2 s; a platform authenticator's own prompt is answered or refused by a
 *  person at the screen in a second or two), while the incident's never ended — and 3 s is still far below the browser
 *  CLI's 25 s action timeout, so the verb in flight is told the reason instead of timing out blind. */
const PENDING_SAID_MS = 3000;
/** ONE For-you item per (profile, rpId) once a ceremony has been pending this long (the agent had its chance to cancel). */
const FOR_YOU_AFTER_MS = 20 * 1000;
const RECORDS_KEEP = 16;
/** What may run while a ceremony is open: the ways out (cancel it, leave the page, close the tab, stop) and the reads. */
const PASSKEY_PASS_VERBS = Object.freeze(['passkey', 'tab', 'close', 'stop', 'site-reset', 'dialog', 'open', 'goto', 'navigate', 'nav', 'back', 'forward', 'reload']);
const PASSKEY_READ_VERBS = Object.freeze(['snapshot', 'screenshot', 'get', 'is', 'console', 'errors']);

const str = (v) => (v == null ? '' : String(v));
/** The relying party as a word: a host name or nothing (page content — never a frame, never a quote). */
function rpWord(v) {
  const s = str(v).toLowerCase();
  return s.length <= 253 && /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/.test(s) ? s : '';
}

/** A hook event (`{ev:'start', id, kind, rpId}` / `{ev:'end', id, outcome, name}`, JSON from the binding) → a plain object or null. */
function parseEvent(payload) {
  let o = null; try { o = JSON.parse(str(payload).slice(0, 4096)); } catch { return null; }
  if (!o || typeof o !== 'object' || !Number.isSafeInteger(o.id) || o.id <= 0) return null;
  if (o.ev === 'start') {
    const user = o.user && typeof o.user === 'object' ? { name: str(o.user.name).slice(0, 64), displayName: str(o.user.displayName).slice(0, 64) } : null;
    const allow = (Array.isArray(o.allow) ? o.allow : []).map(str).filter((x) => /^[A-Za-z0-9_-]{1,1400}$/.test(x)).slice(0, 20);
    const origin = /^https?:\/\/[^\s/?#]{1,300}$/i.test(str(o.origin)) ? str(o.origin) : '';
    return { ev: 'start', id: o.id, kind: KINDS.includes(o.kind) ? o.kind : 'get', rpId: rpWord(o.rpId), ...(o.uv ? { uv: str(o.uv).slice(0, 20) } : {}), allow, ...(user ? { user } : {}), origin, conditional: o.mediation === 'conditional' };
  }
  if (o.ev === 'end') return { ev: 'end', id: o.id, outcome: OUTCOMES.includes(o.outcome) && o.outcome !== 'pending' ? o.outcome : 'error', name: /^[A-Za-z]{1,40}$/.test(str(o.name)) ? str(o.name) : null };
  return null;
}
/** The ceremony record: `{id, kind, rpId, startedAt, tab, outcome, endedAt}` (`id` = `<tab>:<ctx>:<n>` — unique per document). */
function recordOf(ev, { tab = null, ctx = 0, now = 0 } = {}) {
  return { id: `${str(tab)}:${Number(ctx) || 0}:${ev.id}`, n: ev.id, ctx: Number(ctx) || 0, kind: ev.kind, rpId: ev.rpId, startedAt: Number(now) || 0, tab: tab == null ? null : str(tab), outcome: 'pending', endedAt: 0,
    ...(ev.conditional ? { conditional: true } : {}), ...(ev.allow && ev.allow.length ? { allow: ev.allow } : {}), ...(ev.user ? { user: ev.user } : {}), ...(ev.origin ? { origin: ev.origin } : {}),
    ...(ev.req ? { kernel: ev.req } : {}) }; // lane passkey-sink: a kernel's ceremony carries its request (what VibeSpace signs and answers)
}
/** lane passkey-sink (design-custom-browser-plugin §3): THE KERNEL'S CEREMONY — on a kernel whose `features` list `webauthn` there
 *  is no hook: `VibeSpace.webauthnRequest` IS the start. → the `start` event applyEvent takes (the SAME record — the verdict, the
 *  chip, the card, `passkey status|cancel` reused) with the ceremony's data in `req`: the kernel's ids, `op` (it wins over the
 *  bridge's `kind`), the hash VibeSpace signs, what the signer re-checks (origin, challenge, the clientDataJSON when handed), the
 *  key types offered, UV asked, the new user's handle. Binary fields are kept as base64url (a kernel's standard base64 is
 *  normalised); every field bounded. `n` = the watch's own number for the ceremony (the record's id). null = no usable
 *  surfaceId / requestId (nothing could ever answer it). */
const KERNEL_ID = /^[\x21-\x7e]{1,64}$/;
const UV_WORDS = Object.freeze(['required', 'preferred', 'discouraged']);
function kernelEvent(p, { n = 0 } = {}) {
  if (!p || typeof p !== 'object' || !Number.isSafeInteger(n) || n <= 0) return null;
  const surfaceId = str(p.surfaceId), requestId = str(p.requestId);
  if (!KERNEL_ID.test(surfaceId) || !KERNEL_ID.test(requestId)) return null;
  const op = KINDS.includes(p.op) ? p.op : KINDS.includes(p.kind) ? p.kind : 'get';
  const b64 = (v, max) => { const s = str(v).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return /^[A-Za-z0-9_-]+$/.test(s) && s.length <= max ? s : ''; };
  const ids = (list) => (Array.isArray(list) ? list : []).slice(0, 40).map((c) => b64(c && typeof c === 'object' ? c.id : c, 1400)).filter(Boolean).slice(0, 20);
  const origin = /^https?:\/\/[^\s/?#]{1,300}$/i.test(str(p.origin)) ? str(p.origin) : '';
  const u = op === 'create' && p.user && typeof p.user === 'object' ? p.user : null;
  const req = {
    surfaceId, requestId, op, rpId: rpWord(p.rpId), origin,
    clientDataHash: b64(p.clientDataHash, 43), challenge: b64(p.challenge, 1400), clientDataJSON: b64(p.clientDataJSON, 11000) || null,
    pubKeyCredParams: (Array.isArray(p.pubKeyCredParams) ? p.pubKeyCredParams : []).slice(0, 16).map((x) => ({ type: str(x && x.type).slice(0, 20), alg: x && Number.isSafeInteger(x.alg) ? x.alg : 0 })),
    userVerification: UV_WORDS.includes(p.userVerification) ? p.userVerification : 'preferred',
    residentKey: UV_WORDS.includes(p.residentKey) ? p.residentKey : 'preferred',
    exclude: ids(p.excludeCredentials), userId: u ? b64(u.id, 86) : '',
  };
  const user = u ? { name: str(u.name).slice(0, 64), displayName: str(u.displayName).slice(0, 64) } : null;
  return { ev: 'start', id: n, kind: op, rpId: req.rpId, allow: ids(p.allowCredentials), ...(user ? { user } : {}), origin, conditional: p.mediation === 'conditional', req };
}
/** Apply an event to a tab's records (in place; bounded) → the record it touched, or null. */
function applyEvent(records, ev, { tab = null, ctx = 0, now = 0 } = {}) {
  if (!ev || !Array.isArray(records)) return null;
  if (ev.ev === 'start') {
    const r = recordOf(ev, { tab, ctx, now });
    records.push(r);
    while (records.length > RECORDS_KEEP) { const i = records.findIndex((x) => x.outcome !== 'pending'); records.splice(i < 0 ? 0 : i, 1); }
    return r;
  }
  const r = records.find((x) => x.n === ev.id && x.ctx === (Number(ctx) || 0) && x.outcome === 'pending');
  if (!r) return null;
  if (r.refused) { r.endedAt = Number(now) || 0; r.outcome = 'refused'; return r; } // lane passkey-store-core: the watch refused it (its reason kept)
  r.outcome = ev.outcome; r.endedAt = Number(now) || 0; if (ev.name) r.error = ev.name;
  return r;
}
/** Every pending ceremony of a document that went (a navigation, the tab closed) — the page is no longer waiting. */
function endPending(records, { now = 0, ctx = null } = {}) {
  const out = [];
  for (const r of records || []) if (r.outcome === 'pending' && (ctx == null || r.ctx === ctx)) { r.outcome = 'aborted-by-page'; r.endedAt = now; out.push(r); }
  return out;
}

/** lane passkey-store-core: an autofill (conditional) get waits for a pick by nature — never `passkey_open`, only an ask.
 *  Acceptance r2 of lane passkey-browse-yourself: the ONE rule for «this record is a wait to say» — the verdict and the watch's
 *  For-you scan both read it (an autofill get his page keeps open files no «waiting for a passkey» item either). */
const waitsSaid = (r) => !!r && r.outcome === 'pending' && (!r.conditional || !!r.ask);
/** THE VERDICT over one scope's records: `unknown` (no hook on the page — a browser that predates it), `none`, `pending`
 *  (younger than PENDING_SAID_MS — `sayAt` is when it will be said), or `passkey_open` with THE SENTENCE. */
function passkeyVerdict(records, now, { armed = true, saidMs = PENDING_SAID_MS } = {}) {
  if (!armed) return { state: 'unknown' };
  const pend = (records || []).filter(waitsSaid).sort((a, b) => a.startedAt - b.startedAt);
  const asking = pend.find((r) => r.ask);
  const tabs = new Set(pend.map((r) => String(r.tab || ''))).size;   // B-23e3 (主开发 r12507): how many tabs wait — the view's banner says it, the Cancel ends them all
  if (asking) return { state: PASSKEY_ASK_CODE, record: asking, since: asking.startedAt, rpId: asking.rpId, text: askText(asking), tabs };
  if (!pend.length) {
    const ref = (records || []).filter((r) => r && r.outcome === 'refused' && r.why && r.why !== 'none' && (Number(now) || 0) - r.endedAt < REFUSED_SAID_MS).sort((a, b) => b.endedAt - a.endedAt)[0];
    return ref ? { state: 'refused', record: ref, why: ref.why, rpId: ref.rpId, text: refusedText(ref.why, ref.rpId) } : { state: 'none' };
  }
  const r = pend[0];
  const age = (Number(now) || 0) - r.startedAt;
  if (age < saidMs) return { state: 'pending', record: r, sayAt: r.startedAt + saidMs };
  return { state: PASSKEY_OPEN_CODE, record: r, since: r.startedAt, rpId: r.rpId, text: passkeyText(r), forYou: age >= FOR_YOU_AFTER_MS, tabs };
}
/** THE SENTENCE — the first words of every agent-facing surface while a ceremony is open. */
function passkeyText(r) {
  const rp = rpWord(r && r.rpId) || 'this site';
  const locked = r && r.keyWords ? ` VibeSpace's saved passkeys are locked: ${str(r.keyWords)}.` : ''; // key-file-law-fix: the gate's key refusal
  return `This page is waiting for a passkey (${rp}) and nothing in VibeSpace answers it — cancel it (\`vibespace-browser passkey cancel\`) and use the page's other way in (a recovery code, a password), or ask the user to sign in on their own device.${locked}`;
}
/** lane passkey-store-core (§2.4): the page waits for the owner's card. */
function askText(r) {
  const rp = rpWord(r && r.rpId) || 'this site';
  return `This page is waiting for the owner to allow the passkey for ${rp} (a card is in their For-you tray). Do not retry the click — \`vibespace-browser passkey status\` says when it is answered; \`passkey cancel\` withdraws the request.`;
}
/** B-23e3's last part (主开发 r12513 (3)): THE AGENT'S OWN SENTENCE, the banner's truth — «This page…» only where the tab the
 *  agent's commands act on (`verbTab`: the watch's rememberedTabOf, null = not known) is the one that waits, alone. English, for the
 *  agent (no catalog line). Said on: an acting verb's answer and a read verb's note (the route's pre-check), the verb's long-poll
 *  answer, and `passkey status`. The fact carries the FIRST waiting tab and a count, so several are said as a count beside the first —
 *  never a claim about which of the others the agent's tab is. A sentence not of the two above is handed back untouched. */
const PAGE_WAITS = 'This page is waiting';
function agentPasskeyText(text, { tab = null, tabs = 1, verbTab = null } = {}) {
  const s = String(text == null ? '' : text);
  if (!s.startsWith(PAGE_WAITS)) return s;
  const n = Math.max(1, Math.floor(Number(tabs) || 1));
  const wid = String(tab || '').toUpperCase(), vt = String(verbTab || '').toUpperCase();
  const here = wid && vt ? wid === vt : null;
  if (here === true && n <= 1) return s;
  const head = here === true ? s : (here === false ? 'Another tab of this browser (not the one your commands act on) is waiting' : 'A page of this browser is waiting') + s.slice(PAGE_WAITS.length);
  if (n <= 1) return head;
  return `${head} ${n - 1 === 1 ? 'One more tab of this browser is' : `${n - 1} more tabs of this browser are`} waiting for a passkey too — \`vibespace-browser passkey cancel\` ends them all.`;
}
/** …the same on a passkey BLOCK (the route's replies): its `text` said against the agent's tab, the rest as it is. 主开发 r12583 /
 *  r12586 / r12611: where the hub does NOT know the verb's tab, the block says the NOT-KNOWN form, true for every caller (any CLI
 *  prints it, never «This page…» for a tab that may be another), marked `tabKnown: false`. The hub learns the tab while the driver is
 *  IDLE (follow 4: the CLI's read at its navigation verb's END, handed in that verb's audit), never by a read while a passkey stands. */
function agentPasskeyBlock(b, verbTab) {
  if (!b || (b.state !== PASSKEY_OPEN_CODE && b.state !== PASSKEY_ASK_CODE) || typeof b.text !== 'string') return b;
  const text = agentPasskeyText(b.text, { tab: b.tab, tabs: b.tabs, verbTab });
  const known = !!String(verbTab || '').trim();
  if (!known && text !== b.text) return { ...b, text, tabKnown: false };
  return text === b.text ? b : { ...b, text };
}
/** lane passkey-store-core: the refused ceremony's sentence by reason (the page itself was told NotAllowedError). */
function refusedText(why, rpId) {
  const rp = rpWord(rpId) || 'this site';
  switch (why) {
    case 'no-grant': return `Registering a passkey on ${rp} needs the owner's permission first: run \`vibespace-browser passkey register ${rp}\`, then press the page's button again.`;
    case 'policy-no': return `The owner does not let agents sign in to ${rp} with this passkey — the page was told it was not allowed; use its other way in, or ask the owner.`;
    case 'declined': return `The owner said no to this passkey sign-in on ${rp} — the page was told it was not allowed; ask the owner before you try again.`;
    case 'expired': return `The owner's permission for the passkey on ${rp} was not there in time (no answer within 5 minutes, or a registration permission older than 10 minutes) — the page was told it was not allowed; ask again (\`vibespace-browser passkey register ${rp}\` to register; press the page's button again to sign in).`;
    case 'profile-switch': return `The owner turned passkeys off for agents on this browser profile — ${rp}'s request was refused; use the page's other way in.`;
    // r3261: the passkey store HELD (its file could not be read) — never «no passkey»: an agent told «none» would register a new one or give up the account
    case 'passkeys_unread': return `The passkeys of this browser could not be read right now, so no passkey was offered to ${rp} and none was registered — nothing was lost: VibeSpace reads them again by itself every few minutes. Do not register a new passkey or give up this account: try again in a few minutes (\`vibespace-browser passkey status\` says when they read).`;
    case 'rp-mismatch': return `The page asked for a passkey of ${rp}, which its own address may not use — refused.`;
    case 'withdrawn': return `The user took over the browser — your passkey request on ${rp} was withdrawn.`;
    case 'left': return `The conversation before this one asked for the passkey on ${rp}; that request is over and the page was told it was not allowed. If you need it, press the page's button again.`;   // row B-8656
    case 'expired-waiting': return `The owner's permission to register a passkey on ${rp} ran out (its 10 minutes) while this registration waited its turn — nothing was registered and the page was told it was not allowed; ask again (\`vibespace-browser passkey register ${rp}\`), then press the page's button again.`; // r11
    case 'answered-again': return `While this registration on ${rp} waited its turn, the owner answered a newer card for it — that answer stands, so nothing was registered and the page was told it was not allowed; \`vibespace-browser passkey status\` says whether a registration is allowed now.`; // r10
    // lane passkey-sink: a kernel with `webauthn` — VibeSpace answers the ceremony itself
    case 'webauthn_alg_unsupported': return `${rp} asked for a kind of passkey VibeSpace does not make (it offered no ES256 key type) — the page was told it was not allowed; use its other way in.`;
    case 'webauthn_rp_mismatch': return `The passkey request named ${rp}, which is not the page's own (its address may not use it, or the data to sign names another page) — VibeSpace signed nothing and the page was told it was not allowed.`;
    case 'webauthn_key_locked': return `VibeSpace's saved passkeys cannot be opened right now, so nothing was signed for ${rp} — when the vault is locked a person unlocks it on this instance's page, and the user has already been told (their tray names what is waiting on it): do not ask them to unlock it or for its password. The page was told it was not allowed; press its button again later, or use its other way in.`;
    default: return `The passkey request on ${rp} was refused.`;
  }
}
/** lane passkey-store-core: `passkey register`'s answers. */
function registerText(state, rpId) {
  const rp = rpWord(rpId) || 'this site';
  if (state === 'approved') return `Allowed: register the passkey on ${rp} now — press the page's "create a passkey" button (the permission is good for one passkey for 10 minutes).`;
  if (state === 'rejected') return `The owner said no — do not register a passkey on ${rp}.`;
  if (state === 'expired') return `Nobody answered the card for ${rp} in 5 minutes — ask the owner, then run \`vibespace-browser passkey register ${rp}\` again.`;
  return `A card asking the owner to let you register a passkey on ${rp} is in their For-you tray — \`vibespace-browser passkey status\` says when it is answered.`;
}
/** A verdict as the routes and the CLI carry it (no clock inside; `record` trimmed to what a reader needs). */
function passkeyBlock(v) {
  if (v && v.state === 'refused') return { state: 'refused', why: v.why, rpId: v.rpId, text: v.text }; // lane passkey-store-core
  if (v && v.state === 'unknown') return unknownOf(v); // lane passkey-browse-yourself: a browser the watch cannot see says so — never a bare state a reader prints as nothing (acceptance r1: with its true cause when the watch knows one)
  if (!v || (v.state !== PASSKEY_OPEN_CODE && v.state !== PASSKEY_ASK_CODE)) return v ? { state: v.state } : null;
  const r = v.record;
  return { state: v.state, id: r.id, kind: r.kind, rpId: r.rpId, tab: r.tab, startedAt: r.startedAt, text: v.text, ...(r.ask ? { proposal: r.ask } : {}), ...(Number.isFinite(v.tabs) ? { tabs: v.tabs } : {}) };
}
/** acceptance r1/r2: the unknown block by its cause — `remote` / `refused` (the machine handle's own answer, its words kept) /
 *  `gave-up` (the re-arms stopped: the door is Retry or the next command) / not watched yet. */
function unknownOf(v) {
  const cause = str(v.cause).replace(/\s+/g, ' ').trim().slice(0, 120);
  if (v.why === 'remote') return { state: 'unknown', why: 'remote', text: REMOTE_TEXT };
  if (v.why === 'gave-up') return { state: 'unknown', why: 'gave-up', text: GAVE_UP_TEXT };
  if (v.why === 'refused' && cause) return { state: 'unknown', why: 'refused', cause, text: fill(REFUSED_TEXT, { cause }) };
  if (v.why === 'not-watched') return { state: 'unknown', why: 'not-watched', text: NOT_WATCHED_TEXT }; // acceptance r3
  if (v.why === FIRST_UNSEEN) { const ms = reachedMsOf(v.reachedMs); return { state: 'unknown', why: FIRST_UNSEEN, reachedMs: ms, text: lateText(ms) }; } // B-23e3 road (ii)
  if (v.why === ARM_OWED) return { state: 'unknown', why: ARM_OWED, text: ARM_OWED_TEXT };   // B-23e3 THE OWED ARM (主开发 r10891)
  if (v.why === ARM_FAILED) return { state: 'unknown', why: ARM_FAILED, text: ARM_FAILED_TEXT };
  return { state: 'unknown', text: UNKNOWN_TEXT };
}
const passkeyPasses = (verb) => PASSKEY_PASS_VERBS.includes(str(verb));
const passkeyReads = (verb) => PASSKEY_READ_VERBS.includes(str(verb));
/** THE LOOP VERDICT (the incident's 4× Escape): while a ceremony is open, a verb that would ACT on the page (a key, a click,
 *  typing — the page takes no input under Chrome's window) answers THE SENTENCE instead of acting, every time — `answer`;
 *  a reading verb runs with the sentence first (`note`); the ways out run (`run`). */
function loopVerdict(verb, v) {
  if (!v || (v.state !== PASSKEY_OPEN_CODE && v.state !== PASSKEY_ASK_CODE)) return { act: 'run' };
  if (passkeyPasses(verb)) return { act: 'run' };
  if (passkeyReads(verb)) return { act: 'note', code: v.state, text: v.text };
  return { act: 'answer', code: v.state, text: v.text };
}
function cancelText({ n = 0, rpId = '', kernel = false, failed = 0 } = {}) {
  if (!n && failed) return `VibeSpace could not cancel the page's passkey request (${rpWord(rpId) || 'this site'}) — the page did not take the cancel, so it is still waiting. Closing the tab ends it.`; // B-97ae round 2: said as it is, never «nothing is waiting»
  if (!n) return 'No passkey request is waiting on your browser.';
  const rp = rpWord(rpId) || 'this site';
  // lane passkey-sink: on a kernel with `webauthn` the kernel ends the ceremony — the page sees NotAllowedError (Q4), not AbortError
  const told = kernel ? 'the page was told it was not allowed (NotAllowedError)' : 'the page was told the request was aborted';
  return `Cancelled the page's passkey request (${rp}) — ${told} and takes input again. Use its other way in (a recovery code, a password), or ask the user to sign in on their own device.`;
}
const NONE_TEXT = 'No passkey request is waiting on your browser.';
/** B-23e3 road (ii) (主开发 r9787, r10225 (2)): a tab whose CURRENT document the hook reached late — its first N ms were not watched.
 *  Said only where «none» is said in words (status, cancel) and where a verb met a stuck page; never whose; never that a request
 *  existed: only what is known. `reachedMs` = that document's own age when the hook came in (null when not known) */
const FIRST_UNSEEN = 'first-document-unseen';
const reachedMsOf = (ms) => (Number.isFinite(Number(ms)) && Number(ms) >= 0 && ms !== null ? Math.round(Number(ms)) : null);
/** 主开发 r10547 R4: the words say no «this page» — the status, cancel and the live view read every tab of their scope, and the
 *  first late one's age need not be the page the reader has in mind: «a page in this browser» is true of each */
function lateText(ms) {
  const m = reachedMsOf(ms);
  return `${m === null ? 'The start of a page in this browser was' : `The first ${m} ms of a page in this browser were`} not watched, so a passkey request made then would show no banner and no Cancel. If a page seems stuck, go to another page or close its tab.`;
}
/** 主开发 r10547 M1: THE HOOK'S «reached» ANSWER IS BELIEVED ONLY IN THE SHAPE THIS VERSION'S HOOK GIVES — `{ late, ms }`, else null.
 *  A hook of an older release, found standing by a re-arm after an update, answers a verb it does not know with the number 0 (its
 *  control's last line): that is never read as a fact. The shape's tag is written as a literal inside installHook too (its text is
 *  sent to the page, it reads nothing of this module) — the suite reads the two together */
const REACHED_SHAPE = 'reached@1';
function reachedOf(x) { return x && typeof x === 'object' && !Array.isArray(x) && x.v === REACHED_SHAPE ? { late: x.late === true, ms: reachedMsOf(x.ms) } : null; }
const UNKNOWN_TEXT = 'VibeSpace cannot see passkey requests on this browser (it started before VibeSpace could watch them) — a page that will not move may be waiting for one: navigate elsewhere or close the tab.';
/** B-23e3 THE OWED ARM (主开发 r10891; the lane's ten lines 6 and 7): a tab's hook is not armed for a cause the watch KNOWS, said in its
 *  own words — never UNKNOWN_TEXT's «started before», which stays the tab whose hook never armed for that reason.
 *  ARM_OWED: one of the arm's four calls got no answer within its bound; the arm waits for that answer (nothing is sent again) and goes
 *  on when it comes — said for as long as the browser stays silent. ARM_FAILED: the browser answered the arm's setup with an error
 *  (nothing arms that tab again until it attaches again; a new tab is armed afresh). Both say «a page in this browser» (r10547 R4: the
 *  readers read every tab of their scope) */
const ARM_OWED = 'arm-owed', ARM_FAILED = 'arm-failed';
const ARM_OWED_TEXT = 'VibeSpace cannot see passkey requests on a page in this browser yet — the browser has not answered the setup of its watch there, and a request is not seen until it does. A page that will not move may be waiting for one: navigate elsewhere or close the tab.';
const ARM_FAILED_TEXT = 'VibeSpace could not set up its watch on a page in this browser (the browser answered the setup with an error), so it cannot see passkey requests there — a page that will not move may be waiting for one: navigate elsewhere or close the tab (a new tab is watched afresh).';
// acceptance r1 of lane passkey-browse-yourself: an unwatched browser's TRUE cause, when the watch knows it — never the false «started before»
const REMOTE_TEXT = 'This browser runs on another machine — VibeSpace cannot see its passkey requests from here; a page that will not move may be waiting for one there.';
// acceptance r2: the gave-up line names the door that WORKS — his clicks never re-arm (only Retry, a Browse press or a command does)
const GAVE_UP_TEXT = 'VibeSpace lost its connection to this browser and stopped retrying — it cannot see passkey requests now; a page that will not move may be waiting for one. «Connect again now» in the browser window (or the next command on this browser) connects again.'; // B-346d r1228: the button's own word
const REFUSED_TEXT = 'VibeSpace cannot watch this browser ({cause}) — it cannot see its passkey requests; a page that will not move may be waiting for one.';
/** acceptance r3: no watch is open on this browser and none was refused — before the first arm (a hub just restarted) the cause is
 *  not known, so none is claimed (UNKNOWN_TEXT's «started before» stays the open watch's tab whose hook never armed). */
const NOT_WATCHED_TEXT = 'VibeSpace is not watching this browser right now — it cannot see its passkey requests; a page that will not move may be waiting for one.';

function fill(s, p) { return String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m)); }
/** The live view's banner (ONE button: Cancel) and the chip — `headed`: Chrome's own window is on this computer's desktop.
 *  lane passkey-ui (§2.4 / §2.5): `passkey_ask` = the page waits for the OWNER's card — the banner carries that card's
 *  words and choices (`card`, the same buttons as the tray and the chat; the same approve route). */
/** B-346d (the coordinator's r1505): A PRESS ALWAYS GETS ITS REPLY — what the live view says after «Watch again now» / «Try again
 *  now» / «Connect again now» when the press changed nothing (the cause still holds) or the arm failed: the cause and the press's
 *  time; '' when the fact moved (the line drawn anew is the reply). `ack` = the bridge's passkey-retry-ack ({ ok, changed, error }),
 *  `b` = the present passkey block, `clock` = the press's time as the person reads it. */
function retryReplyWords(ack, b, tIn, { clock = '' } = {}) {
  const t = typeof tIn === 'function' ? (s, p) => tIn(s, p) : fill;
  if (!ack || ack.changed) return '';
  const u = b && b.state === 'unknown' ? b : null;
  // the cause in the PERSON's language, from what is known (r1505's zh picture showed the arm's English error inside the Chinese
  // sentence): the tries stopped ⇒ «its connection was lost»; the arm failed, a refusal, or nothing known ⇒ «no watch could open».
  // The arm's own error text is never the words — the view keeps it as their tip (a detail, for the curious)
  const cause = ack.ok !== false && u && u.why === 'gave-up' ? t('its connection was lost') : t('no watch could open');
  return t('Tried again at {clock}: still cannot watch this browser ({cause}).', { clock: str(clock), cause });
}
/** B-23e3's last part (主开发 r12507): WHAT A PERSON IS TOLD IS TRUE — «this page» only where the tab on show is the one that waits.
 *  `where` is the VIEW's own reading: { here: true (the tab on show waits) | false (another tab of this browser waits) | null (the view
 *  cannot tell its tab on show), label: the waiting tab's NAME as the hub's own watch holds it (主开发 r12545 (1): tabNameOf — its title,
 *  else its host and path; a page's own text, drawn as text, bounded here, never in a journal line), canSwitch: the view has a real act
 *  onto that tab }. `b.tabs` = how many tabs wait (the Cancel ends them all). `door` = the desktop door is drawn under the banner.
 *  A name that says no more than the site in the parentheses is not quoted (r12545 (1)): «another tab of this browser waits» and no
 *  more. The act is TRUE OR ABSENT (r12545 (3)): where the view has none, the note says the tab is not shown in this window and what
 *  this window does offer — never «go to that tab». No `where` (a surface that shows no tab — the For-you item, the CLI, the agent's
 *  sentence) ⇒ null: those words as before. */
function whereWords(b, where, t, ask, rp, door = false) {
  if (!where || typeof where !== 'object') return null;
  const n = Math.max(1, Math.floor(Number(b && b.tabs) || 1));
  const here = where.here === true ? true : where.here === false ? false : null;
  if (here === true && n <= 1) return null;   // the tab on show is the one that waits, alone: the words of today are true
  const named = str(where.label).replace(/\s+/g, ' ').trim().slice(0, 60);
  const tab = nameSaysMore(named, rp) ? named : '';
  const sw = here === false && where.canSwitch === true;
  let title;
  if (here === true) title = ask ? t('This page and {m} more of this browser’s tabs are waiting for you to allow the passkey for {rp}', { m: n - 1, rp }) : t('This page and {m} more of this browser’s tabs are waiting for a passkey ({rp})', { m: n - 1, rp });
  else if (here === false && n > 1) title = tab ? t('{n} tabs of this browser are waiting for a passkey ({rp}); the first is “{tab}”', { n, rp, tab }) : t('{n} tabs of this browser are waiting for a passkey ({rp})', { n, rp });
  else if (here === false && ask) title = tab ? t('Another tab of this browser is waiting for you to allow the passkey for {rp}: “{tab}”', { rp, tab }) : t('Another tab of this browser is waiting for you to allow the passkey for {rp}', { rp });
  else if (here === false) title = tab ? t('Another tab of this browser is waiting for a passkey ({rp}): “{tab}”', { rp, tab }) : t('Another tab of this browser is waiting for a passkey ({rp})', { rp });
  else title = n > 1 ? t('{n} pages of this browser are waiting for a passkey ({rp})', { n, rp }) : ask ? t('A page of this browser is waiting for you to allow the passkey for {rp}', { rp }) : t('A page of this browser is waiting for a passkey ({rp})', { rp });
  let tabNote = '';
  if (here === false && sw) tabNote = t('Show that tab to see its request, or cancel it from here.');
  else if (here === false && ask) tabNote = door ? t('That tab is not shown in this window. You can answer its request here, or find it in the browser’s own window with Open in Desktop.') : t('That tab is not shown in this window. You can answer its request here.');
  else if (here === false) tabNote = door ? t('That tab is not shown in this window. You can cancel its request from here, or find it in the browser’s own window with Open in Desktop.') : t('That tab is not shown in this window. You can cancel its request from here.');
  return {
    title,
    tabNote,
    switchTab: sw ? t('Show that tab') : '',
    cancel: n > 1 ? t('Cancel all {n} passkey requests', { n }) : here === false ? t('Cancel that tab’s passkey request') : '',
  };
}
/** 主开发 r12545 (1): THE WAITING TAB'S NAME, from the hub's own watch ({ title, url } as Chrome's own events keep them): its title
 *  (one line, ≤ 60), else — no title, or a title that is only its address (Chrome's for an untitled page) — its host and path with no
 *  query and no fragment, as a tab strip shows an untitled page; nothing for an address that is not http(s). A page's own text. */
function tabNameOf(x) {
  const title = str(x && x.title).replace(/\s+/g, ' ').trim(), url = str(x && x.url).trim();
  if (title && title !== url && title !== url.replace(/^https?:\/\//, '')) return title.slice(0, 60);
  let u = null; try { u = new URL(url); } catch { u = null; }
  if (!u || (u.protocol !== 'http:' && u.protocol !== 'https:')) return '';
  return (u.host + (u.pathname && u.pathname !== '/' ? u.pathname : '')).slice(0, 60);
}
/** …and whether that name says MORE than the site already in the banner's parentheses (r12545 (1): never the site twice). */
const nameSaysMore = (name, rp) => { const a = str(name).trim().toLowerCase().replace(/^www\./, ''), z = str(rp).trim().toLowerCase().replace(/^www\./, ''); return !!a && a !== z; };
/** 主开发 r12513 (1), A MUST — A PAGE CANNOT MAKE THE BANNER'S BUTTONS UNPRESSABLE. The banner's REBUILD MARK (the live view makes
 *  its buttons again only when it changes) never carries the waiting tab's label: a page's title is its own to change, as often as it
 *  likes, and the view patches the title's text in place. The mark carries what changes the BUTTONS: the request, the card, the
 *  door, whether the tab on show is the waiting one, the view's act onto it, the count. */
function passkeyBannerMark(b, { ask = false, cardId = '', door = false, where = null } = {}) {
  return String((b && b.id) || '') + (ask ? ':ask:' + String(cardId || '') : '') + (door ? ':door' : '') + (where ? `:${where.here}:${where.canSwitch}:${(b && b.tabs) || 1}` : '');
}
function passkeyWords(b, tIn, { headed = false, card = null, display = null, deskDoor = false, temporary = false, where = null } = {}) {
  const t = typeof tIn === 'function' ? (s, p) => tIn(s, p) : fill;
  // lane passkey-browse-yourself: the watch cannot see this browser — the view says so (a quiet line; a Retry press when the re-arms stopped), never nothing
  // B-346d (the coordinator's r1228): the line says what the person can DO, in the words they know («sign-in prompts»), and its
  // button's word names the moment — only where a fresh watch can help (not watched now / the tries stopped / a refusal); a browser
  // on another machine, or one whose tab started before the watch, has no button (closing the tab is the way)
  if (b && b.state === 'unknown') {
    const why = b.why;
    if (why === 'remote') return { unknown: true, title: '', line: t('This browser runs on another machine — VibeSpace cannot see its sign-in prompts from here. If the page seems stuck, close the tab there.'), desktop: '', cancel: '', chip: '', retry: '' };
    if (why === 'gave-up') return { unknown: true, title: '', line: t('VibeSpace lost its connection to this browser and stopped retrying, so it cannot see its sign-in prompts. If the page seems stuck, connect again now, or close the tab.'), desktop: '', cancel: '', chip: '', retry: t('Connect again now') };
    if (why === 'refused' && b.cause) return { unknown: true, title: '', line: t('VibeSpace cannot watch this browser ({cause}), so it cannot see its sign-in prompts. If the page seems stuck, try again now, or close the tab.', { cause: str(b.cause) }), desktop: '', cancel: '', chip: '', retry: t('Try again now') };
    if (why === FIRST_UNSEEN) { const ms = reachedMsOf(b.reachedMs); return { unknown: true, title: '', line: ms === null ? t('The start of a page in this browser was not watched, so a passkey request made then would show no banner and no Cancel. If a page seems stuck, go to another page or close its tab.') : t('The first {ms} ms of a page in this browser were not watched, so a passkey request made then would show no banner and no Cancel. If a page seems stuck, go to another page or close its tab.', { ms: String(ms) }), desktop: '', cancel: '', chip: '', retry: '' }; }   // B-23e3 road (ii): the person's form (r10225 (2)); never whose, never that a request existed
    if (why === 'not-watched') return { unknown: true, title: '', line: t('VibeSpace cannot see this browser’s sign-in prompts right now. If the page seems stuck, watch it again now, or close the tab.'), desktop: '', cancel: '', chip: '', retry: t('Watch again now') };
    // B-23e3 THE OWED ARM (主开发 r10891): the person's forms of the two known causes (r1228's law: what they can DO, «sign-in prompts»);
    // no button — a fresh watch does not make the browser answer, and the failed tab is armed again only when it attaches again
    if (why === ARM_OWED) return { unknown: true, title: '', line: t('VibeSpace cannot see the sign-in prompts of a page in this browser yet: the browser has not answered the setup of its watch there. If the page seems stuck, go to another page or close the tab.'), desktop: '', cancel: '', chip: '', retry: '' };
    if (why === ARM_FAILED) return { unknown: true, title: '', line: t('VibeSpace could not set up its watch on a page in this browser, so it cannot see that page’s sign-in prompts. If the page seems stuck, go to another page or close the tab; a new tab is watched afresh.'), desktop: '', cancel: '', chip: '', retry: '' };
    return { unknown: true, title: '', line: t('VibeSpace cannot see this browser’s sign-in prompts (it started before VibeSpace could watch them). If the page seems stuck, go to another page or close the tab.'), desktop: '', cancel: '', chip: '', retry: '' };
  }
  if (!b || (b.state !== PASSKEY_OPEN_CODE && b.state !== PASSKEY_ASK_CODE)) return null;
  const rp = rpWord(b.rpId) || t('this site');
  if (b.state === PASSKEY_ASK_CODE) {
    const cw = passkeyCardWords(card, tIn);
    const ww = whereWords(b, where, t, true, rp, deskDoor);   // B-23e3 (r12507): «this page» only where the tab on show waits; r12545: the desktop door named where drawn
    return { ask: true, title: ww ? ww.title : t('This page is waiting for you to allow the passkey for {rp}', { rp }), tabNote: ww ? ww.tabNote : '', switchTab: ww ? ww.switchTab : '', line: cw ? `${cw.title}. ${cw.after}` : '', desktop: '', buttons: cw ? cw.buttons : [], cardId: cw ? String(card.id) : '', shown: cw ? String(card.shown || '') : '', cancel: t('Cancel passkey request'), chip: t('page waits for your passkey answer') };
  }
  const w = {
    title: t('This page is waiting for a passkey ({rp})', { rp }),
    // lane ui-needs-a-button (closure 3, browser-live-13): a TEMPORARY browser (a conversation's own — no saved profile) has no
    // profile and no passkey settings to open: its line says where its passkeys live (with the conversation; its record's removal
    // drops them — browser-keeper removeProfile → passkeyDrop) and no door is promised
    line: temporary ? t('This temporary browser keeps its passkeys with this conversation; they are removed with it. Cancel the request to use the page’s other way in, or sign in on your own device; a new passkey is registered only after you allow it.')
      : t('Cancel the request to use the page’s other way in, or sign in on your own device. A kept passkey signs in by this profile’s passkey settings; a new one is registered only after you allow it.'),
    settings: temporary ? '' : t('Passkey settings…'), // lane ui-needs-a-button (browser-live-13): the door the line names, beside Cancel
    // lane passkey-browse-yourself: a browser on a VIRTUAL display (the attach road) — the sentence names the display and the ways in
    desktop: headed ? (display ? t(DOORS_WORDS, { display: str(display).slice(0, 40), rp }) : t('Chrome\'s own passkey window is open on this computer\'s desktop — it does not show in this view.')) : '',
    cancel: t('Cancel passkey request'),
    chip: t('page waits for a passkey'),
  };
  // the .367 seam (× desktop-x-seat-browser, the integrator's ruling 10-31): the live view draws x-seat's «Open in Desktop» door
  // under this banner (`deskDoor`) ⇒ the sentence drops its Desktop clause — ONE door to Chrome's window, never two
  if (deskDoor && headed && display) w.desktop = t(DOORS_DOOR_WORDS, { display: str(display).slice(0, 40), rp });
  const ww = whereWords(b, where, t, false, rp, deskDoor);   // B-23e3 (r12507): «this page» only where the tab on show waits; the Cancel says whose request it ends
  if (ww) { w.title = ww.title; w.tabNote = ww.tabNote; w.switchTab = ww.switchTab; if (ww.cancel) w.cancel = ww.cancel; }
  return w;
}
/** lane passkey-browse-yourself (the owner, 2026-10-30 «还是没有 passkey 提示»): a HEADED browser on a virtual display — Chrome's
 *  own passkey window is THERE (tab-modal in the browser's window, measured): the sentence names that display and every way
 *  in. The banner's line and the For-you item's first detail line are this one literal (zh + ja entries). */
const DOORS_WORDS = 'Chrome\'s own passkey window is on the virtual display {display} — open it from Desktop to use a phone\'s passkey (the QR), or use the site\'s other method, or register a passkey for this site in this profile first (vibespace-browser passkey register {rp})';
/** the .367 seam: DOORS_WORDS without its Desktop clause — the live view's banner while x-seat's door is drawn under it (zh + ja). */
const DOORS_DOOR_WORDS = 'Chrome\'s own passkey window is on the virtual display {display} — or use the site\'s other method, or register a passkey for this site in this profile first (vibespace-browser passkey register {rp})';
/** The For-you item (origin browser; ONE per (profile, rpId); resolved by itself when the request ends). Literal keys. */
const FOR_YOU_WORDS = Object.freeze({
  text: 'A page in the agent\'s browser is waiting for a passkey ({rp})',
  detail: 'A site this profile keeps no passkey for offers its own other ways in; a kept passkey signs in by the policy you set in the Agent browser panel; a new one is registered only after you allow it. Cancel the request in the live view (or the agent runs `vibespace-browser passkey cancel`), then use the page\'s other way in.',
});
/** lane passkey-ui (§2.5): THE PASSKEY CARD's words — the SAME card in the For-you tray, the chat and the live banner. Who
 *  asks for what, what the agent may do AFTER the answer, the card's choices in order (the first = the primary), and a
 *  decided card's outcome + the policy now in force. `card` = browser-passkey-store's proposalCard (peer-controlled
 *  rpId / user names: every surface puts these words through textContent or escHtml). */
const CHOICE_WORDS = Object.freeze({ once: 'Allow once', always: 'Always allow', no: 'Not now', never: 'Never' });
/** r10: HH:MM on the reader's own clock (a card is drawn where the owner reads it). */
const clockOf = (at) => { const d = new Date(Number(at) || 0); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
function passkeyCardWords(card, tIn) {
  if (!card || card.type !== 'passkey') return null;
  const t = typeof tIn === 'function' ? (s, p) => tIn(s, p) : fill;
  const rp = rpWord(card.rpId) || t('this site');
  const k0 = Array.isArray(card.keys) && card.keys[0] ? card.keys[0] : null;
  const user = str((card.user && (card.user.name || card.user.displayName)) || (k0 && (k0.userName || k0.displayName)) || '').slice(0, 64);
  const profile = str(card.profile || card.profileId || '').slice(0, 80);
  const reg = card.kind === 'register';
  const title = reg
    ? (user ? t('{profile} wants to register a passkey on {rp} for {user}', { profile, rp, user }) : t('{profile} wants to register a passkey on {rp}', { profile, rp }))
    : (user ? t('{profile} wants to sign in to {rp} with {user}\'s passkey', { profile, rp, user }) : t('{profile} wants to sign in to {rp} with a passkey', { profile, rp }));
  const after = reg
    ? t('After this the agent can create ONE passkey on {rp} in the next 10 minutes; it stays sealed in this VibeSpace and each sign-in with it asks you first.', { rp })
    : (user ? t('After this the agent can sign in to {rp} as {user} until you change the policy.', { rp, user }) : t('After this the agent can sign in to {rp} with this passkey until you change the policy.', { rp }));
  const open = card.state === 'open';
  const buttons = open ? (Array.isArray(card.choices) ? card.choices : []).filter((c) => CHOICE_WORDS[c]).map((c, i) => ({ choice: c, label: t(CHOICE_WORDS[c]), primary: i === 0 })) : [];
  let outcome = '';
  if (card.state === 'answered') {
    const a = card.answer;
    outcome = a === 'always' ? t('Always allowed — the policy for this passkey is now: allow.')
      : a === 'never' ? t('Never — the policy for this passkey is now: never.')
      : a === 'once' ? (reg ? (card.withdrawnBy === 'went-on' ? t('Allowed once — not used before its window went on with another conversation; nothing was registered with it.') : card.withdrawnAt ? t('Allowed once — withdrawn by your later answer at {time}; nothing was registered with it.', { time: clockOf(card.withdrawnAt) }) : t('Allowed once — the agent may register the passkey now (for 10 minutes).')) : t('Allowed once — this sign-in went through; the policy stays: ask each time.'))
      : (reg ? t('Not now — nothing was registered.') : t('Not now — this sign-in was refused; the policy stays: ask each time.'));
  } else if (card.state === 'expired') outcome = t('Expired — nobody answered in time; nothing was allowed.');
  else if (card.state === 'withdrawn') outcome = t('Withdrawn — the request ended before an answer; nothing was allowed.');
  return { title, after, buttons, outcome, open, rp, user, profile, kind: reg ? 'register' : 'sign-in' };
}
/** key-file-law-fix (verify r1 F1): the passkey KEY FILE refused (src/key-file.js codes) — ONE For-you line naming the file and
 *  the refusal (the key-file law's own words, src/lib/key-file-words.js), the detail = what it means for passkeys. */
const KEY_WORDS = Object.freeze({
  'key-missing': 'Key file {file} is missing — restore it from a backup',
  'key-malformed': 'Key file {file} is damaged — restore it from a backup; nothing was replaced',
  'key-unreadable': 'Key file {file} could not be read ({code}) — no new key was made',
  detail: 'The agent browser\'s saved passkeys are sealed under this key: until it is back, a sign-in goes on without them and a new passkey is not kept.',
});
function keyForYouItem(r) {
  const m = /^(key-missing|key-malformed|key-unreadable)(?::([A-Za-z0-9_]+))?$/.exec(str(r && r.code));
  if (!m) return null;
  const file = str(r.file) || 'the key file', key = KEY_WORDS[m[1]], params = m[1] === 'key-unreadable' ? { file, code: m[2] || '?' } : { file };
  return { text: fill(key, params), detail: KEY_WORDS.detail, urgency: 'high', i18n: { text: { key, params }, detail: [{ key: KEY_WORDS.detail }] } };
}
// B-97ae walk (b) + round 2: a lent key a clean-up could not take back — SEEN still there (the server log names the missed steps),
// or not checkable (the browser did not answer the look). The person is told which tab (its name made by the watch: the title
// cleaned, else the origin) and that closing it removes the key (a closed tab takes its virtual authenticator with it —
// measured, test-browser-passkey-chrome S12). Past a few tabs of one browser, ONE item counts the rest. Each item carries its
// producer's identity (`itemKey`): a re-file is the same item, and the watch resolves it when the leftover ends.
const LEFT_WORDS = Object.freeze({
  text: 'The passkey VibeSpace lent to the tab «{tab}» could not be taken back — close that tab',
  detail: 'VibeSpace lends a saved passkey to one tab for one sign-in and takes it back when the sign-in ends. This time it is still on that tab, so that tab may still sign in with it without asking. Closing the tab removes it.',
  uncheckedText: 'VibeSpace could not check whether the passkey it lent to the tab «{tab}» was taken back — close that tab',
  uncheckedDetail: 'VibeSpace lends a saved passkey to one tab for one sign-in and takes it back when the sign-in ends. This time the browser did not answer, so whether that tab can still sign in with it could not be checked. Closing the tab removes it.',
  uvText: 'VibeSpace could not turn off user verification on the tab «{tab}» after a passkey sign-in — close that tab',
  uvDetail: 'VibeSpace turns user verification on for a tab only while it lends a saved passkey for one sign-in. The passkey is gone from that tab, but the browser kept user verification on. Closing the tab ends it.',
  refusedLookDetail: 'VibeSpace lends a saved passkey to one tab for one sign-in and takes it back when the sign-in ends. This time the browser refused to show what the tab holds, so whether that tab can still sign in with it could not be checked. Closing the tab removes it.',
  moreText: 'The passkeys VibeSpace lent to more tabs ({n}) could not be taken back or checked — close those tabs',
  moreDetail: 'VibeSpace lends a saved passkey to one tab for one sign-in and takes it back when the sign-in ends. On these tabs the browser kept it or did not answer. Closing a tab removes it; the server log names each tab.',
});
function leftForYouItem({ tab = '', unchecked = false, uvOnly = false, itemKey = null } = {}) {
  // round 3: a UV left on with no key is its own words; a look the browser REFUSED is not one it did not answer (two facts, two words)
  const t = str(tab).trim().slice(0, 80) || 'this tab';
  const text = unchecked ? LEFT_WORDS.uncheckedText : uvOnly ? LEFT_WORDS.uvText : LEFT_WORDS.text;
  const detail = unchecked === 'refused' ? LEFT_WORDS.refusedLookDetail : unchecked ? LEFT_WORDS.uncheckedDetail : uvOnly ? LEFT_WORDS.uvDetail : LEFT_WORDS.detail;
  return { text: fill(text, { tab: t }), detail, urgency: 'high', ...(itemKey ? { itemKey: str(itemKey) } : {}), i18n: { text: { key: text, params: { tab: t } }, detail: [{ key: detail }] } };
}
function leftMoreItem({ n = 0, itemKey = null } = {}) {
  const c = Math.max(1, Number(n) || 0);
  return { text: fill(LEFT_WORDS.moreText, { n: c }), detail: LEFT_WORDS.moreDetail, urgency: 'high', ...(itemKey ? { itemKey: str(itemKey) } : {}), i18n: { text: { key: LEFT_WORDS.moreText, params: { n: c } }, detail: [{ key: LEFT_WORDS.moreDetail }] } };
}
function forYouItem(b, { label = '', display = null } = {}) {
  const rp = rpWord(b && b.rpId) || 'this site';
  // lane passkey-browse-yourself: a headed browser on a virtual display ⇒ the first line names it and the ways in (the banner's words)
  const doors = display ? { key: DOORS_WORDS, params: { display: str(display).slice(0, 40), rp } } : null;
  return {
    text: fill(FOR_YOU_WORDS.text, { rp }) + (label ? ` — ${str(label).slice(0, 80)}` : ''),
    detail: (doors ? fill(doors.key, doors.params) + '\n' : '') + FOR_YOU_WORDS.detail,
    i18n: { text: { key: FOR_YOU_WORDS.text, params: { rp } }, detail: [...(doors ? [doors] : []), { key: FOR_YOU_WORDS.detail }] }, // lane passkey-ui: detail = an array of lines (user-todos normalizeI18n refused the object)
  };
}

/** THE HOOK — runs in the page's MAIN world: before any page script of a new document (`Page.addScriptToEvaluateOnNewDocument`),
 *  in a document already there only when the watch finds no hook of ours in it (`Runtime.evaluate`); stringified, so it
 *  references nothing outside itself. `G` = the global, `cfg` = {binding, key} (both minted per ARM, never per profile).
 *  · the binding (`Runtime.addBinding`) is captured into the closure and DELETED from the global — the page finds nothing;
 *  · `get` / `create` on CredentialsContainer.prototype are replaced keeping the native descriptor's flags (a WebIDL
 *    operation is enumerable/writable/configurable — new flags would be the fingerprint), `this` and every argument
 *    passed through; only a publicKey ceremony is touched (password / federated / conditional-mediation autofill —
 *    which never blocks the page — go straight to the native function);
 *  · a ceremony's options reach the native call as `Object.create(options, {signal})` — every member the caller set is
 *    read through the prototype chain (WebIDL dictionaries read with [[Get]]), the signal = the caller's own composed
 *    with a product-held AbortController (AbortSignal.any, else a relay);
 *  · the registry lives in this closure. THE CANCEL: the watch calls `ctl` (below) with (key, 'cancel'); the closure aborts
 *    every pending controller, the native promise rejects with AbortError.
 *  · lane passkey-prewrap-fix (passkey-verify lens ②): THE WATCH REACHES THIS CLOSURE BY OBJECT IDENTITY, NEVER THROUGH THE
 *    SLOT, AND NEVER BY TEXT. The slot stays `configurable` (a locked slot would be the fingerprint), so whatever sits at
 *    `CredentialsContainer.prototype.get` may be the page's — the wrappers take NO control verbs at all. `ctl` lives in a
 *    PRIVATE FIELD stamped on the prototype under the profile's random slot name (hookSource writes it in): page script can
 *    neither read nor enumerate a private field, nor make one without its name; the watch reads it with
 *    `Runtime.getProperties` (privateProperties) and calls it with `Runtime.callFunctionOn` (CTL_FN / REARM_FN). A RE-ARM
 *    (the watch's new socket) hands THAT `ctl` the new binding + the new key and `retake`s the slot when the page put its
 *    own function there (ours back; `hook-displaced`). The key is minted per arm — an old one is refused after a re-arm. */
function installHook(G, cfg) {
  'use strict';
  // lane passkey-binding-isolated (B-7c9a): the hook NEVER holds a privileged global binding — on a live-document re-arm a
  // page polling global names grabbed the arm binding and could forge trace / card events (§2.8 residual). It reports by
  // dispatching a per-profile SECRET-named CustomEvent on `document` (natives captured here, before any page script); the
  // real `Runtime.addBinding` binding lives only in an ISOLATED WORLD (installReporter), off the page's main-world global
  // for good, and that reporter forwards the event's detail to it.
  if (!G.CredentialsContainer || !G.AbortController || !G.CustomEvent || !G.document || !G.EventTarget) return false;
  const proto = G.CredentialsContainer.prototype;
  const CE = G.CustomEvent, dispatch = G.EventTarget.prototype.dispatchEvent, chan = String(cfg.chan || '');
  // B-23e3 shape A (主开发 r9945): THE ONE DISPATCH LINE's document. A window kept through a same-origin navigation (a popup's empty
  // document → its page) keeps this realm and this wrapper, while the document it captured goes dead as a channel (row 2821): the
  // watch re-points it with the «doc» verb. THE SEAM of a later window channel: this line and the reporter's one listen line
  let doc = G.document, quiet = false;   // quiet: an INNER wrapper of the same arm passes straight through, saying nothing («quiet»)
  if (typeof dispatch !== 'function' || !chan) return false;
  const send = (payload) => { try { dispatch.call(doc, new CE(chan, { detail: payload, bubbles: false })); } catch (e) { /* the reporter's world went */ } };
  // taken here — in a new document before any page script — so `retake` and the reports never use what a page replaced later
  const gopd = G.Object.getOwnPropertyDescriptor, defp = G.Object.defineProperty, enc = G.JSON.stringify;
  const passApply = G.Reflect.apply;   // r10006 small (5): the quiet pass-through's apply, taken here like every native above
  const AC = G.AbortController, AS = G.AbortSignal;
  const nowMs = G.Date && typeof G.Date.now === 'function' ? G.Date.now.bind(G.Date) : () => 0; // acceptance r1: a pending ceremony's age (`pending`)
  // B-23e3 road (ii) (主开发 r9787 (4)): a hook put into a document ALREADY RUNNING (the arm's reach) keeps that document's own age at the
  // moment it came in, read in the document's own realm — its first ms were not watched; null for a hook the new-document script put
  // in before any page script. A re-armed watch (a restarted hub) asks it back («reached»)
  // 主开发 r10547: a clock the page broke (a throw, or no number) gives no age — the hook still goes in, and the words with none are said
  let reachedAt = null;
  if (cfg.late) { try { const n = G.performance && typeof G.performance.now === 'function' ? Number(G.performance.now()) : NaN; reachedAt = n >= 0 && n < 1e12 ? Math.round(n) : null; } catch (e) { reachedAt = null; } }
  const reg = new Map();
  let seq = 0, tell = send, key = String(cfg.key || '');
  let busy = null;      // hold mode: a released ceremony in flight (+ the watch's drain) — a later one of this document queues behind it
  // (acceptance r2 of lane passkey-browse-yourself: never behind one the watch PASSED — `pass` = handed to Chrome as is, no key loaded:
  //  the person's AUTOFILL get, open as long as the page is. Acceptance r3, MEASURED on real Chrome: Chrome takes ONE WebAuthn request
  //  per page at a time — a modal get while an autofill get is open is refused with OperationError in ~20 ms and the autofill one
  //  stays open. So the hook OWNS the autofill request it passes on (its own signal is in the native call) and ends it when a request
  //  that is not an autofill one starts on the page — `supersede` below)
  let drainedFn = null;
  const say = (o) => { try { tell(enc(o)); } catch (e) { /* the watch went */ } };
  const err = (name, msg) => { try { return new G.DOMException(msg, name); } catch (e) { const x = new Error(msg); x.name = name; return x; } };
  const both = (a, b) => {
    if (AS && typeof AS.any === 'function') return AS.any([a, b]);
    const c = new AC();
    const relay = (s) => () => { if (!c.signal.aborted) c.abort(s.reason); };
    for (const s of [a, b]) { if (s.aborted) { relay(s)(); break; } s.addEventListener('abort', relay(s), { once: true }); }
    return c.signal;
  };
  const rpOf = (kind, pk) => { try { const v = kind === 'create' ? (pk.rp && pk.rp.id) : pk.rpId; return typeof v === 'string' && v ? v : String((G.location && G.location.hostname) || ''); } catch (e) { return ''; } };
  const b64u = (v) => { try { const u = v instanceof ArrayBuffer ? new Uint8Array(v) : new Uint8Array(v.buffer, v.byteOffset, v.byteLength); let b = ''; for (let i = 0; i < u.length && i < 1024; i++) b += String.fromCharCode(u[i]); return G.btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return ''; } };
  const fields = (kind, pk, mediation) => {
    const o = {};
    try { o.uv = String((kind === 'create' ? pk.authenticatorSelection && pk.authenticatorSelection.userVerification : pk.userVerification) || 'preferred'); } catch (e) { /* */ }
    try { if (kind === 'get' && Array.isArray(pk.allowCredentials)) o.allow = pk.allowCredentials.slice(0, 20).map((c) => b64u(c && c.id)).filter(Boolean); } catch (e) { /* */ }
    try { if (kind === 'create' && pk.user) o.user = { name: String(pk.user.name || '').slice(0, 64), displayName: String(pk.user.displayName || '').slice(0, 64) }; } catch (e) { /* */ }
    try { o.origin = String(G.location.origin || ''); } catch (e) { /* */ }
    if (mediation === 'conditional') o.mediation = 'conditional';
    return o;
  };
  /** Acceptance r3 of lane passkey-browse-yourself (Chrome refuses a second WebAuthn request while an autofill one is open —
   *  measured): a request that is not an autofill one ENDS this document's open autofill requests first — a held one is rejected
   *  in-page (never sent to Chrome), one in flight is aborted through the hook's own signal; the page's conditional promise rejects
   *  with AbortError, as the WebAuthn spec has a page do itself. → the native settles the new request waits for (bounded).
   *  Called at the request's call, its start and its release (r5: an autofill one that started while it was held). */
  const supersede = () => { const out = []; for (const r of reg.values()) if (r.cond && !r.ctl.signal.aborted) { r.superseded = true; r.ctl.abort(); if (r.native) out.push(r.native); } return out; };
  /** The watch's verbs on a held ceremony (through `ctl` only). */
  const control = (verb, id) => {
    if (verb === 'cancel') { let n = 0; for (const r of reg.values()) if (!r.ctl.signal.aborted) { r.cancelled = true; r.ctl.abort(); n++; } return n; }
    if (verb === 'drained') { const f = drainedFn; drainedFn = null; if (f) f(); return 1; }
    if (verb === 'reached') return { v: 'reached@1', late: !!cfg.late, ms: reachedAt };   // B-23e3 road (ii), r10547 M1: in this version's own shape (REACHED_SHAPE) — an older hook answers 0
    // acceptance r1 of lane passkey-browse-yourself (rule 4): what this document is ALREADY waiting on — a re-armed watch (a new
    // socket, a restarted hub) records it with its age, so a page waiting since before the arm is said too
    // acceptance r2: the FULL start event the live road said (mediation, origin, allow …) — an autofill get stays an autofill get
    if (verb === 'pending') { const out = []; for (const [n, r] of reg) if (!r.ctl.signal.aborted && out.length < 8) out.push({ ...(r.start || { ev: 'start', id: n, kind: r.kind, rpId: r.rp }), age: Math.max(0, nowMs() - r.at), held: !!r.held }); return out; }
    const r = reg.get(Number(id));
    if (!r || !r.held) return 0;
    if (verb === 'wait') { r.arm(); return 1; }
    if (verb === 'refuse') { r.fail(err('NotAllowedError', 'The operation either timed out or was not allowed.'), 'refused'); return 1; }
    if (verb === 'release' || verb === 'pass') { r.release(verb === 'pass'); return 1; } // acceptance r2: `pass` holds no queue (above)
    return 0;
  };
  const mine = {}; // kind → our wrapper + the native slot's flags (what `retake` puts back)
  /** The page's own function in our slot ⇒ ours back; a slot the page made non-configurable stays the page's (said, not fought). */
  const retake = () => {
    const out = { displaced: [], kept: [] };
    for (const kind of ['get', 'create']) {
      const m = mine[kind];
      let d = null; try { d = m ? gopd(proto, kind) : null; } catch (e) { d = null; }
      if (!m || (d && d.value === m.fn)) continue;
      out.displaced.push(kind);
      try { if (d && !d.configurable) throw new Error('fixed'); defp(proto, kind, { value: m.fn, writable: m.writable, enumerable: m.enumerable, configurable: m.configurable }); } catch (e) { out.kept.push(kind); }
    }
    return out;
  };
  /** THE CONTROL — reachable only through the private field (the watch's CDP call; `this` there = this function). `rebind`
   *  = a re-arm: the new binding + the new key (reaching `ctl` IS the proof — the old key is not needed and dies here). */
  const ctl = function (k, verb, a, b) {
    if (verb === 'rebind') { if (typeof b === 'string' && b) key = b; return retake(); } // lane passkey-binding-isolated: send is a stable CustomEvent dispatch; a re-arm only re-keys + retakes
    if (typeof k !== 'string' || !k || k !== key) return -2;
    // B-23e3 shape A: «stale» — the document this wrapper speaks to is no longer its window's (a kept window moved on); «outer» — is THIS install's wrapper the one now standing on the prototype (a kept window holds one per empty
    // document it had); «doc» — re-point the dispatch to the document now current; «quiet» — an inner wrapper says nothing again
    if (verb === 'stale') { try { return doc !== G.document ? 1 : 0; } catch (e) { return 0; } }   // its document is no longer this window's: a kept window
    if (verb === 'outer') { try { const d = gopd(proto, 'get'); return d && mine.get && d.value === mine.get.fn ? 1 : 0; } catch (e) { return 0; } }
    if (verb === 'doc') { try { doc = G.document; return 1; } catch (e) { return 0; } }
    if (verb === 'quiet') { quiet = true; return 1; }
    return control(String(verb), a);
  };
  const wrap = (kind) => {
    const desc = gopd(proto, kind);
    if (!desc || typeof desc.value !== 'function') return;
    const native = desc.value;
    const hooked = { [kind](...args) {
      if (quiet) return passApply(native, this, args);   // B-23e3 shape A: an inner wrapper of the same arm — the outer one says it
      const opts = args[0];
      let pk = null, mediation = null, callerSignal = null;
      try { pk = opts && typeof opts === 'object' ? opts.publicKey : null; mediation = opts && opts.mediation; callerSignal = opts && opts.signal ? opts.signal : null; } catch (e) { pk = null; }
      if (!pk || typeof pk !== 'object' || (mediation === 'conditional' && !cfg.hold)) return Reflect.apply(native, this, args);
      const id = ++seq;
      const ctl = new AC();
      const rec = { ctl, cancelled: false, held: false, kind, rp: rpOf(kind, pk), at: nowMs(), start: null, cond: mediation === 'conditional', native: null, superseded: false };
      const signal = callerSignal ? both(callerSignal, ctl.signal) : ctl.signal;
      const pass = [Object.create(opts, { signal: { value: signal, enumerable: true } }), ...args.slice(1)];
      const ended = (e) => (rec.cancelled ? 'cancelled' : ((callerSignal && callerSignal.aborted) || rec.superseded ? 'aborted-by-page' : (e ? 'error' : 'ok'))); // acceptance r3: an autofill request the page's next one ended = the page's own move
      if (!cfg.hold) {
        rec.start = { ev: 'start', id, kind, rpId: rec.rp };
        reg.set(id, rec);
        say(rec.start);
        const done = (outcome, name) => { reg.delete(id); say({ ev: 'end', id, outcome, name }); };
        let p;
        try { p = Reflect.apply(native, this, pass); } catch (e) { done('error', e && e.name); throw e; }
        Promise.resolve(p).then(() => done('ok'), (e) => done(ended(e), String((e && e.name) || 'Error')));
        return p;
      }
      // lane passkey-store-core: HOLD — the native call waits for the watch's verdict (the store's key is loaded into the
      // tab's empty authenticator only on `release`); no verdict in cfg.holdMs ⇒ rejected in-page (P0 ④: never the native call)
      const self = this;
      const ending = rec.cond ? [] : supersede(); // acceptance r3: ONE request per page — the open autofill one ends first (above)
      return new Promise((resolve, reject) => {
        let timer = null;
        const done = (outcome, name) => { if (!reg.has(id)) return; reg.delete(id); if (timer) clearTimeout(timer); say({ ev: 'end', id, outcome, name }); };
        rec.fail = (e, outcome) => { if (!rec.held) return; rec.held = false; done(outcome, e && e.name); reject(e); };
        rec.arm = () => { if (timer) clearTimeout(timer); timer = setTimeout(() => rec.fail(err('NotAllowedError', 'The operation either timed out or was not allowed.'), 'error'), Number(cfg.holdMs) || 1500); };
        rec.release = (plain = false) => {
          rec.held = false; if (timer) clearTimeout(timer);
          let settle = null; const mine = new Promise((r) => { settle = r; }); if (!plain) busy = mine;
          const after = () => { if (plain) return settle(); /* it held no queue — nor the watch's drain of the one that does */ new Promise((r) => { drainedFn = r; setTimeout(r, 300); }) /* the watch serializes a tab's ceremonies itself; this only spares a dead watch's page */.then(() => { if (busy === mine) busy = null; settle(); }); };
          const go = () => {
            let p;
            try { p = Reflect.apply(native, self, pass); } catch (e) { done('error', e && e.name); reject(e); after(); return; }
            rec.native = Promise.resolve(p).then(() => {}, () => {}); // acceptance r3: what a later request waits for once it ended this one
            Promise.resolve(p).then((v) => { done('ok'); resolve(v); after(); }, (e) => { done(ended(e), String((e && e.name) || 'Error')); reject(e); after(); });
          };
          // acceptance r3: Chrome's own request ended before this one is made (the autofill request it superseded settles at once
          // on its abort; the bound only spares a page whose native never settles)
          if (!rec.cond) ending.push(...supersede()); // r5 (acceptance r4 minor 2): an autofill request that started while this one was HELD (the watch's verdict pending) ends too
          if (ending.length) Promise.race([Promise.all(ending), new Promise((r) => setTimeout(r, 1000))]).then(go); else go();
        };
        signal.addEventListener('abort', () => rec.fail(signal.reason && typeof signal.reason === 'object' ? signal.reason : err('AbortError', 'The operation was aborted.'), rec.cancelled ? 'cancelled' : 'aborted-by-page'), { once: true });
        const start = () => {
          if (signal.aborted) { reject(signal.reason && typeof signal.reason === 'object' ? signal.reason : err('AbortError', 'The operation was aborted.')); return; }
          if (!rec.cond) ending.push(...supersede()); // acceptance r3: an autofill request that started while this one queued ends too
          rec.held = true; rec.start = { ev: 'start', id, kind, rpId: rec.rp, ...fields(kind, pk, mediation) }; reg.set(id, rec);
          say(rec.start);
          rec.arm();
        };
        if (busy) busy.then(start, start); else start();
      });
    } }[kind];
    mine[kind] = { fn: hooked, writable: desc.writable, enumerable: desc.enumerable, configurable: desc.configurable };
    defp(proto, kind, { value: hooked, writable: desc.writable, enumerable: desc.enumerable, configurable: desc.configurable });
  };
  // THE STAMP first (no stamp ⇒ no wrapper: a held ceremony nobody can release would hang the page): `ctl` in a private
  // field of the prototype — the base constructor returns the prototype itself, so the field lands on it
  try { class Base { constructor(o) { return o; } } class Stamp extends Base { #vsPasskeyCtl; constructor(o) { super(o); this.#vsPasskeyCtl = ctl; } } new Stamp(proto); } catch (e) { return false; }
  wrap('get'); wrap('create');
  if (typeof cfg.expose === 'function') cfg.expose(ctl); // PURE tests only — the injected cfg is JSON (never a function)
  return true;
}
/** lane passkey-prewrap-fix: the private field's name in installHook's text — hookSource writes the profile's slot name over it. */
const SLOT_MARK = '#vsPasskeyCtl';
const slotName = (slot) => (/^[A-Za-z][A-Za-z0-9_]{7,63}$/.test(str(slot)) ? '#' + str(slot) : SLOT_MARK);
/** The script the watch injects (one per arm; the same text evaluated into a document that has no hook of ours yet). */
function hookSource({ chan, key, slot = '', hold = false, holdMs = HOOK_HOLD_MS, late = false }) { return `;(${installHook.toString().split(SLOT_MARK).join(slotName(slot))})(globalThis, ${JSON.stringify({ chan: str(chan), key: str(key), ...(hold ? { hold: true, holdMs: Number(holdMs) || HOOK_HOLD_MS } : {}), ...(late ? { late: true } : {}) })});`; }   // late: put into a document already running (B-23e3 road (ii))
/** lane passkey-binding-isolated: the ISOLATED-WORLD reporter — it, not the page's main world, holds the real
 *  `Runtime.addBinding` binding (armed with `executionContextName`, so the name never lands on the page's global). It
 *  grabs the binding from its own world's global, drops the name, and forwards the hook's secret-named CustomEvent detail
 *  to it. Runs in the named world — new documents via addScriptToEvaluateOnNewDocument({worldName}), a live document on a
 *  re-arm via createIsolatedWorld + evaluate. A page can neither enter this world nor guess the channel, so it can no
 *  longer see the binding name nor forge trace / card events. */
function installReporter(G, cfg) {
  'use strict';
  const send = G[cfg.binding];
  try { delete G[cfg.binding]; } catch (e) { /* this world is page-unreachable; a name left here is harmless */ }
  if (typeof send !== 'function' || !G.document || !G.EventTarget) return false;
  const add = G.EventTarget.prototype.addEventListener, chan = String(cfg.chan || '');
  if (typeof add !== 'function' || !chan) return false;
  try { add.call(G.document, chan, function (e) { try { send(e && e.detail); } catch (x) { /* */ } }); } catch (e) { return false; }
  return true;
}
function reporterSource({ binding, chan }) { return `;(${installReporter.toString()})(globalThis, ${JSON.stringify({ binding: str(binding), chan: str(chan) })});`; }
/** lane passkey-prewrap-fix: the watch's calls on the `ctl` it found by identity (`Runtime.callFunctionOn`, `this` = ctl) — a
 *  direct call (never `Function.prototype.call`, the page's to replace). CTL = a verb with this arm's key: `cancel`, the
 *  verdict on a held ceremony (`release` | `refuse` | `wait` — the ask's heartbeat), `drained` (the authenticator is empty
 *  again). REARM = this arm's binding taken off the global in the same step + the new key; answers `retake`'s {displaced, kept}. */
const CTL_FN = 'function (k, v, a) { return this(k, v, a); }';
const REARM_FN = 'function (k) { return this("", "rebind", null, k); }'; // lane passkey-binding-isolated: the binding is isolated-world; a re-arm hands the main-world ctl only the fresh key
/** The hook's in-page deadline (P0 ④: after the watch's socket goes the native get hangs past the page's own timeout). */
const HOOK_HOLD_MS = 1500;

module.exports = {
  passkeyCardWords, CHOICE_WORDS, // lane passkey-ui
  PASSKEY_OPEN_CODE, PASSKEY_ASK_CODE, REFUSED_SAID_MS, HOOK_HOLD_MS, KINDS, OUTCOMES, PENDING_SAID_MS, FOR_YOU_AFTER_MS, RECORDS_KEEP, PASSKEY_PASS_VERBS, PASSKEY_READ_VERBS,
  NONE_TEXT, UNKNOWN_TEXT, REMOTE_TEXT, GAVE_UP_TEXT, REFUSED_TEXT, NOT_WATCHED_TEXT, FOR_YOU_WORDS, DOORS_WORDS, DOORS_DOOR_WORDS, waitsSaid,
  FIRST_UNSEEN, lateText, reachedMsOf, REACHED_SHAPE, reachedOf,   // B-23e3 road (ii); r10547 M1: the «reached» answer's own shape
  ARM_OWED, ARM_FAILED, ARM_OWED_TEXT, ARM_FAILED_TEXT,   // B-23e3 THE OWED ARM (主开发 r10891): the two known causes of an unarmed tab
  rpWord, parseEvent, kernelEvent /* lane passkey-sink */, recordOf, applyEvent, endPending, passkeyVerdict, passkeyText, passkeyBlock, passkeyPasses, passkeyReads,
  agentPasskeyText, agentPasskeyBlock, passkeyBannerMark,   // B-23e3's last part (主开发 r12513 (1), (3))
  tabNameOf, nameSaysMore,   // B-23e3's last part follow (主开发 r12545 (1))
  loopVerdict, cancelText, passkeyWords, retryReplyWords /* B-346d r1505 */, forYouItem, keyForYouItem, leftForYouItem /* B-97ae walk (b) */, leftMoreItem /* round 2 */, LEFT_WORDS, installHook, hookSource, installReporter, reporterSource, SLOT_MARK, CTL_FN, REARM_FN, askText, refusedText, registerText, // lane passkey-binding-isolated: + the isolated-world reporter; − dropExpression (no main-world binding to drop)
};
