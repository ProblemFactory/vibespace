'use strict';
// A BUILT-IN PLUGIN'S DOWNLOADED PROGRAMS LAND (B-574d, lane bl-accounts): the ONE road from a vendor's .tgz to <plugin>/bin/<program>,
// shared by frp (frpc) and tailscale (tailscale, tailscaled). Every byte moves off the hub's loop:
//   · the archive is STREAMED into a folder of this install's own (`.install-…` inside the plugin's folder), never held whole in memory;
//   · it is unpacked there by the caller's own bounded child (`unpack`);
//   · every program is there and executable BEFORE the first one is put in place — an archive that lacks one replaces nothing;
//   · each is put in place by ONE rename: a program that runs keeps its own bytes (a copy over it is refused by Linux, ETXTBSY), and
//     nobody can start half a program;
//   · the folder goes on every way out. One that a stop left behind goes at a later install, once it is older than any install may last
//     (another instance of this home can be installing right now: a young one is never taken).
// ONE INSTALL A PLUGIN'S FOLDER AT A TIME (`oneInstall`): the hub's own start and a person's press can ask together — the second gets the
// first one's answer. An install therefore has an end (`INSTALL_MS`): a press never joins one that hangs.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const { renameSyncedAsync, syncUnsupportedLands } = require('../fd-close.js');
const fsp = fs.promises;

const STAGE = '.install-';
const INSTALL_MS = 30 * 60 * 1000;   // the download's end, whatever the line (a stalled one is ended earlier by fetch's own five minutes)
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

/** What an install that was cut short left in `dir`. */
async function sweepStages(dir, now = Date.now()) {
  let names = []; try { names = await fsp.readdir(dir); } catch { return; }
  for (const n of names.filter((x) => x.startsWith(STAGE))) {
    const p = path.join(dir, n);
    try { if ((await fsp.stat(p)).mtimeMs < now - 2 * INSTALL_MS) await fsp.rm(p, { recursive: true, force: true }); } catch { }   // the next install looks again
  }
}

/**
 * `body` (a fetch answer's stream) = a .tgz that holds ONE folder named `<prefix>…`; its `programs` land in <dir>/bin.
 * `unpack(tgz, into)` is the caller's child (it throws its own words). → { folder } — the folder's name in the archive.
 */
async function landPrograms({ dir, body, archive, prefix, programs, unpack }) {
  const bin = path.join(dir, 'bin');
  await fsp.mkdir(bin, { recursive: true, mode: 0o700 });
  await sweepStages(dir);
  const stage = await fsp.mkdtemp(path.join(dir, STAGE));
  try {
    const tgz = path.join(stage, archive), from = Readable.fromWeb(body);
    await pipeline(from, fs.createWriteStream(tgz, { flags: 'wx', mode: 0o600 }));
    await unpack(tgz, stage);
    const folder = (await fsp.readdir(stage, { withFileTypes: true })).filter((d) => d.isDirectory() && d.name.startsWith(prefix)).map((d) => d.name)[0];
    const there = (p) => fsp.lstat(path.join(stage, folder, p)).then((st) => st.isFile(), () => false);
    if (!folder || (await Promise.all(programs.map(there))).includes(false)) throw new Error('unexpected tarball layout');
    for (const p of programs) {
      const f = path.join(stage, folder, p); await fsp.chmod(f, 0o755);
      const fh = await fsp.open(f, 'r'); try { await fh.sync(); } catch (e) { if (!syncUnsupportedLands(e, WHERE, say)) throw e; } finally { await fh.close(); }   // its bytes on the disk before it takes the name
    }
    for (const p of programs) await fsp.rename(path.join(stage, folder, p), path.join(bin, p));
    // an install of an earlier version (before this road) unpacked beside bin/ and left these two when it failed
    for (const old of [archive, folder]) await fsp.rm(path.join(dir, old), { recursive: true, force: true }).catch(() => { });
    return { folder };
  } finally { await fsp.rm(stage, { recursive: true, force: true }).catch(() => { }); }
}

/** A plugin's own SMALL file, whole or not there (src/fd-close.js renameSyncedAsync: a temp beside it, synced, renamed). The temp's name ends
 *  in no `*.<ext>` its reader matches: frpc reads every proxies/*.toml whenever ANY port reloads it, and a file written in place is an empty one first. */
const putWhole = (file, text, { mode = 0o600 } = {}) => renameSyncedAsync(`${file}.${process.pid}-${crypto.randomBytes(4).toString('hex')}.part`, file, text, { mode, where: WHERE, say });

module.exports = { landPrograms, oneInstall, putWhole, STAGE, INSTALL_MS };
