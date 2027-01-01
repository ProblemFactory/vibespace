'use strict';
/**
 * A FILE A PERSON DROPPED INTO A CONVERSATION WHOSE FOLDER IS TEMPORARY LIVES AS LONG AS THE CONVERSATION (lane
 * chat-attachments-persist, the cut — 主开发 2026-11-13 08:54Z; the reader's list 13:41Z). data/chat-attachments/<the hub's
 * conversation id>/files/:
 *   · WRITTEN by the upload route (src/routes/files.js: chat.uploadDir unset + a temporary cwd) and by the Antigravity
 *     wrapper (data/bin/agy-wrapper.js: its pasted pictures, in its own process) — each as a temp file in the folder
 *     (`.<name>.<pid>-<8 hex>.vs-tmp`, the writer's own shape), then LINKED to a name nobody holds (an existing file is
 *     never overwritten: «a (1).png»), then the temp is unlinked.
 *   · THE LINK `<conv>/conversation.json` {v, conv, backend, tx}: which conversation the folder belongs to — written at the
 *     upload and refreshed whenever the store sees the folder while the hub still lists its conversation (through the
 *     store writer: temp + rename on its own thread). It outlives the hub's session record: a terminated conversation's
 *     record goes, its transcript stays, and the link still names it.
 *   · «A CONVERSATION THAT NO LONGER EXISTS» is PROVEN, never guessed: the hub lists it nowhere (no live session, no
 *     session record in any form — <id>.json, .json.orphan, .json.stopped), AND its link names a transcript the harness's
 *     own locate PROVES absent (a locate that is proof, answering «no transcript here»). A folder with no link at all names
 *     no conversation and is offered too. Anything unknown (a harness whose locate is no proof, a link without a
 *     transcript id, a worker that cannot answer) KEEPS the files. Settings' Remove door names the count and the size
 *     BEFORE it acts and acts only on exactly those.
 *   · CONVERGES AT START: a temp file of the writer's own shape older than a minute (a write a crash cut short) is removed —
 *     the only rule there is; a name a person chose is never touched, whatever it ends with.
 *   · NO BOUND (主开发's ruling a).
 *   · A picture a message SHOWS is not here: it is read from the record it came in (src/transcript-picture.js, the route
 *     src/routes/chat-attachments.js).
 * NEVER a client string as a path: a conversation id must match CONV_RE; a name is confined to its folder. fs.promises only.
 */
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const CONV_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const TMP_SUFFIX = '.vs-tmp';
const TMP_RE = /^\..+\.\d+-[0-9a-f]{8}\.vs-tmp$/;   // the writer's own temp shape — never a name a person chose
const TMP_AGE_MS = 60000;
const LINK_FILE = 'conversation.json';
const convOk = (c) => typeof c === 'string' && CONV_RE.test(c) && !c.includes('..');
const isTemp = (file) => TMP_RE.test(path.basename(String(file)));
const tmpNameOf = (name) => `.${path.basename(String(name)).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 64)}.${process.pid}-${crypto.randomBytes(4).toString('hex')}${TMP_SUFFIX}`;

/**
 * Put the file `src` into `dir` as `name` — or, when that name is held, «name (1).ext», «name (2).ext»… — as a temp file in
 * the same folder LINKED to the free name (a link never replaces a file: EEXIST ⇒ the next name), then the temp unlinked.
 * `name` may hold a folder upload's sub-path («shots/a.png»); it must stay inside `dir`. → the name it got.
 */
async function placeFile(src, dir, name) {
  const root = path.resolve(dir), rel = String(name || '');
  const want = path.resolve(root, rel);
  if (!rel || want === root || !want.startsWith(root + path.sep)) throw new Error(`Invalid file name: ${rel}`);
  const sub = path.dirname(want);
  await fsp.mkdir(sub, { recursive: true, mode: 0o700 });
  const tmp = path.join(sub, tmpNameOf(rel));
  await fsp.copyFile(src, tmp);
  try {
    await fsp.chmod(tmp, 0o600).catch(() => { });
    const leaf = path.basename(want), dot = leaf.lastIndexOf('.');
    const stem = dot > 0 ? leaf.slice(0, dot) : leaf, ext = dot > 0 ? leaf.slice(dot) : '';
    for (let n = 0; n < 1000; n++) {
      const cand = n ? `${stem} (${n})${ext}` : leaf;
      try { await fsp.link(tmp, path.join(sub, cand)); return path.relative(root, path.join(sub, cand)).split(path.sep).join('/'); } catch (e) { if (!e || e.code !== 'EEXIST') throw e; }
    }
    throw new Error(`Too many files named ${leaf}`);
  } finally { await fsp.unlink(tmp).catch(() => { }); }
}

