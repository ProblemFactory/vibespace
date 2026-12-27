#!/usr/bin/env node
// B-ae8c THE JOURNAL NAMES NO PERSON (主开发 r11492 / r11494 / r11577, lane bl-ci): a census of the hub's journal lines, read as TEXT
// (never run). THE LAW: a journal line names a storage, a profile, a machine or a conversation by its id or its code name, never by the
// name a person gave, never by a path under the data folder. WHY (r11494 (b)): two readers carry the journal's text off the machine —
// src/opslog.js (every console.log / warn / error copied to VIBESPACE_OPSLOG_DIR, a folder a fleet admin reads) and the incident ring of
// src/server/incident-wiring.js (the last console lines, into every incident bundle a person sends) — so what a line holds leaves the
// machine with them. No leg reads those two: they are the reason the census stands.
// THE SEAMS: the hub's SERVER-SIDE files are the import closure of server.js (src/agentd/ excluded: the device agent writes to its own
// files on its own machine). A journal line is: a console call (its optional form `console.warn?.(` too); a process.stdout / stderr
// write; a local writer named say / journal; a WRITER HANDED ON, called bare as `log(` (a module's { log } option, wired to the console
// by its caller); an INJECTED logger (log.warn(…), this.log(…), L.log.warn(…), their optional forms `log.warn?.(` — the browser
// keeper's seam, r11577 (c)); a LOCAL WRAPPER — a function of the file whose body hands ONE OF ITS OWN PARAMETERS, whole, to a seam as
// the text (the keeper's ledgerSay). Its call is read to its matching close (strings, templates and comments skipped: no line limit).
// A bare `warn(` / `note(` that is no local wrapper is A WRITER NOT PLACED: UNSEEN when what it hands carries a name.
// THE VALUES of a line: every ${…} of its templates, read whole to its matching brace (a helper's arguments inside it too); every value
// concatenated with +; every bare argument of the call (a line built in a variable first). A bare name is followed ONE HOP to its one
// declaration, read to the end of its statement (`const line = `…${h.name}…`;` then `console.log(line)`).
// A line is PERSON-GIVEN (a HIT, counted once a field) when a value carries one of THE CLOSED LIST BY NAME (FIELDS below). Otherwise it is
// THE BLIND SHAPE (r11494 (1), r11577 (2a)), UNSEEN, counted by its shape, held in the table, never green by silence: a value whose last
// part is name-shaped (name, label, title, display…), WHATEVER ITS RECEIVER; a bare name-shaped value (who too) not followed to a
// field; a call whose own name is name-shaped (labelOf, nameFor, titleOf, basename…); a bare argument the reader cannot follow (a
// parameter, a name declared twice or reassigned); a writer not placed; a call not closed. THE ONE SHORT LIST OF RECEIVERS PROVABLY NO
// PERSON'S (r11577 (2b)): an error's own `.name` (e, err, error, ex) and a class's `.constructor.name` — each planted both ways.
// THE ID TABLE (r11494 (a)): what stands in a line instead of the name — ID_TABLE below, one id a kind; an id that can hold a person's
// address is no id: it is on the closed list by its spelling (FIELDS 'an id built from an address').
// THE TABLE scripts/fixtures/journal-names-debt.json: ONE ROW A FILE {field: lines, 'unseen: <shape>': lines}, in ONE BLOCK A LANE; each
// lane's JOURNAL_NAMES_RATCHET [hits, unseen] only falls. RED: a file above its row (a NEW person-given or blind line) or with hits and
// no row; a row above its cured file (lower or remove the row in the commit that cures it); a lane's total that rises; a block of an
// unknown lane; a file in two blocks. Each owning lane cures its own files in small cuts (r11494 (2)).
// THE FOUR READS OF r11949 / r11951 / r11960 (what was always there and unseen, read now): (1) a LOCAL HELPER — a local function whose
// returned value is, or falls back from, a closed-list field IS that field at every call (hub-act-ask's machineOf), and (its extension)
// an object key filled from such a call carries it (k.machine); (2) EVERY DECLARATION — a name declared more than once, every declarator
// from a field, is that field (exit-proxy's machine = h.name || h.id in five functions; never a parameter); (3) A NAME WORD — a last part
// ending in Name, Label or Title is a HIT of its own field, except THE NAMED CODE LIST (NAME_WORD_CODE, each with its reason) and
// copyName and secondName (the path half's: UNSEEN with that reason). Rule 1 reads a helper's returns as CODE (a word inside a string is
// no field). AND r12017: (a) A LITERAL IS NO VARIABLE (true, false, null, undefined handed to a journal call: neither followed nor
// unseen); (b) EACH SEAM OF A LINE IS JUDGED (a line holding two journal calls was judged at its first alone). So the ledger ROSE ONCE,
// BY MEASUREMENT: a ratchet entry marked { measure } may rise — what it adds was always in the tree, never a new debt of a lane; every
// other entry only falls.
// THE BLOCK FORM (主开发 r11789, lane bl-windows — the scrub debt's own move form, scripts/test-start-scrub-debt.mjs ratchetMoves): rows
// leave one lane's block for another's EVERY COUNT AS IT STOOD, and both lanes' ratchet entries NAME the move as their last element, the
// giver's { move: '<id>', to: '<lane>' } and the taker's { move: '<id>', from: '<lane>' }; a rise that is no such move is red, and the
// census's total is the SUM OF THE BLOCKS (printed). HOW ANY LANE TAKES ITS OWN FILES: in ONE commit add the lane to LANES, move its
// files' rows into its own block, give it a first entry [0, 0] and the two named entries, then lower its rows as its cures land.
// AND r12103 (3), THE FALSE READS LEARNED (READ, each planted with its red): the scanners know a regex literal
// and a comment; a writer's own declaration is no journal call; a function's own parameter is the caller's value, never followed to a
// declaration elsewhere in the file; a part of a call's values is read as code (a template's words inside it are text). AND r12314 (3),
// LANE bl-windows' SURVEY'S SIGHT FIXES: a name-shaped call is read in each piece of a line's values alone (a part ending in a name
// word beside the next part's bracket was read as `name (…)`); the code-name tables gain claude-home.js's projDirOf (a helper) and
// usage-history.js's path.basename(file) (a call).
// AND r12922 / r12931 / r12933 / r12938, THE ADDRESS CLASS: the closed list gains AN ADDRESS (a typed target host, a public address,
// any .url, a bare host / hostname / address / addr / ip, an origin) — a site a person browsed, a host typed, a published address
// leaves the machine with the journal's text; a fifth read, THE TEST-ONLY READ (READ.test): a ternary's test and a guard's left side
// are no printed value (in a part, a followed declaration, a helper's return) — its bound: a name in ANY printed operand stays; and
// THREE TABLES the class reads, each entry counted and pinned (met exactly as many times as it admits): ADDRESS_KEPT (a part of a
// file kept with its reason: the hub's own loopback, a registry id in a field called host, an id out of a request's own path, the
// refused party's origin, the hub's own published address); ORIGIN_KINDS (an origin that is A KIND — a closed set of words the code
// itself assigns, proved by those assignments' literals and by every call's literal — is no address, in a part or a helper's
// return); a CODE_NAME_CALLS row (a call printing code names). A line's address hit goes only when EVERY part carrying it is an
// entry of its file; every other address line is a row of the table, its cut its lane's.
// AND r15041 / r15051, A PERSON'S OWN SENTENCE: the closed list gains a request body's note, text, message or prompt (SENTENCE_RE), its
// SIZE no hit; and a SEAM OF ONE FILE may be an arrow bound once (the pool engine's sayNobody, whose calls no rule read).
// AND r15183, A MOUNT'S FOLDER: the closed list gains a mount's folder on either machine (a record's mountpoint, remotePath, customPath, a
// push's opts.folder — MOUNT_FOLDER_RE) and the short name mp printed WHOLE; a line naming a folder LEFT on disk is KEPT (FOLDER_KEPT).
// AND 主开发 r13006, THE FIRST CUT OF AN ERROR'S MESSAGE: the runtime's own words for text it could not parse quote that text (a store
// file's or a reply's own words, a person's among them) and no door masks words. THE LAW: an error reaches the journal by its code, else
// its own name, never its message. A journal line printing a .message from a catch whose try block parses JSON (JSON.parse read as code)
// is UNSEEN with that reason («a parse error's message»), rows by file; the cure names the error by its code or name and the thing parsed
// by its store's word or its kind. 主开发 r13217 / r13221, TWO READS MORE: (a) THE FAULT ITSELF printed is its message too — its catch's own
// binding as a value (a template part, String(e), a bare argument, a fallback such as (e && e.code) || e), never as a test (e && …, e ? …,
// e.code); (b) AN ANSWERED PARSE: a JSON.parse inside an INNER try whose own catch hands nothing on (no throw there) is answered there, so
// the outer catch is no parse fault's catch (src/weekly-lanes-unfold.js: the manifest's parse, its catch the migration read's own refusal,
// a sentence naming the file and the way out, quoting no bytes). Its bound: a parse inside a helper the block calls, a promise's .catch,
// a fault the inner catch hands on THROUGH A VARIABLE (kept, thrown later) or BY A HELPER it calls (read as answered there), and the
// fault's .stack or toString() are not read here.
import './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (test-architecture §113)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';   // r14669 (1): the peopleDrop leg's red copy

const { ok, report } = checker({ whole: true });
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LANES = Object.freeze(['bl-ci', 'bl-jobs', 'bl-windows', 'card-door-in-chat', 'bl-accounts']);
// THE PICK-3 END STATE (lane bl-ci, 主开发 r12103 (2)): each lane's entries recomputed at its own record's point of the pick order (the census
// at every point read by the python twin, work/b-ae8c/pick3/), in that lane's own form; the census gaps' { measure } entry at its record's point.
// Two waits, said: the train tip's own table parts from its census by its four routed items (176/514 written, 175/519 counted), so
// lane bl-ci's trail takes its next entry at its first fall below both (record 3999); record 4040's one call is read until record
// 4044's table learns it (主开发 r12114 (2)): no entry for it, the next fall is the trail's.
// THE PICK-4 END STATE (lane bl-ci, 主开发 r12469 (4)), the same rule (work/b-ae8c/pick4c/, the closed list): every trail as the train tip wrote it, then each
// block's entries at each record's point in the list's order (each «after» mark kept) — records 4065's false reads and 4122's sight fixes a fall
// of the blocks they move; records 4082, 4083 and 4114's moves to lane bl-windows named by both lanes, every count as it stood at their point
// (the rows a record cures in the same commit included).
const JOURNAL_NAMES_RATCHET = Object.freeze({
  'bl-ci': Object.freeze([
    [176, 514],   // the train tip edf050acd's own last entry
    [175, 509],   // record 3999 (bl-chat-a-bae8c-transcript-service): the block after the pick
    [173, 508],   // record 4000 (lg-providers-bae8c-channels-engine): the block after the pick
    [156, 506, { move: 'r11789', to: 'bl-windows' }],   // record 4009: its files' rows move to lane bl-windows, every count as it stood
    [145, 499],   // record 4010 (nl-mounts-bae8c-cut-r11958): the block after the pick
    [138, 419],   // record 4015 (lg-rewind-B-ae8c-conversation-family): the block after the pick
    [131, 418],   // record 4016 (bl-scratch-bae8c-journal-names): the block after the pick
    [120, 401],   // record 4025 (card-door-in-chat-bae8c): the block after the pick
    [43, 370],   // record 4029 (hub-loop-stalls-bae8c-cut-on-edf050acd): the block after the pick
    [62, 356, { measure: 'r11960 / r12017' }],   // record 4032, the census gaps' reads, at its point of the pick: the ledger risen ONCE by measurement
    [54, 345, { move: 'r12089', to: 'bl-windows' }],   // record 4033: its files' rows move to lane bl-windows, every count as it stood
    [54, 339],   // record 4034 (lg-store-writes-bae8c-auto-resume): the block after the pick
    [47, 130],   // record 4037 (lg-vault-file-bae8c-three-cuts): the block after the pick
    [46, 130],   // record 4038 (lg-vault-file-bae8c-follow): the block after the pick
    [36, 109],   // record 4052 (bl-accounts-bae8c-journal-names): the block after the pick
    [33, 97],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4065 (bl-ci-census-false-reads), the block after it at its point of the pick — the false reads learned (r12103 (3)), each block's fall by them
    [32, 93],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4122 (bl-ci-census-sight-fixes), the block after it at its point of the pick — the sight fixes learned (r12314 (3)), each block's fall by them
    [32, 85, { move: 'r12223', to: 'bl-windows' }],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4082's files' rows move to lane bl-windows, every count as it stood at its point of the pick
    [14, 64, { move: 'r12279', to: 'bl-windows' }],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4083's files' rows move to lane bl-windows, every count as it stood at its point of the pick
    [14, 62, { move: 'r12447', to: 'bl-windows' }],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4114's files' rows move to lane bl-windows, every count as it stood at its point of the pick
    [14, 61],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4087 (lg-vault-file-sharemodel-hubmark-prevname), the block after it at its point of the pick
    [15, 61, { measure: 'r12922 / r12938' }],   // 2026-12-16, lane bl-ci, 主开发 r12922 / r12931 / r12933 / r12938 / r13006: record 4273 (THE ADDRESS CLASS) carried onto pick 4's capped dry tip 3138bb9be, its rows restated BY MEASUREMENT (python twin work/b-ae8c/addr/measure-table-base.py, rule for rule): ONE address line, browser-keeper.js's census's own reach (the key egress read in a ternary inside an array, said) — pick 4's cuts took every other address line of record 4273's base out; the test-only read moved no line; the kept parts (10, admitting 12 lines: codex-models.js's host the new one, a machine's registry id), the two kinds' parts (5, admitting 7) and the code-name call (1) met exactly
    [15, 60],   // 2026-12-18, the pick-6 end state (lane bl-ci, 主开发 r13669 (5) / r13706): record 4370 (lane lg-vault-file, records 4276 + 4279's train form (1)) — ws-create's pin line names no label a person gave: the block after it at its point of the pick, MEASURED at the dry tip f39402f9e by the python twin, rule for rule (its own entry [14, 60] was measured at fab9b46e5, before the address class's one carried hit)
    [8, 59],   // 2026-12-18, lane bl-ci (B-ae8c, 主开发 r13797): boot-restore.js's journal lines say the conversation by its id and the machine by its registry id (five names, the folder and a machine name out), and the walk's socket file names are a code-name call row: the file's row leaves the block, MEASURED at the slice by the python twin, rule for rule (15 / 60 → 8 / 59)
    [6, 59],   // 2026-12-19, lane lg-vault-file (B-ae8c's rest, 主开发 r14112 / r14114, on record 4430's tip): auto-resume says a wall's cap by its scope word (the stop fact's scopedName, a code word of the named list), the hand-over's end line names the lease by its own handle (desktop-handover-engine)
    [5, 57],   // 2026-12-20, lane lg-vault-file (B-ae8c's rest, the browser keeper's three, 主开发 r14381 / r14436, on record 4477's tip): finishOwed's owed list on the census's kept list (its egress mark a boolean printed as fixed words — read as an address by the file's egress name), the two display members (the fresh daemon's display key, the display session's X display) on the code-name member table — no product byte; the file's row leaves the block
    [5, 50],   // 2026-12-20, lane lg-vault-file (B-ae8c's rest, the second family nobody holds, 主开发 r14540, on usage-hold-road's tip): channel-store's seven are NO journal line of the hub — six calls of its own stamps-file appender named journal, one call of pauseDoorsOf's say callback whose two callers print only their own words — the NOT A SEAM list (two rows, each proved: the appender's body and file, the callers pinned); no product byte; the file's row leaves the block
    [5, 44],   // 2026-12-20, lane lg-vault-file (B-ae8c's rest, the third family nobody holds, 主开发 r14585, on channel-store's tip): secret-shapes' six are calls of the masking module's own COLLECTOR (sayer: a push of the trigger's head into the caller's said list, for the sender's answer) — the NOT A SEAM list's third row, kind collector, EXACT 16 calls, its three proofs (the maker pushes and never logs; say bound once from it; THE HEAD, NEVER THE VALUE); no product byte; the file's row leaves the block
    [5, 39],   // 2026-12-20/21, lane lg-vault-file (B-ae8c's rest, the fourth family nobody holds, 主开发 r14651, on the digest follow's tip): desktop-serve's four X-display members on the code-name member table (five rows), its one log of the backend fallback's line on DECLARED HERE (one row, its one seam, the sign-in's binding of the same name a finding); no product byte; the file's row leaves the block
    [5, 36],   // 2026-12-21, lane lg-vault-file (B-ae8c's rest, the fifth family nobody holds, on desktop-serve's tip): apps-ops-door's three are path.dirname of the operator door's own socket path (its fixed folder and name under the home: a path, the path half's), read as a name call only by «dirname» — one row of the code-name call table (3); no product byte; the file's row leaves the block
    [5, 31],   // 2026-12-21, lane lg-vault-file (B-ae8c's rest, name-shaped calls of four files of the block the release left as they were, a restatement of the ruled call-table form, on apps-ops-door's tip): path.basename of files the hub made — bridge-watch's dtach socket, browser-env's generated config, home-rename's store file, window-targets-engine's store files and a grab's image — one row each (five calls); no product byte; bridge-watch's and window-targets-engine's rows leave the block
    [5, 30],   // 2026-12-21, lane lg-vault-file (B-ae8c's rest, 主开发 r14758 (c), a product byte on the five-file unit's tip): vault-job-door's late read is said by WHICH look was late (its closed word) and the job by its id, never the folder of the program the card checks; the file's row leaves the block
    [5, 29],   // 2026-12-21, lane lg-vault-file (B-ae8c's rest, 主开发 r14762, on vault-job-door's tip): home-rename 192, the refused look's callback handing say the line homeGoneOnDisk formed, is the SECOND row DECLARED HERE (the callback's own parameter, the seam on the line that declares it) — the migration's journal is its admin's only instruction, its lines carry the old home's path and a runnable hint on purpose; the file's row leaves the block
    [5, 28],   // 2026-12-21, lane lg-vault-file (B-ae8c's rest, 主开发 r14758 (a), on home-rename's tip): browser-env's journalOnce is a SEAM OF ONE FILE (its twelve calls, the text argument alone judged) and its helper journal (664) NOT A SEAM (kind helper: no log call, every line formed inside it written through journalOnce) — the file's row leaves the block
    [0, 28],   // 2026-12-22, lane bl-accounts (B-ae8c, 主开发 r15041 / r15051, on record 4587's tip): a conversation's start says itself by its id and its machine by its registry id (ws-create's three folder lines and its created line's given name — the start's own record holds the folder under that id), and the pool's unplaced line names the provider by its key; ws-create's row leaves the block, the engine's keeps its three vendor words
    [0, 8],   // 2026-12-22, lane bl-accounts (B-ae8c, the names half of the debts book, 主开发 r15436 (3)): ten files leave the block, no word of the journal changed — a line handed whole through its own writer (mounts-plugins-wiring's seven tagged writers, machine-mounts' and csp-reports' no-sync word, runtime-boot's start lines), one declaration a name (cluster-presets, desktop-access, migrations), a text cutter and a comment that were no journal (channel-groups, user-state-ops), and the conversation's record file as a code-name call (session-stdout)
    [0, 6],   // 2026-12-22, lane bl-accounts (B-ae8c, 主开发 r15436 (3)): live-socket's bound stands apart from its writer, so its two fault lines are read where they are formed, and an error is said by its code, else its name; store-read-hold names a first write's leftover temp by its own file name, never its path — two files leave the block
    [0, 4],   // 2026-12-22, lane bl-accounts (B-ae8c, 主开发 r15436 (3)): the folder probe's two warnings (cwd-wait) name the step that asked — a start by its conversation's id, a vault run by its conversation, a storage's run by the storage's id — never the folder a person chose, as dirAt's have since r14865; the file's row leaves the block
    [0, 0],   // 2026-12-22, lane bl-accounts (B-ae8c, 主开发 r15452 (2)): a model cap's own word, the vendor's (Fable, 5h, 7d), never a name a person gave — four rows of the code-name member table (the pool engine's three wall lines, auto-cli's projection); no product byte; THE BLOCK IS EMPTY
  ]),
  'bl-jobs': Object.freeze([
    [0, 4],   // record 3998: its files' rows as they moved in from lane bl-ci's block
    [0, 0],   // record 3998 (bl-jobs-ae8c-jobs-procid): the block after the pick
  ]),
  'bl-windows': Object.freeze([
    [0, 0],   // the lane's first entry, its block empty (a move is never a lane's first entry)
    [17, 2, { move: 'r11789', from: 'bl-ci' }],   // record 4009: its files' rows moved in from lane bl-ci, every count as it stood
    [1, 1],   // record 4009 (bl-windows-bae8c-u1-machines-by-id): the block after the pick
    [9, 12, { move: 'r12089', from: 'bl-ci' }],   // record 4033: its files' rows moved in from lane bl-ci, every count as it stood
    [1, 12],   // record 4033 (bl-windows-bae8c-u2a-usage-hold-road): the block after the pick
    [1, 20, { move: 'r12223', from: 'bl-ci' }],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4082's files' rows moved in from lane bl-ci, every count as it stood
    [1, 12],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4082 (bl-windows-bae8c-u2b-account-spend), the block after it at its point of the pick
    [19, 33, { move: 'r12279', from: 'bl-ci' }],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4083's files' rows moved in from lane bl-ci, every count as it stood
    [2, 23],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4083 (bl-windows-bae8c-u3-identity-files), the block after it at its point of the pick
    [2, 25, { move: 'r12447', from: 'bl-ci' }],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4114's files' rows moved in from lane bl-ci, every count as it stood
    [2, 18],   // 2026-12-19, lane lg-vault-file (B-ae8c's rest, 主开发 r14112 / r14114): claude-oat-probe names a measurement variant by its binding variant (seven lines: a variant's code word, never a name-shaped value); its folder line (the version run's) stays
    [2, 7],   // 2026-12-20, lane lg-vault-file (B-ae8c's rest, the families nobody holds, 主开发 r14381 / r14436: usage-hold-road, on the keeper three's tip): its eleven name-shaped calls are path.basename of the road's OWN files — the ledger's month shards, a hold's disk files, its segments, folders and a machine's cursor by its registry id — three rows of the code-name call table (6 / 2 / 3), as usage-history.js's; no product byte; the file's row leaves the block
    [2, 6],   // 2026-12-21, lane lg-vault-file (B-ae8c's rest, the same restatement): vault-run-door's kept-aside copy, path.basename(to), one row of the code-name call table; no product byte; the file's row leaves the block
    [2, 1],   // 2026-12-22, lane bl-accounts (B-ae8c, the names half of the debts book, 主开发 r15436 (3)): four files leave the block, no word of the journal changed — catalog-pricing's collector is no journal, host-tokens says the kept-aside copy by its own file name under a word that says so, ledger-shape-notice's tagged writer hands its line whole, usage-history's shard is a code-name call
    [1, 1],   // 2026-12-22, lane bl-accounts (B-ae8c, 主开发 r15452 (3)): claude-oat-probe's version line was a false read — a name bound to a function called at once is read by what that function returns, and the folder its body runs the CLI in is no part of the line; no product byte; the file's row leaves the block
    [0, 0],   // 2026-12-22, lane bl-accounts (B-ae8c, 主开发 r15452 (2) / (4)): weekly-lanes-unfold's model-cap word is the vendor's (one row of the code-name member table), and port-forward's killed listener keeps its whole folder (r11931) by a row of the kept-folder table; no product byte; THE BLOCK IS EMPTY
  ]),
  'card-door-in-chat': Object.freeze([
    [11, 17],   // record 4025: its files' rows as they moved in from lane bl-ci's block
    [0, 2],   // record 4025 (card-door-in-chat-bae8c): the block after the pick
    [0, 0],   // 2026-12-22, lane bl-accounts (B-ae8c, 主开发 r15452 (5)): server.js's two crash lines stay whole, each a declared row by that word — the machine's forensic record, read on the machine alone; no product byte; THE BLOCK IS EMPTY
  ]),
  'bl-accounts': Object.freeze([
    [10, 21],   // record 4052: its files' rows as they moved in from lane bl-ci's block
    [0, 1],   // record 4052 (bl-accounts-bae8c-journal-names): the block after the pick
    [0, 0],   // 2026-12-15, the pick-4 end state (lane bl-ci, 主开发 r12469 (4)): record 4065 (bl-ci-census-false-reads), the block after it at its point of the pick — the false reads learned (r12103 (3)), each block's fall by them
  ]),
});
// THE MOVE's CHECK (the scrub debt's ratchetMoves, word for word in its rules): an entry's numbers, and its move when it names one
const moveOf = (e) => { const x = Array.isArray(e) ? e[e.length - 1] : null; return x && typeof x === 'object' && typeof x.move === 'string' ? x : null; };
const nums = (e) => (Array.isArray(e) ? e.filter((x) => typeof x === 'number') : []);
// an entry marked { measure } may rise (r11960 / r12017: the ledger rose ONCE by what was always there) — the pick's merge of the two forms
const measured = (e) => { const x = Array.isArray(e) ? e[e.length - 1] : null; return !!(x && typeof x === 'object' && typeof x.measure === 'string'); };
const ratchetMoves = (ratchet) => {
  const bad = [], byId = new Map();
  for (const [lane, R] of Object.entries(ratchet)) (R || []).forEach((e, i) => {
    const t = moveOf(e), dd = i ? nums(e).map((v, j) => v - nums(R[i - 1])[j]) : null;
    if (t) { if (!byId.has(t.move)) byId.set(t.move, []); byId.get(t.move).push({ lane, i, t, d: dd }); }
    else if (dd && dd.some((x) => x > 0) && !measured(e)) bad.push(`lane ${lane}'s ratchet rises at entry ${i + 1} (${nums(R[i - 1]).join('/')} → ${nums(e).join('/')}) — a rise that is not a move`);
  });
  for (const [id, at] of byId) {
    const taker = at.filter((x) => x.t.from), giver = at.filter((x) => x.t.to);
    if (at.length !== 2 || taker.length !== 1 || giver.length !== 1) { bad.push(`move ${id}: named by ${at.map((x) => `lane ${x.lane} entry ${x.i + 1}`).join(', ')} — a move is named once by the lane it leaves (to:) and once by the lane it joins (from:)`); continue; }
    const [a] = taker, [g] = giver;
    if (a.t.from !== g.lane || g.t.to !== a.lane) bad.push(`move ${id}: lane ${a.lane} says from ${a.t.from}, lane ${g.lane} says to ${g.t.to} — not each other`);
    else if (!a.d || !g.d) bad.push(`move ${id}: lane ${!a.d ? a.lane : g.lane}'s first entry — a move needs an entry before it in both lanes`);
    else if (a.d.length !== g.d.length || a.d.some((x, j) => x < 0 || x !== -g.d[j])) bad.push(`move ${id}: lane ${a.lane} rises ${a.d.join('/')}, lane ${g.lane} falls ${g.d.map((x) => -x).join('/')} — a move carries every count as it stood`);
  }
  return bad;
};
const ID_TABLE = Object.freeze({
  conversation: 'the conversation\'s id (its session id)',
  machine: 'the machine\'s id (its host id)',
  profile: 'the profile\'s id',
  mount: 'the mount\'s id',
  account: 'the account ROW\'s own id',
});
/** r12922 / r12938: AN ADDRESS — the five word families (a typed target host; a public address; any .url; a bare host, hostname,
 *  address, addr or ip, never an object key; an origin, never an object key) */
const ADDRESS_FIELD = 'an address';
const ADDRESS_RE = /\b(?:lanTarget|targetHost|typedHost|remoteHost)\b|\btarget\.(?:host|addr|address)\b|\b(?:publicUrl|publicAddress|publicHost|externalUrl|remoteAddress|clientIp|peerAddress)\b|\b(?:r|res|pub|published)\.url\b|\.url\b|(?<![\w$.])(?:host|hostname|address|addr|ip)(?![\w$])(?!\s*:)|(?<![\w$])origin(?![\w$])(?!\s*:)|\.origin\b|\bOrigin\b/;
/** 主开发 r15041 / r15051 (B-ae8c, lane bl-accounts): A PERSON'S OWN SENTENCE — a request body's note, text, message or prompt, whole or cut
 *  (the incident report's line printed the note's first 80 characters, and the ring copies it into every later bundle). ITS SIZE IS NO
 *  SENTENCE: a mention inside one of the size forms is read as the interp census reads them (I_LENGTH_FORMS, scripts/
 *  test-record-clear-census-interp.mjs: x.length, String(x).length, Buffer.byteLength(x), each with or without its empty fallback); a cut
 *  printed beside a size is still the sentence. Its bound: a body taken apart first (const { note } = req.body), a body under another
 *  name, a size after another call (x.trim().length, read as the sentence). */
