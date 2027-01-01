'use strict';
// AGENT FEEDBACK — THE STORE (lane agent-feedback; the model is src/feedback-model.js). data/feedback.json holds the ring
// ({ v, records, dropped, syncVersion }), written whole through writeJsonAtomic (tmp + rename) BEFORE the route answers —
// a report the agent was told "sent" survives any crash. Every change is mirrored into the `feedback` StateSync store
// (key = record id, value = the public row) so every open client redraws live (the multi-client law); the mirror is
// SERVER-OWNED: a client's state-set into it is refused (src/ws-handler.js reads `clientWrites`), its version is persisted
// here so it only ever grows across restarts (a client never sees a rollback). flush() writes a change a failed write left
// behind — server.js's shutdown / crash belts call it through the mirror like every SyncStore. ORCH tier.
// THE FORWARD (lane feedback-forward; the rules src/feedback-forward-model.js): a NEW report (never a repeat's count bump)
// is handed to `onNew` once written — the origin's forwarder queues it for the maintainer hub (src/server/feedback-forward.js).
// On the hub, `receive` keeps a FORWARDED report beside the own ones with `origin {instance, id, version, key}` (key = the
// origin key's hash): its words are PEER text — another instance's agent wrote them — so they are stored through the belt
// (src/peer-text.js); the same origin's same report again is the record already made; a list full of open reports takes no
// more of them (`hub_full`, row B-5786: the origin keeps the report — no open one is pushed out). A status change on a forwarded
// report stamps `markedAt` (strictly increasing) and `marks` answers that origin — and only it — the marks since its
// cursor; on the origin, `applyMarks` applies them to its OWN reports (the hub's note / name through the belt).
// THE ONE WHO FILED IT IS TOLD (lane fleet-feedback-marks): a status change that names a release — setStatus (the hub's
// feedback.handled, an instance's maintainer key) or an applied mark-back — hands `tell(notice, row)` the PURE
// handledNotice (its note belted: another agent's words); the wiring queues it for the filing conversation's next turn.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const M = require('../feedback-model.js');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');   // 主开发 r3005 (the content stores): feedback.json under the store-read law
const FB_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.records);
const FF = require('../feedback-forward-model.js');   // lane feedback-forward: the forward's rules (PURE)
const PT = require('../peer-text.js');   // the belt: another agent's words toward an agent (feedback.list)
const { SyncStore } = require('../sync-store.js');

// B-574d (r4725, lane lg-group-parents): a SYNCED replace through the tree's one door (src/fd-close.js renameSynced) — written only on a
// person's or an agent's act; a failed sync or close is a failed write thrown to the caller (the old file stands, the temp removed);
// only a file system with no sync at all lands, said once a run
let noSyncSaid = false;
function writeJsonAtomic(file, obj) {
  require('../fd-close.js').renameSynced(`${file}.tmp-${process.pid}`, file, JSON.stringify(obj), { where: 'feedback.json', say: (w) => { if (!noSyncSaid) { noSyncSaid = true; console.warn(`[feedback] ${w}`); } } });
}

/** The server-owned mirror: no file of its own (the store persists), refuses client writes, flushes its owner. */
class FeedbackSync extends SyncStore {
  constructor(wss, owner) { super('feedback', null, wss, { clientWrites: false }); this.owner = owner; }
  flush() { this.owner.flush(); }
}

