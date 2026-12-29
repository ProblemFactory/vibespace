'use strict';
/**
 * WHERE A STORAGE'S DOWNLOAD LANDS (row B-b9e9, 主开发 r16388 / r16409, lane bl-storage). `vibespace-channels api mount:<id> rclone copy
 * VS:x <place>` is written on this machine by the hub's own child, so the PLACE decides the class (src/server/channel-api.js callRclone): a
 * download is a READ only where it lands under the conversation's own folder, the temp folder or ~/Downloads; anywhere else it is a CHANGE
 * (refused under Read, a card under «ask each», run under auto and full trust). Its --backup-dir is a second place: the files it replaces
 * are moved there.
 *  - THE RULE is the product's one write rule (src/browser-verbs.js `writePathVerdict`, as a pull from another machine asks it): the three
 *    places, and never a settings, key or .git folder, nor VibeSpace's own data. One line more, because a folder can be downloaded: a target
 *    that HOLDS a whole home folder or VibeSpace's data is a change too (what the storage holds could replace the settings in it).
 *  - THE CONVERSATION'S OWN FOLDER is the hub's record of it (`ownFolderOf`), never the folder the call names: a call can name any. Where that
 *    folder lies in a settings, key or .git folder, no place in it is a read, and the words say so. A checkout of its own under
 *    .claude/worktrees is no such folder (the one write rule, `checkoutOf`). A terminal's program tells the hub of none: there, and for every
 *    checkout of the project, git's own files are asked whether a folder of that name is one (row B-e134, `trueCheckouts`; for a conversation
 *    started in a subfolder also `checkoutBeside`, by the folder the call names: that word opens a checkout of the folder's own repository only).
 *  - THE PATH is the one rclone writes: it cleans the words of a local path by their text (READ at v1.76.1, backend/local cleanRootPath) and
 *    the system follows the links after that, from the run's real folder. So: resolved from that folder, then judged by the real path of the
 *    nearest part that exists. A copyto to a name that IS a link puts the file in the link's own place (a partial beside it, renamed over
 *    it: fs/operations/copy.go), so there the name's own folder is judged as well. A link that leads nowhere, or a part that cannot be
 *    looked at, is NOT KNOWN, and not known is a change.
 *  - OFF THE LOOP: every look runs in the hub's file pool (src/safe-fs.js), one at a time and on an idle worker only, so none ever waits
 *    behind a person's long copy and ends it with its own bound. What stays: a look at a folder that hangs ends its worker, and a press
 *    that was sent to that worker meanwhile (every other one busy) ends with it and is pressed again. A folder on a storage known not to
 *    answer is not asked at all (src/mount-door.js).
 *  - THE ORDER: the place and the conversation's own folder first; the temp folder and ~/Downloads only where those two do not settle it, so
 *    a ~/Downloads that hangs costs a download into the project nothing.
 * SAID LIMITS: what a downloaded FOLDER holds is not known before the run (a .git or a settings folder in it lands with the rest); a linked
 * folder that stands inside the target folder, or a link made between the look and the write; -M, -l and --inplace; --local-encoding, which
 * changes how a name is written; a remote of the caller's own that keeps files of its own (`:cache,…,db_path=…:`). The flags by which a
 * command that reads writes a file by the way are refused by name (src/channel-api.js).
 */
const os = require('os');
const path = require('path');
const BV = require('../browser-verbs.js');
const DOOR = require('../mount-door.js');

const LOOK_MS = 8000;        // one look's bound (a sleeping disk, a folder mounted at its first use)
const JUDGE_MS = 15000;      // no new look begins past it, the wait for an idle worker included: with a last look begun just before it, the asking call waits 23 s at the worst
const BUSY_MS = 100;         // between two asks for an idle worker
const MISSING_MAX = 64;      // how many parts of a target may not exist yet
const SHOWN = 200;
const NO_WORKER = Object.freeze(['no-idle-worker', 'no-worker']);   // the pool's own words for «not sent»
const under = (p, d) => p === d || p.startsWith(d === '/' ? '/' : `${d}/`);
const shown = (p) => { const s = String(p); return s.length > SHOWN ? `${s.slice(0, SHOWN)}…` : s; };
const coded = (code) => Object.assign(new Error(`the place was not looked at (${code})`), { code });

/** The conversation's own folder, by the hub's record: the one it was started in; and where its program works in a checkout made for it (New Session's
 *  worktree option), that checkout, from the program's own start record (`_worktreePath`). */
function ownFolderOf(s) {
  return BV.recordedCheckout(s) || (s && typeof s.cwd === 'string' ? s.cwd : null);
}

