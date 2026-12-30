// THE ACCOUNT'S WALLS AND RESETS IN A PERSON'S WORDS (lane account-reset-door, the owner 2026-11-11: a red toast with the
// SAME English sentence fourteen times, in a Chinese UI, with no button — and «the vault is locked» while it was open).
// PURE: every surface that says why an account cannot be used now (⟳'s refusal, «Refresh all», the pool's gather, a reset
// claim's answer) words the POOL'S verdict here — the server sends the cause as a CODE (accounts.placeWallOf / the roster's
// `why`), never a sentence a person must read in English. ONE sentence for many accounts with the same cause (its count),
// and the door that ends it (`door`: 'unlock' = the vault's Unlock…, 'relogin' = Manage agents' re-login, 'oat-shape' = the
// guided door of a token with no subscription type yet (lane oat-add-door), null = nothing
// to press — it ends by itself, and the sentence says when). The reset claim's words live here too.
import { durationMark, clockOf, span, stampAt } from './page-time.js'; // THE ONE MARK (lane ui-language, 主开发's ruling 2026-11-14): m / h / d in every language
const fill = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));
const id = (s, p) => fill(s, p);
/** THE MARK'S t (hotfix 2.369.401 — the owner 2026-11-13 under a picture of the roster: «不如还是继续用 h/d»): a MARK — a ring's age
 *  badge, a row's age, the switch menu's age, the counts under the rings — says m / h / d in every language: the English key filled,
 *  no dictionary («41h», «2d», «97m»). A SENTENCE a person reads (a tooltip, the popup's «read … ago», a dialog line) keeps the
 *  interface's words through the real t. ONE mark function on the page: page-time's `mark` (主开发 2026-11-14 — the hotfix's own
 *  key-filling road and the lane ui-language formatter made one); `markT` is the token a caller hands in to ask for a MARK. */
export const markT = id;

/** The words for ONE wall code, for one named account (`name`) or `n` accounts sharing it → { text, door } */
export function wallWords(wall, { t = id, name = null, n = 1 } = {}) {
  const w = wall && typeof wall === 'object' ? wall : { code: String(wall || '') };
  const cli = typeof w.cli === 'string' && /^[0-9A-Za-z.+-]{1,40}$/.test(w.cli) ? w.cli : '?';
  const many = n > 1;
  const who = many ? null : (name || t('This account'));
  switch (w.code) {
    case 'vault-locked': return { door: 'unlock', text: many ? t('The vault is locked — {n} accounts’ readings cannot be refreshed for now · Unlock… (For you names what is waiting on it)', { n }) : t('The vault is locked — {name}’s reading cannot be refreshed for now · Unlock… (For you names what is waiting on it)', { name: who }) };
    // the pool's own sentence by the check's state (account-pool-auto unplaceableText; r3): checking ⇒ it rejoins by itself;
    // a failed / impossible check or no record ⇒ a re-login uses it now (never «wait for the measurement» — the owner, 2026-11-09)
    case 'cli-unmeasured': {
      const l = w.local && typeof w.local === 'object' ? w.local : null;
      const min = l && Number.isFinite(l.typicalMin) ? l.typicalMin : 5;
      if (l && l.state === 'checking') return { door: null, text: many ? t('{n} accounts rejoin once Claude Code {cli} has been checked on this machine (about {min} min)', { n, cli, min }) : t('{name} rejoins once Claude Code {cli} has been checked on this machine (about {min} min)', { name: who, cli, min }) };
      if (l && l.state === 'fail') return { door: 'relogin', text: many ? t('Claude Code {cli} uses long-lived tokens differently — re-login these {n} accounts to use them now', { n, cli }) : t('Claude Code {cli} uses long-lived tokens differently — re-login {name} to use it now', { name: who, cli }) };
      if (l && (l.state === 'cannot-run' || l.state === 'aborted')) return { door: 'relogin', text: many ? t('VibeSpace could not check Claude Code {cli} on this machine (For you says why) — re-login these {n} accounts to use them now', { n, cli }) : t('VibeSpace could not check Claude Code {cli} on this machine (For you says why) — re-login {name} to use it now', { name: who, cli }) };
      return { door: 'relogin', text: many ? t('Claude Code {cli} is not in this VibeSpace’s records yet — re-login these {n} accounts, or a VibeSpace update places them', { n, cli }) : t('Claude Code {cli} is not in this VibeSpace’s records yet — re-login {name}, or a VibeSpace update places it', { name: who, cli }) };
    }
    // NO TYPE YET (lane oat-add-door, acceptance r1 MUST 1): the guided door — sign in once, or choose the type where this hub
    // offers it (`choose`) — never «re-login», never the re-login door alone
    case 'oat-not-in-folder': if (w.reason === 'no-scopes') return { door: 'oat-shape', text: w.choose
        ? (many ? t('{n} accounts’ long-lived tokens have no subscription type yet — sign in once, or choose the type', { n }) : t('{name}’s long-lived token has no subscription type yet — sign in once, or choose the type', { name: who }))
        : (many ? t('{n} accounts’ long-lived tokens have no subscription type yet — sign in once', { n }) : t('{name}’s long-lived token has no subscription type yet — sign in once', { name: who })) };
      return w.reason === 'pending'
      ? { door: null, text: many ? t('{n} accounts’ long-lived tokens are written to their folders within a minute', { n }) : t('{name}’s long-lived token is written to its folder within a minute', { name: who }) }
      : { door: 'relogin', text: many ? t('{n} accounts need a re-login', { n }) : t('{name} needs a re-login', { name: who }) };
    case 'signin-refused': return { door: 'relogin', text: many ? t('{n} accounts’ sign-ins were refused — sign in again on each of them', { n }) : t('{name}’s sign-in was refused — sign in again on it', { name: who }) };   // row B-8764
    case 'auth-failed': return { door: null, text: many ? t('{n} accounts were refused by Anthropic — asked again after 10 minutes', { n }) : t('{name} was refused by Anthropic — asked again after 10 minutes', { name: who }) };
    case 'lapsed': return { door: null, text: many ? t('{n} accounts’ subscriptions are inactive — each comes back once it answers again', { n }) : t('{name}’s subscription is inactive — it comes back once it answers again', { name: who }) };
    case 'held-out': return { door: null, text: many ? t('{n} accounts are left out of this pool’s decisions', { n }) : t('{name} is left out of this pool’s decisions', { name: who }) };
    case 'oat-expired': return { door: 'relogin', text: many ? t('{n} accounts’ logins and long-lived tokens have both ended — re-login', { n }) : t('{name}’s login and long-lived token have both ended — re-login', { name: who }) };
    case 'oat-mismatch': return { door: 'relogin', text: many ? t('{n} accounts hold another account’s long-lived token — re-mint it', { n }) : t('{name} holds another account’s long-lived token — re-mint it', { name: who }) };
    case 'leaving': return w.how === 'elsewhere'
      ? { door: 'relogin', text: many ? t('{n} accounts were just signed in to another account — if this stays, sign in again on each of them', { n }) : t('{name} was just signed in to another account — if this stays, sign in again on it', { name: who }) }
      : w.how === 'unproven'
      ? { door: 'relogin', text: many ? t('{n} accounts’ newest sign-ins could not be matched to them — sign in again on each of them', { n }) : t('{name}’s newest sign-in could not be matched to it — sign in again on it', { name: who }) }
      : { door: null, text: many ? t('{n} accounts take nothing new — they are being removed', { n }) : t('{name} takes nothing new — it is being removed', { name: who }) };
    case 'unreadable': return { door: null, text: many ? t('{n} accounts’ logins could not be read', { n }) : t('{name}’s login could not be read', { name: who }) };
    default: return { door: 'relogin', text: many ? t('{n} accounts need a re-login', { n }) : t('{name} needs a re-login', { name: who }) };
  }
}

