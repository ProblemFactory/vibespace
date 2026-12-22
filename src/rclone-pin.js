'use strict';
// THE MOUNT PROGRAM's PIN, in ONE place (主开发 r10320 / r10322, lane nl-mounts): the rclone version the hub installs for itself
// (src/mounts.js installRclone, its boot self-heal maybeUpgradePinnedRclone) and for a paired machine (src/machine-mounts.js
// _ensureRclone) — before r10320 two spellings of one fact — and the DIGEST of every file either may fetch, so a download is PROVEN
// before it is run. THE VERSION IS v1.76.1 SINCE 2026-12-22, THE OWNER's CHOICE (主开发 r15207; v1.69.3 before): behind a proxy that rewrites
// a signed header it serves temporary S3 keys, with its own switch, where v1.69.3 refuses them (measured: scripts/test-mount-s3-proxy-sign.mjs,
// B-b8a3), and the vendor asks for v1.76 or later on OneDrive before 2027-04-01 (docs/onedrive.md at the tag). Every fact of this tree that
// names the program was read again at the new tag; a comment that says «measured on v1.69.3» was measured there and read the same here.
// THE DIGESTS: the vendor's own published sums for the tag, https://downloads.rclone.org/v1.76.1/SHA256SUMS — a PGP-signed file; the
// product does not check that signature: the digest carried in this tree (read from that file, reviewed with it) is the proof. One row
// per zip the two installers may ask: linux amd64 / arm64 / arm-v7, osx amd64 / arm64 — any other file has no digest and is refused by
// name, never fetched and run unchecked.
// EVERY INSTALL unpacks BESIDE the old copy (a fresh folder in the same bin folder), checks the zip's SHA-256 against the digest here,
// ASKS IT ITS VERSION THERE (主开发 r15229 (2): a newer program may not run on an older system, and until then the working copy was already
// gone), and only then RENAMES the new program into place: a running daemon keeps its own image, a start never meets a missing or a
// half-written program, and a mismatch, or a program that does not answer, keeps the old copy and says why. PURE: no I/O here (the two
// installers do theirs).

const { SYNC_FILE } = require('./install-slot.js');   // the one data-only sync of a file the tree's machine scripts use (never the machine's)
const VERSION = 'v1.76.1';
const SUMS = Object.freeze({
  'rclone-v1.76.1-linux-amd64.zip': '76e009a1d5d9325eeec3f9e0f6140c48f7b06a8cc66cec4d8ce8f1024ffa6c31',
  'rclone-v1.76.1-linux-arm-v7.zip': 'e50314809549402de2f8aa6173fb48d31af0f0c3bb05abebdd8a4cdbc3c5c05d',
  'rclone-v1.76.1-linux-arm64.zip': '3eef4b7ed3f71f9d8c37ab63939caafb35f61441819bb91c53b4ce5c1181c698',
  'rclone-v1.76.1-osx-amd64.zip': 'e87e6578a46f1f4fc6c47f06cc998b738c6ef4499ead8409f1a85fef63386213',
  'rclone-v1.76.1-osx-arm64.zip': 'f8a11796fca19cf93e8f2ea9975c63ce976b48975af3f3ccf734441479eac292',
});
const SUMS_SOURCE = `https://downloads.rclone.org/${VERSION}/SHA256SUMS`;
// node's process.arch → the vendor's name (the hub's own copy); `uname -m` → the vendor's name (a paired machine's). 主开发 r10398 (2):
// A KIND WITH NO ROW MAPS TO NOTHING — refused by name before any fetch, the old copy untouched (it used to fall back to the amd64 zip:
// fetched, matched, renamed in, and then it could not run); the 32-bit ARM names (armv7l, armv8l) take the arm-v7 row the table carries
// (armv6l does not: the arm-v7 program does not run there)
const HUB_ARCH = Object.freeze({ x64: 'amd64', arm64: 'arm64', arm: 'arm-v7' });
const MACHINE_ARCH = Object.freeze({ x86_64: 'amd64', aarch64: 'arm64', arm64: 'arm64', armv7l: 'arm-v7', armv8l: 'arm-v7' });
const ownRow = (map, k) => (Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null);
const hubArch = (nodeArch) => ownRow(HUB_ARCH, String(nodeArch || ''));
const machineArch = (unameM) => ownRow(MACHINE_ARCH, String(unameM || '').trim());
const osOf = (darwin) => (darwin ? 'osx' : 'linux');
/** the zip's name, its URL and its digest (null: no digest carried — the install is refused by name) */
const zipName = (os, arch) => `rclone-${VERSION}-${os}-${arch}.zip`;
const zipEntry = (os, arch) => `rclone-${VERSION}-${os}-${arch}/rclone`;
const urlOf = (name) => `https://downloads.rclone.org/${VERSION}/${name}`;
const sumOf = (name) => (Object.prototype.hasOwnProperty.call(SUMS, name) ? SUMS[name] : null);
// a paired machine's install: THE SCRIPT's OWN EXIT NUMBERS, in a range no tool it runs uses (主开发 r10520 (2): 8, 9 and 10 were also
// curl's or unzip's own — a curl failure with 8 read as a final mismatch); the device road also reads the script's own sentence with them
const MISMATCH_EXIT = 117;   // the download did not match the digest (the old copy kept)
const NO_TOOL_EXIT = 118;   // r10398 (3): no tool to compute a SHA-256 (sha256sum, shasum, python3) — its own words, nothing fetched
const NEED_UNZIP_EXIT = 119;   // no unzip, busybox or python3 to unpack with
const NO_RUN_EXIT = 120;   // r15229 (2): the new program did not answer as the pin in its fresh folder (nothing moved)
// r10520 (3): the machine's fetch is BOUNDED under the sweep's age (STALE_STAGE_MIN below), so no live install's fresh folder is ever
// old enough to be swept; the unpack after it is short
const MACHINE_FETCH_MAX_S = 300;
// r10398 (4): a fresh folder older than this is a dead install's (a kill between its making and its removal): swept at the next install.
// No live install's folder is that old — the hub's fetch is bounded at 120 s, the unpack at 30 s, the new program's answer at STAGE_ASK_MS
// (long: a start of a program this size from a network folder was measured at 22 s)
const STAGE_ASK_MS = 60e3;
const STALE_STAGE_MIN = 10, STALE_STAGE_MS = STALE_STAGE_MIN * 60e3;
// how long the hub waits for a machine's whole script on either road (r15586's follow): its fetch, its two questions and the unpack between — under
// the sweep's age. A road that stopped waiting sooner would lose the script's own last word
const MACHINE_INSTALL_MAX_MS = MACHINE_FETCH_MAX_S * 1000 + 3 * STAGE_ASK_MS;

