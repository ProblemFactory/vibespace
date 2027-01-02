/**
 * Session API routes — discovery, active list, message history, subagent messages, kill.
 * Lock-first discovery algorithm + JSONL parsing for chat history.
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const DOOR = require('../mount-door'); // B-afc4: the blocked-path door — asked BEFORE a user-path read
const SP = require('../storage-path.js'); // lane hub-fuse-sync-guard: is this path on a storage mount (the witness's roots)
const os = require('os');
const { pressOfReq } = require('./vault.js');   // row B-1bcc: whose act a page's request is on another machine
const { refusedByName } = require('../device-acts.js');   // PURE; row B-0577: that machine's «no» to a look nobody pressed, by its name
/** do the cards of this agent's conversations name their record (Normalizer.CARD_UUID: Claude Code's)? */
const namesRecords = (backend) => { try { return require('../harnesses').get(backend)?.Normalizer?.CARD_UUID === true; } catch { return false; } };
const { readExact } = require('../read-exact.js');   // r7700 / r7712: the hub's one counted reader (the short-read law) — journalOf's reads

const router = express.Router();

/** B-323e (r1381 (2) + (5)): THE HUB'S pane-map reader, handed to src/session-store.js (a device bundle input — it carries none of
 *  the starter's words). tmux is found by the KEPT lookup (src/plugins/which-kept.js, itself through the starter: never a stat walk
 *  of PATH on the loop) and its pane list asked of the starter. → the list's text ('' = no tmux, or no tmux server), or undefined:
 *  NO REPLY (the lookup or the list did not answer — never kept as a reply). `starter` / `lookup` are getters (a suite hands its own).
 *  r2030 (3a): a host with NO `which` program (the lookup's own ENOENT: `noLookup`) finds tmux the release's way — session-store's
 *  own look along PATH (`releaseLook`: B-1425's guarded walk) — never «no tmux» for that reason. r2030 (3b): a lookup with no reply
 *  serves its LAST GOOD path (known false, a path kept): the pane list is still asked with it. */
function tmuxReaderVia(starter = () => require('../server/child-starter').childStarter(), lookup = (n) => require('../plugins/which-kept.js').whichFreshAnswer(n), releaseLook = () => require('../session-store').tmuxPathAsync()) {   // r2262 MUST 2: releaseLook walks PATH off the loop
  return async (args) => {
    const found = await lookup('tmux');
    let bin = found && found.path;
    if (found && found.noLookup) { bin = await releaseLook(); if (bin === undefined) return undefined; }   // r2262: the walk got no answer = no reply
    else if (!found || (!found.known && !bin)) return undefined;
    if (!bin) return '';
    const r = await starter().run(bin, args, { timeoutMs: 3000, capture: true, maxBuffer: 1024 * 1024, envAdd: { PATH: process.env.PATH || '', ...(process.env.TMUX_TMPDIR ? { TMUX_TMPDIR: process.env.TMUX_TMPDIR } : {}) } });
    if (!r || r.unknown || r.timedOut || r.overflow) return undefined;
    if (r.started === false) return r.error === 'ENOENT' ? '' : undefined;
    return r.code === 0 ? String(r.stdout || '') : '';   // tmux answered: no server is no pane
  };
}
require('../session-store').useTmuxReader(tmuxReaderVia());
require('../agy-discover').useStarter(require('../server/child-starter').childStarter());   // B-323e's remainder (r2681): the agy index child from the starter

const {
  cwdToProjectDir, execFileP, isSubagentMessage,
} = require('../session-store');
// THE agent-CLI identity, one rule for every machine (B-3185) — /api/kill-pid's
// LOCAL branch asks it exactly like the remote branch's shell twin does.
const { isCliProcess, readChildPids } = require('../cli-identity');   // readChildPids: a sign-in terminal's own processes (lane door-day-one-landing)
const { createMessageManager } = require('../normalizers');
const { HISTORY_FLOOR } = require('../history-at.js');   // PURE: the word of a window that reads that a list may begin at a floor
const { mergeLiveWorkflow } = require('../workflow-live'); // 2.369.119: the card's stream tree laid over the disk skeleton
const { parseRunDir, journalAttemptsFromText, journalFold, journalAttemptsOf, treeAlive } = require('../workflow-disk'); // 2026-09-26: the run dir's labels/phases/liveness — THE disk view (PURE)
// S3: discovery iterates the harness registry — each descriptor's
// store.discover lists its own sessions (claude lock-first sweep in
// session-store, codex worker-side rollout walk); no backend ternary here.
const { list: listHarnesses } = require('../harnesses');
const { findSessionJsonlPath } = require('../session-store');
const { collectCodexThreadMetasAsync } = require('../codex-session-store');
const { findCodexSessionJsonlPath, jsonlGapInfo, jsonlGapInfoAsync, readJsonlLineRange, readJsonlLineRangeAsync, scanJsonlUserTurns, scanJsonlUserTurnsAsync, readerRefusedAnswer } = require('../adapters/codex');

// B-360d / B-891e: the row key, the realpath'd cwd, the keyed row and the kept metas' read-back live in
// src/sessions-assemble.js — ONE copy for this thread and the sweep's worker
const { getSessionKey, mergeKeptStopped, withSessionKey, setRealOf, takeUnread } = require('../sessions-assemble.js');   // B-df5f cure's guard rides the builder there