/** Many refusals → ONE sentence per SENTENCE, each with its count (r2: the pool's login codes — no file, signed out, expired,
 *  no login… — all say «needs a re-login»; grouped by code they were six identical toasts): [{ wall, name }] →
 *  [{ code, n, text, door, names }] */
export function groupWalls(items, { t = id } = {}) {
  const by = new Map();
  for (const it of Array.isArray(items) ? items : []) {
    if (!it || !it.wall) continue;
    const w = wallWords(it.wall, { t, n: 2 });   // the sentence as many accounts share it — its identity, whatever the count
    const k = `${w.door || ''}|${w.text}`;
    if (!by.has(k)) by.set(k, { wall: it.wall, names: [] });
    by.get(k).names.push(it.name || '?');
  }
  return [...by.values()].map(({ wall, names }) => ({ code: typeof wall === 'object' ? wall.code : wall, n: names.length, names, ...wallWords(wall, { t, n: names.length, name: names[0] }) }));
}

/** A lane in words — quota-model's limit ids: 'plan:5h' · 'plan:7d' · 'model:fable' (a model cap, by its own name) */
export function laneWords(lane, { t = id, capName = null } = {}) {
  if (lane === 'plan:5h') return t('the 5-hour limit');
  if (lane === 'plan:7d') return t('the weekly limit');
  const n = capName || String(lane || '').replace(/^model:/, '').replace(/-/g, ' ');
  // ui-words: a model family's name (a brand: «Opus») inside a worded sentence
  return t('the {name} weekly limit', { name: n ? n.charAt(0).toUpperCase() + n.slice(1) : '?' });
}

/** What a claim's outcome says, once, where the claim was made → text | '' */
export function outcomeText(o, { t = id, name = null, capName = null } = {}) {
  if (!o || !o.lane) return '';
  const what = laneWords(o.lane, { t, capName });
  const who = name || t('This account');
  if (o.state === 'reset-seen') return t('{name}: {what} has been reset — a reading shows it ({before}% → {after}%)', { name: who, what, before: Math.round(o.before), after: Math.round(o.usedPct) });
  if (o.state === 'fall-unconfirmed') return t('{name}: {what} fell from {before}% to {after}% in one reading — not confirmed yet; it counts as {before}% until a reading confirms it', { name: who, what, before: Math.round(o.before), after: Math.round(o.usedPct) });
  if (o.state === 'served') return t('{name}: the reset you marked for {what} is confirmed — a conversation ran on it', { name: who, what });   // 主开发 r8808 (10)
  if (o.state === 'contradicted' && o.refused) return t('{name}: the reset you marked for {what} is not confirmed — it refused a turn', { name: who, what });   // r8808 (10): a refusal states no number
  if (o.state === 'contradicted') return t('{name}: the reset you marked for {what} is not confirmed — its reading still says {pct}% used', { name: who, what, pct: Math.round(o.usedPct) });
  if (o.state === 'confirmed') return t('{name}: the reset you marked for {what} is confirmed by its reading ({pct}% used)', { name: who, what, pct: Math.round(o.usedPct) });
  return '';
}

/** The press's confirm words: one lane (`lane`) or the whole account (`lane` null) */
export function claimConfirmWords({ t = id, name = null, lane = null, capName = null } = {}) {
  const what = lane ? laneWords(lane, { t, capName }) : t('every limit of {name}', { name: name || t('this account') });
  return {
    title: lane ? t('Did you reset {what} on Anthropic’s site?', { what }) : t('Did you reset {name} on Anthropic’s site?', { name: name || t('this account') }),
    message: `${t('VibeSpace marks {what} as reset.', { what })} ${markTryDialogWords({ name: name || t('this account'), model: lane && String(lane).startsWith('model:') ? (capName || null) : null }, { t })}`,   // 主开发 r8808 (9): the try, said before the press
    confirmText: t('Mark as reset'),
  };
}

/** A PERSON'S ACT NOT ON DISK YET IS SAID (K2 — store-writer law F): the release's one sentence (the status route's, the
 *  channels index's — src/lib/channel-words.js), or '' when the answer is not `not-durable`. */