const SENTENCE_RE = /(?<!\bbyteLength\(\s*(?:String\(\s*)?(?:[\w$]+\??\.)?)\bbody\??\.(?:note|text|message|prompt)\b(?!(?:\s*(?:\|\||\?\?)\s*"")?\s*\)*\s*\??\.length\b)/;
/** 主开发 r15183 (B-ae8c, lane bl-storage): A MOUNT'S FOLDER — where a storage or a machine's folder is mounted, and the folder it shows: a
 *  person picks it, or it is made of the name a person gave. Read by the words the records keep it under (mountpoint, remotePath,
 *  customPath) and a push's opts.folder; never an object key or a call. ITS SHORT NAME mp is read only as a WHOLE printed value or bare
 *  argument (MOUNT_SHORT_RE, no entry of FIELDS): other files bind mp to other things (the pool engine's pressed member), and a mount's
 *  words made from it (mount-health-watch's placeWords(mp)) name no folder. Its bounds: a folder computed where it is printed
 *  (this.pathOf(m)), one under another name (dest, abs, a text built first, e.params.mp), a line said through a chosen writer
 *  ((say || …)(…)). A folder handed to a local wrapper is read, printed or not. */
const MOUNT_FIELD = 'a mount\'s folder';
const MOUNT_FOLDER_RE = /\.(?:mountpoint|remotePath|customPath)\b|(?<![\w$.])(?:mountpoint|remotePath|customPath)(?![\w$])(?!\(|\s*:)|\bopts\.folder\b/;
const MOUNT_SHORT_RE = /^mp$/;
const FOLDER_FIELD = 'a folder a person chose', FOLDER_RE = /\bcwd\b/;   // r15452 (4): named, so the kept-folder table can serve it
const FIELDS = Object.freeze([
  ['conversation name/title', /\b(?:session|sess|s|entry|conv|conversation|target)\.(?:name|title)\b|\bsessionName\b/],
  ['machine name', /\b(?:h|host|hostRec|remote|peer|machine|hostEntry)\.(?:name|label)\b|\bhostName\b/],
  ['profile label', /\b(?:profile|prof|pr)\.(?:label|name)\b|\bprofileLabel\b|\bprofileName\b/],
  ['storage (account) name', /\b(?:into|from|acct|account|member|row)\.name\b|\baccountName\b/],
  ['a name looked up by id', /\bnameOf\(/],
  ['a person address', /\b(?:email|emailAddress)\b|\.email\b|\bmailbox\.self\b|\b(?:auth|me)\.user\b/],
  ['Task Group title', /\b(?:group|tg|taskGroup)\.(?:title|name)\b|\bgroupTitle\b/],
  ['channel conversation title', /\b(?:channel|chan|thread|chat|room)\.(?:title|name)\b|\bchannelName\b|\bthreadTitle\b|\bchatName\b/],
  ['mount name', /\b(?:mount|mt)\.(?:name|label)\b|\bmountName\b|\blentName\(/],
  [FOLDER_FIELD, FOLDER_RE],
  ['an id built from an address', /\b(?:emailKey|keyOfEmail|loginName|lookupName|fileOfEmail|emailFile)\b/],
  [ADDRESS_FIELD, ADDRESS_RE],
  ['a person\'s own sentence', SENTENCE_RE],
  [MOUNT_FIELD, MOUNT_FOLDER_RE],
]);
const NAME_PART = '(?:name|label|title|display|displayName|nick|nickname)';
const NAME_SHAPED = /^(?:who|name|label|title|display|displayName|nick|nickname)$/;   // a BARE name-shaped value (who too)
const NAME_MEMBER = new RegExp(`((?:[A-Za-z_$][\\w$]*\\??\\.)*[A-Za-z_$][\\w$]*)\\??\\.${NAME_PART}\\b`, 'g');
const NAME_CALL = /(?<![\w$])((?:[A-Za-z_$][\w$]*)?(?:[Nn]ame|[Ll]abel|[Tt]itle)(?:Of|For)?)\s*\(/g;
// r11951 / r11960 RULE 3, A NAME WORD: a last part ending, in camel case, in Name, Label or Title (fromName, toName, poolName …) and not on
// the closed list by its spelling is a HIT of its own field. THE CODE WORDS of that shape the tree holds are a NAMED LIST here, each with
// its reason; a NEW word of that shape outside the list reads as a hit — nobody exempts by silence. copyName is the path half's.
const NAME_WORD_FIELD = 'a field ending in a name word';
const CAMEL_RE = /(?<![\w$])((?:[A-Za-z_$][\w$]*\??\.)*)([a-z][\w$]*(?:Name|Label|Title))\b(?!\s*\()/g;
const NAME_WORD_CODE = Object.freeze({
  sockName: "the dtach socket's file (cw-<id>)",
  logName: "a row's fixed label («browser CLI»)",
  hookEventName: 'a hook event («PreToolUse»)',
  isConvName: 'a predicate over a key',
  serverName: "a relay's fixed name («VNC server»)",
  sameName: 'a count',
  toolName: "a program's name (a root-owned tool)",
  scopedName: "a usage cap's scope word, the vendor's own (a model family's weekly cap, «Fable»): the cap a wall met — never a person's (B-ae8c, lane lg-vault-file: src/server/auto-resume.js)",
});
const NAME_WORD_PATH = Object.freeze({
  copyName: "an aside copy's file path — the path half's, masked at the journal's two doors",
  secondName: "a temp file's path a first write left behind (store-read-hold) — the path half's",
});
/** 主开发 r12027 (1): A CODE NAME READ AS A PERSON'S — ONE table, file · local helper · reason: a helper whose value is a CODE name
 *  through a field called name. The product is right and is not bent to the census; such a helper is no field (rule 1 does not
 *  carry it). Counted and pinned: an entry that meets nothing (its file holds no such helper, or the helper returns no field) is RED.
 *  A row lands WITH the commit that brings its helper: the first is lane card-door-in-chat's cut, src/store-writer.js's storeWordOf
 *  (a store's own code name through its field called name), which the train's tip does not hold yet. */
const CODE_NAME_HELPERS = Object.freeze({
  'src/store-writer.js': Object.freeze({ storeWordOf: "a store's own code name (channels, session-meta …) through its field called name; the file's path when the store has none (lane card-door-in-chat's cut, record 4025)" }),
  'src/harnesses/claude-home.js': Object.freeze({ projDirOf: "the CLI's projects folder name for a working folder — the WHOLE path, every character but a letter or a digit made '-' (a whole path, which B-ae8c keeps); rule 1 read it as the folder field because its parameter is called cwd (lane bl-windows' survey, 主开发 r12314 (3))" }),
});
const codeNameMet = new Set();   // «file helper» of every table entry the census met (filled by judgeText)
/** 主开发 r12113: A CODE NAME BY A CALL — the twin table for a CALL the census reads as «a name-shaped call»: file · the call's own text
 *  (its receiver, its name and its arguments, blanks dropped) · reason. The census learns THAT call in THAT file — never a general
 *  rule (the last part of a person's own folder, path.basename of it, leaves the machine whole past the doors). Counted and pinned:
 *  an entry says how many calls it ADMITS (主开发 r12114 (3)): the census meets it exactly that many times, a call more of the same
 *  text is read UNSEEN as before (a later line printing another folder by the same words is no pass), a call fewer is RED (lower
 *  the entry). A call met more than once in ONE line's parts (a nested template's part repeats it) is met once for that line, as a
 *  member is (r14651): the line is what a row admits. */
const CODE_NAME_CALLS = Object.freeze({
  'src/server/boot-restore.js': Object.freeze({ 'path.basename(n)': Object.freeze({ calls: 1, why: "a hub socket's own file name in the walk's unanswered list (the [boot] line of sockets no walk can carry): a name the hub made for its socket, never a name a person gave (B-ae8c, 主开发 r13797, lane bl-ci)" }) }),
  'src/server/vault-paste-door.js': Object.freeze({ 'P.intoOf(q.target)': Object.freeze({ calls: 1, why: "a field target's row and field name (P.intoOf): code names — read as an address only because another object of the file carries a login site under the key target (主开发 r12938)" }) }),
  'src/server/session-stdout.js': Object.freeze({ 'path.basename(fp, "")': Object.freeze({ calls: 2, why: "a conversation's record file, <its id>.json, said without its ending (const keys = …, sock = path.basename(fp, '.json'): read as a name call through the statement that binds keys) — the conversation's code name, never a name a person gave (B-ae8c, lane bl-accounts); a string of the call's arguments is read as \"\"" }) }),
  'src/usage-history.js': Object.freeze({ 'path.basename(sh)': Object.freeze({ calls: 1, why: "a ledger shard's own file name, events-YYYY-MM.ndjson, checked by its pattern where the line prints it (the stopped commit's read handle) — a month the ledger made, a code name (B-ae8c, lane bl-accounts)" }), 'path.basename(file)': Object.freeze({ calls: 1, why: "a ledger shard's own file name, events-YYYY-MM.ndjson — a month the ledger made, a code name (the read handle's close line; lane bl-windows' survey, 主开发 r12314 (3))" }), 'path.basename(shard)': Object.freeze({ calls: 1, why: "a ledger shard's MONTH, its file name events-YYYY-MM.ndjson cut to YYYY-MM (.slice(7, 14)): a month the ledger made, a code name (the append's size line, record 4181 of lane lg-providers; the pick-4 end state, lane bl-ci, 主开发 r12951)" }) }),
  'src/module-guard.js': Object.freeze({ 'path.basename(String(request))': Object.freeze({ calls: 1, why: "the base name of the module being loaded — its own require request (a file of the install, a package's name): a code name; never the path of an open made inside its body, which can carry a name a person gave (主开发 r13692 (3), lane hub-loop-stalls: the loader guard's rescue line)" }) }),
  'src/server/browser-keeper.js': Object.freeze({ 'path.basename(String(dir))': Object.freeze({ calls: 1, why: "the lock line's folder: the last part of the profile's OWN folder, a code name the keeper made (主开发 r12113: the product is not bent to please the census)" }) }),
  'src/server/bridge-watch.js': Object.freeze({ 'path.basename(o.socket)': Object.freeze({ calls: 1, why: "an orphaned dtach attach client's socket file name (cw-<id>: the socket the hub made for a session; BL.orphanAttachVerdict's socket under SOCKETS_DIR) — a code name, never a name a person gave (B-ae8c, lane lg-vault-file)" }) }),
  'src/server/browser-env.js': Object.freeze({ 'path.basename(p)': Object.freeze({ calls: 1, why: "the generated browser config's own file name (n = path.basename(p), the config the hub writes for a conversation's browser) — a code name the hub made" }) }),
  'src/server/home-rename.js': Object.freeze({ 'path.basename(f)': Object.freeze({ calls: 1, why: "a store's own file name the home rename rewrites (a session meta <id>.json or a data store the hub keeps) — a code name the hub made" }) }),
  'src/server/vault-run-door.js': Object.freeze({ 'path.basename(to)': Object.freeze({ calls: 1, why: "the kept-aside copy's own file name (a stamped name the door makes in data/ for a store that did not parse) — a code name the hub made" }) }),
  'src/server/window-targets-engine.js': Object.freeze({
    'path.basename(x)': Object.freeze({ calls: 1, why: "a store file of the window targets not on disk yet (the files the share act's writer holds) — a code name the hub made" }),
    'path.basename(file)': Object.freeze({ calls: 1, why: "a revoked grab's own image file (the screenshot file the grab wrote under the hub's folder) — a code name the hub made" }),
  }),
  'src/server/apps-ops-door.js': Object.freeze({ 'path.dirname(sock)': Object.freeze({ calls: 3, why: "the operator door's own socket folder, read through sock's one declaration (const sock = socketPath(home), dir = path.dirname(sock)): socketPath is the home's fixed door folder and socket name (DOOR_DIR_REL, SOCKET_NAME) — a path, the path half's (masked at the journal's doors), never a name a person gave; read as a name call only because dirname ends in «name» (B-ae8c, lane lg-vault-file, 主开发 r14381)" }) }),
  'src/usage-ledger-dedup.js': Object.freeze({ 'path.basename(shard)': Object.freeze({ calls: 1, why: "a ledger shard's own file name, events-YYYY-MM.ndjson — a month the ledger made, a code name (the line of an append that has waited past its bound: B-574d, lane bl-accounts)" }) }),
  'src/usage-hold-road.js': Object.freeze({
    'path.basename(shard)': Object.freeze({ calls: 6, why: "a ledger shard's own file name, events-YYYY-MM.ndjson — a month the ledger made, a code name (its index read, its remedy, its shape wait: B-ae8c, lane lg-vault-file, 主开发 r14381)" }),
    'path.basename(df)': Object.freeze({ calls: 2, why: "a hold's own disk file, events-YYYY-MM~<the machine's registry id>.<generation>.ndjson (HOLD_NAME_RE) — a name the hold road made (its mark's removal, an older generation's set)" }),
    'path.basename(file)': Object.freeze({ calls: 3, why: "a file or folder the road made itself — a hold's segment or its folder (_holdIO's wait), a shard (dedupShard's), a machine's usage cursor named by its registry id (_writeHostCursor's)" }),
  }),
});
const codeCallMet = new Map();   // «file call» → how many times the census met it (filled by judgeText)
/** 主开发 r14121 / r14436 (4), lane lg-vault-file: A CODE NAME BY A NAME-SHAPED MEMBER — the twin of the call table for a MEMBER the
 *  census reads as «a name-shaped value» (its last part display, name, label …, whatever its receiver): file · the member's own text
 *  (its receiver chain and its last part, blanks dropped) · how many times it is met · why. A ROW MAY BE ONLY A CODE NAME OF THE
 *  MACHINE's OWN (a display's number or word, a socket the hub made) — NEVER A NAME A PERSON GAVE. The census learns THAT member in
 *  THAT file, never a general rule. Counted and pinned as the call table: met exactly as many times as it admits; one more of the
 *  same text is UNSEEN as before, one fewer is RED (lower the entry). Ten rows (主开发 r14436: two; r14651: three; r15452: five), no more without a
 *  ruling. A member met more than once in ONE line's values is met once for that line (the line is what the row admits). */
const CODE_NAME_MEMBERS = Object.freeze({
  'src/server/browser-keeper.js': Object.freeze({
    'nrec.display': Object.freeze({ members: 1, why: "the fresh daemon's display as ONE comparable word (src/browser-display.js displayKey: the display's kind, its socket, the platforms it offers, whether its Xvfb is) — a fact of the machine's own display, never a name a person gave" }),
    'rec.displaySession.display': Object.freeze({ members: 1, why: "the display session's X display (its number, :NN) the attach road's Chrome runs on — the display keeper's own, never a name a person gave" }),
  }),
  'src/desktop-serve.js': Object.freeze({   // 主开发 r14651: each the X display an app runs on — built by the product as a colon and the X server's own number (src/desktop-display.js 626 and 733), set on the record from the recipe's result or a part's facts (desktop-serve.js 1288, 1303), an adopted record's from the keeper's own record
    'lv.target.display': Object.freeze({ members: 1, why: "the X display the launched app's attached instance runs on (':' and the X server's own number, src/desktop-display.js 626 / 733; set at desktop-serve.js 1288 / 1303) — a code name of the machine's own, never a name a person gave, never an address" }),
    'rec.display': Object.freeze({ members: 2, why: "an app record's X display, ready and adopted (':' and the X server's own number, src/desktop-display.js 626 / 733; set at desktop-serve.js 1288 / 1303, an adopted record's from the keeper's own record) — a code name of the machine's own, never a name a person gave, never an address" }),
    'other.display': Object.freeze({ members: 1, why: "the X display the app's other instance runs on (':' and the X server's own number, src/desktop-display.js 626 / 733; set at desktop-serve.js 1288 / 1303) — a code name of the machine's own, never a name a person gave, never an address" }),
  }),
  // 主开发 r15452 (2): A MODEL CAP's OWN WORD — the vendor's word for a model or a window (Fable, 5h, 7d), read out of a reading, a banner or
  // a rejection; never a name a person gave
  'src/server/usage-pool-engine.js': Object.freeze({
    'v.name': Object.freeze({ members: 1, why: "an unscoped weekly rejection's verdict: the vendor's word for the model whose cap spoke (quota-model's scoped limit)" }),
    'lane.name': Object.freeze({ members: 1, why: "a model-cap rejection's lane: the vendor's word for the model the cap is of" }),
    'hit.name': Object.freeze({ members: 1, why: "a banner's scoped hit: the vendor's word for the model the banner names, lower case" }),
  }),
  'src/server/auto-cli-loop.js': Object.freeze({
    'it.pj.label': Object.freeze({ members: 1, why: "the projection's window by the vendor's word (5h, 7d, or the model a cap is of)" }),
  }),
  'src/weekly-lanes-unfold.js': Object.freeze({
    'lane.name': Object.freeze({ members: 1, why: "the re-derived model-cap lane: the vendor's word for the model the cap is of" }),
  }),
});
const codeMemberMet = new Map();   // «file member» → how many times the census met it (filled by judgeText)
/** 主开发 r14540 (B-ae8c, lane lg-vault-file): NOT A SEAM — a call the seam rule reads as a journal line BY ITS NAME ALONE (a bare
 *  say( / journal( / log() whose function writes NO line of the hub's journal. A ROW IS EXACT AND READ BY 主开发: the file, the call's
 *  own name, the EXACT number of calls, and why; A NEW ROW IN ANY LATER UNIT NEEDS 主开发's WORD. Counted and pinned as the call table
 *  (met exactly as many times as it admits; one call more is a seam as before; one fewer is RED). Each row PROVES its kind:
 *  - 'data-file': the file's own local function of that name APPENDS the named data file (an open / append of it, and a write) and
 *    holds exactly `logs` log calls of the hub, none carrying the function's parameters or the bytes it builds (`bytes`) — a body
 *    that gains a log call, or hands its keys to one, is RED;
 *  - 'callback': the call's function is the PARAMETER of `of`, and the row PINS `of`'s callers by file and callback name — every
 *    call of `of` in the hub's files, counted; a third caller, another callback, or a callback that hands its argument to any call
 *    (a journal line among them) is RED;
 *  - 'collector' (主开发 r14585): the call's function is the module's own COLLECTOR — `maker`'s returned function pushes into the
 *    caller's own list and holds no log call; the file binds the name only as a parameter or ONCE as `const <name> = <maker>(…)`;
 *    and THE HEAD, NEVER THE VALUE: each call stands under «if (<name>)» / «if (<name> && …)» in its own statement and hands the
 *    collector one of these FORMS only — a string literal, a template, a name (a pattern's captured group, a head handed by a
 *    helper), «<name> + ':'», or a text.slice(…) — never a replace callback's whole match (its first parameter) nor a name bound to
 *    an exec's whole match; the helpers that hand a head (`heads`) hand their callback the same forms. AND ITS ARGUMENTS PINNED (主开发
 *    r14624): the form check admits a bare name and cannot tell a pattern's captured head from a captured value, so the row pins a
 *    DIGEST of its calls' argument texts (sha256 of them, in their order, one a line): ANY edit of an argument is RED until 主开发 reads
 *    the row again (and the digest is restated with that read);
 *  - 'helper' (主开发 r14758 (a)): the call's function is the file's own local helper that FORMS its lines inside and writes them only
 *    through a seam of that file (FILE_SEAMS) — the helper's body holds no log call of its own, and the lines are judged where formed. */
const NOT_A_SEAM = Object.freeze({
  'src/channel-store.js': Object.freeze({
    journal: Object.freeze({ calls: 6, kind: 'data-file', appends: 'stampsLog', logs: 1, bytes: Object.freeze(['b', 'lineOf']), why: "the store's own stamps file (stampsLog, poll-stamps.log): one JSON line a key, the key and its stamps, appended by fs.writeSync — a data file of the store, never the hub's journal; its one log call is its own write failure (the file's name and the error's code)" }),
    say: Object.freeze({ calls: 1, kind: 'callback', of: 'pauseDoorsOf', callers: Object.freeze({ 'src/server/channels-engine.js': 'sayPaused', 'src/server/groups-engine.js': 'sayPausedDoor' }), why: "pauseDoorsOf's own parameter, the caller's callback, handed a held door's method name (a key of the api: a code name); its two callers print only their own words — channels-engine's sayPaused takes no argument, groups-engine's sayPausedDoor compares the door's code name" }),
  }),
  'src/server/browser-env.js': Object.freeze({
    journal: Object.freeze({ calls: 1, kind: 'helper', writesThrough: 'journalOnce', why: "browser-env's own helper journal(key, res, …): it hands objects (the conversation's browser key, the decision's result), no words; every line it writes is formed INSIDE it from fields of res and goes out through journalOnce(reason, line) — a seam of this file, judged where each line is formed (主开发 r14758 (a), lane lg-vault-file)" }),
  }),
  'src/secret-shapes.js': Object.freeze({
    say: Object.freeze({ calls: 16, kind: 'collector', maker: 'sayer', heads: Object.freeze(['redactUserinfo', 'redactQuery']), argsDigest: '2a2f91d424e98f21cb8f4cb9ad6e2c50f081339ffdbc95361a43855a3589c520', why: "the masking module's own collector of what triggered each mask (sayer: a push of the trigger's head — trimmed, capped by SAID_LEN and SAID_MAX, each once — into the CALLER's said list, for the sender's own answer); redactSecrets binds it once, every other say is a parameter handed it; each call hands a head as written or a fixed phrase, never the value masked (主开发 r14585, lane lg-vault-file); its sixteen argument texts are pinned by their digest — any edit of one is RED until 主开发 reads the row again (r14624)" }),
  }),
});
const notSeamMet = new Map();   // «file name» → how many times the census met it (filled by judgeText)
/** 主开发 r14758 (a) (B-ae8c, lane lg-vault-file): A SEAM OF ONE FILE — a local function of that file that writes the hub's journal by
 *  another name (its line handed on to a seam inside it): every call of it is a seam of that file, and ONLY its text argument (`textArg`,
 *  0-based) is judged — what it prints; a dedupe key beside it is never printed. Counted and pinned (exactly `calls` calls on its code lines)
 *  and PROVED: the file's local function hands its text parameter to a seam of the hub in its body. A row is read by 主开发. */
const FILE_SEAMS = Object.freeze({
  'src/server/browser-env.js': Object.freeze({ journalOnce: Object.freeze({ textArg: 1, calls: 14 /* the thirteenth and fourteenth, row B-f36a: a project's folder, and the disk of the browser files, that did not answer — the key and fixed words */, why: "browser-env's journal of the browser's decisions, a line once a reason a while: journalOnce(reason, line) writes [browser] line through log.warn; the reason is its dedupe key, never printed" }) }),
  'src/server/usage-pool-engine.js': Object.freeze({ sayNobody: Object.freeze({ textArg: 0, calls: 5, why: "the eviction's word for a conversation whose member no record can name, said once a link: sayNobody(line) puts its line inside the [pool] auth-failure line; three of the four calls it had then printed an account's given name and no rule read them (B-ae8c, lane bl-accounts, 主开发 r15041 / r15051); the fifth is fixed words, no value (B-b189)" }) }),
});
const fileSeamMet = new Map();   // «file name» → how many calls of the file's seam the census judged (filled by judgeText)
/** a FILE_SEAMS row's proof: the file's local function hands its text parameter to a hub seam in its body → { ok, why }. B-ae8c (主开发
 *  r15051): the function may be an ARROW with a block, bound ONCE in the file as a const (two of that name are no proof); the seam's
 *  argument is read as CODE — the parameter's name as an English word of the line is no hand-over */
function fileSeamHolds(text, name, row) {
  const t = String(text || ''), fnAt = new RegExp(`\\bfunction\\s+${name}\\s*\\(`).exec(t), arrows = [...t.matchAll(new RegExp(`\\bconst\\s+${name}\\s*=\\s*\\(`, 'g'))];
  if (!fnAt && arrows.length > 1) return { ok: false, why: `${name} is bound ${arrows.length} times: which one its calls reach is not read` };
  const m = fnAt || arrows[0];
  if (!m) return { ok: false, why: `no local function ${name}` };
  const [params] = callFrom(t, m.index + m[0].length - 1), ps = splitTop(params.slice(1, -1)).map((x) => x.trim().split('=')[0].trim());
  let at = m.index + m[0].length - 1 + params.length;
  if (!fnAt) { const ar = /^\s*=>/.exec(t.slice(at, at + 40)); if (!ar) return { ok: false, why: `${name} is bound to no arrow` }; at += ar[0].length; }
  const body = bodyOfFn(t, at) || '', tp = ps[row.textArg];
  const handed = tp && logCallsIn(body).some((c) => reNm(tp).test(codeOnly(c)));
  return handed ? { ok: true, why: `${name} hands its ${tp} to a seam of the hub` } : { ok: false, why: `${name}'s body hands its text parameter (${tp || '?'}) to no seam` };
}
/** a 'helper' NOT A SEAM row's proof: the file's local helper holds no log call of its own and writes through the named file seam */
function helperHolds(text, name, row) {
  const m = new RegExp(`\\bfunction\\s+${name}\\s*\\(`).exec(String(text || ''));
  if (!m) return { ok: false, why: `no local function ${name}` };
  const [params] = callFrom(text, m.index + m[0].length - 1), body = bodyOfFn(text, m.index + m[0].length - 1 + params.length) || '';
  const own = logCallsIn(body).length, through = (body.match(new RegExp(`(?<![\\w$.])${row.writesThrough}\\(`, 'g')) || []).length;
  return own === 0 && through > 0 ? { ok: true, why: `${name} holds no log call of its own, writes ${through} line(s) through ${row.writesThrough}` } : { ok: false, why: `${name}: ${own} log call(s) of its own, ${through} through ${row.writesThrough}` };
}
/** 主开发 r14651 (B-ae8c, lane lg-vault-file): DECLARED HERE — a bare name a seam hands that the census cannot follow (the file
 *  declares it more than once), read by the ONE declaration named here: file · the name · the exact text of that declaration · the
 *  seam's line counted from it (`next`: 1 = the line after) · why. THE ROW ADMITS THAT ONE SEAM AND NO OTHER: a seam handed the name
 *  anywhere else in the file stays a finding (unseen, red by name), and the declaration's text changed or moved leaves the seam unseen
 *  and the row met 0 — RED. Counted and pinned (met exactly once a row); four rows, no more without a ruling (the second, r14762; server.js's
 *  two crash lines, r15452). A name's second seam in a file is a row of its own, the name and words that say which («e (a rejection …)»).
 *  `next: 0` = the seam on the declaration's own line (the line read as code: a trailing comment holding no quote is no part of it);
 *  `param: true` = the name is the PARAMETER of a callback that line declares (a line its callee formed, handed on): no value is read
 *  for it, the row admits the pass by the ruling its why names — and a row whose param word does not match the name is met 0, RED.
 *  A row with the param word admits EVERYTHING that door prints, wider than a row for one named value: it stands only by a word of
 *  the coordinator that names the file and its reason (`by` — a param row without it is RED), and the kind's row
 *  count is pinned by its number (four), so a fifth row cannot arrive in silence. */
const DECLARED_HERE = Object.freeze({
  'src/server/home-rename.js': Object.freeze({
    l: Object.freeze({ decl: 'const told = new Set(), gone = homeGone !== homeGoneOnDisk ? homeGone : (old) => homeGoneOnDisk(old, told.has(old) ? null : (l) => { told.add(old); say(l); });', next: 0, param: true, by: 'r14762', why: "the home-rename migration's journal is its admin's only instruction: its lines carry the old home's path and a runnable hint on purpose (主开发 r14762) — this seam is the refused look at an old home, said once a start: the callback hands say the line homeGoneOnDisk formed (its own seam, line 70: the old home's path and the look's error code); a say handed that name anywhere else is no seam this row admits" }),
  }),
  'src/desktop-serve.js': Object.freeze({
    line: Object.freeze({ decl: 'const line = M.fallbackLogLine(resolved);', next: 1, why: "the backend fallback's line (src/desktop-backends.js fallbackLogLine: «[desktop] backend fallback: <backend>→<backend> (<why>)», backend ids and a reason the code words), logged on the next line; the file binds line again at its sign-in (the sign-in's own value, read once for the run's stdin) — a seam handed THAT line is no seam this row admits, and stays a finding" }),
  }),
  // 主开发 r15452 (5): A CRASH's OWN TWO LINES stay whole — the machine's forensic record, read on the machine alone; nothing that can itself
  // throw stands between a crash and its line. What leaves the machine is the copy, and the copy masks (src/opslog.js, the telemetry record)
  'server.js': Object.freeze({
    'e (an exception nobody caught)': Object.freeze({ decl: 'console.error(e); try { w0.exitFlush({ debtMs: Date.now() - tDebt }); } catch {} process.exit(1);', next: 0, param: true, by: 'r15452', why: "server.js's crash line, the error whole as the runtime prints it, before the exit (主开发 r15452 (5)): the machine's forensic record, read on the machine alone; the copies that leave mask it" }),
    'e (a rejection nobody handled)': Object.freeze({ decl: "process.on('unhandledRejection', (e) => { try { telemetry.record({ kind: 'server-error', name: (e && e.message) || 'unhandledRejection', stack: e && e.stack }); } catch {} console.error('unhandledRejection:', e); });", next: 0, param: true, by: 'r15452', why: "server.js's line for a rejection nobody handled, the error whole as the runtime prints it (主开发 r15452 (5)): the machine's forensic record, read on the machine alone; the copies that leave mask it" }),
  }),
});
const declMet = new Map();   // «file name» → how many seams the census read by the row's declaration (filled by judgeText)
const paramUnruled = (e) => !!e.param && !(/^r\d+$/.test(e.by || '') && String(e.why).includes(e.by));   // r14789 (2): a parameter row stands only by a named word
const reNm = (nm) => new RegExp(`(?<![\\w$.])${nm.replace(/\$/g, '\\$')}(?![\\w$])`);
const logCallsIn = (body) => [...body.matchAll(SEAM_G), ...body.matchAll(MAYBE_G)].map((m) => callFrom(body, m.index + m[0].length - 1)[0]);
const bodyOfFn = (text, open) => { let k = open; while (k < text.length && ' \t\r\n'.includes(text[k])) k++; return text[k] === '{' ? text.slice(k, codeEnd(text, k + 1) || k) : null; };
/** a 'data-file' row's proof over its file's text → { ok, why } */
function dataFileHolds(text, name, row) {
  const m = new RegExp(`\\bfunction\\s+${name}\\s*\\(`).exec(String(text || ''));
  if (!m) return { ok: false, why: `no local function ${name}` };
  const [params] = callFrom(text, m.index + m[0].length - 1), ps = splitTop(params.slice(1, -1)).map((x) => x.trim().split('=')[0].trim()).filter(Boolean);
  const body = bodyOfFn(text, m.index + m[0].length - 1 + params.length);
  if (!body) return { ok: false, why: `${name}: no body read` };
  if (!new RegExp(`\\bfs\\.(?:openSync|appendFileSync|writeFileSync)\\(\\s*${row.appends}\\b`).test(body) || !/\bfs\.(?:writeSync|appendFileSync|writeFileSync)\(/.test(body)) return { ok: false, why: `${name} appends no ${row.appends}` };
  const logs = logCallsIn(body), carried = logs.filter((c) => ps.concat(row.bytes || []).some((nm) => reNm(nm).test(c)));
  if (logs.length !== row.logs || carried.length) return { ok: false, why: `${name}: ${logs.length} log call(s) of the hub in its body (the row admits ${row.logs}), ${carried.length} carrying its keys or its bytes` };
  return { ok: true, why: `${name} appends ${row.appends}; its ${logs.length} log call(s) carry none of ${ps.concat(row.bytes || []).join(', ')}` };
}
/** a 'collector' row's proof over its file's text → { ok, why } (主开发 r14585) */
const HEAD_FORMS = [/^'[^'\\]*'$/, /^"[^"\\]*"$/, /^`[^`]*`$/, /^[A-Za-z_$][\w$]*(?:\s*\|\|\s*[A-Za-z_$][\w$]*)*$/, /^[A-Za-z_$][\w$]*\s*\+\s*'[^']*'$/, /^text\.slice\([^;]*\)(?:\.trim\(\))?$/];
const SLICE_FORM = /^text\.slice\([^;]*\)(?:\.trim\(\))?$/;   // a slice's bounds are numbers, never printed: its form is judged, never its bounds
const handsWhole = (arg, matchParam, execs) => !SLICE_FORM.test(arg) && ((matchParam && new RegExp(`(?<![\\w$.])${matchParam}(?![\\w$])`).test(arg))
  || execs.some((x) => arg === x || new RegExp(`\\$\\{\\s*${x}\\s*\\}|(?<![\\w$.])${x}\\s*\\[\\s*0\\s*\\]|(?<![\\w$.])${x}\\.input\\b`).test(arg)));
const collectorArgs = (text, name) => { const out = []; String(text || '').split('\n').forEach((l) => { if (l.trimStart().startsWith('//') || /^\s*(?:\*|\/\*)/.test(l)) return; for (const m of l.matchAll(new RegExp(`(?<![\\w$.])${name}\\(`, 'g'))) { if (/\bfunction\s*$/.test(l.slice(0, m.index))) continue; out.push(callFrom(l, m.index + m[0].length - 1)[0].slice(1, -1).trim()); } }); return out; };
const argsDigestOf = (args) => crypto.createHash('sha256').update(args.join('\n'), 'utf8').digest('hex');   // r14624: the row's argument texts, in their order, one a line
function collectorHolds(text, name, row) {
  const t = String(text || ''), bad = [], lines = t.split('\n');
  const mk = new RegExp(`\\bfunction\\s+${row.maker}\\s*\\(`).exec(t);
  if (!mk) return { ok: false, why: `no function ${row.maker}` };
  const [mp] = callFrom(t, mk.index + mk[0].length - 1), mbody = bodyOfFn(t, mk.index + mk[0].length - 1 + mp.length) || '';
  if (!/\.push\(/.test(mbody) || logCallsIn(mbody).length) bad.push(`${row.maker}: ${logCallsIn(mbody).length} log call(s) of the hub, a push ${/\.push\(/.test(mbody)}`);
  const decls = [...t.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${name}\\s*=\\s*([^;\\n]*)`, 'g'))];
  if (decls.length !== 1 || !new RegExp(`^${row.maker}\\(`).test(decls[0][1].trim())) bad.push(`${name} declared ${decls.length} time(s) (${decls.map((d) => d[1].trim().slice(0, 40)).join(' | ')}), the row admits one, = ${row.maker}(…)`);
  const assigns = [...t.matchAll(new RegExp(`(?<![\\w$.])${name}\\s*=(?![=>])`, 'g'))].filter((m) => !/\b(?:const|let|var)\s+$/.test(t.slice(Math.max(0, m.index - 8), m.index)) && !/[({,]\s*$/.test(t.slice(Math.max(0, m.index - 40), m.index)));
  if (assigns.length) bad.push(`${name} assigned ${assigns.length} time(s) outside a parameter or its one declaration`);
  let calls = 0;
  lines.forEach((l, i) => {
    if (l.trimStart().startsWith('//') || /^\s*(?:\*|\/\*)/.test(l)) return;
    for (const m of l.matchAll(new RegExp(`(?<![\\w$.])${name}\\(`, 'g'))) {
      if (/\bfunction\s*$/.test(l.slice(0, m.index))) continue;
      calls++;
      const [c] = callFrom(l, m.index + m[0].length - 1), arg = c.slice(1, -1).trim(), pre = l.slice(0, m.index);
      const rp = [...pre.matchAll(/\.replace\([^,]+,\s*\(\s*([A-Za-z_$][\w$]*)/g)].pop(), execs = [...pre.matchAll(/\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*[\w$.]+\.exec\(/g)].map((x) => x[1]);
      if (!new RegExp(`\\bif\\s*\\(\\s*${name}(?:\\s*&&[^;{}]*)?\\)\\s*$`).test(pre)) bad.push(`${i + 1}: ${name}( stands under no «if (${name})»`);
      if (!HEAD_FORMS.some((re) => re.test(arg))) bad.push(`${i + 1}: ${name}(${arg.slice(0, 50)}) — a form the row does not admit`);
      else if (handsWhole(arg, rp ? rp[1] : null, execs)) bad.push(`${i + 1}: ${name}(${arg.slice(0, 50)}) hands the matched value itself`);
    }
  });
  if (calls !== row.calls) bad.push(`${calls} call(s) of ${name} on its code lines, the row admits ${row.calls}`);
  const args = collectorArgs(t, name), dg = argsDigestOf(args);
  if (dg !== row.argsDigest) bad.push(`its ${args.length} argument texts are not the ones 主开发 read (digest ${dg}, the row pins ${row.argsDigest || 'none'}) — an edit of an argument is RED until the row is read again: ${JSON.stringify(args).slice(0, 600)}`);
  for (const h of row.heads || []) {
    const hm = new RegExp(`\\bfunction\\s+${h}\\s*\\(([^()]*)\\)`).exec(t);
    if (!hm) { bad.push(`no helper ${h}`); continue; }
    const cb = (hm[1].split(',')[1] || '').trim().split('=')[0].trim(), hb = bodyOfFn(t, hm.index + hm[0].length) || '', execs = [...hb.matchAll(/\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*[\w$.]+\.exec\(/g)].map((x) => x[1]);
    const hc = cb ? [...hb.matchAll(new RegExp(`(?<![\\w$.])${cb}\\(`, 'g'))].map((x) => callFrom(hb, x.index + x[0].length - 1)[0].slice(1, -1).trim()) : [];
    if (!hc.length) bad.push(`${h}: no call of its callback ${cb || '?'}`);
    for (const a of hc) if (!HEAD_FORMS.some((re) => re.test(a)) || handsWhole(a, null, execs)) bad.push(`${h}: ${cb}(${a.slice(0, 50)}) — not a head's form`);
  }
  return { ok: bad.length === 0, why: bad.length ? bad.join('; ') : `${row.maker} pushes into the caller's list, no log; ${name} declared once (= ${row.maker}(…)); its ${calls} calls each under «if (${name})», each a head's form (a literal, a template, a captured name, «name + ':'», a text.slice), never the whole match; ${(row.heads || []).join(' and ')} hand their callbacks the same forms; its argument texts the ones read (digest ${dg.slice(0, 12)}…)` };
}
/** a 'callback' row's proof over the hub's files ({ file: text }) → { ok, why } */
function callbackHolds(texts, row) {
  const seen = {}, bad = [];
  for (const [f, t] of Object.entries(texts)) for (const m of String(t || '').matchAll(new RegExp(`(?<![\\w$.])${row.of}\\s*\\(`, 'g'))) {
    if (/\bfunction\s*$/.test(t.slice(Math.max(0, m.index - 12), m.index))) continue;   // its own definition
    const [call] = callFrom(t, m.index + m[0].length - 1), cb = (/\bsay\s*:\s*([A-Za-z_$][\w$]*)/.exec(call) || [])[1] || null;
    (seen[f] = seen[f] || []).push(cb);
  }
  for (const f of new Set([...Object.keys(seen), ...Object.keys(row.callers)])) {
    const want = row.callers[f], got = seen[f] || [];
    if (!want) { bad.push(`${f}: a caller the row does not pin (${got.join(', ')})`); continue; }
    if (got.length !== 1 || got[0] !== want) { bad.push(`${f}: callers ${JSON.stringify(got)}, the row pins one, ${want}`); continue; }
    const t = texts[f], d = new RegExp(`(?:\\b(?:const|let)\\s+${want}\\s*=\\s*(?:async\\s*)?(?:\\(([^()]*)\\)|([A-Za-z_$][\\w$]*))\\s*=>|\\bfunction\\s+${want}\\s*\\(([^()]*)\\))\\s*`).exec(t);
    if (!d) { bad.push(`${f}: no definition of ${want}`); continue; }
    const ps = String(d[1] !== undefined ? d[1] : d[2] !== undefined ? d[2] : d[3] || '').split(',').map((x) => x.trim().split('=')[0].trim()).filter(Boolean);
    const at = d.index + d[0].length, body = t[at] === '{' ? t.slice(at, codeEnd(t, at + 1) || at) : stmtRhs(t, at);
    const handed = ps.filter((p) => new RegExp(`[(,]\\s*${p}\\s*(?=[,)])`).test(body) || logCallsIn(body).some((c) => reNm(p).test(c)));
    if (handed.length) bad.push(`${f}: ${want} hands ${handed.join(', ')} on`);
  }
  return { ok: bad.length === 0, why: bad.length ? bad.join('; ') : `${row.of}'s callers ${Object.entries(row.callers).map(([f, c]) => `${f} ${c}`).join(', ')}, each one call, none handing its argument on` };
}
/** 主开发 r12938: AN ADDRESS KEPT — file · a part's own text (blanks dropped when matched) · how many lines it admits · why. A line's
 *  address hit goes when every part carrying it is an entry of its file (this table, a kind's part, a code-name call). Counted and
 *  pinned as the call table: met exactly as many times as it admits; a line more of the same text reads as a hit, a line fewer is RED. */
const ADDRESS_KEPT = Object.freeze({
  'src/auth.js': Object.freeze({
    route: Object.freeze({ lines: 1, why: "the hub's own API path of a refused cross-site request: its query cut, its first three segments — NOT bounded in characters (a segment's length is the caller's): src/auth.js's route line is its lane's to bound" }),
    "JSON.stringify(String(v.origin || '-').slice(0, 120))": Object.freeze({ lines: 1, why: "the refused party's origin, 120 characters at most: the owner's evidence of a cross-site write (主开发 r12148)" }),
  }),
  'src/harnesses/codex-models.js': Object.freeze({ host: Object.freeze({ lines: 1, why: "a paired machine's registry id (hostRead's own parameter, the id remote-fs's readText takes), never its address (主开发 r13006: record 4273 carried onto pick 4's tip)" }) }),
  'src/server/apps-engine.js': Object.freeze({ "host || 'local'": Object.freeze({ lines: 2, why: "an app's machine by its registry id (a field called host holding the machine's id), or the word local" }) }),
  'src/server/browser-keeper.js': Object.freeze({
    'px.url()': Object.freeze({ lines: 1, why: "the egress proxy's own listener on the loopback: the hub's own address, never a site" }),
    "[(o.xvfb || []).length ? `${o.xvfb.length} display server(s)` : '', o.egress ? 'its egress' : '', o.word ? 'the stopped word' : ''].filter(Boolean).join(', ') || 'nothing'": Object.freeze({ lines: 1, why: "finishOwed's list of what an interrupted stop owed: the owed mark o.egress is a boolean (LIVE_OWED, egress true — no other value is set) printed as the fixed words «its egress», no address; read as one only because the file binds its name egress to the proxy's url (egressUrlFor: rule 1's key extension) — B-ae8c, 主开发 r14436 (3) (a), lane lg-vault-file" }),
  }),
  'src/server/desktop-app-keeper.js': Object.freeze({ "host || 'this machine'": Object.freeze({ lines: 1, why: "the file's machine by its registry id (a field called host), or the words this machine" }) }),
  'src/server/desktop-handover-engine.js': Object.freeze({ host: Object.freeze({ lines: 1, why: "the machine handed over, by its registry id (a field called host)" }) }),
  'src/server/desktop-stream.js': Object.freeze({ viewerId: Object.freeze({ lines: 1, why: "a viewer's id read out of the request's own path (viewerOf(req.url)), never its address" }) }),
  'src/server/instance-url.js': Object.freeze({ 'state.url': Object.freeze({ lines: 1, why: "the instance's own published address, the hub's own, in its own journal on that machine (主开发 r12938)" }) }),
  'src/usage-hold-road.js': Object.freeze({ host: Object.freeze({ lines: 2, why: "the hold's machine by its registry id (a field called host)" }) }),
});
/** 主开发 r15183 by r11931 (B-ae8c, lane bl-storage): A FOLDER KEPT IN A LINE — the same law as an address kept: the hit goes when every
 *  part carrying the folder is an entry of its file, met exactly as many times as it admits. It serves a mount's folder and (r15452 (4))
 *  a folder a person chose. TWO rows: a third only by a ruling. */
const FOLDER_KEPT = Object.freeze({
  'src/mounts.js': Object.freeze({ mp: Object.freeze({ lines: 2, why: "a leftover mount folder the hub could not remove after its retries, and the folder whose stranded files were moved beside it: each stays on the disk, and the person who removes or merges it needs its whole path (主开发 r11931); the two copying doors mask a path under a home" }) }),
  'src/port-forward.js': Object.freeze({ cwd: Object.freeze({ lines: 1, why: "the deleted folder an orphaned listener still ran in, said once as the person ends that process: whoever cleans up after it needs the whole path (主开发 r11931 / r15452 (4)); its private part is masked at the doors that carry the journal off the machine" }) }),
});
const folderMet = new Map();   // «file part» → how many times a kept folder was met (filled by judgeText)
/** 主开发 r12933 / r12938: AN ORIGIN THAT IS A KIND (where a thing came from: a closed set of words the code itself assigns) is no
 *  address — a READ of the census, declared with its set and PROVED: the literals assigned to an origin in its files (and, for a
 *  parameter, the literal every call of its function hands) are exactly its words — a word more or gone, or a call handing a name, is
 *  RED. Its parts (a part's own text in a file, or a helper's return there: the keeper's pinFor) are counted and pinned like the kept. */
const ORIGIN_KINDS = Object.freeze({
  "the pin's origin": Object.freeze({
    why: "where a conversation's browser pin came from (the harness's default, the conversation's own, a pick in the browser, a chosen or task-group profile …): words the code assigns, never a site",
    words: Object.freeze(['browser', 'chosen', 'conversation', 'default', 'fork', 'harness', 'instance', 'new', 'resume-unknown', 'task-group']),
    assigned: Object.freeze(['src/browser-profiles.js', 'src/server/browser-key.js', 'src/server/browser-keeper.js', 'src/ws-create.js']),
    parts: Object.freeze({
      'src/server/browser-keeper.js': Object.freeze({ 'res.pin.origin': 1, 'v.origin': 2 }),
      'src/server/browser-key.js': Object.freeze({ 'late.origin': 1 }),
      'src/ws-create.js': Object.freeze({ 'pin.origin': 1 }),
    }),
  }),
  "the typing path's caller": Object.freeze({
    why: "who typed a frame into a conversation (the owner's socket, an inbox reply, a team's room, an agent's dispatch, a group hand-over, a doc or design comment): words its callers hand, never a site",
    words: Object.freeze(['design-comment', 'dispatch', 'doc-comment', 'group-handover', 'inbox-reply', 'room', 'ws']),
    assigned: Object.freeze(['src/server/user-input.js']),
    calls: 'sendUserInput',
    parts: Object.freeze({ 'src/server/user-input.js': Object.freeze({ origin: 2 }) }),
  }),
});
/** the kinds' parts by file → { file: { part: lines } } (the reader's table) */
const kindPartsOf = (kinds) => { const out = {}; for (const k of Object.values(kinds)) for (const [f, ps] of Object.entries(k.parts)) Object.assign(out[f] = out[f] || {}, ps); return out; };
const KIND_PARTS = Object.freeze(kindPartsOf(ORIGIN_KINDS));
const addressMet = new Map();   // «file part» → how many times the class met a kept part or a kind's part (filled by judgeText)
const JSON_SHAPE = "unseen: a parse error's message (it quotes the text)";   // 主开发 r13006
const NO_PERSON = Object.freeze(['e', 'err', 'error', 'ex']);   // an error's own .name; and any `.constructor.name` (a class's name)
const SEAM = /console\.(?:log|info|warn|error|debug)(?:\?\.)?\(|process\.std(?:out|err)\.write\(|(?<![\w$.])(?:say|journal|log)\(|\b(?:this\.|opts\.|cfg\.|deps\.|o\.|L\.)?(?:log|logger)\.(?:log|warn|error|info)(?:\?\.)?\(|\b(?:this\.|opts\.|cfg\.|deps\.|o\.|L\.)log(?:\?\.)?\(/;
const MAYBE = /(?<![\w$.])(warn|note)\(/;
const SEAM_G = new RegExp(SEAM.source, 'g'), MAYBE_G = new RegExp(MAYBE.source, 'g');
/** 主开发 r12017 (a): A LITERAL IS NO VARIABLE — handed to a journal call it is neither followed nor unseen (a number never reads as a name) */
const LITERAL = new Set(['true', 'false', 'null', 'undefined']);
const IMPORT = /(?:require\(\s*|from\s+|import\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** the import closure of a start file, relative paths only, src/agentd/ excluded → [repo-relative file] */
function closureOf(start, { read, exists }) {
  const seen = new Set(), todo = [start];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f) || !/\.(?:js|cjs|mjs)$/.test(f)) continue;
    seen.add(f);
    const s = read(f);
    if (s == null) continue;
    for (const m of s.matchAll(IMPORT)) {
      const base = path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1]));
      const r = [base, base + '.js', base + '.cjs', base + '.mjs', path.posix.join(base, 'index.js')].find((c) => exists(c));
      if (r && !seen.has(r)) todo.push(r);
    }
  }
  return [...seen].filter((f) => !f.startsWith('src/agentd/')).sort();
}

// ── THE SCANNER: strings, templates (their ${} read as code), comments ──
function strEnd(s, k) { const q = s[k]; let j = k + 1; while (j < s.length && s[j] !== q && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1; return Math.min(j + 1, s.length); }
/** 主开发 r12103 (3): the reader's four reads of this unit, each on; a RED control reads with one off (judgeText's `read` option):
 *  (a1) regex — the scanners know a regex literal and a comment (/\bexecve\(/ left a bracket open; a comment's backticks opened a
 *  template); (a2) decl — a writer's own declaration (function journal(…) { … }) is no journal call; (b) param — a function's own
 *  parameter is the caller's value, never followed to a declaration elsewhere in the file; (c) parts — each part of a call's values
 *  is read as CODE (the words of a template inside it are text); and 主开发 r12314 (3) (e) call — a name-shaped CALL is read in each piece
 *  of the values alone (a part, a bare argument, a followed value), never across the join of two pieces; and 主开发 r12931 (2) (f) test —
 *  a ternary's test and a guard's left side are no printed value (a part, a followed declaration, a helper's return) */
const READ_ALL = Object.freeze({ regex: true, decl: true, param: true, parts: true, call: true, test: true, json: true, bare: true, nest: true, errMember: true, errCatch: true, errPromise: true, atOnce: true });   // r14812: the three forms of an error by its message, each a read a RED control hands off   // r12931 (2) test: the test-only read; r13006 json: a parse error's message; r13217 / r13221 bare: the fault itself printed, nest: a parse an inner try answers
let READ = READ_ALL;
/** 主开发 r14803 (2) / r14812 (C) (row B-ae8c's end, lane lg-vault-file): AN ERROR BY ITS MESSAGE — a RATCHET, not a cure list.
 *  Inside the argument of a journal seam as the census judges it (read as code: a string's words dropped, a template kept as its
 *  parts): the member message or stack of an identifier (X.message, X?.stack — never a call of it); or, BARE (a template part, an
 *  operand, String of it — never a member's receiver nor a test: !, &&, the ternary's test, equality, instanceof, typeof), an
 *  identifier an enclosing catch clause binds, or the parameter of a callback handed to a .catch call or as a .then call's second
 *  argument. Counted once a line, by file. THE ROWS (scripts/fixtures/journal-names-debt.json errorByMessage) ARE CEILINGS: a file at
 *  or under its row is green, a file with no row has the ceiling nought; the rows' sum never rises above ERROR_BY_MESSAGE_PIN's last
 *  entry, and the pin only falls. A lane that cures a line does NOT touch the rows: they are laid to the measure once a train, at the
 *  tree, by the integrator (the census prints the measured table to lay — «ERROR-BY-MESSAGE TO LAY» — whenever it differs from the
 *  rows); a move of lines between files (a split) is the one lane edit: the destination's row up and the source's down in one
 *  commit, the sum not rising. A member named message that is the product's own words is counted as any (no table of exceptions);
 *  the files the device agent bundles are counted as every file. A new or changed line adds nothing to this debt: say an error by
 *  its code, else its name, else a closed cause word. */
const ERR_MEMBER = /(?<![\w$.])[A-Za-z_$][\w$]*\s*(?:\?\.|\.)\s*(?:message|stack)\b(?!\s*\()/;
const ERR_CALLBACK = /^\s*(?:async\s*)?(?:\(\s*([A-Za-z_$][\w$]*)\s*(?:,[^()]*)?\)|([A-Za-z_$][\w$]*))\s*=>|^\s*(?:async\s+)?function\b\s*[\w$]*\s*\(\s*([A-Za-z_$][\w$]*)/;
const errBare = (code, b) => new RegExp(`(?<![\\w$.!])(?<!typeof )${esc(b)}(?![\\w$]|\\s*(?:\\?\\.|\\.|\\[|&&|\\?(?!\\?)|[=!]==?|instanceof\\b))`).test(code);
/** the seam's argument as code, and the error bindings over the seam → true when it prints an error by its message */
function errByMessage(code, bound) {
  if (READ.errMember && ERR_MEMBER.test(code)) return true;
  return bound.some((b) => errBare(code, b));
}
/** the pinned total of the rows: entries [total, why] that only fall (r14812 (2)) */
const ERROR_BY_MESSAGE_PIN = Object.freeze([
  Object.freeze([1851, '2026-12-22, int361, the train 2.369.454 (主开发 r15065): the first measure of the tree, taken again on the tree it ships on, at the land tip 91e004dc5 — 1851 lines in 248 files (run 91e004dc5-20261222015938-box); lane lg-vault-file s own first measure, 1828 lines in 246 files (r14803 (2) / r14812, run cc2a290ac-20261221174738-box), stood on a tree forked before 2.369.449 (8a150f0a1), without the lines shipped since']),
  Object.freeze([1846, '2026-12-22, int361, the train 2.369.454 (主开发 r14912 (3) (b) / r15217): laid at the land tip of its second pick 886a99c62, the census s own line — 1846 lines in 247 files (run 886a99c62-20261222055116-box)']),
  Object.freeze([1845, '2026-12-22, int361, the train 2.369.454 (主开发 r15228): the one row that rose, src/adapters/codex.js 4 to 5, is back at 4 — its one new line, a rollout s file handle that did not close, says the code in place ((e && e.code) or a closed word) and no longer hands the caught error to a helper — 1845 lines in 247 files']),
  Object.freeze([1844, '2026-12-22, int361, the train 2.369.454 (主开发 r14912 (3) (b) / r15403): laid at the land tip of its fourth pick 9f23b3f5a, the census s own line — 1844 lines in 247 files (run 9f23b3f5a-20261222120342-box)']),
  Object.freeze([1798, '2026-12-24, int361, the train 2.369.457 (主开发 r14912 (3) (b) / r17187): laid at its land tip 5c84e1f56, the census s own line — 1798 lines in 243 files (run 5c84e1f56-20261224115241-box)']),
  Object.freeze([1795, '2026-12-24, int361, the train 2.369.458 (主开发 r14912 (3) (b) / r17488): laid at its land tip e98986f86, the census s own line — 1795 lines in 243 files (run e98986f86-20261224234855-box)']),
  Object.freeze([1791, '2026-12-26, int361, the train 2.369.461 (主开发 r14912 (3) (b) / r18041): laid at its land tip 14c4a002e, the census s own line — 1791 lines in 243 files (run 14c4a002e-20261226171521-box)']),
  Object.freeze([1789, '2026-12-27, int361, the train 2.369.462 (主开发 r14912 (3) (b) / r18425): laid at its land tip 890b63fdc, the census s own line — 1789 lines in 243 files (run 890b63fdc-20261227155834-box)']),
  Object.freeze([1776, '2026-12-28, int361, the train 2.369.464 (主开发 r14912 (3) (b) / r18998): laid at its land tip e1184e29c, the census s own line — 1776 lines in 243 files (run e1184e29c-20261228213313-box)']),
]);
/** measured { file: lines } against the rows { file: ceiling } and the pin → the RED items, each by name */
function errTableFindings(measured, rows, pin = ERROR_BY_MESSAGE_PIN) {
  const bad = [];
  for (const [f, n] of Object.entries(measured).sort()) if (n > (rows[f] || 0)) bad.push(`${f}: ${n} line(s) print an error by its message, its row ${rows[f] || 0}${rows[f] ? '' : ' (no row: the ceiling is nought)'} — a NEW or changed line: say the error by its code, else its name, else a closed cause word`);
  for (const [f, n] of Object.entries(rows)) if (!Number.isInteger(n) || n < 1) bad.push(`${f}: a row is a whole count of one or more (${n})`);
  const sum = Object.values(rows).reduce((a, b) => a + b, 0), last = pin[pin.length - 1][0];
  if (sum > last) bad.push(`the rows' sum ${sum} is above the pinned total ${last} (a move of lines between files keeps the sum)`);
  for (let k = 1; k < pin.length; k++) if (pin[k][0] > pin[k - 1][0]) bad.push(`the pinned total rose at its entry ${k + 1}: ${pin[k - 1][0]} → ${pin[k][0]}`);
  return bad;
}
const KW_BEFORE_RE = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'instanceof', 'yield', 'await']);
/** (a1) s[k] is '/' and no comment: does a regex literal open here (never a division)? */
function reStart(s, k) {
  if (!READ.regex || s[k + 1] === '/' || s[k + 1] === '*') return false;
  let j = k - 1;
  while (j >= 0 && ' \t\r\n'.includes(s[j])) j--;
  if (j < 0) return true;
  const c = s[j];
  if ('(,=:[!&|?{};+-*%<>~^'.includes(c)) return true;
  if (/[\w$]/.test(c)) { const e = j; while (j >= 0 && /[\w$]/.test(s[j])) j--; return KW_BEFORE_RE.has(s.slice(j + 1, e + 1)); }
  return false;
}
/** s[k] opens a regex literal → the offset after it and its flags (a line end ends it too) */
function reEnd(s, k) {
  let j = k + 1, cls = false;
  while (j < s.length) {
    const c = s[j];
    if (c === '\\') { j += 2; continue; }
    if (c === '\n') return j;
    if (cls) cls = c !== ']';
    else if (c === '[') cls = true;
    else if (c === '/') { j++; break; }
    j++;
  }
  while (j < s.length && /[A-Za-z]/.test(s[j])) j++;
  return j;
}
/** (a1) s[k]: a comment's end, or -1 — a comment is no code to a scanner that reads lines */
function commentEnd(s, k) {
  if (!READ.regex || s[k] !== '/') return -1;
  if (s[k + 1] === '/') { const e = s.indexOf('\n', k); return e < 0 ? s.length : e; }
  if (s[k + 1] === '*') { const e = s.indexOf('*/', k + 2); return e < 0 ? s.length : e + 2; }
  return -1;
}
function codeEnd(s, k, stop = Infinity) {   // → the offset after the matching `}`; null once past `stop` (a bounded read)
  let d = 0;
  while (k < s.length) {
    if (k >= stop) return null;
    const c = s[k];
    if (c === '\'' || c === '"') { k = strEnd(s, k); continue; }
    if (c === '`') { k = tplEnd(s, k); continue; }
    { const ce = commentEnd(s, k); if (ce >= 0) { k = ce; continue; } }
    if (c === '/' && reStart(s, k)) { k = reEnd(s, k); continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) { if (d === 0 && c === '}') return k + 1; d--; }
    k++;
  }
  return s.length;
}
function tplEnd(s, k) {
  let j = k + 1;
  while (j < s.length) {
    if (s[j] === '\\') { j += 2; continue; }
    if (s.startsWith('${', j)) { j = codeEnd(s, j + 2); continue; }
    if (s[j] === '`') return j + 1;
    j++;
  }
  return s.length;
}
/** s[op] is '(' → [the call's text, closed] */
function callFrom(s, op, cap = 6000) {
  let d = 0, k = op;
  while (k < s.length && k - op < cap) {
    const c = s[k];
    if (c === '/' && s[k + 1] === '/') { const e = s.indexOf('\n', k); k = e < 0 ? s.length : e; continue; }
    if (c === '/' && s[k + 1] === '*') { const e = s.indexOf('*/', k + 2); k = e < 0 ? s.length : e + 2; continue; }
    if (c === '\'' || c === '"') { k = strEnd(s, k); continue; }
    if (c === '`') { k = tplEnd(s, k); continue; }
    if (c === '/' && reStart(s, k)) { k = reEnd(s, k); continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) { d--; if (d === 0) return [s.slice(op, k + 1), true]; }
    k++;
  }
  return [s.slice(op, k), false];
}
/** every ${…} of every template in the text, whole */
function tplParts(text) {
  const out = [];
  let k = 0;
  while (k < text.length) {
    const c = text[k];
    if (c === '\'' || c === '"') { k = strEnd(text, k); continue; }
    if (c === '`') {
      let j = k + 1;
      while (j < text.length) {
        if (text[j] === '\\') { j += 2; continue; }
        if (text.startsWith('${', j)) { const e = codeEnd(text, j + 2), inner = text.slice(j + 2, e - 1); out.push(inner, ...tplParts(inner)); j = e; continue; }
        if (text[j] === '`') { j++; break; }
        j++;
      }
      k = j; continue;
    }
    k++;
  }
  return out;
}
/** top-level commas of an argument list */
function splitTop(inner) {
  const out = []; let d = 0, cur = '', k = 0;
  while (k < inner.length) {
    const c = inner[k];
    if (c === '\'' || c === '"') { const e = strEnd(inner, k); cur += inner.slice(k, e); k = e; continue; }
    if (c === '`') { const e = tplEnd(inner, k); cur += inner.slice(k, e); k = e; continue; }
    if (c === '/' && reStart(inner, k)) { const e = reEnd(inner, k); cur += inner.slice(k, e); k = e; continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) d--;
    if (c === ',' && d === 0) { out.push(cur); cur = ''; k++; continue; }
    cur += c; k++;
  }
  if (cur.trim()) out.push(cur);
  return out;
}
/** from `at` to the end of its statement (a ; or a line end at depth 0; strings and templates whole) */
function stmtRhs(s, at) {
  let d = 0, k = at;
  while (k < s.length && k - at < 4000) {
    const c = s[k];
    if (c === '\'' || c === '"') { k = strEnd(s, k); continue; }
    if (c === '`') { k = tplEnd(s, k); continue; }
    { const ce = commentEnd(s, k); if (ce >= 0) { k = ce; continue; } }
    if (c === '/' && reStart(s, k)) { k = reEnd(s, k); continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) d--;
    else if (d <= 0 && (c === ';' || c === '\n')) break;
    k++;
  }
  return s.slice(at, k);
}
const IDENT = /^[A-Za-z_$][\w$]*$/;
/** rule 1's bound: a helper is a function of at most this many characters — a longer one is a factory or an engine whose return is
 *  an API, and reading every nested body's returns once per enclosing function cost the census three times its time */
const HELPER_MAX = 20000;
/** an expression's CODE (rule 1 reads a helper's returns so): each string's words dropped, a template kept as its ${…} parts, read the
 *  same way — `${k || 'email'}:…` returns a word, never an address (hub-loop-stalls' journalWordOf) */
function codeOnly(e) {   // ONE walk: a ${…} part is read by a call on its own text, so each nesting level is read once
  let out = '', k = 0, from = 0;
  while (k < e.length) {
    const c = e[k];
    if (c === '\'' || c === '"') { out += e.slice(from, k) + '""'; k = from = strEnd(e, k); continue; }
    if (c === '/') {   // (a1): a comment is no code; a regex literal is no text (kept as a mark without words)
      const ce = commentEnd(e, k); if (ce >= 0) { out += e.slice(from, k); k = from = ce; continue; }
      if (reStart(e, k)) { out += e.slice(from, k) + '/re/'; k = from = reEnd(e, k); continue; }
    }
    if (c !== '`') { k++; continue; }
    out += e.slice(from, k) + ' ';
    let j = k + 1;
    while (j < e.length) {
      if (e[j] === '\\') { j += 2; continue; }
      if (e.startsWith('${', j)) { const end = codeEnd(e, j + 2); out += codeOnly(e.slice(j + 2, end - 1)) + ' '; j = end; continue; }
      if (e[j] === '`') { j++; break; }
      j++;
    }
    k = from = j;
  }
  return out + e.slice(from);
}
/** r12938: a part's OWN code — codeOnly, but a template inside it is a string (its ${…} parts are parts of the line of their own) */
function ownCode(e) {
  let out = '', k = 0, from = 0;
  while (k < e.length) {
    const c = e[k];
    if (c === '\'' || c === '"') { out += e.slice(from, k) + '""'; k = from = strEnd(e, k); continue; }
    if (c === '/') {
      const ce = commentEnd(e, k); if (ce >= 0) { out += e.slice(from, k); k = from = ce; continue; }
      if (reStart(e, k)) { out += e.slice(from, k) + '/re/'; k = from = reEnd(e, k); continue; }
    }
    if (c === '`') { out += e.slice(from, k) + '""'; k = from = tplEnd(e, k); continue; }
    k++;
  }
  return out + e.slice(from);
}
/** the top-level operator spots of an expression: [[offset, op]] for ? : || ?? && , (strings, templates, brackets, regexes skipped) */
function topOps(e) {
  const out = [];
  let depth = 0, k = 0;
  while (k < e.length) {
    const c = e[k];
    if (c === '\'' || c === '"') { k = strEnd(e, k); continue; }
    if (c === '`') { k = tplEnd(e, k); continue; }
    if (c === '/' && reStart(e, k)) { k = reEnd(e, k); continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (depth === 0) {
      const two = e.slice(k, k + 2);
      if (two === '||' || two === '??' || two === '&&') { out.push([k, two]); k += 2; continue; }
      if (c === '?' && e[k + 1] !== '.') out.push([k, '?']);
      else if (c === ':') out.push([k, ':']);
      else if (c === ',') out.push([k, ',']);
    }
    k++;
  }
  return out;
}
/** e[k] is '(' → the offset after its matching ')' (strings, templates, regexes skipped); e.length if it never closes */
function bracketEnd(e, k) {
  let d = 0;
  while (k < e.length) {
    const c = e[k];
    if (c === '\'' || c === '"') { k = strEnd(e, k); continue; }
    if (c === '`') { k = tplEnd(e, k); continue; }
    if (c === '/' && reStart(e, k)) { k = reEnd(e, k); continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) { d--; if (d === 0) return k + 1; }
    k++;
  }
  return e.length;
}
/** 主开发 r12931 (2), THE TEST-ONLY READ: an expression's PRINTED operands only — a ternary's test and a guard's left side are no printed
 *  value (a top-level comma: each piece alone, every piece kept; a ternary: its two branches; || and ??: every operand; && : its last
 *  operand — a falsy test prints no address). Its bound: a name in any printed operand stays (lanTarget ? lanTarget : 'none'). */
function printedOf(e, d = 0) {
  e = e.trim();
  if (d > 12 || !e) return e;
  while (e.startsWith('(') && bracketEnd(e, 0) === e.length) e = e.slice(1, -1).trim();   // a whole expression in brackets
  const ops = topOps(e);
  const pieces = (cuts) => { const from = [0, ...cuts.map(([k, o]) => k + o.length)], to = [...cuts.map(([k]) => k), e.length]; return from.map((a, i) => printedOf(e.slice(a, to[i]), d + 1)).join(' '); };
  const commas = ops.filter(([, o]) => o === ',');
  if (commas.length) return pieces(commas);
  const q = ops.findIndex(([, o]) => o === '?');
  if (q >= 0) {   // the first top-level ? and its own : (nested ternaries in its branches counted)
    let depth = 0, c = null;
    for (const [k, o] of ops.slice(q + 1)) { if (o === '?') depth++; else if (o === ':') { if (depth === 0) { c = k; break; } depth--; } }
    if (c !== null) return printedOf(e.slice(ops[q][0] + 1, c), d + 1) + ' ' + printedOf(e.slice(c + 1), d + 1);
  }
  const ors = ops.filter(([, o]) => o === '||' || o === '??');
  if (ors.length) return pieces(ors);
  const ands = ops.filter(([, o]) => o === '&&');
  if (ands.length) return printedOf(e.slice(ands[ands.length - 1][0] + 2), d + 1);
  return e;
}

/** one file's text → { hits: {field: lines}, unseen: {'unseen: <shape>': lines}, at: ['field:line'], blind: ['line'] } */
function judgeText(text, opts = {}) {   // the reader's switch (READ) holds for this one judgement; a RED control hands one read off
  const before = READ; READ = opts.read || READ_ALL;
  try { return judgeWith(text, opts); } finally { READ = before; }
}
function judgeWith(text, { literals = LITERAL, each = true, file = null, codeNames = CODE_NAME_HELPERS, codeCalls = CODE_NAME_CALLS, codeMembers = CODE_NAME_MEMBERS, notSeams = NOT_A_SEAM, declHere = DECLARED_HERE, fileSeams = FILE_SEAMS, kept = ADDRESS_KEPT, kinds = KIND_PARTS, keptFolders = FOLDER_KEPT } = {}) {   // the two options are the r12017 RED controls' readers alone
  const L = String(text).split('\n'), out = { hits: {}, unseen: {}, at: [], blind: [] }, add = (o, k) => { o[k] = (o[k] || 0) + 1; };
  const starts = [0];
  for (const l of L.slice(0, -1)) starts.push(starts[starts.length - 1] + l.length + 1);
  // A LOCAL WRAPPER: a function whose body (its first 300 chars) hands ONE OF ITS OWN PARAMETERS, whole, to a seam as the text
  const wrappers = new Set(), spans = [];
  for (const m of text.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(([^()]*)\)\s*=>|\bfunction\s+([A-Za-z_$][\w$]*)\s*\(([^()]*)\)/g)) {
    const nm = m[1] || m[3], params = (m[1] ? m[2] : m[4]).split(',').filter((x) => x.trim()).map((x) => x.trim().split('=')[0].trim());
    if (['say', 'journal', 'log'].includes(nm) || !params.length) continue;
    const end = m.index + m[0].length, body = text.slice(end, end + 300), sm = SEAM.exec(body);
    if (!sm) continue;
    const [c] = callFrom(body, sm.index + sm[0].length - 1), textargs = splitTop(c.slice(1, -1)).map((x) => x.trim());
    if (params.some((q) => IDENT.test(q) && textargs.includes(q))) { wrappers.add(nm); spans.push([end, end + 300, new Set(params)]); }
  }
  const WRAP = wrappers.size ? new RegExp(`(?<![\\w$.])(?<!function )(${[...wrappers].sort().map(esc).join('|')})\\(`) : null;
  // every `const|let|var NAME =` of the file, read ONCE → NAME → [[its offset, its rhs's offset]…] (a 1 MB file holds thousands: one
  // regex a name over the whole text read browser-keeper.js for minutes in the python twin)
  const declAt = new Map();
  for (const d of text.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*/g)) { if (!declAt.has(d[1])) declAt.set(d[1], []); declAt.get(d[1]).push([d.index, d.index + d[0].length]); }
  const memo = new Map();
  // 主开发 r15452 (3): A FUNCTION CALLED AT ONCE — const v = await (async () => { … })(); — the name is what that function RETURNS, as rule 1
  // reads a helper; a returned local is every value its body gives it. The rest of the body is work, never a printed value (the
  // measurement's version run names the folder it runs in; the line prints what the CLI answered). With an argument, a call after it
  // (.catch(…)) or a body past rule 1's bound the statement is read whole, as before.
  const rhsOf = (z) => {
    const whole = stmtRhs(text, z), head = READ.atOnce ? /^(?:await\s+)?\(\s*(?:async\s*)?(?:\(\s*\)\s*=>|function\s*\(\s*\))\s*\{/.exec(text.slice(z, z + 80)) : null;
    if (!head) return whole;
    const b0 = z + head[0].length, b1 = codeEnd(text, b0, b0 + HELPER_MAX);
    if (b1 === null || !/^\s*\)\s*\(\s*\)\s*(?:;|\n|\/\/|$)/.test(text.slice(b1, b1 + 40))) return whole;
    const body = text.slice(b0, b1 - 1), said = returnsOf(b0, b1 - 1).map((x) => (READ.test ? printedOf(x) : x)), given = [];
    for (const nm of new Set([...codeOnly(said.join(', ')).matchAll(/(?<![\w$.])[A-Za-z_$][\w$]*/g)].map((m) => m[0]))) {
      if (!(declAt.get(nm) || []).some(([a]) => a >= b0 && a < b1)) continue;
      const RX = `(?<![\\w$.])${esc(nm)}(?:\\s*(?:\\+|\\|\\||&&|\\?\\?)?=(?![=>])\\s*|(?:\\s*\\??\\.\\s*[\\w$]+|\\s*\\[[^\\]\\n]*\\])+\\s*(?:=(?![=>])\\s*|(?=\\()))`;   // given whole, a key of it, or by its own method (out.push(…))
      for (const m of body.matchAll(new RegExp(RX, 'g'))) given.push(stmtRhs(body, m.index + m[0].length));
    }
    return said.concat(given).join(', ');
  };
  const follow = (nm) => {   // one hop: ONE declaration, never reassigned → its rhs; else null (memoized per file)
    if (memo.has(nm)) return memo.get(nm);
    const ds = declAt.get(nm) || [];
    let r = null;
    if (ds.length === 1) {
      const [a, z] = ds[0], rest = text.slice(0, a) + text.slice(z);
      if (!new RegExp(`(?:^|[;{}\\s])${esc(nm)}\\s*(?:\\+|-)?=(?!=)`).test(rest)) r = rhsOf(z);
    }
    memo.set(nm, r);
    return r;
  };
  // r11949 / r11960 RULE 1, A LOCAL HELPER: a local function (an arrow or a declaration) whose returned value is — or falls back from — a
  // closed-list field IS that field at every call of it; a bare name bound to such a call is followed the one hop above.
  const returnsOf = (b0, b1) => { const body = text.slice(b0, b1); return [...body.matchAll(/\breturn\b\s*/g)].map((r) => {   // the body is text[b0, b1)
    let e = stmtRhs(body, r.index + r[0].length).trim();
    if (IDENT.test(e)) { const d = (declAt.get(e) || []).find(([a, z]) => a >= b0 && z <= b1); if (d) e += ' ' + stmtRhs(body, d[1] - b0); }   // its first binding IN the body
    return e;
  }); };
  // r13006: each catch body whose try block parses JSON (read as code: a word in a string is no call) → [its start, its end, its binding]
  const jsonCatch = [];
  if (READ.json) for (const tm of text.matchAll(/\btry\s*\{/g)) {
    const b0 = tm.index + tm[0].length, b1 = codeEnd(text, b0);
    if (b1 === null) continue;
    const cm = /^\s*catch\s*(?:\(\s*([A-Za-z_$][\w$]*)\s*\)|\([^()]*\))?\s*\{/.exec(text.slice(b1, b1 + 200));
    if (!cm) continue;
    const c0 = b1 + cm[0].length, c1 = codeEnd(text, c0);
    let block = text.slice(b0, b1 - 1);
    if (READ.nest) {   // r13221: each INNER try whose own catch hands nothing on (no throw there) — its block blanked: its parse is answered there
      const cuts = [];
      for (const im of block.matchAll(/\btry\s*\{/g)) {
        const i0 = b0 + im.index + im[0].length, i1 = codeEnd(text, i0);
        if (i1 === null || i1 > b1) continue;
        const icm = /^\s*catch\s*(?:\([^()]*\))?\s*\{/.exec(text.slice(i1, i1 + 200));
        if (!icm) continue;
        const k0 = i1 + icm[0].length, k1 = codeEnd(text, k0);
        if (k1 === null || /\bthrow\b/.test(codeOnly(text.slice(k0, k1 - 1)))) continue;
        cuts.push([i0 - b0, i1 - 1 - b0]);
      }
      for (const [a, z] of cuts) block = block.slice(0, a) + ' '.repeat(z - a) + block.slice(z);
    }
    if (c1 !== null && /\bJSON\.parse\s*\(/.test(codeOnly(block))) jsonCatch.push([c0, c1, cm[1] || null]);
  }
  // r14803 (2) / r14812: an error's bindings — a catch clause's over its block; the parameter of a callback handed to a .catch call
  // (its first argument) or as a .then call's second argument, over that callback
  const errBinds = [];
  for (const cm of String(text).matchAll(/(?<![\w$.])catch\s*\(\s*([A-Za-z_$][\w$]*)\s*\)\s*\{/g)) { const c0 = cm.index + cm[0].length, c1 = codeEnd(text, c0); if (c1 !== null) errBinds.push([c0, c1, cm[1], 'catch']); }
  for (const pm of text.matchAll(/\.(catch|then)\s*\(/g)) {
    const at = pm.index + pm[0].length - 1, [args, closed] = callFrom(text, at), want = pm[1] === 'catch' ? 0 : 1;
    if (!closed) continue;
    const parts = splitTop(args.slice(1, -1));
    if (parts.length <= want) continue;
    let off = at + 1; for (let k = 0; k < want; k++) off += parts[k].length + 1;
    const hm = ERR_CALLBACK.exec(parts[want]);
    if (hm) errBinds.push([off, off + parts[want].length, hm[1] || hm[2] || hm[3], 'promise']);
  }
  const errAt = new Set();
  Object.defineProperty(out, 'errLines', { value: errAt, enumerable: false });   // never in a judgement's JSON (the plants compare it)
  const helpers = new Map();
  for (const m of text.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\(([^()]*)\)|[A-Za-z_$][\w$]*)\s*=>\s*|\bfunction\s+([A-Za-z_$][\w$]*)\s*\([^()]*\)\s*\{/g)) {
    const nm = m[1] || m[3], k = m.index + m[0].length;
    const b1 = m[3] ? codeEnd(text, k, k - 1 + HELPER_MAX) : text[k] === '{' ? codeEnd(text, k + 1, k + HELPER_MAX) : 0;
    if (b1 === null) continue;   // a body longer than the bound is no helper (read only that far)
    const rets0 = m[3] ? returnsOf(k - 1, b1) : text[k] === '{' ? returnsOf(k, b1) : [stmtRhs(text, k)];
    const rets = READ.test ? rets0.map((x) => printedOf(x)) : rets0;   // r12931 (2): a helper's test is no returned value
    let fl = FIELDS.filter(([, rx]) => rx.test(codeOnly(rets.join(' ')))).map(([f]) => f);   // its CODE: a word in a string is no field
    if (fl.length && file && codeNames[file] && Object.hasOwn(codeNames[file], nm)) { codeNameMet.add(`${file} ${nm}`); continue; }   // r12027 (1): a code name
    if (fl.includes(ADDRESS_FIELD) && file && kinds[file]) {   // r12938: a KIND in a helper's return is no address there either (the keeper's pinFor: the pin's origin)
      let t2 = codeOnly(rets.join(' '));
      const kn = [];
      for (const kk of Object.keys(kinds[file])) {
        const ks = `(?<![\\w$.])${esc(kk.replace(/\s+/g, ''))}(?![\\w$])`;
        if (new RegExp(ks).test(t2)) { kn.push(kk); t2 = t2.replace(new RegExp(ks, 'g'), ' '); }
      }
      if (kn.length && !ADDRESS_RE.test(t2) && kn.every((kk) => (addressMet.get(`${file} ${kk}`) || 0) < kinds[file][kk])) {
        for (const kk of kn) addressMet.set(`${file} ${kk}`, (addressMet.get(`${file} ${kk}`) || 0) + 1);
        fl = fl.filter((f) => f !== ADDRESS_FIELD);
      }
    }
    if (fl.length) helpers.set(nm, fl);
  }
  const helperAlt = [...helpers.keys()].sort().map(esc).join('|');
  const HELP = helpers.size ? new RegExp(`(?<![\\w$.])(${helperAlt})\\s*\\(`) : null, HELP_G = HELP ? new RegExp(HELP.source, 'g') : null;
  // RULE 1, ITS EXTENSION: an object key filled from such a call (or from a name bound to one) carries its field — k.machine, st.machine
  const keys = new Map();
  if (HELP) {
    for (const [nm, ds] of declAt) {   // only a name declared once whose rhs holds a helper's call can follow to one (follow reads the rest)
      if (ds.length !== 1 || !HELP.test(stmtRhs(text, ds[0][1]))) continue;
      const d = follow(nm), hm = d && HELP.exec(d); if (hm) keys.set(nm, helpers.get(hm[1]));
    }
    for (const m of text.matchAll(new RegExp(`([A-Za-z_$][\\w$]*)\\s*:\\s*(${helperAlt})\\s*\\(`, 'g'))) keys.set(m[1], helpers.get(m[2]));
  }
  const KEYS = keys.size ? new RegExp(`\\.(${[...keys.keys()].sort().map(esc).join('|')})\\b`, 'g') : null;
  // r11960 RULE 2, EVERY DECLARATION: a name declared more than once (each declarator of each const / let / var, comma ones too; never a
  // parameter), EVERY declaration from a field (or a helper's call), is that field — the one hop above follows a name declared ONCE
  const decls = new Map();
  for (const dm of text.matchAll(/\b(?:const|let|var)\s+/g)) for (const part of splitTop(stmtRhs(text, dm.index + dm[0].length))) {
    const pm = /^\s*([A-Za-z_$][\w$]*)\s*=(?![=>])\s*/.exec(part);
    if (pm) { if (!decls.has(pm[1])) decls.set(pm[1], []); decls.get(pm[1]).push(part.slice(pm[0].length)); }
  }
  const followAll = (nm) => { const r = decls.get(nm) || []; return r.length >= 2 && r.every((x) => FIELDS.some(([, rx]) => rx.test(x)) || (HELP && HELP.test(x))) ? r.join(' ') : null; };
  // (b) A FUNCTION'S OWN PARAMETER: every function header's parameters (a declaration, an arrow, a method's shorthand), read ONCE a
  // file; a header's body span is read only when its parameters hold the name asked about (a parameter takes the caller's value)
  const FN = [];
  if (READ.param) {
    const pnames = (t) => {
      const out = new Set();
      for (const part of splitTop(t)) {
        let q = part.trim(); if (q.startsWith('...')) q = q.slice(3);
        if (q === '' || q[0] === '{' || q[0] === '[') { for (const m of (q[0] === '[' ? q.split('=')[0] : q).matchAll(/(?<![\w$.:'"])([A-Za-z_$][\w$]*)(?=\s*(?:[,}\]=]|$))/g)) out.add(m[1]); continue; }
        const m = /^[A-Za-z_$][\w$]*/.exec(q); if (m) out.add(m[0]);
      }
      return out;
    };
    for (const m of text.matchAll(/\bfunction\b\s*\*?\s*[\w$]*\s*\(/g)) { const [a, closed] = callFrom(text, m.index + m[0].length - 1); if (closed) FN.push(['body', m.index + m[0].length - 1 + a.length, pnames(a.slice(1, -1)), null]); }
    for (const m of text.matchAll(/(?:\(([^()]*)\)|(?<![\w$.])([A-Za-z_$][\w$]*))\s*=>\s*/g)) FN.push(['arrow', m.index + m[0].length, pnames(m[1] !== undefined ? m[1] : m[2]), m.index]);
    for (const m of text.matchAll(/(?:^|[\n;{},])[ \t]*(?:(?:async|static|get|set)\s+)*([A-Za-z_$][\w$]*)\s*\(/g)) {   // a method's shorthand
      if (['if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'with', 'await', 'typeof', 'new'].includes(m[1])) continue;
      const [a, closed] = callFrom(text, m.index + m[0].length - 1); if (closed) FN.push(['body', m.index + m[0].length - 1 + a.length, pnames(a.slice(1, -1)), null]);
    }
  }
  const bodyAfter = (k) => { while (k < text.length && ' \t\r\n'.includes(text[k])) k++; return text[k] === '{' ? [k, codeEnd(text, k + 1)] : null; };
  const SPAN = new Map();
  const paramHere = (nm, at) => FN.some(([kind, k, ps, st], i) => {
    if (!ps.has(nm) || k > at) return false;
    if (!SPAN.has(i)) { const b = bodyAfter(k); SPAN.set(i, b || (kind === 'arrow' ? [st, k + stmtRhs(text, k).length] : null)); }
    const sp = SPAN.get(i); return !!sp && (kind === 'arrow' && st !== null ? st : sp[0]) <= at && at < sp[1];
  });
  const WRAP_G = WRAP ? new RegExp(WRAP.source, 'g') : null;
  for (let i = 0; i < L.length; i++) {
    const line = L[i];
    if (line.trimStart().startsWith('//')) continue;
    // 主开发 r12017 (b): EACH SEAM OF A LINE IS JUDGED — a line holding two journal calls was judged at its first alone. The seams, then a
    // local writer's calls outside them; a maybe-writer only on a line with neither (as before)
    const seams = [...line.matchAll(SEAM_G)].filter((x) => !(READ.decl && /\bfunction\s*$/.test(line.slice(0, x.index)))).map((x) => [x, 'seam']);   // (a2)
    const inSeam = (x) => seams.some(([y]) => x.index >= y.index && x.index < y.index + y[0].length);
    if (WRAP_G) for (const x of line.matchAll(WRAP_G)) if (!inSeam(x)) seams.push([x, 'wrap']);
    if (file && fileSeams[file] && !/^\s*(?:\*|\/\*)/.test(line)) for (const [fn, frow] of Object.entries(fileSeams[file])) for (const x of line.matchAll(new RegExp(`(?<![\\w$.])${esc(fn)}\\(`, 'g'))) if (!/\bfunction\s*$/.test(line.slice(0, x.index)) && !inSeam(x)) seams.push([x, 'file', frow, fn]);   // r14758 (a): a seam of this file
    seams.sort((a, b) => a[0].index - b[0].index);
    if (file && notSeams[file] && seams.length) {   // r14540: a bare say( / journal( / log( the NOT A SEAM list names for this file, within what it admits
      const kept0 = seams.splice(0), docLine = /^\s*(?:\*|\/\*)/.test(line);   // a row's calls are CODE: a doc comment's line (« *  say() …») is never admitted
      for (const sm of kept0) {
        const nm = sm[1] === 'seam' && !docLine ? (/^(say|journal|log)\($/.exec(sm[0][0]) || [])[1] : undefined, row = nm ? notSeams[file][nm] : undefined;
        const at = `${file} ${nm}`, n = notSeamMet.get(at) || 0;
        if (row && n < (row.calls || 0)) { notSeamMet.set(at, n + 1); continue; }
        seams.push(sm);
      }
    }
    if (!seams.length) for (const x of line.matchAll(MAYBE_G)) seams.push([x, 'maybe']);
    if (!each) { const s0 = seams.find(([, k]) => k === 'seam') || seams[0]; seams.length = 0; if (s0) seams.push(s0); }   // RED's reader: the first seam alone
    for (const [m, kind, frow, fnName] of seams) {
      const maybe = kind === 'maybe';
      if (kind === 'wrap' && new RegExp(`\\b(?:const|let|var|function)\\s+${esc(m[1])}\\b`).test(line.slice(0, m.index + m[0].length))) continue;   // the wrapper's own definition
      const op = starts[i] + m.index + m[0].length - 1;
      const [call0, closed] = callFrom(text, op), inner0 = closed ? call0.slice(1, -1) : call0.slice(1);
      let call = call0, inner = inner0;
      if (kind === 'file') { const one = (splitTop(inner0)[frow.textArg] || '').trim(); call = `(${one})`; inner = one; fileSeamMet.set(`${file} ${fnName}`, (fileSeamMet.get(`${file} ${fnName}`) || 0) + 1); }   // r14758 (a): its text argument alone
      if (spans.some(([a0, a1, ps0]) => a0 <= op && op < a1 && splitTop(inner).length && splitTop(inner).every((x) => ps0.has(x.trim())))) continue;   // the wrapper's own body, forwarding its parameters
      const isWrapCall = kind === 'wrap';
      if (kind !== 'maybe') {   // r14803 (2) / r14812: AN ERROR BY ITS MESSAGE, once a line
        const bound = errBinds.filter(([a, z, , k]) => a <= op && op < z && (k === 'catch' ? READ.errCatch : READ.errPromise)).map((x) => x[2]);
        if (errByMessage(codeOnly(inner), bound)) errAt.add(i + 1);
      }
      const pa = /(?:\(([^()]*)\)|([A-Za-z_$][\w$]*))\s*=>\s*(?:\{\s*(?:try\s*\{\s*)?)?$/.exec(line.slice(0, m.index).trimEnd());
      if (pa) {   // A WRITER HANDED ON: an arrow whose body only forwards its own parameters to the seam (its callers are read)
        const ps = new Set((pa[1] !== undefined ? pa[1] : pa[2]).split(',').filter((x) => x.trim()).map((x) => x.trim().replace(/^\.+/, '').split('=')[0].trim()));
        const av = splitTop(inner).map((x) => x.trim().replace(/^\.+/, ''));
        if (av.length && av.every((x) => ps.has(x))) continue;
      }
      let parts = tplParts(call).concat([...call.matchAll(/\+\s*([A-Za-z_$][\w$.]*(?:\([^()]{0,60}\))?)/g)].map((x) => x[1]));
      const rawParts = parts.slice(), followed = new Map();   // r12938: each part as written, and each followed name's value (the class reads them)
      if (READ.parts) parts = parts.map(codeOnly);   // (c): a part is read as CODE — the words of a template inside it are text
      if (READ.test) parts = parts.map((x) => printedOf(x));   // (f) r12931 (2): a value only in a part's test is not printed
      const bareArgs = splitTop(inner).map((a) => a.trim()).filter((a) => /^[A-Za-z_$][\w$.?]*$/.test(a));
      let vals = parts.concat(bareArgs).join(' ');
      const pieces = parts.concat(bareArgs);   // (e): each piece of the values, for the name-shaped call read alone
      const shapes = new Set();
      for (const p of new Set(parts.map((x) => x.trim()).concat(bareArgs))) {
        if (!IDENT.test(p) || literals.has(p)) continue;   // r12017 (a): a literal is no variable
        const isParam = READ.param && paramHere(p, op);   // (b): a parameter is the caller's value — never followed here
        let d = isParam ? null : follow(p);
        if (d === null && !isParam) d = followAll(p);   // RULE 2
        if (d === null && file && declHere[file]) for (const k of Object.keys(declHere[file])) {   // r14651: DECLARED HERE — the one seam the row names, read by its one declaration
          if (d !== null || k.split(' ')[0] !== p || !!declHere[file][k].param !== !!isParam) continue;   // r15452 (5): a name's second seam is a row of its own («e (…)»)
          const row = declHere[file][k], at = `${file} ${k}`, j = i - (row.next ?? 1);   // r14762: next 0 = the declaration's own line
          if (j >= 0 && L[j].replace(/\s+\/\/[^'"`]*$/, '').trim() === row.decl && (declMet.get(at) || 0) < 1) { declMet.set(at, (declMet.get(at) || 0) + 1); d = row.param ? '' : row.decl.replace(/^(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*/, '').replace(/;\s*$/, ''); }
        }
        if (d !== null && READ.test) d = printedOf(d);   // (f): a declaration's own test is no value of the name
        if (d !== null) { const dd = READ.parts ? codeOnly(d) : d; vals += ' ' + dd; pieces.push(dd); followed.set(p, dd); }
        else if (bareArgs.includes(p) && !isWrapCall) shapes.add('unseen: a variable not followed');
        else if (NAME_SHAPED.test(p)) shapes.add('unseen: a name-shaped value');
      }
      const hits = FIELDS.filter(([, rx]) => rx.test(vals)).map(([f]) => f);
      if (HELP_G) for (const hm of vals.matchAll(HELP_G)) for (const f of helpers.get(hm[1])) if (!hits.includes(f)) hits.push(f);   // RULE 1
      if (KEYS) for (const km of vals.matchAll(KEYS)) for (const f of keys.get(km[1])) if (!hits.includes(f)) hits.push(f);           // its extension
      // r15183 A MOUNT'S FOLDER under its short name: a whole printed value or a bare argument, never a word inside one
      if (!hits.includes(MOUNT_FIELD) && parts.concat(bareArgs).some((x) => MOUNT_SHORT_RE.test(x.trim()))) hits.push(MOUNT_FIELD);
      // r12938 THE ADDRESS CLASS — read BEFORE the name word and the blind shapes, so a line it admits reads as before: each part (and
      // bare argument) whose OWN printed code (a template inside it is its own part) or followed value carries an address is a carrier;
      // the hit goes when every carrier is an entry of its file — a kept part, a kind's part, a code-name call — within what it admits.
      // r15183: a mount's folder by the same loop, its one table the folders kept (r15452 (4): and a folder a person chose)
      for (const [FIELD, holds, tables] of [
        [ADDRESS_FIELD, (x) => ADDRESS_RE.test(x), [[kept[file] || {}, addressMet, (v) => v.lines], [kinds[file] || {}, addressMet, (v) => v], [codeCalls[file] || {}, codeCallMet, (v) => v.calls]]],
        [MOUNT_FIELD, (x, whole) => MOUNT_FOLDER_RE.test(x) || MOUNT_SHORT_RE.test(whole), [[keptFolders[file] || {}, folderMet, (v) => v.lines]]],
        [FOLDER_FIELD, (x) => FOLDER_RE.test(x), [[keptFolders[file] || {}, folderMet, (v) => v.lines]]],   // r15452 (4)
      ]) {
        if (!file || !hits.includes(FIELD)) continue;
        const carries = (x, whole) => holds(x, whole) || (HELP_G !== null && [...x.matchAll(HELP_G)].some((hm) => helpers.get(hm[1]).includes(FIELD)))
          || (KEYS !== null && [...x.matchAll(KEYS)].some((km) => keys.get(km[1]).includes(FIELD)));
        const carriers = [];
        for (const rp of new Set(rawParts.concat(bareArgs.filter((a) => !rawParts.includes(a))))) {
          let own = READ.parts ? ownCode(rp) : rp;
          if (READ.test) own = printedOf(own);
          const whole = own.trim();
          if (followed.has(rp.trim())) own += ' ' + followed.get(rp.trim());
          if (carries(own, whole)) carriers.push(rp.replace(/\s+/g, ''));
        }
        const admitOf = (k) => {
          for (const [t, met, n] of tables) {
            const kk = Object.keys(t).find((x) => x.replace(/\s+/g, '') === k);
            if (kk !== undefined) return { met, at: `${file} ${kk}`, n: n(t[kk]) || 0 };
          }
          return null;
        };
        const adm = carriers.map(admitOf);
        if (carriers.length && adm.every((a) => a !== null && (a.met.get(a.at) || 0) < a.n)) {
          for (const a of new Map(adm.map((x) => [x.at, x])).values()) a.met.set(a.at, (a.met.get(a.at) || 0) + 1);
          hits.splice(hits.indexOf(FIELD), 1);
        }
      }
      // RULE 3: a name word — a hit of its own field on a line no other field holds (a line already a hit is counted once, r11577 (2b): its
      // cut names the id for every value of it); the named code list reads nothing, the path half's words UNSEEN
      if (!hits.length) for (const cm of vals.matchAll(CAMEL_RE)) {
        const w = cm[2];
        if (FIELDS.some(([, rx]) => rx.test(w)) || Object.hasOwn(NAME_WORD_CODE, w)) continue;
        if (Object.hasOwn(NAME_WORD_PATH, w)) { shapes.add("unseen: a path (the path half's)"); continue; }
        if (!hits.includes(NAME_WORD_FIELD)) hits.push(NAME_WORD_FIELD);
      }
      if (!closed) shapes.add('unseen: a call not closed');
      // r13006: a parse error's message — r13217 (3) / r13221: or the fault itself, its catch's binding printed as a value, never as a test
      const faultAt = (b) => READ.bare && b !== null && new RegExp(`(?<![\\w$.!])(?<!typeof )${esc(b)}(?![\\w$]|\\s*(?:\\?\\.|\\.|\\[|&&|\\?|[=!]==?|instanceof\\b))`).test(vals);
      if (READ.json && jsonCatch.some(([c0, c1, b]) => c0 <= op && op < c1 && (/\.message\b/.test(vals) || faultAt(b)))) shapes.add(JSON_SHAPE);
      if (!hits.length) {
        const memberHere = new Set();
        for (const mm of vals.matchAll(NAME_MEMBER)) {
          const recv = mm[1].replace(/\?/g, ''), last = recv.split('.').pop(), tail = vals.slice(mm.index, mm.index + mm[0].length);
          if (/\.name\b/.test(tail) && (NO_PERSON.includes(last) || last === 'constructor')) continue;
          if (file && codeMembers[file]) {   // r14436 (4): a member the table names for this file, by its own text, is a code name
            const said = tail.replace(/[\s?]/g, ''), key = Object.keys(codeMembers[file]).find((k) => k.replace(/\s+/g, '') === said);
            const at = `${file} ${key}`, n = codeMemberMet.get(at) || 0;
            if (key && memberHere.has(at)) continue;   // r14651: met once for this line (a nested template repeats it)
            if (key && n < (codeMembers[file][key].members || 0)) { codeMemberMet.set(at, n + 1); memberHere.add(at); continue; }   // within what it admits
          }
          shapes.add('unseen: a name-shaped value'); break;
        }
        const callHere = new Set();
        callRead: for (const src of READ.call ? pieces : [vals]) {   // (e): a part's last word and the next part's bracket are no call
          for (const mm of src.matchAll(NAME_CALL)) {
            if (mm[1] === 'nameOf') continue;
            if (file && codeCalls[file]) {   // r12113: a call the table names for this file, by its own text, is a code name
              const recv = /[\w$.?]*$/.exec(src.slice(0, mm.index))[0], [args] = callFrom(src, mm.index + mm[0].length - 1);
              const said = (recv + mm[1] + args).replace(/\s+/g, ''), key = Object.keys(codeCalls[file]).find((k) => k.replace(/\s+/g, '') === said);
              const at = `${file} ${key}`, n = codeCallMet.get(at) || 0;
              if (key && callHere.has(at)) continue;   // met once for this line (a nested template's part repeats it), as a member is (r14651)
              if (key && n < (codeCalls[file][key].calls || 0)) { codeCallMet.set(at, n + 1); callHere.add(at); continue; }   // within what it admits
            }
            shapes.add('unseen: a name-shaped call'); break callRead;
          }
        }
        for (const mm of parts.join(' ').matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)(?![\w$.(])/g)) if (NAME_SHAPED.test(mm[1]) && follow(mm[1]) === null) shapes.add('unseen: a name-shaped value');
      }
      if (maybe) {
        if (hits.length || [...shapes].some((x) => x !== 'unseen: a variable not followed' && x !== 'unseen: a call not closed')) { add(out.unseen, 'unseen: a writer not placed'); out.blind.push(String(i + 1)); }
        continue;
      }
      for (const h of hits) { add(out.hits, h); out.at.push(`${h}:${i + 1}`); }
      if (!hits.length) for (const sh of [...shapes].sort()) { add(out.unseen, sh); out.blind.push(String(i + 1)); }
    }
  }
  return out;
}

/** the whole census over the tree → { files: {file: judgement}, lines, server } */
function censusOf(repo) {
  const read = (f) => { try { return fs.readFileSync(path.join(repo, f), 'utf8'); } catch { return null; } };
  const exists = (f) => { try { return fs.statSync(path.join(repo, f)).isFile(); } catch { return false; } };
  const server = closureOf('server.js', { read, exists });
  const files = {}, texts = {}, errs = {};   // texts: the files holding a callback row's `of` (r14540), read once here
  const ofNames = Object.values(NOT_A_SEAM).flatMap((rs) => Object.values(rs)).filter((r) => r.kind === 'callback').map((r) => r.of);
  let lines = 0;
  for (const f of server) {
    const s = read(f);
    if (s == null) continue;
    if (ofNames.some((o) => s.includes(o))) texts[f] = s;
    lines += s.split('\n').filter((l) => !l.trimStart().startsWith('//') && SEAM.test(l)).length;
    const j = judgeText(s, { file: f });
    if (Object.keys(j.hits).length || Object.keys(j.unseen).length) files[f] = j;
    if (j.errLines.size) errs[f] = j.errLines.size;   // r14812: the lines printing an error by its message
  }
  return { files, lines, server: server.length, list: server, texts, errs };
}
/** 主开发 r12933 / r12938: A KIND'S PROOF over the tree → { found: [words], bad: [why] } — the literals assigned to an origin in its files
 *  (comment lines out: `origin: 'x'`, `origin = 'x'`), and for a parameter the literal each call of its function hands (a call
 *  handing a name is no proof). Its bound: an origin forwarded from another value (origin: late.origin) is the kind it forwards. */
const ORIGIN_ASSIGN = /(?<![\w$.])origin\s*(?::|=(?![=>]))\s*'([^']*)'/g;
function kindProof(kind, { read, files }) {
  const found = new Set(), bad = [];
  for (const f of kind.assigned) {
    const s = read(f);
    if (s == null) { bad.push(`${f}: not in the tree`); continue; }
    for (const l of s.split('\n')) if (!/^\s*(?:\/\/|\*|\/\*)/.test(l)) for (const m of l.matchAll(ORIGIN_ASSIGN)) found.add(m[1]);
  }
  if (kind.calls) {
    const callRe = new RegExp(`(?<![\\w$.])${esc(kind.calls)}\\s*\\(`, 'g');
    for (const f of files) {
      const s = read(f);
      if (s == null || !s.includes(kind.calls)) continue;
      for (const m of s.matchAll(callRe)) {
        if (/\bfunction\s*$/.test(s.slice(Math.max(0, m.index - 12), m.index))) continue;   // its own declaration
        const [call] = callFrom(s, m.index + m[0].length - 1), o = /(?<![\w$.])origin\s*:\s*('([^']*)'|[^,}\s)]+)/.exec(call);
        if (o && o[2] !== undefined) found.add(o[2]);
        else if (o) bad.push(`${f}:${s.slice(0, m.index).split('\n').length} hands origin by ${o[1]}`);
      }
    }
  }
  return { found: [...found].sort(), bad };
}
const countsOf = (j) => ({ ...j.hits, ...j.unseen });

/** the table's verdict → [findings] (empty = green) */
function tableFindings(census, table, ratchet = JOURNAL_NAMES_RATCHET, lanes = LANES) {
  const out = [], seen = new Map();
  for (const [lane, rows] of Object.entries(table.rows || {})) {
    if (!lanes.includes(lane)) out.push(`a block of an unknown lane: ${lane}`);
    for (const f of Object.keys(rows)) { if (seen.has(f)) out.push(`${f}: in two blocks (${seen.get(f)}, ${lane})`); seen.set(f, lane); }
  }
  const rowOf = (f) => { for (const rows of Object.values(table.rows || {})) if (rows[f]) return rows[f]; return null; };
  for (const [f, j] of Object.entries(census.files)) {
    const row = rowOf(f), c = countsOf(j);
    if (!row) { out.push(`${f}: ${Object.entries(c).map(([k, v]) => `${v} ${k}`).join(', ')} — NO ROW (a NEW person-given or blind line: name the id instead, ${Object.values(ID_TABLE).join(' / ')})`); continue; }
    for (const [k, v] of Object.entries(c)) if (v > (row[k] || 0)) out.push(`${f}: ${v} ${k} above its row's ${row[k] || 0} (a NEW line, at ${(k.startsWith('unseen: ') ? j.blind : j.at.filter((x) => x.startsWith(k + ':')).map((x) => x.split(':').pop())).join(', ')})`);
  }
  for (const [lane, rows] of Object.entries(table.rows || {})) for (const [f, row] of Object.entries(rows)) {
    const c = census.files[f] ? countsOf(census.files[f]) : {};
    for (const [k, v] of Object.entries(row)) if ((c[k] || 0) < v) out.push(`${f}: its row's ${v} ${k} above the file's ${c[k] || 0} — lower the row in the commit that cures it (lane ${lane})`);
  }
  out.push(...ratchetMoves(ratchet));   // B-ae8c (r11789): a rise is red unless it is a move both lanes name
  for (const lane of lanes) {
    if (!(table.rows || {})[lane] && !(ratchet[lane] || []).length) continue;   // a lane of the census with no block and no entry yet
    const rows = (table.rows || {})[lane] || {}, entries = ratchet[lane] || [], tot = [0, 0];
    for (const row of Object.values(rows)) for (const [k, v] of Object.entries(row)) tot[k.startsWith('unseen: ') ? 1 : 0] += v;
    const last = nums(entries[entries.length - 1]);
    if (!last.length || last[0] !== tot[0] || last[1] !== tot[1]) out.push(`lane ${lane}'s last ratchet entry ${last.length ? last.join('/') : 'none'} is not its block's totals ${tot.join('/')}`);
  }
  return out;
}

{
  const census = censusOf(REPO);
  const table = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'journal-names-debt.json'), 'utf8'));
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const hits = Object.values(census.files).reduce((a, j) => a + sum(j.hits), 0);
  const byShape = {};
  for (const j of Object.values(census.files)) for (const [k, v] of Object.entries(j.unseen)) byShape[k] = (byShape[k] || 0) + v;
  console.log(`B-ae8c THE CENSUS: ${census.server} server-side files (the import closure of server.js, src/agentd/ out), ${census.lines} journal call lines; person-given hits ${hits} in ${Object.values(census.files).filter((j) => Object.keys(j.hits).length).length} files; UNSEEN (the blind shape, by shape) ${sum(byShape)}: ${Object.entries(byShape).map(([k, v]) => `${k.slice(8)} ${v}`).join(' · ')}`);
  { const bt = Object.entries(table.rows || {}).map(([l, rows]) => { const t = [0, 0]; for (const r of Object.values(rows)) for (const [k, v] of Object.entries(r)) t[k.startsWith('unseen: ') ? 1 : 0] += v; return [l, t]; });
    console.log(`  THE TABLE BY BLOCK (hits / unseen): ${bt.map(([l, t]) => `lane ${l} ${t[0]} / ${t[1]}`).join(' · ')} — THE TOTAL, the sum of the blocks: ${bt.reduce((a, [, t]) => a + t[0], 0)} / ${bt.reduce((a, [, t]) => a + t[1], 0)}`);
    // B-ae8c (r12053 (3)): THE TOTAL IS ASSERTED, not only printed — the sum of the blocks equals the sum of each lane's LAST ratchet entry
    const lastSum = [0, 1].map((k) => LANES.reduce((a, l) => { const R = JOURNAL_NAMES_RATCHET[l] || []; const e = R.length ? nums(R[R.length - 1]) : [0, 0]; return a + (e[k] || 0); }, 0));
    const blockSum = [0, 1].map((k) => bt.reduce((a, [, t]) => a + t[k], 0));
    ok(lastSum[0] === blockSum[0] && lastSum[1] === blockSum[1], `the census's total is the sum of the blocks: ${blockSum.join(' / ')} = the sum of each lane's last ratchet entry ${lastSum.join(' / ')} (r12053)`, { lastSum, blockSum }); }
  console.log(`  THE ID TABLE: ${Object.entries(ID_TABLE).map(([k, v]) => `${k} → ${v}`).join(' · ')}`);
  const f = tableFindings(census, table);
  ok(f.length === 0, 'no NEW person-given or blind journal line, no row above its file, every lane\'s total only falls (scripts/fixtures/journal-names-debt.json)', f);
  const codeNameEntries = Object.entries(CODE_NAME_HELPERS).flatMap(([f, hs]) => Object.keys(hs).map((h) => `${f} ${h}`));
  const codeNameIdle = codeNameEntries.filter((e) => !codeNameMet.has(e));
  const codeCallEntries = Object.entries(CODE_NAME_CALLS).flatMap(([f, cs]) => Object.keys(cs).map((c) => `${f} ${c}`));
  const codeCallOff = Object.entries(CODE_NAME_CALLS).flatMap(([f, cs]) => Object.entries(cs).filter(([c, e]) => (codeCallMet.get(`${f} ${c}`) || 0) !== e.calls).map(([c, e]) => `${f} ${c}: admits ${e.calls}, met ${codeCallMet.get(`${f} ${c}`) || 0}`));
  ok(codeCallEntries.length > 0 && codeCallOff.length === 0, `THE CODE-NAME CALLS (r12113 / r12114), ${codeCallEntries.length} counted, each met by the census exactly as many times as it admits: ${Object.entries(CODE_NAME_CALLS).map(([f, cs]) => Object.entries(cs).map(([c, e]) => `${f} ${c} (${e.calls}) — ${e.why}`).join('; ')).join('; ')}`, codeCallOff);
  const codeMemberEntries = Object.entries(CODE_NAME_MEMBERS).flatMap(([f, ms]) => Object.keys(ms).map((m) => `${f} ${m}`));
  const codeMemberOff = Object.entries(CODE_NAME_MEMBERS).flatMap(([f, ms]) => Object.entries(ms).filter(([m, e]) => (codeMemberMet.get(`${f} ${m}`) || 0) !== e.members).map(([m, e]) => `${f} ${m}: admits ${e.members}, met ${codeMemberMet.get(`${f} ${m}`) || 0}`));
  ok(codeMemberEntries.length === 10 && codeMemberOff.length === 0, `THE CODE-NAME MEMBERS (r14436 (4) / r14651 / r15452 (2)), ${codeMemberEntries.length} counted (ten rows, no more without a ruling), each met by the census exactly as many times as it admits: ${Object.entries(CODE_NAME_MEMBERS).map(([f, ms]) => Object.entries(ms).map(([m, e]) => `${f} ${m} (${e.members}) — ${e.why}`).join('; ')).join('; ')}`, codeMemberOff);
  const fsEntries = Object.entries(FILE_SEAMS).flatMap(([f, rs]) => Object.entries(rs).map(([n, e]) => ({ at: `${f} ${n}`, f, n, e })));
  const fsOff = fsEntries.map((x) => ({ ...x, met: fileSeamMet.get(x.at) || 0, proof: fileSeamHolds(fs.readFileSync(path.join(REPO, x.f), 'utf8'), x.n, x.e) })).filter((x) => x.met !== x.e.calls || !x.proof.ok).map((x) => `${x.at}: judged ${x.met} call(s) (the row: ${x.e.calls}); ${x.proof.why}`);
  ok(fsEntries.length === 2 && fsOff.length === 0, `A SEAM OF ONE FILE (r14758 (a) / r15051), ${fsEntries.length} rows (each read by 主开发): ${fsEntries.map((x) => `${x.at} — its text argument ${x.e.textArg} judged at each of its ${x.e.calls} calls; ${x.e.why}`).join('; ')}`, fsOff);
  // r14803 (2) / r14812: AN ERROR BY ITS MESSAGE — each file at or under its row (a ceiling), the rows' sum at or under the pin
  {
    const rows = (table.errorByMessage && table.errorByMessage.rows) || {}, bad = errTableFindings(census.errs, rows), sumOf = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))), measured = sorted(census.errs);
    ok(bad.length === 0, `AN ERROR BY ITS MESSAGE (r14803 (2) / r14812), a ratchet of ceilings: ${sumOf(measured)} line(s) in ${Object.keys(measured).length} file(s) measured, each file at or under its row (the rows' sum ${sumOf(rows)}, the pinned total ${ERROR_BY_MESSAGE_PIN[ERROR_BY_MESSAGE_PIN.length - 1][0]}); a file with no row has the ceiling nought; a lane that cures a line leaves the rows to the integrator`, bad);
    if (JSON.stringify(measured) !== JSON.stringify(sorted(rows))) console.log(`ERROR-BY-MESSAGE TO LAY (the integrator, once a train, at the tree — the object errorByMessage.rows of scripts/fixtures/journal-names-debt.json becomes this one; the pin may fall to its sum, ${sumOf(measured)}): ${JSON.stringify(measured)}`);
  }
  const declEntries = Object.entries(DECLARED_HERE).flatMap(([f, rs]) => Object.entries(rs).map(([n, e]) => ({ at: `${f} ${n}`, f, n, e })));
  const declOff = declEntries.filter((x) => (declMet.get(x.at) || 0) !== 1 || (fs.readFileSync(path.join(REPO, x.f), 'utf8').split(x.e.decl).length - 1) !== 1).map((x) => `${x.at}: met ${declMet.get(x.at) || 0} (admits one), its declaration found ${fs.readFileSync(path.join(REPO, x.f), 'utf8').split(x.e.decl).length - 1} time(s) (one meant)`);
  for (const x of declEntries) if (paramUnruled(x.e)) declOff.push(`${x.at}: a parameter row admits everything its door prints — it stands only by the coordinator's word naming the file and its reason (by, said in its why): ${x.e.by || 'none'}`);
  ok(declEntries.length === 4 && declOff.length === 0, `DECLARED HERE (r14651 / r14762 / r15452 (5)), ${declEntries.length} rows (pinned at four: a fifth only by a ruling), each its one seam read by its one declaration, the declaration found once: ${declEntries.map((x) => `${x.at} — «${x.e.decl}», the seam ${x.e.next ? `${x.e.next} line after` : 'on its own line'}${x.e.param ? ' (its own parameter: no value read)' : ''} — ${x.e.why}`).join('; ')}`, declOff);
  const notSeamEntries = Object.entries(NOT_A_SEAM).flatMap(([f, rs]) => Object.keys(rs).map((n) => `${f} ${n}`));
  const notSeamOff = Object.entries(NOT_A_SEAM).flatMap(([f, rs]) => Object.entries(rs).filter(([n, e]) => (notSeamMet.get(`${f} ${n}`) || 0) !== e.calls).map(([n, e]) => `${f} ${n}: admits ${e.calls}, met ${notSeamMet.get(`${f} ${n}`) || 0}`));
  ok(notSeamEntries.length === 4 && notSeamOff.length === 0, `NOT A SEAM (r14540), ${notSeamEntries.length} rows (each read by 主开发; a new row needs 主开发's word), each met by the census exactly as many times as it admits: ${Object.entries(NOT_A_SEAM).map(([f, rs]) => Object.entries(rs).map(([n, e]) => `${f} ${n} (${e.calls}, ${e.kind}) — ${e.why}`).join('; ')).join('; ')}`, notSeamOff);
  const notSeamProofs = Object.entries(NOT_A_SEAM).flatMap(([f, rs]) => Object.entries(rs).map(([n, e]) => ({ at: `${f} ${n}`, ...(e.kind === 'data-file' ? dataFileHolds(census.texts[f] || fs.readFileSync(path.join(REPO, f), 'utf8'), n, e) : e.kind === 'callback' ? callbackHolds(census.texts, e) : e.kind === 'collector' ? collectorHolds(census.texts[f] || fs.readFileSync(path.join(REPO, f), 'utf8'), n, e) : e.kind === 'helper' ? helperHolds(fs.readFileSync(path.join(REPO, f), 'utf8'), n, e) : { ok: false, why: `no kind ${e.kind}` }) })));
  ok(notSeamProofs.every((x) => x.ok), `NOT A SEAM, each row PROVED (r14540): ${notSeamProofs.map((x) => `${x.at} — ${x.why}`).join('; ')}`, notSeamProofs.filter((x) => !x.ok));
  ok(codeNameIdle.length === 0, `THE CODE-NAME HELPERS (r12027 (1)), ${codeNameEntries.length} counted, each met by the census as a helper returning a field: ${Object.entries(CODE_NAME_HELPERS).map(([f, hs]) => Object.entries(hs).map(([h, why]) => `${f} ${h} — ${why}`).join('; ')).join('; ')}`, codeNameIdle);
  // 主开发 r12938: THE ADDRESS CLASS'S TABLES, each entry met exactly as many times as it admits; each kind proved by its code's literals
  const keptOff = Object.entries(ADDRESS_KEPT).flatMap(([f, ps]) => Object.entries(ps).filter(([k, e]) => (addressMet.get(`${f} ${k}`) || 0) !== e.lines).map(([k, e]) => `${f} ${k}: admits ${e.lines}, met ${addressMet.get(`${f} ${k}`) || 0}`));
  ok(Object.keys(ADDRESS_KEPT).length > 0 && keptOff.length === 0, `THE ADDRESSES KEPT (r12938), ${Object.values(ADDRESS_KEPT).reduce((a, ps) => a + Object.keys(ps).length, 0)} counted, each met by the class exactly as many times as it admits: ${Object.entries(ADDRESS_KEPT).map(([f, ps]) => Object.entries(ps).map(([k, e]) => `${f} ${k} (${e.lines}) — ${e.why}`).join('; ')).join('; ')}`, keptOff);
  // 主开发 r15183: THE FOLDER KEPT — one row, met exactly as many times as it admits
  const folderOff = Object.entries(FOLDER_KEPT).flatMap(([f, ps]) => Object.entries(ps).filter(([k, e]) => (folderMet.get(`${f} ${k}`) || 0) !== e.lines).map(([k, e]) => `${f} ${k}: admits ${e.lines}, met ${folderMet.get(`${f} ${k}`) || 0}`));
  ok(Object.values(FOLDER_KEPT).reduce((a, ps) => a + Object.keys(ps).length, 0) === 2 && folderOff.length === 0, `A FOLDER KEPT IN A LINE (r15183 by r11931, r15452 (4)), two rows (a third only by a ruling), met by the census exactly as many times as it admits: ${Object.entries(FOLDER_KEPT).map(([f, ps]) => Object.entries(ps).map(([k, e]) => `${f} ${k} (${e.lines}) — ${e.why}`).join('; ')).join('; ')}`, folderOff);
  const readRepo = (f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { return null; } };
  const kindOff = Object.entries(KIND_PARTS).flatMap(([f, ps]) => Object.entries(ps).filter(([k, n]) => (addressMet.get(`${f} ${k}`) || 0) !== n).map(([k, n]) => `${f} ${k}: admits ${n}, met ${addressMet.get(`${f} ${k}`) || 0}`));
  const proofs = Object.entries(ORIGIN_KINDS).map(([name, k]) => { const pr = kindProof(k, { read: readRepo, files: census.list }), want = [...k.words].sort(); return { name, proved: JSON.stringify(pr.found) === JSON.stringify(want) && pr.bad.length === 0, found: pr.found, want, bad: pr.bad }; });
  ok(kindOff.length === 0 && proofs.every((x) => x.proved), `THE ORIGIN KINDS (r12933 / r12938), each PROVED by the literals its code assigns and its callers hand, each part met exactly: ${Object.entries(ORIGIN_KINDS).map(([name, k]) => `${name} ∈ {${k.words.join(', ')}} — ${k.why}`).join('; ')}`, { kindOff, unproved: proofs.filter((x) => !x.proved) });
  ok(census.server > 100 && census.lines > 1000, `the census reads the hub's server side (${census.server} files, ${census.lines} journal call lines): a census that reads nothing finds nothing`, { server: census.server, lines: census.lines });

  // ── PLANTED CONTROLS (a census that can find nothing is no census: each built here at run time, judged by the same reader) ──
  const one = (src) => judgeText(src), W = '`', U = (j, k) => j.unseen[`unseen: ${k}`] || 0;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(same(Object.keys(one(`console.warn(${W}[x] \${session.name}: held${W});\n`).hits), ['conversation name/title']) && same(one(`console.warn(${W}[x] \${session.id}: held${W});\n`), { hits: {}, unseen: {}, at: [], blind: [] }),
    'PLANTED: a line naming a conversation by its name is a hit; the same line naming its id is none');
  const planted = {
    'conversation name/title': '${s.title}', 'machine name': '${h.name}', 'profile label': '${profile.label}', 'storage (account) name': '${account.name}',
    'a name looked up by id': '${nameOf(key)}', 'a person address': '${user.email}', 'Task Group title': '${group.title}',
    'channel conversation title': '${thread.title}', 'mount name': '${mount.name}', 'a folder a person chose': '${cwd}', 'an id built from an address': '${emailKey}',
    [ADDRESS_FIELD]: '${rec.publicUrl}', 'a person\'s own sentence': '${req.body.note}', [MOUNT_FIELD]: '${rec.mountpoint}',   // stale-pins: kept — a planted spelling
  };
  const wrong = Object.entries(planted).filter(([field, v]) => !(one(`console.log(${W}[x] ${v}${W});\n`).hits[field] === 1));
  ok(wrong.length === 0 && Object.keys(planted).length === FIELDS.length, `PLANTED: each of the ${FIELDS.length} fields of the closed list, planted once, is counted in its field`, wrong);
  const idLines = ['${h.id}', '${profileId}', '${m.id}', '${account.id}', '${sessionId}'].filter((v) => { const j = one(`console.log(${W}[x] ${v}${W});\n`); return Object.keys(j.hits).length || Object.keys(j.unseen).length; });
  ok(idLines.length === 0, 'PLANTED: the ids of THE ID TABLE (a machine\'s, a profile\'s, a mount\'s, an account row\'s, a conversation\'s) are neither a hit nor UNSEEN', idLines);
  ok(one(`const hosts = create({ log: console });\nfunction f(h) {\n  this.log(${W}[hosts] \${h.name} gone${W});\n  log.warn(${W}[hosts] \${h.name} back${W});\n}\n`).hits['machine name'] === 2,
    'PLANTED: an INJECTED logger (this.log, log.warn) naming a machine is counted');
  ok(one(`const who = into.name || intoId;\nconsole.log(${W}[accounts] \${who}: merged${W});\n`).hits['storage (account) name'] === 1, 'PLANTED: ONE HOP — a bare name declared from a person-given value is counted by that value');
  const blind = one(`function f(who) { console.log(${W}[x] \${who}: gone${W}); }\n`);
  ok(U(blind, 'a name-shaped value') === 1 && Object.keys(blind.hits).length === 0, 'PLANTED: the BLIND SHAPE — a bare name-shaped value the census cannot follow is UNSEEN, counted, never green by silence');
  ok(Object.keys(one(`// console.log(${W}\${session.name}${W});\n`).hits).length === 0, 'PLANTED: a commented-out line is no journal line');
  // r11577 (2a): whatever the receiver, and a name-shaped call
  ok(U(one(`console.log(${W}[x] \${a.name}${W});\n`), 'a name-shaped value') === 1 && U(one(`console.log(${W}[x] \${pool.label}${W});\n`), 'a name-shaped value') === 1,
    'PLANTED (r11577 (2a)): a name-shaped value on ANY receiver the closed list does not spell (a.name, pool.label) is UNSEEN, never green by silence');
  ok(U(one(`console.log(${W}[x] \${labelOf(x)}${W});\n`), 'a name-shaped call') === 1 && U(one(`console.log(${W}[x] \${path.basename(file)}${W});\n`), 'a name-shaped call') === 1,
    'PLANTED (r11577 (2a)): a call whose own name is name-shaped (labelOf, basename) is UNSEEN');
  // r11577 (2b): THE NAMED NO-PERSON RECEIVERS, both ways; a closed-list field counted once
  const nope = ['${e.name}', '${err.name}', '${error.name}', '${ex.name}', '${x.constructor.name}'].filter((v) => { const j = one(`console.log(${W}[x] ${v}${W});\n`); return Object.keys(j.hits).length || Object.keys(j.unseen).length; });
  ok(nope.length === 0 && U(one(`console.log(${W}[x] \${e.label}${W});\n`), 'a name-shaped value') === 1,
    'PLANTED (r11577 (2b)): an error\'s own .name (e, err, error, ex) and a class\'s .constructor.name are no person\'s — none; the same receiver\'s .label is UNSEEN', nope);
  const once = one(`console.log(${W}[x] \${session.name} \${p.label}${W});\n`);
  ok(same(once.hits, { 'conversation name/title': 1 }) && same(once.unseen, {}), 'PLANTED (r11577 (2b)): a closed-list field stays a hit, counted once — never also UNSEEN', once);
  // r11577 (2c): THE KEEPER's seam — an optional call
  ok(U(one(`log.warn?.(${W}[browser] \${p.id} "\${p.label}": held${W});\n`), 'a name-shaped value') === 1 && one(`log.log?.(${W}[browser] \${h.name}${W});\n`).hits['machine name'] === 1 && one(`console.warn?.(${W}[x] \${h.name}${W});\n`).hits['machine name'] === 1,
    'PLANTED (r11577 (2c)): the browser keeper\'s seam, an OPTIONAL call (log.warn?.(…), log.log?.(…), console.warn?.(…)), is read');
  // r11577 (2d): every seam shape the reader could not see — each read, or counted UNSEEN
  const wrap = one(`const ledgerSay = (L, line) => { try { L.log.warn(line); } catch { } };\nledgerSay(L, ${W}[x] \${h.name}${W});\n`);
  const shapes = {
    'a writer handed on, called bare (log)': one(`log(${W}[x] \${h.name}${W});\n`).hits['machine name'] === 1,
    'a local wrapper (its own parameter is the text)': same(wrap.hits, { 'machine name': 1 }) && same(wrap.unseen, {}),
    'a writer not placed (note) — UNSEEN': U(one(`note(${W}[x] \${h.name}${W});\n`), 'a writer not placed') === 1,
    'a line built in a variable first': one(`const line = ${W}[x] \${h.name}${W};\nconsole.log(line);\n`).hits['machine name'] === 1,
    'a variable reassigned — UNSEEN': U(one('let line = a;\nline = b + c;\nconsole.log(line);\n'), 'a variable not followed') === 1,
    'a call longer than five lines': one(`console.warn(\n  '[x]',\n  1,\n  2,\n  3,\n  4,\n  ${W}\${h.name}${W}\n);\n`).hits['machine name'] === 1,
    'a helper that builds the text (its arguments read)': U(one(`log.warn?.(${W}[browser] \${BE.line({ id: p.id, label: p.label })}${W});\n`), 'a name-shaped value') === 1,
    'a pass-through writer is no line': same(one('const o = { log: (m) => console.log(m) };\n'), { hits: {}, unseen: {}, at: [], blind: [] }),
  };
  const missed = Object.entries(shapes).filter(([, v]) => !v).map(([k]) => k);
  ok(missed.length === 0, `PLANTED (r11577 (2d)): every seam shape the reader could not see is read or counted UNSEEN — ${Object.keys(shapes).join('; ')}`, missed);
  // r11949 / r11951 / r11960: THE FOUR READS, each planted both ways
  const EMPTY = { hits: {}, unseen: {}, at: [], blind: [] };
  const four = {
    'rule 1: a helper returning a name, printed through a local, is a HIT': one(`const machineOf = (id) => { const h = get(id); return (h && (h.name || h.id)) || String(id); };\nfunction f(id) { const machine = machineOf(id);\n  log(${W}[x] \${machine}: asks${W});\n}\n`).hits['machine name'] === 1,
    'rule 1: a helper whose field word stands only inside a string is clean (it returns a word)': same(one(`const wordOf = (v) => { if (String(v).includes('@')) return ${W}\${kind || 'email'}:…${W}; return String(v); };\nfunction f(v) { const w0 = wordOf(v);\n  log(${W}[x] \${w0}${W});\n}\n`), EMPTY),
    'rule 1: a function longer than the bound (20 000 characters) is no helper — a factory or an engine, its return an API': same(one(`const machineOf = (id) => { const h = get(id);\n${'  noop();\n'.repeat(2600)}  return (h && h.name) || String(id); };\nfunction f(id) { const m0 = machineOf(id);\n  log(${W}[x] \${m0}: asks${W});\n}\n`), EMPTY),
    'rule 1: a helper returning an id alone is clean': same(one(`const idOf = (id) => { const h = get(id); return (h && h.id) || String(id); };\nfunction f(id) { const who2 = idOf(id);\n  log(${W}[x] \${who2}: asks${W});\n}\n`), EMPTY),
    'rule 1, its extension: a key filled from such a call carries its field': one(`const machineOf = (id) => { const h = get(id); return h ? h.name : String(id); };\nfunction f(id) { const k = { id, machine: machineOf(id) };\n  log(${W}[x] \${k.machine}: asks${W});\n}\n`).hits['machine name'] === 1,
    'rule 1, its extension: a key filled from an id is clean': same(one(`function f(id) { const k = { id, machine: String(id) };\n  log(${W}[x] \${k.machine}: asks${W});\n}\n`), EMPTY),
    'rule 2: a name declared twice, each from a field (a parameter of that name no declaration), is a HIT': one(`function a(machine = null) { return machine; }\nfunction b(h) { const machine = h.name || h.id;\n  log(${W}[x] \${machine} b${W});\n}\nfunction c(h) { const s0 = 1, machine = h.name;\n  log(${W}[x] \${machine} c${W});\n}\n`).hits['machine name'] === 2,
    'rule 2: a name declared twice, one from an id, is not followed (clean)': same(one(`function b(h) { const machine = h.name;\n  log(${W}[x] \${machine} b${W});\n}\nfunction c(h) { const machine = h.id;\n  log(${W}[x] \${machine} c${W});\n}\n`), EMPTY),
    'rule 3, counted once: session.name beside a name word is one field': same(one(`log(${W}[x] \${session.name} \${e.fromName}${W});\n`).hits, { 'conversation name/title': 1 }),
    'rule 3: a field ending in a name word is a HIT': one(`log(${W}[x] \${e.fromName}${W});\n`).hits[NAME_WORD_FIELD] === 1,
    'rule 3: a NEW word of that shape outside the code list is a HIT (nobody exempts by silence)': one(`log(${W}[x] \${row.ownerTitle}${W});\n`).hits[NAME_WORD_FIELD] === 1,
    'rule 3: a word on the named code list is clean': same(one(`log(${W}[x] \${s.sockName}${W});\n`), EMPTY),
    "rule 3: copyName is the path half's — an UNSEEN row with that reason": U(one(`log(${W}[x] \${copyName}${W});\n`), "a path (the path half's)") === 1,
    'rule 3, counted once: a line a field already holds takes no second field (treeName = session.name: a conversation name only)': same(one(`const treeName = session.name || sid;\nconsole.log(${W}[x] \${treeName}${W});\n`).hits, { 'conversation name/title': 1 }),
    "rule 3: secondName is the path half's too — an UNSEEN row": U(one(`log(${W}[x] \${secondName}${W});\n`), "a path (the path half's)") === 1,
    'rule 3: the closed list keeps its own field (sessionName is a conversation name, not a name word)': same(one(`log(${W}[x] \${sessionName}${W});\n`).hits, { 'conversation name/title': 1 }),
  };
  const fourBad = Object.entries(four).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r12017: (a) A LITERAL IS NO VARIABLE, (b) EACH SEAM OF A LINE IS JUDGED — each planted, each with its RED (the reader as it stood)
  const TWO = `console.log('[x] start'); console.warn(${W}[x] \${h.name}${W});\n`;
  const r12017 = {
    '(a) a literal handed to a journal call is clean: say(false), log(null), console.log(true, undefined), console.warn(5)': same(one(`say(false);\nlog(null);\nconsole.log(true, undefined);\nconsole.warn(5);\n`), EMPTY),
    '(a) RED: the reader without it reads the planted say(false) UNSEEN, a variable not followed': U(judgeText(`say(false);\n`, { literals: new Set() }), 'a variable not followed') === 1,
    '(b) the SECOND journal call of a line is judged: its machine name is a HIT': same(one(TWO).hits, { 'machine name': 1 }),
    '(b) two calls on one line, each naming a machine, are two hits': one(`log(${W}\${h.name}${W}); log(${W}\${h.name}${W});\n`).hits['machine name'] === 2,
    '(b) RED: the reader at a line\'s first seam alone misses it': same(judgeText(TWO, { each: false }), EMPTY),
  };
  const r12017Bad = Object.entries(r12017).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r12027 (1): the code-name table, planted both ways, and an entry that meets nothing
  const CN = `const wordOf = (s, file) => (s ? s.name : String(file || ''));\nfunction f(s) { say(${W}[x] \${wordOf(s)} held${W}); }\n`, cnT = { 'x.js': { wordOf: 'a code name' } };
  const CN_ID = `const idOf = (s) => (s ? s.id : '');\nfunction f(s) { say(${W}[x] \${idOf(s)} held${W}); }\n`;
  judgeText(CN_ID, { file: 'z.js', codeNames: { 'z.js': { idOf: 'an id' } } });
  const r12027 = {
    '(1) a helper on the code-name table is no field: its call reads clean': same(judgeText(CN, { file: 'x.js', codeNames: cnT }), EMPTY),
    '(1) the same helper in a file the table does not name is a HIT (a conversation name)': judgeText(CN, { file: 'y.js', codeNames: cnT }).hits['conversation name/title'] === 1,
    '(1) RED: an entry whose helper returns no field meets nothing (the pin reads it idle)': codeNameMet.has('x.js wordOf') && !codeNameMet.has('z.js idOf'),
  };
  const r12027Bad = Object.entries(r12027).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r12113: the code-name CALL table, planted both ways, and an entry that meets nothing
  const CC = `function f(p, dir) { log.warn?.(${W}[x] \${p.id}: the lock on \${path.basename(String(dir))} is stale${W}); }\n`, ccT = { 'x.js': { 'path.basename(String(dir))': { calls: 1, why: 'a code name' } } };
  judgeText(`function f(p) { log.warn?.(${W}[x] \${p.id} held${W}); }\n`, { file: 'z.js', codeCalls: { 'z.js': { 'path.basename(String(dir))': { calls: 1, why: 'not here' } } } });
  const CC2 = `function g(p, dir) { log.warn?.(${W}[x] the lock on \${path.basename(String(dir))} kept${W}); log.warn?.(${W}[x] again \${path.basename(String(dir))}${W}); }\n`;
  const r12113 = {
    'a call on the code-name call table reads clean in its file': same(judgeText(CC, { file: 'x.js', codeCalls: ccT }), EMPTY),
    'the same call in a file the table does not name is UNSEEN, a name-shaped call': U(judgeText(CC, { file: 'y.js', codeCalls: ccT }), 'a name-shaped call') === 1,
    'another name-shaped call on the same line is still UNSEEN (the table names one call, never a line)': U(judgeText(`function f(p, dir) { log.warn?.(${W}[x] \${path.basename(String(dir))} \${ownerLabel(p)}${W}); }\n`, { file: 'x2.js', codeCalls: { 'x2.js': ccT['x.js'] } }), 'a name-shaped call') === 1,
    'RED: an entry whose call the file does not hold meets nothing (the pin reads it idle)': codeCallMet.get('x.js path.basename(String(dir))') >= 1 && !codeCallMet.get('z.js path.basename(String(dir))'),
    'RED (r12114 (3)): a SECOND call of the same text in that file is UNSEEN, the entry admitting one': U(judgeText(CC2, { file: 'w.js', codeCalls: { 'w.js': { 'path.basename(String(dir))': { calls: 1, why: 'one' } } } }), 'a name-shaped call') === 1,
  };
  const r12113Bad = Object.entries(r12113).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r14436 (4): the code-name MEMBER table, planted — its own file clean, and its three controls
  const CM = `function f(p, nrec) { log.log?.(${W}[x] \${p.id} on the display \${nrec.display}${W}); }\n`, cmT = { 'x.js': { 'nrec.display': { members: 1, why: 'a display of the machine' } } };
  judgeText(`function f(p) { log.log?.(${W}[x] \${p.id} held${W}); }\n`, { file: 'z.js', codeMembers: { 'z.js': { 'nrec.display': { members: 1, why: 'not here' } } } });
  const CM2 = `function g(p, nrec) { log.log?.(${W}[x] on \${nrec.display}${W}); log.log?.(${W}[x] again \${nrec.display}${W}); }\n`;
  const r14436 = {
    'a member on the code-name member table reads clean in its file': same(judgeText(CM, { file: 'x.js', codeMembers: cmT }), EMPTY),
    'CONTROL: the same member in a file the table does not name is UNSEEN, a name-shaped value': U(judgeText(CM, { file: 'y.js', codeMembers: cmT }), 'a name-shaped value') === 1,
    'CONTROL: a SECOND line of the same member in that file is UNSEEN, the entry admitting one': U(judgeText(CM2, { file: 'w.js', codeMembers: { 'w.js': { 'nrec.display': { members: 1, why: 'one' } } } }), 'a name-shaped value') === 1,
    'CONTROL (RED): an entry whose member the file does not hold meets nothing (the pin reads it idle)': codeMemberMet.get('x.js nrec.display') >= 1 && !codeMemberMet.get('z.js nrec.display'),
  };
  const r14436Bad = Object.entries(r14436).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r14540: NOT A SEAM, planted — its own file clean, its three controls, and each kind's proof RED on a planted change
  const NS = `function f(ks) { for (const k of ks) journal(k); }\n`, nsT = { 'x.js': { journal: { calls: 1, kind: 'data-file', why: 'a data file' } } };
  judgeText(`function f(k) { const a = k; }\n`, { file: 'z.js', notSeams: { 'z.js': { journal: { calls: 1, kind: 'data-file', why: 'not here' } } } });
  const NS2 = `function g(ks) { for (const k of ks) { journal(k); journal(k); } }\n`;
  const DF = (extra) => `function journal(keys) {\n  const b = String(keys);\n  if (fd === null) fd = fs.openSync(stampsLog, 'a');\n  fs.writeSync(fd, b);\n  ${extra}\n}\n`, dfRow = { appends: 'stampsLog', logs: 1, bytes: ['b'] };
  const CB = (cb2) => ({ 'a.js': 'function pauseDoorsOf(api, t, { say }) { say(1); }\n', 'b.js': `const sayP = () => { log.warn('[x] paused'); };\npauseDoorsOf(api, T, { say: sayP });\n`, 'c.js': `const sayD = (door) => { ${cb2} };\nreturn pauseDoorsOf({}, T, { say: sayD });\n` });
  const cbRow = { of: 'pauseDoorsOf', callers: { 'b.js': 'sayP', 'c.js': 'sayD' } };
  const r14540 = {
    'a call on the NOT A SEAM list reads clean in its file': same(judgeText(NS, { file: 'x.js', notSeams: nsT }), EMPTY),
    'CONTROL: the same call in a file the list does not name stays a seam (a variable not followed)': U(judgeText(NS, { file: 'y.js', notSeams: nsT }), 'a variable not followed') === 1,
    'CONTROL: one call more in that file stays a seam, the row admitting one': U(judgeText(NS2, { file: 'w.js', notSeams: { 'w.js': { journal: { calls: 1, kind: 'data-file', why: 'one' } } } }), 'a variable not followed') === 1,
    'CONTROL (RED): a row whose call the file does not hold meets nothing (the pin reads it idle)': notSeamMet.get('x.js journal') >= 1 && !notSeamMet.get('z.js journal'),
    'a doc comment\'s line naming the call is never admitted — the row admits the code call (its gate\'s one red: channel-store\'s « *  say() …» line took the admission)': same(judgeText(`/**\n *  say() — a word of a doc comment\n */\nfunction f(ns) { for (const n of ns) say(n); }\n`, { file: 'v.js', notSeams: { 'v.js': { say: { calls: 1, kind: 'callback', why: 'one' } } } }), EMPTY) && notSeamMet.get('v.js say') === 1,
    'the data-file proof holds over a body that appends its file and logs its own failure alone': dataFileHolds(DF("if (e) warn(`[x] the file not written (${e.code})`);"), 'journal', dfRow).ok,
    'RED: a data-file body that GAINS a log call is no proof': !dataFileHolds(DF("warn(`[x] not written`); log.warn('[x] more');"), 'journal', dfRow).ok,
    'RED: a data-file body whose log call carries its keys is no proof': !dataFileHolds(DF('warn(`[x] not written: ${keys}`);'), 'journal', dfRow).ok,
    'the callback proof holds over its two pinned callers, the second comparing the door alone': callbackHolds(CB("if (door === 'x') end();"), cbRow).ok,
    'RED: a THIRD caller of the function is no proof': !callbackHolds({ ...CB("if (door === 'x') end();"), 'd.js': 'pauseDoorsOf(api, T, { say: other });\n' }, cbRow).ok,
    'RED: a caller whose callback hands the door to a journal line is no proof': !callbackHolds(CB('log.warn(`[x] paused at ${door}`);'), cbRow).ok,
  };
  const r14540Bad = Object.entries(r14540).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r14585: the COLLECTOR row, planted — the list's three controls, and each of its three proofs RED on a planted change
  const CF = (o = {}) => `function sayer(said) {\n  if (!Array.isArray(said)) return null;\n  return (w) => { ${o.makerLog || ''}said.push(String(w)); };\n}\nfunction redactUserinfo(text, onMask) { onMask(text.slice(0, 3)); return text; }\nfunction r(raw, { said = null } = {}) {\n  let text = String(raw);\n  const say = sayer(said);\n  ${o.extraBind || ''}\n  text = text.replace(RE, (m, w, v) => { ${o.call || 'if (say) say(w);'} return w + v; });\n  text = redactUserinfo(text, (head) => { if (say) say(head); });\n  return text;\n}\n`;
  const cfRow = { calls: 2, kind: 'collector', maker: 'sayer', heads: ['redactUserinfo'], argsDigest: argsDigestOf(collectorArgs(CF(), 'say')) };
  const CC1 = `function f(ws, say) { for (const w of ws) { if (say) say(w); } }\n`, ccRow = { calls: 1, kind: 'collector', why: 'a collector' };
  judgeText(`function f(w) { const a = w; }\n`, { file: 'z2.js', notSeams: { 'z2.js': { say: ccRow } } });
  const r14585 = {
    'a collector call on the list reads clean in its file': same(judgeText(CC1, { file: 'x3.js', notSeams: { 'x3.js': { say: ccRow } } }), EMPTY),
    'CONTROL: the same call in a file the list does not name stays a seam (a variable not followed)': U(judgeText(CC1, { file: 'y3.js', notSeams: { 'x3.js': { say: ccRow } } }), 'a variable not followed') === 1,
    'CONTROL: one call more in that file stays a seam, the row admitting one': U(judgeText(`function g(ws, say) { for (const w of ws) { if (say) say(w); if (say) say(w); } }\n`, { file: 'w3.js', notSeams: { 'w3.js': { say: ccRow } } }), 'a variable not followed') === 1,
    'CONTROL (RED): a row whose call the file does not hold meets nothing (the pin reads it idle)': notSeamMet.get('x3.js say') >= 1 && !notSeamMet.get('z2.js say'),
    'the collector proof holds over a maker that pushes, one declaration, guarded calls of a head\'s form, a helper handing a slice': collectorHolds(CF(), 'say', cfRow).ok,
    'RED (proof 1): the maker GAINS a log call': !collectorHolds(CF({ makerLog: "log.warn('[x] said');" }), 'say', cfRow).ok,
    'RED (proof 2): say bound to anything but a parameter or its one declaration from the maker': !collectorHolds(CF({ extraBind: 'say = console.log;' }), 'say', cfRow).ok,
    'RED (proof 3, THE HEAD, NEVER THE VALUE): a call that hands the collector the matched value itself (the replace callback\'s whole match)': !collectorHolds(CF({ call: 'if (say) say(m);' }), 'say', cfRow).ok,
    'RED (proof 3): a call under no «if (say)»': !collectorHolds(CF({ call: 'say(w);' }), 'say', cfRow).ok,
    'RED (r14624, the argument digest): one argument changed to ANOTHER NAME OF THE SAME FORM (the head\'s group to the value\'s) — every form still admitted, the digest is not': (() => { const v = collectorHolds(CF({ call: 'if (say) say(v);' }), 'say', cfRow); return !v.ok && /argument texts are not the ones/.test(v.why) && !/a form the row does not admit|hands the matched value/.test(v.why); })(),
  };
  const r14585Bad = Object.entries(r14585).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r14651: DECLARED HERE, planted — its one seam clean; the same name handed to a log call after ANOTHER binding of it (the
  // sign-in's own value) RED; the declaration moved RED; a member met twice in one line met once (the five-row member table)
  const DH = `function f(resolved) {\n  const line = M.fallbackLogLine(resolved);\n  if (line) log.log?.(line);\n}\n`, dhT = { 'p.js': { line: { decl: 'const line = M.fallbackLogLine(resolved);', next: 1, why: 'one' } } };
  const DH2 = DH + `async function g(signin) {\n  let line = String(await signin.password());\n  log.log?.(line);\n}\n`;
  const r14651 = {
    'the one seam DECLARED HERE reads clean (the name read by its one declaration)': same(judgeText(DH + `function h() { const line = 1; }\n`, { file: 'p.js', declHere: dhT }), EMPTY) && declMet.get('p.js line') === 1,
    'CONTROL (RED, r14651 (ii)): a log call handed the name after the sign-in\'s own binding of it stays a finding (a variable not followed)': U(judgeText(DH2, { file: 'p2.js', declHere: { 'p2.js': dhT['p.js'] } }), 'a variable not followed') === 1,
    'CONTROL (RED): the declaration moved one line up — the seam unseen, the row met 0': U(judgeText(`function f(resolved) {\n  const line = M.fallbackLogLine(resolved);\n  const x = 1;\n  if (line) log.log?.(line);\n}\nfunction h() { const line = 2; }\n`, { file: 'p3.js', declHere: { 'p3.js': dhT['p.js'] } }), 'a variable not followed') === 1 && !declMet.get('p3.js line'),
    'a member the table names, met twice in one line (a nested template), is met once for the line': same(judgeText(`function f(o, other) { log.warn?.(${W}[x] \${o ? ${W}on \${other.display}${W} : ''}${W}); }\n`, { file: 'q.js', codeMembers: { 'q.js': { 'other.display': { members: 1, why: 'one' } } } }), EMPTY) && codeMemberMet.get('q.js other.display') === 1,
  };
  const r14651Bad = Object.entries(r14651).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r14707 (apps-ops-door's one call row): the row admits path.dirname of sock's own declaration and no other — a log call
  // handed path.dirname of ANOTHER binding in that file is RED by name (a name-shaped call)
  const AO = `function f(home, other) {\n  const sock = socketPath(home), dir = path.dirname(sock);\n  log.log?.(${W}[apps] door: \${sock}${W});\n  log.log?.(${W}[apps] beside: \${path.dirname(other)}${W});\n}\n`, aoT = { 'a.js': { 'path.dirname(sock)': { calls: 1, why: 'the door\'s own folder' } } };
  const aoJ = judgeText(AO, { file: 'a.js', codeCalls: aoT });
  // the six restatements' gate (bridge-watch 76): a call in a nested template's part is met in the outer part and the inner one
  const CW = `function f(list) {\n  log.log?.(${W}[x] ended (\${list.map((o) => ${W}pid \${o.pid} \${path.basename(o.socket)}${W}).join(', ')})${W});\n}\n`;
  const CW2 = `function g(o) {\n  log.log?.(${W}[x] again \${path.basename(o.socket)}${W});\n}\n`;
  const cwT = (f) => ({ [f]: { 'path.basename(o.socket)': { calls: 1, why: 'a socket the hub made' } } });
  const r14707 = {
    'the call on sock\'s declaration admitted, its line clean; CONTROL (RED): path.dirname of ANOTHER binding in the same file stays a name-shaped call': U(aoJ, 'a name-shaped call') === 1 && codeCallMet.get('a.js path.dirname(sock)') === 1,
    'a call the table names, met twice in one line (a nested template, bridge-watch 76\'s form), is met once for the line': same(judgeText(CW, { file: 'cw.js', codeCalls: cwT('cw.js') }), EMPTY) && codeCallMet.get('cw.js path.basename(o.socket)') === 1,
    'CONTROL (RED): the same call on a SECOND line is no pass — met once a line, never once a file': U(judgeText(CW + CW2, { file: 'cw2.js', codeCalls: cwT('cw2.js') }), 'a name-shaped call') === 1 && codeCallMet.get('cw2.js path.basename(o.socket)') === 1,
  };
  const r14707Bad = Object.entries(r14707).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r14762 (home-rename 192, the SECOND row DECLARED HERE): the refused look's callback hands say the line its callee formed —
  // the name is the callback's own parameter, the seam on the line that declares it; a say handed that name anywhere else is no seam
  // the row admits. Planted in 192's own form: the one-line door `const say = (l) => log.warn(l)` forwards its parameter and is read as
  // a writer handed on (never a finding), so a row naming THAT line would meet nothing — the probe at 0c9c6abd1 read it so
  const HR_DECL = 'const told = new Set(), gone = (old) => look(old, (l) => { told.add(old); say(l); });';
  const HR = `function migrate(log, look) {\n  const say = (l) => log.warn(l);\n  ${HR_DECL}   // a refused look, once a start\n}\n`;
  const hrT = (f, more = {}) => ({ [f]: { l: { decl: HR_DECL, next: 0, param: true, why: 'the look', ...more } } });
  const r14762 = {
    'home-rename 192\'s form: the seam DECLARED HERE (a callback\'s own parameter, the seam on the line that declares it, a trailing comment no part of it) reads clean, the row met once': same(judgeText(HR, { file: 'h.js', declHere: hrT('h.js') }), EMPTY) && declMet.get('h.js l') === 1,
    'CONTROL (RED): the same form in ANOTHER file is no seam this row admits (a variable not followed)': U(judgeText(HR, { file: 'h2.js', declHere: hrT('h.js') }), 'a variable not followed') === 1 && !declMet.get('h2.js l'),
    'CONTROL (RED): a second callback handing say the same name in the same file stays a finding — the row admits its one declaration': U(judgeText(HR + `function other(log, look) {\n  const say = (l) => log.warn(l);\n  let n = 0;\n  look('x', (l) => { n++; say(l); });\n}\n`, { file: 'h3.js', declHere: hrT('h3.js') }), 'a variable not followed') === 1 && declMet.get('h3.js l') === 1,
    'CONTROL (RED): the row without its param word is met 0 (a value row never reads a parameter)': U(judgeText(HR, { file: 'h4.js', declHere: hrT('h4.js', { param: false }) }), 'a variable not followed') === 1 && !declMet.get('h4.js l'),
    'r14789 (2): a parameter row stands by the coordinator\'s word named in it; CONTROL (RED): one without by, or whose why does not name it, is refused by the pin': !paramUnruled(DECLARED_HERE['src/server/home-rename.js'].l) && paramUnruled({ param: true, why: 'the door' }) && paramUnruled({ param: true, by: 'r14762', why: 'the door' }) && !paramUnruled({ why: 'a value row' }),
  };
  const r14762Bad = Object.entries(r14762).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r14758 (a): A SEAM OF ONE FILE and the helper row, planted each way. The helper's call is browser-env 664's form (a local
  // key, the resolver's answer the file binds more than once, an options object) — never a bare forward of the caller's parameters,
  // which the census reads as a wrapper's own body and judges nowhere (a control built on it could never be red: the probe at
  // c8365dbbc read it so)
  const HELPER_CALL = `function g(s) {\n  const res = resolve(s);\n  journal(s.key, res, { remote: false });\n}\nfunction other() { const res = 2; return res; }\n`;
  const FSRC = (extra) => `function journalOnce(reason, line) {\n  log.warn?.(${W}[x] \${line}${W});\n}\nfunction journal(key, res) {\n  journalOnce(${W}r:\${res.why}${W}, ${W}\${key}: \${res.why}${W});\n}\n${HELPER_CALL}${extra}`;
  const fsT = (calls) => ({ 'j.js': { journalOnce: { textArg: 1, calls, why: 'one' } } }), hT = { 'j.js': { journal: { calls: 1, kind: 'helper', writesThrough: 'journalOnce', why: 'one' } } };
  const fsClean = judgeText(FSRC(''), { file: 'j.js', fileSeams: fsT(1), notSeams: hT });
  const fsName = judgeText(FSRC(`function h(key, p) { journalOnce('r2', ${W}\${key}: \${labelOf(p)}${W}); }\n`), { file: 'j2.js', fileSeams: { 'j2.js': fsT(2)['j.js'] }, notSeams: { 'j2.js': hT['j.js'] } });
  const fsPerson = judgeText(FSRC(`function h(key, session) { journalOnce('r3', ${W}\${key}: \${session.name}${W}); }\n`), { file: 'j3.js', fileSeams: { 'j3.js': fsT(2)['j.js'] }, notSeams: { 'j3.js': hT['j.js'] } });
  const fsKey = judgeText(FSRC(`function h(key, session) { journalOnce(${W}\${session.title}${W}, 'a fixed line'); }\n`), { file: 'j4.js', fileSeams: { 'j4.js': fsT(2)['j.js'] }, notSeams: { 'j4.js': hT['j.js'] } });
  const elsewhere = judgeText(HELPER_CALL, { file: 'k.js' });
  const r14758 = {
    'a line formed inside the helper and written through the file\'s seam reads clean; the helper\'s call admitted': same(fsClean, EMPTY) && notSeamMet.get('j.js journal') === 1 && fileSeamMet.get('j.js journalOnce') === 1,
    'CONTROL (RED): a line written through the file\'s seam with a name-shaped call is a finding (a name-shaped call)': U(fsName, 'a name-shaped call') === 1,
    'CONTROL (RED): a line written through the file\'s seam with a person-given value is a hit (conversation name/title)': (fsPerson.hits['conversation name/title'] || 0) === 1,
    'the dedupe key beside the text is never judged (only the text argument is printed)': same(fsKey, EMPTY),
    'CONTROL (RED): a call of a function named journal in a file the row does not name stays a seam (its bare arguments unfollowed)': U(elsewhere, 'a variable not followed') === 1,
    'the proofs: the file\'s seam hands its text to a hub seam; the helper holds no log call and writes through it — RED when the helper logs on its own': fileSeamHolds(FSRC(''), 'journalOnce', { textArg: 1 }).ok && helperHolds(FSRC(''), 'journal', { writesThrough: 'journalOnce' }).ok && !helperHolds(FSRC('').replace("function journal(key, res) {\n", "function journal(key, res) {\n  log.warn('[x] ' + key);\n"), 'journal', { writesThrough: 'journalOnce' }).ok,
  };
  const r14758Bad = Object.entries(r14758).filter(([, v]) => !v).map(([k]) => k);
  // B-ae8c (主开发 r15041 / r15051, lane bl-accounts): A PERSON'S OWN SENTENCE, its size, the arrow seam's proof — and the release's own
  // lines put back in copies of the three product files, each counted where it stood
  const SENT_F = 'a person\'s own sentence', sent = (v) => one(`function f(req) {\n  console.log(${W}[x] ${v}${W});\n}\n`).hits[SENT_F] || 0;
  const sentBare = (body) => one(`function f(req) {\n  ${body}\n}\n`);
  const ASRC = (words, extra = '') => `function g(id) {\n  const sayIt = (line) => { if (seen.has(id)) return; seen.add(id);\n    console.log(${W}[x] \${id}: ${words}${W}); };\n  sayIt(${W}it stays on \${journalWordOf(id)}${W});\n${extra}}\n`;
  const aT = (f, calls) => ({ [f]: { sayIt: { textArg: 0, calls, why: 'one' } } }), GIVEN_CALL = `  sayIt(${W}it stays on \${nameOf(id)}${W});\n`;
  const arrowClean = judgeText(ASRC('it cannot be named; ${line}'), { file: 'a1.js', fileSeams: aT('a1.js', 1) });
  const arrowName = judgeText(ASRC('it cannot be named; ${line}', GIVEN_CALL), { file: 'a2.js', fileSeams: aT('a2.js', 2) });
  const arrowBlind = judgeText(ASRC('it cannot be named; ${line}', GIVEN_CALL), { file: 'a3.js', fileSeams: {} });
  const offAnchors = [], back = (f, pairs) => judgeText(pairs.reduce((t, [now, then]) => { if (t.split(now).length !== 2) offAnchors.push(`${f}: ${now.slice(0, 70)}`); return t.replace(now, () => then); }, fs.readFileSync(path.join(REPO, f), 'utf8')), { file: f });
  const createdWas = back('src/ws-create.js', [
    ["`[session] ${id}: a machine's label before its folder was stripped (${data.hostId || 'this machine'})`", '`[session] stripped display host-label from cwd: ${cwd}`'],
    ["`[session] ${id}: its missing folder was made again, on the person's yes (${data.hostId || 'this machine'})`", '`[session] recreated missing cwd (user-confirmed): ${cwd}`'],
    ["`[session] ${id}: a worktree was asked for and the git-repo probe of its folder could not answer (${data.hostId || 'this machine'}) — letting the CLI decide`", '`[session] worktree requested but the git-repo probe could not answer for ${cwd} — letting the CLI decide`'],
    ['`[session] created ${id} mode=', '`[session] created ${id} "${session.name || \'\'}" mode='],
  ]);
  const noteWas = back('src/server/incident-wiring.js', [['${req.body?.note ? ` (a note of ${String(req.body.note).length} characters)` : \'\'}', '${req.body?.note ? \' — \' + String(req.body.note).slice(0, 80) : \'\'}']]);
  const poolWas = back('src/server/usage-pool-engine.js', [
    ['can take it: it stays on ${journalWordOf(linkId)}`', 'can take it: it stays on ${nameOf(linkId)}`'],
    ['`${journalWordOf(relTo)}, the member it would move onto, bills, and this pool waits by its own setting: it stays on ${journalWordOf(linkId)}`', '`${nameOf(relTo)}, the member it would move onto, bills, and this pool waits by its own setting: it stays on ${nameOf(linkId)}`'],
    ['`its own link moved ${journalWordOf(linkId)} → ${journalWordOf(to)}`', '`its own link moved ${nameOf(linkId)} → ${nameOf(to)}`'],
    ['(${journalWordOf(prov)}) was deleted and nothing can take it', '(${params.provider}) was deleted and nothing can take it'],
  ]);
  const r15041 = {
    'the sentence whole, cut, behind ?., cut beside its own size, joined by +, and followed one hop is a hit': [
      '${req.body.note}', '${String(req.body?.note || \'\').slice(0, 80)}', '${req.body.text}', '${req.body?.message}', '${body.prompt}', '${String(req.body.note).slice(0, 5)} of ${req.body.note.length}', '${req.body?.note ? \' — \' + String(req.body.note).slice(0, 80) : \'\'}',
    ].every((v) => sent(v) === 1) && sentBare('console.log(\'[x] \' + req.body.note);').hits[SENT_F] === 1 && sentBare(`const note = String(req.body?.note || ''); console.log(${W}[x] \${note}${W});`).hits[SENT_F] === 1,
    'its SIZE is none (x.length, String(x).length, Buffer.byteLength(x), with or without the empty fallback, a size followed one hop, the report line as it stands)': [
      '${req.body.note.length}', '${String(req.body.note).length}', '${String(req.body?.text || \'\').length}', '${(req.body.text || \'\').length}', '${Buffer.byteLength(req.body.text)}', '${Buffer.byteLength(String(req.body.text || \'\'))}', `\${req.body?.note ? ${W} (a note of \${String(req.body.note).length} characters)${W} : ''}`,
    ].every((v) => sent(v) === 0) && same(sentBare(`const n = String(req.body?.note || '').length; console.log(${W}[x] \${n}${W});`), EMPTY),
    'a seam of one file bound as an ARROW: its clean call reads clean, a call handing a name looked up by id is a hit — CONTROL (RED): the same file with no row counts nothing': same(arrowClean, EMPTY) && fileSeamMet.get('a1.js sayIt') === 1 && arrowName.hits['a name looked up by id'] === 1 && fileSeamMet.get('a2.js sayIt') === 2 && same(arrowBlind, EMPTY),
    'the arrow\'s proof holds; RED: an arrow whose words say «line» and whose parameter goes nowhere, a name bound twice, a name bound to no arrow': fileSeamHolds(ASRC('it cannot be named; ${line}'), 'sayIt', { textArg: 0 }).ok && !fileSeamHolds(ASRC('the record\'s own line says why'), 'sayIt', { textArg: 0 }).ok && !fileSeamHolds(ASRC('${line}') + ASRC('${line}'), 'sayIt', { textArg: 0 }).ok && !fileSeamHolds(`const sayIt = (line);\nconsole.log(line);\n`, 'sayIt', { textArg: 0 }).ok,
    'RED: ws-create\'s four lines as the release printed them — the folder three times, the given name once': createdWas.hits['a folder a person chose'] === 3 && createdWas.hits['conversation name/title'] === 1,
    'RED: the incident report\'s line as the release printed it — the person\'s own sentence once': noteWas.hits[SENT_F] === 1,
    'RED: the pool engine\'s four lines as the release printed them — a name looked up by id four times, three of them read through the file\'s seam': poolWas.hits['a name looked up by id'] === 4,
    'each of the nine anchors found once in its product file': offAnchors.length === 0,
  };
  const r15041Bad = Object.entries(r15041).filter(([, v]) => !v).map(([k]) => k).concat(offAnchors);
  // B-ae8c (主开发 r15183, lane bl-storage): A MOUNT'S FOLDER — each spelling, what is none, the folder kept, and the release's own lines
  // put back in copies of the three product files, each counted where it stood
  const mnt = (v) => one(`function f(req) {\n  console.log(${W}[x] ${v}${W});\n}\n`).hits[MOUNT_FIELD] || 0;
  const FK = (f) => ({ [f]: { mp: { lines: 1, why: 'planted' } } }), LEFT = `console.warn(${W}[x] a folder left: \${mp} (\${code})${W});\n`;
  const keptIn = (f, text, table = FK(f)) => judgeText(text, { file: f, keptFolders: table });
  const keptClean = keptIn('k1.js', LEFT), keptTwice = keptIn('k2.js', LEFT + LEFT), keptUnnamed = keptIn('k3.js', LEFT, FK('k1.js'));
  const keptBeside = keptIn('k4.js', `console.warn(${W}[x] a folder left: \${mp} of \${rec.remotePath}${W});\n`), keptHop = keptIn('k5.js', `const where = rec.mountpoint;\nconsole.warn(${W}[x] \${where}: a folder left: \${mp}${W});\n`);
  const anchors0 = offAnchors.length;
  const machineWas = back('src/machine-mounts.js', [
    ["${opts.folder && opts.folder !== '~' ? 'a folder' : 'the home folder'}, mode=", "folder=${opts.folder || '~'} mode="],   // stale-pins: kept — the release's line, put back as the red
    ['push mount ${r.id} OK in ${Date.now() - t0}ms → ${hostId} (', 'push mount OK in ${Date.now() - t0}ms → ${r.mountpoint} ('],   // stale-pins: kept — the release's line, put back as the red
    ["${opts.remotePath && opts.remotePath !== '~' ? 'a folder' : 'its home folder'}`", "path=${opts.remotePath || '~'}`"],   // stale-pins: kept — the release's line, put back as the red
    ['pull mount ${r.id} OK in ${Date.now() - t0}ms → ${hostId}`', 'pull mount OK in ${Date.now() - t0}ms → ${r.mountpoint}`'],   // stale-pins: kept — the release's line, put back as the red
    ['pull mount ${rec.id} up: a folder of ${rec.hostId}`', 'pull mount up: ${rec.hostId}:${rec.remotePath} → ${rec.mountpoint}`'],   // stale-pins: kept — the release's line, put back as the red
    ['pull mount ${id}: held — ${h.code}, by pull mount ${h.otherId}`', 'pull mount ${rec && rec.mountpoint}: held — ${h.words}`'],   // stale-pins: kept — the release's line, put back as the red
    ["pull mount ${rec.id}: its heal failed — ${(e && (e.code || e.name)) || 'error'}`", 'pull mount heal failed (${rec.mountpoint}): ${e.message}`'],   // stale-pins: kept — the release's line, put back as the red
    ["pull mount ${rec.id}: its folder's check (ls -A)", "pull mount ${rec.mountpoint}: its folder's check (ls -A)"],   // stale-pins: kept — the release's line, put back as the red
    ['pull mount ${rec.id}: its machine went offline', 'pull mount ${rec.mountpoint}: its machine went offline'],   // stale-pins: kept — the release's line, put back as the red
    ['push mount ${rec.id} is GONE on ${rec.hostId} (', 'push mount ${rec.mountpoint} is GONE on the machine ('],   // stale-pins: kept — the release's line, put back as the red
    ['pull mount ${rec.id} hung — remounting', 'pull mount ${rec.mountpoint} hung — remounting'],   // stale-pins: kept — the release's line, put back as the red
  ]);
  const deviceWas = back('src/device-mount.js', [
    ['pull mount: rclone process ${pid} is asleep', 'pull mount ${mountpoint}: rclone process ${pid} is asleep'],   // stale-pins: kept — the release's line, put back as the red
    ['pull mount: its stale daemon ${id.pid} is asleep', 'pull mount ${mountpoint}: its stale daemon ${id.pid} is asleep'],   // stale-pins: kept — the release's line, put back as the red
    ['pull mount: ended its stale daemon ${id.pid}', 'pull mount ${mountpoint}: ended its stale daemon ${id.pid}'],   // stale-pins: kept — the release's line, put back as the red
    ['held file(s) may read stale', 'held file(s) under ${mountpoint} may read stale'],   // stale-pins: kept — the release's line, put back as the red
    ['answers again — the mount refreshes every', 'answers again — ${mountpoint} refreshes every'],   // stale-pins: kept — the release's line, put back as the red
    ['pull refresh stopped: its rclone exited (', 'pull refresh stopped: rclone for ${mountpoint} exited ('],   // stale-pins: kept — the release's line, put back as the red
    ["`the device's folder is mounted (device:", '`device folder ${remotePath} mounted at ${mountpoint} (device:'],   // stale-pins: kept — the release's line, put back as the red
  ]);
  folderMet.delete('src/mounts.js mp');   // the census met it: the copy is read afresh, its first two lines of the short name admitted
  const mountsWas = back('src/mounts.js', [
    ['mount ${m.id}: a stale daemon still on its mount point at mount time', 'stale daemon still on ${mp} at mount time'],   // stale-pins: kept — the release's line, put back as the red
    ['mount ${id}: rclone refused its non-empty mount point — isolating', 'rclone refused the non-empty mount point ${mp} — isolating'],   // stale-pins: kept — the release's line, put back as the red
    ['mount ${id}: its ${r} daemon (never mounted) — killed', '${r} daemon on ${mp} (never mounted) — killed'],   // stale-pins: kept — the release's line, put back as the red
    ["unmount ${m.id}: its finish threw (${(e && (e.code || e.name)) || 'error'})", 'unmount of ${mp}: its finish threw (${(e && e.message) || e})'],   // stale-pins: kept — the release's line, put back as the red
    ['mount ${id}: removed its leftover mountpoint dir', 'removed leftover mountpoint dir ${mp}'],   // stale-pins: kept — the release's line, put back as the red
    ['mount ${id}: its mount point could not be listed: ${lsReason(ls.stderr)}', 'the mount point ${mp} could not be listed: ${ls.stderr.trim().slice(0, 200)}'],   // stale-pins: kept — the release's line, put back as the red
    ['unmount ${id}: its daemon survived the lazy unmount', 'daemon survived lazy unmount of ${mp}'],   // stale-pins: kept — the release's line, put back as the red
  ]);
  const r15183 = {
    'a mount\'s folder by each word its record keeps it under, whole, behind ?., with a fallback, a push\'s opts.folder, the short name mp, joined by +, handed bare and followed one hop is a hit': [
      '${rec.mountpoint}', '${m?.remotePath || \'~\'}', '${m.customPath}', '${mountpoint}', '${rec && rec.mountpoint}', '${opts.folder || \'~\'}', '${mp}',   // stale-pins: kept — a planted spelling
    ].every((v) => mnt(v) === 1) && ['console.log(\'[x] \' + rec.mountpoint);', 'console.log(\'[x] \' + mp);', 'console.log(\'[x]\', mp);', `const where = rec.mountpoint; console.log(${W}[x] \${where}${W});`].every((b) => sentBare(b).hits[MOUNT_FIELD] === 1),
    'a test of it, an object key, a call of that name, words made from mp and an id are none': [
      '${opts.folder && opts.folder !== \'~\' ? \'a folder\' : \'the home folder\'}', '${rec.mountpoint ? \'a folder\' : \'none\'}', '${words({ mountpoint: 1 })}', '${mountpoint(rec)}', '${placeWords(mp)}', '${rec.id}',
    ].every((v) => mnt(v) === 0),
    'a folder KEPT reads clean in its file, met once; RED: a second line of it, a file the table does not name, a second folder on its line, a name followed to a folder beside it': same(keptClean, EMPTY) && folderMet.get('k1.js mp') === 1 && keptTwice.hits[MOUNT_FIELD] === 1 && keptUnnamed.hits[MOUNT_FIELD] === 1 && keptBeside.hits[MOUNT_FIELD] === 1 && keptHop.hits[MOUNT_FIELD] === 1 && !folderMet.get('k3.js mp') && !folderMet.get('k4.js mp') && !folderMet.get('k5.js mp'),
    'RED: machine-mounts\' eleven lines as the release printed them': machineWas.hits[MOUNT_FIELD] === 11,
    'RED: device-mount\'s seven lines a log call prints, as the release printed them (its unmount lines go through a chosen writer: the field\'s bound)': deviceWas.hits[MOUNT_FIELD] === 7,
    'RED: mounts\' seven lines as the release printed them, beside the two the table keeps (it admits two lines of the short name, never nine)': mountsWas.hits[MOUNT_FIELD] === 7 && folderMet.get('src/mounts.js mp') === 2,
    'each of the twenty-five anchors found once in its product file': offAnchors.length === anchors0,
  };
  const r15183Bad = Object.entries(r15183).filter(([, v]) => !v).map(([k]) => k).concat(offAnchors.slice(anchors0));
  const r15183Met = [machineWas, deviceWas, mountsWas].map((j) => `${j.hits[MOUNT_FIELD] || 0} at ${j.at.filter((x) => x.startsWith(MOUNT_FIELD)).map((x) => x.split(':').pop()).join(', ')}`);
  // 主开发 r14803 (2) / r14812 (C): AN ERROR BY ITS MESSAGE — each form counted, each with its RED copy of the reader without it; what
  // is never counted; once a line; the ceilings: a rise RED, a fall not laid down GREEN, a file with no row RED, the sum above the pin RED
  const EL = (src, offRead) => judgeText(src, offRead ? { read: { ...READ_ALL, [offRead]: false } } : {}).errLines.size;
  const EF = {   // [the text, the read whose RED copy counts it nowhere]
    'the member message of an identifier': [`function f(e) {\n  log(${W}[x] the read failed: \${e.message}${W});\n}\n`, 'errMember'],
    'the member stack of a catch binding': [`function f() {\n  try { a(); } catch (err) { console.warn('[x] ' + err.stack); }\n}\n`, 'errMember'],
    'a catch binding bare in a template part': [`function f() {\n  try { a(); } catch (e) { log(${W}[x] \${e}${W}); }\n}\n`, 'errCatch'],
    'a catch binding bare as an operand': [`function f() {\n  try { a(); } catch (e) { log('[x] ' + ((e && e.code) || e)); }\n}\n`, 'errCatch'],
    'a catch binding handed to String': [`function f() {\n  try { a(); } catch (e) { log('[x] ' + String(e)); }\n}\n`, 'errCatch'],
    'a .catch callback\'s parameter bare': [`function f(p) {\n  p.catch((e) => log(${W}[x] \${e}${W}));\n}\n`, 'errPromise'],
    'a .then call\'s second callback\'s parameter bare': [`function f(p) {\n  p.then((v) => v, (err) => console.warn('[x] ' + err));\n}\n`, 'errPromise'],
  };
  const EN = [   // never counted
    `function f() {\n  try { a(); } catch (e) { log(${W}[x] \${e instanceof TypeError ? 'a type' : 'other'} \${e && e.code} \${typeof e} \${!e}${W}); }\n}\n`,
    `function f(q) {\n  log(${W}[x] \${q.message()}${W});\n}\n`,
    `function f() {\n  try { a(); } catch (e) { log('[x] the message and its stack could not be sent (' + ((e && e.code) || 'an error') + ')'); }\n}\n`,
    `function f(p) {\n  p.then((v) => log(${W}[x] \${v}${W}));\n}\n`,
    `function f(e) {\n  log(${W}[x] \${e}${W});\n}\n`,
  ];
  const ET = (m, r, p = [[9, 'the pin']]) => errTableFindings(m, r, p);
  const r14812 = {
    ...Object.fromEntries(Object.entries(EF).map(([k, [src, rd]]) => [`counted: ${k}; RED: the reader without ${rd} counts it nowhere`, EL(src) === 1 && EL(src, rd) === 0])),
    'never counted: a test of the error (instanceof, &&, typeof, !), a method named message, the words of a string, a then call\'s first callback, a parameter no catch binds': EN.every((s) => EL(s) === 0),
    'once a line: three forms on one line are one line': EL(`function f() {\n  try { a(); } catch (e) { log(${W}\${e.message} \${e.stack} \${e}${W}); }\n}\n`) === 1,
    'a rise is RED by its file': ET({ 'a.js': 3 }, { 'a.js': 2 }).some((x) => x.startsWith('a.js: 3 line(s)')),
    'a fall not laid down is GREEN (the row a ceiling)': ET({ 'a.js': 1 }, { 'a.js': 2 }).length === 0,
    'a file with no row is RED (its ceiling nought)': ET({ 'b.js': 1 }, { 'a.js': 2 }).some((x) => x.startsWith('b.js: 1 line(s)')),
    'the rows\' sum above the pinned total is RED': ET({}, { 'a.js': 5, 'b.js': 5 }).some((x) => x.startsWith('the rows\' sum 10')),
    'a move of lines between files (the destination\'s row up, the source\'s down, the sum kept) is GREEN': ET({ 'a.js': 2, 'c.js': 3 }, { 'a.js': 2, 'c.js': 3 }, [[5, 'the pin']]).length === 0,
    'the pin only falls: an entry above the one before is RED': ET({}, {}, [[5, 'x'], [6, 'y']]).some((x) => x.startsWith('the pinned total rose')),
  };
  const r14812Bad = Object.entries(r14812).filter(([, v]) => !v).map(([k]) => k);
  // 主开发 r12103 (3): THE FALSE READS LEARNED — each planted, each with its RED (the reader with that one read off)
  const off = (k) => ({ read: { ...READ_ALL, [k]: false } });
  const FR = {
    regex: `const probeOf = (s) => { if (/^\\(/.test(s)) return 'x'; return String(s); };\nconst userOf = (u) => { return u.email; };\nfunction f(s) { const w = probeOf(s);\n  log(${W}[x] \${w}${W});\n}\n`,
    comment: `const probeOf = (s) => { // the word${W} it prints\n  return String(s); };\nconst userOf = (u) => { return u.email; };\nfunction f(s) { const w = probeOf(s);\n  log(${W}[x] \${w}${W});\n}\n`,
    decl: 'function say(cwd) {\n  return cwd;\n}\n',
    param: `function a(by) {\n  log(${W}[x] changed by \${by}${W});\n}\nfunction b(s) { const by = s.name; return by; }\nfunction c(s) { const by = s.name; return by; }\n`,
    parts: `function f(n) { log(${W}[x] \${n ? ${W}\${n} display server(s)${W} : ''}${W}); }\n`,
  };
  const r12103 = {
    '(a1) a helper whose body holds a regex literal with a bracket is read to its own close (its returns: no field)': same(judgeText(FR.regex), EMPTY),
    '(a1) RED: the scanner without regex literals reads on into the next function and takes its address': judgeText(FR.regex, off('regex')).hits['a person address'] === 1,
    '(a1) a comment holding a backtick is no template: the helper is read to its own close': same(judgeText(FR.comment), EMPTY),
    '(a1) RED: the scanner without comments opens a template there and reads on': judgeText(FR.comment, off('regex')).hits['a person address'] === 1,
    '(a2) a writer\'s own declaration (function say(cwd) {…}) is no journal call': same(judgeText(FR.decl), EMPTY),
    '(a2) RED: read as a call, its parameter is a folder a person chose': judgeText(FR.decl, off('decl')).hits['a folder a person chose'] === 1,
    '(b) a function\'s own parameter is never followed to a declaration elsewhere in the file': same(judgeText(FR.param), EMPTY),
    '(b) RED: rule 2 follows the file\'s two declarations of that name into a conversation name': judgeText(FR.param, off('param')).hits['conversation name/title'] === 1,
    '(c) a part is read as code: the words of a template inside it are text («display server(s)»)': same(judgeText(FR.parts), EMPTY),
    '(c) RED: read as text, its word «display» is a name-shaped value': U(judgeText(FR.parts, off('parts')), 'a name-shaped value') === 1,
  };
  const r12103Bad = Object.entries(r12103).filter(([, v]) => !v).map(([k]) => k);
  ok(r12103Bad.length === 0, `PLANTED (r12103 (3)): ${Object.keys(r12103).join('; ')}`, r12103Bad);
  // 主开发 r15452 (3): A FUNCTION CALLED AT ONCE is read by what it RETURNS — planted, with its RED (the read off: the whole body is the value)
  const ONCE = {
    work: `async function f(p) { const version = await (async () => { const h = launch({ cwd: p }); let txt = ''; h.on('data', (d) => { txt += d; });\n    return txt.trim(); })();\n  log(${W}[x] = \${version}${W});\n}\n`,
    said: `function f(s) { const w = (() => { try { return s.name; } catch { return ''; } })();\n  log(${W}[x] \${w}${W});\n}\n`,
    given: `function f(s) { const w = (() => { let n = ''; if (s) n = s.name; return n; })();\n  log(${W}[x] \${w}${W});\n}\n`,
    pushed: `function f(s) { const w = (() => { const out = []; out.push(s.name); return out.join(' '); })();\n  log(${W}[x] \${w}${W});\n}\n`,
    handed: `function f(s) { const w = ((x) => { return x; })(s.name);\n  log(${W}[x] \${w}${W});\n}\n`,
  };
  const r15452 = {
    'a folder the body only works in is no printed value (the measurement\'s version run)': same(judgeText(ONCE.work), EMPTY),
    'RED: read whole, that folder is a hit on the line': judgeText(ONCE.work, off('atOnce')).hits['a folder a person chose'] === 1,
    'a name it returns is still read': judgeText(ONCE.said).hits['conversation name/title'] === 1,
    'so is a name its returned local was given later, or was handed by its own method': judgeText(ONCE.given).hits['conversation name/title'] === 1 && judgeText(ONCE.pushed).hits['conversation name/title'] === 1,
    'one handed an argument is read whole, as before': judgeText(ONCE.handed).hits['conversation name/title'] === 1,
  };
  const r15452Bad = Object.entries(r15452).filter(([, v]) => !v).map(([k]) => k);
  ok(r15452Bad.length === 0, `PLANTED (r15452 (3), a function called at once): ${Object.keys(r15452).join('; ')}`, r15452Bad);
  // 主开发 r15452 (4) / (5): THE KEPT-FOLDER TABLE serves a folder a person chose, and a name's SECOND seam is a declared row of its own — each
  // planted, each with its RED
  const ORPHAN = `function kill(pid) { let cwd = ''; cwd = at(pid);\n  log(${W}[x] pid \${pid} (cwd \${cwd})${W});\n}\n`, cwdRow = { cwd: { lines: 1, why: 'planted' } };
  const CRASH = `process.on('uncaughtException', (e) => { stop();\n  console.error(e); process.exit(1);   // the line before the exit\n});\nprocess.on('unhandledRejection', (e) => { console.error('rejected:', e); });\n`;
  const crashRows = { 'e (thrown)': { decl: 'console.error(e); process.exit(1);', next: 0, param: true, why: 'planted' }, 'e (rejected)': { decl: "process.on('unhandledRejection', (e) => { console.error('rejected:', e); });", next: 0, param: true, why: 'planted' } };
  const r15452b = {
    'a folder a person chose, KEPT by its row, reads clean in its file, met once': same(keptIn('o1.js', ORPHAN, { 'o1.js': cwdRow }), EMPTY) && folderMet.get('o1.js cwd') === 1,
    'RED: with no row, in a file the table does not name, and at a second line of it, that folder is a hit': keptIn('o2.js', ORPHAN, {}).hits[FOLDER_FIELD] === 1 && keptIn('o3.js', ORPHAN, { 'o1.js': cwdRow }).hits[FOLDER_FIELD] === 1 && keptIn('o4.js', ORPHAN + ORPHAN, { 'o4.js': cwdRow }).hits[FOLDER_FIELD] === 1,
    'a crash\'s two lines, one name, each its own declared row, read clean, each row met once': same(judgeText(CRASH, { file: 'c1.js', declHere: { 'c1.js': crashRows } }), EMPTY) && declMet.get('c1.js e (thrown)') === 1 && declMet.get('c1.js e (rejected)') === 1,
    'RED: one row alone leaves the other line a finding; so does a third line handing the name': U(judgeText(CRASH, { file: 'c2.js', declHere: { 'c2.js': { 'e (thrown)': crashRows['e (thrown)'] } } }), 'a variable not followed') === 1 && U(judgeText(CRASH + `job.on('end', (e) => { tidy(); console.error(e); });\n`, { file: 'c3.js', declHere: { 'c3.js': crashRows } }), 'a variable not followed') === 1,
  };
  const r15452bBad = Object.entries(r15452b).filter(([, v]) => !v).map(([k]) => k);
  ok(r15452bBad.length === 0, `PLANTED (r15452 (4) / (5)): ${Object.keys(r15452b).join('; ')}`, r15452bBad);
  // 主开发 r12314 (3) (e): A NAME-SHAPED CALL IS READ PIECE BY PIECE (lane bl-windows' survey) — planted, with its RED (the call read off)
  const SF = {
    join: `function f(e, s) { log(${W}[x] \${s.sockName}: \${(e && e.message) || e}${W}); }\n`,
    real: `function f(s) { log(${W}[x] \${labelOf(s)}: gone${W}); }\n`,
  };
  const r12314 = {
    '(e) a part ending in a name word beside the next part\'s bracket is no call (s.sockName, then (e && e.message))': U(judgeText(SF.join), 'a name-shaped call') === 0,
    '(e) RED: read across the join of the two pieces (the reader as it stood: the call read off, and (f) the test-only read, which prints that part as e.message e), «sockName (e && e.message)» is a name-shaped call': U(judgeText(SF.join, { read: { ...READ_ALL, call: false, test: false } }), 'a name-shaped call') === 1,
    '(e) a name-shaped call inside one piece is still read (labelOf(s))': U(judgeText(SF.real), 'a name-shaped call') === 1,
  };
  const r12314Bad = Object.entries(r12314).filter(([, v]) => !v).map(([k]) => k);
  ok(r12314Bad.length === 0, `PLANTED (r12314 (3)): ${Object.keys(r12314).join('; ')}`, r12314Bad);
  // 主开发 r12922 / r12931 / r12938: THE ADDRESS CLASS — each read planted both ways, each table both ways, each with its RED
  const AD = {
    test: `function f(rec, lanTarget) { log(${W}[x] \${rec.id} → \${lanTarget ? 'a LAN target' : rec.hostId}${W}); }\n`,
    bound: `function f(rec, lanTarget) { log(${W}[x] \${rec.id} → \${lanTarget ? lanTarget : 'none'}${W}); }\n`,
    guard: `function f(rec, host) { log(${W}[x] \${rec.id} on \${host && 'a machine'}${W}); }\n`,
    helper: `const scriptOf = (u) => (u.origin ? 'a page' : 'none');\nfunction f(u) { log(${W}[x] \${scriptOf(u)}${W}); }\n`,
    kept: `function f(px) { log(${W}[x] on \${px.url()}${W}); }\n`,
    kept2: `function f(px) { log(${W}[x] on \${px.url()}${W}); log(${W}[x] again \${px.url()}${W}); }\n`,
    beside: `function f(px, u) { log(${W}[x] on \${px.url()} for \${u.url}${W}); }\n`,
    kind: `function f(pin) { log(${W}[x] \${pin.id} (\${pin.origin})${W}); }\n`,
    kindHelper: `const pinOf = (v) => { return { id: v.id, origin: v.origin }; };\nfunction f(k) { const res = { pin: pinOf(k) };\n  log(${W}[x] \${res.pin.id}${W});\n}\n`,
    call: `const placeOf = (u) => u.origin;\nconst a = { target: placeOf(z) };\nfunction f(q) { log(${W}[x] \${P.intoOf(q.target)}${W}); }\n`,
  };
  const KEPT1 = (f, k) => ({ [f]: { [k]: { lines: 1, why: 'planted' } } }), AH = (j) => j.hits[ADDRESS_FIELD] || 0;
  judgeText(AD.kept, { file: 'z.js', kept: KEPT1('z.js', 'q.url()') });
  const PK = { words: ['a', 'b'], assigned: ['k.js'], calls: 'sendIt', parts: {} }, kread = (m) => (f) => (Object.hasOwn(m, f) ? m[f] : null);
  const K0 = "const x = { origin: 'a' };\nfunction g(origin = 'b') {}\n// { origin: 'z' } a comment is no assignment\n";
  const pOk = kindProof(PK, { read: kread({ 'k.js': K0, 'c.js': "sendIt(1, { origin: 'a' });\nsendIt(2);\n" }), files: ['c.js'] });
  const r12938 = {
    '(f) a value only in a ternary\'s test is no printed value (lanTarget ? \'a LAN target\' : rec.hostId)': same(judgeText(AD.test), EMPTY),
    '(f) RED: the reader with the test-only read off takes lanTarget as an address': AH(judgeText(AD.test, off('test'))) === 1,
    '(f) its bound: a name in a printed operand stays an address (lanTarget ? lanTarget : \'none\')': AH(judgeText(AD.bound)) === 1,
    '(f) a guard\'s left side is no printed value (host && \'a machine\'); RED with the read off': same(judgeText(AD.guard), EMPTY) && AH(judgeText(AD.guard, off('test'))) === 1,
    '(f) a helper whose address word is only its test returns none; RED with the read off: its call is an address': same(judgeText(AD.helper), EMPTY) && AH(judgeText(AD.helper, off('test'))) === 1,
    'a kept part reads clean in its file; the same line in a file the table does not name is an address': same(judgeText(AD.kept, { file: 'x.js', kept: KEPT1('x.js', 'px.url()') }), EMPTY) && AH(judgeText(AD.kept, { file: 'y.js', kept: {} })) === 1,
    'RED: a SECOND line of a kept part\'s text is an address, the entry admitting one': AH(judgeText(AD.kept2, { file: 'w.js', kept: KEPT1('w.js', 'px.url()') })) === 1,
    'RED: a kept part beside an unkept address keeps the line an address (every carrier must be an entry)': AH(judgeText(AD.beside, { file: 'v.js', kept: KEPT1('v.js', 'px.url()') })) === 1,
    'RED: a kept entry whose part the file does not hold meets nothing (the pin reads it idle)': (addressMet.get('x.js px.url()') || 0) >= 1 && !addressMet.get('z.js q.url()'),
    'a kind\'s part reads clean in its file; in a file the kinds do not name it is an address': same(judgeText(AD.kind, { file: 'x.js', kinds: { 'x.js': { 'pin.origin': 1 } } }), EMPTY) && AH(judgeText(AD.kind, { file: 'y.js', kinds: {} })) === 1,
    'a kind in a helper\'s return is no address (the helper carries none to the key pin); RED without the kind: res.pin.id is an address': same(judgeText(AD.kindHelper, { file: 'x.js', kinds: { 'x.js': { 'v.origin': 1 } } }), EMPTY) && AH(judgeText(AD.kindHelper, { file: 'y.js', kinds: {} })) === 1,
    'a code-name call carrying an address by a key reads clean in its file; RED in a file the table does not name': same(judgeText(AD.call, { file: 'x.js', codeCalls: { 'x.js': { 'P.intoOf(q.target)': { calls: 1, why: 'planted' } } } }), EMPTY) && AH(judgeText(AD.call, { file: 'y.js', codeCalls: {} })) === 1,
    'a kind is PROVED by the literals assigned (a comment no assignment) and each call\'s literal (a call without one takes the default)': same(pOk, { found: ['a', 'b'], bad: [] }),
    'RED: a literal outside the set assigned to an origin breaks the proof': kindProof(PK, { read: kread({ 'k.js': K0 + "const y = { origin: 'c' };\n" }), files: [] }).found.includes('c'),
    'RED: a word of the set no longer assigned breaks the proof': same(kindProof(PK, { read: kread({ 'k.js': "const x = { origin: 'a' };\n" }), files: [] }).found, ['a']),
    'RED: a call handing origin by a name breaks the proof': kindProof(PK, { read: kread({ 'k.js': K0, 'c.js': 'sendIt(1, { origin: where });\n' }), files: ['c.js'] }).bad.length === 1,
  };
  const r12938Bad = Object.entries(r12938).filter(([, v]) => !v).map(([k]) => k);
  ok(r12938Bad.length === 0, `PLANTED (r12922 / r12931 / r12938): ${Object.keys(r12938).join('; ')}`, r12938Bad);
  // 主开发 r13006: A PARSE ERROR'S MESSAGE — planted both ways, the cure, the bounds, and its RED (the read off)
  const JM = {
    parse: `function f(t, id) { try { const v = JSON.parse(t); use(v); } catch (e) { log(${W}[x] \${id}: not parsed (\${e.message})${W}); } }\n`,
    cured: `function f(t, id) { try { const v = JSON.parse(t); use(v); } catch (e) { log(${W}[x] \${id}: not parsed (\${(e && (e.code || e.name)) || 'error'})${W}); } }\n`,
    read: `function f(p, id) { try { const v = fs.readFileSync(p, 'utf8'); use(v); } catch (e) { log(${W}[x] \${id}: not read (\${e.message})${W}); } }\n`,
    inString: `function f(t, id) { try { use('JSON.parse(t)'); } catch (e) { log(${W}[x] \${id}: (\${e.message})${W}); } }\n`,
    inTry: `function f(t, id) { try { const v = JSON.parse(t); log(${W}[x] \${id}: parsed \${v.n} (\${t.message})${W}); } catch { } }\n`,
  };
  const r13006 = {
    'a catch whose try block parses JSON, printing the error\'s message, is UNSEEN with that reason': same(judgeText(JM.parse), { hits: {}, unseen: { [JSON_SHAPE]: 1 }, at: [], blind: ['1'] }),
    'RED: the reader with the read off sees nothing there': same(judgeText(JM.parse, off('json')), EMPTY),
    'the cure (the error by its code or name) reads clean': same(judgeText(JM.cured), EMPTY),
    'a catch whose try block parses no JSON is not this class (a path in an fs message is another, not ordered)': same(judgeText(JM.read), EMPTY),
    'JSON.parse inside a string is no parse; a line inside the try block itself is no catch': same(judgeText(JM.inString), EMPTY) && same(judgeText(JM.inTry), EMPTY),
  };
  const r13006Bad = Object.entries(r13006).filter(([, v]) => !v).map(([k]) => k);
  ok(r13006Bad.length === 0, `PLANTED (r13006): ${Object.keys(r13006).join('; ')}`, r13006Bad);
  // 主开发 r13217 (3) / r13221: THE FAULT ITSELF printed, and A PARSE AN INNER TRY ANSWERS — each planted, each with its RED (the reader as it stood)
  const JB = {
    bare: `function f(t, id) { try { const v = JSON.parse(t); use(v); } catch (e) { log(${W}[x] \${id}: not parsed (\${e})${W}); } }\n`,
    str: `function f(t, id) { try { const v = JSON.parse(t); use(v); } catch (e) { log(${W}[x] \${id}: not parsed (\${String(e)})${W}); } }\n`,
    fallback: `function f(t, id) { try { const v = JSON.parse(t); use(v); } catch (e) { log(${W}[x] \${id}: not parsed (\${(e && e.code) || e})${W}); } }\n`,
    tests: `function f(t, id) { try { const v = JSON.parse(t); use(v); } catch (e) { log(${W}[x] \${id}: not parsed (\${String((e && (e.code || e.name)) || 'error')}, \${e ? 'a fault' : 'none'})${W}); } }\n`,
    answered: `function f(p, id) { try { let m = {}; try { m = JSON.parse(rd(p)); } catch (e) { answer(e, p); } keep(p, m); } catch (e) { log(${W}[x] \${id}: not kept (\${e.message})${W}); } }\n`,
    handedOn: `function f(p, id) { try { let m = {}; try { m = JSON.parse(rd(p)); } catch (e) { if (!gone(e)) throw e; } keep(p, m); } catch (e) { log(${W}[x] \${id}: not kept (\${e.message})${W}); } }\n`,
  };
  const ONE = { hits: {}, unseen: { [JSON_SHAPE]: 1 }, at: [], blind: ['1'] };
  const r13221 = {
    'the parse fault printed bare (a template part) is UNSEEN with that reason': same(judgeText(JB.bare), ONE),
    'the parse fault through String(e) is UNSEEN with that reason': same(judgeText(JB.str), ONE),
    'a fallback to the fault itself ((e && e.code) || e) is UNSEEN with that reason': same(judgeText(JB.fallback), ONE),
    'RED: the reader as it stood (the message word alone) sees none of the three': [JB.bare, JB.str, JB.fallback].every((t) => same(judgeText(t, off('bare')), EMPTY)),
    "the fault's tests (e && …, e ? …, the code or name inside String) print no fault: clean": same(judgeText(JB.tests), EMPTY),
    "a parse inside an inner try whose own catch hands nothing on is answered there: the outer catch is no parse fault's catch": same(judgeText(JB.answered), EMPTY),
    'an inner catch that hands the fault on (a throw) is still read as the class': same(judgeText(JB.handedOn), ONE),
    'RED: the reader as it stood (every parse of the block its own) reads the answered parse as the class': same(judgeText(JB.answered, off('nest')), ONE),
  };
  const r13221Bad = Object.entries(r13221).filter(([, v]) => !v).map(([k]) => k);
  ok(r13221Bad.length === 0, `PLANTED (r13217 / r13221): ${Object.keys(r13221).join('; ')}`, r13221Bad);
  ok(r12113Bad.length === 0, `PLANTED (r12113): ${Object.keys(r12113).join('; ')}`, r12113Bad);
  ok(r14436Bad.length === 0, `PLANTED (r14436 (4)): ${Object.keys(r14436).join('; ')}`, r14436Bad);
  ok(r14540Bad.length === 0, `PLANTED (r14540): ${Object.keys(r14540).join('; ')}`, r14540Bad);
  ok(r14585Bad.length === 0, `PLANTED (r14585): ${Object.keys(r14585).join('; ')}`, r14585Bad);
  ok(r14651Bad.length === 0, `PLANTED (r14651): ${Object.keys(r14651).join('; ')}`, r14651Bad);
  ok(r14707Bad.length === 0, `PLANTED (r14707): ${Object.keys(r14707).join('; ')}`, r14707Bad);
  ok(r14762Bad.length === 0, `PLANTED (r14762): ${Object.keys(r14762).join('; ')}`, r14762Bad);
  ok(r14758Bad.length === 0, `PLANTED (r14758 (a)): ${Object.keys(r14758).join('; ')}`, r14758Bad);
  ok(r15041Bad.length === 0, `PLANTED (r15041 / r15051): ${Object.keys(r15041).join('; ')}`, r15041Bad);
  ok(r15183Bad.length === 0, `PLANTED (r15183): ${Object.keys(r15183).join('; ')}`, { bad: r15183Bad, met: r15183Met });
  ok(r14812Bad.length === 0, `PLANTED (r14803 (2) / r14812): ${Object.keys(r14812).join('; ')}`, r14812Bad);
  ok(r12027Bad.length === 0, `PLANTED (r12027): ${Object.keys(r12027).join('; ')}`, r12027Bad);
  ok(r12017Bad.length === 0, `PLANTED (r12017): ${Object.keys(r12017).join('; ')}`, r12017Bad);
  ok(fourBad.length === 0, `PLANTED (r11949 / r11951 / r11960): ${Object.keys(four).join('; ')}`, fourBad);
  ok(Object.keys(NAME_WORD_CODE).length === 8 && Object.values(NAME_WORD_CODE).every((why) => typeof why === 'string' && why.length > 4), `THE NAMED CODE LIST (rule 3): ${Object.entries(NAME_WORD_CODE).map(([w, why]) => `${w} — ${why}`).join('; ')}`);
  const BL = ['bl-ci'];   // the planted tables name their ONE lane (never the census's LANES: a lane added there has no ratchet in R)
  const t0 = { rows: { 'bl-ci': { 'a.js': { 'machine name': 1 } } } }, R = { 'bl-ci': [[1, 0]] }, J = (hits, unseen = {}, at = [], blind = []) => ({ hits, unseen, at, blind });
  const reds = [
    ['a file above its row', tableFindings({ files: { 'a.js': J({ 'machine name': 2 }, {}, ['machine name:1', 'machine name:2']) } }, t0, R, BL)],
    ['a file with hits and no row', tableFindings({ files: { 'a.js': J({ 'machine name': 1 }), 'b.js': J({ 'mount name': 1 }, {}, ['mount name:3']) } }, t0, R, BL)],
    ['a row above its cured file', tableFindings({ files: {} }, t0, R, BL)],
    ['a ratchet that rises', tableFindings({ files: { 'a.js': J({ 'machine name': 1 }) } }, t0, { 'bl-ci': [[1, 0], [2, 0]] }, BL)],
    ['an UNSEEN above its row', tableFindings({ files: { 'a.js': J({ 'machine name': 1 }, { 'unseen: a name-shaped value': 1 }, [], ['4']) } }, t0, R, BL)],
    ['a block of an unknown lane', tableFindings({ files: {} }, { rows: { 'bl-ci': {}, 'nobody': {} } }, { 'bl-ci': [[0, 0]] }, BL)],
  ];
  const quiet = reds.filter(([, f0]) => f0.length === 0).map(([w]) => w);
  ok(quiet.length === 0, 'PLANTED: the table reads red for a file above its row, a file with no row, a row above its cured file, a ratchet that rises, an UNSEEN above its row, a block of an unknown lane', quiet);
  ok(tableFindings({ files: { 'a.js': J({ 'machine name': 1 }) } }, t0, R, BL).length === 0, 'PLANTED: a table at its files\' counts reads green');
  ok(tableFindings({ files: { 'a.js': J({ 'machine name': 2 }, {}, ['machine name:1', 'machine name:2']) } }, { rows: { 'bl-ci': { 'a.js': { 'machine name': 2 } } } }, { 'bl-ci': [[1, 0], [2, 0, { measure: 'r11960' }]] }).length === 0,
    'PLANTED: an entry marked { measure } may rise — the ledger rising ONCE by what was always there (the same rise unmarked is red, above)');
  { // B-ae8c (r11789): THE BLOCK FORM — a named move reads green; a rise that is no move, a move that does not carry every count, a move one lane alone names, read red
    const L2 = ['bl-ci', 'bl-x'], tm = { rows: { 'bl-ci': { 'a.js': { 'machine name': 1 } }, 'bl-x': { 'b.js': { 'machine name': 1 } } } }, fm = { files: { 'a.js': J({ 'machine name': 1 }), 'b.js': J({ 'machine name': 1 }) } };
    const TO = { move: 'm1', to: 'bl-x' }, FROM = { move: 'm1', from: 'bl-ci' };
    ok(tableFindings(fm, tm, { 'bl-ci': [[2, 0], [1, 0, TO]], 'bl-x': [[0, 0], [1, 0, FROM]] }, L2).length === 0, 'PLANTED (r11789): rows that move to another lane\'s block, both entries naming the move, read green — and the total is the sum of the blocks');
    const mreds = [
      ['a rise that is no move', tableFindings(fm, tm, { 'bl-ci': [[2, 0], [1, 0]], 'bl-x': [[0, 0], [1, 0]] }, L2)],
      ['a move that does not carry every count', tableFindings(fm, tm, { 'bl-ci': [[3, 0], [1, 0, TO]], 'bl-x': [[0, 0], [1, 0, FROM]] }, L2)],
      ['a move one lane alone names', tableFindings(fm, tm, { 'bl-ci': [[2, 0], [1, 0]], 'bl-x': [[0, 0], [1, 0, FROM]] }, L2)],
      ['a move as a lane\'s first entry', tableFindings(fm, tm, { 'bl-ci': [[2, 0], [1, 0, TO]], 'bl-x': [[1, 0, FROM]] }, L2)],
    ];
    // r12053 (3): each planted red pins a WORD of the message it names, so a red for another reason is no pass
    const WORD = { 'a rise that is no move': 'a rise that is not a move', 'a move that does not carry every count': 'carries every count as it stood', 'a move one lane alone names': 'a move is named once by the lane it leaves', 'a move as a lane\'s first entry': 'a move needs an entry before it' };
    const mq = mreds.filter(([w, f0]) => !f0.some((x) => String(x).includes(WORD[w]))).map(([w]) => w);
    ok(mq.length === 0, 'PLANTED (r11789 / r12053): the block form reads red for a rise that is no move, a move that does not carry every count, a move one lane alone names, a move as a lane\'s first entry — each by the words of its own message', mq);
  }
  // B-ae8c (主开发 r12012 (1), lane card-door-in-chat): A SENTENCE BUILT FOR A PERSON NEVER REACHES THE JOURNAL — server.js serverNotice's
  // journal line says the notice's KEY and, where its caller hands one, a twin built from ids (`journal`); never its words, which still
  // reach the person's open pages. Run from server.js's own text: the ONE function, cut at its own close and refused unless it is that
  // one function alone, run with stand-ins for what it reads (no other line of server.js runs). Its red: the same function with the
  // release's line (the words to the journal) — a machine's name planted in the words reaches the journal.
  {
    const srv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), at = srv.indexOf('\nfunction serverNotice('), end = at < 0 ? -1 : srv.indexOf('\n}\n', at);
    const fnText = at < 0 || end < 0 ? '' : srv.slice(at + 1, end + 2);
    const alone = fnText.startsWith('function serverNotice(') && (fnText.match(/\bfunction\b/g) || []).length === 1 && !/\brequire\(|\bfs\.|\bprocess\./.test(fnText);
    const LINE = "  console.warn(`[notice] ${key}${journal ? ` — ${journal}` : ''}`);", RELEASE = "  console.warn('[notice]', text);";
    const NAME = 'Lab 7 tower';
    const runOf = (text) => {
      const said = [], sent = [];
      const client = { readyState: 1, send: (p) => sent.push(String(p)) };
      const fn = new Function('console', 'wss', 'WS_OPEN', '_sentNotices', 'global', `${text}\nreturn serverNotice;`)({ warn: (...a) => said.push(a.join(' ')) }, { clients: new Set([client]) }, 1, new Map(), {});
      fn('grad-h1', `"${NAME}" now talks to VibeSpace over its own ws link — ssh stays as the rescue channel.`);
      fn('grad-fail-h1', `Could not move "${NAME}" to a ws link — staying on ssh.`, { level: 'warn', journal: 'host h1 · ECONNREFUSED' });
      return { said, sent };
    };
    const now = alone ? runOf(fnText) : { said: [], sent: [] };
    ok(alone && now.said.length === 2 && now.said[0] === '[notice] grad-h1' && now.said[1] === '[notice] grad-fail-h1 — host h1 · ECONNREFUSED' && !now.said.some((l) => l.includes(NAME)),
      'B-ae8c (r12012 (1)): serverNotice\'s journal line says the notice\'s KEY and its caller\'s id-built twin — never the person\'s words (a machine\'s name planted in them is not in the journal)', { alone, said: now.said });
    ok(now.sent.length === 2 && now.sent.every((p) => p.includes(NAME)), 'B-ae8c (r12012 (1)): the person\'s open page still gets the words, the name in them (what a person reads keeps the names)', now.sent.length);
    const red = alone && fnText.includes(LINE) ? runOf(fnText.replace(LINE, RELEASE)) : null;
    ok(!!red && red.said.some((l) => l.includes(NAME)), 'B-ae8c (r12012 (1)) RED: the same function with the release\'s line puts the planted machine\'s name in the journal (the leg can tell)', red && red.said);
  }
  // 主开发 r14669 (1) / r14690 (lane lg-providers, on record 4541's tip): AN ERROR REACHES THE JOURNAL BY ITS CODE, ELSE ITS OWN NAME,
  // NEVER ITS MESSAGE (r13006's law) — src/channel-store.js peopleDrop: a removal the writer refused AT ONCE (its removeAfter threw) is
  // said by the error's code, else its name. The census reads no such seam (the line prints a callback's parameter: «a variable not
  // followed»), so this leg RUNS it: the real store over a scratch folder, the real writer whose removeAfter throws an error whose
  // message names a planted folder; the journal line read. Its red: a copy of the store with the release's catch (the message handed
  // on) puts the planted words in the journal.
  {
    const require = createRequire(import.meta.url);
    const SW = require(path.join(REPO, 'src/store-writer.js'));
    const STORE_REL = 'src/channel-store.js', SSRC = fs.readFileSync(path.join(REPO, STORE_REL), 'utf8');
    const CURE = "why: (e && typeof e.code === 'string' && e.code) || (e && typeof e.name === 'string' && e.name) || 'error' }); }", RELEASE_CATCH = "why: (e && e.message) || 'error' }); }";
    const PLANT = 'Lab 7 tower';
    const dropRun = async (CS, err, tag) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), `jn-people-${tag}-`)), said = [];
      const w = SW.create({ log: { log() {}, info() {}, warn() {}, error() {} } });
      w.removeAfter = () => { throw err; };   // the writer refuses the removal AT ONCE
      const st = CS.createChannelStore({ dir, log: { log() {}, info() {}, warn: (...a) => said.push(a.join(' ')), error() {} }, writer: w });
      let out = null;
      try { out = await st.peopleDrop('lark'); } finally { try { st.close(); } catch { } try { w.stop(); } catch { } }
      return { out, line: said.find((l) => l.includes('people memo was not removed')) || null };
    };
    const coded = () => Object.assign(new Error(`EACCES: permission denied, unlink '/data/channels/${PLANT}/people.json'`), { code: 'EACCES' });
    const named = () => new TypeError(`the writer could not take '/data/channels/${PLANT}/people.json'`);
    const CS = require(path.join(REPO, STORE_REL));
    const pa = await dropRun(CS, coded(), 'code'), pb = await dropRun(CS, named(), 'name');
    ok(SSRC.includes(CURE) && pa.out === 'left' && !!pa.line && pa.line.includes('(EACCES)') && !pa.line.includes(PLANT) && !pa.line.includes('/data/'),
      'r14669 (1): peopleDrop\'s removal refused at once reaches the journal by the error\'s CODE — never its message (a planted folder name in it is not in the journal)', JSON.stringify(pa));
    ok(pb.out === 'left' && !!pb.line && pb.line.includes('(TypeError)') && !pb.line.includes(PLANT),
      'r14669 (1): …and an error with no code by its own NAME', JSON.stringify(pb));
    const MJ = mutantCopies('journal-names-people', REPO);
    const RED_CS = SSRC.includes(CURE) ? MJ.load(STORE_REL, SSRC.replace(CURE, RELEASE_CATCH), 'people-release') : null;
    const pr = RED_CS ? await dropRun(RED_CS, coded(), 'red') : null;
    ok(!!pr && !!pr.line && pr.line.includes(PLANT),
      'r14669 (1) RED: a copy of the store with the release\'s catch (the message handed on) puts the planted folder name in the journal (the leg can tell)', JSON.stringify(pr));
  }
  report();
}
