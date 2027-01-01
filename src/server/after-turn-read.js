'use strict';
// ONE USAGE READ AFTER EVERY TURN (lane bl-accounts — the owner's ruling of 2026-12-01, after the vendor's revised terms, 主开发 r7310 /
// r7315; it REPLACES the stretch-of-work rule of 2026-11-14, «一个 agy 账号上的对话结束一轮、且该账号 5 分钟内没有新一轮时，读一次 agy 的
// /usage；每账号每 30 分钟最多一次；轮次进行中不读；闲置账号不读»). A turn of a conversation on a NAMED LOCAL account whose harness declares
// `quota.onDemand.afterTurn` ENDS (the wrapper's `prompt_end`, src/server/stdout/acp-events.js — THE one place) ⇒ ONE
// `door.read(key, { afterTurn: true })` for THAT account — the door's third caller (src/server/cli-usage-door.js: its 60 s pace;
// the vendor's own row antigravity.autoUsageReads — Off refuses
// this read and the wall's, never a person's Re-check; the judge's STOP; the count on disk FIRST; the day's fence).
//   · THE TURN's ACCOUNT, ONCE: kept at the turn's START (prompt_start), read at its END — the slot law: a reading is attributed to the
//     sign-in the turn used (an Antigravity process holds its account for its life). A turn whose start this hub did not see (one running
//     across a restart) resolves at its end.
//   · THE FLOOR: at most ONE read in FIVE MINUTES an account, counted from the START of its last run of the door by ANY caller (the door
//     stamps it before the program starts — never from its answer: 主开发 r7659 (4)) as its own record keeps it (src/door-reads.js — memory
//     once read: a turn's end reads no file once warm, r7628; an install with no record yet: the usage cache's own time, read once, r7659
//     (5)) and, within one life of the hub, on the steady clock (the door's sinceLastRunMs: a wall-clock step forward releases nothing; at
//     the owed read's fire a step BACK releases nothing either, r7659 (1)). It binds THIS caller only: the wall's one read keeps its own rule, and a person's press is never refused or delayed by it.
//   · A TURN's END INSIDE THE FLOOR arms ONE OWED READ just past the floor's end (OWED_MARGIN_MS; a fired owed read is MADE unless a named
//     reason holds — the clock's grain never is: 主开发 r7628) — one timer an account, made by a turn's end and by nothing
//     else. It is DROPPED by: a newer turn's end (it REPLACES it, never adds one), a turn of that account starting, the account removed
//     or signed out (at its time: never read), the hub's stop (server.js shutdown() calls stop() first; the timer is also unref'd:
//     nothing persists it).
//   · NEVER WHILE A TURN OF THE ACCOUNT RUNS — read from the account's conversations THEMSELVES at that moment (`conversationsOf`, restored
//     ones too; unknown counts as running): nothing is read and nothing armed; that turn's own end arms its read.
//   · NEVER ON A TIMER OR A CADENCE: nothing is read because time passed — the owed read exists only because a turn ended. AN IDLE
//     ACCOUNT is never read: no turn's end, no read; a read since the turn ended (a press, a wall) leaves nothing owed.
//   · A RESTART makes no burst: the owed reads live in memory and are forgotten, never made up; a turn end stamped before this hub
//     started (a replayed record) arms nothing; the floor survives on disk, so the first turn's end after the start reads at once or
//     arms the floor's end.
//   · A paired machine's conversation (`session.host`) and another harness (no `onDemand.afterTurn`: the others state their quota in the
//     turn's own traffic) arm nothing.
//   · The judge's 'turn-started' or an answer not understood stops every automatic read of the account until the hub restarts: the DOOR
//     keeps the stop (law A), this road asks it.
// The ONE timer here is the owed read, set in onTurnEnd alone (test-vendor-whitelist 5c: a timer elsewhere, a session start, an idle
// tick or a restart catch-up that arms it is RED).
const doorReads = require('../door-reads.js');
const TF = require('./turn-facts.js');   // PURE: does a turn run there, or may one (not known is not at rest)
const { journalWordOf } = require('../account-pool-auto.js');   // r12999 (B-ae8c): the journal names an account by its code word, never a key that may hold an address

const FLOOR_MS = 5 * 60 * 1000;   // the owner's 2026-12-01 ruling: at most one after-turn read in five minutes an account
const OWED_MARGIN_MS = 1000;   // 主开发 r7628 (2): the owed read's timer is armed this far PAST the floor's end — a runtime timer may fire a few ms early; two automatic reads of one account are never closer than the floorling: at most ONE read in five minutes an account

