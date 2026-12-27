'use strict';
/**
 * THE PASTE DOOR (lane vault-paste-request — the owner 2026-10-23: 「应该允许你给我弹一个保险库输入框让我直接 paste 进去，省得
 * 我还得手动去保险库搞」) — ORCH over PURE src/vault-paste.js. An AGENT asks for a secret (POST /api/agent/vault/secret-request
 * with its conversation's own vsst_ bearer — `vibespace-vault request "<what>" --purpose "<why>" …`); the OWNER pastes it
 * into the box its For-you item draws, or refuses (POST /api/vault/secret-requests/:id/answer — a person on this page only, any
 * bearer refused human_only); the value goes to the ONE writer of its place and nowhere else; the asking conversation
 * reads a receipt at its next turn (the delivery stash — free, no wake): what was stored where, never the value.
 *
 *   · THE ITEM IS THE REQUEST: ONE For-you action item (origin vault), action { type: 'secret-request', requestId, into,
 *     kind, conv, scope } — ids and the place; the agent's words ride the item's own words (P.wordsOfItem), never a value. It survives a restart (the owner may paste
 *     tomorrow): the index below is rebuilt from the store at the first call. ONE STATE: the item leaving 'open' by any
 *     other door (✓, ✕, a reopen elsewhere settled, a clear) is a REFUSAL the agent is told, with its cause.
 *   · THE WRITERS: a registry field ⇒ the integration store's setIntegration (trimmed and validated there by the field's
 *     own `validate`, sealed, its masked view broadcast — a refusal names the field and the rule, never the value); a free
 *     entry ⇒ the engine's secretPut under `secret:<10 hex>` (the label, the kind and a note naming who asked and why
 *     ride beside the box) — and, with the setting below on, the conversation that asked may use that NEW entry in runs for 8
 *     hours (the run door's grantPasted: a lock ends it, each new command shape still shows its card). A LOCKED vault ⇒ `vault_locked` by name,
 *     nothing written, the item stays (the box says it, 解锁… inline); NOT SET UP ⇒ a free entry `vault_not_set_up` (a
 *     field still goes to its store, which keeps its key beside its data until the vault is set up).
 *   · THE VALUE is a request body field the route took OFF the body before this door saw it: handed to the writer, then
 *     dropped — never on the item, the audit, a log line, a broadcast, an answer or the receipt.
 *   · THE USE LAW: a stored paste is a `vault-use` of its entry for the conversation that asked (door `paste`, its purpose,
 *     a receipt) — `vibespace-vault uses` reads it back; the agent's receipt names the same receipt.
 *   · THE 8-HOUR GRANT (lane vault-use-grants round 6/7): a new entry's request that names its hosts (`--host`) — and the setting
 *     `vault.requestGrantsRequester` on (default) — says on its card that the conversation that asked may use it in commands to
 *     those hosts for 8 HOURS; the paste opens that run grant (the run door's grantPasted, which is HANDED the hosts — round 7)
 *     to the REQUESTING conversation ONLY. HOST-SCOPED: a command TOWARD those hosts runs with no card; a command to any other
 *     host (or a request that named no hosts) still draws the card; a vault lock ends it; the entry's own «Usable by agent runs»
 *     switch is untouched — and the entry records the hosts and who asked (the Vault window's «filled by you · asked for by …»
 *     origin). The setting is read again at the paste: switched OFF meanwhile ⇒ NOTHING is granted — the receipt tells the agent
 *     to request the secret and the owner opens the entry in the Vault window.
 *   · BOUNDS: 4 open requests per conversation and 64 on the hub (then too_many_requests); the same conversation × place
 *     while one is open ⇒ its id again (already: 'open'); after a refusal the same place is quiet for 10 minutes
 *     (request_quiet — the agent was told so in its receipt).
 *   · THE WORDS OF AN ENTRY (lane vault-entry-description — the owner 2026-11-02: the first agent writes them free, later changes
 *     wait for the owner's approval, names too): a NEW entry's request carries its description (`--note`) beside its name; the paste box
 *     shows both, editable — the OWNER's words at the paste win. Later an agent PROPOSES (`vibespace-vault describe` — an entry
 *     it may reference, its list's): ONE For-you item `vault-words-ask` (允许 / 拒绝; it waits for the owner — a late answer counts; a
 *     lock withdraws it), the words on the item's own lines (old → new); the owner's Allow writes them through the engine's ONE writer
 *     (editEntryWords — proposedBy the agent, approvedBy the owner) and the agent reads a receipt at its next turn. The owner's own
 *     Edit… in the Vault window goes through the same writer (ownerWords). The creator has no later right of its own.
 *   · A WEBSITE LOGIN (lane login-request-card, B-a681): `--kind login --host <site>` is the same request on the same road — the
 *     same item, limits, quiet period and receipt road; its place is the site (`login:<origin>`), the action's `hosts` carries it.
 *     The owner types the add door's own fields on the card (src/lib/vault-login-row.js loginFields: the site fixed by the ask,
 *     the user name, the password, an optional two-step code's NAME — one that names no entry refused HERE by name, the add door
 *     checks its shape only); the answer goes to THE web-login door's ONE writer and validator (src/server/browser-logins.js
 *     addOwn — the site from the REQUEST, never the body) and lands ONE `web-login:<origin>#<user>` entry, no free entry. «Let it
 *     sign in» (ticked by default when `vault.requestGrantsRequester` is on) writes ONE STANDING grant row through the grants
 *     store's ONE writer (logins.grant: `conversation:<this conversation>` on `<origin>#<user>`, nothing wider) — master's
 *     browser-login grant has no time grain, so the card says «until you remove it» (revisited when the pivot lands one).
 *   · THE CONVERSATION THAT ASKED IS THE ONE THAT GOES ON (row B-0b2c): a card waits for days, and a resume as a copy may give the conversation another id meanwhile. Whoever asked is looked for by the id it
 *     asked under AND by when it asked (src/server/stored-by.js doersNow, the rule of a draft): a login's and a code's right, the 8-hour right's window, the receipt, its open requests and its ten quiet minutes
 *     are the ones of the conversation that goes on, never of the earlier id opened again. Not known just now, or not shown: what the owner typed is stored and a standing right is given to nobody.
 */
const crypto = require('crypto');
const GS = require('./grants-store.js'), { landing } = GS;   // B-574d: a step behind the grants' landing
const GM = require('../grant-model.js');
const P = require('../vault-paste.js');   // PURE: the ask's rules, the card's words, the receipt, a free entry's facts
const VK = require('../vault-kinds.js');   // PURE (lane vault-entry-description): which kinds carry words (the `words` surface)
const VI = require('../vault-inventory.js');   // PURE: an entry's row (the name the window shows, its description)
const V = require('../vault.js');   // B-3fb5: AGENT_NS_RE — the whole name of an agent's own entry (agent:<scope>/<name>)
const VR = require('../vault-run.js');   // PURE: an entry's reference (B-3fb5: the delete line names it — the window's use counts end there)
const VB = require('../vault-blocked.js');   // PURE: a caller's name in words; THE words toward an agent on a locked refusal
const SS = require('../secret-shapes.js');   // B-a14b's last remainder (r2175 (5)): the request's words belted at the record's WRITE, as their readers do
const URL_ = require('url');   // lane login-request-card: a site's Unicode form beside its punycode one (P.siteWords takes the function)
const VF = require('../vault-file.js');   // PURE (lane lg-vault-file, B-0830): a FILE entry's name, cap and words
const TA = require('../team-answer.js');   // row B-5418: PURE — whom the login's tick lets sign in, where the one who asked is of a team
const SB = require('./stored-by.js');   // row B-0b2c: who a conversation is called now that asked under an id it had then

const FROM_NAME = 'Vault';
const SETTLED_MAX = 256;
/** The door's own codes (the PURE module's are P.WORDS) — English, toward the agent or the owner's page. */
const MORE_WORDS = Object.freeze({
  unauthorized: 'only a running conversation asks for a secret, with its own session token',
  job_no_use: 'a Background Work job cannot ask the user for a secret — the conversation that owns the job asks',
  request_quiet: 'the user refused that a moment ago — do not ask again for 10 minutes; carry on without it',
  too_many_requests: `too many paste requests are waiting on the user (${P.LIMITS.openPerConversation} per conversation) — wait for their answers`,
  login_not_yours: 'no web login you may use by that name',   // B-ab6c: ONE sentence for every name this conversation may not use — nothing is learned of it
  login_update_open: 'the user is already asked for the new password of that login — try it again after they answer',   // r5200 should 3: ONE open update ask a login, across conversations
  unfiled: 'the request could not be filed in the user\'s tray — nothing was asked',
  ask_unknown: 'that request is gone',
  ask_settled: 'that request was already answered',
  ask_saving: 'the answer to this request is being saved: one moment',   // B-574d
  bad_answer: 'the answer is store (with the value) or deny',
  vault_locked: VB.agentWords('a person unlocks it on this instance\'s page'),
  vault_not_set_up: 'the vault is not set up yet — set the second password first (⚙ System ▸ Vault…), then save it',
  invalid_value: 'that value is not accepted by the field',
  store_failed: 'the value could not be saved — nothing changed',
  entry_not_deleted: 'the entry was not deleted: the storage did not write it (it is slow or failing). What others were allowed of it is taken back here, and the Background jobs that use it were stopped — delete it again to finish',   // B-574d
  vault_use_marks_unread: 'the vault-use marks could not be read — nothing was deleted; VibeSpace reads them again by itself, then delete again',   // r3130 (b)
  entry_unknown_id: 'that stored value is not there any more',
  entry_unknown: 'no entry this conversation may use has that reference — `vibespace-vault list` names them',   // lane vault-entry-description
  words_pending: 'a change of that entry\'s words already waits on the user — wait for their answer',
  // lane login-request-card
  login_no_door: 'this server keeps no website logins — nothing was asked',
  login_totp_unknown: 'no two-step code of that name is in the vault — pick one from its list, or add it with «Two-step code…»',
  // lane totp-request-card
  totp_no_door: 'this server keeps no two-step codes — nothing was asked',
  // lane lg-vault-file (B-0830 U2)
  file_in_flight: 'that file is still being saved — wait for its answer',
  // B-0830 U3b: an agent asks the owner to decrypt a key
  use_not_granted: 'that key is not one this conversation may use now — vibespace-vault list names the ones it may (ask for one first: vibespace-vault request <vault://…> --for "<why>"); nothing was asked',
  owner_unread: 'which conversation stored that entry is not known just now: VibeSpace is still reading its Task Group list, which keeps the earlier ids of a conversation. It is read again within a few minutes — run the same command again then; nothing was asked',   // row B-c902
  owner_not_shown: 'VibeSpace cannot tell that this conversation stored that entry: it stands under an id the conversation may have had before, and what is kept of its earlier ids does not show whose it is. Store it again (`vibespace-vault put`) and use the new reference, or ask the user to share this one with this conversation («Who may use it…» on its row); nothing was asked',
  decrypt_asked: 'the user is already asked to decrypt that key (another conversation asked) — once it is decrypted a run with it needs no passphrase; nothing was asked',
  decrypt_no_door: 'this server cannot decrypt a key here — nothing changed',
});
const STATUS = Object.freeze({
  unauthorized: 401, job_no_use: 403, 'todos-unread': 503, request_quiet: 429, too_many_requests: 429, unfiled: 503, ask_unknown: 404, ask_settled: 409, ask_saving: 409, login_update_open: 409,
  use_not_granted: 403, owner_unread: 503, owner_not_shown: 409, not_a_file: 409, decrypt_asked: 409, decrypt_no_door: 409, not_encrypted: 409, decrypt_unsupported: 400, decrypt_no_tool: 501, decrypt_no_memory_place: 501, decrypt_reference: 400,   // B-0830 U3b
  bad_answer: 400, vault_use_marks_unread: 503, vault_grants_unread: 503, vault_locked: 423, vault_not_set_up: 409, invalid_value: 400, store_failed: 500, entry_not_deleted: 503, value_required: 400, value_too_long: 400, entry_unknown_id: 404,
  entry_unknown: 404, words_not_here: 400, words_same: 409, words_pending: 409,   // lane vault-entry-description
  totp_no_door: 409, file_in_flight: 409, totp_bad_name: 400, totp_words: 400, totp_host: 400, exists: 409, bad_uri: 400, hotp_unsupported: 400, bad_seed: 400, seed_too_short: 400, bad_digits: 400, bad_period: 400, bad_algorithm: 400, bad_text: 400, bad_name: 400, name_required: 400, bad_way: 400,   // lane totp-request-card (the two-step add door's own codes)
  login_no_door: 409, login_channel_unmediated: 409, no_browser_key: 409, 'session-gone': 410, store_unread: 503,   // the late door's own (src/server/browser-key.js channelBehind)
  login_totp_unknown: 400, login_site_required: 400, login_one_site: 400, login_bad_origin: 400, login_words: 400, login_password_lines: 400, login_bad_user: 400, bad_totp: 400, not_written: 500, unreadable: 500,   // lane login-request-card (+ the add door's own codes + r29 channel law)
});
const named = (code, extra = {}) => ({ ok: false, code, words: MORE_WORDS[code] || P.WORDS[code] || code, ...extra });
const statusOf = (code) => STATUS[code] || 400;

