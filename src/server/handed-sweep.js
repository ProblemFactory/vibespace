'use strict';
// THE AGE SWEEP OF THE HANDED RECORDS (row B-5a4d, its root — 主开发 r3206 / r3247 / r3249, lane bl-keys-misc). A frame the person
// handed to a running turn has ONE record file per conversation, `<buffers>/handed/<conversation id>.json` (data/bin/chat-wrapper.js
// writes it, src/handed-records.js reads it). The tree has no road that deletes a claude conversation, so the files have no other
// remover: until this sweep they grew by one small file for each conversation that ever handed a frame. A file goes ONLY when all
// three hold:
//   · ITS CONVERSATION's TRANSCRIPT IS GONE from every place the hub looks — the ONE walk src/session-store.js claudeTranscriptIndex
//     (the person's projects tree and the remote-transcript cache: what findSessionJsonlPath looks at), read WHOLE: a walk that
//     failed, passed its bound or could not read the projects folder itself proves nothing, and nothing goes;
//   · NO CONVERSATION RECORD NAMES IT — no live session (its conversation id, its fork chain, its hub id) and no session record in
//     data/session-meta in ANY form (<sock>.json, .json.stopped, .json.orphan) whose bytes hold the id as a JSON string. A record
//     that could not be read counts as naming it: the record family's ONE verdict (src/server/session-meta-verdict.js) is ASKED —
//     while any record could not be read at all nothing goes, and keeps(id) for the rest — and a record the verdict holds unread is
//     never read a second time here. A record THIS sweep cannot read or parse, or a folder it cannot list, keeps every file;
//   · IT IS OLDER THAN THE WRAPPER FILES' SEVEN DAYS — by its own mtime (the wrapper writes it at each hand-over and each settle);
//     the cutoff is server.js's one number for both sweeps.
// With a conversation's file go its torn copy (`<id>.json-torn`) and a temp a killed write left (`<id>.json.<pid>.tmp`), each by its
// own age. A `hub-<hub id>.json` (a frame handed before the CLI announced an id: no later reader draws it) is named by its hub id —
// a live session of that id, or a record naming it, keeps it. Anything else in the folder is never touched, and a link or a folder
// is never followed. Each file is looked at again just before it goes (still the same file, its conversation still not live).
// Every removal is said (the count and the names), and every pass that keeps all for an unknown says why.
// A RECORD GOES ONLY ON A PROOF THAT COVERS THE PLACE ITS CONVERSATION's TRANSCRIPT LIVES (主开发 r3714): the index reads THIS machine's
// trees, so a file goes only when EVERY frame of it NAMES A CLI — a pid and a birth mark, the shape the wrapper writes for its own
// child (r3815: the shape is checked, not this machine's process table or boot; a data folder restored from another machine is then
// judged by rule one, as before). A remote conversation's wrapper (data/bin/chat-wrapper.js REMOTE MODE: the CLI runs under a keeper
// on the paired machine) records no CLI (`cli: null`), and the hub's remote-transcript cache's silence proves nothing about the
// machine: such a file is KEPT and counted (said). EVERY, NOT ANY (r3815, the safe side): one frame that names no CLI keeps the whole
// file — no road found moves one conversation between the modes, and if one ever does an old local frame never makes a remote file
// removable. Kept the same way: a file whose frames cannot be read, a torn copy or temp whose main file is gone, a main file that is
// not a plain file (the link's own facts, never its target's). The bound that leaves: one small file a remote conversation that ever
// handed a frame (and those few kept for an unreadable place). A `.json.stopped` / `.json.orphan` record that never parses keeps
// every file at every start — said by its name in the journal, nowhere else (left). And when the hub's own environment names another configuration folder (CLAUDE_CONFIG_DIR not
// the home's `.claude`), the index (the home's own folder) covers nothing there: nothing goes, said.
// THE ONE WINDOW, said: between the second look (an lstat) and the removal (an unlink BY NAME) is one await; a rename into that name
// in it would be removed. For a file that goes the transcript is already gone everywhere this machine looks, so no CLI here can
// resume that conversation to write it again.
// THE PICTURES BESIDE THE RECORDS (row B-3a40, 主开发 r18376): `<conversation id>.img/<sha>.<ext>`, which the records name (data/bin/chat-wrapper.js gives
// the name and takes it away with the record that is finished). With a conversation's file its folder goes too. And one pass of their own, behind the first
// (sweepPictures), takes what no wrapper came back for: a picture that no unfinished record of its file names, older than a day; and past PICTURES_ALL_MAX over all
// conversations the oldest. Never one of a live session's conversation, never where the record's file could not be read (it may name any of them), never a
// name that is not the wrapper's own, a link or a folder.
// Off the loop: fs.promises only — ONE pass, 30 s after the start, beside the aged wrapper-files sweep (server.js); the pictures' own behind it, once the roads
// into the live set are known (src/server/boot-restore.js whenRoadsKnown: before that every conversation may run, and it would take nothing till the next start).
const fsp = require('fs').promises;
const path = require('path');
const os = require('os');
const { DIRNAME, FILE_MAX, isOpen } = require('../handed-records.js');
const { mayRunIds } = require('../window-standing.js');
const { runsNow } = require('../window-conversation.js');