function createAfterTurnRead({ harnessOf, door, cacheDir, accounts = null, usageWrite = require('../usage-cache-write.js'), shownOf = null, now = Date.now, bootAt = null, conversationsOf = null,
  setTimer = (fn, ms) => { const t = setTimeout(fn, ms); if (t && typeof t.unref === 'function') t.unref(); return t; }, clearTimer = (t) => clearTimeout(t),
  log = (l) => console.log(l), floorMs = FLOOR_MS,
  movingOf = (k) => { try { const J = require('./conversation-move.js').shared(); return J ? J.runningWith(k) : false; } catch { return false; } } } = {}) {   // B-4373 slice 1a (主开发 r10992 Q3, r11128 M4: only while a move of the account RUNS)
  const born = Number.isFinite(bootAt) ? bootAt : now();
  const owed = new Map();          // account → { timer, dueAt, endAt } — THE ONE OWED READ an account
  const turnOf = new WeakMap();    // conversation → the account its running turn STARTED on (kept at prompt_start, read at prompt_end)
  const said = new Set();
  const once = (k, line) => { if (!said.has(k)) { said.add(k); log(line); } };
  /** the session's named account, when its harness declares the after-turn read; else null */
  const keyOf = (session) => {
    if (!session || !session._accountId) return null;
    if (session.host) return null;   // a paired machine's conversation: its login is that machine's (the road's own fence)
    let od = null; try { od = harnessOf(session.backend)?.quota?.onDemand || null; } catch { od = null; }
    return od && od.afterTurn === true ? String(session._accountId) : null;
  };
  const stampOf = (rec) => { const t = Date.parse(rec && rec.ts); return Number.isFinite(t) ? t : NaN; };
  /** the account's owed read ends (its timer cleared) */
  const drop = (key) => { const w = owed.get(key); if (w) { try { clearTimer(w.timer); } catch { } owed.delete(key); } };
  /** every conversation of the account the hub holds NOW (restored ones too) — null when the hub handed no way to ask */
  const convs = (key) => { if (typeof conversationsOf !== 'function') return null; try { const l = conversationsOf(key); return Array.isArray(l) ? l : [...(l || [])]; } catch { return null; } };
  /** A TURN OF THE ACCOUNT RUNS — from the conversations' own state at this moment; unknown (no list) counts as running */
  const busy = (key) => { const l = convs(key); return l === null ? true : l.some((s) => TF.mayRun(s)); };
  /** THE ACCOUNT's LAST RUN OF THE DOOR, by ANY caller — the door reads' own record, which every run stamps before its program starts: memory
   *  once read, so a turn's end reads NO file once warm (主开发 r7628 (4)) → ms | null (the record could not be read: «not read» — r7628 (5)).
   *  主开发 r7659 (5): an account with NO record yet (an install coming from a build without the door's record) falls back to its usage
   *  cache's own time, read ONCE an account in this life — so the first turn's end after an update never reads inside a read made
   *  minutes before it; the first run of the door then writes the record, and the record rules. Only a time that was TOLD is kept (round
   *  553): an account with no reading is asked again, and a reading not read just now is «not told» — never kept as «never read». */
  const cold = new Map();   // account → its usage cache's fetchedAt, once told, while it has no door record
  const untoldAt = new Map();   // account → the first turn's end its reading's time was not told at, until it is told
  // (a turn's end that finds no reading tells no time either: a floor already begun stands, so a file away for a moment never brings the read forward)
  const untoldSince = (key) => { const l = lastRun(key); if (l.untold) { if (!untoldAt.has(key)) untoldAt.set(key, now()); } else if (l.at > 0) untoldAt.delete(key); return untoldAt.get(key) || 0; };
  const shown = (key) => (typeof shownOf === 'function' ? shownOf(key, { orUnread: true }) : usageWrite.readCacheObject(cacheDir, key));   // B-54e3 U1b: from the folder's kept reply (the hub writes these readings itself) — never the disk at a turn's end
  const lastRun = (key) => {   // → { at: ms | null, untold: no record, and the account's reading is not read just now }
    if (typeof doorReads.unreadOf === 'function' && doorReads.unreadOf(cacheDir, key, { nowMs: now() })) return { at: null };
    const d = doorReads.readDoorReads(cacheDir, key, { nowMs: now() });
    if (d) return { at: Number(d.lastAt) || 0 };
    if (!cold.has(key)) {
      let r; try { r = shown(key); } catch { r = usageWrite.UNREAD_READING; }
      if (r === usageWrite.UNREAD_READING) return { at: null, untold: true };
      const at = Number((r || {}).fetchedAt) || 0;
      if (!(at > 0)) return { at: 0 };
      cold.set(key, at);
    }
    return { at: cold.get(key) };
  };
  const lastRunOf = (key) => lastRun(key).at;
  /** THE FLOOR's END for the account: five minutes after its last run of the door (any caller, its own record) and, in this life, on the
   *  steady clock. An unread record judges nothing here: the door refuses the read by name (r7628 (5)) */
  const ruledEndOf = (key) => {
    const last = lastRunOf(key) || 0;
    const steady = door && typeof door.sinceLastRunMs === 'function' ? door.sinceLastRunMs(key) : Infinity;
    return Math.max(last + floorMs, steady < floorMs ? now() + (floorMs - steady) : -Infinity);
  };
  /** …and a reading whose time is not told was made at the latest at the FIRST end that found it so (round 553): the whole floor from there,
   *  so no read is ever asked earlier than the file would have allowed; from each new end, an account in steady use would never be read */
  const floorEndOf = (key) => Math.max(untoldSince(key) + floorMs, ruledEndOf(key));
  /** the account gone, or its kept sign-in facts saying signed out ⇒ 'removed' | 'signed out'; else '' */
  const goneWhy = (key) => {
    if (!accounts || typeof accounts.get !== 'function') return '';
    let a = null; try { a = accounts.get(key); } catch { return ''; }
    if (!a) return 'removed';
    let f = null; try { f = typeof accounts.signinFacts === 'function' ? accounts.signinFacts(key, { since: 0 }) : null; } catch { f = null; }
    return f && f.state === 'read' && f.auth && f.auth.loggedIn === false ? 'signed out' : '';
  };
  /** the door's stop for every automatic read of the account (a turn the judge saw, an answer not understood), said once */
  const stopOf = (key) => {
    const stop = door && typeof door.stoppedWhy === 'function' ? door.stoppedWhy(key) : null;
    if (stop && !(typeof door.stopSaid === 'function' && door.stopSaid(key))) once('stopped|' + key, `[after-turn-read] ${journalWordOf(key)}: the automatic reads stopped (${stop}) — no read after its turns`);   // r5799: a stop the door said itself is not said again
    return stop;
  };

  /** THE READ ITSELF — at a turn's end past the floor, or at its owed read's time */
  function read(key, endAt) {
    { const last = lastRunOf(key); if (last !== null && last >= endAt) return null; }   // read since the turn ended (a press, a wall — any caller's stamp): nothing owed
    return Promise.resolve().then(() => door.read(key, { afterTurn: true })).then((r) => {
      if (r && r.ok) log(`[after-turn-read] ${journalWordOf(key)}: read ${r.limits} limit(s) after a turn`);
      else if (r && r.code === 'turn-started') log(`[after-turn-read] ${journalWordOf(key)}: STOP — no automatic read of this account until the hub restarts: ${r.error}`);
      else if (r && (r.code === 'unparsed' || r.code === 'day-fence' || r.code === 'stamp-unread')) { /* the door said it, once */ }
      else if (r && r.code === 'auto-reads-off') once('off|' + key, `[after-turn-read] ${journalWordOf(key)}: read nothing — the automatic reads are off (${r.error || ''}); said once, not at every turn's end`);   // 主开发 r7628 (if cheap)
      else log(`[after-turn-read] ${journalWordOf(key)}: read nothing (${(r && r.code) || '?'}: ${(r && (r.words || r.error)) || ''}) — no retry; the next turn's end may try`);   // r12999: a write refused says the door's journal words, never the writer's returned why
      return r;
    }).catch((e) => { log(`[after-turn-read] ${journalWordOf(key)}: failed: ${(e && (e.code || e.name)) || 'error'}`); return null; });   // 主开发 r13008 (3): a thrown error by its code, else its name — its message may quote a path holding the key's spelling
  }

  /** A TURN STARTED (prompt_start): its account is kept for the turn, and the account's owed read, if any, is DROPPED (the turn's own
   *  end arms its read). */
  function onTurnStart(session, rec) {
    const key = keyOf(session);
    if (!key) return null;
    turnOf.set(session, key);
    drop(key);
    return { key };
  }

  /** THE OWED READ's TIME — its one timer is set in onTurnEnd alone. */
  function due(key, dueAt) {
    const w = owed.get(key);
    if (!w || w.dueAt !== dueAt) return null;
    owed.delete(key);
    const gone = goneWhy(key);
    if (gone) { log(`[after-turn-read] ${journalWordOf(key)}: its owed read is dropped — the account was ${gone}`); return null; }
    // B-4373 slice 1a (主开发 r10992 Q3, r11128 M4): A MOVE YIELDS — while a move of a conversation off or onto this account RUNS no
    // usage read of it starts: this owed read is not run, and the account's NEXT turn's end arms its read again (the road keeps its ONE
    // timer — test-vendor-whitelist 5c; nothing is read across a move)
    if (movingOf(key)) { log(`[after-turn-read] ${journalWordOf(key)}: its owed read yields to a conversation's move — the account's next turn's end arms it again`); return null; }
    const l = convs(key);
    if (l === null) { once('no-list', `[after-turn-read] the hub handed no conversation list — no turn can be proven over, nothing is read`); return null; }
    if (busy(key)) { log(`[after-turn-read] ${journalWordOf(key)}: its owed read is dropped — a turn of the account runs (that turn's end arms its own)`); return null; }
    if (stopOf(key)) return null;
    // 主开发 r7659 (1): THE FLOOR AT THE FIRE, ON THE STEADY CLOCK: a run of the door for this account that the door's own steady memory
    // places INSIDE the floor (a press or a wall read since the arming) means nothing is owed, whatever the wall clock says (a step back
    // would make that run look older than the turn's end). The early timer still reads: it was armed OWED_MARGIN_MS (1000 ms) past the
    // floor's end, so a run from before the arming is at least floor + 1000 ms − the timer's earliness old at the fire — a timer up to
    // 999 ms early still finds it ≥ the floor.
    { const since = door && typeof door.sinceLastRunMs === 'function' ? door.sinceLastRunMs(key) : Infinity;
      if (since < floorMs) { log(`[after-turn-read] ${journalWordOf(key)}: its owed read is dropped — the account was read ${Math.round(since / 1000)} s ago by the door's steady clock, inside the floor of ${Math.round(floorMs / 60000)} min (read since its turn ended)`); return null; } }
    // 主开发 r7628 (1): A FIRED OWED READ IS MADE unless a named reason holds (above; and read(): a read by any caller since the turn's end) —
    // the clock's grain is never one: the timer was armed OWED_MARGIN_MS past the floor's end, so a fire a few ms early still keeps the floor
    return read(key, w.endAt);
  }

  /** A TURN ENDED (prompt_end) — THE ONE ARMING SITE. Past the floor ⇒ ONE read now; inside it ⇒ ONE owed read at the floor's end (a
   *  newer end REPLACES it); another turn of the account running, a replayed end, a stop ⇒ nothing.
   *  → { read: true, key, r } | { armed: true, key, dueAt } | null */
  function onTurnEnd(session, rec) {
    const kept = session ? turnOf.get(session) : undefined;
    if (session) turnOf.delete(session);
    const key = kept || keyOf(session);   // a turn whose start this hub did not see resolves at its end
    if (!key) return null;
    const endAt = stampOf(rec);
    if (!(endAt >= born)) return null;    // a replayed end (older than this hub): nothing is caught up
    if (busy(key)) return null;           // another turn of the account runs: its own end arms the read
    if (stopOf(key)) return null;
    drop(key);                            // a newer end REPLACES the owed read, never adds one
    const floorEnd = floorEndOf(key);
    if (floorEnd <= now()) return { read: true, key, r: read(key, endAt) };
    const dueAt = floorEnd + OWED_MARGIN_MS;   // 主开发 r7628 (2): past the floor's end, never at it
    const timer = setTimer(() => due(key, dueAt), dueAt - now());
    owed.set(key, { timer, dueAt, endAt });   // no conversation object kept (r7628 (6))
    return { armed: true, key, dueAt };
  }

  /** THE HUB's STOP: every owed read ends (its timer cleared) — nothing persists one. */
  function stop() { for (const k of [...owed.keys()]) drop(k); }

  return { onTurnStart, onTurnEnd, stop, FLOOR_MS: floorMs, owedAt: (k) => (owed.has(k) ? owed.get(k).dueAt : null), waiting: () => [...owed.keys()] };
}

let road = null;
/** The hub's road — made once, where the door is made (src/server/account-usage-routes.js). */
function configure(deps) { road = createAfterTurnRead(deps); return road; }
/** The ACP consumer's two entries (src/server/stdout/acp-events.js: prompt_start, prompt_end). */
function onTurnStart(session, rec) { return road ? road.onTurnStart(session, rec) : null; }
function onTurnEnd(session, rec) { return road ? road.onTurnEnd(session, rec) : null; }
/** The hub's stop. */
function stop() { if (road) road.stop(); }

module.exports = { createAfterTurnRead, configure, onTurnStart, onTurnEnd, stop, FLOOR_MS, OWED_MARGIN_MS };
