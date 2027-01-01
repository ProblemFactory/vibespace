// A DESKTOP'S RECORD — PURE (imports nothing; CJS so the server's layout-sync belt and the fast suite require it and
// esbuild bundles it into the client). inc-mun7qjmw-iksh (userW, 2026-09-29): a page builds a desktop's windows
// only the first time it is switched to, so for a desktop never visited since the page loaded the page holds NONE of
// its windows — its record lives only in the desktop manager's cache (`_savedStates`, a copy of the server's record).
// A drag onto that desktop rebuilt the cached record from the windows the page had built there (the moved one) and
// the next autosave sent it: the server replaced the desktop's record and its other windows were gone (HR 3 → 1).
//
// THE RULE this module owns: a desktop's cached record is a VIEW of the server's record plus what this page has
// built; a write to it MERGES — the windows the page has not built stay exactly as the record holds them; a move
// adds the moved window to its target and removes it from its source, and touches nothing else.
//
//   mergeDesktopRecord({record, built, add, remove}) → a NEW record (inputs never mutated)
//     record  the held record ({windows, grid, …}); every non-window field is carried as it is
//     built   the page's captures of the windows it holds on that desktop — a window present in the record AND here
//             takes the page's capture WHOLE, in the record's place (the capture is complete: a field it lacks, e.g.
//             a tab chain the window left, is gone on purpose); one only here is appended, in `built` order
//     add     entries to add (a move's window); appended after `built`, or replace an entry with the same id
//     remove  window ids to drop (a move's source, a closed window, a window the page tried to build and could not)
//   Order: the record's order is kept; new windows go at the end. An entry with no id is kept as it is.
//   IDENTITY IS NEVER FORGOTTEN (lane layout-stale-record-sync, the owner 2026-10-22 «我的工作桌面里的窗口怎么突然都没了»): a
//   chat / terminal window built from a record knows WHO it is only when its attach answers (`app.sessions` has it then) —
//   a capture in between carried no serverSessionId / backendSessionId and took the record's place WHOLE: a phone that
//   woke and saved within a second wrote 工作's five windows nameless, and every desktop that booted on that record built
//   none of them. keepIdentity(prev, next): a captured entry keeps each IDENTITY field it lacks (and its openSpec's
//   backendSessionId) from the record's entry of the same session; a capture that names ANOTHER session keeps its own.
//   keepIdentities(prevList, nextList) does it per id (the server's write, ws-handler layout-sync).
//   A WINDOW NEVER LOSES ITS NAME (lane layout-stopped-window, the owner 2026-10-30 «我的个人桌面丢了很多窗口»): the resume-all
//   after a hub restart opened each stopped conversation in a NEW window (a new winId), titled with the bare name and with no
//   identity until its create answered; resume placement captured it into its desktop's record IN PLACE of the named entry it
//   replaced, and the per-id carry above had nothing to match — 个人 was written with seven of its eleven windows nameless
//   (09:18:22) and the next page dropped them as 'unbuilt' (09:19:35, 11 → 4). keepNames({prev, next, evidence}) → {windows,
//   carried, withheld} is the writer's rule for a NEW entry (an id `prev` does not hold) that names no conversation and no
//   server session (isNameless): it takes the name of the named entry this write drops that it replaced — the evidence entry
//   whose `by` names it, else the ONE dropped entry of its name (namesOf: the title without its " — <cwd>" tail, and the
//   openSpec's name; one-to-one, two windows of one name are never guessed) — and with none it is left out of THIS write
//   (`withheld`, said by the writer). carryName(from, next) copies the conversation (backend, the id, claudeSessionId, cwd)
//   AND ITS HOST (r2, the CS-separation law: hostOf(from) — the recipe's host, else the entry's own `hostId` — written as the
//   entry's `hostId`; keepIdentity carries it with the conversation it names), never the old window's server session or
//   openSpec. mergeDesktopRecord's `replaced` ([[newId, oldId]]) is the client's twin: a moved window that `replaces` an
//   entry takes that entry's name in the held record.
//   A POSITION IS NEVER LOST BY A VIEWPORT THAT CANNOT SEE IT (lane phone-resume-keeps-layout, userW 2026-11-05 — after a hub
//   restart his PHONE accepted «Resume all» first: each stopped conversation reopened in a NEW window, the desktops' rows were
//   retired in its favour, and the phone, which owns no desktop geometry, wrote eleven desktops' records with no box at all):
//   a newcomer that `replaced` a row with no box of its own takes that row's place — its ARRANGEMENT (carryPlace: the box, z,
//   maximize / minimize / snap) and its seat in the row's tab group (every chain of the record names the newcomer where it named
//   the row). hasBox(w) = the row holds a desktop position (gridBounds).
//   THE WAY BACK (r3 — a window saved nameless is a «Session unavailable» tile): namedTwinIn(list, entry) finds, in another
//   record of its desktop (a rollback point's), the entry that names a conversation for the same slot — the same id, else the
//   ONE session entry of its name; the server's /api/layout-history answers the newest point that holds one (its `pick`).
//
//   shrinkVerdict({prev, next, evidence, alive, min, recent}) — the SERVER BELT (ws-handler layout-sync): a sync
//     that drops ≥ `min` (2) windows of the stored record that nothing explains is refused for that desktop. A drop
//     is explained by the client's own evidence (a close / a move / a replace / a window it tried to build and could
//     not, listed in the sync's `evidence`) or by the window's session being gone (a chat/terminal window whose
//     `serverSessionId` is no longer alive). The count is of windows LOST, not the net size: 3 windows replaced by 3
//     others still loses 3. `recent` = the ids ANOTHER client added to the record lately: an unexplained drop of ONE
//     of them is refused (verify r1 — the client wrote from a base older than the arrival); named in `arrived`.
//     A PAGE'S FAILURE IS NOT THE WORKSPACE'S TRUTH (lane layout-stale-record-sync): 'unbuilt' explains no window whose
//     session is ALIVE (sessionOf: its serverSessionId, else the server session its openSpec attaches to) unless another
//     window of the record still shows that session — such a drop is refused at ANY count and named in `unexplained`
//     (`live` lists them): the woken desktops of 00:17 / 00:19 sent 工作 with its five live windows dropped as 'unbuilt'.
//     UNBUILT IS NOT DROPPED (lane layout-stopped-window): nor a SESSION window whose session is stopped, unknown or nameless —
//     a page that cannot build it shows it as a placeholder until the person closes it; dropped as 'unbuilt' it is refused at
//     ANY count and named in `unbuilt` (09:19:35: 个人 11 → 4 with seven 'unbuilt'). A duplicate (another entry still shows
//     its session) still leaves; a window that is no session stays explained by 'unbuilt'.
//     A DUPLICATE IS EXPLAINED WHEREVER IT IS SHOWN (userW inc-mw1ogdno-5jny, 2.369.374 — a warn toast every 500 ms: one live
//     conversation listed under THREE desktops' records, three window ids; the page showed it on X, settled desktop V's copy as a
//     duplicate and dropped it as 'unbuilt'; `nextSessions` saw only V's own record, so the drop was «1 LIVE», refused, the
//     page re-sent the same drop — 222 refusals in 130 s). The page's evidence for a copy it settled because it already shows
//     that session under another window names that window: {id, why: 'dup', by}. The drop is explained when `by` is a window of
//     the record written (`next`) or of ANY other desktop's stored record (`elsewhere`, the server hands every other desktop's
//     windows) that shows the SAME server session (shownBy); a 'dup' whose `by` shows nothing of it is refused at ANY count
//     and named in `dup` — a duplicate is never a word the page may say about a window it simply lost.
//     DEDUP NEVER REMOVES A WINDOW SOMEONE IS LOOKING AT (the r1 acceptance: page A's dedup wrote page B's window of the same
//     conversation away and the relay closed it in front of B's person): the VERDICT is the hub's — it sees every client.
//     `showing(sid)` = ANOTHER connected client has that session attached (it shows it in some window — which one the hub cannot
//     tell, so the rule is the safe superset); then no copy of it leaves as 'dup' — refused, named in `dup` and in `shown`.
//     WHO IS LOOKING IS A FACT ABOUT THE PAGE, NOT A STATE OF ITS SOCKET (the r2 acceptance: a page whose socket was down — a
//     backgrounded phone, a sleeping laptop, every page during a hub restart — was not counted; another page's dedup was
//     accepted and the first page's reconnect re-read closed the window it was showing): the hub cannot know a page it cannot
//     hear, so the page's own knowledge answers — every dedup the hub accepts is TRACED beside the desktop's record
//     (noteDupsLeft → `desktops[id].dupsLeft`, persisted, relayed with every write of that desktop and read back by every
//     re-read): a page that SHOWS a window the trace names never closes it for that record — it keeps it and lists it again
//     in its next save (the hub learns it; the trace forgets an id a write lists again). No clock: a timed grace on a closed
//     socket was measured and dropped (r3) — the page's own earlier socket (a reload) blocked its own cleanup for the grace.
//     THE TRACE IS A FACT ABOUT THE RECORD (r4 K/M): an id the record lists is never in it, whoever wrote the record (the
//     layout-sync write here, and persistence.js writeLayouts — THE CHOKE POINT every other road goes through: the restore of
//     one desktop or all, an import); only a 'dup' drop ever enters it, and a window that leaves by a person's act (evidence
//     'closed' / 'moved' / 'replaced' — a kill closes its window) leaves it in that same write: a person's close is never
//     undone by another page's keep. It is NEVER cut by count: an entry leaves when its id is listed again, by a person's
//     act, or when its conversation ENDS (`alive(sid)` false — r5 N: the hub's end seam, a kill; a STOPPED conversation's
//     window is read-only history a page still shows, and one the hub has not adopted yet after a restart is not known gone —
//     both stay) — never cut by count (r3's newest-50 cap closed the 51st copy).
//     POSITIONS ARE NEVER DROPPED WITHOUT A MOVE (lane phone-resume-keeps-layout): a write that loses a row's desktop position is
//     refused at ANY count, named in `unplaced` (and in `unexplained` — the page reconciles as for any refusal): a row it keeps
//     (the same id) with no box where the record had one; a row it drops for a window that takes its place (evidence 'replaced' /
//     'dup' whose `by` is a row of the write) when that window holds no box; a row with a box it drops as 'closed' while a NEW row
//     of the same write names the same conversation with none (the resume that re-minted a held row on a phone — 11:30:40). A
//     move takes the row away whole (its position with it) and is no drop of a position. A guest of a tab group with no box
//     carries its frame's (no strip while the head keeps its box or was never placed — r3 C2; the head is judged as any row).
//     `refused` (r3 C1) = the [newcomer, kept row] pairs the sender was refused for: that newcomer written again with no box
//     beside the placed row is the same refusal; `newcomers` = each `unplaced` row's boxless newcomers in this write (the
//     hub remembers them per socket).
//   noteDupsLeft(trace, {left, listed, gone, alive, at}) → the trace after a write: the copies it let go ([{id, by, sid}])
//     noted [{id, by, sid, at}] (newest last), every id it lists or `gone` names forgotten, every entry whose `sid` is no
//     longer alive forgotten (an entry with no sid — an r3 trace — is judged by the first two alone).
//   chainsAgree(next, prev) → {ok, reason: 'chain-disagrees', rows} — A WRITE NEVER MAKES A RECORD'S ROWS DISAGREE ABOUT A
//     CHAIN (the r2 acceptance: a refused dedup's re-send paired the proposer's shrunk host chain [h, g] with the copy's
//     restored guest row [h, s, g] — accepted, and every page ungrouped the copy's window): a row whose chain names a member
//     the record holds, whose own row's chain has other members (or none), disagrees. `rows` = the rows of `next` that
//     disagree and did not in `prev` (a disagreement already stored is the record's, carried — a write never fixes what its
//     page did not build); a member the record does not hold is a chain waiting for it (layout.js pendingChainOf), not one.
//
//   duplicatesOf({records, shown, live}) — ONE CONVERSATION, ONE WINDOW ENTRY (the same incident's writer — session-lifecycle's
//     attachSession found an open conversation only among the windows the page had BUILT, so a sidebar click of a conversation
//     whose window waits on a desktop not visited since the page loaded opened a SECOND window, on the desktop on show — twice
//     over reloads made three entries): `shown` = Map(server session → the window id this page shows it in); every entry of
//     `records` ({desk → record or window list}, or a Map) that lists one of those sessions under ANOTHER window id is a duplicate — [{desk, id, by, sid}].
//     The page drops each from its record with evidence {id, why: 'dup', by} (the dedup is its own evidence, never a silent
//     delete); the window the person sees is the one that stays. r10: an entry is a duplicate by THE ONE COPY VERDICT — the
//     session its own door attaches (doorSessionOf against `live`) is one `shown` names — and it leaves by the name the hub
//     checks a 'dup' by (its sessionOf, shown too: shrinkVerdict, unchanged). THE SURVIVOR KEEPS THE POSITION (lane
//     phone-resume-keeps-layout): a copy with a box retired in favour of a window whose row holds none (a phone's capture) hands
//     it its arrangement — `carry` (carryPlace's fields); the page writes it into the survivor's row.
//
//   refusalKey({desktopId, reason, unexplained, fields, windows, base}) / refusalStorm(memory, {who, desktopId, key, now}) —
//     A REFUSAL IS SAID ONCE (the same incident): a refusal's identity is its desktop, its reason and what it refused (the drop
//     set, the fields moved, the base). THE SERVER NEVER ANSWERS A STORM: the same key from the same client within STORM_MS
//     (10 s) of its last one is a repeat — not answered, counted (`answer: false`); a different key, an accepted write
//     (stormEnd) or STORM_MS of quiet (stormSweep) ENDS the storm, returned once as {who, desktopId, key, count, firstAt,
//     lastAt} for one journal line. The page's twin (desktop-manager.js onSyncRefused) keys its breaker the same way.
//
//   staleVerdict({writes, who, storedAt, base}) — THE STALENESS GATE (lane layout-stale-record-sync, §6b guard 11): a
//     record never goes backwards. Every write names `base` — the server stamp (`updatedAt`) of the newest record of that
//     desktop its writer had seen; the server refuses ('stale') a write whose base is older than the newest record
//     ANOTHER writer stored (foreignStamp: the stored record unless this writer wrote it, then the newest write before it
//     that is not this writer's — `writes` = [{who, at, replaced}], oldest first) and answers the record kept; the
//     writer adopts it (onSyncRefused) and re-sends from it. A write naming no base (an older bundle) is not judged.
//
//   captureForViewport({held, built, viewport}) — ARRANGEMENT IS THE VIEWPORT'S, MEMBERSHIP IS THE WORKSPACE'S (lane
//     phone-arrangement-local, owner 2026-10-13 "不能根治吗"): a phone's switcher tap raised the tapped window's z on the
//     phone, its save carried that z (and a phone-born window's full-screen box) into the desktop's record and every
//     desktop restacked. A `phone` client's capture keeps the ARRANGEMENT fields of each window it built exactly as the
//     held record has them (a window the record does not hold — born on the phone — gets no box: every desktop that
//     builds it places it by its own default, on top: z = max(held z) + 1, neither maximized nor minimized); everything
//     else (openSpec, title, chain…) is the page's. A `desktop` client's capture is returned as it is. Its record-level
//     twin is PHONE_KEEPS (every record field outside the workspace — the grid, the chrome, the preference, derived from
//     LAYERS): recordFor / presetState carry them from the held record verbatim on a phone (lane layout-layers-p1 — before
//     it a phone wrote its own theme / fonts / bars, which the server half below now refuses).
//
//   placeholderBoxes(n) — A DESKTOP WHOSE ROWS HAVE NO POSITION SAYS SO IN ITS PREVIEW (lane phone-resume-keeps-layout — «初始化之后
//     desktop preview 里没有正确 preview 出从来没有被加载过的 desktop 的窗口»: the preview drew `gridBounds` only, so a desktop whose
//     rows a phone had written without boxes drew nothing): the boxes a preview draws for `n` rows without one — a cascade from the
//     top-left, at most PLACEHOLDER_MAX of them (the count badge says the rest); a visit lays them out and saves positions.
//
//   desktopChanges(prev, next) — the rollback point's "what changed next" (routes/persistence.js LAYOUT ROLLBACK
//     POINTS): per desktop whose window set changed, [name, before, after] — "HR 3 → 1".
//
//   THE LAYER LAW (design q-039 P0, the owner 2026-10-14 「彻底根治这类问题」; docs/kb-design-lessons.md §6b item 10) — ONE
//     layout document, every field of it owned by exactly ONE layer. Each bug of the .264 / .268 / .273 class was "whose
//     field is this?" answered by a per-field special case; LAYERS answers it once, as data, and a field no row names is
//     RED (test-desktop-record §8's census of the real document shape and of every key layout.js captures).
//       workspace    the one truth every viewport reads and writes: which windows, their identity and content (openSpec,
//                    title, paths, the tab chain — one unit, see below), the document's desktops / presets / current
//       arrangement  the DESKTOP viewport's, synced between desktops: z, box, maximize / minimize / snap, the grid
//       chrome       a device's own furniture, applied by the desktop class only: the sidebar, the bars (taskbarHeight and
//                    the toolbar scale are one class since 2.252.2 — both broadcast live, before the desktop gate)
//       preference   legacy per-user settings riding the record (settings one day): theme, fonts — a desktop reads them at
//                    the boot only; customGrids (a document field) is read by the grid dialog, never by a record's apply
//       meta         protocol stamps, never state: the writer's viewport, the server's updatedAt / seq, the sync's evidence
//     A phone's own arrangement (its window on show, its switcher order) is local — sessionStorage / memory — and never in
//     the document; the desktop's `_activeId` is not synced either (§6c). The tab chain is applied as ONE record by the
//     chain machinery (§6b guard 6: `active` stays this page's on an in-place apply) and a phone carries the split it
//     cannot display by applying it, because its capture writes the chain it holds (captureForViewport carries top-level
//     keys only) — so the chain's active / layout / split stay with its members until the write half carries them.
//     layerOf(field) → the layer's name, or null. A chain key is spelled 'tabChain.<key>'.
//
//   applyForViewport(viewportClass, record, {source, writer}) → {membership, arrangement, chrome, preference} — THE READ
//     HALF: what of a record THIS page applies, taken by every read site of src/lib/layout.js BEFORE it touches the page
//     (the live record / the reconnect's re-read, the boot's restore and a desktop switch's, a preset the person loads).
//     `source` 'remote' | 'boot' | 'preset'; `writer` = layout-model.js writerClass(msg) for a remote record (a re-read is
//     the record on disk taken whole ⇒ 'desktop'), else the record's own stamp.
//         reader   source                          membership  arrangement               chrome  preference
//         phone    remote · boot · preset          ✓           the minimize only (guard 5)  —       —
//         desktop  remote, a desktop-class writer  ✓           ✓                         ✓       —
//         desktop  remote, a phone writer (live)   ✓           —                         —       —
//         desktop  boot (taken whole)              ✓           ✓                         ✓       ✓
//         desktop  preset                          ✓           ✓                         —       —
//     A phone shows a desktop's minimize (guard 5: a state a client cannot display it still carries — the window hidden,
//     listed under Minimized) and nothing else of the arrangement; a desktop never takes a live phone record's arrangement
//     or chrome (guard 10 — the retired `membershipOnly`); a preset never opens a sidebar nor changes a theme.
//       membership   {windows: [each entry's workspace fields]} — always; an arrangement field is not in it
//       arrangement  null | {grid, windows: {id → fields}} — a desktop's carries EVERY arrangement key (undefined when the
//                    entry lacks it), a phone's the minimize keys only and no grid: `'k' in a` reads "this page applies k"
//       chrome / preference  null | the record's fields of that layer it holds (a present key stays present: an explicit
//                    `toolbarScale: null` is the sender's reset)
//     arrangementFor(layers, entry) → the arrangement fields of one entry this page applies, or null.
//
//   layerGate(stamp, held, next) → {ok: true} | {ok: false, reason: 'cross-layer', fields, windows} — THE SERVER HALF (design
//     q-039 P1, lane layout-layers-p1; ws-handler layout-sync asks it right after the shrink belt): a `phone`-stamped record
//     may change the WORKSPACE only. Every arrangement / chrome / preference field it carries must equal the held record's —
//     each window the held record holds (ARRANGEMENT) and each record field (PHONE_KEEPS); else the server refuses it whatever
//     bundle sent it (an old phone tab, a new bug) and the sender reconciles by the shrink belt's protocol. Compared as the
//     readers read them: a legacy spelling is its canonical's (z/zIndex, min/isMinimized, snap/isSnapped,
//     snapBounds/preSnapBounds), an absent flag is false and an absent value null, a toolbar scale within 0.02 of 1 is the
//     null the capture writes, numbers within guard 4's apply epsilon (0.002 — the gridBounds fractions) are equal. Not
//     judged: a `desktop` stamp, NO stamp (a pre-.264 sender = a desktop's, as before), no held record (a first write), a
//     window the held record does not hold (the workspace's news — a window born on the phone, a move's arrival), a field
//     no layer names (test-desktop-record §8's census reds it first). `fields` = the canonical names that moved, in table
//     order; `windows` = the ids whose arrangement moved.
'use strict';

