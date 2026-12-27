'use strict';
// A WALL THE STREAM NAMES IS A READING — the road (lane agy-wall-signal; the owner 2026-11-02: «antigravity会话撞墙了但是
// 用量一直没刷新出来，一直显示0%，我刚才手动刷新才刷出来»). Every quota contract has two halves: the on-demand read is the
// PERSON's (a Re-check), the signal is the STREAM's. A harness whose `quota.signalFromStream` answers a typed wall
// ({source:'stream', kind:'exhausted', limitId, window, usedPct, resetsAt, measuredAt}) has it written HERE, for the
// conversation's own ACCOUNT (`_accountId` — its login; the machine's own login has no account row to write), through
// THE ONE write path (src/usage-cache-write.js writeCacheObject: per limit, per window, the newest measurement wins — a
// measured reading taken after the wall replaces its 100 %, and a wall never overwrites a newer one).
// THE ONE-SHOT (the owner's ruling «A», 2026-11-02): where the descriptor declares `onDemand.onWallSignal`, the wall fires
// ONE on-demand read of that account (src/server/cli-usage-door.js: the judge, the minute's pace and the setting exactly
// as for a press) — once per account per wall (account, limit, reset), only for a LIVE wall record, never retried; the
// judge's 'turn-started' disarms it for that account until the hub restarts. No timer anywhere: the event is the wall.
// The consumer is told the room sentence's facts (`wallRoom`: another limit of the account whose WEEKLY window is read —
// the display verdict 'read', never a reset since, never a guess — under 90 %); the wall notice carries them to the chat.
const fs = require('fs');
const path = require('path');
const SIDE_FACTS = require('./side-facts.js');
let HARNESSES = null;   // r6398 (b): the harnesses' own limit-signal fact, loaded at the first attach / config / prompt_start (never at this module's load)
const harnessesOf = () => HARNESSES || (HARNESSES = require('../harnesses'));   // r6050: the hub's sidecar reader holds it in memory (loaded once here, never inside the wall's road)
const quotaModel = require('../quota-model.js');
const doorReads = require('../door-reads.js');
const { journalWordOf } = require('../account-pool-auto.js');   // r12999 (B-ae8c): the journal names an account by its code word, never a key that may hold an address
const { refusalWords } = require('../usage-cache-write.js');   // r12999: the writer's refusal worded for a journal (never its returned why)

const LIVE_MS = 5 * 60 * 1000;   // a wall stamped longer ago is history (a replayed record): written, never a trigger
const SAME_RESET_S = 60;         // one wall said again (a retry on it, a re-attach) states its reset to within a second or two
const ROOM_MAX_PCT = 90;         // another group «has room» under this
const SIDECAR_CAP = 256 * 1024;  // a wrapper sidecar is a few KB; anything bigger is not read (r4: the read is sync)
// r6160 (2): an OLD wrapper writes its side file at each turn's START, 200 ms after it marks the turn (scheduleMeta) — the first turn of a
// restarted process has its model on disk by then; the copy is read again this long after that turn's prompt_start.
// THE PREMISE (r6398 (c)): the restarted process's agy init — its first words, which set agy.model in the wrapper's memory — comes BEFORE
// that turn-start write; an init later than it leaves the file on the previous model, which the release's read at the wall read too
const TURN_WRITE_MS = 400;

/** THE SESSION'S OWN MODEL FACT (r2: the consumer's engine accessor may be absent — a road tested only against a stubbed
 *  engine key is not wired): the lock, the newest pick, the spawn model — the pool engine's own ladder minus the served
 *  model (no ACP consumer notes one). */
function ownModelOf(s) { return (s && s._modelLocked && s._lockedModel) || (s && s._pickedModel) || (s && s._spawnModel) || null; }
/** THE LOCK, TOLD (lane fable-52-cli-321 F1 — the multi-client law: a persistent change reaches the other clients live): the
 *  frame every client of the conversation gets the moment the lock or its target moves, whoever moved it — a Lock / Unlock
 *  press, a pick under the lock (ws-handler), the parse's target-less latch and its alias → full-id upgrade. Its data are the
 *  attach status's own two fields; the bar takes them through applyStatus. A bundle that does not know the subtype ignores it. */
