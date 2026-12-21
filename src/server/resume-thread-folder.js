'use strict';
// 主开发 r14859 / r14865 / r14868 (lane hub-loop-stalls, unit three) — A CODEX CONVERSATION RUNS IN ITS THREAD'S OWN FOLDER.
// Before unit one (src/server/stdout/codex-events.js) a command run elsewhere moved the conversation's folder, and a respawn then
// started the THREAD there (its resume takes the folder it is handed), so a conversation could stay moved for good — a member of
// that folder's Task Group and of its grants. At EVERY resume of a conversation whose harness states its thread's own folder (the
// descriptor's store hook `threadFolder`, read off the loop — Codex: the rollout's id-matched session_meta, written once at the
// thread's create), the start road hands this step the folder it was given:
//   - the SAME folder (as written, or the same by its real path — a link) ⇒ nothing is written, nothing is said;
//   - another folder, PROVED (the own session_meta read, and its folder a directory on this machine now — cwd-wait dirAt) ⇒ the
//     thread starts in its OWN folder, said by id (the journal lines are the count: ids and classes, never a path);
//   - anything else is KEPT where it was handed and said once a hub life by id and class — not read, not found, gone, not a
//     directory; and a conversation of a PAIRED machine: the start holds no hub record of its fork or copy lineage (a session meta
//     is per start), and the head's first folder that machine's discovery lists is not the thread's own for a fork or a copy, so
//     its own folder is not established there. Judged again at a later start; never moved without the proof.
// A feature that is ever to move a conversation must make a new thread or change the thread's own record, never the hub's field
// alone (主开发 r14868). No store: nothing is kept but this hub life's said-once memory.
const said = new Set();   // `${conversation id}\u0000${class}` — a kept class said once a hub life
const trim = (p) => (typeof p === 'string' && p.length > 1 ? p.replace(/\/+$/, '') : p);
const WORDS = Object.freeze({
  moved: (id) => `[codex-folder] ${id} — started in its thread's own folder (it had followed a command)`,
  gone: (id) => `[codex-folder] ${id} — its thread's own folder is gone, kept where it was`,
  'not-dir': (id) => `[codex-folder] ${id} — its thread's own folder is not a directory, kept where it was`,
  'not-read': (id) => `[codex-folder] ${id} — its thread's own folder could not be read, kept where it was`,
  'not-found': (id) => `[codex-folder] ${id} — its thread's own record was not found, kept where it was`,
  paired: (id, host) => `[codex-folder] ${id} on ${host} — its own folder not established on that machine, kept`,
});
/** The resume's folder. → { cwd, verdict } — `cwd` the folder the start goes on with (the thread's own only on the proof);
 *  `verdict` 'not-asked' | 'same' | 'moved' | 'kept-<class>'. `dirAt` / `log` are handed by a suite (the hub's own by default). */
async function startFolder({ data = {}, cwd, hstore = null, dirAt = null, log = (l) => console.warn(l) } = {}) {
  const id = String((data && data.resumeId) || '');
  const out = (verdict, c = cwd) => ({ cwd: c, verdict });
  if (!id || !data.resume || data.fork || !cwd || !hstore || typeof hstore.threadFolder !== 'function') return out('not-asked');
  const keep = (cls, host = null) => {
    const k = `${id}\u0000${cls}`;
    if (!said.has(k)) { said.add(k); try { log(cls === 'paired' ? WORDS.paired(id, host) : WORDS[cls](id)); } catch { /* said nowhere */ } }
    return out(`kept-${cls}`);
  };
  if (data.hostId && data.hostId !== 'local') return keep('paired', String(data.hostId));
  let own = null;
  try { own = await hstore.threadFolder(id); } catch { own = null; }
  if (own && own.state === 'not-found') return keep('not-found');
  if (!own || own.state !== 'read' || typeof own.folder !== 'string' || !own.folder) return keep('not-read');   // not read, or no meta of its own
  if (trim(own.folder) === trim(cwd)) return out('same');
  const probe = typeof dirAt === 'function' ? dirAt : require('./cwd-wait.js').dirAt;
  let o = null; try { o = await probe(own.folder); } catch { o = null; }
  const st = o && o.state;
  if (st === 'gone') return keep('gone');
  if (st === 'not-dir') return keep('not-dir');
  if (st !== 'dir') return keep('not-read');
  let h = null; try { h = await probe(cwd); } catch { h = null; }
  if (h && h.state === 'dir' && h.real === o.real) return out('same');   // a link: the same folder by its real path — nothing written
  try { log(WORDS.moved(id)); } catch { /* said nowhere */ }
  return out('moved', own.folder);
}
module.exports = { startFolder, WORDS, _said: said };