const AGE_MS = 7 * 86400000;                       // the wrapper files' age (server.js hands its own cutoff)
const FILE_RE = /^(.+?)\.json(-torn|\.\d+\.tmp)?$/;  // the wrapper's own names: <id>.json, its torn copy, its temp
const RECORD_RE = /^(.+)\.json(\.stopped|\.orphan)?$/;
const PICTURES_RE = /^(.+)\.img$/;                  // a conversation's pictures' folder
const PICTURE_RE = /^([0-9a-f]{32})\.(?:png|jpg|gif|webp|bin)(?:\.\d+\.tmp)?$/;   // …and the wrapper's own names in it: the picture, its temp
const PICTURE_AGE_MS = 86400000;                   // younger than this one stays though nothing names it: its record may be on its way
const PICTURES_ALL_MAX = 512 * 1024 * 1024;        // all of them together, as the pictures of the boxes have it (src/server/draft-pictures.js)
const SAY_MAX = 12;                                 // the names said in one line

/** what the live sessions name: each one's hub id, its conversation id, every other one its program may be running (one that was cleared a moment ago holds none, and the next one is named
 *  beside the empty fields: mayRunIds; one that went on without a word of it is told by its own lines: runsNow), its fork chain */
function liveNames(activeSessions) {
  const names = new Set();
  try {
    for (const [id, s] of activeSessions || []) {
      if (typeof id === 'string' && id) names.add(id);
      if (!s || typeof s !== 'object') continue;
      for (const x of [s.claudeSessionId, s.backendSessionId, ...mayRunIds(s), runsNow(s).id, s._forkSourceId, s.forkSourceId, ...(Array.isArray(s.forkedFrom) ? s.forkedFrom : [])]) if (typeof x === 'string' && x) names.add(x);
    }
  } catch { }
  return names;
}
const idOfName = (base) => (base.startsWith('hub-') ? base.slice(4) : base);   // a provisional file is named by its hub id
const same = (a, b) => !!(a && b && a.ino === b.ino && a.dev === b.dev && a.mtimeMs === b.mtimeMs && a.size === b.size);
/** a frame that NAMES A CLI — a pid AND a birth mark, the shape the wrapper writes for its own child (a remote frame names none) */
const localCli = (r) => !!(r && r.cli && Number(r.cli.pid) > 1 && typeof r.cli.start === 'string' && r.cli.start);
/** WHERE a file's conversation lives, by its frames: true = every frame names a CLI · false = one names none · null = not readable.
 *  The conversation's main file (`<base>.json`) answers for its torn copy and its temp; else the file itself. One read a file, by its
 *  OWN facts (lstat: a link or a folder is not a plain file — kept); a `"cli":null` in its bytes answers false before any parse. */
async function placeOf(dir, base, own, cache) {
  for (const f of [base + '.json', own]) {
    if (cache.has(f)) return cache.get(f);
    let text = null;
    try { const st = await fsp.lstat(path.join(dir, f)); if (!st.isFile() || st.size > FILE_MAX) { cache.set(f, null); return null; } text = await fsp.readFile(path.join(dir, f), 'utf8'); }
    catch (e) { if (e && e.code === 'ENOENT') continue; cache.set(f, null); return null; }
    let v = null;
    if (text.includes('"cli":null')) v = false;   // a frame that names no CLI: kept, no parse needed
    else { try { const j = JSON.parse(text); v = !!(j && Array.isArray(j.frames) && j.frames.length && j.frames.every(localCli)); } catch { v = null; } }
    cache.set(f, v); return v;
  }
  return null;
}

