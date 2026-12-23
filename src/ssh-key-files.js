'use strict';
// THE KEY FILES OF THE MACHINES (lane bl-accounts, 主开发 r15780; B-574d) — data/ssh/<name>.key: the private key a person pasted for a
// machine, or an import brought. src/hosts.js holds the LIST (which machine names which file); this file holds the DISK: how a key
// lands, how one goes, and what a stop left. Every call is off the main loop. Node builtins and src/fd-close.js only; no network.
//
// THE LAWS
//  · CLOSED FROM ITS FIRST BYTE: the folder is its owner's alone (0700) BEFORE a file is made in it; a key file is made NEW (O_EXCL) and
//    0600 in ONE call — never made and then closed. Its bytes go into that file and nowhere else: a failure is said by its CODE.
//  · NEVER OVER A STANDING FILE: a landing makes only names that are not there. A key already standing under its own name with the
//    same bytes, closed to others, is KEPT (nothing is written: a storage row may name the same path).
//  · ALL OR NOTHING: one landing carries every key of one act. One fails ⇒ every file it made goes, and the caller's list is not touched.
//  · A NOTE STANDS BEFORE THE FIRST KEY: `k<12 hex>.landing` names the files about to be made; it goes only once the LIST that names them
//    is on disk. A stop in between leaves the note, and the note is what the next start asks: the list on disk names the file ⇒ the
//    file stays; no record names it ⇒ it goes. So nothing is ever removed for the list's silence alone: a list that was lost, or that
//    starts empty, takes no key with it.
//  · A KEY GOES (`drop`, `sweep`) only by the CLOSED FORM of its own name, only while no record of ANY store names it (`named`: the
//    machines and the storage rows), never one a landing holds. A record names a file by the file's NAME, which holds its machine's id,
//    whatever folder it spells (round 533: hosts.json keeps whole paths, and a data folder is moved, with a link left behind or not). A
//    store that cannot be read answers «cannot tell»: nothing goes on it, and a note that waits for it stands.
//  · NO ACT OF A PERSON WAITS WITHOUT AN END: a landing, its undo, its note and a removal are each answered inside `waitMs`; what the
//    disk still owes then goes on, and the next pass finds what it left.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const FC = require('./fd-close.js');

const fsp = fs.promises;
/** a machine's key file: `<machine id>.key` (the release's form, and the one a bundle names) or `k<12 hex>.<machine id>.key` (its own name is taken) */
const KEY_NAME = /^(?:k[0-9a-f]{12}\.)?(host-[A-Za-z0-9_-]+)\.key$/;
const NOTE_NAME = /^k[0-9a-f]{12}\.landing$/;
const LAND_WAIT_MS = 20 * 1000;        // a person's act waits this long for the disk; a key that lands later goes again
const NOTE_YOUNG_MS = 10 * 60 * 1000;  // a note younger than this may be a landing still in flight (another process of this hub): left for the next pass
const NOTE_MAX = 4 * 1024 * 1024;      // a note is a list of names
const KEY_MAX = 64 * 1024;             // src/ssh-key.js MAX_KEY_BYTES: a larger standing file is no key this hub wrote

const sayNoSync = (line) => console.warn(`[ssh-key] ${line}`);
const codeOf = (e) => (e && e.code) || 'error';
/** the ONE refusal of a key that did not reach the disk (its code for the page, the disk's own code beside it; never a path, never a byte) */
const notWritten = (e) => Object.assign(new Error(`the key could not be saved on this server (${codeOf(e)})`), { code: 'key-not-written', errCode: codeOf(e) });

/** the folder, its owner's alone BEFORE a file is made in it (one left open by a copy is closed first) */
async function ownFolder(dir) {
  await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
  if (((await fsp.stat(dir)).mode & 0o077) === 0) return;
  try { await fsp.chmod(dir, 0o700); } catch (e) { if (!FC.modeRefusedLands(e, 'the key folder')) throw e; }
}

/** one NEW file, closed to others from its first byte, its bytes synced. A failure past the open leaves it to the landing's undo */
async function fresh(file, text) {
  const fh = await fsp.open(file, 'wx', 0o600);
  let failed = null;
  try {
    await fh.writeFile(text);
    try { await fh.sync(); } catch (e) { if (!FC.syncUnsupportedLands(e, 'a machine\'s key file', sayNoSync)) throw e; }
  } catch (e) { failed = e; }
  try { await fh.close(); } catch (e) { if (!failed) failed = e; }   // a close that fails after the write: its bytes may not be there
  if (failed) throw failed;
}

/** what stands at `file` for the key `text` → 'none' | 'same' (these bytes, closed to others) | 'other' */
async function standing(file, text) {
  try {
    const st = await fsp.lstat(file);
    if (!st.isFile() || st.size > KEY_MAX || (st.mode & 0o077)) return 'other';
    return (await fsp.readFile(file, 'utf8')) === text ? 'same' : 'other';
  } catch (e) { return e && e.code === 'ENOENT' ? 'none' : 'other'; }
}