const idOf = (w) => {
  if (!w || typeof w !== 'object') return null;
  const id = w.winId != null ? w.winId : w.id;
  return id == null || id === '' ? null : String(id);
};

const listOf = (x) => (Array.isArray(x) ? x : []);

/** The server session a chat / terminal entry names: its live attach, else the one its openSpec attaches to; null for
 *  any other window. */
const sessionOf = (w) => {
  if (!w || typeof w !== 'object' || (w.type !== 'chat' && w.type !== 'terminal')) return null;
  const spec = w.openSpec && typeof w.openSpec === 'object' && w.openSpec.action === 'attachSession' ? w.openSpec : null;
  const sid = w.serverSessionId || (spec && spec.serverId);
  return sid ? String(sid) : null;
};

/** What names a session window's conversation — kept from the record by a capture that does not know it (yet). */
const IDENTITY = ['serverSessionId', 'backend', 'backendSessionId', 'claudeSessionId', 'cwd'];
const blank = (v) => v == null || v === '';
/** The machine a session entry's conversation lives on (null = this hub): the host its recipe names, else the entry's own
 *  `hostId` — a window named before its create answered (a resume's birth name, a carried name) has no recipe yet (lane
 *  layout-stopped-window r2: the CS-separation law — the host is part of the name, never dropped). */
