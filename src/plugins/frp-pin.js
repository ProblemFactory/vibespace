'use strict';
// THE RELAY CLIENT's PIN, in ONE place (主开发 r15540 (1), lane bl-accounts — the form of src/rclone-pin.js): the frp version this hub
// installs, and the maker's own SHA-256 of each archive it may fetch, so a download is PROVEN before a byte of it is unpacked.
// THE SUMS: the maker's file for the tag (SUMS_SOURCE below), read and compared with both archives themselves on 2026-12-22. The product
// never asks for that file: it stands on the same host as the archive, so it would prove nothing about that host. The sum carried in this
// tree, reviewed with it, is the proof. A new version = a new VERSION and its rows, together.
// A KIND OF MACHINE WITH NO ROW is refused by name before any fetch (a Mac hub used to fetch the linux archive and could not start it).
// AN OPERATOR's OWN VERSION (VIBESPACE_FRP_VERSION) is refused by name unless the SHA-256 of ITS archive for this machine stands beside it
// in VIBESPACE_FRP_SHA256; what stands there and is no such sum, or a version that is no name of one, is said as that (主开发 r15678 (4)).
// PURE: no I/O, no environment read here (src/plugins/frp.js hands both).

const VERSION = '0.70.0';
const SUMS = Object.freeze({
  'frp_0.70.0_linux_amd64.tar.gz': '281cb31e6b915113179c6ebb65b5977a5d9d7fb96f9a70867be83dee3b657721',
  'frp_0.70.0_linux_arm64.tar.gz': '9dd282fd8d1b90a8ee760702ac5b876748b519c6bdfac7c68418f62a05d805c6',
});
const SUMS_SOURCE = `https://github.com/fatedier/frp/releases/download/v${VERSION}/frp_sha256_checksums.txt`;
// node's process.arch → the maker's name, on linux only
const ARCH = Object.freeze({ x64: 'amd64', arm64: 'arm64' });
const own = (map, k) => (Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null);

/** What THIS machine installs: {version, folder, file, sum} — or {refuse, version?, why}: 'program_no_build' (no row for its kind),
 *  'program_no_sum' (an operator's version, nothing beside it), 'program_bad_sum' (what stands beside it is no SHA-256), 'program_bad_version'
 *  (no name of a version). `version` / `sum` = the operator's two settings; `why` = the fact for the journal, never the sum's own text.
 *  A version this table carries is judged by the TABLE's sum, whatever the second setting says. */
function wanted({ platform, arch, version = '', sum = '' } = {}) {
  const kind = platform === 'linux' ? own(ARCH, arch) : null;
  if (!kind) return { refuse: 'program_no_build', why: `${platform} ${arch}` };
  const v = String(version || '').trim() || VERSION, given = String(sum || '').trim().toLowerCase();
  if (!/^[0-9A-Za-z][0-9A-Za-z.+-]*$/.test(v)) return { refuse: 'program_bad_version', version: v.slice(0, 40), why: 'VIBESPACE_FRP_VERSION is no name of a version' };   // a version is a name: it goes into a path and an address
  const folder = `frp_${v}_linux_${kind}`, file = `${folder}.tar.gz`;
  const known = own(SUMS, file);
  if (!known && !given) return { refuse: 'program_no_sum', version: v, why: `${v}, and VIBESPACE_FRP_SHA256 is not set` };
  if (!known && !/^[0-9a-f]{64}$/.test(given)) return { refuse: 'program_bad_sum', version: v, why: `${v}, and VIBESPACE_FRP_SHA256 is not sixty-four hex letters (${given.length} characters)` };
  return { version: v, folder, file, sum: known || given };
}

module.exports = { VERSION, SUMS, SUMS_SOURCE, wanted };
