/**
 * SessionStatusManager — session-level state/urgency indicators
 * (task system follow-up: 直观观测 session 状态).
 *
 * Two writers, one record per session key:
 * - The AGENT sets its own status via the `vibespace-status` CLI (spawned into
 *   its env with VIBESPACE_API + VIBESPACE_SESSION_TOKEN) → POST
 *   /api/agent/session-status, authenticated by the per-session token only.
 * - The USER can overwrite (or clear) from the session card. Overwriting an
 *   agent-set status records a pendingNotice; the server appends it as a
 *   <system-reminder> to the user's NEXT chat message so the agent learns the
 *   user disagreed with its self-assessment (user-requested behavior).
 *
 * Effective value = the latest write (user wins until the agent re-assesses).
 * Stored in data/session-status.json keyed by sessionKey
 * (backend:backendSessionId, or webui:<serverId> before the id is known —
 * re-keyed on the agent's next call once the real id exists).
 */

const fs = require('fs');
const path = require('path');
const { timedSync } = require('./timed-sync.js'); // PURE: the store-write clock (design 011 lane 1, store-timing)
const { applyClear, CLEARED_TEXT } = require('./record-clear');
const TD = require('./task-delta.js'); // PURE (lane task-group-fanout): a broadcast carries the changed keys, never the store
const SR = require('./store-read.js');
const HOLD = require('./store-read-hold.js');   // 主开发 r3005 (the content stores): session-status.json under the store-read law
const STATUS_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && !!v.statuses && typeof v.statuses === 'object' && !Array.isArray(v.statuses);
const TQ = require('./team-question.js');
const { keysOf } = require('./id-changes.js');
const belt = require('./agent-output-belt.js'); // lane agent-output-sinks: the sink belt — a status reason / detail a reader sees never carries a credential in the clear // PURE: "Clear content…" (2026-09-28) — this store holds the door (clearHistory)

// A Task (= a session) has one of these states; `done` = this piece of work is
// finished (the "岗位/Task Group" itself has no status — only archive).
const STATES = ['working', 'needs-input', 'blocked', 'review', 'done'];
const URGENCIES = ['low', 'normal', 'high', 'urgent'];
const MAX_ENTRIES = 500;