/** Setup session routes. Requires ctx object with dependencies. */
function setup(ctx) {
  const { activeSessions, webuiPids, refreshWebuiPids, createSessionMessages, BUFFERS_DIR, PERMISSION_MODES, hosts, serverSetting } = ctx;
  const INTERACTIVE = require('../server/interactive-road.js');
  if (typeof ctx.stoppedSessions === 'function') _stoppedOf = ctx.stoppedSessions;   // B-a5a4 (3): the seam's kept rows
  // 主开发 r18901: where the conversations' folders really are, read beside the loop; what lands makes the list in hand old ONCE (the next poll rebuilds it)
  const reals = require('../server/real-cwds.js').create({ reader: ctx.safeFs, onKnown: () => { _sessionsCacheAt = 0; }, log: (m) => console.log(`[sessions] ${m}`) });
  setRealOf(reals.real);
  // R3 (three-tier): the transcript read composite lives in ONE service —
  // this interface is the future `transcript.*` device op schema.
  const { createTranscriptService } = require('../transcript-service');
  const transcripts = createTranscriptService({ activeSessions, createSessionMessages, hosts, loadLine: require('../server/load-line.js') });   // STAGE B: a view not loaded passes the hub's ONE load line

  // Get chat message history for a Claude session (JSONL + optional buffer)
  // (B-1309 step A: a page its machine's agent gave takes its map and its numbers from there too — `ref.byAgent`)
  router.get('/api/session-messages', async (req, res) => {
    const { backend, backendSessionId, claudeSessionId, cwd, offset, limit, search } = req.query;
    const resolvedSessionId = backendSessionId || claudeSessionId;
    if (!resolvedSessionId) return res.status(400).json({ error: 'backendSessionId or claudeSessionId required' });
    const ref = { backend: backend || 'claude', sessionId: resolvedSessionId, cwd, webuiId: req.query.webuiId, floorWord: req.query.historyFloor === HISTORY_FLOOR, names: req.query.names === '1', inList: req.query.in, gone: () => !!(req.socket && req.socket.destroyed), byAgent: req.query.by === 'agent', rs: req.query.rs, end: req.query.end === '1', stepsLater: req.query.steps === 'later', host: req.query.host, by: pressOfReq(req), memo: {} };   // one read a request (L3)
    try {   // B-cd4b: `webuiId` = the window's own conversation (a fork sharing its parent's thread id; the service keeps a non-empty string only); `gone` = a hung-up asker keeps the mark
      if (req.query.person === '1') return res.json(transcripts.personAsk(ref));   // B-cd4b r1035: a person's own act on a conversation whose history still waits (never a read)
      // E8 unit 11 (主开发 r16307): `rs` = the mark of a View History's own list, `sid` = its window's id: its map, its search and its pages are
      // read from that very list, or refused by name, and nothing more is read for it
      const own = typeof req.query.rs === 'string' && req.query.rs ? { rs: req.query.rs, sid: typeof req.query.sid === 'string' ? req.query.sid : '' } : {};
      if (req.query.turnmap) return res.json(await transcripts.turnmap(ref, own));
      if (search) return res.json(await transcripts.searchIndexed(ref, search, own));
      const payload = await transcripts.page(ref, { offset, limit, untilUuid: req.query.untilUuid, ...own });
      if (payload && payload.refused === 'resident-moved') return res.json(payload);
      if (payload && payload.byAgent) ref.byAgent = true;
      if (req.query.withStatus) {
        const st = await transcripts.status(ref);
        payload.chatStatus = st.chatStatus;
        payload.taskState = st.taskState;
        const map = await transcripts.turnmap(ref, own);
        if (map.refused) return res.json({ messages: [], total: 0, refused: map.refused });
        payload.turnMap = map.turns;
      }
      res.json(payload);
    } catch (e) {
      // S9: a serve-backed reader (opencode stopped conversation) REFUSES loudly
      // when its store is unreachable/missing — an async handler without a
      // catch turned that into a HUNG request (no reply at all; the HTTP probe
      // caught it). The error must reach the client: 404 for a conversation
      // the store does not know, 502 for an unreachable store.
      // 409: E8 cut (ii) unit 11, an ask that does not say the floor's word and reaches below the list's floor
      const i18n = e?.i18n || require('../opencode-serve.js').otherVersionIn(e?.message);   // the store's own sentence, for the page to say in its language
      if (i18n) return res.status(502).json({ error: e.message, code: e.code || 'transcript-error', i18n });
      res.status([404, 409].includes(e?.status) ? e.status : 502).json({ error: e?.message || String(e), code: e?.code || 'transcript-error' });
    }
  });

  // ── Whole-file seek loading for huge JSONL files ──
  // Initial attach loads TAIL-only (see readJsonlBounded tailOnly). This endpoint
  // seek-reads any earlier line range by byte offset (via a cached line index)
  // and normalizes just that raw-record slab, so the client scrolls backward
  // through history too large to hold fully in memory, as one continuous virtual
  // list (no seam marker).
  //   ?...&info=1               -> { gap:{ tailStartLine, totalLines } } or { gap:null }
  //   ?...&endLine=N&count=C    -> { messages, fromLine, toLine } (records [max(0,N-C), N))
  //   ?...&startLine=N&count=C  -> { messages, fromLine, toLine } (records [N, N+C))
  //   ?...&search=q&page=1[&before=L][&asker=<hex>] -> E5: a page of hits newest first (every file of the hub's own; a paired machine's the old way)
  //   ?...&fullturnmap=1        -> every user turn in TIME coordinates for the minimap
  //   ?...&before=<record id>   -> { messages, fromLine, toLine } (the lines up to and with that record's, for a list drawn from another file than the one that stands; `missing`: how many of the topmost it does not hold), or { anchor: 'unplaced', cause }
  //   ?...&walk=1               -> { walk, joined }: the conversation's one pass is asked for, no history answers
  //   …&meets=range|hub (who drew the page this one joins below it, or above it for a startLine: the whole conversation's walk, or the hub by itself; none = the window's own list, or nothing)
  //   …&mark=1 (the page reads `file`, the mark of the file its lines are lines of) and &file=<mark> (the file the asked line is a line of: another one is refused, `file-moved`)

  router.get('/api/session-history-gap', async (req, res) => {
    const { backend, backendSessionId, claudeSessionId, cwd } = req.query;
    const resolvedSessionId = backendSessionId || claudeSessionId;
    if (!resolvedSessionId) return res.status(400).json({ error: 'backendSessionId or claudeSessionId required' });
    const ref = { backend: backend || 'claude', sessionId: resolvedSessionId, cwd, byAgent: req.query.by === 'agent', rs: req.query.rs, inList: req.query.in, host: req.query.host, by: pressOfReq(req), memo: {} };   // one request, one read of its history (lane resume-all-paced L3)
    // A PAGE OF BEFORE 2.369.462 that had the older pages' own road (`at=1`: src/history-at.js) is told by the name it knows that the road is over, before any read: it asks again without
    // the word, or goes on by the hub's list (主开发 r17789: such a page goes on as it does)
    if (req.query.at === '1') return res.json({ refused: 'history-at-off', why: 'one-road' });
    // 主开发 r9835 (f): a paired machine's conversation has no pass here: its first turn's walk ask is refused before any read (no seam, no gap facts, no judging whose copy it is: it asks for no line)
    if (req.query.walk && req.query.host) return res.json({ walk: false });
    // B-1309 step A3: a window's mark of a paired machine's copy: lines of another file than it was drawn from are never answered — judged
    // before anything is read, and at each answer below. Asked of a paired machine's alone: behind a wait a local ask would judge whose window it is a turn too late
    // …where the hub KEEPS the live list that window was drawn from, under that very mark (one of its copies stands still), these lines alone are not its: a cause of its own, for drawn again it would be drawn from the same list and
    // refused again. Held with none that stands still, it is a landing nobody was told of: drawn again, the attach lets that list go
    const json = res.json.bind(res), movedOut = () => (transcripts.holdsUnder({ ...ref, webuiId: req.query.sid }) ? res.status(503).json({ error: 'copy-moved', code: 'copy-moved' }) : json({ refused: 'resident-moved' }));
    if (ref.host && await transcripts.copyMoved(ref)) return movedOut();
    res.json = (body) => (res.statusCode !== 200 || !transcripts.copyMovedNow(ref) ? json(body) : transcripts.copyMoved(ref).then((moved) => (moved ? movedOut() : json(body))));
    // E5 unit 1 (lane bl-chat-c; 主开发 r9267): THE PAGE ASK — `search=<q>&page=1[&before=<line>]`. Asked of EVERY file of the hub's own
    // conversations: it passes the `{gap:null}` gate below (this ask only — the range asks keep it: lane bl-chat-a's E7 opens those).
    // The whole-file scan's asks (`search=` without `page=1`, `&stream=1`) are retired (ruling (2)): refused by name, nothing read
    const pageAsk = typeof req.query.search === 'string' && req.query.search !== '' && req.query.page === '1';
    if (req.query.search && !pageAsk) return res.status(400).json({ error: 'search-page-required', code: 'search-page-required' });
    // E1 (主开发 r7068 / r7081 (d)): `sid` = the page's hub session. Taken ONLY when it is an active session of THIS conversation —
    // anything else is never an error: the release's ids and ceiling are answered (no conversation's cards for another's sid; the
    // route's own sign-in check is unchanged). Its stamp (the load's resident start) is the ceiling of every older read.
    const rs = typeof req.query.rs === 'string' && req.query.rs ? req.query.rs : null;   // E8 unit 11: a View History's mark: its own stamp, of the several its conversation may have
    if (rs && rs.startsWith('record:') && !pageAsk) return res.json(req.query.walk ? { walk: false } : { gap: null });   // row B-333c: a window drawn from its conversation's record has all of it in its list, and nothing above
    let found = null;   // …or its start alone, found again by the mark: no list is kept over a restart of the hub, and one that begins inside its file is never «nothing stands above»
    const viewOf = () => { const sid = typeof req.query.sid === 'string' ? req.query.sid : ''; return sid ? require('../session-store').viewStampOf(sid, resolvedSessionId, rs && /^(?:follow|record):/.test(rs) ? null : rs) || found : null; };   // (a live terminal's cards: their list's stamp is kept by its id alone, src/server/terminal-cards.js)
    const SEAM = require('../history-seam'), named = req.query.host ? null : SEAM.stampIn(req.query.in);   // 主开发 r19488: the name of the list the asking window was drawn from (`in`), which the hub may hold no more, or not yet, or hold another one of
    const seamOf = () => { const sid = typeof req.query.sid === 'string' ? req.query.sid : '';   // r8097: the decision is src/history-seam.js seamOfAsk (a fast leg drives every arm)
      const active = sid && activeSessions && typeof activeSessions.get === 'function' ? activeSessions.get(sid) || null : null;
      const view = sid && !active ? viewOf() : null;
      const s = require('../history-seam').seamOfAsk({ sid, host: req.query.host || '', conv: resolvedSessionId, active, view });
      return named && s.by !== 'view' && !SEAM.sameList(req.query.in, s.stamp) ? { ...s, stamp: named } : s; };   // what stands above THAT list, by its own begin
    if (rs && !req.query.host && !viewOf()) found = await transcripts.listStart(ref, { rs, sid: req.query.sid });
    const seam = seamOf();
    const HELD = require('../server/card-lines.js');
    // A LIST HELD FROM ITS FILE's FIRST LINE IS ANSWERED BY MEMORY (主开发 r17700 / r17789): nothing stands above it, so its map, its start, its walk and its older pages are answered here, «no gap»,
    // with no read of its file (Claude's; another agent's list says no stamp: its file is looked at, as ever). Its search looks the words up in the file, as every conversation's (E5), and what
    // that finds which the list does not hold is read by its line (`whole=1`)
    if (!pageAsk && req.query.whole !== '1' && (require('../history-seam').fromFirstLine(seam.stamp) || (seam.by === 'live' && HELD.bornHere(activeSessions.get(req.query.sid))))) return res.json(req.query.walk ? { walk: false } : { gap: null });
    const listOf = () => { const s = seamOf().by === 'live' ? activeSessions.get(req.query.sid) : null; return (s && s._normalizer) || null; };   // the list the hub holds of THIS conversation, judged at each reading; null: none
    /** whose ask this is, for what is missing (主开发 r16333): the session, while it holds this conversation; `gone` = the id of one that ended, or that took another conversation since */
    const whose = () => (seamOf().by === 'live' ? { session: activeSessions.get(req.query.sid), gone: '' } : { session: null, gone: req.query.sid });
    /** AN ASK FOR A PAGE OF CARDS FROM THE FILE IS COUNTED AT ITS ANSWER, and how it was answered (主开发 r18227; src/server/history-trim.js paged: the hour's line, and the trim's own stop where the file of a list that was cut does not give what left it) */
    const paged = (how = null) => { if (!pageAsk && !req.query.info && !req.query.walk && !req.query.fullturnmap) require('../server/history-trim.js').paged(whose().session, how); };
    const unread = (e) => paged(e && (e.storageHung || e.readerGone || e.final) ? 'refused' : 'busy');   // the reader's refusal: a storage that does not answer, a reader gone for good, a file no asking gives (主开发 r18274); else it starts, or is busy
    const nothing = () => { paged('none'); return res.json({ gap: null }); };
    // E7 STEP TWO (主开发 r9479, law 1 — A POSITION NAMES ITS FILE): a line ask carries back the MARK of the file its line belongs to (`file`,
    // the hub's own short hash, src/transcript-service.js fileMark). It is told to a page that says it reads it (`mark=1`: one of before .462 goes on as it did), and only where a page that is
    // refused can go on by a record: a harness whose cards name theirs, in a file of this machine. (Codex's are read through copies and over several files, whose marks change where no line did)
    const fileQ = typeof req.query.file === 'string' && req.query.file ? req.query.file : '';
    const ONCE = require('../read-once.js'), FILE = require('../server/read-once-file.js');
    // `always`: the facts of a file the hub would hold whole, too. Of a list that begins past its file's first line that is never «no gap» (its file was too long to be held whole, or its newest part alone was read), and it may be another file: the
    // program went on in a shorter one. Nor of one that is loaded, was not begun here and says no start: its program went on with a saved conversation by a flag of its own (`--continue`), and
    // what was said before that is in the file alone. «No gap» would say that nothing stands above the list
    const { gap, fp, hostFetchError, hostFetchCause, refused, unreadable } = await transcripts.gapInfo(ref, { ceil: seam.stamp ? { ino: seam.stamp.ino, byte: seam.stamp.byte, load: require('../history-seam').loadOf(seam.stamp, seam.by === 'view' ? require('../view-list.js').heldBy((viewOf() || {}).list, req.query.held) : null) } : null, told: FILE.toldOf, press: req.query.press === '1', always: !ref.host && (pageAsk || req.query.whole === '1' || !!fileQ || typeof req.query.before === 'string' || req.query.endLine !== undefined || (seam.stamp ? seam.stamp.byte > 0 : seam.by === 'live' && activeSessions.get(req.query.sid)._historyLoaded === true && namesRecords(ref.backend))), mark: (req.query.mark === '1' && !ref.host && namesRecords(ref.backend)) || !!fileQ || pageAsk });   // r8097 (1): a person's press asks the machine
    // Carry a remote failure to the client: "no transcript" and "the machine
    // holding it was unreachable" produce the same empty view otherwise.
    // E1 (主开发 r7081 (b)): a machine that did not answer is a CAUSE (503, a code word) — never an OK «no gap» the page reads as the
    // conversation's start; its raw words (a host, an address) go to the journal, never to the page
    // r8097 (2): the cause the fetch noted — only a transport's failure is «the machine did not answer»; the hub's own write of its
    // copy failing is the hub's (copy-unwritten); a copy that could not be taken whole could not be read; a machine that answered, whose
    // agent is too old to give lines, is no silent one (device-agent-old: B-1309 step A, a window that agent drew)
    if (!fp && hostFetchError) { console.warn(`[transcript] an older read's copy is not here (${hostFetchCause || 'unreachable'}): ${hostFetchError}`); paged('refused');
      if (hostFetchCause === 'unwritten') return res.status(503).json({ error: 'copy-unwritten', code: 'copy-unwritten' });
      if (hostFetchCause === 'not-looked') return res.status(503).json({ error: 'device-not-looked', code: 'device-not-looked' });   // row B-0577: nobody looked — never «did not answer»
      if (hostFetchCause === 'unreadable') return res.status(503).json({ error: 'transcript-unreadable', code: 'transcript-unreadable' });
      if (hostFetchCause === 'agent-old' && !pageAsk) return res.status(503).json({ error: 'device-agent-old', code: 'device-agent-old' });   // …a search goes on: that agent's own card list answers it below, or is refused there by the same name
      if (hostFetchCause !== 'agent-old') return res.status(503).json({ error: 'device-unreachable', code: 'device-unreachable' }); }
    if (!fp && !refused && !unreadable && !pageAsk) return nothing();   // E5: a conversation with no file here still has its cards (the page ask's old way)   // r15241: «no file» only when the worker's search said so — a search refused is a cause (below), never «no gap»
    if (unreadable) { paged('refused'); return res.status(503).json({ error: unreadable.code, code: unreadable.code }); }   // E1: an unreadable transcript is not «no gap»
    // row B-422c (主开发 r1006): the transcript reader REFUSED (a pool failure) — said by name, never «no gap» (the page: a toast)
    const readerRefused = (e) => { const a = readerRefusedAnswer(e); return res.status(a.status).set('Retry-After', a.retryAfter).json(a.body); };
    // E1 (r7081 (b)): a cause is a CODE WORD (the page words it in its own sentence); the raw error words went to the journal
    const SEAM_CAUSES = new Set(['device-unreachable', 'transcript-unreadable', 'range-not-ready']);   // range-not-ready: an older page's calls' results still being read (主开发 r10571)
    const causeOf = (e) => (e && SEAM_CAUSES.has(e.code) ? e.code : null);   // r1243 / r1461: which door refused, when again (the pure answer below)
    if (refused) { unread(refused); return readerRefused(refused); }
    // 主开发 r16180: TWO PLACES OF THE FILE ARE TWO CARDS. The line the asking window's own list begins at, where a stamp says it: a card, or a hit, of a line
    // above it is none of that list's, though it wears the same name (a program started again writes a stretch of its conversation once more). Asked at
    // the reply, of the stamp as it stands: a list loaded anew meanwhile begins elsewhere, one that holds cards from above its stamp (`ahead`) at no line
    const listFrom = () => { const st = gap && gap.ceiling === 'stamp' ? seamOf().stamp : null; return st && !st.ahead && st.byte >= seam.stamp.byte && String(st.ino) === String(seam.stamp.ino) ? gap.tailStartLine : null; };
    const ringOf = () => (req.query.whole ? null : (seamOf().stamp || {}).ring || null);   // …but for what that list has from the output ring alone, where it stands beside the page (no jump's): such a record's place is up there, and its card is the list's
    // A RECORD IS READ ONCE (row B-54e3, unit B commit (b), 主开发 r16307; src/server/read-once-file.js): of a record its file holds twice, each page, the map and the search show the one
    // place it has for this window (`once`). null: nothing in the file is known to be written twice, and every line is shown, as ever. Which rule: `alone` for a jump's pages; for the pages above the
    // window's list, and its search, that list's own (`list`), whoever draws them. `want` = the line a jump is for (a row of the map, or a hit, that may have been told
    // before the file's repeats were, or that names the list's place): its record's own page is answered, and says so (`landed`)
    // E4 stage 1 (主开发 r8154), r18016: THE LINES ARE THE RANGE's CARDS, as the whole conversion draws them, wherever they can be, whatever the list below them was read with; else E1's slab, and the answer says why
    // in `cards`. The two may stand one above the other: `meets` (the page's word for who drew the page this one joins, `range` or `hub`) says which of them draws what completes a card over the edge. ONE decision (r9835 (g))
    const road = createTranscriptService.rangeRoad({ backend: ref.backend, host: ref.host || null, told: req.query.mark === '1', ceilLine: gap ? gap.tailStartLine : null });
    const places = FILE.placesOf({ fp, gap, backend: ref.backend, host: ref.host || null });
    const above = places && places.list, once = req.query.whole ? places && places.alone : above, want = parseInt(req.query.want), landed = places && want >= 0 && !places.alone.own(want) ? places.alone.at(want) : null;
    // 主开发 r10702 (c), law 1 at the search bar: a page ask that carries the road's mark (`file`) of ANOTHER file — an adopted fork, a
    // replaced file — is refused BY NAME before any read, with the present mark (the bar searches again in the present file, said). Every
    // page ask reads its file's mark, a file the hub holds whole `always` (its own machine only: a paired machine's road gets no mark),
    // and the page NAMES it (`file`, r10742 (2)): a bar whose view holds no mark takes the first page's and sends it with every later page
    if (pageAsk && fileQ && gap && gap.file && fileQ !== gap.file) return res.json({ refused: 'file-moved', file: gap.file });
    if (pageAsk) {
      // THE PAGE (src/transcript-service.js searchPage): { hits: [{ id, line, ts, role, preview, index?, hubOnly?, nameInFile? }], covered, notSearched,
      // more, before } — a paired machine's with `oldWay` (ruling (1)). WHO MAY ASK: exactly who may ask this route — the owner's cookie
      // (src/auth.js middleware: a PAGE class, src/door.js), or every same-origin page of an instance nobody signs in to; nothing here
      // reads a bearer. The query is NEVER in the reply, a log line or a broadcast (ruling (5)); the asker gone stops the ask
      const ac = new AbortController();
      res.on('close', () => { if (!res.writableEnded) ac.abort(); });
      const b = Number(req.query.before);
      // r9484 (b): `asker` = the asking page's own token (one a search bar, no secret, no person's data): one ask an asker and a file —
      // two windows or devices of one person searching one conversation never end each other's search. Any other shape is ignored
      const asker = typeof req.query.asker === 'string' && /^[0-9a-f]{8,32}$/.test(req.query.asker) ? req.query.asker : null;
      let page;
      try { page = await transcripts.searchPage(ref, fp, String(req.query.search), { before: req.query.before !== undefined && Number.isInteger(b) && b >= 0 ? b : null, prefix: seam.prefix, gap, signal: ac.signal, asker, listFrom, rs, sid: typeof req.query.sid === 'string' ? req.query.sid : null, once: above }); }
      catch (e) { if (e && e.code === 'transcript_reader_restarting') return readerRefused(e); const code = causeOf(e); return res.status(code ? 503 : 502).json({ error: code || 'search-failed', code: code || 'search-failed' }); }   // a cause by its code word, never «no match»
      if (page && page.stopped) return res.end();   // nobody to answer
      if (gap && page && !page.oldWay && !page.superseded) { await HELD.dueLines(listOf(), { fp, backend: ref.backend, end: gap.tailStartLine }); HELD.hitsApart(listOf(), page, { from: listFrom() }); HELD.findOwn(listOf(), page, req.query.search, { end: gap.tailStartLine, first: req.query.before === undefined, backend: ref.backend, ...whose() }); }   // 主开发 r16001 (f): the stores' cards above the list
      if (page && Array.isArray(page.hits) && seam.by === 'view' && listFrom() !== null) page.windowFrom = listFrom();   // …a view's list is not held here: the page is told the line, and judges its own cards by it
      return res.json(gap && gap.file && page && Array.isArray(page.hits) ? { ...page, file: gap.file } : page);   // E5: never the query (ruling (5)); 主开发 r10742 (2): the page names the file it was read from (its mark)
    }
    if (!gap) return nothing();
    if (req.query.info) return res.json({ gap });
    // law 1: a line of ANOTHER file is never read as this one's — refused BY NAME before any read, with the present file's mark and start
    if (fileQ && gap.file && fileQ !== gap.file) { paged('moved'); return res.json({ refused: 'file-moved', file: gap.file, tailStartLine: gap.tailStartLine, totalLines: gap.totalLines }); }
    // E4 line 6 (主开发 r9600): A PERSON's FIRST TURN TOWARD OLDER HISTORY (the page's `walk=1`, once a load: the view within two viewports
    // of its first card) walks the conversation's pass — a walk in flight is joined, never a second (law b); no history answers it
    if (req.query.walk) { const w = await require('../server/short-load.js').walkFor(whose().session, { prefix: seam.prefix, conv: resolvedSessionId }, (rows) => createTranscriptService.firstTurnWalk({ fp, backend: ref.backend, prefix: seam.prefix, threadId: resolvedSessionId, rows })); return res.json({ walk: !!w.walk, joined: !!w.joined }); }

    if (req.query.fullturnmap) {
      let turns;
      try { turns = await transcripts.fullTurnmap(ref, fp, gap, { talk: true }); }   // with what the person typed into a running turn, and pictures without a word: their messages too, as a shorter chat's strip has them (r19473)
      catch (e) {   // a map that could not be read is a cause, never an empty map: the page takes that for «nothing lies above», and the conversation seems to begin here
        if (e && e.code === 'transcript_reader_restarting') return readerRefused(e);
        const code = causeOf(e) || 'transcript-unreadable'; if (!causeOf(e)) console.warn(`[transcript] the turn map could not be read: ${(e && e.code) || 'no code'}`);
        return res.status(503).json({ error: code, code });
      }
      if (once) { const { unjudged } = turns; turns = turns.filter((x) => once.own(x.line)); if (unjudged) turns.unjudged = unjudged; }
      const times = turns.map((x) => x.ts).filter((ts) => ts > 0), firstTs = times.reduce((a, b) => Math.min(a, b), times[0] || 0), lastTs = times.reduce((a, b) => Math.max(a, b), 0);   // a second place wears its first time: the last row is not the newest
      return res.json({ fullTurns: turns, firstTs, lastTs, ...(turns.unjudged ? { unjudged: turns.unjudged } : {}), ...gap });   // E3 (r7106 (C)): a line no road could judge, said by its code word
    }

    // EVERY PAGE READ BY FILE LINE IS AS THE HUB HOLDS IT (主开发 r11222, whole since r15902): the answer below passes each card through these two.
    // `asHeld`, INSIDE the reply's own expression, nothing awaited after it: where the list holds the card, a copy of THE HELD CARD goes out — and
    // ONLY for the session of THIS conversation, judged again at the reply by the seam's own decision (seamOf): the ask's `sid` may name any
    // session, and a fork holds the same records, so its open question would be shown here. `checked`: a page of the old slab wears what
    // the file's own rows took back; `takenBack: 'unread'` = not known in time, said on the page in words
    const asHeld = (cards) => { const mm = listOf(); return mm ? HELD.asHeld(mm, cards, { from: listFrom(), ring: ringOf() }) : cards; };
    const checked = async (page, by, came) => (page.cards === 'range' || ref.host ? { cards: page.messages, said: null } : HELD.takenBack({ fp, backend: ref.backend, from: page.fromLine, to: page.toLine, cards: page.messages, once: by, came }));
    // …AND WHAT NO FILE GIVES BACK STANDS IN ITS PLACE AMONG THEM (主开发 r16001): `dueLines` learns the lines off the loop, `withOwn` lays the cards in the reply
    const OWN = { fp, backend: ref.backend, end: gap.tailStartLine }, worn = async (page, by, came) => (await Promise.all([checked(page, by, came), HELD.dueLines(listOf(), OWN)]))[0];
    let bare = false; const withOwn = (cards, page) => { const laid = HELD.ownCards(listOf(), cards, { ...OWN, from: page.fromLine, to: page.toLine, ...whose() }); bare = laid.ownCards === 'unread'; return laid; };   // `bare`: they are not laid, and the page says so

    // THE FILE MOVED UNDER THE PAGES DRAWN (E7 step two, 主开发 r9479): a line of the old one says nothing here, so the next older page is asked BY ID, by the topmost card drawn (`before`, and some
    // that follow it): it ends with that card's own line in the file as it stands. Ids this file does not hold are said by name, never a guessed line (r9141 (7)); no road ends unanswered (r9361)
    let endLine = parseInt(req.query.endLine), missing = 0;
    if (typeof req.query.before === 'string') {
      let at; try { at = gap.parts ? { unplaced: 'unread' } : await transcripts.lineOfRecord(ref, fp, req.query.before, places && places.known ? places.list.own : null); }
      catch (e) { if (e && e.code === 'transcript_reader_restarting') { unread(e); return readerRefused(e); } paged('refused'); const code = causeOf(e) || 'transcript-unreadable'; return res.status(503).json({ error: code, code }); }
      if (at.unplaced) { paged(at.gone ? 'lost' : 'refused'); return res.json({ anchor: 'unplaced', cause: at.unplaced, tailStartLine: gap.tailStartLine, totalLines: gap.totalLines, ...(gap.file ? { file: gap.file } : {}) }); }
      endLine = at.line + 1; missing = at.missing || 0;
    }
    const count = Math.min(parseInt(req.query.count) || 2000, 8000);
    const startLine = landed === null ? parseInt(req.query.startLine) : Math.max(0, parseInt(req.query.startLine) - want + landed);
    let fromLine, toLine;
    // whole=1: seek anywhere (jump/teleport reads by ABSOLUTE file line);
    // default clamps to [0, tailStartLine) so scroll-up never re-reads the tail: to the line the asking list begins at, where its stamp says it (`ceiling`). Where none does (its file moved,
    // its session ended and the window stayed) `tailStartLine` is another load's, and what lies between it and the page asked for would be on no page: the line asked is the page's own word
    const ceil = req.query.whole || gap.ceiling !== 'stamp' ? gap.totalLines : gap.tailStartLine;
    if (Number.isFinite(startLine)) {
      fromLine = Math.max(0, Math.min(startLine, ceil));
      toLine = Math.min(ceil, fromLine + count);
    } else if (Number.isFinite(endLine)) {
      toLine = Math.min(endLine, ceil);
      fromLine = Math.max(0, toLine - count);
    } else {
      return res.status(400).json({ error: 'endLine or startLine required' });
    }
    if (fromLine >= toLine) return res.json({ messages: [], fromLine: 0, toLine: 0, tailStartLine: gap.tailStartLine, ...(gap.file ? { file: gap.file } : {}) });
    // E1: the slab begins (and a downward read ends) at a RUN START; the answer says the lines it REALLY covers, and its own exit
    let back;
    const cutKey = toLine > gap.tailStartLine ? null : gap.ceiling === 'stamp' ? ((seam.stamp && seam.stamp.runCut) || null) : (gap.runCut || null);   // r8097: an unstamped ceiling's exit (or held call) names its key too; r16099: to every page above the loaded part, for that message may reach past the first
    const down = Number.isFinite(startLine), since = Date.now(), read = async (line) => {
      const at = line === null ? (down ? fromLine : toLine) : line, lines = once ? ONCE.pageLines(once, at, toLine - fromLine, down ? { down, end: ceil } : {}) : { from: fromLine, to: toLine };
      if (lines.from >= lines.to) return { messages: [], fromLine: down ? at : 0, toLine: down ? ceil : at };   // from there on every record has its place elsewhere
      const slab = await transcripts.gapSlabAt(ref, fp, lines.from, lines.to, { prefix: seam.prefix, snapEnd: down, follows: req.query.follows === '1' || line !== null, totalLines: gap.totalLines, parts: gap.parts || null, once, since, bytes: gap.read ? gap.read.fid.size : null, cutKey, results: true, ...road, jump: !!req.query.whole, meets: req.query.meets === 'range' || req.query.meets === 'hub' ? req.query.meets : null, stamp: seam.stamp });
      return !once ? slab : Object.assign(slab, down ? { fromLine: slab.fromLine > lines.from ? slab.fromLine : at } : { toLine: at });   // the lines passed over at its ends are covered too
    };
    try { back = await FILE.pageOf(once, read, worn, down ? { down, end: ceil } : {}); }
    catch (e) { if (e && e.code === 'transcript_reader_restarting') { unread(e); return readerRefused(e); } paged(causeOf(e) === 'range-not-ready' ? 'busy' : 'refused'); const why = causeOf(e), code = why || 'transcript-unreadable'; if (!why) console.error(`[history] an older page could not be made: ${(e && e.code) || 'no code'}`); return res.status(503).json({ error: code, code }); }
    const slab = back.page;
    res.json({ ...withOwn(asHeld(back.cards), slab), ...(back.said ? { takenBack: back.said } : {}), fromLine: slab.fromLine, toLine: slab.toLine, ...(landed === null ? {} : { landed }), ...(missing ? { missing } : {}), tailStartLine: gap.tailStartLine, totalLines: gap.totalLines, ...(gap.file ? { file: gap.file } : {}), ...(gap.ceiling ? { ceiling: gap.ceiling } : {}), ...(slab.runCut ? { runCut: slab.runCut } : {}), ...(slab.cards ? { cards: slab.cards } : {}) });
    paged(missing ? 'deeper' : bare ? 'bare' : slab.cards === 'late' ? 'late' : null);   // behind the answer: one that could not be made is none
  });

  // The SUB-AGENT ROSTER of a conversation (B-7473) — the click-through
  // FALLBACK for a codex collab row whose child thread id is not in the
  // transcript. 0.153.4 puts `agent_thread_id` on every SubAgentActivity item,
  // so the common path never gets here; older rollouts (and a spawn row seen
  // before the first activity item) do.
  //
  // Source of truth: each child's OWN session_meta `source.subagent.
  // thread_spawn` — the parent's rollout never lists its children. A REMOTE
  // session's children live on the other machine: say so (a silent [] would
  // read as "this sub-agent never existed").
  //
  // The walk runs OFF the event loop (B-7473 integration 2026-09-06): `collectCodexThreadMetasAsync`
  // is the transcript-worker twin the 5s poll already uses. A user-action
  // consumer is not an excuse — the sync walk measured 193 ms on a modest tree
  // (never block the event loop: no sync fs against a home that may be NFS).
  // The 10s per-root cache stays: the walk is not free even in the worker.
  const _subagentCache = new Map(); // rootThreadId → { at, list }
  router.get('/api/subagents', async (req, res) => {
    const backend = String(req.query.backend || 'claude');
    const threadId = String(req.query.threadId || '');
    if (backend !== 'codex') return res.json({ subagents: [], reason: 'unsupported-backend' });
    if (!threadId) return res.status(400).json({ error: 'threadId required' });
    if (req.query.host) return res.json({ subagents: [], reason: 'remote-machine' });
    const hit = _subagentCache.get(threadId);
    if (hit && Date.now() - hit.at < 10000) return res.json({ subagents: hit.list, cached: true });
    let list = [];
    try {
      const facts = await collectCodexThreadMetasAsync();
      if (!facts) return res.json({ subagents: [], reason: 'transcript_reader_restarting', readerGone: !!require('../adapters/codex').poolGone(), error: 'the transcript reader is restarting — try again in a moment' });   // row B-422c: no listing kept yet — said, never walked on the loop
      const { metas } = facts;
      list = metas
        .filter((m) => m.agentKind === 'subagent' && m.parentThreadId === threadId)
        .map((m) => ({
          agentPath: m.agentPath || '',
          nickname: m.agentNickname || '',
          threadId: m.threadId,
          depth: m.depth ?? null,
          startedAt: m.startedAt || m.updatedAt || 0,
        }))
        .sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0));
    } catch (e) {
      return res.status(500).json({ error: `sub-agent scan failed: ${e.message}` });
    }
    _subagentCache.set(threadId, { at: Date.now(), list });
    if (_subagentCache.size > 64) _subagentCache.delete(_subagentCache.keys().next().value);
    res.json({ subagents: list });
  });

  // Subagent messages for a given session + agentId — lane lg-recovery (主开发 r2350 / r2374): the SAME helper as the viewer's attach
  // (src/server/subagent-transcript.js: the place kept, the exact folder first, the other folders walked asynchronously; the transcript
  // pool's paged parse, the file whole), the history converted in paced slices (convertHistoryAsync) — the release listed the projects
  // root and every folder's workflows, read the whole file and converted every record at once HERE, on the hub's loop (1.4 s at 20 MB).
  // The candidate order is the release's: the cwd's folder first when given (its workflows next), then every project folder. A pool
  // that refuses answers 503 BY NAME (`refused`) — never a read on the loop.
  router.get('/api/subagent-messages', async (req, res) => {
    const { claudeSessionId, cwd, agentId } = req.query;
    if (!claudeSessionId || !agentId) return res.status(400).json({ error: 'claudeSessionId and agentId required' });
    const projectsDir = path.join(os.homedir(), '.claude', 'projects');
    try {
      const got = await require('../server/subagent-transcript').agentTranscript({ claudeSessionId: String(claudeSessionId), agentId: String(agentId), exactDir: cwd ? path.join(projectsDir, cwdToProjectDir(String(cwd))) : null, root: projectsDir });
      // r2865: ids not of the CLI's shape — refused by name before any file call (400); a file the helper does not judge inside this
      // conversation's own subagents folder answers as a missing one (below), so nothing tells whether a file elsewhere exists
      const refusedCode = got.said ? { refusedCode: got.said } : {};   // r3103 (4): the refusal's code with its values, beside its words
      if (got.aimed) return res.status(400).json({ error: `this agent's transcript is not asked by ids the CLI gives: ${got.refused}`, refused: got.refused, ...refusedCode, messages: [], total: 0, meta: {} });
      if (got.refused) return res.status(503).json({ error: `this agent's transcript could not be read here: ${got.refused}`, refused: got.refused, ...refusedCode, messages: [], total: 0, meta: {} });
      if (!got.fp) return res.json({ messages: [], total: 0, meta: {} });
      const mm = createMessageManager('claude', `sub-agent-${agentId}`);
      await mm.convertHistoryAsync(got.records);
      return res.json({ messages: mm.messages, total: mm.total, meta: got.meta || {}, ...(got.part ? { part: got.part } : {}) });   // B-12e0: the newest part only, said
    } catch (e) {
      return res.status(500).json({ error: `this agent's transcript read failed: ${(e && e.message) || e}` });
    }
  });

  // ── Dynamic-workflow (ultracode) POST-HOC detail ────────────────────────
  // A workflow run writes ONE terminal-state snapshot at
  //   <projectDir>/<claudeSessionId>/workflows/wf_<runId>.json
  // (NOT written live — verified empirically; live progress is TUI-only). It
  // carries the phase/agent tree + per-agent state/model + token totals. Each
  // agent's transcript is a normal subagent JSONL under
  //   <claudeSessionId>/subagents/workflows/wf_<runId>/agent-<id>.jsonl
  // reachable through the existing subagent viewer (candidate lists extended
  // below + in ws-handler). runId is globally unique, so a cross-session scan
  // is a safe last resort when cwd/claudeSessionId don't pin it down.
  // B-360d part 2 (lane chrome-157, 2026-11-21): a running workflow has no snapshot yet, and its card / window poll it every
  // 2.5 s; the snapshot finder's last resort walked EVERY session entry under ~/.claude/projects at each poll (on a stand-in home
  // of about 2 500 session entries: 17.6 ms of the hub's loop a poll). THE LAWS (rounds wvinqg1j4 / w5hvsu2v5, 主开发 r1811 /
  // r2339): A POLL NEVER LOSES A RUN THE RELEASE FOUND, and A POLL ASKS ONLY KNOWN PATHS — the cwd's own folder, the place kept for
  // THIS asker and run, the snapshot beside a found run dir: a bounded handful of stats. Anything that LISTS the projects folder is
  // THE HUB's LOOK (below): asynchronous, shared by every run waiting for it, started at most once a WF_LOOK_EVERY_MS for the hub;
  // until it answers, the poll says what it knows (a run whose place is not known yet is «locating»; «nowhere» after the look).
  const _wfWhere = new Map();   // `${kind}:${asker}:${runId}` → the place found, kept for that asker and run
  const WF_WHERE_MAX = 256;
  const keepWhere = (key, p) => { _wfWhere.delete(key); _wfWhere.set(key, p); if (_wfWhere.size > WF_WHERE_MAX) _wfWhere.delete(_wfWhere.keys().next().value); return p; };
  const keptWhere = (key) => { if (!_wfWhere.has(key)) return null; const p = _wfWhere.get(key); _wfWhere.delete(key); _wfWhere.set(key, p); return p; };   // a USE keeps it: the least recent use leaves first
  // THE HUB's LOOK: ONE asynchronous pass over the projects folder for every run a poll could not place (its run dir or its
  // snapshot), the runs wanted together riding one look (debounced), never more than one start a WF_LOOK_EVERY_MS. It lists the
  // root, each project folder, and each conversation's `subagents/workflows` and `workflows` — off the main loop — and answers per
  // run with every place it found; a poll takes the ASKER's own conversation first (a run id under two conversations is answered
  // from the asker's own, as the release's order did), else the first. ITS BOUNDS (round w7o3p5msx, 主开发 r2443): a look that
  // runs past WF_LOOK_DEADLINE_MS ends with what it found (a run it did not place keeps «locating»; only a WHOLE look answers
  // «nowhere»); the hub's reads OUT never pass WF_LOOK_LANES across looks — a read that never comes back keeps its lane, a later
  // look uses only the lanes that came back, and with none back it starts nothing and says so once in the journal.
  const WF_LOOK_EVERY_MS = 60 * 1000, WF_LOOK_LANES = 8, WF_LOOK_DEADLINE_MS = 30 * 1000, WF_WANT_TTL_MS = 5 * 60 * 1000, WF_WANT_MAX = 256;
  const _wfWant = new Map();    // runId → { askedAt, dirs: Map(asker → seq), snaps: Map(asker → seq) } — who could not place it, and its ask's place in law 3's order (the least recent ask leaves first past WF_WANT_MAX)
  const _wfFound = new Map();   // runId → { dirs: [{ sid, path }], snaps: [{ sid, path }], at, seq, kinds: { dirs, snaps }, whole } — the last look's answer
  // LAW 3's ORDER (round w6p1kgvv3, 主开发 r2735): an ask and a look's start are ordered by ONE number that only grows, stamped at
  // each ask and at each look's start — never the wall clock (a clock stepped back inside the minute would let a look that began
  // before the latest ask say «nowhere»); the minute's spacing and the asks' life keep the clock
  let _wfSeq = 0;
  const _wfOut = { root: 0, project: 0, conversation: 0 };   // the look's reads OUT for the hub, by the folder's class
  let _wfLook = null, _wfLookStart = 0, _wfLookTimer = null, _wfStrandSaid = false;
  const wfNow = () => (_wfLookTest.now ? _wfLookTest.now() : Date.now());
  const wfTimer = (fn, ms) => { const t = (_wfLookTest.setTimer || setTimeout)(fn, ms); if (t && t.unref) t.unref(); return t; };
  const wfOut = () => _wfOut.root + _wfOut.project + _wfOut.conversation;
  function runWorkflowLook() {
    const now = wfNow();
    for (const [id, w] of _wfWant) if (now - w.askedAt > WF_WANT_TTL_MS) { _wfWant.delete(id); _wfFound.delete(id); }   // nobody polls it now
    if (!_wfWant.size) return;
    const lanes = WF_LOOK_LANES - wfOut();
    _wfLookStart = now;   // the minute's start is spent whether a look starts or not
    if (lanes < 1) {
      if (!_wfStrandSaid) { _wfStrandSaid = true; console.warn(`[workflow] the hub's look starts nothing: ${wfOut()} reads of the projects folder are out and none came back (the root ${_wfOut.root}, project folders ${_wfOut.project}, conversation folders ${_wfOut.conversation}); a run not placed keeps «locating»`); }
      if (_wfLookTest.onLook) _wfLookTest.onLook({ started: false });
      return;
    }
    const startedAt = now, startedSeq = ++_wfSeq, found = new Map();
    const want = new Map([..._wfWant].map(([id, w]) => [id, { dirs: w.dirs.size > 0, snaps: w.snaps.size > 0 }]));
    let ended = false, whole = false, timer = null;
    const read = async (p, cls) => {   // ONE read of the look, counted out until it returns; none starts once the look has ended
      if (ended) return null;
      _wfOut[cls]++;
      let names = [];
      try { names = await fs.promises.readdir(p); } catch { } finally { _wfOut[cls]--; if (wfOut() < WF_LOOK_LANES) _wfStrandSaid = false; }
      return ended ? null : names;   // a read back after the deadline is not the ended look's answer
    };
    _wfLook = (async () => {
      const root = path.join(os.homedir(), '.claude', 'projects');
      const note = (id, kind, sid, p) => { let f = found.get(id); if (!f) { f = { dirs: [], snaps: [] }; found.set(id, f); } f[kind].push({ sid, path: p }); };
      const needDir = [...want.values()].some((w) => w.dirs), needSnap = [...want.values()].some((w) => w.snaps);
      const work = (async () => {
        const projects = (await read(root, 'root')) || [];
        const convs = [];
        // lane lg-recovery (主开发 r2446 / r2736): each conversation folder this look lists anyway is NOTED in the sub-agent helper's
        // conversation → project folder index (a by-product of these counted reads, no read of its own; the helper checks the shape)
        const noteFolder = require('../server/subagent-transcript').noteConversationFolder;
        for (const dir of projects) { const names = (await read(path.join(root, dir), 'project')) || []; for (const sid of names) if (!sid.endsWith('.jsonl')) { convs.push([dir, sid]); noteFolder(sid, dir); } }
        let next = 0;
        const lane = async () => {
          while (!ended && next < convs.length) {
            const [dir, sid] = convs[next++], base = path.join(root, dir, sid);
            if (needDir) for (const n of (await read(path.join(base, 'subagents', 'workflows'), 'conversation')) || []) if (want.get(n)?.dirs) note(n, 'dirs', sid, path.join(base, 'subagents', 'workflows', n));
            if (needSnap) for (const n of (await read(path.join(base, 'workflows'), 'conversation')) || []) { const id = n.endsWith('.json') ? n.slice(0, -5) : ''; if (want.get(id)?.snaps) note(id, 'snaps', sid, path.join(base, 'workflows', n)); }
          }
        };
        await Promise.all(Array.from({ length: lanes }, lane));
      })();
      whole = await Promise.race([work.then(() => true, () => false), new Promise((r) => { timer = wfTimer(() => r(false), _wfLookTest.deadlineMs || WF_LOOK_DEADLINE_MS); })]);
      ended = true; (_wfLookTest.clearTimer || clearTimeout)(timer);
      for (const [id, kinds] of want) if (_wfWant.has(id)) _wfFound.set(id, { ...(found.get(id) || { dirs: [], snaps: [] }), at: startedAt, seq: startedSeq, kinds, whole });
    })().catch(() => { }).finally(() => {
      _wfLook = null;
      if (_wfLookTest.onLook) _wfLookTest.onLook({ started: true, whole });
      if ([..._wfWant.values()].some((w) => w.askedAt > startedAt)) scheduleWorkflowLook();
    });
  }
  function scheduleWorkflowLook() {
    if (_wfLook || _wfLookTimer) return;
    const wait = Math.max(50, _wfLookStart ? _wfLookStart + WF_LOOK_EVERY_MS - wfNow() : 50);   // the runs wanted together ride ONE look
    _wfLookTimer = wfTimer(() => { _wfLookTimer = null; runWorkflowLook(); }, wait);
  }
  // an ASK: a poll of this asker that could not place the run; its place in law 3's order is this asker's first such poll since its last answer
  function wantWorkflow(runId, kind, asker) {
    const now = wfNow();
    let w = _wfWant.get(runId);
    if (w) _wfWant.delete(runId); else w = { askedAt: now, dirs: new Map(), snaps: new Map() };
    _wfWant.set(runId, w); w.askedAt = now;   // re-set: the least recent ask leaves first
    if (!w[kind].has(asker)) w[kind].set(asker, ++_wfSeq);
    while (_wfWant.size > WF_WANT_MAX) { const old = _wfWant.keys().next().value; _wfWant.delete(old); _wfFound.delete(old); }
    scheduleWorkflowLook();
  }
  // the asker's ask is ANSWERED — placed, or «nowhere» (the 404): the look no longer lists for it (a placed fork kept the
  // second listing on for every conversation, each minute)
  function answeredWorkflow(runId, kind, asker) {
    const w = _wfWant.get(runId); if (!w) return;
    w[kind].delete(asker);
    if (!w.dirs.size && !w.snaps.size) { _wfWant.delete(runId); _wfFound.delete(runId); }
  }
  // what the hub's look answered for this run and asker (the asker's own conversation first). A place found is an answer from
  // any look; «nowhere» only from a WHOLE look that looked for this kind and BEGAN AFTER THE LATEST ASK for the run — a run asked
  // under another folder before its own was written is not answered by a look that began before that ask
  function lookedPlace(runId, asker, kind) {
    const f = _wfFound.get(runId), w = _wfWant.get(runId);
    if (!f || !f.kinds[kind]) return { answered: false, path: null };
    const list = f[kind] || [], own = list.find((x) => x.sid === asker) || list[0] || null;
    if (own) return { answered: true, path: own.path };
    let latest = 0; if (w) for (const m of [w.dirs, w.snaps]) for (const seq of m.values()) if (seq > latest) latest = seq;
    return { answered: !!(f.whole && f.seq > latest), path: null };   // law 3 by its order (_wfSeq), never by the clock
  }
  function findWorkflowSnapshot(runId, claudeSessionId, cwd, runDir = null) {
    const projectsDir = path.join(os.homedir(), '.claude', 'projects');
    const tryPath = (p) => { try { return fs.existsSync(p) ? p : null; } catch { return null; } };
    const placedSnap = (p) => { answeredWorkflow(runId, 'snaps', claudeSessionId || ''); return p; };   // placed: this asker's ask for the look is cleared
    // 1) targeted: exact project dir for the cwd
    if (claudeSessionId && cwd) {
      const hit = tryPath(path.join(projectsDir, cwdToProjectDir(cwd), claudeSessionId, 'workflows', `${runId}.json`));
      if (hit) return placedSnap(hit);
    }
    // THE RUN IS FOUND: its snapshot, when written, is the one beside its run dir
    if (runDir) { const beside = tryPath(path.join(path.resolve(runDir, '..', '..', '..'), 'workflows', `${runId}.json`)); if (beside) return placedSnap(beside); }
    // the place kept for THIS asker and run, then the hub's look (the asker's own first) — never a listing on this road
    const key = 'snap:' + (claudeSessionId || '') + ':' + runId;
    { const kept = keptWhere(key); if (kept) { if (tryPath(kept)) return placedSnap(kept); _wfWhere.delete(key); } }
    const look = lookedPlace(runId, claudeSessionId || '', 'snaps');
    if (look.path && tryPath(look.path)) return placedSnap(keepWhere(key, look.path));
    wantWorkflow(runId, 'snaps', claudeSessionId || '');   // not placed: the hub's look names it (asynchronous, shared, at most once a minute)
    return null;
  }

  function normalizeWorkflowSnapshot(o, runId) {
    const wp = Array.isArray(o.workflowProgress) ? o.workflowProgress : [];
    const phaseMap = new Map(); // phaseIndex -> phase
    const ordered = [];
    const ensurePhase = (idx, title) => {
      let p = phaseMap.get(idx);
      if (!p) { p = { index: idx, title: title || `Phase ${idx}`, agents: [] }; phaseMap.set(idx, p); ordered.push(p); }
      else if (title && !p._titled) { p.title = title; p._titled = true; }
      return p;
    };
    for (const e of wp) if (e && e.type === 'workflow_phase') ensurePhase(e.index, e.title)._titled = true;
    const noPhase = { index: 0, title: 'Agents', agents: [] };
    for (const e of wp) {
      if (!e || e.type !== 'workflow_agent') continue;
      const pi = e.phaseIndex != null ? e.phaseIndex : 0;
      const p = pi === 0 && !phaseMap.has(0) ? noPhase : ensurePhase(pi, e.phaseTitle);
      p.agents.push({
        index: e.index || 0, label: e.label || '', model: e.model || '',
        state: e.state || 'queued', agentId: e.agentId || '',
        phaseTitle: e.phaseTitle || p.title,
      });
    }
    const phases = ordered.filter(p => p.agents.length || true);
    if (noPhase.agents.length) phases.push(noPhase);
    phases.sort((a, b) => a.index - b.index);
    for (const p of phases) { p.agents.sort((a, b) => (a.index || 0) - (b.index || 0)); delete p._titled; }
    let result = o.result;
    if (result != null && typeof result !== 'string') { try { result = JSON.stringify(result, null, 2); } catch { result = String(result); } }
    return {
      runId: o.runId || runId,
      workflowName: o.workflowName || o.summary || 'Workflow',
      summary: o.summary || '',
      status: o.status || (o.error ? 'failed' : 'completed'),
      durationMs: o.durationMs || 0,
      totalTokens: o.totalTokens || 0,
      totalToolCalls: o.totalToolCalls || 0,
      agentCount: o.agentCount || 0,
      error: o.error ? String(o.error).slice(0, 4000) : null,
      result: typeof result === 'string' ? result.slice(0, 20000) : null,
      timestamp: o.timestamp || null,
      phases,
    };
  }

  // The rich snapshot is written only at the END. While a run is in progress
  // (or after it stopped without one) the run dir is the truth: journal.jsonl
  // (started {key, agentId, label, phase} / result / failed, appended live),
  // agent-<id>.meta.json (description = label, workflowPhase, model) and the
  // agent-<id>.jsonl transcripts. src/workflow-disk.js parseRunDir turns them
  // into the view — labels + phases since CLI 2.1.267 (older runs: states only),
  // and a LIVENESS verdict from the files' mtimes (no write for 10 min, no live
  // tree, no snapshot ⇒ `stalled`, never `running`). Token totals exist only in
  // the snapshot (or the live tree while this server holds it).
  function findWorkflowRunDir(runId, claudeSessionId, cwd) {
    const projectsDir = path.join(os.homedir(), '.claude', 'projects');
    const sub = (base) => path.join(base, 'subagents', 'workflows', runId);
    const tryDir = (p) => { try { return fs.existsSync(p) && fs.statSync(p).isDirectory() ? p : null; } catch { return null; } };
    const placedDir = (p) => { answeredWorkflow(runId, 'dirs', claudeSessionId || ''); return p; };   // placed: this asker's ask for the look is cleared
    if (claudeSessionId && cwd) { const h = tryDir(sub(path.join(projectsDir, cwdToProjectDir(cwd), claudeSessionId))); if (h) return placedDir(h); }
    // the place kept for THIS asker and run (a fork's view of its parent's run), then the hub's look — never a listing here
    const key = 'dir:' + (claudeSessionId || '') + ':' + runId;
    { const kept = keptWhere(key); if (kept) { if (tryDir(kept)) return placedDir(kept); _wfWhere.delete(key); } }
    const look = lookedPlace(runId, claudeSessionId || '', 'dirs');
    if (look.path && tryDir(look.path)) return placedDir(keepWhere(key, look.path));
    wantWorkflow(runId, 'dirs', claudeSessionId || '');
    return null;
  }

  // Journal retry chains (2.181.1): the arithmetic lives in src/workflow-disk.js (ONE implementation); a local run's journal is
  // read through journalOf below — the disk view and the snapshot's superseded tagging read the same kept fold (B-360d part 2)

  // ONE live view for the card AND the window (2.369.119, owner: "怎么这个内外实现还不一样？"):
  // the normalizer of the session that launched the run holds the harness's own
  // task_progress tree (phases/labels/states/last tool) on taskInfo.workflow —
  // lay it over the disk view by agentId (src/workflow-live.js). Local and
  // remote sessions alike: the stream is parsed HERE, so the tree lives here.
  function liveTreeFor(runId) {
    try {
      for (const [, s] of activeSessions) {
        const n = s && s._normalizer;
        const ti = n && typeof n.taskInfoById === 'function' ? n.taskInfoById(runId) : null;
        if (ti && ti.workflow) return ti;
      }
    } catch { /* a normalizer mid-teardown */ }
    return null;
  }
  // THE disk view of every live return (2026-09-26): parseRunDir over the run
  // dir's parts, the stream tree laid over it when this server holds one. A
  // tree counts as proof of life only while the stream has not closed the task
  // itself (a level-set close is a guess, not a close) AND its newest record is
  // fresh (treeAlive, lane Q verify: a tree replayed after a restart is as old
  // as its records). `now` judges the FILES (the host's clock for a remote run;
  // 0 = no clock ⇒ liveness unknown); the tree's freshness is judged by THIS
  // server's clock, the one that stamped it.
  function liveView(parts, { runId, snapshotPresent = false, now = Date.now() }) {
    const ti = liveTreeFor(runId);
    const treeLive = treeAlive(ti, Date.now());
    const view = parseRunDir({
      runId, snapshotPresent, now, liveTree: treeLive,
      ...(parts.attempts ? { attempts: parts.attempts } : { journalLines: String(parts.journalText || '') }),   // local: the kept fold; remote: the host's text
      metas: parts.metas || {}, agentFiles: parts.agentFiles || [], scriptName: parts.scriptName || '',
      newestMtime: parts.newestMtime || 0,
    });
    const out = ti ? mergeLiveWorkflow(view, ti.workflow, ti.usage || null) : view;
    if (parts.attempts && parts.attempts.tailUnread) out.journalTailUnread = true;   // SAID: a line past the bound has not ended yet
    return out;
  }
  // The local run dir's parts, read OFF the event loop (a 2.5 s poll per open
  // window): the journal, every file's mtime (the newest = the run's last sign
  // of life), each agent's meta.json (cached by path + mtime — written once at
  // spawn) and the persisted script's name.
  const _wfMetaCache = new Map();
  async function readRunDirParts(runDir, runId) {
    const fsp = fs.promises;
    let names = []; try { names = await fsp.readdir(runDir); } catch {}
    const attempts = await journalOf(runDir);   // B-360d part 2: the journal folded as it grows, never parsed whole a poll
    let newestMtime = 0;
    const metas = {};
    await Promise.all(names.map(async (n) => {
      const fp = path.join(runDir, n);
      let st; try { st = await fsp.stat(fp); } catch { return; }
      if (!st.isFile()) return;
      if (st.mtimeMs > newestMtime) newestMtime = st.mtimeMs;
      const m = n.match(/^agent-([0-9a-f]+)\.meta\.json$/);
      if (!m) return;
      const hit = _wfMetaCache.get(fp);
      if (hit && hit.mtimeMs === st.mtimeMs) { metas[m[1]] = hit.meta; return; }
      try {
        const meta = JSON.parse(await fsp.readFile(fp, 'utf-8'));
        metas[m[1]] = meta;
        _wfMetaCache.set(fp, { mtimeMs: st.mtimeMs, meta });
        if (_wfMetaCache.size > 4000) _wfMetaCache.delete(_wfMetaCache.keys().next().value);
      } catch { /* half-written — the next poll reads it */ }
    }));
    // Best-effort workflow name from the persisted script filename (<name>-<runId>.js).
    let scriptName = '';
    try {
      const scriptsDir = path.join(path.resolve(runDir, '..', '..', '..'), 'workflows', 'scripts');
      for (const f of await fsp.readdir(scriptsDir)) { if (f.endsWith(`-${runId}.js`)) { scriptName = f; break; } }
    } catch {}
    return { attempts, metas, agentFiles: names, scriptName, newestMtime };
  }
  // THE JOURNAL, FOLDED AS IT GROWS (B-360d part 2, lane chrome-157): a live run's journal is append-only and its result lines
  // carry each agent's whole result. Every poll read and parsed it WHOLE — at 300 agents × 32 KB results (a 9.4 MB journal,
  // the test machine) the loop held 75 ms a poll, three pollers every 2.5 s. Kept per run dir: the bytes read so far, the last
  // JOURNAL_EDGE of them and their fold; a poll reads only the bytes appended since and folds their complete lines, a slice at a
  // time (≤ JOURNAL_SLICE, the loop given back between); a line longer than a slice waits as pieces (joined once, at its end).
  // A journal that shrank, was replaced (another inode) or was REWRITTEN IN PLACE (the bytes just before where the fold goes on
  // are not the ones it read there — checked whenever the file moved) is read again from its start; the pollers of one run
  // share one read. A last line with no newline yet is folded once it is whole JSON (the old whole-text parse read it too).
  const _wfJournals = new Map();
  // A line that never ends is kept up to JOURNAL_TAIL_MAX bytes; past it its bytes are dropped (only its first JOURNAL_HEAD_KEEP
  // kept), the poll's answer says the journal's tail cannot be read yet, and the line, once it ends, is folded from its head alone
  // (its type and agent: a result never parsed whole) — round w5daqaxxs
  const JOURNAL_SLICE = 512 * 1024, JOURNAL_EDGE = 64, JOURNAL_TAIL_MAX = 1024 * 1024, JOURNAL_HEAD_KEEP = 4096;   // the kept tails' worst sum: 64 runs × (1 MiB + one 512 KiB slice) ≈ 96 MiB (round w5hvsu2v5)
  const freshJournal = () => ({ ino: null, mtimeMs: 0, offset: 0, edge: Buffer.alloc(0), tail: [], tailLen: 0, skipHead: null, fold: journalFold(null, '') });
  function journalOf(runDir) {
    let e = _wfJournals.get(runDir);
    if (e && e.inflight) return e.inflight;
    if (!e) e = { ...freshJournal(), inflight: null };
    _wfJournals.delete(runDir); _wfJournals.set(runDir, e);   // the newest last; the oldest goes past 64 runs
    if (_wfJournals.size > 64) _wfJournals.delete(_wfJournals.keys().next().value);
    const fp = path.join(runDir, 'journal.jsonl');
    e.inflight = (async () => {
      let st = null; try { st = await fs.promises.stat(fp); } catch { st = null; }
      if (!st) { Object.assign(e, freshJournal()); return journalAttemptsOf(e.fold); }
      if (st.ino !== e.ino || st.size < e.offset) Object.assign(e, freshJournal(), { ino: st.ino });
      const moved = st.size > e.offset || st.mtimeMs !== e.mtimeMs;
      if (moved) {
        let fh = null;
        try {
          fh = await fs.promises.open(fp, 'r');
          if (e.offset > 0) {   // REWRITTEN IN PLACE? the bytes before the fold's offset must be the ones it read there
            const b = Buffer.alloc(e.edge.length);
            const got = await readExact(fh, b, 0, b.length, e.offset - e.edge.length);   // the counted reader: a short count is «not the bytes it read there»
            if (got !== b.length || !b.equals(e.edge)) Object.assign(e, freshJournal(), { ino: st.ino });
          }
          while (e.offset < st.size) {
            const want = Math.min(JOURNAL_SLICE, st.size - e.offset);
            const buf = Buffer.alloc(want);
            const bytesRead = await readExact(fh, buf, 0, want, e.offset);   // the counted reader: the piece is what it read; none = the file's end as it stands (the next look reads on)
            if (!bytesRead) break;
            const piece = buf.subarray(0, bytesRead);
            e.offset += bytesRead;
            e.edge = Buffer.from(piece.length >= JOURNAL_EDGE ? piece.subarray(piece.length - JOURNAL_EDGE) : Buffer.concat([e.edge, piece]).subarray(-JOURNAL_EDGE));
            const nl = piece.lastIndexOf(0x0a);   // the pieces waiting hold no newline: a line's end is in this piece or not read yet
            if (nl < 0) {
              if (e.skipHead) continue;   // a line past the bound: its bytes are not kept
              e.tail.push(piece); e.tailLen += piece.length;
              if (e.tailLen > JOURNAL_TAIL_MAX) { e.skipHead = Buffer.from(Buffer.concat(e.tail).subarray(0, JOURNAL_HEAD_KEEP)); e.tail = []; e.tailLen = 0; }
              continue;
            }
            // a newline byte never sits inside a UTF-8 sequence: the cut is a line's end, the text decodes whole
            let text;
            if (e.skipHead) {   // the line past the bound ends here: folded from its head alone, the lines after it read whole
              const head = e.skipHead.toString('utf8'); e.skipHead = null;
              // the head's FIRST matches name the line: the CLI writes `type`, `key` and `agentId` before the payload (a result's text)
              const ty = /"type"\s*:\s*"(\w+)"/.exec(head), ag = /"agentId"\s*:\s*"([0-9a-f]+)"/.exec(head), ky = /"key"\s*:\s*"([^"\\]{1,200})"/.exec(head);
              if (ty && ag) journalFold(e.fold, JSON.stringify({ type: ty[1], agentId: ag[1], ...(ky ? { key: ky[1] } : {}) }));
              text = piece.subarray(piece.indexOf(0x0a) + 1, nl + 1).toString('utf8');
            } else text = Buffer.concat([...e.tail, piece.subarray(0, nl + 1)]).toString('utf8');
            e.tail = nl + 1 < piece.length ? [piece.subarray(nl + 1)] : []; e.tailLen = e.tail.length ? e.tail[0].length : 0;
            journalFold(e.fold, text);
            if (e.offset < st.size) await new Promise((r) => setImmediate(r));   // the loop given back between slices
          }
        } catch { /* a read that failed keeps what it folded; the next poll goes on from there */ } finally { if (fh) await fh.close().catch((err) => console.warn('[workflow] the journal\'s close failed:', err && err.message)); }
        e.mtimeMs = st.mtimeMs;
      }
      if (moved && e.tail.length && !e.skipHead) { const t = Buffer.concat(e.tail).toString('utf8').trim(); let whole = false; if (t.endsWith('}')) { try { JSON.parse(t); whole = true; } catch { } } if (whole) { journalFold(e.fold, t); e.tail = []; } }
      return e.skipHead ? { ...journalAttemptsOf(e.fold), tailUnread: true } : journalAttemptsOf(e.fold);
    })().finally(() => { e.inflight = null; });
    return e.inflight;
  }

  router.get('/api/workflow', async (req, res) => {
    const { claudeSessionId, cwd, runId, host } = req.query;
    if (!runId || !/^wf_[\w-]{1,64}$/.test(runId)) return res.status(400).json({ error: 'valid runId required' });
    // REMOTE session's workflow (2.191.0, real report "workflow not found"):
    // the snapshot + run dir live on the HOST — one read-only compound probe
    // (hosts.fetchWorkflowState, 2s TTL) feeds the same decision tree as the
    // local path below via the shared pure cores.
    if (host) {
      try {
        const st = await hosts.fetchWorkflowState(String(host), runId, String(claudeSessionId || ''), String(cwd || ''), { by: pressOfReq(req) });
        if (!st.snapText && !st.hasRunDir) return res.status(404).json({ error: 'workflow not found (no run directory or snapshot for this id)' });
        const attempts = journalAttemptsFromText(st.journalText);
        // the host's own clock judges the host's mtimes (no skew between machines);
        // no NOW line ⇒ no clock ⇒ liveness `unknown` (running), never the hub's
        // clock against the host's mtimes (lane Q verify)
        const now = st.now ? st.now * 1000 : 0;
        // the newest mtime of EVERY file of the run (NMT — meta.json too, the local
        // read's rule), never only the journal + transcripts (lane Q verify)
        const liveParts = { journalText: st.journalText, metas: st.metas || {}, agentFiles: st.agentFiles, scriptName: st.scriptName, newestMtime: Math.max(st.journalMtime || 0, st.agentMtime || 0, st.newestMtime || 0) * 1000 };
        if (st.snapText) {
          const liveS = Math.max(st.journalMtime || 0, st.agentMtime || 0);
          if (st.snapMtime && liveS > st.snapMtime + 15) return res.json(liveView(liveParts, { runId, snapshotPresent: true, now }));
          try {
            const out = normalizeWorkflowSnapshot(JSON.parse(st.snapText), runId);
            for (const ph of out.phases || []) for (const ag of ph.agents || []) {
              if (attempts.superseded.has(ag.agentId) && ag.state !== 'done') ag.state = 'superseded';
            }
            return res.json(out);
          } catch (err) { return res.status(500).json({ error: 'failed to parse workflow snapshot: ' + err.message }); }
        }
        return res.json(liveView(liveParts, { runId, now }));
      } catch (err) { return res.status(502).json({ error: 'remote workflow fetch failed: ' + err.message, ...(refusedByName(err) ? { code: err.code } : {}) }); }   // row B-0577: its list's «no» to this look goes by its name
    }
    // Terminal snapshot wins (it's complete). Prefer it even if the run dir
    // also still exists (snapshot is written at completion, dir lingers) —
    // EXCEPT when the run was RESUMED: resumeFromRunId REUSES the runId
    // (verified from real transcripts), so a killed run's terminal snapshot
    // lingers while the resumed run appends to the same journal — the viewer
    // showed the frozen 'killed' state for the whole resumed execution (real
    // report). Journal/agent activity meaningfully AFTER the snapshot ⇒ the
    // run is going again ⇒ serve the live skeleton until the new terminal
    // snapshot overwrites it. Margin: completed runs write the snapshot ≤0.1s
    // after the last journal line; a resume trails it by minutes.
    const runDir = findWorkflowRunDir(runId, claudeSessionId || '', cwd || '');
    const fp = findWorkflowSnapshot(runId, claudeSessionId || '', cwd || '', runDir);   // B-360d part 2: a run found is not walked for
    if (fp) {
      try {
        if (runDir) {
          const snapMs = fs.statSync(fp).mtimeMs;
          let liveMs = 0;
          try { liveMs = fs.statSync(path.join(runDir, 'journal.jsonl')).mtimeMs; } catch {}
          try {
            for (const f of fs.readdirSync(runDir)) {
              if (/^agent-[\w-]+\.jsonl$/.test(f)) liveMs = Math.max(liveMs, fs.statSync(path.join(runDir, f)).mtimeMs);
            }
          } catch {}
          if (liveMs > snapMs + 15000) return res.json(liveView(await readRunDirParts(runDir, runId), { runId, snapshotPresent: true }));
        }
      } catch {}
      try {
        const out = normalizeWorkflowSnapshot(JSON.parse(fs.readFileSync(fp, 'utf-8')), runId);
        // Retry attempts stay tagged in the FINISHED view too (the run dir
        // lingers next to the snapshot; harmless if it's already gone)
        try {
          if (runDir) {
            const { superseded } = await journalOf(runDir);   // B-360d part 2: the kept fold, never the whole journal read on the loop
            for (const ph of out.phases || []) for (const ag of ph.agents || []) {
              if (superseded.has(ag.agentId) && ag.state !== 'done') ag.state = 'superseded';
            }
          }
        } catch {}
        return res.json(out);
      }
      catch (err) { return res.status(500).json({ error: 'failed to parse workflow snapshot: ' + err.message }); }
    }
    // No snapshot — the run dir's view: running while it writes (or this server
    // holds its live tree), `stalled` once nothing has been written for 10 min.
    if (runDir) return res.json(liveView(await readRunDirParts(runDir, runId), { runId }));
    // NOT PLACED YET (B-360d part 2, r2339): the hub's look has not answered for this run — it is asynchronous and starts at most
    // once a minute — so the poll says what it knows: «locating», a running view with no agents (the window keeps polling a
    // running run); a WHOLE look begun after the run's latest ask that answered «nowhere» for both is the release's 404, and it
    // answers this asker's ask (a later poll asks again)
    if (!lookedPlace(runId, claudeSessionId || '', 'dirs').answered || !lookedPlace(runId, claudeSessionId || '', 'snaps').answered) {
      return res.json({ ...liveView({ attempts: journalAttemptsOf(journalFold(null, '')), metas: {}, agentFiles: [], scriptName: '', newestMtime: 0 }, { runId }), locating: true });
    }
    answeredWorkflow(runId, 'dirs', claudeSessionId || ''); answeredWorkflow(runId, 'snaps', claudeSessionId || '');
    return res.status(404).json({ error: 'workflow not found (no run directory or snapshot for this id)' });
  });

  // RESCUE a poisoned transcript (2.360.0): monster records stubbed in place,
  // full backup, atomic swap — see transcripts.rescue for the contract.
  router.post('/api/session-rescue', async (req, res) => {
    try {
      const { sessionId, cwd, backend } = req.body || {};
      if (!sessionId) return res.status(400).json({ error: 'sessionId required' });
      res.json(await transcripts.rescue({ sessionId: String(sessionId), cwd: String(cwd || ''), backend: backend || 'claude' }));
    } catch (e) { res.status(e && ['rescue-running', 'rescue-busy', 'rescue-pending', 'rescue-cap'].includes(e.code) ? 409 : 400).json({ error: e.message, ...(e && typeof e.code === 'string' ? { code: e.code } : {}), ...(e && e.marked === false ? { marked: false } : {}), ...(e && Number.isFinite(e.since) ? { since: e.since } : {}) }); }   // r10125: a refusal keeps its code (the second press: 409); r10792: a press refused before any mark says so (R2: its page keeps nothing of it)
  });

  router.post('/api/kill-pid', async (req, res) => {
    if (!require('../server/page-end.js').personsPress(req, res)) return;   // 主开发 r16058: a person's press on a page of this hub alone
    const { pid, start, host } = req.body;   // B-55ac: number AND start, as the row carried them — a number alone ends nothing (src/server/page-end.js)
    if (!pid || typeof pid !== 'number') return res.status(400).json({ error: 'pid required' });
    const PE = require('../server/page-end.js');
    try {
      if (host) {
        // remote EXTERNAL/tmux session: the pid lives ON the host — validate
        // and kill THERE. The local-only path failed silently forever, and a
        // colliding LOCAL pid could even pass the claude check and kill the
        // wrong process (real report: terminate一直不成功).
        const r = await hosts.killRemotePid(String(host), pid, { start, by: require('../device-audit.js').byOfReq(req) });
        return res.json({ success: true, gone: !!r.gone });
      }
      // THE SAME QUESTION AS THE REMOTE BRANCH ABOVE, SO THE SAME RULE (B-3185
      // r4). `hostId` is a parameter, never a branch — but this route WAS a
      // branch: remote asked a whole-argv substring, local asked
      // `ps -o comm=` + `.includes('claude')`. Both are retired here. comm is
      // not the executable test it looks like: it is 15 bytes of a name the
      // process may set itself (measured — node renames its own main thread to
      // `MainThread`, so an npm-installed `node …/claude-code/cli.js` reported
      // NOT-claude and Terminate answered "PID is not a claude process" for a
      // real live CLI), and as a SUBSTRING it also accepts anything that calls
      // itself `claude-…`. isCliProcess is the sweep's own rule; codex is
      // accepted because the remote branch always did and the sidebar lists
      // both backends' external sessions.
      const r = PE.endShown(PE.askedEnd(pid, start), {
        what: 'an agent a page showed',
        test: (pid) => {
          if (!isCliProcess(pid, 'claude') && !isCliProcess(pid, 'codex')) throw Object.assign(new Error('PID is not a claude/codex process'), { status: 400 });
        },
        before: (pid) => { try { require('../server/unexpected-exit').markAskedByPid(pid, 'user-kill'); } catch { } }, // B-f698 verify r1: a user kill is never "unexpected"
      });
      res.json({ success: true, gone: r.gone });
    } catch (err) { res.status(err.status || 500).json(PE.endRefusalBody(err) || { error: err.message }); }
  });

  // Short response cache: discovery spawns subprocesses (pgrep/tmux) and
  // scans lock files + project dirs — with several clients polling, each poll
  // paid the full cost. 2s TTL collapses concurrent polls into one scan.
  let _sessionsCache = null;
  let _sessionsCacheAt = 0;
  let _sweepInFlight = null; // concurrent polls share ONE async sweep (2.242.0)
  // the sweep's -cure (B): rebuilds that failed IN A ROW while a list is served — from SWEEP_STALE_SAY_AFTER on, every answer
  // says so (listStale) and the page draws one line with its door; the first good sweep clears it
  let _sweepFails = 0, _sweepFailWhy = '', _sessionsBuiltAt = 0, _sweepStartedAt = 0, _sweepFailDeadline = false, _sessionsBegunAt = 0;   // _sessionsBegunAt: when the sweep of the list in hand BEGAN (listAnew)
  _sweepFailsOf = () => ({ fails: _sweepFails, why: _sweepFailWhy, builtAt: _sessionsBuiltAt, triedAt: _sweepTriedAt, begunAt: _sessionsBegunAt, running: _sweepStartedAt > 0 });   // triedAt: the last ATTEMPT (a failure moves it too — with no list yet as well)

  // The sweep body — ASYNC since 2.242.0. It ran execFileSync end-to-end and a
  // live V8 profile on the busiest fleet pod (22 live sessions, heavy claude
  // turns) caught ONE sweep blocking the event loop for 5.1s (sequential
  // pgrep×22 + tmux + per-lock ps×2; each sync fork 100-300ms under load,
  // pgrep's 2s timeout bounding the worst sweeps at tens of seconds). With the
  // sidebar polling at 5s this froze the WHOLE instance every few seconds for
  // as long as a client was connected — the "everything is slow while I work,
  // fine when I come back later" class. Subprocess calls are now async and
  // PARALLEL (wall = slowest single command, loop never blocks).
  // the sweep's -cure r2 (its read's M2): ANY failure of a rebuild while a list is in hand — the pool call, another harness's
  // discover, the kept metas — is counted and the last list stands; with none yet it throws (a 500, as before)
  // the chain's -cure (主开发 12:08Z, (2)): a list that stopped refreshing is SAID IN SECONDS — a sweep that ran past its deadline
  // is said at once (not at the second), and a sweep still in flight past SWEEP_LATE_SAY_MS says it while it runs
  /** what the programs call the conversations that run here (the sweep's `titles`): each one's live name follows, told once for all of them */
  const hearTitles = (titles) => {
    if (!Array.isArray(titles) || !titles.length || typeof ctx.noteTitle !== 'function') return; const { addressableId } = require('../claude-lock-capture.js'), by = new Map(titles.map((t) => [`${t[0]}:${t[1]}`, t])); let news = 0;
    for (const [, s] of activeSessions) { const id = s && !s.host ? addressableId(s) : null, t = id ? by.get(`${s.backend || 'claude'}:${id}`) : null; if (t && ctx.noteTitle(s, require('../server/called.js').wasGiven(s, t[2]) ? t[4] : t[2], { first: t[3], tell: false })) news++; if (t && s._nameAsk) require('../server/name-ask.js').current()?.firstSaid(s, t[3]); }
    if (news) ctx.tellActive?.();
  };
  const _runSessionsSweep = async () => {
    _sweepStartedAt = Date.now();
    try { const r = await _sweepOnce(); _sweepFailDeadline = false; return r; }
    catch (e) {
      if (!_sessionsCache) throw e;
      _sweepFails++; _sweepFailWhy = String((e && (e.code || e.message)) || 'error').slice(0, 120); _sweepFailDeadline = !!(e && e.deadline);
      sweepRoadSaid('stale', _sessionsCache.count, e); _sessionsCacheAt = Date.now(); return _sessionsCache;
    } finally { _sweepStartedAt = 0; _sweepTriedAt = Date.now(); }
  };
  const _sweepOnce = async () => {
    // B-47e2 (R5's local leg, FLAG-GATED default OFF: agentd.localDiscovery):
    // the FS-scan FACTS (lock files, project-dir listing, tail ids) come from
    // device #0's discovery snapshot — computed in a daemon CHILD process, so
    // a slow/NFS home can never stall this 5s-polled hot path. Everything
    // LOCAL about the sweep stays local: webui-pid mapping, tmux enrichment,
    // claimJsonls, assembly. Snapshot failure ⇒ the local scan below, i.e.
    // exactly the pre-flag behaviour. Latency is metered (local-disc-snap-ms)
    // — the design's own gate for defaulting this on.
    let devSnap = null;
    if (serverSetting?.('agentd.localDiscovery') === true && hosts?.device) {
      try {
        const t0 = Date.now();
        const dm = await hosts.device(null);
        const r = await dm.discoverySnapshot();
        if (r && Array.isArray(r.jsonls) && Array.isArray(r.locks)) {
          devSnap = r;
          global.__vsMetric?.('local-disc-snap-ms', Date.now() - t0);
        }
      } catch (e) { global.__vsEvent?.('local-disc-snap-failed', require('../account-pool-auto.js').journalTextOf(String(e && e.message), 80)); }
    }
    // S3 (docs/design-harness-plugins.md §2.4): every chat harness discovers
    // its OWN sessions through its descriptor's `store.discover` — claude =
    // session-store.discoverClaudeSessions (the former inline Steps 1-3,
    // moved VERBATIM: webui-pid map, lock-first claims, tmux enrichment),
    // codex = listCodexThreadsAsync (the rollout walk + /proc scan in the
    // transcript worker — this 5s hot path no longer touches the tree on the
    // loop). The route only MERGES: the first harness to name a session key
    // wins (claude before codex, exactly the old order). A harness without a
    // store (shell) has nothing to discover. Unknown backends cannot appear:
    // only registered descriptors are iterated.
    // lane door-day-one-landing: the processes under a SIGN-IN terminal (its shell, the claude it runs, one level more) —
    // the claude a login started in $HOME showed as an ACTIVE session named after the account (its folder); never a row
    const signInPids = new Set();
    for (const [id, s] of activeSessions) {
      if (!s || s._purpose !== 'sign-in') continue;
      let root = s._childPid || null;
      // r6050 (d) (lane hub-loop-stalls, 主开发 r6052): the sign-in terminal's root pid from its side file, read OFF the loop — the
      // list's rebuild reads nothing of the data folder synchronously (unread: no root, as before)
      if (!root) { try { root = JSON.parse(await fs.promises.readFile(path.join(BUFFERS_DIR, id + '.json'), 'utf-8')).childPid || null; } catch { root = null; } }
      if (!root) continue;
      signInPids.add(root);
      for (const k of readChildPids(root)) { signInPids.add(k); for (const g of readChildPids(k)) signInPids.add(g); }
    }
    // B-891e (the sweep held the loop 1.35 s per poll at 12 543 transcripts): every harness but claude discovers HERE, as
    // before; claude's walk, the merge (the registry's order — the first to name a key wins), the kept metas, the sort and
    // the answer's bytes run in the «sessions-sweep» worker (src/sessions-sweep.js), which gets only what this thread
    // alone knows. NO ROW OF CLAUDE'S IS BUILT ON THIS THREAD while a worker answers — with no worker and no list yet, the old road ONCE (sweepInThread, said).
    const order = [], others = {}, bound = [];
    let offLoop = null;   // the ONE harness whose discover the worker runs (its descriptor's store.discoverInSweep — claude's)
    for (const h of listHarnesses()) {
      if (!h.store || typeof h.store.discover !== 'function') continue;
      order.push(h.id);
      if (h.store.accountBound === true) bound.push(h.id);
      if (h.store.discoverInSweep === true && !offLoop) offLoop = h.id;
      else others[h.id] = await h.store.discover({ activeSessions, webuiPids, devSnap });
    }
    for (const id of Object.keys(others)) others[id] = require('../server/conversation-delete-wiring.js').withoutDeleted(id, others[id]);   // row B-333c: one that a person deleted, and that its program still names
    require('../server/conversation-record.js').look();   // row B-333c: is a conversation's own file gone? (not more often than every half hour, in a thread of its own)
    for (const h of listHarnesses()) {   // …what VibeSpace has of those stands in the list, behind the program's own rows: a file that is there says its own
      if (!h.store || h.store.recordFrom !== 'file') continue;
      const rows = require('../server/conversation-record.js').onlyOurs(require('../server/own-lines-store.js').rowsBeside(path.dirname(BUFFERS_DIR), h.id, [], activeSessions)); if (rows.length) { const id = `${h.id}, kept by VibeSpace`; order.push(id); others[id] = rows; }
    }
    for (const h of listHarnesses()) {   // row B-333c: …and the conversations that only VibeSpace has kept, of the programs whose words stand in no file of theirs (an agent with no list of its own; OpenCode while its service is off)
      if (!h.store || h.store.keepsHead !== true) continue;
      if (!order.includes(h.id)) order.push(h.id);
      others[h.id] = [...(others[h.id] || []), ...require('../server/own-lines-store.js').rowsBeside(path.dirname(BUFFERS_DIR), h.id, others[h.id], activeSessions)];
    }
    let kept = [];
    try { kept = typeof ctx.stoppedSessions === 'function' ? await ctx.stoppedSessions() : []; } catch (e) { console.warn('[sessions] the kept stopped metas:', e.message); }
    // lane hub-loop-stalls unit 1 of (g) (主开发 r6456): the set and the child pids below are read by the hub's pid pass OFF the loop —
    // this sweep calls a running claude «external» when its pid is not in the set, so it awaits the pass in flight: never older than the release's
    await require('../server/webui-pids.js').settled();
    const active = [];
    for (const [id, s] of activeSessions) if (s && s.claudeSessionId) active.push([id, { claudeSessionId: s.claudeSessionId, _childPid: s._childPid || null, _cliSaidId: s._cliSaidId || null, _lockSaidId: s._lockSaidId || null, _wentOn: s._wentOn || null, _forkRequested: !!s._forkRequested }]);   // rows B-8c35, B-560b: what the one reader asks (src/window-conversation.js)
    // THE BOUND ON WHAT CROSSES THE THREAD (the readers' small (a)): in — the rows of the other harnesses and the kept metas,
    // at most SWEEP_ROWS_IN_MAX (past it the sweep is refused here, said: the last list stands); out — the answer's bytes, at
    // most SWEEP_ANSWER_MAX_BYTES (the worker refuses past it, said); the held rows are a subset of the rows
    const rowsIn = kept.length + Object.values(others).reduce((n, a) => n + (Array.isArray(a) ? a.length : 0), 0);
    if (rowsIn > SWEEP_ROWS_IN_MAX) throw Object.assign(new Error(`the sweep's input is ${rowsIn} rows (the bound is ${SWEEP_ROWS_IN_MAX})`), { code: 'sweep-input-too-big' });
    // the manager design's piece 7: an ENDED row with words waiting carries `waiting` {n, code, until} — read here for the few
    // conversations a store names (as fresh as the sweep), merged into the stopped rows by the sweep's assembler
    let waiting = null;
    try { waiting = typeof ctx.waitingAll === 'function' ? ctx.waitingAll() : null; } catch (e) { console.warn('[sessions] the waiting notices:', e.message); }
    for (const id of bound) holderOver(others[id]); holderOver(kept);   // B-4373 slice 1a (r10995 (a)): the holder record outranks the old root's index and the kept record
    const payload = {
      active, webuiPids: [...(webuiPids || [])], devSnap, order, offLoop, others, signInPids: [...signInPids], kept, waiting, bound, maxBytes: _sweepTest.answerMaxBytes || SWEEP_ANSWER_MAX_BYTES, factsEtag: keptFactsEtag(),   // UNIT A (r12446): facts cross only when the answer changed
      facts: { roots: SP.snapshot(), blocked: DOOR.snapshot(), reals: reals.packed(), tmux: [...(await require('../session-store').getTmuxPaneMapAsync())] },   // B-323e: the pane map asked HERE (the main thread, through the starter) — the worker never starts tmux
    };
    let out;
    // a FIRST sweep (no list yet) waits for the serial lane's turn briefly — a worker not running yet means the old road once
    try { out = await sweepPool().call('sessionsSweep', payload, { timeoutMs: _sweepTest.timeoutMs || SWEEP_TIMEOUT_MS, waitMs: _sessionsCache ? SWEEP_QUEUE_MS : (_sweepTest.firstQueueMs || FIRST_QUEUE_MS) }); }
    catch (e) {
      // the worker down (its respawn backing off), wedged past its deadline, throwing, or its pool closed: THE LAST ANSWER
      // STANDS (the outer catch counts it, said) — never a walk on the loop while there is one. With none yet (a first
      // sweep), the old road ONCE, on this thread, said — ONLY when no worker exists at all (主开发 12:08Z, (1)): SafeFs's wait
      // ended with nothing that ran it (noWorker); B-3b03: no pool has an inline door any more, so its belt's `sweep-pool-down` went with it. A sweep that RAN — past its
      // deadline (the storage that held the worker), throwing, refused for its size — is said (a 500 with its words), and
      // that storage is never walked again on the loop
      if (_sessionsCache) throw e;
      if (!(e && e.noWorker)) throw e;
      out = await require('../sessions-sweep.js').sweepInThread(payload);
    }
    const buf = Buffer.isBuffer(out.buf) ? out.buf : Buffer.from(out.buf.buffer, out.buf.byteOffset, out.buf.byteLength);
    sweepRoadSaid(out.onLoop ? 'loop' : 'worker', out.count);
    _sweepStats = { ms: out.ms, rows: out.count, at: Date.now(), road: out.onLoop ? 'loop' : 'worker' };
    try { global.__vsMetric?.('sessions-sweep-ms', out.ms); } catch { }
    _sessionsCache = { buf, etag: out.etag, count: out.count };
    reals.want([...(Array.isArray(out.unread) ? out.unread : []), ...takeUnread()]);   // 主开发 r18901: what no row could say yet; the rows say so until it lands
    hearTitles(out.titles);
    noteSweepReply(out);   // UNIT A (r12441 / r12446): the kept facts of the rows this sweep saw — replaced when its answer changed, else kept — where the cache is filled
    _sessionsCacheAt = _sessionsBuiltAt = Date.now(); _sessionsBegunAt = _sweepStartedAt;
    if (out.onLoop) _sessionsCacheAt = 0;   // 主开发 r18901: a list built on this thread probed no network drive, so a folder's name may stand there as it reads: the next poll has the worker's
    _sweepFails = 0; _sweepFailWhy = '';
    _heldRows = out.held; // heldAccountOf's rows (ws-create's resume seam; heldAccountOfNow's fallback when the kept copies cannot be read in time): the stopped rows that name an account or an account-bound harness
    // B-a5a4 follow-up r2/r3 met (the seam merges the kept copies NOW into the last sweep's stopped rows AS DISCOVERED): the sweep
    // hands the HELD keys' rows as discovered (out.heldDisc) — every other key's discovered row names no account (a merge only
    // fills one) and a kept copy is a stopped row, so merging the copies into it or into nothing answers alike; no round trip
    _sweptStopped = Array.isArray(out.heldDisc) ? out.heldDisc : null;
    return _sessionsCache;
  };

  // the boot phase's `sessions-index` step (src/server/boot-phase.js): the FIRST sweep runs at boot, not on the first
  // page's request — a page that reloads into a fresh server finds it cached (or joins it in flight)
  const discoveryPaused = () => { try { return !!(ctx.paused && ctx.paused('discovery')); } catch { return false; } };
  _pausedOf = discoveryPaused; _rescuesOf = () => transcripts.rescues();
  _warmSweep = () => {
    if (!_sweepInFlight) _sweepInFlight = _runSessionsSweep().finally(() => { _sweepInFlight = null; });
    return _sweepInFlight;
  };
  router.get('/api/sessions', async (req, res) => {
    try {
      // 4500ms: clients poll at 5s — a 2s TTL guaranteed every poll missed
      // the cache and ran the full sweep (audit round-2, high)
      // lane fuse-canary-notice (B-b327): while the server's own mount is wedged the sweep's schedule waits — the last
      // answer stands (never an empty list); with no answer yet it runs
      // lane cache-warmth-tiles: each answer carries the live conversations' prompt-cache facts, built per answer
      // (the sweep's 4.5 s cache never ages them) and only while the person's switch is on — off costs nothing
      // B-360d rank 9: the sweep's answer is SERIALISED ONCE (sendSessions) — every page polling it shares the bytes
      // the sweep's -cure (B): a list served while its rebuilds keep failing SAYS SO (listStale: since when, how many in a row,
      // why) from the second failure on — the page draws one line with its Retry door
      const answer = (body) => {
        const warm = serverSetting?.('desktop.cacheWarmth') === true ? warmthDiff(activeSessions, ctx.cacheFactsOf) : null;
        const runFor = _sweepInFlight && _sweepStartedAt ? Date.now() - _sweepStartedAt : 0, late = runFor > (_sweepTest.lateSayMs || SWEEP_LATE_SAY_MS);   // the delta read (S1/S2): no «3 × the last sweep's cost» term — uncapped, it hid a hang behind one slow good sweep; a long healthy sweep's line says it is still being rebuilt
        const why = discoveryPaused() ? `discovery is paused (a storage mount is not answering)${_sweepFailWhy ? ' — ' + _sweepFailWhy : ''}` : late && !_sweepFails ? `a rebuild has run ${Math.round(runFor / 1000)} s` : _sweepFailWhy;
        const said = _sweepFails >= SWEEP_STALE_SAY_AFTER || (_sweepFails >= 1 && _sweepFailDeadline) || late;   // (2): a deadline at once; a long sweep while it runs
        const stale = said && _sessionsBuiltAt ? { listStale: { since: _sessionsBuiltAt, ageMs: Math.max(0, Date.now() - _sessionsBuiltAt), fails: _sweepFails, why, ...(late ? { running: Math.round(runFor / 1000) } : {}), ...(discoveryPaused() ? { paused: true } : {}) } } : null;   // ageMs: the hub's own reading (a device's clock may be off)
        // B-80cb (主开发 r1355 B): a list answered from the last whole sweep while another runs says its age — every time, not only late
        const aged = _sweepInFlight && body === _sessionsCache && _sessionsBuiltAt ? { listAge: { since: _sessionsBuiltAt, ageMs: Math.max(0, Date.now() - _sessionsBuiltAt) } } : null;
        // 主开发 r10125 (iii): a rescue running or just ended rides every answer — each client's card shows «Rescuing», then leaves it with
        // the outcome (the presser's own page has its POST's reply; the others learn it here, at their next poll)
        const rv = transcripts.rescues(), resc = Object.keys(rv).length ? { rescues: rv } : null;
        return sendSessions(res, body, warm || stale || aged || resc ? { ...(warm || {}), ...(stale || {}), ...(aged || {}), ...(resc || {}) } : null);
      };
      // the page's Retry (?rebuild=1): past the 4.5 s cache, now — and it WAITS for that sweep (its answer is the fresh list or
      // the failure counted); a discovery pause still holds it (a wedged mount is never walked for a Retry)
      const rebuild = req.query && req.query.rebuild === '1';
      if (_sessionsCache && (discoveryPaused() || (!rebuild && Date.now() - _sessionsCacheAt < (_sweepTest.cacheTtlMs ?? 4500)))) return answer(_sessionsCache);
      // coalesce: N clients missing the cache together share ONE sweep — the
      // sync handler serialized them for free; the async one must do it itself
      if (!_sweepInFlight) {
        _sweepInFlight = _runSessionsSweep().finally(() => { _sweepInFlight = null; });
      }
      // the sweep's -cure (C): WITH A LIST IN HAND a poll waits at most POLL_WAIT_MS for the fresh one, then gets the list it
      // has — never a long sweep's whole wait (a cold walk, a wedged worker: up to SWEEP_TIMEOUT_MS)
      if (_sessionsCache && !rebuild) {
        let t = null;
        await Promise.race([_sweepInFlight.catch(() => null), new Promise((r) => { t = setTimeout(r, _sweepTest.pollWaitMs || POLL_WAIT_MS); })]);
        clearTimeout(t);
        return answer(_sessionsCache);
      }
      answer(await _sweepInFlight);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Full TODO list (the agent's own TodoWrite / codex plan) for the expanded
  // card — reads taskState() from the transcript, so it works for stopped and
  // restored sessions too (the live pill rides active-sessions instead).
  router.get('/api/session-todos', async (req, res) => {
    try {
      const { backend, backendSessionId, claudeSessionId, cwd, host } = req.query;
      const b = backend || 'claude';
      const rid = backendSessionId || claudeSessionId;
      if (!rid) return res.json({ todos: [] });
      // Remote session: pull the transcript into the data/remote-jsonl cache
      // first (same pattern as /api/session-messages) — without it the Steps
      // list only worked if a chat attach had already warmed the cache.
      // the machine for EVERY harness (hostId is a parameter, never a branch); the service decides what it is asked for: a harness
      // whose task state reads its transcript (the descriptor's taskStateFromTranscript — claude) is asked of that machine, another's
      // state (codex: the wrapper's side file) is read here, as the release did — never a local thread start (B-952b: codex's empty steps)
      const st = await transcripts.taskState({ backend: b, sessionId: rid, cwd, host: host || null, webuiId: typeof req.query.webuiId === 'string' ? req.query.webuiId : null, by: pressOfReq(req), gone: () => !!(req.socket && req.socket.destroyed) });   // B-952b smalls: the window's own conversation (B-cd4b r1093: a hung-up asker keeps the mark)
      res.json({ todos: st.todos || [], ...(st.hostFetchError ? { hostFetchError: String(st.hostFetchError) } : {}), ...(st.hostFetchCode ? { hostFetchCode: st.hostFetchCode } : {}), ...(st.hostOffline ? { hostOffline: true } : {}) });   // B-5cf8: an unreachable machine is said, never «no steps»
    } catch (e) { res.json({ todos: [], error: (e && e.message) || String(e) }); }
  });

  router.get('/api/active', (req, res) => {
    const sessions = [], page = !require('../write-origin.js').pressBearer(req.headers || {});   // a person's page, or a credential (an agent's, a job's, an automation key's)
    for (const [id, s] of activeSessions) {
      sessions.push({
        id,
        name: s.name,
        cwd: s.cwd,
        createdAt: s.createdAt,
        backend: s.backend,
        backendSessionId: s.backendSessionId || s.claudeSessionId || null,
        sessionKey: getSessionKey(s),
        claudeSessionId: s.claudeSessionId || null,
        standsFor: s._metaUnread ? require('../server/session-meta-verdict.js').windowIdOf(s._metaUnread) : undefined,   // row B-6cfa: one that is not read yet stands under its socket's name: the window it is, for a page that lays its saved windows
        early: typeof ctx.earlyOf === 'function' ? ctx.earlyOf(s, id, { page }) : undefined,   // row B-34bd: as the live list's, by the one function both ask (task-groups-wiring earlyIn): a waiting fork shows its source's id
        start: typeof ctx.startOf === 'function' ? ctx.startOf(s, id, { page }) : undefined,   // row B-16eb: …and of one that has its id: whether its window's start began it (task-groups-wiring startIn)
        standing: typeof ctx.standingOf === 'function' ? ctx.standingOf(s, { page }) : undefined, wentOn: typeof ctx.wentOnOf === 'function' ? ctx.wentOnOf(s, { page }) : undefined,   // row B-0848: a terminal whose program went on (standing), and one that let a conversation go (wentOn), as the live list's
        unspoken: require('../codex-session-store').restsCodex(s) || undefined,   // row B-9a0f, as the live list's
        opens: require('../window-reach.js').opensThere(s),   // row B-9a0f, as the live list's
        letGo: s._letGoThreads || undefined,   // 主开发 r15104 (b): as the live list's (server.js activeSessionsPayload) — a page's restore matches its saved rows against THIS list
        sourceKind: s.sourceKind || null,
        agentKind: s.agentKind || 'primary',
        agentRole: s.agentRole || '',
        agentNickname: s.agentNickname || '',
        parentThreadId: s.parentThreadId || null,
        accountId: s._accountId || null,
        accountName: s._accountId ? (ctx.accounts?.nameShownOf?.(s._accountId) || ctx.accounts?.providerRecordOf?.(s._accountId)?.label || 'API key') : null,   // a third-party provider's conversation: its record's name (lane lg-providers U2 cure — as its badge)
        accountTail: null,   // B-ba7d: NO key tail (GET /api/active is read by any credential) — the page lays the person's read on by accountId
        todo: s._todos || null,
        auth: ctx.sessionAuth ? ctx.sessionAuth(s) : null,
        mode: s.mode || 'terminal', ...(s.form ? { form: s.form, interactive: INTERACTIVE.rowOf(s, { page }) } : {}),   // row B-1c52: the third mode: what it waits for in its own words, or that a page of its own stands before its start
        host: s.host || null,
        hostName: (s.host && hosts && typeof hosts.nameOf === 'function' && hosts.nameOf(s.host)) || s.hostName || null,   // the rename's U1: from the record by id (the kept copy for a machine gone)
      });
    }
    // 主开发 r13614 (A), lane lg-providers: `?word=<a session id>` — THE HUB's WORD on that one session, from memory (boot-restore
    // sessionWordOf: live · restoring · kept + its conversation · none · not-read); a page holding a fork's window reads it after a refusal
    const asked = typeof req.query?.word === 'string' ? req.query.word.slice(0, 120) : '';
    const word = asked && typeof ctx.sessionWordOf === 'function' ? ctx.sessionWordOf(asked) : null;
    res.json(word ? { sessions, word } : { sessions });
  });
}

/** THE SESSION LIST'S WARMTH DIFF (lane cache-warmth-tiles, 2026-11-02): each live conversation's prompt-cache
 *  facts — usage-pool-engine `cacheFactsOf`, the SAME producer the pool's warm-cache hold judges — keyed by its webui
 *  id, beside the hub's own clock: a client places the instants on THIS clock, never on its own alone (the deadline
 *  cards' rule). A conversation whose TTL or last request is unknown is left out (no colour, never a guess); a fact that
 *  throws too. Each entry: {lastRequestAt, cacheTtlSec, lost, inFlight, turnStartedAt} (round 3).
 *  THE PROVENANCE (lane cache-warmth-compact, amendment 1): + `ttlSource` ('record' — the TTL the last response wrote;
 *  'inferred' — the billing state's fallback) and, when a record stated them, `cacheObserved` (read / created / cold) and
 *  its `cacheReadTokens` / `cacheCreatedTokens` — the hover says what the band projects from. AN UNKNOWN THAT HAS A REASON
 *  IS SENT, never drawn: `unknown: 'compacted'` (a compaction ended, no request since), `'no-request'` (a streamed chat
 *  conversation this hub started that named none yet) or `'unseen'` (restored / resumed with no stamp — r2) with no instant, so the client's tier is still 'unknown' (no band, ring, count or
 *  row) and only the hover says why. Every other unknown (no TTL — codex, a terminal view's guess) is left out as before. */
function warmthDiff(activeSessions, factsOf, now = Date.now()) {
  const warmth = {};
  if (typeof factsOf === 'function') {
    for (const [id, s] of activeSessions || []) {
      if (!s || s.isTmuxView) continue;
      let f = null; try { f = factsOf(s, now); } catch { f = null; }
      if (!f) continue;
      // a request in flight writes the cache from the instant it went out (the bounded turn law, round 3), stamp or none;
      // `lost` is decided hub-side (the member that served the last request ≠ the link's) — never a member id to a client
      const flying = !!(f.inFlight && f.turnStartedAt);
      const said = { ...(f.ttlSource ? { ttlSource: f.ttlSource } : {}), ...(f.cacheObserved ? { cacheObserved: f.cacheObserved, cacheReadTokens: Number(f.cacheReadTokens) || 0, cacheCreatedTokens: Number(f.cacheCreatedTokens) || 0 } : {}) };
      if (f.cacheTtlSec && (f.lastRequestAt || flying)) warmth[id] = { lastRequestAt: f.lastRequestAt || null, cacheTtlSec: f.cacheTtlSec, lost: f.lost === true, inFlight: flying, turnStartedAt: flying ? f.turnStartedAt : null, ...said };
      else if (f.unknownWhy === 'compacted' || f.unknownWhy === 'no-request' || f.unknownWhy === 'unseen') warmth[id] = { lastRequestAt: null, cacheTtlSec: f.cacheTtlSec || null, lost: false, inFlight: false, turnStartedAt: null, unknown: f.unknownWhy, ...(f.ttlSource ? { ttlSource: f.ttlSource } : {}) };
    }
  }
  return { warmth, serverNow: now };
}

/** B-360d rank 9 — THE SESSION LIST IS SERIALISED ONCE PER SWEEP. Measured on a scratch hub with 12 543 transcripts: the
 *  answer is 5.75 MB, and every page's poll re-serialised it (stringify, encode, the ETag's hash) — ten views opening at
 *  once were ONE 268 ms hold of the loop over a cached sweep. The sweep's worker makes the bytes and their weak ETag once
 *  (src/sessions-assemble.js answerBytes); every answer of that sweep sends them. The cache-warmth switch's per-answer
 *  diff (`warmth`, `serverNow`) is joined in after the sweep's keys — the same keys, in the same order, as
 *  `{ ...body, ...diff }` — and its answer carries no shared ETag.
 *  cache = { buf, etag } */
function sendSessions(res, cache, extra = null) {
  res.type('application/json');
  if (!extra) { res.set('ETag', cache.etag); return res.send(cache.buf); }
  res.set('ETag', `${cache.etag.slice(0, -1)}-w${(++_warmthTag).toString(36)}"`);   // its own tag: Express never hashes the 5.75 MB on the loop
  const x = Buffer.from(JSON.stringify(extra));
  return res.send(cache.buf.length > 2 ? Buffer.concat([cache.buf.subarray(0, cache.buf.length - 1), Buffer.from(','), x.subarray(1)]) : x);
}
/** THE SWEEP'S POOL (B-891e): src/sessions-sweep-worker.js on a pool of one — a sweep never waits behind a transcript
 *  read, nor holds one, and the device daemon's bundle never carries it; a deadline + respawn. */
const SWEEP_TIMEOUT_MS = 5 * 60e3;   // a cold walk of 12 543 transcripts on a slow home is CPU and reads, not a wedged mount
// the sweep's -cure: the pool is a SERIAL lane (src/safe-fs.js — a call waits for its turn in main on its own clock and runs on
// another), so a lookup that waited too long ENDS ITSELF and never terminates the worker under a sweep
const SWEEP_QUEUE_MS = 30e3;         // a sweep's wait for its turn (behind a lookup; the worker's respawn)
const FIRST_QUEUE_MS = 3e3;          // …a FIRST sweep's (no list yet): a worker that is not there by then ⇒ the old road once
const LOOKUP_MS = 20e3;              // a lookup's own run, and its wait behind a sweep — then it ends (null), the sweep goes on
// (C) a poll WITH A LIST IN HAND waits this long for the fresh one: a warm sweep at the owner's shape (12 543 transcripts) took
// 1.35–1.39 s (the claim's measure) — 2 s lets it through with margin and stays well under the pages' 5 s poll, so a poll
// never laps the next one
const POLL_WAIT_MS = 2000;
const SWEEP_STALE_SAY_AFTER = 2;     // (B) failed rebuilds in a row before every answer says the list is out of date
const SWEEP_LATE_SAY_MS = 15000;     // the chain's -cure (2): a sweep in flight this long is said while it runs (a deadline: at once)
const SWEEP_ANSWER_MAX_BYTES = 64 * 1024 * 1024;   // the chain's -cure (a): the answer's bytes the worker hands back, at most (about 140 000 rows)
const SWEEP_ROWS_IN_MAX = 200000;    // …and the rows handed in (the other harnesses' + the kept metas), at most
const _wfLookTest = {};              // the suite's seam for the hub's workflow look (test-workflow-disk §9 (e)): its clock, its timers, its deadline, a word at each look's end
const _sweepTest = {};               // the suite's seam: a stand-in worker script (a wedged / throwing / slow one), the sweep's deadline, a lookup's clock, a poll's wait, the cache's 4.5 s
let _sweepPool = null, _sweepRoad = 'worker', _sweepStats = null, _warmthTag = 0, _sweepFailsOf = null;
let _sweepTriedAt = 0;   // the -cure's read (S7): the end of the LAST sweep ATTEMPT, good or failed, list or none — what a lookup's sweep is spaced by
/** THE FALLBACK IS SAID (主开发 00:18Z): no worker and no list yet ⇒ the route runs the sweep ONCE on the main loop (sweepInThread) — the old road
 *  (about a second a poll at the owner's 12 543 transcripts). Said ONCE per outage where the owner looks (the journal,
 *  the telemetry event Diagnostics counts; a hold it makes is named by its own frames in the [loop-hold] line), and its
 *  end said once too — never a silent return to the loop. */
function sweepRoadSaid(road, rows, err = null) {
  if (road === _sweepRoad) return;
  const was = _sweepRoad; _sweepRoad = road;
  if (road === 'loop') {
    console.warn(`[sessions] the sessions sweep's worker is not running and no list was kept — the session list (${rows} rows) was built ON THE MAIN LOOP (the old road: it holds the loop)`);
    try { global.__vsEvent?.('sessions-sweep-on-loop', String(rows)); } catch { }
  } else if (road === 'stale') {
    console.warn(`[sessions] the sessions sweep failed (${String((err && (err.code || err.message)) || 'unknown').slice(0, 120)}) — the last list (${rows} rows) is served until a sweep answers again; nothing is walked on the main loop`);
    try { global.__vsEvent?.('sessions-sweep-stale', String((err && err.code) || 'error').slice(0, 40)); } catch { }
  } else console.log(`[sessions] the sessions sweep runs off the main loop again (after ${was === 'stale' ? 'serving the last list' : 'the old road'})`);
}
function sweepPool() {
  if (_sweepPool) return _sweepPool;
  const { SafeFs } = require('../safe-fs');
  // the serial lane never runs a job inline (a job with no live worker waits for one, then fails at its own wait); B-3b03: no
  // pool runs an op inline at all, so the belt that refused a sweep here (`sweep-pool-down`) is gone with the inline road
  _sweepPool = new SafeFs({ workerPath: path.join(__dirname, '..', 'sessions-sweep-worker.js'), name: 'sessions-sweep', poolSize: 1, timeouts: { default: SWEEP_TIMEOUT_MS },
    serial: { busy: { message: 'the session list is being rebuilt — try again in a moment', code: 'sweep_busy' } }, ...(_sweepTest.workerFile ? { workerPath: _sweepTest.workerFile } : {}) });
  return _sweepPool;
}

let _warmSweep = null;
// UNIT A (主开发 r12441 / r12443, lane nl-mounts): THE KEPT ROWS ARE REAL. Since the sweep moved off the loop (B-360d) the cache holds the
// answer's BYTES, its etag and its count — the release's kept-rows read (`_sessionsCache.sessions`) named a field nobody sets: no row was
// ever found, and may-use swept at every read of a stopped conversation. Now the sweep's own reply carries the few facts of each row
// (src/sessions-sweep.js keptFactsOf) and they are kept HERE, in this hub's memory, beside the cache: sessionKey → [key, folder, machine,
// harness, harness id, id]. Read by the two readers only (may-use's stored row; the job's stopped road): never sent to a page or another
// machine, and no log line prints a row's folder. A read starts no sweep and touches no disk.
let _keptFacts = null, _keptFactsEtag = null;
/** the facts → kept, with the etag of the answer they came with (a suite's seam: _noteSweepFacts) */
function noteSweepFacts(list, etag = null) { _keptFacts = Array.isArray(list) ? new Map(list.filter((f) => Array.isArray(f) && f[0]).map((f) => [String(f[0]), f])) : null; _keptFactsEtag = _keptFacts ? (etag || null) : null; }
/** r12446 (measured: 3.5–3.7 ms of the loop at 10 000 rows a reply): the payload's word to the sweep — the etag of the facts this route
 *  holds (null: none) — so the facts cross only when the answer changed; and a reply's handling where the cache is filled: a reply that
 *  carries facts replaces them, one that carries none (its answer is the route's own) keeps them (the product's own fill: _noteSweepReply) */
function keptFactsEtag() { return _keptFacts ? _keptFactsEtag : null; }
function noteSweepReply(out) { if (out && Array.isArray(out.facts)) noteSweepFacts(out.facts, out.etag || null); }
/** ONE conversation's kept facts by its sessionKey → { row } once a sweep answered (null: in no row of it — «not found», truly);
 *  { none: true, paused } before any sweep (paused: discovery is — a wedged mount; no sweep starts) */
function keptRowOf(key) {
  if (!_keptFacts) return { none: true, paused: !!(_pausedOf && _pausedOf()) };
  const f = _keptFacts.get(String(key || ''));
  return { row: f ? { sessionKey: f[0], cwd: f[1], host: f[2], backend: f[3], backendSessionId: f[4], sessionId: f[5] } : null };
}
let _rescuesOf = null; const rescuesNow = () => (_rescuesOf ? _rescuesOf() : {});   // row B-333c: a conversation whose file is being repaired is not deleted meanwhile
let _pausedOf = null;   // the route's discoveryPaused (a wedged mount: no sweep starts)
/** 主开发 r12518 A1 (lane nl-mounts): THE UNREAD ROAD's ONE READ. Kept facts not read this life (keptRow answers none) ask the route
 *  for ONE read of the list — its OWN single flight (_warmSweep joins a sweep in flight; never one a command), never while discovery is
 *  paused (a wedged mount is never walked for it, as the lookups' rule), spaced by the last ATTEMPT as the lookups are (a hub whose
 *  sweeps keep failing is not swept again at each command), NEVER awaited (the verdict that asked answers at once). So the unread
 *  window ends at the first read that lands, or says the pause. → 'paused' | 'reading' | 'none' (no route: nothing can read the list) */
function keptWarm() {
  if (!_warmSweep) return 'none';
  if (_pausedOf && _pausedOf()) return 'paused';
  if (Date.now() - _sweepTriedAt >= (_sweepTest.cacheTtlMs ?? 4500)) { try { Promise.resolve(_warmSweep()).catch(() => null); } catch { /* the route's own */ } }
  return 'reading';
}
let _heldRows = null;
let _sweptStopped = null;   // B-a5a4 follow-up r2: the last sweep's stopped rows AS DISCOVERED (heldAccountOfNow merges the kept copies into them)
/** B-a5a4 follow-up r3: the sweep's merge AND what it hands the seam — the stopped rows AS DISCOVERED (copies), then the kept
 *  copies merged into `rows` in place (the page's rows). One function, so the order is a fact a leg drives. */
// (B-891e: the sweep's rows are built in its worker — sessions-assemble keeps them as discovered before the same merge and the
// worker hands the held keys' ones back (out.heldDisc); this is the same order on this thread, the one the seam's legs drive)
function sweepMerge(rows, kept) {
  const discovered = rows.filter((r) => r && r.status === 'stopped').map((r) => ({ ...r }));
  mergeKeptStopped(rows, kept);
  _heldRows = rows; _sweptStopped = discovered;
  return rows;
}
let _stoppedOf = null;   // B-a5a4: boot-restore's stoppedSessions (set at setup)
const { NO_TRANSCRIPT_HERE } = require('../inbox-reopen.js');   // B-a5a4 (6): ONE sentence (it was spelled twice)
// B-a5a4 (1): a RESUME whose billing account was deleted degrades to the default login (ws-create) — never for a harness that
// keeps a conversation in its account's OWN store (`store.accountBound`): the default's store does not hold it
const ACCT_GONE_BOUND = 'the account this conversation lived in was deleted — its conversation stays in that account\'s own store, so it cannot be resumed on another login';
/** B-891e: THE ROWS FOR A READER ON THE LOOP, asked where they were built (the sweep's worker keeps the last sweep's rows):
 *  `sessionRow(key)` → one row | null (a For-you reply's reopen); `sessionRows(fields)` → the rows cut to `fields` (the
 *  search backfill — the one reader that wants them all, and asks rarely). A worker that holds no sweep yet (a respawn)
 *  is answered after one. */
async function askRows(op, payload) {
  if (!_warmSweep) return null;
  try {
    const lk = _sweepTest.lookupMs || LOOKUP_MS;
    let r = await sweepPool().call(op, payload, { timeoutMs: lk, waitMs: lk });   // ends ITSELF: never the sweep's worker
    if (r && r.none) {   // a worker that holds no sweep yet (a respawn): ONE sweep, waited for at most LOOKUP_MS (r3, S5) — never while
      if (_pausedOf && _pausedOf()) return null;   // discovery is paused (a wedged mount is never walked for a lookup)
      if (Date.now() - _sweepTriedAt < (_sweepTest.cacheTtlMs ?? 4500)) return null;   // the -cure's read (S7): spaced by the last ATTEMPT — a hub whose sweeps keep failing is not swept again at each reopen (locate() answers)
      let t = null;
      await Promise.race([Promise.resolve(_warmSweep()).catch(() => null), new Promise((done) => { t = setTimeout(done, lk); })]);
      if (t) clearTimeout(t);
      r = await sweepPool().call(op, payload, { timeoutMs: lk, waitMs: lk });
    }
    return r && !r.none ? r : null;
  } catch { return null; }
}
const sessionRow = async (sessionKey) => (await sessionRowAsked(sessionKey)).row;
/** …and whether the list ANSWERED (a resume by a key tells «not listed» from «no answer in time»: round 567) → { answered, row }. «No row» is an answer only of a list read
 *  just now: while discovery is paused, or where the fresh read below did not end in time or failed, the older list's silence says nothing of a newer conversation */
async function sessionRowAsked(sessionKey) {
  const from = Date.now() - (_sweepTest.cacheTtlMs ?? 4500), isNew = () => { const f = _sweepFailsOf ? _sweepFailsOf() : null; return !!f && (f.builtAt || 0) >= from; };
  let r = await askRows('sessionsLookup', { sessionKey });
  // the chain's -cure (b): a key the last sweep did not see may be NEWER than that sweep (a hub no page polls): ONE fresh sweep —
  // bounded by LOOKUP_MS, never while discovery is paused, never when the last sweep is younger than the cache — then ask again
  // its read (S5): spaced by the last ATTEMPT, not the last good sweep — sweeps that keep failing are not re-run at each reopen
  const fo = _sweepFailsOf ? _sweepFailsOf() : null, lastAt = fo ? Math.max(fo.builtAt || 0, fo.triedAt || 0) : 0, lk = _sweepTest.lookupMs || LOOKUP_MS;
  if (r && !r.row && _warmSweep && !(_pausedOf && _pausedOf()) && Date.now() - lastAt > (_sweepTest.cacheTtlMs ?? 4500)) {
    let t = null;
    await Promise.race([Promise.resolve(_warmSweep()).catch(() => null), new Promise((done) => { t = setTimeout(done, lk); })]);
    if (t) clearTimeout(t);
    r = await askRows('sessionsLookup', { sessionKey });
  }
  return { answered: !!r && (!!r.row || isNew()), row: (r && r.row) || null };
}
/** IS THE LIST IN HAND AS NEW AS AN END (row B-96a4, 主开发 r16888), `endedAt` = when the conversation's kept record says it ended. Until the next sweep the row of one that ended is still that
 *  of a running one, which names no machine; on a hub no page polls nothing else reads the list again. A record is written within END_KEPT_MS of its end, so a sweep that began after that has
 *  read it, and what its row does not name then the next one does not bring either (a conversation that a terminal took up again is listed as running, by no machine, for as long as it runs there). → true · false: not yet (one read is asked for, not awaited: keptWarm) · 'paused': discovery is, so nothing reads it */
const END_KEPT_MS = 60000;
const holdsEnd = (endedAt) => endedAt > 0 && ((_sweepFailsOf ? _sweepFailsOf() : {}).begunAt || 0) >= endedAt + END_KEPT_MS;
const listHolds = (endedAt) => holdsEnd(endedAt) || (keptWarm() === 'paused' ? 'paused' : false);
/** …and THE LIST READ ANEW for that, once: the route's own single flight, by the rule of the lookup above: never while discovery is paused, spaced by the last attempt, waited for LOOKUP_MS at
 *  most → true: the list in hand is as new as that end, or of a sweep that began after this ask · false: not yet · 'paused' */
async function listAnew(endedAt = 0) {
  if (holdsEnd(endedAt)) return true;
  if (_pausedOf && _pausedOf()) return 'paused';
  if (!_warmSweep) return false;
  const at = Date.now(), facts = () => (_sweepFailsOf ? _sweepFailsOf() : {}), f = facts();
  if (!f.running && at - Math.max(f.builtAt || 0, f.triedAt || 0) <= (_sweepTest.cacheTtlMs ?? 4500)) return false;
  let t = null;
  await Promise.race([Promise.resolve(_warmSweep()).catch(() => null), new Promise((done) => { t = setTimeout(done, _sweepTest.lookupMs || LOOKUP_MS); })]);
  if (t) clearTimeout(t);
  return (facts().begunAt || 0) >= at;
}
/** how long ago the last good sweep of the list began (ms); Infinity: none yet */
const listAge = () => { const at = ((_sweepFailsOf ? _sweepFailsOf() : {}).begunAt) || 0; return at ? Date.now() - at : Infinity; };
async function sessionRows(fields = []) { return (await sessionRowsAsked(fields)) || []; }
/** …null where nobody answered, which is not «there are none» (src/server/folder-known.js seeds by it once) */
async function sessionRowsAsked(fields = []) { const r = await askRows('sessionsRows', { fields }); return r && Array.isArray(r.rows) ? r.rows : null; }
/** THE ACCOUNT A RESUME THAT STATES NONE GOES TO (lane dead-socket-keeps-chat-meta r2 — src/ws-create.js's ONE seam, so
 *  every door: the page's Resume, the For-you reply reopen, an automation's open) → {accountId} | {refuse} | null, over the
 *  last sweep's rows: the conversation's STOPPED row names its account (a kept meta's; the account root whose index lists
 *  it) ⇒ that account, never the harness default by accident; a harness that keeps a conversation in its account's own
 *  store (`store.accountBound` — antigravity) whose row names none ⇒ refused by name (the default's store does not hold
 *  it); no stopped row (a live one, a sweep not run yet) ⇒ null — nothing said, as before. */
const accountBoundOf = (backend) => { try { return require('../harnesses').get(backend || 'claude')?.store?.accountBound === true; } catch { return false; } };
// B-4373 slice 1a (主开发 r10995 (a)): THE HOLDER RECORD (src/server/conversation-holders.js) OUTRANKS every other place that names an
// account-bound conversation's account — the vendor's index of the OLD root (it still lists a moved conversation) and the kept stopped
// record (memory and disk). Asked FIRST here, the choke point heldAccountOfNow and boundElsewhereOf end in. A 'moving' row refuses by
// name; a record that cannot be read refuses by name (never read as «no move»); no row ⇒ the rows below, as before.
const holdersStore = () => { try { return require('../server/conversation-holders.js').shared(); } catch { return null; } };
const MOVING_NOW = 'This conversation\'s move to another account is not finished. Press Switch billing again to finish it, then resume it.';   // r11128 R10: a person's words
const HOLDERS_UNREAD = 'The record of moved conversations cannot be read, so this conversation is not resumed until it can be.';
// r11328 4: A MEMBER of a move in flight (a sub-agent its parent's row names) is refused naming ITS PARENT as the one to press — by the list's
// title (never an id; none ⇒ the untitled words); the page says it in the reader's language (`i18n`)
const MEMBER_MOVING = 'This is a sub-agent of «{parent}», whose move is not finished: press Switch billing on that conversation to finish it.';
const MEMBER_MOVING_UNTITLED = 'This is a sub-agent of another conversation whose move is not finished: press Switch billing on that conversation to finish it.';
// r11423 R2 (d): while the parent's move RUNS now (not a cut row), a press would only answer «in progress» — the words tell none
const MEMBER_RUNNING = 'This is a sub-agent of «{parent}», which is being moved to another account right now. It can be resumed once that move has ended.';
const MEMBER_RUNNING_UNTITLED = 'This is a sub-agent of another conversation, which is being moved to another account right now. It can be resumed once that move has ended.';
function holderOf(backend, id) {
  if (!accountBoundOf(backend)) return null;
  const CH = holdersStore();
  if (!CH) return null;
  let h = null;
  try { h = CH.rowOf(backend || 'claude', id); } catch { return { refuse: HOLDERS_UNREAD, code: 'holders_unread' }; }
  if (!h) return null;
  if (h.state === 'moving' && h.memberOf) {
    const parent = heldTitleOf(backend, h.memberOf);
    let runs = false; try { const J = require('../server/conversation-move.js').shared(); runs = !!(J && typeof J.isRunning === 'function' && J.isRunning(`${backend || 'claude'}:${h.memberOf}`)); } catch { runs = false; }
    const [titled, untitled] = runs ? [MEMBER_RUNNING, MEMBER_RUNNING_UNTITLED] : [MEMBER_MOVING, MEMBER_MOVING_UNTITLED];
    return parent ? { refuse: titled.replace('{parent}', parent), i18n: { key: titled, params: { parent } }, code: 'conversation-moving', accountId: h.holder }
      : { refuse: untitled, code: 'conversation-moving', accountId: h.holder };
  }
  return h.state === 'moving' ? { refuse: MOVING_NOW, code: 'conversation-moving', accountId: h.holder } : { accountId: h.holder, held: true };
}
/** r11328 4: a conversation's title as the list's rows name it (the last sweep's merged rows) → the title | '' (never its id) */
function heldTitleOf(backend, id, rows = _heldRows) {
  const k = `${backend || 'claude'}:${String(id || '').toLowerCase()}`;
  const r = (rows || []).find((x) => x && `${x.backend || 'claude'}:${String(x.backendSessionId || x.sessionId || '').toLowerCase()}` === k);
  const name = r && (r.cliTitle || r.name); return typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
}
/** the list's rows of an account-bound harness name the holder record's account (stopped rows only: a live row is its session's own
 *  account) — applied BEFORE the sweep's payload crosses into its worker (the assembler there never reaches the record); a record
 *  that cannot be read changes no row (the resume seam refuses by name). → the rows (changed in place) */
function holderOver(rows) {
  if (!Array.isArray(rows) || !holdersStore()) return rows;
  for (const r of rows) {
    if (!r || r.status === 'live' || !accountBoundOf(r.backend)) continue;
    const h = holderOf(r.backend, r.backendSessionId || r.sessionId);
    if (h && h.code === 'holders_unread') return rows;
    if (h && h.accountId) { r.accountId = h.accountId; if (h.code === 'conversation-moving') r.moving = true; }
  }
  return rows;
}
function heldAccountOf(backend, id, rows = _heldRows) {
  { const h = holderOf(backend, id); if (h) return h.held ? { accountId: h.accountId } : h; }
  const k = `${backend || 'claude'}:${id}`;
  const r = (rows || []).find((x) => x && x.status === 'stopped' && !x.forkPending && `${x.backend || 'claude'}:${x.backendSessionId || x.sessionId}` === k);
  if (!r) return null;
  if (typeof r.accountId === 'string' && r.accountId) return { accountId: r.accountId, ...(r.host ? { host: String(r.host) } : {}) };   // r11633 A2: a row another machine holds says so
  // B-a5a4 (4): a kept meta of an account-bound harness that named no account carries 'subscription' on its row (the machine's
  // own login — boot-restore stoppedSessions, as agy-discover's rows say it), so this seam AND the page's verdict read one account
  return accountBoundOf(backend) && r.ownLines !== true ? { refuse: NO_TRANSCRIPT_HERE } : null;   // (row B-333c: a row that VibeSpace's own lines made says nothing of the account: the stores are asked, below)
}
/** THE CONVERSATION's OWN FILES ANSWER WHERE NO ROW DOES (report fb-17e12f6c47's follow, lane bl-storage): an account-bound harness's list
 *  leaves conversations out (a sub-agent's row, one past its cut), and a page can still hold such a one open. «No row» then sent its resume to
 *  the default login, whose store does not hold it. The harness's own lookup (`store.holders`: one stat a store, off the loop,
 *  bounded) → {accountId} of the one store that holds it | {refuse} by name (a store not read; more than one copy; every store read, and none holds
 *  it: `nobody` — its account was deleted here, or its files were; the window then shows what VibeSpace kept of it) | null (a harness with no such lookup). */
const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
const HOLDERS_LATE = i18nKey('The account that holds this conversation cannot be told yet — the account stores did not answer in time; nothing was started. Try again in a moment.');
const HOLDERS_NOT_READ = i18nKey('The account that holds this conversation cannot be told yet — {n} of the account stores could not be read; nothing was started. Try again in a moment.');
// two holders: a person's page names them (HOLDERS_NAMED, the i18n); an agent's reply and the journal carry the count alone (HOLDERS_MANY, `refuse`; 主开发 r15207)
const HOLDERS_MANY = '{n} accounts each hold a copy of this conversation, so it cannot be told which one to resume it on; nothing was started.';
const HOLDERS_NONE = i18nKey("No account's store on this machine holds this conversation — it is not resumed on another account.");   // (src/ws-create.js says the same of a pool)
const HOLDERS_NAMED = i18nKey('{n} accounts each hold a copy of this conversation ({names}), so it cannot be told which one to resume it on; nothing was started.');
async function heldByFiles(backend, id, holders = null, accounts = null) {
  if (!accountBoundOf(backend)) return null;
  let r = null;
  try { const st = require('../harnesses').get(backend || 'claude')?.store, ask = holders || (st && typeof st.holders === 'function' ? (x) => st.holders(x) : null); r = ask ? await ask(String(id)) : null; } catch { r = null; }
  if (!r || !Array.isArray(r.holders)) return null;
  const no = (code, key, params) => ({ refuse: fillWords(key, params), code, i18n: { key, params } });
  if (Array.isArray(r.unread) && r.unread.length) return r.timedOut ? no('resume-holder-unknown', HOLDERS_LATE, {}) : no('resume-holder-unknown', HOLDERS_NOT_READ, { n: r.unread.length });
  if (r.holders.length > 1) {
    // `names` (the page says a { word } in the reader's language): a person's own account name as it is; the machine's login and an account this hub does not know by a word, never an id
    const ids = r.holders.map((x) => x || 'subscription'), n = ids.length;
    const nameOf = (x) => { const name = heldNameOf(backend, x, accounts); return x === 'subscription' ? { word: name } : name === x ? { word: i18nKey('Unknown account') } : name; };
    return { refuse: fillWords(HOLDERS_MANY, { n }), code: 'resume-two-holders', holders: ids, i18n: { key: HOLDERS_NAMED, params: { n, names: ids.map(nameOf) }, names: ['names'] } };
  }
  return r.holders.length ? { accountId: r.holders[0] || 'subscription' } : { ...no('resume-holder-unknown', HOLDERS_NONE, {}), nobody: true };   // null in the list = this machine's own login
}
async function heldAccountOfNow(backend, id, { holders = null, ...opts } = {}) {
  return (await heldRowNow(backend, id, opts)) || heldByFiles(backend, id, holders, opts.accounts);
}
/** B-a5a4 (3): the seam's question before the first /api/sessions sweep (an automation's create at boot): the kept copies
 *  themselves (boot-restore stoppedSessions) — never «no row» because no page asked yet. */
async function heldRowNow(backend, id, { rows, merged, stopped = _stoppedOf, boundMs = 2000, accounts = null } = {}) {
  // r1 (the lane's read): ALWAYS the kept copies as they stand now, over the last sweep's rows — a hub no page asks keeps its
  // boot sweep's rows for hours (a copy the re-probe kept later, a conversation stopped since, unseen); bounded, never a hang
  const swept = rows === undefined ? _sweptStopped : rows;
  // r3 (a delta read): a read-back that hangs past its bound falls back to the sweep's MERGED rows (its copies as of the sweep) —
  // never the discovered rows alone (a claude row's account lives only in its copy)
  const fallback = merged !== undefined ? merged : rows === undefined ? _heldRows : rows;
  let kept = [], late = false;
  if (typeof stopped === 'function') {
    let timer = null;
    const LATE = Symbol('late');
    try { kept = await Promise.race([Promise.resolve().then(() => stopped()), new Promise((r) => { timer = setTimeout(() => r(LATE), boundMs); timer.unref?.(); })]); } catch { kept = []; } finally { clearTimeout(timer); }
    if (kept === LATE) { late = true; kept = []; }
  }
  if (late) return heldAccountOf(backend, id, fallback);
  // B-a5a4 follow-up (主开发's reading of b4e2af305): ONE PRECEDENCE FOR ONE QUESTION — the page's own merge rule
  // (mergeKeptStopped: a stopped row's own account stays, the kept copy fills what it lacks) over a COPY of the sweep's
  // STOPPED rows; a stale snapshot's live row is no fact about now (a live conversation is the keeper check's, above the seam)
  const stoppedRows = (swept || []).filter((r) => r && r.status === 'stopped').map((r) => ({ ...r }));
  // B-891e (the sweep hands the held keys' rows): only the ASKED key's copies are merged — the answer is the same (a copy fills
  // its own key's row alone) and a resume builds no row (a realpath each) for every other kept copy
  if (Array.isArray(kept)) { const ask = `${backend || 'claude'}:${id}`; kept = kept.filter((k) => k && `${k.backend || 'claude'}:${k.backendSessionId || k.sessionId}` === ask); }
  return heldAccountOf(backend, id, mergeKeptStopped(stoppedRows, Array.isArray(kept) ? kept : [])) || ownLoginOf(backend, Array.isArray(kept) ? kept : [], accounts);
}
/** (row B-6631) IT RAN ON THIS MACHINE'S OWN SIGN-IN: its kept record stands and names no account. Such a conversation goes where a new one goes, as ever; where new ones go on a KEY PAID BY USE it stays on that sign-in, for nothing that exists
 *  is moved there. Is that sign-in gone by now (accounts.ownSignInGone), there is nothing to stay on, and it is nobody's: its Resume asks, as that of one of another machine, or of which no record is kept */
async function ownLoginOf(backend, kept, accounts) {
  if (!accounts || typeof accounts.defaultByUse !== 'function' || !accounts.defaultByUse(backend || 'claude')) return null;
  if (!kept.some((k) => k && k.kept && !k.host && !k.forkPending && !k.accountId)) return null;
  return typeof accounts.ownSignInGone === 'function' && await accounts.ownSignInGone(backend || 'claude') ? null : { accountId: 'subscription' };
}
// B-a5a4 r1 (1): an account-bound harness's conversation lives in ONE account's store — an account the door STATES that is not
// the one its row names is refused by name (the Resume bar's switch door offered every other account: agy started on a store
// that does not hold the conversation)
// B-a5a4 follow-up: the refusal NAMES the account that holds it ({name} — its row's name; the machine's own login in the
// harness's billing word) — a stale on-resume account was refused on every press with nothing to pick by
const BOUND_ELSEWHERE = 'this conversation lives in the store of the account «{name}» — it can be resumed only on that account';
const heldNameOf = (backend, accountId, accounts) => {
  if (accountId === 'subscription') { try { return require('../harnesses').get(backend)?.ui?.billing?.globalLogin || accountId; } catch { return accountId; } }
  let a = null; try { a = accounts && typeof accounts.get === 'function' ? accounts.get(accountId) : null; } catch { a = null; }
  return (a && a.name) || accountId;
};
const fillWords = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));
async function boundElsewhereOf(backend, id, accountId, opts = {}) {
  if (!accountBoundOf(backend) || !accountId) return null;
  const held = await heldAccountOfNow(backend, id, opts);
  if (held && held.refuse && (held.code === 'conversation-moving' || held.code === 'holders_unread')) return { refuse: held.i18n ? held.i18n.key : held.refuse, code: held.code, message: held.refuse, ...(held.i18n ? { params: held.i18n.params } : {}), ...(held.accountId ? { accountId: held.accountId } : {}) };   // r11328 4: a member's words keep their key and params   // B-4373 slice 1a: whatever account is stated
  // no store holds it, whichever account is stated: refused as unstated
  if (held && held.nobody) return { refuse: held.i18n.key, code: held.code, message: held.refuse, params: held.i18n.params };
  // two stores hold a copy and the account stated is neither: refused as unstated (it would start a new conversation there, in the old one's name)
  if (held && Array.isArray(held.holders) && !held.holders.includes(accountId)) return { refuse: held.i18n.key, code: held.code, message: held.refuse, params: held.i18n.params, names: held.i18n.names };
  if (!(held && held.accountId && held.accountId !== accountId)) return null;
  // r2: the account that holds it was DELETED — the deleted-account sentence, never «resume it on» an account that is gone
  // the B-f276 family (r3129 (6)): the accounts could not be read — the hold's words, never «deleted» over the empty list
  { let h = null; try { h = opts.accounts && typeof opts.accounts.held === 'function' ? opts.accounts.held() : null; } catch { h = null; } if (h) return { refuse: h.why, code: 'accounts_unread', accountId: held.accountId, message: h.why }; }
  if (held.accountId !== 'subscription' && opts.accounts && typeof opts.accounts.get === 'function') {
    let a = null, threw = false; try { a = opts.accounts.get(held.accountId); } catch { threw = true; }   // r3: a get that throws says nothing (never «deleted»)
    if (!threw && !a) return { refuse: ACCT_GONE_BOUND, code: 'resume-account-gone', accountId: held.accountId, message: ACCT_GONE_BOUND };
  }
  const params = { name: heldNameOf(backend, held.accountId, opts.accounts) };
  // cure 2: the machine's login is named in the billing WORD — the page says that word in the reader's language too (`words`)
  return { refuse: BOUND_ELSEWHERE, params, accountId: held.accountId, message: fillWords(BOUND_ELSEWHERE, params), ...(held.accountId === 'subscription' ? { words: ['name'] } : {}) };
}
/** B-a5a4 (1): a resume whose stored account is gone → {refuse} for an account-bound harness, else null (degrade, said). */
const acctGoneOf = (backend) => (accountBoundOf(backend) ? { refuse: ACCT_GONE_BOUND } : null);

module.exports = { listAge, rescuesNow, heldTitleOf, holderOver, tmuxReaderVia, SWEEP_LATE_SAY_MS, SWEEP_ANSWER_MAX_BYTES, SWEEP_ROWS_IN_MAX, router, setup, mergeKeptStopped, sweepMerge, withSessionKey, heldAccountOf, heldAccountOfNow, acctGoneOf, boundElsewhereOf, ACCT_GONE_BOUND, BOUND_ELSEWHERE, warmthDiff, sendSessions, sweepPool, sessionRow, sessionRowAsked, listAnew, listHolds, sessionRowsAsked, sessionRows, sweepStats: () => _sweepStats, sweepFails: () => (_sweepFailsOf ? _sweepFailsOf() : null), POLL_WAIT_MS, SWEEP_STALE_SAY_AFTER, _wfLookTestSeam: (o) => { Object.assign(_wfLookTest, o || {}); }, _sweepTestSeam: (o) => { Object.assign(_sweepTest, o || {}); if (_sweepPool) { try { _sweepPool.close(); } catch { } _sweepPool = null; } }, closeSweepPool: () => { if (_sweepPool) { try { _sweepPool.close(); } catch { } _sweepPool = null; } }, _noteSweptRows: (rows) => { _heldRows = rows; _sweptStopped = rows; }, keptRow: (key) => keptRowOf(key), keptWarm, _noteSweepFacts: noteSweepFacts, _noteSweepReply: noteSweepReply, _keptFactsEtag: keptFactsEtag, warmSessions: () => (_warmSweep ? _warmSweep() : Promise.resolve()) };
