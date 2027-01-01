'use strict';
/**
 * THE ONE LINE OF RESUMES NOBODY PRESSED — ORCH (the manager design's piece 4, 主开发 2026-11-17). The hub's single line; the
 * arithmetic is PURE src/resume-line.js. `start(entry)` runs one resume (conversation-ops' resume verb: inbox-reopen's headless
 * create — the page's own resume road, nothing sent); each next entry starts when a start before it ENDED (created, refused,
 * failed — any end, a throw included: the place frees and the line moves). At most MAX_STARTS at a time. A person's own resumes
 * never enter it (a page paces its own: src/lib/resume-pacer.js) — the line paces the resumes NOBODY PRESSED.
 * ONE START HAS A BOUND (主开发's must 4): a start that has not answered in `startBoundMs` (START_BOUND_MS) frees its place, says
 * one named line and answers its asker with the reason — a bound on one start, never an idle clock; a late answer is dropped
 * (inbox-reopen's in-flight map still keeps one conversation from starting twice).
 * `ready` (a promise): nothing starts before it settles — server.js resolves it once the boot ADOPTED the live sessions, the
 * keepers' re-adopted ones included (its 8 s re-adoption settled, resolved or thrown), so a resume never races the adoption of a
 * conversation still running.
 *
 * THE JOIN'S CONTRACT (for every road that enters this line — the verb now, a delivery's wake later): a submit for a conversation
 * already running or waiting in line does NOT start it again — it answers `joined: true` and the SAME result promise as the entry
 * already there: that entry's start answer, in THAT entry's shape (a resume's {ok, sessionId, …}, a wake's own run answer). A
 * joining asker therefore never reads the answer as its own: when the join's end comes it RE-LOOKS at the conversation (is it
 * live now? what do its facts say?) and acts on that. One alone goes beside an entry of its conversation: a start of its own (`payload.run`) where that entry RESTS.
 * createResumeLine({ start, ready, startBoundMs }) → { submit({target, by, payload}), state() }.
 *   submit — `payload` rides to `start(entry)` (the resume's cwd, host and asker)
 *          → { ok:true, position (0 = started now), joined (the conversation was already in line), result: Promise<start's answer> }
 *          `payload.over(answer)` is called when that start has ended, late or not, and with no answer each time it goes to rest: what its asker held for it (a place) is free again; `yet` takes it anew
 *          | { ok:false, code:'line_full', count } (one asker's waiting resumes past PER_ASKER_MAX).
 * startThrough(road) → the hub's `start`: road.reopen (inbox-reopen's reopen, bound by server.js once built) with the entry's
 *   conversation key, folder and host, asked by the entry's actor; no road yet ⇒ refused by name. `rests: true` beside a refusal: it is none, the entry RESTS in line and
 *   is asked again (src/resume-line.js restsNow). Who awaits its answer hears that at once, and the line's next answer is a new promise's: nobody waits as long as it rests.
 * sidecarNameOf(kept) / keptFacts(kept, sidecar) → an ended conversation's facts for the verdict (below) — THE READER of the kept
 *   record; its WRITER is piece 3's (lane conversation-facts: an end's record, written after the kill — 主开发's ruling 14:51Z).
 * factsReaderOver({buffersDir, road, readJson}) → the verb's `resumeFactsOf(key)` — `road.kept` = boot-restore keptRecordOf (bound
 *   by server.js), `readJson(path)` = the wiring's async reader (this module reads no file itself).
 */
const path = require('path');
const L = require('../resume-line.js');
const { programRowsOf } = require('../queue-chips.js'); // PURE
const { carry } = require('./trail.js');   // who asked, for a start whose turn comes later

