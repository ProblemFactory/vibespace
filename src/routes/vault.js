'use strict';
// THE VAULT'S DOORS (lane vault-e2e-password — docs/kb-api.md «Vault»). A PERSON sets the second password up, unlocks,
// changes it, sets the idle lock — from this instance's own page, behind its sign-in; an agent may read the state and LOCK
// (`vibespace-vault status|lock`), never unlock. Every password arrives in a request body and goes straight to the engine
// (src/server/vault-engine.js) — it is never logged, echoed, or kept on the request. The engine paces wrong passwords
// (5 ⇒ the next minute refused, `paced`) and audits every failure with the caller's address. TWO-STEP CODES (design q-047
// L1, lane vault-totp — src/server/vault-totp.js): a person adds, views the code of, deletes and grants an entry; an agent
// gets a granted entry's CURRENT CODE (never the seed) — a seed arrives in a request body and is taken off it like a password.
// lane vault-run-door (design q-043 §8, P0-f): `vibespace-vault run` — POST /api/agent/vault/run (a conversation's own vsst_
// bearer; a job token is refused job_no_use, a cookie unauthorized) hands the CLI's words to the HUB's run door
// (src/server/vault-run-door.js), which spawns the child with the values injected and answers its output SCRUBBED — never a
// value; GET /api/agent/vault/runnable = the entries a run may reference (names, never a value). A PERSON opens an entry for
// runs (POST /api/vault/runnable) and answers the run card (POST /api/vault/run/asks/:askId — 允许一次 / 此形状总是 / 拒绝);
// switching ON and «always» need this page's 验证是你 window (the second password again, in the press's own task).
// THE USE LAW (lane vault-use-law, design q-043 D1): no door here answers an entry's bytes to a BEARER — the agent doors
// answer facts and receipts; the ONE named exception is the link-token door (a conversation's attach child gets ITS
// machine's link token — scripts/test-vault-law.mjs ⑧ pins it as the only one). A bearer refused at a person's door, and
// every answer of the link-token door, is a USE noted through the engine's ONE writer (`vault.noteUse`: its `vault-use`
// line, its count — the 20th failure in a day files the owner's card naming the actor and the entry).
const { cardUrlOf } = require('../card-address.js');   // B-3dc8 U3: the paste card's own address in the request's answer
const { ownOriginOf, pageVerdict, noPageHeaders } = require('../write-origin.js');   // THE origin rule (its strict form: a person on this page)
const VU = require('../vault-use.js');   // PURE: the use's shape and the entry words (lane vault-use-law)
const { sameToken } = require('../pairing-token.js');
const { agentTokenOf, windowScope } = require('../window-standing.js');   // the one reader of the token a window's agent hands · the name the vault keeps a window's approvals by
const CN = require('../foryou-actions.js'); // PURE (lane chat-needs-you-card): THE For-you action registry — the agent's ONE line after a filing (the card in its chat + the tray)
const OF = require('../server/owner-facts.js'); // lane agent-context-owner-facts (B-7960): the agent's state answer carries the lock time + the tray in the hub's words
const VB = require('../vault-blocked.js');   // PURE: THE words toward an agent on a LOCKED refusal (lane vault-locked-refusal-notice)
const { runOfToken } = require('../server/vault-totp.js');
const V = require('../vault.js');   // PURE: the agent-secret namespace builder + mint verdict (lane vault-mint-put)
const SS = require('../secret-shapes.js');   // B-ab6c (主开发 r5287 must 2): THE belt an ask's words go through on the card (redactSecrets), read at submit
const PW = require('../vault-paste.js');   // PURE (lane vault-entry-description): THE words rule of an entry (wordsOf) — mint / put `--note`
const LS = require('../list-stamp.js');   // PURE (rows B-acf4, B-708a)
const { answerTo } = require('../server/team-facts.js');   // row B-5418: whom an answer gives a right to, where the one who asked is of a team
const UGC = require('../server/vault-use-grants.js');   // lane vault-standing-request r11 (MINOR 2): the «谁可以用…» writer's codes (STATUS / WORDS below)
const VK = require('../vault-kinds.js');   // PURE (row B-0b6d): the kinds table — a user name's kind (USER_NAME_KIND)
const VF = require('../vault-file.js');   // PURE (lane lg-vault-file, B-0830): a FILE entry's wire bytes, its cap, its words

