'use strict';
// THE MAKER's SIGNATURE ON A TAILSCALE ARCHIVE (主开发 r15540 (2), lane bl-accounts): the maker's own client updates itself by it, and
// this hub installs by it. A host that serves a bad archive cannot sign it; a sum fetched from that host would say nothing.
// PURE: no I/O. EVERY HASH AND EVERY VERIFY IS NODE's OWN CRYPTO; only the scheme's framing (what is joined to what) is ours.
// THE SCHEME (its first form, «v1»), read in the maker's public source at the tag v1.106.6, clientupdate/distsign/distsign.go:
//   · ROOT keys sign SIGNING keys, signing keys sign files; all Ed25519 (:14-20). The roots are carried in the client, never fetched (:28-33).
//   · distsign.pub = a bundle of PEM blocks «SIGNING PUBLIC KEY», 32 bytes each (:70, :426-465); distsign.pub.sig = 64 bytes over the
//     bundle AS IT STANDS, by one of the roots — verified BEFORE it is parsed (:298-318).
//   · <file>.sig = 64 bytes over BLAKE2s-256 of the file followed by the file's length, 8 bytes little-endian (:148-171, :231-243), by any of
//     the signing keys.
// WHAT IT DOES NOT SAY: the file's NAME is not signed. So the installer also asks that the archive's one folder is the name it asked for
// (that name IS among the signed bytes): another kind's or another version's archive under this name is refused. An index that names an
// OLDER release, truly the maker's, still passes: named in the kb.
// THE ROOTS (roots/ at the same tag, embedded by roots.go:16-17, read by :27-52) were compared on 2026-12-22 with a second place the maker publishes them:
// both blocks stand in the programs of the signed 1.106.6 archive itself. The day the maker moves to its second form (ML-DSA-87, SHA-512,
// distsign.v2.pub, <file>.sig2), an install is refused by name: kb-file-structure «src/plugins/tailscale-sign.js» says what to do then.
const crypto = require('crypto');

const ROOTS = Object.freeze({
  'crawshaw-root.pem': 'Psrabv2YNiEDhPlnLVSMtB5EKACm7zxvKxfvYD4i7X8=',
  'distsign-prod-root-1-pub.pem': 'ZjjKhUHBtLNRSO1dhOTjrXJGJ8lDe1594WM2XDuheVQ=',
});
const HASH = 'blake2s256', HASH_BYTES = 32, SIG_BYTES = 64, BUNDLE_MAX = 1 << 20;   // the bundle's bound = the maker's (:73)

const keyOf = (b64) => crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(b64, 'base64').toString('base64url') }, format: 'jwk' });
/** One of `keys` made `sig` over `msg` — true, or false; whatever cannot be asked is false. */
function signedBy(keys, msg, sig) {
  if (!Buffer.isBuffer(msg) || !Buffer.isBuffer(sig) || sig.length !== SIG_BYTES) return false;
  try { return keys.some((k) => crypto.verify(null, msg, k, sig) === true); } catch { return false; }
}

const BLOCK = /^-----BEGIN SIGNING PUBLIC KEY-----\n([A-Za-z0-9+/]{43}=)\n-----END SIGNING PUBLIC KEY-----\n+/;
/** The bundle's keys — null when ANY of it is not such a block (never the ones that parsed). */
function keysIn(bundle) {
  const out = [];
  for (let rest = bundle.toString('latin1'); rest;) { const m = BLOCK.exec(rest); if (!m) return null; out.push(m[1]); rest = rest.slice(m[0].length); }
  return out.length ? out : null;
}

/** The maker's signing keys of today: {keys} — or {why}: 'roots' (no root of ours signed this bundle), 'bundle' (signed, and not one we can read). */
function signingKeys(bundle, sig) {
  if (!Buffer.isBuffer(bundle) || !bundle.length || bundle.length > BUNDLE_MAX) return { why: 'bundle' };
  if (!signedBy(Object.values(ROOTS).map(keyOf), bundle, sig)) return { why: 'roots' };
  try { const b64 = keysIn(bundle); return b64 ? { keys: b64.map(keyOf) } : { why: 'bundle' }; } catch { return { why: 'bundle' }; }
}

/** Is a file of `bytes` bytes whose BLAKE2s-256 is `hash` the maker's own, by `sig` and one of `keys`? — true only when it is. */
function isMakers({ hash, bytes, sig, keys } = {}) {
  if (!Buffer.isBuffer(hash) || hash.length !== HASH_BYTES || !Number.isSafeInteger(bytes) || bytes <= 0 || !Array.isArray(keys) || !keys.length) return false;
  const len = Buffer.alloc(8); len.writeBigUInt64LE(BigInt(bytes));
  return signedBy(keys, Buffer.concat([hash, len]), sig);
}

// node's process.arch → the maker's name, on linux only (its index lists no program archive for another system)
const ARCH = Object.freeze({ x64: 'amd64', arm64: 'arm64' });
const kindOf = (platform, arch) => (platform === 'linux' && Object.prototype.hasOwnProperty.call(ARCH, arch) ? ARCH[arch] : null);
/** The archive the maker's index names for `kind`: {file, folder, version} — null when it names none, or no name of that form. */
function archiveOf(index, kind) {
  const file = index && index.Tarballs && typeof index.Tarballs === 'object' ? index.Tarballs[kind] : null;
  const m = typeof file === 'string' ? /^(tailscale_([0-9]+\.[0-9]+\.[0-9]+)_([a-z0-9]+))\.tgz$/.exec(file) : null;
  return m && m[3] === kind ? { file, folder: m[1], version: m[2] } : null;
}

module.exports = { ROOTS, HASH, SIG_BYTES, BUNDLE_MAX, signingKeys, isMakers, kindOf, archiveOf };
