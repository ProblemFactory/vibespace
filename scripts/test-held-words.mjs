#!/usr/bin/env node
// test-held-words — THE FAMILY's HELD CODES ON THE PAGE, a census (B-f276 family, 主开发 r3032 unit A, lane bl-phone-ui).
// A store whose file could not be read is HELD (src/store-read-hold.js and the older holds): its route answers the store's code with
// 503 and the HUB's own sentence — English, the file's name, the read's error code. The page says it in its OWN words, from ONE table
// in its refusal pass (src/lib/utils.js HELD_WORDS, beside heldWordsOf; the older holds keep their own branches there), and a list
// hold the census classed with no row takes ONE generic sentence (HELD_GENERIC; HELD_CODE_RE is the pattern codes are FOUND by). This suite:
//   ①b THE ENDING (主开发 r3123, a must of this unit): every code of the tree whose name ends in unread / unreadable, WHATEVER its
//     status, has a class — a LIST HOLD the step words (a row, an older branch, or HELD_GENERIC: the generic sentence) or one it must
//     LEFT_ALONE (a hold worded by its own door, or no list hold at all: a vault's key, a proxy login, a browser's tabs, a state word); a code
//     of that ending with no class is red by name. The step words ONLY the classed list holds: a new code keeps its own words until judged.
//   ① THE CENSUS — every code a route of the tree answers with 503 (read from the source: `status(503).json({… code: '…'`, an error
//     carrying `status: 503` and its `code`, every caller of the store-read hold's create({ code })) is CLASSIFIED: a row of the table,
//     an older hold's own branch, the generic one by the pattern, a list hold its OWN door words (OWN_DOOR below), or NOT A HOLD with its
//     why (NOT_HELD below). A new code with none is RED by name; a NOT_HELD or OWN_DOOR row naming no live code is DEAD (red); a not-held code that matches the pattern is red (it would be worded
//     as a held list).
//   ② THE WORDS — every row's sentence, the generic one and the phone Files card's have their zh and ja rows; none names a file.
//   ③ THE PASS, DRIVEN — the page's refusal words compiled from utils.js's own source (hostsHeldWords … refusalWords, `t` stood in):
//     a held answer of the family is worded by its code, the hub's sentence kept as `said`; an unknown held code takes the generic
//     sentence; another refusal and an answer that is no refusal pass as they came; heldWordsOf agrees; the codes moved under the table
//     (providers, pages, statuses) answer their units' own sentence functions (r3284).
//   ④ THE PHONE — the Files card (src/lib/phone-files.js) keeps the list's `unread` and says the held list in one sentence.
//   CONTROLS (each RED by name, over a copy in memory): a planted 503 code; a planted hold with a code of its own; the pattern cut; a
//   table row cut; a moved row re-pointed; the pass's fallback cut; the card's sentence cut.
// FAST, PURE: source text only — nothing runs, nothing is fetched.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dictEntries } from './i18n-extract.mjs';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker({ whole: true });   // r3928: a failing line's list printed whole, one item a line
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ── the tree's server sources (src/ outside the page's src/lib, and server.js) ──
function serverFiles() {
  const out = ['server.js'];
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.posix.join(dir, e.name);
      if (e.isDirectory()) { if (rel !== 'src/lib' && e.name !== 'node_modules') walk(rel); continue; }
      if (/\.(?:c?js|mjs)$/.test(e.name)) out.push(rel);
    }
  };
  walk('src');
  return out;
}
const SOURCES = new Map(serverFiles().map((f) => [f, read(f)]));