function createResumeLine({ start, ready = null, maxStarts = L.MAX_STARTS, perAskerMax = L.PER_ASKER_MAX, startBoundMs = L.START_BOUND_MS, againMs = L.AGAIN_MS, log = console.log,
  setTimer = (fn, ms) => { const t = setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; }, clearTimer = (t) => clearTimeout(t) } = {}) {
  const line = L.emptyLine();
  let open = !ready;
  if (ready) Promise.resolve(ready).then(() => { open = true; pump(); }, (err) => log(`[resume-line] the boot gate failed: ${(err && err.message) || err} — the line stays shut`));
  const ends = new Map(); // entry id → { promise, resolve } — every asker of one conversation hears the same end
  const overs = new Map();   // entry id → what each asker is owed once its start has REALLY ended, the bound or not (`payload.over`: the place a key's limit gave it, row B-5418)
  let seq = 0;

  function pump() {
    if (!open) return;
    for (const e of L.takeStartable(line, { maxStarts })) {
      let settled = false, timer = null;
      const end = (r, late) => {
        if (settled) { if (late) log(`[resume-line] ${e.target}: its start answered after its bound — dropped (${(r && r.ok) ? 'it started' : (r && r.why) || 'refused'})`); return; }
        settled = true;
        if (timer) clearTimer(timer);
        L.finished(line, e.id);
        if (r && r.ok === false) log(`[resume-line] ${e.target}: did not start — ${String(r.why || 'no reason given').slice(0, 300)}`);
        const d = ends.get(e.id); ends.delete(e.id);
        if (d) d.resolve(r);
        try { pump(); } catch (err) { log(`[resume-line] the line could not move on: ${err.message}`); }
      };
      if (Number.isFinite(startBoundMs) && startBoundMs > 0) {
        timer = setTimer(() => {
          const why = `the start did not answer in ${startBoundMs >= 1000 ? Math.round(startBoundMs / 1000) + ' s' : startBoundMs + ' ms'} — its place in line is freed`;
          end({ ok: false, code: 'start_bound', why });   // a CODE beside the words: an asker tells the bound apart by it (piece 7's late rest)
        }, startBoundMs);
      }
      const as = (e.payload && e.payload.as) || ((fn) => fn());   // (whoever asked for it, not whoever's start made room for it: the book of decisions)
      Promise.resolve()
        .then(() => as(() => start(e)))
        .then((r) => r, (err) => ({ ok: false, why: (err && err.message) || String(err) }))
        .then((r) => {
          const owed = overs.get(e.id) || [], tell = (end) => { for (const f of owed) { try { f(end); } catch (err) { log(`[resume-line] ${e.target}: what its asker is owed at the end failed: ${(err && err.code) || 'an error'}`); } } };
          if (r && r.ok === false && r.rests === true && !settled) {   // no refusal yet: it rests in line, and what was held for it is free meanwhile
            settled = true; if (timer) clearTimer(timer);
            const why = String(r.why || r.code), d = ends.get(e.id); ends.delete(e.id);
            if (!(e.said = e.said || []).includes(r.code)) { e.said.push(r.code); log(`[resume-line] ${e.target}: its turn came and it cannot start now (${why.slice(0, 300)}): it waits in line and is asked again every ${Math.round(againMs / 1000)} s`); }
            L.putBack(line, e.id); tell(); setTimer(() => { L.rested(line, e.id); pump(); }, againMs); if (d) d.resolve({ ok: false, code: r.code, why, rests: true }); pump(); return;
          }
          overs.delete(e.id); end(r, true); tell(r); });
    }
  }

  function submit({ target, by = null, payload = null } = {}) {
    if (payload && !payload.as) payload.as = carry();
    const id = 'resume-' + (++seq);
    const q = L.enqueue(line, { id, target: String(target || ''), by, payload }, { perAskerMax });
    if (!q.ok) return { ok: false, code: q.code, count: q.count };
    // who joins one that waits brings a right of its own: the start asks each in turn (startThrough), so the first asker's end is not the second's
    if (q.joined && payload && typeof payload.yet === 'function') { const e = line.waiting.find((x) => x.id === q.id); if (e && e.payload && typeof e.payload.yet === 'function') (e.payload.also = e.payload.also || []).push(payload); }
    if (payload && typeof payload.over === 'function') overs.set(q.id, [...(overs.get(q.id) || []), payload.over]);
    let d = ends.get(q.id);
    if (!d) { let resolve; const promise = new Promise((r) => { resolve = r; }); d = { promise, resolve }; ends.set(q.id, d); }
    pump();
    return { ok: true, position: L.positionOf(line, q.id), joined: !!q.joined, result: d.promise };
  }

  function state() { return { running: line.running.length, waiting: line.waiting.length, open }; }

  return { submit, state };
}