// r11 (主开发's acceptance of r10, MINOR 2 — the writer's except_unnamed went out as 400 with the bare code, an older page said
// «Could not reach the vault — except_unnamed»): every code the use-grants writer answers rides these maps AS THE WRITER
// ANSWERS IT (its status, its sentence) — a code it adds is carried by construction; a code this file words itself keeps
// this file's words (test-vault-routes ⑮: the census + the wire)
const STATUS = Object.freeze({
  ...UGC.STATUS,
  [LS.LIST_CHANGED]: 409, [LS.BASE_NEEDED]: 409,   // row B-708a: a list saved whole is saved over the one its page read
  vault_grants_unread: 503,   // r3002 (c)
  record_unreadable: 503,   // r3002 (b): a read of data/vault.json that failed — held and read again, never «damaged»
  wrong_password: 403, corrupt: 500, paced: 429, code_paced: 429, vault_not_set_up: 409, already_set_up: 409, busy: 409, migration_failed: 500,
  password_too_short: 400, password_too_long: 400, password_not_text: 400, same_as_sign_in: 400, same_password: 400, bad_hours: 400,
  human_only: 403, cross_site: 403, unauthorized: 401, vault_locked: 423, no_link: 404,
  link_token_unread: 503,   // B-f276 (r4721's round, a should): a machine's link token HELD unread (the no-vault window) — a wait, its own words
  reveal_needs_password: 403, not_found: 404, unreadable: 500, // lane vault-contents-window
  'records-unread': 503, // B-f276 family unit 2 (round wgbjnr750): the Background Work records held — the job card's press refused by name
  not_revealable: 403, // int317: a machine's link token / a sealed file's key — never shown
  // design q-047 L1 (lane vault-totp): the two-step doors
  exists: 409, bad_seed: 400, seed_too_short: 400, bad_uri: 400, hotp_unsupported: 400, bad_digits: 400, bad_period: 400, bad_algorithm: 400, bad_text: 400, bad_name: 400,
  bad_args: 400, not_granted: 403, not_running: 409, failed: 500,
  // lane vault-run-door: the switch and the run card's answer (people's doors)
  entry_has_its_own_door: 403, entry_unknown: 404, ask_settled: 409, ask_unknown: 404, 'todos-unread': 503 /* B-44f3: For you held unread — the answer doors name it, try once it reads */, ask_expired: 410, ask_changed: 409, ask_saving: 409, bad_answer: 400,
  place_moved: 409, place_unread: 503,   // row B-5418 (src/team-answer.js)
  ask_redrawn: 409, restore_failed: 500, store_held: 503,   // 主开发 r3147 (4): store_held = the run store HELD (a press refused by name, the card left open) · lane vault-standing-request r4: the card drawn again at the press · a partial write not put back (by name)
  always_not_offered: 400, conversation_gone: 410,
  window_not_offered: 400, window_card_only: 400, window_end_required: 400, window_too_long: 400, window_excepted: 409,   // lane vault-standing-request r7: «Allow for 1 hour» (r8: + the writer's cap, 除了)
  hosts_required: 400, too_many_hosts: 400, bad_principal: 400, bad_resource: 400, bad_except: 400, except_conflicts: 400, too_many: 400, bad_row: 400, unknown_shape: 409, not_written: 500, store_unreadable: 503, no_use_grants: 404,   // lane vault-use-grants: «谁可以用…»
  bad_scope: 400, bad_length: 400, bad_charset: 400, value_required: 400, value_in_argv: 400, // lane vault-mint-put
  value_and_file: 400, file_empty: 400, file_too_small: 400, file_too_large: 413, file_name_bad: 400, bytes_bad: 400, is_a_file: 409, not_a_file: 409, file_missing: 500, file_damaged: 500, file_unreadable: 500, file_moved: 409, file_not_stored: 500, file_in_flight: 409 /* B-0830 U2 (r5813): a second Save while the card's file is sealed */, not_encrypted: 409, passphrase_required: 400, passphrase_bad: 400, wrong_passphrase: 400, decrypt_busy: 409, decrypt_unsupported: 400, decrypt_no_tool: 501, decrypt_no_memory_place: 501, decrypt_helper_blocked: 501, decrypt_timeout: 504, decrypt_failed: 500, holders_changed: 409 /* B-0830 U3a (b) */,   // lane lg-vault-file: a FILE entry (src/vault-file.js)
  bad_grant_answer: 400, // lane vault-manual-and-lock: the answer to an agent's request
  bad_job_answer: 400, ask_over: 410, too_many_jobs: 409, bad_revoke: 400, not_approved: 404, card_not_whole: 409 /* row B-60d4 */, job_card_changed: 409 /* row B-ae8c r13035: the job card's own code (ask_changed is the run card's) */, // lane vault-job-approval: the answer to a Background job's approval card · its ✕ · stage L3's F1: a press of the card's earlier set
  // lane vault-paste-request: a paste request's answer / a free entry (src/server/vault-paste-door.js)
  invalid_value: 400, store_failed: 500, entry_not_deleted: 503, value_too_long: 400, unfiled: 503, request_quiet: 429, too_many_requests: 429, value_in_request: 400, job_no_use: 403,
  name_required: 400, name_too_long: 400, note_too_long: 400, bad_kind: 400, hidden_chars: 400, entry_unknown_id: 404,
  kind_not_here: 409,   // row B-0b6d: the turn of an entry that is not a plain stored value
  login_exists: 409, login_bad_origin: 400, login_bad_user: 400, bad_totp: 400,   // lane vault-agent-own: `vibespace-vault login add`
  owner_unread: 503, owner_not_shown: 409,   // row B-f2ad: whether a seed is one the conversation added is not known just now · not shown
  login_no_door: 409, login_totp_unknown: 400, login_site_required: 400, login_one_site: 400, login_words: 400, login_password_lines: 400,   // lane login-request-card: a website login asked for (src/server/vault-paste-door.js)
  login_no_entry: 404, login_not_pending: 409, login_pending_exists: 409, card_changed: 409, // lane vault-login r22/r23: human-only Confirm / Discard of pending web-login slots
  login_site_exists: 409, login_sites_full: 409, login_site_first: 400, login_site_absent: 404, login_merge_same: 400, login_merge_clash: 409,   // lane login-request-card: one login, several sites (the person's add / remove, the merge)
  job_secrets_answer: 400, job_secrets_busy: 409, job_secrets_gone: 404, job_secrets_not_a_file: 409, job_secrets_unreadable: 422, job_secrets_nothing: 409, job_secrets_leftover: 409, job_secrets_record_unreadable: 409, job_secrets_record_unwritable: 500, job_secrets_record_held: 503, job_secrets_undeletable: 500, job_secrets_value_shape: 422, job_secrets_changed: 409,   // B-ef1b (src/server/job-secrets-door.js)
});
const WORDS = Object.freeze({
  ...UGC.WORDS, ...LS.WORDS,
  vault_grants_unread: 'the grants of the two-step codes (data/vault-grants.json) could not be read — nothing was changed; VibeSpace reads them again by itself',   // r3002 (c)
  record_unreadable: 'the vault record (data/vault.json) could not be read — nothing is lost; VibeSpace reads it again by itself, then unlock again',   // r3002 (b)
  wrong_password: 'that is not the second password',
  corrupt: 'the vault record (data/vault.json) is damaged — nothing can be opened; restore it from a backup',
  paced: 'too many wrong passwords — wait a minute, then try again',
  code_paced: 'too many two-step codes requested in the last minute — wait a moment, then try again',
  vault_not_set_up: 'the vault is not set up yet — set the second password first',
  already_set_up: 'the vault is already set up',
  busy: 'the vault is being set up — try again in a moment',
  migration_failed: 'the key files could not be moved into the vault — nothing changed',
  password_too_short: 'the second password needs at least 8 characters',
  password_too_long: 'the second password is too long',
  password_not_text: 'type the second password',
  same_as_sign_in: 'the second password must not be the sign-in password',
  same_password: 'the new second password is the old one',
  bad_hours: 'the idle lock is a whole number of hours (0 = never)',
  human_only: 'only a person unlocks, sets up or changes the vault — an agent may read its state and lock it',
  cross_site: 'the vault answers this instance\'s own page only',
  vault_locked: VB.agentWords('a person unlocks it on this instance\'s page'),   // lane vault-locked-refusal-notice: the owner was told — the agent never asks
  no_link: 'this session runs on no paired machine — it has no link token',
  reveal_needs_password: 'enter the second password again to see stored values (they stay visible for 5 minutes)',
  not_found: 'that stored value is not there any more',
  unreadable: 'that stored value could not be opened',
  not_revealable: 'that stored value is never shown — VibeSpace uses it itself (a machine\'s link token runs commands on that machine)',
  exists: 'a two-step code of that name is in the vault already — delete it first, or pick another name',
  bad_seed: 'that is not a two-step seed (base32: the letters A–Z and the digits 2–7)',
  seed_too_short: 'that seed is too short to be a two-step seed',
  bad_uri: 'that is not an otpauth://totp/ link',
  hotp_unsupported: 'a counter-based (HOTP) code is not supported — only time-based two-step codes',
  bad_digits: 'a two-step code is 6 to 8 digits',
  bad_period: 'a two-step code changes every 15 to 120 seconds',
  bad_algorithm: 'the algorithm is SHA1, SHA256 or SHA512',
  bad_text: 'the issuer or the account is too long or holds a control character',
  bad_name: 'a name is 1–120 letters, digits, ".", "_" or "-"',
  bad_args: 'name a running conversation or a task group',
  not_granted: 'this conversation may not use that two-step code — ask the user to let this conversation read it (Vault ▸ Two-step codes ▸ Use for…); never ask for the seed',
  owner_unread: 'whether that two-step code is one this conversation added is not known just now: VibeSpace is still reading its Task Group list, which keeps the earlier ids of a conversation. It is read again within a few minutes — run the same command again then',   // row B-f2ad
  owner_not_shown: 'VibeSpace cannot tell that this conversation added that two-step code: it stands under an id the conversation may have had before, and what is kept of its earlier ids does not show whose it is. Ask the user to let this conversation read that code (Vault ▸ Two-step codes ▸ Use for…); never ask for the seed',
  not_running: 'that conversation is not running — a code is granted to a running conversation',
  entry_has_its_own_door: 'that stored value is never used by an agent\'s run — it has its own door',
  entry_unknown: 'that stored value is not there any more',
  ask_settled: 'already answered', ask_unknown: 'that request is gone', ask_expired: 'too late — it was refused after 60 s',
  ask_saving: 'the answer to this card is being saved: one moment',   // B-574d
  ask_changed: 'the request changed after it was shown — nothing ran', bad_answer: 'the answer is once, always or deny (always: 8h, 30d or forever)',
  ...require('../team-answer.js').WHY,   // place_moved, place_unread (row B-5418)
  ask_redrawn: 'what this card writes changed since it was shown — nothing was written; it is drawn again with the new words: read it and answer again',   // lane vault-standing-request r4 (B)
  restore_failed: 'the write failed partway and what it had written could not be put back on every entry — check «Who may use it…» on its row',   // r4 (C)
  store_held: 'the vault\'s run settings could not be read just now, so nothing was changed; the card stays open — press it again in a few minutes',   // 主开发 r3147 (4)
  always_not_offered: '«always» is not offered for this command', conversation_gone: 'the conversation that asked has ended — nothing to run it for',
  window_not_offered: '«Allow for 1 hour» is not offered on this card (it has an «Always», or it is late)',   // r7
  window_card_only: 'a 1-hour approval is given from a run card only («Allow for 1 hour») — Save keeps one as it is and never makes or moves one',   // r7 (= vault-use-grants WORDS)
  window_end_required: 'a 1-hour approval needs its end in the future — nothing was written',   // r7
  window_too_long: 'a 1-hour approval lasts one hour from the press — never longer; nothing was written',   // r8 (= vault-use-grants WORDS)
  window_excepted: 'you excluded this conversation from this secret in the Vault window (除了) — a 1-hour approval is not given to it; nothing was written',   // r8 (= vault-use-grants WORDS)
  failed: 'the vault door failed — nothing changed',
  bad_scope: 'this session has no conversation to own a vault entry',
  bad_length: 'the length is a whole number from 8 to 256',
  bad_charset: 'the charset is ascii-printable, alnum or digits',
  value_required: 'put needs a value — pass --from-file or --stdin (the value rides the request body, never the command line)',
  // lane lg-vault-file: a FILE entry (src/vault-file.js — one sentence per code, the CLI prints it)
  value_and_file: 'put takes a text value (--from-file / --stdin) OR a file (--file) — not both',
  file_empty: VF.WORDS.file_empty, file_too_small: VF.WORDS.file_too_small, file_too_large: VF.WORDS.file_too_large, file_name_bad: VF.WORDS.file_name_bad, bytes_bad: VF.WORDS.bytes_bad,
  is_a_file: VF.WORDS.is_a_file, not_a_file: VF.WORDS.not_a_file, file_missing: VF.WORDS.file_missing, file_in_flight: 'that file is still being saved — wait for its answer',   // r5813: the paste door's own words
  ...Object.fromEntries(['not_encrypted', 'passphrase_required', 'passphrase_bad', 'wrong_passphrase', 'decrypt_busy', 'decrypt_unsupported', 'decrypt_no_tool', 'decrypt_no_memory_place', 'decrypt_helper_blocked', 'decrypt_timeout', 'decrypt_failed', 'holders_changed'].map((c) => [c, VF.WORDS[c]])),   // B-0830 U3a (b)
  file_damaged: VF.WORDS.file_damaged, file_unreadable: VF.WORDS.file_unreadable, file_moved: VF.WORDS.file_moved, file_not_stored: VF.WORDS.file_not_stored,
  value_in_argv: 'the value must not ride the URL (it is logged like a command line) — put it in the request body via --from-file or --stdin',
  bad_grant_answer: 'the answer is once, 8h or deny',
  bad_job_answer: 'the answer is allow or deny', ask_over: 'the job that asked is gone — nothing was written', too_many_jobs: 'that conversation already has 64 approved jobs on this secret — remove one of them, then allow this one', bad_revoke: 'name the entry (secrets:…#secret) and the job (jb-…) to take back', not_approved: 'that job holds no approval on that entry — nothing to take back',   // lane vault-job-approval
  card_not_whole: 'this card was made by an earlier version of VibeSpace and does not show the whole of what it would allow — nothing was written; it is drawn again once the vault is unlocked, and can be allowed then',   // row B-60d4
  job_card_changed: 'the card changed since you saw it (another of the job\'s secrets waits too) — nothing was written; read it again and answer it',   // stage L3's F1 (主开发 r2528 (e)); row B-ae8c r13035: its own code — under ask_changed this sentence had replaced the run card's
  // lane vault-paste-request
  invalid_value: 'that value is not accepted by the field — nothing was saved',
  store_failed: 'the value could not be saved — nothing changed',
  entry_not_deleted: 'the entry was not deleted: the storage did not write it (it is slow or failing). What others were allowed of it is taken back here, and the Background jobs that use it were stopped — delete it again to finish',   // B-574d (the page: src/lib/utils.js grantHalfWords)
  value_too_long: 'that value is too long (at most 8192 characters)',
  unfiled: 'the request could not be filed in the user\'s tray — nothing was asked',
  request_quiet: 'the user refused that a moment ago — do not ask again for 10 minutes; carry on without it',
  too_many_requests: 'too many paste requests are waiting on the user — wait for their answers',
  value_in_request: 'a paste request never carries a value — the user pastes it into the box in their tray',
  job_no_use: 'a Background Work job cannot ask the user for a secret — the conversation that owns the job asks',
  name_required: 'give it a name', name_too_long: 'the name is at most 80 characters', note_too_long: 'the note is at most 400 characters',
  bad_kind: 'the kind is API key, password, secret or user name', hidden_chars: 'the words hold a hidden or direction character',   // row B-0b6d: + user name
  kind_not_here: 'only a plain stored value (a key, a password, a secret or a user name) turns between a secret and a user name',   // row B-0b6d
  entry_unknown_id: 'that stored value is not there any more',
  login_no_entry: 'that website login is not in the vault any more',
  login_not_pending: 'that website login has no pending password waiting for your confirmation',
  login_pending_exists: 'that website login already has a pending password — confirm or discard it first',
  login_site_exists: 'that site is on this login already',   // lane login-request-card: one login, several sites — the answer's `why` says which
  login_sites_full: 'a login keeps at most nine sites — remove one first',
  login_site_first: 'the first site is the login itself — delete the login instead',
  login_site_absent: 'that site is not on this login',
  login_merge_same: 'pick two different logins',
  login_merge_clash: 'a site is on both logins under two names — remove it from one first',
  card_changed: 'that website login changed after it was shown — nothing was changed; read it again',
  // B-ef1b: the retired job-secrets notice's buttons (src/server/job-secrets-door.js) — the client words them itself (zh / ja)
  job_secrets_answer: 'the answer is move or delete', job_secrets_busy: 'the file is being moved — try again in a moment',
  job_secrets_gone: 'the file is not there any more — the notice is settled', job_secrets_not_a_file: 'data/job-secrets.retired.json is a link, a folder or a file with a second name — nothing was read or deleted; a link: put the file it points to in its place; a second name: delete that other name; a folder: move it out of the way; then press again',
  job_secrets_unreadable: 'the file could not be read as a list of names and values — nothing was moved', job_secrets_nothing: 'the file holds no value to move — delete it instead',
  job_secrets_undeletable: 'the file could not be deleted — nothing was moved; delete it yourself or try again',
  job_secrets_value_shape: 'a value is not a plain text, number or true/false (a list, an object, or text with spaces around it) — nothing was moved; the file is kept: correct that value in data/job-secrets.retired.json, then press again',
  job_secrets_changed: 'the file changed while it was being moved — nothing was moved; press again',
  job_secrets_leftover: 'copies an earlier try made are still in the vault and cannot be removed now — nothing was moved; For you names them',
  job_secrets_record_unreadable: 'the record of the copies a move left could not be read — it is kept aside (For you names the file); nothing was moved',
  job_secrets_record_unwritable: 'the record of the copies a move makes could not be written — nothing was moved; press again later',
  job_secrets_record_held: 'the record of the copies a move left could not be read just now — nothing was moved; press again in a moment',
});
// THE one rule that spots a carried credential on an Express route (B-ee0a's take: src/routes/desktop-apps.js and exit-routes asked
// their own copies): a Bearer, a body token, or a token in the query (?token= / ?vsst= — the stream guard's road; the stream's websocket
// upgrade reads its raw URL with its own bearerOf, src/server/desktop-stream.js)
const isAnyBearer = (req) => /^Bearer\s+\S/i.test(String((req.headers && req.headers.authorization) || '')) || typeof (req.body && req.body.token) === 'string' || !!(req.query && (req.query.token != null || req.query.vsst != null));
/** WHOSE ACT A REQUEST IS on another machine (row B-1bcc): the person's whose page sent it (`human:…`, never asked about by that machine's Hub automation list), or undefined where
 *  it carries a credential (an agent, a job, an automation key), or where the page says that it asks by itself, nobody pressing (its one word: src/lib/utils.js askInit): that goes in the
 *  hub's own name, for the list to judge */
const pressOfReq = (req) => (isAnyBearer(req) || (req.headers && req.headers['x-vibespace-by-itself'] === '1') ? undefined : require('../device-audit.js').byOfReq(req));
const ipOf = (req) => String(req.ip || (req.socket && req.socket.remoteAddress) || '').replace(/^::ffff:/, '') || null;

/** A PERSON on THIS instance's own page — no agent token, and a browser that says it is on this page: the auth middleware
 *  lets a browser-less write through (no Origin and no Sec-Fetch-Site: a local `curl` on an instance nobody signs in to);
 *  the vault's doors are the page's only. → { ok } | { ok: false, code: 'human_only' | 'cross_site' }. */
function personVerdict(req) {
  if (isAnyBearer(req)) return { ok: false, code: 'human_only' };
  const v = pageVerdict(req.headers || {}, ownOriginOf(req.headers || {}, { encrypted: !!(req.socket && req.socket.encrypted) }));
  return v.ok ? { ok: true } : { ok: false, code: 'cross_site' };
}
/** THE SECOND FORM, for a read that CANNOT be a POST (a picture: an <img> asks by GET) or was shipped so (the request card, the looks of a team's page), and for nothing else: as above, and what carries NEITHER header is let by, for that is what
 *  this hub's own page sends over plain http. Every bearer stays refused, and another site's page, and an Origin that names nobody; the cookie gate before it is the owner's. A new read is a POST (below). → as above */
function lookVerdict(req) {
  const who = personVerdict(req);
  return who.ok || who.code === 'human_only' || !noPageHeaders(req.headers || {}) ? who : { ok: true };
}
/** row B-fa62: A READ THAT IS A PERSON'S IS ASKED BY POST, AT `<its path>/read`. Over plain http a page's own GET carries neither Origin nor Sec-Fetch-Site (no secure context), so the verdict above refuses it as
 *  nobody's page; a POST carries an Origin wherever the page is served. The GET beside each one is kept for a page loaded before this build, which asks by it until it is loaded again; both are one handler, and what it
 *  was asked is the body's where the page posts, the query's on the old road. The law and its list: scripts/test-person-reads.mjs. */