function create({ dataDir, wss = { clients: new Set() }, now = () => Date.now(), log = () => { }, onNew = null, onRepeat = null, tell = null }) {
  const file = path.join(dataDir, 'feedback.json');
  let state = { v: 1, records: [], dropped: 0, syncVersion: 0 };
  // THE STORE-READ LAW (主开发 r3005, the content stores; src/store-read-hold.js). The release read ANY failure as «no report» and the
  // next report wrote over the file: every report and its handled mark gone. HELD: a report, a handled / open mark, a forwarded
  // report and the hub's marks are refused by name (503 feedback_unread — the filing agent hears it), the owner's list says it,
  // nothing is written over the file, it is read again off the loop. Torn bytes are kept aside once per content, then it starts
  // empty. NO REMOVER reads its silence: a report leaves only by the ring's own bound (M.fold) inside this store.
  const fromRaw = (raw) => ({ v: 1, records: raw.records.filter((r) => r && typeof r.id === 'string'), dropped: Number(raw.dropped) || 0, syncVersion: Number(raw.syncVersion) || 0 });
  const hold = HOLD.create({
    file, valid: FB_SHAPE, code: 'feedback_unread', aside: (mark) => file + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read its feedback reports right now (${h.code}); it reads them again by itself every few minutes. No report is lost: nothing is written over them, and new reports and marks wait until it reads`,
    log: (s) => log('[feedback] ' + s),
    onLift: (v) => lifted(v),
  });
  { let read; try { read = { text: fs.readFileSync(file, 'utf-8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: FB_SHAPE });
    if (hold.start(a0) === 'data') state = fromRaw(a0.value); }
  const heldRefusal = () => ({ ok: false, code: 'feedback_unread', error: hold.words(), status: 503 });
  let dirty = false;
  const unsaved = new Set();   // new reports whose write failed (row B-5786): their agent was told to try again, and its second try is a repeat — the forward hears of them at the write that lands
  const lastPost = new Map();   // session id → the instant of its last accepted report (pacing; memory only)
  const api = {};
  const sync = new FeedbackSync(wss, api);
  sync.version = state.syncVersion;
  for (const r of state.records) sync.data[r.id] = M.publicRow(r);
  let lastMark = state.records.reduce((m, r) => Math.max(m, Number(r.markedAt) || 0), 0);
  const nextMark = () => (lastMark = Math.max(now(), lastMark + 1));   // strictly increasing: the origin's cursor never skips a tie
  const belt = (s, max, kind = 'line') => (s == null || s === '' ? null : PT.toAgentText(s, { kind, max }));
  /** lane fleet-feedback-marks: a mark naming a release → the filer's notice (never throws into the mark) */
  const told = (rec) => {
    const n = tell ? M.handledNotice(rec) : null;
    if (!n) return;
    try { tell({ ...n, note: belt(n.note, 2 * M.LIMITS.noteMax) }, M.publicRow(rec)); } catch (e) { log('[feedback] the filer of', rec.id, 'was not told:', e.message); }
  };

  const save = () => {
    if (!hold.writable('a feedback change')) return false;   // held: nothing written over it (every writer refused first)
    state.syncVersion = sync.version;
    try { writeJsonAtomic(file, state); dirty = false; }
    catch (e) { dirty = true; log('[feedback] data/feedback.json not written:', e.message); return false; }
    for (const id of unsaved) {
      const r = state.records.find((x) => x.id === id);
      unsaved.delete(id);
      if (r && onNew) { try { onNew(M.publicRow(r)); } catch (e) { log('[feedback] the forward did not take report', id, (e && (e.code || e.name)) || 'an error'); } }
    }
    return true;
  };
  const mintId = () => {
    for (;;) { const id = 'fb-' + crypto.randomBytes(5).toString('hex'); if (!state.records.some((r) => r.id === id)) return id; }
  };

  /** an agent's report. caller = the ROUTE's facts: { session: {id, name}, group, harness, instance }. `answer(result)` (the
   *  route's, B-574d family (4) S-small — 主开发 r12116): called ONCE with the same result — for a NEW report once the forward
   *  outbox has it on disk (onNew's `onLanded`: a crash after the answer never loses it from the outbox; the loop never waits
   *  for that disk) — and a REPEAT of one whose filing still waits for its landing, on that landing (onRepeat, r12266 (2)) — else at once */
  api.report = (body, caller, { answer = null } = {}) => {
    let q = null;
    const out = fileReport(body, caller, (x) => { q = x; });
    if (answer) { const say = () => { try { answer(out); } catch (e) { log('[feedback] the answer to report', out && out.report && out.report.id, 'threw:', e.message); } }; if (q && typeof q.onLanded === 'function') q.onLanded(say); else say(); }
    return out;
  };
  const fileReport = (body, caller, heard) => {
    if (hold.held()) return heldRefusal();
    const v = M.validate(body);
    if (!v.ok) return v;
    const sid = caller && caller.session && caller.session.id;
    const at = now();
    const paced = M.paceVerdict(sid ? lastPost.get(sid) : 0, at);
    if (paced) return { ok: false, ...paced };
    const rec = M.makeRecord(v.value, caller, { id: mintId(), now: at });
    const f = M.fold(state.records, rec, at);
    state.records = f.list;
    state.dropped += f.dropped.length;
    for (const id of f.dropped) sync.delete(id);
    sync.set(f.record.id, M.publicRow(f.record));
    if (!save()) {
      if (!f.duplicate) unsaved.add(f.record.id);
      return { ok: false, code: 'write_failed', error: 'the report could not be written on the server — try again in a minute' };
    }
    if (sid) lastPost.set(sid, at);
    if (!f.duplicate && onNew) { try { heard(onNew(M.publicRow(f.record))); } catch (e) { log('[feedback] the forward did not take report', f.record.id, e.message); } }
    else if (f.duplicate && onRepeat) { try { heard(onRepeat(M.publicRow(f.record))); } catch { } }   // r12266 (2): a repeat waits on its first filing's landing
    return { ok: true, report: M.publicRow(f.record), duplicate: f.duplicate, chars: M.chars(v.value.text) };
  };
  /** the owner's open / handled — THE one call (the owner's PATCH and the maintainer's feedback.handled); `version` /
   *  `note`: the release that shipped the fix and a line about it (lane feedback-handled-verb) */
  api.setStatus = (id, status, { by = 'owner', version = null, note = null } = {}) => {
    if (hold.held()) return heldRefusal();
    const i = state.records.findIndex((r) => r.id === id);
    if (i < 0) return { ok: false, code: 'not_found', error: `no report ${String(id).slice(0, 40)}` };
    const s = M.setStatus(state.records[i], status, { by, now: now(), version, note });
    if (!s.ok) return s;
    if (s.record.origin) s.record.markedAt = nextMark();   // lane feedback-forward: the mark goes back when its origin next asks
    state.records[i] = s.record;
    sync.set(id, M.publicRow(s.record));
    if (!save()) return { ok: false, code: 'write_failed', error: 'the change could not be written on the server — try again in a minute' };
    told(s.record);
    return { ok: true, report: M.publicRow(s.record) };
  };
  /** THE HUB: a report another instance FORWARDED (POST /api/feedback/forward; `key` = its origin key's hash) → the record */
  api.receive = (body, { key } = {}) => {
    if (hold.held()) return heldRefusal();
    if (!FF.KEY_ID_RE.test(String(key || ''))) return { ok: false, code: 'origin_key_bad', error: 'the origin key is missing' };
    const at = now();
    const v = FF.validateForward(body, at);
    if (!v.ok) return v;
    const had = state.records.find((r) => r.origin && r.origin.key === key && r.origin.id === v.value.origin.id);
    // row B-5786: «taken» only of a report ON DISK — a write that failed left it in memory alone (503 to its origin); its repeat writes first
    if (had && dirty && !save()) return { ok: false, code: 'write_failed', error: 'the report could not be written on the hub — the origin tries again' };
    if (had) return { ok: true, duplicate: true, report: M.publicRow(had) };
    // THE BELT: another instance's agent wrote these words (and its server named the rest) — peer text, stored inert
    const f = v.value.facts, N = 2 * M.LIMITS.name;
    const value = { text: belt(v.value.text, 2 * M.LIMITS.textMax, 'block'), about: belt(v.value.about, 2 * M.LIMITS.aboutMax) || '', kind: v.value.kind };
    const facts = { session: { id: f.session.id, name: belt(f.session.name, N) }, group: f.group ? { id: f.group.id, name: belt(f.group.name, N) } : null, harness: f.harness, instance: { name: belt(f.instance.name, N), version: f.instance.version } };
    const made = M.makeRecord(value, facts, { id: mintId(), now: at });
    const rec = { ...made, at: v.value.at, lastAt: at, count: v.value.count, reporters: [], origin: { instance: made.instance.name, id: v.value.origin.id, version: v.value.origin.version, key }, markedAt: null };
    const a = FF.admit(state.records, rec);
    if (a.full) return { ok: false, code: 'hub_full', error: 'this hub holds as many open reports as it keeps — the origin keeps this one and tries again' };   // row B-5786: no open report pushed out
    state.records = a.list;
    state.dropped += a.dropped.length;
    for (const id of a.dropped) sync.delete(id);
    sync.set(rec.id, M.publicRow(rec));
    if (!save()) return { ok: false, code: 'write_failed', error: 'the report could not be written on the hub — the origin tries again' };
    return { ok: true, duplicate: false, report: M.publicRow(rec) };
  };
  /** THE HUB: the marks ONE origin may read — its own forwarded reports, marked after `since` */
  api.marks = (key, since) => (hold.held() ? heldRefusal() : FF.marksAnswer(state.records, key, since));   // r3193: held — never «no marks» to an origin (it asks again)
  /** THE ORIGIN: the maintainer's marks (src/server/feedback-forward.js's pull), each applied to the OWN report it names */
  api.applyMarks = (marks) => {
    if (hold.held()) return { ok: false, applied: 0, code: 'feedback_unread' };   // held: the marks wait (the pull asks again)
    let applied = 0;
    const done = [];
    for (const m of Array.isArray(marks) ? marks : []) {
      if (!m || typeof m !== 'object' || typeof m.id !== 'string') continue;
      const i = state.records.findIndex((r) => r.id === m.id && !r.origin);
      if (i < 0) continue;
      const a = FF.applyMark(state.records[i], { status: m.status, version: m.version, note: belt(m.note, 2 * M.LIMITS.noteMax), by: belt(m.by, 2 * M.LIMITS.name) }, now());
      if (!a.ok || !a.changed) continue;
      state.records[i] = a.record;
      sync.set(m.id, M.publicRow(a.record));
      applied++;
      done.push(a.record);
    }
    if (applied && !save()) return { ok: false, applied };
    for (const rec of done) told(rec);   // lane fleet-feedback-marks: the mark-back tells the filer, once written
    return { ok: true, applied };
  };
  /** every report, newest first, as the owner reads them */
  api.list = () => ({ ...(hold.held() ? { unread: hold.words(), code: 'feedback_unread' } : {}), reports: state.records.slice().sort(M.byNewest).map(M.publicRow), open: M.openCount(state.records), dropped: state.dropped });
  /** one session's own reports (ids: its conversation id and / or its live session id) */
  api.mine = (ids) => state.records.filter((r) => M.isMine(r, ids)).sort(M.byNewest).map(M.publicRow);
  api.flush = () => { if (dirty) save(); };
  /** r3005: the hold lifted — the reports back (or, torn bytes kept aside, none), the sync table and the mark cursor rebuilt */
  function lifted(v) {
    state = v ? fromRaw(v) : { v: 1, records: [], dropped: 0, syncVersion: sync.version };
    for (const r of state.records) sync.set(r.id, M.publicRow(r));
    lastMark = state.records.reduce((m, r) => Math.max(m, Number(r.markedAt) || 0), lastMark);
  }
  Object.assign(api, { isHeldUnread: () => !!hold.held(), _hold: hold });   // r3005: the hold's state (the suite reaches the helper)
  api.sync = sync;
  api.file = file;
  return api;
}

/**
 * THE AUTOMATION VERBS (lane feedback-handled-verb — the owner 2026-10-20: 「你处理过的 agent 反馈你怎么不进行标记呢？」;
 * src/server/automation-engine.js `verbs`). The maintainer conversation ships the fixes but had no door to mark the reports:
 * a conversation the owner GRANTED a key holding these verbs now has one. The grant, the first-use card, the vault and the
 * audit are the engine's — nothing here judges who may call.
 *   feedback.handled  the OWNER's own act through THE SAME store call PATCH /api/feedback/:id makes (`store.setStatus`):
 *                     the release that shipped the fix and the note stamped, `by` = the calling conversation's name — the
 *                     sheet says «handled in year.month.n by <name>»; the StateSync mirror and data/feedback.json follow as
 *                     for the owner's click
 *   feedback.list     the OPEN reports with their ids. Their words are OTHER agents' (a report, its about, the reporting
 *                     conversation's and its Task Group's names), so every piece leaves through the belt (src/peer-text.js:
 *                     the text a block, the rest pieces) — the reporters list never leaves (publicRow drops it)
 */
function automationVerbs({ store }) {
  const piece = (v, max) => (v == null || v === '' ? null : PT.toAgentText(v, { kind: 'line', max }));
  // the bounds in UTF-16 units: a stored field is ≤ its LIMITS in characters (a character may be two units)
  const agentRow = (r) => ({
    id: r.id, at: r.at, lastAt: r.lastAt, kind: r.kind, count: r.count, harness: r.harness,
    about: piece(r.about, 2 * M.LIMITS.aboutMax) || '', text: PT.toAgentText(r.text, { kind: 'block', max: 2 * M.LIMITS.textMax }),
    session: { id: r.session.id, name: piece(r.session.name, 2 * M.LIMITS.name) },
    group: r.group ? { id: r.group.id, name: piece(r.group.name, 2 * M.LIMITS.name) } : null,
    instance: { name: piece(r.instance.name, 2 * M.LIMITS.name), version: piece(r.instance.version, 2 * M.LIMITS.name) },
    origin: r.origin ? piece(r.origin.instance, 2 * M.LIMITS.name) : null,   // lane feedback-forward: forwarded from that instance
  });
  return {
    'feedback.handled': (args, { caller }) => {
      // lane fleet-feedback-marks: the maintainer key (no conversation) marks as THE MAINTAINERS — the sheet words it
      const r = store.setStatus(args.id, 'handled', { by: caller.maintainer ? M.MAINTAINER_BY : caller.name || caller.sessionKey || caller.conversationId, version: args.version, note: args.note });
      // lane feedback-forward: a FORWARDED report's mark goes back to its origin on that instance's next pull (≤ 6 h)
      return r.ok ? { ok: true, id: r.report.id, status: r.report.status, version: r.report.handledVersion, by: r.report.handledBy, ...(r.report.origin ? { markBack: piece(r.report.origin.instance, 2 * M.LIMITS.name) } : {}) } : { ok: false, code: r.code, why: r.error };
    },
    'feedback.list': () => {
      const l = store.list();
      if (l.code === 'feedback_unread') return { ok: false, code: 'feedback_unread', why: l.unread };   // r3193: held — never «0 open» from an unread list
      const open = l.reports.filter((r) => r.status !== 'handled');
      return { ok: true, open: open.length, reports: open.map(agentRow) };
    },
  };
}

module.exports = { create, automationVerbs };
