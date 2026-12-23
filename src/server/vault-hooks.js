'use strict';
/**
 * THE VAULT'S HOOKS (lane vault-e2e-password-fix-r2) — what an open and a lock do to the rest of the hub, in ONE place the
 * wiring (src/server/mounts-plugins-wiring.js) calls and scripts/test-vault-secrets.mjs drives with the real objects.
 *   · OPEN (after the setup and every unlock): every secret an older build left in the clear is sealed — a
 *     data/agentd/host-<id>.token file (host-tokens `adoptAll`), frp's relay token in plugins.json (`sealSecrets`), the
 *     voice pair's plain file (sealed-json `seal`) — then every card re-derived (the integrations rows, the channels
 *     accounts, the plugin rows read their sealed values again); a device link that dialed in while LOCKED (its hello could
 *     not be said) is dropped, so the device re-dials and the whole dial-in runs (the hello, the heal, the back-tunnels).
 *   · LOCK (a person's door, an agent, the idle lock — never the shutdown's quiet lock: a restart is not a lock act) SIGNS
 *     EVERY LOGIN OUT (the owner's decision ④, design q-042 D9): the login map cleared, every page's socket closed with
 *     4401 — the page probes /api/home, reads 401 and shows the sign-in, then the unlock modal; every card re-derived
 *     (「保险库已锁定——先解锁」 by name).
 *   · A REFUSAL IS THE SIGNAL (lane vault-locked-refusal-notice — the owner 2026-10-20: "为啥老是有 agent 和我说需要解锁 vault，
 *     这个不是应该系统检测到 agent 被阻拦了然后提醒我解锁吗"): THE ONE FOR-YOU ITEM below is filed at boot over a set-up + locked
 *     vault AND refreshed by the engine's `onBlocked` (a refusal that changed who/what the lock stopped): its line names the
 *     callers and what they were refused, its detail one line each; the unlock resolves it. One row, ever: its `text` is the
 *     store's dedupe key (the same text ⇒ the same id, a later lock epoch REOPENS it), the words the page shows are its i18n.
 *     The owner setting it aside (dismissed / done) holds for that lock epoch — a later refusal refreshes nothing until the next.
 *   · THE DAILY-FAILURE CARD (lane vault-use-law — design q-043 D7): the engine counts failed uses per actor × entry (a
 *     bearer at a person's door, a session asking for a link token it has none of, a wrong second password — never what the
 *     LOCK refused: its item above names those) and runs `onFailing` at the 20th in a day. That files ONE For-you item
 *     naming the actor and the entry (its `text` = the pair: one row per pair, ever); the OWNER resolves it — an unlock does
 *     not (it is not the lock's) — and the same pair files again only a day later (the store REOPENS the same row).
 *   · SAID AT ONCE (lane vault-locked-loud — the owner 2026-10-20: "如果 vault 没解锁应该直接在界面上有个显著提醒，不需要等到 agent 被
 *     block 了 … 或者在 inbox 有个 urgent 提醒"): THE item is URGENT (an action row: the red badge counts it, never the grey
 *     notices) and is filed the MOMENT the vault becomes locked — a boot over a locked vault AND every lock act (a person's
 *     door, an agent, the idle lock) — by PURE src/vault-loud.js's table (`item`), the one the page's dialog and ⚙ mark ask.
 *     Before any refusal its line says what the lock means («… agents that need a credential will be refused until you unlock
 *     it»); a refusal then names who (above). The unlock resolves it; the next lock files it again.
 */
const SIGNED_OUT_CODE = 4401;
const VB = require('../vault-blocked.js');   // PURE: the lock epoch's list and the item's words
const VI = require('../vault-inventory.js'); // PURE: the two producers' rules (lane vault-window-v2)
const VU = require('../vault-use.js');       // PURE: the use law — an entry in words (lane vault-use-law)
const VL = require('../vault-loud.js');      // PURE: what a locked vault says at once (lane vault-locked-loud) — `item` here

