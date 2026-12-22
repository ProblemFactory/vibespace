'use strict';
/**
 * THE IMAGE STAMP — SHARED (a fact about a machine; row B-079b U2, 主开发 r6762 law 2). A VibeSpace image carries its own
 * stamp, /usr/share/vibespace/image.json — {"version", "built", "codename"}, written by the image's build from
 * VIBESPACE_IMAGE_VERSION (deploy/docker/Dockerfile: ARG default «dev»). This module is THE ONE reader of its CONTENT: the pod
 * update engine (src/server/pod-update-engine.js) reads it ONCE at its start, off the loop. Its twin, src/claude-oat-probe.js
 * machineKind, asks only whether the file EXISTS (its own rule: the content is never read; it only picks the words of a
 * refusal) and stays as it is — test-pod-update-engine holds its path literal equal to IMAGE_STAMP_PATH.
 *
 * The answer is never a guess: {version} only for a version of the image's shape (src/pod-update-model.js stampOf, never
 * «dev»); anything else is {unknown: why} — absent, unreadable (with its code), oversized, not JSON, «dev», another shape.
 *
 * And ONE question about a file of this machine (row B-e243): DOES IT GO WITH THE IMAGE — `inImageLayer`: a rebuild of the
 * container brings the image's own copy of it back. It asks whether the stamp EXISTS (never its content) and which
 * filesystem three FOLDERS stand on.
 */
const os = require('os');
const path = require('path');
const POD = require('./pod-update-model.js');

const IMAGE_STAMP_PATH = '/usr/share/vibespace/image.json';
const STAMP_MAX = 4096;   // bytes: the stamp is one short line

/** the stamp file's text → {version} | {unknown: 'not-json' | 'dev' | 'bad-shape'} (PURE) */
function stampOfText(text) {
  let o; try { o = JSON.parse(String(text)); } catch { return { unknown: 'not-json' }; }
  const v = o && typeof o === 'object' && !Array.isArray(o) ? o.version : undefined;
  if (typeof v === 'string' && /^dev$/i.test(v)) return { unknown: 'dev' };
  const version = POD.stampOf(v);
  return version ? { version } : { unknown: 'bad-shape' };
}

/** ONE read of the stamp, off the loop: open, at most STAMP_MAX + 1 bytes, close. Never throws; never a synchronous call. */
async function readImageStamp({ file = IMAGE_STAMP_PATH, fsp = require('fs').promises } = {}) {
  let fh = null, answer = null, closeFailed = null;
  try {
    fh = await fsp.open(file, 'r');
    const buf = Buffer.alloc(STAMP_MAX + 1);
    let n = 0;
    while (n < buf.length) { const { bytesRead } = await fh.read(buf, n, buf.length - n, n); if (!bytesRead) break; n += bytesRead; }
    answer = n > STAMP_MAX ? { unknown: 'oversized' } : stampOfText(buf.subarray(0, n).toString('utf8'));
  } catch (e) {
    const code = e && e.code ? String(e.code).slice(0, 40) : 'unreadable';
    answer = code === 'ENOENT' ? { unknown: 'absent' } : { unknown: 'unreadable', code };
  }
  // ONE close, its failure SAID (test-fd-close-census: no close under an empty catch): a stamp whose file would not close is
  // not trusted — UNKNOWN, never a guess
  if (fh) { try { await fh.close(); } catch (e) { closeFailed = e && e.code ? String(e.code).slice(0, 40) : 'close'; } }
  return closeFailed ? { unknown: 'unreadable', code: `close ${closeFailed}` } : answer;
}

/** DOES A FILE GO WITH THE IMAGE (PURE) — true only when all of it is KNOWN: the stamp is there, the file's folder is on the
 *  container's own root filesystem, and the home is on ANOTHER one (a rebuild keeps it: the place to put a copy). A container
 *  with no volume for its home loses both, a file on a volume of its own loses nothing, a number that was not read proves
 *  nothing: false, and nothing is said to the person. */
const layerVerdict = ({ stamp, rootDev, fileDev, homeDev } = {}) => stamp === true && [rootDev, fileDev, homeDev].every((d) => Number.isInteger(d)) && fileDev === rootDev && homeDev !== rootDev;

/** the same of this machine, off the loop. The stamp FIRST: where there is none (every machine that is not an image) nothing
 *  else is looked at. The file is judged by its FOLDER: on an overlay a folder answers with the overlay's own device, a file
 *  may answer with a lower layer's (https://docs.kernel.org/filesystems/overlayfs.html, «Inode properties»). Never throws. */
async function inImageLayer(file, { home = os.homedir(), stamp = IMAGE_STAMP_PATH, fsp = require('fs').promises } = {}) {
  if (typeof file !== 'string' || !file.startsWith('/')) return false;
  try {
    await fsp.stat(stamp);
    const [root, folder, own] = await Promise.all(['/', path.dirname(file), home].map((d) => fsp.stat(d)));
    return layerVerdict({ stamp: true, rootDev: root.dev, fileDev: folder.dev, homeDev: own.dev });
  } catch { return false; }
}

module.exports = { IMAGE_STAMP_PATH, STAMP_MAX, stampOfText, readImageStamp, layerVerdict, inImageLayer };