const hostOf = (w) => {
  if (!w || typeof w !== 'object' || (w.type !== 'chat' && w.type !== 'terminal')) return null;
  const spec = w.openSpec && typeof w.openSpec === 'object' ? w.openSpec : {};
  const h = !blank(spec.hostId) ? spec.hostId : w.hostId;
  return blank(h) ? null : String(h);
};

function keepIdentity(prev, next) {
  if (!prev || !next || typeof prev !== 'object' || typeof next !== 'object' || prev === next) return next;
  if ((prev.type !== 'chat' && prev.type !== 'terminal') || prev.type !== next.type) return next;
  const a = sessionOf(prev), b = sessionOf(next);
  if (a && b && a !== b) return next; // another session now (a resume, a re-attach): the identity is the capture's own
  let out = null;
  const put = (k, v) => { if (!out) out = { ...next }; out[k] = v; };
  for (const k of IDENTITY) if (blank(next[k]) && !blank(prev[k])) put(k, prev[k]);
  // the host rides WITH the conversation it names (lane layout-stopped-window r2): the same conversation, never another's
  if (blank(next.hostId) && !blank(prev.hostId) && conversationOf(out || next) === conversationOf(prev)) put('hostId', prev.hostId);
  const ps = prev.openSpec, ns = next.openSpec;
  if (ns && typeof ns === 'object' && ns.action === 'attachSession' && blank(ns.backendSessionId)
    && ps && typeof ps === 'object' && ps.action === 'attachSession' && !blank(ps.backendSessionId)) {
    const spec = { ...ns, backendSessionId: ps.backendSessionId };
    if (blank(ns.sessionKey) && !blank(ps.sessionKey)) spec.sessionKey = ps.sessionKey;
    put('openSpec', spec);
  }
  return out || next;
}

function keepIdentities(prevList, nextList) {
  const byId = new Map();
  for (const w of listOf(prevList)) { const id = idOf(w); if (id && !byId.has(id)) byId.set(id, w); }
  return listOf(nextList).map((w) => { const id = idOf(w); return id && byId.has(id) ? keepIdentity(byId.get(id), w) : w; });
}

