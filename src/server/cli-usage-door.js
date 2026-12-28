'use strict';
// THE ON-DEMAND CLI USAGE READING (lane antigravity-card-fixes, the owner 2026-10-20: the Antigravity card showed «no
// usage anywhere»). A harness whose quota object declares `onDemand` — a usage command its CLI answers WITHOUT a turn
// (antigravity: `agy -p /usage --output-format json`, src/harnesses/antigravity-usage.js) — is read HERE, for ONE named
// account, when a PERSON presses Re-check in Manage agents. Never a timer (§ban-safety: the one owner-approved usage
// timer is Claude's auto-cli; this reading is on demand only), never an agent (a vsst_/jbt_ bearer is refused), at most
// once a minute per account.
// THE ROWS IT ASKS (lane usage-predict, the row split): a vendor whose descriptor names an instance row (`quota.readsRow`) is
// refused while that row is off, a press included — Claude's names accounts.onDemandQuotaRefresh, but Claude declares no
// on-demand reading today, so that branch is a fence for a later one. Every other vendor's AUTOMATIC reads (a wall, a turn's
// end) ask its own row, `autoUsageReads` (Antigravity's: antigravity.autoUsageReads — holding no value, it reads Off while
// Claude's row is Off: src/harness-settings.js readRow), and a PERSON's press asks no row. So a Re-check on an Antigravity
// account READS while Claude's row is Off — once, counted, paced as any press; before the split that press was refused
// (403 refresh-off), because Claude's row then governed every vendor.
// THE SECOND CALLER (lane agy-wall-signal, the owner's ruling «A» 2026-11-02): a usage WALL the account's conversation
// named (src/server/stream-wall.js) — `read(id, { wall: true })`, honoured ONLY where the descriptor declares
// `onDemand.onWallSignal`; once per account per wall (the caller's ledger), every gate below unchanged (the minute's
// pace, the setting, the judge's STOP). Still never a timer: the event is the wall.
// THE THIRD CALLER (the owner's ruling of 2026-12-01, 主开发 r7310 / r7315 — it replaces the stretch-of-work rule of 2026-11-14): the
// end of EVERY TURN of a named local account's conversation (src/server/after-turn-read.js), at most one read in five minutes an
// account, an owed one at the floor's end — `read(id, { afterTurn: true })`, honoured ONLY where the descriptor declares
// `onDemand.afterTurn`; every gate below unchanged, and the day's fence (AFTER_TURN_DAY_MAX) SAID when it is met. Each run of the CLI, by any caller, is counted on disk first
// (src/door-reads.js: today's count by caller, shown on the account's row, and the last run the after-turn ceiling and the
// wall's re-read are counted from).
//   · the CLI = the path the read-time check answers NOW (src/server/cli-cmd.js `check`, forced: a person asked);
//   · the env = the account's own spawn env (accounts.resolveForSpawn: its HOME root, the session bus disabled) over
//     the agents' env (ws-handler agentEnv — every harness's credential names dropped), so the CLI reads THAT
//     account's login and nothing ambient; stdin a closed pipe, 30 s, stdout capped;
//   · the answer is JUDGED by the descriptor (`onDemand.judge`): 'reading' ⇒ written through THE ONE write path
//     (src/usage-cache-write.js writeReading, key = the account id, source = `onDemand.source`); 'turn-started' ⇒ STOP:
//     nothing written, a loud log line and the refusal said (the vendor's "no turn" claim refuted — the door stays
//     shut until a person looks); anything else ⇒ said, nothing written.
//   · AN ANSWER NOT UNDERSTOOD IS NOT ASKED AGAIN (主开发 r5799 law 2 — the Antigravity row's usage stood five days old while its
//     automatic reads asked, and wrote nothing, after every stretch of work — the rule of that day): after ONE 'unparsed' answer for an account (any
//     caller's), its automatic reads (a wall, a turn's end) stop until the hub restarts, as they do on a turn; said ONCE in
//     the journal. A person's press still reads once and is told the same (the reply's code: the client says its words, r5868). Law 3:
//     the account's read record keeps the mark (src/door-reads.js noteDoorAnswer — `unreadAt`, cleared by the next reading), so
//     its row says why its number is old.
//   · THE FOLLOW (主开发 r5868): (1) A GOOD READ LIFTS THE STOP IT PROVES WRONG — a reading understood (a person's press) ends the
//     «not understood» stop, said once; never the stop a started turn sets; no read is added, only a stop this door made ends.
//     (2) EVERY CAUSE THE DOOR NAMES is kept on the record (`unreadCode`): the program not found ('not-installed'), a start that
//     failed ('spawn-failed'), no answer in time ('timeout' — the door's own 30 s bound killed the run), no answer ('no-answer'),
//     an error answer ('error'), signed out ('login-needed'), a turn ('turn-started'), a reading the write path refused
//     ('write-refused'), not understood ('unparsed'). The words a person reads for each are the client's (src/lib/manage-agents.js
//     READ_FAILURE: the row beside the age, and a press's toast) — this door answers the code.
// Answers { ok, status, … } — the route maps it to HTTP. Spawns nothing at require time; no backend-id branch.
const path = require('path');
const { spawn } = require('child_process');
const doorReads = require('../door-reads.js');
const { refusalWords } = require('../usage-cache-write.js');   // r12999: the writer's refusal worded for a journal — handed beside the error (the person's page keeps the error; the door's journaling callers print these)
const { readRow } = require('../harness-settings.js');