/** The name of a kept record's wrapper sidecar (BUFFERS_DIR/<name>.json): its webui id as boot-restore names it — meta.webuiSessionId,
 *  else sess-<n> of cw-<n>; a name that is not a plain file name ⇒ null (never read). */
const plainName = (n) => typeof n === 'string' && /^[A-Za-z0-9._-]+$/.test(n) && !n.includes('..');
function sidecarNameOf(k) {
  if (!k || !k.meta) return null;
  const n = k.meta.webuiSessionId || ('sess-' + String(k.sockFile || '').replace(/^cw-/, '').replace(/\.orphan$/, ''));
  return plainName(n) ? n : null;
}

/** A goal as a record STATES it (主开发's must 1: «no goal stated» is not «no goal»): `src` names the goal only when it HOLDS the key
 *  (`goal` or `goalStatus` — the codex wrapper writes them only after its goal read succeeded; a sidecar that never heard is
 *  silent) → 'active' | 'none' | 'unknown'. */
const GOAL_DONE = new Set(['complete', 'paused', 'cleared']);
function statedGoal(src) {
  if (!src || typeof src !== 'object' || !(Object.hasOwn(src, 'goal') || Object.hasOwn(src, 'goalStatus'))) return 'unknown';
  const status = src.goalStatus || (src.goal ? 'active' : null);
  return status === 'active' ? 'active' : (status == null || GOAL_DONE.has(status)) ? 'none' : 'unknown';
}
/** The thread queue a record STATES — only when the queue was really READ (主开发's ruling 14:51Z: the codex wrapper starts its
 *  sidecar with an empty `queue` before any thread/queue/list answered, so an empty list alone is no fact): an end's record says
 *  `queueRead: true` with its `queueCount`; a wrapper's sidecar carries `queueReadAt` (when a fresh list answered) beside `queue`.
 *  → the count, or null (not read: unknown) */
function statedQueue(src, { ended = false } = {}) {
  if (!src || typeof src !== 'object') return null;
  if (ended) return src.queueRead === true && Number.isInteger(src.queueCount) && src.queueCount >= 0 ? src.queueCount : null;
  return Number.isFinite(src.queueReadAt) && Array.isArray(src.queue) ? programRowsOf(src.queue).length : null;   // B-b79a: a row that waited with the wrapper ended with it
}
/** An end's record states its goal by `goalStated` (true only when the sidecar HELD the goal keys) and `goalStatus`. */
const endGoal = (at) => (at && at.goalStated === true ? statedGoal({ goalStatus: at.goalStatus == null ? null : at.goalStatus }) : 'unknown');

/** An ENDED conversation's facts for the resume verb, from its KEPT RECORD (`k` = boot-restore keptRecordOf: {sockFile, meta, id}).
 *  THE RECORD'S CONTRACT (主开发 14:51Z, piece 3 writes it): an END's record — reason «ended», `endedBy`, the time — carries
 *  `meta.endFacts` {goalStated, goalStatus, queueRead, queueCount} and the mode / folder / machine as of the end; a boot's record
 *  (a dead socket retired, «dead-socket-at-boot») reads its wrapper's sidecar (`wm`, the parsed sidecarNameOf(k) file, or null). The goal: 'active' | 'none' (STATED none only) | 'unknown'; the queue: its stated length or
 *  null; the timer mark is the design's one-way CLI timer mark (`meta.cliTimerMark` — NOTHING WRITES IT YET, so it cannot refuse
 *  today); the mode the wrapper's 'chat' else the meta's (boot-restore's own rule, default 'terminal'). What the record cannot
 *  say is UNKNOWN, never «none». */
