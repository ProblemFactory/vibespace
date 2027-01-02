'use strict';
/**
 * PURE (imports nothing) — the TURN FACT the `active-sessions` payload carries
 * (docs/design-user-inbox-reply.md D1.7: the For-you inbox's running dot).
 *
 * `_isStreaming` has nine write sites across five server files and `_turnState`
 * rides the harness's own requires_action record; hooking a broadcast on each
 * flip would be a twin-drift nursery. The fact is DERIVED instead: `turnOf`
 * reads the two fields, `turnDigest` summarises the whole live map, and ONE
 * unref'd look (./list-told.js) tells the session list again only where a page
 * holds another one (derived, never written — the view-visibility.js rule).
 *
 * The digest names only the NON-idle sessions: idle is the default, and a
 * session appearing or leaving idle-to-idle is already announced by the
 * session list's own broadcasts (create/kill/rename) — counting it here would
 * send a duplicate list right after each of them.
 */

/** NOBODY SAYS WHETHER ITS TURN RUNS (row B-5418). A chat that was brought back with neither a turn's word in its ring nor an answer in its wrapper's file (`_turnUnread`: ../turn-state.js restoredStreaming, and the road back over ssh), until the first word
 *  of its program or its wrapper. That is no idle one: «not running» is its default, and nobody's word */
const unread = (s) => !!s && s._turnUnread === true && s.mode === 'chat' && s._isStreaming !== true && s._turnStateSeen !== true && s._turnTold !== true;
/** DOES A TURN RUN THERE, OR MAY ONE? What would cut a turn, begin a paid one, move, compact or free a conversation asks THIS, never `_isStreaming` by itself: not known is not at rest, and it waits (scripts/fixtures/turn-askers.json has every place that asks, and how it takes «not known») */
const mayRun = (s) => !!s && (s._isStreaming === true || unread(s));
/** …and its wrapper's file, read once more, says it after all (`runs`: sideTurn's word; null: still nobody) → whether that was news */
function told(s, runs) { if (runs == null || !unread(s)) return false; s._isStreaming = runs === true; s._turnTold = true; if (runs !== true) for (const f of restHearers) try { f(s); } catch (e) { console.warn(`[turn] that it rests was not heard (${(e && (e.code || e.name)) || 'an error'})`); } return true; }
/** that it runs none is the end that somebody waited for while nobody could say: no record of a turn's end comes for it. `f(session)` for whoever is owed something at such an end */
const restHearers = new Set(), onRests = (f) => { restHearers.add(f); return () => { restHearers.delete(f); }; };
/** …a turn that stands still for the person too */
const inTurn = (s) => mayRun(s) || (!!s && (s._turnState === 'running' || s._turnState === 'requires_action'));

/** 'waiting' (paused on the user: the harness's requires_action) | 'running'
 *  (mid-turn) | 'idle' | 'unknown' (nobody says) */
function turnOf(s) {
  if (!s) return 'idle';
  if (unread(s)) return 'unknown';
  if (s._turnState === 'requires_action') return 'waiting';
  return s._isStreaming ? 'running' : 'idle';
}

/**
 * Does this session PUBLISH turn facts at all? (lane P verify r2, F1,
 * 2026-09-26.) Every `_isStreaming` / `_turnState` writer is a CHAT consumer
 * (the stream-json / codex / ACP stdout consumers, chat-input, the sidecar
 * reconciliation, the exit path) — a TERMINAL-mode session (plain claude /
 * codex in a PTY) never sets them, so `turnOf` reads it 'idle' BY
 * CONSTRUCTION. That is harmless for the running dot and wrong for any
 * decision that ACTS on "the turn ended": such a reader asks `turnKnown` first
 * and treats false as UNKNOWN (null), never as idle.
 */
function turnKnown(s) {
  return !!s && s.mode === 'chat' && !unread(s);
}

/** The sorted `${id}:${turn}` join over every NON-idle session of a
 *  Map(id → session) (or any iterable of [id, session] pairs). */
function turnDigest(map) {
  const out = [];
  for (const [id, s] of map || []) {
    if (!s || s.isTmuxView) continue;
    const t = turnOf(s);
    if (t !== 'idle') out.push(`${id}:${t}`);
  }
  return out.sort().join(',');
}

/**
 * WHAT IS KNOWN OF A TURN AS ITS END IS HEARD (row B-5418), read at once: by the time a listener is asked the next one may have begun.
 * → { at, opened, typedAt, stopped: a person stopped it, reason: how an ACP program says that it ended }. `opened`: when it began; 0 where this hub did not see
 * it begin: it began again meanwhile, or that record came out of a backlog or is older than this hub (`_turnOpenLate`), and who began such a turn is not known here.
 */
function endFacts(s, at = Date.now()) {
  return { at, opened: s._turnOpenLate ? 0 : Number(s._turnOpenedAt) || 0, typedAt: Number(s._userInputAt) || 0, stopped: s._turnPersonStop === true, reason: s._promptStopReason || null };
}
const BEGAN = Date.now();   // (read as the hub begins)
/** a turn's beginning was read: is it one of before? `late`: it came out of a backlog, by its reader's own bound · `stamp`: the record's own time, where it has one. A machine that was away hands over what came meanwhile, and what began before this hub did was seen to begin by nobody here. A turn that begins as it is read leaves no mark */
function opensLate(s, late, stamp = null, began = BEGAN) { const at = typeof stamp === 'string' ? Date.parse(stamp) : Number(stamp || NaN); if (late || at < began) s._turnOpenLate = true; else if (s._turnOpenLate) delete s._turnOpenLate; }

module.exports = { unread, mayRun, inTurn, told, onRests, turnOf, turnKnown, turnDigest, endFacts, opensLate };