const PACE_MS = 60000;
// THE RULING'S OWN ARITHMETIC (the owner's ruling of 2026-12-01: at most one read in five minutes an account): a day holds at most
// 24 h / 5 min = 288 after-turn reads of one account. More is a BUG somewhere upstream — refused here; 主开发 r7315: the fence is SAID
// when it is met, once a day an account, in the journal AND on the account's row (its read record's code `day-fence`: «the automatic
// reads of this account stopped for today») — never a silent stop; a person's press still reads it
const AFTER_TURN_DAY_MAX = Math.floor((24 * 60) / 5);
const TIMEOUT_MS = 30000;
// the key of a vendor's OWN row for its automatic usage reads, in its harness settings table (Antigravity's: antigravity.autoUsageReads)
const AUTO_READS_KEY = 'autoUsageReads';
const STDOUT_CAP = 262144;
// r5799 law 2: the stop's why (the words a person reads are the client's, keyed by the reply's code — r5868 (2))
const UNREAD_WHY = 'its last usage answer was in a shape no capture pins (not understood) — nothing written, never guessed';

/** Run `cmd argv` once with `env`/`cwd`; resolves { code, stdout, stderr, error }. stdin is a closed pipe. */
function runOnce(spawnImpl, cmd, argv, { env, cwd, timeoutMs = TIMEOUT_MS }) {
  return new Promise((resolve) => {
    let child;
    try { child = spawnImpl(cmd, argv, { env, cwd, stdio: ['pipe', 'pipe', 'pipe'] }); } catch (e) { resolve({ code: null, stdout: '', stderr: '', error: e }); return; }
    let stdout = '', stderr = '', error = null, done = false, timedOut = false;
    // ckpt61 cure 2: the error listener before any pipe — a start that fails at once (a full file table) has no pipes and its
    // 'error' queued; a pipe read first threw and the error then found no listener (the hub ended). Its 'close' follows (node's
    // maybeClose), and answers it with the error, as a failed start always did
    child.on('error', (e) => { error = e; });
    const timer = setTimeout(() => { timedOut = true; try { child.kill('SIGKILL'); } catch { } }, timeoutMs);   // r5868 (2): the bound's own kill is named
    if (child.stdin && typeof child.stdin.on === 'function') child.stdin.on('error', () => { });   // 主开发 r9801 (4): its stdin's error held (a child that ended at once); a stand-in child's stdin may hold no events
    try { child.stdin.end(); } catch { }
    if (child.stdout) child.stdout.on('data', (d) => { if (stdout.length < STDOUT_CAP) stdout += d; });
    if (child.stderr) child.stderr.on('data', (d) => { if (stderr.length < 65536) stderr += d; });
    child.on('close', (code, sig) => { if (done) return; done = true; clearTimeout(timer); resolve({ code: sig ? `signal ${sig}` : code, stdout, stderr, error, timedOut }); });
  });
}