/** A session window's entry (chat / terminal) — the windows a conversation names. */
const isSession = (w) => !!w && typeof w === 'object' && (w.type === 'chat' || w.type === 'terminal');
/** The conversation a session entry names (its id, else the one its openSpec names), or null. */
const conversationOf = (w) => {
  if (!isSession(w)) return null;
  const spec = w.openSpec && typeof w.openSpec === 'object' ? w.openSpec : {};
  const id = !blank(w.backendSessionId) ? w.backendSessionId : !blank(w.claudeSessionId) ? w.claudeSessionId : spec.backendSessionId;
  return blank(id) ? null : String(id);
};
/** A session entry nothing can rebuild: no conversation and no server session (the restore matches by one of them). */
const isNameless = (w) => isSession(w) && !conversationOf(w) && !sessionOf(w);
/** DID THIS LIVE SESSION LET THE CONVERSATION GO (主开发 r15104 (b))? A paired terminal's program ended and a new one runs in the same
 *  terminal: the session's row lists the threads its ended programs ran (`letGo`, the server's fact) and names its own now, or none yet.
 *  A saved window of that terminal still names the old thread until its desktop is built. A thread the terminal runs again is its own. */
const letItGo = (s, cid) => !!s && !blank(cid) && Array.isArray(s.letGo) && s.letGo.includes(String(cid)) && String(s.backendSessionId || s.claudeSessionId || '') !== String(cid);
/** THE LIVE SESSION A ROW'S RESTORE ATTACHES — layout.js restoreState's ladder, the ONE resolution (r9, userW inc-mw1ogdno-5jny —
 *  the r8 acceptance: the copy verdict keyed on sessionOf while the restore matched the conversation id first, so a row naming its
 *  conversation only by that id — a capture made while a resume's create was in flight — or by a stale server id beside it was
 *  restored on a visit and offered in the ⧉ list while that conversation's window stood on another desktop): the conversation it
 *  names (conversationOf; one equal to its serverSessionId is no name — a pre-2.105.2 spec's pollution) matched against a live
 *  session's (`s.backendSessionId || s.claudeSessionId`, the same backend), else its serverSessionId, else its attach recipe's
 *  serverId (a NAMELESS entry — lane layout-stale-record-sync). `live` = the sessions to match, in the server's order ({id, backend,
 *  backendSessionId | claudeSessionId, letGo}). Before all of it (主开发 r15104 (b)): a row whose OWN session let the conversation go
 *  (letItGo) is that terminal's window, never the one of a session that runs the old conversation now. → that session, or null. */
/** row B-6cfa: …or the one that a start of the hub has not read yet. It stands in the list under its socket's name and says which window it is (`standsFor`): it runs, and
 *  this row is its window. Its id is then the window's own: that is what the window asks by, waits by and is read under; what it does not know yet (its harness, its name) the row says */
function unreadOf(w, spec, backend, find) {
  const s = find((x) => x.standsFor && (x.standsFor === w.serverSessionId || (spec.action === 'attachSession' && x.standsFor === spec.serverId)));
  return s ? { ...s, id: s.standsFor, backend, name: (s.name !== s.id && s.name) || spec.name || '', cwd: s.cwd || w.cwd || spec.cwd || '' } : null;
}
function liveSessionOf(w, live) {
  if (!isSession(w)) return null;
  const list = listOf(live), spec = w.openSpec && typeof w.openSpec === 'object' ? w.openSpec : {};
  const backend = w.backend || spec.backend || 'claude', cid = conversationOf(w);
  const find = (f) => list.find((s) => s && typeof s === 'object' && f(s)) || null;
  const own = cid ? sessionOf(w) : null, forked = (s) => !!(s.early && s.early.fork), kept = own ? find((s) => String(s.id) === own && (forked(s) || letItGo(s, cid))) : null;   // row B-34bd: a waiting fork shows its source's id: its own window is its, no other's
  if (kept) return kept;
  return (cid && cid !== w.serverSessionId && find((s) => !forked(s) && (s.backend || 'claude') === backend && (s.backendSessionId || s.claudeSessionId) === cid))
    || (w.serverSessionId && find((s) => s.id === w.serverSessionId))
    || (spec.action === 'attachSession' && spec.serverId && find((s) => s.id === spec.serverId))
    || unreadOf(w, spec, backend, find);
}
/** THE SESSION A ROW'S OWN DOOR ATTACHES (r9 — every copy verdict reads it: desktop-manager copiesOf, _replayMissing,
 *  revealHeldSession, the ⧉ list): a row with a recipe is rebuilt by its replay, which attaches the recipe's session while it lives —
 *  sessionOf, as before (a fork's recipe carries its PARENT's conversation id until its first turn: never a key — verify r2); a row
 *  with none by layout.js restoreState — liveSessionOf against `live`. → a server session id, or null. */
const doorSessionOf = (w, live) => {
  if (!isSession(w)) return null;
  if (w.openSpec) return sessionOf(w);
  const s = liveSessionOf(w, live);
  return s && s.id != null ? String(s.id) : null;
};
/** What the person reads as the window's name: its title without the " — <cwd>" tail (layout.js savedWindowName's rule)
 *  and its openSpec's name — both (the title carries a custom name, the openSpec the first message's). */
function namesOf(w) {
  const out = new Set();
  if (!w || typeof w !== 'object') return out;
  const spec = w.openSpec && typeof w.openSpec === 'object' ? w.openSpec : {};
  const cwd = String(w.cwd || spec.cwd || '');
  const tail = cwd ? ' — ' + cwd : '';
  let t = String(w.title || '');
  while (tail && t.length > tail.length && t.endsWith(tail)) t = t.slice(0, -tail.length);
  if (t.trim()) out.add(t.trim());
  if (typeof spec.name === 'string' && spec.name.trim()) out.add(spec.name.trim());
  return out;
}
/** `next` takes `from`'s conversation — {backend, backendSessionId, hostId} as ONE unit, its cwd beside it — never its
 *  server session (the attach was the old window's) nor its openSpec (the host it named rides as the entry's `hostId`). */
function carryName(from, next) {
  const cid = conversationOf(from);
  if (!cid || !isSession(next) || from.type !== next.type || conversationOf(next)) return next;
  const spec = from.openSpec && typeof from.openSpec === 'object' ? from.openSpec : {};
  const out = { ...next, backendSessionId: cid };
  const pick = (k, v) => { if (blank(out[k]) && !blank(v)) out[k] = v; };
  pick('backend', from.backend); pick('backend', spec.backend);
  pick('claudeSessionId', from.claudeSessionId);
  pick('cwd', from.cwd); pick('cwd', spec.cwd);
  pick('hostId', hostOf(from));
  return out;
}

/** THE WAY BACK for a window that names no conversation (lane layout-stopped-window r3 — the «Session unavailable» tile's door
 *  «Restore a previous layout…»): in another record of its desktop (a rollback point's), the entry that names a conversation
 *  for the SAME SLOT — the same id, else the ONE session entry of its type whose name the person read is its name (namesOf;
 *  two of one name are never guessed, keepNames' rule). null = none there. */
function namedTwinIn(list, entry) {
  if (!isSession(entry)) return null;
  const named = listOf(list).filter((w) => isSession(w) && w.type === entry.type && conversationOf(w));
  const id = idOf(entry);
  const same = id ? named.find((w) => idOf(w) === id) : null;
  if (same) return same;
  // the slot ITSELF is in this point (nameless): a same-name entry here is by construction ANOTHER window beside it — the
  // person's reopened one, a namesake — and restoring that point brings back nothing (r4); the name road is for points
  // that do not hold the slot's id
  if (id && listOf(list).some((w) => idOf(w) === id)) return null;
  const mine = namesOf(entry);
  if (!mine.size) return null;
  const hits = named.filter((w) => { for (const n of namesOf(w)) if (mine.has(n)) return true; return false; });
  return hits.length === 1 ? hits[0] : null;
}

