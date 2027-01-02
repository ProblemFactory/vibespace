'use strict';
/**
 * WHAT THE MAIN LOOP SPENDS ITSELF ON, BY OWNER (lane hub-loop-stalls, unit loop-day-report, piece M3 — the measurement
 * release: the share of the hour's main-thread time by FUTURE OWNER, read off the journal of a pod nobody opens the page of).
 * PURE: the OWNERS table and the HELPERS list, the booking of one answer, the fold of one take. The ORCH halves are the
 * watchdog thread (src/server/sync-fs-witness-worker.js: the census's ticks and asks) and the main side's `census()` (the
 * take, once an hour, src/server/sync-fs-witness.js).
 *
 * THE LAW (cure r2, S2): THE OWNER OF A FILE IS ITS FUTURE OWNER — the end-state design's (interface · vault · channels ·
 * money · workspace · machines · conversation, the machine side). Every file the hub can load matches EXACTLY ONE owner by
 * a rule on its install-relative path, or sits on the ONE short list of SHARED HELPERS — modules that hold no state and
 * belong to nobody (scripts/test-loop-census.mjs ② counts it over the tree: unowned 0, a new file with no row is red by name).
 * CURE r3 (T1): A FILE WHOSE OWN CODE DOES TWO OWNERS' WORK IS BOOKED UNDER ITS OWN NAME, NEVER ON ONE OF THEM — the
 * SPLIT list (short, explicit, one line of why each: which owners), each its own bucket `split:<short>` outside the seven;
 * no owner's rule matches a split file, so the seven hold only files that are one owner's. Never a function or line table:
 * the file's name is the honest answer, and it is what the refactor has to cut.
 *
 * THE CENSUS — commit 1's sampler at a LOW rate over the whole hour, never a profiler: Runtime.evaluate of the one
 * constant SAMPLE_EXPR (src/loop-hold.js) from the watchdog THREAD, nothing enabled, no .cpuprofile, no file, no journal
 * line. One tick every CENSUS_EVERY_MS on average (each interval drawn between half and one and a half of it, as a
 * capture's — a fixed period phase-locks with the hub's own timers), classed EXACTLY as a capture's tick
 * (src/cpu-capture.js tickOf — the main thread's kernel state first: asleep in its own loop's poll with the beat fresh is
 * IDLE and never asked; a hold open is HELD; stopped; another ask out, a capture or a profile running is NOT SAMPLED);
 * else ONE ask, or booked on the census's own ask in flight. An answer books its ticks (bookOf) on the OWNER of the first
 * OWNED frame walking OUTWARD from the innermost — or, when that first frame is a SPLIT file's, on that file's own bucket
 * (`split:<short>`) — the walk passes Node's internals, built-ins, node_modules, eval'd code and install files with no
 * row (data/plugins/…), and passes a SHARED HELPER's frame counting it (`viaHelper`); it never passes an owned or a split
 * frame. The instrument's own frames are trimmed (src/loop-hold.js instrumentTrim), and time inside a native
 * call, a parse, a synchronous system call is its JavaScript caller's (an ask lands at the first JavaScript). 'outside'
 * when no frame of the stack is owned (Node's internals or a library alone, or helpers alone); 'native' when the stack has
 * no JavaScript frame; `deep` when the sample's frame list was FULL (FRAME_LIMIT) with no owned frame in it — booked
 * outside, the owner may lie beyond the limit. COUNTS ONLY: no frame, path or name is kept.
 * ITS PRIORITY IS THE LOWEST: it asks only when no ask is in flight and no capture or profile runs, and a hold, a capture or
 * a profile that finds its ask in flight TAKES it as its own (the watchdog's takeCensusAsk) — none waits behind it.
 * THE COST, bounded and said in the take: each ask's own run on the main thread (the note's µs, as a capture sums it)
 * summed and its largest kept; one past ASK_BOUND_MS halves the rate, no slower than one per CENSUS_FLOOR_MS; the hour's
 * take resets the counts and the rate. AN ASK UNDER THE BOUND NEVER HALVES THE RATE, so the bound's worst case is a loop
 * busy the whole hour asked 3 600 times at 4 ms each + DISPATCH_MS: 3 600 × 4.3 ms ≈ 15.5 s an hour (0.43 %) — the
 * measured ask (≈ 0.45 ms paid) makes that hour ≈ 1.6 s. Paused — its ticks counted, nothing asked — by the flags that stop
 * a capture: the setting off or not read yet, a debugger port open, the heap near its limit (and with no inspector).
 */
const CC = require('./cpu-capture.js');
const LH = require('./loop-hold.js');

const CENSUS_EVERY_MS = 1000;   // one tick a second on average: ≤ 3600 an hour, an ask only when the loop is not idle
const CENSUS_FLOOR_MS = 8000;   // a halved rate goes no slower than one tick per 8 s
const ASK_BOUND_MS = CC.ASK_BOUND_MS;   // one ask's own run past this (4 ms, the capture's) ⇒ the rate halves; at or under it, never
const TAKE_WAIT_MS = 2000;   // the main side waits this long for the watchdog thread's take, then answers null
// cure r1 (R1): THE PRICE THE MAIN THREAD PAYS for one ask beyond its own run — the inspector's dispatch of Runtime.evaluate (the
// message, the compile of the constant expression, the answer's serialization), MEASURED (ldr/census/results.txt: ABBA, the main
// thread's schedstat with the census on and off, a 6 MB and a 1 GB heap): 0.40–0.43 ms paid a piece of which 0.11–0.16 ms is the
// ask's own run ⇒ 0.27–0.33 ms of dispatch, taken at 0.3 ms. The own run is measured LIVE, ask by ask; the dispatch is this constant.
const DISPATCH_MS = 0.3;
// THE SAMPLE'S FRAME LIMIT: SAMPLE_EXPR asks V8 for 32 frames (Error.stackTraceLimit) and skips its own ⇒ at most 31 come back
// (both forms; test-loop-census pins it against the expression). A list this long may have been cut: an owner can lie beyond it.
const FRAME_LIMIT = 31;