/** @param {object} o
 *  @param {object} o.accounts            the accounts store (get, resolveForSpawn)
 *  @param {(id:string)=>object} o.harnessOf  the harness registry's get
 *  @param {object} o.cliCmds             the CLI registry (check)
 *  @param {string} o.cacheDir            data/usage-cache
 *  @param {object} [o.usageWrite]        src/usage-cache-write.js
 *  @param {()=>object} [o.agentEnv]      the agents' env
 *  @param {(k:string)=>any} [o.setting]  a server setting
 *  @param {Function} [o.spawnImpl] @param {()=>number} [o.now] @param {(l:string)=>void} [o.log] */
function createCliUsageDoor({ accounts, harnessOf, cliCmds, cacheDir, usageWrite = require('../usage-cache-write.js'), agentEnv = () => ({ ...process.env }),
  setting = () => null, harnessSetting = null, spawnImpl = spawn, now = Date.now, log = (l) => console.log(l), paceMs = PACE_MS, timeoutMs = TIMEOUT_MS,
  mono = () => performance.now(), countWriter = () => require('../store-writer.js').storeWriter(),
  movingOf = (id) => { try { const J = require('./conversation-move.js').shared(); return J ? J.runningWith(id) : false; } catch { return false; } } } = {}) {   // B-4373 slice 1a (主开发 r10992 Q3, r11128 M4: only while a move of the account RUNS)
  const lastAt = new Map();   // account id → when a person last read it (the once-a-minute pace)
  const inflight = new Map(); // account id → the read in flight (two presses share it)
  /** B-574d U2b (主开发 r18752): who pressed hears whether the reading is on the disk: its landing is waited for, three seconds at the most. An automatic read waits for none */
  const landed = async (read) => {
    const r = await read, F = r && r.ok ? require('../usage-cache-folder.js').knownDir(cacheDir) : null; if (!F || !F.lands) return r;
    const { unsaved, ...body } = r, code = await F.saved(usageWrite.cacheFileName(r.key)); return code ? { ...body, unsaved: code } : body;
  };
  const lastRunMono = new Map();   // account id → the steady clock at its last run in THIS life (law A2: a wall-clock step moves nothing)
  const stopped = new Map();  // account id → why: the judge saw a turn, or an answer it could not read (r5799; a reading understood lifts that one, r5868) — every AUTOMATIC caller stops for that account (law A)
  const saidStop = new Set();   // r5799 law 2: the stops this door SAID in the journal (an answer not understood) — the wall's and the after-turn road's own lines stay quiet about them
  // r5799 law 3: the account's last answer understood or not, on its read record (written only when the mark moves; never awaited)
  const fenceSaid = new Set();   // 主开发 r7315: `${account}|${day}` — the day's fence said once a day an account
  const stampUnreadSaid = new Set();   // 主开发 r7628 (5): an unread count record said once an account
  const noteAnswer = (id, understood, at, code = null) => { try { doorReads.noteDoorAnswer(cacheDir, id, { understood, atMs: at, code: !understood && stopped.get(id) === UNREAD_WHY ? 'unparsed' : code }, { writer: countWriter, log }); } catch (e) { log(`[cli-usage] ${id}: the answer's mark was not kept: ${e.message}`); } };
  async function readOnce(id, a, be, od, caller) {
    const cmd = await cliCmds.check(be, { force: true });
    if (!cmd) { noteAnswer(id, false, now(), 'not-installed'); return { ok: false, status: 409, code: 'not-installed', error: `${harnessOf(be)?.label || be} is not installed on this machine` }; }
    let spawnEnv = null;
    try { spawnEnv = await (typeof accounts.resolveForStart === 'function' ? accounts.resolveForStart(id, be) : accounts.resolveForSpawn(id, be)); } catch (e) { if (e && e.code === 'accounts-wait') return { ok: false, status: 503, code: 'accounts-wait', error: e.message }; if (e && e.code === 'accounts_unread') return { ok: false, status: 503, code: 'accounts_unread', error: e.message }; if (e && /^providers_/.test(String(e.code || ''))) return { ok: false, status: e.code === 'providers_unread' ? 503 : 409, code: e.code, error: e.message }; return { ok: false, status: 409, code: 'login-needed', loginNeeded: true, error: e.message }; }   // the B-f276 family (r2947): a held list is never «sign in again»; (lane lg-providers, r3106 (3)) a held provider list is neither: its held code 503, the two that are no holds 409
    if (!spawnEnv || !spawnEnv.localEnv) return { ok: false, status: 409, code: 'no-account-env', error: 'this account has no spawn environment of its own' };
    const creds = harnessOf(be)?.creds || {};
    const env = { ...agentEnv(), ...spawnEnv.localEnv };
    for (const k of creds.keyEnvVars || []) delete env[k]; // an ambient key would answer for ANOTHER login
    const at = now();
    // THE COUNT FIRST, AND FAIL CLOSED (law A3): the run is counted on disk before anything spawns; a count that could not be
    // written refuses the read by name — an uncounted read would also hold no later one back
    let counted = false;
    try { counted = await doorReads.bumpDoorRead(cacheDir, id, caller, at, { writer: countWriter, log }); } catch (e) { counted = false; log(`[cli-usage] ${be} ${id}: the read count failed: ${e.message}`); }
    if (!counted) { log(`[cli-usage] ${be} ${id}: the read count could not be written — not read (${caller})`); return { ok: false, status: 503, code: 'count-failed', error: 'the read count could not be written — nothing was read' }; }
    lastRunMono.set(id, mono());
    const r = await runOnce(spawnImpl, cmd, od.argv, { env, cwd: od.cwdOf(spawnEnv.localEnv), timeoutMs });
    if (r.error) { noteAnswer(id, false, at, 'spawn-failed'); return { ok: false, status: 502, code: 'spawn-failed', error: `could not run ${path.basename(cmd)}: ${r.error.message}` }; }
    const j = od.judge({ code: r.code, stdout: r.stdout, stderr: r.stderr, measuredAt: at });
    if (j.verdict === 'turn-started') {
      stopped.set(id, j.why);   // ONE stop per account for every automatic caller (the wall's, the after-turn's), until the hub restarts
      log(`[cli-usage] ${be} ${id}: STOP — ${j.why} (nothing written; no automatic read of this account until the hub restarts)`);
      noteAnswer(id, false, at, 'turn-started');
      return { ok: false, status: 502, code: 'turn-started', stopped: true, error: j.why };
    }
    if (j.verdict === 'auth-required') { noteAnswer(id, false, at, 'login-needed'); return { ok: false, status: 409, code: 'login-needed', loginNeeded: true, error: j.why }; }
    // r5868 (2): the door's own bound killed the run — no answer IN TIME, whatever part of one came (a turn still wins above)
    if (r.timedOut && j.verdict !== 'reading') { noteAnswer(id, false, at, 'timeout'); return { ok: false, status: 504, code: 'timeout', error: `${harnessOf(be)?.label || be} gave no answer within ${Math.round(timeoutMs / 1000)} s` }; }
    if (j.verdict === 'unparsed') {   // r5799 law 2: not understood ⇒ the automatic reads stop (once, said once); law 3: the mark kept
      if (!stopped.has(id)) {
        stopped.set(id, UNREAD_WHY); saidStop.add(id);
        log(`[cli-usage] ${be} ${id}: its usage answer was not understood (${j.why}) — nothing written; no automatic read of this account until the hub restarts`);
      }
      noteAnswer(id, false, at, 'unparsed');
      return { ok: false, status: 502, code: 'unparsed', stopped: true, error: `${harnessOf(be)?.label || be} answered in a shape VibeSpace cannot read yet — nothing written, never guessed; its automatic reads stop until an answer is read or the hub restarts` };
    }
    if (j.verdict !== 'reading') { noteAnswer(id, false, at, j.verdict); return { ok: false, status: 502, code: j.verdict, error: j.why }; }
    const set = { ...j.reading, identity: id };
    // the file names its harness (`backend`): its projected buckets must never be lifted as claude's (usage-cache-write)
    // r3285 (2): the door's reading is the CLI's whole usage panel — the vendor's whole statement: after torn bytes it ends the unknown
    const w = usageWrite.writeReading({ cacheDir, key: id, set, extras: { backend: be }, source: od.source, backend: be, wholeStatement: true });
    if (!w || !w.ok) { noteAnswer(id, false, at, 'write-refused'); return { ok: false, status: 500, code: 'write-refused', error: (w && (w.why || (w.errors || []).join('; '))) || 'the write path refused the reading', words: refusalWords(w, id) }; }
    noteAnswer(id, true, at);   // law 3: an answer understood clears the mark
    // r5868 (1): A GOOD READ LIFTS THE STOP IT PROVES WRONG — the «not understood» stop only (a turn's stop stands), said once
    if (stopped.get(id) === UNREAD_WHY) { stopped.delete(id); saidStop.delete(id); log(`[cli-usage] ${be} ${id}: a usage answer was understood — the automatic reads of this account resume`); }
    return { ok: true, status: 200, key: id, shape: j.shape, fetchedAt: set.fetchedAt, limits: set.limits.length, ...(w.unsaved ? { unsaved: w.unsaved } : {}), ...(stopped.has(id) ? { stopped: true } : {}) };
  }
  return {
    PACE_MS: paceMs,
    /** The steady time since this life's last run of the account's CLI (Infinity when none ran in this life). */
    sinceLastRunMs(id) { return lastRunMono.has(id) ? Math.max(0, mono() - lastRunMono.get(id)) : Infinity; },
    /** B-4373 slice 1a (主开发 r10992 Q3): the read of account `id` RUNNING now (its promise — a move waits for it within the door's own
     *  bound, TIMEOUT_MS), or null. An owed after-turn read is not running: it yields to the move (after-turn-read.js). */
    readingNow(id) { return inflight.get(id) || null; },
    /** Why the automatic callers stopped for this account (the judge saw a turn, or an answer it could not read), or null. */
    stoppedWhy(id) { return stopped.get(id) || null; },
    /** r5799 law 2: did this door itself say the account's stop in the journal (an answer not understood)? Then a road says nothing more. */
    stopSaid(id) { return saidStop.has(id); },
    /** ONE reading of account `id`, on a person's press (`person`), a wall its conversation named (`wall`) or the end of a
     *  turn of its conversations (`afterTurn`); else refused. */
    async read(id, { person = false, wall = false, afterTurn = false } = {}) {
      const caller = person ? 'person' : wall === true ? 'wall' : afterTurn === true ? 'afterTurn' : null;
      if (!caller) return { ok: false, status: 403, code: 'agent_forbidden', error: 'human-triggered only' };
      const a = accounts.get(id);
      { const lh = (() => { try { return typeof accounts.held === 'function' ? (accounts.held() || null) : null; } catch { return { code: 'held-unknown' }; } })(); if (lh) return { ok: false, status: 503, error: 'the accounts list could not be read — try again once it reads', code: 'accounts_unread' }; }   // r3044 (5): the list UNREAD is not «unknown account»
      if (!a) return { ok: false, status: 404, code: 'unknown-account', error: 'unknown account' };
      const be = a.backend || 'claude';
      const od = harnessOf(be)?.quota?.onDemand;
      if (!od || typeof od.judge !== 'function' || !Array.isArray(od.argv)) return { ok: false, status: 400, code: 'no-reading', error: `${harnessOf(be)?.label || be} declares no on-demand usage reading` };
      if (caller === 'wall' && od.onWallSignal !== true) return { ok: false, status: 400, code: 'no-wall-read', error: `${harnessOf(be)?.label || be} declares no reading on a usage wall` };
      if (caller === 'afterTurn' && od.afterTurn !== true) return { ok: false, status: 400, code: 'no-after-turn-read', error: `${harnessOf(be)?.label || be} declares no reading after a turn` };
      // 主开发 r7628 (5): A STAMP NOT READ IS «NOT READ», NEVER «NO STAMP» — the account's read count could not be read (not «no such file»): its
      // floor and its day's count are unknown, so the AUTOMATIC callers are refused by name, said once; a person's press is never refused by it
      if (caller !== 'person') { const ur = typeof doorReads.unreadOf === 'function' ? doorReads.unreadOf(cacheDir, id) : null; if (ur) { if (!stampUnreadSaid.has(id)) { stampUnreadSaid.add(id); log(`[cli-usage] ${be} ${id}: the count of this account's reads could not be read (${ur.code}) — no automatic read until it reads; a person's Re-check still reads (and writes it again)`); } return { ok: false, status: 503, code: 'stamp-unread', error: `the count of this account's reads could not be read (${ur.code}) — no automatic read until it reads` }; } }
      if (caller !== 'person' && stopped.has(id)) return { ok: false, status: 409, code: 'stopped', error: `the automatic reads of this account stopped: ${stopped.get(id)}` };
      if (caller === 'afterTurn') {
        const today = doorReads.todayOf(doorReads.readDoorReads(cacheDir, id), now());
        if (today.afterTurn >= AFTER_TURN_DAY_MAX) {
          const day = `${id}|${new Date(now()).toDateString()}`;
          if (!fenceSaid.has(day)) { fenceSaid.add(day); log(`[cli-usage] ${be} ${id}: the automatic reads of this account stopped for today — ${today.afterTurn} after-turn reads already, the ruling allows ${AFTER_TURN_DAY_MAX} (a BUG upstream); a person's press still reads it`); noteAnswer(id, false, now(), 'day-fence'); }
          return { ok: false, status: 429, code: 'day-fence', error: `the automatic reads of this account stopped for today: ${today.afterTurn} after-turn reads, the ruling allows ${AFTER_TURN_DAY_MAX}` };
        }
      }
      // THE ROW OF THE VENDOR WHOSE ACCOUNT IT IS (lane usage-predict, 2026-11-16 — the owner looked at the quota row and asked
      // «fable是antigravity吗？»: ONE row, Claude's, governed Antigravity's reads too). A vendor whose reads answer to an instance
      // row (`quota.readsRow` — Claude's accounts.onDemandQuotaRefresh) is refused here while that row is off, a person's press
      // included: «Off (never contact Anthropic)» is a promise, and this door is its last fence. Every other vendor answers to its
      // OWN row: an automatic read (a wall, a turn's end) asks `autoUsageReads` of the account's harness table; a person's
      // press asks no row. A harness that declares an automatic read and has no such row is refused BY NAME — fail closed: a later
      // harness gets no automatic read without a row of its own. Each row varies alone.
      const h = harnessOf(be) || {};
      if (h.quota && typeof h.quota.readsRow === 'string') {
        let mode = 'manual'; try { mode = setting(h.quota.readsRow) || 'manual'; } catch { }
        if (mode === 'off') return { ok: false, status: 403, code: 'refresh-off', error: 'on-demand usage refresh is turned off in Settings' };
      } else if (caller !== 'person') {
        const tbl = h.settings && Array.isArray(h.settings.rows) ? h.settings : null;
        const row = tbl ? tbl.rows.find((r) => r && r.key === AUTO_READS_KEY) || null : null;
        if (!row) return { ok: false, status: 403, code: 'no-auto-reads-row', error: `${harnessOf(be)?.label || be} has no row of its own for automatic usage reads in Settings — none runs without one` };
        // the typed read (readRow: a row holding NO value follows its `unsetFollows` — Antigravity's, Claude's Off — so an Off the
        // person chose survives a road that drops the key: a tab from before a restart saving its whole settings, an older import)
        let v = 'off';   // an unreadable row reads as off (fail closed)
        try { v = typeof harnessSetting === 'function' ? harnessSetting(be, AUTO_READS_KEY) : readRow(tbl, row, setting); } catch { v = 'off'; }
        if (v === 'off' || v === false) {
          let own; try { own = setting(`${tbl.prefix}.${AUTO_READS_KEY}`); } catch { own = undefined; }
          const follows = (own === null || own === undefined) && row.unsetFollows ? ` — it holds no value of its own, and ${row.unsetFollows.setting} is ${row.unsetFollows.when}` : '';
          return { ok: false, status: 403, code: 'auto-reads-off', error: `${harnessOf(be)?.label || be}'s automatic usage reads are off in Settings (${tbl.prefix}.${AUTO_READS_KEY}${follows})` };
        }
      }
      if (inflight.has(id)) return caller === 'person' ? landed(inflight.get(id)) : inflight.get(id);
      // B-4373 slice 1a (主开发 r10992 Q3, r11128 M4): no usage read of an account STARTS while a move off or onto it RUNS (a read names no conversation)
      if (movingOf(id)) return { ok: false, status: 409, code: 'account-moving', error: 'a conversation is being moved off or onto this account — its usage is read once the move has ended' };
      const since = now() - (lastAt.get(id) || -Infinity);
      if (since < paceMs) return { ok: false, status: 429, code: 'throttled', throttled: true, retryInMs: paceMs - since, error: 'read less than a minute ago' };
      lastAt.set(id, now());
      const p = readOnce(id, a, be, od, caller).finally(() => inflight.delete(id));
      inflight.set(id, p);
      return caller === 'person' ? landed(p) : p;
    },
  };
}

module.exports = { createCliUsageDoor, PACE_MS, TIMEOUT_MS, AFTER_TURN_DAY_MAX, AUTO_READS_KEY };
