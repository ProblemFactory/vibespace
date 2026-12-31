'use strict';
// GOAL-STATUS SYNC (extracted verbatim from server.js, decomposition #2).
// ORCH tier: reads the session transcript tail for the JSONL-only goal_status
// attachments (never on stream-json stdout) and mirrors them into wrapper
// meta + client broadcasts.
// THE READ IS OFF THE HUB'S LOOP (B-54e3, 主开发 r15710, H3): the check stands at every turn's end of a conversation with a goal, twice, and
// asked the CLI's folder on the loop: a home that stood for a minute held the whole hub at the next turn's end. Each call on that disk takes
// the one turn its roads share (src/disk-turn.js); a conversation has ONE look out, and an ask that comes meanwhile has the file looked at
// once more when it ends (the record may have been written after the read).
// WHAT MAY MOVE WHILE THE FILE IS READ is asked again when the answer lands: a goal the person set, cleared or resumed, another conversation
// under the session, a session that ended. An answer about what was is dropped: «goal met» of the goal before would clear the one just set.
// AND WHAT A PRESS OUTRANKED STAYS SO (主开发 r16036, round 529): the look asked again reads the same tail before the CLI has written the new
// goal's own record, so the one record a look finds the newest (taken, dropped, passed over) is known by its id and never taken again (the others
// that stood in the text with it are not); and while a goal stands by a press alone (no record taken since), another goal's «met», or a record of the goal it replaced, is not about it.
// A STRETCH WRITTEN TWICE SAYS NOTHING NEW (row B-72d1): a program that goes on behind a compaction may write a part of the file again, old times
// and all, and stop short of the newest goal record: an older one then stands last. Which is the newest is src/read-once.js's one rule; one heard of
// before is nothing new wherever it stands, and one older than the newest taken, about another goal than the one that stands, is old whether this hub
// met it or not. A hub that has just begun has taken none: where the stretch alone is read, its last is taken, and a «met» there ends the goal.
const fs = require('fs');
const { readWhole } = require('../read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const { claudeProjects } = require('../disk-turn.js');
const { newestBy } = require('../read-once.js');

const TAIL = 65536;

const words = (goal) => String(goal || '').replace(/\s+/g, ' ').trim();   // a goal's words: the CLI trims what was typed

const GOAL = { goal: (rec) => rec.type === 'attachment' && rec.attachment?.type === 'goal_status' };
/** the goal is gone: the record of a chat's own wrapper follows */
const wrapperToo = (session) => { if (session.pty) { try { session.pty.write(JSON.stringify({ type: 'set-goal', goal: null, webui_origin: 'goal-sync' }) + '\n'); } catch {} } };
/** is `goal` the one that a hold of its team has set aside (src/server/hold-wrappers.js)? */
const asideOver = (heldNow) => (session, goal) => { try { const h = heldNow(session); return !!(h && h.goal && words(h.goal.words) === words(goal)); } catch { return false; } };
const timeOf = (rec) => (typeof rec.timestamp === 'string' ? rec.timestamp : '');

/** The newest goal_status record a transcript's text holds, or null: by its own time where a stretch of the file was written again (a record's id
 *  stands twice, or one is older than the text's first), else by its line (a machine's clock may be set back).
 *  `known` = the newest time of a goal record the caller heard before: where the text's newest is older than it, and a record behind it is not,
 *  it was written again and the newer one stands above this text: null, nothing new */
function latestIn(content, known = '') {
  if (!content.includes('"goal_status"')) return null;
  const records = [], ids = new Set();
  let again = false;
  for (const line of content.split('\n')) {
    let rec = null;
    try { rec = JSON.parse(line); } catch {}
    if (!rec || typeof rec !== 'object') continue;
    records.push(rec);
    if (typeof rec.uuid !== 'string') continue;
    if (ids.has(rec.uuid)) again = true; else ids.add(rec.uuid);
  }
  const at = newestBy(records, GOAL, { again }).goal, latest = at < 0 ? null : records[at];
  if (latest && timeOf(latest) && timeOf(latest) < known && records.some((rec, i) => i > at && timeOf(rec) >= known)) return null;
  return latest;
}

/** `findPath(claudeSessionId, cwd, {call, known})` → a promise of the transcript's path | null (src/session-store.js findSessionJsonlPathAsync) */
function create({ hosts, broadcastToSession, findPath, activeSessions, call = claudeProjects, fsp = fs.promises, heldNow = (s) => require('./member-holds.js').heldNow(s) }) {
const asideOf = asideOver(heldNow);
// session → { out: the look under way, again: asked meanwhile, key, fp: where its transcript was found, heard: the ids of its goal records taken,
// outranked by a press or passed over, at: the newest own time of those taken, byPress: the goal stands by a press, no record taken since }
const looks = new WeakMap();
let marks = 0;

/** a file's last TAIL bytes from their first whole line, or the whole of a shorter one; a short count is thrown (r7717) */
async function tailOf(fp) {
  const fh = await call(() => fsp.open(fp, 'r'));
  try {
    const { size } = await call(() => fh.stat()), from = Math.max(0, size - TAIL), buf = Buffer.alloc(size - from);
    await call(() => readWhole(fh, buf, 0, buf.length, from));
    const text = buf.toString('utf-8');
    return from ? text.slice(text.indexOf('\n') + 1) : text;
  } finally { await call(() => fh.close()); }
}

// ── Native goal status sync (Claude) ──
// /goal runs natively in the CLI (Stop hook drives continuation + met
// detection), but goal_status attachments are JSONL-only — they are NOT
// emitted on stream-json stdout (same gap class as subagent messages,
// anthropics/claude-code#8262). After each turn we tail the session JSONL for
// the newest goal_status and sync session state from it.
/** → a promise that settles when this conversation's looks have ended (never rejects); nobody has to wait for it */
function checkClaudeGoalStatus(session, id) {
  if (!session.claudeSessionId) return Promise.resolve();
  // Remote session: goal_status attachments land in the transcript ON THE
  // HOST — the local data/remote-jsonl cache only refreshes at attach/history
  // fetches, so met-detection could lag arbitrarily (audit 2.192.0). Kick a
  // throttled background refresh; this pass tail-reads whatever is cached and
  // the next result-triggered check sees the refreshed file.
  if (session.host && hosts) {
    const now = Date.now();
    if (!session._goalJsonlFetchAt || now - session._goalJsonlFetchAt > 30000) {
      session._goalJsonlFetchAt = now;
      hosts.fetchSessionJsonl(session.host, session.claudeSessionId).catch(() => {});
    }
  }
  let L = looks.get(session);
  if (!L) looks.set(session, L = { out: null, again: false, key: null, fp: null, heard: new Set(), at: '', byPress: false });
  if (L.out) { L.again = true; return L.out; }
  L.out = (async () => {
    do {
      L.again = false;
      try { await look(session, id, L); } catch {}   // not read: nothing is decided — what was asked meanwhile looks again all the same, else the next turn's end
    } while (L.again && stands(session, id));
    L.out = null;
  })();
  return L.out;
}
const stands = (session, id) => activeSessions.get(id) === session;

async function look(session, id, L) {
  // A press nulls the cursor (ws-handler's set-goal and resume). Where no record was taken yet it is null already, so the look leaves a mark
  // of its own there: whatever stood in the cursor at the ask and stands there at the answer says «no press between»
  if (session._lastGoalStatusUuid === null) L.byPress = true;
  if (session._lastGoalStatusUuid == null) session._lastGoalStatusUuid = `look-${++marks}`;
  const cursor = session._lastGoalStatusUuid, goal = session._goal, conv = session.claudeSessionId, key = `${conv}\n${session.cwd || ''}`;
  if (L.key !== key) { L.key = key; L.fp = null; L.at = ''; L.heard.clear(); }
  const fp = L.fp = await findPath(conv, session.cwd || '', { call, known: L.fp });
  if (!fp) return;
  const latest = latestIn(await tailOf(fp), L.at);   // Newest goal_status record wins
  if (!latest || !stands(session, id) || session.claudeSessionId !== conv) return;
  const a = latest.attachment, others = words(a.condition) !== words(session._goal);
  if (timeOf(latest) > L.at) L.at = timeOf(latest);
  if (session._lastGoalStatusUuid !== cursor || session._goal !== goal) { if (others) L.heard.add(latest.uuid); return; }   // outranked by a press
  if (latest.uuid === cursor || L.heard.has(latest.uuid)) return;
  if (others && timeOf(latest) && timeOf(latest) < L.at) { L.heard.add(latest.uuid); return; }   // older than one taken before, and another goal's: written again. The standing goal's own end under a clock set back has its words. No goal standing asks the same: one back from the dead would stay (主开发 r16962)
  if (L.byPress && session._goal && others && (a.met || words(a.condition) === words(session._prevGoal))) { L.heard.add(latest.uuid); return; }   // the goal before's
  session._lastGoalStatusUuid = latest.uuid; L.heard.add(latest.uuid); L.byPress = false;
  const prevGoal = session._goal;
  if (a.durationMs) session._goalElapsed = a.durationMs;
  if (a.tokens) session._goalTokensUsed = a.tokens;
  if (a.met && a.sentinel) {   // CLEARED, NOT MET (recorded, 2.1.358): the program's own answer to `/goal clear` says `met` too, and bears `sentinel`; one that is met bears its reason and none
    if (prevGoal && asideOf(session, prevGoal)) {   // its team's hold set it aside, and sets it again at its end: it rests, and nobody is told that it is met or gone
      session._goalStatus = 'paused'; broadcastToSession(session, id, { type: 'goal-updated', sessionId: id, goal: prevGoal, goalStatus: 'paused', goalElapsed: session._goalElapsed || 0 }); return;
    }
    if (!prevGoal) return;   // a press of the user's: told as it was made
    session._prevGoal = prevGoal; session._goal = null; session._goalStatus = null;
    broadcastToSession(session, id, { type: 'goal-updated', sessionId: id, goal: null, goalStatus: null, goalElapsed: session._goalElapsed || 0, statusMsg: 'Goal cleared' });
    wrapperToo(session);   // …and its wrapper's record follows, as below
    return;
  }
  if (a.met) {
    if (prevGoal) session._prevGoal = prevGoal;
    session._goal = null;
    session._goalStatus = 'complete';
    const reason = (a.reason || '').slice(0, 300);
    broadcastToSession(session, id, {
      type: 'goal-updated', sessionId: id, goal: null, goalStatus: 'complete',
      goalElapsed: session._goalElapsed || 0,
      statusMsg: `Goal met: ${a.condition}${reason ? `\n${reason}` : ''}`,
    });
    // Sync the wrapper meta too — the CLI already cleared its goal natively,
    // but the wrapper can't see that (attachments are JSONL-only). Without
    // this, a server restart would restore a stale "active" goal from meta.
    // (/goal clear on an already-cleared goal is a synthetic no-op.)
    // B-fcd6 (主开发 r5988 M1): this clear is the HUB's own (nobody pressed) — it names its origin, so a Stop's hold stands through it
    wrapperToo(session);
  } else if (a.condition) {
    const changed = session._goal !== a.condition, rested = session._goalStatus === 'paused';
    session._goal = a.condition;
    session._goalStatus = 'active';
    if (changed || rested || a.durationMs) {
      broadcastToSession(session, id, {
        type: 'goal-updated', sessionId: id, goal: a.condition, goalStatus: 'active',
        goalElapsed: session._goalElapsed || 0,
        statusMsg: a.sentinel && changed ? `Goal set: ${a.condition}` : null,
      });
    }
  }
}

  return { checkClaudeGoalStatus };
}
module.exports = { create, latestIn, TAIL };