const askedOf = (req) => { const a = req.method === 'POST' ? req.body : req.query; return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; };

/** lane vault-slow-load (inc-mvk5jyv3 «保险库操作好像加载时间有点长» — the server console had no vault line at all): a vault door
 *  that took longer than this names itself in the log, ONE line — the method, the ROUTE'S PATTERN (`/api/vault/totp/:name`,
 *  never a parameter, a query or a body), the milliseconds. */
const VAULT_SLOW_MS = 250;
function slowLineOf(req, ms) {
  const route = req.route && typeof req.route.path === 'string' && req.route.path.startsWith('/api/') ? req.route.path : String(req.originalUrl || req.url || '').split('?')[0].split('/').slice(0, 4).join('/');
  return `[vault] ${req.method} ${route} answered in ${Math.round(ms)} ms`;
}

function registerVaultRoutes(app, { vault, activeSessions = new Map(), getJobs = () => null, contents = null, who = () => null, linkTokenFor = null, agentGoesFor = null /* row B-0577 */, machinesUnread = () => false, linkSignFor = null, hubPubFor = null, onVaultWait = () => {}, auditLink = () => {}, run = null, paste = null, jobAsks = null, jobSecrets = null, loginMayUse = null,
  totp = null, callerOf = () => null, runOf = () => null, grantLive = () => true, subjects = () => ({ sessions: [], groups: [] }), logins = null, proxyLogins = null /* B-8b87: src/server/browser-proxy-logins.js */, proxyMove = null /* B-8b87: the keeper's moveProxyPassword(profileId) */, log = (line) => console.log(line), slowMs = VAULT_SLOW_MS }) {
  app.use(['/api/vault', '/api/agent/vault'], (req, res, next) => {
    const t0 = process.hrtime.bigint();
    res.once('finish', () => { const ms = Number(process.hrtime.bigint() - t0) / 1e6; if (ms > slowMs) { try { log(slowLineOf(req, ms)); } catch { /* the answer went out */ } } });
    // B-f276 family unit 2, the reader table (r3230): a job's token while jobs.json is HELD names no job (its hashes live in the unread
    // records) — every vault door that reads a jbt_ bearer is answered the hold by name here (503), never as a caller nobody holds
    { const token = agentTokenOf(req);
      const jm = token.startsWith('jbt_') && getJobs ? getJobs() : null;
      const h = jm && typeof jm.tokenHeldAnswer === 'function' ? jm.tokenHeldAnswer(token) : null;
      if (h) return res.status(h.status).json({ ...vault.facts(), ok: false, code: h.code, error: h.error }); }
    next();
  });
  const answer = (res, r) => {
    if (r && r.ok) return res.json({ ...r, ...vault.facts() });
    const code = (r && r.code) || 'error';
    res.status(STATUS[code] || 400).json({ ...vault.facts(), ...r, ok: false, code, error: ((code === 'code_paced' || code === LS.BASE_NEEDED) && r && r.error) || (code === 'vault_grants_unread' && r && (r.words || r.why)) || (code === 'todos-unread' && r && r.words) || (code === 'records-unread' && r && r.words) || (code === 'too_many_jobs' && r && r.words) || (code === 'store_held' && r && r.cause && r.words) || WORDS[code] || code });   // B-44f3: the held store's own sentence · stage L3's F1: a full row's recipe names its entry
  };
  /** The request's password field(s), taken OFF the request (no later reader sees them). */
  const take = (req, ...names) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const out = names.map((n) => b[n]);
    for (const n of names) delete b[n];
    return out;
  };
  /** lane vault-use-law: the BEARER behind a request — { by: 'agent', conv, name } for a live session's vsst_, { by: 'job',
   *  conv: 'job-<id>', name } for a live job's jbt_ — else null (none, or a token nobody holds: it names no actor). */
  const bearerOf = (req) => {
    const token = agentTokenOf(req);
    if (token.startsWith('jbt_')) { const jm = getJobs && getJobs(); const j = jm && jm.ready !== false && typeof jm.jobByToken === 'function' ? jm.jobByToken(token) : null; return j ? { by: 'job', conv: `job-${j.id}`, name: require('../job-model.js').labelVia(jm)(j) || null } : null; }   // r5: the NAME through the engine's ONE accessor
    if (!token.startsWith('vsst_')) return null;
    for (const [k, s] of activeSessions) if (s && sameToken(token, s.agentToken)) return { by: 'agent', conv: windowScope(s, String(s._webuiId || k)), name: s.name || s.webuiName || null };
    return null;
  };
  /** A person's door a BEARER knocked on: the entry it would have opened and what for (the door's name is the path's tail). */
  const PERSON_USES = Object.freeze({
    setup: [VU.VAULT_ENTRY, 'set the vault up'], unlock: [VU.VAULT_ENTRY, 'unlock the vault'], change: [VU.VAULT_ENTRY, 'change the second password'],
    'reveal-session': [VU.VAULT_ENTRY, 'open the window that shows stored values'], contents: [VU.CONTENTS_ENTRY, 'list the stored values'], reveal: [VU.CONTENTS_ENTRY, 'show a stored value'],
  });
  const refusedBearer = (req, code) => {
    const door = String(req.path || '').replace(/^\/api\/vault\//, '').replace(/\/read$/, '') /* a read's two roads are one door */, use = code === 'human_only' ? PERSON_USES[door] : null;
    const b = use ? bearerOf(req) : null;
    if (!b || typeof vault.noteUse !== 'function') return;
    try { vault.noteUse(use[0], { by: b.by, door, conv: b.conv }, { outcome: code, purpose: use[1], actor: VB.actorName(b.name, b.by === 'job' ? 'a job' : 'a conversation'), ip: ipOf(req) }); } catch { /* the refusal still answers */ }
  };
  const person = (fn) => async (req, res) => {
    const v = personVerdict(req);
    if (!v.ok) { take(req, 'password', 'old', 'new', 'seed', 'uri', 'value', 'loginPassword', 'proxyPassword', 'bytes', 'passphrase'); refusedBearer(req, v.code); return answer(res, v); }   // lane vault-paste-request: a pasted `value` too — lane browser-login: a typed `loginPassword` — lane lg-vault-file: a file's `bytes`
    try { answer(res, await fn(req)); } catch (e) { take(req, 'password', 'old', 'new', 'seed', 'uri', 'value', 'loginPassword', 'proxyPassword', 'bytes', 'passphrase'); res.status(500).json({ ok: false, code: 'error', error: 'the vault door failed — nothing changed' }); }
  };
  /** An AGENT (vsst_ session / jbt_ job token) — it may read the state and lock, nothing else. */
  const agentOk = (req) => {
    const token = agentTokenOf(req, { body: false });
    if (token.startsWith('jbt_')) { const jm = getJobs && getJobs(); return !!(jm && jm.ready !== false && typeof jm.jobByToken === 'function' && jm.jobByToken(token)); }
    if (!token.startsWith('vsst_')) return false;
    for (const s of activeSessions.values()) if (s && sameToken(token, s.agentToken)) return true;
    return false;
  };
  const agentFacts = () => { const f = vault.facts(); return { state: f.state, setUpAt: f.setUpAt, lockedSince: f.lockedSince, keys: f.keys, ...(f.lockedSince ? { when: { lockedSince: OF.when(f.lockedSince) } } : {}), ...(f.state === 'locked' ? { tray: OF.tray().name } : {}), ...(f.unreadable ? { unreadable: true, unreadableWords: f.unreadableWords } : {}) }; };   // r3230's reader table (r3002 (b)): the record held — said to the agent, never a bare «locked»   // B-7960: vibespace-vault prints these words, never a time or a tray of its own

  // ── people ──
  app.get('/api/vault/state', (req, res) => res.json(vault.facts()));
  app.post('/api/vault/setup', person((req) => { const [pw] = take(req, 'password'); return vault.setup(pw, { ip: ipOf(req) }); }));
  // B-3dc8 U3 (主开发 r6531 D): the one-card page's read of a paste card says whether the vault is LOCKED — a state, never a value; the
  // owner's cookie read only (src/routes/user-todos-reply.js registerItemReadRoute refuses every agent credential)
  if (app.locals) app.locals.vaultState = () => vault.state();
  app.post('/api/vault/unlock', person((req) => { const [pw] = take(req, 'password'); return vault.unlock(pw, { ip: ipOf(req) }); }));
  app.post('/api/vault/change', person((req) => { const [o, n] = take(req, 'old', 'new'); return vault.change(o, n, { ip: ipOf(req) }); }));
  app.post('/api/vault/lock', person((req) => vault.lock('door', { ip: ipOf(req) })));
  app.post('/api/vault/idle', person((req) => vault.setIdleLock(req.body && req.body.hours)));
  app.post('/api/vault/active', person(() => { vault.touch(); return { ok: true }; }));   // a person's keyboard / pointer on a page (the idle lock's clock)
  // ── THE VAULT'S CONTENTS (lane vault-contents-window — src/server/vault-contents.js): PEOPLE ONLY, every one (an agent
  // token ⇒ human_only; another site ⇒ cross_site). The list is masked; a value is ONE per reveal, inside the 5-minute
  // window the second password opened for THIS PAGE of this sign-in (`who` = the sign-in cookie's handle, never the
  // cookie; `page` = the secret reveal-session answered, which the page sends back — in the body, or X-Vault-Page) ──
  if (contents) {
    const whoOf = (req) => { try { return who(req) || 'sign-in-off'; } catch { return 'sign-in-off'; } };
    // row B-0b6d (the owner 2026-12-01): a USER NAME is not a secret — its row SHOWS it (never masked, never behind 验证是你): the
    // person's own listing carries its value as `shown`, read here for that kind only (the bytes zeroed once spelled); every other row as it was
    const shownNames = (l) => (l && Array.isArray(l.rows) ? { ...l, rows: l.rows.map((r) => {
      if (!r || r.store !== 'secrets' || r.kind !== VK.USER_NAME_KIND) return r;
      let g = null; try { g = vault.secretGet(r.entry); } catch { g = null; }
      if (!g || !g.ok || !Buffer.isBuffer(g.value)) return r;
      try { return { ...r, shown: g.value.toString('utf8') }; } finally { g.value.fill(0); }
    }) } : l);
    const listed = (req) => ({ ...shownNames(contents.list()), reveal: contents.windowFacts(whoOf(req), pageHeader(req)) });
    app.get('/api/vault/contents', person(listed));
    app.post('/api/vault/contents/read', person(listed));
    app.post('/api/vault/reveal-session', person((req) => { const [pw] = take(req, 'password'); return contents.startReveal(whoOf(req), pw, { ip: ipOf(req) }); }));
    app.post('/api/vault/reveal', person((req) => { const [page] = take(req, 'page'); return contents.reveal(whoOf(req), page, req.body && req.body.id, { ip: ipOf(req) }); }));
    app.post('/api/vault/reveal-end', person((req) => { const [page] = take(req, 'page'); return contents.endReveal(whoOf(req), page); }));
    // U1c (lane lg-vault-file, B-0830, 主开发 r4774 B): the OWNER's removal of the sealed files the record does not name — inside
    // this page's window (验证是你), a person only; never automatic, never an agent (human_only like every contents door)
    app.post('/api/vault/files/kept/remove', person((req) => contents.removeKept(whoOf(req), pageHeader(req), { ip: ipOf(req) })));
    app.post('/api/vault/files/decrypt', person(async (req) => { const [passphrase] = take(req, 'passphrase'); const b = req.body || {}; return contents.decryptFile(whoOf(req), pageHeader(req), { id: typeof b.id === 'string' ? b.id : '', passphrase: typeof passphrase === 'string' ? passphrase : null, sig: typeof b.sig === 'string' ? b.sig : null, ip: ipOf(req) }); }));   // B-0830 U3a (b): the owner's decrypt-then-store — the passphrase taken off the body (never logged, never echoed), inside the page's 验证是你 window   // the page's window rides X-Vault-Page (revealHeaders)
    const holders = (req) => contents.holdersOf(String(req.params.id || ''));
    app.get('/api/vault/files/:id/holders', person(holders));
    app.post('/api/vault/files/:id/holders/read', person(holders));   // B-0830 U3a (b), r6120: the STANDING holders read fresh for the decrypt dialog (the owner's page only)
  }
  // ── TWO-STEP CODES (design q-047 L1, lane vault-totp — src/server/vault-totp.js over PURE src/totp.js). PEOPLE: the list
  //    (names + grants), 添加 (an otpauth:// link or the seed — taken off the body; `preview` = the code it makes, nothing
  //    stored), 看码 (the CURRENT code — no 「验证是你」, audited, paced), 删除, 用于… (grant / take back). The seed itself
  //    shows only through /api/vault/reveal (the window above). Never cached by a proxy. ──
  if (totp) {
    const whoT = (req) => { try { return who(req) || 'sign-in-off'; } catch { return 'sign-in-off'; } };
    const noStore = (fn) => (req, res) => { res.set('Cache-Control', 'no-store'); return fn(req, res); };
    const body = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {});
    const codes = () => ({ ...totp.list({ live: grantLive }), subjects: subjects() }), codeNow = (req) => totp.view(whoT(req), req.params.name, { ip: ipOf(req) });
    app.get('/api/vault/totp', noStore(person(codes)));
    app.post('/api/vault/totp/read', noStore(person(codes)));
    app.post('/api/vault/totp', noStore(person((req) => {
      const [uri, seed] = take(req, 'uri', 'seed');
      const b = body(req);
      return totp.addEntry({ uri, seed, name: b.name, issuer: b.issuer, account: b.account, digits: b.digits, period: b.period, algorithm: b.algorithm }, { who: whoT(req), ip: ipOf(req), preview: b.preview === true });
    })));
    app.get('/api/vault/totp/:name', noStore(person(codeNow)));
    app.post('/api/vault/totp/:name/read', noStore(person(codeNow)));
    app.delete('/api/vault/totp/:name', noStore(person((req) => totp.drop(req.params.name, { who: whoT(req), ip: ipOf(req) }))));
    app.post('/api/vault/totp/:name/grants', noStore(person((req) => totp.grant(req.params.name, body(req).subjects, { who: whoT(req), ip: ipOf(req), by: `user:${whoT(req).slice(0, 24)}`, runOf }))));
    app.delete('/api/vault/totp/grants/:id', noStore(person((req) => totp.ungrant(req.params.id, { who: whoT(req), ip: ipOf(req) }))));
    // AGENTS: a granted entry's CURRENT code + the seconds left — never the seed, never a setting. The caller = the vsst_'s
    // conversation (its run = the token's digest); a job token, an unknown token ⇒ 401; every answer audited (vault-totp-use)
    app.get('/api/agent/vault/totp/:name', (req, res) => {
      res.set('Cache-Control', 'no-store');
      const token = agentTokenOf(req, { body: false });
      let caller = null;
      try { caller = token.startsWith('vsst_') ? callerOf(token) : null; } catch { caller = null; }
      if (!caller) return answer(res, { ok: false, code: 'unauthorized' });
      const r = totp.use({ conversationId: caller.conversationId, groups: caller.groups, live: caller.live, run: runOfToken(token), scope: caller.scope, conv: caller.conv }, req.params.name, { ip: ipOf(req) });
      if (!r.ok && r.code === 'code_paced') return res.status(429).json({ ok: false, code: 'code_paced', error: r.error, retryInMs: r.retryInMs, secondsLeft: r.secondsLeft });
      return r.ok ? res.json({ ok: true, name: r.name, code: r.code, secondsLeft: r.secondsLeft, period: r.period }) : answer(res, r);
    });
    // lane vault-agent-own: AN AGENT adds a seed it holds itself (`vibespace-vault totp add <name> --from-file | --stdin`) — the
    // otpauth link or the seed taken OFF the body (never the URL); the entry is owned by the storing conversation (its durable
    // id) and its code answers THAT conversation with no grant. The answer names the entry — never the seed, never a code.
    app.post('/api/agent/vault/totp', (req, res) => {
      res.set('Cache-Control', 'no-store');
      const [uri, seed] = take(req, 'uri', 'seed');
      const token = agentTokenOf(req, { body: false });
      let caller = null;
      try { caller = token.startsWith('vsst_') ? callerOf(token) : null; } catch { caller = null; }
      if (!caller) return answer(res, { ok: false, code: 'unauthorized' });
      if (req.query && (req.query.uri !== undefined || req.query.seed !== undefined)) return answer(res, { ok: false, code: 'value_in_argv' });
      const r = totp.agentAdd({ uri, seed, name: body(req).name }, { owner: caller.conv || caller.scope || null, actor: caller.name || null, ip: ipOf(req) });
      return r.ok ? res.json({ ok: true, name: r.name, entry: r.entry }) : res.status(STATUS[r.code] || 400).json({ ok: false, code: r.code, error: r.code === 'exists' ? r.why : WORDS[r.code] || r.why || r.code });   // an agent cannot delete — its own words for `exists`
    });
  }
  // ── WEB LOGINS (lane browser-login — src/server/browser-logins.js over PURE src/browser-login.js). PEOPLE only: the list (names,
  //    provenance, pending state, the grants that reach each — never a password), 添加 (the owner's own login: origin, user name,
  //    the password taken off the body, an optional paired two-step entry), 确认 / 丢弃 (human-only promotion or discard of an
  //    agent-generated pending password), 删除 (its own grant row with it), 用于… (grant / take back: this account, any account on
  //    this site, any site). The password itself shows only through /api/vault/reveal. An agent has NO door here: its own is
  //    `vibespace-browser fill @ref --vault <entry>/password` (Hub types; VibeSpace never returns a value). Never cached by a proxy. ──
  // ── B-8b87: A BROWSER PROXY'S LOGINS — the person's list (names only), save, removal, and the profile card's «Move the password
  //    to the vault». The password is taken from the body at once and never answered; no bearer has a door here (the person guard):
  //    its one reader is the browser keeper's forwarder (src/server/browser-proxy-logins.js read). Never cached by a proxy. ──
  if (proxyLogins) {
    const noStoreP = (fn) => (req, res) => { res.set('Cache-Control', 'no-store'); return fn(req, res); };
    const bodyP = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {});
    const proxyNames = () => ({ ok: true, logins: proxyLogins.names() });
    app.get('/api/vault/proxy-logins', noStoreP(person(proxyNames)));
    app.post('/api/vault/proxy-logins/read', noStoreP(person(proxyNames)));
    app.post('/api/vault/proxy-logins', noStoreP(person((req) => {
      const [pw] = take(req, 'proxyPassword');
      const b = bodyP(req);
      return proxyLogins.save({ proxy: b.proxy, user: b.user, password: typeof pw === 'string' ? pw : '' });
    })));
    app.delete('/api/vault/proxy-logins/:name', noStoreP(person((req) => proxyLogins.remove(String(req.params.name || '')))));
    app.post('/api/vault/proxy-logins/move', noStoreP(person(async (req) => (typeof proxyMove === 'function' ? proxyMove(String(bodyP(req).profileId || '')) : { ok: false, code: 'unavailable', error: 'the browser keeper is not running on this server' }))));
  }
  if (logins) {
    const whoL = (req) => { try { return who(req) || 'sign-in-off'; } catch { return 'sign-in-off'; } };
    const noStoreL = (fn) => (req, res) => { res.set('Cache-Control', 'no-store'); return fn(req, res); };
    const bodyL = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {});
    const loginsNow = () => { const sub = subjects(); return { ...logins.list({ subjects: sub }), subjects: sub }; };   // + «by what» per login (the fill's own rule)
    app.get('/api/vault/web-logins', noStoreL(person(loginsNow)));
    app.post('/api/vault/web-logins/read', noStoreL(person(loginsNow)));
    app.post('/api/vault/web-logins', noStoreL(person((req) => {
      const [pw] = take(req, 'loginPassword');
      const b = bodyL(req);
      return logins.addOwn({ origin: b.origin, username: b.username, password: typeof pw === 'string' ? pw : '', totpName: b.totpName || null, expect: b.expect === 'new' || b.expect === 'update' ? b.expect : null }, { who: whoL(req) });   // B-ab6c: `expect` — what the person's form means (the Add dialog: new; Change password…: update)
    })));
    app.post('/api/vault/web-logins/use-previous', noStoreL(person((req) => { const b = bodyL(req); return logins.usePrevious(String(b.name || ''), { rev: b.rev, who: whoL(req) }); })));   // B-ab6c: «Use the previous password» — the person's swap (current ⇄ previous), never a value
    app.post('/api/vault/web-logins/totp', noStoreL(person((req) => { const b = bodyL(req); return logins.bindTotp(String(b.name || ''), b.totpName == null ? null : String(b.totpName), { who: whoL(req) }); })));   // the owner 2026-11-17: a login's two-step code bound / unbound by name (the row's door) — never a code
    app.post('/api/vault/web-logins/confirm', noStoreL(person((req) => { const b = bodyL(req); return logins.confirmOwn(String(b.name || ''), { rev: b.rev, who: whoL(req) }); })));
    app.post('/api/vault/web-logins/discard', noStoreL(person((req) => { const b = bodyL(req); return logins.discardPending(String(b.name || ''), { rev: b.rev, who: whoL(req) }); })));
    app.delete('/api/vault/web-logins/:name', noStoreL(person(async (req) => whyL(await logins.drop(String(req.params.name || ''), { who: whoL(req) })))));
    app.post('/api/vault/web-logins/grants', noStoreL(person((req) => { const b = bodyL(req); return logins.grant(String(b.name || ''), String(b.scope || ''), String(b.subject || ''), { by: `user:${whoL(req).slice(0, 24)}`, ...(Array.isArray(b.except) ? { except: b.except.map(String) } : {}), base: b.base }); })));   // + «除了» for a group / Everyone; `base`: the stamp of the row its page read (row B-708a)
    app.post('/api/vault/web-logins/ungrant', noStoreL(person((req) => { const b = bodyL(req); return logins.ungrant(String(b.resource || ''), String(b.principal || ''), { by: `user:${whoL(req).slice(0, 24)}` }); })));
    // lane login-request-card — ONE LOGIN, SEVERAL SITES (the owner 2026-11-17; 主开发 20:05Z): the person adds a site to a login (exactly
    // the site, an optional name it signs in under there) and removes one where it shows; two logins that are one account merge in
    // ONE act (the secret never shown). The words before an add say the exact address, its ASCII form, a look-alike, and BY NAME
    // who may then have it filled there. A refusal keeps its own sentence in `why` (which login, which site).
    const whyL = (r) => (r && r.ok === false && r.error && !r.why ? { ...r, why: r.error } : r);
    const siteWords = (req) => { const a = askedOf(req); return whyL(logins.siteWordsFor(String(a.name || ''), String(a.site || ''), { user: String(a.user || ''), subjects: subjects() })); };
    app.get('/api/vault/web-logins/site-words', noStoreL(person(siteWords)));
    app.post('/api/vault/web-logins/site-words/read', noStoreL(person(siteWords)));   // subjects: every principal NAMED as the Vault window's chips name it (主开发 12:17Z)
    app.post('/api/vault/web-logins/sites', noStoreL(person((req) => { const b = bodyL(req); return whyL(logins.addSite(String(b.name || ''), { site: String(b.site || ''), user: String(b.user || '') }, { who: whoL(req) })); })));
    app.post('/api/vault/web-logins/sites/remove', noStoreL(person(async (req) => { const b = bodyL(req); return whyL(await logins.removeSite(String(b.name || ''), String(b.site || ''), { who: whoL(req) })); })));
    // the merge's words BEFORE the press (主开发 23:01Z, must 2): the sites that join, the two-step code dropped, the owner that loses its fill, who may then have it filled
    app.get('/api/vault/web-logins/merge-words', noStoreL(person((req) => whyL(logins.mergeWordsFor(String(req.query.keep || ''), String(req.query.other || ''))))));
    app.post('/api/vault/web-logins/merge', noStoreL(person((req) => { const b = bodyL(req); return whyL(logins.merge(String(b.keep || ''), String(b.other || ''), { who: whoL(req) })); })));
    // lane vault-agent-own: AN AGENT stores a login it holds itself (`vibespace-vault login add <origin> --user <name> --from-file |
    // --stdin [--totp <name>]`) — the password taken OFF the body (never the URL); a `web-login:` entry, provenance agent-typed,
    // owned by the storing conversation (its fill there needs no grant). The answer names the entry — never the password.
    app.post('/api/agent/vault/login', (req, res) => {
      res.set('Cache-Control', 'no-store');
      const [pw] = take(req, 'loginPassword');
      const token = agentTokenOf(req, { body: false });
      let caller = null;
      try { caller = token.startsWith('vsst_') ? callerOf(token) : null; } catch { caller = null; }
      if (!caller) return answer(res, { ok: false, code: 'unauthorized' });
      if (req.query && req.query.loginPassword !== undefined) return answer(res, { ok: false, code: 'value_in_argv' });
      const b = bodyL(req);
      const r = logins.addAgent({ origin: b.origin, username: b.username, password: typeof pw === 'string' ? pw : '', totpName: b.totpName || null }, { owner: caller.conv || caller.scope || null, actor: caller.name || null, ids: [caller.conv, caller.scope], conv: caller.conv || null });
      return r.ok ? res.json({ ok: true, name: r.name, origin: r.origin, user: r.user }) : res.status(STATUS[r.code] || 400).json({ ok: false, code: r.code, error: r.error || WORDS[r.code] || r.code });
    });
  }
  // ── agents: the state and the lock — never unlock ──
  app.get('/api/agent/vault/state', (req, res) => (agentOk(req) ? res.json(agentFacts()) : answer(res, { ok: false, code: 'unauthorized' })));
  app.post('/api/agent/vault/lock', (req, res) => {
    if (!agentOk(req)) return answer(res, { ok: false, code: 'unauthorized' });
    const r = vault.lock('agent', { ip: ipOf(req) });
    return r.ok ? res.json({ ...r, ...agentFacts() }) : answer(res, r);
  });
  // ── agents: MINT / PUT a secret in THEIR OWN namespace (design q-043 §9, lane vault-mint-put). The SCOPE is the
  //    authenticated principal's conversation / job (never the agent's to choose); the engine seals and NEVER returns a
  //    value. A bearer may only CREATE here — it can never READ one back (there is no agent reveal door; the owner reveals
  //    in the Vault window behind 「验证是你」). An agent error says only the code + its words (never the vault's facts). ──
  const agentErr = (res, r) => { const code = (r && r.code) || 'error'; res.status(STATUS[code] || 400).json({ ok: false, code, error: WORDS[code] || code }); };
  const norm = (r) => { if (!r || r.ok) return r; let code = r.code; if (typeof code === 'string') { if (code.indexOf('vault_locked') >= 0) code = 'vault_locked'; else if (code === 'bad-name') code = 'bad_name'; } return { ...r, code }; };
  /** The calling principal → { scope, owner, actor } | null. A vsst_ session: its conversation id (`scope` — the use law's conv);
   *  a live jbt_ job: `job-<id>`. lane vault-agent-own: `owner` = the conversation's DURABLE id (its CLI session id, kept across
   *  a resume — a pending fork borrows its parent's and so names none here) — the scope a NEW entry is named by; else `scope`. */
  function agentPrincipal(req) {
    const token = agentTokenOf(req, { body: false });
    if (token.startsWith('jbt_')) { const jm = getJobs && getJobs(); const j = jm && jm.ready !== false && typeof jm.jobByToken === 'function' ? jm.jobByToken(token) : null; return j ? { scope: `job-${j.id}`, owner: `job-${j.id}`, actor: require('../job-model.js').labelVia(jm)(j) || `job ${j.id}` } : null; }   // r5: the NAME through the engine's ONE accessor
    if (!token.startsWith('vsst_')) return null;
    const { addressableId } = require('../claude-lock-capture.js');
    for (const [k, s] of activeSessions) if (s && sameToken(token, s.agentToken)) return { scope: windowScope(s, String(s._webuiId || k)), owner: String(addressableId(s) || s._webuiId || k), actor: s.name || s.webuiName || String(s._webuiId || k) };
    return null;
  }
  app.post('/api/agent/vault/mint', (req, res) => {
    const p = agentPrincipal(req);
    if (!p) return agentErr(res, { code: 'unauthorized' });
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const en = V.agentEntryName(p.owner, b.name);   // lane vault-agent-own: named by the durable id
    if (!en.ok) return agentErr(res, en);
    const forWords = typeof b.for === 'string' ? b.for.replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, 200) || null : null;   // the review: no control / direction characters kept (it is shown to the owner)
    const nw = typeof b.note === 'string' && b.note.trim() ? PW.wordsOf({ note: b.note }) : { ok: true };   // lane vault-entry-description: `mint --note` (the words rule — a secret's shape, a line break refused by name)
    if (!nw.ok) return res.status(400).json({ ok: false, code: nw.code, error: nw.words });
    const r = vault.agentMint(en.name, { length: b.length, charset: b.charset, actor: p.actor, forHost: forWords, note: nw.note || null });   // forHost: the one host it goes to without asking
    if (!r.ok && r.code === 'words_later') return res.status(409).json({ ok: false, code: r.code, error: PW.WORDS.words_later });   // lane vault-entry-description r2 (MAJOR 2)
    if (!r.ok) return agentErr(res, norm(r));
    if (typeof vault.noteUse === 'function') { try { vault.noteUse(r.name, { by: 'agent', door: 'mint', conv: p.scope }, { outcome: 'ok', purpose: typeof b.for === 'string' ? b.for.slice(0, 200) : 'mint a secret it never sees', actor: p.actor }); } catch { /* the mint still answered — the use law seam (int331): mint is a USE so `uses` reads it back */ } }
    res.json({ ok: true, name: r.name, ref: r.ref, provenance: 'agent minted · never shown to the agent', for: typeof b.for === 'string' ? b.for.slice(0, 200) : null, ...(r.rotated ? { rotated: 'value rotated; its name and description kept' } : {}) });
  });
  app.post('/api/agent/vault/put', async (req, res) => {   // lane lg-vault-file cure: async — a file's put is sealed off the main loop
    try {   // round 2 (the cure's read): the handler is async now — ANY throw is answered, never an unanswered request
    const p = agentPrincipal(req);
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const value = b.value; if (b && typeof b === 'object') delete b.value;   // taken OFF the request — no later reader sees it
    const bytes = b.bytes; if (b && typeof b === 'object') delete b.bytes;   // lane lg-vault-file: a FILE's bytes (base64) — taken off the same way
    if (!p) return agentErr(res, { code: 'unauthorized' });
    if (req.query && (typeof req.query.value !== 'undefined' || typeof req.query.bytes !== 'undefined')) return agentErr(res, { code: 'value_in_argv' });   // never the URL (argv-readable)
    const en = V.agentEntryName(p.owner, b.name);   // lane vault-agent-own: named by the durable id
    if (!en.ok) return agentErr(res, en);
    const isFile = bytes !== undefined;   // lane lg-vault-file: `put <name> --file <0600 file>` — the file's bytes, its name, its size and digest
    if (isFile && value !== undefined) return agentErr(res, { code: 'value_and_file' });
    if (!isFile && (typeof value !== 'string' || value === '')) return agentErr(res, { code: 'value_required' });
    const nw = typeof b.note === 'string' && b.note.trim() ? PW.wordsOf({ note: b.note }) : { ok: true };   // lane vault-entry-description: `put --note`
    if (!nw.ok) return res.status(400).json({ ok: false, code: nw.code, error: nw.words });
    let r;
    if (isFile) {
      const got = VF.wireBytesOf(bytes, { size: b.size });
      if (!got.ok) return agentErr(res, got);
      try { r = await vault.agentFilePut(en.name, got.bytes, { filename: b.filename, actor: p.actor, note: nw.note || null, expect: { sha256: typeof b.sha256 === 'string' ? b.sha256 : null } }); }
      catch { r = { ok: false, code: 'file_not_stored' }; }   // the cure: an awaited seal that throws is ANSWERED (never an unanswered request) — round 3: with a PUT's words (was a read's «nothing was used»)
      finally { got.bytes.fill(0); }
    } else r = vault.agentPut(en.name, value, { actor: p.actor, note: nw.note || null });
    if (!r.ok && r.code === 'words_later') return res.status(409).json({ ok: false, code: r.code, error: PW.WORDS.words_later });   // lane vault-entry-description r2 (MAJOR 2)
    if (!r.ok) return agentErr(res, norm(r));
    if (typeof vault.noteUse === 'function') { try { vault.noteUse(r.name, { by: 'agent', door: 'put', conv: p.scope }, { outcome: 'ok', purpose: 'store a value it was given', actor: p.actor }); } catch { /* the put still answered — the use law seam (int331): put is a USE so `uses` reads it back */ } }
    res.json({ ok: true, name: r.name, ref: r.ref, ...(r.rotated ? { rotated: 'value rotated; its name and description kept' } : {}), provenance: 'agent stored · the agent saw the plaintext', hint: 'the transcript\'s copy is not protected — rotate this value when you can; this conversation runs with it without asking anyone (vibespace-vault run)',
      ...(r.file ? { file: r.file, use: `use it as a FILE: vibespace-vault run --file KEY=${r.ref} -- <command> … '$VAULT_FILE{KEY}' (a 0600 file named f<slot>-${VF.diskNameOf(r.file.name)}, for that run only)`, copy: VF.WORDS.file_copy, ...(r.file.encrypted ? { encrypted: VF.WORDS.encrypted_kept, decrypt: `to have it decrypted, ask the user (they type its passphrase on a card; you never see it): vibespace-vault request --decrypt ${r.ref} --purpose "<why>"` } : {})   /* decrypt: B-0830 U3b (7) */ } : {}) });   // lane lg-vault-file
    } catch { if (!res.headersSent) res.status(500).json({ ok: false, code: 'error', error: 'the vault door failed — nothing was stored' }); }
  });
  // lane vault-use-law: every answer of the link-token door (the device audit's row, below) is also a USE of that machine's
  // link token by the conversation that asked — the ONE writer's line (door link-token, conv, outcome) and, for a refusal
  // that is the asker's own (a session on no machine asking), its count; a token nobody holds names nobody
  const LINK_OUTCOMES = Object.freeze({ 200: 'ok', 404: 'no_link', 423: 'vault_locked' });   // a known session's 401 = a hub with no link road: not the asker's (uncounted `error`)
  const linkUse = ({ sid, hostKey, status }) => {
    const s = sid != null ? activeSessions.get(sid) : null;
    if (!s || typeof vault.noteUse !== 'function') return;
    try { vault.noteUse(hostKey ? linkEntryOf(hostKey) : 'host:*', { by: 'agent', door: 'link-token', conv: String(s._webuiId || sid) }, { outcome: LINK_OUTCOMES[status] || 'error', purpose: 'attach this conversation to its own machine', actor: VB.actorName(s.name || s.webuiName, 'a conversation') }); } catch { }
  };
  const deviceAuditRow = auditLink;
  auditLink = (row) => { try { deviceAuditRow(row); } finally { linkUse(row); } };
  // ── THE HUB'S SIGNATURE FOR AN ATTACH CHILD (lane lg-remote-hardening, B-7f0b — design q-042 D3 half b; 主开发's ruling
  //    2026-11-18 00:00Z, its four laws). A remote session's attach child greets the device itself; a device that pins this
  //    hub asks for the hub's signature over ITS key and fresh nonce. 1: the door signs ONE shape — it builds the message
  //    itself (src/mutual-auth.js okMessage: the label, the machine's key, the device's nonce); nothing a caller hands it is
  //    signed. 2: the asker is a conversation OF that machine — its own session token names the session, the session names
  //    the machine, and the device key it brings must be the one that machine's record pins (a job token resolves no
  //    session: refused). The private key never leaves the hub. ──
  app.post('/api/agent/vault/link-sign', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const token = agentTokenOf(req, { body: false });
    let s = null;
    if (token.startsWith('vsst_')) for (const [, x] of activeSessions) if (x && sameToken(token, x.agentToken)) { s = x; break; }
    const hostKey = s ? (s._dialDeviceId ? 'dial-' + s._dialDeviceId : s.host) : null;
    if (!s || typeof linkSignFor !== 'function') return res.status(401).json({ ok: false, code: 'unauthorized' });
    if (!s._agentdSession || !hostKey) return res.status(STATUS.no_link).json({ ok: false, code: 'no_link', error: WORDS.no_link });
    const b = req.body || {};
    try { const r = linkSignFor(hostKey, String(b.devPub || ''), String(b.nonceD || '')); return res.json({ ok: true, sigH: r.sigH }); }
    catch (e) {
      const code = (e && e.code) || 'error';
      const status = { not_this_machine: 403, bad_request: 400, vault_locked: 423, hub_identity_lost: 409 }[code] || 500;
      return res.status(status).json({ ok: false, code, error: (e && e.message) || code });
    }
  });
  // ── THE LINK TOKEN (lane vault-e2e-password-fix-r2) — THE ONE ROAD a device token reaches a session: a remote session's
  //    attach child (src/agentd/attach-cli.js) asks here at every (re)start, its own session token naming the session, and
  //    holds the answer in memory; no attach config, argv or env carries it. A local session, a job token, an unknown
  //    token ⇒ refused; LOCKED ⇒ 423 `vault_locked` (the attach says so and its wrapper retries until a person unlocks).
  //    Never logged, never cached by a proxy. ──
  app.get('/api/agent/vault/link-token', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const token = agentTokenOf(req, { body: false });
    let s = null, sid = null;
    if (token.startsWith('vsst_')) for (const [k, x] of activeSessions) if (x && sameToken(token, x.agentToken)) { s = x; sid = k; break; }
    const hostKey = s ? (s._dialDeviceId ? 'dial-' + s._dialDeviceId : s.host) : null;
    // RED-3 (int317): ONE audit row per answer (the session + host key, the status; never the token); a repeat 423 is not
    const answerLink = (status, body, { again = false } = {}) => { if (!again) { try { auditLink({ sid, hostKey, status }); } catch { } } return res.status(status).json(body); };
    if (!s || typeof linkTokenFor !== 'function') return answerLink(401, { ok: false, code: 'unauthorized' });
    if (!s._agentdSession || !hostKey) return answerLink(STATUS.no_link, { ok: false, code: 'no_link', error: WORDS.no_link });
    // verify RED-2: a 423 makes the session WAIT (its attach parks, the wrapper never gives up) — the session row says
    // 「等待保险库解锁」 (`_vaultWait`, a STATE, never an error); the first answer that is not the lock ends the wait
    const waiting = (on) => { if (!!s._vaultWait === on) return; if (on) s._vaultWait = Date.now(); else delete s._vaultWait; try { onVaultWait(s); } catch { } };
    // lane vault-locked-refusal-notice: a LOCKED refusal notes THIS conversation by name (the owner's For-you item names it)
    // lane lg-remote-hardening (D3 half b): + this hub's PUBLIC key (the attach child names it in its hello; a lost / locked
    // identity simply leaves it out — the device then says, by name, what it pins)
    let hubPub = null; try { hubPub = typeof hubPubFor === 'function' ? hubPubFor() : null; } catch { hubPub = null; }
    // row B-0577: a machine reached by SSH. This answer comes before every way in of that conversation, and only the first of them follows a press: `reach` = go to the device agent that runs
    // there and start none, for its Hub automation list does not let the hub start it by itself now
    let reach = false; try { reach = !s._dialDeviceId && typeof agentGoesFor === 'function' && agentGoesFor(hostKey, s) === false; } catch { reach = true; }
    try { const token = linkTokenFor(hostKey, { actor: s.name || s.webuiName || null }); waiting(false); return answerLink(200, { ok: true, token, ...(hubPub ? { hubPub } : {}), ...(reach && machinesUnread() ? { unread: true } : {}), ...(reach ? { reach } : {}) }); }
    catch (e) {
      const code = e && e.code === 'vault_locked' ? 'vault_locked' : e && e.code === 'link_token_unread' ? 'link_token_unread' : 'error';   // B-f276 (r4721's round): a held token answers its own wait, never a 500
      const again = code === 'vault_locked' && !!s._vaultWait;
      waiting(code === 'vault_locked');
      return answerLink(code === 'error' ? 500 : STATUS[code], { ok: false, code, error: (e && e.message) || WORDS.vault_locked }, { again });
    }
  });
  // B-ab6c must 2: ONE check at submit for every ask whose words the card belts (wordsBeltRefusal, handed as is)
  if (run) registerRunRoutes(app, { run, activeSessions, getJobs, contents, who, person, take, paste, jobAsks, wordsBelt: wordsBeltRefusal });
  if (paste) registerPasteRoutes(app, { paste, vault, jobAsks, contents, activeSessions, person, take, who, jobSecrets, loginMayUse, wordsBelt: wordsBeltRefusal });   // B-3fb5 (the read): + who — the agent entry's delete names who pressed; B-ef1b (the read): + jobSecrets — its door is the paste routes'
}