/** ONE pass → { removed: [file names], kept: n, unknown: why | null } */
async function sweep({ buffersDir, metaDir, cutoff = Date.now() - AGE_MS, configDir = process.env.CLAUDE_CONFIG_DIR || '', homeConfig = path.join(os.homedir(), '.claude'), activeSessions = new Map(), verdict = require('./session-meta-verdict.js'), transcripts = () => require('../session-store.js').claudeTranscriptIndex(), log = (m) => console.log('[handed] ' + m) } = {}) {
  const out = { removed: [], kept: 0, unknown: null, notHere: 0 };
  if (!buffersDir || !metaDir) return out;
  const dir = path.join(buffersDir, DIRNAME);
  let names;
  try { names = await fsp.readdir(dir); } catch (e) {
    if (!(e && e.code === 'ENOENT')) { out.unknown = `the records folder could not be listed (${(e && e.code) || 'an error with no code'})`; log(`the age sweep removed nothing: ${out.unknown}`); }
    return out;
  }
  // 1. the AGED files of the wrapper's own names — by their own age, regular files only
  const aged = [];
  for (const name of names) {
    const m = FILE_RE.exec(name);
    if (!m) continue;
    let st = null; try { st = await fsp.lstat(path.join(dir, name)); } catch { continue; }
    if (!st.isFile()) continue;
    if (st.mtimeMs > cutoff) { out.kept++; continue; }
    aged.push({ name, base: m[1], id: idOfName(m[1]), st });
  }
  if (!aged.length) return out;
  const keepAll = (why) => { out.unknown = why; out.kept += aged.length; log(`the age sweep removed nothing (${aged.length} file(s) past the age): ${why}`); return out; };
  // 2. THE RECORDS THAT NAME IT — the verdict first (a record that could not be read names everything), the live sessions, then
  //    every record form on disk (one read each; a record the verdict holds unread is never read here)
  if (configDir && path.resolve(configDir) !== path.resolve(homeConfig)) return keepAll('the hub\'s environment names another configuration folder (CLAUDE_CONFIG_DIR) — the transcript index reads the home\'s own, so its silence covers nothing there');
  if (verdict.anyUnreadable()) return keepAll('a conversation\'s record could not be read — it may name any of them (src/server/session-meta-verdict.js)');
  const live = liveNames(activeSessions);
  const want = new Set();
  for (const a of aged) if (!live.has(a.id) && !verdict.keeps(a.id)) want.add(a.id);
  const named = new Set();
  if (want.size) {
    let recs;
    try { recs = await fsp.readdir(metaDir); } catch (e) { if (e && e.code === 'ENOENT') recs = []; else return keepAll(`the conversations' records could not be listed (${(e && e.code) || 'an error with no code'})`); }
    for (const f of recs) {
      const m = RECORD_RE.exec(f);
      if (!m) continue;
      if (!m[2] && verdict.isMarked(m[1])) continue;   // held unread by the verdict: asked above, never read a second time
      let text;
      try { text = await fsp.readFile(path.join(metaDir, f), 'utf8'); JSON.parse(text); }
      catch (e) { if (e && e.code === 'ENOENT') continue; return keepAll(`the record ${f} could not be read here (${(e && e.code) || 'it does not parse'}) — it may name any of them`); }
      for (const id of want) if (!named.has(id) && text.includes(JSON.stringify(id))) named.add(id);
      if (named.size === want.size) break;
    }
  }
  // 2a. WHERE ITS CONVERSATION LIVES (r3714; r3815: read only for the files the cheap filters leave): only a file every frame of which
  //     names a CLI can be proven gone here
  const cache = new Map(), left = [];
  for (const a of aged) { if (!want.has(a.id) || named.has(a.id)) continue; if ((await placeOf(dir, a.base, a.name, cache)) === true) left.push(a); else out.notHere++; }
  if (out.notHere) log(`the age sweep kept ${out.notHere} file(s) past the age whose conversation is not provably this machine's (a remote conversation, or frames that cannot be read) — the remote-transcript cache's silence is no proof`);
  if (!left.length) { out.kept += aged.length; return out; }
  // 3. THE TRANSCRIPTS — read whole, or nothing goes
  let index = null;
  try { index = await transcripts(); } catch (e) { return keepAll(`the transcripts could not be read (${(e && e.code) || 'the walk threw'})`); }   // a code, never a message (it can carry a path)
  if (!index || index.ok !== true || index.topReadable !== true) return keepAll(`the transcripts were not read whole (${!index ? 'no answer' : index.ok !== true ? 'a folder failed or the walk passed its bound' : 'the projects folder itself was not read'}) — an absent one proves nothing`);
  for (const a of left) {
    if (index.has(a.id)) { out.kept++; continue; }
    // looked at again just before it goes: the same file (no write since), its conversation still not live
    let now = null; try { now = await fsp.lstat(path.join(dir, a.name)); } catch { continue; }
    if (!same(a.st, now) || liveNames(activeSessions).has(a.id)) { out.kept++; continue; }
    try { await fsp.unlink(path.join(dir, a.name)); out.removed.push(a.name); if (a.name === a.base + '.json') await dropPictures(dir, a.base, () => true); }
    catch (e) { out.kept++; if (!(e && e.code === 'ENOENT')) log(`the handed file of ${a.id} could not be removed (${(e && e.code) || 'an error with no code'})`); }
  }
  out.kept += aged.length - left.length;
  if (out.removed.length) log(`the age sweep removed ${out.removed.length} record file(s) — no transcript anywhere the hub looks, no record names them, older than the age: ${out.removed.slice(0, SAY_MAX).join(', ')}${out.removed.length > SAY_MAX ? ` and ${out.removed.length - SAY_MAX} more` : ''}`);
  return out;
}