/** `safeFs()` = the hub's file pool or null · `dataDir` = VibeSpace's own data · the rest are seams (a suite's folders, a storage that hangs). */
function create({ safeFs = () => null, dataDir = null, homedir = () => os.homedir(), tmpdir = () => os.tmpdir(), blocked = (p) => DOOR.blocked(p), lookMs = LOOK_MS, judgeMs = JUDGE_MS } = {}) {
  /** `st` = one judgement's own state: `until`, and `busy` — a look was never sent, for want of a worker (no word about the folder) */
  async function look(op, payload, st) {
    for (;;) {
      const pool = safeFs();
      if (!pool || typeof pool.call !== 'function') { st.busy = true; throw coded('no-pool'); }
      if (performance.now() >= st.until) throw coded('late');
      try { return await pool.call(op, payload, { timeoutMs: lookMs, idleOnly: true }); }
      catch (e) { if (!e || !NO_WORKER.includes(e.code)) throw e; }
      await new Promise((res) => setTimeout(res, BUSY_MS));
      if (performance.now() >= st.until) st.busy = true;
    }
  }
  /** the real path `p` would have: that of its nearest part that exists, the rest as written; null = not known */
  async function realOf(p, st) {
    if (typeof p !== 'string' || p[0] !== '/') return null;
    const rest = [];
    for (let up = path.resolve(p); rest.length <= MISSING_MAX; up = path.dirname(up)) {
      if (blocked(up)) return null;
      let real = null, code = null;
      try { const r = await look('realpath', { path: up }, st); real = r && typeof r.path === 'string' ? r.path : null; } catch (e) { code = (e && e.code) || 'unknown'; }
      if (real) return path.join(real, ...rest);
      if (code !== 'ENOENT' || up === '/') return null;
      let links = null;   // a link that leads nowhere is not «no such name»: a folder or a file made by it would stand where it points
      try { const k = await look('lstatKinds', { paths: [up] }, st); links = k && Array.isArray(k.links) ? k.links : null; } catch { links = null; }
      if (!links || links[0] !== false) return null;
      rest.unshift(path.basename(up));
    }
    return null;
  }
  /** the one write rule's questions of git's own files (src/browser-verbs.js `trueCheckouts`, `checkoutBeside`), each answered by the file pool; what cannot be looked at (`st.blind`) is no answer, and no answer is no checkout */
  async function asked(questions, st) {
    const answer = async ([what, p, base]) => {
      if (what === 'real') { const real = await realOf(path.resolve(base || '/', p), st); if (!real) st.blind = true; return real; }
      if (blocked(p)) { st.blind = true; return null; }
      try {
        const k = await look('lstatKinds', { paths: [p] }, st), at = k && Array.isArray(k.links) && k.links[0] === false ? await look('stat', { path: p }, st) : null;
        if (!at || what === 'folder') return !!at && at.isDirectory === true;
        if (at.isFile !== true || at.size > BV.GIT_FILE_MAX) return null;
        const t = await look('textHead', { path: p, cap: BV.GIT_FILE_MAX }, st); return t && typeof t.text === 'string' && !t.big && !t.binary && !t.reading ? t.text : null;
      } catch (e) { if (!e || !['ENOENT', 'ENOTDIR'].includes(e.code)) st.blind = true; return null; }
    };
    let r = questions.next(); while (!r.done) r = questions.next(await answer(r.value)); return r.value;
  }
  /** `target` = the download's destination as the command says it · `cwd` = the run's folder · `folder` = the conversation's own, by the
   *  hub's record · `file` = the destination names a file (copyto) · `backups` = the values of its --backup-dir. → `{ ok: true, path }`
   *  (a read) | `{ ok: false, path (null = not known), lands, why, said, inside, busy }` (a change; `lands` = every place, for the card; `why` = words an agent and its
   *  user read; `said` = of the places alone, `inside` = the places that are none; `busy` = nothing speaks against the places but that no file worker was free: asked again in a moment it can be a read).
   *  `places` (r17035): the same look at whatever a command changes here, [{ path, file }], for a conversation whose mode keeps to its folder (src/mode-reach.js) */
  async function judge({ target, cwd, folder = null, file = false, backups = [], places = null } = {}) {
    const home = homedir(), st = { until: performance.now() + judgeMs, busy: false, blind: false }, from = await realOf(cwd, st);
    const placeOf = async (word, asFile) => {
      const asked = String(word == null ? '' : word), lexical = from ? path.resolve(from, asked) : null, real = await realOf(lexical, st);
      const above = asFile && real && lexical !== '/' ? await realOf(path.dirname(lexical), st) : null;
      return { asked, lexical, real, asFile, beside: above ? path.join(above, path.basename(lexical)) : null, busy: st.busy };   // busy: at ITS end, so a dead link found before is not laid to the workers
    };
    const all = [];
    for (const p of places || [{ path: target, file }, ...backups.map((b) => ({ path: b, file: false }))]) all.push(await placeOf(p.path, p.file));
    const [first, ...seconds] = all;
    const rFolder = await realOf(folder, st), rHome = await realOf(home, st), rData = await realOf(dataDir, st);
    const unseen = [...(!folder || rFolder ? [] : ['this conversation\'s own folder']), ...(rHome ? [] : ['the home folder']), ...(!dataDir || rData ? [] : ['VibeSpace\'s own data folder'])];   // what the place could not be held against
    const found = (p) => !!(p.real && (!p.asFile || p.beside)), known = (p) => found(p) && !!rHome && (!dataDir || !!rData);
    const holds = (p) => [home, rHome, dataDir, rData].some((d) => d && under(d, p.real));
    const ways = all.flatMap((p) => [p.lexical, p.real, p.beside]).filter(Boolean), checkouts = await asked(BV.trueCheckouts(ways, [rFolder, folder]), st), sessionCheckout = rFolder && !BV.checkoutOf(rFolder) && BV.checkoutOf(from) ? await asked(BV.checkoutBeside(rFolder, from), st) : null;
    if (st.blind) unseen.push('whether a folder under .claude/worktrees is a git checkout');
    const ruled = (candidates, allow, seen = checkouts) => BV.writePathVerdict(candidates, { allow, homes: [home, rHome].filter(Boolean), dataDir: [dataDir, rData].filter(Boolean), sessionRoot: rFolder, sessionSpelled: folder, sessionCheckout, checkouts: seen });
    const reads = (p, allow, seen) => known(p) && !holds(p) && !ruled([{ file: p.asked, paths: [p.lexical, p.real] }, ...(p.beside && p.beside !== p.real ? [{ file: p.asked, paths: [p.beside] }] : [])], allow, seen);
    let bad = all.filter((p) => !reads(p, []));
    if (bad.some((p) => known(p) && !holds(p))) {
      const others = [];
      for (const [name, dir] of [['the temp folder', tmpdir()], ['~/Downloads', path.join(home, 'Downloads')]]) { const real = await realOf(dir, st); if (real) others.push(real); else unseen.push(name); }
      bad = bad.filter((p) => !reads(p, others));
    }
    if (!bad.length) return { ok: true, path: first.real };
    const own = rFolder || folder ? shown(rFolder || folder) : 'not known here', temp = `the temp folder (${shown(tmpdir())})`;
    const shut = !!rFolder && !!ruled([{ file: 'a', paths: [path.join(rFolder, 'a')] }], []), kept = shut && rFolder.split('/').some((c) => BV.SECRET_COMPONENTS.includes(c));
    const ownShut = `this conversation's own folder (${own}) ${kept ? 'lies in a settings, key or .git folder' : 'is closed to it'}`, inside = shut ? `${temp} or ~/Downloads (${ownShut})` : `this conversation's own folder (${own}), ${temp} or ~/Downloads, and never in a settings, key or .git folder or VibeSpace's own data`;
    const rule = shut ? `${ownShut}, so a download is a read only under ${temp} or ~/Downloads: name one of those; anywhere else it is a change on this machine`
      : `a download is a read only under ${inside}; anywhere else it is a change on this machine`;
    const where = (p) => (p.beside && p.beside !== p.real ? `${p.real} or ${p.beside}` : p.real || 'a place that could not be told when it was asked');
    // the place is told, but not what it was to be held against, and nothing seen so far settles it: that is not «it lies elsewhere»
    const open = (p) => found(p) && !holds(p) && unseen.length > 0 && (!known(p) || reads(p, [p.lexical, p.real, p.beside].filter(Boolean), st.blind ? ways.flatMap(BV.checkoutsOn) : checkouts));
    const called = (p) => { const d = st.blind ? null : BV.checkoutsOn(p.real).find((x) => !checkouts.includes(x) && !under(rFolder || '/', x)); return d ? ` (${shown(d)} is no linked checkout that git keeps at that very place, so it counts as a settings folder)` : ''; };
    const waits = (p) => (found(p) ? open(p) && st.busy : p.busy);
    const said = (p) => {
      const word = places || p === first ? `«${shown(p.asked)}»` : `the --backup-dir «${shown(p.asked)}» (the files it replaces go there)`, is = places ? 'is' : 'would land';
      if (waits(p)) return `where ${word} ${is} was not looked at in full: VibeSpace's file workers were all busy, or not up yet. That is no word about the place: try again in a moment`;
      if (!found(p)) return `where ${word} ${is} could not be told now (a folder on the way does not answer, cannot be read or is a file, or a link leads nowhere)`;
      if (holds(p)) return `${word} is ${shown(p.real)}, which holds a whole home folder or VibeSpace's own data${places ? ': name a folder inside it' : `, and a folder of the storage could replace the settings in it: name ${p === first ? 'the file (copyto … ./report.pdf) or ' : ''}a folder of its own`}`;
      return `${word} ${is} at ${shown(p.real)}${p.beside && p.beside !== p.real ? ` or ${shown(p.beside)}` : ''}${called(p)}${open(p) ? `, and ${unseen.join(' and ')} could not be looked at now, so it is not known whether ${places ? 'that is inside' : 'a read may write there'}` : ''}`;
    };
    const saidAll = bad.map(said).join('; ');
    return { ok: false, path: first.real, lands: [where(first), ...seconds.map((p) => `the files it replaces go to ${where(p)}`)].join('; '), why: `${saidAll}; ${rule}`, said: saidAll, inside, busy: bad.every(waits) };
  }
  return { judge };
}

module.exports = { create, ownFolderOf };