function keptFacts(k, wm = null) {
  if (!k || !k.meta) return { goal: 'unknown', queue: null, timerMark: null, mode: null, cwd: null, hostId: null, permission: null, tools: null, beforePlan: null, openedIn: '', kept: false, run: null, stopReason: null, stoppedAt: null, closedAt: null, endedBy: null, accountId: null, afterError: null, deadFacts: null, byItself: null };
  const m = k.meta;
  const at = m.endFacts && typeof m.endFacts === 'object' ? m.endFacts : null;
  if (!wm || typeof wm !== 'object') wm = null;
  return { goal: at ? endGoal(at) : statedGoal(wm), queue: at ? statedQueue(at, { ended: true }) : statedQueue(wm), timerMark: m.cliTimerMark === true ? true : null,
    mode: at ? (at.mode || m.mode || 'terminal') : (wm && wm.mode === 'chat') ? 'chat' : (m.mode || 'terminal'),   // an end's facts carry the mode, folder and machine as of the end
    cwd: (at && at.folder) || m.cwd || null, hostId: (at && at.machine) || m.host || null, kept: true, ended: !!at,
    ofTeam: !!m.openedMode && m.openedMode.ofTeam === true,   // whoever may in a team opened it (row B-5418)
    asksEach: !!m.openedMode && !!m.openedMode.asks,   // a key whose chats ask at each step opened it (row B-36ef U3)
    openedIn: L.openedIn(m.openedMode, m.permissionMode),   // the word its opening, which named none, had for that; '' where it was moved since (r16227 (4))
    // the permission mode it ran in, as the hub last knew it ('': the record says that none was named; null: it says nothing of it — an older record, or a start that
    // brought it back with none named and ended before its program said the mode: Antigravity's may hold one of its own)
    permission: typeof m.permissionMode === 'string' ? m.permissionMode : 'permissionMode' in m && !(m.openedMode && m.openedMode.unsaid) ? '' : null,
    tools: m.toolPick && typeof m.toolPick === 'object' ? m.toolPick : null,   // …and the sandbox, the approval or the tools it was started with beside that mode (row B-5418)
    beforePlan: m.permissionMode === 'plan' && m.beforePlan && typeof m.beforePlan === 'object' ? m.beforePlan : null,   // …and what it was in before the plan it ended in (row B-4e07)
    run: typeof m.webuiSessionId === 'string' && m.webuiSessionId ? { id: m.webuiSessionId, at: Number(m.createdAt) || 0 } : { id: 'sess-' + String(k.sockFile || '').replace(/^cw-/, '').replace(/\.orphan$/, ''), at: 0 },   // 主开发 r16359: WHICH run ended, and its start: a delivery's start names it (a record that does not say: its socket's, which nothing knows, so that start takes the narrower road)
    // the manager design's piece 7 reads HOW it ended and WHO pays through this ONE reader (never a second parse): the record's
    // reason (none = a restart's — boot-restore's own default), its instant (`stoppedAt`: of the run it is of; `closedAt`: of the end written on it, a later one where that was another run's: boot-restore lastRanOf), piece 3's endedBy {kind, actorId, name}, the account
    stopReason: m.stopReason || null, stoppedAt: Number((m.lastRan || m).stoppedAt) || null, closedAt: Number(m.stoppedAt) || null, endedBy: m.endedBy && typeof m.endedBy === 'object' ? m.endedBy : null, accountId: m.accountId || null,
    afterError: m.afterError && typeof m.afterError === 'object' ? m.afterError : null,   // B-882d: an exit after the vendor's error — its words, its code, its count
    byItself: m.byItself && typeof m.byItself === 'object' ? m.byItself : null,   // B-882d's wider gap: HOW it ended by itself (its code, its signal, or «not known»; when)
    deadFacts: m.deadFacts === 'unread' ? 'unread' : null };   // B-882d r7847 (b): a dead run whose own facts could not be read — «not known» to the wake road
}

/** The verb's facts of an ended conversation: its kept record (an end's carries the facts as of the end — piece 3 writes it) and,
 *  for a boot's record, its wrapper's sidecar. `unread: true`: one of the two is there and could not be read just now, so what these facts do not say is not known
 *  (not there, or its bytes say nothing: that is an answer) */