/** a file's removal → true (it is not there) | false (its error's code said) */
async function gone(file) {
  try { await fsp.unlink(file); return true; }
  catch (e) { if (e && e.code === 'ENOENT') return true; console.warn(`[ssh-key] a key file no machine uses could not be removed (${(e && e.code) || 'error'}) — asked again later`); return false; }
}

/** the machine a path's own NAME says it is a key file of, whatever folder it spells; null = no such name */
const keyMachine = (p) => { const m = typeof p === 'string' ? KEY_NAME.exec(path.basename(p)) : null; return m ? m[1] : null; };
/** does the path a record keeps name this key file? By the file's own name: a false yes only keeps a file */
const namesKey = (kept, file) => typeof kept === 'string' && path.basename(kept) === path.basename(file);
/** what `p` answers, or false once `ms` have passed (`p` itself goes on) */
const within = (p, ms) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(r, ms, false); })]).finally(() => clearTimeout(t)); };

/** VibeSpace's own key maker was ended at its bound (src/hosts.js _makeKey): the private half that run made goes, while no public half stands */
const dropHalf = (priv) => within(fsp.lstat(priv + '.pub').then(() => false, (e) => (e && e.code === 'ENOENT' ? gone(priv) : false)), LAND_WAIT_MS);

class KeyFiles {
  /** `dir` = data/ssh · `named(file)` → true = a record of ANY store names this file, false = none does, anything else = cannot tell ·
   *  `owed()` = something is left for the next pass · `waitMs` = a suite's seam */
  constructor({ dir, named, owed = () => { }, waitMs = LAND_WAIT_MS }) {
    this.dir = dir;
    this._named = named;
    this._owed = owed;
    this._waitMs = waitMs;
    this._landings = new Set();   // the landings in flight: each holds its files and its note
    this._going = new Set();      // files whose removal is on its way
  }

  /** the machine a key file belongs to, by the closed form of its own name in this folder; null = not one of these files */
  idOf(file) { return typeof file === 'string' && path.dirname(file) === this.dir ? keyMachine(file) : null; }

  held(file) { for (const l of this._landings) if (l.holds.has(file)) return true; return false; }
  /** true = a record names it · false = none does · null = cannot tell */
  named(file) { try { const r = this._named(file); return typeof r === 'boolean' ? r : null; } catch { return null; } }

  /** THE KEYS OF ONE ACT LAND, or none does. `keys` = [{ id, text, was }] (`was` = the path the record named, if any: its own name is
   *  taken again when nothing stands there). → { paths: Map(id → file), settle(), undo() } | throws key-not-written (nothing left) */
  async land(keys) {
    const tag = crypto.randomBytes(6).toString('hex'), note = path.join(this.dir, `k${tag}.landing`);
    const paths = new Map(), made = [], l = { holds: new Set([note]) }, wait = () => this._waitMs * Math.ceil((keys.length + 1) / 20);   // an import of many machines waits longer
    this._landings.add(l);
    let noted = false, late = false, undone = null;
    // the note goes LAST: a file that could not be removed is still named by it, and the next pass asks again. Until the last answer the landing
    // HOLDS its names: no later one takes a file that is about to go
    const takeBack = async () => {
      let all = true;
      for (const f of made.splice(0)) if (!(await gone(f))) all = false;
      if (noted && !(all && await gone(note))) this._owed();
      this._landings.delete(l);
    };
    const undo = async () => { if ((await within((undone = undone || takeBack()).then(() => true), wait())) !== true) this._owed(); };
    const work = async () => {
      if (!keys.length) return;   // an act with no key of its own touches nothing
      await ownFolder(this.dir);
      const plan = [];
      for (const { id, text, was } of keys) {
        const own = path.join(this.dir, `k${tag}.${id}.key`);
        if (this.idOf(own) !== id) throw Object.assign(new Error('not a machine id'), { code: 'EINVAL' });
        let at = null;
        if (typeof was === 'string') { const f = path.join(this.dir, path.basename(was)); if (this.idOf(f) === id && !this._going.has(f) && !this.held(f)) at = f; }
        if (at) {
          l.holds.add(at);   // from here on no removal takes it
          const is = await standing(at, text);
          if (is === 'same') { paths.set(id, at); continue; }
          if (is !== 'none') { l.holds.delete(at); at = null; }
        }
        const file = at || own;
        l.holds.add(file); paths.set(id, file); plan.push({ file, text });
      }
      if (!plan.length) return;
      noted = true;
      await fresh(note, plan.map((p) => path.basename(p.file) + '\n').join(''));
      for (const p of plan) {
        if (late) throw Object.assign(new Error('late'), { code: 'ETIMEDOUT' });
        made.push(p.file);
        try { await fresh(p.file, p.text); } catch (e) { if (e && e.code === 'EEXIST') made.pop(); throw e; }   // EEXIST: not a file this landing made
      }
    };
    let timer = null;
    const bound = new Promise((_, no) => { timer = setTimeout(() => { late = true; no(Object.assign(new Error('late'), { code: 'ETIMEDOUT' })); }, wait()); });
    const running = work();
    try { await Promise.race([running, bound]); }
    catch (e) {
      if (late) running.then(undo, undo); else await undo();   // late: the disk still holds a call of it — what it makes goes when it answers
      throw notWritten(e);
    } finally { clearTimeout(timer); }
    return {
      paths,
      /** the LIST that names the files is on disk: the note goes */
      settle: async () => { if (noted && (await within(gone(note), wait())) !== true) this._owed(); this._landings.delete(l); },
      /** the list is not on disk yet: the landing lets go of its files, its note stands — the next pass settles it by the list */
      leave: () => { this._landings.delete(l); },
      undo,
    };
  }

