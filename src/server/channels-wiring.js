'use strict';
/**
 * CHANNELS WIRING (docs/design-communication-panel.zh.md §2's placement table).
 * ONE `create(deps)` factory called ONCE from server.js, so server.js gains a
 * wiring stanza and nothing else — the 2.325.0 decomposition's rule, and the
 * reason the size ratchet is survivable at all.
 *
 * It builds the engine, mounts the router, starts the scheduler, and hands
 * back the handle the shutdown path flushes. Everything it knows about the
 * feature is in `src/server/channels-engine.js` and `src/routes/channels.js`.
 */
const path = require('path');   // B-3774 (b): the session records' folder (the hub's knowledge of its conversations)
const CALLED = require('./called.js');   // what a conversation is called: its one writer, and the one reader of the names a person gave
const { create: createEngine } = require('./channels-engine.js');
const { create: createGroups } = require('./groups-engine.js');
const channelsRoutes = require('../routes/channels.js');
const webhookRoutes = require('../routes/webhook.js');   // lane webhook-l1-server: the inbound door + the owner's path / caller verbs
const { create: createTouches } = require('./channel-touches.js');
const { create: createChannelApi } = require('./channel-api.js');
const { create: createApiCards } = require('./channel-api-cards.js');
const N = require('../normalizers.js');
const HOLD = require('./groups-hold.js');   // row B-8e40: what a draft's conversation is called now
const SEARCH = require('./search-index.js');   // B-b291: the search index answers to a group message's clear
/** row B-2484: THE PROGRAMS WHOSE FILES CAN SAY THAT A CONVERSATION IS GONE FOR GOOD: the walk that reads them all, the program's folder at home, and what names another folder for it, in an environment and in the login shell. NO ROW: nobody is judged by
 *  that program's files. Codex has none (主开发 r17820): a conversation that is archived there leaves the sessions folder and comes back by Codex's own word, under a member's sign-in it lies in that member's home, and one may live in the program's own store with no file at all */
const FILES_OF = Object.freeze({
  claude: { own: '.claude', env: 'CLAUDE_CONFIG_DIR', login: () => require('../machine-probes.js').loginConfigDir(), walk: (io) => require('../session-store.js').claudeTranscriptIndex(io) },
});
const loginSays = (program) => FILES_OF[program].login();
/** …and which of these programs may write somewhere else than there: the hub's own environment names another folder for it, or the login shell does that a start goes through ('named'), or that shell does
 *  not answer ('shell'). What such a tree does not have may stand in the other folder → each program's word, or false */
async function writesElsewhere({ env = process.env, home = require('os').homedir(), login = loginSays } = {}) {
  const other = (dir, own) => !!String(dir || '').trim() && path.resolve(String(dir).trim()) !== path.join(home, own);
  const away = {};
  for (const [program, row] of Object.entries(FILES_OF)) { let said = null; try { said = await login(program); } catch { } away[program] = other(env[row.env], row.own) || other(said, row.own) ? 'named' : said === null ? 'shell' : false; }
  return away;
}