export function notOnDiskWords(r, { t = id } = {}) {
  if (r && r.code === 'not-durable' && r.drive === 'silent') return t("Done here, but not saved yet: the drive that holds VibeSpace's data does not answer. It is saved when it does; a restart of VibeSpace before then undoes it.");   // (row B-574d (c): as src/lib/utils.js keptHereWords)
  return r && r.code === 'not-durable' ? t('Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.') : '';
}
/** WHAT THE PAGE SAYS ONCE A CLAIM ANSWERED (K2): the limit is marked reset — unconfirmed (a wall that is not a quota beside
 *  it) — and, when the claim did not reach the disk, that too: `disk`, its own toast (both facts, never one).
 *  {text, type, duration, door, disk} */
/** B-9a24 U1 (主开发 r4778 / r5330) — WHAT THE PRESS's ONE TEST DID, said in one sentence from the claim's answer `test` (facts on
 *  record, never a promise: «being tried» only once its continue was asked inside the press). `test.code` →
 *  'tried' {n} · 'out' {at, until} (a continue onto this account recorded, not answered) · 'recent' {n} (each tried in the last
 *  minutes) · 'quarantined' {n} · 'loop-cap' {n} (the breaker's own reasons) · 'cap' {n, cap} (a mark on a model's cap: no test, the law
 *  of 2026-11-18) · 'nobody' {m, proof} (none lands on it; m parked elsewhere; `proof`: the first conversation of its pool that needs another account takes the mark's one proof — 主开发 r6978) · 'other-limit' · 'overage-in-use' · 'overage-allowed' · 'paying-unknown' (a test that
 *  can bill proves nothing: r5474 / r5505) · 'checking' (a gate of this account's test still out: r5505 (4)) · 'refused' {why: the attended door's code} ·
 *  'not-pressed' (the continue could not start inside the press: NOTHING was sent). `when(ms)` words a time. No account name. */
// 主开发 r8162: THE PRESS's WORDS JOIN AS THE PAGE's LANGUAGE SETS THEM — a Chinese or Japanese sentence closes with its own full stop
// and sets no space after it (joinSaid), and one space stands only where a Latin letter or a digit meets a Chinese or Japanese character
// (latinGaps: «已把 Home 的全部上限», «已把每周上限»). English is unchanged by both (its sentences end with «.», it has no such character).
const CJK_CHAR = '\\u3040-\\u30ff\\u3400-\\u4dbf\\u4e00-\\u9fff';
const LATIN_THEN_CJK = new RegExp(`([A-Za-z0-9])([${CJK_CHAR}])`, 'g'), CJK_THEN_LATIN = new RegExp(`([${CJK_CHAR}])([A-Za-z0-9])`, 'g');
export function latinGaps(s) { return String(s == null ? '' : s).replace(CJK_THEN_LATIN, '$1 $2').replace(LATIN_THEN_CJK, '$1 $2'); }
export function joinSaid(...parts) { return parts.filter(Boolean).map(String).reduce((a, b) => (!a ? b : /[。！？]$/.test(a) ? a + b : `${a} ${b}`), ''); }
export function claimTestWords(test, { t = id, when = clockOf } = {}) {
  const c = test && typeof test === 'object' ? String(test.code || '') : '';
  const n = Math.max(0, Math.floor(Number(test && test.n) || 0)), m = Math.max(0, Math.floor(Number(test && test.m) || 0));
  const cap = String((test && test.cap) || '').slice(0, 60);
  switch (c) {
    // THE OWNER's RULING OF 2026-12-03 (主开发 r8808): the press's one try — the conversation that went (named only now), none waiting, or not sent
    case 'moved': return joinSaid(t('"{title}" continues on it now — one turn tells.', { title: String((test && test.title) || '').slice(0, 120) }), test && test.payingUnknown ? t('Whether a turn there could be billed past its quota is not known.') : '');   // 3080's join (no space after «。»)
    case 'waiting': return t('No conversation of its pool is stopped now: the next new conversation of its pool, or the next one stopped at a limit, tries it.');
    case 'joined': return t('"{title}" is already trying it: your mark joins that try — one turn tells.', { title: String((test && test.title) || '').slice(0, 120) });   // 主开发 r8829 (3): the same claim
    case 'confirmed': return t('It is confirmed already: a conversation ran on it after your mark.');   // 主开发 r8830 (b): every part marked again was already confirmed by a served try — it stays so
    case 'not-sent': { const why = MARK_TRY_NOT_RUN[String((test && test.why) || '')]; return why ? t('Your reset mark was not tried: {why}.', { why: t(why) }) : t('Your reset mark was not tried: it could not be sent.'); }
    case 'tried': return n > 1 ? t('One of {n} stopped conversations is being checked on it, then tried; the others continue once a reading confirms the reset.', { n }) : t('The stopped conversation waiting on it is being checked, then tried.');
    case 'out': return t('A continue on this account was recorded at {at} and has not answered. If nothing has started by {until}, mark it again.', { at: when(test.at), until: when(test.until) });
    case 'checking': return t('A stopped conversation on this account is being checked now; nothing more is sent until that check answers.');
    case 'recent': return n > 1 ? t('None of the {n} stopped conversations could be tried now: each was tried in the last minutes.', { n }) : t('The stopped conversation could not be tried now: it was tried in the last minutes.');
    case 'cap': return n > 1 ? t('{n} conversations were stopped by the {cap} limit. A mark alone does not continue them; they continue when a reading shows that limit reset. Refresh reads it now.', { n, cap }) : t('The conversation was stopped by the {cap} limit. A mark alone does not continue it; it continues when a reading shows that limit reset. Refresh reads it now.', { cap });
    case 'nobody': return test.proof === true && m === 0 ? t('No stopped conversation is waiting on this account right now. The first conversation of its pool that has to change account will check it: one turn there; if it is refused, you are told, and the mark asks no more tries.') : m > 1 ? t('No stopped conversation is waiting on this account right now; {m} it stopped are parked on other accounts and move here once a reading confirms.', { m }) : m === 1 ? t('No stopped conversation is waiting on this account right now; one it stopped is parked on another account and moves here once a reading confirms.') : t('No stopped conversation is waiting on this account right now.');
    case 'other-limit': return t('Nothing was sent: another limit of this account is still used up.');
    case 'quarantined': return n > 1 ? t('None of the {n} stopped conversations is tried now: this account refused them in the last minutes.', { n }) : t('The stopped conversation is not tried now: this account refused it in the last minutes.');
    case 'loop-cap': return n > 1 ? t('None of the {n} stopped conversations is tried now: their automatic continues for this hour are used up.', { n }) : t('The stopped conversation is not tried now: its automatic continues for this hour are used up.');
    // r5505 (3): every remedy names a road that can state the fact — only a conversation's own limit report on the account writes it
    case 'overage-in-use': return t('Nothing was sent: this account is paying for overage now, so a test there would be paid for instead of showing a reset. Wait for the reset time shown, or turn the paid extra usage off at the vendor; the next limit report from a conversation on this account then says so.');
    case 'overage-allowed': return t('Nothing was sent: this account pays for usage past its limit, so a test cannot tell a reset from a paid turn. Wait for the reset time shown, or turn the paid extra usage off at the vendor; the next limit report from a conversation on this account then says so.');
    case 'paying-unknown': return t('Nothing was sent: whether this account would pay for a test cannot be read. Only a conversation\'s own limit report on this account can say that it cannot bill, and none has said so yet. Wait for the reset time shown.');
    case 'refused': {   // the attended door's own refusals (spend-authorizer.js: a press still never pays overage, nor buys a refused request)
      const w = String((test && test.why) || '');
      if (w === 'no-member') return t('Nothing was sent: this conversation has no account — place it in pool «{pool}» (Manage Agents → «Members & placement…»).', { pool: String((test && test.pool) || '?').slice(0, 80) });   // B-87fd (3) (A) follow (r6464 1.(e)): the place sentence
      const why = w === 'identity-cannot-serve' ? t('its sign-in cannot serve a request right now') : w === 'spend-control-reached' ? t('the account has reached its spend control') : w === 'overage-in-use' ? t('the account is billing paid overage, and a press never opts in to paying it') : w === 'identity-unknown' ? t('the account a continue would bill could not be told') : t('it could not be authorized right now');
      return t('Nothing was sent: {why}.', { why });
    }
    case 'not-pressed': return t('Nothing was sent: a continue can start only inside your press, and this one could not. Mark it again to try.');
    default: return '';
  }
}
/** 主开发 r8829 (7): NO USAGE READ FOLLOWS A MARK's PRESS, WHATEVER ITS ANSWER — the page asks the ⟳ only for a claim no press tried (the
 *  machine's own login, the release's road): a stale reading would otherwise end the mark before anything tried it. PURE → boolean */