/** THE LINK: which conversation a folder belongs to ({backend, tx} — tx = its transcript id when known), through the store
 *  writer (temp + rename on its own thread). → the file, or null for a bad id. */
const WAS_MOST = 32;
/** …and `was`: who had the folder before (row B-333c: a chat goes on in its window behind a /clear) → [{ tx, until }]: a file that came in before `until` was dropped into that one. A folder changes hands here alone, before the next file is placed */
const wasOf = (cur, tx, now = Date.now(), from = null) => { const was = (cur && Array.isArray(cur.was) ? cur.was : []).filter((x) => x && typeof x.tx === 'string' && Number(x.until) > 0); return (cur && !cur.unreadable && typeof cur.tx === 'string' && tx && cur.tx !== tx && cur.tx !== from ? [...was, { tx: cur.tx, until: now }] : was).slice(-WAS_MOST); };
/** WHOSE A WINDOW'S FOLDER IS, by its session or the record of one. A BRANCH THAT WAITS FOR ITS FIRST MESSAGE goes by its source's id until it has one of its own: nothing dropped into it is the source's, which never had this window (`from`: whom it was made of;
 *  a link that names that one was written so by an earlier version, and is put right) */
function linkOfSession(s) {
  const F = require('../claude-lock-capture.js'), live = !!s && '_forkRequested' in s, waits = !!s && (live ? F.liveForkPending(s) : F.restoredForkPending(s)), from = (s && (s._forkSourceId || s.forkSourceId)) || null;
  return { backend: (s && s.backend) || 'claude', tx: (!waits && s && (s.backendSessionId || s.claudeSessionId)) || null, ...(from ? { from } : {}) };
}
const linkOf = (conv, of = {}) => ({ v: 1, conv, backend: of && typeof of.backend === 'string' && of.backend ? of.backend : null, tx: of && typeof of.tx === 'string' && CONV_RE.test(of.tx) ? of.tx : null });
function writeLink(root, conv, of = {}, writer = null) {
  if (!convOk(conv)) return null;
  const file = path.join(root, conv, LINK_FILE);
  const link = linkOf(conv, of); if (Array.isArray(of.was) && of.was.length) link.was = of.was;
  const w = writer ? writer() : require('../store-writer.js').storeWriter();
  w.dirty(file, { name: 'chat-attachments-link.write', mode: 0o600, produce: () => JSON.stringify(link) });
  return file;
}
/** THE LINK ON DISK BEFORE THE FILES (B-a09e and its smalls — the upload route's one door): the folder's link, NOT rewritten when
 *  the same link is already on disk, else written and its landing AWAITED (the writer's own bound) → {ok: true, file, wrote} |
 *  {ok: false, file, why} — a write that REJECTED or did not land inside the bound is not on disk: the caller places no file */
async function linkOnDisk(root, conv, of = {}, writer = null) {
  if (!convOk(conv)) return { ok: false, file: null, why: 'not a conversation id' };
  const want = linkOf(conv, of), file = path.join(root, conv, LINK_FILE);
  const cur = await readLink(root, conv);
  if (cur && !cur.unreadable && cur.v === want.v && cur.conv === want.conv && (cur.backend || null) === want.backend && (cur.tx || null) === want.tx) return { ok: true, file, wrote: false };
  if (cur && !cur.unreadable && cur.tx && !(of && (of.backend || of.tx)) && cur.conv === want.conv) return { ok: true, file, wrote: false };   // nobody can say now whose it is: what is known of it stands
  if (!writeLink(root, conv, { ...of, was: wasOf(cur, want.tx, Date.now(), of && of.from) }, writer)) return { ok: false, file, why: 'the link could not be made' };
  const w = writer ? writer() : require('../store-writer.js').storeWriter();
  try { return (await w.durable(file)) === true ? { ok: true, file, wrote: true } : { ok: false, file, why: 'not on disk inside the writer\'s bound' }; }
  catch (e) { return { ok: false, file, why: `the write failed (${(e && (e.code || e.message)) || e})` }; }
}
/** THE WINDOW HAS ENDED: its folder, if it has one, says whose it was by the last word there is; a branch had no id yet when a file was dropped into it, and the record that knows it is used up by the next start */
async function atEnd(root, conv, session, writer = null) {
  const cur = convOk(conv) ? await readLink(root, conv) : null, of = linkOfSession(session);
  return cur && !cur.unreadable && of.tx ? linkOnDisk(root, conv, of, writer) : null;
}
/** the folder's link: the link | null (NO link: the file is not there — ENOENT, a read that SUCCEEDED in saying so) |
 *  {unreadable: true} (any other read error, or bytes that do not parse — a half-written file: nothing is proven) */