function keepNames({ prev = [], next = [], evidence = [] } = {}) {
  const prevList = Array.isArray(prev) ? prev : listOf(prev && prev.windows);
  const nextList = Array.isArray(next) ? next : listOf(next && next.windows);
  const prevIds = new Set(windowIds(prevList)), nextIds = new Set(windowIds(nextList));
  // the NAMED entries this write drops — what a nameless newcomer may have replaced
  const dropped = prevList.filter((w) => { const id = idOf(w); return id && !nextIds.has(id) && conversationOf(w); });
  const droppedBy = new Map(dropped.map((w) => [idOf(w), w]));
  const link = new Map(); // newcomer id → the dropped entry the evidence says it replaced (`by`)
  for (const e of listOf(evidence)) if (e && typeof e === 'object' && e.by != null && droppedBy.has(idOf(e))) link.set(String(e.by), droppedBy.get(idOf(e)));
  const fresh = nextList.filter((w) => { const id = idOf(w); return id && !prevIds.has(id) && isNameless(w); });
  const used = new Set([...link.values()].map(idOf));
  const overlaps = (a, b) => { for (const n of a) if (b.has(n)) return true; return false; };
  const pairs = new Map();
  for (const w of fresh) {
    const id = idOf(w);
    if (link.has(id)) { pairs.set(id, { from: link.get(id), how: 'evidence' }); continue; }
    const mine = namesOf(w);
    if (!mine.size) continue;
    const cands = dropped.filter((p) => !used.has(idOf(p)) && p.type === w.type && overlaps(namesOf(p), mine));
    if (cands.length !== 1) continue;
    const theirs = namesOf(cands[0]);
    if (fresh.some((x) => x !== w && !link.has(idOf(x)) && x.type === w.type && overlaps(namesOf(x), theirs))) continue; // two windows of one name: neither is guessed
    used.add(idOf(cands[0]));
    pairs.set(id, { from: cands[0], how: 'name' });
  }
  const windows = [], carried = [], withheld = [];
  for (const w of nextList) {
    const id = idOf(w);
    const p = id ? pairs.get(id) : null;
    if (p) { windows.push(carryName(p.from, w)); carried.push({ id, from: idOf(p.from), how: p.how }); continue; }
    if (id && !prevIds.has(id) && isNameless(w)) { withheld.push({ id, title: String(w.title || '') }); continue; }
    windows.push(w);
  }
  return { windows, carried, withheld };
}

/** The newest record of a desktop ANOTHER writer stored (see staleVerdict). */
function foreignStamp(writes, who, storedAt) {
  const list = listOf(writes);
  const at = Number(storedAt) || 0;
  const last = list[list.length - 1];
  if (!last || last.who !== who || Number(last.at) !== at) return at; // the stored record is not this writer's own
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].who !== who) return Number(list[i].at) || 0;
    if (i === 0) return Number(list[0].replaced) || 0;
  }
  return 0;
}

function staleVerdict({ writes = [], who = null, storedAt = 0, base = null } = {}) {
  const b = typeof base === 'number' && Number.isFinite(base) && base > 0 ? base : null;
  if (b === null) return { ok: true, judged: false };
  const held = foreignStamp(writes, who, storedAt);
  if (b < held) return { ok: false, reason: 'stale', held, base: b };
  return { ok: true, judged: true, held, base: b };
}

/** A row holds a desktop position (its box). */
const hasBox = (w) => !!(w && typeof w === 'object' && w.gridBounds && typeof w.gridBounds === 'object');
/** `next` (no box of its own) takes `from`'s ARRANGEMENT — box, z, maximize / minimize / snap: the position it had on its desktop. */
function carryPlace(from, next) {
  if (!hasBox(from) || !next || typeof next !== 'object' || hasBox(next)) return next;
  const out = { ...next };
  for (const k of ARRANGEMENT) { if (k in from) out[k] = from[k]; else delete out[k]; }
  return out;
}
/** A tab chain with member `a` renamed `b` (tabs, order, the split's pair and sides) — the same object when it does not name `a`. */
function renameMember(tc, a, b) {
  if (!tc || typeof tc !== 'object' || !Array.isArray(tc.tabs) || !tc.tabs.some((m) => String(m) === a)) return tc;
  const sw = (l) => (Array.isArray(l) ? l.map((m) => (String(m) === a ? b : m)) : l);
  const out = { ...tc, tabs: sw(tc.tabs) };
  if (Array.isArray(tc.order)) out.order = sw(tc.order);
  if (tc.split && typeof tc.split === 'object') out.split = { ...tc.split, ...['pair', 'left', 'right'].reduce((o, k) => (Array.isArray(tc.split[k]) ? { ...o, [k]: sw(tc.split[k]) } : o), {}) };
  return out;
}

function mergeDesktopRecord({ record = null, built = [], add = [], remove = [], replaced = [] } = {}) {
  const base = record && typeof record === 'object' ? record : {};
  const was = new Map(); // a newcomer → the record's entry it replaces (lane layout-stopped-window: it takes that entry's name)
  for (const pair of listOf(replaced)) {
    const [n, o] = Array.isArray(pair) ? pair : [];
    const p = o == null ? null : listOf(base.windows).find((w) => idOf(w) === String(o));
    if (n != null && p) was.set(String(n), p);
  }
  const gone = new Set(listOf(remove).map((x) => (typeof x === 'object' ? idOf(x) : (x == null ? null : String(x)))).filter(Boolean));
  const page = new Map();
  for (const w of [...listOf(built), ...listOf(add)]) {
    const id = idOf(w);
    if (id && !gone.has(id)) page.set(id, w); // a later entry (add) wins over an earlier one (built)
  }
  const windows = [];
  const seen = new Set();
  for (const w of listOf(base.windows)) {
    const id = idOf(w);
    if (!id) { windows.push(w); continue; }
    if (gone.has(id) || seen.has(id)) continue;
    seen.add(id);
    windows.push(page.has(id) ? keepIdentity(w, page.get(id)) : w); // the page's capture, minus nothing it did not know (identity)
  }
  const seats = new Map(); // a replaced row's id → the newcomer that takes its seat in its tab group
  for (const [id, w] of page) {
    if (seen.has(id)) continue;
    seen.add(id);
    const p = was.get(id);
    if (!p) { windows.push(w); continue; }
    // …and its POSITION, when it brings none (lane phone-resume-keeps-layout): the box, z, max / min / snap, its seat in the group
    let next = carryPlace(p, carryName(p, w));
    if (!next.tabChain && p.tabChain && Array.isArray(p.tabChain.tabs)) { next = { ...next, tabChain: p.tabChain, ...(p.isTabGuest != null ? { isTabGuest: p.isTabGuest } : {}) }; seats.set(idOf(p), id); }
    windows.push(next);
  }
  if (seats.size) for (let i = 0; i < windows.length; i++) { let tc = windows[i] && windows[i].tabChain; for (const [a, b] of seats) tc = renameMember(tc, a, b); if (tc !== (windows[i] && windows[i].tabChain)) windows[i] = { ...windows[i], tabChain: tc }; }
  return { ...base, windows };
}

/** The ids of a record's windows (a record or a bare list). */
function windowIds(recordOrList) {
  const list = Array.isArray(recordOrList) ? recordOrList : listOf(recordOrList && recordOrList.windows);
  return list.map(idOf).filter(Boolean);
}

const evidenceIds = (evidence) => new Set(listOf(evidence).map((e) => (e && typeof e === 'object' ? idOf(e) : (e == null ? null : String(e)))).filter(Boolean));
/** id → why ('' for a bare id) — the evidence's reasons */
const evidenceWhy = (evidence) => { const m = new Map(); for (const e of listOf(evidence)) { const id = e && typeof e === 'object' ? idOf(e) : (e == null ? null : String(e)); if (id) m.set(id, e && typeof e === 'object' && typeof e.why === 'string' ? e.why : ''); } return m; };

/** id → the window its evidence names (`by` — the window that replaced it, or the one that shows its session) */
const evidenceBy = (evidence) => { const m = new Map(); for (const e of listOf(evidence)) { if (!e || typeof e !== 'object' || e.by == null || e.by === '') continue; const id = idOf(e); if (id) m.set(id, String(e.by)); } return m; };
/** Does window `by` show server session `sid` — in the record written, or in any other desktop's record (a list or a record)? */
function shownBy(sid, id, by, nextList, elsewhere) {
  if (!sid || by == null || String(by) === id) return false;
  for (const l of [nextList, ...listOf(elsewhere)]) {
    for (const w of Array.isArray(l) ? l : listOf(l && l.windows)) if (idOf(w) === String(by) && sessionOf(w) === sid) return true;
  }
  return false;
}

/** A COPY IS PROPOSED BY THE ONE VERDICT (r10, userW inc-mw1ogdno-5jny — the r9 acceptance: this keyed on sessionOf alone, so the
 *  autosave's first step dropped as S's 'dup' a row whose restore attaches ANOTHER live conversation — D's conversation id beside S's
 *  server id, no recipe — the hub took the drop and D's window was never built, while the ⧉ list and the visit called it no copy):
 *  an entry is a copy when the session its own door attaches (doorSessionOf against `live` — desktop-manager's census, the list
 *  _isCopy reads; none handed in ⇒ an entry with no recipe resolves to nothing) is one `shown` names; it leaves by the name the hub
 *  checks a 'dup' by — its sessionOf, shown too (`by` = the window that shows it: shrinkVerdict's rule, unchanged on the wire). A copy
 *  the hub keys otherwise (no server id, a stale one, another live session's) is never proposed — the hub would refuse it: it stays
 *  carried (r5 O), as before. */