/** A PAIRED MACHINE's install as ONE shell script (sh): fetch into a fresh folder BESIDE the program (mktemp in the same bin folder),
 *  check the zip's digest (sha256sum, else shasum -a 256, else python3), unpack INTO THAT FOLDER (unzip, else busybox, else python3 —
 *  never into the program's own file), its DATA synced (src/install-slot.js sync_file: that file's, never the machine's), then ONE rename (mv -f within one folder); the fresh folder is removed on every way out. `want`
 *  is the digest (64 hex); a mismatch exits MISMATCH_EXIT with its words on stderr and nothing moved; so does a new program that does not
 *  answer as the pin in the fresh folder (NO_RUN_EXIT: it does not run, says another version, or, where the machine has `timeout`, does not
 *  answer within `askMs`). Each refusal but «need unzip» ends as the hub's own does (K): the old copy is kept, or, at a first install, it was not
 *  installed. A fetch or an unpacking that fails says its tool's own words.
 *  Prints OK when it answers in its place too. 主开发 r10398 (3)(4): a machine with no tool to compute the digest is refused by its OWN words and exit
 *  (NO_TOOL_EXIT) before anything is fetched; a dead install's fresh folders older than STALE_STAGE_MIN minutes are swept first. */
function machineInstallScript({ home, url, want, askMs = STAGE_ASK_MS }) {
  if (!/^[0-9a-f]{64}$/.test(String(want || ''))) throw new Error('machineInstallScript: no digest — refused');
  const bin = `${home}/.vibespace/bin`, dst = `${bin}/rclone`, askS = Math.max(1, Math.round(askMs / 1000));
  return `${SYNC_FILE}; set -e; K="it was not installed"; if [ -e "${dst}" ]; then K="the old copy is kept"; fi; `
    + `if ! command -v sha256sum >/dev/null 2>&1 && ! command -v shasum >/dev/null 2>&1 && ! command -v python3 >/dev/null 2>&1; then echo "no tool on this machine to check the download's SHA-256 (sha256sum, shasum or python3) — nothing fetched, $K" >&2; exit ${NO_TOOL_EXIT}; fi; `
    + `mkdir -p "${bin}"; find "${bin}" -maxdepth 1 -type d -name '.rclone-new-*' -mmin +${STALE_STAGE_MIN} -exec rm -rf {} + 2>/dev/null || true; `
    + `T=$(mktemp -d "${bin}/.rclone-new-XXXXXX"); trap 'rm -rf "$T"' EXIT; cd "$T"; `
    + `curl -fsSL --max-time ${MACHINE_FETCH_MAX_S} -o r.zip '${url}'; `
    + `H=$( (sha256sum r.zip 2>/dev/null || shasum -a 256 r.zip 2>/dev/null || python3 -c "import hashlib;print(hashlib.sha256(open('r.zip','rb').read()).hexdigest())") | cut -d' ' -f1); `
    + `if [ -z "$H" ]; then echo "the download's SHA-256 could not be computed on this machine — $K" >&2; exit ${NO_TOOL_EXIT}; fi; `
    + `if [ "$H" != '${want}' ]; then echo "the download did not match the vendor's published digest (got $H) — $K" >&2; exit ${MISMATCH_EXIT}; fi; `
    + `mkdir -p x; `
    + `if command -v unzip >/dev/null 2>&1; then unzip -oj r.zip 'rclone-*/rclone' -d x >/dev/null; `
    + `elif command -v busybox >/dev/null 2>&1 && busybox unzip -h >/dev/null 2>&1; then busybox unzip -o r.zip -d u >/dev/null && cp u/rclone-*/rclone x/rclone; `
    + `elif command -v python3 >/dev/null 2>&1; then python3 -c "import zipfile,glob,shutil; zipfile.ZipFile('r.zip').extractall('u'); shutil.copy(glob.glob('u/rclone-*/rclone')[0],'x/rclone')"; `
    + `else echo 'need unzip (or busybox/python3) on this machine — e.g. apt install unzip' >&2; exit ${NEED_UNZIP_EXIT}; fi; `
    + `chmod 755 x/rclone; sync_file x/rclone; `
    // the bound of the question, where the machine has a tool for one: `timeout`, asked whether it takes this form (an old busybox has another). Its
    // time-out is 124; uutils coreutils 0.0.17 to 0.2.2 say 125 of a program that ended in the five seconds after the first signal (0.10.0 and GNU say
    // 124 there; 主开发 r15599). A BusyBox time-out can show as 143: «was ended before it answered», true and less exact
    + `B=; for W in "timeout -k 5" timeout; do if $W 5 true >/dev/null 2>&1; then B="$W ${askS}"; break; fi; done; `
    + `R=0; $B x/rclone version >said 2>/dev/null || R=$?; P=; V=; read -r P V W <said || true; N=; case "$R" in 0) [ "$P $V" = "rclone ${VERSION}" ] || N="does not say it is ${VERSION}";; 124|125) N="does not run on this machine"; [ -z "$B" ] || N="did not answer within ${askS} seconds";; 137|143) N="was ended before it answered";; *) N="does not run on this machine";; esac; if [ -n "$N" ]; then echo "the new program $N — $K" >&2; exit ${NO_RUN_EXIT}; fi; `
    + `mv -f x/rclone "${dst}"; $B "${dst}" version >/dev/null 2>&1 && echo OK || { echo "the new program is in its place and did not answer there" >&2; exit 1; }`;
}