/**
 * lane vault-paste-request (the owner 2026-10-23: 「应该允许你给我弹一个保险库输入框让我直接 paste 进去」) — src/server/vault-paste-door.js
 * over PURE src/vault-paste.js. AN AGENT: POST /api/agent/vault/secret-request {words, purpose, into? | kind?, name?} with its
 * conversation's own vsst_ bearer (a job token ⇒ job_no_use, read by its prefix; none ⇒ unauthorized) files ONE For-you
 * item with a masked paste box → {requestId, target} — never a value (a `value` on the request is refused and dropped).
 * A PERSON (this page — any bearer human_only, another site cross_site): POST /api/vault/secret-requests/:id/answer {answer: store
 * | deny, value} — the value taken OFF the body at once, straight to the one writer of its place (a registry field: the
 * integration store; a free entry: the vault's `secret:<id>`); POST /api/vault/secrets {label, kind, note, value} — the
 * Vault window's 「其他密钥或密码…」 (a free entry the owner adds); DELETE /api/vault/secrets/:id — its delete door.
 */
/** The vsst_'s conversation as the paste door reads a caller — { job } for a job token (by its prefix), else null. ONE resolver
 *  (lane vault-entry-description r2, MINOR c): the paste routes AND the words route (`describe`) read it — its id is the
 *  FORK-SAFE durable one (addressableId: null for a pending fork, which the door then refuses unauthorized). */
