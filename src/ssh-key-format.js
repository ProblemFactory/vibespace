/**
 * Private-key FORMAT classifier — shared by the server (import path) and the
 * browser (Add-machine dialog affordances) — and, at the end, the known_hosts
 * lines of a PINNED host key (parseKnownHosts, lane lg-remote-hardening). Pure, dependency-free, CJS like
 * src/task-color-seq.js (esbuild pulls it into the bundle).
 *
 * WHY a real decoder and not a regex: a modern `openssh-key-v1` key's PEM
 * armor is BYTE-IDENTICAL whether or not it has a passphrase — the word
 * ENCRYPTED appears NOWHERE (only the classic PEM `Proc-Type: 4,ENCRYPTED`
 * and PKCS#8's `BEGIN ENCRYPTED PRIVATE KEY` announce themselves in the
 * header). The pre-2.246.0 check grepped the first 3 lines for /ENCRYPTED/,
 * so it missed effectively every encrypted key ssh-keygen has produced since
 * OpenSSH 7.8 — those keys imported "successfully" and then failed at connect
 * time with a bare `Permission denied (publickey)` that never mentions a
 * passphrase at ANY -v level. The encryption state lives in the DECODED body:
 *   "openssh-key-v1\0" | string ciphername | string kdfname | …
 * ciphername === kdfname === "none"  ⇔  unencrypted.
 *
 * Every function is TOTAL: hostile/truncated input returns a verdict, never
 * throws (this runs on every keystroke in a textarea).
 */

const OPENSSH_MAGIC = 'openssh-key-v1\0';

/**
 * Decode only the FIRST 256 base64 chars (192 bytes) — far more than the magic
 * + two short strings we read, and it bounds the work on a multi-MB paste.
 * Returns null instead of throwing on garbage.
 */
function b64Head(b64) {
  let clean = String(b64).replace(/[^A-Za-z0-9+/]/g, '').slice(0, 256);
  if (clean.length % 4 === 1) clean = clean.slice(0, -1); // a lone trailing char is undecodable
  while (clean.length % 4) clean += '=';
  if (!clean) return null;
  try {
    if (typeof atob === 'function') {
      const bin = atob(clean);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i) & 0xff;
      return out;
    }
    return new Uint8Array(Buffer.from(clean, 'base64'));
  } catch { return null; }
}

/** {ciphername, kdfname, encrypted} for an openssh-key-v1 body, or null if it
 *  isn't one / is truncated beyond use. */
function opensshV1Info(text) {
  const m = /-----BEGIN OPENSSH PRIVATE KEY-----([\s\S]*?)(?:-----END|$)/.exec(String(text || ''));
  const buf = b64Head(m ? m[1] : text);
  if (!buf || buf.length < OPENSSH_MAGIC.length + 8) return null;
  for (let i = 0; i < OPENSSH_MAGIC.length; i++) {
    if (buf[i] !== OPENSSH_MAGIC.charCodeAt(i)) return null;
  }
  let off = OPENSSH_MAGIC.length;
  const rd = () => {
    if (off + 4 > buf.length) return null;
    const n = ((buf[off] << 24) >>> 0) + (buf[off + 1] << 16) + (buf[off + 2] << 8) + buf[off + 3];
    off += 4;
    // BOUND the length word — never trust a pasted blob's own framing.
    // Real ciphername/kdfname are ≤ ~24 chars.
    if (n > 64 || n > buf.length - off) return null;
    let s = '';
    for (let i = 0; i < n; i++) s += String.fromCharCode(buf[off + i]);
    off += n;
    return s;
  };
  const ciphername = rd();
  const kdfname = rd();
  if (ciphername === null || kdfname === null) return null;
  return { ciphername, kdfname, encrypted: !(ciphername === 'none' && kdfname === 'none') };
}

/**
 * classifyPrivateKey(text) → { format, encrypted, cipher?, usable, malformed? }
 *   format : empty | openssh-v1 | pkcs8 | pem | ppk | ssh2 | unknown
 *   usable : can ssh(1) use this at all (after unlocking)? ppk/ssh2 → false
 * Never throws.
 */
