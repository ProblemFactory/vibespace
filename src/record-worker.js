'use strict';
/**
 * record-worker.js — THE TWO THREADS OF THE RECORDS, one file in two roles (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *   MAKER     makes them, and is the one place that opens one for writing. It reads the sources: a slow drive holds it, and nobody else.
 *   ANSWERER  (`workerData.role` 'answer') opens them read-only and does nothing else: no source, no folder of the hub's. What a window asks is answered while the maker works, or stands.
 *
 * Their owner is src/server/conversation-record.js, which starts them and hands each one act at a time. The hub's own thread never opens a record, nor reads a source for one.
 *   ask     { id, op: 'open', dir, of?, most? }                                                 the folder, held from then on (src/record-store.js); `of`: the data folder whose records are meant
 *           { id, op: 'make', program, host?, conv, who, where, makes, only? } · { id, op: 'drop', whose } · { id, op: 'find', program, host?, conv } · { id, op: 'sizes' }
 *           { id, op: 'whose' } · { id, op: 'drop-who', digests }: by the digests under which deleted ones are known · { id, op: 'branches', digests }: whose records have words of these
 *           { id, op: 'missing' } · { id, op: 'of-file', who } · { id, op: 'against', file, kept?, than? } · { id, op: 'moved', stem, src } · { id, op: 'drop-stem', stem }: of conversations whose program's own file is gone (src/record-copy.js)
 *           { id, op: 'newest' | 'page' | 'turns' | 'search' | 'places' | 'tail' | 'lines', file, … } (the answerer: src/record-reader.js) · { id, op: 'let-go', file }: it was made anew, or dropped
 *   answer  { id, ok: true, …what it says, ms } · { id, ok: false, code } · { id, moves: true }: a part of a long file was read, and the act goes on
 */
const { parentPort, isMainThread, workerData } = require('worker_threads');
if (isMainThread) throw new Error('record-worker.js runs as a worker thread (src/server/conversation-record.js starts it)');
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const STORE = require('./record-store.js');
const { answerMemory } = require('./worker-memory.js');

const digest = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 16);
/** the version of who reads: what a card is made of changes with these files, and a record of another version is made anew when it is asked for. Every file that the reader loads, but those that only fetch bytes (scripts/test-record-source.mjs ⑤ holds the list against what is loaded) */
const READERS = 'acp-message-manager.js message-window.js message-manager.js normalizers.js artifacts.js harnesses/artifacts-of.js agy-not-written.js agy-tool-args.js assistant-note.js browser-stale.js card-homes.js card-search-text.js channel-ref.js conversation-facts.js cost-segments.js file-type-table.js group-card.js helper-ask.js ask-facts.js hidden-chars.js history-seam.js history-weight.js image-attach-rule.js inbox-reply-text.js jump-kill.js model-refusal.js notification-senders.js permission-outcome.js queue-chips.js queue-putback.js record-shape.js reset-credit.js rewind-cut.js rewind-ops.js safety-stop.js said-journal.js sent-provenance.js text-window.js workflow-name.js ring-read.js own-lines.js record-form.js record-state.js record-maker.js record-source.js codex-code-mode.js to-user.js'.split(' ');
/** …and those by which a program's own file is read (scripts/test-record-pass.mjs ⑤) */
const FILE_READERS = 'history-pass.js read-once.js line-bound.js record-pass.js record-file.js record-copy.js transcript-folds.js backend-caps.js browser-sessions.js foryou-actions.js notice-ring.js team-answer.js'.split(' ');
/** …and those by which a list of Codex's is read (scripts/test-codex-record.mjs ⑤) */
const ROLLOUT_READERS = 'codex-record.js codex-chat-status.js codex-record-source.js codex-merge.js codex-turns.js codex-message-manager.js record-file.js line-bound.js search-card.js collab-row.js harnesses/model-refusals.js'.split(' ');
/** …and those by which the places are filled that our lines of an Antigravity conversation have not (scripts/test-agy-record-source.mjs) */
const AGY_READERS = 'agy-record-source.js agy-backfill.js agy-store.js harnesses/antigravity-hook.js harnesses/antigravity-slash.js secret-shapes.js credential-words.js'.split(' ');
const marks = new Map(), ALL = { lines: READERS, agy: [...READERS, ...AGY_READERS], transcript: [...READERS, ...FILE_READERS], rollout: [...READERS, ...ROLLOUT_READERS] };
const mark = (kind = 'lines') => marks.get(kind) || marks.set(kind, digest(Buffer.concat(ALL[kind].map((f) => { try { return fs.readFileSync(path.join(__dirname, f)); } catch { return Buffer.from(f); } })))).get(kind);
/** a data folder's own name among the records of this machine: by where it really is */
const ownDir = (dir, of) => { if (!of) return dir; let real = of; try { real = fs.realpathSync(of); } catch { /* as it is named */ } return path.join(dir, digest(real)); };