  /** key files no record names any more go, ONE AFTER ANOTHER (on a disk that stands, each at once would take a thread of the process's own
   *  pool). → true = none of them is there; false = one stays, or the disk has not answered inside `waitMs` (its removal goes on) */
  drop(...files) { return within((async () => { let all = true; for (const f of files) if (!(await this._drop(f))) all = false; return all; })(), this._waitMs); }
  /** one of them, asked in the very turn of its removal */
  async _drop(file) {
    if (!this.idOf(file) || this.held(file) || this._going.has(file) || this.named(file) !== false) return false;
    this._going.add(file);
    try { return await gone(file); } finally { this._going.delete(file); }
  }

  /** WHAT A STOP LEFT. `listed` = Map(machine id → the key path its record names, or null) AS THE LIST ON DISK HOLDS IT · `removed(id)` = a
   *  person removed that machine · `copied(id)` = a kept copy of a torn list still names it (its key waits). A file goes when
   *    — a note older than a landing in flight names it, and the list does not (a stop between the keys and the list); or
   *    — its machine is one a person removed (a stop between the list and the removal's own unlink); or
   *    — its machine is listed with another file of THIS folder that stands, or with none (a stop between an import's list and the old key's
   *      removal). One listed with a path of any other folder keeps every file of it here: that path may be this very folder, spelled as it
   *      was before it moved.
   *  Any other file STAYS, counted (`strays`). → { gone, owed, strays } */
  async sweep({ listed, removed, copied, now = Date.now }) {
    const out = { gone: 0, owed: 0, strays: 0 };
    let names;
    try { names = await fsp.readdir(this.dir); } catch (e) { if (e && e.code === 'ENOENT') return out; throw e; }
    const there = new Set(names), wait = new Set(), onList = new Set([...listed.values()].filter(Boolean));
    const take = async (n) => {   // → true: the file is not there, or a record NAMES it (settled) · false: it waits (a store that cannot tell settles nothing: its note stands)
      const file = path.join(this.dir, n);
      if (onList.has(file) || !there.has(n)) return true;
      if (copied(KEY_NAME.exec(n)[1])) return false;
      if (!(await this._drop(file))) return this.named(file) === true;
      there.delete(n); out.gone++;
      return true;
    };
    for (const n of names) {
      if (!NOTE_NAME.test(n)) continue;
      const note = path.join(this.dir, n);
      if (this.held(note)) continue;
      const st = await fsp.lstat(note);
      if (!st.isFile() || st.size > NOTE_MAX) continue;
      const lines = (await fsp.readFile(note, 'utf8')).split('\n'); lines.pop();   // a last line with no end was never whole: its file was never made
      const files = lines.filter((f) => KEY_NAME.test(f));
      if (!(now() - st.mtimeMs >= NOTE_YOUNG_MS)) { for (const f of files) wait.add(f); out.owed++; continue; }
      let settled = true;
      for (const f of files) if (!(await take(f))) { settled = false; wait.add(f); }
      if (!settled || !(await gone(note))) out.owed++;
    }
    for (const n of names) {
      const m = KEY_NAME.exec(n);
      if (!m || wait.has(n) || !there.has(n) || onList.has(path.join(this.dir, n))) continue;
      const at = listed.get(m[1]);   // undefined = the list knows no such machine · null = it names no key of its own
      if (at === undefined ? !removed(m[1]) : at !== null && (path.dirname(at) !== this.dir || !there.has(path.basename(at)))) { out.strays++; continue; }
      if (!(await take(n))) out.owed++;
    }
    return out;
  }
}

module.exports = { KeyFiles, ownFolder, dropHalf, keyMachine, namesKey, KEY_NAME, NOTE_NAME, NOTE_YOUNG_MS, LAND_WAIT_MS };
