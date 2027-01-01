/**
 * ExitProxyManager (task #164; lane-pairing ⑥ 2026-09-28) — ON-DEMAND egress through a paired machine, and
 * WHO may use it.
 *
 * An agent (running in a session on THIS instance) can borrow a remote machine's network for a SINGLE command
 * when it needs that machine's network position (a region, an internal network, a fixed IP) — NOT a
 * session-wide proxy. Two tiers:
 *   • BORROW (`use`, SOCKS): the machine's daemon serves a SOCKS5 proxy on its loopback; we reach it via
 *     device.tcpForward and bind a local 127.0.0.1:<port>. The tool stays local, only its egress is remote.
 *   • RUN (`run`, native): execute the command ON the machine via device.runCmd — as the machine's user, bounded
 *     by the daemon's 30 s cap (EXIT_RUN_TIMEOUT_MS; the route's old 120 s was never honoured).
 *
 * WHO (lane-pairing ⑥): each machine carries TWO lists (`use`, `run`), each nobody | everyone | only
 * [conversations / Task Groups], `run` with "ask me each time" — PURE src/exit-reach.js decides, this module
 * holds state and does the I/O:
 *   · the verdict is asked at EVERY call with the caller's CURRENT context (`ctxFor`: its keys through
 *     `addressableId` — a pending fork answers only to its webui key — and its Task Groups read NOW; a store
 *     that throws is `groups_unreadable`);
 *   · "ask me each time": ONE pending ask per (conversation, machine), a For-you item (origin `machines`) with
 *     Allow / Deny answerable where it appears, 60 s ⇒ `ask_expired`; the verdict is asked AGAIN after the wait
 *     (`stillGranted`) — a revoke during the wait refuses `not_granted` and the answer is never spent;
 *   · every use / run / ask / refusal = ONE audit line (data/exit-audit.jsonl) + a console line; every run
 *     attempt = a display-only card in the calling chat ("Machines · <machine>", never billed) + the machine
 *     row's `lastRun`; a revoke that narrows `use` closes the live forward when no live conversation still
 *     holds it (the browser lane's §3.1 rule).
 * The device SOCKS binds the machine's loopback, so the tunnel stays loopback↔loopback.
 *
 * ONE GRANT STORE (lane grants-unify, 2026-10-23): the two lists are rows of the grants store (`grants` — door `exit`,
 * resources `<hostId>:use` / `<hostId>:run`); `accessOf` reads them (+ the record's `ask` / hub / lastRun) and the save
 * (`setAccess`) writes them through the ONE writer (`grants.setMany`, both lists in one write) — the host record
 * keeps only `ask`, the hub list and the stamp.
 */
'use strict';

const fs = require('fs');
const net = require('net');
const path = require('path');
const DOOR = require('./mount-door'); // B-afc4: the blocked-path door — asked BEFORE a user-path read
const crypto = require('crypto');
const os = require('os');
const E = require('./exit-reach.js');
const TRAIL = require('./server/trail.js'), { K } = require('./trail.js');   // the book of decisions: a machine's two switches
const MN = require('./machine-name.js');   // the machine rename's second follow (r11573 H6): a machine named as the resolver reads a name
// 主开发 r8967 (2): AN OPEN CONNECTION NEVER GETS MORE THAN A NEW ASK IN THE SAME STATE WOULD GET. A holder kept only because its Task
// Group membership is still being READ (B-55dc: a moved cwd's realpath with no fact yet) is kept at most UNREAD_HOLD_MS after the re-judge
// that first found it unread — the 60 s a waiting ask gets — and is then WITHDRAWN by its own reason (its folder could not be read); while
// it is kept, the hub reads again BY ITSELF on the back-off the membership's reader has (1 s doubling to 60 s)
const UNREAD_HOLD_MS = E.ASK_TTL_MS;
const UNREAD_BACKOFF_MS = 1000, UNREAD_BACKOFF_MAX_MS = 60000;
const UNREAD_STEP_MIN_MS = 100;   // the hub's own read again is NEVER re-armed sooner (a bound already passed must not spin the loop)
// 主开发 r9081 (1): EACH HOLDER ITS OWN STEPS, AND NO HOLDER CUT ON A READ THAT WAS NEVER ANSWERED — a holder's waiting starts its own
// back-off (never another holder's), a read is asked in the last UNREAD_LAST_READ_MS before its bound PAST the reader's own back-off
// (member-facts asking … again), and the withdrawal is judged on that read's ANSWER: never while a read of its answer is out, so a
// folder that reads again up to five seconds before the bound is never withdrawn (still not read at the bound: withdrawn, as ruled)
const UNREAD_LAST_READ_MS = 5000;
const MF = require('./member-facts.js');
// the agent's one card when its borrowed network ends on that bound (the row says it in the person's language: sidebar-mounts)
const folderUnreadCard = (machine) => `Your borrowed network on ${machine} was ended: your conversation's folder could not be read for ${Math.round(UNREAD_HOLD_MS / 1000)} s, so whether a Task Group still opens ${machine} to you could not be judged. Ask again (vibespace-exit use ${machine}) once its folder reads.`;
const XS = require('./exit-shell.js');
const SLOW = require('./slow-reader.js');   // row B-54e3: an exit takes no more from the far side while its near side is full
const R = require('./window-reach.js');
const { addressableId } = require('./claude-lock-capture.js');
const CF = require('./caller-facts.js');   // who the caller is, for the grant model
const GM = require('./grant-model.js');
const GS = require('./server/grants-store.js');

const AUDIT_FILE = 'exit-audit.jsonl';
// verify r1 F2 (2026-10-01): the audit is a RING of two files (exit-audit.jsonl → .1 at AUDIT_MAX_BYTES, usage-probe-log's
// shape) — with 8 KiB of output heads per `run` line it grew 8 MB per thousand runs for ever (measured: 10 000 runs = 79 MB)
const AUDIT_MAX_BYTES = 8 * 1024 * 1024;
const AUDIT_READ_CHUNK = 512 * 1024;
// the For-you item's words as STRUCTURE (the client words them in the device's language); i18nKey is the extraction
// marker scripts/i18n-extract.mjs reads (the key lives in the zh / ja dictionaries)
const i18nKey = (k) => k;
const ASK_KEY = i18nKey('Allow "{name}" to run a command on {machine}?');
const ORIGIN = 'exit';

function namedError(code, message, extra = {}) { return Object.assign(new Error(message), { code, ...extra }); }
/** Constant-time equality of two secrets (r1's LOW: `===` leaks the first differing byte to a timing observer). */
function safeEq(a, b) { const A = Buffer.from(String(a == null ? '' : a)), B = Buffer.from(String(b == null ? '' : b)); return A.length === B.length && crypto.timingSafeEqual(A, B); }

/**
 * RFC 1928/1929 on the LOCAL forward (verify-r1 A3): the client's greeting must offer username/password (0x02) —
 * else `05 FF` (no acceptable method) and the socket ends; then `01 ULEN USER PLEN PASS` is judged by `check(user,
 * pass)` — `01 00` and the username resolves, else `01 01` and the socket ends. Bounded: 8 s, ≤ 600 bytes.
 */
function socksAuth(sock, check) {
  return new Promise((resolve, reject) => {
    let acc = Buffer.alloc(0), stage = 0, done = false;
    const end = (e) => { if (done) return; done = true; sock.removeListener('data', onData); clearTimeout(t); if (e) { try { sock.end(); } catch {} reject(e); } };
    const t = setTimeout(() => end(new Error('socks auth timeout')), 8000);
    const onData = (b) => {
      if (done) return;
      acc = Buffer.concat([acc, b]);
      if (acc.length > 600) return end(new Error('socks auth too long'));
      if (stage === 0) {
        if (acc.length < 2) return;
        const n = acc[1];
        if (acc.length < 2 + n) return;
        if (acc[0] !== 0x05 || !acc.subarray(2, 2 + n).includes(0x02)) { try { sock.write(Buffer.from([0x05, 0xff])); } catch {} return end(new Error('socks: username/password not offered')); }
        try { sock.write(Buffer.from([0x05, 0x02])); } catch {}
        acc = acc.subarray(2 + n); stage = 1;
      }
      if (stage === 1) {
        if (acc.length < 2) return;
        const ul = acc[1];
        if (acc.length < 2 + ul + 1) return;
        const pl = acc[2 + ul];
        if (acc.length < 3 + ul + pl) return;
        const user = acc.subarray(2, 2 + ul).toString('utf8'), pass = acc.subarray(3 + ul, 3 + ul + pl).toString('utf8');
        const rest = acc.subarray(3 + ul + pl);
        if (acc[0] !== 0x01 || !check(user, pass)) { try { sock.write(Buffer.from([0x01, 0x01])); } catch {} return end(new Error('socks: refused')); }
        try { sock.write(Buffer.from([0x01, 0x00])); } catch {}
        done = true; sock.removeListener('data', onData); clearTimeout(t);
        sock.pause(); // a flowing socket with no 'data' listener DROPS bytes — the caller resumes once it pipes
        if (rest.length) sock.unshift(rest);
        resolve(user);
      }
    };
    sock.on('data', onData);
    sock.once('close', () => end(new Error('closed during socks auth')));
  });
}

/** a conversation's facts, as another module read them, in the shape the verdict asks */
const ctxOfFacts = (facts = {}) => ({ sessionKeys: (facts.sessionKeys || []).map(String), conversationKeys: (facts.conversationKeys || []).map(String), groupIds: (facts.groupIds || []).map(String), inheritedGroupIds: (facts.inheritedGroupIds || []).map(String), ...(facts.groupsUnreadable ? { unreadable: true } : {}), ...(facts.forkPending ? { forkPending: true } : {}), ...(facts.forkOf ? { forkOf: String(facts.forkOf) } : {}) });