function duplicatesOf({ records = {}, shown = new Map(), live = [] } = {}) {
  const out = [];
  const pairs = records instanceof Map ? [...records] : Object.entries(records && typeof records === 'object' ? records : {});
  const shows = shown instanceof Map ? shown : new Map();
  const rowOf = new Map(); // window id → its row (the survivor's — does it hold a position?)
  for (const [, rec] of pairs) for (const w of Array.isArray(rec) ? rec : listOf(rec && rec.windows)) { const id = idOf(w); if (id && !rowOf.has(id)) rowOf.set(id, w); }
  for (const [desk, rec] of pairs) {
    for (const w of Array.isArray(rec) ? rec : listOf(rec && rec.windows)) {
      const id = idOf(w), sid = sessionOf(w), door = doorSessionOf(w, live), by = sid && door && shows.has(door) ? shows.get(sid) : null;
      if (!id || by == null || String(by) === id) continue;
      // THE SURVIVOR KEEPS THE POSITION (lane phone-resume-keeps-layout): the copy's arrangement, for a survivor whose row has no box
      const s = rowOf.get(String(by)), carry = s && hasBox(w) && !hasBox(s) ? ARRANGEMENT.reduce((o, k) => (k in w ? { ...o, [k]: w[k] } : o), {}) : null;
      out.push(carry ? { desk, id, by: String(by), sid, carry } : { desk, id, by: String(by), sid });
    }
  }
  return out;
}

function noteDupsLeft(trace, { left = [], listed = [], gone = [], alive = null, at = Date.now() } = {}) {
  const ids = (l) => new Set(listOf(l).map((x) => (x && typeof x === 'object' ? idOf(x) : (x == null ? null : String(x)))).filter(Boolean));
  const relisted = ids(listed), acted = ids(gone);
  const lives = (sid) => !sid || typeof alive !== 'function' || !!alive(sid);
  const fresh = new Map();
  for (const e of listOf(left)) { const id = idOf(e); if (id && !relisted.has(id) && !acted.has(id)) fresh.set(id, { by: e.by == null ? null : String(e.by), sid: e.sid == null ? null : String(e.sid) }); }
  const out = [];
  for (const e of listOf(trace)) {
    const id = idOf(e);
    if (!id || relisted.has(id) || acted.has(id) || fresh.has(id)) continue;
    const sid = e.sid == null ? null : String(e.sid);
    if (!lives(sid)) continue;
    out.push({ id, by: e.by == null ? null : String(e.by), ...(sid ? { sid } : {}), at: Number(e.at) || 0 });
  }
  for (const [id, { by, sid }] of fresh) if (lives(sid)) out.push({ id, by, ...(sid ? { sid } : {}), at });
  return out;
}

/** The rows of `windows` whose chain names a member the list holds whose own row's chain has other members (or none). */
const chainDisagreements = (windows) => {
  const list = listOf(windows), rows = new Map(), out = [];
  for (const w of list) { const id = idOf(w); if (id) rows.set(id, w); }
  const members = (w) => (w && w.tabChain && Array.isArray(w.tabChain.tabs) ? [...new Set(w.tabChain.tabs.map(String))].sort().join('\u0000') : null);
  for (const w of list) {
    const id = idOf(w), mine = members(w);
    if (!id || mine == null) continue;
    if (w.tabChain.tabs.some((m) => String(m) !== id && rows.has(String(m)) && members(rows.get(String(m))) !== mine)) out.push(id);
  }
  return out;
};
function chainsAgree(next, prev = []) {
  const was = new Set(chainDisagreements(Array.isArray(prev) ? prev : listOf(prev && prev.windows)));
  const rows = chainDisagreements(Array.isArray(next) ? next : listOf(next && next.windows)).filter((id) => !was.has(id));
  return rows.length ? { ok: false, reason: 'chain-disagrees', rows } : { ok: true, rows };
}

const STORM_MS = 10000;
const STORM_MAX_MS = 60000;
function refusalKey({ desktopId = null, reason = '', unexplained = [], fields = [], windows = [], base = null } = {}) {
  const set = (l) => [...new Set(listOf(l).filter((x) => x != null).map(String))].sort();
  return JSON.stringify([String(desktopId || ''), String(reason || ''), set(unexplained), set(fields), set(windows), typeof base === 'number' && Number.isFinite(base) ? base : null]);
}
const stormOf = (m) => ({ who: m.who, desktopId: m.desktopId, key: m.key, count: m.count, firstAt: m.firstAt, lastAt: m.lastAt });
function refusalStorm(memory, { who = null, desktopId = null, key = '', now = Date.now(), windowMs = STORM_MS } = {}) {
  if (!(memory instanceof Map)) return { answer: true, ended: null };
  const k = String(who) + '\u0000' + String(desktopId || '');
  const m = memory.get(k);
  // a repeat: the same key within windowMs of the last — unless the storm has run STORM_MAX_MS (a client that never stops gets
  // one refusal and one journal line a minute, never one per send)
  if (m && m.key === key && now - m.lastAt <= windowMs && now - m.firstAt < STORM_MAX_MS) { m.lastAt = now; m.count++; return { answer: false, ended: null }; }
  memory.set(k, { who, desktopId, key, count: 0, firstAt: now, lastAt: now });
  return { answer: true, ended: m && m.count ? stormOf(m) : null };
}
/** THE REFUSED NEWCOMERS A RECORD STILL REMEMBERS (lane phone-resume-keeps-layout r4 N4 — the memory lives in the desktop's record, not
 *  on a socket): the [newcomer, kept row] pairs of `pairs` that still stand once `windows` is the record — the kept row still placed
 *  there and the newcomer not placed there (placed: the person gave it a box; gone: the kept row closed — either ends the refusal). */
function refusalsStanding(pairs, windows) {
  const rows = new Map(listOf(windows).filter((w) => w && typeof w === 'object').map((w) => [String(idOf(w)), w]));
  return listOf(pairs).filter((p) => Array.isArray(p) && p.length >= 2 && hasBox(rows.get(String(p[1]))) && !hasBox(rows.get(String(p[0])))).map(([a, b]) => [String(a), String(b)]);
}

/** A write of `desktopId` by `who` was accepted: what it refused before is settled — a storm it ran ends (returned once). */
function stormEnd(memory, { who = null, desktopId = null } = {}) {
  if (!(memory instanceof Map)) return null;
  const k = String(who) + '\u0000' + String(desktopId || '');
  const m = memory.get(k);
  if (!m) return null;
  memory.delete(k);
  return m.count ? stormOf(m) : null;
}
/** The storms quiet for longer than `windowMs` end (each returned once); a memory with no repeat is forgotten silently. */
function stormSweep(memory, { now = Date.now(), windowMs = STORM_MS } = {}) {
  const out = [];
  if (!(memory instanceof Map)) return out;
  for (const [k, m] of memory) if (now - m.lastAt > windowMs) { memory.delete(k); if (m.count) out.push(stormOf(m)); }
  return out;
}