function pasteCallerIn(activeSessions, req) {
  const { addressableId } = require('../claude-lock-capture.js');
  const token = agentTokenOf(req, { body: false });
  if (token.startsWith('jbt_')) return { job: true };
  if (!token.startsWith('vsst_')) return null;
  for (const [k, s] of activeSessions) {
    if (!s || !sameToken(token, s.agentToken)) continue;
    const cid = addressableId(s);
    return { conversationId: cid, sessionKey: cid ? `${s.backend || 'claude'}:${cid}` : null, scope: windowScope(s, String(s._webuiId || k)), name: s.name || s.webuiName || null };   // the paste door's caller
  }
  return null;
}
/** B-ab6c (主开发 r5287 must 2) — AN ASK's WORDS ARE READ BY THE SECRET BELT AT SUBMIT (the owner's rules: validated at submit; teach the
 *  recipe, not the refusal). The asks' words reach the person's card through secret-shapes' redactSecrets (the paste door's lineOf;
 *  the run door's purpose), so words it would mark read broken there («the password «redacted» wrong»). ONE check, the SAME rule, for
 *  every ask of vibespace-vault whose words the card belts: the paste request's words and purpose (every --kind: secret, login,
 *  totp, --update) and the run grant's request's purpose. A name and a note (the paste request's --name / --note, the words
 *  proposal `describe`) go through the entry's own words rule instead (src/vault-paste.js wordsOf): a secret's shape is refused there
 *  by name (name_secret / note_secret) and they are never redacted on a card. Words this rule would mark file NOTHING; the agent is
 *  answered at once with the way to say it, never its words. The doors' own belts stay (the record's write belts too). → a refusal | null */