class SessionStatusManager {
  constructor({ dataDir, onChange, onWriteError = null, idChanges = null }) {
    this._file = path.join(dataDir, 'session-status.json');
    this._onChange = onChange || (() => {});
    this._onWriteError = typeof onWriteError === 'function' ? onWriteError : null; // lane-dead-bridge: a failed background write is NAMED (src/server/fd-gauge.js), never a crash
    this._writeFailures = 0;
    this._state = { statuses: {} };
    // lane task-group-fanout: every broadcast is numbered within this boot ({ epoch, base, seq }) — a client whose mirror is
    // not exactly at `base` re-fetches GET /api/session-status (which answers syncMark()), never a stale mirror
    this._epoch = Date.now(); this._seq = 0; this._pruned = null;
    this._writeTimer = null; this._dirty = false; this._lastWritten = null;
    // THE STORE-READ LAW (主开发 r3005, the content stores; src/store-read-hold.js). The release read ANY failure as «no status» and
    // the next status of any agent wrote over the file within seconds: every task's state, urgency and reason, the history and the
    // pending override notices gone. HELD: an agent's status, the person's override or clear and a «Clear content…» of an entry are
    // refused by name (503 status_unread); the server's own bookkeeping (a rekey, a queued notice, an event) waits — nothing is
    // written over the file; the board says it once; it is read again off the loop. Torn bytes are kept aside once per content,
    // then it starts empty. A restart while held reads the same file again. NO REMOVER reads its silence: an entry leaves only by
    // its own clear, «Clear content…» and the 500-entry bound — all inside this store, none by a sweep of what it does not name.
    this._hold = HOLD.create({
      file: this._file, valid: STATUS_SHAPE, code: 'status_unread', aside: (mark) => this._file + '.corrupt-' + mark,
      words: (h) => `VibeSpace cannot read the conversations' statuses right now (${h.code}); it reads them again by itself every few minutes. No status is lost: nothing is written over them, and every status change waits until it reads`,
      log: (s) => console.warn('[session-status] ' + s),
      onLift: (v) => this._lifted(v),
    });
    let read; try { read = { text: timedSync('session-status.read', () => fs.readFileSync(this._file, 'utf-8')) }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: STATUS_SHAPE });
    if (this._hold.start(a0) === 'data') { this._state = a0.value; this._lastWritten = JSON.stringify(this._state, null, 2); } // (avoid a redundant first write)
    this._ids = idChanges ? idChanges.keeper('the status record', () => { if (!this._hold.held()) this.followIds(); }) : null;
    this._normalize();
  }

  /** the old single pendingNotice → the list (at a start, and at a lift) */
  _normalize() {
    // THE NOTICE SLOT IS A QUEUE (agent browser P1, design §3.8 layer ②): a
    // file an older build wrote carries ONE fixed-shape `pendingNotice`; it is
    // lifted into `pendingNotices: [{kind:'status-override', …}]` once, here,
    // so every reader below sees one shape.
    for (const rec of Object.values(this._state.statuses)) {
      if (!rec || typeof rec !== 'object') continue;
      if (!Array.isArray(rec.pendingNotices)) rec.pendingNotices = [];
      if (rec.pendingNotice && typeof rec.pendingNotice === 'object') rec.pendingNotices.push({ kind: 'status-override', ...rec.pendingNotice });
      delete rec.pendingNotice;
    }
    if (this._ids && !this._hold.held()) this.followIds();   // where the file has become the memory, and nothing was written yet
  }
  /** row B-f2a0 (主开发 r17366): THE RECORDS FOLLOW EVERY CHANGE OF A CONVERSATION'S ID that they have not followed yet (src/server/id-changes-store.js); the number of the last one stands beside them
   *  (`followed`), in the same write. A step answers rekey's count (0: no record; its program is not known: null) */
  followIds() {
    const r = this._ids.follow(this._state, (c) => { const keys = keysOf(c); return keys && this.rekey(...keys); });
    if (r.save) this._save();
  }
  /** the hold lifted (the file read again): its records back — or, torn bytes kept aside, empty — and every board told */
  _lifted(v) {
    this._state = v && typeof v === 'object' && v.statuses && typeof v.statuses === 'object' ? v : { statuses: {} };
    this._lastWritten = v ? JSON.stringify(this._state, null, 2) : null;   // (what the file holds: taken before _normalize, whose moves have to be written)
    this._normalize();
    this._notify(Object.keys(this._state.statuses));
  }
  /** held (session-status.json could not be read): the words a person reads, null when it reads */
  heldWords() { return this._hold.words(); }
  isHeldUnread() { return !!this._hold.held(); }

  // In-memory state + broadcast are updated synchronously by the callers; disk
  // persistence is DEBOUNCED (single process → no cross-process race) and
  // content-compared, so a burst of status updates coalesces into one write
  // instead of a synchronous full-file writeFileSync per update. Flushed on exit.
  _save() {
    if (!this._hold.writable('a status change')) return;   // held: nothing written over it
    const keys = Object.keys(this._state.statuses);
    if (keys.length > MAX_ENTRIES) {
      keys.sort((a, b) => (this._state.statuses[a].at || 0) - (this._state.statuses[b].at || 0));
      for (const k of keys.slice(0, keys.length - MAX_ENTRIES)) { delete this._state.statuses[k]; (this._pruned = this._pruned || []).push(k); }   // …and the next broadcast names them gone
    }
    this._dirty = true;
    // lane hub-loop-stalls commit 2: through THE STORE WRITER (its own thread; on a slow storage this rename held the
    // loop for its whole delay) — a burst still coalesces (its 500 ms debounce); a failed write keeps the state dirty, is
    // retried by the writer (1 s … 60 s) and REPORTED through onWriteError, never thrown (lane-dead-bridge 2026-09-30)
    require('./store-writer.js').storeWriter().dirty(this._file, { name: 'session-status.write', debounceMs: 500,
      produce: () => {
        if (!this._dirty) return null;
        const json = JSON.stringify(this._state, null, 2);
        this._dirty = false;
        if (json === this._lastWritten) return null;   // no real change → no write
        this._writing = json;
        return json;
      },
      onWritten: (ok, e) => {
        if (ok) { this._lastWritten = this._writing; this._writeFailures = 0; return; }
        this._dirty = true;
        if (e && e.code === 'EDROPPED') return;   // r12547 F1: dropped by the writer, not failed — owed again (the next write makes the whole map from memory); no failure counted, no gauge line
        this._writeFailures = (this._writeFailures || 0) + 1;
        try { this._onWriteError?.(e, this._file + '.tmp', { failures: this._writeFailures, retryMs: Math.min(60000, 1000 * 2 ** Math.min(6, this._writeFailures - 1)) }); } catch { }
      } });
  }

  /** round 2 (law B): an agent's own report, the person's override or clear — acts nothing re-derives: the writer's NEXT
   *  write (rank 0 at a stop), and the promise resolves when it is on disk (false: it failed — kept, retried) — the route
   *  answers after it */
  persisted() {
    if (!this._dirty) return Promise.resolve(true);
    const W = require('./store-writer.js').storeWriter();
    if (W.pending(this._file)) W.dirty(this._file, { name: 'session-status.write', rank: 0 });
    return W.durable(this._file);
  }

  // Synchronous flush for process exit (SIGINT/SIGTERM), like SyncStore/layouts — the stop's hand-over only (B-574d S-small: a
  // person's clear rides its landing, clearHistory); during the hub's exit the writer only keeps it dirty and its bounded exit
  // flush writes it.
  flush() { if (this._dirty) this._save(); require('./store-writer.js').storeWriter().flushSync([this._file]); }

  // `extra` rides the broadcast beside the statuses: a history clear names what it touched (`cleared: [{key, ats}]` —
  // ids only) because the statuses map it sends may be EXACTLY what every client already holds (a cleared entry that is
  // not the current status) and a client's change guard would drop it (lane-redact verify r5: the sidebar's expanded
  // card kept the cleared words for good)
  // lane task-group-fanout (measured: ALL 500 records, 106 KB, to every client per `vibespace-status`): the broadcast carries
  // the records of the keys a write touched (+ the ones the bound pruned, as `removed`) and its place in the order (`sync`)
  _notify(keys = [], extra = null) {
    const touched = [...[].concat(keys || []), ...(this._pruned || [])];
    this._pruned = null;
    this._seq += 1;
    const d = TD.statusChange(touched, this._state.statuses);
    try { this._onChange(d.statuses, { ...(extra || {}), sync: { removed: d.removed, epoch: this._epoch, base: this._seq - 1, seq: this._seq } }); } catch { }
  }
  /** where GET /api/session-status's answer sits in the broadcast order */
  syncMark() { return { epoch: this._epoch, seq: this._seq }; }

  snapshot() { return this._state.statuses; }

  get(key) { return this._state.statuses[key] || null; }

  // Status-change HISTORY per session (capped) — the expanded card shows this
  // timeline. Appended on every set/clear; entries are immutable snapshots.
  _logHistory(key, entry) {
    if (!this._state.history || typeof this._state.history !== 'object') this._state.history = {};
    const arr = this._state.history[key] || (this._state.history[key] = []);
    const last = arr[arr.length - 1];
    // Skip no-op repeats (agents re-assert the same state; a heartbeat isn't history)
    if (last && last.state === entry.state && last.urgency === entry.urgency && last.reason === entry.reason && last.setBy === entry.setBy) return;
    arr.push(entry);
    if (arr.length > 50) arr.splice(0, arr.length - 50);
  }

  history(key) { return this._state.history?.[key] || []; }

  /** A NON-STATUS timeline event (design-unknown-records, 2026-09-21): today the claude
   *  `vcs_state_changed` fact ({event:'vcs', kind, branch, at}). Appended to the same
   *  per-session history the Session Properties timeline reads, never a status write
   *  (the effective status is untouched, no pendingNotice, no broadcast — the
   *  active-sessions push that carries the fact re-renders the panel). */
  noteEvent(key, entry) {
    if (this._hold.held()) return;   // held: the event waits for nothing — it is the store's own bookkeeping
    if (!key || !entry || typeof entry !== 'object' || typeof entry.event !== 'string') return;
    if (!this._state.history || typeof this._state.history !== 'object') this._state.history = {};
    const arr = this._state.history[key] || (this._state.history[key] = []);
    arr.push({ ...entry, setBy: 'agent', at: Number.isFinite(entry.at) ? entry.at : Date.now() });
    if (arr.length > 50) arr.splice(0, arr.length - 50);
    this._save();
  }

  _validate({ state, urgency, reason, detail }) {
    if (state != null && !STATES.includes(state)) throw new Error(`state must be one of ${STATES.join('/')}`);
    if (urgency != null && !URGENCIES.includes(urgency)) throw new Error(`urgency must be one of ${URGENCIES.join('/')}`);
    return {
      state: state ?? null,
      urgency: urgency ?? null,
      reason: typeof reason === 'string' && reason.trim() ? reason.trim().slice(0, 300) : null,
      // reason = the one-liner shown on chips/board; detail = optional full
      // context, surfaced in Session Properties / on demand only.
      detail: typeof detail === 'string' && detail.trim() ? detail.trim().slice(0, 2000) : null,
    };
  }

  /** row B-5418: WITH WHOM A MEMBER WAITS, beside its waiting state: its lead or the person (src/team-question.js `lies`; src/server/team-questions.js writes it). The next word of the agent or the person is a new record, without it. → whether it was written */
  setLies(key, lies) {
    if (this._hold.held()) return false; const rec = this._state.statuses[key], next = TQ.normalizeLies(lies); if (!rec || !rec.state || !next) return false;
    rec.lies = next; this._save(); this._notify([key]); return true;
  }

  /** row B-5418: A TURN ENDED THAT BEGAN AT `began`: what the agent had said of itself before that is over (`past`), for it was asked on, or went on, and said nothing anew. Held against the turn's BEGINNING: a word of the very turn that ends stands. What the person set stands till they change it.
   *  That it NEEDS AN ANSWER goes only once the person wrote to it behind that (`typedAt`): a job's result or a message of another conversation answers nothing. A member's word (`lies`) has a question of its own beside it, which stands for itself, and its lead may have answered that: its word goes as any other.
   *  The record stays as it was, with its hour; the pages show it no more (src/lib/team-model.js asListed) → whether it is over now */
  turnOver(key, began, { typedAt = 0 } = {}) {
    if (this._hold.held()) return false; const rec = this._state.statuses[key]; if (!rec || rec.past || rec.setBy !== 'agent' || !(rec.state || rec.reason) || !(Number(began) > 0) || !(Number(rec.at) < began)) return false;
    if (rec.state === 'needs-input' && !rec.lies && !(Number(typedAt) > Number(rec.at))) return false;
    rec.past = true; this._save(); this._notify([key]); return true;
  }

  setByAgent(key, fields) {
    this._hold.refuse('setting this status');
    const v = this._validate(fields);
    const _dd = path.dirname(this._file);   // agent-output-sinks: belt the AGENT's own notice only (never setByUser, never a system NOTICE_RENDERERS queue item)
    if (v.reason) v.reason = belt.maskForSink(v.reason, { dataDir: _dd, message: true });
    if (v.detail) v.detail = belt.maskForSink(v.detail, { dataDir: _dd, message: true });
    if (!v.state && !v.urgency && !v.reason && !v.detail) return this.clear(key, 'agent');
    const prev = this._state.statuses[key], lies = v.state ? TQ.normalizeLies(fields.lies) : null;   // (row B-5418: the route's word, never the agent's)
    this._state.statuses[key] = {
      ...v, ...(lies ? { lies } : {}), setBy: 'agent', at: Date.now(),
      // undelivered notices survive an agent re-set (still worth telling)
      pendingNotices: prev?.pendingNotices || [],
    };
    this._logHistory(key, { ...v, setBy: 'agent', at: Date.now() });
    this._save(); this._notify([key]);
    return this._state.statuses[key];
  }

  setByUser(key, fields) {
    this._hold.refuse('changing this status');
    const v = this._validate(fields);
    const prev = this._state.statuses[key];
    const overriding = prev && prev.setBy === 'agent'
      && (prev.state !== v.state || prev.urgency !== v.urgency);
    if (!v.state && !v.urgency && !v.reason && !overriding) return this.clear(key, 'user');
    this._state.statuses[key] = {
      ...v, setBy: 'user', at: Date.now(),
      pendingNotices: [
        ...(prev?.pendingNotices || []),
        ...(overriding ? [{ kind: 'status-override', agent: { state: prev.state, urgency: prev.urgency, reason: prev.reason }, user: { state: v.state, urgency: v.urgency }, at: Date.now() }] : []),
      ],
    };
    this._logHistory(key, { ...v, setBy: 'user', at: Date.now() });
    this._save(); this._notify([key]);
    return this._state.statuses[key];
  }

  clear(key, by) {
    this._hold.refuse('clearing this status');
    const prev = this._state.statuses[key];
    if (!prev) return null;
    if (by === 'user' && prev.setBy === 'agent') {
      // clearing the agent's status is also an override worth mentioning
      this._state.statuses[key] = {
        state: null, urgency: null, reason: null, setBy: 'user', at: Date.now(),
        pendingNotices: [...(prev.pendingNotices || []), { kind: 'status-override', agent: { state: prev.state, urgency: prev.urgency, reason: prev.reason }, user: null, at: Date.now() }],
      };
    } else if ((prev.pendingNotices || []).length) {
      // a record that still carries undelivered notices keeps them (an agent's
      // own clear must not eat a browser-profile notice queued for it)
      this._state.statuses[key] = { state: null, urgency: null, reason: null, setBy: by || 'user', at: Date.now(), pendingNotices: prev.pendingNotices };
    } else {
      delete this._state.statuses[key];
    }
    this._logHistory(key, { state: null, urgency: null, reason: null, setBy: by || 'user', at: Date.now(), cleared: true });
    this._save(); this._notify([key]);
    return null;
  }

  /**
   * "CLEAR CONTENT…" — THE door for a status HISTORY entry (2026-09-28). An entry
   * has no id: it is named by (key, at). Each instant is looked up under `key`,
   * each entry of that instant asked `allow(entry)` (the caller's PURE
   * clearVerdict) and cleared IN PLACE (src/record-clear.js applyClear: the
   * reason becomes the ONE sentence, the detail goes; state, urgency, setBy, at
   * and position stay). The COPIES of those words go with it: the CURRENT record
   * (`statuses[key]` repeats the newest entry's reason/detail — the card chips,
   * the "Now" row and `vibespace-msg list` read it) when its reason OR its detail
   * still says what the cleared entry said, and a queued status-override notice that quotes it (it
   * would be injected into the agent's next turn). ONE save and ONE broadcast —
   * history itself is not in the broadcast; Session Properties refetches it on
   * every `session-status-updated`. Returns {cleared: [ats], already: [ats],
   * unknown: [ats], refused: [{at, code, why, status}]}. `landed(ok)` (the clear's answer, B-574d S-small): called ONCE —
   * after the broadcast at the map's landing (or false at the bound / the exit) when anything was cleared or found cleared,
   * else at once (true); never when the call throws.
   */
  clearHistory(key, ats, { by = 'owner', at = Date.now(), allow = null, landed = null, press = false } = {}) {
    if (this._hold.held()) { if (landed) landed(true); return { cleared: [], already: [], unknown: [], refused: [].concat(ats || []).map((a) => ({ at: a, code: 'status_unread', why: this._hold.words(), status: 503 })) }; }   // held: nothing cleared, said
    const out = { cleared: [], already: [], unknown: [], refused: [] };
    const arr = (this._state.history && this._state.history[key]) || [];
    const rec = this._state.statuses[key] || null;
    for (const want of new Set((Array.isArray(ats) ? ats : [ats]).map(Number))) {
      const hits = Number.isFinite(want) ? arr.filter((h) => h && Number(h.at) === want) : [];
      if (!hits.length) { out.unknown.push(want); continue; }
      let any = false, refused = null;
      for (const h of hits) {
        const v = allow ? allow(h) : { ok: true };
        if (!v || !v.ok) { refused = v || { code: 'not_yours' }; continue; }
        const oldReason = typeof h.reason === 'string' ? h.reason : '';
        const oldDetail = typeof h.detail === 'string' ? h.detail : '';
        const r = applyClear(h, { kind: 'status', by, at });
        if (!r.changed) continue;
        any = true;
        // the current record, when it still carries these words — its reason OR its detail
        // (verify r1: an entry set with `--detail` and no reason left the current record's
        // detail, the Session Properties "Now" row's expander, untouched)
        if (rec && ((oldReason && rec.reason === oldReason) || (oldDetail && rec.detail === oldDetail))) applyClear(rec, { kind: 'status', by, at });
        for (const n of (rec && Array.isArray(rec.pendingNotices) ? rec.pendingNotices : [])) {
          if (n && n.kind === 'status-override' && n.agent && oldReason && n.agent.reason === oldReason) n.agent.reason = CLEARED_TEXT;
        }
      }
      if (any) out.cleared.push(want);
      else if (refused) out.refused.push({ at: want, code: refused.code || 'not_yours', why: refused.why || '', status: refused.status || 403 });
      else out.already.push(want);
    }
    // ON DISK BEFORE THE OWNER IS TOLD (lane-redact verify r4, reproduced): `_save` here is a 500 ms debounce flushed on
    // SIGTERM only — a SIGKILL / OOM inside that window brought the reason back at the next boot after the route had
    // answered "cleared". B-574d family (4), S-small (主开发 r12116): the write is the store writer's (rank 0, off the loop) and
    // the clear's broadcast and its answer RIDE ITS LANDING (_rideClear; user-todos.js clearItems says the same) — the hub's
    // loop never waits for the disk; a press that finds its entries already cleared waits for the same landing
    if (out.cleared.length) { this._save(); this._rideClear(() => this._notify([key], { cleared: [{ key, ats: out.cleared.slice() }] }), landed, press); }
    else if (landed && out.already.length) this._rideClear(null, landed, press);
    else if (landed) landed(true);
    return out;
  }
  /** B-574d family (4), S-small (主开发 r12116): a history clear's broadcast (`step`) runs ONCE, on the writer's settle, when the
   *  map owed at the clear is on disk (the writer's afterLanding: never before it, never twice); `landed(ok)` — the clear's
   *  answer — is called ONCE after it: true at the landing; false at today's bound (the writer's synchronous bound, a third of
   *  the stop grace — the wait the clear's synchronous flush had; the broadcast still rides the later landing) or at the
   *  exit's last pass (the map not on disk: its broadcast never runs) */
  _rideClear(step, landed, press = false) {
    const W = require('./store-writer.js').storeWriter();
    const bound = Number.isFinite(W.graceMs) ? require('./store-pace.js').syncBoundMs(W.graceMs) : undefined;   // r12266 (3): ONE read of the writer's grace — its synchronous bound, as the writer derives it
    require('./store-writer.js').ride(W, this._file, step || (() => { }), { what: 'a status history clear\'s broadcast', timeoutMs: bound, press, answer: landed ? (ok) => landed(!!ok) : null });
  }

  // Move a webui:<id> placeholder record onto the real sessionKey once known — and (row B-9bf6, the group half, 主开发 r11403 G4) a
  // conversation's OLD key onto its new one at an adopted id change (src/server/task-groups-wiring.js followIdChange). MOVED, never
  // added: where a record already stands under the new key, the one that HAS a state wins over one that has none (a notice alone never
  // beats a status, r11427 (1)); between two of a kind the NEWER written one (its `at`; a tie keeps the new key's). The other's queued
  // notices ride with it, in time order, under the queue's own rule (one notice a ONE-STATE kind, the newest: never told twice) and
  // its bound; the two histories merge in time order. Both callers get it: the id-change hook and the webui road
  // (src/agent-routes/status.js). → how many records moved (0 or 1); null while held (nothing moved: the webui road rekeys again at the
  // agent's next status; an id change's record follows as the file reads, by the list of the changed ids: followIds)
  rekey(fromKey, toKey) {
    if (this._hold.held()) return null;
    const from = this._state.statuses[fromKey], to = this._state.statuses[toKey];
    if (fromKey === toKey || !from) return 0;
    if (!to) this._state.statuses[toKey] = from;
    else {
      const stated = (r) => r.state != null;
      const [win, lose] = stated(from) !== stated(to) ? (stated(from) ? [from, to] : [to, from]) : ((Number(from.at) || 0) > (Number(to.at) || 0) ? [from, to] : [to, from]);
      const all = [lose, win].flatMap((r) => (Array.isArray(r.pendingNotices) ? r.pendingNotices : [])).sort((a, b) => (Number(a && a.at) || 0) - (Number(b && b.at) || 0));
      const owed = all.filter((n, i) => !(n && ONE_STATE_KINDS.has(n.kind)) || !all.slice(i + 1).some((m) => m && m.kind === n.kind));
      this._state.statuses[toKey] = owed.length ? { ...win, pendingNotices: owed.slice(-MAX_NOTICES) } : win;
    }
    delete this._state.statuses[fromKey];
    const h = this._state.history?.[fromKey];
    if (h) {
      if (!this._state.history[toKey]) this._state.history[toKey] = h;
      else this._state.history[toKey] = [...h, ...this._state.history[toKey]].sort((a, b) => (Number(a && a.at) || 0) - (Number(b && b.at) || 0)).slice(-50);
      delete this._state.history[fromKey];
    }
    this._save(); this._notify([fromKey, toKey]);
    return 1;
  }
  /** row B-333c (主开发 r19514): THE CONVERSATION IS DELETED: its status with its words, the older ones, and the notices that wait for its next turn → was there anything; null while the file is held unread (src/server/conversation-delete.js keeps the debt) */
  dropConversation(key) {
    if (this._hold.held()) return null;
    const parts = [this._state.statuses, this._state.history].filter((m) => m && Object.hasOwn(m, key));
    for (const m of parts) delete m[key];
    if (parts.length) { this._save(); this._notify([key]); }
    return parts.length > 0;
  }

  // THE QUEUE OF TYPED NOTICES (agent browser P1, design §3.8 layer ②). One
  // slot used to hold ONE fixed-shape status-override notice, `renderNotice`
  // was hardcoded to its sentence and the sole injection site consumed one and
  // `break`-ed — so a second producer (a browser-profile change, a mid-task
  // pin) would have overwritten it or been overwritten by it: a silently
  // dropped <system-reminder> in a feature whose whole purpose is that a
  // notice is not silently dropped. Now every producer `pushNotice`s a
  // `{kind, …}`, the renderer dispatches on `kind` (an unknown kind is refused
  // LOUDLY at push time, never rendered as garbage), and the injection site
  // DRAINS. Zero billed turns: the text rides the user's own next message.
  // `replaceKind` (verify r1 A3/A6 of lane browser-stuck, 2026-09-28): a producer whose notices describe ONE present
  // state (a page dialog) keeps ONE pending notice per key — a page answered ten times in the live view queued ten
  // stale `browser-dialog` notices and the bound evicted the takeover notice the agent was owed (reproduced).
  pushNotice(key, notice, { replaceKind = false } = {}) {
    if (this._hold.held()) return 0;   // held: a notice is never queued into an unread record (nothing written over it)
    const n = notice && typeof notice === 'object' ? notice : null;
    if (!n || !NOTICE_RENDERERS[n.kind]) throw new Error(`pushNotice: unknown notice kind ${JSON.stringify(n && n.kind)} (one of ${Object.keys(NOTICE_RENDERERS).join('/')})`);
    const rec = this._state.statuses[key] || (this._state.statuses[key] = { state: null, urgency: null, reason: null, setBy: null, at: Date.now(), pendingNotices: [] });
    if (!Array.isArray(rec.pendingNotices)) rec.pendingNotices = [];
    // B-0645 (5): a ONE-STATE notice the record already holds, word for word, is no news — nothing written, nobody notified (a
    // retry loop that is told the same thing every 30 s made ~90 writes and broadcasts an hour for one pending line)
    if (ONE_STATE_KINDS.has(n.kind) && rec.pendingNotices.some((x) => x && x.kind === n.kind && String(x.text || '') === String(n.text || ''))) return rec.pendingNotices.length;
    if (replaceKind || ONE_STATE_KINDS.has(n.kind)) rec.pendingNotices = rec.pendingNotices.filter((x) => !(x && x.kind === n.kind));
    // row B-54e3: …or ONE state OF A THING it names (`about`: a browser whose client ended): two browsers are two notices
    if (n.about) rec.pendingNotices = rec.pendingNotices.filter((x) => !(x && x.kind === n.kind && x.about === n.about));
    // BOUNDED: a producer that fires faster than the user types must not grow
    // the record without limit; the newest notices are the ones that describe
    // the present, so the oldest go first.
    rec.pendingNotices.push({ ...n, at: Number(n.at) || Date.now() });
    if (rec.pendingNotices.length > MAX_NOTICES) rec.pendingNotices.splice(0, rec.pendingNotices.length - MAX_NOTICES);
    this._save(); this._notify([key]);
    return rec.pendingNotices.length;
  }

  /** Withdraw the pending notices `pred` names (a notice about a state that ended before the agent's turn — a page dialog
   *  answered in the live view: its next verb says so instead). → how many went. */
  dropNotices(key, pred) {
    if (this._hold.held()) return 0;
    const rec = this._state.statuses[key];
    if (!rec || !Array.isArray(rec.pendingNotices) || !rec.pendingNotices.length || typeof pred !== 'function') return 0;
    const keep = rec.pendingNotices.filter((x) => { try { return !pred(x); } catch { return true; } });
    const n = rec.pendingNotices.length - keep.length;
    if (!n) return 0;
    rec.pendingNotices = keep;
    if (!keep.length && !rec.state && !rec.urgency && !rec.reason) delete this._state.statuses[key];
    this._save(); this._notify([key]);
    return n;
  }

  /** What is queued for a key, without consuming it (a UI hint, a test). */
  pendingNotices(key) { return (this._state.statuses[key]?.pendingNotices || []).slice(); }

  // Pull (and clear) EVERY pending notice — called when the user sends their
  // next chat message; the caller renders each and appends them all.
  // `count` (channel-jump verify r7): consume only the OLDEST `count` — the injection takes the prefix that fits
  // whole under its cap and leaves the rest queued, so a notice is consumed exactly when it rides.
  consumeNotices(key, count = null) {
    if (this._hold.held()) return [];
    const rec = this._state.statuses[key];
    if (!rec || !Array.isArray(rec.pendingNotices) || !rec.pendingNotices.length) return [];
    const n = count == null ? rec.pendingNotices.length : Math.max(0, Math.min(rec.pendingNotices.length, Math.floor(Number(count)) || 0));
    if (!n) return [];
    const list = rec.pendingNotices.slice(0, n);
    rec.pendingNotices = rec.pendingNotices.slice(n);
    if (!rec.pendingNotices.length && !rec.state && !rec.urgency && !rec.reason) delete this._state.statuses[key];
    this._save(); this._notify([key]);
    return list;
  }

  /** The one renderer: dispatches on `kind`; a notice with no kind is the
   *  legacy status-override shape (files older builds wrote). */
  static renderNotice(notice) {
    const kind = notice && notice.kind ? String(notice.kind) : 'status-override';
    const r = NOTICE_RENDERERS[kind];
    return r ? r(notice) : '';
  }
  static renderNotices(list) { return (list || []).map((n) => SessionStatusManager.renderNotice(n)).filter(Boolean).join('\n'); }
  static get NOTICE_KINDS() { return Object.keys(NOTICE_RENDERERS); }
}