function shrinkVerdict({ prev = [], next = [], evidence = [], alive = () => true, min = 2, recent = [], elsewhere = [], showing = () => false, refused = [] } = {}) {
  const prevList = Array.isArray(prev) ? prev : listOf(prev && prev.windows);
  const nextList = Array.isArray(next) ? next : listOf(next && next.windows);
  const nextIds = new Set(windowIds(nextList));
  const nextSessions = new Set(nextList.map(sessionOf).filter(Boolean)); // a session another entry of the record still shows
  const ev = evidenceIds(evidence);
  const why = evidenceWhy(evidence);
  const byOf = evidenceBy(evidence);
  const dup = []; // 'dup' drops whose `by` shows nothing of their session — or whose session another client shows (`shown`)
  const shown = [];
  const live = [];
  const rec = recent instanceof Set ? recent : new Set(listOf(recent).map((x) => (x == null ? null : String(x))).filter(Boolean));
  // POSITIONS ARE NEVER DROPPED WITHOUT A MOVE (lane phone-resume-keeps-layout): a kept row that lost its box (a member of a tab group
  // excepted — it carries its frame's box, none while the frame was never placed: a merge is no strip, r2); a row dropped for a window
  // of this write that takes its place with none ('replaced' / 'dup' + `by`); a boxed row dropped while a NEW row of this write names
  // its conversation with no box (a held row re-minted — the phone's resume-all of 11:30:40) — THE SHAPE, NOT THE EVIDENCE (r2 N3: with
  // evidence or without, its session alive or dead; the re-send that dropped it with no evidence was taken, the box lost by repetition)
  const unplaced = [];
  const prevBy = new Map(), nextBy = new Map();
  for (const w of prevList) { const id = idOf(w); if (id && !prevBy.has(id)) prevBy.set(id, w); }
  for (const w of nextList) { const id = idOf(w); if (id && !nextBy.has(id)) nextBy.set(id, w); }
  const fresh = nextList.filter((w) => !prevBy.has(idOf(w)) && !hasBox(w)), freshBoxless = new Set(fresh.map(conversationOf).filter(Boolean));
  // a GUEST of a tab group carries its FRAME's box (r3 C2 — the r2 acceptance: every grouped row was exempt, so a placed group whose head
  // stripped its box — or the whole group — was taken): no box is no strip while its frame (the head) keeps its box or was never placed;
  // the head is judged as any row (a guest with no chain to read keeps the old exemption)
  const headOf = (w) => (w && w.tabChain && Array.isArray(w.tabChain.tabs) && w.tabChain.tabs.length > 1 ? String(w.tabChain.tabs[0]) : null);
  const carriesFrame = (id, w) => { const h = headOf(w); if (!h) return !!(w && w.isTabGuest); return h !== id && (hasBox(nextBy.get(h)) || !hasBox(prevBy.get(h))); };
  for (const [id, w] of nextBy) if (prevBy.has(id) && hasBox(prevBy.get(id)) && !hasBox(w) && !carriesFrame(id, w)) unplaced.push(id);
  for (const [id, w] of prevBy) {
    if (nextBy.has(id) || !hasBox(w)) continue;
    const r = why.get(id), s = byOf.has(id) ? nextBy.get(byOf.get(id)) : null;
    if (((r === 'replaced' || r === 'dup') && s && !hasBox(s)) || (conversationOf(w) && freshBoxless.has(conversationOf(w)))) unplaced.push(id);
  }
  // A REFUSED NEWCOMER STAYS REFUSED (r3 C1 — the r2 acceptance's old-client probe: a page that cannot give the kept row's id to its window
  // — a pre-fix bundle — re-sent the kept row AND its boxless newcomer, and that was taken: a second row of the conversation, no box,
  // beside its placed one): `refused` = the [newcomer, kept row] pairs this sender was refused for — the newcomer written again with no
  // box beside the placed row it was to replace is that same refusal
  const pairsOf = (l) => (l instanceof Map ? [...l] : listOf(l)).filter((x) => Array.isArray(x) && x.length >= 2).map(([a, b]) => [String(a), String(b)]);
  for (const [nid, kid] of pairsOf(refused)) if (nextBy.has(nid) && !hasBox(nextBy.get(nid)) && hasBox(prevBy.get(kid)) && !unplaced.includes(kid)) unplaced.push(kid);
  // …and each `unplaced` row's newcomers — the boxless rows of this write that take (or would take) its place — for the sender's memory
  const newcomers = [];
  for (const kid of unplaced) {
    const k = prevBy.get(kid), cid = conversationOf(k), by = byOf.get(kid);
    const ns = new Set([...(by && nextBy.has(String(by)) && !hasBox(nextBy.get(String(by))) ? [String(by)] : []), ...fresh.filter((w) => cid && conversationOf(w) === cid).map(idOf), ...pairsOf(refused).filter(([n, x]) => x === kid && nextBy.has(n)).map(([n]) => n)]);
    for (const nid of ns) if (nid && nid !== kid) newcomers.push([nid, kid]);
  }
  const dropped = [];
  const unexplained = [];
  const unbuilt = [];
  for (const w of prevList) {
    const id = idOf(w);
    if (!id || nextIds.has(id)) continue;
    dropped.push(id);
    const sid = sessionOf(w);
    // 'unbuilt' is the page's failure, never the workspace's truth: a window whose session is ALIVE stays (unless another
    // entry still shows that session — a duplicate the page settled at once)
    // UNBUILT IS NOT DROPPED (lane layout-stopped-window): a SESSION window whose session is stopped, unknown or nameless —
    // the page shows a placeholder for it; only the person's close removes it (a duplicate still leaves; a live one: below)
    // A DUPLICATE IS EXPLAINED WHEREVER IT IS SHOWN (userW inc-mw1ogdno-5jny): `by` shows the same session — here or on any desktop
    if (ev.has(id) && why.get(id) === 'dup') { const seen = !!(sid && showing(sid, id)); if (!seen && shownBy(sid, id, byOf.get(id), nextList, elsewhere)) continue; unexplained.push(id); dup.push(id); if (seen) shown.push(id); continue; }
    if (ev.has(id) && why.get(id) === 'unbuilt' && isSession(w) && !(sid && (nextSessions.has(sid) || alive(sid)))) { unexplained.push(id); unbuilt.push(id); continue; }
    if (ev.has(id) && !(why.get(id) === 'unbuilt' && sid && !nextSessions.has(sid) && alive(sid))) continue;
    if (ev.has(id)) { unexplained.push(id); live.push(id); continue; }
    if (sid && !alive(sid)) continue; // its session is gone (killed / exited) — the window leaving is its session's end
    unexplained.push(id);
  }
  // a window ANOTHER client added lately (`recent`) leaves only with evidence — a record dropping it was written from
  // a base older than its arrival (lane desktop-move verify r1: the moved window, dropped by a client that had missed
  // the broadcast); one of them is enough, the ≥ `min` rule is for the rest
  const arrived = unexplained.filter((id) => rec.has(id));
  for (const id of unplaced) if (!unexplained.includes(id)) unexplained.push(id);
  if (unexplained.length >= min || arrived.length || live.length || unbuilt.length || dup.length || unplaced.length) return { ok: false, reason: 'shrink-without-close', dropped, unexplained, arrived, live, unbuilt, dup, shown, unplaced, newcomers };
  return { ok: true, dropped, unexplained, arrived, live, unbuilt, dup, shown, unplaced, newcomers };
}

const PLACEHOLDER_MAX = 6;
function placeholderBoxes(n) {
  const k = Math.max(0, Math.min(PLACEHOLDER_MAX, Math.floor(Number(n) || 0)));
  const out = [];
  for (let i = 0; i < k; i++) out.push({ left: 0.06 + i * 0.07, top: 0.08 + i * 0.09, width: 0.44, height: 0.44 });
  return out;
}

/** Per desktop whose window SET differs between two layouts.json documents: [name, before, after] (a desktop only in
 *  one of them counts 0 on the other side). Names come from `desktopMeta` (next's first, a deleted one from prev's). */
/** The arrangement fields of a window entry (legacy spellings too) — the desktop viewport's, never a phone's. */
const ARRANGEMENT = ['zIndex', 'z', 'gridBounds', 'isMaximized', 'preMaxBounds', 'isMinimized', 'min', 'isSnapped', 'snap', 'preSnapBounds', 'snapBounds'];

/** THE LAYER LAW's table — every field of the layout document, by layer (legacy spellings beside their canonical one). */
const LAYERS = Object.freeze([
  Object.freeze({ layer: 'workspace', fields: Object.freeze([
    'current', 'autoSave', 'saved', 'desktopMeta', 'desktops', 'windows', // the document + a record's window list
    'winId', 'id', 'type', 'title', 'openSpec', 'serverSessionId', 'backend', 'backendSessionId', 'claudeSessionId', 'cwd', 'hostId',
    'terminalOverrides', 'editorState', 'explorerPath', 'explorerHost', 'filePath', 'fileName', 'browserUrl', 'isTabGuest',
    'tabChain', 'tabChain.tabs', 'tabChain.order', 'tabChain.active', 'tabChain.layout', 'tabChain.split',
  ]) }),
  Object.freeze({ layer: 'arrangement', fields: Object.freeze(['grid', ...ARRANGEMENT]) }),
  Object.freeze({ layer: 'chrome', fields: Object.freeze(['sidebarOpen', 'taskbarHeight', 'toolbarScale', 'toolbarHeight']) }),
  Object.freeze({ layer: 'preference', fields: Object.freeze(['theme', 'globalFontSize', 'globalFontFamily', 'customGrids']) }),
  Object.freeze({ layer: 'meta', fields: Object.freeze(['viewport', 'updatedAt', 'seq', 'evidence']) }),
]);
const LAYER_OF = new Map();
for (const row of LAYERS) for (const f of row.fields) if (!LAYER_OF.has(f)) LAYER_OF.set(f, row.layer);
const layerOf = (field) => LAYER_OF.get(String(field)) || null;
const fieldsOf = (layer) => (LAYERS.find((r) => r.layer === layer) || { fields: [] }).fields;
/** The arrangement a phone DISPLAYS (§6b guard 5): a desktop's minimize — never written back (captureForViewport). */
const PHONE_SHOWS = ['isMinimized', 'min'];
const SOURCES = ['remote', 'boot', 'preset'];
/** Every RECORD field outside the workspace (the grid, the chrome, the preference) — a phone's record carries them from the
 *  held record verbatim (desktop-manager.js recordFor / presetState); layerGate refuses a phone record that moves one. */