function lockFrame(s, id) { return { type: 'msg', sessionId: id, op: 'meta', subtype: 'model-lock', data: { modelLocked: !!(s && s._modelLocked), lockedModel: (s && s._lockedModel) || null, lockedContext: (s && s._lockedContext) || null } }; }
/** THE WRAPPER'S OWN SIDECAR (r3's rung, bounded in r4): `<dir>/<webui id>.json` — local-only (the id is the hub's own; a
 *  path that resolves outside `dir` is refused), at most SIDECAR_CAP bytes (a bigger file is skipped by name), read only
 *  for a WALL record. → the parsed object, or null. */
/** r6050 (e) (lane hub-loop-stalls, 主开发 r6052): THE HUB's READER — the same sidecar, the same bounds (its own id, never outside the
 *  folder; over the cap never read), answered FROM MEMORY (src/server/side-facts.js): the wall's road is synchronous, so the file is read
 *  off the loop for the next wall and never here (none yet: the model's next witness answers, as for an unreadable sidecar) */
function sidecarFileOf(dir, session, log) {
  const id = session && typeof session._webuiId === 'string' ? session._webuiId : '';
  if (!id || !dir) return null;
  const root = path.resolve(dir), f = path.resolve(root, id + '.json');
  if (path.dirname(f) !== root) { log(`[stream-wall] the wrapper sidecar of ${JSON.stringify(id)} resolves outside ${root} — not read`); return null; }
  return f;
}
function heldWrapperSidecar(dir, session, { log = (l) => console.log(l) } = {}) {
  const f = sidecarFileOf(dir, session, log);
  return f ? SIDE_FACTS.heldSideFile(f) : null;
}
/** r6160 (2) (主开发): THE HELD COPY IS THE RUNNING PROCESS's OWN OR NONE. PRIMED when the hub attaches the conversation's records (the
 *  boot's restore, a spawn: session-stdout's consumer) — one read off the loop, so the first wall after a hub start has it; RENEWED at the
 *  first turn of a process the wrapper started again (its config record, then that turn's prompt_start): dropped, and read afresh after
 *  the wrapper's own turn-start write. → the read's promise | null */
function primeWrapperSidecar(dir, session, { log = (l) => console.log(l) } = {}) {
  const f = sidecarFileOf(dir, session, log);
  return f ? SIDE_FACTS.loadSideFile(f) : null;
}
function renewWrapperSidecar(dir, session, { afterMs = TURN_WRITE_MS, log = (l) => console.log(l) } = {}) {
  const f = sidecarFileOf(dir, session, log);
  return f ? SIDE_FACTS.renewSideFile(f, { afterMs }) : null;
}
function readWrapperSidecar(dir, session, { log = (l) => console.log(l), cap = SIDECAR_CAP } = {}) {
  const id = session && typeof session._webuiId === 'string' ? session._webuiId : '';
  if (!id || !dir) return null;
  const root = path.resolve(dir), f = path.resolve(root, id + '.json');
  if (path.dirname(f) !== root) { log(`[stream-wall] the wrapper sidecar of ${JSON.stringify(id)} resolves outside ${root} — not read`); return null; }
  let st = null; try { st = fs.statSync(f); } catch { return null; }
  if (!st.isFile()) return null;
  if (st.size > cap) { log(`[stream-wall] the wrapper sidecar ${f} is ${st.size} bytes — over the ${cap}-byte cap, not read`); return null; }
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; }
}
/** ONE wall said twice (the notice + its prompt_end, 2 ms apart): the same limit and window, and the same prompt or
 *  within 2 s of each other. */
