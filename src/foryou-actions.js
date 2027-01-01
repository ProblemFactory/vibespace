'use strict';
/**
 * PURE (imports nothing; CJS so the hub, the store, the census and the browser bundle share ONE spelling) — THE FOR-YOU
 * ACTION REGISTRY (lane chat-needs-you-card, amendment 1 — the owner's registry law, 2026-10-26: «这种不是应该有个统一的
 * 注册表之类的吗»: every kind / category / origin / door family is ONE PURE registry row naming every surface + a census).
 *
 * ONE row per For-you ACTION TYPE (`item.action.type` — what a producer's item does when the person decides):
 *   type      the name a producer files
 *   identity  how two filings of it MERGE in the store (`action[identity]` must match; null = by its text) — was
 *             ACTION_IDENTITY in src/user-todos.js
 *   producer  the file whose add() files it (+ `builtIn`: the module that spells the type when another builds the action)
 *   waits     someone held on the owner (the attention list's band 2 «Someone is waiting», its arrival toast): an agent's
 *             tool call held on the owner's answer; messages-waiting — messages that have waited an hour behind a running turn — was WAIT_ACTIONS in
 *             src/attention-model.js
 *   answer    'card' = answered on a card in the chat, never by a typed reply (was CARD_ACTION_TYPES, src/inbox-reply.js) ·
 *             'buttons' = its own buttons on the item, never a typed reply (was ANSWER_ACTION_TYPES) · 'reply' = a reply may
 *   card      where For-you draws the type's own verbs: 'row' (user-todos-row.js — the tray, the mini inbox, the chat's
 *             card) · 'inbox-window' (only the For-you window) · 'none' (the generic verbs: ✓ ✕, the door)
 *   handled   its branch in src/lib/user-todos-actions.js (runAction / jump / isDoor)
 *   chat      the chat's needs card draws it (src/lib/chat-needs-card.js) — false + `owner` = another card in the chat answers
 *             it (never drawn twice) or its answer is its own form; `on` = where that is, in an agent's words (filedLine)
 *   kind      what the card and the chip call it (approval / question / secret / browser / check)
 *   cli       the agent CLI that files it and the line it prints: 'filed' (the hub's `filedLine` — the card in this
 *             conversation + the tray), 'wait' (a held call's wait note names the card), 'own' (the CLI's own words)
 *   scope     where it is filed: 'conversation' (its key) · 'about' (a group key + `about` naming it) · 'group' (no conversation)
 *   decide    'person' = ONLY a person's click on this instance's page decides it — its door asks THE person verdict
 *             (src/routes/vault.js personVerdict: any bearer ⇒ human_only, not this page ⇒ cross_site), so its record says
 *             «approved by you · 09:41» (decidedStamp) on both doors (lane wake-approve-card); absent = its words stay its own.
 *             A DECISION ROW (acceptance round 2) = a `decide: 'person'` row that draws its own verbs (`card: 'row'` — a wake
 *             request): exactly TWO verbs end its item — Approve / Deny (DECISION_ENDS: allowed / denied, or its end:
 *             expired) — no generic closer (✓ Mark done / ✕ Dismiss / «Mark all seen» / a reply), and a decided one is final
 *             (never reopened, never re-stamped): src/user-todos.js refuses the rest by name. open-channel is no decision
 *             row: its item is a DOOR (`card: 'none'` — its Approve / Deny are the Reach dialog's) and the Outbox's pointer
 *             («Proposals awaiting approval in …», retracted by its producer) shares its type
 *   ends      a DECISION ROW's ends (acceptance round 3): the `resolvedBy` values its producer may close its item with — its
 *             verbs and its own ends (a held ask's 60 s, a locked vault, a gone conversation); nothing else closes it (absent =
 *             DECISION_ENDS: allowed / denied / expired)
 *   answers   (B-1bdf unit 1) the DECLARED answer door of a held ask's buttons: the page POSTs {answer: once | always | deny} to
 *             `<answers><askId>` (a person-only route) — read by the client from the row, never a branch on its type
 *   whole     (row B-5418) the fields of its payload that are kept whole and not cut (src/user-todos.js normalizeAction): a path that a yes is written from. Cut, the yes would be for another folder than the card named
 *   picks     (row B-5418) the answers that door takes, where they are not once / always / deny: sent as they are. The door's reply may bring its own
 *             words for the toast: `say` {key, params}
 *   lasts     (row B-5418) the ANSWER of its that stays until it is taken back: the one a team can hand on (src/team-answer.js draws and writes by it) — { answer, has: (action) => whether this card has it at all, words: that
 *             answer's own label where it goes to a team, {key, params} or (action) => that, byLead: only whoever leads can hand it on (grant-model BY_LEAD), so a member's card says nothing of a team }; read by lastsOf(item); absent = none of its answers lasts
 *   startsHere (r15234 M3) its answer may END the conversation's run and start it again: the page sends `here` with the answer —
 *             whether it lists the conversation itself, so can start it (false: the hub does) — read off the row, never a branch on its type
 *   plainWords (B-1bdf, r7117) true ⇒ the item's words are drawn as PLAIN TEXT on every surface (the tray, the chat card, its band,
 *             the resolved rows, the For-you window) — no path or link in them is ever made pressable (a sign-in notice names a key
 *             file: no press may open it, a slip while a screen is shared is the mistake it guards)
 *   onScreen  true ⇒ what it tells of stands on a terminal's own screen, or in the window of the third mode (row B-1c52): no record of its conversation filed it, so a press opens the terminal and lands
 *             at no record; it is VibeSpace's own reminder, none of the questions that conversation's agent asked; and one that was hidden does not come back (onScreen)
 *   loud      true ⇒ it pops up from a muted conversation, Task Group or desktop too, for whoever filed it reads that the user sees it (round 1034; isLoud). A mute is for what ends and for what asks
 *   stamp     the decided stamp's words (STAMPS): 'approve' «approved by you · 09:41» (the default) · 'allow' «allowed by you» /
 *             «always allowed by you» (a held ask's Allow once / Always) · 'store' «stored · 09:41» (a paste request) ·
 *             'grant' «allowed once by you» / «allowed by you for 8 h» (an agent's request for a stored secret — r4)
 *   showsExpiry  the card and the tray row say its end («expires in 7 d» — a wake ask's lifetime, expiryWords)
 *   verbs     a proposal-shaped row's own two words (r6: a held digest's Deliver / Discard) — {approve, reject, title}; absent =
 *             Approve / Deny (Reject) — verbsOf(type)
 *   closer    'hide' = its item is a POINTER (acceptance round 3 — 主开发: «a pointer item hides, never decides»): a door to
 *             where its question lives (the Reach dialog, the Outbox, the conversation), so its ONE closer is ✕ «Hide» —
 *             no ✓ Mark done, no «done» record, no Undo, no ↺ (closersOf); the person's close is a HIDE in the store
 *             (src/user-todos.js: 'dismissed', resolvedBy 'hidden' — «hidden — nothing was decided») and the question it
 *             points at stays open where it lives (an rq- request comes back to the tray at the next boot reconcile, or
 *             when the agent asks again); absent = the generic closers (✓ / ✕ while open, ↺ once resolved)
 *             'producer' = A NOTICE THAT STAYS TRUE (B-627b follow 4, 主开发 r7055 / r7057 — the vault's locked item): ONLY ITS PRODUCER
 *             closes it (its `ends` — the vault's unlock), because a person's ✓ / ✕ / ↺ would set aside a notice that is still true:
 *             closersOf draws none on any surface, and the store refuses a person's close of it by name (`producer_row` — the ✓ / ✕
 *             an older page still draws, a script), «Mark all seen» and a typed reply pass it by (src/user-todos.js producerRefusal)
 *   door      {opens, verb, title} = the DOOR its item draws as a button with words on its line (lane ui-needs-a-button pick 6 —
 *             a pointer whose question lives in a window of its own: the Outbox): `opens` names the client's opener
 *             (src/lib/user-todos-actions.js ROW_DOORS), `verb` the button's words, `title` its hover; the tray row and the For-you
 *             window draw it and the jump opens it off this row (doorOf) — never a branch per type; absent = no such button
 *             `quiet: true` (.468): where the row's own buttons ANSWER the item, its door is no button beside them (doorOf says none): the row's trailing door and its name go there (wayOf)
 *   buttons   the row's OWN buttons ([{answer, label, title, door}], buttonsOf). `armed: true` (.468): the press decides something, so it counts only on a button that has stood still where it was read
 *             (press-arm.js): the For-you window goes on to the next item, whose same two buttons stand in the same place, and a double click answered the next account's question unread
 *   wraps     true (.468) ⇒ its words stand whole on every surface that draws its answers beside them, never cut to two lines: an answer beside half a question
 *   hideSays  (.468) what its one closer «Hide» says, where the thing it points at does not stand in a conversation (hideSaysOf)
 *   hidSays   (.468) …and what is said once it is hidden, where it does NOT come back by itself (hidWordsOf; {name}: `row` of its words): «it comes back while it is still open» was said of a question that never did
 *   asked     (.468) `true`: a question of the person's, whose item would not come back once hidden: «Mark all seen» passes it by and says so (isAsked), its own Hide alone hides it
 *   opens     the page's DIALOG the item opens for its subject (OPENS — 'host-key-dialog': that machine's Host key…; opensOf):
 *             the jump's ONE declared-dialog door reads it (lane lg-remote-hardening, 主开发's verdict of 2026-11-18)
 *   page      the ONE-CARD PAGE's card for this type, NAMED (public/card.html, row B-3dc8 — 主开发 r6400 item 11; r6663 THE LAW: an item
 *             is drawn by the card of its own kind, never by a shared mark): 'vault' the vault's paste card (U3), 'request' the request
 *             card (U2) — one of PAGE_CARDS; absent = the page draws the item's words and the door «open it in VibeSpace». The census
 *             holds every named card to its branch in the page (`cur.page === '<card>'`) and every branch there to a card
 * Every older table is DERIVED here (ACTION_IDENTITY · WAIT_ACTIONS · CARD_ACTION_TYPES · ANSWER_ACTION_TYPES);
 * scripts/test-foryou-actions-census.mjs fails on a type a producer files with no row, a row nobody files, a `handled` row
 * with no branch, a `card: 'row'` row the row does not draw, a `chat` row the card does not draw.
 *
 * …and WHAT A CONVERSATION ASKS OF YOU, IN THAT CONVERSATION (the brief's row 1 — the owner 2026-10-26: «这个界面里是不是
 * 应该有个地方能让我看到需要approve？» — a channel watch's approval sat only in the tray). The law (S1's helper card,
 * generalized): ANSWERABLE WHERE IT APPEARS. Every open For-you item a conversation PRODUCED (its sessionKey) or that
 * ADDRESSES it (`about`) is ALSO a card in its chat, drawn by the ONE row renderer with the tray's own verbs:
 *   needOf(item)                 → {kind, card, owner, cli} — its row (by action type, else BY_ORIGIN); null = no need
 *   needsOf(items, keys)         → the OPEN needs of the conversation known by `keys`, oldest first: [{item, kind}]
 *   recordsOf(items, keys)       → its RESOLVED ones (the quiet one-line records), oldest first
 *   placementOf(item, transcript)→ {at: <record id> | null, how: 'named' | 'tool' | 'turn' | 'end' | 'none'}
 *   flowPlan(open, transcript, o)→ {at, waiting, loose} — which open card stands where: at its record when that is on
 *                                  screen, NOWHERE else (lane needs-card-tail r10: the flow is history) — every one waits
 *                                  in the window's attention dock (dockOf)
 *   filingIndex(item, readPage, o) → the index of the record that filed it ABOVE a loaded window (the landing's read upward)
 *   filingLine(item, readLines, o) → …and above the LIST: the file's line of that record (a conversation longer than its loaded part)
 *   turnSpan(item, turns)        → {from, next}: between which lines of the file it lies, by the file's turns
 *   dockWords(needs, t)          → {text, title, n} | null — «waiting for you · an approval» / «· 3 approvals» / «· 3»
 *   dockOf(waiting, t)           → {n, newest, words} | null — THE ATTENTION DOCK's model (lane needs-card-tail r10)
 *   newestFirst(a, b)            → the later filing first, a same-ms tie by the item's id (the dock's newest, the announce's
 *                                  stack — lane needs-card-tail r11); WHICH arrival announces is the attention model's toastWorthy
 *   announceWords(item, o)       → {who, what, left, expired, clock} — its card's words and its clock
 *   arrivalWords(item, o)        → what the arrival toast and the announce card say of a RUN ask (its card's headline + where
 *                                  it sends) | null — the record's own words (B-99f7)
 *   settledWords(item, t)        → «approved» / «denied» / «saved to the vault» / «done» … (the quiet line's verb)
 *   surfaceOf(type | item)       → {at: 'card' | 'window' | 'owner' | 'notice', kind, on} — where it IS shown and answered
 *   filedLine(type | item, id, tray) → THE one line an agent can quote after a filing (the hub's words; a CLI prints it),
 *                                  worded from surfaceOf — never «the card in this conversation» for an item with none
 *   SURFACES                     → every surface that shows a conversation its own items, and whether it reads `about`
 *   decidedStamp(item, {t, now}) → «approved by you · 09:41» / «denied by you · 09:41» for a `decide: 'person'` row's
 *                                  decision THE PERSON VERDICT MARKED (resolvedFact.decidedBy 'person' — the decide route's;
 *                                  null otherwise: an older record keeps «approved») — THE stamp the chat card AND the tray say
 *   isDecisionRow(item) · offersClosers(item) · DECISION_ENDS → a decision row has two verbs and no generic closer
 *   closersOf(item, resolved)    → the closer verbs a surface draws: ['done', 'dismiss'] / ['reopen'] (any item) ·
 *                                  ['hide'] / [] (a POINTER — isPointer, `closer: 'hide'`) · [] (a decision row) — isHidden(item) ·
 *                                  [] (a notice only its producer closes — isProducerClosed, `closer: 'producer'`)
 *   doorOf(item | type)          → the `door` its row declares ({opens, verb, title}) — null = none (an item with no action)
 *   expiryWords(item, {t, now})  → «expires in 7 d» for an OPEN decision row (a wake ask's lifetime) — null otherwise
 *   decisionCard(item, {role})   → {state, buttons, stamp, waiting} — the PURE card model: filed / approved / denied /
 *                                  expired / waiting-owner (a viewer who may not decide: the words, no buttons)
 *   VIEWERS · canDecide(role)    → WHO may decide: an IDENTITY fact (the owner's cookie), never a view's — one row per role
 * `transcript` = the chat's loaded records as lean rows {id, ts, role, tool, cmd, out} (chat-needs-card.js maps them).
 */

/** `i18nKey` = the extractor's marker for a declared human-visible string. */
const i18nKey = (s) => s;
/** The KINDS a card names (the chip's words, the agent's line). */
const KINDS = Object.freeze(['approval', 'question', 'secret', 'browser', 'check']);