async function readLink(root, conv) {
  let text;
  try { text = await fsp.readFile(path.join(root, conv, LINK_FILE), 'utf8'); } catch (e) { return e && e.code === 'ENOENT' ? null : { unreadable: true, code: (e && e.code) || 'error' }; }
  try { const j = JSON.parse(text); return j && typeof j === 'object' && !Array.isArray(j) ? j : { unreadable: true, code: 'shape' }; } catch { return { unreadable: true, code: 'parse' }; }
}

/** every file under `dir` (recursive) → [{file, size, mtimeMs}] — off the loop */
async function walk(dir) {
  const out = [];
  let ents = [];
  try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (e.isFile()) { try { const st = await fsp.stat(p); out.push({ file: p, size: st.size, mtimeMs: st.mtimeMs }); } catch { } }
  }
  return out;
}

/**
 * The store over `root` (data/chat-attachments). The server wires what the hub knows:
 *   knownIds() → a Set of every conversation id the hub lists (live sessions + session records in every form);
 *   linkOf(conv) → {backend, tx} of a conversation the hub lists (its live session or its record), or null;
 *   located(backend, tx) → true (its transcript is here) | false (PROVEN absent: a read that succeeded, a harness whose
 *     locate is proof) | 'never' (a harness whose locate proves nothing: kept) | null (a read failed: kept, said «unchecked»).
 *   knownIds THROWS when the records could not be read: the door then offers nothing.
 */