// ── THE OWNERS — rules on the INSTALL-RELATIVE path; every file the hub loads matches EXACTLY ONE owner's (the census leg
// counts the matches, never an order). `name`: the file's whole name; `lead`: its name begins with one of these words (a
// whole dash-word); `but`: a family of names minus the ones another owner holds — each for a file directly in src/,
// src/server/, src/routes/ or src/lib/ (one name = one engine: its model, its engine, its route, its page half); `dir`: a
// folder of src/ whose files are all one owner's. A file whose OWN code does two owners' work matches NO rule: it is a
// SPLIT row below (cure r3, T1). Where a file holds one owner's work and only CALLS another's, it is the first's.
const F = '^src/(?:server/|routes/|lib/)?';
const name = (w) => new RegExp(`${F}(?:${w})\\.[cm]?js$`);
const lead = (w) => new RegExp(`${F}(?:${w})(?:-[\\w.-]*)?\\.[cm]?js$`);
const but = (head, not) => new RegExp(`${F}${head}(?!(?:${not})\\.[cm]?js$)[\\w.-]+\\.[cm]?js$`);
const dir = (d) => new RegExp(`^src/(?:${d})/`);
// the families two owners share, each spelled ONCE (the owner's rule and the other's `but` read the same words)
const BROWSER_ROWS = 'profiles|kept|passkey-store|engines|builds|builds-keeper|installs|cli-install|clone|clone-run|bindings|key|takeover|takeover-request|stale|tabs|human|handback|propose|job-principal';
const BROWSER_VAULT = 'login|logins';
const BROWSER_SPLIT = 'keeper';   // src/server/browser-keeper.js — a SPLIT row (the registry AND the keeper of running browsers)
const QUOTA_HARNESS = 'claude-quota|codex-quota|null-quota|antigravity-usage|antigravity-wall';
const CODEX_MONEY = 'reset-helper|fork-ledger-purge|rollout-tails';   // rollout-tails (B-54e3 H2): the freshest rollouts' last limits, the usage answer's
const OWNERS = Object.freeze([
  { id: 'interface', words: 'the interface: the page protocol and its fan-out, sign-in, the page-written stores — and the hub process’s own (the listener, boot and exit, the store writer, the loop’s instrument)',
    rules: [/^src\/agentd\/(?:mux|tunnel-end|answer-caps|durable-file)\.js$/,   // tunnel-end: the end of a tunnel's socket beside the frames it waits on (主开发 r15990 A); lane lg-remote-hardening (B-7f0b D8): the device link's bound beside its frames; B-574d (lane bl-machines-b): the device's one door for records, SHARED (the hub's migrations' ledger and serve record), beside the store writer
      dir('interface'), /^src\/agentd\/chan-(?:duplex|socket)\.js$/, name('door|link-proof|start-pipe|hub-port|interface-party|piped-auth|landing-lang'),   // the separation (M1): the interface's own process, its link, the door class, the hub's port
      name('ws-heartbeat|ws-keepalive|session-broadcast|sync-store|op-seq|letters|static-public|page-files|app-csp|csp-reports|frame-host|auth|signin-table|login-page|login-sockets|clerk-auth|write-origin|own-press|own-names|first-open|first-open-page|first-open-notice|open-address|stranger-page|path-dot-segment|tls|tls-plan|login-words|signin-witness|signin-witness-worker|persistence|landing-answer|user-state-ops|editor|custom-theme-normalize|retired-settings|desktop-record|layout-sync-door|day-one|phone-doors|changelog-style|instance-url|launch-ground|launch-image'),
      name('runtime-boot|module-guard|throwaway-root|root-facts|runtime-floor|node-runtime|heap-bound|boot-phase|boot-trace|migration-runner|migration-reads|ops-routes|exit-hook|exit-settle|child-starter|child-starter-proc|torn-aside|store-writer|store-writer-worker|store-read|store-hold|store-read-hold|store-reads|store-folder|held-lists|settings-held-strict|fd-close|store-exit-keeper|telemetry|telemetry-summary-worker|opslog|timed-sync|fd-budget|fd-gauge|memory-census|memory-sampler|memory-enforce|hub-memory|disk-pressure|disk-pressure-watch|disk-walk-child|worker-memory|cpu-capture|sync-fs-witness|sync-fs-witness-worker'),
      name('live-socket'),   // row B-e351 (主开发 r10134, lane bl-scratch): every live socket's error held from its creation — the page socket's first listener (the interface's own; the accepts' and the dials' too)
      name('slow-reader'),   // row B-54e3 (主开发 r15625): a reader slower than its writer — two sockets of the hub's process joined so that neither is read faster than the other takes (the forwards, the browser's proxy); no state but its own connections' local ports
      name('file-reply'),   // 主开发 r10134 (e) / r10528, lane bl-scratch: a SHARED REPLY HELPER OF THE HUB's PROCESS — a file's reader held for its reply (the plugin files, a published page, the tarball relay) and the zip download's end; it keeps no state
      name('list-answer'),   // row B-9a2a: a SHARED REPLY HELPER OF THE HUB's PROCESS — a long list of jobs answered in slices, for the page and the agents; it keeps no state, and each row's work is booked where its caller's words are made
      lead('loop|incident'),
      name('journal-place'),   // B-ae8c the path half (lane bl-ci, 主开发 r11933): the places a journal line names, as fixed words (PURE) — for its two doors, both the interface's (opslog, the incident ring)
      lead('pod-update'),   // row B-079b (主开发 r6772 (c)): the pod update's model, engine, route and page half — the instance's own restart for its image
      lead('pod-release'),   // row B-079b K1 (主开发 r6837): the wire of the pod's signed call to the fleet's release service (and the call's own files)
      lead('fleet-release'),   // row B-079b K4 (主开发 r6839): the fleet's release service's PURE plan (its script and standing files live under deploy/fleet-release)
      name('fleet-stage-plan|fleet-manifest|fleet-open-plan|fleet-accept-plan'),   // row B-079b K5: the release road's stage plan, its runners' manifest reader and the open/close plan; K7: the owner's acceptance kit's plan (PURE — the owner's commands read them)
      name('ui-needs'),   // lane ui-needs-a-button: the need table of the page's sentences (PURE, no state; read by test-needs-doors)
      name('temp-sweepers')] },   // r1213: the table of the hub's own temp-root sweepers at boot (PURE data; scripts/scratch.mjs reads it)
  { id: 'vault', words: 'the vault: the key and every sealed entry, the mask and its belt, the integration credentials, web logins',
    rules: [lead('vault|secret|key-file|sealed-json|totp|integrations?|app-secrets|cluster-presets|preset-layers|ssh-key|credential-words|agent-output-belt|webauthn-sign|login-hold-words|sign-in-notice|stored-by'),   // row B-f2ad: whose is what an agent stored (src/server/stored-by.js) ·   // + B-1bdf unit 1: the sign-in notice's engine and doors (src/ssh-key-notice.js leads with ssh-key)
      name(`browser-(?:${BROWSER_VAULT})`)] },
  { id: 'channels', words: 'the channels: mail and chat sign-ins, the index and message logs, the scheduler, vendor calls, the outbox, webhooks, the OAuth landing',
    rules: [dir('channels'), lead('channels'), but('channel-', 'groups(?:-[\\w.-]*)?'),
      name('old-mail-engine'), name('old-mail-files'),   // r9873 U3b (lane lg-providers): the older mails' run's driver and its files — on a line of their own (the owner line below moves with the train's picks)
      lead('webhook|gmail-sync|mail-frame|oauth-loopback|oauth-doors|consent-road|roster-pass|api-call-words'), name('api-call-words\\.generated'),
      name('peer-text'), name('disk-free'), name('walk-step'), name('attachment-auto'), name('cold-walk'), name('old-mail-run')] },   // B-5ab4 unit 2 (lane bl-vault): a channel message's files fetched by themselves — PURE, the channels' own · B-5ab4 step 3A: the by-itself floor's one reader (the walk, attachments by themselves, a person's open of a channel file) — cure r3: the channel record's belt — it requires src/channel-record.js and runs its frame rule at every call · walk-step: the earlier-messages walk's one writer, PURE (B-5ab4 step 3A, r7394 / r7395) · cold-walk: the all-mail walk's one writer, PURE (B-5ab4 unit 3, lane lg-providers, r9356) · old-mail-run: the older mails' run's stepper, PURE, the channels' own (r9873 U2, lane lg-providers)
  { id: 'money', words: 'accounts and money: the pool, usage and readings, the spend guard, auto-resume, the delivery ladder (stash, retry, wakes)',
    // run-reads (B-403e): KEPT, with its reason (follow-up 5) — src/loop-hold.js instrumentTrim passes the helper's frames when a
    // caller follows (INSTRUMENT_FILES), so a hold is booked on its CALLER (the pass, a record, a broadcast, a store's write); it
    // keeps them only for a stack that is the helper's ALONE (no caller of ours: its memo-drop microtask) — THIS rule books that to money
    rules: [name('account-(?:pool-auto|usage-routes|models|tails|display-facts|identity)|signin-again|relogin-(?:ask|words|known)|login-tie|run-reads|key-names|pool-pin-record|pool-marks|ndjson-lines|fast-mode|set-by|who-set'),   // set-by, who-set (row B-6631): who set a value of Manage agents, and when · fast-mode: a ledger model's price (src/fast-mode.js) · ndjson-lines (row B-360d, at its move onto the .416 root: the helpers' list is held at 16 there): an ndjson file read by its lines in bounded reads through its CALLER's descriptor — its two callers money's (the OTel stash's replay, the ledger backfill); key-names (B-ee0a smalls): the default key name's ONE function, PURE; account-display-facts (B-360d): the accounts list's kept sign-in facts · pool-pin-record (lane lg-group-parents B-526c unit 2): the person's pool pin record
       but('usage-', 'walker'),
      name('archive-roll'),   // B-360d part 3 U2: the reading archive's roll (a rename to its day's shard)
      name('five-hour-owner'),   // 主开发 r8681: whose five-hour window it is — the readings' PURE law (its memory is its CALLER's: the session, the statusline's slot state); the helpers' list is held at 16
      name('kept-age|known-picture|pool-links-(?:kept|beat)'),   // B-54e3 U1c (主开发 r16656, lane hub-loop-stalls): what the hub knows of its account pools' links, how old it is, and the one reader on a clock — money rests on it
      name('side-facts'),   // r6050 (lane hub-loop-stalls): a conversation's side file held in memory for the usage summary's codex rate limits and the stream wall's model (read off the loop)
      name('conversation-(?:move|holders)'),   // r11444 (lane bl-accounts, 2.369.442's hand move): the move between accounts — its judge (its route is money's own account-usage-routes) and the holder record (WHICH ACCOUNT a conversation's files stand under; the removal fence and the pool's reads ask it): the accounts' state, money's
      name('auth-failure-words'),   // r10755 (lane bl-accounts): the CLI's auth-failure words — the pool's own classifier, moved out of account-pool-auto so the device bundle carries it without the pool (PURE)
      lead('quota|spend|readings|auto-resume|auto-cli|reset-credit|reading|ledger|stash|provider|providers|model-providers|model-family|wait|park-step|record-lateness|slot-transitions|sealed-orders|window-stamp|weekly-lanes-unfold|plan-names|claude-plan-catalog|login-expiry|cost-segments|catalog-pricing|rate-limit-capture|otel-truth|stream-wall|queued-wakes|queued-file-for-you|conversation-deliver|waiting-follow|refresh-note|fixture-ledger-purge|agy-turn-usage|cli-usage-door|door-reads|after-turn-read|stopped-by|bulk-resume|delivery-wake|urgent'),
      name(`codex-(?:${CODEX_MONEY})|oat-(?:file-sync|identity|identity-model|shape-routes)`), new RegExp(`^src/harnesses/(?:${QUOTA_HARNESS})\\.js$`)] },
  { id: 'workspace', words: 'the workspace: tasks, agent groups, For you, grants, automation, artifact rows, the design and doc registries, the decision engine, voice, feedback',
    rules: [name('member-holds|holds-kept|hold-wrappers|hold-card|pay-card'),   // who of a team is on hold: its keeper, its side of the chat wrappers, the user's card
      name('conv-now|list-told|internal-link|path-linkify'),   // row B-5418: what each conversation does now (PURE, and who tells it to the pages that look); the one look by which the list of what runs is told anew; the grammar of an address within VibeSpace and of a path in a text (PURE, nothing kept: a team's refusal says one)
      lead('task|teams?|open-by-press|room-(?:starts|answers|owed)|private-rooms?|member-facts|backlog-select|groups-engine|groups-hold|channel-groups|group-tails|group-card|msg-acl|worker-dispatch|dispatch-model|foryou|inbox|user-todos|main-asks?|helper-asks?|who-asks|ask-first|team-approval(?:s|-words)?|team-asks-kept|lead-answer|attention-model|grant-model|caller-facts|grants|ask-grant|ask-setting|setting-holds|automation|artifacts|artifact-registry|doc|published-pages|decision|rule-learning|text-model-client|voice|dropline|feedback|conversation-index|conversation-spec|search-index|search-model|records?-clear|assistant-note|notification-senders|session-status|may-use|end-proposals?|connections?|frontends?'), name('unasked'), name('asks-said'), name('ask-facts'), name('wake-heard'), name('step-paths'), name('talk-said'), name('to-user'), name('prompt-begins'), name('marked-midway'), name('goes-on-at'), name('folder-brings'), name('folder-known'), name('folder-door'), name('folder-far'), name('repo-root'),   // row B-36ef: what answers in the person's place where a key starts a conversation
        // + row B-2565 «Connections» U1: the declared connections (model, store, routes)
      name('trail|trail-grants|trail-groups|trail-team|trail-answers|trail-worker|who-acts|mode-notes|why|why-words'),   // the book of decisions: what a line is, and what of a Task Group and of an answer is one (PURE), its one writer and its reader's thread, who acts now, a conversation's mode as it is said there; and the question where a right comes from, with its words and its doors
      name('id-changes|id-changes-store'),   // row B-f2a0: the list of the conversations' changed ids, which the Task Groups, the message groups, the grants, the status record and For you follow (PURE, and its store)
      name('image-attach-rule'),   // B-c9ed: THE picture rule — the For-you reply route judges a picture again with it (PURE)
      name('ask-options|ask-shown|card-address'),   // B-3dc8 U1 (r6400): a For-you ask's chips, what its card shows (the one-card page's digest and kind) and the card's address — PURE, For you's own
      name('design'), but('design-', 'fs')] },
  { id: 'machines', words: 'the machines registry: hosts and pairing, browser records and leases, jobs records, mounts, desktop apps and windows, plugins, exits',
    rules: [dir('app-kinds|mount-providers|plugins|browser-backends'),
      name('program-facts|machine-looks|machine-programs'),   // row B-6631: which agent programs stand on a machine (SHARED with the device agent), the last look at each, their install, update and removal there
      name('server-exit'),   // row B-1c15 (lane lg-providers): where this server goes out, found once by itself for the browsers without a proxy (its rules: browser-exit)
      name('x-display-leftovers'),   // r7311 (lane bl-windows): an ended display's own socket + lock (desktop apps and the Desktop)
      name('loopback-share'),   // row B-4893 (lane bl-storage): the one place every dial passes — a loopback connection of ours keeps no number from a program (the storage sign-in's port)
      name('machine-name'),   // record 3948 (lane nl-mounts, 主开发 r12020 (C)): the one rule of a machine's name — PURE, nothing kept (the hosts registry, the rename door and the page read it)
      name('proxy-text'),   // B-9d93 (主开发 r15148): the proxy's three steps over a page's text, called by proxy-pass.js alone
      name('page-prelude'),   // the first script of a page that we hand out: one constant text (proxy-pass.js, published-pages.js), nothing kept
      name('proxy-pass'),   // B-9d93 P1 (lane card-door-in-chat): the embedded browser's sealed pass table — the proxy's own road, as tailnet-door's
      /^src\/agentd\/reexec\.js$/,   // B-43ba road (i): the device agent's re-exec helpers — the hub reads their one word for «cured» (src/device-unit-cure.js)
      name('socket-dir'),   // row B-ae3c (lane bl-vault, 主开发 r9426): the browsers' short socket folder — the keeper, browser-env, the attach launch, browser-serve
      lead('hub-mark'),   // row B-456e U1 (+ 主开发 r11213 F2: hub-mark-env and its child, the driver road's environment read) (lane bl-vault, 主开发 r9826): the hub's own mark and the proof of a browser record — the keeper's load
      lead('host-tokens|host-keys|host-key-watch|pairing-word-watch|mutual-auth|agent-listener|push-mount-door|push-place|pairing-token|peer-link|dial-pairing|dial-health|dial-facts|dial-teardown|agentd-signature|device|engine-kernel|engine-distribution|apps|install-slot|installs|ffmpeg-install|mic-install|machine-needs|watch-door|machine-mounts|mount|data-folder|path-mounts|vfs-cache-place|vfs-cache-carry|vfs-cache-child|rclone-obscure|rclone-pin|storage-path|storage-facts|fs-canary|data-drive|drive-gate|own-thread-fs|relay-token|tailnet|tailscale-dns|hub-act|desktop-apps|desktop-app-keeper|desktop-browser-app|desktop-handover|desktop-machines-cache|encoded-command|modifier-map|ssh-config-block'),
      name('mounts-plugins-wiring|plugins|ports-relay-routes|read-stood-whole|remote-command|remote-prelude'),   // B-3972 (r11657): remote-command — the ONE builder of a command for another machine's login shell (PURE, nothing kept; the host registry and the mounts' runner call it)   // r7522 (lane card-door-in-chat): read-stood-whole — the ONE rule an older device agent's read is judged by   // B-73c4: ports-relay-routes — «Try again» on a Ports row whose public address is still up
      but('plugin-', 'loader'), but('jobs?-', 'logs-sweep(?:-worker)?'),   // cure r3: hosts, mounts, port-forward, plugin-loader, jobs are SPLIT rows
      name('app-card|app-manifest|app-recipes|app-system|window-(?:reach|request|targets|targets-engine|typist|desktop|unshown|fill|fill-engine|audit|stream|stream-engine)|exit-(?:proxy|reach|routes|shell)'),   // B-47aa U1: window-fill (+ its engine) beside the window targets; lane window-frames: window-stream (+ its engine)
      name(`browser|browser-(?:${BROWSER_ROWS})`), name('who-rows')] },   // r7703: who-rows — the ONE resolver of a browser profile's «who may use it» rows
  { id: 'conversation', words: 'the conversation, the machine side: create and spawn, the stream parse and its side effects, the hook’s door, files, the keepers’ processes, machine facts',
    rules: [dir('spawn|adapters|agent-routes|server/stdout'), name('signal-ledger') /* B-346d's recorder: the hub's own signals to the keepers' processes */, new RegExp(`^src/harnesses/(?!(?:${QUOTA_HARNESS})\\.js$)[\\w.-]+\\.js$`),
      but('browser-', `${BROWSER_ROWS}|${BROWSER_VAULT}|${BROWSER_SPLIT}`), but('stream-', 'wall'), but('cli-', 'usage-door'), but('agy-', 'turn-usage'), but('codex-', CODEX_MONEY),
      lead('ws-create|spawn-priority|job-logs-sweep|backend-caps|agent-env|agent-cli|agent-tool|hooks-late|hook-root-watch|seen-marks|turn|message|acp|opencode|normalizers|transcript|user-input|user-channel|permission|bypass-auto-allow|queue|goal-sync|disk-turn|compaction-watch|bridge|dial-session-bridge|dial-holds|discovery-facts|sysinfo|machine-probes|ctx-sync|shared-folder-notice|writer-sweep|remote-shell|remote-fs|webdav|files|chat-attachments|dir-slice|dir-collect|cdp|vnc|rfb-signin|rfb-ard|novnc-patch|pty-duck|wrapper-files|kept-copies|writes-lost|local-index|local-oracles|resume|rewind|workflow|new-session-spec|path-candidates|path-text|boot-restore|keeper-limits|runaway-guard|memory-pressure|office-open|remoteapp|proc|safe-fs|file-writes|upload-plan|upload-resume|hub-pool|git-identity|harness|owner-facts|tray-words|server-root|safety-stop|record-shape|search-card|collab-row|text-window|peer-messaging|otel-ingest|signin-model|claude-signin|claude-subscription-login|claude-lock-capture|claude-model-catalog|claude-oat|image-stamp|oat-mint|backend-status-route|stop-nudge|model-ask|model-echo|model-refusal|egress-proxy|machine-desktop-model|machine-window|machine-app|mic-model|sound-model|installed-apps|app-serve|app-system-serve|app-squashfs|app-witness|sent-record|sent-provenance|cwd-wait'),
      name('name-ask'),   // row B-333c: a new chat is asked for its name once
      name('hints-seen'),   // row B-5e94: the hints beside a chat's box that a person has put away
      name('cleared-line'),   // row B-8656: which conversation a cleared chat was before, for the line in its window
      name('window-conversation'),   // row B-8c35: which conversation a window's program runs now (its own word, else its lock as one look read it)
      name('jump-kill'),   // row B-60a0 U2 (主开发 r13004, lane card-door-in-chat): THE ONE KILL ROAD of a jump's «kill» — a wrapper's CLI by its handle, what it started by identity (SHARED)
      name('mark-carriers|mark-carriers-child'),   // row B-6bb9: who carries one of several marks (a vault run's, a desktop application's), read in a child ended at its bound (SHARED: the device agent runs itself as that child)
      name('marked-walk|marked-walk-child'),   // B-d8f4 (9): what carries a job's mark, walked in a child through the starter (the forced end, the clear's kept walk, the doubt's stop)
      name('dtach-fact'),   // row B-fb3d (主开发 r15441 3, lane bl-paired-term): can a paired machine keep a terminal — the one look, the closed table of commands and the words (PURE; the start's text, the machine probes, the hosts registry, the link's client)
      name('copied-from'),   // row B-98ea unit 3's follow (主开发 r11207, lane lg-vault-file): the ids a conversation was COPIED from, noted at the stream parsers' id change and kept in the session meta (PURE)
      name('input-road'),   // B-54e3 (主开发 r15349, lane bl-jobs): the road of a person's input into a conversation's bridge — the broken-stdin detector and the answers no bridge has taken yet
      name('press-road|mode-asked|heard-marks'),   // B-54e3's follow (主开发 r15374, lane bl-jobs): Stop and the permission mode, on their way to the program (press-road.js)
      name('interactive-words|interactive-session|interactive-door|interactive-screen|interactive-facts|interactive-claude|interactive-road|interactive-start|interactive-acts|interactive-hand|interactive-ask-item|interactive-told|interactive-counts|waiting-words'),   // row B-1c52 (主开发 r18338, lane bl-scratch): an interactive conversation — its wrapper's lines, its plans, and the pages that look at its screen (words PURE, SHARED)
      name('mode-reach'),   // 主开发 r16807 (lane bl-storage): how far a tool of VibeSpace may go for a conversation by its permission mode (PURE; the agent's doors ask it)
      name('saved-mode'),   // row B-4e07 (主开发 r17747): the mode a conversation starts in, and the plan that stands beside it (PURE)
      name('stated-picks'),   // 主开发 r15027 / r15029 (lane lg-providers): what a create stated, what lands with the conversation and what a later hand change replaces (PURE)
      name('fork-keeps|fork-start'),   // row B-a545 (主开发 r16905, lane bl-accounts): what a fork keeps of the conversation it came from, the rule (PURE) and the one place that asks it, behind the create and the Fork dialog
      name('mode-args|hand-mode'),   // row B-4492 (主开发 r16952, lane bl-accounts): a stricter permission mode picked by hand over the instance's own arguments, the rule (PURE) and the one place that asks it at a start
      name('waits-as-typed'),   // row B-b79a (主开发 r17620, lane card-door-in-chat): what waits with a chat wrapper runs as it was typed — the one rule of every wrapper and the hub's press (PURE)
      name('session-sides'),   // row B-0848 (lane lg-providers): whose each fact kept about a session is, the window's or its conversation's (PURE: a table, asked by whoever changes what a window shows)
      name('called'),   // row B-333c: what a conversation is called now, and the one writer of it in the hub (the person's word, the program's under it)
      name('session-name'),   // row B-5418: what a conversation is called (PURE: a ladder that the page's list, its windows and the hub's chart of a team ask)
      name('start-ticks'),   // row B-604a (lane lg-providers): what a person ticked in the New Session form for the conversation of that start: its rule (PURE) and the hub's half, which gives each once through the store that keeps it, or offers it
      name('gone-entries'),   // row B-2484 (lane lg-providers): what the hub alone added to a list of who may use what goes again once its conversation is gone for good: when it asks, and of whom
      name('claude-lock-rule'),   // row B-8656 (lane lg-providers): which lock of a Claude is a terminal's own — one rule, for the hub's own computer and, asked by its agent, for a paired machine (SHARED: the agent runs itself as the child that reads them there)
      name('claude-there'),   // row B-8656 (lane lg-providers): a Claude terminal on a paired machine learns its conversation from that machine: one ladder a machine, and the id is taken as on this computer
      name('browser-goes-on'),   // row B-8656 (lane lg-providers): a window's browser goes along with the conversation begun in it — its rule (PURE) and the hub's half, which the window's going-on asks
      name('terminal-says|terminal-word'),   // row B-1c52 (lane bl-jobs): what a Claude terminal says of itself: works, waits for the person, stands idle — its table (PURE), what a program tells its terminal in the output (PURE: the wrapper, the hub), the hub's half (one watch of the records' folder, one item for a wait)
      name('older-in-place'),   // row B-0848, step two: may a terminal go on with an older conversation that was brought back in it — its rule (PURE) and the hub's half (what is kept for that one), asked by the file below
      name('window-standing'),   // row B-0848 (lane lg-providers): which conversation an open Claude terminal runs now, or nobody — its rule (PURE) and the hub's half (its looks at the program's own lock, the doors it answers at)
      name('chat-ring'),   // B-5a4d remainder: THE one trim of a claude chat's ring (PURE; its five writers: the stream parser, three appenders, the automatic resume's send)
      name('history-seam'),   // E1 (主开发 r7068): THE SEAM's RUN RULE — every cut of the history seam lands on a run start (PURE; the session store, the transcript service)
      name('read-once'),   // E8 (主开发 r16307, lane lg-vault-file): A RECORD IS READ ONCE — which of a record's places in its file is read, and which record is the newest by its own time (PURE; the session store, the thin twin)
      name('read-once-file'),   // E8 (主开发 r16307, lane lg-vault-file): …and of what stands above the list — the kept fact which lines of a file are a second place, asked behind an answer (the look runs in a transcript worker), and a page's cards less those (ORCH; the gap route)
      name('tail-facts'),   // B-54e3 unit 7 (主开发 r15241): the thin twin of a loaded conversation's parsed tail — the fields its status readers look at (PURE; the session store in slices, the transcript worker)
      name('zst-plain'),   // B-574d (主开发 r15547, lane bl-accounts): a compressed Codex conversation's plain copy — made in the transcript pool's lane 'unpack'; its door (one unpacking a file) and its look stand here
      name('history-pass'),   // E4 stage 1 (主开发 r8154): THE CONVERTER's OWN PASS and its ranges — run in the transcript pool's lane 'convert' (src/adapters/codex.js transcriptConvert)
      name('history-rows'),   // E8 cut (ii), unit 13's pure half (主开发 r15606, lane lg-vault-file): THE ROWS OF THE CARDS THAT LEFT — typed columns, the walk over rows, owed cards and list, the cut over them (PURE; src/server/history-floor.js writes them as cards leave)
      name('walk-rows'),   // …and those of the cards that stand above a list that begins inside its file (主开发 r18345): written by the pass as each leaves its window (PURE; the transcript pool's lane 'convert' alone loads it, by a computed path)
      name('walk-made'),   // …and the deliverables every record of the file says (the same order, r18380 c): folded by the pass record by record, handed over with the last of those rows (the same lane alone loads it, by a computed path)
      name('card-lines'),   // E7 step three (主开发 r10702, lane bl-chat-a): a live card learns its file line at the turn's end; the key read runs in a transcript worker (ORCH)
      name('card-homes'),   // E8 cut (ii), unit 10's pure half (主开发 r15561, lane lg-vault-file): THE CLOSED TABLE of where each kind of card is read back from and how a page lays the cards no file gives back (PURE)
      name('old-page'),   // E7 step four unit B (主开发 r11220, lane bl-chat-a): an attach without the «history-at» word — the re-key waits for it; its journal line once a conversation a run (PURE but a bounded mark; ws-handler, card-lines)
      name('view-list'),   // E8 cut (ii), unit 11 (主开发 r16307, lane lg-vault-file): a View History's own list and its mark (PURE; session-store, transcript-service, ws-handler): the records put back and the cards laid, once an ask
      name('history-floor'),   // E8 cut (ii), unit 11 (主开发 r16307, lane lg-vault-file): the ONE step that sets the floor a conversation's list begins at (its caller: history-trim) and the mark of a page that cannot read about one (ORCH; ws-handler, ws-create, history-release)
      name('history-trim'),   // …and unit 14 (主开发 r17699 / r17826): when the oldest cards of a long conversation go, how far and in what portions (ORCH, behind history.trimWindow; the memory census's minute asks it)
      name('steps-behind'),   // 主开发 r19447 (row B-512b): the long look for a conversation's steps, behind its window's first answer (ORCH; ws-handler's attach)
      name('short-load'),   // …and the load that begins where the trim would end (主开发 r18345): may a long conversation's newest part be its list (ORCH, behind the same switch; ws-handler's attach, normalizers' rebuildHistory)
      name('hook-command'),   // B-1bdf the hooks' spelling (lane card-door-in-chat, 主开发 r9286 (b)): the hook's command per platform (PURE; the register embeds its text, the hub's hooks status and check spell through it)
      name('card-search-text'),   // E5 (主开发 r9267): THE ONE card-text extractor a search judges by — the window's own search and the transcript pool's search op read it (PURE)
      name('list-stamp'),   // row B-acf4: a list saved whole is saved over the list its page read (PURE; the page bundles it too)
      name('grant-save'),   // row B-708a: a row of the grants store saved over what its page read, and what a save would give (PURE)
      name('grant-held'),   // row B-5418: who may use a thing today, where its row names whoever leads a team or a share between two of its members (PURE)
      name('effort-verdict'),   // lane lg-providers (主开发 r5749): THE model / effort verdict — the start, set-model / set-effort, the automation road (PURE; the page bundles it too)
      name('nice-program'),   // B-460d's remainder: THE nice program's look — the hub's starts and the device agent's hello (SHARED)
      name('program-version'),   // 主开发 r19497: which version the program at a path is, asked of itself: anew at each start that goes by it, once a file for whoever only shows it
      name('lock-context'),   // B-6c55: the context a lock keeps (PURE; ws-create, ws-handler, the pool's repin)
      name('x-env'),   // 主开发 r7303 (lane hub-loop-stalls): the X display probe — the display and sign-in file every local agent CLI is started with, beside src/server/cli-env.js
      name('model-core'),   // batch 21's cure: a Claude model id's core — the catalog's name rule the lock's verdict shares (PURE)
      name('history-weight'),   // 主开发 r7044: THE WEIGHT OF A LOADED HISTORY — a record's characters fed (the message window's two feed sites) and the census row over the live conversations' managers (PURE)
      name('history-census'),   // E8 cut (ii) unit 1 (主开发 r15227 / r15240): what a window of the newest cards would leave above it, by the characters the cards hold — the walk, the closed words, the journal's lines (PURE; history-release, the memory sampler)
      name('settings-file-words'),   // B-8dcf part two: a person's own settings file at a claude start (PURE; the adapter, the create, jobs wiring)
      name('attach-read'),   // lane resume-all-paced L3: every attach reads a codex history off the loop, acked while it waits (ws-handler)
      name('webui-pids|real-cwds'),   // lane hub-loop-stalls unit 1 of (g) (主开发 r6456): the hub's pid set in ONE pass off the loop (server.js refreshWebuiPids; the readers that judge await it)
      name('transcript-tail'),   // row B-1c52: a transcript followed as it grows, off the loop — the helpers' watch, the cards of a live terminal
      name('terminal-cards'),   // row B-1c52: the cards of a live terminal, drawn from its conversation's file and going on with it while a page shows them
      name('subagent-transcript'),   // lane lg-recovery (主开发 r2374): a finished agent's transcript found and read off the loop — the sub-agent attach, the route, the live watcher's finder
      name('copy-stands'),   // B-1309 step A (主开发 r16393 / r16400): the copies of paired machines' files that stand still — the hub's note (the fetch writes it, both readers lay its line, the ws-handler tells the open windows)
      name('kept-beside'),   // 主开发 r19005 / r19231: the name of a version that is kept, for the share's door and the copy of a Task Group's folder
      name('copy-end'),   // B-1309 step B (主开发 r18244 / r18294): the end of such a copy fetched alone — where the two part (PURE) and its landing beside the copy, off the loop (hosts.js endAnew)
      name('far-kept'),   // row B-333c: the rows of a paired machine's conversations that its list names no more, whose copy is here (PURE; hosts.js withKept)
      name('copy-pack'),   // row B-333c: such a copy that nobody opens, packed and laid out again before it is read, off the loop (hosts.js, the search's walk)
      name('bulk-read'),   // B-cd4b r1062: the bulk mark's ONE place — a paced resume's FIRST history read only (PURE; transcript-service, ws-handler)
      name('notice-ring'),   // C1 (stage C, r7047): VibeSpace's own notices kept on the conversation (PURE; normalizers.js — a device-bundle input)
      name('journal-head'),   // B-54e3 THE KEPT HEAD (主开发 r14502): an ACP journal's cut head kept on disk and read back (src/server/journal-head.js — acp-events, the wiring, the release)
      name('own-lines'),   // row B-333c (主开发 r19478): the lines VibeSpace keeps of a conversation itself: their names, their foot, the order in which several runs are read as one (PURE; the ACP reader)
      name('own-lines-store'),   // …kept as a window goes, read when a conversation has none, off the loop (src/server/own-lines-store.js: wrapper-files, journal-head's reader words, the list)
      name('conversation-record'),   // row B-333c: a conversation's record: its one owner in the hub (which have one, when it goes on, where they lie, what a window asks of them)
      name('record-view'),   // …a window opened on the history of a conversation that has ended, answered from it
      name('search-kept'),   // …what the full search reads of it where no program gives a file (src/server/search-index.js walkKept)
      name('idle-copies'),   // …which conversations have one made while nothing else is asked, behind the search's walk
      name('record-check'),   // …the newest turn of the list that is shown, laid beside the record
      name('record-worker'),   // …its two threads: the maker and the one that answers (the next nine run there alone)
      name('record-store'),   // …the folder they lie in
      name('record-maker'),   // …its rows, laid
      name('record-pass'), name('record-file'),   // …of a program that keeps a file of its own, and that file, read
      name('card-whole'),   // …the cards of an answer, whole, out of the program's own file
      name('record-copy'),   // …and what of it stays when the program's own file is gone: a run of our own lines
      name('record-source'),   // …whose lines, from where on
      name('record-state'),   // …where a reader goes on
      name('record-reader'),   // …what a window asks
      name('record-form'),   // …what is kept of a card (PURE; the hub's own thread digests a live card with it)
      name('delete-places|program-files|deleted-list|conversation-delete|conversation-delete-wiring|conversation-where'),   // row B-333c (主开发 r19514): a person deletes a conversation: the table of places (PURE), its program's own files, the list on the disk, the act, who takes each place away, what is its own at all
      name('ring-read'),   // B-54e3 round 352 (主开发 r14493): THE ring-only reads' one line for the whole hub and the tail's one exact rule (PURE but its line; the codex store, the ACP reader)
      name('shown-clock'),   // C2 (stage C, r7676): which page sockets show a conversation and when the last showing ENDED; the off-screen part handed to lg-rewind's historyCensus (PURE; ws-handler, ws-create, the sysinfo route)
      name('history-release'),   // C3 (stage C, r8894): the act and the pass that let go of loaded histories over their budget (src/server/history-release.js — the ws-handler wires it, the census tick starts it)
      name('history-at'),   // E7 step one (主开发 r9141 / r9254): the two words a page says about the older history, the anchor (the first card with a record's id), an id's place in its file (PURE; the transcript service, old-page, the floor, the page's seek loader)
      name('load-line'),   // r6974 THE LOAD LINE: at most two histories in the making hub-wide (src/load-line.js PURE + src/server/load-line.js, the attach's queue)
      name('billing-pick'),   // unit «billing pick alive»: a subscription pick sets the machine's key helper aside (PURE; the create)
      name('settings-merge|settings-merge-device'),   // B-e7c0 (paired machine): the create's ONE bounded ask of a paired machine's agent to merge the person's settings file there
      name('claude-letters'),   // row B-f955: Claude's reply letter by letter, from the program's stream to a line of the wrapper's, and the ring that never holds one (SHARED, PURE; the chat wrapper, the claude reader)
      name('program-hold'),   // on hold: what a program begins by itself waits (SHARED, PURE; the chat wrappers of Claude and of Codex; the hub loads it for the frame's form alone)
      name('said-journal'),   // B-cd4b (the wrapper's hold): every said line on disk before it is said — the wrappers' journal, the restore's fence (SHARED)
      name('handed-records'),   // B-5a4d's root (unit 1): a handed frame's record by its conversation, and its pictures beside it (row B-3a40) — read off the loop beside the transcript, drawn by the history read
      name('handed-sweep'),   // B-5a4d's root (the age sweep, r3249): the handed records' only remover — one boot pass beside the aged wrapper files, off the loop
      name('draft-pictures'),   // row B-1e68: the pictures that come back into the box with a waiting message (the files, their list, the route that shows one) — written and read off the loop
      name('undelivered-door'),   // B-5a4d root unit 3: the person's Send again / Dismiss on a message proven not delivered — reads no file on the loop (the attach's advert, the normalizer's bubble; row B-3a40: a picture that could not be read is looked at again through handed-records, off the loop)
      name('utf8-stream'),   // B-b968: ONE UTF-8 decoder per terminal / conversation output stream (PURE; pty-duck, the re-attach shim, the agent's chat tail)
      name('claude-local-root'),   // row B-487f: where the local settings file of a repository stands — asked at a start, off the loop
      name('helper-fact'),   // B-bc9f: a Claude settings file's key-helper fact — ONE rule for the create and a paired machine's probe (PURE)
      name('ckpt-switch'),   // row B-437e U0: the checkpoint switch's PURE verdict (the probe, the release road, their suites)
      name('file-checkpoint-chains'),   // row B-437e U1b: the files switch's chain a conversation (its store, read once at boot, written off the loop)
      name('file-checkpoints'),   // row B-437e U1: the files switch's PURE plan at a start and its facts (the create, the attach frame, the list row)
      name('claude-entry-label'),   // 主开发 r4483: the entry label's PURE rule (the Claude adapter's chat env, the Settings words, the probe)
      name('entry-measure'),   // 主开发 r4483: the entry pair's PURE verdict (the probe, the release road, their suites)
      name('claude-route-names'),   // B-e7c0 cure: the CLI's route / credential names (PURE) the managed rule and the merge both read
      name('conversation-env'),   // B-ba47's follow-up: the names the create and the spawns write into a conversation's child (PURE; the suites' scratch import and §112 read it — no hub path loads it, so no helper slot: 主开发 r863's should)
      name('home-verdict|home-links'),   // B-ba47 pick B + shape H: whose home a process runs on and the env a re-homed one hands on (PURE), and the re-home's file-system half (the resolver, the linker) — the suites' scratch import and the hub's boot first act (src/server/throwaway-root.js, its owner the boot's)
      name('claude-level-signal'),   // B-24e2: the background signal's declaration + the build's identity, out of the catalog (PURE; the catalog, the device's scan)
      name('left-behind|left-behind-door|left-behind-line'),   // B-69a7: what a stopped turn's command tool left running — the read (SHARED; the hub and the device agent) and the hub's door
      name('line-bound'),   // row B-54e3: the one line bound and its carry (PURE) — the transcript's readers first (the folds, the task scan, the rescue); the usage walk takes it too
      name('managed-claude-settings'),   // lane lg-providers (主开发 23:45Z): does the machine's managed Claude settings set a key helper, credential or address (the create, the provider Test)
      name('page-end'),   // row B-55ac: an end a person presses on a page, by the process's number AND start (this machine's; the refusals of every door)
      name('usage-walker|design-fs|window-live-wiring|exit-call|exit-facts|unexpected-exit|account-material|login-shell|remote-cli|login-state|conversation-ops|conversation-facts|sessions|sessions-(?:assemble|sweep|sweep-worker)|session-(?:brain|stdout|records|store|schema|meta-verdict)|desktop-(?:access|backends|display|fit|pin|serve|stream|viewers|webrtc)')] },
].map((o) => Object.freeze({ ...o, rules: Object.freeze(o.rules) })));
// THE SHARED HELPERS — ONE short list: modules that hold NO state and belong to nobody. The walk passes a helper's frame
// (counting `viaHelper`), so its time is the owner's that called it. A helper matches no owner's rule.
const HELPERS = Object.freeze([
  ['src/server/lazy.js', 'a Proxy over a getter that re-resolves on every access and never caches — the extracted modules reach a late singleton through it'],
  ['src/store-pace.js', 'the store writer’s PURE pace: when a dirty store is written, from the numbers its caller hands in'],
  ['src/argv-words.js', 'PURE, imports nothing: one command line ↔ its words'],
  ['src/shell-words.js', 'PURE: the shell’s words read off a command line; its module tables are constants'],
  ['src/zone-days.js', 'PURE: the days, weeks and spans of one zone, by its own clock; its module maps keep Intl formatters by zone (rebuilt from nothing, no fact)'],
  ['src/when-words.js', 'PURE formatter of an instant in a zone; its two module maps keep Intl formatters by kind and zone, and a zone\'s canonical name (rebuilt from nothing, no fact)'],
  ['src/hidden-chars.js', 'PURE: is this character hidden — a constant set'],
  ['src/file-disposition.js', 'PURE: the one spelling of a Content-Disposition that names a file'],
  ['src/file-type-table.js', 'PURE data: extension → category, icon, viewer'],
  ['src/sock-path.js', 'a path helper: where a unix socket may live (fs and crypto handed in, nothing kept)'],
  ['src/server/hub-tmp.js', 'a path helper: the hub’s own folder under the temp folder, made and judged per call, and its age sweep run unawaited (fs handed in, nothing kept)'],
  ['src/safe-fetch.js', 'one request to a non-vendor URL with its decoding belt; nothing kept between calls'],
  ['src/egress-fence.js', 'the address verdict and one fenced request to an owner-configured address; nothing kept between calls'],
  ['src/address-verdict.js', 'PURE, imports nothing: the non-public address ranges the egress fence and the linked VibeSpace command table share (row B-98ea commit 3)'],
  ['src/cache-bounds.js', 'PURE: no fs, no clock, nothing at module level — the ceilings, and eviction and slab classes acting on the map or slab their CALLER owns'],
  ['src/fixture-guard.js', 'PURE: the one declaration of what a test fixture looks like'],
  ['src/client-swap-step.js', 'PURE, imports nothing: the client-swap rule (what was said, the client in force, who must act → the act) the channel accounts and the storage mounts share'],
  ['src/owner-mark.js', 'r1213: a temp folder\'s owner mark — written, read and judged per call on the folder its CALLER made (the sign-in card, the token mint); nothing kept'],
  ['src/read-exact.js', 'r7700 (the short-read law): the one counted reader — reads to the ask, the whole or «not read», on the descriptor or handle its CALLER opened; nothing kept'],
].map(([path, why]) => Object.freeze({ path, why })));
const HELPER = 'helper';
const HELPER_SET = new Set(HELPERS.map((h) => h.path));
// THE SPLIT FILES (cure r3, T1) — a file whose OWN code does the work of two (or more) owners, by the design's «split» rows
// or as a door whose inline bodies do another owner's work: booked under its OWN name, bucket `split:<short>`, outside the
// seven. `owners` in the table's order; `why` = one line of which owners and where. This list's ORDER is the order the hourly
// line prints the buckets. No owner's rule matches a split file (test-loop-census ②); a file that only CALLS another owner's
// engine is not split (its call books the engine's frame). A file the tree already cut (desktop-app-keeper → desktop-serve,
// window-targets-engine → window-targets, design-engine → design-fs) is one owner's and stays off this list.
const SPLIT_PREFIX = 'split:';
const SPLIT = Object.freeze([
  ['src/ws-handler.js', 'ws-handler', ['interface', 'conversation'], 'the page protocol (state-set, layout-sync, the desktops) AND, inline, the machine’s verbs: attach reads the transcript, input, interrupt, queue-op, permission-response, set-model / set-effort / set-goal'],
  ['server.js', 'server', ['interface', 'workspace', 'machines', 'conversation'], 'the listener, the app and the page sockets AND inline bodies of other owners: the to-dos routes (workspace; the Task Groups’ store, routes and context sync moved to src/server/task-groups-wiring.js), the port-forward and machine-mount routes (machines), the machine’s sysinfo routes, the device stream’s records parsed into the live consumers (hosts.onSessionEvents), the resize to the smallest client (conversation)'],
  ['src/agent-routes.js', 'agent-routes', ['channels', 'workspace', 'machines', 'conversation'], 'the agent’s door (prompt-context, task-context, stop-check) AND, inline, the channels verbs, the message, task, backlog and page verbs (workspace) and the jobs verbs (machines)'],
  ['src/hosts.js', 'hosts', ['machines', 'conversation'], 'the host registry, pairing and the ssh install (machines) AND the machine facts read over ssh: session discovery, the transcript mirror and its cache, the usage harvest (the machine side)'],
  ['src/agentd/client.js', 'agentd-client', ['interface', 'machines'], 'install, the token mint and the signed self-upgrade (machines) AND the device link itself: connect, the handshake, every op’s request and answer (the interface terminates every link)'],
  ['src/server/browser-keeper.js', 'browser-keeper', ['machines', 'conversation'], 'the profile registry, leases and pins (machines) AND the keeper of running browsers: spawn, adoption by pid + starttime, the /proc resource sample, the stop (the machine’s keepers child)'],
  ['src/jobs.js', 'jobs', ['machines', 'conversation'], 'the job record, schedule and approvals (machines) AND the process: the wrapper’s spawn, its pid + starttime + boot-id identity at every act, logs, the lock, the cgroup read (the machine agent)'],
  ['src/mounts.js', 'mounts', ['machines', 'conversation'], 'mount definitions, share minting and sealed credentials (machines) AND the rclone children started detached, adoption from /proc/mounts, the remount and the fusermount ladder (the machine agent)'],
  ['src/port-forward.js', 'port-forward', ['machines', 'conversation'], 'forward records and publishing (machines) AND the hub machine’s own port scan (ss, the sockets’ owners in /proc) and the orphan kill (the machine agent)'],
  ['src/server/plugin-loader.js', 'plugin-loader', ['machines', 'conversation'], 'the plugin registry, consent and tool shims (machines) AND each plugin server’s child: the fork under --permission, its restarts, its IPC (the machine’s starter)'],
  ['src/accounts.js', 'accounts', ['money', 'conversation'], 'the account catalog and its policy (money) AND the login files under data/subs and codex-subs, their merge and removal, the pool links read and swept (the machine agent — the design’s Account and Pool rows)'],
  ['src/server/home-rename.js', 'home-rename', ['interface', 'workspace', 'machines', 'conversation'], 'the boot home-rename migration (B-8033, moved out of server.js’s inline bodies): claude’s project folders re-encoded through the harness hook (the conversation’s files) AND the recorded /home/<old> paths rewritten in other owners’ stores — layouts (interface), Task Groups (workspace), mounts and machine mounts (machines), session metas (conversation)'],
  ['src/server/migrations.js', 'migrations', ['interface', 'vault', 'channels', 'money', 'workspace', 'machines'], 'the design’s own split row (each service migrates its own stores): one registry reshapes readings and the ledger, channel credentials, task groups and grants, browser profiles and desktop apps, the vault’s grants, the settings'],
].map(([path, short, owners, why]) => Object.freeze({ path, short, owners: Object.freeze(owners), why })));
const splitIdOf = (short) => `${SPLIT_PREFIX}${short}`;
const SPLIT_BY_PATH = new Map(SPLIT.map((s) => [s.path, splitIdOf(s.short)]));
const OUTSIDE = Object.freeze({ id: 'outside', words: 'outside the hub’s owned code: no owned or split frame on the stack (Node’s internals or a library alone, or shared helpers alone)' });
const NATIVE_WORDS = 'on the CPU outside JavaScript (no JavaScript frame on the stack)';
const TICK_WORDS = `a tick every ${CENSUS_EVERY_MS / 1000} s on average from the watchdog thread, classed by the main thread's kernel state first (asleep in its own loop's poll = idle, never asked); a busy tick is booked on the OWNER of the first owned frame walking outward from the innermost — a file that holds two owners' work is its own bucket (split:<short>), never one of them — passing only shared helpers, libraries and Node's internals (viaHelper = booked through a helper; outside = no owned frame; deep = a full ${FRAME_LIMIT}-frame list with no owned frame, the owner may lie beyond it) (${CC.NATIVE_NOTE})`;
// THE FOLD'S IDS, in the order of its shares: the seven owners, the split buckets (the SPLIT list's order), outside
const IDS = Object.freeze([...OWNERS.map((o) => o.id), ...SPLIT.map((s) => splitIdOf(s.short)), OUTSIDE.id]);