/** a file of ours: a log beside it, so that a reader and the maker do not wait for each other; what is deleted is written over. `held`: nobody else opens it while this process lives, and what it was told is on the disk before the next step: it says which of two files may go */
function open(file, { held = false } = {}) {
  const db = new DatabaseSync(file);
  try { db.exec(`PRAGMA busy_timeout = ${held ? 0 : 2000}; ${held ? 'PRAGMA locking_mode = EXCLUSIVE; ' : ''}PRAGMA journal_mode = WAL; PRAGMA synchronous = ${held ? 'FULL' : 'NORMAL'}; PRAGMA secure_delete = ON`); } catch (e) { db.close(); throw e; }
  return db;
}
/** who reads a program's lines, for a record */
const readerOf = () => { const { AcpRecordReader } = require('./acp-message-manager.js'); return (sid) => new AcpRecordReader(sid); };
/** what its lines say was made: the reader that its harness names in the hub (src/server/conversation-record.js `makesOf`); a harness that a plugin brought is not known in this thread */
const makesOf = (name) => { if (!name) return null; const f = require('./harnesses/artifacts-of.js')[name]; if (typeof f !== 'function') throw Object.assign(new Error('no such reader'), { code: 'ENOREADER' }); return f; };
let store = null;
const has = () => { if (!store) throw Object.assign(new Error('the folder of the records is not open'), { code: 'ENOTOPEN' }); return store; };
const MAKER = {
  open({ dir, of, most }) { if (store) return {}; const its = ownDir(dir, of), s = STORE.create({ open, dir: its, ...(most ? { most } : {}) }); if (s.no) return { no: s.no }; store = s; return { ...s.sizes(), dir: its }; },
  make: ({ id, program, host, conv, folder, who, whose, where, makes, only, easy, hung, idle, mark: other }) => has().make({ program, host, conv, folder, who, whose, only, easy, hung, idle, moves: () => parentPort.postMessage({ id, moves: true }), mark: other || mark(where.files ? where.by || 'transcript' : where.fill ? where.fill.by : 'lines'), where, newReader: readerOf(program), artifactsOf: makesOf(makes), all: true }),   // (an agent whose lines are ours alone: src/record-source.js)
  find: ({ program, host, conv, folder }) => ({ found: has().find({ program, host, conv, folder }) }),
  drop: ({ whose }) => ({ n: has().drop(whose) }), whose: () => ({ digests: has().whose(), its: has().ofFile() }), 'drop-who': ({ digests }) => { const went = has().dropWho(digests); return { n: went.length, went }; },
  branches: ({ digests }) => ({ its: has().branches(digests) }),
  missing: ({ id }) => has().missing({ moves: () => parentPort.postMessage({ id, moves: true }) }), 'of-file': ({ who }) => ({ its: has().ofFile(who, true) }), moved: (m) => has().moved(m), against: ({ file, kept = [], than = [] }) => { const held = [], get = (f) => { const d = new DatabaseSync(f, { readOnly: true }); held.push(d); return d; }; try { return require('./record-copy.js').against(get(file), { kept, than: than.map(get) }); } finally { for (const d of held) d.close(); } }, 'drop-stem': ({ stem }) => ({ went: has().dropStem(stem) }), 'let-go-of': (m) => ({ went: has().letGo(m) }), room: () => has().room(),
  sizes: () => has().sizes(),
};
/** the records that were read last stay open: a window asks for its next page, and an opening costs more than the page */
const OPEN = new Map(), OPEN_MOST = 8;
function reading(file) {
  const was = OPEN.get(file); if (was) { OPEN.delete(file); OPEN.set(file, was); return was; }
  const db = new DatabaseSync(file, { readOnly: true }); db.exec('PRAGMA busy_timeout = 2000; PRAGMA query_only = ON'); OPEN.set(file, db);
  if (OPEN.size > OPEN_MOST) { const [f, d] = OPEN.entries().next().value; OPEN.delete(f); d.close(); } return db;
}
const letGo = (file) => { const db = OPEN.get(file); if (db) { OPEN.delete(file); db.close(); } return {}; };
/** one answer is of one moment: the maker may lay the next turn meanwhile. (A reading that met a broken page and says what stands in front of it cannot be ended as others are: that file is let go) */
const answers = (fn) => ({ file, ...q }) => { const db = reading(file); try { db.exec('BEGIN'); const r = fn(db, q); try { db.exec('COMMIT'); } catch { letGo(file); } return r; } catch (e) { letGo(file); throw e; } };
const R = require('./record-reader.js'), ANSWERER = { ...Object.fromEntries(['newest', 'page', 'turns', 'search', 'places', 'tail', 'said'].map((k) => [k, answers(R[k])])), lines: answers(require('./record-copy.js').linesOf), 'let-go': ({ file }) => letGo(file) };
const OPS = workerData && workerData.role === 'answer' ? ANSWERER : MAKER;
let line = Promise.resolve();
parentPort.on('message', (msg) => {
  if (answerMemory(msg, parentPort)) return;   // the memory census (src/worker-memory.js)
  const m = msg; line = line.then(async () => {
    const at = performance.now();
    try { const r = await OPS[m.op](m); parentPort.postMessage({ id: m.id, ok: true, ...r, ms: Math.round(performance.now() - at) }); } catch (e) { parentPort.postMessage({ id: m.id, ok: false, code: String((e && (e.errcode ? `SQLITE_${e.errcode}` : e.code || e.name)) || 'an error').slice(0, 60) }); }
  });
});