function factsReaderOver({ buffersDir, road, readJson }) {
  return async (sessionKey) => {
    let unread = false; const missed = (e) => { if (e && e.code && e.code !== 'ENOENT') unread = true; return null; };
    let k = null; try { k = road && typeof road.kept === 'function' ? await road.kept(sessionKey) : null; } catch (e) { k = missed(e); }
    const name = k && k.meta && k.meta.endFacts ? null : sidecarNameOf(k);
    let wm = null; if (name) { try { wm = await readJson(path.join(buffersDir, name + '.json')); } catch (e) { wm = missed(e); } }
    return { ...keptFacts(k, wm), ...(unread ? { unread: true } : {}) };
  };
}

function startThrough(road) {
  return async (e) => {
    const first = e.payload || {}; let p = null, no = null;   // `yet`: what allowed it when it was asked, asked again now that its turn has come; of several askers the first that still may starts it, by its own judgement
    for (const x of [first, ...(first.also || [])]) { const r = typeof x.yet === 'function' ? await x.yet() : null; if (!r) { p = x; break; } if (r.ok === true) return r; no = no && !L.restsNow(r) ? no : r; }
    // (`ok: true`: what they wait for is so already, the conversation runs: that is the end of it, and no refusal)
    if (!p) return { ok: false, code: no.code, why: no.why, ...(L.restsNow(no) ? { rests: true } : {}) };   // (one of them cannot be answered now: it is asked again, no refusal yet)
    if (!road || typeof road.reopen !== 'function') return Promise.resolve({ ok: false, why: 'this server cannot resume conversations yet (still booting) — try again in a moment' });
    return (p === first || !p.as ? (fn) => fn() : p.as)(() => road.reopen({ sessionKey: e.target, cwd: p.cwd || '', hostId: p.hostId || undefined }, { by: p.actBy || null, judged: p.judged || null, byKey: p.byKey === true, still: p.still || null, leave: p.leave || null }));   // (`still`: its asker's last word, asked by the reopen itself, and `leave`, what its key says of the start by then)   // `judged` {permission}: a KEY's resume starts in the mode its limits judged
  };
}

/** ONE LINE TO WHOEVER WAS TOLD «QUEUED», WHERE THE RESUME ENDED WITHOUT A START (主开发 r16921 (2)). It waits for the asker's next turn (the stash): no turn of its own, nothing billed. `asker` = { id, at }: what the
 *  conversation that asked was called then. IT IS TOLD, AND NOBODY ELSE (r17863): by what it is called now (src/server/stored-by.js doersNow, leftFor), never by what its window shows by then; one that has gone from its
 *  window hears it when it is back. `e` = { key, code, why }: the other conversation by its id alone (its name is for the person: B-119d). `why` may quote a program's words, so it passes the one belt, as a
 *  line. A line that could not be kept is said in the journal */
const TOLD_FROM = 'VibeSpace resumes';   // src/notification-senders.js lists it
const unstartedWords = ({ key, code = null, why = null }) => { const line = (s, max) => require('../peer-text.js').toAgentText(String(s), { kind: 'line', max });
  return `The resume of vibespace://conversation/${line(key, 200)} that was waiting its turn did not start${code ? ` (${line(code, 60)})` : ''}${why ? `: ${line(why, 400)}` : ''}. It is not in the line any more: ask again if it is still wanted.`; };
const tellAskerOver = ({ deliver = () => null, namesNow = null, now = Date.now, log = console.log } = {}) => (asker, e) => {
  const d = deliver(); if (!asker || !asker.id || !d || typeof d.stashFor !== 'function') return;
  const SB = require('./stored-by.js'), filed = { id: String(asker.id), at: Number(asker.at) || 0 }, to = SB.leftFor(SB.doersNow(namesNow, [filed])[0], filed, now());
  const st = d.stashFor(to.conv, { ...to.stands, source: 'agent', kind: 'notification', fromName: TOLD_FROM, text: unstartedWords(e) }); if (st && st.stored === false) log(`[resume-line] ${e.key}: that it did not start is kept for its asker in memory only (${st.why || 'not on disk'})`);
};

module.exports = { tellAskerOver, createResumeLine, startThrough, keptFacts, sidecarNameOf, statedGoal, statedQueue, factsReaderOver };