/** PURE: an install-relative path → its BUCKET: an owner id, `split:<short>` for a file on the SPLIT list, HELPER ('helper')
 *  for a shared helper, or null (no row: outside src/ and server.js, or a file only the page or the device agent loads that
 *  no rule names). The FIRST owner whose rule matches — the census leg proves no hub-side file matches two, and no rule
 *  matches a split file or a helper. */
function ownerOf(rel) {
  const p = String(rel || '');
  if (HELPER_SET.has(p)) return HELPER;
  const split = SPLIT_BY_PATH.get(p);
  if (split) return split;
  for (const o of OWNERS) if (o.rules.some((re) => re.test(p))) return o.id;
  return null;
}
const NATIVE_BOOK = Object.freeze({ owner: 'native', viaHelper: false, deep: false });
/** PURE: an answered ask's text (the sample's own encoding, src/loop-hold.js SAMPLE_EXPR) → where its ticks go:
 *  {owner: <an owner id> | 'split:<short>' | 'outside' | 'native', viaHelper, deep}, or null — NOT SAMPLED (a debugger's or
 *  an accessor's stand-down, frames unreadable). The walk goes OUTWARD from the innermost frame and stops at the first frame
 *  of an OWNED or a SPLIT file — a split file's frame is booked on its own bucket, never on an owner of its (cure r3, T1: a
 *  sample inside a door's own inline body is that door file's, not the interface's); it passes Node's internals, built-ins,
 *  node_modules, eval'd frames and install files with no row, and a shared helper's frame (viaHelper: the bucket was reached
 *  through ≥ 1 helper). No owned or split frame ⇒ 'outside' (deep: the sample's list was full — FRAME_LIMIT frames before
 *  the instrument's trim — so an owner may lie beyond it). */