function classifyPrivateKey(text) {
  const s = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!s) return { format: 'empty', encrypted: false, usable: false };

  // PuTTY .ppk — OpenSSH cannot read it at all; the header names the cipher.
  if (/^PuTTY-User-Key-File-\d+\s*:/m.test(s)) {
    const enc = /^Encryption\s*:\s*(\S+)/m.exec(s);
    return { format: 'ppk', encrypted: !!(enc && enc[1] !== 'none'), cipher: enc ? enc[1] : undefined, usable: false };
  }
  // ssh.com / RFC4716 private key. NOTE the real armor is FOUR dashes with
  // spaces (`---- BEGIN SSH2 ENCRYPTED PRIVATE KEY ----`), not the five-dash
  // PEM form — accept both so it never falls through to the generic
  // "doesn't look like a key" message.
  if (/-{4,5} ?BEGIN SSH2 (ENCRYPTED )?PRIVATE KEY ?-{4,5}/.test(s)) {
    return { format: 'ssh2', encrypted: /SSH2 ENCRYPTED/.test(s), usable: false };
  }
  if (/-----BEGIN OPENSSH PRIVATE KEY-----/.test(s)) {
    const i = opensshV1Info(s);
    if (!i) return { format: 'openssh-v1', encrypted: false, usable: false, malformed: true };
    return { format: 'openssh-v1', encrypted: i.encrypted, cipher: i.encrypted ? i.ciphername : undefined, usable: true };
  }
  // PKCS#8 MUST be checked before the generic PEM branch (its header also
  // matches /BEGIN [A-Z0-9 ]*PRIVATE KEY/).
  if (/-----BEGIN ENCRYPTED PRIVATE KEY-----/.test(s)) return { format: 'pkcs8', encrypted: true, usable: true };
  if (/-----BEGIN PRIVATE KEY-----/.test(s)) return { format: 'pkcs8', encrypted: false, usable: true };
  // Classic PEM (RSA/DSA/EC) — encryption is announced in the header block.
  if (/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/.test(s)) {
    const header = s.split(/\n\s*\n/)[0] || '';
    const dek = /^DEK-Info:\s*([^,\s]+)/m.exec(header);
    return {
      format: 'pem',
      encrypted: /^Proc-Type:\s*4,ENCRYPTED/m.test(header),
      cipher: dek ? dek[1] : undefined,
      usable: true,
    };
  }
  return { format: 'unknown', encrypted: false, usable: false };
}

// ── KNOWN HOSTS (lane lg-remote-hardening, B-7f0b — design q-042 D6): the lines a PINNED ssh host key is written in ──
// A pin is the owner's statement «these are that host's public keys»; ssh then refuses any other (StrictHostKeyChecking=yes
// over a known_hosts file of ours) instead of trusting the first key it meets (accept-new = a MITM window at the first
// connection). Read here, PURE, for the form (a paste judged as it is typed) and for the server (the file it writes).
const HOST_KEY_TYPES = Object.freeze(['ssh-ed25519', 'ecdsa-sha2-nistp256', 'ecdsa-sha2-nistp384', 'ecdsa-sha2-nistp521', 'ssh-rsa', 'sk-ssh-ed25519@openssh.com', 'sk-ecdsa-sha2-nistp256@openssh.com', 'ssh-mldsa44-ed25519']);   // the last: OpenSSH 10.6's hybrid key, the fourth line a git host publishes since 2026
const KNOWN_HOSTS_MAX = Object.freeze({ keys: 64, bytes: 32 * 1024 });

/** The key type a public-key blob names in its own first string (ssh wire form: uint32 length + the name) | null. */
function blobType(b64) {
  const b = b64Head(b64);
  if (!b || b.length < 5) return null;
  const n = ((b[0] << 24) >>> 0) + (b[1] << 16) + (b[2] << 8) + b[3];
  if (n < 1 || n > 64 || n > b.length - 4) return null;
  let s = '';
  for (let i = 0; i < n; i++) s += String.fromCharCode(b[4 + i]);
  return s;
}

/** The name ssh looks a host up by in known_hosts: `host` on port 22, `[host]:port` on another (a git host's `host:port`). */
function knownHostName(host) {
  const m = /^(.*?)(?::(\d{1,5}))?$/.exec(String(host == null ? '' : host).trim().toLowerCase());
  return m[2] && m[2] !== '22' ? `[${m[1]}]:${m[2]}` : m[1];
}

/** THE ONE JUDGE OF A PINNED KEY (主开发's verdict of 2026-11-18: unit 1's paste and a machine's record share it — no second
 *  copy of the test): a known type, a base64 key, and a key whose own wire bytes name that type. → null when it is one, else
 *  why not (the words a paste's refusal says). */
function hostKeyWhy(type, key) {
  if (!HOST_KEY_TYPES.includes(type)) return `no ssh key type (${HOST_KEY_TYPES.slice(0, 3).join(', ')} …) — one key per line, as ssh-keyscan prints it`;
  return keyWhy(type, key);
}
/** its half that asks no table: a base64 key whose own wire bytes name `type` → null, else why not */
function keyWhy(type, key) {
  if (typeof key !== 'string' || !/^[A-Za-z0-9+/]{16,}={0,3}$/.test(key)) return 'the key is not base64';
  if (blobType(key) !== type) return `the key's own bytes are not a ${type} key — a cut or mixed-up paste`;
  return null;
}
const isHostKey = (type, key) => hostKeyWhy(type, key) === null;
/** A KEY OF A TYPE THIS VIBESPACE DOES NOT KNOW (a later one, or one OpenSSH dropped: ssh-dss): a type word in ssh's own form (printable,
 *  no space or comma, at most 64) and a key that is one of that type by the same half — a published key, not a mixed-up paste. */