function sameWall(a, b) {
  if (!a || !b || a.limitId !== b.limitId || a.window !== b.window) return false;
  if (a.promptId && b.promptId && a.promptId === b.promptId) return true;
  return Math.abs(Number(a.measuredAt) - Number(b.measuredAt)) <= 2000;
}
/** The room sentence's facts: the limit (not the walled one) whose weekly window the display verdict READS (quota-model
 *  windowDisplay — the ring's own words) with the least used, if under 90 %; else null. PURE. */
function roomOf(limits, walledId, nowMs) {
  let best = null;
  for (const l of Array.isArray(limits) ? limits : []) {
    if (!l || l.limitId === walledId) continue;
    const w = quotaModel.windowOfKind(l, '7d');
    const v = w ? quotaModel.windowDisplay(w, nowMs) : null;
    if (!v || v.state !== 'read' || typeof v.usedPct !== 'number' || !Number.isFinite(v.usedPct) || v.usedPct >= ROOM_MAX_PCT) continue;
    if (!best || v.usedPct < best.usedPct) best = { name: String(l.name || l.limitId), usedPct: Math.round(v.usedPct) };
  }
  return best;
}
/** The room as its own chat line (when it is known only after the one-shot's reading): the English the record keeps;
 *  the client says it in the UI's language from `wallRoom`. */
function roomNotice(room) {
  return { type: 'acp', kind: 'notice', level: 'info', noticeKind: 'usage-wall-room', ts: new Date().toISOString(), wallRoom: room,
    text: `${room.name}: weekly limit ${room.usedPct} % used — switch this conversation's model to continue` };
}