function bookOf(text, root) {
  const r = CC.rawFramesOf(text);
  if (r.form !== 'calls' && r.form !== 'string') return null;
  const frames = LH.instrumentTrim(r.frames, root);
  if (!frames.length) return NATIVE_BOOK;
  let viaHelper = false;
  for (const f of frames) {
    if (f.evalish) continue;
    const at = CC.relOf(f.file, root);
    if (at.kind !== 'install' || CC.packageOf(at.rel)) continue;
    const o = ownerOf(at.rel);
    if (o === HELPER) { viaHelper = true; continue; }
    if (o) return { owner: o, viaHelper, deep: false };
  }
  return { owner: OUTSIDE.id, viaHelper: false, deep: r.frames.length >= FRAME_LIMIT };
}
/** PURE: THE COST'S BOUND — the census's mean interval after an ask whose own run on the main thread took `askMs`: doubled
 *  (the rate halved) when past `boundMs`, never slower than `floorMs`; null = unchanged */
function slowerAfter(everyMs, askMs, { boundMs = ASK_BOUND_MS, floorMs = CENSUS_FLOOR_MS } = {}) {
  return Number.isFinite(askMs) && askMs > boundMs && Number.isFinite(everyMs) && everyMs * 2 <= floorMs ? everyMs * 2 : null;
}
/** the counts a census starts an hour with */
const emptyTicks = () => ({ idle: 0, held: 0, stopped: 0, notSampled: 0, paused: 0 });