// lane vault-relock-door (owner 2026-10-20 「为啥我有的时候更新后需要重新输入二次密码有时候不用」): the restart's For-you item. The
// vault locks at every restart by law; the open tab re-asks and a persistent strip warns (src/lib/vault-unlock.js), but a
// client that was not open would see nothing. So at boot the hub files ONE tray item when the vault is SET UP and LOCKED.
const i18nKey = (s) => s; // extraction marker (scripts/i18n-extract.mjs) — the client words it with t() (zh + ja in src/lib/i18n-*.js)
const VAULT_INBOX_KEY = 'vault'; // the For-you bucket (not a session), as login-expiry uses 'accounts' and apps uses 'apps'
const RELOCK_TEXT = i18nKey('The vault locked after a restart — enter the second password to unlock. Device links, the relay and account switching are waiting.');   // 2.369.325's line (an upgraded store's resolved rows still show it)
const LOCKED_TEXT = i18nKey('The vault is locked — agents that need a credential will be refused until you unlock it. Enter the second password to unlock.');   // int332: + the door sentence (test-vault-words: a For-you sentence says where)   // lane vault-locked-loud: the line from the moment it locks
// lane vault-locked-refusal-notice: THE item's identity (the store dedupes by bucket + text + action: one row, ever — the page
// words it from `i18n`); the line once the lock has stopped someone; its detail lines
const VAULT_ITEM_TEXT = 'The vault is locked — enter the second password to unlock.';
const BLOCKED_TEXT = i18nKey('The vault is locked — waiting on it: {who}. Enter the second password to unlock.');
const NOTHING_YET = i18nKey('Nothing has been refused yet — whatever the lock stops is named here as it happens.');
const ROW_LINE = i18nKey('{who} — {what}');
const MORE_LINE = i18nKey('…and {n} more, refused while it is locked');
// B-627b (主开发 r6629, the flat form): the head once the lock has stopped someone — then ONE LINE A WAITER (src/vault-blocked.js WAITS:
// each kind of wait its own word, its params strings only), then «…and N more». BLOCKED_TEXT / ROW_LINE stay for a notice stored before
// (its joined strings still draw as they are)
const WAITING_TEXT = i18nKey('The vault is locked — what waits on it is listed below. Enter the second password to unlock.');
const MORE_PLUS = i18nKey('…and at least {n} more, refused while it is locked');   // n = the waiter lines past the eight shown + every waiter past a bound (a kind past a row's table, a caller past the list), each counted ONCE (B-627b follow, r6835 (1))
// lane vault-use-law (design q-043 D7): THE DAILY-FAILURE CARD's words — {who} = the actor's name (a conversation, a job,
// «someone at <address>»), {what} = the entry in words (VU.entryLabel), {n} = the failures in the day
const FAILING_TEXT = 'Failed vault uses in a day';   // + « — <who>: <what>» = THE row's identity (the store dedupes by bucket + text + action)
const FAILING_LINE = i18nKey('{who} was refused {what} {n} times in a day — the vault handed nothing out. Look at what it is doing.');
const FAILING_PW_LINE = i18nKey('{who} entered a wrong second password {n} times in a day.');
const FAILING_DOOR = i18nKey('Through {door}; the last answer was {code}.');
const FAILING_ONCE = i18nKey('Filed once a day for this caller and this entry — mark it done when you have looked.');
const FAILING_PW_HINT = i18nKey('If it was not you: lock the vault and change the sign-in password.');
// THE DAILY FAILING CARD IN THE PAGE's LANGUAGE (lane lg-vault-file, 主开发 r6887 / r6891 — the B-627b find of the same class: the card
// filled {who} with actorName's English fallback, {what} with VU.entryLabel's English, {door} with a slug and {code} with a code inside a
// translated sentence). THE FLAT FORM, the For-you store's law word for word (a word's params strings and numbers): the head is ONE flat
// word for each actor class (named, the name as text; anonymous), the entry is its own line (one word an entry kind), the door its own
// line (one word a door — a census of the doors that reach noteUse), the last answer worded ONLY where the page already words that code
// (src/lib/vault-unlock.js vaultWords), else drawn as a code. FAILING_LINE / FAILING_PW_LINE / FAILING_DOOR stay for a card stored before
// (STORED_WORDS_LEGACY). The plain `text` — the row's identity — stays the release's, byte for byte: one card stays one card.
const FAIL_HEAD = Object.freeze({
  conversation: { named: i18nKey('Conversation “{who}” was refused {n} times in a day — the vault handed nothing out. Look at what it is doing.'), anon: i18nKey('A conversation was refused {n} times in a day — the vault handed nothing out. Look at what it is doing.') },
  job: { named: i18nKey('Background job “{who}” was refused {n} times in a day — the vault handed nothing out. Look at what it is doing.'), anon: i18nKey('A background job was refused {n} times in a day — the vault handed nothing out. Look at what it is doing.') },
  automation: { named: i18nKey('Automation key “{who}” was refused {n} times in a day — the vault handed nothing out. Look at what it is doing.'), anon: i18nKey('An automation key was refused {n} times in a day — the vault handed nothing out. Look at what it is doing.') },
  human: { named: i18nKey('Someone at {who} was refused {n} times in a day — the vault handed nothing out. Look at what it is doing.'), anon: i18nKey('Someone on this instance was refused {n} times in a day — the vault handed nothing out. Look at what it is doing.') },
  system: { anon: i18nKey('VibeSpace itself was refused {n} times in a day — the vault handed nothing out. Look at what it is doing.') },
});
const FAIL_PW_HEAD = Object.freeze({ named: i18nKey('Someone at {who} entered a wrong second password {n} times in a day.'), anon: i18nKey('Someone on this instance entered a wrong second password {n} times in a day.') });
/** The entry, one word a kind (VU.entryLabel's own branches, in its order). */
const FAIL_ENTRY = Object.freeze({
  vault: i18nKey('It asked for the second password.'),
  contents: i18nKey('It asked for the stored values.'),
  host: i18nKey('It asked for a machine link token.'),
  file: i18nKey('It asked for a sealed file key.'),
  apikey: i18nKey('It asked for an automation key.'),
  agent: i18nKey('It asked for the agent secret “{thing}”.'),
  'store-accounts': i18nKey('It asked for the key of the accounts store.'),
  'store-mounts': i18nKey('It asked for the key of the mounts store.'),
  'store-integrations': i18nKey('It asked for the key of the integrations store.'),
  'store-channels': i18nKey('It asked for the key of the channels store.'),
  'store-app-secrets': i18nKey('It asked for the key of the app secrets store.'),
  'store-passkeys': i18nKey('It asked for the key of the passkeys store.'),
  'store-other': i18nKey('It asked for the key of the store “{thing}”.'),
  secret: i18nKey('It asked for the stored secret “{thing}”.'),
  named: i18nKey('It asked for “{thing}”.'),
  none: i18nKey('It asked for a stored value.'),
  missing: i18nKey('It asked for a stored value that does not exist — what it typed is not kept.'),   // 主开发 r7733 (iii)
});
/** The door, one word a door slug that reaches noteUse (the census: scripts/test-vault-failing-words.mjs); `any` = a door it does not know. */
const FAIL_DOOR = Object.freeze({
  setup: i18nKey('It came through the vault’s setup.'),
  unlock: i18nKey('It came through the vault’s unlock.'),
  change: i18nKey('It came through a change of the second password.'),
  confirm: i18nKey('It came through «Verify it’s you».'),
  'reveal-session': i18nKey('It came through the window that shows stored values.'),
  contents: i18nKey('It came through the list of stored values.'),
  reveal: i18nKey('It came through showing a stored value.'),
  'link-token': i18nKey('It came through a device link.'),
  'browser-login': i18nKey('It came through a website sign-in in an agent browser.'),
  'browser-proxy': i18nKey('It came through an agent browser’s proxy.'),
  service: i18nKey('It came through a background job’s start.'),
  run: i18nKey('It came through running a command with its secrets.'),
  paste: i18nKey('It came through a paste box.'),
  mint: i18nKey('It came through an agent storing a value it made.'),
  put: i18nKey('It came through an agent storing a value it was given.'),
  'vault-window': i18nKey('It came through the Vault window.'),
  store: i18nKey('It came through VibeSpace’s own read.'),
  passkey: i18nKey('It came through a passkey in an agent browser.'),
  'window-fill': i18nKey('It came through typing a stored value into an app’s window.'),   // 主开发 r8214: the train's door (src/server/window-fill-engine.js — the person's press in an app window's fill panel)
  any: i18nKey('It came through a vault door.'),
});
/** THE LAST ANSWER, worded ONLY where the page already words that code — the very keys of src/lib/vault-unlock.js vaultWords (pinned
 *  there by the suite), less a plain-words DEBT sentence (`corrupt` names a file path: test-plain-words keys its debt by its places, so
 *  it is never reused here); any other code is drawn AS a code. */