// lane pair-group-fate (+ r2: `gone` needs EVIDENCE): THE liveness reader supplies FACTS only — the live roster, the
// sidebar's archived list (user-state keys are `<backend>:<cid>`), a transcript on disk (Claude / codex), WHO OWNS the
// conversation (a conversation-index claim ⇒ another machine's, or unknown when the claims are ambiguous; else a
// session-meta of this machine: no `host` ⇒ local) and whether the transcript directory was readable. PURE
// channel-groups `livenessFrom` judges: a remote / unknown-owner / unreadable-store conversation is never gone, and
// one that runs has not ended, whether the person archived it or not.
function livenessReader({ liveSessions = () => [], readUserState = () => ({}), convIndex = () => null, metaDir = null, transcriptDirs = null, findTranscript = null, transcriptIndex = null, elsewhere = writesElsewhere, mayRun = () => false, justStopped = () => false, now = () => Date.now() } = {}) {
  const fs = require('fs'), path = require('path'), os = require('os'), G = require('../channel-groups.js');
  const dirs = transcriptDirs || (() => [path.join(os.homedir(), '.claude', 'projects')]);
  const found = findTranscript || ((cid) => { if (require('../session-store.js').findSessionJsonlPath(cid)) return true; const cx = require('../adapters/codex.js').codexRolloutLookup(cid); return !!cx.fp || !cx.known; });   // B-a60e remainder: a codex rollout «not known yet» is never «gone» (this reader's rule for a store it cannot read)
  let archOf = null, archSet = null; // B-1319: the set is rebuilt only when the user state is (a write replaces the array) — once per member was 123 ms of the listen tick (6 291 archived)
  const archivedCids = () => { try { const st = readUserState() || {}; const arr = st.archivedSessions || []; if (arr === archOf && archSet) return archSet; archOf = arr; return (archSet = new Set(arr.map((k) => { const v = String(k); return v.includes(':') ? v.slice(v.indexOf(':') + 1) : v; }))); } catch { return new Set(); } };
  const transcriptOf = (cid) => { try { return !!found(cid); } catch { return true; } };
  const dirReadable = () => { try { for (const d of dirs()) fs.readdirSync(d); return true; } catch { return false; } };
  let metas = null, metasAt = 0, couldName = () => true;
  // conversation id → this machine's session-meta (a 5 s memo: a sweep asks once per member), from the records' ONE INDEX (session-records.js,
  // 主开发 r15710: the door's memory, no call on the folder on the loop). null = its owner is not known: no record names it, or one not read
  // yet (the fill after a start, a record that does not read) may — a second record of it can say another machine. Never «gone» on that.
  // r15944: nothing is read, and nothing kept, while the fill is out — the half read then would be judged as the whole once it has ended
  const metaOf = (cid) => {
    if (!metaDir) return null;
    const R = require('./session-records.js').recordsOf(metaDir);
    if (R.filling()) return null;
    if (!metas || now() - metasAt > 5000) {
      const r = R.read();
      metas = new Map(); metasAt = now(); couldName = r.couldName;
      for (const m of r.rows) for (const id of [m.claudeSessionId, m.backendSessionId]) if (id) metas.set(String(id), m);
    }
    return couldName(cid) ? null : metas.get(cid) || null;
  };
  const ownerOf = (cid) => {
    try { const idx = convIndex(); const c = idx && idx.lookup(cid); if (c && Object.keys(c.hosts || {}).length) return idx.ownerHost(cid) ? 'remote' : 'unknown'; } catch { return 'unknown'; }
    const m = metaOf(cid);
    return m ? (m.host ? 'remote' : 'local') : 'unknown';
  };
  /** what is known before any file is asked: it runs, or it is archived · null = nobody can say, and nothing is done: this start of the hub may still bring its window back (boot-restore mayReturn),
   *  or it is archived, stopped a moment ago and may be a Restart (create, `resting`) · undefined: the files say */
  const standing = (cid, arch) => { const live = (liveSessions() || []).some((s) => s && s.cid === cid), archived = arch.has(cid); return !live && (mayRun(cid) || (archived && justStopped(cid))) ? null : live || archived ? G.livenessFrom({ live, archived }) : undefined; };
  const reader = (cid, arch = archivedCids()) => {
    const known = standing(cid, arch); if (known !== undefined) return known;
    const transcript = transcriptOf(cid);
    return G.livenessFrom(transcript ? { transcript } : { transcript, owner: ownerOf(cid), dirReadable: dirReadable() });
  };
  // lane roster-per-pass: ONE SWEEP READS EACH TRANSCRIPT TREE ONCE — the judge of a sweep asks the trees' indexes, built
  // once by an async walk (src/session-store.js claudeTranscriptIndex, src/adapters/codex.js codexTranscriptIndex: the same
  // directories the per-id lookups read, the reads in libuv); per id a Set lookup, no I/O. A tree that was NOT read whole
  // (a directory that failed, a walk past its bound) says NOTHING is gone: an id it would have to vouch for is judged
  // unreadable (stopped), exactly as an unreadable projects directory is — no pair closes on it; the next sweep asks again.
  // A drill that hands its own `findTranscript` keeps the per-id reader (its lookups are its own).
  // `transcriptIndex` = { claude, codex }: a drill's options for the two walks (its own fs / bound / roots)
  const io = transcriptIndex && typeof transcriptIndex === 'object' ? transcriptIndex : {};
  const indexes = findTranscript ? null : async () => {
    // ONE readdir per directory per sweep: the two walks share one listing of what both read (data/remote-jsonl)
    const fsp0 = fs.promises, listed = new Map();
    const once = { ...fsp0, readdir: (p, o) => { const k = String(p); if (!listed.has(k)) listed.set(k, fsp0.readdir(p, o)); return listed.get(k); } };
    const [c, x] = await Promise.all([require('../session-store.js').claudeTranscriptIndex({ fsp: once, ...(io.claude || {}) }), require('../adapters/codex.js').codexTranscriptIndex({ fsp: once, ...(io.codex || {}) })]);
    return { topReadable: c.topReadable, ok: c.ok && x.ok, has: (cid) => (c.has(cid) || x.has(cid) ? true : (c.ok && x.ok ? false : null)), trees: { projects: c, rollouts: x } };
  };
  const judgeWith = (idx) => (cid, arch = archivedCids()) => {
    const known = standing(cid, arch); if (known !== undefined) return known;
    const t = idx.has(cid);
    if (t === true) return G.livenessFrom({ transcript: true });
    return G.livenessFrom({ transcript: false, owner: ownerOf(cid), dirReadable: t === null ? false : idx.topReadable === true });
  };
  let asks = 0;
  reader.forSweep = async () => {
    if (!indexes) return reader;
    let idx = null;
    try { idx = await indexes(); } catch { idx = null; }
    if (!idx) return reader;
    const judge = judgeWith(idx);
    // round 2 — A «GONE» VERDICT IS TRUE WHEN IT ACTS: the index is the disk at the sweep's START, and its ids are judged
    // later (across slices and every earlier act's awaits). An id the index judges gone is ASKED AGAIN right before its
    // act — a fresh read of both trees, off the loop, its answer whatever the disk and the roster say NOW (a transcript
    // written since ⇒ stopped; a read that fails ⇒ unknown ⇒ nobody gone; live / archived again). A sweep with G gone
    // candidates costs G such asks more; running / stopped / archived keep the index.
    judge.confirm = async (cid) => { asks++; let fresh = null; try { fresh = await indexes(); } catch { fresh = null; } return fresh ? judgeWith(fresh)(cid) : null; };
    judge.index = idx;
    return judge;
  };
  /** row B-2484: may that program's files say that a conversation of it is gone for good (asked before any walk) */
  reader.judges = (program) => Object.hasOwn(FILES_OF, program);
  /** …and THE FILES ALONE, one walk for as many ids as are asked → (program) → { has(id): its file was read there, or is a link and what it leads to did not answer (it is on a disk that is not there), whole: its folder was read to the end and is the one that program
   *  writes in, why: what keeps it from being that ('unread' · 'named' · 'shell') } | null: nobody is judged by that program's files · or a promise of null: no walk */
  reader.files = async () => {
    if (findTranscript) return null;
    const read = {}; try { for (const [program, row] of Object.entries(FILES_OF)) read[program] = await row.walk(io[program] || {}); } catch { return null; }
    const other = await elsewhere(), why = (program, x) => (x.ok !== true || x.topReadable !== true ? 'unread' : other[program] || null);
    return (program) => { const x = Object.hasOwn(read, program) ? read[program] : null; if (!x) return null; const w = why(program, x); return { has: (id) => x.has(id) || x.away.has(id), whole: !w, why: w }; };
  };
  reader.asks = () => asks;   // the drill's count of the gone candidates asked again
  reader.archived = archivedCids;   // the person's archived list, by the bare ids
  return reader;
}