const MAX_NOTICES = 8;
// lane chrome-157 (the re-run's F2): kinds whose notice describes ONE present state — a conversation holds at most one of each pending
// (the newest words), whoever pushes it, so a run of them never evicts what another kind owes the agent (a takeover's notice)
const ONE_STATE_KINDS = new Set(['browser-download-folder']);
function renderStatusOverride(notice) {
  const fmt = (s) => s ? `state=${s.state || 'unset'}, urgency=${s.urgency || 'unset'}${s.reason ? `, reason="${s.reason}"` : ''}` : null;
  const agent = fmt(notice.agent);
  const user = fmt(notice.user);
  return '<system-reminder>\n'
    + (notice.user
      ? `The user manually changed this session's status indicator that you had set via vibespace-status.\nYours: ${agent}\nUser set: ${user}\n`
      : `The user cleared the status indicator you had set via vibespace-status (was: ${agent}).\n`)
    + 'Treat the user\'s setting as the correct assessment and calibrate your future vibespace-status updates to their preference. Do not change it back unless the situation genuinely changes.\n'
    + '</system-reminder>';
}
/** kind → renderer. `status-override` keeps today's text verbatim; the agent
 *  browser's `browser-profile` (§3.8 layer ②) and `browser-pin` (§3.2.5 path 3)
 *  render through the PURE model so the sentence is ONE spelling. */