const BELT_FIELDS = Object.freeze({ words: 'the words of your request', purpose: '--purpose' });
function wordsBeltRefusal(fields) {
  for (const [field, text] of Object.entries(fields || {})) {
    if (typeof text !== 'string') continue;
    const t = text.replace(/\s+/g, ' ').trim();   // as the doors fold it before they belt it
    if (!t) continue;
    let masked = t;
    try { masked = SS.redactSecrets(t).text; } catch { continue; }
    if (masked !== t) return { code: 'words_masked', field, words: `${BELT_FIELDS[field] || field}: the secret belt reads part of it as a value (a word right after «password» or «passphrase», a «token: …» value, or a key-shaped string), so nothing was asked. Say what happened without it, e.g. «the site refused the sign-in»` };
  }
  return null;
}
function registerPasteRoutes(app, { paste, vault = null, jobAsks = null, contents = null, activeSessions, person, take, who = () => null, jobSecrets = null, loginMayUse = null, wordsBelt = () => null }) {   // loginMayUse, wordsBelt: B-ab6c
  const pasteCallerOf = (req) => pasteCallerIn(activeSessions, req);
  const refusal = (res, r) => res.status(paste.statusOf(r.code)).json({ ok: false, code: r.code, error: r.words || paste.words(r.code), ...Object.fromEntries(['until', 'fields'].filter((k) => r[k] != null).map((k) => [k, r[k]])) });
  const bodyOf = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {});
  app.post('/api/agent/vault/secret-request', async (req, res) => { try {   // B-ab6c: async — an update ask's grant read is awaited first
    res.set('Cache-Control', 'no-store');
    const b = bodyOf(req);
    const carried = Object.prototype.hasOwnProperty.call(b, 'value') || !!(req.query && Object.prototype.hasOwnProperty.call(req.query, 'value'));
    delete b.value;   // taken OFF the request — a paste request carries no value
    const caller = pasteCallerOf(req);
    if (!caller) return refusal(res, { code: 'unauthorized' });
    if (carried) return refusal(res, { code: 'value_in_request', words: 'a paste request never carries a value — the user pastes it into the box in their tray' });
    { const wb = wordsBelt({ words: b.words, purpose: b.purpose }); if (wb) return refusal(res, wb); }   // B-ab6c must 2: the belt at submit — nothing filed
    let r;
    // B-ab6c: an UPDATE ask (`--update web-login:…`) names a login; whether THIS conversation may use it is read here, server-side
    const update = typeof b.update === 'string' && b.update.trim() ? b.update.trim() : undefined;
    let mayUse = null;
    const updateName = update ? PW.loginUpdateNameOf(update) : null;   // r5200: the login by the fill's own parse — another spelling of it is the same login
    if (updateName) { try { mayUse = typeof loginMayUse === 'function' ? (await loginMayUse(caller, updateName)) === true : false; } catch { mayUse = false; } }
    try { r = await paste.request({ caller, words: b.words, purpose: b.purpose, into: b.into, kind: b.kind, name: b.name, hosts: b.hosts, note: typeof b.note === 'string' ? b.note : undefined, update, mayUse, entry: typeof b.entry === 'string' ? b.entry : undefined }); }   // entry: B-0830 U3b (`--decrypt <ref>` — the ask is judged asynchronously: the hub's readiness)   // hosts: lane vault-use-grants (`--host`) · note: lane vault-entry-description (`--note`)
    catch (e) { return refusal(res, { code: 'unfiled' }); }
    if (!r || !r.ok) return refusal(res, r || { code: 'unfiled' });
    // B-3dc8 U3 (主开发 r6400 item 12, r6489 6): THE ONE DOOR — the paste card's own address, built from the instance's address record
    // (app.locals.cardBase, src/agent-routes.js — never this request's Host), else the relative path, said
    const card = (() => { try { const cb = req.app && req.app.locals && req.app.locals.cardBase; return r.todoId ? cardUrlOf(typeof cb === 'function' ? cb() : '', 'foryou', r.todoId) : null; } catch { return null; } })();
    return res.json({ ok: true, requestId: r.requestId, target: r.target, ...(card ? { card } : {}), ...(r.already ? { already: r.already } : { filed: CN.filedLine('secret-request', r.requestId, OF.tray()) }), tray: OF.tray() });
  } catch (e) { if (!res.headersSent) res.status(500).json({ ok: false, code: 'unfiled', error: 'the request could not be filed' }); } });
  const whoOfPaste = (req) => { try { return who(req) || 'sign-in-off'; } catch { return 'sign-in-off'; } };   // B-0830 U3b: the decrypt card's answer is the page's window's (the contents door's own key)
  app.post('/api/vault/secret-requests/:id/answer', person(async (req) => { const [value, loginPassword, totpLink, totpSeed, bytes, passphrase] = take(req, 'value', 'loginPassword', 'totpLink', 'totpSeed', 'bytes', 'passphrase'); const b = req.body || {}; const dk = { passphrase: typeof passphrase === 'string' ? passphrase : null, sig: typeof b.sig === 'string' ? b.sig : null, page: pageHeader(req), signIn: whoOfPaste(req), ip: ipOf(req) }; /* dk: B-0830 U3b — the decrypt card's answer (its passphrase taken off the body) */ const fw = bytes === undefined ? null : VF.wireBytesOf(bytes, { size: b.size }); if (fw && !fw.ok) return fw; const tw = b.totp && typeof b.totp === 'object' && !Array.isArray(b.totp) ? b.totp : {}; try { return await paste.answer(String(req.params.id), { ...dk, answer: b.answer, value, by: 'user', person: true, name: typeof b.name === 'string' ? b.name : undefined, note: typeof b.note === 'string' ? b.note : undefined, login: { username: b.username, password: loginPassword, totpName: b.totpName, allow: b.allow === true, to: answerTo(req), ...(typeof b.useLogin === 'string' && b.useLogin ? { useLogin: b.useLogin } : {}), ...(b.expect === 'new' || b.expect === 'update' ? { expect: b.expect } : {}) }, totp: { uri: totpLink, seed: totpSeed, name: tw.name, digits: tw.digits, period: tw.period, algorithm: tw.algorithm, allow: b.allow === true }, file: fw ? { bytes: fw.bytes, filename: typeof b.filename === 'string' ? b.filename : null } : null }); } finally { if (fw) fw.bytes.fill(0); } }));   // totp: lane totp-request-card — the link and the seed taken off the body (never logged, never echoed), the two-step dialog's own fields   // login: lane login-request-card — a website login's fields (the password off the body, as the add door's route takes it)   // name / note: lane vault-entry-description — the owner's words in the box win   // lane wake-approve-card r3: `person` — THE person verdict was asked (the record says «stored · 09:41»)   // file: lane lg-vault-file (B-0830 U2) — a FILE card's bytes (strict base64, decoded once), awaited, zeroed once the seal is on disk
  app.post('/api/vault/secrets', person((req) => { const [value] = take(req, 'value'); const b = req.body || {}; return paste.addEntry({ label: b.label, note: b.note, kind: b.kind, value, by: 'user' }); }));
  app.delete('/api/vault/secrets/:id', person((req) => paste.dropEntry(String(req.params.id), { by: 'user' })));
  // B-ef1b: the retired job-secrets notice's two buttons — move each value into the vault (then the file goes), or delete the file
  app.post('/api/vault/job-secrets/:answer', person((req) => (jobSecrets ? jobSecrets.answer(String(req.params.answer), { by: 'user', who: (() => { try { return who(req) || 'sign-in-off'; } catch { return 'sign-in-off'; } })(), ip: ipOf(req) }) : { ok: false, code: 'job_secrets_gone' })));
  app.delete('/api/vault/agent-secrets/:entry', person((req) => paste.dropAgentEntry(String(req.params.entry), { by: 'user', who: (() => { try { return who(req) || 'sign-in-off'; } catch { return 'sign-in-off'; } })(), ip: ipOf(req) })));   // B-3fb5: an agent's own entry's 删除 (the whole agent:<scope>/<name>, encoded)
  // lane lg-vault-file (B-0830): THE OWNER'S FILE — added in the Vault window (添加 › 文件…) as `keyfile:<10 hex>`, its bytes
  // (base64) taken off the body at once; its delete door shreds the sealed file with the entry
  app.post('/api/vault/files', person(async (req) => { const [bytes] = take(req, 'bytes'); const b = req.body || {}; const got = VF.wireBytesOf(bytes, { size: b.size }); if (!got.ok) return got; try { return await paste.addFile({ label: b.label, note: b.note, filename: b.filename, bytes: got.bytes, by: 'user' }); } finally { got.bytes.fill(0); } }));   // the cure: awaited — the bytes are zeroed once the seal is on disk
  app.delete('/api/vault/files/:id', person((req) => paste.dropFile(String(req.params.id), { by: 'user' })));
  app.post('/api/vault/files/:id/replace', person(async (req) => { const [bytes] = take(req, 'bytes'); const b = req.body || {}; const got = VF.wireBytesOf(bytes, { size: b.size }); if (!got.ok) return got; try { return await paste.replaceFile(String(req.params.id), { filename: b.filename, bytes: got.bytes, by: 'user' }); } finally { got.bytes.fill(0); } }));   // 主开发 r5048 «Replace file…»: a person's page only, the same step as Add
  // lane vault-entry-description: THE OWNER answers an agent's proposal of an entry's words (允许 / 拒绝), and the owner's own edit of them
  app.post('/api/vault/words-asks/:id/answer', person((req) => { const b = req.body || {}; return paste.answerWords(String(req.params.id), { answer: b.answer, by: 'user', person: true }); }));
  app.post('/api/vault/entry-words', person((req) => { const b = req.body || {}; return paste.ownerWords({ entry: typeof b.entry === 'string' ? b.entry : '', name: typeof b.name === 'string' ? b.name : undefined, note: typeof b.note === 'string' ? b.note : undefined, by: 'user' }); }));
  // row B-0b6d (the owner 2026-12-01, 主开发 r7237): THE TURN — the person's one press on a plain entry's row («It is a user name» /
  // «It is a secret»): the entry's box kind flips IN PLACE (its name, value, grants and every reference stay; the masks are rebuilt
  // at that record write, and its notice redraws every page); the engine writes ONE audit line — kinds, never a value
  app.post('/api/vault/entry-kind', person(async (req) => {
    const [page] = take(req, 'page');
    const b = req.body || {};
    // 验证是你 (the reader round): a turn TOWARD a user name SHOWS the value in its row and lets a conversation that may use it read it —
    // a WIDENING, so it asks THIS page's window, as the run switch's ON does; a turn back to a secret is a click
    if (b.kind === VK.USER_NAME_KIND && !(contents && contents.windowFacts(whoOfPaste(req), typeof page === 'string' ? page : pageHeader(req)).open)) return { ok: false, code: 'reveal_needs_password' };
    const r = vault && typeof vault.editEntryKind === 'function' ? vault.editEntryKind(typeof b.entry === 'string' ? b.entry : '', typeof b.kind === 'string' ? b.kind : '', { by: (() => { try { return who(req) || 'sign-in-off'; } catch { return 'sign-in-off'; } })() }) : null;
    if (r && r.ok) {
      // a user name turned BACK to a masked kind: a Background job running with it unmasked (its start's spec) is stopped now — its
      // owner told once, its approval kept: its next start masks it (a run of `vibespace-vault run` is bounded: its next run masks it)
      let stopped = 0;
      if (!r.unchanged && r.from === VK.USER_NAME_KIND && VK.maskedOf(r.to) && jobAsks && typeof jobAsks.kindMasked === 'function') {
        let label = null; try { const s = (vault.secretNames() || []).find((x) => x && x.name === b.entry); label = (s && s.label) || null; } catch { label = null; }
        try { stopped = jobAsks.kindMasked(`secrets:${b.entry}#secret`, { label }); stopped = (await stopped) || 0; } catch { stopped = 0; }   // row B-1ec1 slice B follow (主开发 r14455): the door answers after its records' wait
      }
      return stopped ? { ...r, jobsStopped: stopped } : r;
    }
    const c = String((r && r.code) || '');
    return { ok: false, code: c.includes('vault_locked') ? 'vault_locked' : c === 'bad-name' ? 'kind_not_here' : c === 'bad_kind' || c === 'entry_unknown' || c === 'vault_not_set_up' ? c : 'store_failed' };
  }));
}