export function claimAnswerAsksRead(r) { return !!(r && r.refresh === true && !r.test); }
export function claimAnsweredWords(r, { t = id, what = '', name = null, when = clockOf } = {}) {
  const disk = notOnDiskWords(r, { t });
  if (r && r.wall) { const w = wallWords(r.wall, { t, name }); return { text: latinGaps(t('Marked {what} as reset — unconfirmed. It still cannot be used now: {why}', { what, why: w.text })), type: 'error', duration: 10000, door: w.door, disk }; }
  // B-9a24 U1: the press's one test said beside the mark (a refusal or nothing sent reads as an error); no test ⇒ the release's sentence
  const tw = r && r.test ? claimTestWords(r.test, { t, when }) : '';
  if (tw) return { text: joinSaid(latinGaps(t('Marked {what} as reset — unconfirmed.', { what })), tw), type: /^(refused|not-pressed|other-limit|overage-in-use|overage-allowed|paying-unknown)$/.test(String(r.test.code)) ? 'error' : null, duration: 10000, door: null, disk };
  return { text: latinGaps(t('Marked {what} as reset — unconfirmed until its next reading', { what })), type: null, duration: 7000, door: null, disk };
}

// 主开发 r8244 (3): WHAT A REFRESH THAT READ NOTHING SAYS TO A PERSON — the refresh route (src/usage-routes.js POST /api/usage/refresh)
// answers every refusal with a CLOSED code (and its parameters beside its English, which stays for the journal and an older page); the
// page says each code by a sentence of its own in the page's language, never the route's words or a code word. A state that is no
// failure — a sign-in that has no reading on demand, a new Claude Code being checked, the setting turned off — is not drawn in the error
// colour (`type: null`); an unknown code falls to ONE plain sentence. `doorWords`: the page's own usage-door sentences (utils
// usageDoorWords: refresh-held, refresh-no-reader). → { text, type: 'error' | null, door } | null (no refusal)
export const REFRESH_ANSWER_CODES = Object.freeze(['human_only', 'refresh-off', 'refresh-held', 'refresh-no-reader', 'unknown-account', 'unknown-host', 'hosts-unread', 'accounts_unread', 'accounts-wait', 'host-no-login', 'read-failed', 'host-unreachable', 'host-failed', 'sign-in-unknown', 'not-probed', 'relogin', 'refused-window', 'lapsed', 'not-recorded', 'account-removed', 'long-lived', 'no-token', 'old-answer', 'store-young']);
const REFRESH_NOT_A_FAILURE = new Set(['refresh-off', 'not-probed', 'long-lived', 'account-removed', 'old-answer', 'store-young']);
/** a press that got as far as Claude Code and brought no new figure: told as it is, under the row or beside the others, and the row is drawn anew */
export const broughtNothingNew = (r) => !!r && (r.code === 'old-answer' || r.code === 'store-young');
const REFRESH_WORDS = Object.freeze({
  human_only: '{name} was not read: only a person’s own click reads an account’s usage.',
  'refresh-off': '{name} was not read: reading usage on demand is off in Settings.',
  'unknown-account': '{name} was not read: this account is no longer known here.',
  'unknown-host': '{name} was not read: its machine is no longer known here.',
  'hosts-unread': '{name} was not read now: VibeSpace could not read its list of machines — try again in a moment.',
  accounts_unread: '{name} was not read now: VibeSpace could not read its list of accounts — try again in a moment.',
  'accounts-wait': '{name} was not read now: the disk did not answer in time — try again in a moment.',   // row B-04b2 (主开发 r18974)
  'host-no-login': '{name} was not read: it has no valid sign-in on its machine — run a conversation on it there first.',
  'read-failed': '{name} was not read: Anthropic did not answer (busy or offline) — its last reading stays.',
  'host-unreachable': '{name} was not read: its machine is not responding — try again when it is back.',
  'host-failed': '{name} was not read: its machine could not read it.',
  'sign-in-unknown': '{name} was not read: its sign-in could not be read yet — nothing was asked.',
  'not-probed': '{name} cannot be read on demand — its usage refreshes when a conversation uses it.',
  'not-probed:folder-token': '{name} cannot be read on demand: its sign-in is a long-lived token, and Claude Code shows no usage for it — its usage refreshes when a conversation uses it.',
  'not-probed:cli': '{name} cannot be read on demand yet: this machine’s new Claude Code has not been checked yet for this kind of sign-in — its usage refreshes when a conversation uses it.',   // 主开发 r8280 (b): the check, never «cleared»
  relogin: '{name} needs a new sign-in before its usage can be read.',
  'refused-window': '{name} answered, but the reading was refused as another account’s window — the pool keeps skipping it.',   // r8280 (c): closes like the others
  lapsed: '{name} still does not answer — the pool keeps skipping it.',
  'not-recorded': '{name} answered, but its reading was not kept.',
  'not-recorded:owed': '{name} answered, but its reading is not written yet — VibeSpace files it as soon as it can.',
  'account-removed': '{name} was removed while its usage was being read.',
  'long-lived': '{name} cannot be read on demand: its folder holds a long-lived token, which is never used to read usage — its usage refreshes when a conversation uses it.',
  'no-token': '{name} was not read: it has no valid sign-in here — run a conversation on it, then read it again.',
  // 主开发 r18193 (3): Claude Code answered, with a figure it already had (`old`: src/server/usage-answer.js writeOldAnswer) — what is SHOWN now, and since when
  'old-answer:known': '{name}: Anthropic gave no new figure just now; the one shown is from {time}.',
  'old-answer:unsure': '{name}: no figure that is certainly new came back; the one shown is from {time}.',
  'old-answer:none': '{name}: no figure that is certainly new came back.',
  'old-answer:unknown': '{name}: it is not known when the figure shown was read; it may be old.',
  // for a minute the program hands on the last figure it read, whoever it was read for: nobody was asked, and `retryAt` says when it asks again
  'store-young': '{name} was not read now: for a minute Claude Code answers with the last figure it read, which may be another account’s — read it again in {s} s.',
  'store-young:sole': '{name} was not read now: for a minute Claude Code answers with the last figure it read — read it again in {s} s.',
  unknown: '{name} was not read now.',
});
export const REFRESH_WORD_KEYS = Object.freeze(Object.values(REFRESH_WORDS));
export function refreshAnswerWords(r, { t = id, name = null, doorWords = null } = {}) {
  if (!r || typeof r !== 'object' || !r.error) return null;
  const who = String(name || t('this account')).slice(0, 80), code = typeof r.code === 'string' ? r.code : '';
  // the pool's own cause, with its door (a CLI being checked rejoins by itself: no failure)
  if (r.wall && typeof r.wall === 'object') {
    const w = wallWords(r.wall, { t, name: who });
    const checking = r.wall.code === 'cli-unmeasured' && r.wall.local && r.wall.local.state === 'checking';
    return { text: w.text, type: checking ? null : 'error', door: w.door || null };
  }
  if ((code === 'refresh-held' || code === 'refresh-no-reader') && typeof doorWords === 'function') { const d = doorWords(code); if (d) return { text: d, type: 'error', door: null }; }
  const el = typeof r.el === 'string' ? r.el : '';
  if (code === 'old-answer') {
    const old = r.old && typeof r.old === 'object' ? r.old : {}, at = Number(old.at) || 0;
    const kind = old.kind === 'unknown' || (old.kind === 'known' && !at) ? 'unknown' : !at ? 'none' : old.kind === 'known' ? 'known' : 'unsure';
    return { text: t(REFRESH_WORDS['old-answer:' + kind], { name: who, time: at ? stampAt(at, { words: true }) : '' }), type: null, door: null };
  }
  const key = code === 'not-probed' ? (el === 'unprobeable:oat-folder-no-panel' ? 'not-probed:folder-token' : el === 'unprobeable:cli-unmeasured' ? 'not-probed:cli' : 'not-probed')
    : code === 'not-recorded' && r.owed === true ? 'not-recorded:owed' : code === 'store-young' && r.sole === true ? 'store-young:sole'
    : Object.prototype.hasOwnProperty.call(REFRESH_WORDS, code) ? code : 'unknown';
  const s = code === 'store-young' ? { s: r.retryAt ? Math.min(60, Math.max(1, Math.ceil((Number(r.retryAt) - Date.now()) / 1000))) : 60 } : {};   // never more than that minute, whatever this device's clock says
  return { text: t(REFRESH_WORDS[key], { name: who, ...s }), type: REFRESH_NOT_A_FAILURE.has(code) ? null : 'error', door: code === 'relogin' ? 'relogin' : null };
}