/** THE REGISTRY — one row per action type (the header names the fields). */
const C = (bin, verb, line) => Object.freeze({ bin, verb, line });
const ROWS = Object.freeze([
  // ── an agent's held tool call / its own asks ──
  { type: 'main-ask', identity: 'requestId', producer: 'src/server/main-asks.js', builtIn: 'src/main-ask.js', waits: true, answer: 'card', card: 'none', handled: true, chat: false, owner: 'the conversation\'s own permission / question card (lane parked-ask-inbox) — src/lib/chat-renderers.js', on: 'the permission card in this conversation', scope: 'conversation', closer: 'hide' },
  { type: 'helper-ask', identity: null, producer: 'src/server/helper-asks.js', builtIn: 'src/helper-ask.js', waits: true, answer: 'card', card: 'none', handled: true, chat: false, owner: 'the helper\'s permission card on its Agent card (lane S1) — src/lib/chat-renderers.js', on: 'the helper\'s permission card in this conversation', scope: 'conversation', closer: 'hide' },
  { type: 'browser-grant', identity: 'profileId', producer: 'src/agent-routes/status.js', builtIn: 'src/ask-grant.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-ask', '--grant browser:<profile>', 'filed'), scope: 'conversation',
    lasts: Object.freeze({ answer: 'grant', words: (a) => ({ key: i18nKey('Allow {label}'), params: { label: String(a.label || a.profileId || '') } }) }) },
  // lane setting-doors pick 2: an ask that PROPOSES one change of one row — the owner's one press writes it (src/server/setting-holds.js)
  { type: 'setting-change', identity: 'key', producer: 'src/agent-routes/status.js', builtIn: 'src/ask-setting.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-ask', '--propose <row>=<value> [--until …]', 'filed'), scope: 'conversation' },
  // ── machines ──
  // lane queued-is-not-woke laws 2 + 3, SHAPE C (主开发 2026-11-13 13:35Z / 13:42Z): ONE item per conversation and TURN — filed
  // when a group message has not been handed to a conversation in a RUNNING turn for FOUR HOURS (read from the hub's own record
  // at that moment; nothing kept). It says how many (no count at the read's bound: «since at least»), since when, the turn's
  // opening where a record states it, a «waiting for you» card open. Its ONLY door opens the conversation. Its two ends: the
  // turn ended, or they were handed.
  // BAND 2 «Someone is waiting»: its senders are waiting (its arrival toasts once; a redraw keeps its id).
  { type: 'messages-waiting', identity: 'sessionId', producer: 'src/server/wait-watch.js', waits: true, answer: 'buttons', card: 'row', handled: true, chat: false, on: 'the running turn in this conversation', owner: 'src/lib/chat-view.js — the conversation itself: the item only opens it (no window line, no Stop from the hub)', kind: 'check', scope: 'conversation',
    // THE ROW'S OWN BUTTONS (buttonsOf — drawn and run by every surface from these fields): `door` 'jump' = the item's conversation
    buttons: Object.freeze([
      Object.freeze({ answer: 'open', label: i18nKey('Open the conversation'), title: i18nKey('Open the conversation'), door: 'jump' }),
    ]),
    // THE ITEM'S ENDS, SAID: each end its producer writes, a sentence in the owner's language (never a raw code)
    endWords: Object.freeze({ handed: i18nKey('they were handed to it'), 'turn-ended': i18nKey('the turn ended') }) },
  // row B-8c64: WHAT ITS SENDER CALLS URGENT AND ITS CONVERSATION HAS NOT HEARD — one item a sender and a conversation, renewed in place, closed by itself once it was heard. BAND 2: its arrival is seen on every open page
  { type: 'urgent-unheard', identity: 'cid', producer: 'src/server/urgent-watch.js', waits: true, answer: 'buttons', card: 'row', handled: true, chat: false, on: 'the notices that wait in this conversation', owner: 'src/lib/stash-strip.js — the conversation itself: the item only opens it', kind: 'check', scope: 'conversation', loud: true,
    buttons: Object.freeze([
      Object.freeze({ answer: 'open', label: i18nKey('Open the conversation'), title: i18nKey('Open the conversation'), door: 'jump' }),
    ]),
    endWords: Object.freeze({ heard: i18nKey('it was heard'), over: i18nKey('nobody waits for it any more'), taken: i18nKey('its program has it, for after the turn that runs there'), 'taken-away': i18nKey('it is no longer urgent from there') }) },
  // piece 3 of spending: WHO WAS PUT OFF IN A TEAM — one item a team, renewed in place, closed by itself once nobody is; it asks for nothing. ITS PRESSES ARE MADE OF ITS MEMBERS (`each`): each of them goes on all the same by one
  { type: 'team-hold', identity: 'team', producer: 'src/server/hold-card.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: false, on: 'the team that is led in this conversation', owner: 'src/lib/team-window.js — the page of the team that they are in: the item is about its members, not about its lead', kind: 'check', scope: 'conversation',
    each: Object.freeze({ of: 'm', answer: 'go', label: i18nKey('{name} goes on all the same'), title: i18nKey('Its hold ends now, and what waited for it goes in'), door: 'team-go' }),
    endWords: Object.freeze({ over: i18nKey('nobody is put off there any more') }) },
  // the money for an account billed by use is used up, or its time is over: one item a right, and who was stopped by it. IT WAITS FOR THE PERSON: until one of the three is pressed nothing there goes on by itself. «More» opens the box in which it was given, with nothing chosen beforehand
  { type: 'team-pay-over', identity: 'pay', producer: 'src/server/pay-card.js', waits: true, answer: 'buttons', card: 'row', handled: true, chat: false, on: 'the team that is led in this conversation', owner: 'src/lib/team-window.js — the page of the team: the item is about its money, not about its lead', kind: 'check', scope: 'conversation',
    buttons: Object.freeze([
      Object.freeze({ answer: 'more', label: i18nKey('Give more…'), title: i18nKey('Say how much, and until when'), door: 'team-pay' }),
      Object.freeze({ answer: 'enough', label: i18nKey('That is all'), title: i18nKey('It is taken back, and nothing goes on there by itself'), door: 'team-pay' }),
      Object.freeze({ answer: 'spent', label: i18nKey('Where it went'), title: i18nKey('Who of the team used it, and for what'), door: 'team-pay' }),
    ]),
    endWords: Object.freeze({ given: i18nKey('more was given'), goes: i18nKey('nothing stands in its way any more'), over: i18nKey('it was taken back') }) },
  { type: 'exit-run-ask', identity: 'askId', producer: 'src/exit-proxy.js', waits: true, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-exit', 'run / push / pull', 'wait'), scope: 'conversation' },
  { type: 'hub-act-ask', identity: 'askId', producer: 'src/server/hub-act-ask.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', scope: 'about', decide: 'person', ends: ['allowed', 'always', 'denied', 'expired', 'ask-expired', 'ask-over'], stamp: 'allow' },   // r3: `about` = the asking conversation (an agent's act) — its chat draws the card
  { type: 'sign-in-ask', identity: 'askId', producer: 'src/server/sign-in-notice.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', scope: 'conversation', localizeDetail: true, decide: 'person', ends: ['allowed', 'always', 'denied', 'expired', 'restarted'], stamp: 'allow', answers: '/api/sign-in-notices/asks/',
    plainWords: true,   // r7117 (1): its file word is never a link (no press opens a key file)
    endWords: Object.freeze({ always: i18nKey('allowed for this conversation'), restarted: i18nKey('VibeSpace restarted before you answered — the agent is asked again at its next try') }) },   // B-1bdf unit 1 (lane bl-windows, 主开发 r6856): a conversation's tool call named one of its user's SSH keys — the PreToolUse hook held the step; Allow once lets its NEXT try through, Always is a grants row (door sign-in-place), Deny refuses with no new card for the hour
  // row B-5418: what a TEAM asks for, once: a folder that is not its lead's, or the settings a folder brings along. Allow is remembered in the team's record; the asker is told at its next turn
  { type: 'team-ask', identity: 'askId', producer: 'src/server/team-asks.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', scope: 'conversation', decide: 'person', ends: ['allowed', 'denied', 'ask-over'], stamp: 'allow', answers: '/api/teams/asks/', picks: Object.freeze(['allow', 'deny']), whole: Object.freeze(['folder']) },
  // lane ledger-dedup-law F3 / r9: a background subject's ONE standing item — a NOTICE: no answer drawn (`answer: 'reply'`,
  // `card: 'none'` — ✓ ✕ and its door to the machines, in Remote), no `decide`; its 60 s cards stay hub-act-ask
  { type: 'hub-act-standing', identity: 'askId', producer: 'src/server/hub-act-ask.js', waits: false, answer: 'reply', card: 'none', handled: false, chat: true, kind: 'check', scope: 'group' },
  // lane lg-remote-hardening (B-7f0b, q-042 D6): a machine whose ssh host key changed — ONE urgent notice per machine and key
  // shown; its door is DECLARED (`opens`): the item opens THAT machine's Host key… dialog (主开发's verdict of 2026-11-18 —
  // the key control is that machine's own row in Remote)
  // identity `hostId` (主开发's ruling of 2026-11-18): two machines' items with the same words never merge (a rename never strands
  // one: a pin, an unpin or a removal finds it by the record's id).
  // Unit 3 (D3) files its DEVICE-kind item under the same type (action.kind 'device'): it opens the same dialog, which holds
  // the machine's device-key section (Forget the device key) — one door for the machine's keys
  { type: 'host-key', identity: 'hostId', producer: 'src/server/host-key-watch.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'group', opens: 'host-key-dialog' },
  // device-update unit 3 — THE OWNER's FORM A (2026-12-21, 主开发 r14914): a machine whose agent update failed three times — its ONE item
  // (identity `hostId`: the machines list's id, the press door's), re-worded in place by src/server/device-upgrade-watch.js and gone by
  // itself once the machine stands at the version. Its ONE button presses one try now (the cookie door POST /api/hosts/:id/agent-update);
  // a refusal is said on the item's own line in its sentence (AGENT_UPDATE_PRESS_WORDS), never a toast
  { type: 'agent-update-failed', identity: 'hostId', producer: 'src/server/device-upgrade-watch.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'check', scope: 'group',
    buttons: Object.freeze([
      Object.freeze({ answer: 'retry', label: i18nKey('Try once more'), title: i18nKey('Try this machine\'s agent update once now'), door: 'agent-update' }),
    ]) },
  // ── vault ──
  { type: 'automation-ask', identity: 'askId', producer: 'src/server/automation-engine.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-api', 'an automation key\'s first use', 'own'), scope: 'conversation', lasts: Object.freeze({ answer: 'always', byLead: true, words: Object.freeze({ key: i18nKey('Always') }) }) },
  { type: 'vault-run-ask', identity: 'askId', lasts: Object.freeze({ answer: 'always', has: (a) => a.always !== false && !a.late, words: (a) => (a.command ? null : { key: i18nKey('Always (these hosts)') }) }), producer: 'src/server/vault-run-door.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-vault', 'run', 'wait'), scope: 'conversation', localizeDetail: true, decide: 'person', ends: ['allowed', 'always', 'denied', 'expired', 'ask-expired', 'ask-over', 'ask-changed', 'vault_locked', 'conversation-gone'], stamp: 'allow' },   // r7c (the owner's ruling «A»): past its 60 s the command is refused and the card stays answerable — an Allow then lets the agent's next run of that command through once (r8: the door marks it `action.late`; the client never infers it from its own clock)   // int361: + vault-agent-own r25's late-card end (conversation-gone) and vault-use-grants r7's localizeDetail (its plain detail lines through t())
  { type: 'vault-grant-ask', identity: 'askId', lasts: Object.freeze({ answer: 'standing', has: (a) => a.standing === true || a.standing === 'true' }), producer: 'src/server/vault-run-door.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-vault', 'request <vault://…>', 'filed'), scope: 'conversation', decide: 'person', ends: ['granted', 'denied', 'vault_locked', 'ask-changed', 'ask-over'], stamp: 'grant' },   // r4: Allow once / For 8 hours / Deny are its three verbs (+ a lock, a changed card, an ask that is over); r6: a grant is `granted` (every reader knows it) + `resolvedFact.grantedFor` — its life: grantLifeOf
  { type: 'secret-request', identity: 'requestId', lasts: Object.freeze({ answer: 'store', has: (a) => a.kind === 'login' && !a.update }), page: 'vault', producer: 'src/server/vault-paste-door.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'secret', cli: C('vibespace-vault', 'request "<what>"', 'filed'), scope: 'conversation', decide: 'person', ends: ['stored', 'denied', 'vault_locked', 'ask-over', 'expired'], stamp: 'store' },
  // lane vault-entry-description: an agent's proposal of an entry's new name / description — 允许 / 拒绝 (it waits for the owner; a lock withdraws it)
  { type: 'vault-words-ask', identity: 'askId', producer: 'src/server/vault-paste-door.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-vault', 'describe <vault://…>', 'filed'), scope: 'conversation', decide: 'person', ends: ['allowed', 'denied', 'vault_locked', 'ask-over'], stamp: 'allow' },
  // lane vault-job-approval (design-vault-service-secret L1b): a Background job's use of stored secrets — ONE card per JOB naming its entries (stage L3's F1),
  // no expiry; 允许 (the second password) / 拒绝 are its two verbs; ask-over = the job was removed, stopped or refused meanwhile
  { type: 'vault-job-ask', identity: 'askId', producer: 'src/server/vault-job-door.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-job', 'run … --vault NAME=vault://…', 'own'), scope: 'conversation', decide: 'person', ends: ['allowed', 'denied', 'ask-over', 'vault_locked'], stamp: 'allow' },   // + vault_locked (主开发 r1665): a lock withdraws the card, its job waits and asks again at the unlock
  // B-627b follow 4 (主开发 r7055 / r7057): the locked item is answered WHERE IT APPEARS — its door «Unlock…» (the strip's own door, the
  // vault door event) on every surface that draws it — and only the unlock closes it (`closer: 'producer'`, its end the vault's own)
  { type: 'vault-unlock', identity: null, producer: 'src/server/vault-hooks.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'group', closer: 'producer', ends: Object.freeze(['vault']), door: Object.freeze({ opens: 'vault', verb: i18nKey('Unlock…') }) },
  // the audit's two drifts (2026-10-26): a failed use was in no table; a rotate suggestion merged by its text — now by its entry
  { type: 'vault-use-failed', identity: null, producer: 'src/server/vault-hooks.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'group', merge: 'by its text on purpose — the dedupe text is the head (who used which key for which verb) + its cause (lane vault-key-row-compact)' },
  { type: 'vault-rotate', identity: 'entry', producer: 'src/server/vault-hooks.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'group' },
  // the vault run door's notices (lane vault-use-grants r3/r4): the marked run store failed its mark (fail closed), a grants.json
  // member no longer verified (forged / widened / replayed), the policy judge approved a run (its door is the entry's row + Revoke)
  { type: 'vault-store-refused', identity: null, producer: 'src/server/vault-run-door.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'group' },
  { type: 'vault-grant-stale', identity: null, producer: 'src/server/vault-run-door.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'group' },
  { type: 'vault-policy-approved', identity: null, producer: 'src/server/vault-run-door.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'conversation' },
  // B-ef1b: the retired job-secrets notice (src/server/migrations.js — 2026-10-job-secrets-retired, re-filed by
  // 2026-11-job-secrets-buttons): its two buttons ARE the step it used to ask for in words — «Move into the vault» seals each value
  // as a vault entry and then deletes the file, «Delete the file» deletes it as it is (src/server/job-secrets-door.js answers both,
  // a person's door; src/lib/vault-paste-box.js answerJobSecrets asks the unlock / the confirm first)
  { type: 'job-secrets-retired', identity: null, producer: 'src/server/migrations.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'check', scope: 'group',
    buttons: Object.freeze([
      Object.freeze({ answer: 'move', label: i18nKey('Move into the vault'), title: i18nKey('Seal each value as a vault entry, then delete the file'), door: 'job-secrets' }),
      Object.freeze({ answer: 'delete', label: i18nKey('Delete the file'), title: i18nKey('Delete the file and the values in it'), door: 'job-secrets' }),
    ]) },
  // row B-44c1 (lane bl-accounts, 主开发 r18553): a plugin has a new version — one item a plugin, said once a version. «See what changed…» opens the
  // Update dialog (the item stays until the plugin is updated), «Skip this version» ends it; its producer ends it too, once there is nothing new
  { type: 'plugin-news', identity: 'pluginId', producer: 'src/server/plugin-for-you.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'check', scope: 'group',
    buttons: Object.freeze([
      Object.freeze({ answer: 'see', label: i18nKey('See what changed…'), title: i18nKey('What changed, and what the new version asks for: you decide there'), door: 'new-version' }),
      Object.freeze({ answer: 'skip', label: i18nKey('Skip this version'), title: i18nKey('Say nothing more of this version; a higher one is said again'), door: 'new-version' }),
    ]) },
  // ── the account pool ──
  { type: 'pool-cross-provider', identity: 'askId', producer: 'src/server/usage-pool-engine.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', scope: 'conversation' },
  // B-4373 step 2 (主开发 r13915): a MEMBER-BOUND pool's conversation met its limit — «Move it to …?», asked each time by default: Allow once
  // (the person's own move: the mover's live road, the pressing page starts it there, nothing sent), Always for this pool, Deny (until the limit lifts)
  { type: 'pool-bound-move', identity: 'askId', producer: 'src/server/usage-pool-engine.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', scope: 'conversation', answers: '/api/accounts/pool-bound/asks/', startsHere: true },   // B-4373 step 2 (r13915): the bound pool's at-limit card — its DECLARED answer door (a person's only), read off this row
  // B-ca30 unit 2 (主开发 r9427 fork (a), r9429): a TERMINAL conversation that keeps billing paid overage — its notice carries ONE press,
  // «Move now…», a person press only: the confirm says first (the hub plan), the hub judges it again, the PRESSING page restarts it in its
  // own terminal window. A terminal window has no chat card: the For-you row and window draw it. The person ✕ stays final for the episode
  { type: 'pool-terminal-move', identity: null, producer: 'src/server/usage-pool-engine.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: false, owner: 'src/lib/user-todos-row.js — the For-you row and window draw its press (a terminal window has no chat card)', on: 'the row of its For-you item (a terminal window draws no card) in this conversation', kind: 'check', scope: 'conversation',
    buttons: Object.freeze([
      Object.freeze({ answer: 'move', label: i18nKey('Move now…'), title: i18nKey('Move this conversation now: you see where it goes first'), door: 'terminal-move' }),
    ]) },
  { type: 'reset-credit', identity: null, producer: 'src/server/usage-pool-engine.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: false, owner: 'the limit wall card\'s «Use a reset credit» (design-reset-credits) — src/lib/chat-renderers.js', on: 'the limit card in this conversation', scope: 'conversation' },
  // ── apps ──
  // lane login-request-card (majordomo piece 3b — the owner's addition, 2026-11-16): an agent that may NOT end a conversation PROPOSES
  // the end — ONE card per proposer (refreshed by its next proposal, userTodos.add's itemKey), a row per conversation; the person's
  // press is the person's own Terminate, each row judged again at the press; the answer reaches the proposer at its next turn, free.
  // Its SECOND kind (action.kind 'wake' — 主开发 05:13Z, the owner's widened wake grant): jobs or schedules that may wake their
  // conversation after an end on purpose — the ticks written through piece 7's person door; «Keep all as they are» writes nothing
  // …A DECISION (the cure's law 6): only its own presses end it — no ✓ Mark done that closes it untold, no ↺ Reopen that makes an answered
  // card pressable again; its two ends: the person's answer, or every conversation on it ended (the stopped record's fact)
  { type: 'end-proposal', identity: 'proposer', producer: 'src/server/end-proposals.js', builtIn: 'src/end-proposal.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-api', 'conversations propose <target>[,<target>…] --why "…"', 'own'), scope: 'conversation', decide: 'person', ends: ['answered', 'all-ended'],
    endWords: Object.freeze({ answered: i18nKey('answered by you'), 'all-ended': i18nKey('every conversation on it ended') }) },
  { type: 'app-install', identity: 'id', producer: 'src/server/apps-engine.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-app', 'install / remove', 'own'), scope: 'conversation' },
  // ── the agent browser ──
  { type: 'browser-proposal', identity: 'id', producer: 'src/server/browser-propose.js', builtIn: 'src/browser-switch.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: false, owner: 'the proposal card the chat draws where it was proposed (lane browser-propose) — src/lib/browser-proposal-card.js', on: 'the proposal card in this conversation', scope: 'conversation' },
  { type: 'browser-takeover', identity: 'requestId', producer: 'src/server/browser-handback.js', builtIn: 'src/browser-takeover-request.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: true, kind: 'browser', cli: C('vibespace-browser', 'ask-human', 'own'), scope: 'conversation' },
  { type: 'browser-floor-check', identity: null, producer: 'src/server/browser-keeper.js', waits: false, answer: 'reply', card: 'inbox-window', handled: true, chat: true, kind: 'check', scope: 'group', checkAgain: i18nKey('Ask for the browser version once more now — this notice goes away by itself once it reads') },
  // lane cli-self-measure (ruling R6): the held Claude Code's Check again — the owner fixed something (installed strace, removed a
  // managed-settings file) and the hub's own check runs once more NOW, whatever its pacing (cookie route, attended)
  { type: 'cli-check-again', identity: null, producer: 'src/server/cli-unmeasured-notice.js', builtIn: 'src/cli-caps.js', waits: false, answer: 'reply', card: 'inbox-window', handled: true, chat: true, kind: 'check', scope: 'group', checkAgain: i18nKey('Check this Claude Code version on this machine once more now — this item goes away by itself when it passes'),
    // the door the model posts ({ok, state}) and what it says after: the row declares it (the model never branches on this type)
    checkRoute: '/api/accounts/cli-check-again', checkOffSetting: 'accounts.cliSelfMeasure', checkSaid: { done: i18nKey('Claude Code is checked — those accounts are back in the pool'), started: i18nKey('Checking Claude Code on this machine again — about five minutes'), already: i18nKey('Already checking — about {n} min left'), queued: i18nKey('Checking Claude Code on this machine starts as soon as its file-copy check ends'), off: i18nKey('Checking a new Claude Code is turned off — those accounts wait until you update VibeSpace'), none: i18nKey('Nothing to check on this machine right now'), failed: i18nKey('Could not start the check') } },
  // B-5ce7: a PARKED mount's Reconnect (its listing hung while the provider answered — nothing automatic reconnects it): one
  // item per mount (merged by mountId), its door declared here — the For-you window's Reconnect posts the route with the
  // item's mountId filled in ({mountId}); the item resolves itself once the park ends
  { type: 'mount-reconnect', identity: 'mountId', producer: 'src/server/mount-for-you.js', waits: false, answer: 'reply', card: 'inbox-window', handled: true, chat: true, kind: 'check', scope: 'group', checkAgain: i18nKey('Reconnect this storage now — this item goes away by itself once it is connected'), checkLabel: i18nKey('Reconnect'),
    checkRoute: '/api/mounts/{mountId}/reconnect', checkSaid: { done: i18nKey('Reconnected — the storage answers again'), started: i18nKey('Connected — the storage is still being checked; it is parked again if its listing keeps hanging'), none: i18nKey('Could not reconnect the storage'), failed: i18nKey('Could not reconnect the storage') } },
  // B-e3fe follow-up (主开发 04:02Z): an UNREADABLE data/msg-queued.json — ONE item while it cannot be read (the waiting messages live in
  // memory only); its door declared here — the For-you window's «Set it aside» posts the route (the file renamed aside off the loop,
  // nothing deleted; a person's press: the owner's page only); the item resolves itself when the file reads, is gone or is set aside
  // B-f276 1b (主开发 r809): a channels file HELD as damaged (its bytes are not the store) — its ONE door, a person's own choice: set the
  // bytes aside under a dated name (nothing deleted) and start it empty; never a bearer's (the route refuses an agent token)
  { type: 'channel-store-damaged', identity: 'file', producer: 'src/server/channels-engine.js', waits: false, answer: 'reply', card: 'inbox-window', handled: true, chat: true, kind: 'check', scope: 'group', checkAgain: i18nKey("Set the damaged file aside and start it empty — nothing is deleted, its bytes are kept under a dated name"), checkLabel: i18nKey("Start it empty"),
    checkRoute: '/api/channels/stores/{file}/empty', checkSaid: { done: i18nKey("Started empty — the damaged bytes are kept under a dated name"), none: i18nKey("The file is not damaged now — nothing to set aside"), failed: i18nKey("Could not start the file empty") } },
  // r3136 / r3200 (主开发: a way out of a hold that never ends): an account's USAGE READING FILE that cannot be read — ONE item an
  // account (merged by it), its door declared here: the For-you window's «Set it aside» posts the route with the item's account
  // filled in ({account}: the file read once more, renamed beside itself — nothing deleted — and started again, every fact unknown
  // until a reading states it; a person's press: the owner's page only); the item resolves itself when the file reads or is set aside
  { type: 'usage-reading-unread', identity: 'account', producer: 'src/server/usage-reading-for-you.js', waits: false, answer: 'reply', card: 'inbox-window', handled: true, chat: true, kind: 'check', scope: 'group', checkAgain: i18nKey('Rename the unreadable usage file aside now — nothing is deleted, and it starts again with every fact unknown until its next reading'), checkLabel: i18nKey('Set it aside'),
    checkRoute: '/api/usage-reading/{account}/set-aside', checkSaid: { done: i18nKey('Set aside — the usage file starts again; the account counts as unknown until its next reading'), none: i18nKey('The usage file reads again — nothing to set aside'), failed: i18nKey('Could not set the usage file aside') } },
  // B-574d U2b (主开发 r18702): AN ACCOUNT NOBODY HAS PROVEN SINCE A SUDDEN END OF THE HUB — one item an account a turn nobody typed waits for (src/server/readings-mark.js);
  // its one press lets that account's whole line go on, by the person's word (the owner's page only); the item closes itself when the account's program has said the word
  { type: 'readings-unproven', identity: 'account', producer: 'src/server/readings-mark.js', waits: false, answer: 'reply', card: 'inbox-window', handled: true, chat: true, kind: 'check', scope: 'group', checkAgain: i18nKey('Let the automatic turns that wait on this account go on now. Whether paid overage is in use on it stays unknown until its program says so'), checkLabel: i18nKey('Let them go on now'),
    checkRoute: '/api/usage-reading/{account}/go-on', checkSaid: { done: i18nKey('They go on now, as on any other account'), none: i18nKey('Nothing waits on this account any more'), failed: i18nKey('Could not let them go on') } },
  // row B-8c64 (the owner, 2026-12-29): ONE CONVERSATION AND ITS JOBS SAID «URGENT» MORE THAN THIRTY TIMES IN AN HOUR — a count to be seen, never one that holds; its one press takes the word away there
  { type: 'urgent-many', identity: 'cid', producer: 'src/server/urgent-watch.js', endWords: Object.freeze({ 'taken-away': i18nKey('it is no longer urgent from there') }), waits: false, answer: 'reply', card: 'inbox-window', handled: true, chat: true, kind: 'check', scope: 'conversation', checkAgain: i18nKey('What this conversation and its jobs call urgent goes on as an ordinary notice from now on. You can give the word back in its Session Properties'), checkLabel: i18nKey('No longer urgent from here'),
    checkRoute: '/api/urgent/{cid}/off', checkSaid: { done: i18nKey('Done: what comes from there is an ordinary notice now'), none: i18nKey('Nothing was changed'), failed: i18nKey('Could not take the word away') } },
  { type: 'queued-file-unread', identity: null, producer: 'src/server/queued-file-for-you.js', waits: false, answer: 'reply', card: 'inbox-window', handled: true, chat: true, kind: 'check', scope: 'group', checkAgain: i18nKey('Rename the unreadable file aside now — nothing is deleted, and the record of waiting messages is written again'), checkLabel: i18nKey('Set it aside'),
    checkRoute: '/api/queued-wakes/set-aside', checkSaid: { done: i18nKey('Set aside — the record of waiting messages is written again'), none: i18nKey('The file reads again — nothing to set aside'), failed: i18nKey('Could not set the file aside') } },
  // B-e40d's remainder: a REPLACED preset client — ONE item per preset key naming the Drive / Gmail mounts still on the old client;
  // its door opens the first mount's Re-authorize (the client's ROW_DOORS `storage`); the item follows who is left and resolves itself
  // B-8703 (主开发 r4450): the long-lived token identity check's four items (src/server/oat-identity.js — another account's, unverified,
  // looks like another's, its window moved) carry ONE door: that account's long-lived token dialog, the place every one of them is
  // answered — so their words describe no road and name no account; the payload names the row (`accountId`), never words
  { type: 'connection-sign-in', identity: 'connection', producer: 'src/server/connection-engine.js', endWords: Object.freeze({ 'signed-in': i18nKey('signed in'), gone: i18nKey('the connection was removed') }), waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'group', door: Object.freeze({ opens: 'connection', verb: i18nKey('Sign in…'), title: i18nKey('Open this connection’s sign-in: the approval page, the code, what the tool said, and its stop') }) },   // row B-2565 «Connections» U2 (lane bl-tests-chrome): ONE item a connection, its words the hub's; its live presses live in the sign-in dialog the door opens (a row's own buttons are fixed — the approval page's exists only once its address passed)
  { type: 'oat-token-check', identity: 'accountId', producer: 'src/server/oat-identity.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'group', door: Object.freeze({ opens: 'oat', verb: i18nKey('Long-lived token…'), title: i18nKey('Open this account’s long-lived token') }) },
  // 2.369.468: an account's new sign-in the facts could not prove (src/accounts.js `reloginAsk`): nothing runs on its row until the person says whose it is. ONE item a row, its two buttons the row's own two
  // answers (src/relogin-words.js ANSWERS), closed by its producer once the row asks no more, wherever it was answered. A POINTER to the row's question: beside a yes-or-no question ✓ and ✕ read as its two
  // answers, and ✓ said «marked done» of an account that went on asking; its one closer hides it and says so, and nothing opens it again
  { type: 'relogin-ask', identity: 'accountId', producer: 'src/server/relogin-ask.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'check', scope: 'group',
    closer: 'hide', hideSays: i18nKey('Hide: nothing is answered, and the question stays on the account’s row'), hidSays: i18nKey('Hidden. The question stays on “{name}”, paused until you answer.'), asked: true, wraps: true,
    door: Object.freeze({ opens: 'account', verb: i18nKey('Open the account'), title: i18nKey('Open Manage agents at this account’s row'), quiet: true }),
    buttons: Object.freeze([
      Object.freeze({ answer: 'same', label: i18nKey('Yes, keep this row'), title: i18nKey('The new sign-in goes into this row, which is used again'), door: 'relogin-answer', armed: true }),
      Object.freeze({ answer: 'another', label: i18nKey('No, make a new row'), title: i18nKey('The new sign-in gets a row of its own; this row stays signed out'), door: 'relogin-answer', armed: true }),
    ]),
    endWords: Object.freeze({ answered: i18nKey('answered by you'), over: i18nKey('it is not asked any more') }) },
  { type: 'mount-reauth', identity: null, producer: 'src/server/mount-for-you.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'group', door: Object.freeze({ opens: 'storage', verb: i18nKey('Re-authorize…'), title: i18nKey('Open the first mount\'s Re-authorize — sign in again under the preset\'s new client') }) },
  // row B-456e U1 (主开发 r9826 / r9829 (6)): THE DOUBT — this data folder still exists at its old place with the same mark: did it
  // move here, or is it a copy? Its TWO buttons are the person's word (src/server/browser-keeper.js answerHubDoubt, through the owner's
  // cookie door POST /api/browser/hub-doubt); filed once (its key), it stands across restarts until answered
  { type: 'browser-hub-doubt', identity: null, producer: 'src/server/browser-keeper.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'check', scope: 'group',
    buttons: Object.freeze([
      Object.freeze({ answer: 'move', label: i18nKey('It moved here'), title: i18nKey('The other folder is a leftover of a move: this VibeSpace takes its browsers back'), door: 'hub-mark' }),
      Object.freeze({ answer: 'copy', label: i18nKey('It is a copy'), title: i18nKey('This VibeSpace takes its own mark; those browsers stay the other VibeSpace\'s'), door: 'hub-mark' }),
    ]) },
  { type: 'browser-restart', identity: null, producer: 'src/server/browser-keeper.js', waits: false, answer: 'reply', card: 'inbox-window', handled: true, chat: true, kind: 'check', scope: 'group' },
  // the base's two browser cards (int358: lanes browser-surfaces + browser-login, after this registry's own base — int360 seam (e)):
  // filed under the browser's group key, drawn on the row by proposalAskHtml, answered by their own Approve / Reject; merged by
  // their text, in no wait / card / buttons table — exactly as the base's tables had them
  { type: 'browser-surface', identity: null, producer: 'src/server/browser-dialogs.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: true, kind: 'browser', scope: 'group' },
  { type: 'save-login', identity: null, producer: 'src/server/browser-logins.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: true, kind: 'approval', scope: 'group' },
  // ── channels ──
  { type: 'channel-watch-request', identity: 'id', page: 'request', producer: 'src/server/channels-access.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-channels', 'watch --mode wake', 'filed'), scope: 'about', decide: 'person', ends: ['allowed', 'denied', 'expired', 'agent'], showsExpiry: true },   // lane bl-msg B-ae13: + 'agent' — the asker withdrew it («withdrawn by the agent»)
  { type: 'channel-held-digest', identity: 'id', producer: 'src/server/channels-access.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'approval', scope: 'group', decide: 'person', ends: ['delivered', 'discarded', 'expired'], stamp: 'deliver', showsExpiry: true, verbs: Object.freeze({ approve: i18nKey('Deliver'), reject: i18nKey('Discard'), title: i18nKey('Sends them now, as one block — a billed turn') }) },   // lane wake-approve-card r6: hits a boot found held longer than their window × 24 — Deliver (a billed turn) / Discard, never sent by themselves
  { type: 'open-channel', identity: 'key', page: 'request', producer: 'src/server/channels-outbound.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'approval', scope: 'about', decide: 'person', closer: 'hide' },   // r8831: the Outbox's pointer and a group wake's item (channels-outbound, groups-engine); an access request filed before its own row (below) — a pointer until the boot reconcile draws it again as one
  // 主开发 r8831 (the owner's report «没看到哪里能 approve 这个»; the owner's rule: an ask is answerable where it appears): an agent's ACCESS
  // REQUEST (rq-) is answered ON ITS ITEM — the chat's card, the tray, the For-you window, the phone's one card — with the Reach
  // dialog's own two presses, through THE one decide route (src/routes/channels.js POST reach-requests/:id/:verdict: a person's
  // own page only — any bearer human_only, another site cross_site); the item's line still opens the conversation
  { type: 'channel-access-request', identity: 'id', lasts: Object.freeze({ answer: 'approve', words: Object.freeze({ key: i18nKey('Allow') }) }), page: 'request', producer: 'src/server/channels-access.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: true, kind: 'approval', cli: C('vibespace-channels', 'request', 'filed'), scope: 'about', decide: 'person', ends: ['allowed', 'denied', 'gone'],
    endWords: Object.freeze({ gone: i18nKey('the request is gone — the agent can ask again') }),
    verbs: Object.freeze({ approve: i18nKey('Approve (this session, this conversation)'), reject: i18nKey('Deny'), title: i18nKey('Lets this ONE agent conversation see this ONE conversation — the group defaults stay as they are') }) },
  // lane ui-needs-a-button pick 6: an ACCOUNT's pointer to its COMPOSED messages awaiting approval («New messages awaiting approval
  // on …» — a composed message has no conversation to open): one item per account (its adapterId); its door is THE Outbox
  { type: 'open-outbox', identity: 'adapterId', producer: 'src/server/channels-outbound.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'approval', scope: 'group', door: Object.freeze({ opens: 'outbox', verb: i18nKey('Open the Outbox'), title: i18nKey('Approve, edit or reject each message there') }) },
  { type: 'frontend-pair', identity: 'requestId', producer: 'src/server/frontends-store.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'approval', scope: 'group', closer: 'hide', plainWords: true /* r8944 (1): a frontend's own name and stated origin are never a link toward another site */, door: Object.freeze({ opens: 'frontendCard', verb: i18nKey('Compare the key and decide'), title: i18nKey('Open the hub’s card page for this request: compare its key words with the frontend’s own, then pin it or refuse it there') }) },   // row B-3dc8 P2 U2b: a frontend asks to be paired — a POINTER to its card page (the press lives there alone), retracted by its store
  { type: 'channel-api-proposal', identity: 'id', producer: 'src/server/channel-api-cards.js', builtIn: 'src/channel-api-card.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: false, owner: 'the raw-API card the chat draws where it was proposed (B-2198) — src/lib/channel-api-card-view.js', on: 'the API card in this conversation', scope: 'group' },
  // 主开发 r5809's should (lane bl-proposals): ONE item a CARD OF MANY (two or more waiting calls of one conversation and account) — a
  // POINTER to the card (its only door opens the account's API access, where the card waits; its one closer hides it, nothing decided);
  // the item follows the card (its count re-files it by `itemKey`) and its producer ends it once the card is no card of many
  { type: 'channel-api-card', identity: 'card', producer: 'src/server/channel-api-cards.js', builtIn: 'src/channel-api-group.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: false, owner: 'the card of many the chat draws where its calls were made (r5809) — src/lib/channel-api-card-view.js placeApiGroups', on: 'the API card in this conversation', scope: 'group', closer: 'hide', door: Object.freeze({ opens: 'apiAccess', verb: i18nKey('Open the card'), title: i18nKey('Approve or deny the calls there, together or one by one') }) },
  { type: 'channel-reauth', identity: null, producer: 'src/server/channels-engine.js', waits: false, answer: 'reply', card: 'row', handled: true, chat: true, kind: 'check', scope: 'group' },
  // B-8edd: a sign-in landed and nobody pressed Connect — its ONE button opens the Connect dialog on its type (`door`
  // 'connect': the item's `action.kind`), which shows the landed sign-in; one item per SIGN-IN (a newer landing of the same
  // login is its own item, never the older one reopened)
  { type: 'channel-connect', identity: 'flowId', producer: 'src/server/channels-auth.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'check', scope: 'group',
    buttons: Object.freeze([
      Object.freeze({ answer: 'connect', label: i18nKey('Finish connecting'), title: i18nKey('Open Connect an account with this sign-in'), door: 'connect' }),
    ]) },
  // row B-1c52 unit 2: A CLAUDE TERMINAL THAT WAITS FOR THE PERSON (a permission, an answer), by its program's own record. A parked ask as a chat's is: its door
  // opens the terminal, its one closer stops the reminding, and it ends by itself. What is asked is not known here: the item says the kind alone
  { type: 'terminal-waits', identity: 'sessionId', producer: 'src/server/terminal-says.js', builtIn: 'src/terminal-says.js', waits: true, answer: 'buttons', card: 'row', handled: true, chat: false, owner: 'the terminal itself, where the program asks (src/lib/terminal.js): no chat draws it', on: 'the screen of this terminal', kind: 'check', scope: 'conversation', closer: 'hide', onScreen: true,
    buttons: Object.freeze([Object.freeze({ answer: 'open', label: i18nKey('Open the terminal'), title: i18nKey('Open the terminal and answer there'), door: 'jump' })]),
    endWords: Object.freeze({ 'wait-over': i18nKey('it went on'), ended: i18nKey('its program ended') }) },   // (a word of its own: «went-on» is what is said of a window that goes on with another conversation)
  // …and A CONVERSATION OF THE THIRD MODE, Chat (interactive), whose program calls VibeSpace with what it asks: the item names the question, as a chat's does, in the agent's own words (plain text), and its door leads to that
  // very ask: its card, where VibeSpace can hand the answer on, else the program's own screen (src/lib/interactive-window.js showAsk)
  { type: 'interactive-ask', identity: 'sessionId', producer: 'src/server/terminal-says.js', builtIn: 'src/interactive-ask-item.js', waits: true, answer: 'buttons', card: 'row', handled: true, chat: false, owner: 'the conversation\'s own window (src/lib/interactive-window.js): no chat draws it', on: 'the window of this conversation', kind: 'check', scope: 'conversation', closer: 'hide', onScreen: true, plainWords: true,
    buttons: Object.freeze([Object.freeze({ answer: 'open', label: i18nKey('Open the conversation and answer'), title: i18nKey('Open the conversation at this question'), door: 'jump' })]),
    endWords: Object.freeze({ 'wait-over': i18nKey('it went on'), ended: i18nKey('its program ended') }) },
  // row B-bc56: a VibeSpace from before the codes, without a password (src/server/first-open-notice.js): said once, its two presses; it goes by itself once a browser needs a login here
  { type: 'no-sign-in', identity: null, producer: 'src/server/first-open-notice.js', waits: false, answer: 'buttons', card: 'row', handled: true, chat: true, kind: 'check', scope: 'group',
    buttons: Object.freeze([
      Object.freeze({ answer: 'password', label: i18nKey('Set password…'), title: i18nKey('Every browser then gets in by the password'), door: 'no-sign-in' }),
      Object.freeze({ answer: 'code', label: i18nKey('Ask each browser for a code from now on'), title: i18nKey('A browser that opens VibeSpace for the first time is then asked for a code that this computer shows. This browser stays in.'), door: 'no-sign-in' }),
    ]) },
  // ── an app on the desktop ──
  { type: 'desktop-app-notify', identity: null, producer: 'src/server/desktop-app-keeper.js', waits: false, answer: 'reply', card: 'inbox-window', handled: true, chat: true, kind: 'check', scope: 'group' },
  // B-47aa U1: an agent asked the person to type into a shared app window from the vault — its door opens that window's live
  // view, where the fill panel stands; the fill's end resolves it (src/server/window-fill-engine.js)
  { type: 'window-fill', identity: null, producer: 'src/server/window-fill-engine.js', waits: false, answer: 'reply', card: 'none', handled: true, chat: true, kind: 'check', scope: 'conversation', door: Object.freeze({ opens: 'window', verb: i18nKey('Open the window'), title: i18nKey('Open the window to type into it from the vault, one press a row') }),
    // r6487 (2): THE FILL's ENDS, SAID — the engine resolves the card BY its end (src/window-fill.js HOWS; «cleared» is the person's own clearing)
    endWords: Object.freeze({ done: i18nKey('you pressed Done'), closed: i18nKey('closed by you'), withdrawn: i18nKey('withdrawn by the agent'), 'asker-ended': i18nKey('the conversation that asked ended'), 'window-gone': i18nKey('the window closed') }) },   // (one open fill a window: its card merges by its own words; the generic verbs + its door)
].map((r) => Object.freeze(r)));
const ANSWERS = Object.freeze(['card', 'buttons', 'reply']);
const CARDS = Object.freeze(['row', 'inbox-window', 'none']);
/** lane ui-needs-a-button (主开发 Q4): a PARKED ASK — the conversation waits on its own card (main-ask / helper-ask). It is a pointer
 *  (`closer: 'hide'`): its door opens the conversation, and its one closer says what stays true («Stop reminding (the conversation
 *  stays paused)» — never «Mark done», which decided nothing and left the conversation paused). */
const PARKED_ASK_TYPES = Object.freeze(['main-ask', 'helper-ask', 'terminal-waits', 'interactive-ask']);
const isParkedAsk = (item) => !!(item && item.action && PARKED_ASK_TYPES.includes(item.action.type));
const CLOSERS = Object.freeze(['hide', 'producer']);   // a row's `closer` (absent = the generic ✓ / ✕ / ↺)
const ROW_OF = Object.freeze(Object.fromEntries(ROWS.map((r) => [r.type, r])));
// device-update unit 3 — THE OWNER's FORM A (主开发 r14914 (4)): «Try once more» (the card's «再试一次») refused, said on the item's own line in a sentence of its
// own — every closed code of the press (src/agentd/client.js UPDATE_PRESS_REFUSALS) and of its door (src/server/exit-routes.js), a census
// holds them equal; nothing is interrupted by a refusal
const AGENT_UPDATE_PRESS_WORDS = Object.freeze({
  // round 396 W3: these two promise nothing — on a STOPPED item nothing tries again by itself: the person tries again
  'in-use': i18nKey('In use — try again once the machine is free'),
  'not-connected': i18nKey('The machine is not connected — try again once it connects'),
  'at-version': i18nKey('The machine already runs this version'),
  'in-flight': i18nKey('An update of this machine is already running'),
  'no-bundle': i18nKey('This VibeSpace has no agent update to send'),
  downgrade: i18nKey('The machine already runs a newer agent'),
  'refused-by-signature': i18nKey('The machine refused this update\'s signature — it is not sent again'),
  'unsigned-build': i18nKey('This VibeSpace\'s agent build is not the signed release, so it sends none'),
  'not-allowed': i18nKey('This machine\'s settings do not allow agent updates'),
  'hub-own': i18nKey('This machine\'s agent updates with VibeSpace itself'),
  'hosts-unread': i18nKey('The machines list cannot be read right now — try again in a moment'),
  host_not_found: i18nKey('This machine is no longer in the list'),
  human_only: i18nKey('Only you can press this, on this page'),
  cross_site: i18nKey('Only you can press this, on this page'),
  failed: i18nKey('The update could not be tried'),
});
// lane ui-needs-a-button (the verifier's list for picks 3–6 — STORED WORDS; closure 3 — the census): a For-you item keeps the
// words its hub FILED (the i18n {key, params} it stored) and the page draws them with t(key) at any later time — so a template an
// older hub already filed is still drawn after the update. A key the last release STORED that no producer files any more stays a
// dictionary key with its zh / ja rows (restored verbatim), named here with the release it left in and the producer that filed it
// (job-model FOR_YOU_WORDS_LEGACY's way), so the dictionary census sees every row referenced. Plain strings, never i18nKey().
// THE LAW OF `left` (主开发 r126): it names the LAST release whose tree STORED the sentence (the stored-words reader over that release's
// blobs finds it filed; the release after it files it no more) — never the release in which its producer stopped (that release stores
// none of it). Checked 2026-11-20 by that reader over 2.369.400 / .410 / .411 / .412 / .413: the eight rows below the Task Groups pair
// were stored through 2.369.411 (the hotfix the .412 train sits on), the pair through 2.369.412. The
// list is not kept by hand: test-needs-doors ⑩ reads every producer's stored words in this tree and in the last release (git) — a
// release-stored sentence keeps its rows or is named here.
const STORED_WORDS_LEGACY = Object.freeze({
  // r20189: five refusals of an automation key named a button by its Chinese name inside the English sentence; they name it in the page's own language now,
  // and the sentences of before, on the items a hub up to 2027.1.2 filed, stay drawable
  'vault-label-granted': Object.freeze({ left: '2027.1.2', filedBy: 'src/vault-inventory.js', key: 'The key is not granted to the calling conversation — grant it to that conversation in the Vault window (授权给…), or answer the card next time' }),
  'vault-label-once': Object.freeze({ left: '2027.1.2', filedBy: 'src/vault-inventory.js', key: 'The one use you allowed was spent — answer the next card with 一直, or grant the key in the Vault window' }),
  'vault-label-opened': Object.freeze({ left: '2027.1.2', filedBy: 'src/vault-inventory.js', key: 'The key did not open {target} and its grant reaches only what it opened — widen the reach on the key\'s row in the Vault window (这些岗位的会话 / 整个 VibeSpace)' }),
  'vault-label-groups': Object.freeze({ left: '2027.1.2', filedBy: 'src/vault-inventory.js', key: '{target} is not in the Task Groups the grant reaches — widen the reach on the key\'s row in the Vault window (整个 VibeSpace)' }),
  'vault-label-nameless': Object.freeze({ left: '2027.1.2', filedBy: 'src/vault-inventory.js', key: 'No key is granted to the calling conversation — grant one to it in the Vault window (授权给…), or answer the card next time' }),
  // row B-6631 (Manage agents, made anew): the machines' own doors went to Remote and an account's «Re-login» is «Log in again on …»; the sentences of before,
  // on the items a hub up to 2.369.469 filed, stay drawable (their zh / ja rows say today's places)
  'agents-anew-repair': Object.freeze({ left: '2.369.469', filedBy: 'src/server/dial-health-watch.js', key: 'Re-pairing this machine from its Machines card retires the older installs of this hub for you (an install too old to know this hub is listed with its stop command).' }),
  'agents-anew-token': Object.freeze({ left: '2.369.469', filedBy: 'src/server/login-expiry-watch.js', key: 'This account\'s OAuth login and its long-lived token are two separate facts. Its own sessions start on the token, so they keep running; the usage refresh (⟳) reads the usage panel, which needs the OAuth login (the token is inference-only), and a POOL cannot use the token (a pooled session reads the login file). Re-login from Manage Agents → the account\'s ⋯ menu → Re-login on this machine.' }),
  'agents-anew-login': Object.freeze({ left: '2.369.469', filedBy: 'src/server/login-expiry-watch.js', key: 'A Claude subscription login has its own absolute lifetime — refreshing the access token does NOT extend it. When it runs out the CLI cannot refresh, every turn on this account fails, and VibeSpace can only route around it (pooled sessions) or stop (everything else). Re-login from Manage Agents → the account\'s ⋯ menu → Re-login on this machine.' }),
  // rows B-a2bc / B-206b: a start that left out the model of an account the conversation had run on. 2.369.460 says it of a moved conversation too, in other words;
  // the detail of the items a hub up to 2.369.459 filed stays drawable (B-50cc: until then it stood as a constant of src/stated-picks.js)
  'acct-gone-model': Object.freeze({ left: '2.369.459', filedBy: 'src/ws-create.js', key: '{name}: an account used earlier in this conversation was removed, so it was started without asking for that account’s model, {picked}. To use another one, pick it for this conversation.' }),
  // B-574d (主开发 r16356): a wake that may have gone out took one sentence for both ways to it, a server that stopped and a post nobody answered;
  // the three of before, stored on the items a hub up to 2.369.456 filed, stay drawable
  'wake-may-group': Object.freeze({ left: '2.369.456', filedBy: 'src/server/groups-engine.js', key: '{member} may have been woken in {group}: the server stopped while the wake was on its way' }),
  'wake-may-receipt': Object.freeze({ left: '2.369.456', filedBy: 'src/server/channels-outbound.js', key: '{agent} may have been woken about {title}: the server stopped while the wake was on its way' }),
  'wake-may-cause': Object.freeze({ left: '2.369.456', filedBy: 'src/server/groups-engine.js', key: 'the server stopped while the wake was on its way' }),
  // B-574d (主开发 r16128): the item of the notices that wait for a conversation took new words (one that was sent and got no answer is not sent
  // again by itself); the line stored on the items a hub up to 2.369.454 filed stays drawable, its zh / ja rows kept
  'stash-kept-hands-over': Object.freeze({ left: '2.369.456', filedBy: 'src/server/jobs-wiring.js', key: 'VibeSpace hands them to the agent as soon as the conversation runs again — or open the conversation and send anything: they ride your message. The Background Work panel lists them.' }),
  // device-update unit 3 — THE OWNER's FORM A (主开发 r14914): the machine's «could not update» item took its new words (one item a
  // machine, the last try's cause, its next try, «Try once more»); the old title and its two lines stored on items a hub up to the release this
  // tree was cut from filed stay drawable — their zh / ja rows kept. `left` names that release (THE LAW OF `left`: the last that stored
  // them) — a restack onto a later release names the later one
  'agent-update-stuck-title': Object.freeze({ left: '2.369.453', filedBy: 'src/server/device-upgrade-watch.js', key: '{machine}: its agent could not update ({from} → {to})' }),
  'agent-update-stuck-tried': Object.freeze({ left: '2.369.453', filedBy: 'src/server/device-upgrade-watch.js', key: 'VibeSpace tried 3 times to update the device agent on {machine} from {from} to {to}; it stayed at {from}.' }),
  'agent-update-stuck-step': Object.freeze({ left: '2.369.453', filedBy: 'src/server/device-upgrade-watch.js', key: "The one step: rerun the device's install command (Remote → {machine} → Pairing command). This item resolves itself when the device reports {to}." }),
  // r15169 (b) (lane bl-scratch): the bound pool's at-limit card says both ends of Auto-continue now — the line a hub up to 2.369.456 filed stays
  // drawable (`left` = the last release that stored it: it follows the release this lands after)
  'pool-bound-allow-once': Object.freeze({ left: '2.369.456', filedBy: 'src/server/usage-pool-engine.js', key: 'Allow once moves it to {to} now. It is ready there, and nothing is sent until you type.' }),
  // B-1bdf unit 2a's follow (主开发 r9243 (3), lane card-door-in-chat): the sign-in card's words took a DASH for the colon after the kind
  // (the For-you store's belt masked the file word after «key:» in the stored text); the colon sentences stored on the items a hub up to
  // 2.369.447 filed stay drawable — their zh / ja rows kept; `left` names 2.369.447, the LAST release that stored them (主开发 r9552:
  // 2.369.436 was cut without the dash and still stored them; 主开发 r9996 / r10336 / r10526 / r11034 / r11421 / r11920 / r13748: so were the hotfixes 2.369.437, 2.369.438, 2.369.439, 2.369.440, 2.369.441, 2.369.442, 2.369.443, 2.369.444, 2.369.445, 2.369.446 and 2.369.447, and they stored them too)
  'sign-in-card-read-colon': Object.freeze({ left: '2.369.447', filedBy: 'src/server/sign-in-notice.js', key: '{who} tried to read an SSH key: {file}' }),
  'sign-in-card-name-colon': Object.freeze({ left: '2.369.447', filedBy: 'src/server/sign-in-notice.js', key: '{who} ran a command that names an SSH key: {file}' }),
  // 主开发 r8831 (lane card-door-in-chat): an access request is answered ON its item — the sentence that sent a person to the Reach dialog,
  // stored on the items a hub up to 2.369.431 filed, stays drawable (an OPEN one is drawn again as the row at the boot reconcile)
  'access-request-reach-dialog': Object.freeze({ left: '2.369.431', filedBy: 'src/server/channels-access.js', key: 'Approve or deny from the conversation\'s Reach dialog — this item opens the conversation. Approving grants that ONE session visibility on that ONE conversation; group defaults are untouched.' }),
  // B-627b (主开发 r6629, lane lg-vault-file): the vault's locked item is a head line then ONE LINE A WAITER now — the joined head and its
  // «who — what» rows a hub up to 2.369.426 filed stay drawable
  'vault-blocked-head': Object.freeze({ left: '2.369.428', filedBy: 'src/server/vault-hooks.js', key: 'The vault is locked — waiting on it: {who}. Enter the second password to unlock.' }),
  'vault-blocked-row': Object.freeze({ left: '2.369.428', filedBy: 'src/server/vault-hooks.js', key: '{who} — {what}' }),
  // B-edbe (lane bl-scratch, 主开发 r7240): a parked mount is tried again by itself — its item says the next try now; the words of the
  // parked item a hub up to 2.369.427 filed stay drawable (B-5ce7's: «kept disconnected», «does not reconnect it by itself»)
  'mount-park-text': Object.freeze({ left: '2.369.435', filedBy: 'src/server/mount-for-you.js', key: 'Storage {name} is kept disconnected: its listing hung {n} times in a row while {provider} answered' }),
  'mount-park-text-noprov': Object.freeze({ left: '2.369.435', filedBy: 'src/server/mount-for-you.js', key: 'Storage {name} is kept disconnected: its listing hung {n} times in a row while its provider answered' }),
  'mount-park-detail': Object.freeze({ left: '2.369.435', filedBy: 'src/server/mount-for-you.js', key: 'A reconnect usually hangs it again, so VibeSpace does not reconnect it by itself. Anything written into its folder meanwhile stays on this machine and is moved aside at the next connect. Press Reconnect when it should be tried again.' }),
  // lane lg-vault-file r6891: the vault's DAILY FAILING card is flat words now (a head by actor class, the entry, the door, the last answer
  // each its own line) — the head and the door line a hub up to 2.369.435 filed stay drawable (主开发 r8214: record 3027's rule names the
  // LAST release that stored a sentence — the flat card ships after 2.369.435, so every release up to it stored these)
  'vault-failing-head': Object.freeze({ left: '2.369.435', filedBy: 'src/server/vault-hooks.js', key: '{who} was refused {what} {n} times in a day — the vault handed nothing out. Look at what it is doing.' }),
  'vault-failing-pw-head': Object.freeze({ left: '2.369.435', filedBy: 'src/server/vault-hooks.js', key: '{who} entered a wrong second password {n} times in a day.' }),
  'vault-failing-door': Object.freeze({ left: '2.369.435', filedBy: 'src/server/vault-hooks.js', key: 'Through {door}; the last answer was {code}.' }),
  // B-574d (lane nl-paired, 主开发 r5047): a machine pinning this hub whose key it could not read — the item's detail says what to check and
  // when it is read again now; the detail a hub up to 2.369.422 filed stays drawable (r5422: the last release that stored it — the hotfix
  // 2.369.422 still stores it; the row moved onto the train's first candidate by r5384 named 2.369.421)
  'hub-key-unavailable-detail': Object.freeze({ left: '2.369.422', filedBy: 'src/server/host-key-watch.js', key: "{machine} pins this hub's key, and this hub could not read it to prove it. Its link is refused until it can; its next greeting asks again." }),
  // B-8703 (主开发 r4450): the long-lived token identity check's four items name no account and no road now (their door opens the place) — the
  // titles a hub up to 2.369.419 filed stay drawable
  'oat-identity-mark-other': Object.freeze({ left: '2.369.419', filedBy: 'src/server/oat-identity.js', key: "{account}'s long-lived token belongs to another account (its usage matches {other}) — re-mint it or re-bind it in Manage Agents" }),
  'oat-identity-mark': Object.freeze({ left: '2.369.419', filedBy: 'src/server/oat-identity.js', key: "{account}'s long-lived token belongs to another account — re-mint it or re-bind it in Manage Agents" }),
  'oat-identity-unverified': Object.freeze({ left: '2.369.419', filedBy: 'src/server/oat-identity.js', key: "{account}'s long-lived token is unverified: its usage window can no longer say whose it is — confirm the token is {account}'s, or re-bind it in Manage Agents" }),
  'oat-identity-hint': Object.freeze({ left: '2.369.419', filedBy: 'src/server/oat-identity.js', key: "{account}'s long-lived token looks like {other}'s — confirm it is {account}'s, or re-bind it in Manage Agents" }),
  'oat-identity-moved': Object.freeze({ left: '2.369.419', filedBy: 'src/server/oat-identity.js', key: "{account}'s usage window moved away from the one its long-lived token was confirmed with — confirm the token is still {account}'s, or re-bind it in Manage Agents" }),
  // r3095 (lane bl-loop-b): the setting holds' «could not be read» notice names no path any more (its list by its plain name) — the line a hub up to 2.369.415 filed stays drawable.
  'setting-holds-unread-path': Object.freeze({ left: '2.369.416', filedBy: 'src/server/setting-holds.js', key: 'data/setting-holds.json could not be read ({why}). A raised ceiling may not go back by itself — check the three ceilings: {links}' }),
  // B-f276 1b (主开发 r809): a channels file is never set aside at a start any more (held as damaged, its one door) — the two heads a hub up to 2.369.415 filed stay drawable.
  // Their `left` is 2.369.415 (主开发 r1522): the hotfix 2.369.415 was cut before 1b and still stored both sentences; 1b was lined before it shipped.
  'channels-set-aside': Object.freeze({ left: '2.369.415', filedBy: 'src/server/channels-engine.js', key: "Channels: {file} could not be read and was set aside as {where}" }),
  'channels-set-aside-blocked': Object.freeze({ left: '2.369.415', filedBy: 'src/server/channels-engine.js', key: "Channels: {file} could not be read and could NOT be set aside — writes to it are refused until it is fixed or moved" }),
  'no-switch': Object.freeze({ left: '2.369.411', filedBy: 'src/browser-switch.js', key: 'No switch can be offered: this version of VibeSpace cannot switch a browser for the agent yet. If a site refuses this browser, install a browser plugin (⚙ → Plugins → Install plugin…) and choose it for this profile with Change build….' }),
  'outbox-account': Object.freeze({ left: '2.369.411', filedBy: 'src/server/channels-outbound.js', key: 'Open the Outbox (rail → Channels → Outbox) to approve, edit or reject.' }),
  'outbox-conversation': Object.freeze({ left: '2.369.411', filedBy: 'src/server/channels-outbound.js', key: 'Open the Outbox (rail → Channels → Outbox) or the conversation window to approve, edit or reject. This item is retracted by the channels engine when the last proposal leaves awaiting-approval.' }),
  'reach-ask': Object.freeze({ left: '2.369.411', filedBy: 'src/server/channels-access.js', key: 'Approve or deny from the conversation\'s Reach dialog (rail → Channels → row menu → Reach…). Approving grants that ONE session visibility on that ONE conversation; group defaults are untouched.' }),
  'pool-lapsed-off': Object.freeze({ left: '2.369.411', filedBy: 'src/server/usage-pool-engine.js', key: '{account}\'s subscription is no longer active (since {since}): the pool skips it until it answers again — usage refresh is Off in Settings: turn it on to Re-check, or run a turn on it directly' }),
  // closure 3: the paused feedback forward's detail (feedback-forward-model PAUSE_DETAIL, reworded by pick 5) — filed ONCE a pause
  'feedback-pause': Object.freeze({ left: '2.369.411', filedBy: 'src/server/feedback-forward.js', key: 'The telemetry forward target in Settings (Forward diagnostics to a central collector) answered {status} at its feedback door: it takes diagnostics, not agent feedback. The reports stay here, in ⚙ System ▸ Agent feedback… — {n} waiting to be forwarded (past {max} the oldest is dropped). VibeSpace asks the target again once a day and sends them when it takes them.' }),
  // ui-plain-words' move onto 2.369.412's checkpoint 500911fd9 (-moved3): two sentences no producer files now
  'tls-no-tailscale': Object.freeze({ left: '2.369.411', filedBy: 'src/server/tls.js', key: 'No secure address: Tailscale is not running on this machine (or set VIBESPACE_TLS_CERT and VIBESPACE_TLS_KEY to a certificate of your own).' }),
  'vault-login-only': Object.freeze({ left: '2.369.411', filedBy: 'src/server/vault-paste-door.js', key: 'Only the site itself (its exact address, over https) is ever filled with it — never another site, never a frame of one.' }),
});
// THE «CHECK AGAIN» VERBS (lane cli-self-measure): every row that declares `checkAgain` (its hover) is ONE button the For-you
// window draws and ONE verb it runs (the model's runAction) — the window reads the row, never a branch per type
const CHECK_AGAIN_TYPES = Object.freeze(ROWS.filter((r) => typeof r.checkAgain === 'string').map((r) => r.type));
const typesWhere = (pred) => Object.freeze(ROWS.filter(pred).map((r) => r.type));
/** DERIVED — the store's merge rule (src/user-todos.js add): an item carrying one of these types merges only with a re-file
 *  of the same type AND the same `action[identity]`. */
const ACTION_IDENTITY = Object.freeze(Object.fromEntries(ROWS.filter((r) => r.identity).map((r) => [r.type, r.identity])));
/** DERIVED — an agent's tool call held on the owner's answer (src/attention-model.js: band 2). */
const WAIT_ACTIONS = typesWhere((r) => r.waits);
/** DERIVED — answered on a card in the chat, never by a typed reply (src/inbox-reply.js `card_item`). */
const CARD_ACTION_TYPES = typesWhere((r) => r.answer === 'card');
/** DERIVED — answered by its own buttons, never by a typed reply (src/inbox-reply.js `exit_ask`). */
const ANSWER_ACTION_TYPES = typesWhere((r) => r.answer === 'buttons');
/** B-3dc8 (r6663 THE LAW): the one-card page's cards, NAMED — 'vault' the vault's paste card (U3, lane bl-vault), 'request' the request card
 *  (U2: a reach request's and a wake request's; the page reads the request by the item's id). A row names ONE of them; no shared mark */
const PAGE_CARDS = Object.freeze(['vault', 'request']);
/** the types the page draws a card of their own for, each by its row's NAMED card (pageCardOf) */
const PAGE_TYPES = typesWhere((r) => PAGE_CARDS.includes(r.page));
const pageCardOf = (type) => { const r = ROW_OF[String(type || '')]; return r && PAGE_CARDS.includes(r.page) ? r.page : null; };
/** B-3dc8 U3 (主开发 r6400 item 20, r6489, lane bl-vault): the vault card the one-card page draws for an item — the PASTE request of a
 *  value (an entry's or an Integrations field's): open, its answers Save / Refuse; closed, no answer and the END its record met (r6520). null for every other item: the file, login and two-step
 *  pastes, and the three use approvals (run, request, job) keep the door — the app draws those through its facts model (runCardOf),
 *  its masked-link note and the run's scrub warning, and the page never draws a weaker door than the app's (r6489 item 3). */
const PASTE_DOOR_KINDS = Object.freeze(['file', 'login', 'totp']);
function vaultCardOf(item) {
  const i = item || {}, a = i.action || {};
  if (pageCardOf(a.type) !== 'vault' || PASTE_DOOR_KINDS.includes(String(a.kind || ''))) return null;   // r6663: the vault's OWN rows only — a field that takes a secret for no other kind
  return { answers: i.status === 'open' ? ['store', 'deny'] : [] };   // closed: no answer — the page says the END its record met (r6520; src/ask-shown.js)
}
/** The CLI regex a row's tool-card anchor looks for (placementOf's 'tool' rung). */
const cliRe = (bin) => (bin ? new RegExp('\\b' + bin.replace(/[-]/g, '\\-') + '\\b') : null);
/** needOf's view of a row (BY_TYPE kept as the name the card's code reads). */
const BY_TYPE = Object.freeze(Object.fromEntries(ROWS.map((r) => [r.type, Object.freeze({ kind: r.kind, card: !!r.chat, owner: r.owner || null, cli: r.cli ? cliRe(r.cli.bin) : null, scope: r.scope })])));

/** …and BY ORIGIN for an item with no action (an agent's own ask, a producer's plain question). */
const BY_ORIGIN = Object.freeze({
  agent: { kind: 'question', card: true, cli: /\bvibespace-ask\b/ },
  browser: { kind: 'browser', card: true, cli: /\b(?:vibespace-browser|agent-browser)\b/ },
  pool: { kind: 'question', card: true },
  machines: { kind: 'check', card: true },
  channels: { kind: 'check', card: true, cli: /\bvibespace-channels\b/ },
  vault: { kind: 'check', card: true, cli: /\bvibespace-vault\b/ },
  apps: { kind: 'check', card: true, cli: /\bvibespace-app\b/ },
  jobs: { card: false, owner: 'the job\'s own form (Background Work — the tray row opens it)', on: 'the job\'s own form in Background Work' },
  spend: { kind: 'check', card: true, scope: 'global' },
  login: { kind: 'check', card: true, scope: 'global' },
  plugin: { kind: 'check', card: true, scope: 'global' },
  server: { kind: 'check', card: true, scope: 'global' },
});
const DEFAULT_NEED = Object.freeze({ kind: 'check', card: true });

/** THE SURFACES that show a conversation its OWN For-you items (the owner's registry law, 2026-10-26: «这种不是应该有个统一的
 *  注册表之类的吗» — every family ONE PURE registry naming every surface; a deferred surface is a census row, never prose):
 *  `fn` = the function that picks the conversation's items, in `file`; `about: true` = it also counts the items that
 *  ADDRESS the conversation (a watch request under 'channels'); 'deferred' = the conversation's own key only — named here
 *  so test-conversation-needs ⑨ keeps it honest (a deferred row whose function starts reading `about` goes red until its
 *  row says true; a new function matching a conversation's items by sessionKey goes red until it is a row). `about: false`
 *  (lane artifacts-by-intent, .401) = the conversation's own key BY LAW, never a deferral: a reader no `about` item can
 *  reach — the census reds it the day it starts reading `about`. */
const SURFACES = Object.freeze({
  'chat-card': { file: 'src/foryou-actions.js', fn: 'cardsWhere', about: true, what: 'the cards and the quiet records in the chat (needsOf / recordsOf → src/lib/chat-needs-card.js) + the window\'s attention dock above the message box (dockOf — «waiting for you · N», the newest, its verbs)' },
  'title-badge': { file: 'src/lib/user-todos-layout.js', fn: 'inboxBadgeFor', about: 'deferred', what: 'the window title bar\'s mini inbox badge (2.369.169)' },
  'mini-inbox': { file: 'src/lib/user-todos-layout.js', fn: 'miniInboxEntries', about: 'deferred', what: 'the title-bar mini inbox popover' },
  'session-marker': { file: 'src/lib/user-todos-layout.js', fn: 'sessionMark', about: 'deferred', what: 'a session row\'s «needs you · N» (lane foryou-honest)' },
  'session-since': { file: 'src/lib/user-todos-layout.js', fn: 'firstAsked', about: 'deferred', what: 'since when a row waits for the person, or for its lead (row B-5418)' },
  'ask-artifacts': { file: 'src/agent-routes/status.js', fn: 'asksOf', about: false, what: 'the Artifacts list\'s «给你看的» rows an ask named (lane artifacts-by-intent: the registry\'s rebuild folds the asks THIS conversation filed, open or answered, under its key or the webui: placeholder) — no For-you item is drawn; an ask is filed ONLY under the conversation\'s own key (askKey) by the ask route, never with `about` (the store refuses `via: \'ask\'` from any other filer), so no `about` item can be one' },
});

/** The identity ids an item's producer names in its words (a tool's result says `wr-…` / `sr-…` / `ut-…`). */
const IDENTITY_FIELDS = Object.freeze(['id', 'requestId', 'askId']);

/** The census row of `item`'s producer → {kind, card, owner, cli}; null = not a need (a notice, a cleared item, a job's). */
function needOf(item) {
  if (!item || typeof item !== 'object' || item.kind === 'notice' || item.clearedAt) return null;
  if (item.jobId) return { ...BY_ORIGIN.jobs };
  const type = item.action && typeof item.action.type === 'string' ? item.action.type : '';
  const row = (type && BY_TYPE[type]) || (!type && BY_ORIGIN[item.origin]) || DEFAULT_NEED;
  // an AGENT-origin item a hub producer worded (its `i18n` — an unexpected exit's «restarted once») is no question of the agent's
  if (row === BY_ORIGIN.agent && item.i18n) return { kind: 'check', card: true, owner: null, cli: null };
  return { kind: row.kind || null, card: !!row.card, owner: row.owner || null, cli: row.cli || null };
}

const keySet = (keys) => new Set((Array.isArray(keys) ? keys : [keys]).filter((k) => typeof k === 'string' && k));
/** Is `item` THIS conversation's — produced by it (its sessionKey) or addressing it (`about`)? */
const isTheirs = (item, set) => !!item && (set.has(item.sessionKey) || (typeof item.about === 'string' && set.has(item.about)));
const byCreated = (a, b) => (Number(a.item.createdAt) || 0) - (Number(b.item.createdAt) || 0);
/** NEWEST FIRST, deterministic (lane needs-card-tail r11 — the r10 heavy: a parallel batch files several asks in ONE ms, and
 *  «the newest» was whichever the list held first, so the dock and the announce's stack could each pick a different twin): the
 *  later filing first; a tie by the item's id, ascending — the tray's own tie (src/attention-model.js byNewest). Over items. */
const newestFirst = (a, b) => ((Number(b && b.createdAt) || 0) - (Number(a && a.createdAt) || 0)) || String(a && a.id).localeCompare(String(b && b.id));
function cardsWhere(items, keys, open) {
  const set = keySet(keys);
  if (!set.size || !Array.isArray(items)) return [];
  const out = [];
  for (const item of items) {
    if (!item || (item.status === 'open') !== open || !isTheirs(item, set)) continue;
    const n = needOf(item);
    if (n && n.card) out.push({ item, kind: n.kind || 'check' });
  }
  return out.sort(byCreated);
}
/** The OPEN needs of the conversation `keys` names (its sessionKey, its webui twin…), oldest first. */
function needsOf(items, keys) { return cardsWhere(items, keys, true); }
/** Its RESOLVED cards (the quiet records), oldest first — what the snapshot's resolved tail still carries. */
function recordsOf(items, keys) { return cardsWhere(items, keys, false); }

const SKEW_MS = 2000;            // a tool card's ts is the CALL's; its CLI files a moment later — and clocks drift a little
const FILED_WINDOW_MS = 15 * 60 * 1000; // a call further back than this did not file it
const idsOf = (item) => [item.id, ...IDENTITY_FIELDS.map((f) => item.action && item.action[f])].filter((x) => typeof x === 'string' && x.length >= 6);
/** WHERE the card of `item` sits in `transcript` (the loaded records, in order):
 *  'named' — the tool card whose RESULT names the item (its id, its request id: `wr-…`, `sr-…`) — exact;
 *  'tool'  — else the latest tool card that ran the producer's CLI just before the filing (within FILED_WINDOW_MS);
 *  'turn'  — else the record at or just before the filing (the turn that filed it, as far as it had come);
 *  'end'   — else (the anchor is older than what is loaded, or nothing is) the END of what is loaded — a fact for the
 *            landing's read; flowPlan never stands a card there (lane needs-card-tail r10: the flow is history — an ask
 *            whose record is not on screen waits in the window's attention dock); a RESOLVED one is 'none'.
 *  `more` (lane needs-card-tail) = records exist AFTER the last loaded one (a window loaded mid-history — a landing, a
 *  search): a filing after what is loaded is not «at» the last loaded record, so the CLI-call and the at-the-filing rungs
 *  need a loaded record past the filing (the jump to an old ask stacked every newer one on the window's last record). */
function placementOf(item, transcript, { resolved = false, more = false } = {}) {
  const rows = Array.isArray(transcript) ? transcript.filter((r) => r && r.id != null) : [];
  const at = Number(item && item.createdAt) || 0;
  const ids = item ? idsOf(item) : [];
  for (let k = rows.length - 1; k >= 0; k--) {
    const r = rows[k];
    if (r.role === 'tool' && typeof r.out === 'string' && r.out && ids.some((id) => r.out.includes(id))) return { at: r.id, how: 'named' };
  }
  const n = needOf(item);
  const cli = n && n.cli;
  const past = !more || rows.some((r) => (Number(r.ts) || 0) > at + SKEW_MS); // the filing lies inside what is loaded
  if (cli && at && past) {
    for (let k = rows.length - 1; k >= 0; k--) {
      const r = rows[k], ts = Number(r.ts) || 0;
      if (ts > at + SKEW_MS) continue;
      if (ts < at - FILED_WINDOW_MS) break;
      if (r.role === 'tool' && typeof r.cmd === 'string' && cli.test(r.cmd)) return { at: r.id, how: 'tool' };
    }
  }
  if (at && rows.length && past) {
    let hit = null;
    for (const r of rows) { const ts = Number(r.ts) || 0; if (ts && ts <= at + SKEW_MS) hit = r; }
    // the first loaded record is AFTER the filing: its anchor is in history not loaded
    if (hit && !(hit === rows[0] && Number(rows[0].ts) > at)) return { at: hit.id, how: 'turn' };
  }
  if (resolved) return { at: null, how: 'none' };
  return { at: rows.length ? rows[rows.length - 1].id : null, how: 'end' };
}

/** THE FLOW (lane needs-card-tail — the owner 2026-10-28 on 2.369.360: «这个应该同时堆叠在页面最下吗？», six asks filed days ago
 *  stacked under the newest message; r10, the owner 2026-10-30 on the ONE docked card r1–r9 left: «如果历史对话里的内容就别停靠
 *  了呗，或者就不要停靠在聊天内容本身里了，而是体现出"这是专门停靠等我操作的事情，不会随着 chatview 浮动"的一个 UI»): which of a
 *  conversation's OPEN cards stands where, given what the chat has loaded. THE FLOW IS HISTORY: a card stands at the record
 *  that filed it when that record is on screen, and NOWHERE else — nothing is re-docked into the transcript; every open one
 *  waits in the window's ATTENTION DOCK (window chrome above the message box — dockOf), whether or not its card is drawn.
 *    `open`       needsOf's entries ({item, kind}, oldest first)
 *    `transcript` the loaded records (lean rows, placementOf's)
 *    `rendered`   (record id) → is that record on screen (the chat's element for it, in its list)
 *    `atEnd`      the loaded window reaches the conversation's live end (false = a window loaded mid-history)
 *    `known`      Map(item id → record id): the record a landing's read PROVED filed it (r3 — a window ending inside the skew
 *                 margin of the filing cannot place it alone; the read past it did) — used when placementOf says 'end'
 *  → { at: Map(item id → record id) — a card whose record IS on screen stands there, unchanged;
 *      waiting: every open entry, NEWEST first — THE DOCK's list (its count, its newest);
 *      loose: the ids with no record on screen (no card anywhere in the flow) }
 *  The base's rule (an open card's fallback is the end) put one card per loose id at the end; r1–r9 docked ONE there;
 *  scripts/test-conversation-needs.mjs ⑩ runs the owner's six — none at the end (RED copies: six; one). */
function flowPlan(open, transcript, { rendered = () => true, atEnd = true, known = null } = {}) {
  const list = Array.isArray(open) ? open.filter((e) => e && e.item) : [];
  const rows = Array.isArray(transcript) ? transcript : [];
  const at = new Map(), loose = [];
  for (const e of list) {
    const p = placementOf(e.item, rows, { more: !atEnd });
    const proved = known && typeof known.get === 'function' ? known.get(e.item.id) : null;
    const rec = p.how !== 'end' && p.at != null ? p.at : proved != null && rows.some((r) => r && r.id === proved) ? proved : null;
    const el = rec != null ? drawnAt(rows, rec, rendered) : null;
    if (el != null) at.set(e.item.id, el);
    else loose.push(e);
  }
  return { at, waiting: [...list].sort((a, b) => newestFirst(a.item, b.item)), loose: loose.map((e) => e.item.id) }; // r11: a same-ms tie by id
}

/** A card's anchor that is LOADED but drawn as nothing (a hidden unknown-record notice — chat-view keeps the record and
 *  draws no element) stands at the nearest DRAWN record after it — the end of what is loaded if none (lane needs-card-tail
 *  r2: such a card vanished into the chip, or docked saying «further up» though it was filed at the end).
 *  `rows` = the loaded records in DISPLAY order, `rendered(id)` = is that record drawn → a drawn record id | null */
function drawnAt(rows, id, rendered = () => true) {
  if (id == null) return null;
  if (rendered(id)) return id;
  const k = rows.findIndex((r) => r && r.id === id);
  if (k < 0) return null;
  for (let j = k + 1; j < rows.length; j++) if (rows[j] && rendered(rows[j].id)) return rows[j].id;
  for (let j = k - 1; j >= 0; j--) if (rows[j] && rendered(rows[j].id)) return rows[j].id; // nothing drawn after it: the end
  return null;
}

const tsOf = (r) => Number(r && r.ts) || 0;
/** THE LANDING's read (lane needs-card-tail — R2: a chip row, R5: a For-you door, whose ask was filed outside what the chat
 *  has loaded): where in the WHOLE conversation is the record that filed `item`? The loaded window (`rows` = its lean records
 *  in display order, `start`/`end` = its first record's index and the one past its last, `total` = the conversation's count)
 *  first; else the history read a page at a time by `readPage(offset, limit)` → { rows: lean records, at: the first one's own index }, TOWARD the filing (round 2: a
 *  landing read only upward, and an ask filed BELOW a window loaded mid-history — after any landing, search or minimap jump
 *  — was called «no record»):
 *    DOWN from the window's end — nothing loaded lies past the filing and the conversation goes on;
 *    UP from its top — the window starts after the conversation's first record (a page whose first record is inside the 2 s
 *       skew margin is not the filing's: the page above is read too — round 2, a record opening a page made a −1).
 *  → the index of the record that filed it (placementOf over what was read + the records around it); −1 = NO RECORD, a fact
 *  only when the conversation's first record is read and lies after the filing (filed before what its record holds); null =
 *  unknown (a page failed, more than `pages` pages, or nothing read lies past the filing) — never claimed «no record».
 *  `first` = the place the list begins at (0, or a floor's: E8 cut (ii), 主开发 r16897 (2b)); an asker that does not say it is thrown at. What was filed before it is
 *  «unknown» here, and is looked for by the file's lines (filingLine).
 *  `fromFirst()` = is the first record of this LIST the conversation's own (主开发 r16782 / r16806)? A conversation longer than its loaded part
 *  has a list that begins in the middle of its file: asked only where −1 would be answered, and anything but true there is «unknown».
 *  `onHit(row)` is told the record the index names (r3: the landing lands on a hit inside its window by the record's id). */
async function filingIndex(item, readPage, { first, start = 0, end = null, total = null, rows = null, after = [], page = 200, pages = 60, onHit = null, fromFirst = async () => false } = {}) {
  if (!Number.isInteger(first)) throw new TypeError('filingIndex: the place the list begins at was not said');
  const at = tsOf(item && { ts: item.createdAt });
  if (!at || typeof readPage !== 'function') return null;
  const win = Array.isArray(rows) ? rows.filter((r) => r && r.id != null) : Array.isArray(after) ? after.slice(0, 40) : [];
  const s0 = Math.max(0, Number(start) || 0), e0 = end == null ? s0 + win.length : Math.max(s0, Number(end) || 0);
  const t0 = total == null ? e0 : Math.max(e0, Number(total) || 0);
  const past = (list) => list.some((r) => tsOf(r) > at + SKEW_MS);
  const hit = (seg, base, more) => { const p = placementOf(item, seg, { resolved: true, more }); const k = p.at != null ? seg.findIndex((r) => r && r.id === p.at) : -1; if (k < 0) return null; if (typeof onHit === 'function') onHit(seg[k]); return base + k; };
  const named = (rs) => placementOf(item, rs.filter((r) => tsOf(r) && tsOf(r) <= at + SKEW_MS), { resolved: true }).how === 'named';   // its own words stand there: no neighbour is asked, so nothing unread beside it matters
  /** may the call that filed it stand before these records: none of them is a quarter of an hour older than the filing, and none names it (records with no times say nothing of it) */
  const maybeAbove = (rs) => { const t = tsOf(rs.find((r) => tsOf(r))); return t > at - FILED_WINDOW_MS && !named(rs); };
  // the window itself (a record drawn as nothing is still a record: its index is known)
  if (Array.isArray(rows)) { if (first > 0 && s0 === first && maybeAbove(win)) return null; const k = hit(win, s0, e0 < t0); if (k != null) return k; }
  // DOWN: the filing lies after what is loaded
  if (e0 < t0 && !past(win)) {
    let ctx = win.slice(-200), base = e0 - ctx.length, got = [], from = e0, found = false, ended = false, gap = false;
    if (from < first) { from = base = first; ctx = []; gap = true; } // the window ends before the list begins: what lies between is not in it
    for (let n = 0; from < t0 && n < pages; n++) {
      let p;
      try { p = await readPage(from, Math.min(page, t0 - from)); } catch { return null; }
      const rs = p && p.rows;
      if (!Array.isArray(rs)) return null;
      if (!rs.length) { ended = true; break; } // the conversation ends sooner than it was counted
      if (p.at !== from) { ctx = []; got = []; base = p.at; gap = true; } // it begins elsewhere than it was asked for (主开发 r16897 (2b)): what lies between was not read, and what was read before is not beside it
      got.push(...rs); from = p.at + rs.length;
      if (past(rs)) { found = true; break; } // a record past the filing (+ the skew margin): the filing lies inside what was read
    }
    if (!found && !ended && from < t0) return null; // out of pages
    const t1 = tsOf(got.find((r) => tsOf(r)));
    if (gap && !named(got) && !(t1 && t1 <= at - FILED_WINDOW_MS)) return null; // the call that filed it may stand in what was not read: its neighbour is no answer (records with no times say nothing of it)
    return hit([...ctx, ...got], base, found && from < t0); // found, or the conversation's end reached (the filing at its very end)
  }
  // UP: the filing lies before what is loaded
  let top = s0, next = win.slice(0, 40);
  for (let n = 0; top > first && n < pages; n++) {
    const from = Math.max(first, top - page);
    let p;
    try { p = await readPage(from, top - from); } catch { return null; }
    const rs = p && p.rows;
    if (!Array.isArray(rs) || !rs.length || p.at + rs.length !== top) return null; // nothing came, or it ends before the records that were read
    const head = rs.find((r) => tsOf(r));
    top = p.at;
    if (top > 0 && top <= first && maybeAbove(rs)) return null; // the list begins here, and the filing lies before it, or the call that filed it may
    if (top > 0 && head && tsOf(head) > at + SKEW_MS) { next = rs.slice(0, 40); continue; } // the whole page came after the filing
    if (top > first && head && tsOf(head) > at - SKEW_MS) { next = [...rs, ...next]; continue; } // its first record inside the skew margin: the page above too
    const seg = [...rs, ...next]; // contiguous: the page, then the records that follow it
    const k = hit(seg, top, true);
    if (k != null) return k;
    return top === 0 && past(seg) && await fromFirst() === true ? -1 : null;
  }
  if (top > 0) return null;
  return past(win) && await fromFirst() === true ? -1 : null; // the window starts at the first record and lies after the filing
}
/** THE SAME BY THE FILE's LINES (E8 unit 12; 主开发 r16782 / r16806). What the list's records say (above) is said of the LIST, and the list of
 *  a conversation longer than its loaded part begins in the middle of its file: an ask filed before that was told «asked before the record
 *  was kept», and it stands there. `turns` = the file's turn rows ({ line, ts }, in the file's order: the map such a conversation has).
 *  turnSpan → { from, next, since, stop }: the line of the newest turn begun FILED_WINDOW_MS before the filing (a call that long ago may be
 *  its own, placementOf; none: 0), and that of the first turn begun after it (none: Infinity). A stretch the program wrote a second time
 *  stands behind its first place: of its turns none is newer than the one it came behind, so it moves neither line. `since` = when the turn
 *  at `from` began, `stop` = the line of the turn that follows it in the file, whenever that began: what stands between is one turn. */
function turnSpan(item, turns) {
  const at = tsOf(item && { ts: item.createdAt });
  let from = 0, next = Infinity, since = 0, stop = Infinity;
  for (const x of Array.isArray(turns) ? turns : []) {
    if (!x || !Number.isInteger(x.line) || !tsOf(x)) continue; // a turn made while the page is open has no line yet, and is no old one
    if (tsOf(x) > at + SKEW_MS) { next = x.line; break; }
    if (tsOf(x) <= at - FILED_WINDOW_MS && tsOf(x) > since) { from = x.line; since = tsOf(x); stop = Infinity; } else if (stop === Infinity) stop = x.line;
  }
  return { from, next, since, stop: Math.min(stop, next) };
}
/** `readLines(line, count)` → { rows: lean records, each with its `line`, from, to (the line after the last), holes } | null, asked page by
 *  page from the span's first line until a record past the filing was read: the turn that follows it, at the latest (its line alone is no
 *  proof: a map drawn of a file that was rewritten since names lines of the old one). `until` = the newest time the page knows of this
 *  conversation: a record saved without a time is given the clock's when it is read, later than all of them, and says nothing of where it
 *  stands. Pages are converted one by one, so one name may stand on two of them: the record placed is found by its place, and named by
 *  the first one of its name AND time. What was read is judged in the order of its TIME: a stretch written again behind the filing comes in
 *  with the page that proves it, and its last card stood nearest from below. A TURN THAT WENT ON FOR HOURS is not read from its front: what is
 *  older than FILED_WINDOW_MS is passed by halves, twenty lines an ask (`end` = the file's last line, for the newest turn; a map that has no
 *  such turn: from the front). A page that holds no time, or one older than the turn itself (a stretch written again), proves nothing: the
 *  nearer half. A stretch of the SAME turn written again below the filing does pass for its older half: so a record placed after halves that
 *  is older than any call of the item's is not believed, and the turn is read from its front.
 *  → { id, line, ts }, the record that filed it; −1 = NO RECORD: the file's FIRST line was read, nothing before it is missing here
 *  (`holes`), and the filing lies before all of it; null = unknown (a read failed; what is above was not read, or more than `pages` asks:
 *  `onCut()`) */
async function filingLine(item, readLines, { turns = [], until = Infinity, end = Infinity, page = 600, pages = 40, onCut = null } = {}) {
  const at = tsOf(item && { ts: item.createdAt });
  if (!at || typeof readLines !== 'function' || !(until > at + SKEW_MS)) return null;
  const { from, next, since, stop } = turnSpan(item, turns);
  const read = async (l, n) => { let p; try { p = await readLines(l, n); } catch { return null; } return p && Array.isArray(p.rows) ? { ...p, rows: p.rows.filter((r) => r && r.id != null && Number.isInteger(r.line)) } : null; }; // (a card the hub laid among them stands on no line)
  let line = from, n = 0;
  for (let hi = since ? Math.min(stop, Number(end) || Infinity) : line; hi - line > 2 * page && hi < Infinity && n < pages; n++) {
    const mid = line + Math.floor((hi - line) / 2), p = await read(mid, 20);
    if (!p) return null;
    const when = p.rows.map(tsOf).filter((x) => x && x <= until);
    if (when.length && when.every((x) => x >= since && x <= at - FILED_WINDOW_MS)) line = mid; else hi = mid;
  }
  let first = null, holes = false;
  const walk = async () => { // from `line` on, until all that stands between it and the filing is in `rows`; undefined = that was not reached
    const rows = [];
    first = null; holes = false;
    for (let whole = false; !whole; n++) {
      if (n >= pages) { onCut?.(); return undefined; }
      const left = next - line, p = await read(line, left >= 0 && left <= page ? left + 1 : page);
      if (!p) return undefined;
      if (!(Number(p.to) > line)) { onCut?.(); return undefined; } // (a page that ends where it began: what stands behind it was not read)
      if (first == null) first = Number.isFinite(p.from) ? p.from : line;
      rows.push(...p.rows); line = Number(p.to); holes = holes || p.holes === true;
      whole = p.rows.some((r) => tsOf(r) > at + SKEW_MS && tsOf(r) <= until);
    }
    const byTime = rows.map((r, k) => ({ ...r, id: k })).sort((a, b) => tsOf(a) - tsOf(b));
    const p = placementOf(item, byTime, { resolved: true }), own = p.at == null ? null : rows[p.at];
    const hit = own && rows.find((r) => r.id === own.id && tsOf(r) === tsOf(own));
    return hit ? { id: hit.id, line: hit.line, ts: tsOf(hit) } : null;
  };
  const halved = line !== from;
  let hit = await walk();
  if (halved && hit !== undefined && !(hit && hit.ts >= at - FILED_WINDOW_MS)) { line = from; hit = await walk(); }
  if (hit !== null) return hit || null;
  if (first !== 0) onCut?.(); // the filing lies before the first line read (a map of the file as it was): what stands above was not looked at
  return first === 0 && !holes ? -1 : null;
}

/** The default formatter (the suite and the hub pass none): English with `{param}` filled — the client passes its `t`. */
const fmt = (s, p) => String(s).replace(/\{(\w+)\}/g, (_, k) => (p && p[k] != null ? p[k] : ''));
const ONE = Object.freeze({ approval: i18nKey('an approval'), question: i18nKey('a question'), secret: i18nKey('a secret'), browser: i18nKey('a step in the browser'), check: i18nKey('something to check') });
const MANY = Object.freeze({ approval: i18nKey('{n} approvals'), question: i18nKey('{n} questions'), secret: i18nKey('{n} secrets'), browser: i18nKey('{n} steps in the browser'), check: i18nKey('{n} things to check') });
const kindOf = (e) => (e && KINDS.includes(e.kind) ? e.kind : 'check');
/** THE DOCK's count words: nothing open ⇒ null (no dock); one ⇒ «waiting for you · an approval»; several of one kind ⇒
 *  «waiting for you · 3 approvals»; mixed ⇒ «waiting for you · 3» with every kind in the title. */
function dockWords(needs, t = fmt) {
  const list = Array.isArray(needs) ? needs : [];
  if (!list.length) return null;
  const counts = new Map();
  for (const e of list) counts.set(kindOf(e), (counts.get(kindOf(e)) || 0) + 1);
  const said = (k, n) => (n === 1 ? t(ONE[k]) : t(MANY[k], { n }));
  const what = counts.size === 1 ? said(kindOf(list[0]), list.length) : String(list.length);
  const all = [...counts].map(([k, n]) => said(k, n)).join(', ');
  return { text: t('waiting for you · {what}', { what }), title: t('This conversation is waiting for you: {all}', { all }), n: list.length };
}

/** THE ATTENTION DOCK (lane needs-card-tail r10 — THE RULE: a thing waiting for the owner is WINDOW CHROME, never a chat
 *  row): what a chat window's fixed strip above its message box shows for `waiting` (flowPlan's — every open need of THIS
 *  conversation, newest first): nothing ⇒ null (no strip — no empty chrome); else the count (dockWords) and the NEWEST one
 *  (its row — the question, its verbs: the same row the card, the mini inbox and the tray draw); several ⇒ the door to all
 *  of them (the For-you window scoped to this conversation), never a «show more» inside the strip.
 *  → { n, newest: item, kind, words: {text, title, n}, more: n − 1 } | null */
function dockOf(waiting, t = fmt) {
  const list = Array.isArray(waiting) ? waiting.filter((e) => e && e.item) : [];
  if (!list.length) return null;
  const newest = list.reduce((a, e) => (!a || newestFirst(e.item, a.item) < 0 ? e : a), null); // r11: a same-ms tie by id — never the list's order
  return { n: list.length, newest: newest.item, kind: kindOf(newest), words: dockWords(list, t), more: list.length - 1 };
}

/** THE ANNOUNCE's words (lane needs-card-tail r10 addendum — the owner 2026-10-30 11:5x PDT: «有权限申请的时候窗口应该触发闪烁和
 *  inbox 附近的弹窗，有时候我都没发现有个后台任务才申请权限»). WHICH arrival announces is not this registry's to say (r11 — the r10
 *  acceptance: r10's own rule here, «a need, never a notice», let bands 3–5 announce — Dropline's band-5 dictionary reminder, a
 *  plain question, a vault-rotate suggestion — past the owner's toast budget): ONE attention policy, src/attention-model.js
 *  toastWorthy — the band 1–2 arrival's toast, grown. Its card's words: WHO asks (the conversation's name — the caller's nameFor), WHAT (the item's words — wordsOf), and the
 *  CLOCK when the item carries a deadline (`expiresAt` — a held ask's: an exit run, a vault run, an automation ask): «42 s left»
 *  while it runs, «expired» once past it or resolved as expired (the card stays a while as a late card, never vanishing like
 *  one answered). → {who, what, left: seconds | null, expired, clock} */
function announceWords(item, { who = '', what = '', now = Date.now(), t = fmt } = {}) {
  const at = Number(item && item.expiresAt) || 0, by = item && item.resolvedBy;
  const expired = (!!item && item.status !== 'open' && (by === 'expired' || by === 'ask-expired')) || (at > 0 && now >= at);
  const left = !expired && at > 0 ? Math.max(1, Math.ceil((at - now) / 1000)) : null;
  const clock = expired ? t('expired') : left == null ? '' : left >= 120 ? t('{n} min left', { n: Math.ceil(left / 60) }) : t('{n} s left', { n: left });
  return { who: String(who || ''), what: String(what || ''), left, expired, clock };
}

/** B-99f7 (vault-standing r6: three different run asks inside one toast's life read as three identical toasts — each said the
 *  record's one sentence, «… wants to run a command with a stored secret»): THE ARRIVAL'S WORDS of a RUN ask — what the arrival
 *  toast and the announce card say, the card's own parts: its headline (who · the program · the entries — runCardOf), the
 *  command's head (ARRIVAL_CMD_MAX characters, one line — two asks of one program and one secret differ there) and where it
 *  sends: the first two hosts, «and N more» past them, or — the card's warning — that where it sends is unknown. Any other item
 *  — a run ask whose facts never arrived, a standing request (its card runs no command) — ⇒ null: the record's words. */
const ARRIVAL_CMD_MAX = 60;
function arrivalWords(item, { t = fmt } = {}) {
  const v = runCardOf(item, { t });
  if (!v || !v.cmd || !v.headline) return null;
  const line = String(v.cmd).replace(/\s+/g, ' ').trim(), cmd = line.length > ARRIVAL_CMD_MAX ? line.slice(0, ARRIVAL_CMD_MAX - 1).trimEnd() + '\u2026' : line;
  const h = item.facts && item.facts.hosts && typeof item.facts.hosts === 'object' ? item.facts.hosts : {};
  const hosts = h.known === true && Array.isArray(h.list) ? h.list.filter((x) => typeof x === 'string' && x) : [];
  const two = hosts.slice(0, 2).join(t(', '));
  const where = !hosts.length ? t('where it sends is unknown') : hosts.length > 2 ? t('sends to {hosts} and {n} more', { hosts: two, n: hosts.length - 2 }) : t('sends to {hosts}', { hosts: two });
  return [v.headline, cmd, where].filter(Boolean).join(' · ');
}

/** THE END A RECORD SAYS (lane wake-approve-card r8 — the acceptance drove vault-agent-own 4ff55fb4's real door: its late
 *  settles wrote resolvedBy the person ('user') or 'vault' with the outcome in resolvedFact.outcome; the store skipped them and
 *  the late card stayed open with its buttons after the one-run pass was granted, a lock read «完成 · vault», the ruled
 *  'vault_locked' its raw word). A decision row's record reads in 主开发's RULED shape — resolvedBy IS the outcome word, one
 *  of its row's `ends`. A producer that wrote the outcome in its fact instead is read the same (OUTCOME_ENDS — 'late-allowed'
 *  is a late 'allowed') until it writes the ruled one; the store maps it the same way at the write (src/user-todos.js
 *  resolveAnswered). Anything else is an end this client CANNOT CLASSIFY — {unknown: <code>}, worded «outcome unknown ·
 *  <code>» (the code monospace), never «done» and never a bare raw word. → {by, late, mapped} | {unknown} | null (open, or no
 *  decision row: its own words). */
const OUTCOME_ENDS = Object.freeze({ allowed: 'allowed', 'late-allowed': 'allowed', denied: 'denied', expired: 'expired', vault_locked: 'vault_locked' });
/** The ends these words name beyond a row's own (a record from before the decision law: «withdrawn by the agent», …). */
const WORDED_ENDS = Object.freeze(['allowed', 'always', 'denied', 'expired', 'ask-expired', 'ask-over', 'ask-changed', 'vault_locked', 'granted', 'stored', 'delivered', 'discarded', 'agent', 'conversation-gone', 'went-on', 'handed-back', 'hub-restart']);
function endOf(item) {
  if (!item || item.status === 'open' || !isDecisionRow(item)) return null;
  const by = item.resolvedBy, f = item.resolvedFact && typeof item.resolvedFact === 'object' ? item.resolvedFact : {};
  const late = f.late === true || f.outcome === 'late-allowed';
  if (typeof by === 'string' && (endsOf(item).includes(by) || WORDED_ENDS.includes(by))) return { by, late, mapped: false };
  // r9 (the acceptance: a record a person closed with the generic ✓ / ✕ BEFORE the decision law — resolvedBy 'user', or the
  // engine's 'system' — read «outcome unknown · user»): with no outcome fact it keeps the base's word for its STORED status
  // («dismissed» / «done» / «done · automatically»); «outcome unknown» is only for an end nobody worded
  if ((by === 'user' || by === 'system') && !(typeof f.outcome === 'string' && f.outcome)) return { by, late: false, mapped: false, legacy: true };
  const o = typeof f.outcome === 'string' && Object.prototype.hasOwnProperty.call(OUTCOME_ENDS, f.outcome) ? OUTCOME_ENDS[f.outcome] : null;
  if (o && endsOf(item).includes(o)) return { by: o, late, mapped: true };
  return { unknown: String(by || f.outcome || item.status || '?').slice(0, 40) };
}
/** The record in the ruled shape (endOf's mapping applied: resolvedBy the outcome word, `late` on its fact), else as it is. */
function ruledOf(item) {
  const e = endOf(item);
  return e && e.mapped ? { ...item, resolvedBy: e.by, resolvedFact: { ...item.resolvedFact, ...(e.late ? { late: true } : {}) } } : item;
}

/** r12: the PART of a held decision dropped before it was decided (its watcher no longer woken by those conversations —
 *  the server's heldDroppedOf `{n, k, of, why, agent}` on the record's resolvedFact) → « · <its words>» | ''. */
function heldDropTail(item, t = fmt) {
  const d = item && item.resolvedFact && item.resolvedFact.dropped;
  if (!d || typeof d !== 'object' || !(Number(d.k) > 0)) return '';
  const p = { k: Number(d.k) || 0, m: Number(d.of) || 0, d: Number(d.n) || 0, agent: String(d.agent || '') };
  return ' · ' + (d.why === 'not-covered' ? t('the rule no longer covers {k} of {m} conversations — {d} held messages dropped', p) : t('{k} of {m} conversations no longer wake {agent} — {d} held messages dropped', p));
}
/** 主开发 r5164 (2) / r5176 (4): THE AGENT'S RECEIPT OF A PERSON'S ANSWER, when it is not on disk yet (`not-on-disk`) or could not be queued
 *  (`not-queued`), or was taken off the list of what waits by a person (`put-away`, row B-5e94) — a resolved record's `resolvedFact.receipt` (src/user-todos.js noteReceipt) or an app card's `receipt`. '' for none.
 *  The chat card's resolved line (src/lib/chat-needs-card.js), the tray row and the app card say these same words; no path, no value. */
const RECEIPT_MARKS = Object.freeze(['not-on-disk', 'not-queued', 'put-away']);
function receiptWords(word, t = fmt) {
  if (word === 'not-on-disk') return t('the agent\'s receipt of your answer is not on disk yet — if VibeSpace restarts before it is written, the agent will not hear it');
  if (word === 'not-queued') return t('the agent was not told — its receipt of your answer could not be queued');
  if (word === 'put-away') return t('the agent was not told — its receipt of your answer was put away before it was read');
  return '';
}
/** B-574d (主开发 r17816): what a record says behind its own words: a standing half of the press that did not reach the disk (`resolvedFact.notKept`: the run went at the press, so the card ended as allowed this time), and the agent's receipt */
function recordTail(item, t = fmt) {
  const f = (item && item.resolvedFact) || {};
  return [f.notKept === 'always' ? t('the standing permission could not be saved, so you will be asked again next time') : f.notKept === 'window' ? t('the 1-hour permission could not be saved, so you will be asked again next time') : '', receiptWords(f.receipt, t)].filter(Boolean).join(' · ');
}
/** …and an OPEN card whose right is on its way to the disk (`action.saving`, written by its door): no answer can be pressed, and this stands in their place */
function savingWords(item, t = fmt) { return isSaving(item) ? t('The permission is being saved…') : ''; }
/** The quiet record's VERB — how a resolved card reads in its line («approved · 2 min ago»). */
function settledWords(item, t = fmt, kind = null) {
  const end = endOf(item);
  if (end && end.unknown) return t('outcome unknown');   // r8: the caller draws the code beside it (monospace)
  item = ruledOf(item);
  const by = item && item.resolvedBy;
  const k = kind || (needOf(item) || {}).kind;
  if (item && item.reply && (item.reply.text || item.reply.pictures)) return t('you replied');   // B-51dd: a picture alone is a reply
  if (by === 'allowed' && item.resolvedFact && item.resolvedFact.late === true) return t('let through once · waiting for it to run again');   // r8: a late Allow without the person mark (its stamp says «by you» when it has one)
  if (by === 'allowed') return k === 'approval' ? t('approved') : t('allowed');
  if (by === 'denied') return t('denied');
  if (by === 'ask-over' && item.resolvedFact && item.resolvedFact.notKept) return item.resolvedFact.notKept === 'restart' ? t('VibeSpace restarted before it could run · the agent can ask again') : t('the permission could not be saved, so nothing ran · the agent can ask again');   // B-574d: a key's card whose permission did not reach the disk: pressed on it, or given on the key's row, or at a start (主开发 r17996)
  if (by === 'vault_locked') return t('the vault locked before it was answered');   // r8: never the raw word
  if (by === 'stored') return t('saved to the vault');
  if (by === 'always') { const gw = grantWords(item, { t }); return gw ? gw.text : t(GRANT_VERB.always); }   // r8: the run card's «always» without the person mark — its grant's words (was «done»)
  if (by === 'granted') { const gw = grantWords(item, { t }); return gw ? gw.text : t('allowed'); }   // r4: an agent's request for a stored secret, answered — r6: the duration its record carries (none ⇒ «allowed») and the grant's LIFE (ended / revoked)
  if (by === 'delivered') return t('delivered') + heldDropTail(item, t);   // r6: a held digest the owner released (r12: the part dropped before, said)
  if (by === 'discarded' && item && item.resolvedFact && item.resolvedFact.why === 'watch-removed') return t('the rule they were held for was removed — {n} messages discarded', { n: Number(item.resolvedFact.n) || 0 });   // r9: no watcher left to deliver to — the store ended it, said
  if (by === 'discarded' && item && item.resolvedFact && item.resolvedFact.why === 'access-removed') return t('the access they were held under was removed — {n} messages discarded', { n: Number(item.resolvedFact.n) || 0 });   // r10: its row stands, inert — the grant it lived by was revoked
  if (by === 'discarded' && item && item.resolvedFact && item.resolvedFact.why === 'not-covered') return Number(item.resolvedFact.convs) > 1 ? t('the rule no longer covers its {m} conversations — {n} messages discarded', { m: Number(item.resolvedFact.convs), n: Number(item.resolvedFact.n) || 0 }) : t('the rule no longer covers this conversation — {n} messages discarded', { n: Number(item.resolvedFact.n) || 0 });   // r11: the rule stands, its reach no longer takes the held conversation (r12: a digest's every one)
  if (by === 'discarded') return t('discarded — nothing was sent') + heldDropTail(item, t);
  if (by === 'expired' && item && item.action && item.action.type === 'channel-held-digest') return t('expired — discarded, nothing was sent');   // r6: its end discards
  if (by === 'ask-expired' && item && item.action) return t(DEADLINE_WORDS['timed-out']);   // r7 addendum: a held ask nobody answered in time (a command: exit / run / hub act / automation) keeps its place with its outcome
  if (by === 'expired' || by === 'ask-expired') return isDecisionRow(item) ? t('expired · the agent can ask again') : t('expired');   // r2: a decision's end
  if (by === HIDDEN_BY) return t('hidden — nothing was decided');   // r3: a pointer the person hid
  if (by === 'agent') return t('withdrawn by the agent');
  if (by === 'lead') return t('answered by the lead of its team');   // row B-5418
  if (by === 'with-member') return t('closed by the lead of its team, unanswered');   // …and its member put away
  if (by === 'handed-back') return t('handed back');
  if (by === 'conversation-gone') return t('the conversation ended before you answered');
  if (by === 'went-on') return t('its window went on with another conversation before you answered');   // row B-8656
  if (by === 'hub-restart') return t('VibeSpace restarted before it was answered');   // B-ebb7 (its verdict's should): the second closer table says it too
  return item && item.status === 'dismissed' ? t('dismissed') : t('done');
}

/** DERIVED (lane wake-approve-card) — the types ONLY a person's click on this page decides (`decide: 'person'`): their
 *  door asks THE person verdict (pinned by scripts/test-wake-approve-card.mjs), so their record may say «by you». */
const PERSON_DECIDES = typesWhere((r) => r.decide === 'person');
/** A DECISION ROW HAS TWO VERBS (lane wake-approve-card, acceptance round 2 — 主开发: «a generic close is not a decision»).
 *  An item of a `decide: 'person'` row leaves 'open' ONLY by its decision — `allowed` / `denied`, which the decide route's
 *  engine writes — or by its END (`expired`: the agent can ask again). Nothing else closes it: no ✓ Mark done / ✕ Dismiss is
 *  drawn (the row's own Approve / Deny stand where they stood), «Mark all seen» passes it by («N decisions left for you»), a
 *  reply never answers it; and a decided one is FINAL — never reopened, never re-stamped (an undone Approve would withdraw a
 *  billed wake already proceeding; after a Deny the agent asks again). src/user-todos.js refuses the rest BY NAME
 *  (decision_row / decision_final); the row (user-todos-row.js) and the For-you window (inbox-window-layout.js) draw
 *  `offersClosers` — one answer, three surfaces. */
const DECISION_ENDS = Object.freeze(['allowed', 'denied', 'expired']);
/** A decision row's own ends (its row's `ends`, else DECISION_ENDS) — what src/user-todos.js lets close its item. */
/** Row B-5418: which answer of this item stays until it is taken back (its row's `lasts`), or null */
function lastsOf(item) { const a = item && item.action, l = a && !item.clearedAt && Object.hasOwn(ROW_OF, a.type) ? ROW_OF[a.type].lasts : null; return l && (!l.has || l.has(a)) ? l : null; }
/** A row's DECLARED end words (`endWords` — code → i18n key), or null: what a resolved row says for an end its producer wrote. */
function endWordsOf(type) { const r = ROW_OF[type]; return r && r.endWords && typeof r.endWords === 'object' ? r.endWords : null; }
/** B-1bdf (r7117): does a row draw its item's words as PLAIN TEXT (no pressable path or link on any surface)? */
function plainWordsOf(type) { const r = ROW_OF[type]; return !!(r && r.plainWords === true); }
/** row B-1c52: does what this item tells of stand on a terminal's own screen (the row's `onScreen`)? */
function onScreen(item) { const r = item && item.action && ROW_OF[item.action.type]; return !!(r && r.onScreen === true); }
function isLoud(item) { const r = item && item.action && ROW_OF[item.action.type]; return !!(r && r.loud === true); }
function endsOf(item) { const r = item && item.action && ROW_OF[item.action.type]; return r && Array.isArray(r.ends) ? r.ends : DECISION_ENDS; }
/** The `decide: 'person'` rows whose item DRAWS its two verbs (`card: 'row'`) — the wake request. open-channel is not one: its
 *  item is a door to the Reach dialog (where its Approve / Deny are), and the Outbox's pointer item shares its type (its
 *  producer retracts it — a law that refused that close would leave the pointer standing: test-channel-names F2). */
const DECISION_ROWS = typesWhere((r) => r.decide === 'person' && r.card === 'row');
function isDecisionRow(item) { return !!(item && item.action && typeof item.action === 'object' && DECISION_ROWS.includes(item.action.type)); }
/** Does this item offer the generic closers (✓ Mark done / ✕ Dismiss while open, ↺ Reopen once resolved)? Never a decision row. */
function offersClosers(item) { return !isDecisionRow(item); }
/** A POINTER HIDES, NEVER DECIDES (lane wake-approve-card, acceptance round 3 — 主开发: «an rq- access item is a POINTER to the
 *  Reach dialog (like the Outbox pointer)»). Was: ✓ Mark done on an access request's item recorded «✓ done» while the request
 *  stood open in the Reach dialog — a record that read like an answer nobody gave. A `closer: 'hide'` row's item offers ONE
 *  closer, ✕ «Hide»; the person's close is written as a HIDE (src/user-todos.js: status 'dismissed', `resolvedBy: 'hidden'`)
 *  whatever door sent it (the ✓ a stale page draws, «Mark all seen»); the record says «hidden — nothing was decided»; no
 *  Undo and no ↺ (it comes back by itself while the question is open — channels-access's boot reconcile, the agent's re-ask);
 *  its producer's answer still lands on it (a decision in the Reach dialog stamps the hidden pointer «approved by you»). */
const HIDDEN_BY = 'hidden';
const POINTER_ROWS = typesWhere((r) => r.closer === 'hide');
function isPointer(item) { return !!(item && item.action && typeof item.action === 'object' && POINTER_ROWS.includes(item.action.type)); }
function isHidden(item) { return !!(item && item.status !== 'open' && item.resolvedBy === HIDDEN_BY); }
/** A NOTICE THAT STAYS TRUE (B-627b follow 4, r7057 — the registry's `closer: 'producer'` rows: the vault's locked item). Only its
 *  PRODUCER closes it, with one of its row's `ends` (the unlock: 'vault'): no surface draws a person's closer on it (closersOf), and
 *  the store refuses every other status change by name — the ✓ / ✕ / ↺ an older page still draws, a script — while «Mark all seen»
 *  and a typed reply pass it by (src/user-todos.js). → null (lawful) | {code, error}. */
const PRODUCER_ROWS = typesWhere((r) => r.closer === 'producer');
function isProducerClosed(item) { return !!(item && item.action && typeof item.action === 'object' && PRODUCER_ROWS.includes(item.action.type)); }
function producerRefusal(item, status, by) {
  if (!isProducerClosed(item)) return null;
  const r = ROW_OF[item.action.type];
  if (Array.isArray(r.ends) && r.ends.includes(by)) return null;
  return { code: 'producer_row', error: `${item.id} stays while what it says is true — only VibeSpace closes it (the vault's locked item closes when the vault is unlocked); nothing changed` };
}
/** A CARD WHOSE PERMISSION IS BEING SAVED (B-574d, `action.saving`): it was given, on the card or elsewhere, and the card's door ends it by what comes of the write. A close by hand would refuse nothing any more, while the record said «dismissed»: no surface
 *  draws a closer on it, and the store refuses a person's (the ✓ / ✕ an older page still draws) by name; «Mark all seen» and a typed reply pass it by (src/user-todos.js). Not one of before this start that it could not judge (`saving.unread`): nothing is being saved for it → null (lawful) | {code, error} */
function isSaving(item) { return !!(item && item.status === 'open' && item.action && typeof item.action === 'object' && item.action.saving && !item.action.saving.unread); }
function savingRefusal(item, status, by) { return isSaving(item) && status !== 'open' && (by === 'user' || by === 'reply') ? { code: 'ask_saving', error: `the permission that ${item.id} asks for is being saved: it closes by itself; nothing changed` } : null; }
/** THE CLOSERS a surface draws for `item` (the tray row, the mini inbox and the chat card — one renderer — and the For-you
 *  window): ['done', 'dismiss'] while open / ['reopen'] once resolved; a POINTER ['hide'] / []; a decision row [] (its two
 *  verbs end it). `resolved` = the surface's view (a row resolved in place leads its item's status by a broadcast). */
function closersOf(item, resolved = !!(item && item.status && item.status !== 'open')) {
  if (isDecisionRow(item) || isProducerClosed(item) || (!resolved && isSaving(item))) return [];   // B-627b follow 4: a notice only its producer closes draws no closer
  if (isPointer(item)) return resolved ? [] : ['hide'];
  return resolved ? ['reopen'] : ['done', 'dismiss'];
}
/** What «Hide» says on a pointer's item: its row's own words (`hideSays`), else a conversation's */
function hideSaysOf(item) { const r = item && item.action ? ROW_OF[item.action.type] : null; return (r && r.hideSays) || i18nKey('Hide — decides nothing; what it points at stays open in the conversation'); }
/** …and what is said once it is hidden, where its row has words of its own: { key, params } | null */
function hidWordsOf(item) { const r = item && item.action ? ROW_OF[item.action.type] : null, p = (item && item.i18n && item.i18n.text && item.i18n.text.params) || {}; return r && r.hidSays ? { key: r.hidSays, params: { name: p.row || p.name || '' } } : null; }
/** a question that «Mark all seen» leaves open (`asked`) */
function isAsked(item) { const r = item && item.action ? ROW_OF[item.action.type] : null; return !!(r && r.asked === true); }
/** …and do its words stand whole wherever its answers do (`wraps`)? */
function wrapsWhole(item) { const r = item && item.action ? ROW_OF[item.action.type] : null; return !!(r && r.wraps); }
/** THE DOOR `item`'s row declares (lane ui-needs-a-button pick 6 — the header's `door`: {opens, verb, title}), or a type's; null =
 *  none. The tray row and the For-you window draw its button; the client's jump opens it. An item filed before its row declared
 *  one carries no action — no door, no button, until its producer files it again. */
function doorOf(item) {
  const type = typeof item === 'string' ? item : item && item.action && typeof item.action.type === 'string' ? item.action.type : '';
  const r = type ? ROW_OF[type] : null;
  return r && r.door && !r.door.quiet ? r.door : null;
}
/** …and THE WAY an item goes when its row, its name or its trailing door is pressed: the declared door, a `quiet` one too (.468) */
function wayOf(item) { const r = ROW_OF[typeof item === 'string' ? item : (item && item.action && item.action.type) || '']; return (r && r.door) || null; }
const DAY_MS = 24 * 60 * 60 * 1000;
/** A WAKE ASK HAS A LIFETIME (acceptance round 3): an OPEN decision row's `expiresAt` in words — «expires in 7 d» (whole
 *  days, rounded), «expires in 5 h» under a day, «expires in 12 min» under an hour; null for anything else (a closed one, an
 *  item of another row — a notice words its own window, src/lib/user-todos-row.js expiresText). The card in the chat and
 *  the tray row say it (one renderer); the For-you window too. */
function expiryWords(item, { t = fmt, now = Date.now() } = {}) {
  if (!item || item.status !== 'open' || !isDecisionRow(item) || !ROW_OF[item.action.type].showsExpiry) return null;
  const at = Number(item.expiresAt);
  if (!Number.isFinite(at) || at <= now) return null;
  const m = Math.ceil((at - now) / 60000);
  if (m < 60) return t('expires in {n} min', { n: m });
  if (m < 24 * 60) return t('expires in {n} h', { n: Math.round(m / 60) });
  return t('expires in {n} d', { n: Math.round((at - now) / DAY_MS) });
}

/** A CARD WITH A DEADLINE SHOWS IT (lane wake-approve-card r7 addendum — the owner: «这种 approval 卡片如果我一直不管，那边指令就会
 *  超时？会发生什么？是不是应该显示个倒计时警告一下用户？»; the run card waited its 60 s in silence, then left). EVERY open ACTION
 *  item carrying `expiresAt` — a generic rule, never one kind's: the run card, a hub act, an automation call, an exit ask —
 *  whose window is ≤ DEADLINE_LIVE_MS counts down BY THE SECOND: «valid for 60 sec · 42 sec left by the server's clock», the
 *  warning accent under DEADLINE_WARN_MS (a longer window — the 7-day wake ask — keeps expiryWords' «expires in 7 d»).
 *  A CLOCK IS THE HUB'S (r8 — the acceptance: a device 60 s fast hid the Allow / Deny of a live 60 s ask from the start, a
 *  device behind kept counting after the hub refused): `now` is the HUB's time as this tab reads it (the caller's — the client
 *  passes user-todos-row's hubNow(): the device clock plus the offset the server's own `now` on every For-you broadcast set),
 *  the countdown only ADVISES, and NO state here withdraws an answer — only the producer's settle does (the item leaves
 *  'open'). Past its end with no settle yet: 'due' («time is up by the server's clock — waiting for the server»), the buttons
 *  kept (a press answers with the door's own words: «too late»). An item its producer marked `action.late` (r7c, the owner's
 *  ruling «A»: the agent's command was refused, an Allow now lets its next run of that command through once — r20b's door)
 *  keeps its buttons and says so. → {at, from, left, total, warn, state: 'live' | 'due' | 'late', text, short} | null (no live
 *  deadline: a notice words its own window). DEADLINE_WORDS['timed-out'] = a SETTLED ask nobody answered (`ask-expired`). */
const DEADLINE_LIVE_MS = 60 * 60e3;
const DEADLINE_WARN_MS = 15e3;
const DEADLINE_WORDS = Object.freeze({
  live: i18nKey('valid for {total} · {left} left by the server\'s clock'),
  due: i18nKey('time is up by the server\'s clock — waiting for the server'),
  late: i18nKey('timed out — the agent\'s command was refused; Allow now = its next run of this command goes through (once)'),
  'late-lost': i18nKey('timed out — the agent\'s command was refused; the server restarted since, so an Allow now would let nothing through — its next run asks again'),   // r8: vault-agent-own r23's `action.restartLost` (the late pass cannot be minted — fails safe)
  'timed-out': i18nKey('timed out — the agent\'s command was refused (it may ask again)'),
  // r9 (the acceptance: a snapshot with no `now` — an older hub — counted by the DEVICE's clock while saying «by the server's
  // clock»): the same two lines when the hub's time is not known, saying whose clock they count by
  'live-device': i18nKey('valid for {total} · {left} left by this device\'s clock'),
  'due-device': i18nKey('time is up by this device\'s clock — waiting for the server'),
});
// lane phone-dock-restore r2: the SHORT line — the phone's folded strip («· 2 min left»; past the end, its state's one word)
const DEADLINE_SHORT = Object.freeze({ live: i18nKey('{left} left'), due: i18nKey('time is up'), late: i18nKey('timed out') });
const spanWords = (ms, t) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 120) return t('{n} sec', { n: s });
  const m = Math.round(s / 60);
  return m < 120 ? t('{n} min', { n: m }) : t('{n} h', { n: Math.round(m / 60) });
};
function deadlineOf(item, { t = fmt, now = Date.now(), clock = 'hub' } = {}) {   // `clock`: whose time `now` is — 'hub' (the server's, known) | 'device'
  if (!item || item.status !== 'open' || item.kind === 'notice' || item.clearedAt) return null;
  const marked = !!(item.action && item.action.late);   // the PRODUCER says the deadline passed and the card still answers
  const at = Number(item.expiresAt), from = Number(item.createdAt);
  if (!marked && !(Number.isFinite(at) && Number.isFinite(from) && at > from && at - from <= DEADLINE_LIVE_MS)) return null;
  const total = Number.isFinite(at) && Number.isFinite(from) ? at - from : 0;
  // B-ba7b (hardening): never more time left than the deadline's whole length. On the product's road the hub's `now` is noted
  // before any draw (setTodos → noteHubClock) and every createdAt is at or before it, so «now» does not fall before a card's
  // stamp — but a device clock that steps back between the note and a tick, or the 'device' clock (an older hub sends no `now`),
  // can: then «left» read past the whole length («61 sec left» for a 60 s ask). A card before its own stamp shows its whole
  // length, unmoving, until the stamp passes (scripts/test-deadline-clock.mjs)
  const left = Number.isFinite(at) ? (total > 0 ? Math.min(at - now, total) : at - now) : 0;
  const state = marked ? 'late' : left <= 0 ? 'due' : 'live';
  const lost = marked && item.action.restartLost === true;   // r8: a restart since — an Allow would mint nothing (r23); said, and not offered
  const dev = clock === 'device' ? '-device' : '';
  const text = state === 'live' ? t(DEADLINE_WORDS['live' + dev], { total: spanWords(total, t), left: spanWords(left, t) }) : t(DEADLINE_WORDS[lost ? 'late-lost' : state === 'due' ? 'due' + dev : state]);
  const short = state === 'live' ? t(DEADLINE_SHORT.live, { left: spanWords(left, t) }) : t(DEADLINE_SHORT[state]);
  return { at, from, left: Math.max(0, left), total, warn: state !== 'live' || left < DEADLINE_WARN_MS, state, text, short };
}

/** WHO MAY DECIDE (lane wake-approve-card — 主开发's ruling 2026-10-27: canDecide is an IDENTITY fact, never a VIEW fact).
 *  The person holding the owner's cookie decides from EVERY view they open — the live chat, a view-* history, a sub-*
 *  viewer: taking the buttons from a read-only view would cost the owner a door and fence nothing (the fence is the
 *  server's: the cookie + THE person verdict). One row per viewer ROLE an instance can have; `VIEWER_ROLE` is the role every
 *  page has today. 'viewer' is DEFERRED: no instance has a non-owner viewer (Clerk's allowlist names owners only;
 *  window-share shares desktop-app windows, never a chat) — the day one does, its row loses `deferred`, a page names it,
 *  and the card's false branch («waiting for the owner», no buttons) is what it sees. The census
 *  (scripts/test-wake-approve-card.mjs) fails a deferred row a page names, and a role no row declares. */
const VIEWERS = Object.freeze({
  owner: Object.freeze({ canDecide: true, how: 'the owner\'s cookie on this instance\'s page' }),
  viewer: Object.freeze({ canDecide: false, deferred: true, how: 'no instance has a non-owner viewer yet — Clerk\'s allowlist names owners only' }),
});
const VIEWER_ROLE = 'owner';
/** May a viewer of `role` decide? An unknown role may not (fail closed). */
function canDecide(role = VIEWER_ROLE) { const r = Object.prototype.hasOwnProperty.call(VIEWERS, role) ? VIEWERS[role] : null; return !!(r && r.canDecide); }

const pad2 = (n) => String(n).padStart(2, '0');
/** A decision's clock time on this device: «09:41» the same day as `now`, else «10/26 09:41». */
function clockWords(ts, now = Date.now()) {
  const d = new Date(Number(ts) || 0), n = new Date(Number(now) || 0);
  const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate() ? hm : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
}
/** clockWords' spellings as ONE RegExp source (B-81c4 — a reader that does not hold the page's `now`: an hour that ends past
 *  midnight is rightly «10/27 00:46», never a bare «00:46»): for an instant `ts` its two spellings, «HH:MM» or «M/D HH:MM», read
 *  off clockWords itself; with no `ts`, any instant's. */
function clockWordsPattern(ts) {
  if (ts == null) return '(?:\\d{1,2}/\\d{1,2} )?\\d\\d:\\d\\d';
  const bare = clockWords(ts, ts), dated = clockWords(ts, Number(ts) + 2 * 86400e3);
  return `(?:${dated.slice(0, dated.length - bare.length)})?${bare}`;
}
/** THE DECIDED STAMP (lane wake-approve-card, R1): a `decide: 'person'` row's item the owner decided ⇒ {verb, time, text}
 *  («approved by you», «09:41», «approved by you · 09:41»); anything else ⇒ null (its own words). The chat card's quiet
 *  line and the tray row (resolvedByText — the tray, the mini inbox, the For-you window) both say it: one spelling.
 *  «BY YOU» IS A FACT THE RECORD CARRIES (acceptance round 2): only an item the decide route resolved AFTER THE PERSON
 *  VERDICT — `resolvedFact: {decidedBy: 'person', decidedAt}` (channels-access) — says it, at that time; a record decided
 *  before the verdict stood (a bearer, a curl on the base route) or by any other road keeps its old words («approved»). */
/** THE STAMP'S WORDS per row (`stamp`; acceptance round 3 — 主开发: a held ask's record says «allowed by you · HH:MM», a paste
 *  request's «stored · HH:MM»): resolvedBy → the verb. A resolution the table does not name has no stamp (its own words). */
const STAMPS = Object.freeze({
  approve: Object.freeze({ allowed: i18nKey('approved by you'), denied: i18nKey('denied by you') }),
  allow: Object.freeze({ allowed: i18nKey('allowed by you'), 'allowed:late': i18nKey('let through once by you · waiting for it to run again'), always: i18nKey('always allowed by you'), denied: i18nKey('denied by you') }),   // r7c: a LATE Allow (`resolvedFact.late`) — the agent's next run of the command goes through once
  store: Object.freeze({ stored: i18nKey('stored'), denied: i18nKey('refused by you') }),
  storeUpdate: Object.freeze({ stored: i18nKey('stored'), denied: i18nKey('you said it still works') }),   // B-ab6c (主开发 r5287 must 3): an UPDATE ask's «It still works» — what the person pressed, never «refused»
  deliver: Object.freeze({ delivered: i18nKey('delivered by you'), discarded: i18nKey('discarded by you') }),   // r6: a held digest's Deliver / Discard
  grant: Object.freeze({ 'granted:once': i18nKey('allowed once by you'), 'granted:8h': i18nKey('allowed by you for 8 h'), 'granted:standing': i18nKey('allowed by you until you revoke it'), denied: i18nKey('denied by you') }),   // lane vault-standing-request: + a STANDING request's Allow   // r4: vault-grant-ask's three verbs — r6: keyed `granted:<grantedFor>` (the record's fact); an old `granted` (no duration) has no stamp — its own words, «allowed»
});
/** THE GRANT'S LIFE (lane wake-approve-card r6 — 主开发: «a card's state follows the grant's life»; the record was a decision
 *  log that never fell: «allowed by you for 8 h · 09:38» at +9 h, +3 d and after a lock). An agent's request for a stored
 *  secret answered with a grant (`resolvedBy: 'granted'`) → {state: 'live' | 'ended' | 'revoked', at, grantedFor, until}
 *  read off its RECORD: `resolvedFact.grantedFor` ('once' | '8h'; absent on a record from before the field ⇒ «allowed»),
 *  `until`, and the END the vault door writes (`endedAt` / `endedBy`: a lock, the entry's switch OFF = 'revoked', a
 *  once-grant's run, its time, a restart — src/server/vault-run-door.js grantEnded). Past `until` with no end written ⇒ ended
 *  at `until`. null for anything else. THE ONE READER of a grant's state for the card, the tray and the window (the use
 *  check's truth is the door's grant rows; at the vault-use-grants integration the store's verdict — report.md «As-built —
 *  integration note»). */
function grantLifeOf(item, now = Date.now()) {
  // the request's grant (`granted`) and the run card's «always» (`always`, its `alwaysFor` ttl) — the two grants a vault card makes
  const req = !!(item && item.action && item.action.type === 'vault-grant-ask' && item.resolvedBy === 'granted');
  const run = !!(item && item.action && item.action.type === 'vault-run-ask' && item.resolvedBy === 'always');
  if (!req && !run) return null;
  const f = item.resolvedFact && typeof item.resolvedFact === 'object' ? item.resolvedFact : {};
  const grantedFor = run ? (f.windowFor === '1h' ? 'window' : 'always') : f.grantedFor === 'once' || f.grantedFor === '8h' || f.grantedFor === 'standing' ? f.grantedFor : null;   // lane vault-standing-request: + 'standing' (no `until` — it lives until revoked); r7: + 'window' — the run card's «Allow for 1 hour» (an «always» record carrying `windowFor: '1h'` + its `until`)
  const until = Number(f.until) > 0 ? Number(f.until) : null;
  const endedAt = Number(f.endedAt) > 0 ? Number(f.endedAt) : null;
  if (endedAt && f.endedBy === 'revoked') return { state: 'revoked', at: endedAt, grantedFor, until };
  if (endedAt) return { state: 'ended', at: endedAt, grantedFor, until, by: String(f.endedBy || 'ended') };
  if (until && now >= until) return { state: 'ended', at: until, grantedFor, until, by: 'time' };
  return { state: 'live', at: null, grantedFor, until };
}
/** A row's own two verbs (`verbs` — the held digest's Deliver / Discard), or null (Approve / Deny). */
const verbsOf = (type) => (ROW_OF[type] && ROW_OF[type].verbs) || null;
const DECRYPTED_AFTER = i18nKey('decrypted — a Refuse came while it ran');   // B-0830 U3b r6282 (2)
const GRANT_VERB = Object.freeze({ '8h': i18nKey('allowed for 8 hours'), once: i18nKey('allowed once'), always: i18nKey('always allowed'), standing: i18nKey('allowed until revoked'), window: i18nKey('allowed this conversation for 1 hour') });
/** r7: a LIVE 1-hour window's record says its end and where it is taken back — the SAME words in the chat card, the tray and
 *  the For-you window (decidedStamp / settledWords both read grantWords) */
const WINDOW_BACK_WORDS = i18nKey('take it back in the Vault window');
/** A granted record in words, its life said: «allowed for 8 hours» / «allowed once» / «allowed» (no duration on the record),
 *  «allowed for 8 hours · ended 17:41», «allowed · revoked 17:41». → {verb, when, text, state} | null (not a grant). */
function grantWords(item, { t = fmt, now = Date.now() } = {}) {
  const life = grantLifeOf(item, now);
  if (!life) return null;
  if (life.state === 'revoked') { const verb = t(life.grantedFor === 'always' || life.grantedFor === 'window' ? GRANT_VERB[life.grantedFor] : 'allowed'), when = t('revoked {time}', { time: clockWords(life.at, now) }); return { verb, when, text: `${verb} · ${when}`, state: 'revoked' }; }
  const verb = t(GRANT_VERB[life.grantedFor] || 'allowed');
  if (life.state === 'ended') { const when = t('ended {time}', { time: clockWords(life.at, now) }); return { verb, when, text: `${verb} · ${when}`, state: 'ended' }; }
  if (life.grantedFor === 'window' && life.until) { const when = `${t('until {when}', { when: clockWords(life.until, now) })} · ${t(WINDOW_BACK_WORDS)}`; return { verb, when, text: `${verb} · ${when}`, state: 'live', window: true }; }   // r7: «allowed this conversation for 1 hour · until 10:41 · take it back in the Vault window»
  return { verb, when: null, text: verb, state: 'live' };
}
function decidedStamp(item, { t = fmt, now = Date.now() } = {}) {
  if (!item || item.status === 'open' || !item.action || !PERSON_DECIDES.includes(item.action.type)) return null;
  item = ruledOf(item);   // r8: a producer's outcome-in-the-fact settle reads as the ruled one
  const by = item.resolvedBy;
  const fact = item.resolvedFact && typeof item.resolvedFact === 'object' ? item.resolvedFact : null;
  // r6: a grant that ENDED (or was revoked) says so, whoever decided it — «allowed for 8 hours · ended 17:41»
  const gw = by === 'granted' || by === 'always' ? grantWords(item, { t, now }) : null;
  if (gw && gw.state !== 'live') return { verb: gw.verb, time: gw.when, text: gw.text, denied: false, ended: gw.state };
  if (gw && gw.window) return { verb: gw.verb, time: gw.when, text: gw.text, denied: false };   // r7: a live 1-hour window — its end and where to take it back, whoever pressed
  // B-0830 U3b (主开发 r6282 (2)): a DECRYPT card refused while its decrypt still ran — the decrypt landed after, and its asker was told
  // DECRYPTED: the person's own card reads what the agent was told (the end the paste door writes, endedBy 'decrypted')
  if (item.action.type === 'secret-request' && item.action.kind === 'decrypt' && fact && fact.endedBy === 'decrypted' && Number(fact.endedAt) > 0) { const verb = t(DECRYPTED_AFTER); const time = clockWords(Number(fact.endedAt), now); return { verb, time, text: `${verb} · ${time}`, denied: false }; }
  const kind = ROW_OF[item.action.type].stamp, words = (kind === 'store' && item.action.update ? STAMPS.storeUpdate : STAMPS[kind]) || STAMPS.approve;   // B-ab6c: an update ask's own words
  const key = by === 'granted' && fact && (fact.grantedFor === 'once' || fact.grantedFor === '8h' || fact.grantedFor === 'standing') ? `granted:${fact.grantedFor}` : by === 'allowed' && fact && fact.late === true ? 'allowed:late' : by;
  if (!Object.prototype.hasOwnProperty.call(words, key)) return null;
  if (!fact || fact.decidedBy !== 'person') return null;
  const verb = t(words[key]);
  const time = clockWords(Number(fact.decidedAt) || item.resolvedAt || item.createdAt, now);
  return { verb, time, text: `${verb} · ${time}`, denied: by === 'denied' || by === 'discarded' };   // `denied`: the card's quiet red
}
/** THE VAULT-RUN CARD (lane wake-approve-card r7 — the owner, 2026-10-27: «这个卡片的可读性很差», the run card was an English
 *  prose wall on a Chinese UI). The door writes `item.facts` (lane vault-agent-own's PURE `cardFactsOf`: {v, who, tool, cmd,
 *  folder, secrets, hosts, shape, always, templates, masking} — every reason a CODE from its closed tables, never a
 *  sentence); THIS is the ONE reader the tray row, the chat card and the For-you window word it through, in the viewer's
 *  language: a HEADLINE (who + verb + what), the COMMAND (its own box), ≤ 4 fact ROWS with the deciding fact FIRST and
 *  marked, the «Always» HINT (why it is not offered) and the FOLD's technical lines (the full path, the references, what
 *  «Always» remembers, the masking, the templates — never in the body). A value is SEGMENTS: {text} words, {mono} data (a
 *  path, a host, a variable), {aside} a parenthesis, {code} a code these tables have no words for — drawn monospace, never guessed into a
 *  sentence. null = no facts this client reads (v ≠ 1, another kind): the record's prose `detail`, exactly as before.
 *  r11 — ONE PRODUCER CONTRACT (主开发's ruling): vault-agent-own's vault-run.js `cardFactsOf` (+ the door's `whyAgain`) is the
 *  ONLY author of what a run card says; this model draws the facts as they carry them and nothing it reads elsewhere (no
 *  live session name — a fallback that reads the hub is a fact nobody produced): `who`; every clipped string's `<key>Cut`
 *  marker with its `<key>Full` chunks reassembled under the fold (r25's clipFold — a secret's name / entry / ref, an env
 *  name / value, the «Always» directive; r12: the working folder and the program's path; `whoCut` has no fold); `whyAgain` —
 *  the ONE dimension named. r12 — a `<key>Cut` that arrives WITHOUT its `<key>Full` is drawn as what it is — cut, the rest not
 *  available — never as «its whole value» (the acceptance: a producer rename showed a 2 000-character clip as whole, with
 *  its length); the card reads no field the producer does not emit (no `cmdLen`: a cut fold says «over N»). */
/** THE ONE BOUND of a run card's command (r8 — /var/tmp/vibespace-lanes/vault-card-contract.md, both lanes): the body shows
 *  ≤ RUN_CMD_BODY_MAX characters (a longer one: its start + «…», `cmdCut: true`), the fold holds the whole ≤ RUN_CMD_MAX
 *  (`cmdFull`); a longer whole is cut THERE and said — r9: the door sends the QUOTED argv (1 000 single quotes make a
 *  2 035-byte argv a 5 037-character cmd), so the fold can be cut: `cut` names cmdFull and the card's line states only a
 *  total it can prove (the whole fold's own length, else «over 4 096» — r12: never a `cmdLen`, a field no producer emits);
 *  every other facts string ≤ RUN_CMD_BODY_MAX.
 *  src/user-todos.js clips at the write (never throws); the door clips at the same bound. */
const RUN_CMD_BODY_MAX = 2000;
const RUN_CMD_MAX = 4096;
/** lane vault-standing-request: the run card's words beside «Always (this command)» — the SAME key the door's detail line uses
 *  (src/server/vault-run-door.js COMMAND_ALWAYS_LINE). */
const COMMAND_ALWAYS_WORDS = i18nKey('VibeSpace cannot see where this program sends the secret; «Always (this command)» means you trust this command itself. A changed program or script asks again.');
const RUN_ALWAYS_WHY = Object.freeze({   // = vault-run.js's ALWAYS_WHY (int-C: its export is the census's list)
  'destination-unknown': i18nKey('where it sends what it reads is unknown'),
  'program-writable': i18nKey('the program sits in a folder an agent can write'),
  'config-reads': i18nKey('it reads a config file this card cannot show'),
  'card-too-long': i18nKey('what it would run is too long to show on this card'),
  redirect: i18nKey('it follows redirects, so where it ends up is not known'),
  'brace-var': i18nKey('its address is built from a variable this card cannot read'),
  'opaque-route': i18nKey('it routes the connection somewhere its address does not say'),
  'agent-template': i18nKey('the template it fills in sits where an agent could have written it'),
});
const RUN_HOSTS_WHY = Object.freeze({   // = vault-run.js's HOSTS_WHY
  'tool-names-none': i18nKey('this tool does not say where it sends what it reads'),
  opaque: i18nKey('its route hides the host'),
  'config-driven': i18nKey('its config file decides'),
});
const RUN_MASKING = Object.freeze({   // = vault-run.js's MASKING — the sentence the run card said before r7
  'common-encodings': i18nKey('The output is scrubbed of the secret\'s common spellings; a command that re-encodes it can still show it — read the whole command before you allow it.'),
});
const RUN_SHAPE = Object.freeze({   // what «Always» remembers (the shape key's kind)
  tool: i18nKey('«Always» remembers the tool, its flags, the hosts and the secrets — its other arguments may change'),
  line: i18nKey('«Always» remembers this whole command line'),
});
const RUN_AS = Object.freeze({ file: i18nKey('file {name}'), arg: i18nKey('on the command line'), stdin: i18nKey('standard input') });   // env: the variable's own name
const RUN_WHY_AGAIN = Object.freeze({   // = vault-run.js's WHY_AGAIN (r11 — vault-agent-own r25 minor 6b): the ONE way a near-identical rerun differs from the command the owner let through late
  folder: i18nKey('it runs in another folder'),
  env: i18nKey('its environment variable {name} changed'),
  'secret-set': i18nKey('it uses another set of secrets'),
  'arg-order': i18nKey('its arguments are in another order'),
  'arg-space': i18nKey('its arguments are spaced differently'),
  args: i18nKey('its arguments changed'),
});
/** The fact row a reason is ABOUT — that row goes first, with the warning accent. */
const RUN_DECIDES = Object.freeze({ 'destination-unknown': 'hosts', redirect: 'hosts', 'brace-var': 'hosts', 'opaque-route': 'hosts', 'program-writable': 'program' });
const RUN_ROWS = Object.freeze(['hosts', 'program', 'folder', 'secrets']);
const RUN_LABEL = Object.freeze({ hosts: i18nKey('Sends to'), program: i18nKey('Program'), folder: i18nKey('Working folder'), secrets: i18nKey('Secrets') });
function runCardOf(item, { t = fmt } = {}) {
  if (item && item.action && item.action.type === 'vault-grant-ask') return standingCardOf(item, { t });   // lane vault-standing-request r2: an agent's standing request, drawn the same way
  if (item && item.action && item.action.type === 'vault-job-ask') return jobCardOf(item, { t });   // lane vault-job-approval (L2): a Background job's approval card, drawn from its facts the same way
  const f = item && item.action && item.action.type === 'vault-run-ask' && item.facts && typeof item.facts === 'object' && (item.facts.v === 1 || item.facts.v === 2) ? item.facts : null;   // r8: v 2 = vault-agent-own r23 (the chunked folds, env, the templates' text, the reason)
  if (!f) return null;
  const str = (x) => (typeof x === 'string' ? x : '');
  const joined = (x) => (Array.isArray(x) ? x.filter((c) => typeof c === 'string').join('') : str(x));
  // r11 (r25's clipFold): a clipped field → what the card's face draws (its clip + «…») and the WHOLE (its fold reassembled);
  // r12: `lost` — cut, and its fold did not arrive: `whole` is then the clip WITH its «…», never a whole it is not
  const wholeOf = (o, k) => {
    const x = o && typeof o === 'object' ? o : {}, raw = str(x[k]), cut = x[k + 'Cut'] === true, fold = cut ? joined(x[k + 'Full']) : '';
    const shown = cut && raw && !raw.endsWith('\u2026') ? raw + '\u2026' : raw;
    return { shown, whole: fold || (cut ? shown : raw), cut, lost: cut && !fold };
  };
  const LOST = i18nKey('(cut — the rest is not available)');
  const own = (table, code) => typeof code === 'string' && Object.prototype.hasOwnProperty.call(table, code);
  const said = (table, code) => (own(table, code) ? [{ text: t(table[code]) }] : code ? [{ code: String(code) }] : []);
  const list = (xs) => xs.flatMap((x, k) => (k ? [{ text: t(', ') }, ...x] : x));
  const tool = f.tool && typeof f.tool === 'object' ? f.tool : {};
  const folderW = wholeOf(f, 'folder'), tailW = wholeOf(tool, 'pathTail'), pathW0 = wholeOf(tool, 'path');   // r12: the producer folds both (clipFold) like an env value
  // r13 (r27 folds a long path ONCE): a program inside the working folder carries only its tail past the folder (`pathTail`) — its
  // whole is the folder's whole + '/' + the tail; either fold missing ⇒ cut, the rest not available
  const pathW = pathW0.cut && typeof tool.pathTail === 'string' ? (folderW.lost || tailW.lost ? { ...pathW0, whole: pathW0.shown, lost: true } : { shown: pathW0.shown, whole: folderW.whole + '/' + tailW.whole, cut: true, lost: false }) : pathW0;
  const folder = folderW.whole;
  const asOf = (a) => {
    const kind = a && typeof a === 'object' ? str(a.kind) : '', name = a && typeof a === 'object' ? str(a.name) : '';
    if (kind === 'env') return [{ mono: name }];
    return own(RUN_AS, kind) ? [{ text: t(RUN_AS[kind], { name }) }] : kind ? [{ code: kind }] : [];
  };
  // the secrets by their ENTRY (`entry`, the door's grouping key): «Router 账号 · 用户名» and «Router 账号 · 密码» are ONE entry
  // «Router 账号 → ROUTER_USER、ROUTER_PASS» — its name the head the Vault window's «entry · field» names share (the full names
  // and references: the fold)
  const secrets = (Array.isArray(f.secrets) ? f.secrets : []).filter((s) => s && typeof s === 'object');
  const headOf = (n) => { const cut = n.indexOf(' · '); return cut > 0 ? n.slice(0, cut) : n; };
  const groups = [];
  for (const s of secrets) {
    const name = wholeOf(s, 'name').shown || wholeOf(s, 'ref').shown, key = wholeOf(s, 'entry').whole || headOf(name);
    let g = groups.find((x) => x.key === key);
    if (!g) groups.push(g = { key, names: [], as: [], note: '' });
    g.names.push(name); g.as.push(asOf(s.as));
    if (!g.note && typeof s.note === 'string' && s.note) g.note = wholeOf(s, 'note').shown;   // lane vault-entry-description r2: what the entry is for
  }
  const entryName = (g) => (g.names.length === 1 ? g.names[0] : g.names.every((n) => headOf(n) === headOf(g.names[0])) ? headOf(g.names[0]) : g.names.join(t(', ')));
  const who = wholeOf(f, 'who').shown || t('An agent'), toolName = str(tool.name) || pathW.shown;   // r11: the facts' own `who` — never the record's live session name
  const headline = groups.length ? t('{who} wants to run {tool} with “{entries}”', { who, tool: toolName, entries: groups.map(entryName).join(t(', ')) }) : t('{who} wants to run {tool}', { who, tool: toolName });
  const a = f.always && typeof f.always === 'object' ? f.always : {};
  const h = f.hosts && typeof f.hosts === 'object' ? f.hosts : {};
  const hosts = (Array.isArray(h.list) ? h.list : []).filter((x) => typeof x === 'string' && x);
  const known = h.known === true && hosts.length > 0;
  const hostWhy = own(RUN_HOSTS_WHY, h.why) ? [{ text: t('unknown ({why})', { why: t(RUN_HOSTS_WHY[h.why]) }) }] : h.why ? [{ text: t('unknown') }, { text: ' ' }, { code: String(h.why) }] : [{ text: t('unknown') }];
  const path = pathW.whole || toolName;
  const rel0 = folder && path.startsWith(folder + '/') ? path.slice(folder.length + 1) : path;
  const rel = rel0.length > RUN_CMD_BODY_MAX ? rel0.slice(0, RUN_CMD_BODY_MAX) + '\u2026' : rel0;   // r12: the program relative to the WHOLE folder (a long folder's tail named: «evil-tail/run.sh»)
  const longAside = (w) => (!w.cut ? [] : [w.lost ? { aside: t(LOST) } : { aside: t('(shortened — the whole path is under “{fold}”)', { fold: t('Technical details') }), long: true }]);   // r17: `long` — the card's own «shortened» (the strip says its own: runStripOf)
  const decides = a.offered === true ? null : RUN_DECIDES[a.why] || null;
  const lines = {
    hosts: [known ? list(hosts.map((x) => [{ mono: x }])) : hostWhy],
    program: [[{ mono: rel, ...(rel0 !== rel ? { whole: rel0 } : {}) }, ...(rel0 !== rel || (pathW.lost && rel0 === path) ? longAside(pathW) : []), ...(tool.writable === true ? [{ aside: t('(in a folder an agent can write)') }] : [])]],
    folder: [[{ mono: folderW.shown }, ...longAside(folderW)]],   // r12: a long folder's clip on the face, said; the whole under the fold
    secrets: groups.flatMap((g) => [[{ text: entryName(g) }, { text: ' → ' }, ...list(g.as.filter((x) => x.length))], ...(g.note ? [[{ aside: t('What it is: {note}', { note: g.note }) }]] : [])]),   // r2: its description under it
  };
  const rows = [...(decides ? [decides] : []), ...RUN_ROWS.filter((k) => k !== decides)]
    .filter((k) => k !== 'folder' || folder).filter((k) => k !== 'secrets' || groups.length)
    .map((key) => ({ key, label: t(RUN_LABEL[key]), lines: lines[key], warn: key === decides || (key === 'hosts' && !known) }));
  // lane vault-standing-request r5 (the r4 acceptance, MINOR 1 — «a card never offers or describes what its door refuses»): a
  // LATE card (or one whose «Always» the door withdrew) has no «Always» — so no «Always (this command)» words, and the base's
  // «No «Always»: <why>» line is back; the same rule as heldAnswers / the window's actions
  const act = (item && item.action) || {};
  const alwaysGone = act.late === true || act.always === false;
  const cmdA = !alwaysGone && a.command && typeof a.command === 'object' && a.command.offered === true ? a.command : null;   // lane vault-standing-request: «Always (this command)» — the plain words beside it
  // lane vault-standing-request r4 (B) + r5 (the r4 acceptance's MAJOR — the words lived only in the hint, which every client HIDES
  // beside a hosts «Always»): the scopes of its OWN this «Always» REPLACES, on every entry (vault-run-door changeFactsOf) — drawn
  // on the card's OWN row above the answers (`changes`), whatever the hint does; none ⇒ it only adds (no line). A decided card
  // and one whose «Always» is gone draw none (nothing will be written by it); a card drawn again says so (`facts.redrawn`) —
  // r6 (the r5 review F1): only while its «Always» is there — the mark says what an «Always» would write changed, so a card
  // drawn again that then goes LATE (Allow once / Deny) says nothing of it
  const chs = (x) => (x && Array.isArray(x.changes) ? x.changes.filter((c) => c && typeof c === 'object' && str(c.scope)) : []);
  const open = !item.status || item.status === 'open';
  const chList = !open || alwaysGone ? [] : cmdA ? chs(cmdA) : a.offered === true ? chs(a) : [];
  // r7: «Allow for 1 hour» — only on an OPEN card the door marked (`action.window`), never a late one (a late card offers neither
  // answer that writes); its row says what the press writes, and the window of its own it replaces
  const win = open && act.late !== true && act.window === true && f.window && typeof f.window === 'object' && f.window.offered === true ? f.window : null;
  const winLines = win ? windowWords(win, t) : [];
  const winOff = open && act.late !== true && !win && f.window && typeof f.window === 'object' && Array.isArray(f.window.excepted) ? f.window.excepted.filter((x) => typeof x === 'string' && x) : [];   // r8: why there is none (除了)
  const redrawn = open && (!alwaysGone || !!win) && f.redrawn && typeof f.redrawn === 'object' && Number(f.redrawn.at) > 0 ? t(REDRAWN_WORDS, { time: clockWords(Number(f.redrawn.at)) }) : null;   // r7: while ANY answer that writes is there
  const changes = chList.length || winLines.length || redrawn ? { lines: [...chList.map((c) => [{ text: changeWords(c, t) }]), ...winLines.map((x) => [{ text: x }])], redrawn } : null;
  const hint = cmdA ? [{ mono: str(cmdA.words) ? String(cmdA.words) : '' }, { text: ` — ${t(COMMAND_ALWAYS_WORDS)}` }] : a.offered === true ? null : [{ text: t('No «Always»: {why}', { why: own(RUN_ALWAYS_WHY, a.why) ? t(RUN_ALWAYS_WHY[a.why]) : '' }).replace(/[:：]\s*$/, (m) => m.trimEnd()) }, ...(a.why && !own(RUN_ALWAYS_WHY, a.why) ? [{ code: String(a.why) }] : []), ...(str(a.directive) ? [{ mono: wholeOf(a, 'directive').shown }] : [])];
  const templates = (Array.isArray(f.templates) ? f.templates : []).filter((x) => x && typeof x === 'object');
  // r8 (a store clips and says, never throws): a command longer than the body's RUN_CMD_BODY_MAX — `cmd` its start, `cmdCut`,
  // the whole (≤ RUN_CMD_MAX) in `cmdFull` (chunks — r23's shape; the store folds an older producer's the same way); the body
  // SAYS it is a cut (drawn with «…») and the fold holds it all, reassembled
  const full = f.cmdCut === true && joined(f.cmdFull) ? joined(f.cmdFull) : null;
  // r9 (a store never states a length it cannot prove — the acceptance: a 2 035-byte argv with 1 000 quotes is a 5 037-char
  // quoted cmd; the store kept 4 096 and the line said «命令共 4096 个字符 … 完整命令在「技术细节」里»): the fold is CUT when a
  // store cut it (`cut` names cmdFull); the total is the chunks' sum only while the fold is whole — a cut fold says «over {max}»
  // r12: no `cmdLen` — no producer emits one (the acceptance: r11's «cut at K» branch was reached only by a hand-built field)
  const foldCut = !!full && Array.isArray(f.cut) && f.cut.includes('cmdFull');
  const total = !full || foldCut ? null : full.length;
  // r8: WHY IT ASKS (r23 `reason`): a secret another conversation stored, a value minted for one host that this run sends to another
  const rs = f.reason && typeof f.reason === 'object' ? f.reason : null;
  const away = (rs && Array.isArray(rs.away) ? rs.away : []).filter((x) => x && typeof x === 'object');
  // r9 (the acceptance: «是为 ? 生成的» — r23's fixture variant 1 has forHost null): a value minted for NO host says so in words
  const awayWords = (x) => {
    const to = x.unknown === true || !str(x.host) ? null : str(x.host), fh = str(x.forHost);
    if (!fh) return to ? t('is tied to no host — this run sends it to {to}', { to }) : t('is tied to no host — where this run sends it cannot be told');
    return to ? t('was minted for {host} — this run sends it to {to}', { host: fh, to }) : t('was minted for {host} — where this run sends it cannot be told', { host: fh });
  };
  const why = [...(rs && rs.notOwn === true ? [[{ text: t('it uses a secret another conversation stored') }]] : []),
    ...away.map((x) => { const rf = wholeOf(x, 'ref'); return [{ mono: rf.whole }, ...(rf.lost ? [{ aside: t(LOST) }] : []), { text: ' ' }, { text: awayWords(x) }]; })];   // r12: a long reference whole (r27's refFull)
  const cut = (Array.isArray(f.cut) ? f.cut : []).filter((x) => typeof x === 'string' && x).slice(0, 16);
  const env = (Array.isArray(f.env) ? f.env : []).filter((x) => x && typeof x === 'object' && str(x.name)).map((x) => ({ name: wholeOf(x, 'name').whole, value: wholeOf(x, 'value') }));   // r8: a run's plain (not secret) --env, when the door says it; r11: a clipped value is said and its whole is a box of its own
  const directive = wholeOf(a, 'directive');
  // r11: the ONE dimension a near-identical rerun differs in from the command let through late (the door's `whyAgain` {code, name})
  const wa = typeof f.whyAgain === 'string' ? { code: f.whyAgain } : f.whyAgain && typeof f.whyAgain === 'object' ? f.whyAgain : null;
  const AGAIN = i18nKey('Asked again — it differs from the command you let through: {why}');
  const again = !wa ? null : own(RUN_WHY_AGAIN, wa.code) ? [{ text: t(AGAIN, { why: wa.code === 'env' && !str(wa.name) ? t('an environment variable changed') : t(RUN_WHY_AGAIN[wa.code], { name: str(wa.name) }) }) }]
    : [{ text: t(AGAIN, { why: '' }).trimEnd() }, { text: ' ' }, { code: String(wa.code || '') }];   // a code this client has no words for: drawn as a code
  const fold = [
    ...(why.length ? [{ label: t('Why it asks'), lines: why }] : []),
    ...(full ? [{ label: foldCut ? t('Command (its first {n} characters)', { n: full.length }) : t('Whole command'), lines: [], cmd: full }] : []),
    ...(cut.length ? [{ label: t('Shortened'), lines: [[{ text: t('too long to keep whole, cut at the card\'s bound:') }, { text: ' ' }, ...list(cut.map((x) => [{ code: x }]))]] }] : []),
    pathW.cut && !pathW.lost ? { label: t(RUN_LABEL.program), lines: [], cmd: path } : { label: t(RUN_LABEL.program), lines: [[{ mono: path }, ...(pathW.lost ? [{ aside: t(LOST) }] : [])]] },   // r12: a long path WHOLE, in its own box
    ...(folderW.cut && !folderW.lost ? [{ label: t('Working folder (whole)'), lines: [], cmd: folderW.whole }] : []),   // r12: a long folder WHOLE (its tail is where the program runs)
    ...(env.length ? [{ label: t('Environment'), lines: env.map((x) => (x.value.lost ? [{ mono: `${x.name}=${x.value.whole}` }, { aside: t(LOST) }] : x.value.cut ? [{ mono: `${x.name}=` }, { aside: t('(its value is {n} characters — shortened on the card, the whole value below)', { n: x.value.whole.length }) }] : [{ mono: `${x.name}=${x.value.whole}` }])) }] : []),
    ...env.filter((x) => x.value.cut && !x.value.lost).map((x) => ({ label: t('{name} (its whole value)', { name: x.name }), lines: [], cmd: x.value.whole })),   // r11: a clipped env value WHOLE, in its own scrolling box (r12: only when its fold arrived)
    ...(secrets.length ? [{ label: t(RUN_LABEL.secrets), lines: secrets.map((s) => { const nm = wholeOf(s, 'name'), rf = wholeOf(s, 'ref'), en = wholeOf(s, 'entry'); return [{ text: nm.whole }, { text: ' — ' }, { mono: rf.whole }, { text: ' → ' }, ...asOf(s.as), ...(nm.lost || rf.lost || en.lost ? [{ aside: t(LOST) }] : nm.cut || rf.cut || en.cut ? [{ aside: t('(shortened on the card — whole here)') }] : [])]; }) }] : []),
    ...(directive.cut && !directive.lost ? [{ label: t('Its config directive (whole)'), lines: [], cmd: directive.whole }] : []),   // r11: the «Always» hint's directive, whole
    ...(known ? [{ label: t(RUN_LABEL.hosts), lines: hosts.map((x) => [{ mono: x }]) }] : []),
    ...(f.shape ? [{ label: t('Shape'), lines: [said(RUN_SHAPE, f.shape)] }] : []),
    ...(f.masking ? [{ label: t('Output'), lines: [said(RUN_MASKING, f.masking)] }] : []),
    ...(templates.length ? [{ label: t('Templates'), lines: templates.map((x) => [{ mono: str(x.label) }, { text: ' · ' + t('{n} bytes', { n: Number(x.bytes) || 0 }) + (x.shown === false ? ' · ' + t('not shown on this card') : '') }]) }] : []),
    ...templates.filter((x) => x.shown !== false && (str(x.text) || joined(x.textFull))).map((x) => ({ label: str(x.label) || t('Templates'), lines: [], cmd: joined(x.textFull) || str(x.text) })),   // r8: a template's text (its chunked fold reassembled — r23)
  ];
  const cmd0 = str(f.cmd), shown = full ? cmd0.replace(/\u2026$/, '').length : cmd0.length;
  const cmd = full && !/\u2026$/.test(cmd0) ? cmd0 + '\u2026' : cmd0;   // the body's cut is drawn as one
  const cutText = !full ? null : !foldCut ? cmdCutSays(t, total, shown)
    : t('The command is over {max} characters, so the whole command was not kept: see its run record in the Vault window. The card shows its first {m}.', { max: full.length, m: shown });   // r12: the cut point is what ARRIVED (the store's 4 096) — no producer states a total past it
  return { headline, cmd, cut: full ? { n: total, whole: !foldCut, shown, text: cutText } : null, stripCut: cmd.length > RUN_STRIP_SEG, again, rows, changes, output: f.masking ? said(RUN_MASKING, f.masking) : null, always: { offered: a.offered === true && !alwaysGone, hint }, window: win ? { offered: true, hint: [{ text: t(WINDOW_HINT_WORDS) }], short: [{ text: t(WINDOW_SHORT_WORDS) }], ...(win.turnBy && typeof win.turnBy === 'object' ? { by: [{ text: turnByWords(win.turnBy, t) }] } : {}), lines: winLines } : { offered: false, hint: null, ...(winOff.length ? { excepted: [{ text: t(WINDOW_EXCEPTED_WORDS, { entry: winOff.join('”, “') }) }] } : {}) }, fold };   // r7: `window` — «Allow for 1 hour» and its words; r8: `excepted` — why it is not offered
}
/** lane vault-standing-request r2 (VISUAL — 主开发's read of the standing card's shots: PROSE, the raw vault:// reference in
 *  its first line and half linkified on the phone; the run card already had the right shape): AN AGENT'S STANDING REQUEST
 *  drawn as the run card is — the door's `facts` (vault-run-door standingFactsOf: {v: 1, kind: 'standing', who, secret,
 *  purpose, ref, hosts, command, switchOn, replaces}) → the model runFactsHtml draws: a headline, LABEL ROWS (密钥 = the
 *  entry's NAME, 用途, 主机 or 命令, 运行 = the program, 期限 — a timed grant it replaces and a closed entry's switch said as
 *  marked rows) and ONE 技术细节 fold (the reference as code, the program / options / script paths, how it ends). No command
 *  box (it asks for a grant; nothing runs). null = no facts this client reads (a plain request, an older record): the prose. */
const STANDING_LABEL = Object.freeze({ secret: i18nKey('Secret'), purpose: i18nKey('Purpose'), hosts: i18nKey('Hosts'), command: i18nKey('Command'), program: i18nKey('Runs'), until: i18nKey('Until'), switch: i18nKey('Also') });
const STANDING_COMMAND_WORDS = i18nKey('VibeSpace cannot see where it sends the secret — Allow means you trust this command itself; a changed program or script asks again.');
// lane vault-standing-request r4 (THE ROOT MODEL): a write touches only the scopes it names — the card says each scope of its OWN it
// replaces (= vault-run-door REPLACES_LINE / REPLACES_NOEND_LINE / REPLACES_ENDED_LINE / ON_ENTRY_LINE / END_*)
const REPLACES_WORDS = i18nKey('This conversation holds {scope} until {when} — this replaces that grant: {scope} is then held {end}.');
const REPLACES_NOEND_WORDS = i18nKey('This conversation holds {scope} with no end — this replaces that grant: {scope} is then held {end}.');
const REPLACES_ENDED_WORDS = i18nKey('This conversation\'s grant for {scope} ended {when} — it stays ended; this grants {scope} anew, {end}.');
const ON_ENTRY_WORDS = i18nKey('On «{entry}»: {line}');
// r5: a card the press drew again (what its answer writes moved since it was shown) is MARKED — never the same face as before
// (= vault-run-door REDRAWN_LINE)
const REDRAWN_WORDS = i18nKey('Drawn again at {time}: what this answer writes changed since the card was first shown — read it again.');
// r7 (the owner 2026-10-31 «不清楚发往何处的话，就允许我直接给agent … 1个小时授权吧»): «ALLOW FOR 1 HOUR» — where the card has no hosts
// «Always», what the press writes (the card's own row) and the words beside it — r8: the door's facts.window is their ONLY home
// (the card's detail carries none: its own bound, never DETAIL_MAX), so the switch the press turns on is said here too
const WINDOW_WRITES_WORDS = i18nKey('«Allow for 1 hour»: this conversation will be able to use “{entry}” in any run until {until}.');
const WINDOW_REPLACES_WORDS = i18nKey('«Allow for 1 hour» replaces the 1-hour approval this conversation holds on “{entry}” until {when}: it then runs until {until}.');
const WINDOW_ENDED_WORDS = i18nKey('This conversation\'s 1-hour approval on “{entry}” ended {when} — «Allow for 1 hour» gives a new one, until {until}.');
const WINDOW_HINT_WORDS = i18nKey('For 1 hour this conversation uses this secret without asking; each use shows a notice (never filed in For you); then it asks again.');
// lane foryou-dock-layout (the owner 2026-11-02 «这个布局不太好» — the strip led with the hour's explanation, above who asks for
// what): the hour's consequence in its SHORTEST form — the ONE dim line under the strip's answers (the hour, this conversation:
// what the press carries); the long words (WINDOW_WRITES … WINDOW_SWITCH, the hint above) live in the button's title and the
// strip's one fold
const WINDOW_SHORT_WORDS = i18nKey('For 1 hour in this conversation: no more asking; a notice at each use; then it asks again');
const WINDOW_SWITCH_WORDS = i18nKey('«Allow for 1 hour» (with the second password) also turns on «Usable by agent runs» for this entry — it opens it for THIS conversation; any grants you paused stay paused.');
// r8 (主开发's acceptance of r7, the 除了 hazard): where the owner EXCEPTED this conversation from an entry's grant, no «Allow for
// 1 hour» (the press would have taken it out of 除了 for good) — the card says why (vault-run-door `facts.window.excepted`)
const WINDOW_EXCEPTED_WORDS = i18nKey('«Allow for 1 hour» is not offered: you excluded this conversation from “{entry}” in the Vault window.');
/** r7: the window's facts (vault-run-door windowFactsOf: {offered, until, entries, changes: [{entry, until, expired?}], r8:
 *  switchOn?}) → its lines. */
function windowWords(w, t = fmt) {
  const s = (x) => (typeof x === 'string' ? x : '');
  const until = clockWords(Number(w.until)), entries = (Array.isArray(w.entries) ? w.entries : []).filter((x) => typeof x === 'string' && x);
  return [t(WINDOW_WRITES_WORDS, { entry: entries.join('”, “'), until }),
    ...(Array.isArray(w.changes) ? w.changes : []).filter((c) => c && typeof c === 'object').map((c) => t(c.expired === true ? WINDOW_ENDED_WORDS : WINDOW_REPLACES_WORDS, { entry: s(c.entry), when: clockWords(Number(c.until)), until })),
    ...(w.switchOn === true ? [t(WINDOW_SWITCH_WORDS)] : []),   // r8: the switch it turns on (the detail used to say it)
    ...(w.turnBy && typeof w.turnBy === 'object' ? [turnByWords(w.turnBy, t)] : [])];   // B-d868: who started the turn asking (a card from before says nothing)
}
/** B-d868: who started the turn that asks — the door's kept fact (claude-stream-json `_turnBy`, read off the CLI's own record
 *  and the wrapper's stamp of a person's frame) in words; anything unproved says «not recorded», never «you» */
const TURN_BY_WORDS = Object.freeze({
  person: i18nKey('The turn running when this asked was started by you'),
  peer: i18nKey('The turn running when this asked was started by another session, «{name}»'),
  notification: i18nKey('The turn running when this asked was started by a VibeSpace notification ({name})'),
  group: i18nKey('The turn running when this asked was started by a group report'),
  task: i18nKey('The turn running when this asked was started by a background task finishing'),
  server: i18nKey('The turn running when this asked was started by a delivered message, not typed here'),
  unrecorded: i18nKey('Who started this turn is not recorded'),
});
const TURN_BY_BACKGROUND_WORDS = i18nKey('Who started this is not recorded: background work another turn started is still running');
function turnByWords(tb, t = fmt) {
  const by = tb && typeof tb.by === 'string' && Object.prototype.hasOwnProperty.call(TURN_BY_WORDS, tb.by) ? tb.by : 'unrecorded';
  const name = tb && typeof tb.name === 'string' && tb.name ? tb.name : '';
  if (by === 'unrecorded' && tb && tb.why === 'background') return t(TURN_BY_BACKGROUND_WORDS);
  return (by === 'peer' || by === 'notification') && !name ? t(by === 'peer' ? TURN_BY_WORDS.server : TURN_BY_WORDS.unrecorded) : t(TURN_BY_WORDS[by], { name });
}
const END_DAYS_WORDS = i18nKey('for {n} days'), END_HOURS_WORDS = i18nKey('for {n} hours'), END_NONE_WORDS = i18nKey('with no end');
/** One change (vault-run-door changeFactsOf: {scope, until, expired?, entry?, end: {days} | {hours} | {none}}) in words. */
function changeWords(c, t = fmt) {
  const s = (x) => (typeof x === 'string' ? x : '');
  const e = c.end && typeof c.end === 'object' ? c.end : {};
  const end = e.none === true ? t(END_NONE_WORDS) : Number(e.hours) > 0 ? t(END_HOURS_WORDS, { n: Number(e.hours) }) : t(END_DAYS_WORDS, { n: Number(e.days) > 0 ? Number(e.days) : 30 });
  const line = c.expired === true ? t(REPLACES_ENDED_WORDS, { scope: s(c.scope), when: clockWords(c.until), end }) : Number(c.until) > 0 ? t(REPLACES_WORDS, { scope: s(c.scope), when: clockWords(c.until), end }) : t(REPLACES_NOEND_WORDS, { scope: s(c.scope), end });
  return s(c.entry) ? t(ON_ENTRY_WORDS, { entry: s(c.entry), line }) : line;
}
const STANDING_SWITCH_WORDS = i18nKey('Allow also turns on «Usable by agent runs» for this entry — it opens it for THIS conversation; any grants you paused stay paused.');   // = vault-run-door STANDING_SWITCH_LINE
const STANDING_ENDS_WORDS = i18nKey('Until you revoke it — the same as «Who may use it…» on its row in ⚙ System ▸ Vault…, which lists it and takes it back. A lock does not end it (nothing runs while it is locked). Allow asks for the second password.');
// lane vault-job-approval (design-vault-service-secret L2 — B-a08e): A BACKGROUND JOB'S APPROVAL CARD, drawn from its FACTS (the
// door's closed codes and names — src/vault-job.js askCardOf; never a sentence from the server) in the viewer's language: who
// asks for which job and what its kind means, the secret (its Vault name, the fd its program reads), the program's and the
// script's real paths — «an agent can change it» a PLAIN line (design D1: a fact, never an alarm — no warn accent), the folder,
// where it sends (unknown), what a lock does; the command in its mono box (`cmd`), a long one whole under the fold (row B-60d4). No «Always»:
// 允许 / 拒绝 are its two verbs (user-todos-row heldAnswers). A record without facts v1 draws its prose (null).
/** a command longer than its card shows: by number, with the fold that holds the whole (the run card's and the job card's) */
function cmdCutSays(t, n, m) { return t('The command is {n} characters long; the card shows its first {m} — the whole command is under “{fold}”.', { n, m, fold: t('Technical details') }); }
const JOB_LABEL = Object.freeze({ job: i18nKey('Background job'), secret: i18nKey('Will use'), standing: i18nKey('Already allowed'), program: i18nKey('Program'), folder: i18nKey('Working folder'), masked: i18nKey('Not shown'), hosts: i18nKey('Sends to'), lock: i18nKey('When the vault locks') });
const JOB_KIND_WORDS = Object.freeze({
  service: i18nKey('a service — it starts again by itself when it stops, and after a VibeSpace restart once the vault is unlocked; each start gets the secret'),
  'service-never': i18nKey('a service that is not restarted by itself — each start gets the secret'),   // the facts' restart policy (src/vault-job.js askCardOf): every other policy restarts it at any exit
  cron: i18nKey('a scheduled job — each run on its schedule gets the secret'),
  task: i18nKey('a task — it runs once and gets the secret once'),
});
function jobCardOf(item, { t = fmt } = {}) {
  // stage L3's F1 (主开发 r2528): ONE card a JOB — the facts' v 2 (src/vault-job.js askCardOf): the job's own name first, what it will
  // use (each entry's Vault name; what is new since the person last saw the card marked) and what for, the entries that stand
  // already (which, since when); no value, no internal id (no job id, no vault reference, on the card's face or under its fold)
  const f = item && item.facts && typeof item.facts === 'object' && item.facts.v === 2 ? item.facts : null;
  if (!f) return null;
  const str = (x) => (typeof x === 'string' ? x : '');
  const o = (x) => (x && typeof x === 'object' ? x : {});
  // §93: the facts' job words are the door's — its name came through the engine's ONE accessor (labelOf) when the card was filed
  const said = o(f.job), prog = o(f.program), script = f.script && typeof f.script === 'object' && str(f.script.path) ? f.script : null;
  const entries = (Array.isArray(f.entries) ? f.entries : []).filter((e) => e && typeof e === 'object' && str(e.label));
  const standing = (Array.isArray(f.standing) ? f.standing : []).filter((e) => e && typeof e === 'object' && str(e.label));
  const kind0 = ['service', 'cron', 'task'].includes(said.kind) ? said.kind : 'task';
  const kind = kind0 === 'service' && said.restart === 'never' ? 'service-never' : kind0;
  const title = str(said.name), who = str(f.who);   // an unknown asker: its own headline (a sentence without it)
  const names = entries.map((e) => `«${str(e.label)}»`).join(', ');
  const vars = entries.map((e) => str(e.var)).filter(Boolean).join(', ');
  // row B-60d4: the command WHOLE — `command` is its start (with the cut mark when there is more), `commandRest` what follows; the box draws
  // the start and says by number that it is one, the fold holds every character. A card filed before says that the rest is not there
  const start = str(f.command), rest = (Array.isArray(f.commandRest) ? f.commandRest : []).filter((x) => typeof x === 'string').join('');
  const head = rest ? start.replace(/\u2026$/, '') : start, whole = head + rest, lost = f.whole !== true && [start, str(f.folder), str(prog.path), script ? str(script.path) : ''].some((s) => s.length >= 400 && s.endsWith('\u2026'));
  const cut = rest ? { n: whole.length, whole: true, shown: head.length, text: cmdCutSays(t, whole.length, head.length) }
    : lost ? { n: null, whole: false, shown: start.length - 1, text: t('(cut — the rest is not available)') } : null;
  const whenOf = (ms) => { const d = new Date(Number(ms)); return Number.isFinite(d.getTime()) ? `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC` : ''; };   // the instant as the card's prose says it (UTC) — no clock built by hand in the bundle (test-ui-language ⑦)
  const rows = [
    { key: 'job', lines: [[{ text: title }], [{ text: t(JOB_KIND_WORDS[kind]) }]] },
    // `strip` (the second adversarial read): the conversation's dock draws a card's strip — every secret and the program ride it
    // too (n = its first n lines), so Allow is never offered there without naming what and who
    { key: 'secret', strip: entries.length, lines: [...entries.map((e) => [{ text: str(e.label) }, ...(e.new === true ? [{ text: ' ' }, { aside: t('new since you last saw this card') }] : [])]), [{ text: t('its program reads each once from the descriptor its variable names ({vars}) — never from its environment, its command line or a file', { vars }) }]] },
    ...(standing.length ? [{ key: 'standing', lines: standing.map((e) => [{ text: str(e.label) }, ...(Number(e.since) > 0 && whenOf(e.since) ? [{ text: ' ' }, { aside: t('since {when}', { when: whenOf(e.since) }) }] : [])]) }] : []),
    { key: 'program', strip: 4, lines: [[{ mono: str(prog.path) }], ...(prog.unread === true ? [[{ text: t('Its file facts could not be read in time — counted as a program an agent can change.') }]] : prog.unparsed === true ? [[{ text: t("The program it starts could not be read from the command's words — counted as one an agent can change.") }]] : prog.writable === true ? [[{ text: t('An agent can change this program.') }]] : []),
      ...(script ? [[{ mono: str(script.path) }], ...(script.unread === true ? [[{ text: t('Its file facts could not be read in time — counted as a script an agent can change.') }]] : script.writable === true ? [[{ text: t('An agent can change this script.') }]] : [])] : []),
      ...(f.held === true ? [[{ text: t('A file read for an earlier card did not reply; until it does or the hub restarts, every card says its file facts could not be read.') }]] : [])] },   // r1042 item 3: an earlier read holds the door's one slot
    { key: 'folder', lines: [[{ mono: str(f.folder) }]] },
    // row B-60d4: what a mask covers is said by number, on the strip too (a row that warns is always drawn there)
    ...(Number(f.hidden) > 0 ? [{ key: 'masked', warn: true, lines: [[{ text: t('{n} characters, masked because they look like a secret. Ask the conversation that set the job up what they are before you allow it.', { n: Number(f.hidden) }) }]] }] : []),
    // stage L3's F12 (design §4 T6 — open, the owner accepted it ON CONDITION that the card says it): what the program writes to its
    // own files, config, databases and caches is not protected
    { key: 'hosts', lines: [[{ text: t('unknown — VibeSpace cannot read where a program connects') }], [{ text: t('What the program writes to its own files, config, databases and caches is not protected — an agent can read them.') }]] },
    { key: 'lock', lines: [[{ text: t('it keeps running; a new start waits for the unlock. A value the program has read cannot be taken back — rotate the key at its provider to end it') }], [{ text: t("Taking it back — ✕ on a secret's Vault row, or on the job card for all of them — stops it at once.") }]] },
  ].map((r) => ({ key: r.key, label: t(JOB_LABEL[r.key]), lines: r.lines, warn: r.warn === true, ...(r.strip ? { strip: r.strip } : {}) }));
  return { headline: who ? t('Background job «{name}» asks to use {secrets} — set up by {who}', { name: title, secrets: names, who }) : t('Background job «{name}» asks to use {secrets}', { name: title, secrets: names }), cmd: start, cut, stripCut: whole.length > RUN_STRIP_SEG, again: null, rows, changes: null, always: { offered: false, hint: null }, fold: rest ? [{ label: t('Whole command'), lines: [], cmd: whole }] : [] };
}
function standingCardOf(item, { t = fmt } = {}) {
  const f = item && item.action && item.action.type === 'vault-grant-ask' && item.facts && typeof item.facts === 'object' && item.facts.v === 1 && item.facts.kind === 'standing' ? item.facts : null;
  if (!f) return null;
  const str = (x) => (typeof x === 'string' ? x : '');
  const who = str(f.who) || t('An agent'), secret = str(f.secret) || t('a stored secret');
  const hosts = (Array.isArray(f.hosts) ? f.hosts : []).filter((h) => h && typeof h === 'object' && str(h.host));
  const c = f.command && typeof f.command === 'object' && str(f.command.program) ? f.command : null;
  const pre = c && Array.isArray(c.pre) ? c.pre.filter((w) => typeof w === 'string' && w) : [];
  const chs = (Array.isArray(f.changes) ? f.changes : []).filter((x) => x && typeof x === 'object' && str(x.scope));   // r4 (B): the scopes of its own this Allow replaces
  const rows = [
    { key: 'secret', lines: [[{ text: secret }]] },
    ...(str(f.purpose) ? [{ key: 'purpose', lines: [[{ text: str(f.purpose) }]] }] : []),
    ...(hosts.length ? [{ key: 'hosts', lines: hosts.map((h) => [{ mono: str(h.host) }, ...(str(h.tool) ? [{ text: ' ' }, { aside: t('(via {tool})', { tool: str(h.tool) }) }] : [])]) }] : []),
    ...(c ? [{ key: 'command', lines: [[{ mono: str(c.words) }], [{ text: t(STANDING_COMMAND_WORDS) }]] }, { key: 'program', lines: [[{ mono: str(c.program) }]] }] : []),
    { key: 'until', lines: [[{ text: t('until you revoke it') }], ...chs.map((c) => [{ text: changeWords(c, t) }])], warn: chs.length > 0 },
    ...(f.switchOn === true ? [{ key: 'switch', lines: [[{ text: t(STANDING_SWITCH_WORDS) }]], warn: true }] : []),
  ].map((r) => ({ key: r.key, label: t(STANDING_LABEL[r.key]), lines: r.lines, warn: !!r.warn }));
  const fold = [
    ...(str(f.ref) ? [{ label: t('Reference'), lines: [[{ code: str(f.ref) }]] }] : []),   // a vault reference is never a link: code, under the fold
    ...(c ? [{ label: t('Program'), lines: [[{ mono: str(c.program) }]] }, ...(pre.length ? [{ label: t('Options'), lines: [[{ mono: pre.join(' ') }]] }] : []), { label: t('Script'), lines: [[{ mono: str(c.script) }]] }] : []),
    { label: t('How it ends'), lines: [[{ text: t(STANDING_ENDS_WORDS) }]] },
  ];
  const open = !item.status || item.status === 'open';
  const redrawn = open && f.redrawn && typeof f.redrawn === 'object' && Number(f.redrawn.at) > 0 ? t(REDRAWN_WORDS, { time: clockWords(Number(f.redrawn.at)) }) : null;   // r5: its change lines are its «until» row; a card drawn again is marked
  return { headline: t('{who} asks for a standing grant on “{secret}”', { who, secret }), cmd: '', cut: null, again: null, rows, changes: redrawn ? { lines: [], redrawn } : null, always: { offered: false, hint: null }, fold };
}
/** lane needs-card-tail r15 (the r14 acceptance — the strip offered «Always let this conversation use it (these hosts)» for a run
 *  ask with the hosts, the warning row, the «asked again» line and the cut hidden: A PRESS POINT NEVER SENDS A SCOPE IT DOES NOT
 *  SHOW): WHAT THE STRIP SAYS BEFORE IT ANSWERS — the facts an answer decides on, from THE card's model (`card` = runCardOf):
 *  the hosts row (or its «unknown (why)»), every warning row, the «asked again» line, the command's cut, in the card's order.
 *  r16 (the r15 acceptance: twelve hosts hid a SHORT writable-program warning and the «asked again» line, and the strip still
 *  offered Allow once): THE BOUND IS THE HOSTS ROW'S ALONE — the hosts drawn whole (wrapped, never an ellipsis) while their words
 *  fit RUN_STRIP_MAX characters ⇒ `fits`, every answer the card offers; else the row says they are on its card (`out`) and
 *  «Always» is the card's. Every warning row and the «asked again» line are ALWAYS drawn — short by construction: a value past
 *  RUN_STRIP_SEG characters keeps its tail (where a path ends is what runs), the line past RUN_STRIP_LINE its head — so the
 *  answers that need no hosts (Allow once / Deny) stand beside every warning. THE RULE for any row the strip comes to draw:
 *  only the hosts have a bound; a row that warns, or explains what a writing answer does, is always drawn (short by
 *  construction). → null (no card) | {rows, again, cut, fits} */
const RUN_STRIP_MAX = 200, RUN_STRIP_SEG = 60, RUN_STRIP_LINE = 160;
function runStripOf(card, { t = (s) => s } = {}) {
  if (!card) return null;
  const words = (segs) => segs.map((x) => (x.code != null ? x.code : x.mono != null ? x.mono : x.aside != null ? ' ' + x.aside : x.text || '')).join('');
  // r17 (the r16 acceptance: a writable program's path past RUN_CMD_BODY_MAX — the card draws its HEAD + «…» — drew a middle
  // slice «…aaaa…» on the strip, no program name, nothing saying it was cut, beside Allow once): a value keeps the tail of the
  // ORIGINAL (`whole`, the card's own value when it is its head) and the strip SAYS it was shortened — its own words in place
  // of the card's «under Technical details» (`long`), once a line
  const shortSaid = { aside: t('(shortened — the whole is on its card)') };
  const short = (segs) => {
    const out = []; let said = false;
    for (const x of segs) {
      if (x.long) { if (!said) out.push(shortSaid); said = true; continue; }
      const k = x.code != null ? 'code' : x.mono != null ? 'mono' : null;
      if (!k) { out.push(x); continue; }
      const { whole, ...y } = x, v = whole != null ? whole : x[k];
      if (v.length <= RUN_STRIP_SEG) { out.push({ ...y, [k]: v }); continue; }
      out.push({ ...y, [k]: '\u2026' + v.slice(-(RUN_STRIP_SEG - 1)) });
      if (!said) out.push(shortSaid); said = true;
    }
    return out;
  };
  const hosts = card.rows.find((r) => r.key === 'hosts');
  const fits = !hosts || hosts.label.length + 1 + hosts.lines.map(words).join(', ').length <= RUN_STRIP_MAX;
  const rows = card.rows.filter((r) => r.key === 'hosts' || r.warn || r.strip > 0).map((r) => (r.key === 'hosts' ? { ...r, out: !fits } : { ...r, lines: (r.strip > 0 ? r.lines.slice(0, r.strip) : r.lines).map(short) }));   // lane vault-job-approval: + a row the card marks for its strip (`strip`: its first n lines)
  const again = card.again && words(card.again).length > RUN_STRIP_LINE ? [{ text: words(card.again).slice(0, RUN_STRIP_LINE - 1) + '\u2026' }] : card.again;
  // row B-60d4: a command (a run's or a job's) past the strip's own length may be cut there (one line; three on a phone): `may` — its card shows more of it than
  // the strip, so the words stand unless the strip measured it whole (chat-needs-card _dockCut); `lost` — its card has not the whole either
  return { rows, again, cut: !!card.cut || card.stripCut === true, may: !card.cut && card.stripCut === true, lost: !!card.cut && card.cut.whole === false, fits };
}
/** r9 (a store says when it DROPS): a run card whose facts the store dropped files a stub `{dropped, cut: ['facts']}` (no `v` —
 *  runCardOf reads it as no facts: the prose, as before) and its card says so in ONE line above the text. → words | null */
const FACTS_DROPPED_WORDS = Object.freeze({ 'too-large': i18nKey('The facts were too large to keep — the card shows its text only'), 'not-an-object': i18nKey('The facts could not be read — the card shows its text only') });
function factsDroppedWords(item, { t = fmt } = {}) {
  const f = item && item.facts;
  if (!f || typeof f !== 'object' || typeof f.dropped !== 'string') return null;
  return t(Object.prototype.hasOwnProperty.call(FACTS_DROPPED_WORDS, f.dropped) ? FACTS_DROPPED_WORDS[f.dropped] : FACTS_DROPPED_WORDS['not-an-object']);
}
/** THE DECISION CARD'S MODEL (lane wake-approve-card) — `item` → {state, buttons, stamp, waiting}:
 *   'filed'         open, and this viewer may decide ⇒ buttons ['approve', 'deny'] (the row's own verbs — the tray's route)
 *   'waiting-owner' open, and this viewer may NOT (canDecide false) ⇒ NO buttons, `waiting` = the words it reads instead
 *   'approved' / 'denied' — decided; `stamp` = decidedStamp (a person row) or the settled verb
 *   'expired' / 'withdrawn' / 'settled' — over without a decision; never a button
 *   'ended' / 'revoked' — r6: a grant whose life is over (grantLifeOf: past its end, a lock, its one use / revoked) */
function decisionCard(item, { role = VIEWER_ROLE, t = fmt, now = Date.now() } = {}) {
  const it = ruledOf(item) || {};
  if (it.status === 'open') {
    return canDecide(role)
      ? { state: 'filed', buttons: ['approve', 'deny'], stamp: null, waiting: null }
      : { state: 'waiting-owner', buttons: [], stamp: null, waiting: t('waiting for the owner — answer it in the conversation or in For you') };
  }
  const st = decidedStamp(it, { t, now });
  const by = it.resolvedBy;
  const life = by === 'granted' || by === 'always' ? grantLifeOf(it, now) : null;   // r6: a grant's card follows its LIFE — 'ended' / 'revoked', never 'approved' for ever
  const state = life && life.state !== 'live' ? life.state : by === 'allowed' || by === 'always' || by === 'stored' || by === 'granted' || by === 'delivered' ? 'approved' : by === 'denied' || by === 'discarded' ? 'denied' : (by === 'expired' || by === 'ask-expired') ? 'expired' : by === 'agent' ? 'withdrawn' : 'settled';
  return { state, buttons: [], stamp: st ? st.text : settledWords(it, t), waiting: null };
}

/** WHERE an item IS shown and answered — read off its registry row (acceptance round 3, #5: the hub told an agent its
 *  `--notice` was «on the card in this conversation»; a notice has no card). `x` = an action TYPE (a producer that knows
 *  the row it files) or the filed ITEM. 'card' = the chat's needs card draws it (its verbs, and the tray's) · 'tray' = no
 *  conversation's chat draws it (filed under a group key with no `about`, a global producer) — the tray only · 'window' =
 *  its own buttons are the For-you window's (card: 'inbox-window') · 'owner' = another card in the chat (or its own form)
 *  answers it — `on` names it · 'notice' = no card, nothing to answer (the tray's Notices). */
function surfaceOf(x) {
  const ofRow = (r, about = false) => {
    if (!r.chat) return { at: 'owner', kind: r.kind || null, on: r.on || null };
    if (r.card === 'inbox-window') return { at: 'window', kind: r.kind || 'check', on: null };
    return { at: r.scope === 'group' && !about ? 'tray' : 'card', kind: r.kind || 'check', on: null };
  };
  if (typeof x === 'string') return ROW_OF[x] ? ofRow(ROW_OF[x]) : { at: 'card', kind: 'check', on: null };
  if (!x || typeof x !== 'object' || x.kind === 'notice') return { at: 'notice', kind: null, on: null };
  const type = !x.jobId && x.action && typeof x.action.type === 'string' ? x.action.type : '';
  if (type && ROW_OF[type]) return ofRow(ROW_OF[type], typeof x.about === 'string' && !!x.about);
  const n = needOf(x);
  if (!n) return { at: 'notice', kind: null, on: null };
  const o = (x.jobId ? BY_ORIGIN.jobs : BY_ORIGIN[x.origin]) || {};
  if (!n.card) return { at: 'owner', kind: n.kind || null, on: o.on || null };
  return { at: o.scope === 'global' ? 'tray' : 'card', kind: n.kind || 'check', on: null };
}
/** THE AGENT'S LINE after a filing, one per surface (the hub's words — a CLI prints it as it stands). */
const FILED = Object.freeze({
  card: 'Filed for you: {what} — answer it on the card in this conversation or in {tray}',
  tray: 'Filed for you: {what} — answer it in {tray}',
  window: 'Filed for you: {what} — answer it in the For-you window (open it from {tray})',
  owner: 'Filed for you — answer it on {on} or in {tray}',
  notice: 'Filed as a notice — it shows in {tray}\'s Notices, no answer needed',
});
/** `x` = the row's action TYPE or the filed ITEM (surfaceOf); `tray` = owner-facts' tray words. */
function filedLine(x, id, tray = null) {
  const s = surfaceOf(x);
  const where = (tray && typeof tray.name === 'string' && tray.name) || 'the For-you tray';
  return fmt(FILED[s.at], { what: fmt(ONE[KINDS.includes(s.kind) ? s.kind : 'check']), tray: where, on: s.on || 'its own card in this conversation' }) + (id ? ` (${id})` : '');
}

/** THE DIALOG A ROW DECLARES IT OPENS (`opens`, lane lg-remote-hardening): the jump opens it for the item's subject — a
 *  registry read, never a type-literal branch (§78). → {dialog, hostId, name} | null */
const OPENS = Object.freeze(['host-key-dialog']);
function opensOf(item) {
  const a = item && item.action && typeof item.action === 'object' ? item.action : null;
  const r = a ? ROW_OF[a.type] : null;
  if (!r || !OPENS.includes(r.opens) || typeof a.hostId !== 'string' || !a.hostId) return null;
  const p = item.i18n && item.i18n.text && item.i18n.text.params;
  return { dialog: r.opens, hostId: a.hostId, name: (p && typeof p.machine === 'string' && p.machine) || a.hostId };
}

/** A row's OWN buttons (lane queued-is-not-woke): [{answer, label, title, door: 'jump'}] | null — and the one line drawn under
 *  them. Every surface draws and runs them from these fields (no branch on a type). */
/** THOSE AN ITEM IS ABOUT, one flat field each (an action holds no list): `m1: '<id>|<key>|<name>'` → [{ id, key, name }] in their order; the name is last, for it may hold the sign itself */
const eachOf = (letter, action) => (action && typeof action === 'object' ? Object.keys(action) : []).filter((k) => new RegExp(`^${letter}\\d+$`).test(k)).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))).map((k) => { const [id, key, ...name] = String(action[k]).split('|'); return { id, key: key || '', name: name.join('|') }; }).filter((m) => m.key);
const eachField = (m) => `${m.id}|${m.key}|${m.name}`;
function buttonsOf(type, action = null) {
  const r = ROW_OF[type]; if (!r) return null; const own = Array.isArray(r.buttons) && r.buttons.length ? r.buttons : null; if (!r.each) return own;
  // …or one for each of those the item is about (`each.of`: the letter their fields begin with, eachOf below; `params` for the words): without the item there is none to name
  const made = eachOf(r.each.of, action).map((m) => ({ answer: `${r.each.answer}:${m.id}`, label: r.each.label, title: r.each.title, door: r.each.door, params: { name: m.name || m.key } }));
  return made.length || own ? [...made, ...(own || [])] : null;
}
function buttonsNoteOf(type) { const r = ROW_OF[type]; return r && typeof r.note === 'string' ? r.note : ''; }

/** THE HEADS a system producer files as `sessionName` (lane ui-language, the walk's chat-cards-3: «Manage Agents» stood
 *  English on a Chinese card). The STORE keeps the producer's English — the page words it HERE, at display, through t();
 *  a head no live conversation owns and this table does not hold is printed as filed. test-ui-language ⑥ reds a literal
 *  sessionName head anywhere in src/ that this table does not hold — a new producer adds its row here. */
const FORYOU_HEADS = Object.freeze({
  'Channels': i18nKey('Channels'),
  'Connections': i18nKey('Connections'),   // row B-2565 U2: a declared connection's sign-in card
  'Vault': i18nKey('Vault'),
  'Password': i18nKey('Password'),   // row B-bc56: no password is set
  'Agent browser': i18nKey('Agent browser'),
  'Machines': i18nKey('Machines'),
  'Manage Agents': i18nKey('Manage agents'),
  'Storage': i18nKey('Storage'),
  'Paired frontends': i18nKey('Paired frontends'),   // row B-3dc8 P2 U2b: a pairing request's pointer
  'Voice input · Dropline': i18nKey('Voice input · Dropline'),
  'VibeSpace integration': i18nKey('VibeSpace integration'),
  'Usage': i18nKey('Usage'),
  'Spending': i18nKey('Spending'),
  'Public URLs (frp)': i18nKey('Public URLs (frp)'),
  'Plugins': i18nKey('Plugins'),
  'Page security': i18nKey('Page security'),
  'Migrations': i18nKey('Migrations'),
  'Memory': i18nKey('Memory'),
  'LLM plugin': i18nKey('LLM plugin'),
  'HTTPS': i18nKey('HTTPS'),
  'For you': i18nKey('For you'),
  'Apps': i18nKey('Apps'),
  'Agent feedback': i18nKey('Agent feedback'),
  'Task Groups': i18nKey('Task Groups'), // lane bl-windows: the store held unread (src/server/task-groups-wiring.js)
  'File watches': i18nKey('File watches'), // lane bl-loop-b (the 2026-11-19 hotfix): the machine's limit of file watches reached (src/watch-door.js)
  'Agent messages': i18nKey('Agent messages'),   // B-e3fe follow-up: the unreadable record of waiting messages
  'Background Work': i18nKey('Background Work'),   // B-2566's remainder: the «results wait for a machine» item (src/server/jobs-wiring.js noticeMachineAway)
  'This VibeSpace': i18nKey('This VibeSpace'),   // 主开发 r19339: a public address without a sign-in (src/server/instance-url.js noteOpen)
  'Sign-in record': i18nKey('Sign-in record'),   // B-dc3f (3): the sign-in record's copy on the network home folder refused or waiting (src/auth.js _noticeWitness)
});
/** The words of a filed head, in the reader's language (an unknown head = itself). */
function headWordOf(name, t) { return typeof name === 'string' && Object.prototype.hasOwnProperty.call(FORYOU_HEADS, name) ? t(FORYOU_HEADS[name]) : name; }

module.exports = {
  AGENT_UPDATE_PRESS_WORDS,   // device-update unit 3: «Try once more» refused, its sentence by code
  RECEIPT_MARKS, receiptWords,   // r5176 (4)
  recordTail, savingWords, isSaving, savingRefusal,   // B-574d
  hideSaysOf, hidWordsOf, isAsked, wrapsWhole, wayOf,   // .468
  arrivalWords,
  PAGE_TYPES, PAGE_CARDS, pageCardOf, vaultCardOf, PARKED_ASK_TYPES, isParkedAsk, FORYOU_HEADS, headWordOf, eachOf, eachField, buttonsOf, buttonsNoteOf, OPENS, opensOf, endWordsOf, lastsOf, plainWordsOf, onScreen, isLoud, ROWS, ROW_OF, CHECK_AGAIN_TYPES, ANSWERS, CARDS, ACTION_IDENTITY, WAIT_ACTIONS, CARD_ACTION_TYPES, ANSWER_ACTION_TYPES, KINDS, KIND_WORDS: ONE, SURFACES, BY_TYPE, BY_ORIGIN, IDENTITY_FIELDS, SKEW_MS, FILED_WINDOW_MS, needOf, needsOf, recordsOf, placementOf, flowPlan, drawnAt, filingIndex, filingLine, turnSpan, dockWords, dockOf, newestFirst, announceWords, settledWords, surfaceOf, FILED, filedLine, PERSON_DECIDES, DECISION_ROWS, DECISION_ENDS, endsOf, STAMPS, isDecisionRow, offersClosers, CLOSERS, HIDDEN_BY, POINTER_ROWS, isPointer, isHidden, PRODUCER_ROWS, isProducerClosed, producerRefusal, closersOf, expiryWords, VIEWERS, VIEWER_ROLE, canDecide, clockWords, clockWordsPattern, decidedStamp, decisionCard, grantLifeOf, grantWords, verbsOf, runCardOf, standingCardOf, runStripOf, RUN_STRIP_MAX, factsDroppedWords, FACTS_DROPPED_WORDS, RUN_ALWAYS_WHY, RUN_WHY_AGAIN, RUN_HOSTS_WHY, RUN_MASKING, RUN_SHAPE, RUN_CMD_BODY_MAX, RUN_CMD_MAX, deadlineOf, DEADLINE_WORDS, DEADLINE_LIVE_MS, DEADLINE_WARN_MS, OUTCOME_ENDS, endOf, ruledOf, doorOf, STORED_WORDS_LEGACY
};
