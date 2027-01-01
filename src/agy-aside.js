'use strict';
/**
 * agy-aside.js — THE CONVERSATIONS OF AN ANTIGRAVITY ACCOUNT THAT IS REMOVED HERE ARE SET ASIDE FIRST (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * Antigravity keeps an account's conversations in the account's own folder, beside its sign-in, and the removal wipes that folder. What was ever said in its own terminal is nowhere else. So what belongs to the conversations, and nothing of the sign-in, is moved to <data>/agy-kept/<account>, laid as agy laid it:
 * every reader finds it there as it finds an account's (src/agy-discover.js `rootsOf`), the list says that it can be read and not gone on with, and its deletion takes it from there (`forget`).
 *   · It is a move of names on one disk: nothing is read, and nothing is copied. One that cannot be moved throws, and then the folder stays (src/accounts.js). Called by the account's removal alone.
 *   · THE INDEX WITH THEIR TITLES GOES LAST: where one stands, all that it names stands too. So a time that broke off half-way goes on in the same folder, and an account that came back under its id and is removed once more has the next one (`<account>01`).
 *   · NOTHING IS EVER LAID OVER: what stands there already stays, and the same name from a second time is laid beside it (`…-again1`). Which of the two is the fuller one nobody here can say; the deletion takes both.
 */
const fs = require('fs');
const path = require('path');
const AS = require('./agy-store');
const D = require('./agy-discover');

const UP = '.gemini', CLI = path.join(UP, 'antigravity-cli'), MOST = 255;
/** what belongs to the conversations, by name: each one's folder and database; and the index of them all */
const FOLDERS = ['brain', 'conversations'], LOG = /-(?:wal|shm|journal)$/, INDEX = ['-wal', '-shm', '-journal', ''].map((x) => `${AS.SUMMARIES}${x}`);
const none = (e) => !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR');
const kindOf = (p) => { try { const st = fs.lstatSync(p); return st.isDirectory() ? 'folder' : st.isFile() ? 'file' : 'other'; } catch (e) { if (none(e)) return null; throw e; } };
/** one name; a program that runs on may have taken its log away since it was looked at */
const move = (from, to) => { try { fs.renameSync(from, to); } catch (e) { if (!none(e) || !LOG.test(from) || kindOf(from) !== null) throw e; } };
/** a folder of them: whole, or, where a first time broke off in the middle, one name after the other. A database and its logs are one (`X.db`, `X.db-wal`), and it comes behind them: where it stands, they do */
function into(from, to) {
  if (kindOf(to) === null) { fs.renameSync(from, to); return; }
  const base = (n) => n.replace(LOG, ''), as = new Map();
  for (const n of fs.readdirSync(from).sort((a, b) => LOG.test(b) - LOG.test(a))) {
    const b = base(n); if (!as.has(b)) { let x = b; for (let i = 1; kindOf(path.join(to, x)) !== null; i++) x = `${b}-again${i}`; as.set(b, x); }
    move(path.join(from, n), path.join(to, as.get(b) + n.slice(b.length)));
  }
}
/** `home`: the folder of an account that goes, `id`: its own → { moved: is there anything of it there } */
function setAside(home, id, dataDir) {
  if (!/^agy-[0-9a-f]{6,30}$/.test(String(id))) throw Object.assign(new Error('no account of Antigravity\'s'), { code: 'not-an-account' });
  const from = path.join(home, CLI), at = (i) => path.join(dataDir, D.KEPT, i ? `${id}${i.toString(16).padStart(2, '0')}` : id, CLI);
  if ([home, path.join(home, UP), from].some((p) => kindOf(p) !== 'folder')) return { moved: false };   // (one that leads elsewhere by a link goes with the folder, and what it leads to is not this account's)
  let i = 0; while (i < MOST && kindOf(path.join(at(i), AS.SUMMARIES)) !== null) i++; const to = at(i);
  const its = FOLDERS.filter((n) => kindOf(path.join(from, n)) === 'folder' && fs.readdirSync(path.join(from, n)).length > 0); if (!its.length && kindOf(to) === null) return { moved: false };
  fs.mkdirSync(to, { recursive: true, mode: 0o700 });
  for (const n of its) into(path.join(from, n), path.join(to, n));
  for (const n of INDEX) if (kindOf(path.join(from, n)) === 'file') move(path.join(from, n), path.join(to, n));
  return { moved: true };
}
/** THE TITLES OF THESE GO OUT OF THE INDEXES THAT STAND HERE: they are no program's any more, and a row of one that a person deleted would stand in the list again (the index's own child does it: data/bin/agy-summaries.js). A folder of which nothing is left goes whole → how many rows and folders went; it throws where one of them could not be done */
async function forget(ids, dataDir, { ask = D.askChild } = {}) {
  const roots = await D.rootsOf(dataDir); if (roots.unread.includes(D.KEPT)) throw Object.assign(new Error('what was set aside could not be listed'), { code: 'roots-unread' }); let went = 0;
  for (const { home } of roots.filter((r) => r.kept)) {
    const cli = path.join(home, CLI), names = (d) => fs.promises.readdir(d).catch((e) => { if (none(e)) return []; throw e; });
    if (await fs.promises.lstat(path.join(cli, AS.SUMMARIES)).then(() => true, (e) => { if (none(e)) return false; throw e; })) { const r = await ask(['--forget', home, ...ids.filter(AS.isId)]); let a = null; try { a = r && r.code === 0 ? JSON.parse(r.out) : null; } catch { a = null; } if (!a || !Number.isInteger(a.went)) throw Object.assign(new Error('their titles could not be taken out'), { code: 'index-unread' }); went += a.went; }
    if (!(await Promise.all(FOLDERS.map((n) => names(path.join(cli, n))))).some((l) => l.length)) { await fs.promises.rm(home, { recursive: true, force: true }); went++; }
  }
  return went;
}
module.exports = { setAside, forget };