function create({ indexSteps = false, app, dataDir, lineageOf = null, groupsNow = null, bcastAll = () => {}, now = () => Date.now(), env = process.env, integrations = null, userTodos = null, deliver = null, serverSetting = () => undefined, liveSessions = () => [], rosterFingerprint = null, rosterRead = null, teamOf = () => null, teamsNow = () => [], leadNow = () => null, memberKey = () => null, openedBy = () => new Map(), answersIn = () => [], speaksFirst = () => null, getJobs = () => null, startMember = null, sweepGapMs = 5000, restartMs = Number(env.VIBESPACE_GROUPS_REST_MS) || 60000, restartTimer = setTimeout, transcriptIndex = null, readUserState = () => ({}), convIndex = () => null, groupSetting = () => 'none', mayRun = () => false, authEnabled = () => false, publicUrl = () => null, getMounts = () => null, sessions = () => null, transcriptsOf = () => null, chatPlaceOf = async () => null, typedIn = () => null, reopenAsReply = null, sessionMeta = () => null, onGroupsPending = () => {}, decisionEngine = null, serverNotice = null, bootStep = null } = {}) {   // serverNotice: r5809 — a call under the hour is shown
  if (!app) throw new Error('channels-wiring: app is required');
  if (!dataDir) throw new Error('channels-wiring: dataDir is required');
  // lane roster-per-pass: THE live roster, built ONCE per pass for every reader below — the channels engine (access,
  // outbound), the groups engine, the liveness reader (src/server/roster-pass.js: frozen entries, the memo checked against
  // the fingerprint of what the builder reads; server.js hands both)
  const rosterPass = require('./roster-pass.js').createRosterPass(liveSessions, { fingerprint: rosterFingerprint });
  liveSessions = rosterPass.read;
  // B-43bc: the roster's deciding door (server.js hands roster-pass sessionRoster's readUnread) — a channels delivery that
  // finds a member whose Task Groups are still being read WAITS for the read (bounded), then judges on a fresh roster
  const readMembership = typeof rosterRead === 'function'
    ? async (cids = null) => { let n = 0; try { n = await rosterRead(cids); } catch { n = 0; } if (n) rosterPass.invalidate(); return n; }
    : null;

  // `integrations` is the §14 store handle: adapters ask its
  // `resolveIntegration(id)` — never `process.env` — and every real row's
  // Test runner is registered on it by the engine (the consumer owns the
  // runner). `userTodos` is the "For you" inbox a failing adapter SPEAKS in
  // and the same producer retracts from (fence 8, P1). `deliver` is THE
  // delivery ladder (P2, fence 2: the only door to an unattended turn, the
  // spend authorizer inside it), `serverSetting` reads the coalescing window
  // and `liveSessions` names the agent sessions an assignment can address.
  // 2.369.195: the storage mounts' OWN OAuth clients an account may borrow —
  // `list` = the read-only offer (no secret), `of` = the decrypted client the
  // engine re-seals under `.channels-key` at once (src/mounts.js owns `.mounts-key`)
  // verify r2: `head` = the KEY-LESS read (the id + every refusal that needs no
  // key), asked before `of` wherever the engine can refuse on the id alone
  const noMounts = () => { const e = new Error('storage mounts are not available on this instance'); e.code = 'no-mounts'; throw e; };
  const mountClients = {
    list: (vendor) => { const m = getMounts(); return m && typeof m.oauthClientsFor === 'function' ? m.oauthClientsFor(vendor) : []; },
    head: (mountId, opts = {}) => { const m = getMounts(); if (!m || typeof m.oauthClientIdOf !== 'function') noMounts(); return m.oauthClientIdOf(mountId, opts); },
    of: (mountId, opts = {}) => { const m = getMounts(); if (!m || typeof m.oauthClientOf !== 'function') noMounts(); return m.oauthClientOf(mountId, opts); },
  };
  // B-f37d A2: a boot step named in this process's boot trace (src/server/boot-trace.js current(): server.js started it at its sixth line);
  // none started (a suite's world) — the step simply runs
  const step = typeof bootStep === 'function' ? bootStep : (name, fn) => { const bt = require('./boot-trace.js').current(); return bt && typeof bt.step === 'function' ? bt.step(name, fn) : fn(); };
  // THE OLDER MAILS' RUN, ON (主开发 r14829, after the owner was told its length): `oldMailOn` — every Gmail account standing at the run's
  // first start has its older mails' full text fetched in the background, slowly (src/server/channels-engine.js, U3c; kb-features «The
  // older mails' run»). No person's off switch (the owner's rule on buttons): an account's run pauses while the account is off or a
  // storage limit is set, and ends with the account's removal
  const channels = createEngine({ dataDir, autoReal: true, broadcast: (msg) => bcastAll(msg), now, env, integrations, userTodos, deliver, serverSetting, groupsNow, liveSessions, lineageOf, readMembership, mountClients, namesNow: HOLD.namesNow, whenNames: HOLD.whenNames, httpInbound: true, decisionEngine, publicUrl, bootStep: step, indexSteps: indexSteps || null, oldMailOn: true });   // lane pod-oauth-callback: the instance's address (a redirect consent lands on its route)   // + D1's ONE decision engine: lane decision-attention's judged rows + lane decision-rule's pre-judge
  // B-2198: the raw API pass-through's orchestrator (src/server/channel-api.js) — reached by the agent and owner routes as `channels.rawApi`
  // B-3774 (b) (主开发 r8076): the hub's knowledge of its conversations (src/server/chat-attachments.js hubKnowledge — its live sessions, its
  // records) — a kept api file of a conversation that no longer exists is listed with the orphans
  const apiKnowledge = require('./chat-attachments.js').hubKnowledge({ activeSessions: (typeof sessions === 'function' && sessions()) || new Map(), metaDir: path.join(dataDir, 'session-meta') });
  // row B-b9e9 (主开发 r16388): where a storage's download lands on this machine, judged off the loop in the hub's file pool
  const downloads = require('./channel-download-place.js').create({ dataDir, safeFs: () => (app.locals && app.locals.safeFs) || null });
  channels.rawApi = createChannelApi({ dataDir, engine: channels, conversations: apiKnowledge, getMounts, downloadPlace: downloads.judge, now, notice: typeof serverNotice === 'function' ? serverNotice : null, broadcast: (msg) => { bcastAll(msg); if (channels.apiCards) channels.apiCards.onUpdate(msg); } });
  require('./conversation-ops.js').provide({ apiAskerKnown: (page, id, first) => channels.rawApi.askerKnown(page, id, first) });   // row B-f7b2: src/server/window-standing.js copyKnown
  // r14146 (B-1e09): an access ended by ANY writer of the grants store (a tier save, a revoke, a removal, an import) ends that
  // conversation's direct storage runs as a lock does — hooked on the store's ONE change entry point; row B-5418: with the change itself, for a share that ends takes the «always allow» of whoever had it along
  try { require('./grants-store.js').store().onChange((c) => { if (c && c.door === 'channel-api' && channels.rawApi && typeof channels.rawApi.directAccessChanged === 'function') setImmediate(() => { try { channels.rawApi.directAccessChanged(c); } catch { } }); }); } catch { /* no store: the tier is asked again after the run */ }
  // B-2198 part 2: ONE card per proposal in the chat, the Outbox and For you; the next-turn receipt; the 24 h expiry + withdrawal
  channels.apiCards = createApiCards({ dataDir, api: () => channels.rawApi, userTodos, deliver, now, names: (adapterId, convId) => channels.conversationName(adapterId, convId), grantsUnread: () => (typeof channels.grantsUnread === 'function' ? channels.grantsUnread() : false) });
  // AGENT GROUPS (design §22): the SAME store (groups.json + the group logs
  // behind its serialized doors), the SAME ladder (a wake is a billed turn —
  // spendReason peer-message, the authorizer inside it), reach = msg-acl over
  // the live roster + the Task Groups' externalVisibility (`groupSetting`).
  // the .197 integration (lane-redact × lane group-report-card): a cleared group message's CARD re-words in every live
  // conversation that carded it (the ring + the drawn card; a stopped session's ring is never drawn again — a resume
  // is a new session, a restart restores only the live ones, which are here)
  const onGroupCardsCleared = (gid, keys) => {
    try { SEARCH.noteCleared(gid); } catch (e) { console.warn('[groups] the search index was not told of a clear:', e && e.message); }   // B-b291: its rows of that group are judged again
    const live = (() => { try { return sessions(); } catch { return null; } })();
    if (!live || !keys.length) return;
    const RCm = require('../record-clear.js');
    for (const s of live.values()) { try { N.redactGroupCards(s, keys, RCm.CLEARED_TEXT); } catch (e) { console.warn('[groups] a group card was not re-worded:', e && e.message); } }
  };
  const resting = new Map();   // conversation id → { timer }: it stopped a moment ago with the archive's mark on, and may be a Restart (below, WHO RUNS HAS NOT ENDED)
  let ran = null;   // who ran as the session list was last told, or as the last sweep began
  const justStopped = (cid) => resting.has(cid) || !!(ran && ran.has(cid));   // (asked of one that is not live: one that `ran` holds has stopped just now, and its end is not told yet)
  const liveness = livenessReader({ liveSessions, readUserState, convIndex, metaDir: require('path').join(dataDir, 'session-meta'), transcriptIndex, mayRun, justStopped });   // transcriptIndex: a drill's own trees (null = the hub's)
  const savedName = (cid) => { const k = memberKey(cid); return (k && CALLED.savedName(k, readUserState)) || null; };   // row B-5418
  const groups = createGroups({ store: channels.store, dataDir, deliver, idChanges: require('./id-changes-store.js').installed(), broadcast: (msg) => bcastAll(msg), now, roster: liveSessions, groupSetting, teamOf, teamsNow, leadNow, memberKey, speaksFirst, savedName, startMember, sessionAt: (id) => { const m = typeof sessions === 'function' ? sessions() : null; return (m && m.get(id)) || null; }, awaited: (cid) => resting.has(cid) || (mayRun(cid) && !mayRun('')), putAway: (cid) => { const a = arch(); return !!a && a.has(cid); }, onPending: onGroupsPending, onCleared: onGroupCardsCleared, liveness, userTodos });   // awaited: while the hub does not know yet what runs at all, a row of the ledger stands as it was written
  SEARCH.setClearedSource((gid, o) => groups.clearedCopies(gid, o), () => groups.clearedCopiesAsync());   // B-b291: what a starting index worker is handed (store-backed: the log + the cleared index; at a start, read off the loop)
  // the archive / boot door: ONE sweep at a time, a write during a sweep re-runs it once after — and (lane roster-per-pass)
  // WRITES DO NOT QUEUE SWEEPS: a sweep starts no sooner than `sweepGapMs` (5 s) after the last one ENDED. A write after a
  // quiet gap sweeps AT ONCE (the leading edge); a burst is answered by one sweep per gap, the last write always followed by
  // one (120 writes in 55 s ⇒ at most 12 sweeps). In a person's terms: after an archive, a sender waiting on that
  // conversation is told after at most the sweep already running, 5 s, and one more sweep — and a sweep holds up to 1 + G
  // walks, each with its own 10 s bound: its index of both trees, then one fresh walk for each of its G gone candidates whose
  // act would change something (a «gone» already said in a live multi-member group is no act, so it is never asked again).
  // A SWEEP ACTS ONLY ON A CHANGE (lane groups-sweep-on-change, the owner's profile 2026-11-11: the sweep chain was 28.6 % of
  // the owner's hub main thread, run by EVERY user-state write — a star, a rename, a setting): a write starts a sweep only when
  // what the sweep judges moved since the last one saw it — the archived set (the user state's only input to liveness),
  // the members of the unarchived groups and the ended ledger. The first ask (boot) always sweeps; `force` too.
  // …AND A «GONE» IS STILL SAID WITHIN MINUTES (kb-bugfix-invariants «A MESSAGE TO A CONVERSATION THAT ENDED WAITED FOR
  // EVER»: a dead addressee is said and its pair closes): a transcript that leaves the disk moves nothing the signature
  // reads, so a write that changes nothing it judges still sweeps when the last sweep ENDED more than SWEEP_STALE_MS ago —
  // at most one sweep per ten minutes of activity (≈ 5.5 ms of main thread at the owner's shape). A hub with no write at all
  // judges it at the next write or the next boot, as on master.
  const SWEEP_STALE_MS = 10 * 60 * 1000;
  const crypto = require('crypto');
  // WHO RUNS HAS NOT ENDED: a start and an end of one that the person archived, or that the ledger names, move that verdict with no
  // write of the user state (runsMoved, at the session list's ONE notify point). One that runs anew starts a sweep: its row goes. ONE
  // THAT STOPS WITH THE ARCHIVE'S MARK ON IS NO END YET: a Restart, another mode or account, a move of the pool are a stop and a start,
  // and its direct groups would close under it, their senders told of a loss, while it reads those very messages a second later. For
  // `restartMs` (a minute; VIBESPACE_GROUPS_REST_MS for the gates) nothing is said of it (`resting`); behind that it has ended again, with that day, and its senders are told. An archive
  // pressed on one that has stopped is the person's word, and is taken at once.
  const isBack = (cid) => { const r = resting.get(cid); if (r) { clearTimeout(r.timer); resting.delete(cid); } };
  const rest = (cid) => { if (resting.has(cid)) return; const r = {}; r.timer = restartTimer(() => { if (resting.get(cid) !== r) return; resting.delete(cid); if (arch()) groups.noteUserState({ force: true }); }, restartMs); if (r.timer && r.timer.unref) r.timer.unref(); resting.set(cid, r); };
  const arch = () => { try { readUserState(); return liveness.archived(); } catch { return null; } };   // null: nobody can say (a list held unread names nobody as archived)
  const putAside = (cid) => { const a = arch(); return (!!a && a.has(cid)) || Object.hasOwn((channels.store.groups.live() || {}).ended || {}, cid); };
  /** what moved since: those that stopped rest, those that run anew are given back → these */
  const look = () => {
    let is = null; try { is = new Set((liveSessions() || []).filter((s) => s && s.cid).map((s) => s.cid)); } catch { return []; }
    const was = ran; ran = is; if (!was) return [];
    const begun = [...is].filter((c) => !was.has(c)), stopped = [...was].filter((c) => !is.has(c)), a = stopped.length ? arch() : null;
    for (const c of begun) isBack(c);
    for (const c of stopped) if (!a || a.has(c)) rest(c);
    return begun;
  };
  const judgedSig = () => {
    try {
      const st = readUserState() || {}, arch = Array.isArray(st.archivedSessions) ? st.archivedSessions : [];
      const gr = channels.store.groups.live() || {}, mem = [];
      for (const g of Object.values(gr.groups || {})) if (g && !g.archivedAt) for (const m of g.members || []) mem.push(m.member);
      const h = crypto.createHash('sha1');
      h.update(arch.join('\n')); h.update('\u0000'); h.update(mem.sort().join('\n')); h.update('\u0000'); h.update(Object.keys(gr.ended || {}).sort().join('\n'));
      return `${arch.length}:${mem.length}:${h.digest('hex')}`;
    } catch { return null; }   // unknown ⇒ sweep (never skip on a read that failed)
  };
  let sweeping = null, sweepAgain = false, lastEnd = -Infinity, gapWait = null, lastSig = null, startSig = null;
  const counts = { sweeps: 0, skipped: 0 };
  const runSweep = () => {
    gapWait = null;
    look(); startSig = judgedSig(); counts.sweeps++;
    sweeping = groups.sweepEnded().catch((e) => console.warn('[groups] ended sweep failed:', e && e.message)).finally(() => { sweeping = null; lastEnd = now(); lastSig = judgedSig(); if (sweepAgain) { sweepAgain = false; groups.noteUserState({ force: true }); } });
    return sweeping;
  };
  /** the session list is told: those that stopped rest before the pages hear of them, and one that runs anew and was put away starts a sweep behind that */
  const runsMoved = (tell) => { const begun = look(), r = tell(); if (counts.sweeps && begun.some(putAside)) groups.noteUserState({ force: true }); return r; };   // (no sweep yet: the hub's start asks first)
  groups.sweepCounts = () => ({ ...counts });   // the drill's count (sweeps run, writes that changed nothing it judges)
  groups.noteUserState = ({ force = false } = {}) => {
    if (mayRun('')) return Promise.resolve(null);   // (asked of nobody: which of them run is not read yet at a start of the hub) an archived one that runs would be told as ended: the hub asks as its roads into the live set are known, and as each of them closes (server.js, the restore's line)
    const sig = force ? null : judgedSig();
    if (sweeping) { if (force || sig === null || sig !== startSig) sweepAgain = true; return sweeping; }
    if (!force && sig !== null && lastSig !== null && sig === lastSig && !gapWait && now() - lastEnd <= SWEEP_STALE_MS) { counts.skipped++; return Promise.resolve(null); }   // nothing it judges moved, the last sweep < 10 min ago
    if (gapWait) return gapWait.p;
    const wait = lastEnd + sweepGapMs - now();
    if (!(wait > 0)) return runSweep();
    let go = null;
    const p = new Promise((r) => { go = r; });
    gapWait = { p, t: setTimeout(() => go(runSweep()), wait) };
    if (gapWait.t && gapWait.t.unref) gapWait.t.unref();
    return p;
  };
  { const told = groups.noteRoster; groups.noteRoster = () => runsMoved(told); }   // where a start and an end are told to the pages, in the same reading of the roster
  // THE GROUP CARDS' RING (lane group-report-card): the card door (src/normalizers.js feedGroupCard) keeps it on the live
  // session; its meta write is HERE, beside the meta store — ONE write per session per burst (a report's N cards are
  // emitted in one synchronous pass), on a MICROTASK: commitReports emits its cards before it asks the groups door for
  // the marker, whose write rides that door's promise chain queued after this flush — the ring is on disk before the
  // marker, so a re-report after a crash between the two finds its key and draws nothing twice. Flushed at shutdown.
  const cardsDirty = new Set();
  let cardsQueued = false;
  const flushGroupCards = () => {
    cardsQueued = false;
    const ms = sessionMeta();
    for (const s of cardsDirty) {
      if (!s || !s.sockName || !ms) continue;
      try { ms.writeSessionMeta(s.sockName, { ...(ms.readSessionMeta(s.sockName) || {}), groupCards: Array.isArray(s._groupCards) ? s._groupCards : [] }); }
      catch (e) { console.warn(`[groups] the group cards of ${s._webuiId || s.sockName} were not persisted: ${(e && e.message) || e}`); }   // B-ae8c (主开发 r11978): the hub's own id on the session, else its socket's code name
    }
    cardsDirty.clear();
  };
  N.setGroupCardPersist((s) => { cardsDirty.add(s); if (!cardsQueued) { cardsQueued = true; queueMicrotask(flushGroupCards); } });
  // `authEnabled` (r2): with auth OFF the owner's group routes are reachable by any
  // local caller, so they are PACED like an agent's (src/routes/channels.js ownerPacer). An access code is not enough to lift
  // the pace: every program on this computer can read it (src/first-open.js), an agent's too
  // THE WITNESS (§26, B-099e): every agent read / search / reply / compose of a conversation, recorded by the agent
  // routes on the SESSION (`sessions` = the live map, `sessionMeta` = its meta store — the ring survives a restart),
  // broadcast as `channel-touch`, read back by the chat view and the conversation window (cookie routes)
  const touches = createTouches({ sessions, broadcast: (msg) => bcastAll(msg), metaStore: sessionMeta, now,
    accountOf: (id) => { const r = channels.adapterRecords().adapters.find((a) => a.id === id); if (!r) return null; let glyph = null; try { glyph = channels.registry.capsOf(r.kind).glyph || null; } catch { glyph = null; } return { label: r.label || r.id, kind: r.kind || null, glyph }; },
    nameOf: (adapterId, convId) => channels.conversationName(adapterId, convId) });   // B-c127: a touch names its conversation by THE NAME LADDER
  // row B-5418: the person's talk with one member of a team, read from that member's own chat
  const privateRooms = require('./private-rooms.js').create({ speaks: (cid) => speaksFirst(teamOf(cid), cid), aloneAt: groups.aloneAt, readGroup: groups.readPage, roomsFor: groups.roomsFor, roomPage: groups.roomPage, sessions: () => sessions() || new Map(), placeOf: chatPlaceOf, transcripts: transcriptsOf(), typeIn: typedIn, reopen: reopenAsReply, seen: (group) => { groups.markRead({ group }).catch((e) => console.warn(`[groups] a room was not marked as seen (${(e && (e.code || e.name)) || 'an error'})`)); }, warn: (m) => console.warn(m) });
  require('./marked-midway.js').create({ cidOf: require('../claude-lock-capture.js').addressableId, teamOf, report: groups.report, warn: (m) => console.warn(m) });
  // what each conversation that runs here does now, for the pages that show a list of them
  require('./conv-now.js').create({ sessions: () => sessions() || new Map(), keyOf: (s) => { const cid = require('../claude-lock-capture.js').addressableId(s); return cid ? `${s.backend || 'claude'}:${cid}` : null; }, nextOf: ((at) => (s) => at(require('../claude-lock-capture.js').addressableId(s)))(require('./goes-on-at.js').over({ getJobs })), warn: (m) => console.warn(m) });
  // …and all that is said in a team, for the person's page: the talk with each of them, what they say to each other, the one box
  require('./team-said.js').create({ talksOf: groups.talksOf, readGroup: (o) => groups.readPage({ by: 'user', ...o }), teamOf, speaks: speaksFirst, privateRooms, cidOf: require('../claude-lock-capture.js').addressableId, warn: (m) => console.warn(m),
    eventsOf: (team, talks) => { const by = openedBy(team); return [...talks.here.filter((m) => m.at && !(talks.ones.find((o) => o.cid === m.cid) || {}).lead).map((m) => { const from = by.get(m.cid) || null; return { at: m.at, event: from ? 'opened' : 'put', from, names: [m.key] }; }), ...talks.among.filter((g) => g.what === 'group' && g.createdAt).map((g) => ({ at: g.createdAt, event: 'group', from: g.keys[g.createdBy] || null, names: [], what: g.name })), ...answersIn(team).map((r) => ({ at: r.at, event: r.kind === 'words' ? 'led-words' : r.yes ? 'led-yes' : 'led-no', from: r.by, names: [r.key], what: r.what }))]; } });
  channelsRoutes.setup({ getEngine: () => channels, getGroups: () => groups, getPrivateRooms: () => privateRooms, authEnabled, getTouches: () => touches });
  webhookRoutes.setup({ getEngine: () => channels, dataDir, serverSetting, now });
  app.use(webhookRoutes.router);
  app.use(channelsRoutes.router);
  step('channels-start', () => channels.start());   // B-f37d A2: the start's own turn, named in the boot trace (each account's re-judge is a step of its own after it)
  // row B-5418: THE ROOMS OF THE TEAMS follow behind each change of a Task Group, and at the start: once for all that changed in one turn, and in the next one, so whatever else hangs on that change (a
  // conversation that goes on under another id) has been told first
  let roomsAsked = false;
  const roomsFollow = () => { if (roomsAsked) return; roomsAsked = true; setImmediate(() => { roomsAsked = false; Promise.resolve().then(() => groups.settleRooms()).then((r) => (r && r.none ? null : groups.noteRoster())).catch((e) => console.warn(`[groups] the teams' rooms were not settled (${(e && (e.code || e.name)) || 'error'})`)); }); };
  roomsFollow();
  // B-43bc cure: rosterChanged (the Task Groups' change signal — a read that landed among them) also re-judges the channels
  // engine's KEPT deliveries (membershipChanged → heldPass), and the words the stash's gate kept (row B-96a4: rejudgeKept — the strip is drawn again)
  // r12339 (lane hub-loop-stalls, row B-f37d L1): the index's read in steps — server.js asks it as a step of the listen (the port is open)
  const readIndex = () => (channels && channels.store && channels.store.index && typeof channels.store.index.read === 'function' ? channels.store.index.read() : Promise.resolve(null));
  // r12642: the start's step that asks the read failed — the reading family says so by name (index.notRead), with its act
  const notRead = (why) => (channels && channels.store && channels.store.index && typeof channels.store.index.notRead === 'function' ? channels.store.index.notRead(why) : false);
  return { channels, groups, touches, flushGroupCards, liveness, roster: liveSessions, rosterChanged: () => { rosterPass.invalidate(); roomsFollow(); try { if (channels && typeof channels.membershipChanged === 'function') channels.membershipChanged(); } catch { } try { if (deliver && typeof deliver.rejudgeKept === 'function') deliver.rejudgeKept(); } catch { } }, rosterBuilds: () => rosterPass.builds(), shutdown: () => { for (const c of [...resting.keys()]) isBack(c); try { channels.apiCards.stop(); } catch {} try { touches.flush(); } catch (e) { console.warn('[channel-touches] flush:', e && e.message); } try { flushGroupCards(); } catch (e) { console.warn('[groups] card flush:', e && e.message); } try { channels.stop(); } catch (e) { console.warn('[channels] shutdown:', e && e.message); } }, readIndex, notRead, rooms: { roomsFor: groups.roomsFor, pageFor: privateRooms.pageFor } };
}

module.exports = { create, livenessReader, writesElsewhere };