/** B-574d U2a (主开发 r18497): A REFRESH THAT READ THE ACCOUNT AND WHOSE READING THE DISK REFUSED (`unsaved`, the disk's code, beside `success`, or `ok` where a harness's own press answers): VibeSpace goes by
 *  the reading, and a restart before it is written forgets it. PURE → { text, type: 'error' } | null (it is saved, or nothing was read) */
export function refreshUnsavedWords(r, { t = id, name = null } = {}) {
  if (!r || !(r.success || r.ok === true) || typeof r.unsaved !== 'string' || !r.unsaved) return null;
  return { text: t('{name} was read, but its reading is not saved yet: the storage did not write it (it is slow or failing). VibeSpace goes by it and writes it when the storage can; a restart before then loses it.', { name: String(name || t('this account')).slice(0, 80) }), type: 'error' };
}

/** A LANE OLDER THAN ITS SIBLINGS SAYS SO ON ITSELF (L3): its reading `readAt` is more than STALE_LANE_MS older than the
 *  freshest lane of the same account → its age in short words, else ''. */
export const STALE_LANE_MS = 30 * 60e3;
export function staleLaneAge(readAt, freshestAt, nowMs = Date.now(), { t = id } = {}) {
  const r = Number(readAt) || 0, f = Number(freshestAt) || 0;
  if (!r || !f || f - r <= STALE_LANE_MS) return '';
  const min = Math.max(1, Math.round((Number(nowMs) - r) / 60000));
  // a MARK (the caller handed markT): page-time's mark — the same letters in every language, the roster's thresholds
  if (t === markT) return durationMark(min * 60000, { hoursFrom: 120, daysFrom: 48 * 60 });
  // a SENTENCE: the interface's words for the same short age
  return min < 120 ? t('{n}m', { n: min }) : min < 48 * 60 ? t('{n}h', { n: Math.round(min / 60) }) : t('{n}d', { n: Math.round(min / 1440) });
}