/** The script's OWN last word on a machine (its exit number AND its own sentence: a tool's exit that shares a number is not) → that sentence,
 *  plain, or null. It is final: the machine is not asked again by another road (a program that did not answer in its time included: a second fetch would wait as long). */
const MACHINE_VERDICTS = Object.freeze([[MISMATCH_EXIT, /the download did not match the vendor's published digest[^\n]*/],
  [NO_TOOL_EXIT, /no tool on this machine to check the download's SHA-256[^\n]*|the download's SHA-256 could not be computed[^\n]*/],
  [NEED_UNZIP_EXIT, /need unzip \(or busybox\/python3\) on this machine[^\n]*/],   // r15599: a second fetch over ssh would end the same
  [NO_RUN_EXIT, /the new program (?:does not run on this machine|did not answer within|was ended before it answered|does not say it is)[^\n]*/]]);
function machineVerdict(code, said) {
  const row = MACHINE_VERDICTS.find(([n]) => n === code), m = row && row[1].exec(String(said || ''));
  return m ? m[0].trim().slice(0, 200) : null;
}

module.exports = { VERSION, SUMS, SUMS_SOURCE, HUB_ARCH, MACHINE_ARCH, hubArch, machineArch, osOf, zipName, zipEntry, urlOf, sumOf, MISMATCH_EXIT, NO_TOOL_EXIT, NEED_UNZIP_EXIT, NO_RUN_EXIT, MACHINE_FETCH_MAX_S, MACHINE_INSTALL_MAX_MS, STAGE_ASK_MS, STALE_STAGE_MIN, STALE_STAGE_MS, machineInstallScript, machineVerdict };