const FAIL_CODE_WORDS = Object.freeze({
  wrong_password: 'That is not the second password',
  password_too_short: 'At least 8 characters', same_as_sign_in: 'The second password must not be the sign-in password', same_password: 'The new second password is the old one',
  vault_not_set_up: 'The vault is not set up yet', already_set_up: 'The vault is already set up', busy: 'The vault is being set up — try again in a moment', human_only: 'Only a person can do this',
});
const FAIL_CODE_ANY = i18nKey('Its last answer was the code “{code}”.');
/** 主开发 r7849 (the look at the card): a code a person cannot read is said by the route's OWN sentence for it first, the code after
 *  it in brackets — the run door's refusals that can fill this card (src/vault-run.js WORDS, said for a person); any other code is
 *  drawn as a code (FAIL_CODE_ANY). Under the same frame as a worded answer (FAIL_ANSWER_LEAD). */
const FAIL_RUN_SAID = Object.freeze({
  entry_not_runnable: i18nKey('The entry is not open for agent runs (entry_not_runnable).'),
  use_not_granted: i18nKey('The entry is not granted to it for this use (use_not_granted).'),
  not_granted: i18nKey('It holds no grant for the entry (not_granted).'),
  grant_expired: i18nKey('The approval it had for the entry has ended (grant_expired).'),
  entry_unknown: i18nKey('The vault holds no such entry (entry_unknown).'),
  entry_has_its_own_door: i18nKey('The entry is used through its own door, never through a run (entry_has_its_own_door).'),
  entry_too_short_to_mask: i18nKey('The value is too short to be hidden in what the run prints (entry_too_short_to_mask).'),
  ask_denied: i18nKey('Its run was refused on its card (ask_denied).'),
  cwd_refused: i18nKey('It ran outside its own project folder (cwd_refused).'),
  tool_not_found: i18nKey('The program it named was not found (tool_not_found).'),
});
/** 主开发 r7136 (2): a WORDED last answer is drawn under ITS FRAME, as the unworded one is — the page's own sentence alone read as an
 *  instruction to the person; this lead line says it was the caller's last answer. */