/** THE OWNER's RULING OF 2026-12-03 (主开发 r8794 / r8801 / r8808 / r8810): THE ROW SAYS WHAT THE RESET MARK's TRY DID, AT ONCE — one line under
 *  the name, and its press. PURE: `state` → { text, presses: [{ act, label, title }] } | null. `state.kind` — FOUR OUTCOMES, FOUR SENTENCES:
 *   'failed' {at, words, partsStand}   a request of a MARKED part was REALLY refused there (the store's own outcome, the vendor's words): «the
 *                                      last use failed» — its press: «Undo the reset mark» while a part still stands, else «Dismiss» (the refusal
 *                                      already ended the mark: the account shows its latest reading) — never a button that does nothing
 *   'refused-other' {at, limit, words} a part the mark did NOT name refused it: said as that; «Try again» (the mark is not spent)
 *   'not-run' {why}                    the try did not go (never «failed»): its reason; «Try again» (not spent)
 *   'no-answer' {why}                  it ran but proves nothing (another model, a moved link, a sign-in the hub cannot name, the answer lost to a restart): «Try again»
 *  and the states with no press: 'trying' {title}, 'waiting', 'served' {title, at}. `when(ms)` words a time in the page's clock. */
const MARK_TRY_NOT_RUN = Object.freeze({
  breaker: 'the conversation was tried on it in the last minutes',
  spend: 'the spend control held the turn',
  'payer-unknown': 'VibeSpace could not tell which account it would be billed to',   // B-b189
  hold: 'its turn did not start in time',
  gone: 'the conversation it was to continue has ended',
  'other-limit': 'another of its limits is used up',
  paying: 'a turn there could be paid for',
  'not-pressed': 'it could not start inside your press',
  settled: 'a reading answered your reset mark first',
  moved: 'the conversation moved to another account first',
  pinned: 'it was pinned to an account since',
  'not-durable': 'its record could not be written',
  restart: 'the hub restarted before it went',   // 主开发 r8829: recorded, never handed — its link put back at the start
  typed: 'the conversation was busy with a turn of its own',   // r8829 (6): the person typed, or its own continue went, after the press
  'not-delivered': 'its continue could not be handed to the conversation',
});
const MARK_TRY_NO_ANSWER = Object.freeze({
  fallback: 'the turn was answered by another model',
  moved: 'the conversation moved to another account during the turn',
  unproven: 'its turn ended with nothing that shows the limit served it',
  lost: 'its answer was not seen in time',
  restart: 'the hub restarted before its answer',
  gone: 'its conversation ended before its answer',
  unknown: 'the hub could not tell which sign-in the refused request used',   // 主开发 r9033 (b): a refusal the turn wall booked on no account
  // 主开发 r11153 F5 (ii): a try held on its conversation's road after a restart, judged at its bound — never «trying» for good
  machine: 'its conversation\'s machine has not been reached since the hub restarted',   // r11273 G5: true for a machine never asked too (the re-adoption's cap, the hosts held, a record not read)
  listed: 'its conversation could not be looked at since the hub restarted',
  'not-known': 'after its restart the hub could not tell whether its conversation came back',
});
export const MARK_TRY_WORDS = Object.freeze({
  trying: 'Trying {name} now: "{title}" continues on it — you marked it reset; one turn tells.',
  waiting: 'You marked {name} reset: the next new conversation of its pool, or the next one stopped at a limit, tries it.',
  served: '{name} served "{title}" at {when}: your reset mark is confirmed.',
  servedNone: '{name} served "{title}" at {when}; a reading had already answered your reset mark.',   // 主开发 r8829 (3): «confirmed» only when a part was
  failed: 'The last use of {name} failed ({when}): «{words}»',
  refusedOther: '{name} refused on {limit} ({when}): «{words}» — your reset mark was not tried on it.',
  refusedOtherAny: '{name} refused on a limit your reset mark did not name ({when}): «{words}» — your reset mark was not tried on it.',
  notRun: 'Your reset mark on {name} was not tried: {why}.',
  notRunOther: 'Your reset mark on {name} was not tried: it could not be sent.',
  noAnswer: 'The try on {name} gave no answer: {why}.',
  rests: 'New conversations no longer try this mark: press «Try again», or wait for a reading.',   // 主开发 r8865 (4) (r7710's rule, now on the row)
  retry: 'Try again',
  retryTitle: 'Continues one waiting conversation on {name} now, as your own press — one turn tells.',
  undo: 'Undo the reset mark',
  undoTitle: 'Removes your reset mark on the parts not yet confirmed: the account shows its latest reading. A limit a reading has already settled stays as that reading states.',
  dismiss: 'Dismiss',
  dismissTitle: 'Clears this line: the mark is already ended, and the account shows its latest reading.',
});
export function markTryRowWords(state, { t = id, name = null, when = clockOf } = {}) {
  const k = state && typeof state === 'object' ? String(state.kind || '') : '';
  const nm = String(name || '').slice(0, 80), W = MARK_TRY_WORDS;
  const retry = () => [{ act: 'retry', label: t(W.retry), title: t(W.retryTitle, { name: nm }) }];
  const title = String((state && state.title) || '').slice(0, 120);
  const vendor = String((state && state.words) || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const at = () => when(Number(state.at) || Date.now());
  switch (k) {
    case 'trying': return { text: t(W.trying, { name: nm, title }), presses: [] };
    case 'waiting': return { text: t(W.waiting, { name: nm }), presses: [] };
    case 'served': return { text: t(state.none ? W.servedNone : W.served, { name: nm, title, when: at() }), presses: [] };
    case 'failed': return { text: t(W.failed, { name: nm, when: at(), words: vendor }), presses: state.partsStand ? [{ act: 'undo', label: t(W.undo), title: t(W.undoTitle) }] : [{ act: 'dismiss', label: t(W.dismiss), title: t(W.dismissTitle) }] };
    case 'refused-other': return { text: state.limit ? t(W.refusedOther, { name: nm, when: at(), words: vendor, limit: laneWords(String(state.limit), { t }) }) : t(W.refusedOtherAny, { name: nm, when: at(), words: vendor }), presses: retry() };
    case 'not-run': { const why = MARK_TRY_NOT_RUN[String(state.why || '')]; const head = why ? t(W.notRun, { name: nm, why: t(why) }) : t(W.notRunOther, { name: nm });
      return { text: state.rests === true ? joinSaid(head, t(W.rests)) : head, presses: retry() }; }   // 主开发 r8865 (4): a start chosen for it twice sent no turn — the start road asks it no more
    case 'no-answer': { const why = MARK_TRY_NO_ANSWER[String(state.why || '')] || MARK_TRY_NO_ANSWER.lost; return { text: t(W.noAnswer, { name: nm, why: t(why) }), presses: retry() }; }
    default: return null;
  }
}
/** THE MARK's DIALOG, BEFORE THE PRESS (主开发 r8808 (9)): what the press will do — WITHOUT a title (the page has asked the hub nothing yet; the
 *  press's answer names the conversation that went). `model` names a marked cap's model. */
export const MARK_TRY_DIALOG = Object.freeze({
  now: 'Marking it reset continues the conversation that has waited longest at a limit on {name} now — one turn tells.',
  nowCap: 'Marking it reset continues the conversation that has waited longest at a limit on {name} now — one of {model}, for its {model} cap; one turn tells.',
  none: 'If none is waiting, the next new conversation of its pool, or the next one stopped at a limit, tries it.',
});
export function markTryDialogWords({ name = null, model = null } = {}, { t = id } = {}) {
  const nm = String(name || '').slice(0, 80), md = String(model || '').slice(0, 40);
  return `${md ? t(MARK_TRY_DIALOG.nowCap, { name: nm, model: md }) : t(MARK_TRY_DIALOG.now, { name: nm })} ${t(MARK_TRY_DIALOG.none)}`;
}

// 主开发 r7418 (1) (2) (5): THE PROOF's CARDS IN THE CONVERSATION — the engine stores each as its English sentence (usage-pool-engine
// markProofLine → feedPeerCard; the templates below are pinned equal to its markProofKeys by test-pool-mark-proof). Read back here
// into a SHORT HEAD of its own words (never a sentence cut with dots) and the WHOLE sentence, both in the page's language; the «tries»
// card's second line carries its continue's instant, said in the page's clock (the phone, whose chip is too narrow, reads it here)
export const MARK_PROOF_CARD_SENTENCES = Object.freeze({
  tries: 'Pool "{pool}": conversation "{title}" tries {member} — you marked it reset; one turn tells.',
  refused: 'Pool "{pool}": {member} refused the turn of "{title}" — it is still at its limit, and your reset mark on it is cleared. The conversation waits for its reset.',
  refusedKept: 'Pool "{pool}": {member} refused the turn of "{title}" — it is still at a limit. Your reset mark is not confirmed and asks no more tries; the conversation waits for its reset.',
  expired: 'Pool "{pool}": conversation "{title}" was not tried on {member} — its turn did not start in time. The pool decides its next turn as before.',
  notDelivered: 'Pool "{pool}": conversation "{title}" was not tried on {member} — its continue could not be delivered. The pool decides its next turn as before.',
  moved: 'Pool "{pool}": conversation "{title}" was not tried on {member} — it moved to another account first. The pool decides its next turn as before.',
  settled: 'Pool "{pool}": conversation "{title}" was not tried on {member} — a reading answered your reset mark first. The pool decides its next turn as before.',
  pinned: 'Pool "{pool}": conversation "{title}" was not tried on {member} — it was pinned to an account since. The pool decides its next turn as before.',
  paying: 'Pool "{pool}": conversation "{title}" was not tried on {member} — a turn there could be paid for. The pool decides its next turn as before.',
  otherLimit: 'Pool "{pool}": conversation "{title}" was not tried on {member} — another of its limits is used up. The pool decides its next turn as before.',
});
const MARK_PROOF_CARD_HEADS = Object.freeze({
  tries: 'Tries {member}: your reset mark',
  refused: '{member} refused: your reset mark is cleared',
  refusedKept: '{member} refused: your reset mark is not confirmed',
  notTried: 'Not tried on {member}',
});
export const MARK_PROOF_CARD_TIME_LINE = 'Its continue goes at {time}.';
const MARK_PROOF_CARD_RX = Object.freeze(Object.fromEntries(Object.entries(MARK_PROOF_CARD_SENTENCES).map(([k, tpl]) =>
  [k, new RegExp('^' + tpl.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(pool|title|member)\}/g, '(?<$1>[\\s\\S]+?)') + '$')])));