/** the pictures of one conversation, by the wrapper's own names → [{ name, sha, size, at }] (the plain files alone; [] where there is no folder) */
async function picturesOf(dir, base) {
  const rows = []; let names = [];
  try { if (!(await fsp.lstat(path.join(dir, base + '.img'))).isDirectory()) return rows; names = await fsp.readdir(path.join(dir, base + '.img')); } catch { return rows; }
  for (const name of names) {
    const m = PICTURE_RE.exec(name); if (!m) continue;
    try { const st = await fsp.lstat(path.join(dir, base + '.img', name)); if (st.isFile()) rows.push({ base, name, sha: m[1], size: st.size, at: st.mtimeMs }); } catch { }
  }
  return rows;
}
const dropPicture = (dir, p) => fsp.unlink(path.join(dir, p.base + '.img', p.name)).then(() => true, () => false);
/** …those `goes` says yes to are removed, and the folder where nothing is left in it → { went, stays } */
async function dropPictures(dir, base, goes) {
  const went = [], stays = [];
  for (const p of await picturesOf(dir, base)) (goes(p) && await dropPicture(dir, p) ? went : stays).push(p);
  if (!stays.length) await fsp.rmdir(path.join(dir, base + '.img')).catch(() => { });   // (one that holds anything else is refused, and stays)
  return { went, stays };
}
/** THE PICTURES NOBODY CAME BACK FOR → { removed: n, bytes }. A conversation that runs keeps its own, and so does one that may run and is not taken up yet, as the buffers' sweep
 *  beside this one asks it: `mayRun` (its road into the live set is open, or it is awaited still; server.js) and the record verdict (one that could not be read may name any) */
async function sweepPictures({ buffersDir, activeSessions = new Map(), mayRun = () => false, verdict = require('./session-meta-verdict.js'), now = Date.now(), allMax = PICTURES_ALL_MAX, log = (m) => console.log('[handed] ' + m) } = {}) {
  const out = { removed: 0, bytes: 0 }, dir = path.join(buffersDir || '', DIRNAME), kept = []; let names = [], unread = 0;   // (unread: the bytes beside a file that could not be read: counted, never taken)
  if (!buffersDir) return out;
  try { names = await fsp.readdir(dir); } catch { return out; }
  const lives = (base) => { const id = idOfName(base); return liveNames(activeSessions).has(id) || verdict.keeps(id) || mayRun(id); }, count = (rows) => { for (const p of rows) { out.removed++; out.bytes += p.size; } };
  for (const name of names) {
    const base = (PICTURES_RE.exec(name) || [])[1]; if (!base) continue;
    if (lives(base)) { kept.push(...await picturesOf(dir, base)); continue; }
    let text = null;   // what the open records of its file say ('': there is no file); null = not known
    try { const f = path.join(dir, base + '.json'), st = await fsp.lstat(f); if (st.isFile() && st.size <= FILE_MAX) text = JSON.parse(await fsp.readFile(f, 'utf8')).frames.filter((r) => r && isOpen(r)).map((r) => r.copy).join('\n'); } catch (e) { if (e && e.code === 'ENOENT') text = ''; }
    const { went, stays } = await dropPictures(dir, base, (p) => text !== null && !text.includes(p.sha) && now - p.at > PICTURE_AGE_MS && !lives(base));
    count(went); if (text !== null) kept.push(...stays); else unread += stays.reduce((a, p) => a + p.size, 0);
  }
  const unnamed = out.removed; let sum = kept.reduce((a, p) => a + p.size, unread);
  for (const p of kept.sort((a, b) => a.at - b.at)) { if (sum <= allMax) break; if (lives(p.base) || !(await dropPicture(dir, p))) continue; sum -= p.size; count([p]); }
  if (out.removed) log(`${out.removed} picture(s) beside the records removed (${Math.round(out.bytes / 1048576)} MB): ${unnamed} no record names${out.removed > unnamed ? `, ${out.removed - unnamed} the oldest past ${Math.round(allMax / 1048576)} MB over all conversations (their cards say «no longer kept»)` : ''}`);
  return out;
}

module.exports = { sweep, sweepPictures, liveNames, AGE_MS, PICTURES_ALL_MAX, FILE_RE, RECORD_RE };