const FAIL_ANSWER_LEAD = i18nKey('Its last answer was:');
/** r7136 (1): a door's or a code's name is looked up among the table's OWN names only — a name like an inherited property
 *  (constructor, toString) is no row, never a function in a line (the store would refuse the whole card). */
const ownWord = (table, name) => (Object.prototype.hasOwnProperty.call(table, name) ? table[name] : null);
/** The callers' own English fallbacks for «no name» (the census: every fallback-shaped literal an actor of noteUse can carry). */
const FAIL_FALLBACKS = Object.freeze(['a conversation', 'a job', 'someone', 'someone on this instance', 'an unnamed caller', 'An agent']);

/** B-627b (主开发 r6522 / r6629): THE LOCKED ITEM's WORDS from the epoch's blocked summary — PURE (the filing below and the suites read
 *  it). Lines of ONE level: the head, ONE LINE A WAITER (src/vault-blocked.js itemWords — a flat word each, its params strings only:
 *  the For-you store's law), then «…and N more»; `detail` = the plain English record (THE one filler, VB.english). */
function blockedItemWords(summary) {
  const w = summary && summary.count ? VB.itemWords(summary) : null;
  const lines = w ? [...w.lines, ...(w.more ? [{ key: w.plus ? MORE_PLUS : MORE_LINE, params: { n: w.more } }] : [])] : [{ key: NOTHING_YET }];
  return { w, detail: lines.map(VB.english).join('\n'), i18n: { text: { key: w ? WAITING_TEXT : LOCKED_TEXT }, detail: lines } };
}
/** THE DAILY FAILING CARD's WORDS (PURE; fileFailing files them, the suites read them). `c` = the engine's card (src/vault-use.js
 *  createFailures: { actor, by, entry, door, outcome, n }). → { text (the release's identity, byte for byte), detail (the lines' English
 *  through THE one filler), i18n, urgency, pw }. */
const failClean = (x, max) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
function failWho(c) {
  const raw = failClean(c.actor, 80);
  const cls = c.by === 'human' ? 'human' : c.by === 'job' ? 'job' : c.by === 'automation' ? 'automation' : c.by === 'system' ? 'system' : 'conversation';
  if (cls === 'human') { const at = /^someone at (.+)$/.exec(raw); return { cls, name: at ? failClean(at[1], 80) || null : null }; }
  if (cls === 'system') return { cls, name: null };
  return { cls, name: FAIL_FALLBACKS.includes(raw) ? null : VB.actorOf(raw) };
}
/** 主开发 r7733: WHAT THE CARD NAMES. An entry of the secrets store (its name, or a caller's address of it, `vault://…`) is named
 *  ONLY when it EXISTS, and by the name a person reads (its label; an agent's own entry by its own short name) — an address or an
 *  id is nothing a person can read. One that does NOT exist is said by ONE fixed sentence: no word the caller typed is kept (a value
 *  typed where a name belongs is never stored in the card). PURE: `names` = the engine's secretNames() rows, or null when they
 *  cannot be read (a locked vault). → { name } | { missing } | { unnamed } | null (an entry the card's own words already say). */