/** a stored proof card's body → { title: { text }, body, folded: false } (the notice card's facts: noticeCardView) | null (not one) */
export function markProofCardFacts(body, { t = id, when = clockOf } = {}) {
  const lines = String(body == null ? '' : body).trim().split('\n');
  const first = (lines[0] || '').trim();
  if (first.length > 800) return null;   // 主开发 r7633 (if cheap): a length bound before the patterns
  for (const [k, rx] of Object.entries(MARK_PROOF_CARD_RX)) {
    const m = first.match(rx);
    if (!m) continue;
    const params = { pool: m.groups.pool, title: m.groups.title, member: m.groups.member };
    const head = t(MARK_PROOF_CARD_HEADS[k === 'tries' || k === 'refused' || k === 'refusedKept' ? k : 'notTried'], params);
    const atIso = k === 'tries' ? ((lines.slice(1).join('\n').match(/^Its continue goes at (\S+)\.$/m) || [])[1] || null) : null;
    const atMs = atIso ? Date.parse(atIso) : NaN;
    const whole = joinSaid(t(MARK_PROOF_CARD_SENTENCES[k], params), Number.isFinite(atMs) ? t(MARK_PROOF_CARD_TIME_LINE, { time: when(atMs) }) : '');   // 30/n: the card's time line by the ONE join (no space after «。», 29/n)
    return { title: { text: head }, body: whole, folded: false, whole: true };   // 主开发 r7877 (5): the whole sentence, never folded to a preview cut with «…»
  }
  return null;
}