function create({ root, knownIds = async () => new Set(), linkOf = async () => null, located = async () => null, log = console, now = Date.now, writer } = {}) {
  if (!root) throw new Error('chat-attachments: root is required');
  const W = writer ? () => writer : undefined;
  const convDirs = async () => { try { return (await fsp.readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory() && convOk(d.name)).map((d) => d.name); } catch { return []; } };
  /** a folder the hub still lists: its link refreshed while the hub can still say which conversation it is */
  async function refresh(conv) {
    let l = null; try { l = await linkOf(conv); } catch { l = null; }
    if (!l || (!l.backend && !l.tx)) return;
    const cur = await readLink(root, conv);
    const known = cur && cur.tx !== l.from ? cur.tx : null;   // (its source's id is none of a branch's)
    if (!cur || cur.backend !== (l.backend || null) || (l.tx && cur.tx !== l.tx) || (cur.tx && cur.tx !== (l.tx || known || null))) writeLink(root, conv, { backend: l.backend || null, tx: l.tx || known || null, was: wasOf(cur, l.tx, Date.now(), l.from) }, W);
  }
  /** at start: the writer's own temp files a crash left (older than a minute: a write still running is younger) → removed;
   *  every folder the hub lists gets its link */
  async function sweepTemps() {
    let removed = 0;
    for (const f of await walk(root)) {
      if (!isTemp(f.file) || now() - f.mtimeMs < TMP_AGE_MS) continue;
      try { await fsp.unlink(f.file); removed++; } catch { }
    }
    if (removed) log.log?.(`[chat-attachments] removed ${removed} unfinished file${removed === 1 ? '' : 's'} a stop left behind`);
    const known = await knownIds().catch(() => null);
    if (known) for (const c of await convDirs()) if (known.has(c)) await refresh(c);
    return removed;
  }
  const isPersonFile = (f) => !isTemp(f.file) && path.basename(f.file) !== LINK_FILE;
  const countOf = (files) => { const real = files.filter(isPersonFile); return { files: real.length, bytes: real.reduce((a, f) => a + f.size, 0) }; };
  /** what is kept: {files, bytes, conversations} — the files a person dropped, in every conversation's files/ */
  async function usage() {
    let files = 0, bytes = 0, conversations = 0;
    for (const c of await convDirs()) {
      const n = countOf(await walk(path.join(root, c, 'files')));
      if (n.files) { files += n.files; bytes += n.bytes; conversations++; }
    }
    return { files, bytes, conversations };
  }
  /** is `conv`'s conversation PROVEN gone? (listed nowhere, and its link's transcript proven absent — or no link at all) */
  /** 'gone' (proven) | 'kept' (named, or by design never provable) | 'unchecked' (a read FAILED: nothing is proven) */
  async function verdictOf(conv, known) {
    if (known.has(conv)) { await refresh(conv); return 'kept'; }
    return conversationVerdict(conv, { known, link: await readLink(root, conv), located });   // THE ONE JUDGE (below): the folder's own link
  }
  /** the folders of conversations PROVEN gone: {conversations, files, bytes, ids, unchecked} — `unchecked` = folders kept
   *  because a read failed (the person is told «could not check»); the hub's records unreadable ⇒ nothing is offered */
  async function orphans() {
    const dirs = await convDirs();
    let known;
    try { known = await knownIds(); } catch { return { conversations: 0, files: 0, bytes: 0, ids: [], unchecked: dirs.length, why: 'records-unreadable' }; }
    const ids = []; let unchecked = 0;
    for (const c of dirs) { const v = await verdictOf(c, known || new Set()); if (v === 'gone') ids.push(c); else if (v === 'unchecked') unchecked++; }
    let files = 0, bytes = 0;
    for (const c of ids) { const n = countOf(await walk(path.join(root, c))); files += n.files; bytes += n.bytes; }
    return { conversations: ids.length, files, bytes, ids, unchecked };
  }
  /** the Remove door: acts only on exactly what it named ({files, bytes} as `orphans` answered); else {changed} */
  async function removeOrphans({ files, bytes } = {}) {
    const o = await orphans();
    if (o.files !== Number(files) || o.bytes !== Number(bytes)) return { changed: true, now: { conversations: o.conversations, files: o.files, bytes: o.bytes } };
    let removed = 0;
    for (const c of o.ids) { try { await fsp.rm(path.join(root, c), { recursive: true, force: true }); removed++; } catch { } }
    log.log?.(`[chat-attachments] removed the files of ${removed} conversation${removed === 1 ? '' : 's'} that no longer exist (${o.files} files, ${o.bytes} bytes)`);
    return { removed, files: o.files, bytes: o.bytes };
  }
  /** a delete road's door (VibeSpace has none today; an archive is a flag): the conversation's folder goes */
  function removeConversation(conv) {
    if (!convOk(conv)) return Promise.resolve(false);
    return fsp.rm(path.join(root, conv), { recursive: true, force: true }).then(() => true, () => false);
  }
  return { root, sweepTemps, usage, orphans, removeOrphans, removeConversation, refresh };
}

/**
 * WHAT THE HUB KNOWS about a conversation id — the three questions `create` asks, from the hub's own state:
 *   knownIds: its live sessions + every session record in data/session-meta, in EVERY form (<id>.json, a keeper's
 *     <id>.json.orphan, a restart's <id>.json.stopped — an archived conversation is a flag in its .json);
 *   linkOf: which conversation an id is ({backend, tx}) — its live session, else its record;
 *   located: does a transcript exist — `locate(backend, tx)` (the transcript worker's `locate`: true / false only where the
 *     harness's locate is proof / null = unknown).
 */
/** THE ONE JUDGE OF «THIS CONVERSATION NO LONGER EXISTS» ON THIS HUB (主开发 r8367): `conv` = the hub's own conversation id (the window's
 *  session id — a chat attachments folder's name, the id the agent route hands as `sess`), `known` = hubKnowledge's knownIds (its live
 *  sessions + its records in every form), `link` = {backend, tx} the conversation was linked to WHILE the hub listed it (the attachments'
 *  folder link; a fetched file's link taken at its keep from the same linkOf) — null when none, {unreadable} when it could not be read.
 *  → 'kept' (listed, or its transcript here, or by design never provable) | 'gone' (PROVEN: unlisted and no link, or its transcript proven
 *  absent) | 'unchecked' (a read failed: nothing proven). The chat attachments and the files agents fetched ask THIS function, nothing else. */