class ExitProxyManager {
  /** @param deps { hosts, log, groupsOf(session, webuiId), userTodos, emitCard(session, card), dataDir, now, sessionsMap(), bcastAll } */
  constructor({ hosts, log, groupsOf = null, lineageOf = null, groupNameOf = null, userTodos = null, emitCard = null, dataDir = null, now = () => Date.now(), sessionsMap = null, bcastAll = null, auditMaxBytes = AUDIT_MAX_BYTES, settingOf = null,
    grants = null,   // lane grants-unify: THE grants store (or a getter); absent ⇒ the instance's installed one
    storeWriter = null,   // B-48a4: the store writer the audit's appender hands its lines to (absent ⇒ the process's own)
    timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h) },
    jobs = null } = {}) {   // B-36d1: the Background Work engine (or a getter) — a job of a conversation is a caller of its own
    this._jobsOf = typeof jobs === 'function' ? jobs : () => jobs;
    this._jobUses = new Map();   // B-36d1 (r5861 (6)): hostId → the jobs' successful uses since this hub started (the row says so)
    this._startedAt = now();
    this._grants = typeof grants === 'function' ? grants : () => grants || GS.forDir(dataDir);
    this.timers = timers; // the ask's 60 s clock (a suite drives it with a fake one)
    this.hosts = hosts;
    this.log = log || (() => {});
    this.groupsOf = groupsOf;
    this.lineageOf = lineageOf;   // lane lg-group-parents U3a: (own group ids) → their ancestors (tasks.grantGroupsOf — the ONE reader)
    this.groupNameOf = groupNameOf;   // the chain's cure (B): a group id → its belted name (tasks.lineageNameOf) for the lineage words
    this.userTodos = userTodos;
    this.emitCard = emitCard;
    this.dataDir = dataDir;
    this.now = now;
    this.sessionsMap = sessionsMap || (() => new Map());
    this.bcastAll = bcastAll || (() => {});
    this.settingOf = typeof settingOf === 'function' ? settingOf : () => undefined; // lane exit-transfer: the user's transfer bound (exit.transferMaxBytes)
    this.auditMaxBytes = Math.max(64 * 1024, Number(auditMaxBytes) || AUDIT_MAX_BYTES);
    this._storeWriter = storeWriter;
    this._lists = null;   // the switches of the machines as the book of decisions was last told of them (_saysLists); null: not read yet
    this._live = new Map(); // hostId → { server, sockets:Set, localPort, door: { port, link }, users:Set<sessionId> }
    this._pullTargets = new Set(); // fix r1: the local paths a pull is writing now — one pull per local target at a time
    this._asks = new Map(); // askId → { askId, hostId, machine, sessionKey, sessionId, name, cmd, askedAt, timer, resolve, todoId }
    this._unreadSince = new Map();   // r8967 (2): `${hostId}\u0000${holder}` → when a re-judge first KEPT it on a membership not read
    this._unreadPlan = new Map();    // r9081 (1): the same key → its OWN steps { gap, nextAt, lastAsked } (the read before its bound asked)
    this._unreadTimer = null; this._unreadReads = 0;   // the hub's own read again: its ONE timer (the earliest holder's next step), a count
    this._ways = new Map();   // row B-1c15: `${hostId}\u0000${reach}` → a door with a word and its hub's end { server, sockets, localPort, door, creds: Map(user → { pass, profileId }), opens }
    this._down = new Map();   // machine id → when a try to reach it met nobody (one reached over SSH says so by nothing else); gone once one gets through
    this._lent = new Map();   // …profile id → { hostId, reach, user, pass, way, stands, ended }: the network lent to a browser profile while its browser runs (`ended`: why it is not any more, E.PROFILE_EXIT_WHY)
    this._ended = new Map();   // r8967 (2)(d): hostId → the last holder withdrawn on that bound {at, sessionId, name, why} — the row says it once
    this._settled = new Map(); // askId → outcome — a SECOND answer says settled / expired by name (bounded: the last 256)
    // THE ITEM AND THE ASK ARE ONE STATE (verify-r2 ask-b): the For-you item leaving 'open' by any door but our own
    // answer (the ✓ on the row, Mark all seen, a reply, the agent's `vibespace-ask done`, the store's expiry sweep)
    // settles the ask as NOT allowed — before, the item was done while the ask waited its 60 s and could still be
    // ALLOWED through its id afterwards
    if (this.userTodos && typeof this.userTodos.onStatus === 'function') {
      this.userTodos.onStatus((it, { status, by }) => {
        if (!it || !it.action || it.action.type !== 'exit-run-ask') return;
        // verify-r6 W2: ↺ REOPEN of an ask that is over (answered, expired, its conversation gone) drew live Allow / Deny
        // that could only answer 410 — and the item stayed open until the next boot. A request is its ask: one that is
        // over goes straight back to done, said so ("over — the agent can ask again")
        if (status === 'open') {
          if (!this._asks.has(String(it.action.askId || ''))) { try { this.userTodos.setStatus(it.id, 'done', 'ask-over'); } catch { } }
          return;
        }
        const k = this._asks.get(String(it.action.askId || ''));
        if (!k || k.todoId !== it.id) return;
        this._settleAsk(k, by === 'expired' ? 'expired' : 'denied', by === 'expired' ? 'timeout' : `item-${String(status)}-by-${String(by || 'user')}`);
      });
    }
    this._lists = this._switches(); this._begun = false;   // (from here on a switch that is saved says its line: holding them against the book comes behind the other stores, minutes later on a storage that is slow)
  }

  // ── context + facts ───────────────────────────────────────────────────────
  /** Who the caller IS, from the one builder (src/caller-facts.js, row B-f7b2): every key it answers to (a copy that waits: its `webui:<id>`, its source beside it)
   *  and the Task Groups it belongs to RIGHT NOW (a throw ⇒ `unreadable`, never "no groups"). `unread`: the read is under way, or one archived group's folder is, and
   *  only a row that leaves out THAT group is not judged yet (row B-96a4): its holder is kept as below */
  ctxFor(session, sessionId, { groups = true } = {}) {   // B-48a4 (B): `groups: false` = the session's own facts only, no Task Group walk
    const f = CF.callerFacts(session, sessionId, {
      groupsOf: groups && typeof this.groupsOf === 'function' ? (s, id) => this.groupsOf(s, id) : null,
      lineageOf: typeof this.lineageOf === 'function' ? (ids) => this.lineageOf(ids) : null,   // lane lg-group-parents U3a: the ancestors (a child uses what its parents are granted; a parent's «除了» covers it)
      onThrow: (what, e) => {
        if (what === 'lineage') this.log(`group lineage unreadable for ${sessionId}: ${e.message}`);
        else if (!(e && e.code === 'TASK_GROUPS_UNREAD') || e.firstOfHold) this.log(`group membership unreadable for ${sessionId}: ${e.message}`);   // a held store: one line a hold (lane bl-windows)
      },
    });
    return { sessionKeys: f.sessionKeys, conversationKeys: f.conversationKeys, groupIds: f.groupIds, inheritedGroupIds: f.inheritedGroupIds, ...(f.groupsUnreadable ? { unreadable: true } : {}), ...(f.unread ? { unread: true } : {}), ...(f.forkPending ? { forkPending: true } : {}), ...(f.forkOf ? { forkOf: f.forkOf } : {}), ...(f.nobody ? { nobody: true } : {}) };
  }
  /** B-55dc THE LAW «nobody loses anything on an answer still being read»: a verdict that refuses ONLY because a group row
   *  could decide while the caller's membership is still being READ (not a store that threw) ends nothing — the holder is
   *  kept and re-judged at the store's signal when the read lands. Every other refusal ends as before. */
  _endsOn(verdict, ctx) { return !verdict.ok && !(ctx && ctx.unread && verdict.code === 'groups_unreadable'); }
  /** B-48a4 (B) — THE MEMBERSHIP IS ASKED AGAIN EXACTLY WHEN IT CAN DECIDE. A verdict reads the Task Group membership (groupIds and
   *  the unreadable flag) ONLY through a group named in the grant's lists, to or except (src/exit-reach.js exitVerdict → src/grant-model.js
   *  admits; test-exit-cost ⑧ is the census over every principal kind). Its inputs are the Task Group store AND facts no store write
   *  announces (a Context folder created or gone on disk, a mount added, dropped or blocked, a SafeFs fact arriving), so no counter
   *  can stand for it: a verdict after the judge asks it again iff the lists it reads NOW name a group; otherwise the judge's walk
   *  stands. The session's own facts (its keys, a pending fork) are read fresh every time — no walk. → a ctx */
  _ctxAgain(session, sessionId, judged, grantNow) {
    const namesGroup = !!grantNow && [...(Array.isArray(grantNow.who) ? grantNow.who : []), ...(Array.isArray(grantNow.except) ? grantNow.except : []), ...(grantNow.places || [])].some((e) => e && (e.kind === 'group' || GM.ofTeam(e)));
    if (namesGroup) return this.ctxFor(session, sessionId);
    return { ...this.ctxFor(session, sessionId, { groups: false }), groupIds: (judged && judged.groupIds) || [], inheritedGroupIds: (judged && Array.isArray(judged.inheritedGroupIds)) ? judged.inheritedGroupIds : [], ...(judged && judged.unreadable ? { unreadable: true } : {}), ...(judged && judged.unread ? { unread: true } : {}) };   // lane lg-group-parents: the judged lineage kept
  }
  /** «WHAT IT MAY USE» (Session Properties, unit what-it-may-use): every machine's two lists (use its exit / run through it)
   *  judged for ONE conversation by THE door's verdict (`E.exitVerdict` over the machine's access, as `_judge` asks it) —
   *  `facts` = { sessionKeys, conversationKeys, groupIds, groupsUnreadable } — as may-use-model answer rows (the machine's
   *  name, the grant, its list's mode). */
  mayUseFor(facts = {}) {
    const ctx = ctxOfFacts(facts);
    const out = [];
    for (const h of this._hosts()) {
      if (!h || h.id == null) continue;
      const access = this.lentOf(this._raw(h.id) || h);
      for (const grant of E.GRANTS) {
        const v = E.exitVerdict(access, grant, ctx);
        const base = { door: 'exit', resource: `${h.id}:${grant}`, name: String(h.name || h.label || h.id), detail: { grant, mode: access && access[grant] ? access[grant].mode : null } };
        if (v.ok) out.push({ ...base, ok: true, via: v.via, ...(v.via === 'group' && v.row && v.row.id ? { groupId: String(v.row.id) } : {}) });
        else if (v.code === 'excepted') out.push({ ...base, ok: false, code: 'excepted', ...(v.except ? { except: v.except } : {}) });
        else if (v.code === 'groups_unreadable' || v.code === 'unknown_shape') out.push({ ...base, ok: false, code: v.code });
      }
    }
    return out;
  }
  /** a machine by the name the person gave it, '' where there is none by that id */
  nameOf(hostId) { const h = this._hosts().find((x) => x && String(x.id) === String(hostId)); return h ? String(h.name || h.label || '') : ''; }
  keyOf(session, sessionId) { return addressableId(session) ? R.sessionKeyOf(session, sessionId) : `webui:${sessionId}`; }
  // ── B-36d1: A BACKGROUND JOB AS A CALLER (`as` = { job: { id } } — the route resolved its own jbt_ to the job and its OWNER's live
  //    session, and every verdict below is the owner's: ctxFor(session, sessionId) is the owner's). What is the job's: its holder key
  //    (its own SOCKS pair, never the owner's), its device acts' `by`, the job mark on every journal line, no chat card, its liveness ──
  _holderOf(sessionId, as) { return as && as.job ? `job:${as.job.id}` : sessionId; }
  _byOf(session, sessionId, as) { const DA = require('./device-acts.js'); return as && as.job ? DA.byJob(as.job.id) : DA.byAgent(this.keyOf(session, sessionId)); }
  _jobMark(as) { return as && as.job ? { job: String(as.job.id) } : {}; }
  /** THE ONE LOOKUP of a job in the engine (its record, or null) — the names the page reads (jobNameOf, jobFactsOf) ask here */
  _jobOf(jobId) { try { const jm = this._jobsOf(); return jm && jm.jobs && typeof jm.jobs.get === 'function' ? jm.jobs.get(String(jobId)) || null : null; } catch { return null; } }
  /** Is the job still RUNNING? Asked as the browser road asks it (PRINCIPAL.jobRunningIn — the law of r3019): only a job the engine
   *  SAYS is over ends its road; «cannot say» (the jobs store held, the engine not ready, an unverified record) keeps what it holds —
   *  nothing is removed on a store's silence, and every call is still judged by its conversation's grant (the door refuses a new
   *  call while held, by the hold's name) */
  _jobLive(jobId) { try { return require('./browser-job-principal.js').jobRunningIn(this._jobsOf(), String(jobId)) !== false; } catch { return true; } }
  /** 主开发 r5918 (2): THE DOOR AND THE RE-JUDGE AGREE — does the live window `s` a job was judged by still carry the job's OWNER
   *  conversation (the door's own test: addressableId === the job's owner id)? A window whose conversation changed (a new thread in
   *  the same session) no longer lends the job anything; a job the engine cannot say keeps (as its liveness) */
  _ownerStill(jobId, s) { const j = this._jobOf(jobId); if (!j) return true; const H = require('./server/groups-hold.js'), cid = H.ownerNow(j); if (!cid && (H.held() || H.learning())) return true;   /* row B-34bd: not known: the store is held and the list of the changed ids cannot say it (row B-aaf5), or its repair learns the ids: what is open stays, a new ask is refused by name (ownerUnread), and the read again, or the repair's end, judges it (rejudgeAll) */
    return !!cid && !!s && addressableId(s) === cid; }
  /** A job's run ended (the jobs engine's onRunEnded): its pairs go with their connections (the one re-judge). Never throws. */
  onJobEnd(jobId) { if (jobId == null || jobId === '') return null; return this.rejudgeAll('job-ended', { goneJobs: [String(jobId)] }); }
  /** The jobs' successful uses of a machine since this hub started → { n, since } (the row's count; r5861 (6)) */
  /** A job's NAME read live through the engine's ONE accessor (M.labelVia — never stored with its use); '' when it has none (a
   *  person never reads an id: the page says «a background job of …») */
  jobNameOf(jobId) { try { const j = this._jobOf(jobId); return j ? String(require('./job-model.js').labelVia(this._jobsOf())(j) || '').trim().slice(0, 40) : ''; } catch { return ''; } }
  /** B-36d1 (r5861 (6)): the RUNNING conversations that have background jobs (not ended, not archived) → [{ sessionId, n }] — the
   *  «Who can use it» dialog says, under a grant that covers one, that its jobs use it too. Read when the dialog opens. */
  jobsBy() {
    let jm = null; try { jm = this._jobsOf(); } catch { jm = null; }
    if (!jm || !jm.jobs || typeof jm.jobs.values !== 'function') return [];
    const M = require('./job-model.js'), byCid = new Map(), open = [...jm.jobs.values()].filter((j) => j && !j.archived && !j.archivedAt && !M.isTerminal(j));
    for (const cid of require('./server/groups-hold.js').ownersOf(open)) if (cid) byCid.set(cid, (byCid.get(cid) || 0) + 1);   // row B-aaf5: one ask of the changes a call, never one a job
    if (!byCid.size) return [];
    const out = [];
    for (const [sid, s] of this.sessionsMap()) { const cid = addressableId(s); if (cid && byCid.has(cid)) out.push({ sessionId: sid, n: byCid.get(cid) }); }   // a pending fork is nobody's address
    return out;
  }
  /** A job's facts a person reads (B-36d1): its name and its conversation's name, both read live — '' when that one is not running */
  jobFactsOf(jobId) {
    const j = this._jobOf(jobId);
    const cid = j ? require('./server/groups-hold.js').ownerNow(j) : null;
    let of = '';
    if (cid) for (const [, s] of this.sessionsMap()) if (addressableId(s) === cid) { of = String(s.name || s.webuiName || '').slice(0, 120); break; }   // never a pending fork carrying the id
    return { name: this.jobNameOf(jobId), of };
  }
  jobUsesOf(hostId) { return { n: this._jobUses.get(String(hostId)) || 0, since: this._startedAt }; }
  /** lane grants-unify: a live session's key in the grant model's ONE spelling — its own conversation id, a pending
   *  fork's (or a not-yet-started conversation's) `webui:<id>`. */
  conversationKeyOf(session, sessionId) { const cid = addressableId(session); return cid ? String(cid) : `webui:${sessionId}`; }
  _hosts() { try { return this.hosts.list?.() || []; } catch { return []; } }
  _raw(hostId) { try { return this.hosts.get(hostId); } catch { return null; } }
  /** the B-f276 remainder's cure (主开发 23:20Z, its audit H17 / H23): while hosts.json is HELD a machine is UNKNOWN, never «no such
   *  machine» — the person's dialog, the hub-act «Always» and the agent's verbs are refused by name (503 hosts-unread) */
  _refuseIfHeld() { if (this.hosts && typeof this.hosts.held === 'function' && this.hosts.held()) throw namedError('hosts-unread', this.hosts.unreadWords()); }
  /** The rows of a machine's two lists (the grants store; no store ⇒ none ⇒ nobody — fail closed). */
  _rowsOf(hostId) {
    const g = this._grants();
    if (!g || hostId == null) return { use: [], run: [] };
    return { use: g.rowsFor('exit', `${hostId}:use`), run: g.rowsFor('exit', `${hostId}:run`) };
  }
  /** …AS THEY HOLD TODAY (row B-5418): whoever leads a team, and whoever another member lets use it too, by name. For a verdict alone (`lent`); a page and a Save read the two above */
  _heldOf(hostId) {
    const g = this._grants();
    if (!g || hostId == null) return { use: [], run: [] };
    return { use: g.heldRows('exit', `${hostId}:use`), run: g.heldRows('exit', `${hostId}:run`) };
  }
  /** WHOM THE MACHINE IS LENT TO NOW, for every verdict: at a verb, behind each wait and at the re-judge */
  lent(hostId) { return this.lentOf(this._raw(hostId)); }
  lentOf(h) { return E.exitAccessOf(h, h && h.id != null ? this._heldOf(h.id) : {}); }
  /** THE access of a host record (its lists from the store, the rest from the record). A machine that has no record
   *  any more lends to nobody, whatever rows are left of it (the store's rows of a removed machine are pruned —
   *  `pruneLists` — and never read meanwhile). */
  accessOf(h) { return E.exitAccessOf(h, h && h.id != null ? this._rowsOf(h.id) : {}); }
  access(hostId) { const h = this._raw(hostId); return E.exitAccessOf(h, h ? this._rowsOf(hostId) : {}); }
  /** A machine that left hosts.json (a removal, an import without it, an un-pairing) takes its two lists with it — the
   *  rows go through the ONE writer, so a machine re-added under the same id starts at nobody (never yesterday's list).
   *  → the number of rows removed. Called by the re-judge of a hosts.json write; never throws. */
  pruneLists() {
    try {
      const g = this._grants();
      if (!g) return 0;
      if (this.hosts && typeof this.hosts.held === 'function' && this.hosts.held()) return 0;   // the B-f276 remainder's belt: a HELD list removed no machine
      const ids = new Set(this._hosts().map((h) => String(h.id)));
      const named = (id) => { try { return !!(this.hosts && typeof this.hosts.namedByCopy === 'function' && this.hosts.namedByCopy(id)); } catch { return true; } };   // B-f276 family unit 2 (r3115 (2)): a machine a kept copy of torn hosts.json names keeps its lists
      const gone = g.rowsOfDoor('exit').filter((r) => { const id = String(r.resource).replace(/:(use|run)$/, ''); return !ids.has(id) && !named(id); });
      if (!gone.length) return 0;
      const w = TRAIL.saying({ how: 'machine-removed' }, () => g.setMany(gone.map((r) => ({ door: 'exit', resource: r.resource, to: [], except: [], removePlaces: true, removeExcept: r.except || [] })), 'machine-removed'));   // lane held-except-doors: the machine is gone — its exceptions go by name
      return w.ok ? gone.length : 0;
    } catch (e) { this.log(`the lists of a removed machine were not pruned: ${e && e.message}`); return 0; }
  }
  // ── THE BOOK OF DECISIONS (src/trail.js) HAS A MACHINE'S TWO SWITCHES: whether VibeSpace may act there by itself (`hub-acts`), and whether each command asks first (`run-ask`). Who may use it is the grants' own line ──
  _bookOf() { return this._book || (this._book = TRAIL.of(this.dataDir, { writer: this._storeWriter })); }
  /** the switches as they stand → Map key → { to, at, by } (one that says nothing of its own, and so follows the instance, is not there); null: the list of machines cannot be read now */
  _switches() {
    if (!this.hosts || (typeof this.hosts.held === 'function' && this.hosts.held())) return null;
    const out = new Map(); for (const row of this._hosts()) { const s = E.switchesOf(this._raw(row.id)), v = { at: s.at, by: s.by }; if (s.hub) out.set(K.hubActs(row.id), { to: s.hub, ...v }); if (s.ask) out.set(K.runAsk(row.id), { to: true, ...v }); }
    return out;
  }
  /** THE ONE PLACE THAT SAYS WHAT CHANGED THERE: a Save, a card's «always», an import, a machine that is removed (it takes its switches along: whoever's act that is, where somebody pressed) → its line */
  _saysLists({ how = null } = {}) {
    const was = this._lists, now = was ? this._switches() : null; if (!now) return;
    const ids = new Set(this._hosts().map((h) => String(h.id))), sets = [], gone = [];
    for (const [k, v] of now) { const had = was.get(k); if (!had || had.to !== v.to) sets.push({ k, from: had ? had.to : null, to: v.to }); } for (const [k, v] of was) if (!now.has(k)) (ids.has(k.slice(k.indexOf('|') + 1)) ? sets : gone).push({ k, from: v.to, to: null });
    this._lists = now; this._bookOf().note({ act: 'hub-acts', sets, how }); this._bookOf().note({ act: 'hub-acts', sets: gone, word: 'machine-removed', how: 'machine-removed' });
  }
  /** what stands, held against the book (server.js, once a start's steps are over; the lift of a held hosts.json) → src/server/trail.js held's promise */
  trailBegins() {
    this._begun = true; this._lists = this._switches() || new Map(); if (!this._switches()) return Promise.resolve({ ok: false, code: 'store_unreadable' });
    return this._bookOf().held('machines', () => ({ standing: [...(this._switches() || new Map())].map(([k, v]) => [k, v.to, v.at, v.by]) }), { act: 'hub-acts' });
  }
  /** What GET /api/hosts serves as a machine's `exit` (the row's summary and accent read it). */
  publicExit(h) { const v = E.exitView(this.accessOf(h)); if (v.hub && v.hub.mode === 'default') delete v.hub; if (v.lastRun) v.lastRun = this.namedRun(v.lastRun); const u = this.jobUsesOf(h && h.id); if (u.n > 0) v.jobUses = u; const en = h && this._ended && this._ended.get(String(h.id)); if (en) v.ended = { ...en }; return v; }   // B-36d1: the row's count of the jobs' uses (since this hub started) and a job's last run named live
  /** A run record (the row's last run, a Commands row) with its job's NAME read live beside its id (B-36d1) — the record as it is otherwise */
  namedRun(r) { return r && r.by && r.by.job ? { ...r, by: { ...r.by, jobName: this.jobNameOf(r.by.job) } } : (r || null); }   // the hosts row: an unset hub is not served (the instance's default applies — as the record stored it)
  /** CONFIG EXPORT (lane grants-unify): the two lists of these machines, as the rows the bundle carries (`hosts.grants`). */
  exportLists(hostIds) {
    const g = this._grants();
    if (!g) return [];
    const ids = new Set((Array.isArray(hostIds) ? hostIds : []).map(String));
    return g.rowsOfDoor('exit').filter((r) => ids.has(String(r.resource).replace(/:(use|run)$/, ''))).map(GM.publicRow);
  }
  /** CONFIG IMPORT: every imported machine's two lists become the bundle's rows — `bundle.grants`, or (a bundle from
   *  before the unify) its records' own lists mapped as the migration maps them; a machine with no row gets nobody.
   *  ONE write through the ONE writer. → the store's answer (`{ok, changed}` | a refusal). */
  importLists(bundle, { by = 'import' } = {}) {
    const g = this._grants();
    if (!g) return { ok: false, code: 'not_written', error: 'the grants store is not available — the lists were not imported' };
    const recs = Array.isArray(bundle && bundle.hosts) ? bundle.hosts.filter((h) => h && typeof h.id === 'string' && h.id) : [];
    const rows = Array.isArray(bundle && bundle.grants) ? bundle.grants.filter((r) => r && r.door === 'exit') : GM.rowsOfHosts(recs).rows;
    const list = [];
    // lane held-except-doors: the import REPLACES each list — every exception the stored row holds is named as replaced (and every place in a team, row B-5418)
    const heldOf = (res) => { const [cur] = g.rowsFor('exit', res); return cur && Array.isArray(cur.except) ? cur.except : []; };
    for (const h of recs) for (const grant of E.GRANTS) {
      const r = rows.find((x) => x.resource === `${h.id}:${grant}`);
      list.push({ door: 'exit', resource: `${h.id}:${grant}`, to: r && Array.isArray(r.to) ? r.to : [], except: r && Array.isArray(r.except) ? r.except : [], removePlaces: true, removeExcept: heldOf(`${h.id}:${grant}`) });
    }
    // the import REPLACES the machines: a machine it does not carry has no list any more
    const kept = new Set(list.map((x) => x.resource));
    for (const r of g.rowsOfDoor('exit')) if (!kept.has(r.resource) && !recs.some((h) => String(r.resource).startsWith(`${h.id}:`))) list.push({ door: 'exit', resource: r.resource, to: [], except: [], removePlaces: true, removeExcept: r.except || [] });
    return g.setMany(list, by);
  }
  _online(h) { return h.transport === 'dial' ? !!h.online : true; } // ssh probed at use time

  // ── the audit ─────────────────────────────────────────────────────────────
  audit(line) {
    // verify r2 F7: every line carries its own `id` — the command list keyed its rows by (instant, conversation, command) and
    // two runs of one command in the same millisecond collapsed into one row (the second re-worded the first)
    const rec = { at: this.now(), id: crypto.randomBytes(6).toString('hex'), origin: ORIGIN, ...line };
    if (rec.job && rec.ok === true && rec.hostId) this._jobUses.set(String(rec.hostId), (this._jobUses.get(String(rec.hostId)) || 0) + 1);   // B-36d1: the row's count
    // the audit line is the ONE durable record of what ran: the WHOLE command (≤ CMD_MAX bytes, control characters
    // as spaces) — verify-r1 A1: cut at 120 chars, a 4 KB command's payload past the head was in no record at all
    // (the row's lastRun and the card keep their 120 / 80-char heads by design)
    // lane exit-see-whole: its LINES and tabs kept (the owner's Commands list shows the command as itself; JSON holds them)
    if (typeof rec.cmd === 'string') rec.cmd = E.cleanLines(rec.cmd, E.CMD_MAX);
    // B-48a4: the line costs the main loop NO synchronous file call — THE ONE APPENDER (src/device-audit.js journal) queues it,
    // in order, for the store writer's thread; the ring (verify r1 F2: the live file → `.1` past the bound, the history the last
    // ~16 MB of lines) is kept there. Before: mkdirSync + statSync + appendFileSync on the data dir per line, on the main thread
    if (this.dataDir) {
      try { this._auditJournal().append(JSON.stringify(rec) + '\n', { id: rec.id }); }
      catch (e) { this.log(`audit line not queued: ${e.message}`); }
    }
    // lane-exit-run-output E4: the ONE audit writer NOTIFIES — an open command list (the machine's "Commands…" dialog)
    // patches its keyed row in place off this broadcast instead of re-reading the tail (the 2.309.0 rule)
    try { this.bcastAll({ type: 'exit-audit', line: rec.job ? { ...rec, jobName: this.jobNameOf(rec.job) } : rec }); } catch { }   // B-36d1: a job's NAME rides the notice only (read live — the journal keeps its id)
    return rec;
  }
  _auditJournal() {
    if (this._jr) return this._jr;
    const f = path.join(this.dataDir, AUDIT_FILE), W = () => this._storeWriter || require('./store-writer.js').storeWriter();
    // the ring's hand-off to THE STORE WRITER under its timed-sync row's name (src/timed-sync.js 'exit-audit.write')
    this._jr = require('./device-audit.js').journal({ file: f, bound: this.auditMaxBytes, ask: (o) => W().dirty(f, { name: 'exit-audit.write', ...o }), durable: () => W().durable(f), log: (m) => this.log(m) });
    return this._jr;
  }
  /** B-48a4: resolves once every audit line written so far is on disk (a reader of the FILE itself — a suite; the hub's own
   *  readers judge the queued lines first, auditTail). */
  auditWritten() { return this._jr ? this._jr.whenWritten() : Promise.resolve(true); }
  /** B-f7a6: the exit audit's lines dropped since the hub started (its journal's queue bound) — the Commands list says so */
  auditLost() { return this._jr ? this._jr.lost() : { total: 0, lastAt: null }; }
  /** THE ONE run/attempt history: `run` lines with a command, newest first, ≤ RUNS_MAX (verify: a hand-written
   *  line is re-bounded by E.runRow). `agent: true` drops names / keys. */
  _runs({ hostId = null, sessionKeys = null, machine = null, limit = E.RUNS_DEFAULT, agent = false, job = null } = {}) {
    const n = Math.max(1, Math.min(E.RUNS_MAX, Number(limit) || E.RUNS_DEFAULT));
    const keys = sessionKeys ? new Set(sessionKeys.map(String)) : null;
    const ref = machine == null || machine === '' ? null : String(machine).toLowerCase();
    // the machine rename (U2): a ref that NAMES a machine now is read as its id — every audit line carries hostId, so the lines written
    // under its former name are found too (the name a line kept is history)
    // its follow (主开发 r11541 G1 / G10): an EXACT former name of one machine is read as that machine's id ALONE — never a part match
    // into another machine's lines (the resolver's order: current exact, then former exact, then the part match)
    let refId = null, byFormer = false;
    if (ref) {   // the store's ONE list read here (_hosts: a held list reads as none)
      const all = this._hosts(), byId = all.find((h) => h && h.id === machine) || null;
      // its second follow (主开发 r11573 H6): read as the resolver reads — a current name folded; two machines a person cannot tell apart,
      // or an exact former name two machines held, answer «ambiguous» naming them (never a part match into either's lines)
      const named = byId ? [] : all.filter((h) => h && MN.nameKeyOf(h.name) === MN.nameKeyOf(machine)), held = byId || named.length ? [] : E.formerHoldersOf(machine, all);
      const two = named.length > 1 ? named : held.length > 1 ? held : null;
      if (two) throw namedError('ambiguous', `"${String(machine).slice(0, 60)}" ${named.length > 1 ? 'names' : 'is a former name of'} ${two.length} machines — name one by its id: ${two.map((h) => `${h.name || h.id} (${h.id})`).join(', ')}`);
      const hit = byId || named[0] || null, was = hit ? null : held[0] || null;
      refId = hit ? hit.id : was ? was.id : null; byFormer = !!was;
    }
    const out = [];
    // verify r1 F2: the predicate rides INTO the tail read — a quiet machine's (or conversation's) rows are found behind
    // another machine's storm (the old 2 MiB window held ~240 lines of 8 KiB heads: the owner's list of B read 0 of 1)
    const want = (l) => !!l && (l.verb === 'run' || E.TRANSFER_VERBS.includes(l.verb)) && typeof l.cmd === 'string'
      && (!keys || keys.has(String(l.sessionKey || '')))
      && (!job || String(l.job || '') === String(job))   // B-36d1: a job reads its OWN runs only
      && (!ref || (refId && String(l.hostId || '') === refId) || (!byFormer && (String(l.hostId || '') === String(machine) || String(l.machine || '').toLowerCase().includes(ref) || String(l.hostId || '').toLowerCase().includes(ref))));
    // verify r2 F6: the agent's read carries its keys as RAW marks too — without them every line of the ring was JSON.parsed
    // before the predicate said no (16 MB ⇒ 2 000 parses ⇒ ~100 ms on the event loop for a conversation with no rows)
    const marks = keys ? [...keys].map((k) => `"sessionKey":${JSON.stringify(k)}`) : null;
    const lines = this.auditTail({ hostId, limit: n, filter: want, marks });
    for (let i = lines.length - 1; i >= 0 && out.length < n; i--) {
      const row = E.runRow(lines[i], { agent });
      if (row) out.push(row);
    }
    return out;
  }
  /** The OWNER's list for one machine (GET /api/hosts/:id/exit-runs): every conversation's runs there. */
  runsOf(hostId, { limit } = {}) { return this._runs({ hostId, limit }).map((r) => (r.job ? { ...r, jobName: this.jobNameOf(r.job) } : r)); }   // B-36d1: a job's row named live
  /** The AGENT's list (vibespace-exit runs): THIS conversation's own runs only — never another's (its keys through
   *  addressableId, like every verb). */
  runsFor(session, sessionId, { machine = null, limit, as = null } = {}) {
    const keys = this.ctxFor(session, sessionId).sessionKeys;
    return this._runs({ sessionKeys: keys, machine, limit, agent: true, job: as && as.job ? as.job.id : null });
  }
  /** B-a31a THE ROW'S NEW FACT: a RECORDED command (a run, its failed link, a refusal on the device's road, a run allowed then
   *  refused by cmd.exe — B-f169) reaches every open page
   *  as ITS machine's row patch — `host-last-run` {hostId, lastRun} — never the bare `hosts-updated` that made every page
   *  refetch the whole hosts list (and the Remote panel redraw whole) per command. `hosts-updated` stays for a real change
   *  of a host record (its access lists, its pairing, its policy). The command's own line rides `exit-audit` as before. */
  _rowRecorded(hostId) {
    let lastRun = null;
    try { const h = this.hosts.get(hostId); lastRun = h ? (this.accessOf(h).lastRun || null) : null; } catch { lastRun = null; } // THE ONE READER (§97): the shape GET /api/hosts serves
    try { this.bcastAll({ type: 'host-last-run', hostId, lastRun }); } catch { }
  }
  /** What the daemon told us about itself at its hello (capabilities, platform) — a fake device may say nothing. */
  _daemonInfo(dm) {
    try { const st = typeof dm.status === 'function' ? dm.status() : null; return (st && st.info) || {}; } catch { return {}; }
  }
  /** The newest `limit` audit lines that match (oldest first), read BACKWARDS in chunks over the ring (the live file,
   *  then `.1`) and stopped at `limit` matches — verify r1 F2: the old read took the last 2 MiB whole and filtered
   *  after, so a machine's 8 KiB-head lines pushed every other machine's history out of the window. A line is parsed
   *  only after a raw substring check for `hostId` (and for one of `marks` — verify r2 F6); `filter(line)` is the
   *  caller's predicate (the run list's). */
  auditTail({ hostId = null, limit = 50, filter = null, marks = null } = {}) {
    if (!this.dataDir) return [];
    const n = Math.max(1, Math.min(E.RUNS_MAX, Number(limit) || 50));
    const hostMark = hostId ? `"hostId":${JSON.stringify(String(hostId))}` : null;
    // verify r2 F6: `marks` = raw substrings of which a line must carry at least ONE before it is parsed (the agent's
    // session keys); the parse then re-checks every fact — a mark inside a stored stdout admits a line to the parse only
    const anyMark = Array.isArray(marks) && marks.length ? marks.map(String) : null;
    const judge = (raw, out) => {
      if (!raw || (hostMark && !raw.includes(hostMark)) || (anyMark && !anyMark.some((m) => raw.includes(m)))) return;
      let j = null; try { j = JSON.parse(raw); } catch { return; }
      if (!j || typeof j !== 'object' || (hostId && j.hostId !== hostId) || (filter && !filter(j))) return;
      out.push(j);
    };
    const out = []; // newest first while collecting
    // B-48a4: the lines not on disk yet are the NEWEST — judged first; every record ONCE by its own id (its first field: a line
    // that landed but whose answer is not back, a rotation on the writer's thread between the reads of the two ring files)
    const judged = new Set(), idIn = require('./device-audit.js').idIn;
    const judgeFile = (raw, o) => { const id = raw ? idIn(raw, 'first') : null; if (id) { if (judged.has(id)) return; judged.add(id); } judge(raw, o); };
    const pend = this._jr ? this._jr.pending() : [];
    for (let i = pend.length - 1; i >= 0 && out.length < n; i--) judgeFile(pend[i].replace(/\n$/, ''), out);
    for (const name of [AUDIT_FILE, AUDIT_FILE + '.1']) {
      if (out.length >= n) break;
      const f = path.join(this.dataDir, name);
      let fd = null;
      try {
        const st = fs.statSync(f); fd = fs.openSync(f, 'r');
        let pos = st.size, carry = Buffer.alloc(0);
        while (pos > 0 && out.length < n) {
          const len = Math.min(AUDIT_READ_CHUNK, pos); pos -= len;
          const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, pos);
          const buf = carry.length ? Buffer.concat([b, carry]) : b;
          const firstNl = buf.indexOf(0x0a);
          if (firstNl < 0) { carry = buf; continue; }                 // no whole line yet: keep reading backwards
          const lines = buf.subarray(firstNl + 1).toString('utf8').split('\n');
          for (let i = lines.length - 1; i >= 0 && out.length < n; i--) judgeFile(lines[i], out);
          carry = buf.subarray(0, firstNl);                            // the head is a partial line (unless at the start)
        }
        if (pos === 0 && out.length < n && carry.length) judgeFile(carry.toString('utf8'), out);
      } catch { /* no such file: the next ring file, or nothing */ }
      finally { if (fd !== null) { try { fs.closeSync(fd); } catch { } } }
    }
    return out.reverse();
  }

  // ── the user's side ───────────────────────────────────────────────────────
  /** Every machine for the cookie route (GET /api/exits): its summary + last run (words are the client's). */
  list() {
    return this._hosts().map((h) => {
      const a = this.accessOf(this._raw(h.id) || h);
      return { id: h.id, name: h.name || h.id, transport: h.transport || 'ssh', online: this._online(h), active: this._live.has(h.id), localPort: this._live.get(h.id)?.localPort || null, summary: E.summaryOf(a), lastRun: a.lastRun || null };
    });
  }
  /** GET /api/hosts/:id/exit-access — drawn FRESH by the dialog (never the row's broadcast copy; mirror-193). */
  view(hostId, { roster = null } = {}) {
    this._refuseIfHeld();
    const h = this._raw(hostId);
    if (!h) throw namedError('not-found', 'no such machine');
    const listed = this._hosts().find((x) => x.id === hostId) || h;
    const a = this.accessOf(h);
    const access = E.exitView(a, { roster });   // the lists with the CURRENT names (GM.namesNow) — absent ones said
    const live = this._live.get(hostId);
    const sm = this.sessionsMap();
    const nameOf = (sid) => { const s = sm.get(sid); return s ? (s.name || s.webuiName || sid) : sid; };
    return {
      machine: { id: h.id, name: h.name || h.id, transport: h.transport || 'ssh', online: this._online(listed) },
      access, base: E.exitStamp(a),
      usedBy: {
        use: live ? [...live.users].map((sid) => {
          const jid = String(sid).startsWith('job:') ? String(sid).slice(4) : null;   // B-36d1: a job's pair, said with its conversation
          if (!jid) return sm.has(sid) ? { sessionId: sid, name: nameOf(sid) } : null;
          const c = live.creds && live.bySession ? live.creds.get(live.bySession.get(sid)) : null, owner = c ? c.sessionId : null;
          return owner && sm.has(owner) ? { sessionId: owner, name: nameOf(owner), job: jid, jobName: this.jobNameOf(jid) } : null;
        }).filter(Boolean) : [],
        run: [...this._asks.values()].filter((k) => k.hostId === hostId).map((k) => ({ askId: k.askId, sessionId: k.sessionId, name: k.name, cmd: k.cmd.slice(0, 120) })),
      },
      lastRun: this.namedRun(a.lastRun),
      audit: this.auditTail({ hostId, limit: 10 }),
      jobUses: this.jobUsesOf(hostId),   // B-36d1 (r5861 (6)): the jobs' uses since this hub started
      jobsBy: this.jobsBy(),
      // lane hub-act-ask: the third list as it applies NOW (stored, or the instance's default and why) + the cards that are up
      hub: this.hosts.hubActs ? { ...this.hosts.hubActs.policyFor(hostId), asks: this.hosts.hubActs.list().filter((k) => k.hostId === hostId) } : null,
    };
  }
  /**
   * PATCH /api/hosts/:id/exit-access — ONE whole-list write with the `base` it read (409 list_changed otherwise),
   * then the RE-JUDGE: a live `use` forward nobody live still holds closes; a waiting ask whose conversation lost
   * `run` is settled `ask_denied` (why `revoked`) and its For-you item resolved. → `{access, base, changed,
   * stopped, settled}` | throws a named error (the route maps the code).
   */
  async setAccess(hostId, body, { by = 'user', answeredBy = null } = {}) {   // `answeredBy`: whose sign-in it was, where the door knows it: for this machine's log (`by` is the word that the lists' own rules read)
    this._refuseIfHeld();
    const h = this._raw(hostId);
    if (!h) throw namedError('not-found', 'no such machine');
    const cur = this.accessOf(h);
    const v = E.patchVerdict(cur, body, { now: this.now(), by });
    if (!v.ok) throw namedError(v.code, v.error || v.code, v.code === 'list_changed' ? { added: v.added, removed: v.removed } : v.code === 'base_needed' ? { gives: v.gives } : { grant: v.grant });
    const store = this._grants();
    if (!store) throw namedError('not_written', 'the grants store is not available — nothing was changed');
    // what this machine lends RIGHT NOW (the report is the difference, whichever re-judge did the cutting: in server.js
    // the store's own write already calls rejudgeAll through hosts.onReachChange — verify-r3 A-r3a)
    const liveBefore = this._live.get(hostId);
    const heldBefore = liveBefore ? [...new Set([...liveBefore.users, ...(liveBefore.bySession ? liveBefore.bySession.keys() : [])])] : [];
    const asksBefore = [...this._asks.values()].filter((k) => k.hostId === hostId).map((k) => k.askId);
    // THE ONE WRITER (lane grants-unify): both lists in one write, then the record's own fields (ask, hub, stamp)
    const w = store.setMany(E.exitRows(v.access, hostId, v.removeExcept, v.removePlaces), by);
    if (!w.ok) throw namedError(w.code, w.error || w.code);
    this.hosts.setExitAccess(hostId, E.storedExit(v.access)); this._saysLists();
    try { this.hosts.hubActs?.onPolicyChanged?.(hostId); } catch { } // lane hub-act-ask: the cards of this machine re-judged by its list
    if (v.changed.hub) { try { this.hosts.payOwed?.(hostId); } catch { } }   // B-fb3d: an end refused there waits for this list; it is asked now (src/server/dial-holds.js)
    const now = this.access(hostId);
    this.audit({ hostId, machine: h.name || h.id, verb: 'access-changed', by: answeredBy || by, ok: true, changed: v.changed, summary: E.summaryOf(now) });
    this.log(`machine ${h.id}: who can use it changed by ${answeredBy || by} — network ${now.use.mode}${now.use.mode === 'only' ? ` (${now.use.who.length})` : ''}, commands ${now.run.mode}${now.run.mode === 'only' ? ` (${now.run.who.length})` : ''}${now.run.ask ? ' (ask)' : ''}`);
    // THE ONE RE-JUDGE (verify-r3 census) — never a second loop of its own
    await this.rejudgeAll('access-changed').done;
    const liveAfter = this._live.get(hostId);
    const stopped = { use: heldBefore.filter((sid) => !(liveAfter && (liveAfter.users.has(sid) || (liveAfter.bySession && liveAfter.bySession.has(sid))))) };
    const settled = asksBefore.filter((id) => !this._asks.has(id));
    try { this.bcastAll({ type: 'hosts-updated' }); } catch { }
    return { access: now, base: E.exitStamp(now), changed: v.changed, stopped, settled };
  }

  /**
   * A GRANT CAN BE LOST WITHOUT A WRITE ON THE MACHINE (verify-r2, the open connection): a Task Group grant goes when
   * the conversation is unbound, the group deleted or archived, its folders edited — no PATCH, so the two re-judges
   * that existed (setAccess above, and A3-r2's per-NEW-connection check) left an OPEN connection carrying bytes for as
   * long as the agent kept it (reproduced: 1.5 s after leaving the granting group, bytes still through; a PATCH cuts at
   * once). The Task Group store's change hook calls this (server.js): every live forward's holders and every waiting
   * ask are judged against the access NOW, exactly as a PATCH judges them — a holder that lost `use` loses its pair
   * and its open connections, a forward nobody holds stops, an ask that lost `run` is settled `revoked`. Cheap when
   * nothing is borrowed (the hook fires on every Task Group write). Never throws. → `{stopped, settled}`.
   *
   * THE ONE RE-JUDGE (verify-r3, the authority-change census): EVERY writer that can withdraw a conversation's reach
   * to a machine ends here — the machine's PATCH (setAccess), any hosts.json write (hosts.onReachChange: an import,
   * a removal, a reshape — A-r3a), every Task Group write (tasks onChange), a session's own facts moving (its
   * conversation key: a fork's adoption, a codex / ACP thread change; its cwd: the folder rule — server.js's
   * broadcastActiveSessions, the session list's one notify point), the conversation's END (`onSessionEnd` — the kill
   * and exit paths, BEFORE the session leaves the map: `goneSessions`), the machine's un-pairing (`onMachineUnpaired`
   * — before its record goes: `goneHosts`). scripts/test-exit-rejudge.mjs is the grep-derived census of those writers
   * and drives one runtime leg per event. A conversation gone ⇒ its asks settle `conversation-gone`; a grant gone ⇒
   * `revoked`. → `{stopped: [{hostId, sessionId}], settled: [askId], asks: [{askId, hostId, why}], hosts: [hostId]}`
   * with a non-enumerable `done` (the stops' device-side unserve).
   */
  rejudgeAll(why = 'task-groups', { goneSessions = [], goneHosts = [], goneJobs = [] } = {}) {
    const out = { stopped: [], settled: [], asks: [], hosts: [] };
    const stopping = [];
    const ended = [];   // …and the ones that bound ended (said once: the row, the agent's card)
    if (/^hosts-/.test(String(why))) { this.pruneLists(); if (why === 'hosts-hosts.json read') { if (this._begun) this.trailBegins().catch(() => { }); else this._lists = this._switches(); } else this._saysLists(why === 'hosts-import' ? { how: 'backup' } : {}); }   // lane grants-unify: a hosts.json write that dropped a machine drops its lists
    try {
      const sm = this.sessionsMap();
      const endedS = new Set((goneSessions || []).filter((x) => x != null && x !== '').map(String));
      const endedH = new Set((goneHosts || []).filter(Boolean).map(String));
      const liveSession = (sid) => (endedS.has(String(sid)) ? null : sm.get(sid) || null);
      const endedJ = new Set((goneJobs || []).filter((x) => x != null && x !== '').map(String));
      for (const [hostId, live] of [...this._live]) {
        const hostGone = endedH.has(hostId);
        const now = hostGone ? null : this.lent(hostId);
        for (const sid of new Set([...live.users, ...(live.bySession ? live.bySession.keys() : [])])) {
          // B-36d1: a JOB's holder (job:<id>) is judged by its OWNER's live session — and ends with its job
          const jobId = String(sid).startsWith('job:') ? String(sid).slice(4) : null;
          const cred = jobId && live.bySession && live.creds ? live.creds.get(live.bySession.get(sid)) : null;
          const owner = jobId ? (cred ? cred.sessionId : null) : sid;
          let s = hostGone || (jobId && (endedJ.has(jobId) || !this._jobLive(jobId))) || owner == null ? null : liveSession(owner);
          if (s && jobId && !this._ownerStill(jobId, s)) s = null;   // r5918 (2): the window no longer carries the job's owner — as the door refuses it
          // r8967 (2): kept on a membership still being read — but never past UNREAD_HOLD_MS after the re-judge that first found it so
          const ukey = `${hostId}\u0000${sid}`;
          let end = !s, unreadEnd = false;
          if (!end) {
            const t = this.now(), since = this._unreadSince.get(ukey), plan = this._unreadPlan.get(ukey);
            // r9081 (1): its last read before the bound is asked AGAIN now, past the reader's back-off (once a bound)
            const last = since != null && !!plan && !plan.lastAsked && t >= since + UNREAD_HOLD_MS - UNREAD_LAST_READ_MS;
            const asked = MF.asking(() => this.ctxFor(s, owner), { again: last });
            const c = asked.value, v = E.exitVerdict(now, 'use', c);
            if (last) plan.lastAsked = true;
            if (this._endsOn(v, c)) end = true;
            else if (!v.ok && c && c.unread && v.code === 'groups_unreadable') {
              if (since == null) { this._unreadSince.set(ukey, t); this._unreadPlan.set(ukey, { gap: UNREAD_BACKOFF_MS, nextAt: t + UNREAD_BACKOFF_MS, lastAsked: false }); }
              else if (t - since >= UNREAD_HOLD_MS && !asked.reading) { end = true; unreadEnd = true; }   // judged on the read's ANSWER, never while it is out
              else if (plan) while (plan.nextAt <= t) { plan.gap = Math.min(UNREAD_BACKOFF_MAX_MS, plan.gap * 2); plan.nextAt += plan.gap; }   // its OWN next step
            } else { this._unreadSince.delete(ukey); this._unreadPlan.delete(ukey); }
          }
          if (end) {
            this._unreadSince.delete(ukey); this._unreadPlan.delete(ukey); live.users.delete(sid); this._dropCred(live, sid);
            out.stopped.push({ hostId, sessionId: sid, ...(jobId ? { job: jobId } : {}), ...(unreadEnd ? { why: 'folder-unread' } : {}) });
            if (unreadEnd) ended.push({ hostId, owner, s, jobId });
          }
        }
        if (!live.users.size) { out.hosts.push(hostId); stopping.push(this.stop(hostId).catch(() => {})); }
      }
      for (const k of [...this._asks.values()]) {
        const s = liveSession(k.sessionId);
        const kwhy = !s ? 'conversation-gone' : (endedH.has(k.hostId) || (() => { const c = this.ctxFor(s, k.sessionId); return this._endsOn(E.exitVerdict(this.lent(k.hostId), 'run', c), c); })()) ? 'revoked' : null;
        if (kwhy) { this._settleAsk(k, 'denied', kwhy); out.settled.push(k.askId); out.asks.push({ askId: k.askId, hostId: k.hostId, why: kwhy }); }
      }
      const profiles = this._rejudgeProfiles(endedH); if (profiles.length) out.profiles = profiles;   // row B-1c15
      for (const e of ended) this._sayFolderUnread(e);
      for (const k of [...this._unreadSince.keys()]) { const [hid, holder] = k.split('\u0000'); const lv = this._live.get(hid); if (!lv || !lv.users.has(holder)) { this._unreadSince.delete(k); this._unreadPlan.delete(k); } }   // a holder gone by another road
      for (const hid of [...this._ended.keys()]) if (endedH.has(hid) || !this._raw(hid)) this._ended.delete(hid);   // r9081 (4): the row's note goes with an unpaired or removed machine
      if (out.stopped.length || out.settled.length || out.profiles) {
        this.log(`who can use a machine re-judged (${why}): ${out.stopped.length} network holder(s) dropped with their connections, ${out.settled.length} waiting ask(s) settled`);
        try { this.bcastAll({ type: 'hosts-updated' }); } catch { }
      }
    } catch (e) { this.log(`re-judge (${why}) failed: ${e.message}`); }
    finally { try { this._armUnreadRead(); } catch { } }   // r9081 (2): a throw anywhere above never leaves a kept holder with no bound
    try { this.onRejudged?.(why); } catch (e) { this.log(`re-judge (${why}): the browsers were not asked again (${(e && e.code) || 'an error'})`); }   // row B-1c15: whoever drives a browser that goes out by a machine is judged by its list too (src/server/browser-keeper.js)
    Object.defineProperty(out, 'done', { value: Promise.all(stopping), enumerable: false });
    return out;
  }

  /** 主开发 r8967 (2)(a) and r9081 (1): WHILE A HOLDER STANDS ON A MEMBERSHIP NOT READ, THE HUB READS AGAIN BY ITSELF — each holder
   *  on its OWN steps from the re-judge that first kept it (1 s, 2 s, 4 s … apart), its last read asked in the last UNREAD_LAST_READ_MS
   *  before its bound, then its bound (UNREAD_HOLD_MS after that first keep) — a re-judge asks the membership, so its reader reads.
   *  ONE timer, at the earliest holder's next step; a holder past its bound with its read out waits that read's landing (it re-judges;
   *  a fallback a step later, never a spin). None kept: the timer is let go. */
  _armUnreadRead() {
    if (this._unreadTimer != null) { try { this.timers.clear(this._unreadTimer); } catch { } this._unreadTimer = null; }
    if (!this._unreadSince.size) return;
    const t = this.now();
    let at = Infinity;
    for (const [k, since] of this._unreadSince) {
      const plan = this._unreadPlan.get(k) || { nextAt: Infinity, lastAsked: true };
      const bound = since + UNREAD_HOLD_MS, last = bound - UNREAD_LAST_READ_MS;
      const due = bound <= t ? t + UNREAD_LAST_READ_MS : Math.min(plan.nextAt < last ? plan.nextAt : Infinity, plan.lastAsked ? Infinity : last, bound);
      if (due < at) at = due;
    }
    const ms = Math.max(UNREAD_STEP_MIN_MS, at - t);
    const h = this.timers.set(() => { this._unreadTimer = null; this._unreadReads++; try { this.rejudgeAll('membership-unread'); } catch { } }, ms);
    try { if (h && typeof h.unref === 'function') h.unref(); } catch { }
    this._unreadTimer = h;
  }
  /** r8967 (2)(b)(d): a holder that bound withdrew is SAID once by its own reason — never the words of a person's revoke: the audit's
   *  line, the machine row's note (publicExit `ended`, the person's language), and the agent's one card. No For-you item: its next ask
   *  goes the ordinary road and says what it says. */
  _sayFolderUnread({ hostId, owner, s, jobId }) {
    const h = this._raw(hostId) || {}, machine = h.name || hostId, name = (s && (s.name || s.webuiName)) || owner || null;
    try { this.audit({ hostId, machine, sessionId: owner, sessionKey: this.keyOf(s, owner), name, grant: 'use', verb: 'withdrawn', why: 'folder-unread', ok: false, ...(jobId ? { job: jobId } : {}) }); } catch { }
    this._ended.set(String(hostId), { at: this.now(), sessionId: owner, name, why: 'folder-unread', ...(jobId ? { job: jobId } : {}) });
    if (this.emitCard && s) { try { this.emitCard(s, { fromName: `Machines · ${machine}`, kind: 'notification', text: folderUnreadCard(machine) }); } catch { } }
  }

  // ── the agent's side ──────────────────────────────────────────────────────
  /** The machines THIS conversation may use (either grant) — never another principal, never a name. */
  listFor(session, sessionId) {
    this._refuseIfHeld();
    const ctx = this.ctxFor(session, sessionId);
    const out = [];
    for (const h of this._hosts()) {
      const v = E.agentView(this.lentOf(this._raw(h.id) || h), ctx);
      const acc = this.lentOf(this._raw(h.id) || h);
      if (!v.use.you && !v.run.you) { const why = this._undecided(acc, ctx); if (why && !out.unread) Object.defineProperty(out, 'unread', { value: why, enumerable: false }); continue; }   // row B-96a4: a machine left out for want of a read is said beside the list (no name)
      const through = [E.exitVerdict(acc, 'use', ctx), E.exitVerdict(acc, 'run', ctx)].map((x) => (x && x.ok ? E.lineageOfVerdict(x, this.groupNameOf) : '')).find(Boolean) || null;   // the chain's cure (B): «through its parent Task Group X» — an ADMIT's words only (its read)
      out.push({ id: h.id, name: h.name || h.id, transport: h.transport || 'ssh', online: this._online(h), active: this._live.has(h.id), localPort: this._live.get(h.id)?.localPort || null, grants: { use: v.use.you, run: v.run.you, runAsk: v.run.ask }, ...(through ? { through } : {}) });
    }
    return out;
  }
  /** row B-96a4: why a machine could not be judged for this caller yet (its Task Groups, or one of them, not read) — '' = it was judged */
  _undecided(access, ctx, grants = ['use', 'run']) { const v = grants.map((g) => E.exitVerdict(access, g, ctx)).find((x) => x.code === 'groups_unreadable'); return v ? E.lineageOfVerdict(v, this.groupNameOf) || E.GROUPS_UNREAD_WORDS : ''; }
  /** Resolve + judge. A named ref resolves over EVERY machine (so a refusal names the grant it lacks, never
   *  "no such machine"); a bare ref over the machines open to this caller for `grant`. */
  _judge(session, sessionId, ref, grant) {
    if (this.hosts && typeof this.hosts.held === 'function' && this.hosts.held()) return { refusal: { code: 'hosts-unread', error: this.hosts.unreadWords() } };
    const ctx = this.ctxFor(session, sessionId);
    const all = this._hosts();
    const pool = (ref == null || ref === '') ? all.filter((h) => E.exitVerdict(this.lentOf(this._raw(h.id) || h), grant, ctx).ok) : all;
    const m = E.resolveMachine(ref, pool);
    // row B-96a4: «none is open to you» is no «no» while a machine could not be judged (no machine is named: which one it is, is not the caller's yet)
    const waits = !m.ok && m.code === 'no_exits' ? all.map((h) => this._undecided(this.lentOf(this._raw(h.id) || h), ctx, [grant])).find(Boolean) : '';
    if (!m.ok) return { refusal: waits ? { code: 'groups_unreadable', lineage: waits } : { code: m.code, error: m.error } };
    const h = m.host;
    const access = this.lentOf(this._raw(h.id) || h);
    const verdict = E.exitVerdict(access, grant, ctx);
    const other = grant === 'use' ? 'run' : 'use';
    const has = { [other]: !!E.exitVerdict(access, other, ctx).ok };
    return { h, access, verdict, ctx, has };
  }
  _refused(session, sessionId, { code, grant, h = null, has = {}, cmd = '', error = '', where = '', same = false, verb = null, line = null, lineage = '', as = null }) {
    const machine = h ? (h.name || h.id) : '';
    const sentence = E.refusalText(code, { machine, grant, has, cmd, error, where, same, lineage, ...(as ? { job: true, owner: (session && session.name) || '' } : {}) });   // B-36d1: a job's words name its conversation
    // lane exit-transfer: a pull / push refusal is a row of the machine's list too (`verb` + its paths in `line`)
    this.audit({ hostId: h ? h.id : null, machine, sessionId, ...this._jobMark(as), sessionKey: this.keyOf(session, sessionId), name: session && session.name || null, grant, verb: verb || grant, ...(cmd ? { cmd } : {}), ...(line || {}), ok: false, refusal: code });
    return namedError(code, sentence, { grant, has });
  }
  /** vibespace-exit use / url: ensure the SOCKS forward to the machine → its local proxy URL. */
  async use(session, sessionId, ref, as = null) {
    const j = this._judge(session, sessionId, ref, 'use');
    if (j.refusal) throw this._refused(session, sessionId, { as, code: j.refusal.code, grant: 'use', error: j.refusal.error, lineage: j.refusal.lineage });
    if (!j.verdict.ok) throw this._refused(session, sessionId, { as, code: j.verdict.code, grant: 'use', h: j.h, has: j.has, lineage: E.lineageOfVerdict(j.verdict, this.groupNameOf) });   // the chain's cure (B)
    const h = j.h;
    if (this._ended) this._ended.delete(String(h.id));   // r8967 (2)(d): the row's note of a bound's withdrawal ends at the machine's next use
    // verify-r4 F2 — WHOSE FACT IS THE URL: `use` hands back socks5h://…@127.0.0.1:<port>, a port on THIS machine's
    // loopback. A conversation running on another machine (session.host — ws-create stamps it on every ssh / dial
    // spawn) reads 127.0.0.1 as ITS OWN loopback: nothing listens there, or an unrelated service receives the SOCKS
    // greeting and the conversation's credentials (reproduced with the real manager: a conversation on "gpu-box" got
    // the hub's socks5h://…@127.0.0.1:33569). Refused by name, before a forward is opened; `run` works from anywhere.
    if (session && session.host) {
      const where = (() => { try { const r = this._raw(session.host); return r ? (r.name || r.id) : String(session.host); } catch { return String(session.host); } })();
      throw this._refused(session, sessionId, { as, code: 'remote_session', grant: 'use', h, has: j.has, where, same: session.host === h.id });
    }
    if (h.transport === 'dial' && !h.online) throw this._refused(session, sessionId, { as, code: 'offline', grant: 'use', h });
    const r = await this._forward(h, { by: this._byOf(session, sessionId, as) });
    // 主开发 r5918 (3), J1's «again after each await»: the verdict is asked AGAIN once the forward answered, before a holder is added or
    // a pair minted — for a conversation and a job alike. A revoke (or the caller's end) that landed inside the await is a refusal and
    // no pair; a forward that nobody holds then closes (the re-judge's own rule)
    const accU = this.lent(h.id), againU = E.exitVerdict(accU, 'use', this._ctxAgain(session, sessionId, j.ctx, accU.use));
    const goneU = !this._stillLive(session, sessionId, as);
    if (!againU.ok || goneU) {
      const lv = this._live.get(h.id);
      if (lv && !lv.users.size && !(lv.bySession && lv.bySession.size)) this.stop(h.id).catch(() => {});
      throw this._refused(session, sessionId, { as, code: goneU ? 'conversation_gone' : againU.code, grant: 'use', h, has: j.has, lineage: goneU ? '' : E.lineageOfVerdict(againU, this.groupNameOf) });
    }
    const live = this._live.get(h.id);
    if (live && sessionId) live.users.add(this._holderOf(sessionId, as));
    // THE FORWARD IS A LOOPBACK PORT EVERY LOCAL PROCESS CAN REACH (verify-r1 A3): the list gated only who may OPEN
    // it. Each conversation gets its OWN SOCKS5 username/password (the same pair on every `use` while it holds the
    // grant); the local listener demands them before a byte reaches the machine, a revoke drops them (and the
    // connections they opened) at once. The url carries them: socks5h://<user>:<pass>@127.0.0.1:<port>.
    const cred = this._credFor(live, this._holderOf(sessionId, as), sessionId, as);
    const url = `socks5h://${cred.user}:${cred.pass}@127.0.0.1:${r.localPort}`;
    this.audit({ hostId: h.id, machine: h.name || h.id, sessionId, ...this._jobMark(as), sessionKey: this.keyOf(session, sessionId), name: session && session.name || null, grant: 'use', verb: 'use', ok: true, via: j.verdict.via, localPort: r.localPort });
    this.log(`machine ${h.id}: network lent to conversation ${sessionId} (socks5h://127.0.0.1:${r.localPort}, its own credentials)`);
    return { ...r, url };
  }
  /** The conversation's credentials on a machine's forward — minted once per (machine, conversation), dropped with the grant. */
  _credFor(live, sessionId, owner = sessionId, as = null) {   // B-36d1: `sessionId` = the HOLDER key (a job's is job:<id>), `owner` = whose session judges
    if (!live.creds) live.creds = new Map(); // user → { pass, sessionId }
    if (!live.bySession) live.bySession = new Map(); // sessionId → user
    const had = live.bySession.get(sessionId);
    if (had && live.creds.has(had)) return { user: had, pass: live.creds.get(had).pass };
    const user = 's' + crypto.randomBytes(6).toString('hex'), pass = crypto.randomBytes(18).toString('hex');
    live.creds.set(user, { pass, sessionId: owner, holder: sessionId, ...this._jobMark(as) }); live.bySession.set(sessionId, user);
    return { user, pass };
  }
  /** A conversation lost `use`: its credentials go and every connection it opened is cut. */
  _dropCred(live, sessionId) {
    const user = live.bySession?.get(sessionId);
    if (user) { live.creds.delete(user); live.bySession.delete(sessionId); }
    for (const sock of live.sockets) if (sock._exitUser && sock._exitUser === user) { try { sock.destroy(); } catch { } }
  }
  /**
   * A CONNECTION IS JUDGED LIKE A CALL (verify-r2 A3-r2). r1's port checked only that the pair existed — and a pair
   * lived until the forward stopped, so a conversation that lost `use` through a Task Group change (unbound, the
   * group deleted — no PATCH on the machine, the only place r1 re-judged) or that had DIED kept every connection it
   * could open (reproduced: `auth:0` + bytes through after both). Now: the pair (constant-time), then the
   * conversation it was minted for must be LIVE and GRANTED `use` on this machine right now; otherwise the pair is
   * dropped with its connections and the client hears `01 01`.
   */
  _credOk(hostId, user, pass) {
    const live = this._live.get(hostId);
    const c = live && live.creds && live.creds.get(user);
    if (!c || !safeEq(c.pass, pass)) return false;
    const s = this.sessionsMap().get(c.sessionId), holder = c.holder || c.sessionId, jobGone = !!c.job && (!this._jobLive(c.job) || (!!s && !this._ownerStill(c.job, s)));
    if (!s || jobGone || (() => { const x = this.ctxFor(s, c.sessionId); return this._endsOn(E.exitVerdict(this.lent(hostId), 'use', x), x); })()) {   // B-36d1: a job's pair also needs the job running
      this.log(`exit ${hostId}: a connection with ${!s ? 'a dead conversation\'s' : jobGone ? 'an ended job\'s' : 'a revoked conversation\'s'} credentials refused — its pair dropped`);
      this._dropCred(live, holder); live.users.delete(holder);
      return false;
    }
    return true;
  }
  /** THE CONVERSATION IS GONE (the kill path, the exit path — verify-r2): its pairs go with their connections, a
   *  forward nobody holds any more stops. Never throws. */
  onSessionEnd(session, sessionId) {
    if (!sessionId) return;
    // verify-r2 ask-a: an ask waiting for a conversation that is gone waits for nobody — an Allow after its death
    // used to RUN the command on the machine (the captured session object still answered every key). verify-r3: THE
    // ONE re-judge, told the conversation is gone (the kill path calls this BEFORE the session leaves the map)
    return this.rejudgeAll('session-ended', { goneSessions: [sessionId] });
  }
  /** Is the conversation an ask / a run was started for still the LIVE one (verify-r2 ask-a)? The same object under
   *  the same id — a killed conversation leaves the map, and its id is never reused. */
  _stillLive(session, sessionId, as = null) { const s = this.sessionsMap().get(sessionId); return !!s && (!session || s === session) && (!as || !as.job || (this._jobLive(as.job.id) && this._ownerStill(as.job.id, s))); }   // B-36d1: a job's call also needs the job running
  async _forward(h, { by } = {}) {
    const existing = this._live.get(h.id);
    if (existing && existing.server.listening) return { machine: h.name || h.id, hostId: h.id, localPort: existing.localPort, url: `socks5h://127.0.0.1:${existing.localPort}` };
    const live = { ...await this._listen(h, { by, check: (u, p) => this._credOk(h.id, u, p) }), users: new Set(), creds: new Map(), bySession: new Map() };
    this._live.set(h.id, live);
    this.log(`exit ${h.id}: socks5h://127.0.0.1:${live.localPort} → device SOCKS ${live.door.port} (per-conversation credentials)`);
    return { machine: h.name || h.id, hostId: h.id, localPort: live.localPort, url: `socks5h://127.0.0.1:${live.localPort}` };
  }
  /** THE HUB'S END OF A MACHINE'S NETWORK: a listener on this loopback whose clients give a pair first (`check(user, pass)` says whose it is), and behind it the door the machine opened for it. `reach`: how far that door goes
   *  (src/agentd/socks-door.js), none: as far as the machine. THE DOOR GOES WITH THE LINK IT WAS OPENED ON: an agent closes what a link had as that link ends, so a machine that slept and came back has none of them, and
   *  its number may be anybody's by then. So each connection asks which link this is, and where it is another one the door is opened again (one ask for all who wait) → { server, sockets, localPort, door: { port, link } } */
  async _listen(h, { by, reach = null, check } = {}) {
    const door = { port: 0, link: null, opening: null }, linkOf = async (d) => (typeof d.connect === 'function' ? d.connect() : null);
    const opens = () => door.opening || (door.opening = (async () => {
      const dm = await this.hosts.deviceBounded(h.id, 8000, { by, consent: true }); // throws if offline · judged by the machine's own two lists, so its connect is too (row B-0577)
      const link = await linkOf(dm), { port } = await dm.serveSocks({ by, consent: true, ...(reach === null ? {} : { reach }) }).catch((e) => { throw e && e.code === 'op-not-allowed' ? Object.assign(e, { code: 'op_not_allowed' }) : e; }); // lane device-act-audit: the conversation whose `use` opened it; lane hub-act-ask: `use` judged it — never asked twice; lane device-allow-flags: `socks` off is a 403 by name
      door.port = port; door.link = link;
    })().finally(() => { door.opening = null; }));
    await opens();
    const sockets = new Set();
    const server = net.createServer({ allowHalfOpen: true }, async (sock) => {
      sockets.add(sock);
      sock.on('close', () => sockets.delete(sock));
      sock.on('error', () => { try { sock.destroy(); } catch {} });
      // SOCKS5 username/password FIRST (RFC 1929) — the credentials `use` minted for THIS conversation; anything
      // else (no auth offered, an unknown user, a wrong password) is refused before the machine is touched
      let user;
      try { user = await socksAuth(sock, check); }
      catch { try { sock.destroy(); } catch {} return; }
      sock._exitUser = user;
      let ch;
      try {
        // resolve the device PER CONNECTION (a dial re-dial stop()s the old DeviceManager — port-forward's lesson)
        const d = await this.hosts.deviceBounded(h.id, 8000, { by, consent: true });
        if (await linkOf(d) !== door.link) await opens();
        ch = await d.tcpForward(door.port); this._reached(h.id, true);
      } catch { this._reached(h.id, false); try { sock.destroy(); } catch {} return; }
      if (sock.destroyed) { try { ch.close(); } catch {} return; }
      // greet the device's SOCKS (no-auth on its own loopback) on the client's behalf, then pipe
      let greeted = false, pend = [];
      let waits = 0, gone = false;   // the bytes of `pend`; the channel has ended, greeted or not: what the client still sends is read and dropped, so its own end is seen
      const down = SLOW.toSocket(ch, sock), up = SLOW.fromSocket(ch, sock);   // no end by time: a paused download through an exit is ordinary
      ch.onData = (b) => {
        if (!greeted) { greeted = true; let on = true; for (const q of pend) on = up(q) && on; pend = []; if (on) sock.resume(); return; } // its `05 00`
        return down(b);
      };
      ch.onClose = () => { gone = true; pend = []; try { sock.end(); } catch {} sock.resume(); };
      sock.on('data', (b) => { if (gone) return; if (greeted) { up(b); return; } pend.push(b); waits += b.length; if (waits >= 65536) sock.pause(); });   // (a device that does not greet: no more than this waits for it)
      sock.on('close', () => { try { ch.close(); } catch {} });
      sock.resume();
      try { ch.write(Buffer.from([0x05, 0x01, 0x00])); } catch {}
    });
    const localPort = await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => resolve(server.address().port));
    });
    return { server, sockets, localPort, door };
  }

  /**
   * vibespace-exit run: judge → (ask and WAIT, then judge AGAIN) → run ON the machine (≤ 30 s) → record: the
   * machine row's lastRun, an audit line, a card in the calling chat. → `{machine, code, stdout, stderr, ms,
   * timedOut, asked}` | throws a named error whose message is the agent-facing sentence.
   */
  async run(session, sessionId, ref, cmd, { signal = null, as = null } = {}) {
    // B-f169: `{ argv }` = the words after `--` (two or more), handed word for word — quoted ONCE here for the far POSIX shell
    // (src/exit-shell.js argvLine); everything below (the belt, the ask, the card, the audit) reads that one line
    let fromArgv = null;
    if (cmd && typeof cmd === 'object' && !Array.isArray(cmd)) {
      const v = XS.argvLine(cmd.argv);
      if (!v.ok) throw namedError('bad_command', E.refusalText('bad_command'));
      fromArgv = { ...v, words: cmd.argv.slice() }; cmd = v.line;
    }
    if (typeof cmd !== 'string' || !cmd.trim() || E.cmdBytes(cmd) > E.CMD_MAX) throw namedError('bad_command', E.refusalText('bad_command'));
    // verify-r5 X2: a command whose DISPLAY order differs from what runs (bidi controls) is never asked about, run or shown
    const hidden = E.hiddenOrderOf(cmd);
    if (hidden.length) throw namedError('bad_command', E.refusalText('bad_command', { hidden }), { hidden });
    // lane machine-card-fold: a PowerShell -EncodedCommand is SHOWN as its decoded script (the card, the Commands list, the
    // ask) — so the SCRIPT passes the same belt as a plain command, and a line whose script cannot be shown never runs unread
    const encoded = E.encodedCommandOf(cmd);
    if (encoded && !encoded.ok) throw namedError('bad_command', E.refusalText('bad_command', { encoded }), { encoded: encoded.code });
    if (encoded && encoded.hidden.length) throw namedError('bad_command', E.refusalText('bad_command', { hidden: encoded.hidden, encoded }), { hidden: encoded.hidden, encoded: 'hidden' });
    const j = this._judge(session, sessionId, ref, 'run');
    if (j.refusal) throw this._refused(session, sessionId, { as, code: j.refusal.code, grant: 'run', cmd, error: j.refusal.error, lineage: j.refusal.lineage });
    const h = j.h, machine = h.name || h.id;
    const card = as ? () => false : (rec) => this._card(session, machine, rec);   // B-36d1: a job's run lands in no chat — the Commands list shows it
    if (!j.verdict.ok) {
      if (j.verdict.code === 'not_granted') card({ outcome: 'not_granted', cmd });
      throw this._refused(session, sessionId, { as, code: j.verdict.code, grant: 'run', h, has: j.has, cmd, lineage: E.lineageOfVerdict(j.verdict, this.groupNameOf) });   // the chain's cure (B)
    }
    if (h.transport === 'dial' && !h.online) { card({ outcome: 'offline', cmd }); throw this._refused(session, sessionId, { as, code: 'offline', grant: 'run', h, cmd }); }
    // B-f169: cmd.exe reads no POSIX quoting — words that needed it are refused BY NAME before anyone is asked (a machine known
    // to be Windows), or below once its agent says so; nothing that differs from the words written ever runs
    const argvWin = (why) => namedError('bad_command', `${machine} runs commands with cmd.exe, ${why} — nothing ran. Write the command as ONE line after \`--\`, in cmd.exe's own quoting.`, { argv: 'cmd-exe' });
    if (fromArgv && h.deviceRuntime && h.deviceRuntime.platform === 'win32') { // a machine KNOWN to be Windows: cmd.exe's line is the one asked and run
      const wl = XS.winArgvLine(fromArgv.words);
      if (!wl.ok) { this._refused(session, sessionId, { as, code: 'bad_command', grant: 'run', h, cmd }); throw argvWin('which cannot take these words as they are (a double quote, one of & | < > ^ ( ) % !, an empty word or a trailing backslash)'); }
      cmd = wl.line; fromArgv = { ...fromArgv, win: true };
    }
    // B-36d1 (r5861 (4)): «ask me each time» REFUSES A JOB BY NAME — a job cannot wait for a person; the words say where the
    // user opens commands without the ask
    if (j.access.run.ask && as) throw this._refused(session, sessionId, { as, code: 'ask_needs_person', grant: 'run', h, cmd });
    let asked = false;
    if (j.access.run.ask) {
      asked = true;
      const answer = await this._ask(session, sessionId, h, cmd, { signal }); // resolves 'allowed' | 'denied' | 'expired' | 'revoked' | 'gone' | refusal
      if (answer && answer.refusal) { if (answer.refusal === 'ask_unfiled') card({ outcome: 'unfiled', cmd }); throw this._refused(session, sessionId, { as, code: answer.refusal, grant: 'run', h, cmd, error: answer.error || '' }); }
      if (answer === 'gone') throw this._refused(session, sessionId, { as, code: 'conversation_gone', grant: 'run', h, cmd }); // nobody is waiting: no card, no run
      if (answer === 'denied') { card({ outcome: 'denied', cmd }); throw this._refused(session, sessionId, { as, code: 'ask_denied', grant: 'run', h, cmd }); }
      if (answer === 'changed') { card({ outcome: 'changed', cmd }); throw this._refused(session, sessionId, { as, code: 'ask_changed', grant: 'run', h, cmd }); } // verify-r6 W1
      if (answer === 'expired') { card({ outcome: 'expired', cmd }); throw this._refused(session, sessionId, { as, code: 'ask_expired', grant: 'run', h, cmd }); }
      if (answer === 'revoked') { card({ outcome: 'not_granted', cmd }); throw this._refused(session, sessionId, { as, code: 'not_granted', grant: 'run', h, has: j.has, cmd }); }
    }
    // stillGranted: the verdict AGAIN after the await (a revoke during the wait refuses and the answer is not spent)
    // — and the CALLER again (verify-r2 ask-a): a conversation that died while its ask waited is nobody to run for
    if (!this._stillLive(session, sessionId, as)) throw this._refused(session, sessionId, { as, code: 'conversation_gone', grant: 'run', h, cmd });
    // B-48a4 U3 + (B): the lists are read fresh at every verdict; the Task Group membership is asked again only when they name a
    // group (the one way it can decide a verdict — _ctxAgain), else the judge's walk stands and the session's own facts are re-read
    const accNow = this.lent(h.id);
    const ctxNow = this._ctxAgain(session, sessionId, j.ctx, accNow.run);
    const again = E.exitVerdict(accNow, 'run', ctxNow);
    if (!again.ok) { if (again.code !== 'groups_unreadable') card({ outcome: 'not_granted', cmd }); throw this._refused(session, sessionId, { as, code: again.code, grant: 'run', h, has: j.has, cmd, lineage: E.lineageOfVerdict(again, this.groupNameOf) }); }
    const t0 = this.now();
    let r, interpreter = XS.POSIX_SHELL, platform = null, outdated = null;
    try {
      const dm = await this.hosts.deviceBounded(h.id, 8000, { consent: true });
      // lane-exit-run-output E1: THE SHELL IS THE DEVICE'S FACT. A daemon that advertises `run-shell` is handed the LINE
      // and picks its own interpreter (cmd.exe on Windows, sh elsewhere — PURE src/exit-shell.js, run where it lives);
      // an older daemon is never asked an op it lacks (the three-touch rule): it gets the `sh -lc` form it always ran,
      // and the reply + the audit say which. The owner's four commands on a Windows box were `sh -lc` chosen HERE.
      const info = this._daemonInfo(dm);
      const caps = Array.isArray(info.capabilities) ? info.capabilities : [];
      platform = typeof info.platform === 'string' ? info.platform.replace(/[^a-z0-9]/gi, '').slice(0, 16) || null : null; // verify r1 F5a: a daemon's word, bounded to a platform name's shape
      const useShell = caps.includes(XS.RUN_SHELL_CAP);
      const opts = { timeoutMs: E.EXIT_RUN_TIMEOUT_MS, waitMs: E.EXIT_RUN_TIMEOUT_MS + 10000, by: this._byOf(session, sessionId, as), consent: true }; // lane hub-act-ask: `run` (and its own ask) judged it — the Hub automation list never asks twice
      // lane device-upgrade-stuck: a Windows agent WITHOUT run-shell can run no line (no `sh` there) — the hub KNOWS it from
      // the hello and refuses by name below; pre-fix it sent `sh -lc` anyway and the card read "exit 1 · 0.0 s · no output"
      if (!XS.canRunLine(platform, caps)) outdated = { agentVersion: E.agentVersionOf(info.daemonVersion) };
      else {
        // B-f169: the agent says cmd.exe while the line was composed for sh — only the SAME line may run (the one asked about)
        if (fromArgv && !fromArgv.win && platform === 'win32') { const wl = XS.winArgvLine(fromArgv.words); if (!wl.ok || wl.line !== cmd) throw argvWin(wl.ok ? 'whose quoting differs from the line composed for this run (its record now says Windows: run it again)' : 'which cannot take these words as they are (a double quote, one of & | < > ^ ( ) % !, an empty word or a trailing backslash)'); }
        r = useShell ? await dm.runShell(cmd, { ...opts, by: opts.by }) : await dm.runCmd(XS.POSIX_SHELL, ['-lc', cmd], { ...opts, by: opts.by });
        // verify r1 F5a: the reply's `interpreter` is read through the CLOSED set — a daemon's raw string (`<system-reminder`,
        // an RLO) reached the agent's sentence, the card, the audit and the history as itself; off the set ⇒ what the hub asked for
        interpreter = XS.knownInterpreter(r && r.interpreter) || (useShell ? XS.interpreterOf(platform) : XS.POSIX_SHELL);
      }
    } catch (e) {
      if (e && e.argv === 'cmd-exe') { // B-f169: refused by name before anything was sent — never «the link failed»; and WRITTEN DOWN (allowed, then refused)
        const by0 = { key: this.keyOf(session, sessionId), name: (session && session.name) || '', ...this._jobMark(as) }, ms0 = this.now() - t0;
        try { this.hosts.setLastRun?.(h.id, E.runRecord({ cmd, code: null, ms: ms0, by: by0, at: t0, outcome: 'quoting' })); } catch (e2) { this.log(`last run not recorded: ${e2.message}`); }
        this.audit({ hostId: h.id, machine, sessionId, ...this._jobMark(as), sessionKey: by0.key, name: session && session.name || null, grant: 'run', verb: 'run', cmd, code: null, ms: ms0, ok: false, refusal: 'bad_command', argv: 'cmd-exe', ...(asked ? { asked: true } : {}), ...(platform ? { platform } : {}) });
        card({ outcome: 'quoting', cmd });
        this._rowRecorded(h.id); // B-a31a: the refused run is recorded — its row's new fact, never a whole-list refetch
        throw e;
      }
      // lane device-allow-flags: the machine's OWN allow list leaves `run` off — refused before it was sent (never "the link
      // failed while it ran"); the sentence is the device's: the flag + the re-run
      if (e && e.code === 'op-not-allowed') { card({ outcome: 'not_granted', cmd }); throw this._refused(session, sessionId, { as, code: 'op_not_allowed', grant: 'run', h, cmd, error: e.message }); }
      const offline = /offline|not dialed in|unreachable|timed out connecting|ECONNREFUSED/i.test(String(e && e.message));
      const outcome = offline ? 'offline' : 'run_failed';
      card({ outcome, cmd });
      this.hosts.setLastRun?.(h.id, E.runRecord({ cmd, code: null, ms: this.now() - t0, by: { key: this.keyOf(session, sessionId), name: session && session.name || '', ...this._jobMark(as) }, at: t0, outcome }));
      this._rowRecorded(h.id); // B-a31a: the row's new fact (it was never sent: the row stayed stale)
      throw this._refused(session, sessionId, { as, code: offline ? 'offline' : 'run_failed', grant: 'run', h, cmd, error: e && e.message });
    }
    const ms = this.now() - t0;
    if (outdated) {
      const { agentVersion } = outdated, by0 = { key: this.keyOf(session, sessionId), name: (session && session.name) || '', ...this._jobMark(as) };
      try { this.hosts.setLastRun?.(h.id, E.runRecord({ cmd, code: null, ms, by: by0, at: t0, outcome: 'agent_outdated', agentVersion })); } catch (e) { this.log(`last run not recorded: ${e.message}`); }
      this.audit({ hostId: h.id, machine, sessionId, ...this._jobMark(as), sessionKey: by0.key, name: session && session.name || null, grant: 'run', verb: 'run', cmd, code: null, ms, ok: false, refusal: 'device_agent_outdated', ...(platform ? { platform } : {}), ...(agentVersion ? { agentVersion } : {}), via: again.via, asked });
      this.log(`machine ${h.id}: did not run "${cmd.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 80)}" for conversation ${sessionId} — agent ${agentVersion || '?'} on ${platform} has no run-shell (needs ${XS.RUN_SHELL_SINCE}+)`);
      card({ outcome: 'agent_outdated', cmd, agentVersion });
      this._rowRecorded(h.id); // B-a31a: the row's new fact, never a whole-list refetch
      throw namedError('device_agent_outdated', E.refusalText('device_agent_outdated', { machine, cmd, agentVersion }), { grant: 'run', platform, agentVersion, needVersion: XS.RUN_SHELL_SINCE });
    }
    // a revoke DURING the daemon's run cannot stop the command (no cancel op; ≤ 30 s) — it is recorded as such
    const accAfter = this.lent(h.id);
    const ctxAfter = this._ctxAgain(session, sessionId, ctxNow, accAfter.run);   // B-48a4 (B): a group removal during the run is recorded, whatever moved it
    // B-55dc ⋈ B-48a4: the context B-48a4 asks again, judged by B-55dc's law — a refusal only because that membership is still
    // being READ is no revocation (the holder is re-judged at the store's signal)
    const revokedDuringRun = this._endsOn(E.exitVerdict(accAfter, 'run', ctxAfter), ctxAfter);
    const by = { key: this.keyOf(session, sessionId), name: (session && session.name) || '', ...this._jobMark(as) };
    // lane-exit-run-output E2: the child NEVER STARTED (`cmd-result.spawnError`, the daemon's judge) — distinct from a
    // non-zero exit: the row, the audit line, the card and the agent all say WHY (pre-fix: "exit 1 · 0.0 s", a guess)
    const sf = E.spawnErrorOf(r.spawnError);
    if (sf) {
      const rec = E.runRecord({ cmd, code: null, ms, by, at: t0, outcome: 'spawn_failed', spawnError: sf, interpreter });
      try { this.hosts.setLastRun?.(h.id, rec); } catch (e) { this.log(`last run not recorded: ${e.message}`); }
      this.audit({ hostId: h.id, machine, sessionId, ...this._jobMark(as), sessionKey: by.key, name: session && session.name || null, grant: 'run', verb: 'run', cmd, code: null, ms, ok: false, refusal: 'spawn_failed', spawnError: sf, interpreter, ...(platform ? { platform } : {}), via: again.via, asked });
      this.log(`machine ${h.id}: could not start "${cmd.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 80)}" for conversation ${sessionId} — ${XS.spawnFailureText(sf, { interpreter })} (${sf.code}, ${ms} ms)`);
      card({ outcome: 'spawn_failed', cmd, spawnError: sf, interpreter, ms, exitRun: E.cardOutput({ cmd, code: null, ms, spawnError: sf, interpreter }) });
      this._rowRecorded(h.id); // B-a31a: the row's new fact, never a whole-list refetch
      throw namedError('spawn_failed', E.refusalText('spawn_failed', { machine, cmd, spawnError: sf, interpreter, platform }), { grant: 'run', spawnError: sf, interpreter, platform, exitCode: XS.spawnExitCode(sf) });
    }
    const timedOut = r.timedOut === undefined ? null : !!r.timedOut;
    // verify-r1 A5: the code is a NUMBER here whatever an older daemon sent (node's maxBuffer overflow named a string);
    // an output the daemon cut (1 MiB / 64 KiB / its 2 MiB maxBuffer) is said — `truncated` rides the reply, the audit
    // and the CLI's line (an old daemon omits it ⇒ null: unknown, never "whole")
    const code = Number.isInteger(r.code) ? r.code : (r.code == null ? 0 : 1);
    const truncated = r.truncated === undefined ? null : !!r.truncated;
    // lane-exit-run-output E3: OUTPUT WHERE THE USER LOOKS — the first 4 KiB of each stream (URL secrets cut, THE belt:
    // text a machine wrote, toward the user and, through `vibespace-exit runs`, toward agents) on the audit line, the
    // card and the history row; a cut is said. The whole streams still ride the API back to the agent as before.
    const heads = E.outputHeads({ stdout: r.stdout, stderr: r.stderr });
    const anyCut = heads.cut.stdout || heads.cut.stderr;
    // lane win-run-hide-console: the device's decoding (`utf-8-fallback` = its console's code page was not read) and its
    // spawn → exit time ride the audit line, the card and the reply — read through the closed set / the bound, never raw
    const encoding = XS.knownEncoding(r.encoding), spawnMs = E.spawnMsOf(r.spawnMs);
    const rec = E.runRecord({ cmd, code, ms, by, at: t0, outcome: 'ran', timedOut: !!timedOut, revokedDuringRun, interpreter });
    try { this.hosts.setLastRun?.(h.id, rec); } catch (e) { this.log(`last run not recorded: ${e.message}`); }
    this.audit({ hostId: h.id, machine, sessionId, ...this._jobMark(as), sessionKey: by.key, name: session && session.name || null, grant: 'run', verb: 'run', cmd, code, ms, ok: true, via: again.via, asked, interpreter, ...(platform ? { platform } : {}), ...(timedOut ? { timedOut: true } : {}), ...(truncated ? { truncated: true } : {}), ...(revokedDuringRun ? { 'revoked-during-run': true } : {}), ...(encoding ? { encoding } : {}), ...(spawnMs != null ? { spawnMs } : {}), stdout: heads.stdout, stderr: heads.stderr, ...(anyCut ? { cut: heads.cut } : {}) });
    this.log(`machine ${h.id}: ran "${cmd.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 80)}" for conversation ${sessionId} — ${timedOut ? 'timed out' : 'exit ' + code}, ${ms} ms (${interpreter})`);
    card({ outcome: 'ran', cmd, code, ms, timedOut: !!timedOut, revokedDuringRun, exitRun: E.cardOutput({ cmd, code, ms, timedOut: !!timedOut, truncated: !!truncated, interpreter, heads, encoding }) });
    this._rowRecorded(h.id); // B-a31a: the row's new fact, never a whole-list refetch
    return { machine, code, stdout: String(r.stdout || ''), stderr: String(r.stderr || ''), ms, timedOut, truncated, asked, revokedDuringRun, interpreter, platform, ...(encoding ? { encoding } : {}), ...(spawnMs != null ? { spawnMs } : {}), line: E.cliLine({ outcome: 'ran', code, ms, timedOut: !!timedOut, truncated: !!truncated }, { machine }) };
  }
  // ── pull / push (lane exit-transfer, design 013 B) ─────────────────────────
  /**
   * vibespace-exit pull / push: ONE regular file between this machine and a paired one, under the `run` grant (its
   * lists, its ask mode — `run` can already read and write any file there), through the device's OWN file ops (never a
   * shell): judge → (ask, judge again) → stat → the PURE transfer verdict (bound, kinds, overwrite) → the bytes in 8 MiB
   * windows (pull: `read-range` into `<local>.vs-part` piece by piece, each window's sha256 compared with the device's;
   * push: `write-stream`, the device compares) — the grant, the caller and the conversation asked again between
   * windows — → ONE audit line + ONE card. Not a run: no 30 s cap (the per-window stall is the clock). Not resumable: a
   * failure keeps nothing. The local path of a pull is THIS machine's disk, fenced like the browser CLI's writes
   * (`_localTarget`). → `{machine, verb, remote, local, bytes, sha256, verified, ms, asked}` | a named error.
   */
  pull(session, sessionId, ref, { remote, local, overwrite = false, signal = null, as = null } = {}) {
    return this._transfer(session, sessionId, ref, { verb: 'pull', remote, local, overwrite: !!overwrite, signal, as });
  }
  push(session, sessionId, ref, { remote, local, size, source, overwrite = false, signal = null, as = null } = {}) {
    return this._transfer(session, sessionId, ref, { verb: 'push', remote, local, size: Number(size), source, overwrite: !!overwrite, signal, as });
  }
  /** Where a pull may land on THIS machine: the conversation's project directory, the OS temp directory or ~/Downloads,
   *  judged PHYSICALLY (a symlink is followed before any `..` after it) — the browser CLI's write rule (src/browser-verbs.js
   *  `physicalPath` + `writePathVerdict`: never ~/.ssh / ~/.claude / .git / VibeSpace's data / a dot-entry of a home).
   *  → `{ok: true, path}` (the physical path: the one written) | `{ok: false, code: 'local_path_refused', error}` | `{ok: false, away, error}`: it lies on a storage that does not answer. */
  _localTarget(session, local) {
    const BV = require('./browser-verbs.js');
    const ops = { lstat: (x) => fs.lstatSync(x), readlink: (x) => fs.readlinkSync(x) }, readText = (x) => fs.readFileSync(x, 'utf8');
    const home = os.homedir();
    const words = (t) => String(t || '').replace(/a browser command/g, 'a pull').replace(/nothing ran/g, 'nothing was copied');
    const away = DOOR.blocked(path.resolve(String(local).replace(/^~(?=\/|$)/, () => home)));   // a storage known not to answer is asked nothing, not even where the way leads: below, each part of it is looked at
    if (away) return { ok: false, away, error: DOOR.refusal(away).message };
    const r = BV.physicalPath(local, { base: '/', home, ...ops });
    if (!r.ok) return { ok: false, code: 'local_path_refused', error: `\`${String(local).slice(0, 120)}\` could not be resolved here (${r.error}); nothing was copied` };
    const spell = (d) => { let x = null; try { x = fs.realpathSync(d); } catch { x = null; } return x && x !== d ? [d, x] : [d]; };
    const cwd = session && typeof session.cwd === 'string' && session.cwd[0] === '/' ? BV.physicalPath(session.cwd, { base: '/', home, ...ops }) : null;
    const lexical = path.resolve(local);
    const paths = lexical === r.path ? [r.path] : [lexical, r.path], checkouts = BV.askNow(BV.trueCheckouts(paths), { ...ops, readText });   // row B-e134: a checkout that git keeps is a folder of the project
    const v = BV.writePathVerdict([{ file: String(local), paths }], {
      allow: [os.tmpdir(), path.join(home, 'Downloads')].flatMap(spell), homes: spell(home), tempDir: spell(os.tmpdir()).pop(),   // the words name the hub's own temp folder (r2886)
      dataDir: this.dataDir ? spell(this.dataDir) : null, sessionRoot: cwd && cwd.ok ? cwd.path : null, sessionCheckout: BV.recordedCheckout(session), checkouts, downloads: spell(path.join(home, 'Downloads')).pop() });
    if (v) return { ok: false, code: 'local_path_refused', error: words(v.error) };
    return { ok: true, path: r.path };
  }
  async _transfer(session, sessionId, ref, o) {
    const held = [];   // fix r1: the local target this pull holds — given back however the transfer ends
    try { return await this._transferHeld(session, sessionId, ref, o, held); }
    finally { for (const t of held) this._pullTargets.delete(t); }
  }
  async _transferHeld(session, sessionId, ref, o, held) {
    const verb = o.verb, remote = o.remote, as = o.as || null;   // B-36d1: a job's transfer (the owner's grant, the job's journal)
    const rs = E.transferPathVerdict(remote, { side: 'remote', tilde: true });
    if (!rs.ok) throw namedError('bad_path', rs.error);
    const ls = E.transferPathVerdict(o.local, { side: 'local' });
    if (!ls.ok) throw namedError('bad_path', ls.error);
    if (verb === 'push' && (!Number.isSafeInteger(o.size) || o.size < 0)) throw namedError('bad_path', 'push: the size of the local file is required');
    let local = o.local;
    const line0 = () => E.transferLine({ verb, remote, local });
    const j = this._judge(session, sessionId, ref, 'run');
    if (j.refusal) throw this._refused(session, sessionId, { as, code: j.refusal.code, grant: 'run', cmd: line0(), error: j.refusal.error, lineage: j.refusal.lineage, verb, line: { path: remote, localPath: local } });
    const h = j.h, machine = h.name || h.id;
    const by = { key: this.keyOf(session, sessionId), name: (session && session.name) || '', ...this._jobMark(as) };
    const card = (rec) => { if (as || !this.emitCard || !session) return false; try { return !!this.emitCard(session, { fromName: `Machines · ${machine}`, kind: 'notification', text: E.transferCardText({ verb, remote, local, ...rec }, { machine }) }); } catch (e) { this.log(`card not shown: ${e.message}`); return false; } };
    const refusedNamed = (code, outcome, v = null) => { if (outcome) card({ outcome }); return this._refused(session, sessionId, { as, code, grant: 'run', h, has: j.has, cmd: line0(), lineage: E.lineageOfVerdict(v, this.groupNameOf), verb, line: { path: remote, localPath: local } }); };
    if (!j.verdict.ok) throw refusedNamed(j.verdict.code, j.verdict.code === 'not_granted' ? 'not_granted' : null, j.verdict);
    // the local path is THIS machine's disk: a conversation running on another machine names a disk that is not its own
    if (session && session.host) {
      const where = (() => { try { const x = this._raw(session.host); return x ? (x.name || x.id) : String(session.host); } catch { return String(session.host); } })();
      throw this._refused(session, sessionId, { as, code: 'remote_session', grant: 'run', h, has: j.has, where, same: session.host === h.id, cmd: line0(), verb, line: { path: remote, localPath: local } });
    }
    let asked = false, t0 = this.now();
    // ONE refusal of a transfer: the audit line (its paths, the reason), the card, the agent's sentence
    const fail = (code, extra = {}, outcome = code) => {
      const sideOf = extra.side || (verb === 'pull' ? 'remote' : 'local');
      const shown = sideOf === 'local' ? local : remote;
      const sentence = E.refusalText(code, { machine, grant: 'run', verb, path: shown, ...extra, ...(as ? { job: true, owner: by.name || '' } : {}) });
      this.audit({ hostId: h.id, machine, sessionId, ...this._jobMark(as), sessionKey: by.key, name: by.name || null, grant: 'run', verb, cmd: line0(), path: remote, localPath: local, ok: false, refusal: code, ms: this.now() - t0, asked,
        ...(extra.error ? { error: String(extra.error).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 200) } : {}), ...(extra.size != null ? { bytes: extra.size } : {}) });
      card({ outcome, ...extra });
      // B-a31a: a transfer writes no last run — its row did not change; its line rides exit-audit (no hosts-updated, no row frame)
      return namedError(code, sentence, { grant: 'run', ...(code === 'device_agent_outdated' ? { agentVersion: extra.agentVersion || null, needVersion: E.PUSH_SINCE } : {}) }); // the version push needs, even when the agent names none
    };
    let target = null, dirId = null;
    const dirIdOf = (d) => { try { const s = fs.statSync(d); return s.isDirectory() ? { dev: s.dev, ino: s.ino } : null; } catch { return null; } };
    if (verb === 'pull') {
      const tg = this._localTarget(session, local);
      if (tg.away) throw fail('transfer_failed', { error: tg.error });
      if (!tg.ok) throw fail('local_path_refused', { error: tg.error });
      target = tg.path; local = tg.path;
      // fix r1: ONE pull per local target at a time — a second one never touches the first one's part or file
      if (this._pullTargets.has(target)) throw fail('target_busy', { side: 'local' });
      this._pullTargets.add(target); held.push(target);
      dirId = dirIdOf(path.dirname(target));   // the folder as judged (null: none yet — made, judged and pinned when the bytes come)
    }
    if (h.transport === 'dial' && !h.online) { card({ outcome: 'offline' }); throw this._refused(session, sessionId, { as, code: 'offline', grant: 'run', h, cmd: line0(), verb, line: { path: remote, localPath: local } }); }
    if (j.access.run.ask && as) throw this._refused(session, sessionId, { as, code: 'ask_needs_person', grant: 'run', h, cmd: line0(), verb, line: { path: remote, localPath: local } });   // B-36d1 (r5861 (4))
    if (j.access.run.ask) {
      asked = true;
      const answer = await this._ask(session, sessionId, h, line0(), { signal: o.signal });
      if (answer && answer.refusal) { if (answer.refusal === 'ask_unfiled') card({ outcome: 'unfiled' }); throw this._refused(session, sessionId, { as, code: answer.refusal, grant: 'run', h, cmd: line0(), error: answer.error || '', verb, line: { path: remote, localPath: local } }); }
      if (answer === 'gone') throw this._refused(session, sessionId, { as, code: 'conversation_gone', grant: 'run', h, cmd: line0(), verb, line: { path: remote, localPath: local } });
      const named = { denied: 'ask_denied', changed: 'ask_changed', expired: 'ask_expired', revoked: 'not_granted' }[answer];
      if (named) throw refusedNamed(named, answer === 'revoked' ? 'not_granted' : answer);
    }
    if (!this._stillLive(session, sessionId, as)) throw this._refused(session, sessionId, { as, code: 'conversation_gone', grant: 'run', h, cmd: line0(), verb, line: { path: remote, localPath: local } });
    const again = E.exitVerdict(this.lent(h.id), 'run', this.ctxFor(session, sessionId));
    if (!again.ok) throw refusedNamed(again.code, again.code === 'groups_unreadable' ? null : 'not_granted', again);
    t0 = this.now();
    // between windows: the caller, the conversation, the grant — asked AGAIN (a revoke stops the transfer, nothing kept)
    const stillOn = async () => {
      if (o.signal && o.signal.aborted) throw Object.assign(new Error('the vibespace-exit call ended'), { code: 'caller_gone' });
      if (!this._stillLive(session, sessionId, as)) throw Object.assign(new Error('the conversation ended'), { code: 'conversation_gone' });
      if ((() => { const c = this.ctxFor(session, sessionId); return this._endsOn(E.exitVerdict(this.lent(h.id), 'run', c), c); })()) throw Object.assign(new Error('access was removed during the transfer'), { code: 'not_granted' });
    };
    const named = (e) => e && e.code === 'not_granted' ? fail('not_granted', {}, 'not_granted') : e && e.code === 'conversation_gone' ? this._refused(session, sessionId, { as, code: 'conversation_gone', grant: 'run', h, cmd: line0(), verb, line: { path: remote, localPath: local } }) : null;
    let dm, caps = [], platform = null, info = {};
    try {
      dm = await this.hosts.deviceBounded(h.id, 8000, { consent: true });
      info = this._daemonInfo(dm);
      caps = Array.isArray(info.capabilities) ? info.capabilities : [];
      platform = typeof info.platform === 'string' ? info.platform.replace(/[^a-z0-9]/gi, '').slice(0, 16) || null : null;
    } catch (e) {
      const offline = /offline|not dialed in|unreachable|timed out connecting|ECONNREFUSED/i.test(String(e && e.message));
      if (offline) { card({ outcome: 'offline' }); throw this._refused(session, sessionId, { as, code: 'offline', grant: 'run', h, cmd: line0(), verb, line: { path: remote, localPath: local } }); }
      throw fail('transfer_failed', { error: e && e.message });
    }
    if (/^~/.test(remote) && !caps.includes('fs-portable')) throw fail('bad_path', { error: `the agent on "${machine}" does not expand ~ — spell the home folder out` });
    // push needs the device's write-stream op: an older agent is never asked an op it lacks (it would hang)
    if (verb === 'push' && !caps.includes(E.PUSH_CAP)) throw fail('device_agent_outdated', { agentVersion: E.agentVersionOf(info.daemonVersion) }, 'agent_outdated');
    const statOf = async (p) => {
      try { const r = await dm.fsStat(p); return E.statFacts(r && r.stat); }
      catch (e) { if (/^ENOENT\b|no such file/i.test(String(e && e.message))) return E.statFacts(null); throw e; }
    };
    let rf, lf;
    try {
      if (DOOR.blocked(target)) throw DOOR.refusal(DOOR.blocked(target));   // B-afc4: the local side is on a storage that is not answering
      rf = await statOf(remote);
      if (verb === 'pull') { let st = null; try { st = fs.statSync(target); } catch { st = null; } lf = E.statFacts(st); }
      else lf = { kind: 'file', size: o.size, mtimeMs: 0 };   // the CLI read it: a regular file of `size` bytes
    } catch (e) { throw fail('transfer_failed', { error: e && e.message }); }
    const max = E.transferMaxOf(this.settingOf(E.TRANSFER_SETTING));
    const tv = E.transferVerdict({ verb, max, remote: rf, local: lf, overwrite: o.overwrite });
    if (!tv.ok) throw fail(tv.code, { side: tv.side, why: tv.why, size: tv.size, max: tv.max });
    let bytes = 0, sha256 = null, verified = 'sha256';
    if (verb === 'pull') {
      // fix r1: the part is THIS transfer's own (a fresh name made O_EXCL | O_NOFOLLOW: only it creates it, only it
      // removes it), and where it lands is judged AGAIN when the bytes are written and when it is renamed — the same
      // physical path still allowed (`_localTarget`), the folder judged at the verdict (dev + inode), the part the handle
      // holds (its fstat = the name's lstat, one link). A folder moved, replaced or gone since ⇒ local_path_refused, nothing kept.
      const size = tv.size, part = `${target}.${crypto.randomBytes(4).toString('hex')}.vs-part`, whole = crypto.createHash('sha256');
      const dir = path.dirname(target);
      const changed = (t) => Object.assign(new Error(t), { code: 'local_path_refused', changed: true });
      const mine = (p, f) => { let s = null; try { s = fs.lstatSync(p); } catch { s = null; } return !!s && s.dev === f.dev && s.ino === f.ino; };
      const inPlace = (fd) => {
        const again = this._localTarget(session, target);
        if (!again.ok) throw changed(`the local path changed after it was judged — ${again.error}`);
        if (again.path !== target) throw changed(`the local folder of \`${target}\` changed after it was judged (it leads to \`${again.path}\` now); nothing was kept`);
        const d = dirIdOf(dir);
        if (!d && (dirId || fd != null)) throw changed(`the local folder \`${dir}\` is gone (moved or removed after it was judged); nothing was kept`);
        if (d && dirId && (d.dev !== dirId.dev || d.ino !== dirId.ino)) throw changed(`the local folder \`${dir}\` was replaced after it was judged; nothing was kept`);
        if (fd != null) { const f = fs.fstatSync(fd); if (f.nlink !== 1 || !mine(part, f)) throw changed(`the part file of \`${target}\` was moved or replaced during the pull; nothing was kept`); }
      };
      let fh = null;
      try {
        inPlace(null);                              // judged again before anything is made
        fs.mkdirSync(dir, { recursive: true });     // a folder missing at the verdict is made now (judged just above) and pinned
        if (!dirId) dirId = dirIdOf(dir);
        const C = fs.constants;
        fh = await fs.promises.open(part, C.O_WRONLY | C.O_CREAT | C.O_EXCL | (C.O_NOFOLLOW || 0));   // made new: never through a link planted at its name
        inPlace(fh.fd);                             // the file we hold is the one at the part's name, in the folder judged
        let pos = 0;
        do {
          const n = Math.min(E.TRANSFER_WINDOW_BYTES, size - pos);
          const wh = crypto.createHash('sha256');
          let got = 0, chain = Promise.resolve();
          // the sink: each piece to the file and both hashes as it arrives — nothing of the window is kept beyond its writes
          const r = await dm.fsReadRange(remote, pos, n, { sha256: true, sink: (b) => { wh.update(b); whole.update(b); got += b.length; const f = fh; chain = chain.then(() => f.write(b)); return chain; } });
          await chain;
          if (Number(r.size) !== rf.size) throw Object.assign(new Error(`the file changed size while it was read (${rf.size} → ${r.size} bytes)`), { code: 'transfer_failed' });
          if (got !== n || Number(r.sent) !== n) throw Object.assign(new Error(`${got} of ${n} bytes of a window arrived`), { code: 'transfer_failed' });
          if (r.sha256) { if (r.sha256 !== wh.digest('hex')) throw Object.assign(new Error('a window\'s sha256 differs'), { code: 'hash_mismatch' }); }
          else verified = 'size';   // an agent from before the flag: the count is what was compared
          pos += n;
          await stillOn();
          inPlace(fh.fd);   // fix r1: where the next window's bytes go is still the folder judged
        } while (pos < size);
        const after = await statOf(remote);
        if (after.kind !== 'file' || after.size !== rf.size || after.mtimeMs !== rf.mtimeMs) throw Object.assign(new Error('the file changed while it was read'), { code: 'transfer_failed' });
        await fh.sync();
        // "verified" only for the bytes in the final file: the part holds exactly what was counted and hashed …
        const sz = fs.fstatSync(fh.fd).size;
        if (sz !== size) throw Object.assign(new Error(`the part file holds ${sz} bytes, not the ${size} written`), { code: 'transfer_failed' });
        inPlace(fh.fd);   // … and is judged again right before the rename: still allowed, the same folder, our own part
        if (!o.overwrite && fs.existsSync(target)) throw Object.assign(new Error('appeared meanwhile'), { code: 'exists' });
        fs.renameSync(part, target);
        const landed = fh; fh = null; await landed.close();
        bytes = size; sha256 = whole.digest('hex');
      } catch (e) {
        if (fh) {
          // only OUR part goes: by its name while that name still holds the handle's file; moved away with its folder ⇒ its
          // bytes are cut through the handle, and the name it has now (Linux: /proc/self/fd) removed when it is the same file
          try {
            const f = fs.fstatSync(fh.fd);
            if (mine(part, f)) fs.unlinkSync(part);
            else { await fh.truncate(0); let now = null; try { now = fs.readlinkSync(`/proc/self/fd/${fh.fd}`); } catch { now = null; } if (now && mine(now, f)) fs.unlinkSync(now); }
          } catch { }
          try { await fh.close(); } catch { }
        }
        const nm = named(e); if (nm) throw nm;
        if (e && e.code === 'caller_gone') throw fail('transfer_failed', { error: e.message });
        if (e && e.changed) throw fail('local_path_refused', { error: e.message }, 'local_changed');
        if (e && (e.code === 'hash_mismatch' || e.code === 'exists' || e.code === 'local_path_refused')) throw fail(e.code, e.code === 'exists' ? { side: 'local' } : { error: e.message });
        throw fail('transfer_failed', { error: e && e.message });
      }
    } else {
      try {
        const r = await dm.fsWriteStream(remote, { source: o.source, size: tv.size, overwrite: o.overwrite, check: stillOn, windowBytes: E.TRANSFER_WINDOW_BYTES, by: this._byOf(session, sessionId, as), consent: true }); // lane hub-act-ask: `run` judged it
        bytes = Number(r.size) || 0; sha256 = typeof r.sha256 === 'string' ? r.sha256 : null;
      } catch (e) {
        const nm = named(e); if (nm) throw nm;
        if (e && e.code === 'op-not-allowed') throw fail('op_not_allowed', { error: e.message }, 'not_granted'); // lane device-allow-flags: `files` off
        const m = String(e && e.message || '');
        if (/hash_mismatch/.test(m)) throw fail('hash_mismatch');
        if (/already exists/.test(m)) throw fail('exists', { side: 'remote' });
        if (/is a folder|not a regular file/.test(m)) throw fail('not_a_file', { side: 'remote', why: /folder/.test(m) ? 'is a folder' : undefined });
        throw fail('transfer_failed', { error: m });
      }
    }
    const ms = this.now() - t0;
    this.audit({ hostId: h.id, machine, sessionId, ...this._jobMark(as), sessionKey: by.key, name: by.name || null, grant: 'run', verb, cmd: line0(), path: remote, localPath: local, bytes, sha256, verified, ms, ok: true, via: again.via, asked, ...(platform ? { platform } : {}) });
    this.log(`machine ${h.id}: ${verb === 'pull' ? 'pulled' : 'pushed'} ${remote.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 120)} (${bytes} bytes, ${verified}) for conversation ${sessionId} — ${ms} ms`);
    card({ outcome: 'done', bytes, sha256, verified, ms }); // B-a31a: no row frame — a transfer writes no last run (its line rides exit-audit)
    return { machine, verb, remote, local, bytes, sha256, verified, ms, asked, line: E.transferCliLine({ verb, remote, local, bytes, sha256, verified, ms }, { machine }) };
  }
  /** The display-only card in the calling chat; `rec.exitRun` (E.cardOutput) rides beside the words so the renderer
   *  draws the exit line + the first lines of output + "Show output" — never a second card, never re-created. */
  _card(session, machine, rec) {
    if (!this.emitCard || !session) return false;
    try { return !!this.emitCard(session, { fromName: `Machines · ${machine}`, kind: 'notification', text: E.cardText(rec, { machine }), ...(rec && rec.exitRun ? { exitRun: rec.exitRun } : {}) }); }
    catch (e) { this.log(`card not shown: ${e.message}`); return false; }
  }

  // ── "ask me each time" ────────────────────────────────────────────────────
  _ask(session, sessionId, h, cmd, { signal = null } = {}) {
    const sessionKey = this.keyOf(session, sessionId);
    for (const k of this._asks.values()) if (k.sessionKey === sessionKey && k.hostId === h.id) return Promise.resolve({ refusal: 'ask_pending' });
    const askId = crypto.randomBytes(16).toString('hex');
    const machine = h.name || h.id;
    const name = (session && (session.name || session.webuiName)) || sessionId;
    const askedAt = this.now();
    return new Promise((resolve) => {
      const k = { askId, hostId: h.id, machine, sessionKey, sessionId, name, cmd, askedAt, resolve, todoId: null, timer: null };
      this._asks.set(askId, k);
      if (this.userTodos) {
        try {
          const text = `Allow "${String(name).slice(0, 80)}" to run a command on ${machine}?`;
          const it = this.userTodos.add(sessionKey, {
            text, detail: E.askDetailOf(cmd), // the WHOLE command (the store caps a detail at 8 000; a PowerShell -EncodedCommand = its decoded script, then its line — lane machine-card-fold); the row words the rest itself
            urgency: 'high', kind: 'action', by: 'agent', origin: 'machines', sessionName: String(name).slice(0, 120),
            expiresAt: askedAt + E.ASK_TTL_MS,
            action: { type: 'exit-run-ask', askId, hostId: h.id, machine, cmd: E.commandHeadOf(cmd).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 120) },
            i18n: { text: { key: ASK_KEY, params: { name: String(name).slice(0, 80), machine } } },
          });
          k.todoId = it && it.id;
        } catch (e) {
          // the store refused (the conversation's 20 open items): an ask nobody can see must not wait 60 s — refused NOW
          this.log(`ask not filed in For you: ${e.message}`);
          this._asks.delete(askId);
          this.audit({ hostId: h.id, machine, sessionId, sessionKey, name, grant: 'run', verb: 'ask-opened', cmd, ok: false, refusal: 'ask_unfiled', askId });
          resolve({ refusal: 'ask_unfiled', error: e.message });
          return;
        }
      }
      this.audit({ hostId: h.id, machine, sessionId, sessionKey, name, grant: 'run', verb: 'ask-opened', cmd, ok: true, askId });
      this.log(`machine ${h.id}: conversation ${sessionId} asks to run "${cmd.slice(0, 80)}" — waiting for the user (≤ 60 s)`);   // B-ae8c (r11934 / r11953): the journal names the machine and the conversation by their ids; the ask's card keeps the names
      k.timer = this.timers.set(() => this._settleAsk(k, 'expired', 'timeout'), E.ASK_TTL_MS);
      k.timer?.unref?.();
      // verify-r2 ask-a: the CLI's call gave up (the process ended, its own timeout, the conversation killed) — the
      // answer would reach nobody; the ask settles and the item says so (the route hands the response's close in)
      if (signal && typeof signal.addEventListener === 'function') {
        if (signal.aborted) this._settleAsk(k, 'denied', 'caller-gone');
        else signal.addEventListener('abort', () => this._settleAsk(k, 'denied', 'caller-gone'), { once: true });
      }
    });
  }
  _settleAsk(k, outcome, why) {
    if (!this._asks.has(k.askId)) return false;
    this._asks.delete(k.askId);
    this._settled.set(k.askId, outcome === 'expired' ? 'expired' : 'settled');
    while (this._settled.size > 256) this._settled.delete(this._settled.keys().next().value);
    try { this.timers.clear(k.timer); } catch { }
    if (k.todoId && this.userTodos) {
      // resolved BY its outcome (the row words it: allowed / denied / access removed / expired (no answer in 60 s))
      try { const it = this.userTodos.get?.(k.todoId); if (it && it.status === 'open') this.userTodos.setStatus(k.todoId, 'done', why === 'revoked' ? 'revoked' : (why === 'conversation-gone' || why === 'caller-gone') ? 'conversation-gone' : outcome === 'expired' ? 'ask-expired' : outcome === 'changed' ? 'ask-changed' : outcome); } catch { }
    }
    this.audit({ hostId: k.hostId, machine: k.machine, sessionId: k.sessionId, sessionKey: k.sessionKey, name: k.name, grant: 'run', verb: outcome === 'expired' ? 'ask-expired' : 'ask-answered', cmd: k.cmd, ok: outcome === 'allowed', answer: outcome, why, askId: k.askId });
    try { k.resolve(why === 'revoked' ? 'revoked' : (why === 'conversation-gone' || why === 'caller-gone') ? 'gone' : outcome); } catch { }
    return true;
  }
  /** POST /api/exits/asks/:askId — a PERSON's answer (cookie only; the route refuses a bearer before this). */
  answerAsk(askId, { answer, by }) {
    if (by !== 'user') throw namedError('human_only', 'only the user answers this — an agent cannot approve its own command');
    const k = this._asks.get(String(askId || ''));
    if (!k) {
      // answered before ⇒ 409 ask_settled; refused after 60 s ⇒ 410 ask_expired; never heard of (a guessed id, or one
      // from before a restart) ⇒ 404 ask_unknown
      const was = this._settled.get(String(askId || ''));
      if (was === 'settled') throw namedError('ask_settled', 'already answered');
      if (was === 'expired') throw namedError('ask_expired', 'too late — it was refused after 60 s');
      throw namedError('ask_unknown', 'that request is gone');
    }
    const v = E.answerVerdict({ askedAt: k.askedAt }, { answer, by, now: this.now() });
    if (!v.ok) {
      if (v.code === 'ask_expired') this._settleAsk(k, 'expired', 'timeout');
      throw namedError(v.code, v.error || v.code);
    }
    // verify-r5 X1 (the belt): an ALLOW is for the command the user was SHOWN — the item must still be this ask's own,
    // open, and carry the command verbatim as its detail (what the row and the window display). Any door that changed
    // it (a merge, a re-file, an edit) ⇒ refused, nothing runs, the ask settles as not allowed
    if (v.state === 'allowed' && k.todoId && this.userTodos && typeof this.userTodos.get === 'function') {
      let it = null; try { it = this.userTodos.get(k.todoId); } catch { }
      const shown = !!(it && it.status === 'open' && it.action && it.action.type === 'exit-run-ask' && it.action.askId === k.askId && String(it.detail || '') === E.askDetailOf(k.cmd));
      // verify-r6 W1: settled as CHANGED, never "denied" — the chat card said "you denied it" and the CLI "the user did not
      // allow" while the user had pressed Allow on a request that changed under it
      if (!shown) { this._settleAsk(k, 'changed', 'item-changed'); throw namedError('ask_changed', 'the request changed after it was shown — nothing ran; the agent can ask again'); }
    }
    // verify-r2 ask-a: the conversation that asked is gone (the session-end hook missed it, or a race with it) —
    // an Allow for a conversation that no longer exists runs nothing; the item resolves by name
    if (!this._stillLive(null, k.sessionId)) { this._settleAsk(k, 'denied', 'conversation-gone'); throw namedError('conversation_gone', 'the conversation that asked has ended — nothing to run it for'); }
    this._settleAsk(k, v.state, 'answered');
    return { ok: true, state: v.state };
  }
  listAsks() {
    return [...this._asks.values()].map((k) => ({ askId: k.askId, hostId: k.hostId, machine: k.machine, sessionId: k.sessionId, name: k.name, cmd: k.cmd.slice(0, 120), askedAt: k.askedAt, expiresAt: k.askedAt + E.ASK_TTL_MS }));
  }
  /** Boot: an ask item a previous process filed can never be answered (its waiting call died with it) — resolved
   *  `expired` (helper-asks' reconcile precedent). → how many. */
  reconcileAsks() {
    if (!this.userTodos) return 0;
    if (this.userTodos.isHeldUnread?.()) { this.userTodos.whenRead(() => { const n = this.reconcileAsks(); if (n) this.log?.(`[exit] ${n} "ask me" item(s) from before the restart resolved expired (at For you's read)`); }, 'the exit asks reconcile'); return 0; }   // B-44f3: For you held unread — its list is empty because it is unread: the pass judges the FILE, at the read
    let n = 0;
    try {
      const snap = this.userTodos.snapshot?.() || {};
      for (const it of snap.open || []) {
        if (it && it.action && it.action.type === 'exit-run-ask' && !this._asks.has(it.action.askId)) { try { this.userTodos.setStatus(it.id, 'done', 'ask-expired'); n++; } catch { } }
      }
    } catch (e) { this.log(`ask reconcile failed: ${e.message}`); }
    return n;
  }

  /** Tear down a machine's exit forward (best-effort remote SOCKS stop). */
  async stop(hostId) {
    const l = this._live.get(hostId);
    if (!l) return;
    for (const s of l.sockets) { try { s.destroy(); } catch {} }
    try { l.server.close(); } catch {}
    this._live.delete(hostId);
    await this._closeDoor(hostId, l.door.port);
  }
  /** a door on a machine that nobody here uses any more: closed there, best effort (one that is away closed it with its link) */
  async _closeDoor(hostId, port) { try { const dm = await this.hosts.deviceBounded(hostId); await dm.unserveSocks(port); } catch { } }

  // ── row B-1c15 (主开发 r18555): A BROWSER PROFILE GOES OUT BY A MACHINE. The road is the one above, with a word for the machine's door (public addresses alone, or its own network too) and a pair of the profile's own.
  //    WHO MAY is asked of the conversation that drives the browser, never of the profile: `useVerdictFor` beside the profile's own list (src/server/browser-keeper.js), at a start and at each command. What stands here is
  //    the browser's own way out for as long as somebody with that right drives it: `stands()`, the keeper's word, asked at each connection and at each re-judge ──
  /** may a conversation with these facts borrow the network of this machine → exitVerdict's answer */
  useVerdictFor(hostId, facts = {}) {   // (a list of machines that cannot be read, a machine whose own list has a shape not known here, and one that is not paired any more are no «not on the list»: each by its name, and none of them ends anything)
    const no = (code, error = E.profileExitText(code, { machine: this.machineName(hostId) })) => ({ ok: false, code, error });
    if (this._unread()) return no('exit_unread');
    if (!this._raw(hostId)) return no('exit_unpaired');
    const v = E.exitVerdict(this.lent(hostId), 'use', ctxOfFacts(facts));   // (as it holds today, as at every verdict: row B-5418, whoever leads a team, and whom one of it lets use the network too)
    return v.code === 'unknown_shape' ? no('exit_unread', E.refusalText('unknown_shape', { machine: this.machineName(hostId), grant: 'use' })) : v;
  }
  /** is the list of machines held, because it could not be read? */
  _unread() { return !!(this.hosts && typeof this.hosts.held === 'function' && this.hosts.held()); }
  asleep(hostId) { const h = this._raw(hostId); return !!h && (h.transport === 'dial' ? !this._connected(h) : this._down.has(h.id) && !this._linked(h.id)); }
  /** …the machine by its name, for a sentence · what it says of its time zone and its language now, or null: away, too old to say it, or silent for `ms` */
  machineName(hostId) { const h = this._raw(hostId); return h ? String(h.name || h.id) : ''; }
  /** the vault opened: what a try to reach a computer over SSH met before that says nothing of now */
  triedAnew() { this._down.clear(); }
  async localeOf(hostId, { ms = 4000, by = null } = {}) {
    const h = this._raw(hostId); if (!h || !this._connected(h)) return null;
    let t = null; const bound = new Promise((r) => { t = setTimeout(() => r(null), ms); });
    const asked = (async () => { const dm = await this.hosts.deviceBounded(h.id, ms, { by, consent: true }); return dm.localeFacts(); })().catch(() => null);
    try { const f = await Promise.race([asked, bound]); return f && typeof f === 'object' && (f.timezone || f.language) ? { timezone: f.timezone || null, language: f.language || null } : null; } finally { clearTimeout(t); }
  }
  /** THE COMPUTERS A PROFILE MAY GO OUT BY, for the person's own field «Goes out by» → [{ id, name, state, place, use }]. `state`: 'ready' · 'old' (its agent is older than the words above: updated first) · 'away' · 'here' (it dialled in, and what it can do was not heard yet) · 'unasked' (reached over SSH and not
   *  linked now): a start finds out. `place`: what a ready one says of itself now. `use`: whose conversations may borrow its network, as a mode and a count. No machine is connected for any of it */
  async offers({ by = null } = {}) {
    this._refuseIfHeld();
    return Promise.all(this._hosts().map(async (h) => {
      let caps = null; try { const dm = typeof this.hosts.connectedDevice === 'function' ? this.hosts.connectedDevice(h.id) : null, i = dm && dm.status ? dm.status().info : null; caps = i && Array.isArray(i.capabilities) ? i.capabilities : null; } catch { caps = null; }
      const state = caps ? (caps.includes('socks-reach') ? 'ready' : 'old') : h.transport !== 'dial' ? 'unasked' : this._connected(h) ? 'here' : 'away', u = this.accessOf(h).use || null;
      return { id: h.id, name: String(h.name || h.id), state, place: state === 'ready' ? await this.localeOf(h.id, { by }) : null, use: { mode: u ? u.mode : 'nobody', n: u && Array.isArray(u.who) ? u.who.length : 0, ...(u && u.mode === 'only' && u.places ? { team: true } : {}) /* row B-5418: somebody has it through a team, beside whoever is counted */ } };
    }));
  }
  /** …is it here? One that dials in says so by its link; one reached over SSH is found out by asking: what the last try met holds for five seconds, then a request tries again */
  _connected(h) { return h.transport !== 'dial' ? !(this._down.get(h.id) > this.now() - 5000) || this._linked(h.id) : (typeof this.hosts.dialOnline === 'function' ? !!this.hosts.dialOnline(h.deviceId) : h.online !== false); }
  _linked(hostId) { try { return typeof this.hosts.connectedDevice === 'function' && !!this.hosts.connectedDevice(hostId); } catch { return false; } }
  /** what a try to reach it met: said to whoever shows it (`onReached`) as it changes */
  _reached(hostId, ok) { const was = this._down.has(hostId), down = !ok && !this._linked(hostId); if (down) this._down.set(hostId, this.now()); else this._down.delete(hostId); if (was !== down) { try { this.onReached?.(hostId); } catch (e) { this.log(`machine ${hostId}: whoever shows it was not told (${(e && e.code) || 'an error'})`); } } }
  _profileNo(code, machine = '') { return { code, sentence: E.profileExitText(code, { machine }) }; }
  /** LEND: → { hostId, reach } once the machine's door stands and says back how far it goes; refused by a name of E.PROFILE_EXIT_WHY, or by the machine's own (`op_not_allowed`). `by`: whose act it is */
  async lendProfile(profileId, { hostId, reach, by, starter = undefined, stands = () => true } = {}) {   // `starter`: the conversation that started the browser (null: a person; 'system': nobody did, as a heal), for this hub's own audit line alone
    this._refuseIfHeld();
    if (reach !== 'public' && reach !== 'network') throw namedError('bad-reach', 'a browser goes out by a paired computer to public addresses alone, or to its own network too: one of the two is said');   // (none said would be the open door)
    const id = String(profileId), h = this._raw(hostId), no = (code) => { const r = this._profileNo(code, h ? h.name || h.id : ''); return namedError(r.code, r.sentence); };
    if (!h) throw no('exit_unpaired');
    if (!this._connected(h)) throw no('exit_asleep');
    const key = `${h.id}\u0000${reach}`, lent = () => { const had = this._lent.get(id), w = this._ways.get(key); if (!had || had.ended || had.key !== key || !w || !w.server || !w.creds.has(had.user)) return null; had.stands = stands; return { hostId: h.id, reach }; };   // (lent already, and its door stands)
    { const l = lent(); if (l) return l; } let way = this._ways.get(key);
    if (!way) {
      if (stands() !== true) throw no('exit_taken');   // (nobody with the right drives it: no door is opened for that, so a page that asks again and again leaves nothing in that machine's journal)
      way = { creds: new Map(), opens: null, waits: 0 }; this._ways.set(key, way);
      const check = (user, pass) => { const c = way.creds.get(user), l = c && safeEq(c.pass, pass) ? this._lent.get(c.profileId) : null; if (!l || l.ended || l.user !== user) return false; let may = false; try { may = l.stands() === true; } catch { return false; } if (!may) this.endProfile(c.profileId, 'exit_taken'); return may; };
      way.opens = this._listen(h, { by, reach, check }).then((l) => { Object.assign(way, l); }, (e) => { if (this._ways.get(key) === way) this._ways.delete(key); throw e; });
    }
    way.waits++;   // (whoever still waits for this door, or is about to have a pair, keeps it open: another that ends meanwhile does not close it)
    try {
      try { await way.opens; this._reached(h.id, true); } catch (e) { this._reached(h.id, false); const c = e && e.code; throw c === 'op_not_allowed' || c === 'hosts-unread' ? e : Object.assign(no(c === 'host_needs_daemon' ? 'exit_old_agent' : c === 'no-interfaces' ? 'exit_unsure' : this._connected(h) ? 'exit_failed' : 'exit_asleep'), { cause: e }); }
      const gone = !this._raw(h.id) ? 'exit_unpaired' : stands() !== true ? 'exit_taken' : null;   // (again, behind the wait: r5918 (3))
      if (gone) throw no(gone);
      { const l = lent(); if (l) return l; }   // (asked twice at once: the other one was first, and its connections stand)
      this.endProfile(id);   // …the way it went before, if that was another one
      const user = 'b' + crypto.randomBytes(6).toString('hex'), pass = crypto.randomBytes(18).toString('hex');
      way.creds.set(user, { pass, profileId: id }); this._lent.set(id, { hostId: h.id, reach, user, pass, key, stands, ended: null });
    } finally { way.waits--; this._closeWay(key); }   // (closed only where nobody has a pair for it)
    this.audit({ hostId: h.id, machine: h.name || h.id, profile: id, grant: 'use', verb: 'use', reach, ok: true, localPort: way.localPort, ...(starter === undefined ? {} : { startedBy: starter === 'system' ? 'system' : starter ? { sessionKey: String(starter) } : 'person' }) });
    this.log(`machine ${h.id}: network lent to browser profile ${id} (${reach} addresses, its own credentials)`);
    return { hostId: h.id, reach };
  }
  /** WHERE A PROFILE'S FORWARDER GOES NEXT, asked at each request (src/server/egress-proxy.js `upstream`): this hub's end with the profile's pair, or why nowhere. A computer that comes back needs no press: the next request goes */
  profileUpstream(profileId) {
    const l = this._lent.get(String(profileId)), h = l ? this._raw(l.hostId) : null, no = (code) => ({ refused: this._profileNo(code, h ? h.name || h.id : '') });
    if (!l) return no('exit_not_open');
    if (l.ended) return no(l.ended);
    if (!h) return no(this._unread() ? 'exit_unread' : 'exit_unpaired');
    const way = this._ways.get(l.key); if (!way || !way.server || !way.creds.has(l.user)) return no('exit_not_open');
    return this._connected(h) ? { scheme: 'socks5', host: '127.0.0.1', port: way.localPort, auth: { user: l.user, pass: l.pass }, computer: String(h.name || h.id) } : no('exit_asleep');
  }
  /** IT GOES OUT BY THAT MACHINE NO LONGER: its pair goes and every connection it has is cut. `why` (E.PROFILE_EXIT_WHY) stays with it for whoever asks next; none: its browser ended, or it goes another way → is told whether anything stood */
  endProfile(profileId, why = null) {
    const id = String(profileId), l = this._lent.get(id); if (!l) return false;
    const stood = !l.ended, way = this._ways.get(l.key);
    if (why) this._lent.set(id, { ...l, ended: why, stands: () => false }); else this._lent.delete(id);
    if (!stood) return false;
    if (way) { way.creds.delete(l.user); for (const sock of way.sockets || []) if (sock._exitUser === l.user) { try { sock.destroy(); } catch { } } this._closeWay(l.key); }
    if (why) { const h = this._raw(l.hostId); this.audit({ hostId: l.hostId, machine: h ? h.name || h.id : l.hostId, profile: id, grant: 'use', verb: 'withdrawn', why, ok: false }); this.log(`machine ${l.hostId}: network no longer lent to browser profile ${id} (${why})`); }
    return true;
  }
  /** a door that nobody has a pair for any more is closed, here and on the machine */
  _closeWay(key) {
    const way = this._ways.get(key); if (!way || way.creds.size || way.waits || !way.server) return;
    this._ways.delete(key); try { way.server.close(); } catch { } for (const s of way.sockets) { try { s.destroy(); } catch { } }
    this._closeDoor(key.split('\u0000')[0], way.door.port);
  }
  /** the browser profiles that go out by a machine now → [{ profileId, reach }] */
  profilesBy(hostId) { return [...this._lent].filter(([, l]) => l.hostId === hostId && !l.ended).map(([profileId, l]) => ({ profileId, reach: l.reach })); }
  /** …each asked again as a list, a Task Group, a machine or a conversation changed (rejudgeAll) → [{ profileId, hostId, why }] */
  _rejudgeProfiles(gone) {
    const out = []; if (this._unread()) return out;   // (a list of machines that cannot be read takes nothing away)
    for (const [profileId, l] of [...this._lent]) { if (l.ended) continue; const why = gone.has(l.hostId) || !this._raw(l.hostId) ? 'exit_unpaired' : (() => { try { return l.stands() === true; } catch { return true; } })() ? null : 'exit_taken'; if (why) { this.endProfile(profileId, why); out.push({ profileId, hostId: l.hostId, why }); } }
    return out;
  }

  /** A machine was unpaired — drop its forward and settle its waiting asks: THE ONE re-judge, told the machine is gone
   *  (the routes call this BEFORE its record is removed; the removal's own hosts.onReachChange re-judges again). */
  onMachineUnpaired(hostId) {
    if (!hostId) return;
    return this.rejudgeAll('machine-unpaired', { goneHosts: [hostId] });
  }
}

module.exports = { ExitProxyManager, AUDIT_FILE, AUDIT_MAX_BYTES };