/** PURE: ONE take (the watchdog's {fromM, toM, everyMs, ticks, pausedBy, families, viaHelper, deep, asks, askOwnMs, askMaxMs,
 *  halved}) → {sampledTicks, busyTicks, busyShare (of the sampled), shares — in THIS order (IDS): the SEVEN owners
 *  [{family, words, ticks, share}], then one row per SPLIT bucket in the list's order [{family: 'split:<short>', short, why,
 *  ticks, share}], then outside [{family, words, ticks, share}] — each a share of the BUSY ticks; native {ticks, share of the
 *  busy}, viaHelper {ticks} and deep {ticks} (busy ticks among the booked: reached through a helper; a full list with no
 *  owned frame), idle / held / stopped {ticks, share of the sampled}, notSampled {ticks, paused, pausedBy}, cost {asks,
 *  ownMs, meanMs, maxMs, halved, dispatchMs, paidMs}, words}. The shares and native sum to 1 (busy = the owners', the split
 *  buckets' and outside's ticks + native's); an id the table does not know (a retired owner, a split file no longer on the
 *  list) is outside's. */
function censusFold(take) {
  const t = take && typeof take === 'object' ? take : {};
  const n = (x) => (Number.isFinite(x) && x > 0 ? x : 0);
  const tk = t.ticks || {}, fam = t.families || {};
  const by = Object.fromEntries(IDS.map((id) => [id, 0]));
  for (const [k, v] of Object.entries(fam)) if (k !== 'native') by[IDS.includes(k) ? k : OUTSIDE.id] += n(v);
  const native = n(fam.native);
  const busy = IDS.reduce((s, id) => s + by[id], native);
  const idle = n(tk.idle), held = n(tk.held), stopped = n(tk.stopped);
  const sampled = busy + idle + held + stopped;
  const of = (x, total) => (total > 0 ? x / total : null);
  const shares = [
    ...OWNERS.map((o) => ({ family: o.id, words: o.words, ticks: by[o.id], share: of(by[o.id], busy) })),
    ...SPLIT.map((s) => { const id = splitIdOf(s.short); return { family: id, short: s.short, why: s.why, ticks: by[id], share: of(by[id], busy) }; }),
    { family: OUTSIDE.id, words: OUTSIDE.words, ticks: by[OUTSIDE.id], share: of(by[OUTSIDE.id], busy) },
  ];
  const asks = n(t.asks), ownMs = n(t.askOwnMs);
  return {
    fromM: Number.isFinite(t.fromM) ? t.fromM : null, toM: Number.isFinite(t.toM) ? t.toM : null, everyMs: Number.isFinite(t.everyMs) ? t.everyMs : null,
    sampledTicks: sampled, busyTicks: busy, busyShare: of(busy, sampled), shares,
    native: { ticks: native, share: of(native, busy), words: NATIVE_WORDS },
    viaHelper: { ticks: n(t.viaHelper) }, deep: { ticks: n(t.deep) },
    idle: { ticks: idle, share: of(idle, sampled) }, held: { ticks: held, share: of(held, sampled) }, stopped: { ticks: stopped, share: of(stopped, sampled) },
    notSampled: { ticks: n(tk.notSampled) + n(tk.paused), paused: n(tk.paused), pausedBy: { ...(t.pausedBy || {}) } },
    cost: { asks, ownMs, meanMs: asks ? ownMs / asks : null, maxMs: n(t.askMaxMs), halved: t.halved || null, dispatchMs: asks * DISPATCH_MS, paidMs: ownMs + asks * DISPATCH_MS },
    words: TICK_WORDS,
  };
}

module.exports = { OWNERS, HELPERS, HELPER, SPLIT, SPLIT_PREFIX, splitIdOf, OUTSIDE, IDS,NATIVE_WORDS, TICK_WORDS, FRAME_LIMIT, NATIVE_BOOK, ownerOf, bookOf, slowerAfter, emptyTicks, censusFold, CENSUS_EVERY_MS, CENSUS_FLOOR_MS, ASK_BOUND_MS, TAKE_WAIT_MS, DISPATCH_MS };