function createStreamWallRoad({ harnessOf, cacheDir, usageWrite = require('../usage-cache-write.js'), shownOf = null, door = null, wrapperMetaOf = null, wrapperMetaPrime = null, wrapperMetaRenew = null, now = Date.now, log = (l) => console.log(l) } = {}) {
  const lastWall = new WeakMap();   // session → the wall it last wrote (the notice and its prompt_end are ONE wall)
  const restarted = new WeakSet();  // r6160 (2): sessions whose wrapper said it starts its process again (config) since their last turn began
  const lastModel = new WeakMap();  // session → the model the stream last named (agy's `usage` record)
  const fired = [];                 // the one-shot's ledger for the hub's life: { key, limitId, resetsAt }
  const disarmed = new Map();       // account → why (the judge saw a turn: no more one-shots until the hub restarts)
  const said = new Set();
  const once = (k, line) => { if (!said.has(k)) { said.add(k); log(line); } };
  const quotaOf = (be) => { try { return harnessOf(be)?.quota || null; } catch { return null; } };
  // B-54e3 U1b: what the account's reading says for a WORD or for «read since this wall» — from the folder's kept reply (the engine's
  // shownUsageCache: the hub writes these readings itself, and its writes are in it at once); the base a wall is written over is its write's own look at the file
  const shown = (key) => (typeof shownOf === 'function' ? shownOf(key) : usageWrite.readCacheObject(cacheDir, key));

  /** THE ONE-SHOT: one on-demand read of account `key` for this wall (the door's own gates apply). */
  function readOnce(key, sig, say) {
    if (disarmed.has(key)) { once('disarmed|' + key, `[stream-wall] ${journalWordOf(key)}: the wall re-check stays disarmed (${disarmed.get(key)}) — the stream's wall stands`); return null; }
    // r5799 law 2: the door stopped the account's automatic reads (an answer not understood, or a turn another road saw) — no
    // one-shot is asked; a stop the door said itself is said once, by the door
    const stop = door && typeof door.stoppedWhy === 'function' ? door.stoppedWhy(key) : null;
    if (stop) { if (!(typeof door.stopSaid === 'function' && door.stopSaid(key))) once('stopped|' + key, `[stream-wall] ${journalWordOf(key)}: the automatic reads of this account stopped (${stop}) — the stream's wall stands`); return null; }
    if (fired.some((f) => f.key === key && f.limitId === sig.limitId && Math.abs(f.resetsAt - sig.resetsAt) <= SAME_RESET_S)) return null;
    // the ledger above is the hub's memory; a restart forgets it, and the wall replayed at attach (still live) would read the
    // account AGAIN. The rule on disk (lane usage-predict): a wall measured at or before the account's last read — its
    // recorded reading or the door's last run (src/door-reads.js) — was answered already
    if (doorReads.lastReadAt(cacheDir, key, { readCacheObject: (_dir, k) => shown(k) }) >= sig.measuredAt) return null;
    fired.push({ key, limitId: sig.limitId, resetsAt: sig.resetsAt });
    if (fired.length > 512) fired.shift();
    return Promise.resolve().then(() => door.read(key, { wall: true })).then((r) => {
      if (r && r.ok) {
        log(`[stream-wall] ${journalWordOf(key)}: the wall's re-check read ${r.limits} limit(s) — measured numbers replace the stream's 100 %`);
        const room = say ? roomOf((shown(key) || {}).limits, sig.limitId, now()) : null;
        if (room) { try { say(roomNotice(room)); } catch { } }
      } else if (r && r.code === 'turn-started') {
        disarmed.set(key, 'the judge saw a turn');
        log(`[stream-wall] ${journalWordOf(key)}: STOP — the wall re-check is DISARMED until the hub restarts: ${r.error}`);
      } else if (r && (r.code === 'unparsed' || r.code === 'stamp-unread')) { /* r5799 law 2 / r7659 (6): the door said it, once; it holds the next wall */ }
      else log(`[stream-wall] ${journalWordOf(key)}: the wall re-check read nothing (${(r && r.code) || '?'}: ${(r && (r.words || r.error)) || ''}) — no retry; a later wall may try again`);   // r12999: a write refused says the door's journal words, never the writer's returned why
      return r;
    }).catch((e) => { log(`[stream-wall] ${journalWordOf(key)}: the wall re-check failed: ${(e && (e.code || e.name)) || 'error'}`); return null; });   // 主开发 r13008 (3): a thrown error by its code, else its name — its message may quote a path holding the key's spelling
  }

  /** THE WALL'S MODEL — the model the TURN ran on, by witness (r3): ① the wall record's own `servedModel` (the wrapper's
   *  agy `init.model` for this process — in stream order, moved only when a set-model restart's new process inits, so a
   *  pick during the turn never moves it); ② the wrapper's own sidecar (`agy.model`, the same fact — an older wrapper that
   *  stamps no field, and it survives a hub restart); ③ the session record (the engine's ladder, else lock › pick ›
   *  spawn); ④ agy's `usage` record (it arrives AFTER the wall: a session that names nothing else). */
  function modelOfWall(session, rec, modelOf) {
    if (typeof rec.servedModel === 'string' && rec.servedModel) return rec.servedModel;
    try { const m = wrapperMetaOf && wrapperMetaOf(session); if (m && m.agy && typeof m.agy.model === 'string' && m.agy.model) return m.agy.model; } catch { }
    let model = null; try { model = (modelOf && modelOf()) || null; } catch { model = null; }
    return model || ownModelOf(session) || lastModel.get(session) || null;
  }

  /** r6160 (2): THE PROCESS BEHIND THE HELD COPY. The wrapper records `config` when it starts its process again (source set_model /
   *  set_effort / set_mode: the restart that applies it; spawn: a new wrapper; and one that restarts nothing: a person's press of the mode already in force, data/bin/agy-wrapper.js, which costs one reading more of the side file) — an OLD wrapper restarts only BETWEEN turns (a set-model
   *  during a turn waits for that turn's end), so a wall of the running turn stays the old process's and its copy stands; the NEXT
   *  prompt_start is the restarted process's first turn: the copy is dropped there and read again after the wrapper's turn-start write.
   *  Only for a harness whose walls the stream names (the copy's one reader). */
  // r6398 (c): while the renewed copy is none (TURN_WRITE_MS after that prompt_start), a refusal falls to the next witness, the pick —
  // which after a restart IS the restarted process's model (the set-model that restarted it applied it)
  function noteProcess(session, rec) {
    if (!wallsNamed(session)) return;
    if (rec.kind === 'config') { if (typeof rec.source === 'string' && /^(set_|spawn$)/.test(rec.source)) restarted.add(session); return; }
    if (!restarted.has(session)) return;
    restarted.delete(session);
    try { if (wrapperMetaRenew) wrapperMetaRenew(session); } catch (e) { log(`[stream-wall] the side file's copy was not renewed: ${e.message}`); }
  }
  /** r6160 (2): the hub attaches this conversation's records (the boot's restore, a spawn) — its side file's copy PRIMED off the loop */
  function onAttach(session) {
    if (!session || !wallsNamed(session)) return;
    try { if (wrapperMetaPrime) wrapperMetaPrime(session); } catch (e) { log(`[stream-wall] the side file's copy was not primed: ${e.message}`); }
    // r6398 MUST 1: the process behind the primed copy is not known here — a set-model while idle restarts an old wrapper's process at once
    // and its file names the new model only at the next turn's start, and a hub restart in between never saw that config record — so the
    // FIRST turn start after ANY attach (a spawn, the boot's restore, a pty re-attach too) renews the copy as a restarted one's; a wall
    // inside a turn already running at the attach still reads the primed copy (that turn's own write)
    restarted.add(session);
  }
  /** r6398 (b): only a harness whose walls the stream names — the harnesses' own «has a limit signal» fact (NULL_QUOTA's agents: none) */
  function wallsNamed(session) {
    const quota = quotaOf(session && session.backend);
    try { return !!quota && harnessesOf().hasLimitSignal(quota); } catch { return false; }
  }

  /** One wrapper record of `session` (`modelOf` = the session's model; `say`, handed a record = a line into its chat).
   *  → { wallRoom, oneShot, wall: {limitId, resetsAtMs} } when a wall was written, else null. */
  function onRecord(session, rec, { modelOf = null, say = null } = {}) {
    if (!session || !rec || typeof rec !== 'object') return null;
    if (rec.kind === 'usage' && typeof rec.model === 'string' && rec.model) { lastModel.set(session, rec.model); return null; }
    if (rec.kind === 'config' || rec.kind === 'prompt_start') { noteProcess(session, rec); return null; }
    if (rec.kind !== 'notice' && rec.kind !== 'prompt_end') return null;
    const quota = quotaOf(session.backend);
    if (!quota || typeof quota.signalFromStream !== 'function') return null;
    // a record is first asked WITHOUT a model: only a wall the harness reads (`unread` for want of a model) is worth one —
    // so the model's witnesses (the sidecar read among them) are asked for a WALL record only, once per wall (r4)
    const probe = quota.signalFromStream(rec, { model: null });
    if (!probe || probe.source !== 'stream') return null;
    let sig = probe;
    if (probe.kind === 'unread' && probe.why === 'model') {
      const prevWall = lastWall.get(session);
      const at = Date.parse(rec.ts);
      const sameTurn = prevWall && prevWall.model && ((prevWall.promptId && rec.promptId && prevWall.promptId === rec.promptId) || (Number.isFinite(at) && Math.abs(at - prevWall.measuredAt) <= 2000));
      const model = (typeof rec.servedModel === 'string' && rec.servedModel) || (sameTurn ? prevWall.model : modelOfWall(session, rec, modelOf));
      sig = quota.signalFromStream(rec, { model });
      if (sig && sig.kind === 'exhausted') sig = { ...sig, model };
    }
    if (!sig || sig.source !== 'stream') return null;
    if (sig.kind === 'unread') { once(`unread|${session.backend}|${sig.why}`, `[stream-wall] ${session.backend}: a usage wall the stream named was not read (${sig.why}) — nothing written, never a guess`); return null; }
    if (sig.kind !== 'exhausted') return null;
    if (sameWall(lastWall.get(session), sig)) return null;
    lastWall.set(session, sig);
    const key = session._accountId || null;
    if (!key) { once(`machine|${session.backend}`, `[stream-wall] ${session.backend}: a usage wall on the machine's own login — no account row reads it, nothing written`); return null; }
    const t = now();
    if (sig.resetsAt * 1000 <= t) return null; // its reset already passed: the wall says nothing about now
    const prev = usageWrite.baseOf(cacheDir, key) || {};   // the look this wall's own write stands on (B-574d U2a)
    // the file's own non-reading fields ride along (agy's window names, …); the write path re-derives every bucket view
    // from the merged limits and recomputes its own markers. THE AGE RULE (r2): the file's `fetchedAt` — the row's age
    // label — moves only on a MEASURED reading; a wall stamps `measuredAt` on ITS window only, so the windows it does not
    // touch keep the age of the reading that measured them
    const { limits: _limits, source: _source, ...carried } = prev;
    const obj = { ...carried, backend: session.backend, source: 'stream' };
    const set = quotaModel.makeLimitSet({ identity: key, fetchedAt: null, source: 'stream', limits: [quotaModel.makeLimit({
      limitId: sig.limitId, name: sig.limitId, scope: 'model', source: 'stream', fetchedAt: sig.measuredAt,
      windows: [{ kind: sig.window, usedPct: sig.usedPct, resetsAt: sig.resetsAt, measuredAt: sig.measuredAt }] })] });
    const wallLane = quotaModel.laneOfLimit ? quotaModel.laneOfLimit(sig.limitId, sig.window) : null;   // the stream's wall is a REFUSAL of its lane (lane account-reset-door r3)
    const w = usageWrite.writeCacheObject({ cacheDir, key, obj, set, measuredAt: sig.measuredAt, source: 'stream', backend: session.backend, ...(wallLane ? { stated: [wallLane], refused: [wallLane] } : {}) });
    if (!w || !w.ok) { log(`[stream-wall] the wall was not written — ${refusalWords(w, key)}`); return null; }   // r12999: the refusal worded for a journal (the account by its code word), never the returned why
    const won = quotaModel.windowOfKind((w.limits || []).find((l) => l && l.limitId === sig.limitId), sig.window);
    if (!won || won.measuredAt !== sig.measuredAt) { log(`[stream-wall] ${journalWordOf(key)}: a newer reading of ${sig.limitId} ${sig.window} stands — the wall changes nothing`); return null; }
    log(`[stream-wall] ${journalWordOf(key)}: ${sig.limitId} ${sig.window} spent until ${new Date(sig.resetsAt * 1000).toISOString()} (the stream's wall)`);
    const room = roomOf(w.limits, sig.limitId, t);
    const od = quota.onDemand;
    const oneShot = door && od && od.onWallSignal === true && Math.abs(t - sig.measuredAt) <= LIVE_MS ? readOnce(key, sig, room ? null : say) : null;
    return { wallRoom: room, oneShot, wall: { limitId: sig.limitId, resetsAtMs: sig.resetsAt * 1000 } };   // B-4373 step 2 (r13915): the wall's own facts, for a member-bound pool's one decision at the turn's end
  }
  return { onRecord, onAttach };
}

let road = null;
/** The hub's road — made once, where the door is made (src/server/account-usage-routes.js). */
function configure(deps) { road = createStreamWallRoad(deps); return road; }
/** The ACP consumer's entry (src/server/stdout/acp-events.js). */
function onRecord(session, rec, opts) { return road ? road.onRecord(session, rec, opts) : null; }
/** r6160 (2): session-stdout's consumer attached this conversation's records (src/server/stdout/acp-events.js). */
function onAttach(session) { if (road) road.onAttach(session); }

module.exports = { createStreamWallRoad, configure, onRecord, onAttach, sameWall, roomOf, roomNotice, ownModelOf, lockFrame, readWrapperSidecar, heldWrapperSidecar, primeWrapperSidecar, renewWrapperSidecar, TURN_WRITE_MS, LIVE_MS, SAME_RESET_S, ROOM_MAX_PCT, SIDECAR_CAP };