const NOTICE_RENDERERS = Object.freeze({
  'status-override': renderStatusOverride,
  'browser-profile': (n) => require('./browser-profiles').renderProfileChangeNotice(n),
  'browser-pin': (n) => require('./browser-profiles').renderProfileChangeNotice({ ...n, by: n.by || 'user' }),
  // agent browser P3 (§4.3.1): the zero-spend twin of the handback announcement — rides the user's next message
  'browser-handback': (n) => require('./browser-takeover').renderHandbackNotice(n),
  // the owner's ruling (2026-09-27 — "告知agent发生了打断"): the takeover's zero-spend notice — what it interrupted, read at the agent's next turn
  'browser-takeover': (n) => require('./browser-takeover').renderTakeoverNotice(n),
  // lane browser-windows verify r5 ②: the user's drive of the browser ENDED — a `tab new` refused window_busy while he drove
  // can run now; free, at the agent's next turn (it was left to poll blindly before)
  'browser-window-free': (n) => require('./browser-windows').renderDriveEndedNotice(n),
  // lane browser-stuck (2026-09-28, rule 6): a page dialog opened while the agent ran no browser command — the ONE free
  // next-turn line (never a wake); its next verb says it again, by rule 2
  'browser-dialog': (n) => require('./browser-stuck').renderDialogNotice(n),
  // lane browser-propose (2026-09-30): an approved switch told for FREE — only when the ladder's stash could not take the
  // words (the proposal runner's one carrier otherwise); the words are browser-switch.approvedText's
  'browser-proposal': (n) => '<system-reminder>\n' + String((n && n.text) || '').slice(0, 1200) + '\n</system-reminder>',
  // lane chrome-157 (the closure list S2 / S5): THE WINDOW's words — the agent's download folder in a shared browser was put back (the
  // bound, the ceiling, a takeover, its connection ended) or a download of its tab went to the person's own place; free, at its next turn
  'browser-download-folder': (n) => '<system-reminder>\n' + String((n && n.text) || '').slice(0, 600) + '\n</system-reminder>',
  // row B-54e3 (主开发 r15625 (b)): the agent's connection to a browser was ended — its program had read nothing for the whole bound
  'browser-client-ended': (n) => '<system-reminder>\n' + String((n && n.text) || '').slice(0, 600) + '\n</system-reminder>',
  // lane hooks-create (2026-10-01): the registration that CREATED the hook file reached a session that started without
  // it — ONE free next-turn note (src/hooks-late.js); agent-routes drops it unread in any OTHER process (a resume)
  'hooks-late': (n) => require('./hooks-late').renderHooksLateNotice(n),
  // lane browser-resource-care (B-afeb): a Chrome this conversation started outside vibespace-browser (debugging port, no
  // keeper mark, under its process tree) — told once per launch burst, free, at its next turn; never killed
  'browser-own-chrome': (n) => require('./memory-pressure').renderOwnChromeNotice(n),
  // row B-0bb2 (主开发 r15135 (5)): the system ended programs for memory and a large program of THIS conversation, seen before that,
  // is gone — told once a rise of the count, free, at its next turn; its cause is an «if» (a count and an absence were read)
  'memory-program-gone': (n) => require('./memory-pressure').renderGoneNotice(n),
  // lane browser-admin 2a: the user's Change build… restarted a browser this conversation uses — the relaunch's own words
  // (browser-interrupt.relaunchText: what was interrupted, its tab reopened), free, at the agent's next turn
  'browser-relaunch': (n) => '<system-reminder>\n' + require('./browser-interrupt').relaunchText({ label: n && n.label, from: n && n.from, to: n && n.to, n: n && n.n, verbs: n && n.verbs, outcome: n && n.outcome, wrote: n && n.wrote }) + '\n</system-reminder>',
  // lane fleet-feedback-marks: a mark that names the release which handled this conversation's feedback report — free, at its
  // next turn, ONE sentence for every road (src/feedback-model.js handledSentence; the note belted by the store)
  'feedback-handled': (n) => require('./feedback-model').renderHandledNotice(n),
});

module.exports = { SessionStatusManager, NOTICE_KINDS: Object.keys(NOTICE_RENDERERS), STATES, URGENCIES }; // STATES / URGENCIES: the page words each one (src/lib/value-words.js — test-ui-language ⑥)
