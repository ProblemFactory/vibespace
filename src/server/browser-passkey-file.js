'use strict';
/**
 * THE PASSKEY STORE's FILE — data/browser-passkeys.json (0600, written only by the dialog watch, src/server/browser-dialogs.js)
 * + the per-instance key file data/browser-passkeys.key (0600, made once; B-4a59(b)'s keyring replaces this pair). Moved here
 * VERBATIM from src/server/mounts-plugins-wiring.js (lane passkey-store-core) by r3261 (the store-read law for this store), so the
 * production wiring and its legs build ONE object (scripts/test-browser-passkey-held.mjs): every fact a reader asks is asked of
 * the object production wires.
 * r3261 adds: `file` (the hold reads it again off the loop and keeps torn bytes beside it), `readText` (the start's ONE read, as
 * text, for the store-read law's answer — src/store-read.js storeAnswer), and the key-file law's ciphertext check counts the
 * torn bytes' copies beside the store (`browser-passkeys.json.corrupt-<mark>`): sealed passkeys in a copy keep their key — a
 * new key is never made over them.
 */
const fs = require('fs');
const path = require('path');

/** → { file, keyFile, readText, read, write, cipher } over `dataDir` (the instance's data folder) */
function passkeyFileStore({ dataDir }) {
  const PS = require('../browser-passkey-store.js'), crypto = require('crypto');
  const file = path.join(dataDir, 'browser-passkeys.json'), keyFile = path.join(dataDir, 'browser-passkeys.key');
  const sealedFiles = () => { let names = []; try { names = fs.readdirSync(dataDir).filter((n) => n.startsWith('browser-passkeys.json.corrupt-')); } catch { names = []; } return [file, ...names.map((n) => path.join(dataDir, n))]; };
  let cipher = null;
  const withCipher = (op) => {
    const SB = require('../secret-box.js');
    if (cipher) return op(cipher);
    const k = SB.lawfulKey(keyFile, { raw: true, hasCiphertext: () => SB.holdsCiphertext({ files: sealedFiles(), re: /v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\./ }) }); // THE KEY-FILE LAW (r3261: the torn copies too)
    if (!k.ok) return { ok: false, code: k.code, file: path.basename(keyFile), words: require('../key-file.js').refusalWords(k.code, path.basename(keyFile)) }; // sealed passkeys stay sealed: never a new key over them — a VALUE (key-file-law-fix: a throw here left the ws listener ⇒ the hub's exit)
    const c = PS.cipherOf(crypto, k.key);
    if (!SB.vaultHeld(keyFile)) { cipher = c; return op(c); }   // a key file (no vault in this process): cached as before
    try { return op(c); } finally { k.key.fill(0); }   // THE VAULT LAW: a vault-held key lives for this one call — a lock reaches it
  };
  // B-574d (主开发 r5834 — the row's next unit, a person's sign-ins first): THE PASSKEY STORE's WRITE IS A SYNCED REPLACE through the
  // tree's one door (src/fd-close.js renameSynced) — the release renamed an UNSYNCED temp over the file (channel-store.js writeJsonAtomic):
  // after a power cut the store could come back empty or torn, and a sign count bumped «on disk BEFORE the release» could be lost —
  // the next signature then repeats a count the site already saw. The bytes are the release's (`_`-prefixed keys dropped, one space), owner-only;
  // a write, sync, close or rename that FAILS is thrown to the dialog watch's pkWrite (its false: «never signed with», «not saved»),
  // the temp removed, the OLD file standing; only a file system with no sync at all lands, said once a run. SYNCHRONOUS BY THE RATE
  // RULE (r4758): every write is a WebAuthn ceremony's (a sign count before its signature, a new passkey), a person's choice (the
  // agents' switch, a policy, a removal) or the hold's lift — a save the code bounds to a rare event, never a cadence
  // (inside the maker: scripts/test-key-file-law.mjs runs this function's text verbatim, so it carries its own writer)
  function writeJsonAtomic(o) { require('../fd-close.js').renameSynced(`${file}.tmp-${process.pid}`, file, JSON.stringify(o, (k, v) => (k.startsWith('_') ? undefined : v), 1), { mode: 0o600, where: 'browser-passkeys.json', say: (w) => console.warn(`[passkeys] ${w}`) }); }
  return {
    file, keyFile,
    readText: () => fs.readFileSync(file, 'utf8'),   // r3261: the start's ONE read, as text — the store-read law answers it (the watch, src/server/browser-dialogs.js)
    read: () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } },
    write: (o) => writeJsonAtomic(o),   // B-574d (r5834): synced — a failed write is thrown to pkWrite (src/server/browser-dialogs.js)
    cipher: { seal: (t) => withCipher((c) => c.seal(t)), open: (t) => withCipher((c) => c.open(t)) }, // a refusal = the answer of both doors
  };
}

module.exports = { passkeyFileStore };