/**
 * @param {object} o
 * @param {object} o.vault         src/server/vault-engine.js (state, secretPut, noteUse, audit, blocked)
 * @param {object} [o.integrations] src/server/integration-store.js (setIntegration — THE writer of a row's values; publicView)
 * @param {object} [o.userTodos]   the For-you store (the item IS the request)
 * @param {object} [o.deliver]     the delivery ladder (stashFor — the receipt rides the asking conversation's next turn)
 * @param {object} [o.vaultRun]    src/server/vault-run-door.js (grantPasted — the asker may use a NEW free entry in runs)
 * @param {object} [o.logins]      src/server/browser-logins.js (addOwn — THE web-login writer; grant — the 用于… row) — lane login-request-card
 * @param {function} [o.namesNow]  row B-0b2c: ([{ id, at, kept }]) → what the conversations called so then are called now | null: not known just now (groups-hold namesOver's `owners`); none wired: by the id it asked under
 * @param {function} [o.windows]   row B-0b2c: () → [{ scope, conv }], the windows that run now and the conversation each shows (null: none of its own yet); none handed in: the one it asked from
 * @param {function} [o.whenNames] row B-0b2c: (fn) → fn whenever `namesNow` may answer another thing: once it is known at this start, and at each change after (groups-hold whenNames)
 */