const TYPE_WORD_RE = /^[A-Za-z0-9][A-Za-z0-9@._+-]{0,63}$/;
const isUnknownKey = (type, key) => TYPE_WORD_RE.test(String(type)) && !HOST_KEY_TYPES.includes(type) && keyWhy(type, key) === null;
/** a line's names word (`a,[b]:2222,|1|salt|hash`) → its plain names and its hashed ones */
function hostsOf(word) {
  const names = [], hashed = [];
  for (const n of word.split(',')) {
    const h = /^\|1\|([A-Za-z0-9+/=]+)\|([A-Za-z0-9+/=]+)$/.exec(n);
    if (h) hashed.push({ salt: h[1], hash: h[2] }); else if (n) names.push(n.toLowerCase());
  }
  return { names, hashed };
}

/**
 * parseKnownHosts(text, {leaveOutUnknown}) → {ok: true, keys: [{names, hashed, type, key}], left: [{line, names, hashed, type}]} |
 *   {ok: false, line, why}. Never throws.
 *   A line is `[names] type base64 [comment]` — what ssh-keyscan prints and what a git host publishes. `names` = a comma
 *   list (plain names, `[host]:port`, hashed `|1|salt|hash`); a line of `type base64` alone names no host (names: null).
 *   Blank lines and `#` comments are skipped. REFUSED, with the line: a marker line (@cert-authority / @revoked is no pin),
 *   no known key type, a key that is not base64, a key whose own bytes name another type (a cut or mixed-up paste).
 *   `leaveOutUnknown` (B-7f0b, the clone road ALONE — plugin-install.js pinnedHostsText): a line whose key is of a type not known here
 *   and names that type itself (isUnknownKey) is LEFT OUT and answered in `left`, by line and type, instead of refusing every other
 *   line. It passes every other check first. Without it such a line is refused, as ever: the form tells the person who pasted it, by
 *   its line. Leaving a line out only NARROWS a pin; who asks for it says what was left out, and refuses when no key is left.
 *   A SECOND KEY ON ONE LINE (a lost line break) is never read as a comment in silence: of a known type, refused on every road; of an
 *   unknown type, refused without the option and, with it, answered in `left` like a line of its own, for the host the word before its
 *   type names AND for the line's own (that word may be the first key's comment: read alone, nobody would hear of the key).
 */
function parseKnownHosts(text, { leaveOutUnknown = false } = {}) {
  const s = String(text == null ? '' : text).replace(/\r\n/g, '\n');
  if (s.length > KNOWN_HOSTS_MAX.bytes) return { ok: false, line: 0, why: `at most ${KNOWN_HOSTS_MAX.bytes / 1024} KiB` };
  const keys = [], left = [];
  const lines = s.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.startsWith('#')) continue;
    const no = (why) => ({ ok: false, line: i + 1, why });
    if (t.startsWith('@')) return no('a marker line (@cert-authority, @revoked) is not a pinned key');
    const f = t.split(/\s+/);
    const known = HOST_KEY_TYPES.includes(f[0]) ? 0 : HOST_KEY_TYPES.includes(f[1]) ? 1 : -1;
    const unknown = known >= 0 || !leaveOutUnknown ? -1 : isUnknownKey(f[0], f[1]) ? 0 : isUnknownKey(f[1], f[2]) ? 1 : -1;
    const at = known >= 0 ? known : unknown;
    if (at < 0) return no(`no ssh key type (${HOST_KEY_TYPES.slice(0, 3).join(', ')} …) — one key per line, as ssh-keyscan prints it`);
    const type = f[at], key = f[at + 1] || '';
    if (unknown < 0) {   // (a key left out was judged by the same half, keyWhy)
      const bad = hostKeyWhy(type, key);
      if (bad) return no(bad);
    }
    // a second key on the same line (a lost line break) would be read as a comment and silently not pinned (unit 1's reader)
    const rest = f.slice(at + 2), later = rest.map((type, j) => ({ type, by: rest[j - 1] || '' })).filter((x, j) => isUnknownKey(x.type, rest[j + 1]));
    if (rest.some((x) => HOST_KEY_TYPES.includes(x)) || (later.length && !leaveOutUnknown)) return no('two keys on one line — one key per line');
    // a negated (!host) or wildcard (*, ?) name is ssh's own matching language, not a pin of one host: refused by name
    // (a `host,!host` line would otherwise be kept for the host ssh itself would exclude — unit 1's reader)
    if (at === 1 && f[0].split(',').some((n) => /^!|[*?]/.test(n))) return no('a negated (!) or wildcard (* ?) host name is not a pinned key — name the host itself');
    const row = { ...(at === 1 ? hostsOf(f[0]) : { names: null, hashed: [] }), type };
    if (unknown >= 0) left.push({ line: i + 1, ...row }); else keys.push({ ...row, key });
    for (const x of later) { const by = hostsOf(x.by); left.push({ line: i + 1, names: row.names && [...row.names, ...by.names], hashed: [...row.hashed, ...by.hashed], type: x.type }); }
    if (keys.length + left.length > KNOWN_HOSTS_MAX.keys) return no(`at most ${KNOWN_HOSTS_MAX.keys} keys`);
  }
  return { ok: true, keys, left };
}

module.exports = { classifyPrivateKey, opensshV1Info, parseKnownHosts, hostKeyWhy, isHostKey, knownHostName, blobType, HOST_KEY_TYPES, KNOWN_HOSTS_MAX };