function seenEntry(entry, names) {
  const s = String(entry == null ? '' : entry);
  if (s === VU.MISSING_ENTRY) return { missing: true };   // r7849: the engine already kept the fixed word (the use line's law)
  if (s === VU.UNREAD_ENTRY) return { unnamed: true };
  let n = null;
  if (s.startsWith('vault://')) { const a = VU.addressedSecret(s); if (!a) return { unnamed: true }; n = a; }   // the use law's one read of an address (no run module loaded)
  else if (/^(?:secret|agent|totp|provider|keyfile|web-login):/.test(s)) n = s;   // the secrets store's entries a person names (a host link, a sealed file, an automation key keep their own words)
  else return null;
  if (!Array.isArray(names)) return { unnamed: true };
  const row = names.find((x) => x && x.name === n);
  if (!row) return { missing: true };
  const name = failClean(row.label || (n.startsWith('agent:') ? n.slice(n.lastIndexOf('/') + 1) : ''), 80);
  return name ? { name } : { unnamed: true };
}
function failEntryLine(entry, seen = null) {
  const n = String(entry || '');
  if (seen) return seen.name ? { key: /^(?:vault:\/\/)?agent:/.test(n) ? FAIL_ENTRY.agent : FAIL_ENTRY.secret, params: { thing: seen.name } } : { key: seen.missing ? FAIL_ENTRY.missing : FAIL_ENTRY.none };
  if (n === VU.VAULT_ENTRY) return { key: FAIL_ENTRY.vault };
  if (n === VU.CONTENTS_ENTRY) return { key: FAIL_ENTRY.contents };
  const kind = n.includes(':') ? n.slice(0, n.indexOf(':')) : '';
  if (kind === 'host' || kind === 'file' || kind === 'apikey') return { key: FAIL_ENTRY[kind] };
  if (kind === 'agent') { const t = failClean(n.slice(n.lastIndexOf('/') + 1), 64); return t ? { key: FAIL_ENTRY.agent, params: { thing: t } } : { key: FAIL_ENTRY.none }; }
  const store = /^(?:\.([a-z][a-z-]*)-key|([a-z][a-z-]*)\.key)$/.exec(n);
  if (store) { const id = (store[1] || store[2]).replace(/^browser-/, ''); return FAIL_ENTRY[`store-${id}`] ? { key: FAIL_ENTRY[`store-${id}`] } : { key: FAIL_ENTRY['store-other'], params: { thing: id } }; }
  // r7136 (4): a kind's own entry is named WITHOUT its kind prefix (the line's word already says the kind) — «smtp-relay», never «secret:smtp-relay»
  const t = failClean(kind ? n.slice(n.indexOf(':') + 1) : n, 80);
  return kind ? (t ? { key: FAIL_ENTRY.secret, params: { thing: t } } : { key: FAIL_ENTRY.none }) : t ? { key: FAIL_ENTRY.named, params: { thing: t } } : { key: FAIL_ENTRY.none };
}
function failingCardWords(c, seen = seenEntry(c && c.entry, null)) {   // `seen` = what the hub knows of the entry (fileFailing: seenEntry over its names) — unread, a secrets entry is never named by its id or address
  const pw = c.entry === VU.VAULT_ENTRY && c.by === 'human';
  const { cls, name } = failWho(c), n = Number(c.n) || 0;
  const head = pw ? (name ? { key: FAIL_PW_HEAD.named, params: { who: name, n } } : { key: FAIL_PW_HEAD.anon, params: { n } })
    : (name && FAIL_HEAD[cls].named ? { key: FAIL_HEAD[cls].named, params: { who: name, n } } : { key: FAIL_HEAD[cls].anon, params: { n } });
  const door = { key: ownWord(FAIL_DOOR, String(c.door || '')) || FAIL_DOOR.any };
  const code = String(c.outcome || '');
  const worded = ownWord(FAIL_CODE_WORDS, code) || ownWord(FAIL_RUN_SAID, code);   // r7849: the route's own sentence, the code in brackets
  const answer = pw && code === 'wrong_password' ? null : worded ? [{ key: FAIL_ANSWER_LEAD }, { key: worded }] : [{ key: FAIL_CODE_ANY, params: { code } }];   // the second password's head already says «wrong»
  const lines = [...(pw ? [] : [failEntryLine(c.entry, seen)]), door, ...(answer || []), { key: pw ? FAILING_PW_HINT : FAILING_ONCE }];
  const who = VB.actorName(c.actor, c.by === 'job' ? 'a job' : c.by === 'human' ? 'someone' : 'a conversation');   // THE IDENTITY's words — the release's, byte for byte
  const what = !seen || seen.name ? VU.entryLabel(c.entry) : seen.missing ? 'a stored value that does not exist' : 'a stored value';   // r7733 (iii): the identity keeps no typed word either
  return { pw, urgency: pw ? 'urgent' : 'high', text: `${FAILING_TEXT} — ${who}: ${what}`, detail: lines.map(VB.english).join('\n'), i18n: { text: head, detail: lines } };
}
function wireVaultHooks({ vault, auth = null, wss = null, hostTokens = null, plugins = null, sealed = [], integrations = null, redial = null, userTodos = null, log = console }) {
  const rederive = () => {
    if (integrations && typeof integrations.vaultChanged === 'function') { try { integrations.vaultChanged(); } catch (e) { log.warn?.(`[vault] the integrations rows were not re-derived: ${(e && e.message) || e}`); } }
  };
  if (hostTokens) vault.onOpen(() => hostTokens.adoptAll());
  if (plugins) vault.onOpen(() => plugins.sealSecrets());
  for (const s of sealed) vault.onOpen(() => s.seal());
  vault.onOpen(rederive);
  if (typeof redial === 'function') vault.onOpen(() => redial());   // a device link that dialed in LOCKED never said hello — it re-dials
  for (const s of sealed) if (typeof s.forget === 'function') vault.onLock(() => s.forget());   // verify r2 low: no decrypted copy outlives a lock
  vault.onLock((why) => {
    if (auth && auth.enabled) {
      // B-2c22 U1 (主开发 r9862 L2): the lock's own /ws release FIRST, as the release has it (every page socket closed with its code),
      // then every login revoked — which ends every live socket the logins held, on every road (src/login-sockets.js)
      if (wss) for (const c of wss.clients) { try { c.close(SIGNED_OUT_CODE, 'signed out: the vault was locked'); } catch { } }
      const n = auth.revokeAllTokens();
      log.log?.(`[vault] locked (${why}) — ${n} login(s) signed out`);
    }
    rederive();
    if (plugins && typeof plugins.vaultChanged === 'function') plugins.vaultChanged();
  });

  // THE ONE FOR-YOU ITEM (lane vault-relock-door → lane vault-locked-refusal-notice): at boot, a SET UP + LOCKED vault files it
  // so the owner is told the vault is waiting even on a client that was not open; its door (`vault-unlock`) opens the unlock
  // dialog (src/lib/user-todos-actions.js). A refusal that changes who the lock stopped (the engine's `onBlocked`) files /
  // refreshes the SAME row — its line names them (`BLOCKED_TEXT`), its detail one line each. A SECOND boot while still locked
  // re-files the same row (the store dedupes by sessionKey + text + action); a vault that is NOT set up files nothing;
  // `onUnlock` resolves it (a person's unlock on any device, through the store's broadcast, clears it everywhere).
  let itemId = null;
  const isVaultItem = (it) => !!it && it.sessionKey === VAULT_INBOX_KEY && !!it.action && it.action.type === 'vault-unlock';
  function fileItem(summary = null) {
    const { w, detail, i18n } = blockedItemWords(summary);   // B-627b: THE item's lines (PURE, above)
    // the owner set it aside during THIS lock epoch (dismissed / done — not the unlock's own resolve) ⇒ quiet until the next
    const prev = itemId ? userTodos.get(itemId) : null;
    const since = (vault.facts() || {}).lockedSince || 0;
    if (w && prev && prev.status !== 'open' && prev.resolvedBy !== 'vault' && (Number(prev.resolvedAt) || 0) >= since) return;
    try {
      const r = userTodos.add(VAULT_INBOX_KEY, { origin: 'vault', kind: 'action', urgency: 'urgent', by: 'agent', sessionName: 'Vault', text: VAULT_ITEM_TEXT, detail,
        i18n, action: { type: 'vault-unlock' } });
      if (r && r.id) itemId = r.id;
    } catch (e) { log.warn?.(`[vault] the vault's For-you item was not filed: ${(e && e.message) || e}`); }
  }
  if (userTodos) {
    const loud = () => VL.vaultLoudState({ facts: vault.facts() }).item;   // lane vault-locked-loud: THE table's word — set up + locked
    const boot = (late) => {
      // an older build's restart notice (its own text) gives way to THE item — never two rows for one lock
      try { for (const it of userTodos.forSession(VAULT_INBOX_KEY)) if (isVaultItem(it) && it.text !== VAULT_ITEM_TEXT) userTodos.setStatus(it.id, 'done', 'vault'); } catch { /* gone already */ }
      if (loud()) fileItem(typeof vault.blockedSummary === 'function' ? vault.blockedSummary() : null);
      else if (late) { try { for (const it of userTodos.forSession(VAULT_INBOX_KEY)) if (isVaultItem(it) && it.status === 'open') userTodos.setStatus(it.id, 'done', 'vault'); } catch { } }   // B-44f3: unlocked before the read (THE item's own test — no new branch on its type)
    };
    // B-44f3 (For you held unread — the verdict's M1b): judged at the READ, by the lock state of then — while held a lock could file
    // no item and an unlock could close none, so the file's item would come back «locked» over an open vault
    const late = typeof userTodos.isHeldUnread === 'function' && userTodos.isHeldUnread();
    if (typeof userTodos.whenRead === 'function') userTodos.whenRead(() => boot(late), "the vault's For-you item"); else boot(false);
    vault.onLock(() => { if (loud()) fileItem(null); });   // lane vault-locked-loud: the moment it locks (a lock act, the idle lock) — not first at a refusal
    if (typeof vault.onBlocked === 'function') vault.onBlocked((summary) => fileItem(summary));
  }
  // lane vault-use-law (design q-043 D7): THE DAILY-FAILURE CARD — one item per actor × entry, filed when the engine's count
  // reaches 20 in a day (`onFailing` runs once a day per pair); the owner resolves it, an unlock never does
  function fileFailing(c) {
    let names = null;   // 主开发 r7733: the entry is named by what a person reads, and only when it exists (seenEntry) — read here, at the 20th failure
    try { names = vault.state() === 'unlocked' && typeof vault.secretNames === 'function' ? vault.secretNames() : null; } catch { names = null; }
    const w = failingCardWords(c, seenEntry(c.entry, names));   // lane lg-vault-file r6891: THE card's words (PURE, above) — flat words, the release's identity text
    try {
      userTodos.add(VAULT_INBOX_KEY, { origin: 'vault', kind: 'notice', urgency: w.urgency, by: 'agent', sessionName: 'Vault', text: w.text, detail: w.detail, i18n: w.i18n });
    } catch (e) { log.warn?.(`[vault] the failed-uses item was not filed: ${(e && e.message) || e}`); }
  }
  if (userTodos && typeof vault.onFailing === 'function') vault.onFailing((c) => fileFailing(c));
  if (userTodos) vault.onUnlock(() => {
    try { for (const it of userTodos.forSession(VAULT_INBOX_KEY)) if (it.action && it.action.type === 'vault-unlock') userTodos.setStatus(it.id, 'done', 'vault'); } catch { /* the item is already gone */ }
  });
}