/**
 * lane vault-run-door — `vibespace-vault run` (design q-043 §8 P0-f). AN AGENT: POST /api/agent/vault/run {args, cwd} with
 * its conversation's own vsst_ bearer — the door judges, may hold the call on the owner's card (≤ 60 s), spawns the child on
 * the hub and answers {exit, stdout, stderr, …} SCRUBBED (each value, in every spelling of vault-run.js's FORMS, is its placeholder); a job token ⇒
 * 403 job_no_use; no bearer (a cookie) ⇒ 401. GET /api/agent/vault/runnable → {entries: [{ref, store, label, kind, field}]}.
 * A PERSON (this page — any bearer human_only): POST /api/vault/runnable {id, on, page} (ON needs this page's 验证是你 window) ·
 * POST /api/vault/run/asks/:askId {answer: once | always | window | deny, ttl, page} («always» and r7's «window» — «Allow for
 * 1 hour» — need the window too).
 * lane vault-manual-and-lock (design q-043 D4): POST /api/agent/vault/request {entry, purpose} — a conversation's own bearer
 * asks the owner for an entry with its purpose (ONE For-you ask; a second for the same entry while one is open ⇒
 * request_pending) · GET /api/agent/vault/uses → {grants, requests, uses} — THIS conversation's grants, open requests and
 * own use lines (references, purposes, times, outcomes, receipts — never a value) · a PERSON answers a request: POST
 * /api/vault/request/asks/:askId {answer: once | 8h | deny, page} → the grant row the run door honours (memory only; a lock
 * ends it) — once / 8h need this page's 验证是你 window like the switch (a grant opens an entry), deny is a click.
 * lane vault-use-grants: A PERSON edits who may use an entry with NO card — POST /api/vault/use-grants {id, to, except, page}
 * (the whole vault-use row: each `to` member its `hosts` and optional `until`; a widening needs this page's 验证是你 window,
 * reveal_needs_password otherwise; B-f212's remainder: `rev` — the stamp of the row the page read; a Save over one the row no
 * longer has is refused 409 row_changed with the row that holds (`use`, its stamp in it), nothing written; a body with no `rev`
 * may take away, and is refused where it would give (row B-708a); r9: through the door's saveRow — a LIVE 1-hour window the Save leaves out tells its press's
 * record; r10: `removeExcept` names each exception the Save takes away — one left out unnamed is refused except_unnamed) · POST /api/vault/use-grants/revoke {id, principal, scope?} (one member out — a click; r8:
 * `scope: 'window'` takes back only its 1-hour window, and the press's record is told — the door's takeBack) · R4: POST
 * /api/vault/use-policy {id, text, page} (the entry's policy for the decision-API judge; a non-empty one needs the window) ·
 * POST /api/vault/use-policy/revoke {id} (the judge's approvals of this entry ask again next time — a click).
 * THE THREE HOLES this door does NOT close (design §8.6 — said here, in the door's own header and on the manual): ① the child
 * runs under the agent's uid — /proc/<child>/environ and the 0600 file are readable to it while the child lives (hygiene and
 * audit, not isolation; q-040 closes it); ② a tool can send the value elsewhere — the card shows the hosts and the whole
 * command, the egress fence is P1; ③ THE SCRUBBER IS A SIEVE — it reads stdout and stderr only: a value WRITTEN TO A FILE
 * and then `cat`-ed by the agent's own shell never meets it (write-then-cat is accepted and audited, not closed).
 */
