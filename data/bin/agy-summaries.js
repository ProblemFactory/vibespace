#!/usr/bin/env node
'use strict';
// THE ANTIGRAVITY INDEX, READ IN ITS OWN PROCESS (lane dead-socket-keeps-chat-meta): `node agy-summaries.js <home>…` prints
// {"<home>": [{id, title, at, cwd}] | null} — each account root's conversation_summaries.db (agy's own index: a title and
// the last write per conversation, never a transcript), opened read-only at the path the store gate answers (the token law:
// src/agy-store-fs.js). The hub's antigravity discover (src/agy-discover.js) runs it as a child: a db is never opened on the
// hub's thread (test-architecture §73) — the wrapper's rule (data/bin/agy-wrapper.js storeDbRows).
const path = require('path');
const { storeReader } = require(path.join(__dirname, '..', '..', 'src', 'agy-store-fs.js'));
const AS = require(path.join(__dirname, '..', '..', 'src', 'agy-store.js'));

let sqlite = null;
const emit = process.emitWarning; // node:sqlite announces itself as experimental once — noise on a child's stderr
process.emitWarning = function (w, ...rest) { if (/SQLite is an experimental feature/.test(String((w && w.message) || w))) return; return emit.call(this, w, ...rest); };
try { sqlite = require('node:sqlite'); } catch { sqlite = null; } finally { process.emitWarning = emit; }

/** `--forget <home> <id>…` (src/agy-aside.js `forget`): the rows of these go out of the index of a folder that VibeSpace set aside, and of no other: nobody's program writes there any more. Nothing of them is left in the file, nor in the log beside it → {"went": rows} */
function forget([home, ...ids]) {
  const abs = sqlite && /^agy-[0-9a-f]{6,32}$/.test(path.basename(home)) && path.basename(path.dirname(home)) === 'agy-kept' && ids.every(AS.isId) && storeReader(home).path(AS.SUMMARIES, 'index'); if (!abs) throw new Error('no such index');
  const db = new sqlite.DatabaseSync(abs); try {
    db.exec('PRAGMA busy_timeout = 2000; PRAGMA secure_delete = ON'); const named = db.prepare(AS.COLUMNS_SQL).all().some((c) => c.name === 'parent_conversation_id'), del = db.prepare(named ? 'WITH RECURSIVE its(id) AS (SELECT ? UNION SELECT s.conversation_id FROM conversation_summaries s JOIN its ON s.parent_conversation_id = its.id) DELETE FROM conversation_summaries WHERE conversation_id IN (SELECT id FROM its)' : 'DELETE FROM conversation_summaries WHERE conversation_id = ?'); let went = 0;
    for (const id of ids) went += Number(del.run(id).changes);   // (its helpers with it, and theirs)
    if (went) db.exec('VACUUM'); db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').all(); return { went };
  } finally { db.close(); }
}
if (process.argv[2] === '--forget') { try { process.stdout.write(JSON.stringify(forget(process.argv.slice(3)))); } catch (e) { process.stderr.write(`agy-summaries: ${e.message}\n`); process.exitCode = 1; } return; }

const out = {};
for (const home of process.argv.slice(2)) {
  out[home] = null;
  const abs = sqlite && storeReader(home).path(AS.SUMMARIES, 'index');
  if (!abs) continue;
  let db = null;
  try { db = new sqlite.DatabaseSync(abs, { readOnly: true }); out[home] = db.prepare(AS.summarySql(db.prepare(AS.COLUMNS_SQL).all())).all().map(AS.summaryRowOf).filter(Boolean); }
  catch (e) { process.stderr.write(`agy-summaries: ${home}: ${e.message}\n`); }
  finally { try { db?.close(); } catch { } }
}
process.stdout.write(JSON.stringify(out));