// THE VAULT WINDOW'S 「需要你」 (lane vault-window-v2, design q-047 §3.4) — the band at the window's top is the For-you list's
// own items of origin 'vault' (filtered — never a second queue). Two producers file them here:
//   · useFailed({ entry, name, code, who, verb, target, why, reach, missing, ended }) — a use door refused a caller by a cause the owner can act on
//     (locked / not granted / expired / the target's open asks / a resume's permission mode — PURE useFailVerdict): ONE notice per key × VERB × REASON per
//     hour (lane conversations-archive-verb: the notice says which verb, on what, why, and where to fix it); while it is open
//     each later failure of the hour updates its count; once answered, the hour's later failures are counted, never re-filed
//   · keysRevoked({ names }) — r5832 (3): automation keys a load revoked because their values were gone from the vault (no person
//     revoked them): ONE notice a load, the count and the names
//   · agentPut({ entry, name, who }) — an agent stored a value it had SEEN (q-043 §9 `put`: its door calls this): ONE
//     notice per store act; nothing re-files it once answered
// The words ride as STRUCTURE (the client says them in its language); the English is the store's dedupe key.
const fillKey = (l) => String(l.key).replace(/\{(\w+)\}/g, (m, k) => { const v = l.params && l.params[k]; return v == null ? m : typeof v === 'object' ? String(v.key || '') : String(v); });   // a param that is words ({key}) gives its English key
// lane vault-key-row-compact: the notice's head says the verb in the closed table's own words (PURE src/automation-keys.js)
const verbLabelOf = (verb) => { try { const row = require('../automation-keys.js').scopeOf(String(verb || '')); return row ? row.label : null; } catch { return null; } };
function createVaultAttention({ userTodos = null, now = () => Date.now(), log = console } = {}) {
  const hours = new Map();   // `entry|verb|code` → { next, itemId } (lane conversations-archive-verb: one hour per key × verb × reason)
  const file = (words, action) => userTodos.add(VAULT_INBOX_KEY, {
    origin: 'vault', kind: 'notice', urgency: 'normal', by: 'agent', sessionName: 'Vault',
    text: words.english || fillKey(words.text), detail: words.detail.map(fillKey).join('\n'), i18n: { text: words.text, detail: words.detail }, action,   // lane vault-key-row-compact: a use failure's dedupe text = its head + its cause
  });
  /** → the item filed / updated, or null (no cause the owner is told about, a merged failure, no store). */
  function useFailed({ entry = null, name = null, code: refusedAs, who = null, verb = null, target = null, why = null, reach = null, missing = null, ended = false } = {}) {   // `why` = the door's own words (audited; the card says the owner's); `reach` = the grant's reach a refusal names (lane key-instance-scope); `missing` = { mode, label }, the permission mode a resume lacked, in the words of the form that offers it (label null: it offers none, so the notice names no tick)
    if (!userTodos) return null;
    const code = ended && refusedAs === 'asks_open' ? 'asks_not_dismissed' : refusedAs;   // row B-ce17: an archive that ENDED its conversation and met an open ask of it: the notice says it is ended (one hour with an ask that could not be dismissed)
    const entryKey = String(entry || 'apikey:*').slice(0, 200), mode = missing && missing.mode && missing.label ? String(missing.mode).slice(0, 80) : null;
    const key = `${entryKey}|${String(verb || 'use').slice(0, 40)}|${String(code || '').slice(0, 40)}${mode ? `|${mode}` : ''}`;   // (another mode is another reason: each is a tick of its own)
    const prev = hours.get(key) || null;
    const v = VI.useFailVerdict(prev && prev.next, { code, at: now(), who, target, verb });
    if (!v.counted) return null;
    const open = prev && !v.fresh && prev.itemId ? userTodos.get(prev.itemId) : null;
    if (!v.fresh && !(open && open.status === 'open')) { hours.set(key, { next: v.next, itemId: prev && prev.itemId }); return null; }   // answered inside the hour: counted, never re-filed
    try {
      const it = file(VI.useFailCard({ name, verb, verbLabel: verbLabelOf(verb), target, code, reach, who, mode: mode ? String(missing.label) : null, next: v.next }), { type: 'vault-use-failed', entry: entryKey, verb: verb || null, code: code || null });
      hours.set(key, { next: v.next, itemId: it && it.id });
      while (hours.size > 256) hours.delete(hours.keys().next().value);
      return it;
    } catch (e) { log.warn?.(`[vault] a failed use of ${key} was not filed: ${(e && e.message) || e}`); return null; }
  }
  function agentPut({ entry, name = null, who = null } = {}) {
    if (!userTodos || !entry) return null;
    try { return file(VI.rotateCard({ name: name || entry, who }), { type: 'vault-rotate', entry: String(entry).slice(0, 200) }); }
    catch (e) { log.warn?.(`[vault] the rotate suggestion for ${entry} was not filed: ${(e && e.message) || e}`); return null; }
  }
  /** r5832 (3) (lane login-request-card): automation keys a load revoked because their values were gone from the vault — ONE notice
   *  a load that revoked any (the engine says it once), the count and the names */
  function keysRevoked({ names = [] } = {}) {
    if (!userTodos || !Array.isArray(names) || !names.length) return null;
    try { return file(VI.keysRevokedCard({ names })); }
    catch (e) { log.warn?.(`[vault] the notice of ${names.length} revoked automation key(s) was not filed: ${(e && e.message) || e}`); return null; }
  }
  return { useFailed, agentPut, keysRevoked, _hours: hours };
}

module.exports = { wireVaultHooks, blockedItemWords, WAITING_TEXT, MORE_PLUS, createVaultAttention, SIGNED_OUT_CODE, VAULT_INBOX_KEY, RELOCK_TEXT, LOCKED_TEXT, VAULT_ITEM_TEXT, BLOCKED_TEXT, NOTHING_YET, ROW_LINE, MORE_LINE,
  FAILING_TEXT, FAILING_LINE, FAILING_PW_LINE, FAILING_DOOR, FAILING_ONCE, FAILING_PW_HINT,
  failingCardWords, seenEntry, FAIL_RUN_SAID, FAIL_HEAD, FAIL_PW_HEAD, FAIL_ENTRY, FAIL_DOOR, FAIL_CODE_WORDS, FAIL_CODE_ANY, FAIL_ANSWER_LEAD, FAIL_FALLBACKS };   // lane lg-vault-file r6891: the card's flat words   // lane vault-use-law: the daily-failure card
