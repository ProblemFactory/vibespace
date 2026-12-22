'use strict';
// A BUILT-IN PLUGIN'S DOWNLOADED PROGRAMS LAND (B-574d, lane bl-accounts): the ONE road from a vendor's .tgz to <plugin>/bin/<program>,
// shared by frp (frpc) and tailscale (tailscale, tailscaled). Every byte moves off the hub's loop:
//   · the archive is STREAMED into a folder of this install's own (`.install-…` inside the plugin's folder), never held whole in memory;
//   · it is PROVEN there, whole, before a byte of it is unpacked (主开发 r15540: frp by the sums of src/plugins/frp-pin.js, tailscale by its
//     maker's signature, src/plugins/tailscale-sign.js) — a refusal has a code (`REFUSED`), and no road installs unchecked;
//   · it is unpacked there by the caller's own bounded child (`unpack`);
//   · every program is there and executable BEFORE the first one is put in place — an archive that lacks one replaces nothing;
//   · each is put in place by ONE rename: a program that runs keeps its own bytes (a copy over it is refused by Linux, ETXTBSY), and
//     nobody can start half a program. TWO programs are two renames, one after the other: a stop between them leaves the new one beside the
//     old one until the next install. And a rename stays on ONE disk: where a person put bin/ on another one (a link, a mount) the install
//     fails, EXDEV, and nothing changed — the copy of the versions before went through there;
//   · the folder goes on every way out. One that a stop left behind goes at the hub's next start or a later install (sweepLeft), once it
//     is older than any install may last (another instance of this home can be installing right now: a young one is never taken).
// ONE INSTALL A PLUGIN'S FOLDER AT A TIME (`oneInstall`): the hub's own start and a person's press can ask together — the second gets the
// first one's answer. An install therefore has an end (`INSTALL_MS`): a press never joins one that hangs.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const { renameSyncedAsync, syncUnsupportedLands } = require('../fd-close.js');
const fsp = fs.promises;

const STAGE = '.install-', PART = /\.\d+-[0-9a-f]{8}\.part$/;   // an install's own folder; a small file's temp (putWhole)
const INSTALL_MS = 30 * 60 * 1000;   // the download's end, whatever the line (a stalled one is ended earlier by fetch's own five minutes)
const ARCHIVE_MAX = 512 * 1024 * 1024;   // no archive of these is larger (the bound of tailscale's own client): a host that never ends its answer fills no disk
const WHERE = 'a plugin\'s own file', say = (l) => console.warn(`[plugins] ${l}`);

const running = new Map();   // the plugin's folder → the install in flight
/** The install of `dir` in flight, or `fn` started as it. */
function oneInstall(dir, fn) {
  const was = running.get(dir);
  if (was) return was;
  const p = Promise.resolve().then(fn).finally(() => { running.delete(dir); });
  running.set(dir, p);
  return p;
}

/** What stands in `dir` under a name `ours` knows, and was last touched (`by`) longer ago than any install may last, goes. A young one is
 *  another instance's of this home, at work right now. */
async function takeOld(dir, ours, by, now) {
  let names = []; try { names = await fsp.readdir(dir); } catch { return; }   // no such folder: nothing was left
  for (const n of names.filter(ours)) {
    const p = path.join(dir, n);
    try { if ((await fsp.lstat(p))[by] < now - 2 * INSTALL_MS) await fsp.rm(p, { recursive: true, force: true }); } catch { }   // the next look takes it
  }
}
/** What an install that was cut short left in `dir`. */
const sweepStages = (dir, now = Date.now()) => takeOld(dir, (n) => n.startsWith(STAGE), 'mtimeMs', now);
/** What a stop left in a plugin's folder, looked for at each start of the hub (主开发 r15759: installed again, a program may never be fetched
 *  another time, so an install's own look never came): the stages; the archive and the folder an install BEFORE this road left beside bin/
 *  (`older` = that plugin's names for them); the temps of its small files (`putWhole`) in `parts`. An unpacked folder carries the ARCHIVE's
 *  time, so an older hub's running install would read as years old: those are asked by the time their own entry changed (ctime). */