function create({ vault, integrations = null, userTodos = null, deliver = null, vaultRun = null, useGrants = null, logins = null, totp = null, runOf = () => null, namesNow = null, whenNames = null, windows = null, loginChannel = null, setting = () => undefined, log = () => {}, now = () => Date.now(), vaultJob = null, contents = null } = {}) {   // contents: B-0830 U3b — the Vault window's contents door, whose decryptFile is THE decrypt road (the page's 验证是你 window, the standing list read again, the forget after a landed store)   // vaultJob: lane vault-job-approval — a deleted entry's Background-job approvals go with it, its jobs stop   // totp + runOf: lane totp-request-card (src/server/vault-totp.js — addEntry, THE person's two-step writer; grant, the entry's «Use for…»; runOf = the wiring's: a running conversation's run)
  let loginChannelFn = typeof loginChannel === 'function' ? loginChannel : null;
  const setLoginChannel = (fn) => { loginChannelFn = typeof fn === 'function' ? fn : null; };
  // lane vault-use-grants: does a request that names its hosts grant the asker? (Settings ▸ vault.requestGrantsRequester — default on)
  // lane vault-use-grants round 5 (MAJOR item 2): the setting gates the 8-HOUR run grant (via vaultRun.grantPasted) — it no
  // longer needs useGrants (r4's standing member, which did, is gone). Default on; off ⇒ the asker must `request` to use it.
  const grantsAsker = () => { let v; try { v = setting('vault.requestGrantsRequester'); } catch { v = undefined; } return v !== false && v !== 'false'; };
  if (!vault) throw new TypeError('vault-paste-door: vault is required');
  const open = new Map();      // requestId → { requestId, todoId, conv, at, scope, sessionKey, who, words, purpose, target, place }
  const quiet = new Map();     // the refused request's id → { conv, at, place, until }: whose quiet it is, and when it was called so
  const settled = new Set();   // requestIds answered here (ask_settled vs ask_unknown) — bounded
  const filing = new Set();   // lane lg-vault-file (B-0830 U2): requestIds whose FILE is being sealed now (filePut is off the loop)
  const settling = new Set();  // item ids this door resolves itself (its own onStatus is not a refusal)
  let indexed = false;
  const audit = (event, line) => { try { vault.audit(event, line); } catch (e) { log(`the audit line could not be written (${e.message})`); } };
  const placeOf = (t) => (t.kind === P.DECRYPT_KIND ? `decrypt:${t.entry}` : t.kind === 'field' ? `field:${P.intoOf(t)}` : t.kind === P.LOGIN_KIND ? (t.update ? `login-update:${t.update}` : `login:${t.origin}`) : t.kind === P.TOTP_KIND ? `totp:${String(t.label).toLowerCase()}` : t.kind === 'entry' && t.entryKind === P.FILE_KIND ? `file:${String(t.label).toLowerCase()}` : `entry:${String(t.label).toLowerCase()}`);   // totp: lane totp-request-card (its name, else the agent's words)   // login: lane login-request-card (its ONE site)   // file: lane lg-vault-file (B-0830 U2)
  /** ROW B-0b2c: WHO ASKED, BY WHAT THAT CONVERSATION IS CALLED NOW. A card waits for the owner, for days if need be; a resume may give the conversation another id meanwhile, and the earlier id, opened again, is
   *  another conversation. A record keeps the id it was asked under (`conv`, and the audit's lines); who gets the RIGHT, who is TOLD, whose open requests are counted and whose quiet ten minutes they are goes by the
   *  id it has now, asked as it is used, by when it asked (`at`): the rule of a draft, one act and one doer (src/server/stored-by.js doersNow). → { id } | { unread } that list cannot be asked just now | { unshown } it
   *  does not show it. In both what the owner typed is stored and the right is nobody's, but for one: the eight hours, where the very window it asked from still runs and shows that id (windowFor) */
  const filedAs = (q) => ({ id: q.conv, at: q.at }), askerNow = (q) => (q.conv ? SB.doersNow(namesNow, [filedAs(q)])[0] : { unshown: true });
  /** …and which of `list` the conversation `conv` asked for itself (the list not to be asked just now: by the ids alone). One the list does not show counts for whoever has the very id it was asked under, for its
   *  receipt goes there too (a door that reads its words out goes by its window as well: openFor) */
  const itsOwn = (conv, all) => SB.ownOf(namesNow, conv, now(), all.filter((q) => q.conv), filedAs);
  /** …and the PERSON hears it at the press: the card had promised those eight hours (one fact in the answer; the page has the sentence) */
  const promisedNot = (hours) => (grantsAsker() && !hours ? { notGiven: true } : {});
  const notGiven = (q, who) => { const code = who.id ? 'asker_not_running' : who.unread ? SB.REFUSED.unread : SB.REFUSED.unshown; log(`${q.requestId}: the permission was given to nobody (${code}): ${who.id ? 'the conversation that asked runs in no window now' : `which conversation asked is ${who.unread ? 'not known just now' : 'not shown'}`}`); return code; };
  /** the window whose runs the 8-hour right is for ('' : none, and it is given to nobody): the one it asked from, as long as that one runs and shows the conversation; else the one that conversation runs in now, where
   *  that is known. A right for a window that is closed would be nobody's: it opens again under another name, and the receipt would promise eight hours to no one */
  const windowFor = (q, who) => {
    if (typeof windows !== 'function') return q.scope;
    let live = []; try { live = windows() || []; } catch { live = []; }
    const id = who.id || q.conv, shows = live.filter((w) => w && w.conv === id), at = shows.find((w) => w.scope === q.scope) || (who.id && shows[0]);
    return at ? String(at.scope) : '';
  };
  /** …and whose the line of the use is (`vibespace-vault uses` reads the lines of its window, and the receipt names this one): that window; none ⇒ the id it asked under, by which no window reads */
  const usedIn = (q) => windowFor(q, askerNow(q)) || q.conv;
  /** a refusal's ten quiet minutes: the conversation's that asked, whatever it is called by then */
  const quietNow = (conv, place) => { const until = itsOwn(conv, [...quiet.values()].filter((x) => x.place === place && x.until > now())).map((x) => x.until); return until.length ? Math.max(...until) : 0; };
  const hush = (id, q, place) => { const who = askerNow(q), t = now(); quiet.set(id, { ...(who.id ? { conv: who.id, at: t } : { conv: q.conv, at: q.at }), place, until: t + P.QUIET_MS }); for (const [k, x] of quiet) if (!(x.until > t)) quiet.delete(k); };
  const recordOf = (it) => {
    const a = it && it.action;
    if (!a || a.type !== P.ACTION_TYPE || !P.REQUEST_ID_RE.test(String(a.requestId || ''))) return null;
    const w = P.wordsOfItem(it);
    const target = P.withNote(P.targetOfAction(a, { label: w.label, words: w.words }), w.note);   // words: lane totp-request-card (a two-step ask with no name dedupes on them)   // lane vault-entry-description: + the description its words carry
    return { requestId: a.requestId, todoId: it.id, conv: String(a.conv || ''), at: Number(it.createdAt) || 0, scope: String(a.scope || a.conv || ''), sessionKey: it.sessionKey || null, who: String(it.sessionName || 'a conversation'),
      words: w.words, purpose: w.purpose, target, place: target ? placeOf(target) : null, grant: a.grant === true };
  };
  /** THE INDEX from the store (once — the items outlive a restart; a request is the item). */
  function index() {
    if (indexed || !userTodos) return;
    if (userTodos.isHeldUnread?.()) return;   // B-44f3: For you held unread — its list is empty because it is unread: never frozen as the index (built from the FILE after the read)
    indexed = true;
    // r5176 (4): a «not on disk yet» receipt mark read at a start — it did not land before the last stop (a landing clears it at once): lost,
    // the record says the agent was not told
    // the stash's own word decides: on disk (it landed; its clear was not saved) ⇒ the mark goes; the list HELD ⇒ its lift decides; else
    // it did not land before the stop: lost, «not told»
    startReceipts();
    try { for (const it of (userTodos.snapshot?.() || {}).open || []) { const q = recordOf(it); if (q) open.set(q.requestId, q); if (q && it.action.saving) endedAt(q, it.action.saving); const w = wrecordOf(it); if (w) wopen.set(w.proposalId, w); } } catch (e) { log(`the paste requests could not be read back: ${e.message}`); }
  }
  /** Boot (B-574d): a login whose sign-in right was on its way as the hub ended has its card and its receipt at the start, not at this door's first use (the hub's wiring, beside the run door's own pass) */
  function reconcile() { if (!userTodos) return; if (userTodos.isHeldUnread?.()) { userTodos.whenRead(index, 'the requests for a secret'); return; } index(); }
  const forget = (q) => { open.delete(q.requestId); settled.add(q.requestId); while (settled.size > SETTLED_MAX) settled.delete(settled.values().next().value); };
  /** The receipt at the asking conversation's next turn (the stash: free, never a wake). */
  // 主开发 r5164 (2) / r5176 (4), a silence of the release: THE AGENT'S RECEIPT OF THE PERSON'S ANSWER «queued in memory only» was a log line.
  // The person's own record says it now: the resolved For-you item carries `not-on-disk` (src/user-todos.js noteReceipt) until the receipt
  // LANDED (the stash's own word, stashOnDisk, at a landing) or a turn took it (`drained`); `not-queued` when it could not be queued, or the
  // stash's cap dropped it unread (`evicted`) — the agent was not told
  const owedReceipts = new Map();   // requestId (or a words proposal's id, r5319 (3)) → { conv, at, todoId, who }
  /** row B-0b2c: a receipt is filed under the id the asker had then, and goes on with it: on disk under the one it asked under, or the one it has now */
  const landedFor = (o, ref) => typeof deliver.stashOnDisk === 'function' && [...new Set([o.conv, askerNow(o).id])].some((c) => !!c && deliver.stashOnDisk(c, ref));
  let receiptWatch = false, dueArmed = false;
  const receiptsDue = new Map();
  const markReceipt = (todoId, who, requestId, word) => { if (!userTodos || !todoId || typeof userTodos.noteReceipt !== 'function') return true; try { userTodos.noteReceipt(todoId, word); return true; } catch (e) { log(`the receipt mark of ${requestId} could not be written: ${e.message} — kept, written again at the stash's next word`); return false; } };
  // the stash's words are read OFF their own turn (a drain is a prompt's road: nothing of ours rides it) and as one batch
  const flushDue = () => { dueArmed = false; for (const [ref, word] of [...receiptsDue]) { receiptsDue.delete(ref); const o = owedReceipts.get(ref); if (o && markReceipt(o.todoId, o.who, ref, word)) owedReceipts.delete(ref); } };
  const due = (ref, word) => { receiptsDue.set(ref, word); if (!dueArmed) { dueArmed = true; setImmediate(flushDue); } };
  // at a lift, a landing, or when the names are known (row B-0b2c): on disk ⇒ the mark goes; a mark of the LAST run (owed at a start) the stash does not hold now ⇒ lost, once both can be asked: it may stand under an id nobody can say yet
  const onDiskNow = () => { if (!owedReceipts.size) return; let held = false; try { held = typeof deliver.stashHeld === 'function' && !!deliver.stashHeld(); } catch { held = false; } for (const [ref, o] of owedReceipts) { let on = false; try { on = landedFor(o, ref); } catch { on = false; } if (on) due(ref, null); else if (o.fromStart && !held && !askerNow(o).unread) due(ref, 'not-queued'); } };
  const watchReceipts = () => {
    if (receiptWatch || !deliver) return;
    receiptWatch = true;
    // a receipt taken while the list is HELD lands at the LIFT (its listeners: onStashLift — the lift's own write tells no landing
    // listener) or at a later landing after a spell of failing (onStashLanded): both ask the stash's own word, stashOnDisk
    try { if (typeof deliver.onStashLift === 'function') deliver.onStashLift(onDiskNow); } catch { /* no lift word */ }
    try { if (typeof deliver.onStashLanded === 'function') deliver.onStashLanded(onDiskNow); } catch { /* no landing word */ }
    try { if (typeof whenNames === 'function') whenNames(onDiskNow); } catch { /* no word of the names */ }   // row B-0b2c: at every start the marks are read before what the conversations are called now is known
    try { if (typeof deliver.onStash === 'function') deliver.onStash((ev, cid, entries, extra) => { for (const e of entries || []) { const ref = e && e.ref ? String(e.ref) : ''; if (!owedReceipts.has(ref)) continue; if (ev === 'drained') due(ref, null); else if (ev === 'evicted') due(ref, extra && extra.by === 'person' ? 'put-away' : 'not-queued'); } }); } catch { /* no events */ }
  };
  /** r5176 (4): the receipt marks of the last run, read ONCE a start — a tick after the door is made (the stash may be made after it)
   *  and again at the index, whichever finds For you readable first. */
  let receiptsStarted = false;
  function startReceipts() {
    if (receiptsStarted || !userTodos || userTodos.isHeldUnread?.()) return;
    receiptsStarted = true;
    try { for (const type of [P.ACTION_TYPE, P.WORDS_TYPE]) for (const it of userTodos.resolvedOf?.(type) || []) startReceipt(it); } catch (e) { log(`the receipt marks of the last run could not be read again: ${e.message}`); }
  }
  setImmediate(() => { try { startReceipts(); } catch { /* the index runs it again */ } });
  /** r5176 (4): one `not-on-disk` receipt mark read at a START. */
  function startReceipt(it) {
    if (!it || !it.resolvedFact || it.resolvedFact.receipt !== 'not-on-disk' || !it.action) return;
    const ref = String((it.action.type === P.WORDS_TYPE ? it.action.askId : it.action.requestId) || ''), its = { conv: String(it.action.conv || ''), at: Number(it.createdAt) || 0 };
    if (owedReceipts.has(ref)) return;   // this run's own mark (its receipt told by this door): its stash's words decide, not the start
    let on = false, held = false;
    try { on = !!deliver && landedFor(its, ref); held = !on && !!deliver && ((typeof deliver.stashHeld === 'function' && !!deliver.stashHeld()) || !!askerNow(its).unread); } catch { on = false; }   // (…or it may stand under an id nobody can say just now: not lost)
    if (held) { owedReceipts.set(ref, { ...its, todoId: it.id, who: String(it.sessionName || 'a conversation'), fromStart: true }); watchReceipts(); return; }
    try { userTodos.noteReceipt?.(it.id, on ? null : 'not-queued'); } catch (e) { log(`the receipt mark of ${ref || it.id} could not be written at the start: ${e.message}`); return; }
    if (!on) log(`the receipt of ${ref || it.id} did not land before the last stop — lost; its record says the agent was not told`);
  }
  /** row B-0b2c: a receipt goes to the asker by the id it has now. Not known just now: under the one it asked under AS OF THEN, so it goes on with the conversation once the list can say (row B-8893), and where the list
   *  then cannot say whether that one has its id still, as of the answer (`orAt`: src/server/waiting-follow.js). Not shown is the same: it waits under that id, unless the list shows that the asker has LEFT it */
  const toldAs = (q) => SB.leftFor(askerNow(q), filedAs(q), now());
  function tell(q, o) {
    if (!deliver || typeof deliver.stashFor !== 'function' || !q.conv) { log(`${q.who}: the receipt for ${q.requestId} has no road (no delivery stash)`); return false; }
    const text = P.receiptText({ ...o, requestId: q.requestId, words: q.words, purpose: q.purpose, target: q.target }), to = toldAs(q);
    try {
      const st = deliver.stashFor(to.conv, { source: 'agent', kind: 'notification', fromName: FROM_NAME, ref: q.requestId, text, ...to.stands });
      if (st && st.stored === false) { log(`${q.who}: the receipt for ${q.requestId} is queued in memory only — ${st.why}`); owedReceipts.set(q.requestId, { conv: q.conv, at: q.at, todoId: q.todoId, who: q.who }); watchReceipts(); markReceipt(q.todoId, q.who, q.requestId, 'not-on-disk'); }
      return true;
    } catch (e) { log(`${q.who}: the receipt for ${q.requestId} could not be queued: ${e.message}`); markReceipt(q.todoId, q.who, q.requestId, 'not-queued'); return false; }
  }
  /** B-574d (主开发 r17816): THE SIGN-IN RIGHT GIVEN WITH A LOGIN IS ON ITS WAY TO THE DISK. The login is stored at the press; the card, its record and the agent's receipt end behind that landing, for each of the three says what the
   *  conversation may do. Till then the card is open, with nothing to press (`action.saving`: how it ends, and never the user's name). Not landed: stored, and the permission not written, as wherever a grant cannot be. A lock meanwhile
   *  leaves it (the press came first); closed by somebody else meanwhile, that stands, and the right is taken back. `give()` = the logins' own grant; `end(allowed)` = the card's end → its answer, or a promise of it */
  function givenWith(q, asker, login, give, end) {
    const a = GS.answering(useGrants, give, { own: true }), g = a.value, id = q.requestId;
    if (!g || !g.ok || a.none) return end(!!(g && g.ok));
    const key = GM.principalKey(GM.fromSubject(`session:${asker.id}`)), site = String(g.resource || '').split('#')[0];
    q.saving = true;
    savingOn(q, { fact: q.fact || null, login, who: key, site, rows: logins.givenOn(site, key) });   // (`rows`: with this one, how many of that site's rows name the conversation. An older one is another login's)
    return a.landed().then((r) => {
      q.saving = false;
      if (!r.ok) log(`${id}: the sign-in grant did not reach the disk — the login is stored`);
      if (open.get(id) === q) return end(r.ok);
      if (r.ok && !g.already) { let u = null; try { u = logins.ungrant(g.resource, key, { by: 'user' }); } catch { u = null; } if (!u || !u.ok) log(`${id}: its card was closed while the sign-in grant was being saved, and the grant could not be taken back (${(u && u.code) || 'error'})`); }
      return { ok: true, outcome: 'stored', allowed: false, late: true };
    });
  }
  function savingOn(q, saving) { if (!q.todoId || !userTodos || typeof userTodos.reshapeItems !== 'function') return; try { userTodos.reshapeItems((it) => { if (it.id !== q.todoId || it.status !== 'open' || !it.action || it.action.requestId !== q.requestId) return false; it.action = { ...it.action, saving }; return true; }); } catch (e) { log(`${q.requestId}: its card could not say that the permission is being saved (${(e && (e.code || e.name)) || 'Error'})`); } }
  /** …and the hub ended in between: the login is stored, and the row this start reads says whether the conversation may sign in with it (its receipt names no user). Grants that cannot be read say nothing: the card waits for the next start */
  function endedAt(q, s) {
    let n = 0; try { n = s.who && s.rows > 0 ? logins.givenOn(String(s.site || ''), String(s.who)) : 0; } catch { n = 0; }
    if (n === null) { q.saving = true; return; }
    const allowed = n > 0 && n >= s.rows;
    if (s.fact) q.fact = s.fact;
    settle(q, 'stored', { login: { ...(s.login || {}), user: '', allowed, asked: true } });
  }
  /** Close the item by THIS door (its resolution word = the outcome), forget the request, tell the agent. */
  function settle(q, outcome, extra = {}) {
    q.outcome = outcome;   // B-0830 U3b r6252 (3): how it ended — a decrypt that lands after a Refuse tells the later fact
    forget(q);
    if (outcome === 'refused') hush(q.requestId, q, q.place);
    if (userTodos && q.todoId) {
      // r3 (lane wake-approve-card): the PERSON's answer carries the person verdict's mark — the record says «stored · 09:41»
      try { const it = userTodos.get?.(q.todoId); if (it && it.status === 'open') { settling.add(q.todoId); try { const by = outcome === 'stored' ? 'stored' : outcome === 'withdrawn' ? 'vault_locked' : (extra.why === 'gone' ? 'ask-over' : 'denied'); if (q.fact && typeof userTodos.resolveAnswered === 'function') userTodos.resolveAnswered([q.todoId], by, q.fact); else userTodos.setStatus(q.todoId, 'done', by); } finally { settling.delete(q.todoId); } } } catch (e) { log(`${q.who}: the item of ${q.requestId} could not be closed: ${e.message}`); }
    }
    tell(q, { outcome, ...extra });
  }
  /** Does the field hold a value of the owner's now? (the card says the paste replaces it) */
  const replacesOf = (t) => { if (t.kind !== 'field' || !integrations || typeof integrations.publicView !== 'function') return false; try { const v = integrations.publicView(t.row); return v.source === 'user' && !!(v.set && v.set[t.field]); } catch { return false; } };

  /**
   * AN AGENT ASKS. `caller` = { conversationId (the stash's id), scope (the use law's conv), sessionKey, name, job? };
   * words / purpose / into / kind / name as the CLI sent them. → { ok: true, requestId, target, already? } | a refusal.
   */
  function request({ caller = {}, words, purpose, into, kind, name, hosts, note, update, mayUse = null, entry, judged = null, channel = null } = {}) {   // B-ab6c: update + mayUse (the route's own grant read, never the body's)   // entry: B-0830 U3b (`--decrypt <ref>`) · judged: decryptAsk's own target (never the route's) · channel: the login channel's answer where it had to be waited for (row B-f36a: a conversation's first browser key)
    if (caller.job) return named('job_no_use');
    if (!caller.conversationId) return named('unauthorized');
    const v = P.requestVerdict({ words, purpose, into, kind, name, hosts, note, update, entry });   // note: lane vault-entry-description (`--note`)
    if (!v.ok) return v;
    if (v.target.kind === P.DECRYPT_KIND) { if (!judged) return decryptAsk({ caller, words, purpose, kind, entry }, v); v.target = judged; }   // B-0830 U3b: judged first, asynchronously (the hub's readiness — r6077 (b))
    if (v.target.kind === P.LOGIN_KIND && v.target.update && mayUse !== true) return named('login_not_yours');   // B-ab6c: only a login THIS conversation may use
    if (!userTodos) return named('unfiled');
    if (userTodos.isHeldUnread?.()) return { ok: false, code: 'todos-unread', words: userTodos.unreadRefusal('a paste request') };   // B-44f3: no card can be filed, and the open ones are unread — refused by name
    if (v.target.kind === P.LOGIN_KIND && !(logins && typeof logins.addOwn === 'function')) return named('login_no_door');   // lane login-request-card
    if (v.target.kind === P.LOGIN_KIND && loginChannelFn) {
      const ch = channel || loginChannelFn({ caller, handle: (caller && caller.handle) || '' });
      if (ch && typeof ch.then === 'function') return ch.then((c) => request({ caller, words, purpose, into, kind, name, hosts, note, update, mayUse, entry, judged, channel: c || { ok: false } }));   // every rule asked again behind it
      if (!ch || !ch.ok) {
        const c = (ch && ch.code) || 'login_channel_unmediated';
        return { ok: false, code: c, words: (ch && (ch.error || ch.words)) || MORE_WORDS[c] || P.WORDS[c] || c };
      }
    }
    if (v.target.kind === P.TOTP_KIND && !(totp && typeof totp.addEntry === 'function')) return named('totp_no_door');   // lane totp-request-card
    index();
    const conv = String(caller.conversationId), place = placeOf(v.target), target = publicTarget(v.target);
    const mine = itsOwn(conv, [...open.values()]), same = mine.find((q) => q.place === place);
    if (same) return { ok: true, already: 'open', requestId: same.requestId, target, todoId: same.todoId };   // B-3dc8 U3: the item's id — the card's address
    if (v.target.kind === P.LOGIN_KIND && v.target.update) for (const q of open.values()) if (q.place === place) return named('login_update_open');   // r5200 should 3: ONE card a login — another conversation's open update ask of it stands for this one
    const qu = quietNow(conv, place);
    if (qu) return named('request_quiet', { until: new Date(qu).toISOString() });
    if (mine.length >= P.LIMITS.openPerConversation || open.size >= P.LIMITS.openHubWide) return named('too_many_requests');
    const requestId = `sr-${crypto.randomBytes(6).toString('hex')}`;
    const who = String(VB.actorName(caller.name, 'a conversation')).slice(0, 80);
    const grant = (v.target.kind === 'entry' || v.target.kind === P.LOGIN_KIND || v.target.kind === P.TOTP_KIND) && grantsAsker();   // totp: lane totp-request-card (the «Let it read its code» tick's default)   // lane vault-use-grants round 5: the paste gives the asker an 8-hour run grant (not a standing host-scoped member) — the card says so · lane login-request-card: a login's «Let it sign in» tick starts ticked (the owner's press decides)
    const card = P.cardOf({ who, words: v.words, purpose: v.purpose, target: v.target, replaces: replacesOf(v.target), grant: grant ? { hosts: v.target.hosts } : null, site: v.target.kind === P.LOGIN_KIND ? P.siteWords(v.target.origin, URL_.domainToUnicode) : null });
    const scope = String(caller.scope || conv);
    let it;
    try {
      it = userTodos.add(caller.sessionKey || 'vault', {
        origin: 'vault', kind: 'action', urgency: 'high', by: 'agent', sessionName: who,   // NO expiresAt: it waits for the owner (a restart keeps it)
        text: card.text, detail: card.detail, i18n: card.i18n,
        action: { type: 'secret-request', requestId, into: P.intoOf(v.target), kind: v.target.kind === 'entry' ? v.target.entryKind : v.target.kind === P.LOGIN_KIND ? P.LOGIN_KIND : v.target.kind === P.TOTP_KIND ? P.TOTP_KIND : v.target.kind === P.DECRYPT_KIND ? P.DECRYPT_KIND : '', conv, scope, ...(v.target.kind === 'entry' && v.target.hosts.length ? { hosts: v.target.hosts.join(' '), grant } : {}), ...(v.target.kind === P.LOGIN_KIND ? { hosts: v.target.origin, grant, ...(v.target.update ? { update: v.target.update } : {}) } : {}), ...(v.target.kind === P.TOTP_KIND ? { grant, ...(v.target.name ? { totpName: v.target.name } : {}) } : {}), ...(v.target.kind === P.DECRYPT_KIND ? { ref: v.target.ref, entry: v.target.entry } : {}) },   // decrypt: B-0830 U3b (the key's reference and entry — re-judged by decryptTargetOf at a read)   // totp: lane totp-request-card (the proposed name, scalar)   // hosts + grant: lane vault-use-grants (scalars: the action's fields are)   // = P.ACTION_TYPE (spelled for the approval census's grep) — ids and the place; the words are the item's own (a clear takes them), never a value
      });
    } catch (e) { log(`${caller.conversationId || caller.sessionKey || 'a conversation'}: the paste request could not be filed in For you: ${e.message}`); return named('unfiled'); }
    if (!it || !it.id) return named('unfiled');
    open.set(requestId, { requestId, todoId: it.id, conv, at: Number(it.createdAt) || now(), scope, sessionKey: caller.sessionKey || null, who, words: v.words, purpose: v.purpose, target: v.target, place, grant });
    audit('vault-secret-request', { by: { kind: 'agent', key: caller.sessionKey || null, name: caller.name || null }, conv: scope, place: v.target.kind === 'field' ? P.intoOf(v.target) : v.target.kind === P.LOGIN_KIND ? `a website login on ${v.target.origin}` : v.target.kind === P.TOTP_KIND ? 'a two-step code' : v.target.kind === P.DECRYPT_KIND ? `the decrypt of ${v.target.entry}` : `a new ${v.target.entryKind} entry`, purpose: v.purpose, requestId });
    return { ok: true, requestId, target, todoId: it.id };   // B-3dc8 U3: the item's id — the card's address (the route builds it)
  }
  /** The target as an answer says it (no label of the owner's: the agent's own words and the registry's names). */
  function publicTarget(t) { if (t.kind === P.DECRYPT_KIND) return { decrypt: t.ref };   // B-0830 U3b
  if (t.kind === P.LOGIN_KIND) return { login: t.origin, ...(t.update ? { update: t.update } : {}) };   // B-ab6c: the login the update names
  if (t.kind === P.TOTP_KIND) return { totp: t.name || null }; /* lane totp-request-card: the proposed name only */ return t.kind === 'field' ? { into: P.intoOf(t), row: t.rowLabel, field: t.fieldLabel } : { entry: 'new', kind: t.entryKind, label: t.label, ...(t.note ? { note: t.note } : {}), ...(t.hosts && t.hosts.length ? { hosts: t.hosts } : {}) }; }

  /** B-0830 U3b (主开发 r6077): AN AGENT ASKS THE OWNER TO DECRYPT a key — judged here, every refusal BY NAME and nothing filed:
   *  - the vault unlocked;
   *  - the key one the asker MAY USE NOW (its run list names it: its own, a timed grant, a standing share, the switch on — the
   *    boundary of r5838 (3)); ONE answer for «no such key» and «not one you may use» (no existence oracle);
   *  - an encrypted file (else not_encrypted), an OpenSSH key (its public half read from its header; else decrypt_unsupported
   *    with the recipe);
   *  - r6077 (b): THE HUB CAN DECRYPT (a memory place, ssh-keygen) — else refused AT THE ASK with the recipe, no card;
   *  - one open ask a key: another conversation's open ask ⇒ decrypt_asked.
   *  Then filed as every paste request (its card, its quiet ten minutes after a Refuse, a lock withdraws it). */
  async function decryptAsk(o, v) {
    const caller = o.caller || {};
    const st = vault.state();
    if (st !== 'unlocked') return named(st === 'locked' ? 'vault_locked' : 'vault_not_set_up');
    const dec = (r) => { try { return decodeURIComponent(String(r || '')); } catch { return String(r || ''); } };
    let mine = false, held = false, why = null;
    try { const l = vaultRun && typeof vaultRun.runnableFor === 'function' ? vaultRun.runnableFor({ conversationId: caller.conversationId, scope: caller.scope, sessionKey: caller.sessionKey, name: caller.name, ...(caller.conv !== undefined ? { conv: caller.conv } : {}) }) : null; const its = ((l && Array.isArray(l.entries) && l.entries) || []).filter((e) => e && dec(e.ref) === dec(v.target.ref)); held = its.length > 0; mine = its.some((e) => !e.paused); why = !held && typeof vaultRun.whyNotOwn === 'function' ? vaultRun.whyNotOwn(caller, v.target.ref) : null; } catch { mine = false; }   // r6252 (2): «may use NOW» — a paused grant is the closed entry's one answer
    if (!mine) return named(why || 'use_not_granted');   // row B-c902: not known now, or not shown, is never «not yours»
    const f = typeof vault.fileOf === 'function' ? vault.fileOf(v.target.entry) : null;
    if (!f) return { ok: false, code: 'not_a_file', words: VF.WORDS.not_a_file };   // an entry this conversation may use that is no file (the page's should — truer than «not one you may use»)
    if (!f.encrypted) return { ok: false, code: 'not_encrypted', words: VF.WORDS.not_encrypted };
    if (!(f.derived && f.derived.publicKey)) return { ok: false, code: 'decrypt_unsupported', words: VF.WORDS.decrypt_unsupported };
    if (!contents || typeof contents.decryptFile !== 'function') return named('decrypt_no_door');
    index();   // r6252 (7): the open ask and the other conversation's ask are judged BEFORE the readiness walks the PATH folders
    const conv = String(caller.conversationId);
    for (const q of open.values()) if (q.target && q.target.kind === P.DECRYPT_KIND && q.target.entry === v.target.entry) return itsOwn(conv, [q]).length ? { ok: true, already: 'open', requestId: q.requestId, target: publicTarget(v.target) } : named('decrypt_asked');
    let rd = null;
    try { rd = typeof vault.fileDecryptReady === 'function' ? await vault.fileDecryptReady() : null; } catch { rd = null; }
    if (!rd || !rd.ok) { const c = (rd && rd.code) || 'decrypt_no_tool'; return { ok: false, code: c, words: VF.WORDS[c] || c, ...(rd && rd.why ? { why: rd.why } : {}) }; }
    let sn = null; try { sn = (vault.secretNames() || []).find((x) => x && x.name === v.target.entry) || null; } catch { sn = null; }
    return request({ ...o, judged: { ...v.target, label: String((sn && sn.label) || f.name || v.target.entry).slice(0, 80) } });
  }
  /** B-0830 U3b: the key was decrypted (by the row's «Decrypt and store…» or by a card — the contents door's ONE road calls this
   *  after its store landed): every open decrypt card for it is answered DECRYPTED, never left to answer not_encrypted. */
  function decryptedElsewhere(entry) {
    index();
    for (const q of [...open.values()]) if (q.target && q.target.kind === P.DECRYPT_KIND && q.target.entry === String(entry)) { audit('vault-secret-stored', { by: 'user', conv: q.scope, requestId: q.requestId, place: `decrypt:${q.target.entry}`, receipt: null }); settle(q, 'stored', {}); }
  }
  /** B-0830 U3b: THE OWNER TYPES THE KEY'S PASSPHRASE on the card — THE decrypt road (the contents door's decryptFile: the page's
   *  验证是你 window, the standing list the box showed read again, the strip in the memory place, the store, then the run door's
   *  forget and this card answered). A wrong passphrase, a changed list, no window: the card stays open — no count, no lockout
   *  (r6077 (f)). The passphrase rides this call only: never kept, never in the item, its receipt or a log line. */
  async function answerDecrypt(q, id, { passphrase = null, sig = null, page = null, signIn = null, ip = null, person = false } = {}) {
    if (!contents || typeof contents.decryptFile !== 'function') return named('decrypt_no_door');
    const was = q.fact;
    if (person) q.fact = { decidedBy: 'person', decidedAt: now() };   // the person verdict's mark — the record's, if this press lands
    let r = null;
    try { r = await contents.decryptFile(signIn, page, { id: q.target.entry, passphrase: typeof passphrase === 'string' ? passphrase : null, sig, ip }); }
    finally { if (!(r && r.ok)) q.fact = was; }
    if (!r || !r.ok) return r || named('store_failed');
    if (open.has(id)) decryptedElsewhere(q.target.entry);   // (the contents door answered it already when wired)
    if (q.outcome && q.outcome !== 'stored') {   // r6252 (3), THE ROAD CHOSEN — the later fact sent as well: a Refuse (another device) or a lock settled this card while the strip ran; the key IS decrypted now, so the conversation is told DECRYPTED after it, and the refusal's quiet is lifted
      quiet.delete(q.requestId);
      audit('vault-secret-stored', { by: 'user', conv: q.scope, requestId: q.requestId, place: `decrypt:${q.target.entry}`, receipt: null, after: q.outcome });
      tell(q, { outcome: 'stored' });
      q.outcome = 'stored';   // r6282 (2): the later fact is the door's own «once» — told, and recorded as told
      if (userTodos && q.todoId && typeof userTodos.noteFact === 'function') { try { userTodos.noteFact(q.todoId, { endedAt: now(), endedBy: 'decrypted' }); } catch (e) { log(`${q.who}: the later DECRYPTED of ${q.requestId} could not be written on its card's record (${e.message}) — the agent was told`); } }   // the person's own card reads what the agent was told (src/foryou-actions.js decidedStamp)
    }
    return { ok: true, outcome: 'stored', leftMs: r.leftMs, ended: r.ended };
  }

  /**
   * THE OWNER ANSWERS (the route: a person on this page; the value already taken off the request body).
   * answer 'store' + value ⇒ the ONE writer of the place · 'deny' ⇒ refused. → { ok: true, outcome, … } | a refusal.
   */
  function answer(requestId, { answer: a, value = null, by = 'user', person = false, name, note, login = null, totp: two = null, file = null, passphrase = null, sig = null, page = null, signIn = null, ip = null } = {}) {   // file: lane lg-vault-file — { bytes (a Buffer, taken off the body by the route), filename, size }   // passphrase / sig / page / signIn / ip: B-0830 U3b — the owner's passphrase taken off the body by the route (never kept), the list the box showed, the page's window   // totp: lane totp-request-card — { uri | seed + digits / period / algorithm, name, allow } (the link and the seed taken off the body by the route)   // login: lane login-request-card — { username, password, totpName, allow } (the password taken off the body by the route)
    const id = String(requestId || '');
    index();
    const q = open.get(id);
    if (!q && userTodos && userTodos.isHeldUnread?.()) return { ok: false, code: 'todos-unread', words: userTodos.unreadRefusal('answering a paste request') };   // B-44f3: the held store — never «that request is gone»
    if (!q) return named(settled.has(id) ? 'ask_settled' : 'ask_unknown');
    const mark = () => { if (person) q.fact = { decidedBy: 'person', decidedAt: now() }; };   // r3: the person verdict's mark (the route's `person`) — the record's, never the agent's receipt
    // THE BELT: the item still open, still this request's (the owner answers what the tray shows — the item IS the record)
    const it = userTodos && typeof userTodos.get === 'function' ? userTodos.get(q.todoId) : null;
    if (!it || it.status !== 'open' || !it.action || it.action.type !== P.ACTION_TYPE || it.action.requestId !== id) { forget(q); return named('ask_settled'); }
    if (q.saving) return named('ask_saving');   // B-574d: its answer is on its way to the disk
    if (a === 'deny') { mark(); settle(q, 'refused', { why: q.target && q.target.update ? 'still_works' : 'denied' });   // B-ab6c: an update card's Deny IS «It still works» — its receipt says so
    audit('vault-secret-refused', { by: String(by).slice(0, 40), conv: q.scope, requestId: id }); return { ok: true, outcome: 'refused' }; }
    if (a !== 'store') return named('bad_answer');
    if (q.target && q.target.kind === P.LOGIN_KIND) return answerLogin(q, id, login || {}, { by, mark });   // lane login-request-card
    if (q.target && q.target.kind === P.TOTP_KIND) return answerTotp(q, id, two || {}, { by, mark });   // lane totp-request-card
    if (q.target && q.target.kind === 'entry' && q.target.entryKind === P.FILE_KIND) return answerFile(q, id, file || {}, { by, mark, name, note });   // lane lg-vault-file
    if (q.target && q.target.kind === P.DECRYPT_KIND) return answerDecrypt(q, id, { passphrase, sig, page, signIn, ip, person });   // B-0830 U3b (async: the strip is a child)
    const vv = P.valueOf(value);
    if (!vv.ok) return vv;
    if (!q.target) { settle(q, 'refused', { why: 'gone' }); return named('ask_unknown'); }   // its place left the registry since it was filed
    const st = vault.state();
    const who = VB.actorName(q.who, 'a conversation');
    let entry = null, ref = null, grantHours = null, grantFact = null;
    if (q.target.kind === 'field') {
      if (st === 'locked') return named('vault_locked');   // the box says it, 解锁… inline — nothing written, the item stays
      if (!integrations || typeof integrations.setIntegration !== 'function') return named('store_failed');
      try { integrations.setIntegration(q.target.row, { [q.target.field]: vv.value }); }
      catch (e) {
        if (e && e.code === 'invalid-values') return named('invalid_value', { why: String((e.detail && e.detail[q.target.field]) || 'invalid').slice(0, 200) });   // the validator's rule — never the value
        if (/vault_locked/.test(String((e && e.message) || ''))) return named('vault_locked');
        log(`${q.requestId}: ${P.intoOf(q.target)} could not be saved (${(e && e.code) || 'error'})`);
        return named('store_failed');
      }
      entry = `integrations:${q.target.row}#${q.target.field}`;
      try { vault.contentsChanged && vault.contentsChanged('paste'); } catch { }   // lane vault-use-grants: every open Vault window re-reads (the field's row is new)
    } else {
      if (st !== 'unlocked') return named(st === 'locked' ? 'vault_locked' : 'vault_not_set_up');
      // lane vault-entry-description: the box showed the name and description the agent proposed, editable — the OWNER's words
      // win (the words rule's; an emptied name keeps the agent's, an emptied description says who asked and why)
      const ow = P.wordsOf({ name: name === '' ? undefined : name, note });
      if (!ow.ok) return ow;
      const label = ow.name !== undefined ? ow.name : q.target.label, desc = ow.note !== undefined ? ow.note : (q.target.note || '');
      entry = `${P.ENTRY_PREFIX}${crypto.randomBytes(5).toString('hex')}`;
      const r = vault.secretPut(entry, vv.value, { prov: 'owner', actor: who, label, kind: q.target.entryKind, note: (desc || `Asked for by ${who}: ${q.purpose}`).slice(0, P.LIMITS.note), noteShared: true, hosts: q.target.hosts || [], askedBy: { conv: askerNow(q).id || q.conv, name: who } });
      if (!r || !r.ok) { const c = String((r && r.code) || ''); return named(c.includes('vault_locked') ? 'vault_locked' : c === 'vault_not_set_up' ? 'vault_not_set_up' : 'store_failed'); }
      ref = `vault://secrets/${entry}/${P.ENTRY_FIELD}`;
      // lane vault-use-grants round 5/7 (MAJOR item 2): THE PASTE OPENS NOTHING BUT ITS OWN 8-HOUR GRANT to the REQUESTING
      // conversation (grantPasted — scoped to the window it runs in now, windowFor; bounded, ended by a lock; round 7: HOST-SCOPED — a command toward a named
      // host runs with no card, a command elsewhere or a request that named no hosts still draws its card).
      // The entry's «Usable by agent runs» switch is the owner's 验证是你 act and NOTHING else flips it: r4 forged
      // `reauthed:true` here, so one paste opened the new secret to EVERY conversation's run door (ON is an allow-list). To let
      // it be used without the 8-hour limit (and by whoever the owner lists), the owner turns the switch on in the Vault window.
      const asker = askerNow(q), inWindow = windowFor(q, asker); if (!inWindow && grantsAsker()) notGiven(q, asker);   // row B-0b2c: where the conversation that asked runs now
      if (inWindow && grantsAsker() && vaultRun && typeof vaultRun.grantPasted === 'function') { try { const g = vaultRun.grantPasted({ scope: inWindow, ref, purpose: q.purpose, hosts: (q.target && q.target.hosts) || [], by, requestId: id, todoId: q.todoId || null }); if (g && g.ok) { grantHours = g.hours; grantFact = { grantedFor: '8h', until: g.until, conv: inWindow, entry: g.id, at: g.at, purpose: SS.redactSecrets(String(q.purpose || '')).text.slice(0, 400) }; } } catch (e) { log(`${q.requestId}: the run grant could not be written: ${e.message}`); } }   // round 7 (MINOR): the grant is HOST-SCOPED to the hosts the request named (the words say «to those hosts»)
    }
    let receipt = null;
    try { receipt = (vault.noteUse(entry, { by: 'agent', door: 'paste', conv: usedIn(q) }, { outcome: 'ok', purpose: q.purpose, actor: who }) || {}).receipt || null; } catch { /* the store answered: the use line is the audit's */ }
    audit('vault-secret-stored', { by: String(by).slice(0, 40), conv: q.scope, requestId: id, place: q.target.kind === 'field' ? P.intoOf(q.target) : entry, receipt });
    mark();
    if (grantFact) q.fact = { ...(q.fact || {}), ...grantFact };   // B-a14b's last remainder (r1823): the record keeps the PASTED grant's facts — whose (the asker's scope), which entry (the run door's id), when and until when, the request's words; never a value — a start ends it «restart» from them
    settle(q, 'stored', { ref, grantHours, receipt });
    return { ok: true, outcome: 'stored', ...(q.target.kind === 'field' ? { into: P.intoOf(q.target) } : { entry, ref, ...promisedNot(grantHours) }) };
  }

  /** lane lg-vault-file (B-0830, design q-058 §1): THE OWNER CHOOSES A FILE on the card → the engine's filePut as the owner's
   *  `keyfile:<id>` (provenance `pasted`: the owner gave it at an agent's ask — askedBy, the hosts the ask named, the owner's own
   *  words), then — as a free entry's paste — ONLY its 8-hour run grant to the conversation that asked (grantPasted, host-scoped);
   *  the receipt names the file road. A text value on a file card is refused by name; every refusal keeps the item open. */
  async function answerFile(q, id, f, { by, mark, name, note }) {
    if (filing.has(id)) return named('file_in_flight');   // a second press while the first file is being sealed (the seal is off the loop)
    const st = vault.state();
    if (st !== 'unlocked') return named(st === 'locked' ? 'vault_locked' : 'vault_not_set_up');
    if (!Buffer.isBuffer(f.bytes)) return { ok: false, code: 'file_empty', words: VF.WORDS.file_empty };
    const fname = VF.cleanName(f.filename);
    if (!fname) return { ok: false, code: 'file_name_bad', words: VF.WORDS.file_name_bad };
    const ow = P.wordsOf({ name: name === '' ? undefined : name, note });
    if (!ow.ok) return ow;
    const who = VB.actorName(q.who, 'a conversation');
    const label = ow.name !== undefined ? ow.name : q.target.label, desc = ow.note !== undefined ? ow.note : (q.target.note || '');
    const entry = `${VF.KEYFILE_PREFIX}${crypto.randomBytes(5).toString('hex')}`;
    filing.add(id);
    let r;
    try { r = await vault.filePut(entry, f.bytes, { filename: fname, prov: 'pasted', actor: who, label, note: (desc || `Asked for by ${who}: ${q.purpose}`).slice(0, P.LIMITS.note), noteShared: true, hosts: q.target.hosts || [], askedBy: { conv: askerNow(q).id || q.conv, name: who } }); } finally { filing.delete(id); }
    if (!r || !r.ok) { const c = String((r && r.code) || ''); return c.includes('vault_locked') ? named('vault_locked') : VF.WORDS[c] ? { ok: false, code: c, words: VF.WORDS[c] } : named('store_failed'); }
    if (open.get(id) !== q) { audit('vault-file-added', { by: String(by).slice(0, 40), entry, size: r.file.size, kind: r.file.kind, requestId: id, after: 'the request ended while its file was sealed' }); return { ok: true, outcome: 'stored', entry, ref: `vault://secrets/${entry}/file`, file: r.file, late: true }; }   // withdrawn or answered meanwhile: the owner's file stays, an entry of theirs; nobody is told or granted
    const ref = `vault://secrets/${entry}/file`;
    let grantHours = null, grantFact = null;
    const asker = askerNow(q), inWindow = windowFor(q, asker); if (!inWindow && grantsAsker()) notGiven(q, asker);   // row B-0b2c: where the conversation that asked runs now
    if (inWindow && grantsAsker() && vaultRun && typeof vaultRun.grantPasted === 'function') { try { const g = vaultRun.grantPasted({ scope: inWindow, ref, purpose: q.purpose, hosts: (q.target && q.target.hosts) || [], by, requestId: id, todoId: q.todoId || null }); if (g && g.ok) { grantHours = g.hours || null; grantFact = { grantedFor: '8h', until: g.until, conv: inWindow, entry: g.id, at: g.at, purpose: SS.redactSecrets(String(q.purpose || '')).text.slice(0, 400) }; } } catch (e) { log(`${q.requestId}: the asker's run grant was not written (${(e && e.code) || 'error'}) — the file is stored`); } }   // r5813 (4): the grant's record as the text road keeps it (its item, and the facts a restart ends it from)
    let receipt = null;
    try { receipt = (vault.noteUse(entry, { by: 'agent', door: 'paste', conv: usedIn(q) }, { outcome: 'ok', purpose: q.purpose, actor: who }) || {}).receipt || null; } catch { /* the store answered: the use line is the audit's */ }
    audit('vault-secret-stored', { by: String(by).slice(0, 40), conv: q.scope, requestId: id, place: entry, receipt, file: { size: r.file.size, kind: r.file.kind } });   // the name, the size, the kind — never a byte
    mark();
    if (grantFact) q.fact = { ...(q.fact || {}), ...grantFact };   // r5813 (4) — B-a14b r1823's record: a start ends it «restart» from these facts, as for a pasted text entry
    settle(q, 'stored', { ref, grantHours, receipt, encrypted: r.file.encrypted === true });
    return { ok: true, outcome: 'stored', entry, ref, file: r.file, ...promisedNot(grantHours), ...(r.file.encrypted ? { encrypted: VF.WORDS.encrypted_kept } : {}) };
  }
  /** lane login-request-card: THE OWNER TYPES A WEBSITE LOGIN on the card → THE web-login door's ONE writer and validator
   *  (logins.addOwn — the site from the REQUEST, never the body; the add door's own refusals by name). First, here: the vault's
   *  state, the password's line rule (P.loginAnswerOf) and a two-step NAME that names no entry (the add door checks its shape
   *  only). With «Let it sign in» ticked (`allow`): ONE standing grant row through the grants store's ONE writer (logins.grant
   *  — `session:<the asking conversation>` on this account of this site, nothing wider); a grant that cannot be written leaves
   *  the login stored and says so (the receipt names no user). Every refusal keeps the item open — the box keeps its fields. */
  /** row B-5418: WHOM THE TICK LETS SIGN IN (src/team-answer.js): whoever leads, where the lead of a team asked. null: it was not ticked, or nobody can say who asked */
  const whomOf = (q, l) => { const asker = l.allow === true ? askerNow(q) : null; return asker && asker.id ? (l.to || ((key) => TA.given({ key, now: null })))(asker.id) : null; };
  const holderOf = (whom, asker, by) => [whom && whom.to.kind === 'post' ? `post:${whom.to.team}` : `session:${asker.id}`, { by: String(by).slice(0, 40), ...(whom && whom.to.keeps ? { keeps: true } : {}), ...(whom ? { lifts: whom.for } : {}) }];
  function answerLogin(q, id, l, { by, mark }) {
    if (!logins || typeof logins.addOwn !== 'function') return named('login_no_door');
    const st = vault.state();
    if (st !== 'unlocked') return named(st === 'locked' ? 'vault_locked' : 'vault_not_set_up');
    if (typeof l.useLogin === 'string' && l.useLogin) return answerUseLogin(q, id, l, { by, mark });   // one login, several sites
    const v = P.loginAnswerOf(l);
    if (!v.ok) return v;
    if (v.totpName) { let names = []; try { names = vault.secretNames() || []; } catch { names = []; } if (!names.some((s) => s && s.name === `totp:${v.totpName}`)) return named('login_totp_unknown'); }
    const whom = whomOf(q, l); if (whom && !whom.ok) return whom;   // (before anything is stored)
    let r = null;
    try { r = logins.addOwn(q.target.update ? { origin: q.target.origin, username: q.target.user, password: v.password, totpName: v.totpName, expect: 'update' } : { origin: q.target.origin, username: v.username, password: v.password, totpName: v.totpName, expect: l.expect === 'update' ? 'update' : 'new' }, { who: String(by).slice(0, 40) }); }   // B-ab6c: an update ask saves over the login it named (site and user from the ASK), never a new one   // B-ab6c: never a silent overwrite — the card says it first
    catch (e) { log(`${q.requestId}: the website login could not be saved (${(e && e.code) || 'error'})`); return named('store_failed'); }
    if (!r || !r.ok) { const c = String((r && r.code) || 'store_failed'); return { ok: false, code: c, words: (r && r.error) || MORE_WORDS[c] || P.WORDS[c] || c, ...(c === 'login_would_update' ? { site: r.site, user: r.user } : {}) }; }   // B-ab6c: the card's words name the login
    const entry = String(r.name), user = P.loginUserOf(entry);
    const asker = askerNow(q);   // row B-0b2c: a standing right, for the conversation that asked and no other one
    if (l.allow === true && !asker.id) notGiven(q, asker);
    const give = () => { try { const g = logins.grant(entry, 'this-account', ...holderOf(whom, asker, by)); if (!(g && g.ok)) log(`${q.requestId}: the sign-in grant was not written (${(g && g.code) || 'error'}) — the login is stored`); return g; }   // the request's id only — never the entry's name (its user)
      catch (e) { log(`${q.requestId}: the sign-in grant was not written (${(e && e.code) || 'error'}) — the login is stored`); return null; } };
    try { vault.contentsChanged && vault.contentsChanged('paste'); } catch { }   // every open Vault window re-reads (its Web logins)
    // THE USE LAW FOR A LOGIN (r3, law A — the user name reaches the asker ONLY with the grant, on every road it can read):
    // storing a login is the OWNER's act; the asking conversation has USED nothing. So NO use line is written for it — a use
    // line names its entry (`web-login:<origin>#<user>`) and `vibespace-vault uses` reads it back to that conversation, the
    // user included. The asker learns the user from the receipt alone, and only when the grant was written; its first USE
    // of the login is its first fill, which the fill road notes itself. The owner-side audit (below, and the add door's own
    // `vault-web-login-saved`) names the entry as the add door always has — the owner's record, never an agent's road.
    // Every agent-readable answer is a census: scripts/test-vault-paste.mjs ⑩c.
    mark();
    const end = (allowed) => {
      audit('vault-secret-stored', { by: String(by).slice(0, 40), conv: q.scope, requestId: id, place: entry, allowed });
      settle(q, 'stored', { login: { user, updated: !!r.updated, allowed, asked: l.allow === true } });   // asked: the owner's tick (law D — granted / not ticked / ticked but not written)
      return { ok: true, outcome: 'stored', entry, updated: !!r.updated, allowed };
    };
    return l.allow === true && asker.id && typeof logins.grant === 'function' ? givenWith(q, asker, { updated: !!r.updated, asked: true }, give, end) : end(false);
  }

  /** ONE LOGIN, SEVERAL SITES (lane login-request-card, step F's last part — B-a681's card): «Use a login you already saved…». The
   *  person picks one of the vault's web logins; the request's site is ADDED to it through the web-login store's one writer
   *  (logins.addSite — the person's act: an exact origin, one (site, user) pair per login, refused by name otherwise), signing in there
   *  under the login's own user or the card's typed name. Nothing is typed twice: no password crosses this road. A site the login
   *  already holds is the answer as it stands. «Let it sign in» grants the asking conversation the PICKED login's own row — the grant
   *  follows the login (every site of it; the card said so before the press). The receipt is the stored one (law A: the user named
   *  only with the grant), saying the site was added to a login already in the vault. Every refusal keeps the item open. */
  function answerUseLogin(q, id, l, { by, mark }) {
    if (typeof logins.addSite !== 'function') return named('login_no_door');
    const name = String(l.useLogin).slice(0, 600);
    const whom = whomOf(q, l); if (whom && !whom.ok) return whom;
    let r = null;
    try { r = logins.addSite(name, { site: q.target.origin, user: typeof l.username === 'string' ? l.username : '' }, { who: String(by).slice(0, 40) }); }
    catch (e) { log(`${q.requestId}: the site could not be added to the login (${(e && e.code) || 'error'})`); return named('store_failed'); }
    const already = !!(r && r.ok === false && r.code === 'login_site_exists');
    if (!r || (!r.ok && !already)) { const c = String((r && r.code) || 'store_failed'); return { ok: false, code: c, words: (r && r.error) || MORE_WORDS[c] || P.WORDS[c] || c }; }
    // a site the login holds ALREADY signs in under the name it keeps THERE (主开发 12:17Z, small): a different name typed on the card
    // is refused by name — never ignored without a word — and the receipt names the user it really signs in with there
    let there = null;
    if (already && typeof logins.siteWordsFor === 'function') { try { const sw = logins.siteWordsFor(name, q.target.origin); there = sw && sw.ok && typeof sw.there === 'string' && sw.there ? sw.there : null; } catch { there = null; } }
    const typed = typeof l.username === 'string' ? l.username.trim() : '';
    if (already && there && typed && typed.toLowerCase() !== there.toLowerCase()) {
      // the login's FIRST site cannot be removed from it (login_site_first): there the one door is a new login (13:02Z (3))
      const first = P.loginOriginOf(name) === q.target.origin;
      return { ok: false, code: 'login_site_exists', site: q.target.origin, there, ...(first ? { first: true } : {}),
        words: first ? `${q.target.origin} is this login's own first site and signs in there as ${there} — to sign in there under another name, type a new login`
          : `${q.target.origin} is on this login already and signs in there as ${there} — to sign in there under another name, remove that site from the login in Vault ▸ Web logins first, or type a new login` };
    }
    const user = String((r && r.ok && r.user) || there || P.loginUserOf(name));
    const asker = askerNow(q);
    if (l.allow === true && !asker.id) notGiven(q, asker);
    const give = () => { try { const g = logins.grant(name, 'this-account', ...holderOf(whom, asker, by)); if (!(g && g.ok)) log(`${q.requestId}: the sign-in grant was not written (${(g && g.code) || 'error'}) — the site is on the login`); return g; }
      catch (e) { log(`${q.requestId}: the sign-in grant was not written (${(e && e.code) || 'error'}) — the site is on the login`); return null; } };
    try { vault.contentsChanged && vault.contentsChanged('paste'); } catch { }
    mark();
    const end = (allowed) => {
      audit('vault-secret-stored', { by: String(by).slice(0, 40), conv: q.scope, requestId: id, place: name, allowed, joined: true });
      settle(q, 'stored', { login: { user, updated: false, allowed, asked: l.allow === true, joined: true, already } });
      return { ok: true, outcome: 'stored', entry: name, joined: true, already, allowed };
    };
    return l.allow === true && asker.id && typeof logins.grant === 'function' ? givenWith(q, asker, { updated: false, asked: true, joined: true, already }, give, end) : end(false);
  }

  /** lane totp-request-card (fb-251bb41646): THE OWNER ADDS A TWO-STEP CODE on the card → THE two-step add door's ONE writer
   *  (totp.addEntry — the person's door POST /api/vault/totp writes through the same function: the link or the seed sealed as
   *  `totp:<name>` by: human; its own refusals by name — `exists` never overwrites, the person picks another name; a stale grant
   *  dropped first). Never a free `secret:` entry, never agentAdd (the agent-owned road). With «Let it read its code» ticked
   *  (`allow`): THE door that admits a conversation to a two-step entry's codes — totp.grant, the entry's «Use for…» — for THIS
   *  conversation, held for its CURRENT RUN (runOf; a conversation not running is refused not_running: the code is stored, not
   *  given, and the receipt says so). Every refusal keeps the item open — the box keeps its fields. The answer and the receipt
   *  carry its NAME only — never the seed, never a code. */
  function answerTotp(q, id, t, { by, mark }) {
    if (!totp || typeof totp.addEntry !== 'function') return named('totp_no_door');
    const st = vault.state();
    if (st !== 'unlocked') return named(st === 'locked' ? 'vault_locked' : 'vault_not_set_up');
    const input = typeof t.uri === 'string' && t.uri.trim()
      ? { uri: t.uri, name: t.name }
      : { seed: t.seed, digits: t.digits, period: t.period, algorithm: t.algorithm, name: t.name };
    let r = null;
    try { r = totp.addEntry(input, { who: String(by).slice(0, 40) }); }
    catch (e) { log(`${q.requestId}: the two-step code could not be saved (${(e && e.code) || 'error'})`); return named('store_failed'); }
    finally { input.seed = null; input.uri = null; }
    if (!r || !r.ok) { const c = String((r && r.code) || 'store_failed'); return { ok: false, code: c, words: (c === 'vault_grants_unread' && r.why) || (r && r.error) || MORE_WORDS[c] || P.WORDS[c] || c }; }   // r3275 + r3325: the hold's words (the two-step store says them in `why`); every other refusal keeps the door's own words
    const name = String(r.name);
    let allowed = false, whyNot = null;
    const asker = askerNow(q);
    if (t.allow === true && !asker.id) whyNot = notGiven(q, asker);
    else if (t.allow === true && typeof totp.grant === 'function') {
      try { const g = totp.grant(name, [`session:${asker.id}`], { who: String(by).slice(0, 40), by: 'user', runOf }); allowed = !!(g && g.ok); if (!allowed) { whyNot = (g && g.code) || 'error'; log(`${q.requestId}: the code was not given to the conversation (${whyNot}) — the two-step code is stored`); } }
      catch (e) { whyNot = (e && e.code) || 'error'; log(`${q.requestId}: the code was not given to the conversation (${whyNot}) — the two-step code is stored`); }
    }
    try { vault.contentsChanged && vault.contentsChanged('paste'); } catch { }   // every open Vault window re-reads (its two-step codes)
    // THE USE LAW (as the login card's): storing a seed is the OWNER's act — no use line; the asker's first USE is its first
    // `vibespace-vault totp <name>`, which the agent door audits itself (vault-totp-use)
    audit('vault-secret-stored', { by: String(by).slice(0, 40), conv: q.scope, requestId: id, place: r.entry || `totp:${name}`, allowed });
    mark();
    settle(q, 'stored', { totp: { name, allowed, asked: t.allow === true, whyNot } });
    return { ok: true, outcome: 'stored', name, allowed, ...(whyNot ? { whyNot } : {}) };
  }

  // THE ITEM AND THE REQUEST ARE ONE STATE: the item leaving 'open' by another door is a refusal the agent is told
  if (userTodos && typeof userTodos.onStatus === 'function') {
    userTodos.onStatus((it, { status, by } = {}) => {
      if (it && it.action && it.action.type === P.WORDS_TYPE && !settling.has(it.id)) { wonStatus(it, status, by); return; }   // lane vault-entry-description
      if (!it || !it.action || it.action.type !== P.ACTION_TYPE || settling.has(it.id)) return;
      index();
      const q = open.get(String(it.action.requestId || ''));
      if (status === 'open') { if (!q) { try { settling.add(it.id); userTodos.setStatus(it.id, 'done', 'ask-over'); } catch { } finally { settling.delete(it.id); } } return; }   // a reopen of one that is over goes back
      if (!q || q.todoId !== it.id) return;
      settle(q, 'refused', { why: status === 'dismissed' ? 'dismissed' : by === 'clear' ? 'cleared' : 'done' });
    });
  }
  // A LOCK ACT WITHDRAWS EVERY OPEN REQUEST (design q-043 decision ③ — the lock ends every unanswered ask): its item done
  // vault_locked, its asker told at its next turn that it may ask again once the vault is unlocked (no quiet: the owner did not
  // refuse it). A restart is no lock act — a request kept over it, or filed while locked, waits (its box: vault_locked, 解锁…)
  // B-44f3 (主开发 05:00Z, 1): a lock while For you is held unread — the index cannot be read (its list is empty because it is unread):
  // the lock's withdraw is OWED and runs at the read, over the FILE's requests (a lock ends every ask that was not pressed; none can
  // be filed or answered while held). ONE owed withdraw, in memory: a restart before the read leaves the requests waiting, as after any
  // restart (a restart is no lock act)
  let lockAtRead = false;
  const withdrawAll = () => { index(); for (const q of [...open.values()]) if (!q.saving) settle(q, 'withdrawn', { why: 'locked' }); for (const w of [...wopen.values()]) wsettle(w, 'withdrawn'); };
  if (typeof vault.onLock === 'function') vault.onLock(() => {
    if (userTodos && userTodos.isHeldUnread?.() && typeof userTodos.whenRead === 'function') { if (!lockAtRead) { lockAtRead = true; userTodos.whenRead(() => { lockAtRead = false; withdrawAll(); }, "the vault lock's withdraw of the paste requests"); } return; }
    withdrawAll();
  });
  /** lane lg-vault-file (B-0830, design q-058 §1): THE OWNER'S FILE (the Vault window's 添加 › 文件…) → `keyfile:<10 hex>` —
   *  a name (default: the file's name without its extension), a description, the file's name and its bytes (taken off the body
   *  by the route). Unlocked only; the engine seals the bytes (filePut — off the main loop: a promise). An encrypted private key
   *  is stored as it is (the owner's decision of 2026-11-03) and the answer says so. */
  async function addFile({ label = null, note = '', filename = null, bytes = null, by = 'user' } = {}) {
    const fname = VF.cleanName(filename);
    if (!fname) return named('file_name_bad', { words: VF.WORDS.file_name_bad });
    const given = !(label == null || label === '');
    let m = P.entryMetaOf({ label: given ? label : (fname.replace(/\.[^.]{1,12}$/, '') || fname).slice(0, 80), note, kind: 'secret' });
    if (!m.ok && !given) m = P.entryMetaOf({ label: 'File', note, kind: 'secret' });   // adversarial read r1: a name the OWNER never typed (a long or hex file name) is never refused for its words
    if (!m.ok) return m;
    const st = vault.state();
    if (st !== 'unlocked') return named(st === 'locked' ? 'vault_locked' : 'vault_not_set_up');
    const entry = `${VF.KEYFILE_PREFIX}${crypto.randomBytes(5).toString('hex')}`;
    const r = await vault.filePut(entry, bytes, { filename: fname, prov: 'uploaded', label: m.label, note: m.note, noteShared: true });
    if (!r || !r.ok) { const c = String((r && r.code) || ''); return c.includes('vault_locked') ? named('vault_locked') : VF.WORDS[c] ? { ok: false, code: c, words: VF.WORDS[c] } : named('store_failed'); }
    audit('vault-file-added', { by: String(by).slice(0, 40), entry, size: r.file.size, kind: r.file.kind });   // the name, the size, the kind — never a byte
    return { ok: true, entry, ref: `vault://secrets/${entry}/file`, label: m.label, file: r.file, ...(r.file.encrypted ? { encrypted: VF.WORDS.encrypted_kept } : {}) };
  }
  /** 主开发 r5048 — «Replace file…»: the owner's file entry takes NEW bytes under its OWN name (so its run switch, who may use it and every
   *  reference stand; its words stay), by the engine's file re-put road — the new file landed first, ONE record write names it and
   *  lists the old one dropped, the old one shredded. Every refusal comes before that write: the old file stays whole. A person only. */
  async function replaceFile(id, { filename = null, bytes = null, by = 'user' } = {}) {
    const entry = `${VF.KEYFILE_PREFIX}${String(id || '')}`;
    if (!VF.KEYFILE_RE.test(entry)) return named('entry_unknown_id');
    const fname = VF.cleanName(filename);
    if (!fname) return named('file_name_bad', { words: VF.WORDS.file_name_bad });
    const st = vault.state();
    if (st !== 'unlocked') return named(st === 'locked' ? 'vault_locked' : 'vault_not_set_up');
    if (!(typeof vault.fileOf === 'function' && vault.fileOf(entry))) return named('entry_unknown_id');
    const r = await vault.filePut(entry, bytes, { filename: fname, keepWords: true });
    if (!r || !r.ok) { const c = String((r && r.code) || ''); return c.includes('vault_locked') ? named('vault_locked') : c === 'entry_unknown' ? named('entry_unknown_id') : VF.WORDS[c] ? { ok: false, code: c, words: VF.WORDS[c] } : named('store_failed'); }
    audit('vault-file-replaced', { by: String(by).slice(0, 40), entry, size: r.file.size, kind: r.file.kind });   // the name, the size, the kind — never a byte
    return { ok: true, entry, ref: `vault://secrets/${entry}/file`, file: r.file, ...(r.file.encrypted ? { encrypted: VF.WORDS.encrypted_kept } : {}) };
  }
  /** The owner's file's delete door — `id` = the 10 hex after `keyfile:`. Who may use it goes FIRST (as a free entry's), then
   *  the entry; the engine shreds its sealed file with it. */
  function dropFile(id, { by = 'user' } = {}) {
    const entry = `${VF.KEYFILE_PREFIX}${String(id || '')}`;
    if (!VF.KEYFILE_RE.test(entry)) return named('entry_unknown_id');
    if (useGrants) { let dr = null; try { dr = useGrants.drop(`secrets:${entry}#file`, { by }); } catch (e) { log(`${entry}: its vault-use grant row could not be removed — ${e.message}`); return named('store_failed'); } if (dr && !dr.ok) return named(dr.code === 'vault_locked' ? 'vault_locked' : 'store_failed'); }
    const r = vault.secretDrop(entry);
    if (!r || !r.ok) return named('store_failed');
    if (r.already) return named('entry_unknown_id');
    audit('vault-file-deleted', { by: String(by).slice(0, 40), entry });
    return { ok: true, entry };
  }
  /** 「其他密钥或密码…」 (the Vault window's 添加 menu — the owner 2026-10-23: 「我压根没法添加啊」): a FREE entry the owner adds —
   *  a label, a kind, a note and the value (taken off the body by the route) → `secret:<10 hex>`. Unlocked only. */
  function addEntry({ label, note = '', kind = 'secret', value = null, by = 'user', entry: made = null } = {}) {
    const m = P.entryMetaOf({ label, note, kind });
    if (!m.ok) return m;
    const vv = P.valueOf(value);
    if (!vv.ok) return vv;
    const st = vault.state();
    if (st !== 'unlocked') return named(st === 'locked' ? 'vault_locked' : 'vault_not_set_up');
    // bl-vault B-ef1b: a server caller may name the id it RECORDED before the seal (src/server/job-secrets-door.js writes the ids a
    // move is about to seal first) — the same shape as a minted one, never an id the vault already holds; the route never passes one
    if (made != null && !(typeof made === 'string' && new RegExp(`^${P.ENTRY_PREFIX}[0-9a-f]{10}$`).test(made) && !(vault.secretNames() || []).some((x) => x && x.name === made))) return named('store_failed');
    const entry = made || `${P.ENTRY_PREFIX}${crypto.randomBytes(5).toString('hex')}`;
    const r = vault.secretPut(entry, vv.value, { prov: 'owner', label: m.label, note: m.note, kind: m.kind, noteShared: true });   // noteShared: the dialog says agents that may use it read its description (lane vault-entry-description)
    if (!r || !r.ok) { const c = String((r && r.code) || ''); return named(c.includes('vault_locked') ? 'vault_locked' : 'store_failed'); }
    audit('vault-secret-added', { by: String(by).slice(0, 40), entry, kind: m.kind });   // the name and the kind — never the label's value, never the value
    return { ok: true, entry, ref: `vault://secrets/${entry}/${P.ENTRY_FIELD}`, label: m.label, kind: m.kind };
  }
  /** A free entry's delete door (its row's 删除 in the Vault window) — `id` = the part after `secret:`. A locked vault forgets too
   *  (the engine's secretDrop needs no key). */
  // B-a14b's last remainder (r2175 (2)): a delete that FAILED after its use-grants row was dropped still tells the run door, whose
  // «Always» cards that row held then read what is true (a read of the row: safe either way) — its 1-hour cards too (r2230 (1))
  const rowTold = (rid, out) => { if (vaultRun && typeof vaultRun.useRowDropped === 'function') { try { vaultRun.useRowDropped(rid); } catch { } } return out; };
  function dropEntry(id, { by = 'user' } = {}) {
    const entry = `${P.ENTRY_PREFIX}${String(id || '')}`;
    if (!/^secret:[\w.-]{1,160}$/.test(entry)) return named('entry_unknown_id');
    // lane vault-use-grants round 5 (MINOR item 6): the entry and WHO MAY USE IT go together — remove the vault-use grant row
    // FIRST (it refuses while locked, needing the generation sidecar). If it cannot (a locked vault), REFUSE the whole delete by
    // name, so an entry is never gone while its grant row dangles (r4 deleted the secret and silently ignored the row's refusal).
    if (useGrants) { let dr = null; try { dr = useGrants.drop(`secrets:${entry}#${P.ENTRY_FIELD}`, { by }); } catch (e) { log(`${entry}: its vault-use grant row could not be removed — ${e.message}`); return named('store_failed'); } if (dr && !dr.ok) return dr.code === 'vault_use_marks_unread' ? named('vault_use_marks_unread', { words: dr.error || MORE_WORDS.vault_use_marks_unread }) : named(dr.code === 'vault_locked' ? 'vault_locked' : 'store_failed'); }   // r3130 (b): held — its own code and words
    // lane vault-job-approval (decision ④): …and the Background jobs approved to use it — their vault-job row goes FIRST (the
    // same rule: a delete never leaves an approval dangling; a row that cannot be removed refuses the delete by name)
    const rowId = `secrets:${entry}#${P.ENTRY_FIELD}`;
    let label = entry;
    try { const s = (vault.secretNames() || []).find((x) => x && x.name === entry); const row = s ? VI.secretRowOf(s) : null; if (row && row.label) label = String(row.label); } catch { }
    if (vaultJob) { let jd = null; try { jd = vaultJob.dropRow(rowId, { by }); } catch (e) { log(`${entry}: its Background-job approvals could not be removed — ${e.message}`); return rowTold(rowId, named('store_failed')); } if (jd && !jd.ok) return rowTold(rowId, named('store_failed')); }
    const r = vault.secretDrop(entry);
    if (!r || !r.ok) { if (vaultJob) { try { vaultJob.entryGone(rowId, { label, why: 'revoked' }); } catch { } } return rowTold(rowId, named('store_failed')); }   // the second adversarial read: its approvals are gone already — its jobs stop (taken back), never run on unapproved
    if (r.already) return rowTold(rowId, named('entry_unknown_id'));
    audit('vault-secret-deleted', { by: String(by).slice(0, 40), entry });
    try { if (vaultRun && typeof vaultRun.forgetEntry === 'function') vaultRun.forgetEntry(rowId); } catch (e) { log(`${entry}: the run door could not forget it — ${e.message}`); }   // B-a14b follow (r1700 (2), its read): as the agent entry's delete — a live grant to it (a pasted one) ends here, its passes and shapes go with it
    if (vaultJob) { try { vaultJob.entryGone(rowId, { label }); } catch (e) { log(`${entry}: its Background jobs could not be stopped — ${e.message}`); } }   // every job that names it stops (a waiting one is refused)
    return { ok: true, entry };
  }
  /** B-3fb5 (design q-047 §3.3: 显示 · 换新… · 删除 for an agent's entry): an AGENT's OWN entry's delete door — its row's 删除 in
   *  the Vault window, a PERSON's door only (an agent stores through mint / put and deletes nothing). `entry` = the whole
   *  `agent:<scope>/<name>`; any other name is refused by name and never reaches the drop. As for a free entry, WHO MAY USE
   *  IT goes first (a vault-use grant row on it is removed, or the delete is refused by name — while locked too), so an
   *  entry is never gone with its row dangling. The conversation that kept it reads «no such entry» at its next run (a
   *  command, a job's --vault) and may store a new one under that name: what the hub REMEMBERS by the entry's id goes with
   *  it (the run door's host passes and late allows — vaultRun.forgetEntry — and an open proposal of its words, settled
   *  «gone»), so a value minted later under the name starts with none of it (the read: a pass the owner gave the old value
   *  let the new one go to that host with no card). */
  function dropAgentEntry(entry, { by = 'user', who = null, ip = null } = {}) {
    const e = String(entry || '');
    if (!V.AGENT_NS_RE.test(e)) return named('entry_unknown_id');
    // B-574d: ITS NAME CAN COME AGAIN (the conversation may store another value under it), so its rows are off the DISK before the entry goes (grants-store.js landing; at once where nothing waits for the
    // disk, else a promise). Not on disk: the rows stay taken away and are written by themselves, the entry stays. A free entry's and a file's name are drawn, never twice: theirs go as before
    const id = `secrets:${e}#${P.ENTRY_FIELD}`;
    let label = e.slice(e.lastIndexOf('/') + 1);
    const rows = () => {
    // an agent row's field is 'secret' too (src/vault-inventory.js secretRowOf) — the grant row's id is the row's id
    if (useGrants) { let dr = null; try { dr = useGrants.drop(`secrets:${e}#${P.ENTRY_FIELD}`, { by }); } catch (x) { log(`${e}: its vault-use grant row could not be removed — ${x.message}`); return named('store_failed'); } if (dr && !dr.ok) return dr.code === 'vault_use_marks_unread' ? named('vault_use_marks_unread', { words: dr.error || MORE_WORDS.vault_use_marks_unread }) : named(dr.code === 'vault_locked' ? 'vault_locked' : 'store_failed'); }   // r3130 (b): held — its own code and words
    // lane vault-job-approval (decision ④, the agent's entry as the free one): the Background jobs approved to use it (a value
    // the hub minted asks the owner) — their vault-job row goes FIRST or the delete is refused by name; after the drop every job
    // that names it stops, its own put ones too (its value is gone: a waiting one is refused, a running one stopped and told once)
    try { const s = (vault.secretNames() || []).find((x) => x && x.name === e); const row = s ? VI.secretRowOf(s) : null; if (row && row.label) label = String(row.label); } catch { }
    if (vaultJob) { let jd = null; try { jd = vaultJob.dropRow(id, { by }); } catch (x) { log(`${e}: its Background-job approvals could not be removed — ${x.message}`); return rowTold(id, named('store_failed')); } if (jd && !jd.ok) return rowTold(id, named('store_failed')); }
    return { ok: true };
    };
    const kept = () => { if (vaultJob) { try { vaultJob.entryGone(id, { label, why: 'revoked' }); } catch { } } return rowTold(id, named('entry_not_deleted', { grantHalf: 'taken', grantKept: 'entry' })); };   // its approvals are gone already — its jobs stop (taken back), and the person hears both
    let there = false;   // the entry's own turn came
    // …and the conversation may have stored that other value WHILE the rows went (主开发 r17816, five): what is deleted is the value that stood at the press, by its own hour and the number of times it was written. A newer one stays, without the
    // old one's rows and passes; the jobs and the words card that name the entry end all the same, and the answer says that a newer one stands
    const stamp = () => { try { return typeof vault.secretStamp === 'function' ? vault.secretStamp(e) : null; } catch { return null; } }, stood = stamp();
    const step = () => {
    there = true; const newer = stood != null && stamp() != null && stamp() !== stood, r = newer ? { ok: true } : vault.secretDrop(e);
    if (!r || !r.ok) return kept();
    if (r.already) return rowTold(id, named('entry_unknown_id'));
    if (vaultRun && typeof vaultRun.forgetEntry === 'function') { try { vaultRun.forgetEntry(id); } catch (x) { log(`${e}: the run door could not forget it — ${x.message}`); } }
    index(); for (const w of [...wopen.values()]) if (w.entry === e) wsettle(w, 'gone');   // its words card answers nothing now
    const rf = VR.refFor('secrets', e, P.ENTRY_FIELD);
    audit('vault-agent-secret-deleted', { who: who ? String(who).slice(0, 80) : null, ip, by: String(by).slice(0, 40), entry: e, why: e, ...(rf ? { ref: rf.ref } : {}), ...(newer ? { newer: true } : {}) });
    if (vaultJob) { try { vaultJob.entryGone(id, { label }); } catch (x) { log(`${e}: its Background jobs could not be stopped — ${x.message}`); } }   // every job that names it stops (after the delete's own line, as a free entry's)   // the name and who — never a value (`why`: the engine's own line names it, as mint / put do)
    return { ok: true, entry: e, ...(newer ? { newer: true } : {}) };
    };
    const out = landing(useGrants, rows, step, { own: true, again: true });   // (both rows say it themselves where their going is on its way; another row's is nothing to this entry)
    return out && typeof out.then === 'function' ? out.then((r) => (r && !r.ok && !there ? kept() : r)) : out;   // (a refusal of a later pass too, the vault locked meanwhile: its approvals went with the first one)
  }
  // ── THE WORDS OF AN ENTRY (lane vault-entry-description) ──
  const wopen = new Map();   // proposalId → { proposalId, todoId, conv, at, scope, sessionKey, who, entry, ref, from, to }
  /** An entry's words NOW — its row's name and description (src/vault-inventory.js secretRowOf) — or null: no such entry, or
   *  a kind with no words of its own (the registry's `words` surface is NONE). */
  function wordsNow(entry) {
    const fam = VK.familyOf('secrets', entry), sw = fam && fam.surfaces && fam.surfaces.words;
    if (!sw || sw.none) return null;
    let s = null;
    try { s = (vault.secretNames() || []).find((x) => x && x.name === entry) || null; } catch { s = null; }
    const row = s ? VI.secretRowOf(s) : null;
    return row ? { name: String(row.label || ''), note: P.sharedNoteOf(row), hidden: P.privateNoteOf(row) } : null;   // r3: THE guarded accessor — a private description is `hidden`, never its text (the card, words_same, the receipt)
  }
  const wrecordOf = (it) => {
    const a = it && it.action;
    if (!a || a.type !== P.WORDS_TYPE || !P.PROPOSAL_ID_RE.test(String(a.askId || ''))) return null;
    const pw = P.proposalOfItem(it);
    return { proposalId: a.askId, todoId: it.id, conv: String(a.conv || ''), at: Number(it.createdAt) || 0, scope: String(a.scope || a.conv || ''), sessionKey: it.sessionKey || null, who: String(it.sessionName || 'a conversation'), entry: String(a.entry || ''), ref: String(a.ref || ''), from: pw.from, to: pw.to };
  };
  const wforget = (w) => { wopen.delete(w.proposalId); settled.add(w.proposalId); while (settled.size > SETTLED_MAX) settled.delete(settled.values().next().value); };
  function wtell(w, o) {
    if (!deliver || typeof deliver.stashFor !== 'function' || !w.conv) { log(`${w.who}: the receipt for ${w.proposalId} has no road (no delivery stash)`); return false; }
    // 主开发 r5319 (3): the paste's tell, mirrored — a receipt «queued in memory only» or not queued is said on the person's own record
    try {
      const to = toldAs(w), st = deliver.stashFor(to.conv, { source: 'agent', kind: 'notification', fromName: FROM_NAME, ref: w.proposalId, text: P.wordsReceiptText({ ...o, proposalId: w.proposalId, ref: w.ref }), ...to.stands });
      if (st && st.stored === false) { log(`${w.who}: the receipt for ${w.proposalId} is queued in memory only — ${st.why}`); owedReceipts.set(w.proposalId, { conv: w.conv, at: w.at, todoId: w.todoId, who: w.who }); watchReceipts(); markReceipt(w.todoId, w.who, w.proposalId, 'not-on-disk'); }
      return true;
    } catch (e) { log(`${w.who}: the receipt for ${w.proposalId} could not be queued: ${e.message}`); markReceipt(w.todoId, w.who, w.proposalId, 'not-queued'); return false; }
  }
  /** Close a proposal's item by THIS door, forget it, tell the agent. outcome: applied | refused | withdrawn | gone. */
  function wsettle(w, outcome, { why = 'denied', to = null, now: nowWords = null } = {}) {
    wforget(w);
    if (outcome === 'refused') hush(w.proposalId, w, `words:${w.entry}`);   // r3: the owner's own edit is its own outcome (`edited`) — no quiet
    if (userTodos && w.todoId) {
      try { const it = userTodos.get?.(w.todoId); if (it && it.status === 'open') { settling.add(w.todoId); try { const by = outcome === 'applied' ? 'allowed' : outcome === 'withdrawn' ? 'vault_locked' : outcome === 'gone' || outcome === 'edited' || why === 'gone' ? 'ask-over' : 'denied'; if (w.fact && typeof userTodos.resolveAnswered === 'function') userTodos.resolveAnswered([w.todoId], by, w.fact); else userTodos.setStatus(w.todoId, 'done', by); } finally { settling.delete(w.todoId); } } } catch (e) { log(`${w.who}: the item of ${w.proposalId} could not be closed: ${e.message}`); }
    }
    wtell(w, { outcome, why, to, now: nowWords });
  }
  function wonStatus(it, status, by) {
    index();
    const w = wopen.get(String(it.action.askId || ''));
    if (status === 'open') { if (!w) { try { settling.add(it.id); userTodos.setStatus(it.id, 'done', 'ask-over'); } catch { } finally { settling.delete(it.id); } } return; }
    if (!w || w.todoId !== it.id) return;
    wsettle(w, 'refused', { why: status === 'dismissed' ? 'dismissed' : by === 'clear' ? 'cleared' : 'done' });
  }
  /**
   * AN AGENT PROPOSES new words for an entry it may reference (`vibespace-vault describe <vault://…> --name … --note …`):
   * `entry` / `ref` = the entry and its canonical reference, `seen` = it is in the caller's own list (the route asks the run
   * door). Nothing is written: ONE For-you card, old → new. → { ok: true, proposalId, already? } | a refusal.
   */
  function propose({ caller = {}, entry, ref, seen = false, why = null, name, note } = {}) {
    if (caller.job) return named('job_no_use');
    if (!caller.conversationId) return named('unauthorized');
    if ((name === undefined || name === null) && (note === undefined || note === null)) return named('describe_required');
    if (userTodos && userTodos.isHeldUnread?.()) return { ok: false, code: 'todos-unread', words: userTodos.unreadRefusal('a words proposal') };   // B-44f3: the open proposals are unread — refused by name
    const v = P.wordsOf({ name, note });
    if (!v.ok) return v;
    const st = vault.state();
    if (st !== 'unlocked') return named(st === 'locked' ? 'vault_locked' : 'vault_not_set_up');
    if (!seen || !entry) return named(entry && (why === 'owner_unread' || why === 'owner_not_shown') ? why : 'entry_unknown');   // row B-c902: `why` = the run door's word for an agent's entry that is not the caller's (whyNotOwn): one that is another's is unknown here, as before
    const from = wordsNow(String(entry));
    if (!from) return named('words_not_here');
    const to = {};
    if (v.name !== undefined && v.name !== from.name) to.name = v.name;
    if (v.note !== undefined && (from.hidden || v.note !== from.note)) to.note = v.note;   // r3 (MINOR c): never compared against a private note (no guess is confirmed)
    if (!Object.keys(to).length) return named('words_same');
    if (!userTodos) return named('unfiled');
    index();
    const conv = String(caller.conversationId);
    const mine = itsOwn(conv, [...wopen.values()]), same = mine.find((w) => w.entry === entry);
    if (same) return { ok: true, already: 'open', proposalId: same.proposalId };
    for (const w of wopen.values()) if (w.entry === entry) return { ...named('words_pending'), words: P.pendingWords(w.who) };   // r2 (MINOR b): ONE open proposal per entry
    const qu = quietNow(conv, `words:${entry}`);
    if (qu) return named('request_quiet', { until: new Date(qu).toISOString() });
    if (mine.length >= P.LIMITS.openPerConversation || wopen.size >= P.LIMITS.openHubWide) return named('too_many_requests');
    const proposalId = `ew-${crypto.randomBytes(6).toString('hex')}`;
    const who = String(VB.actorName(caller.name, 'a conversation')).slice(0, 80);
    const card = P.wordsCardOf({ who, ref: String(ref || ''), from, to });
    const scope = String(caller.scope || conv);
    let it;
    try {
      it = userTodos.add(caller.sessionKey || 'vault', {
        origin: 'vault', kind: 'action', urgency: 'normal', by: 'agent', sessionName: who,   // NO expiresAt: it waits for the owner (a late answer counts; a lock withdraws it)
        text: card.text, detail: card.detail, i18n: card.i18n,
        action: { type: 'vault-words-ask', askId: proposalId, entry: String(entry), ref: String(ref || ''), conv, scope },   // = P.WORDS_TYPE (spelled for the approval census's grep) — ids only (`askId`: the held-ask grammar every surface draws); the words are the item's own lines (a clear takes them)
      });
    } catch (e) { log(`${caller.conversationId || caller.sessionKey || 'a conversation'}: the words proposal could not be filed in For you: ${e.message}`); return named('unfiled'); }
    if (!it || !it.id) return named('unfiled');
    wopen.set(proposalId, { proposalId, todoId: it.id, conv, at: Number(it.createdAt) || now(), scope, sessionKey: caller.sessionKey || null, who, entry: String(entry), ref: String(ref || ''), from, to });
    audit('vault-words-proposed', { by: { kind: 'agent', key: caller.sessionKey || null, name: caller.name || null }, conv: scope, entry: String(entry), proposalId });   // ids — the words ride the item and the writer's own line
    return { ok: true, proposalId, todoId: it.id, to };
  }
  /** THE OWNER ANSWERS a proposal (a person on this page): allow ⇒ the ONE writer (proposedBy the agent, approvedBy the owner) ·
   *  deny ⇒ refused. → { ok: true, outcome } | a refusal. */
  function answerWords(proposalId, { answer: a, by = 'user', person = false } = {}) {
    const id = String(proposalId || '');
    index();
    const w = wopen.get(id);
    if (!w && userTodos && userTodos.isHeldUnread?.()) return { ok: false, code: 'todos-unread', words: userTodos.unreadRefusal('answering a words proposal') };   // B-44f3: the held store — never «that request is gone»
    if (!w) return named(settled.has(id) ? 'ask_settled' : 'ask_unknown');
    const it = userTodos && typeof userTodos.get === 'function' ? userTodos.get(w.todoId) : null;
    if (!it || it.status !== 'open' || !it.action || it.action.type !== P.WORDS_TYPE || it.action.askId !== id) { wforget(w); return named('ask_settled'); }
    if (a !== 'allow' && a !== 'deny') return named('bad_answer');
    if (person) w.fact = { decidedBy: 'person', decidedAt: now() };
    if (a === 'deny') { wsettle(w, 'refused', { why: 'denied' }); audit('vault-words-refused', { by: String(by).slice(0, 40), conv: w.scope, entry: w.entry, proposalId: id }); return { ok: true, outcome: 'refused' }; }
    const to = P.proposalOfItem(it).to;   // the words the card SHOWS (the item is the record — a clear took them: nothing to write)
    if (!Object.keys(to).length) { wsettle(w, 'refused', { why: 'cleared' }); return named('ask_unknown'); }
    if (!wordsNow(w.entry)) { wsettle(w, 'gone'); return named('entry_unknown'); }
    const r = vault.editEntryWords(w.entry, { label: to.name, note: to.note }, { proposedBy: w.who, approvedBy: String(by).slice(0, 40) });
    if (!r || !r.ok) { const c = String((r && r.code) || ''); return named(c.includes('vault_locked') ? 'vault_locked' : c === 'entry_unknown' ? 'entry_unknown' : 'store_failed'); }
    try { vault.contentsChanged && vault.contentsChanged('words'); } catch { }   // every open Vault window re-reads (its row's words)
    wsettle(w, 'applied', { to: { ...(to.name !== undefined ? { name: r.to.label } : {}), ...(to.note !== undefined ? { note: r.to.note } : {}) } });   // r2 (MAJOR 1): what the card showed
    return { ok: true, outcome: 'applied', entry: w.entry };
  }
  /** THE OWNER'S OWN EDIT (the Vault window's Edit… — a person on this page): the same writer, no card. */
  function ownerWords({ entry, name, note, by = 'user' } = {}) {
    const e = String(entry || '');
    const v = P.wordsOf({ name, note });
    if (!v.ok) return v;
    const st = vault.state();
    if (st !== 'unlocked') return named(st === 'locked' ? 'vault_locked' : 'vault_not_set_up');
    if (!wordsNow(e)) return named('words_not_here');
    const r = vault.editEntryWords(e, { label: v.name, note: v.note }, { proposedBy: String(by).slice(0, 40), approvedBy: String(by).slice(0, 40) });
    if (!r || !r.ok) return named(String((r && r.code) || '').includes('vault_locked') ? 'vault_locked' : 'store_failed');
    try { vault.contentsChanged && vault.contentsChanged('words'); } catch { }
    index();
    const nowW = wordsNow(e);
    for (const w of [...wopen.values()]) if (w.entry === e) wsettle(w, 'edited', { now: nowW ? { name: nowW.name, note: nowW.note } : null });   // r2 (MINOR b) + r3: the owner's edit withdraws a waiting proposal — its own receipt (the words now; the SHARED description only)
    return { ok: true, entry: e, name: r.to.label, note: r.to.note };
  }
  /** The open proposals (the Vault window's pending marker — ids and entries; the words are the items'). */
  function proposalsOpen() { index(); return [...wopen.values()].map((w) => ({ proposalId: w.proposalId, entry: w.entry, todoId: w.todoId })); }

  /** The open requests of ONE conversation (`vibespace-vault uses` — words, places, times; never a value). `conv` (row B-0b2c): its own alone, whatever its window showed before. Whose one is cannot be asked just now, or is not
   *  shown: it is read out to the id it was asked under, in the very window it was asked from alone */
  function openFor(scope, conv = null) { index(); const all = [...open.values()], by = String(scope || ''), me = conv ? String(conv) : null, asked = me ? all.filter((q) => q.conv) : [], w = asked.length ? SB.doneBy(namesNow, me, now(), asked, filedAs) : { own: [], unshown: [] }, own = new Set(w.own), may = new Set(w.unread ? asked : w.unshown); return all.filter((q) => own.has(q) || (may.has(q) && q.conv === me && q.scope === by) || (!me && (q.conv === by || q.scope === by))).map((q) => ({ requestId: q.requestId, words: q.words, purpose: q.purpose, place: q.target ? (q.target.kind === 'field' ? P.intoOf(q.target) : q.target.kind === P.LOGIN_KIND ? `a website login on ${q.target.origin}` : q.target.kind === P.DECRYPT_KIND ? `the decrypt of ${q.target.ref}` : `a new ${q.target.entryKind} entry «${q.target.label}»`) : null })); }   // decrypt: B-0830 U3b r6252 (3)

  return { request, answer, reconcile, decryptedElsewhere, addEntry, dropEntry, dropAgentEntry, addFile, replaceFile, dropFile, openFor, statusOf, words: (code) => MORE_WORDS[code] || P.WORDS[code] || code, propose, answerWords, ownerWords, proposalsOpen, setLoginChannel };
}

module.exports = { create, MORE_WORDS, STATUS, FROM_NAME };