const PHONE_KEEPS = Object.freeze(LAYERS.filter((r) => ['arrangement', 'chrome', 'preference'].includes(r.layer)).flatMap((r) => r.fields).filter((f) => !ARRANGEMENT.includes(f)));

function applyForViewport(viewportClass, record, { source = 'remote', writer = null } = {}) {
  const rec = record && typeof record === 'object' ? record : {};
  const phone = viewportClass === 'phone';
  const by = writer || (rec.viewport === 'phone' ? 'phone' : 'desktop');
  const known = SOURCES.includes(source);
  const arranged = known && (phone || source !== 'remote' || by !== 'phone');
  const chromed = known && !phone && source !== 'preset' && (source === 'boot' || by !== 'phone');
  const preferred = known && !phone && source === 'boot';
  const pickOf = (w, keys, all) => { const o = {}; for (const k of keys) if (all || k in w) o[k] = w[k]; return o; };
  const windows = listOf(rec.windows).filter((w) => w && typeof w === 'object');
  const membership = { windows: windows.map((w) => { const o = {}; for (const k of Object.keys(w)) if (layerOf(k) === 'workspace') o[k] = w[k]; return o; }) };
  let arrangement = null;
  if (arranged) {
    arrangement = { windows: Object.create(null) }; // keyed by window id (no prototype: an id is never a builtin's name)
    if (!phone) arrangement.grid = rec.grid;
    for (const w of windows) { const id = idOf(w); if (id && !(id in arrangement.windows)) arrangement.windows[id] = phone ? pickOf(w, PHONE_SHOWS, true) : pickOf(w, ARRANGEMENT, true); }
  }
  const layerPick = (on, layer) => (on ? pickOf(rec, fieldsOf(layer), false) : null);
  return { membership, arrangement, chrome: layerPick(chromed, 'chrome'), preference: layerPick(preferred, 'preference') };
}

/** One entry's arrangement this page applies (applyForViewport's subset), or null. */
const arrangementFor = (layers, entry) => {
  const id = idOf(entry);
  return (id && layers && layers.arrangement && layers.arrangement.windows[id]) || null;
};

function captureForViewport({ held = null, built = [], viewport = 'desktop' } = {}) {
  if (viewport !== 'phone') return listOf(built);
  const heldBy = new Map();
  let top = 0;
  for (const w of listOf(held && held.windows)) {
    const id = idOf(w);
    if (id && !heldBy.has(id)) heldBy.set(id, w);
    const z = Number(w && (w.zIndex != null ? w.zIndex : w.z)) || 0;
    if (z > top) top = z;
  }
  return listOf(built).map((w) => {
    const id = idOf(w);
    if (!id) return w;
    const out = {};
    const h = heldBy.get(id);
    // a held row is written in ITS OWN key order (lane phone-resume-keeps-layout): a phone's capture of a desktop it did not change
    // is the record's rows byte for byte — the arrangement the held row's, every other field the page's
    if (h) { for (const k of Object.keys(h)) { if (ARRANGEMENT.includes(k)) out[k] = h[k]; else if (k in w) out[k] = w[k]; } }
    for (const k of Object.keys(w)) if (!ARRANGEMENT.includes(k) && !(k in out)) out[k] = w[k];
    if (h) return out;
    out.zIndex = ++top; out.isMaximized = false; out.isMinimized = false;
    return out;
  });
}

/** canonical → its legacy spelling (the same layer; read both, the canonical first — as the apply reads them) */
const LEGACY = { zIndex: 'z', isMinimized: 'min', isSnapped: 'snap', preSnapBounds: 'snapBounds' };
const WIN_GATED = ARRANGEMENT.filter((f) => !Object.values(LEGACY).includes(f));
const GATE_EPS = 0.002; // §6b guard 4: the apply epsilon on the gridBounds fractions (a sub-pixel wobble is no change)
const GATE_NORM = { toolbarScale: (v) => (v == null || (typeof v === 'number' && Math.abs(v - 1) <= 0.02) ? null : v) }; // layout.js captureChrome writes null within 0.02 of 1
const gateValue = (o, f) => { const v = o[f] != null ? o[f] : (LEGACY[f] ? o[LEGACY[f]] : undefined); return GATE_NORM[f] ? GATE_NORM[f](v) : v; };
const sameValue = (a, b) => {
  if (a == null || b == null) { const x = a == null ? b : a; return x == null || x === false; } // an absent flag is false, an absent value null
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= GATE_EPS;
  if (typeof a !== 'object' || typeof b !== 'object') return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!sameValue(a[k], b[k])) return false;
  return true;
};

function layerGate(stamp, held, next) {
  if (stamp !== 'phone' || !held || typeof held !== 'object' || !next || typeof next !== 'object') return { ok: true };
  const moved = new Set(), windows = [];
  for (const f of PHONE_KEEPS) if (!sameValue(gateValue(held, f), gateValue(next, f))) moved.add(f);
  const heldBy = new Map();
  for (const w of listOf(held.windows)) { const id = idOf(w); if (id && !heldBy.has(id)) heldBy.set(id, w); }
  const seen = new Set();
  for (const w of listOf(next.windows)) {
    const id = idOf(w), h = id ? heldBy.get(id) : null;
    if (!h || seen.has(id)) continue; // a window the held record does not hold is the workspace's news (its first write)
    seen.add(id);
    const diff = WIN_GATED.filter((f) => !sameValue(gateValue(h, f), gateValue(w, f)));
    if (diff.length) { windows.push(id); for (const f of diff) moved.add(f); }
  }
  if (!moved.size) return { ok: true };
  return { ok: false, reason: 'cross-layer', fields: [...WIN_GATED, ...PHONE_KEEPS].filter((f) => moved.has(f)), windows };
}

function desktopChanges(prev, next) {
  const recs = (d) => { const m = new Map(); for (const [k, v] of Object.entries((d && d.desktops) || {})) m.set(k, windowIds((v && v.autoSave) || null)); return m; };
  const a = recs(prev), b = recs(next);
  const nameOf = (id) => {
    for (const d of [next, prev]) { const m = listOf(d && d.desktopMeta).find((x) => x && x.id === id); if (m && m.name) return String(m.name); }
    return String(id).slice(-4);
  };
  const out = [];
  const keys = [...new Set([...a.keys(), ...b.keys()])];
  for (const k of keys) {
    const x = a.get(k) || [], y = b.get(k) || [];
    const same = x.length === y.length && x.every((id) => y.includes(id));
    if (!same) out.push([nameOf(k), x.length, y.length]);
  }
  const topA = windowIds((prev && prev.autoSave) || null), topB = windowIds((next && next.autoSave) || null);
  if ((topA.length || topB.length) && !(topA.length === topB.length && topA.every((id) => topB.includes(id)))) out.push(['', topA.length, topB.length]);
  return out;
}

module.exports = { refusalsStanding, mergeDesktopRecord, shrinkVerdict, desktopChanges, windowIds, idOf, captureForViewport, ARRANGEMENT, PHONE_KEEPS, LAYERS, layerOf, PHONE_SHOWS, applyForViewport, arrangementFor, layerGate, sessionOf, letItGo, liveSessionOf, doorSessionOf, IDENTITY, keepIdentity, keepIdentities, foreignStamp, staleVerdict, isSession, conversationOf, isNameless, namesOf, carryName, keepNames, hostOf, namedTwinIn, duplicatesOf, refusalKey, refusalStorm, stormEnd, stormSweep, STORM_MS, noteDupsLeft, chainsAgree, hasBox, carryPlace, renameMember, placeholderBoxes, PLACEHOLDER_MAX };