async function sweepLeft(dir, { older = null, parts = '' } = {}, now = Date.now()) {
  await sweepStages(dir, now);
  if (older) await takeOld(dir, (n) => older.test(n), 'ctimeMs', now);
  if (parts) await takeOld(path.join(dir, parts), (n) => PART.test(n), 'mtimeMs', now);
}

// ── WHY AN INSTALL WAS REFUSED (主开发 r15540): a CODE, the program and, where it helps, a version. The page words the code in the person's
// language (src/lib/plugins-ui.js programRefusalWords); these English words are the answer's `error` and the journal's. `why` = the fact
// behind it, for the journal alone. EVERY ROAD THAT CANNOT CHECK REFUSES: there is no unchecked install.
const REFUSED = Object.freeze({
  program_unproven: (n) => `The download of ${n} is not the file its maker published, so it was not installed. Nothing on this machine changed.`,
  program_uncheckable: (n, v) => (v ? `The maker's list names ${n} ${v}, an older release than this version of VibeSpace accepts, so it was not installed. Nothing on this machine changed.` : `${n} could not be checked, so it was not installed. Nothing on this machine changed.`),
  program_new_scheme: (n) => `${n} is signed by its maker in a new way this version of VibeSpace does not know, so it could not be checked and was not installed.`,
  program_no_build: (n) => `${n} has no build for this kind of machine.`,
  program_no_sum: (n, v) => `${n} ${v} is this server's own choice (VIBESPACE_FRP_VERSION), and no sum of its archive is known, so it was not installed. Set the archive's SHA-256 in VIBESPACE_FRP_SHA256, or take VIBESPACE_FRP_VERSION away.`,
  program_bad_sum: (n, v) => `This server asks for ${n} ${v}, and VIBESPACE_FRP_SHA256 is not a SHA-256 (sixty-four letters and digits, 0-9 and a-f), so it was not installed. Set the archive's own there, or take VIBESPACE_FRP_VERSION away.`,
  program_bad_version: (n, v) => `VIBESPACE_FRP_VERSION is "${v}" on this server, which is not the name of a version, so ${n} was not installed. Set one like 0.70.0 there, or take VIBESPACE_FRP_VERSION away.`,
});
const refused = (code, name, { why = '', version = '' } = {}) => Object.assign(new Error(REFUSED[code](name, version)), { code, program: name, ...(version ? { version } : {}), ...(why ? { why } : {}) });
/** What a door answers beside the words — {code, program, version?} — or null: this error is no refusal of ours. */
const refusalOf = (e) => (e && Object.prototype.hasOwnProperty.call(REFUSED, String(e.code)) ? { code: e.code, program: e.program, ...(e.version ? { version: e.version } : {}) } : null);

/** A plugin's install, as its verb asks it: ONE at a time in its folder; its last refusal kept for the plugin's row, gone at the next try.
 *  `dir()` = the plugin's folder, `run()` = the install, `changed()` = the page is told: of a refusal taken off by a new try, and of every try
 *  that failed, whatever its reason (主开发 r15678 (5)). The journal names a refusal by its code and the fact behind it, once.
 *  `sweep()` = what a stop left behind goes (sweepLeft; `older`, `parts` = its names there), asked at the hub's start: it never rejects. */
function installer({ id, dir, run, changed, older, parts }) {
  let last = null;
  const tell = () => { try { changed(); } catch { } };   // whoever draws the row: the install's own answer stands
  const once = async () => {
    if (last) { last = null; tell(); }
    try { return await run(); } catch (e) {
      const no = refusalOf(e);
      if (no) {
        last = { ...no, at: Date.now() };
        console.warn(`[plugins] ${id}: not installed — ${e.code}${e.why ? ` (${e.why})` : ''}`);
      }
      tell();
      throw e;
    }
  };
  return { install: () => oneInstall(dir(), once), refusal: () => last, sweep: () => sweepLeft(dir(), { older, parts }) };
}