/** B-4373 unit C (主开发 r7362): the pool-mark route's refusals, in the page's words (src/server/usage-pool-engine.js setConversationPoolMark) */
export function poolMarkRefusalWords(r, { t = id } = {}) {
  const c = r && r.code;
  return c === 'not_member_bound_pool' ? t('That pool does not keep its conversations on their own accounts — nothing was changed.')
    : c === 'not_a_member' ? t('That pool does not list this conversation\'s account — nothing was changed.')
    : c === 'store_unread' || c === 'store_unwired' ? t('The pool marks could not be read — nothing was changed.')
    : c === 'no_conversation_id' ? t('This conversation has no id yet — its pool can be set once it has started.')
    : c === 'remote_session' ? t('A conversation on another machine has no pool here.')
    : t('The pool could not be set — nothing was changed.');
}

/** B-4373 unit C (主开发 r10031 R5, r10091 (1)): THE POOL ROW's SELECT — its memory is the pool a change that WORKED SENT. A refused
 *  change puts the select back on it. Never the select's value when a reply arrives: a person who picks B, then C before B's reply, would
 *  have C remembered unconfirmed, and C refused would leave the select on a pool the conversation is not in. `sel` = {value}; `send(pool)`
 *  → the route's answer (a promise); `said(r, pool)` says the outcome. PURE (no page): → the select's change handler (→ its answer). */
export function poolSelectChange(sel, initial, send, said = () => {}) {
  // seq: the order the changes were SENT; okSeq: the latest sent change that worked; pending: the replies still out. The memory follows
  // the latest SENT change that worked (replies may come back out of order); the select shows it once every reply is in, or at once
  // when the person's latest pick itself is refused
  let cur = initial || '', seq = 0, okSeq = 0, pending = 0;
  return async () => {
    const pool = sel.value || null, mine = ++seq;
    pending++;
    let r = null; try { r = await send(pool); } catch (e) { r = { ok: false, code: 'failed', error: e && e.message }; }
    pending--;
    const worked = !!(r && r.ok);
    if (worked && mine > okSeq) { cur = pool || ''; okSeq = mine; }
    if (!pending || (!worked && mine === seq)) sel.value = cur;
    try { said(r, pool); } catch { }
    return r;
  };
}

/** B-4373 unit C (主开发 r7362): THE LINE AFTER A CREATE on a member-bound pool — which account was picked, on what reading and how old —
 *  one sentence by the pick's basis (read / unread / tightest / lifted-unread / all-at-limit); the toast and Session Properties › Billing ›
 *  This run say the same. `pick` = created.billing.pick (or the billing identity's); `member` / `pool` = names; `now` for the age. */
export function boundPickWords(pick, { t = id, when = null, member = '', pool = '', now = Date.now() } = {}) {
  if (!pick || typeof pick !== 'object') return '';
  // 主开发 r10031: R2 the lift's instant says its DAY when it is not today (the page's near-date words: «at 9:15 AM» three days
  // ahead read as today); R4 a missing pool name says the pool's id, never a bare gap («Every account of  is at its limit»)
  const whenOf = typeof when === 'function' ? when : (ms) => stampAt(ms, { words: true, now });
  const m = String(member || '').slice(0, 80), p = String(pool || pick.pool || '').slice(0, 80), group = pick.group ? String(pick.group).slice(0, 60) : '';
  // 主开发 r9926: the line NEVER claims room it did not read — every reading it rests on says how old it is (a page-time span, in
  // words), and a reading whose hour is not known, or a limit whose lift is not known, is said so (never «read  ago», never «at .»)
  const pct = Math.max(0, Math.round(Number(pick.pct) || 0)), age = Number(pick.readAt) > 0 ? span(Math.max(0, now - Number(pick.readAt))) : '';
  switch (pick.basis) {
    case 'read':
      if (!age) return group ? t('Started on {member}: {pct} % left for {group} (when it was read is not known).', { member: m, pct, group }) : t('Started on {member}: {pct} % left (when it was read is not known).', { member: m, pct });
      return group ? t('Started on {member}: {pct} % left for {group} (read {age} ago).', { member: m, pct, group, age }) : t('Started on {member}: {pct} % left (read {age} ago).', { member: m, pct, age });
    case 'unread': return t('Started on {member}: no reading of its limit for this model yet.', { member: m });   // r10031 R6: a member whose reading does not know THIS model's limit is unread too — never «no usage reading»
    case 'tightest': return age ? t('Started on {member}: {pct} % left by its tightest limit (read {age} ago).', { member: m, pct, age }) : t('Started on {member}: {pct} % left by its tightest limit (when it was read is not known).', { member: m, pct });
    case 'lifted-unread': return age ? t('Started on {member}: its limit has lifted since its last reading, {age} ago (not read since).', { member: m, age }) : t('Started on {member}: its limit has lifted since its last reading (not read since).', { member: m });
    case 'all-at-limit': {
      const at = Number(pick.liftsAt) > 0 ? whenOf(Number(pick.liftsAt) * (Number(pick.liftsAt) < 1e12 ? 1000 : 1)) : '';
      if (!at) return group ? t('Every account of {pool} is at its limit for {group}. Started on {member}: when its limit lifts is not known.', { pool: p, group, member: m }) : t('Every account of {pool} is at its limit. Started on {member}: when its limit lifts is not known.', { pool: p, member: m });
      return group ? t('Every account of {pool} is at its limit for {group}. Started on {member}: its limit lifts first, at {time}.', { pool: p, group, member: m, time: at })
        : t('Every account of {pool} is at its limit. Started on {member}: its limit lifts first, at {time}.', { pool: p, member: m, time: at });
    }
    default: return '';
  }
}