function registerRunRoutes(app, { run, activeSessions, getJobs, contents, who, person, take, paste = null, jobAsks = null, wordsBelt = () => null }) {   // wordsBelt: B-ab6c
  const DOOR = require('../server/vault-run-door.js');
  const tokenOf = (req) => agentTokenOf(req, { body: false });   // lane vault-manual-and-lock seam (int331): renamed from bearerOf so test-record-clear-census keeps use-law's bearerOf (the person doors' jobs-stash reads)
  /** The vsst_'s conversation, as the door reads a caller — or { job } / null. */
  function runCallerOf(req) {
    const token = tokenOf(req);
    if (token.startsWith('jbt_')) { const jm = getJobs && getJobs(); const j = jm && jm.ready !== false && typeof jm.jobByToken === 'function' ? jm.jobByToken(token) : null; return j ? { job: true, name: require('../job-model.js').labelVia(jm)(j) || null } : null; }   // r5: the NAME through the engine's ONE accessor
    if (!token.startsWith('vsst_')) return null;
    for (const [k, s] of activeSessions) {
      if (!s || !sameToken(token, s.agentToken)) continue;
      const cid = s.backendSessionId || s.claudeSessionId || null;
      return { conversationId: cid, sessionKey: cid ? `${s.backend || 'claude'}:${cid}` : null, name: s.name || s.webuiName || null, cwd: typeof s.cwd === 'string' ? s.cwd : null, checkout: require('../browser-verbs.js').recordedCheckout(s),   // row B-e134: the checkout its program works in
        remote: require('../session-schema.js').onAnotherMachine(s), live: !s.isTmuxView,   // r14130: the tree's one reading of «another machine»
        scope: windowScope(s, String(s._webuiId || k)),   // lane vault-manual-and-lock: THIS conversation as the use law and a mint spell it (its vault-use `conv`, an agent entry's scope)
        conv: require('../claude-lock-capture.js').addressableId(s) };   // lane vault-agent-own: its DURABLE id, fork-safe (a pending fork's is null) — what a new agent entry is named by
    }
    return null;
  }
  const refusal = (res, r) => res.status(DOOR.statusOf(r.code)).json({ ok: false, code: r.code, error: r.words || r.code, ...Object.fromEntries(['ref', 'door', 'tool', 'template', 'name', 'flag', 'why', 'killed', 'ran', 'receipt'].filter((k) => r[k] != null).map((k) => [k, r[k]])) });   // r2161 (c)(d): a refusal of a child that RAN says so (`ran`) and carries its receipt
  app.post('/api/agent/vault/run', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const caller = runCallerOf(req);
    if (!caller) return refusal(res, { code: 'unauthorized', words: DOOR.MORE_WORDS.unauthorized });
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const args = Array.isArray(b.args) && b.args.length <= 512 && b.args.every((x) => typeof x === 'string') ? b.args : null;
    if (!args) return refusal(res, { code: 'bad_flag', words: require('../vault-run.js').WORDS.bad_flag });
    // the CLI's call gave up (its own timeout, Ctrl-C, the conversation stopped): a card waiting settles, a child running stops
    const ac = new AbortController();
    res.on('close', () => { if (!res.writableEnded) ac.abort(); });
    let r;
    try { r = await run.run({ caller, args, cwd: typeof b.cwd === 'string' ? b.cwd : null, signal: ac.signal }); }
    catch (e) { return refusal(res, { code: 'failed', words: DOOR.MORE_WORDS.failed }); }
    if (!r || !r.ok) return refusal(res, r || { code: 'failed' });
    return res.json(r);
  });
  app.get('/api/agent/vault/runnable', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const caller = runCallerOf(req);
    if (!caller || caller.job) return refusal(res, caller ? { code: 'job_no_use', words: require('../vault-run.js').WORDS.job_no_use } : { code: 'unauthorized', words: DOOR.MORE_WORDS.unauthorized });
    const r = run.runnableFor(caller);
    return r.ok ? res.json(r) : refusal(res, r);
  });
  // lane vault-entry-description: an agent PROPOSES an entry's new name / description (`vibespace-vault describe`) — an entry of
  // its OWN list (the run door's runnableFor: what it may reference); nothing is written, ONE card waits for the owner
  app.post('/api/agent/vault/words', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const caller = runCallerOf(req);
    if (!caller) return refusal(res, { code: 'unauthorized', words: DOOR.MORE_WORDS.unauthorized });
    if (!paste) return refusal(res, { code: 'failed', words: DOOR.MORE_WORDS.failed });
    const b = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const pr = require('../vault-run.js').parseRef(typeof b.entry === 'string' ? b.entry.trim() : '');
    const list = caller.job ? null : run.runnableFor(caller);
    const agents = !!(pr && require('../vault-run.js').agentScopeOf(pr));   // B-bc3b (the read): a conversation the owner SHARED an agent's entry with uses it — it never proposes its words (only its own conversation does: the list says which are, row B-c902)
    const seen = !!(pr && list && list.ok && Array.isArray(list.entries) && list.entries.some((e) => e && e.ref === pr.ref && (!agents || e.by === 'own')));
    const pc = pasteCallerIn(activeSessions, req) || {};   // r2 (MINOR c): the paste door's ONE resolver — a pending fork has no id of its own and is refused, never filed under its parent
    const r = paste.propose({ caller: { job: !!pc.job, conversationId: pc.conversationId || null, sessionKey: pc.sessionKey || null, scope: pc.scope, name: pc.name }, entry: pr && pr.store === 'secrets' ? pr.entry : null, ref: pr ? pr.ref : '', seen, why: agents && !seen && !caller.job ? run.whyNotOwn(caller, pr.ref) : null, name: typeof b.name === 'string' ? b.name : undefined, note: typeof b.note === 'string' ? b.note : undefined });
    if (!r || !r.ok) return res.status(paste.statusOf((r && r.code) || 'unfiled')).json({ ok: false, code: (r && r.code) || 'unfiled', error: (r && r.words) || paste.words((r && r.code) || 'unfiled'), ...(r && r.until ? { until: r.until } : {}) });
    return res.json({ ok: true, proposalId: r.proposalId, ref: pr.ref, ...(r.already ? { already: r.already } : { to: r.to, filed: CN.filedLine('vault-words-ask', r.todoId, OF.tray()) }), tray: OF.tray() });
  });
  // lane vault-manual-and-lock: an agent ASKS for an entry with its purpose (one For-you ask — nothing waits on it), and reads
  // its own grants, open requests and use lines back
  app.post('/api/agent/vault/request', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const caller = runCallerOf(req);
    if (!caller) return refusal(res, { code: 'unauthorized', words: DOOR.MORE_WORDS.unauthorized });
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    { const wb = wordsBelt({ purpose: b.purpose }); if (wb) return refusal(res, wb); }   // B-ab6c must 2: the belt at submit — nothing filed
    let r;
    try { r = await run.request({ caller, entry: typeof b.entry === 'string' ? b.entry : '', purpose: typeof b.purpose === 'string' ? b.purpose : '', standing: b.standing === true, hosts: Array.isArray(b.hosts) ? b.hosts : null, command: typeof b.command === 'string' ? b.command : null, tool: typeof b.tool === 'string' ? b.tool : null, cwd: typeof b.cwd === 'string' ? b.cwd : null }); }   // lane vault-standing-request: --standing [--host … [--tool …]] [--command …] (+ the CLI's folder, where a relative script is read)
    catch (e) { return refusal(res, { code: 'failed', words: DOOR.MORE_WORDS.failed }); }
    return r && r.ok ? res.json({ ...r, ...(r.todoId ? { filed: CN.filedLine('vault-grant-ask', r.todoId, OF.tray()) } : {}) }) : refusal(res, r || { code: 'failed' });
  });
  app.get('/api/agent/vault/uses', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const caller = runCallerOf(req);
    if (!caller) return refusal(res, { code: 'unauthorized', words: DOOR.MORE_WORDS.unauthorized });
    const r = run.usesFor(caller);
    if (r && r.ok && paste && typeof paste.openFor === 'function') { try { r.pastes = paste.openFor(caller.scope, caller.conv); } catch { r.pastes = []; } }   // lane vault-paste-request: its paste boxes still waiting (words, places — never a value)
    return r && r.ok ? res.json(r) : refusal(res, r || { code: 'failed' });
  });
  // ── people: the switch and the card's answer — ON / «always» need THIS page's 验证是你 window (the page secret, the body or X-Vault-Page) ──
  const whoOf = (req) => { try { return who(req) || 'sign-in-off'; } catch { return 'sign-in-off'; } };
  const reauthedOf = (req, page) => !!(contents && contents.windowFacts(whoOf(req), typeof page === 'string' ? page : pageHeader(req)).open);
  app.post('/api/vault/runnable', person((req) => { const [page] = take(req, 'page'); const b = req.body || {}; return run.setRunnable({ id: b.id, on: b.on === true, reauthed: b.on === true && reauthedOf(req, page), by: 'user' }); }));
  // lane vault-standing-request r7: «Allow for 1 hour» (`window`) writes a standing grant, so it asks 验证是你 as «Always» does
  app.post('/api/vault/run/asks/:askId', person((req) => { const [page] = take(req, 'page'); const b = req.body || {}; if (b.answer === 'once' && whoOf(req) === 'sign-in-off' && !reauthedOf(req, page)) return { ok: false, code: 'reveal_needs_password' }; return run.answer(String(req.params.askId), { to: answerTo(req), answer: b.answer, ttl: b.ttl || undefined, reauthed: (b.answer === 'always' || b.answer === 'window') && reauthedOf(req, page), by: 'user', person: true }); }));   // r3: «allowed by you · 09:41»
  // lane vault-use-grants: «谁可以用…» — the entry's vault-use row (给谁 / 除了, each member its hosts and its end): a save that WIDENS
  // (a new member, a new host, a later end, an exception taken away) needs THIS page's 验证是你 window; a narrowing and ✕ are clicks
  app.post('/api/vault/use-grants', person((req) => { const [page] = take(req, 'page'); const b = req.body || {}; const ug = run.useGrants; if (!ug) return { ok: false, code: 'no_use_grants' }; const row = { to: Array.isArray(b.to) ? b.to : [], except: Array.isArray(b.except) ? b.except : [], removeExcept: Array.isArray(b.removeExcept) ? b.removeExcept : [], rev: b.rev ?? null }, o = { by: 'user', reauthed: reauthedOf(req, page) }; return typeof run.saveRow === 'function' ? run.saveRow(String(b.id || ''), row, o) : ug.setRow(String(b.id || ''), row, o); }));   // r9 (MINOR D): through the door — a live 1-hour window the Save takes away tells its record
  // lane vault-use-grants (R4): the entry's POLICY for the decision-API judge (default off) — setting one needs 验证是你 (it lets
  // the judge approve uses); clearing it and 「Revoke」 (the judge's approvals ask again next time) are clicks
  app.post('/api/vault/use-policy', person((req) => { const [page] = take(req, 'page'); const b = req.body || {}; return run.setPolicy({ id: String(b.id || ''), text: typeof b.text === 'string' ? b.text : '', reauthed: reauthedOf(req, page), by: 'user' }); }));
  app.post('/api/vault/use-policy/revoke', person((req) => { const b = req.body || {}; return run.revokeApprovals({ id: String(b.id || ''), by: 'user' }); }));
  app.post('/api/vault/use-grants/revoke', person((req) => { const b = req.body || {}; const ug = run.useGrants; if (!ug) return { ok: false, code: 'no_use_grants' }; return typeof run.takeBack === 'function' ? run.takeBack({ id: String(b.id || ''), principal: String(b.principal || ''), scope: b.scope === 'window' ? 'window' : null, by: 'user' }) : ug.revoke(String(b.id || ''), String(b.principal || ''), { by: 'user' }); }));   // r8: through the door — a 1-hour window taken back tells its record; `scope: 'window'` = the window's own ✕
  // lane vault-use-grants round 6 (MAJOR item 4): un-pause ONE member the owner's OFF paused — a widening, so it needs this page's 验证是你 window.
  app.post('/api/vault/use-grants/resume', person((req) => { const [page] = take(req, 'page'); const b = req.body || {}; return run.resumeGrant({ id: String(b.id || ''), principal: String(b.principal || ''), reauthed: reauthedOf(req, page), by: 'user' }); }));
  app.post('/api/vault/request/asks/:askId', person((req) => { const [page] = take(req, 'page'); const b = req.body || {}; return run.answerRequest(String(req.params.askId), { to: answerTo(req), answer: b.answer, reauthed: b.answer !== 'deny' && reauthedOf(req, page), by: 'user', person: true }); }));   // r4: `person` — the record says «allowed by you for 8 h · HH:MM»   // lane vault-manual-and-lock: once | 8h need this page's 验证是你 (a grant opens the entry as the switch does); deny is a click
  // lane vault-job-approval (L1b — design D1): THE person's answer to a Background job's approval card (src/server/vault-job-door.js
  // answer) — 允许 needs THIS page's 验证是你 (it lets a program hold the value for as long as it runs), 拒绝 is a click
  // stage L3's F1 (主开发 r2528): ONE card a job — the press carries the card's revision it drew (`rev`); an earlier one is refused
  if (jobAsks) app.post('/api/vault/job/asks/:askId', person((req) => { const [page] = take(req, 'page'); const b = req.body || {}; return jobAsks.answer(String(req.params.askId), { answer: b.answer, reauthed: b.answer === 'allow' && reauthedOf(req, page), by: 'user', person: true, rev: Number(b.rev) || null }); }));
  // lane vault-job-approval (decision ④ — REVOKE = STOP): the ✕ on a job's use of an entry (the Vault row's job chip, the job card) —
  // a person's click (narrowing needs no second password); the job leaves the entry's row and is stopped at once, its owner told once
  // …and the JOB CARD's ✕ (stage L3's F1, 主开发 r2528 (d)): `all` — every approval of the job taken back, one stop
  if (jobAsks) app.post('/api/vault/job/revoke', person((req) => { const b = req.body || {}; return b.all === true && typeof jobAsks.revokeAll === 'function' ? jobAsks.revokeAll(String(b.job || ''), { by: 'user' }) : jobAsks.revoke(String(b.entry || ''), String(b.job || ''), { by: 'user' }); }));
}

/** A page's reveal secret off a GET (X-Vault-Page) — the POST doors take it off the body. */
const pageHeader = (req) => { const h = req && req.headers ? req.headers['x-vault-page'] : null; return typeof h === 'string' ? h : null; };

/**
 * THE GATE the other credential doors ask (lane vault-contents-window r2 — the roads the verify found behind the cookie
 * alone: GET /api/accounts/:id/key, GET /api/mounts/:id/config, POST /api/config/export {includeSensitive}). The wiring
 * puts it on `app.locals.vaultGate` (those routes are registered before the vault). Every verb asks personVerdict first
 * (an agent token ⇒ human_only, another site ⇒ cross_site); the window is THIS page's (X-Vault-Page).
 */
function vaultGate({ vault, contents, who = () => null }) {
  const whoOf = (req) => { try { return who(req) || 'sign-in-off'; } catch { return 'sign-in-off'; } };
  return {
    state: () => vault.state(),
    /** ONE value through the window's own door (one value, paced, audited). */
    reveal(req, id) { const v = personVerdict(req); return v.ok ? contents.reveal(whoOf(req), pageHeader(req), id, { ip: ipOf(req) }) : v; },
    /** ONE record a store hands whole (the mount edit dialog) through the same door. */
    revealRecord(req, store, entry) { const v = personVerdict(req); return v.ok ? contents.revealRecord(whoOf(req), pageHeader(req), store, entry, { ip: ipOf(req) }) : v; },
    /** The second password AT THE CALL (the sensitive export): the engine's confirm — the unlock's pace, nothing unlocked. */
    async confirm(req, password, event) {
      const v = personVerdict(req);
      if (!v.ok) return v;
      const r = await vault.confirm(password, { ip: ipOf(req), who: whoOf(req) });
      if (r && r.ok) vault.audit(event || 'vault-confirmed', { who: whoOf(req), ip: ipOf(req), by: 'human' });
      return r || { ok: false, code: 'error' };
    },
    statusOf: (code) => STATUS[code] || 400,
    refusalOf: (code) => WORDS[code] || String(code || 'error'),
  };
}

/** A machine's link-token entry name (src/server/host-tokens.js `entryOf`) — read at the call (the routes load first). */
const linkEntryOf = (hostKey) => require('../server/host-tokens.js').entryOf(hostKey);

module.exports = { registerVaultRoutes, personVerdict, lookVerdict, askedOf, isAnyBearer, pressOfReq, vaultGate, STATUS, WORDS, VAULT_SLOW_MS, slowLineOf };