/** The hash and the length of the file `f`, read back from the disk: what is proven is what the unpacker reads. */
async function hashOf(f, algo) {
  const h = crypto.createHash(algo); let bytes = 0;
  for await (const c of fs.createReadStream(f)) { h.update(c); bytes += c.length; }
  return { hash: h.digest(), bytes };
}

/**
 * `body` (a fetch answer's stream) = the archive `archive`, a .tgz that holds ONE folder named `folder`; its `programs` land in <dir>/bin.
 * `proof` = { hash: the algorithm, holds({hash, bytes}) → true when these ARE the maker's bytes }: asked of the WHOLE archive on the disk,
 * BEFORE it is unpacked — so on the road of a refusal no program is ever written out. Anything but `true` is a refusal; no proof, no install.
 * The folder's name is asked too: it stands among the proven bytes, so another version's or another kind's archive under this name is
 * not what was asked for. `unpack(tgz, into)` is the caller's child (it throws its own words). → { folder }
 */
async function landPrograms({ name, dir, body, archive, folder, programs, unpack, proof }) {
  if (!proof || typeof proof.holds !== 'function' || !proof.hash) throw new TypeError('landPrograms: an archive lands only with its proof');
  if (!crypto.getHashes().includes(proof.hash)) throw refused('program_uncheckable', name, { why: `this runtime has no ${proof.hash}` });
  const bin = path.join(dir, 'bin');
  await fsp.mkdir(bin, { recursive: true, mode: 0o700 });
  await sweepStages(dir);
  const stage = await fsp.mkdtemp(path.join(dir, STAGE));
  try {
    const tgz = path.join(stage, archive); let n = 0;
    const from = Readable.fromWeb(body), bounded = async function* (src) { for await (const c of src) { n += c.length; if (n > ARCHIVE_MAX) throw refused('program_unproven', name, { why: `${folder}, more than ${ARCHIVE_MAX} bytes` }); yield c; } };
    await pipeline(from, bounded, fs.createWriteStream(tgz, { flags: 'wx', mode: 0o600 }));
    if (proof.holds(await hashOf(tgz, proof.hash)) !== true) throw refused('program_unproven', name, { why: `${folder}, ${n} bytes` });
    const out = path.join(stage, 'out'); await fsp.mkdir(out, { mode: 0o700 });
    await unpack(tgz, out);
    if ((await fsp.readdir(out)).join('\n') !== folder) throw refused('program_unproven', name, { why: `the maker's own archive, and not ${folder}` });
    const there = (p) => fsp.lstat(path.join(out, folder, p)).then((st) => st.isFile(), () => false);
    if ((await Promise.all(programs.map(there))).includes(false)) throw new Error('unexpected tarball layout');
    for (const p of programs) {
      const f = path.join(out, folder, p); await fsp.chmod(f, 0o755);
      const fh = await fsp.open(f, 'r'); try { await fh.sync(); } catch (e) { if (!syncUnsupportedLands(e, WHERE, say)) throw e; } finally { await fh.close(); }   // its bytes on the disk before it takes the name
    }
    for (const p of programs) await fsp.rename(path.join(out, folder, p), path.join(bin, p));
    // an install of an earlier version (before this road) unpacked beside bin/ and left these two when it failed
    for (const old of [archive, folder]) await fsp.rm(path.join(dir, old), { recursive: true, force: true }).catch(() => { });
    return { folder };
  } finally { await fsp.rm(stage, { recursive: true, force: true }).catch(() => { }); }
}

/** A plugin's own SMALL file, whole or not there (src/fd-close.js renameSyncedAsync: a temp beside it, synced, renamed). The temp's name ends
 *  in no `*.<ext>` its reader matches: frpc reads every proxies/*.toml whenever ANY port reloads it, and a file written in place is an empty one first. */
const putWhole = (file, text, { mode = 0o600 } = {}) => renameSyncedAsync(`${file}.${process.pid}-${crypto.randomBytes(4).toString('hex')}.part`, file, text, { mode, where: WHERE, say });

module.exports = { landPrograms, installer, sweepLeft, refused, refusalOf, putWhole, REFUSED, STAGE, INSTALL_MS };