async function conversationVerdict(conv, { known, link = null, located = async () => null } = {}) {
  if (known && known.has(conv)) return 'kept';
  const l = link;
  if (l && l.unreadable) return 'unchecked';            // a link that could not be read: not «no link»
  if (!l) return 'gone';                                 // no link (ENOENT): nobody names this folder
  if (!l.backend || !l.tx) return 'kept';                // a link that names no transcript: never proven ⇒ kept
  let here = null; try { here = await located(l.backend, l.tx); } catch { here = null; }
  if (here === true || here === 'never') return 'kept';
  if (here === false) return 'gone';                     // only a read that SUCCEEDED proves absence
  return 'unchecked';                                    // the transcript trees were not read whole: unknown ⇒ kept
}
const RECORD_RE = /^(.+)\.json(?:\.orphan|\.stopped)?$/;
const RECORD_FORMS = ['.json', '.json.stopped', '.json.orphan'];
/** the transcript trees walked ONCE per door question, off the loop and bounded — the same two walks the channels' pair
 *  sweep reads (src/session-store.js claudeTranscriptIndex, src/adapters/codex.js codexTranscriptIndex): an id is ABSENT only
 *  when both trees were read whole AND the projects directory itself was read; anything else is unknown */
async function transcriptIndexes() {
  const [c, x] = await Promise.all([require('../session-store.js').claudeTranscriptIndex(), require('../adapters/codex.js').codexTranscriptIndex()]);
  return { has: (id) => (c.has(id) || x.has(id) ? true : (c.ok && c.topReadable === true && x.ok ? false : null)) };
}
/** a harness's absence proves something only where its descriptor says its locate is proof (a conversation IS its file) */
function locateIsProof(backend) {
  try { const h = require('../harnesses').list().find((x) => x && x.id === backend); return !!(h && h.store && h.store.locateIsProof === true); } catch { return false; }
}
function hubKnowledge({ activeSessions = new Map(), metaDir, transcripts = transcriptIndexes, proofOf = locateIsProof, memoMs = 5000 } = {}) {
  let index = null, indexAt = 0;
  const indexNow = () => {   // ONE walk of the transcript trees per door question (a few seconds' memo), shared by every folder
    if (!index || Date.now() - indexAt > memoMs) { indexAt = Date.now(); index = Promise.resolve().then(transcripts).catch(() => ({ has: () => null })); }
    return index;
  };
  return {
    knownIds: async () => {
      const ids = new Set(activeSessions.keys());
      let names;
      try { names = await fsp.readdir(metaDir); } catch (e) { if (e && e.code === 'ENOENT') names = []; else throw Object.assign(new Error('the session records could not be read'), { code: (e && e.code) || 'error' }); }
      for (const f of names) { const m = RECORD_RE.exec(f); if (m) ids.add(m[1]); }
      return ids;
    },
    linkOf: async (conv) => {
      if (!convOk(conv)) return null;
      const live = activeSessions.get(conv);
      if (live) return linkOfSession(live);
      for (const ext of RECORD_FORMS) { try { return linkOfSession(JSON.parse(await fsp.readFile(path.join(metaDir, conv + ext), 'utf8'))); } catch { } }
      return null;
    },
    // true: its transcript is here · false: PROVEN absent — the harness's locate is proof AND the trees were read whole ·
    // null: unknown (a tree unreadable, a walk past its bound, a harness whose locate proves nothing)
    located: async (backend, tx) => {
      let r = null; try { r = (await indexNow()).has(tx); } catch { r = null; }
      if (r === true) return true;
      if (proofOf(backend) !== true) return 'never';   // a harness whose locate proves nothing: never offered (no read failed)
      return r === false ? false : null;
    },
  };
}

module.exports = { create, hubKnowledge, linkOfSession, atEnd, conversationVerdict, transcriptIndexes, locateIsProof, placeFile, writeLink, linkOnDisk, readLink, isTemp, convOk, CONV_RE, TMP_SUFFIX, TMP_RE, TMP_AGE_MS, LINK_FILE, RECORD_RE };