/** every code a source answers with 503, and every code a store-read hold is created with → Map(code → [file, …]) */
function heldCodesOf(sources) {
  const at = new Map();
  const add = (code, f) => { if (!at.has(code)) at.set(code, new Set()); at.get(code).add(f); };
  for (const [f, src] of sources) {
    // the answer's own object (a template's ${…} may sit before its code; never past its closing brace into the next answer)
    for (const m of src.matchAll(/status\(503\)\.json\(\{(?:\$\{[^}]*\}|[^}])*?\bcode: '([A-Za-z0-9_-]+)'/g)) add(m[1], f);
    for (const m of src.matchAll(/\bstatus: 503\b[^;\n]{0,240}?\bcode: '([A-Za-z0-9_-]+)'/g)) add(m[1], f);
    for (const m of src.matchAll(/\bcode: '([A-Za-z0-9_-]+)'[^;\n]{0,60}?\bstatus: 503\b/g)) add(m[1], f);
    if (/require\(['"][./]*store-read-hold\.js['"]\)/.test(src)) for (const m of src.matchAll(/\.create\(\{[\s\S]{0,900}?\bcode: '([A-Za-z0-9_-]+)'/g)) add(m[1], f);
  }
  return at;
}

// ── the page's table, read from src/lib/utils.js ──
const UTILS = read('src/lib/utils.js');
function tableOf(src) {
  const i = src.indexOf('const HELD_WORDS = Object.freeze({'), j = i < 0 ? -1 : src.indexOf('\n});', i);
  const rows = i < 0 || j < 0 ? [] : [...src.slice(i, j).matchAll(/^ {2}'?([A-Za-z0-9_-]+)'?: \(\) =>/gm)].map((m) => m[1]);
  const re = /\nconst HELD_CODE_RE = \/(.+)\/([a-z]*);/.exec(src);
  // the older holds' own branches (heldWordsOf and refusalWords word these codes before the table is asked)
  const older = new Set([...src.matchAll(/d && d\.code === '([A-Za-z0-9_-]+)' \?/g), ...src.matchAll(/body\.code === '([A-Za-z0-9_-]+)'\) return \{ \.\.\.body, said: body\.error/g)].map((m) => m[1]));
  const g = /\nconst HELD_GENERIC = new Set\(\[([^\]]*)\]\);/.exec(src);
  const generic = new Set(g ? [...g[1].matchAll(/'([A-Za-z0-9_-]+)'/g)].map((m) => m[1]) : []);
  return { rows, pattern: re ? new RegExp(re[1], re[2]) : null, older, generic };
}

// NOT A HOLD: a 503 of the tree that is no store held unread — each with its why (a held list's words would be untrue there)
const NOT_HELD = {
  ENOTCONN: 'row B-e5ba (lane hub-loop-stalls, 主开发 r19080): a call that waited in front of a drive (src/server/drive-gate.js) and whose drive was taken off meanwhile — not a list VibeSpace keeps: it is the disk\'s own code for a drive that is gone, and whoever asked words it as any other fault of a disk',
  machine_looks_unread: 'row B-6631: what the paired machines said last (src/server/machine-looks.js) could not be read at a start. No route asks that list for itself, so no answer carries the code: a machine is asked as ever, and one that is silent is drawn without its last look',
  cleared_lines_unread: 'row B-8656 (lane lg-providers): which conversation a cleared chat came from (src/server/cleared-line.js) could not be read at a start. No route asks that list, so no answer carries the code: a chat is cleared as ever, its line stands in memory till the file reads, and the one sentence is the journal\'s',
  'accounts-wait': 'row B-04b2 (lane hub-loop-stalls, 主开发 r18354): the disk did not say within 30 s which account a program would run on (src/server/cli-usage-door.js) — not a list VibeSpace keeps: nothing was started, and the read is refused in its own sentence',
  upload_dest_unread: 'B-e0c3 (lane bl-scratch, 主开发 r8402 (2)): an upload\'s start could not read the folder it would place in (an errno of the file call) — not a list VibeSpace keeps: the start is refused in its own coded sentence (the folder and the errno\'s code), nothing sent',
  peer_links_off: 'row B-98ea lane B: the asking side not wired on this hub (src/routes/browser.js peer-run) — not a list VibeSpace keeps; its own sentence',
  'tools-landing': 'B-574d (lane lg-store-writes, 主开发 r11073 law 1): the agent tools are still being written to disk at the wait\'s bound (src/server/exit-routes.js, the tools install on a paired machine) — not a list VibeSpace keeps: nothing is sent, and the page words it by its code in its own sentence (src/lib/manage-agents.js, zh / ja)',
  'tools-held': 'B-574d (lane lg-store-writes, 主开发 r11208 S3): the agent tools\' landing held for good — the data folder\'s disk does not answer (src/server/exit-routes.js, the tools install on a paired machine) — not a list VibeSpace keeps: nothing is sent, and the page words it by its code with what to do (src/lib/manage-agents.js, zh / ja)',
  store_unwired: 'B-4373 unit B: the pool marks\' store is not wired on this hub (src/server/pool-marks.js shared() null — a partial world) — not a list held by a failed read: the mark\'s route refuses in its own sentence, nothing changed',
  'stamp-unread': 'lane bl-accounts (主开发 r7628, the Antigravity read after a turn): the count of an account\'s reads could not be read — only an AUTOMATIC caller of the usage door meets it (the after-turn read, the wall\'s read), said once in the journal; a person\'s Re-check still reads and writes the count again — no person\'s route answers it',
  'device-unreachable': 'E1 (主开发 r7081 (b)): a paired machine that did not answer a read of a conversation\'s history (the probe, an older page, a search, the turn map) — not a list VibeSpace keeps: the page words it by its code in its own sentence (src/lib/history-causes.js, zh + ja)',
  'device-not-looked': 'row B-0577 (主开发 r17331): nobody looked at a paired machine, for its Hub automation list held the look back that the page made by itself — not a list VibeSpace keeps: the page words it by its code in its own sentence, and a press asks as the person (src/lib/history-causes.js, zh + ja)',
  'device-agent-old': 'B-1309 step A (主开发 r16778 (5)): a paired machine that answers, whose agent is too old to give a conversation\'s older lines — not a list VibeSpace keeps: the page words it by its code in its own sentence with what to do (src/lib/history-causes.js, zh + ja)',
  'copy-moved': 'B-1309 step A3 (主开发 r17253): a running conversation of a paired machine whose list this hub keeps while other files of it have landed: the lines before that list are of those files — not a list VibeSpace keeps: the page words it by its code in its own sentence (src/lib/history-causes.js, zh + ja)',
  'copy-unwritten': 'E1 (主开发 r8097 (2), lane lg-rewind): the hub could not write its own copy of a paired machine\'s conversation (ENOSPC, EACCES on its write) — the hub\'s disk, not a list VibeSpace keeps: the page words it by its code in its own sentence (src/lib/history-causes.js, zh + ja)',
  'transcript-unreadable': 'E1 (主开发 r8097 (2), lane lg-rewind): a paired machine\'s copy that could not be taken whole (past the fetch cap) — a conversation\'s saved history that could not be read, no list VibeSpace keeps: the page words it by its code in its own sentence (src/lib/history-causes.js, zh + ja)',
  'mark-unreadable': 'B-54e3 (lane hub-loop-stalls, 主开发 r16209 B): a person\'s mark-read whose conversation\'s log could not be read off the loop (an error, or no answer within its bound) — not a list VibeSpace keeps: nothing is marked and the window words it by its code in its own sentence (src/lib/channel-words.js, zh / ja)',
  api_body_unread: 'r5729 (lane hub-loop-stalls): a raw-API proposal\'s body file whose read failed for a moment (EIO, EMFILE, a slow mount) — not a list VibeSpace keeps: the press is refused in its own sentence and the card stays pending',
  TASK_GROUP_READING: 'r14859 unit two (lane hub-loop-stalls, 主开发 r14862, r14888): whether an agent\'s conversation is in a Task Group is not decided yet — a relative folder row whose candidates hold its folder is still being read on a storage mount; the task groups\' store is read, not held: the agent door refuses in its own sentence naming the reading group (src/agent-routes.js membershipReadingWords), a wait — try again',
  exit_answer_unreadable: 'a browser\'s exit check whose answer could not be read (src/server/browser-keeper.js, the profile\'s own proxy road) — not a list VibeSpace keeps; it is caught since that file holds the takeover requests through the store-read hold (r3261\'s second unit: the hold-create scan reads a nearby `.create({ allow … })` with this code) — its own sentence',
  unavailable: 'a door whose engine is not on this server (a feature off / not wired) — its own sentence',
  scrub_refused: 'row B-360d (lane mask-value-shape, 主开发 r4523): a browser command\'s output the hub\'s scrub worker could not answer (lost, silent past its bound, past its ceiling or its work bound) — refused whole, never a held list; the CLI words it itself (data/bin/vibespace-browser: what happened, run it again, read less at once)',
  'not-durable': 'a person\'s act kept in memory, not on disk yet — channel-words / ws words «not on disk yet» (written later)',
  'todos-not-on-disk': 'B-0248 (lane bl-loop-b): a For-you act made, its write not on disk yet (the store writer still to land it) — the For-you handlers word it (src/lib/user-todos-actions.js, -panel.js), en / zh / ja',
  exit_record_unread: 'B-f276 slice jobs-side-files (lane bl-proposals s1126): a gone wrapper\'s exit record held — its run waits to be judged; no route answers it (its row and the journal say it; the family\'s notice names it by its plain name)',
  stamp_record_unread: 'B-f276, the stamp unit (lane bl-proposals, 主开发 r5015): a run\'s process record held at the boot — its run waits to be judged; no route answers it (its row and the journal say it; a start, a fire and a removal refuse in their own words, with the way out)',
  not_durable: 'the same as not-durable (the exit routes\' spelling)',
  no_engine: 'a browser engine plugin not installed',
  'no-engine': 'a browser engine plugin not installed (the other spelling)',
  not_running: 'a service / daemon not running — its start is the act',
  no_audit: 'the audit log engine absent',
  host_unavailable: 'a paired machine not answering — the machine\'s own state, not a list of VibeSpace\'s',
  transcript_reader_restarting: 'the transcript reader restarting — a moment\'s wait',
  'path-hung': 'the transcript pool remembers a conversation\'s file hung on its storage (row B-422c\'s probe, src/adapters/codex.js) — the person\'s storage, not a VibeSpace list; said as the reader\'s storage refusal (src/lib/reader-words.js)',
  storage_parked: 'a mount\'s network storage parked (the person\'s own storage, not a VibeSpace list) — mount-door\'s parked sentence',
  'storage-blocked': 'a mount root not answering (mount-door) — the person\'s storage, not a VibeSpace list',
  'still-reading': 'a summary still being read past its bound — a wait',
  pin_not_saved: 'a pin whose save the storage refused — its own words',
  passkeys_not_saved: 'B-574d (lane nl-journals, 主开发 r5834 — the sign-in stores): a person\'s passkey choice (the agents\' switch, a policy, a removal) whose save the storage refused (a write, a sync) — not a held list: refused in its own words, the memory put back; the panel\'s toast words it (src/lib/browser-passkeys-view.js, en / zh / ja)',
  unpack_busy: 'B-574d (lane bl-accounts, 主开发 r15547): a compressed conversation still being unpacked when its waiter\'s own bound ended (src/zst-plain.js) — a wait, not a list VibeSpace keeps: the page words it as the reader being busy (src/lib/reader-words.js), the next ask meets the copy',
  'no-worker': 'B-574d (lane bl-accounts): the hub\'s belt — a compressed record is never unpacked on its own thread (src/transcript-worker.js); no road of the hub meets it, for its reader sends the work to the worker; the page would word it as the reader restarting',
  parse_busy: 'the parser pool busy — a wait',
  offline: 'a machine or desktop offline',
  no_window_engine: 'no window engine on this machine',
  no_asks: 'the ask channel absent',
  'job-token': 'a job token not minted (the vault) — its own words',
  'grant-unavailable': 'the grants engine absent',
  finding: 'an attachment being found — a wait',
  engine_unwired: 'an engine not wired at this start',
  'count-failed': 'a usage count that failed — a retry',
  LOADING: 'the usage history still loading at the start — a wait',
  settings_not_written: 'B-574d (lane lg-store-writes, 主开发 r18248): a settings change whose landing the storage refused, or that was not on the disk within the writer\'s bound (a write, not a read) — nothing was changed; the Settings page marks the row «Not saved», the other doors carry its own sentence (src/routes/persistence.js settingsRefused)',
  'not-on-disk': 'a person\'s start refused because its run could not be saved (a write, not a read)',
  api_not_recorded: 'B-574d (lane nl-journals): an Approve whose «running» mark could not reach the disk (a write, not a read) — nothing ran, the card stays pending; the channels page words it by its own code (src/lib/channel-words.js, zh / ja)',
  extract_journal_unwritten: 'B-574d (lane nl-journals): an extraction refused because the journal\'s mark could not reach the disk (a write, not a read) — the files page words it by its own code (src/lib/file-explorer-ops.js fsErrorText, zh / ja)',
  proposal_door_not_ready: 'the proposal card not on this instance yet — the job\'s row says what to tick',
  write_never_started: 'a write to a machine that never started — not saved, said',
  write_unknown: 'a write to a machine that did not answer — it may have been saved, said',
  outbox_unread: 'internal to the feedback forwarder (its own outbox, its own retry) — no person\'s route answers it', // r3333 unit 3 (lane lg-group-parents): held stores no route answers (a pass waits; the family's notice names the hold)
  agent_door_unread: 'r3333 unit 1: the agent door\'s record held — the door refuses nobody (a fresh port this run); no route answers it',
  voice_suggestions_unread: 'r3333 unit 3: the voice suggestions\' ledger held — no word is proposed; a person\'s act goes on and its change waits — no route answers it',
  cli_unmeasured_memory_unread: 'r3333 unit 3: the unmeasured-CLI item\'s memory held — the tick waits; no route answers it',
  cli_model_catalog_unread: 'r3333 unit 3: the model catalog\'s ledger held — this run\'s reads stay in memory; no route answers it',
  // B-f276 (lane hub-loop-stalls, r4719, the slice said-once-memos): four said-once records held that no route refuses with
  hook_notice_unread: 'r4719: the hooks notice\'s memo held — the notice is said once a hold; no route answers it',
  tls_state_unread: 'r4719: the HTTPS record held — the HTTPS item waits; GET /api/tls names the hold (recordHeld), no route refuses with it',
  pending_reminders_unread: 'r4719: the sign-in reminders\' ledger held — the pass reminds nothing; no route answers it',
  cli_registration_unread: 'r4719: the record of the claude builds said held — a build waits in memory; GET /api/cli-registration names the hold (held), no route refuses with it',
  id_changes_unread: 'row B-f2a0 (lane bl-fleet): the list of the conversations\' changed ids held — a change is followed from memory and joins the list at its read; no route answers it, no page draws it (the family\'s notice names it by its plain name)',
  known_folders_unread: 'rows B-f1e6 / B-d4c0 (lane bl-tests-chrome): the list of the folders in use held — nobody is asked about a folder meanwhile and nothing is written over it; no route answers it',
};

// A LIST HOLD WORDED BY ITS OWN DOOR (r3284: its own class, not «not a hold»): a 503 that IS a held list, whose own door words it — the
// step leaves it, so that door's words stand (classed so in ①b too)
const OWN_DOOR = {
  connections_unread: 'row B-2565 U1 (lane bl-tests-chrome): the declared connections\' hold code — no route refuses with it: the owner\'s routes answer store_unreadable carrying the hold\'s own words (src/server/connections-store.js); no page of U1 draws a list of them',
  deleted_unread: 'row B-333c (lane lg-vault-file, 主开发 r19514): the list of deleted conversations is held unread: a deletion is refused by the dialog\'s own sentence, nothing was deleted, try again (src/lib/conversation-delete-words.js whyNotWords; zh / ja), and the family\'s notice names the file by its plain name',
  try_again: 'row B-3dc8 P2 U3 (lane bl-tests-chrome): a paired frontend\'s read verb while For you or the frontends store is held — the verb door answers {v, code} with Retry-After (src/server/frontend-reads.js, src/routes/frontend-door.js); the frontend\'s own author words it (docs/frontend-protocol.md), no page of the hub draws it',
  frontends_unread: 'row B-3dc8 P2 U2a (lane bl-tests-chrome): the paired frontends\' hold code — no route refuses with it: the owner\'s routes answer store_unreadable carrying the hold\'s own words (src/server/frontends-store.js heldRefusal)',
  pod_update_unread: 'row B-079b U2 (lane card-door-in-chat): the pod update flag held — no route answers this code: the presses refuse with the pod update model\'s own store-unread (src/pod-update-model.js REFUSALS) and the read says none; the family\'s notice names the file by its plain name',
  peer_links_unread: 'row B-98ea lane B: the asking side\'s copies of its links (src/server/browser-peer-client.js) — the store\'s own hold words its refusal (hold.words: read again by itself, nothing written over, an add or a removal waits)',
  not_written: 'row B-98ea lane A (r7319): End link whose write did not land — its own sentence (ended in this VibeSpace, the file written with the next change; End it again after a restart first) (src/routes/peer-link.js)',
  extract_journal_unread: 'r3333 unit 2: the files page words it by its own code (src/lib/file-explorer-ops.js fsErrorText, zh / ja) — an extraction refused while the journal is held',
  'signin-id-held': 'the data folder\'s own id file (src/auth.js, 主开发 r3336): no route refuses with it — the sign-in page and its 503 word the hold (src/signin-table.js signin-held-id-unread); the family\'s notice names the file by its plain name',
  maintenance_unread: 'r3333 unit 3: an operator\'s POST /api/maintenance (no page sends it) — the answer carries its own words',
  auto_resume_unread: 'its own door words it BY ITS MESSAGE (bulk-resume.js codeOf / answerWords) — a reworded message would lose that door\'s words',
  // B-f276 family (form 3 rank 6, lane bl-loop-a, r3175): the paid judge's two holds — the judge refuses with its OWN why (never the
  // helper's 503), worded by the drafter card's table (src/lib/learn-card.js REFUSALS) and the engine's own one notice
  'spend-unread': 'the paid judge\'s own refusal (decision-engine.js storesUnread): the drafter card words it (learn-card REFUSALS) and the engine says one notice — never the generic sentence',
  'memo-unread': 'the paid judge\'s own refusal (decision-engine.js storesUnread): the engine\'s one notice says it — the judge never answers a route with the helper\'s 503',
  // B-f276 (r4721, lane lg-vault-stages): two single values on the helper, with their own parse
  instance_id_unread: 'the telemetry instance id (src/telemetry.js): no route refuses with it — this life answers its own id while the file is held; the family\'s notice names the file by its plain name',
  link_token_unread: 'a paired machine\'s link token in the no-vault window (src/server/host-tokens.js): its refusal carries its own words (the machine named) wherever the link\'s error is said; the family\'s notice names the file by its shape',
  jobs_lock_unread: 'B-f276 slice jobs-side-files (lane bl-proposals s1126, r4994): Background Work\'s lock held — a job\'s token is answered with this code (JobManager.tokenHeldAnswer), and every jobs door answers the hold\'s own sentence (lockHeldWords) where it said «jobs engine starting» or «no such job»; the family\'s notice names it by its plain name',
};
function census(codes, table) {
  const red = [], held = [], generic = [];
  const has = (o, c) => Object.prototype.hasOwnProperty.call(o, c);
  for (const [code, files] of [...codes].sort(([a], [b]) => a.localeCompare(b))) {
    const row = table.rows.includes(code) || table.older.has(code), gen = table.generic.has(code), not = has(NOT_HELD, code), own = has(OWN_DOOR, code);
    if ((not || own) && (row || gen)) red.push(`${code}: listed ${own ? 'OWN_DOOR' : 'NOT_HELD'} but the step words it as a held list (${[...files].join(', ')})`);
    else if (row) held.push(code);
    else if (gen) generic.push(code);
    else if (!not && !own) red.push(`${code}: a 503 with no row, no older branch, not a classed list hold (HELD_GENERIC), not OWN_DOOR and not NOT_HELD (${[...files].join(', ')}) — classify it`);
  }
  const dead = [...Object.keys(NOT_HELD), ...Object.keys(OWN_DOOR)].filter((c) => !codes.has(c));
  return { red, held, generic, dead };
}

console.log('① THE CENSUS — every 503 code of the tree, classified');
const CODES = heldCodesOf(SOURCES), TABLE = tableOf(UTILS);
const C = census(CODES, TABLE);
ok(TABLE.rows.length >= 4 && !!TABLE.pattern && TABLE.older.size >= 4, 'control setup: the table, its pattern and the older holds\' branches are read from src/lib/utils.js', { rows: TABLE.rows, pattern: String(TABLE.pattern), older: [...TABLE.older] });
ok(['storage_unread', 'tokens_unread', 'plugins_unread', 'hosts-unread', 'store_unread'].every((c) => CODES.has(c)), 'control setup: the census finds the helper\'s three callers\' codes and the older holds\' 503s in the tree', [...CODES.keys()]);
ok(C.red.length === 0, `every 503 code of the tree is classified — ${C.held.length} worded by a row or an older branch (${C.held.join(', ')}), ${C.generic.length} by the generic sentence (${C.generic.join(', ')}), ${Object.keys(OWN_DOOR).length} worded by its own door, ${Object.keys(NOT_HELD).length} not a hold`, C.red);
ok(C.dead.length === 0, 'every NOT_HELD and OWN_DOOR row names a live 503 code (a dead row is red)', C.dead);
const LIVE_CODES = new Set([...CODES.keys(), ...endingsOf(SOURCES, TABLE.pattern).keys()]);   // a row's code answered with any status (automation_unread rides a held mark, not a 503)
ok(TABLE.rows.every((c) => LIVE_CODES.has(c)), 'every row of the table names a code the tree answers, whatever its status (no row for nothing)', TABLE.rows.filter((c) => !LIVE_CODES.has(c)));


// ①b THE ENDING (r3123): every code of the tree ending in unread / unreadable, whatever its status — classed by groups, each with its why
const LEFT_ALONE = [
  ['own', 'row B-5418 (主开发 r18688, lane bl-design): how an agent\'s program is signed in could not be read just now, so who would pay for a new member of a team is not known: the opening is refused to the lead in its own sentence (src/team-opening.js accountFits), nothing is started; no list is held', ['account_unread']],
  ['own', 'row B-8764 (主开发 r19065, lane bl-fleet): ONE account\'s own sign-in file could not be read as its «Sign in again» was pressed: no list is held, nothing is opened, and the press says it with the disk\'s word (src/lib/manage-agents.js _signInCodexAgain; zh / ja)', ['signin_unread']],
  ['not', 'row B-1e68: the list of the pictures that came back into the boxes (src/server/draft-pictures.js) is no store of the pages\': no answer and no frame carries this code; while it is not read a put-back says of each picture that it did not come back', ['draft_pictures_unread']],
  ['not', 'row B-8656: the same code of the list behind the line of a cleared chat (NOT_HELD above): no page is told it', ['cleared_lines_unread']],
  ['not', 'row B-6631: the same code of the last looks at the paired machines (NOT_HELD above): no page is told it', ['machine_looks_unread']],
  ['not', 'row B-8893 (主开发 r16961, lane bl-fleet): what a conversation is called now is not known while the Task Groups\' list of a conversation\'s earlier ids is not read: the wake owed to it stays owed (src/server/delivery-wake.js, the park\'s own «held») and is asked again a minute later — no page is told it; an automation key\'s resume that joined that wake in the line hears its sentence', ['names_unread']],
  ['not', 'row B-333c: what VibeSpace set aside of a removed Antigravity account, or the folders of its accounts, could not be listed or read as a conversation was deleted: the deletion is owed and asked again by itself (src/server/conversation-delete.js); no door says the code', ['index-unread', 'roots-unread']],
  ['own', 'row B-333c (lane lg-vault-file, 主开发 r19514): the list of deleted conversations could not be read as a deletion was pressed: nothing was deleted, in the dialog\'s own sentence (src/lib/conversation-delete-words.js; zh / ja)', ['deleted_unread']],
  ['own', 'row B-55ac (主开发 r16039): an end pressed on a page whose process could not be checked at the press — nothing signalled, refused by its own sentence (src/server/page-end.js, proc-identity\'s for a paired machine; zh / ja); no list is held', ['end_unread']],
  ['own', 'row B-a545 (主开发 r17000, lane bl-accounts): a fork into a terminal that is started in no permission mode (OpenCode\'s), of a source whose saved pick is empty and whose run could not be read, so the mode to keep is not known; and (row B-22bb, 主开发 r17192) a fork that names no account while a run is listed whose record is still being read, so who pays is not known — nothing is started, and each refusal is its own sentence (src/server/fork-start.js NOT_JUDGED, PAYER_UNREAD, zh / ja); no list is held', ['run_unread']],
  ['own', 'row B-437e unit 3 (主开发 r15503, lane card-door-in-chat): a rewind of a Codex conversation while its program could not say whether messages wait there (src/rewind-door.js) — nothing was asked of it, and the press answers in the door\'s own failed sentence; no list is held', ['queue-unread']],
  ['own', 'row B-3a40 (主开发 r18376, lane card-door-in-chat): «Send again» on a message whose picture could not be read just now (src/server/undelivered-door.js) — nothing was sent, the card stays, and the page says it in a sentence of its own (zh / ja); no list is held', ['picture-unread']],
  ['own', 'row B-fb3d (主开发 r15214, lane bl-paired-term): a Resume of a paired terminal refused because this hub\'s own record of what it held there could not be read or cleared — its own sentence, by the machine\'s name (src/spawn/dial.js HOLD_DARK_KEY, zh / ja); no list is held', ['hold-records-unread']],
  ['not', 'row B-fb3d: the ANSWER WORD of a held terminal\'s stop on its paired machine (src/spawn/dial-hold.js: its record there did not read) — the end stays owed; no route answers it', ['UNREAD']],
  ['not', 'row B-0848 step one (lane lg-providers): WHY the sweep before a resume left a program alone (src/writer-sweep.js: which programs the open terminals run could not be read) — a line of the sweep\'s own answer and of the journal, no list is held; the resume is refused by its own code, `resume-writer-unproven`, in its own sentence with the number of the program', ['terminals-unread']],
  ['own', 'B-1e09 (主开发 r14146, lane lg-providers): a storage\'s saved sign-in that could not be decrypted for a direct rclone run (a damaged record, not a list VibeSpace holds) — src/mounts.js runDirect / directReadyOf refuse that one run by this code in their own sentence (nothing ran; 409 on the agent\'s route), never a held list', ['mount-unreadable']],
  ['own', 'row B-1ec1 slice A (主开发 r14118 S1 / r14210): a removal with a stop whose run\'s process record has not been read yet — the stop WAITS (nothing signalled) and the removal is refused by its own sentence (the job and its record kept); the command prints it, the page never sends a stop with its ✕; no list is held', ['record_unread']],
  ['own', 'B-54e3 S2 (主开发 r15944 (2), (4)): what a conversation\'s FIRST browser start is told once — a new browser because a conversation\'s record could not be read (`record_unread`, classed above, is its code at the start; `new-record-unread` the card\'s), or a fork whose parent\'s browser profile was not known — the start\'s own words (src/browser-kept.js startNoteText, src/browser-fact.js startNoteWords, zh / ja); nothing is refused by it, no list is held', ['fork_profile_unread', 'fork-profile-unread', 'new-record-unread']],
  ['own', 'row B-f36a (主开发 r18236): a conversation\'s browser was prepared while its project\'s folder did not answer, so the browser rules that project may set do not apply to it: told once to the agent and on the card (src/browser-kept.js startNoteText, src/browser-fact.js startNoteWords, zh / ja); nothing is refused by it, no list is held', ['project_rules_unread', 'project-rules-unread']],
  ['own', 'row B-456e (主开发 r11074 T4): the doubt\'s answer pressed during «away» — the keeper\'s door words it by its own words (this data folder\'s mark, or its old place, could not be read; read again at the next start; the question stays open), never a held list', ['question_unread']],
  ['own', 'row B-456e (主开发 r15164, lane bl-design): on a paired machine, whether a browser runs on a profile, or the small file that says whose the profile is, could not be read — the machine refuses that one act (a start, a Stop, the removal of its folder: r15305, r15384) in its own sentence (src/browser-serve.js), and the page\'s presses (Stop, Restart, Delete, «Use it here») word it by its code (src/lib/browser-build-model.js machineRefusalWords); the row of a refused start offers Restart; no list is held', ['browser_unread', 'owner_unreadable']],
  ['own', 'r13289 THE ONE-WAY LAW (主开发 r13383, words r13384): a start refused because a profile once started with sign-in off has its sign-in state unread — the keeper\'s own sentence, the page words it by its code (src/lib/browser-build-model.js buildRefusalWords); no list is held', ['browser_signin_unread']],
  ['own', 'row B-f37d C1b / C3: an account\'s cold archive whose read failed — a keyed door refuses it 503 by its own words (C3\'s code table), an agent the same through chanAnswer; no list is held', ['archive-unreadable']],
  ['own', '主开发 r14916 (lane lg-providers): an automation\'s open asking a level of a harness whose CLI states its levels per model (codex) while the hub has not read that CLI\'s own list — the open spec refuses it by its own sentence (src/conversation-spec.js: open without an effort, or ask again once it is read); not a list VibeSpace holds', ['effort_unread']],
  ['own', 'B-e0c3 (主开发 r8402 (2)): an upload\'s start that could not read its destination — the page words it by its code (the folder, the errno\'s code), never a held list', ['upload_dest_unread']],
  ['own', 'record 3128\'s hole (lane hub-loop-stalls, 主开发 r8892 (4) / r8906): a month of a paired machine\'s usage batch whose ledger file could not be read to judge its shape — the ingest\'s answer to the DEVICE (holdFailed: the batch unacked, the rows kept there); a person reads it in the Usage window\'s own words (ingestWaiting: «… could not be read ({error}) — nothing is lost …»), never a list hold', ['ledger-shape-unread']],
  ['own', 'r12634 h2 (lane lg-providers, 主开发 r12671 / r12680): a paired machine\'s usage cursor kept by the hub whose read failed — hostCursorOf refuses it by this code (said once a stretch by the machine\'s id) and the harvest ANSWERS it in its own words (nothing added; the Usage window marks the machine stale: «the hub\'s kept usage cursor of this machine could not be read (<code>): its harvest waits; its rows stay on the machine»), never a list hold', ['host-cursor-unread']],
  ['own', 'row B-2565 U1: the declared connections — the owner\'s routes answer store_unreadable with the hold\'s own words, never a generic list sentence', ['connections_unread']],
  ['own', 'B-4373 slice 1a: the holder record of a moved conversation held unread (src/server/conversation-holders.js) — the resume seam, the move route and the removal fence (409) each refuse in their own sentence, never the generic list sentence', ['holders_unread']],
  ['own', 'B-4373 the second move\'s follow (主开发 r11322 F2): a record of a conversation\'s sub-agents in the vendor\'s brain folder that cannot be read as one (a list that is not a folder, a record that is a link, not a file, too large or not a record — data/bin/agy-handover.js) — the move route refuses it in its own sentence (en / zh / ja); in a cut move\'s FINISH, beside an act of the move («this») it says finish-members, and where what stands is not known («unknown») its own sentence and finish-stays (r11328 (g)); no store and no list is held', ['sub-agent-record-unread']],
  ['own', 'row B-1c15: a browser that goes out by a paired computer, while the list of machines cannot be read — worded by its own code (src/lib/browser-way-words.js), beside the other reasons it does not start; hosts-unread is what stands behind it', ['exit_unread']],
  ['own', 'row B-3dc8 P2 U2a: the paired frontends — the owner\'s routes answer store_unreadable with the hold\'s own words, never a generic list sentence', ['frontends_unread']],
  ['own', '主开发 r8967 (2), lane bl-vault: an exit holder WITHDRAWN 60 s after its Task Group membership could not be read (src/exit-proxy.js) — `folder-unread` is that withdrawal\'s own reason, said by its own words (the machine row\'s note in en / zh / ja, the agent\'s one card), never a held list; `membership-unread` names the hub\'s own re-read of it in the log line', ['folder-unread', 'membership-unread']],
  ['not', 'B-4373 unit A: a member-bound pool\'s pick basis (account-pool-auto decideBoundStart — a window whose stated reset passed with no reading since); a state word, never a held list', ['lifted-unread']],
  ['own', 'row B-98ea lane B: the asking side\'s copies of its links (src/server/browser-peer-client.js) — the store\'s own hold words its refusal (hold.words)', ['peer_links_unread']],
  ['own', 'row B-98ea unit (3) (lane lg-vault-file, 主开发 r8543): a linked asker\'s page tree whose driver reply is of a shape the owning side\'s function does not know (src/browser-peer-verbs.js peerReply) — the asking side words the code in its own CODE_WORDS (src/peer-link.js, zh / ja); no store, no list hold', ['tree_unreadable']],
  ['own', 'row B-98ea unit 2d (lane lg-vault-file, 主开发 r9191 (6)): a linked holder\'s picture whose cover could not be proven for the state at the capture (src/browser-peer-picture.js) — the asking side words it by its own CODE_WORDS row; no list is held', ['picture_unreadable']],
  ['not', 'lane bl-accounts (r7628): the usage door\'s count of an account\'s reads held — only its automatic callers meet it (said once in the journal); a person\'s Re-check reads', ['stamp-unread']],
  ['own', 'B-5ab4 step 3A U1 (r7267): the earlier-messages walk\'s wait word on its own record (a log whose oldest record was not read: nothing is asked) — U2\'s account card words it (B-5ab4 step 3A U2, which stands on this unit); no list is held', ['log-unread']],
  ['not', 'E1 (主开发 r7081 (b)): a conversation\'s saved history (its transcript) that could not be read — no list VibeSpace keeps: the page words it by its code in its own sentence (src/lib/history-causes.js, zh + ja)', ['transcript-unreadable']],
  ['not', 'r5729: a raw-API proposal\'s body file whose read failed for a moment — the press refused in its own sentence (the card stays pending); no list is held', ['api_body_unread']],
  ['own', 'row B-5418: an answer in For you that gives a right to a place in a team, while the Task Groups are not read: nothing is given, and the page says it in its own sentence (src/team-answer.js SAYS)', ['place_unread']],
  ['own', 'a job or For-you record of its own (its For-you item or its door words the hold)', ['archive-unread', 'archive_unread', 'groups-unread', 'notifs-unread', 'sweep-record-unread', 'todos_unread', 'task-groups-unread', 'queued-file-unread', 'usage-reading-unread', 'machines_unread' /* r3349: the reading file's set-aside door refused while the machines' list is held — the door's own words (its toast reads `error`) */]],
  ['own', 'a money store (the spend guard, the pool, the ledger, a reset credit): its refusal names the guard\'s own state — never a generic list sentence', ['settings-unread', 'spend-unread', 'memo-unread', 'spend-settings-unread', 'plans-unread', 'ledger-unreadable', 'ledger-lock-unreadable', 'lock-unreadable', 'spend-ledger-unreadable', 'slot-unreadable', 'attempts-unreadable', 'attempts_unread', 'limit_unread']],
  ['own', 'row B-5418: who is on hold in a team could be read neither in the Task Groups nor in the copy of it (src/server/member-holds.js, src/server/holds-kept.js) — the gate\'s own refusal of a turn that nobody typed, worded in its own sentence wherever it is shown (src/spend-words.js, src/stopped-by.js, src/urgent-model.js, zh / ja)', ['hold-unread']],
  ['own', 'a store whose own door words its refusal BY ITS MESSAGE (bulk-resume.js codeOf / answerWords) — a reworded message would lose that door\'s words', ['auto_resume_unread']],
  ['own', 'B-f276 slice jobs-side-files (s1126): Background Work\'s lock held — the jobs doors answer the hold\'s own sentence (lockHeldWords)', ['jobs_lock_unread']],
  ['not', 'B-f276 slice jobs-side-files (s1126): a gone wrapper\'s exit record held — its run waits to be judged; no route answers it', ['exit_record_unread']],
  ['not', 'B-f276, the stamp unit (r5015): a run\'s process record held at the boot — its run waits to be judged; no route answers it', ['stamp_record_unread']],
  ['own', 'B-f276 (r5074 (2)): the end card\'s failed row while the jobs engine is held — the press\'s answer carries the hold\'s own words (src/end-proposal.js answerText)', ['jobs_unread']],
  ['own', 'r3333 unit 2: the extraction journal held — the files page words its refusal by its own code (fsErrorText, zh / ja)', ['extract_journal_unread']],
  ['own', 'B-5a4d (lane bl-keys-misc, 主开发 r5757\'s follow): a daemon pipe attach whose END could not be read — the device agent refuses the attach before its open (session-error), and the hub keeps it as a failed attach in its own words (a send says «could not be reconnected after the restart», src/server/user-input.js); no list hold', ['pipe_end_unread']],
  ['own', 'B-f276 (r4721, lane lg-vault-stages): two single values held on the helper — the telemetry instance id (no route refuses with it: this life answers its own id) and a paired machine\'s link token in the no-vault window (its refusal carries its own words, the machine named)', ['instance_id_unread', 'link_token_unread']],
  ['own', 'r3333 unit 3: an operator\'s POST /api/maintenance refused while the banner\'s record is held — the answer carries its own words (no page sends it)', ['maintenance_unread']],
  ['own', 'B-f276 slice resource-history (lane nl-paired, 主开发 r4991 (d)): the CPU and memory history held — no route refuses with it; the System panel\'s history chart says it in its own place, beside the points it has (src/lib/sidebar-rail.js, zh / ja); its hold is HANDED IN by the hub\'s start', ['sysinfo_history_unread']],
  ['own', 'B-574d (lane nl-paired, 主开发 r5047): this hub\'s own key file held unread — no list hold: the device link\'s refusal words it (client.js maps it to hub_identity_unavailable; src/server/host-key-watch.js, src/lib/sidebar-mounts.js and src/lib/dial-address-picker.js say what to check, zh / ja)', ['hub_identity_unreadable']],
  ['not', 'r3333 unit 3: held stores no route answers — a pass waits (the voice proposals, the unmeasured-CLI tick) or the reads stay in memory (the model catalog)', ['voice_suggestions_unread', 'cli_unmeasured_memory_unread', 'cli_model_catalog_unread']],
  ['not', 'row B-ae8c (主开发 r12154 (2)): an egress refusal\'s REASON code, kept beside the site in the proxy\'s bounded list and the profile\'s row — no route refuses with it (the browser\'s 403 page keeps the held sentence); the panel words it «its list could not be read»', ['list_unread']],
  ['not', 'row B-3972 unit 3 (主开发 r14604 / r14613): a context sync over rsync that did not run because one of the two rsyncs could not be asked what it speaks (src/ctx-sync.js rsyncRoadOf) — the sync\'s own failure code, said ONCE a cause in the journal by the group\'s and the machine\'s ids (task-groups-wiring _ctxFailSaid) and asked again at the next tick; no route answers it, no list is held', ['ctx_sync_probe_unread']],
  ['not', 'a row state, a batch item\'s why or a notice\'s key — no refusal code a route answers (the Vault window\'s unverified mark, the pages batch\'s per-item why, the setting holds\' notice key, the content stores\' `why` words)', ['marks_unread', 'pages-unread', 'setting-holds-unread', 'decision-unread', 'designs-unread', 'labels-unread', 'status-unread']],
  ['not', 'row B-41bc unit 3 (主开发 r16491): the argument by which a device agent asks its own usage walk to say what it could not read (src/agentd/agentd.js) — no code, no list; what comes back is worded by the usage window (src/lib/usage-ledger-note.js)', ['--says-unread']],
  ['not', 'internal to the feedback forwarder (its own outbox, its own retry) — no person\'s route answers it', ['outbox_unread']],
  ['own', 'row B-079b (lane card-door-in-chat): a pod update press refused while its flag file is held — the refusal is the pod update model\'s own (src/pod-update-model.js REFUSALS, the page words it by code); no list hold', ['store-unread']],
  ['own', 'row B-079b U2 (lane card-door-in-chat): the pod update flag\'s hold (src/server/pod-update-engine.js on the family\'s hold) — its own words; the presses refuse with the model\'s store-unread and the read says none; no list hold', ['pod_update_unread']],
  ['not', 'r4719 (B-f276, said-once-memos): four said-once records held that no route refuses with — a notice said once a hold, a pass that waits, a status that names the hold', ['hook_notice_unread', 'tls_state_unread', 'pending_reminders_unread', 'cli_registration_unread']],
  ['not', 'row B-f2a0 (lane bl-fleet): the list of the conversations\' changed ids held — a change is followed from memory and joins it at its read; no route answers it', ['id_changes_unread']],
  ['not', 'rows B-f1e6 / B-d4c0 (lane bl-tests-chrome): the list of the folders in use held — nobody is asked about a folder until it reads; no route answers it', ['known_folders_unread']],
  ['own', 'B-574d «first read» (lane bl-accounts, 主开发 r15321): the browser record a start could not read — the hub reads it again at its next start, not every few minutes; its pages word it by the code in their own sentence (src/lib/browser-session-words.js recordText, zh / ja), never the generic one', ['browser_record_unread']],
  // r3857 (the moved MG1 chain, lane lg-group-parents): the migration ledger's codes, classed by who reads them
  ['own', 'r3857 (MG1): the migration ledger unread — a result row\'s code; the ledger\'s own For-you item words it in three languages (src/migration-runner.js LEDGER_WORDS), and the vault\'s restore answers its own migration_failed', ['ledger-unread']],
  ['not', 'r3857 (MG1): a migration\'s input unread — the error a migration throws; the runner\'s one failed road says it (the For-you failed item, the journal), no route answers it', ['migration-input-unread']],
  ['not', 'r3857 (MG1): the unread migration ledger\'s notice key (serverNotice) — its words are the ledger\'s For-you item\'s; no route answers it', ['migrations-ledger-unread']],
  ['not', 'r3333 unit 1: the agent door\'s record held — the door refuses nobody (a fresh port this run, the family\'s notice names the hold)', ['agent_door_unread']],
  // r3314: the units picked into the hotfix's trial after the chain
  ['own', 'a spend guard refusal\'s why (an unattended turn waits on an account whose usage reading cannot be read): the guard words it in its OWN table (src/spend-authorizer.js REFUSAL_WORDS, the owning lane\'s) — no page refusal code', ['reading-unread']],
  ['not', 'a door\'s or a decision\'s own why word — the webhook door\'s held `why` (its words ride `reason`), a pool switch\'s `reason` — no code a route answers', ['callers-unread', 'held-unread']],
  ['own', 'row B-88b4: a Save of who may use a conversation, or of who is notified there, while the grants cannot be read — the page has its sentence (src/lib/channel-words.js routeErrorText; the For-you card src/lib/user-todos-actions.js), and no page draws a list of it', ['grants-unread']],
  ['own', 'another store whose own door words its hold (its lane gives it a row of the table when its cure lands)', ['desktop_apps_unread', 'registry_unread', 'store-unreadable', 'store_unreadable', 'records-unreadable', 'kept-unreadable', 'signin-held-unread', 'signin-held-id-unread', 'template_unread', 'version-unread']],
  ['not', 'a state or fact word, not a list\'s refusal code (store-read\'s own states, a row\'s field)', ['unread', 'unreadable']],
  ['not', 'a key, a credential or a vault entry (the vault and its key files word it — a locked vault is never an unreadable list)', ['key-unreadable', 'key_unreadable', 'oat-unreadable', 'proxy_credential_unreadable', 'vault-reveal-unreadable', 'entry_unreadable', 'job_secrets_unreadable', 'job_secrets_record_unreadable', 'host-key-known-unreadable', 'table_unreadable', 'command_unreadable']],
  ['not', 'a machine\'s, a browser\'s or the system\'s own file or answer — not a list VibeSpace keeps', ['file_unreadable', 'folder_unreadable', 'mp_unreadable', 'realpath_unreadable', 'status-unreadable', 'strace-old-unread', 'own-file-unread', 'browser-project-config-unreadable', 'kernel_plan_unread', 'exit_answer_unreadable', 'reach_unreadable', 'window_list_unreadable', 'ref_unreadable', 'tabs_unreadable', 'current_tab_unreadable' /* B-21cc (lines 520 + 595): the vault fill's current tab, refused by its own words — a browser's answer, not a list */, 'builds_unreadable', 'browser_engine_environment_unread', 'relay_unreadable', 'members-unreadable', 'jump-unread', 'windows-unread', 'windows-policy-unread', 'harness_unread']],
  ['not', 'a verdict\'s input (a conversation\'s groups could not be read — the asking door words its refusal)', ['groups_unreadable']],
  ['own', '主开发 r12505 M3 (a) (lane nl-mounts): a CAUSE of a job\'s groups_unreadable — its stopped owner judged while the hub\'s list of conversations has not been read this life (before its first read lands, or under a discovery paused from the start); the asking door words it by its own cause (src/browser-profiles.js groupsUnreadableRefusal, src/browser-login.js grantWords: «run it again in a moment»), never a held list', ['conversation_list_unread']],
  ['own', 'row B-6596 (lane bl-fleet): the same, one cause more: where that stopped owner last worked is still being read (the list is older than its end, or the kept records of the earlier boots are not in memory); worded at the same two doors («again in a moment; if it repeats, tell the user»), never a held list', ['job_place_unread']],
  ['own', 'row B-c902 (主开发 r16360, lane bl-design): which conversation stored a vault value is not known while the Task Groups\' list of a conversation\'s earlier ids is read again — an AGENT\'s run, list, request, decrypt ask and words\' proposal say so in their own sentence (src/server/vault-run-door.js, vault-paste-door.js: the same command again in a few minutes), and so do a two-step code, the fill of a login and the pairing of one with a seed (row B-f2ad: src/routes/vault.js, src/browser-login.js, src/server/browser-logins.js), and the doors of an agent\'s draft in the Outbox and of its raw API call that waits (row B-8e40: src/server/stored-by.js notShownOwn, asked by src/server/channels-outbound.js and src/server/channel-api.js); the owner\'s answer to a paste is stored and carries it as the cause of a right given to nobody, in the words of a permission that could not be written (row B-0b2c: src/server/vault-paste-door.js); no page asks it, no held list\'s refusal', ['owner_unread']],
  ['own', '主开发 r12770 (c) (lane nl-mounts): a folder link\'s root read that threw, could not be started or ended with another code (src/webdav.js readRoot) — the refusal of that one press in its own words, by code (root_unread {detail}, zh / ja); no list is held', ['root_unread']],
  ['not', 'a verdict\'s input (row B-2565 U3: a connection\'s grant rows could not be read — the connection door words its refusal and what to do; never a held list)', ['grants_unreadable']],
  // r3856 (the train 2.369.419's whole tier at 725162b8a): line 817 (B-d578, the fallback chain) brought it
  ['not', 'a pool verdict\'s own why (memberVerdictFor, src/server/usage-pool-engine.js): a LISTED fallback provider whose key cannot be read now (the vault locked, the key missing) — memberCanServe reads only its `ok`; the pin route words any why it does not know as «is not usable in the pool right now», and a fallback provider is never a member row a pin press names; the code itself reaches only the journal and the 409\'s protocol field — no list is held', ['fallback-key-unreadable']],
  ['not', 'the idle-paint freeze\'s own refusal reason (a tab\'s visibility read did not answer: that pass freezes nothing) — internal to the keeper\'s sweep, no route answers it', ['front_unread']],  // r4134 (the train 2.369.419's third pick, 7ad68a517): line 823 (lane bl-chat-c, r3245 (1)) brought it
  ['own', 'a LISTED live conversation\'s row state (its record could not be read at the hub\'s start; src/server/boot-restore.js gives the row `_remoteState: record-unread`) — the session card draws it with its OWN chip and tip (src/lib/session-card.js, «its record could not be read», zh / ja); no route answers it as a refusal (that row\'s attach and acts refuse by session-meta-unread, a classed code)', ['record-unread']],
  ['own', 'r3786: a kept browser\'s folder NOTE that could not be read at its start — not a list: the start is not kept and its own words say so (src/browser-kept.js startNoteText, the card\'s «Not kept…»)', ['kept_note_unreadable']],
  ['own', 'B-5f2e (r5720): the vault fill\'s refusal when the frame the field sits in cannot be read as a site — the fill\'s own words (src/browser-login.js REFUSALS; its sentence names the cause and «ask the user to sign in there in the live view»), no list hold', ['login_frame_unreadable']],
  ['own', 'row B-98ea lane A: the linked-VibeSpace store (data/peer-links.json) not yet read at the start — its list read answers its own sentence («the links are still being read — try again») and the panel\'s linked section stays hidden (nothing on it to press); the two doors answer a linked VibeSpace the code alone; no list of this page is held', ['peer_links_unread']],
  // B-bcf8 (r4256): a still-tab code of the digest's `paint` field — the live view words it in its own line; no route answers it
  ['not', 'a still-tab code of the keeper\'s digest field `paint` (the idle-paint watch: a page that did not answer its wake) — the live view words it in its own line (src/lib/browser-display-words.js paintLineOf); no route answers it, no list hold', ['thaw-unread']],
  // r7308 (the short-read law, lane card-door-in-chat): a usage walk's own drop word
  ['not', 'a usage walk dropped because a shard\'s tail could not be read whole on the cold ledger — the walk\'s own result word (src/usage-history.js scan `dropped`, beside cursors-reloaded), walked again at the next scan; no route answers it, no list hold', ['tail-unread']],
  // lane hub-loop-stalls (主开发 r10634 (9)): the walk's drop word when a stopped commit's rows could not be read back whole
  ['not', 'a usage walk dropped because the rows a stopped commit left (the bytes after its mark) could not be read whole — the walk\'s own result word (src/usage-history.js scan `dropped`, beside tail-unread), walked again at the next scan; no route answers it, no list hold', ['unlanded-unread']],
  ['own', 'row B-5ab4\'s chain follow (主开发 r6836 (2)): a page of a conversation\'s message log that could not be read (an error, a short read, a log rewritten under both reads) — the window\'s own sentence words it once («Older messages could not be read just now — scroll up again to try once more», src/lib/channel-words.js) and marks no start; no list is held (the next scroll reads again)', ['page-unreadable']],
  ['own', 'B-54e3 (主开发 r16209 B): a person\'s mark-read whose log could not be read off the loop (an error, or no answer within its bound) — the window\'s own sentence words it once until a mark lands (src/lib/channel-words.js); nothing is marked, no list is held (the next press asks again)', ['mark-unreadable']],
  ['own', 'B-54e3 (主开发 r16209 D, r16351): the message a send answers, or a read asks for, could not be read off the loop, or not within the road\'s bound — the window and the agent\'s command say it in their own sentence; nothing is created, sent or fetched, no list is held (the next press asks again)', ['saved-messages-unread']],
  ['own', 'B-54e3 (主开发 r16155): where a conversation\'s messages stand (a thread, what a message quotes) could not be read off the loop, or not within its bound — a thread\'s pane and an agent\'s ask say it in their own sentence; no list is held (the next ask reads again)', ['places-unread']],
  ['own', 'B-5ab4 unit 2\'s form (主开发 r7808 (2)): a person\'s open of a file over the release\'s bound while the disk\'s free space could not be read — refused by its own cause in its own words («the disk\'s free space could not be read just now … another try may pass»); never remembered, no list is held', ['disk-unread']],
  ['own', 'r9873 U3b (lane lg-providers, 主开发 r10434 line 1): the older mails\' run\'s state that could not be read (src/old-mail-run.js stateRead) — the run HOLDS by that name and asks nothing; the account\'s page says it in its own line (U3c), never a held list; r10956 S1: an owner mark (or the folder\'s listing) that cannot be read holds under its own name the same way', ['state-unreadable', 'owner-unreadable']],
];
const LEFT = new Map(LEFT_ALONE.flatMap(([kind, why, codes]) => codes.map((c) => [c, { kind, why }])));
function endingsOf(sources, pattern) {
  const at = new Map();
  if (!pattern) return at;
  for (const [f, src] of sources) for (const m of src.matchAll(/'([A-Za-z0-9_-]+)'/g)) if (pattern.test(m[1])) { if (!at.has(m[1])) at.set(m[1], new Set()); at.get(m[1]).add(f); }
  return at;
}
function endingCensus(found, table) {
  const red = [], step = [], left = [];
  for (const [code, files] of [...found].sort(([a], [b]) => a.localeCompare(b))) {
    const worded = table.rows.includes(code) || table.older.has(code) || table.generic.has(code), leftAlone = LEFT.has(code);
    if (worded && leftAlone) red.push(`${code}: both worded by the step and classed to leave alone (${LEFT.get(code).kind})`);
    else if (worded) step.push(code);
    else if (leftAlone) left.push(code);
    else red.push(`${code}: a code ending in unread / unreadable with no class (${[...files].slice(0, 3).join(', ')}) — a list hold (a row or HELD_GENERIC) or one the step leaves alone (LEFT_ALONE, with its why)`);
  }
  return { red, step, left, dead: [...LEFT.keys()].filter((c) => !found.has(c)), deadGeneric: [...table.generic].filter((c) => !found.has(c)) };
}
console.log('①b THE ENDING — every code ending in unread / unreadable, whatever its status');
const ENDINGS = endingsOf(SOURCES, TABLE.pattern), E = endingCensus(ENDINGS, TABLE);
ok(ENDINGS.size >= 60 && TABLE.generic.size >= 10, 'control setup: the census finds the tree\'s codes of that ending (all statuses) and reads HELD_GENERIC from utils.js', { found: ENDINGS.size, generic: [...TABLE.generic] });
ok(E.red.length === 0, `every code of the tree ending in unread / unreadable has a class — ${E.step.length} worded by the step (a row, an older branch, HELD_GENERIC), ${E.left.length} the step leaves alone (${LEFT.size} classed: own words or no list hold)`, E.red);
ok(E.dead.length === 0 && E.deadGeneric.length === 0, 'every classed code names a live code of the tree (no dead class)', { dead: E.dead, deadGeneric: E.deadGeneric });

console.log('② THE WORDS — zh and ja for every sentence; no file named');
const rowSentences = (() => {
  const i = UTILS.indexOf('const HELD_WORDS = Object.freeze({'), j = UTILS.indexOf('\n});', i);
  const own = [...UTILS.slice(i, j).matchAll(/\bt\('((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1]);
  const gen = /export function heldGenericWords\(\) \{ return t\('((?:[^'\\]|\\.)*)'\); \}/.exec(UTILS);
  const plug = /export function pluginsHeldWords\(\) \{ return t\('((?:[^'\\]|\\.)*)'\); \}/.exec(UTILS);
  return [...own, gen && gen[1], plug && plug[1]].filter(Boolean).map((s) => s.replace(/\\'/g, "'"));
})();
const PHONE = read('src/lib/phone-files.js');
const PHONE_SENT = 'VibeSpace cannot read its storage list right now, so your storage is not shown here — it comes back by itself when the list reads.';
for (const lang of ['zh', 'ja']) {
  const keys = new Set(dictEntries(read(`src/lib/i18n-${lang}.js`)).map((e) => e.key));
  const missing = [...rowSentences, PHONE_SENT].filter((s) => !keys.has(s));
  ok(rowSentences.length >= 5 && missing.length === 0, `every held sentence (${rowSentences.length} of the table, the generic one, the phone card's) has its ${lang} row`, missing);
}
ok(rowSentences.every((s) => !/\.json\b|data folder|\(E[A-Z]+\)/.test(s)), 'no held sentence names a file, the data folder or a read\'s error code', rowSentences.filter((s) => /\.json\b|data folder|\(E[A-Z]+\)/.test(s)));

console.log('③ THE PASS, DRIVEN — utils.js\'s own refusal words, compiled from its source');
const passOf = (src) => {
  const i = src.indexOf('export function hostsHeldWords() {'), j = src.indexOf('\n}\n', src.indexOf('function refusalWords(body) {'));
  if (i < 0 || j < 0) return null;
  // eslint-disable-next-line no-new-func
  return new Function('t', `${src.slice(i, j + 2).replaceAll('export function', 'function')}\nreturn { refusalWords, heldWordsOf, providersHeldWords, pagesHeldWords, statusHeldWords };`)((k) => `«${k}»`);
};
const HUB = (code, file) => ({ error: `changing it: ${file} in VibeSpace's data folder could not be read (EIO); VibeSpace reads it again every few minutes.`, code });
const drive = (P) => {
  if (!P) return null;
  const out = {};
  for (const [code, file] of [['storage_unread', 'mounts.json'], ['tokens_unread', 'mount-tokens.json'], ['plugins_unread', 'plugins.json'], ['store-blocked', 'index.json'], ['providers_unread', 'providers.json'], ['pages_unread', 'published-pages.json'], ['status_unread', 'session-status.json'], ['TASK_GROUPS_UNREAD', 'task-groups.json'], ['records-unread', 'jobs.json'], ['frobs_unread', 'frobs.json']]) {
    const body = HUB(code, file), w = P.refusalWords(body);
    out[code] = { error: w.error, said: w.said, code: w.code, held: P.heldWordsOf(body) };
  }
  out.own = { providers_unread: P.providersHeldWords(), pages_unread: P.pagesHeldWords(), status_unread: P.statusHeldWords() };
  out.other = P.refusalWords({ error: 'no such mount', code: 'not-found' });
  out.success = P.refusalWords({ ok: true, code: 'records-unread', jobs: [] });
  return out;
};
const D = drive(passOf(UTILS));
const GEN = '«VibeSpace cannot read one of its saved lists right now — nothing was changed. Try again in a few minutes.»';
const word = (c) => (D && D[c] ? D[c].error : null);
ok(!!D && word('storage_unread') === '«VibeSpace cannot read its storage list right now — nothing was changed. Try again in a few minutes (it reads it again by itself).»'
  && word('tokens_unread') === '«VibeSpace cannot read its folder links right now — nothing was changed. Try again in a few minutes (it reads them again by itself).»'
  && /^«VibeSpace cannot read its plugins’ settings right now — nothing was changed/.test(word('plugins_unread') || '') && /^«Paused: a channels file could not be read/.test(word('store-blocked') || ''),
  'a held answer of the family is worded by its code, from the table: the storage list, the folder links, the plugins\' settings, the channels\' held files', D);
// r3284: the codes MOVED under the table (r3224 / r3233) answer their units' OWN sentence functions — a row re-pointed is red
const MOVED = ['providers_unread', 'pages_unread', 'status_unread'];
const movedOwn = (d) => !!d && MOVED.every((c) => !!d.own[c] && d[c].error === d.own[c] && d[c].held === d.own[c] && d[c].error !== GEN);
ok(movedOwn(D), 'the moved rows answer their units\' own sentences: providers_unread → providersHeldWords(), pages_unread → pagesHeldWords(), status_unread → statusHeldWords() — in the pass and in heldWordsOf', D && MOVED.map((c) => [c, D[c].error === D.own[c]]));
ok(!!D && ['TASK_GROUPS_UNREAD', 'records-unread'].every((c) => word(c) === GEN), 'a classed list hold with no row of its own (HELD_GENERIC) takes the ONE generic sentence — never the hub\'s English', D && { TASK_GROUPS_UNREAD: word('TASK_GROUPS_UNREAD'), records: word('records-unread') });
ok(!!D && word('frobs_unread') === HUB('frobs_unread', 'frobs.json').error, 'a code of that ending NOBODY classed keeps its own words through the step (the generic sentence never reaches an unjudged code — r3123)', D && D.frobs_unread);
ok(!!D && Object.keys(D).filter((k) => !['other', 'success', 'frobs_unread', 'own'].includes(k)).every((k) => D[k].said && /data folder/.test(D[k].said) && !/\.json|data folder|\(EIO\)/.test(D[k].error) && D[k].held === D[k].error),
  'the hub\'s own sentence is kept as `said` (the journal\'s), the page\'s carries no file name; heldWordsOf agrees with the pass', D);
ok(!!D && D.other.error === 'no such mount' && D.success.error === undefined && D.success.ok === true, 'another refusal passes as it came; an answer that is no refusal is not touched (a held code on a success is no refusal)', D && { other: D.other, success: D.success });

// r3123 (3): each code the census classes «left alone» keeps ITS OWN words through the step — the vault's unreadable key first
const LEFT_LEGS = [['key-unreadable', 'the vault key file .vault-key could not be read (EACCES) — unlock with the second password again'], ['proxy_credential_unreadable', 'the vault is locked — a person unlocks it, then starts the browser again'], ['unreadable', 'the read failed'], ['tabs_unreadable', 'the browser\'s tabs could not be read'], ['groups_unreadable', 'this conversation\'s groups could not be read'], ['store_unreadable', 'the grants could not be read']];
const leftThrough = (P) => (P ? LEFT_LEGS.map(([code, error]) => { const w = P.refusalWords({ error, code }); return { code, kept: w.error === error && w.said === undefined, held: P.heldWordsOf({ error, code }) }; }) : null);
const SK = leftThrough(passOf(UTILS));
ok(!!SK && SK.every((x) => x.kept && x.held === null), 'every code left alone keeps its own words through the step and heldWordsOf answers null for it — the vault\'s unreadable key, a proxy login, a bare «unreadable», a browser\'s tabs, a conversation\'s groups, a store worded by its own door', SK);

console.log('④ THE PHONE — the Files card says a held storage list');
const PH_KEEP = "fetchJson('/api/mounts').then((d) => ({ mounts: d && Array.isArray(d.mounts) ? d.mounts : [], held: !!(d && d.unread) }))";
const PH_SAY = `held.textContent = m.held ? t('${PHONE_SENT}') : '';`;
ok(PHONE.includes(PH_KEEP) && PHONE.includes(PH_SAY) && PHONE.includes('held.hidden = !m.held;'), 'the phone Files card keeps the list\'s `unread` and says the held list in one sentence under its chips (shown only while held)');

console.log('CONTROLS — each over a copy in memory, RED by name');
{
  const planted = new Map(SOURCES); planted.set('src/frobs.js', "res.status(503).json({ error: 'frobs gone', code: 'frob-gone' });\n");
  const P1 = census(heldCodesOf(planted), TABLE);
  ok(P1.red.some((r) => r.startsWith('frob-gone:')), 'CONTROL: a new 503 code with no row, no branch, not the pattern and not NOT_HELD is RED by name', P1.red);
  const planted2 = new Map(SOURCES); planted2.set('src/frobs2.js', "const HOLD = require('./store-read-hold.js');\nconst h = HOLD.create({ file, code: 'frob_bad', aside, words });\n");
  const P2 = census(heldCodesOf(planted2), TABLE);
  ok(P2.red.some((r) => r.startsWith('frob_bad:')), 'CONTROL: a new store-read hold created with a code of its own (not the pattern, no row) is RED by name', P2.red);
  const GSET = /\nconst HELD_GENERIC = new Set\(\[[^\]]*\]\);/.exec(UTILS)[0];
  const cut = tableOf(anchored(UTILS, GSET, GSET.replace("'TASK_GROUPS_UNREAD', ", ''), 'held-words: a classed list hold dropped'));
  const P3 = census(CODES, cut), E3 = endingCensus(ENDINGS, cut);
  ok(P3.red.some((r) => r.startsWith('TASK_GROUPS_UNREAD:')) && E3.red.some((r) => r.startsWith('TASK_GROUPS_UNREAD:')), 'CONTROL: a list hold dropped from HELD_GENERIC — its code is RED by name in both censuses (the 503s, the ending)', { P3: P3.red, E3: E3.red });
  const plantedE = new Map(SOURCES); plantedE.set('src/frobs3.js', "throw Object.assign(new Error('x'), { code: 'frob_unreadable', status: 409 });\n");
  const E4 = endingCensus(endingsOf(plantedE, TABLE.pattern), TABLE);
  ok(E4.red.some((r) => r.startsWith('frob_unreadable:')), 'CONTROL: a new code of that ending answered with ANOTHER status (409) and no class is RED by name (the census covers every status — r3123)', E4.red);
  const STEP = "HELD_GENERIC.has(c) ? heldGenericWords() : null; }";
  const today = leftThrough(passOf(anchored(UTILS, STEP, "c && HELD_CODE_RE.test(c) ? heldGenericWords() : null; }", 'held-words: the step as unit A had it (the pattern alone)')));   // stale-pins: kept — the step as unit A had it, planted as the RED control (r3123)
  ok(!!today && today.filter((x) => !x.kept).length >= 5 && !today.find((x) => x.code === 'key-unreadable').kept, 'CONTROL: the step as unit A had it (the pattern alone) rewords the codes left alone — the vault\'s unreadable key told as «one of its saved lists»: RED', today);
  const ROW = "  storage_unread: () => t('VibeSpace cannot read its storage list right now — nothing was changed. Try again in a few minutes (it reads it again by itself).'),   // mounts.json (src/mounts.js)\n";
  const D4 = drive(passOf(anchored(UTILS, ROW, '', 'held-words: a row cut')));
  ok(!!D4 && D4.storage_unread.error === GEN, 'CONTROL: the storage list\'s row cut — its own sentence is lost (the generic one stands in): the row\'s check above goes RED', D4 && D4.storage_unread);
  const FB = "  const fw = body && typeof body === 'object' && body.code && (body.error || body.ok === false) ? familyHeldWords(body.code) : null;";
  const D5 = drive(passOf(anchored(UTILS, FB, '  const fw = null;', 'held-words: the fallback cut')));
  ok(!!D5 && D5.storage_unread.error === HUB('storage_unread', 'mounts.json').error, 'CONTROL: the pass\'s fallback cut — the hub\'s English (the file\'s name, the read\'s error) reaches the page: RED', D5 && D5.storage_unread);
  const PROW = '  pages_unread: () => pagesHeldWords(),';
  const D6 = drive(passOf(anchored(UTILS, PROW, '  pages_unread: () => heldGenericWords(),', 'held-words: a moved row re-pointed')));
  ok(!!D6 && !movedOwn(D6) && D6.pages_unread.error === GEN, 'CONTROL: the pages\' row re-pointed at the generic sentence — the moved rows\' check above goes RED', D6 && D6.pages_unread);
  const PHX = anchored(PHONE, PH_SAY, "held.textContent = '';", 'held-words: the card\'s sentence cut');
  ok(!PHX.includes(PH_SAY), 'CONTROL: the Files card\'s sentence cut — ④ goes RED (a held list reads as no storage again)');
}

report();
