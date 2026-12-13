'use strict';
/**
 * lane app-display-secrets (2026-10-12, B-4a59 piece 4): the MACHINE half of an app display's Secret Service — the facts
 * the plan needs (desktop-apps secretServicePlan), the per-display key, and the ⋯ menu's count + its one door. The
 * service itself is src/secret-service.py (python3 + GDBus, activated by the app's private bus); its sealer is
 * src/app-secrets-seal.js. desktop-display forwards these (desktop-serve reaches them as `display.*`).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const DD = require('./desktop-display');
const run = (bin, args, { env, timeout }) => new Promise((r) => execFile(bin, args, { env, timeout }, (err, stdout, stderr) => r({ err, stdout: String(stdout || ''), stderr: String(stderr || '') })));

/** lane app-display-secrets: the Secret Service's facts on THIS machine → desktop-apps secretServicePlan's `facts`:
 *  python3 + its GObject introspection (probed once per interpreter, ≤ 5 s), the service + sealer files beside this
 *  module, this node, and the PER-DISPLAY key: HKDF-SHA256 of the machine's master (data/.app-secrets-key — secret-box's
 *  discipline: minted on ENOENT only, never over a key that may exist) with the app's id. Never throws. */
const APP_SECRETS_SERVICE = path.join(__dirname, 'secret-service.py');
const APP_SECRETS_SEALER = path.join(__dirname, 'app-secrets-seal.js');
const APP_SECRETS_KEY_FILE = '.app-secrets-key';
let secretsGiMemo = null;
async function appSecretsFacts({ env = process.env, mode, dataDir, id, keyFile = dataDir ? path.join(dataDir, APP_SECRETS_KEY_FILE) : null } = {}) {
  const M = require('./desktop-apps');
  if (M.appSecretsMode(mode) === 'off') return { off: true };
  const python = DD.binOnPath('python3', { env });
  if (!python) return { why: 'python3 not found on this machine' };
  if (!secretsGiMemo || secretsGiMemo.python !== python) {
    const r = await run(python, ['-c', 'import gi; gi.require_version("Gio", "2.0"); from gi.repository import Gio'], { env, timeout: 5000 });
    secretsGiMemo = { python, ok: !r.err };
  }
  if (!secretsGiMemo.ok) return { why: 'python3 has no GObject introspection (python3-gi) on this machine' };
  if (!fs.existsSync(APP_SECRETS_SERVICE) || !fs.existsSync(APP_SECRETS_SEALER)) return { why: 'the secret service is not installed on this machine' };
  if (!keyFile || !id) return { why: 'no data dir or app id' };
  const { master, refused } = appSecretsMaster({ dataDir, keyFile });
  if (!master) return { why: `${refused.code} (${path.basename(keyFile)})` }; // THE KEY-FILE LAW: the window's ⋯ says restore (src/lib/key-file-words.js)
  const keyHex = Buffer.from(crypto.hkdfSync('sha256', master, Buffer.from(String(id), 'utf8'), Buffer.from('vibespace app-secrets v1', 'utf8'), 32)).toString('hex');
  return { python, service: APP_SECRETS_SERVICE, node: process.execPath, sealer: APP_SECRETS_SEALER, keyHex };
}
/** THE KEY-FILE LAW (lane key-file-law-stores): the machine's master key — minted only while no app holds a sealed
 *  login (`desktop-apps/<id>/portal/secrets.json` with n > 0, or one that cannot be read / parsed); else a refusal
 *  `{ code: key-missing | key-unreadable:<errno> | key-malformed }` and NO service key (the sealed stores stay as they are). */
function appSecretsMaster({ dataDir, keyFile = dataDir ? path.join(dataDir, APP_SECRETS_KEY_FILE) : null, use } = {}) {   // `use: false` — the listing only (主开发 r11608)
  const SB = require('./secret-box');
  const sealed = (text) => { const n = require('./desktop-apps').secretsCountOf(text); return n == null || n > 0; };
  const r = SB.lawfulKey(keyFile, { hasCiphertext: () => !dataDir || SB.holdsCiphertext({ each: [{ dir: path.join(dataDir, 'desktop-apps'), file: path.join('portal', 'secrets.json') }], re: sealed }), ...(use === false ? { use: false } : {}) });
  return r.ok ? { master: r.key, refused: null } : { master: null, refused: { code: r.code } };
}
/** The app's stored logins: `dir` = its app dir; `rec` = its record. → { secrets, count } (count = the sealed file's n). */
function appSecretsOf({ rec, dir }) {
  let count = 0;
  try { count = require('./desktop-apps').secretsCountOf(fs.readFileSync(path.join(dir, 'portal', require('./desktop-apps').SECRETS_STORE_FILE), 'utf8')) || 0; } catch { /* none yet */ }
  return { secrets: (rec && rec.secrets) || 'off', count };
}
/** Forget every login the app's Secret Service keeps: a running service is asked over the app's private bus (it drops
 *  its items and seals an empty store — ONE dbus-send, no secret in it); no bus ⇒ the sealed file is removed. */
async function forgetAppSecrets({ rec, dir, env = process.env, timeout = 5000 }) {
  const store = path.join(dir, 'portal', require('./desktop-apps').SECRETS_STORE_FILE), sock = path.join(dir, 'portal', 'bus');
  const ds = DD.binOnPath('dbus-send', { env });
  if (rec && rec.secrets === 'on' && ds && fs.existsSync(sock)) {
    const r = await run(ds, ['--bus=unix:path=' + sock, '--print-reply=literal', '--reply-timeout=' + timeout, '--dest=org.freedesktop.secrets', '/org/freedesktop/secrets', 'org.vibespace.AppSecrets.ForgetAll'], { env, timeout: timeout + 500 });
    const m = /uint32\s+(\d+)/.exec(r.err ? '' : r.stdout);
    if (m) return { ok: true, forgot: Number(m[1]), via: 'bus' };
    // B-694d: the service ANSWERED and refused (its store could not be sealed) — it still holds the items, so removing the
    // file now would be undone at its next store: said by name, nothing removed
    if (/org\.freedesktop\.DBus\.Error\.Failed/.test(String(r.stderr || '') + String(r.stdout || ''))) return { ok: false, via: 'bus', why: 'the app\'s keyring could not write its store — nothing was forgotten; try again once its disk has room' };
  }
  const before = appSecretsOf({ rec, dir }).count;
  try { fs.unlinkSync(store); } catch (e) { if (!e || e.code !== 'ENOENT') return { ok: false, why: `the store could not be removed (${(e && e.code) || 'error'})` }; }
  return { ok: true, forgot: before, via: 'file' };
}
/** lane vault-contents-window: THE VAULT WINDOW's rows of the app logins — every app's sealed Secret Service store opened
 *  with its per-display key (the master comes through the vault), one row per item: its label and the length class of its
 *  secret, never the secret. `appSecretReveal` = ONE item's secret (the n-th, still created at the same second). */
const appKeyOf = (master, id) => Buffer.from(crypto.hkdfSync('sha256', master, Buffer.from(String(id), 'utf8'), Buffer.from('vibespace app-secrets v1', 'utf8'), 32));
function appItemsOf({ dataDir, id, master }) {
  let raw;
  try { raw = fs.readFileSync(path.join(dataDir, 'desktop-apps', id, 'portal', require('./desktop-apps').SECRETS_STORE_FILE), 'utf8'); } catch (e) { if (e && e.code === 'ENOENT') return []; throw e; }
  const key = appKeyOf(master, id);
  try { const items = JSON.parse(require('./secret-box').decWith(key, JSON.parse(raw).sealed)); return Array.isArray(items) ? items : []; } finally { key.fill(0); }
}
function withMaster(dataDir, fn, { use } = {}) {
  const r = appSecretsMaster({ dataDir, ...(use === false ? { use: false } : {}) });
  if (!r.master) throw Object.assign(new Error(`the app logins' key could not be read (${r.refused.code})`), { code: r.refused.code });
  try { return fn(r.master); } finally { r.master.fill(0); }
}
// ── 主开发 r11547 / r11608 (family six, lane hub-loop-stalls): THE APP LOGINS' ROWS KEPT ──
// V1 rows only — a label, a date, a length class, never a secret — per app store under its sealed file's identity (size, mtime,
// inode), the app folder's identity and the vault's epoch; dropped by the vault's lock IN ITS OWN ACT (onDrop: memory only,
// synchronous) and when the epoch or an identity moved; never in a file, a journal line, a worker or a broadcast. THE LISTING
// (appSecretListing) reads without a note («a listing reads labels, never a value, and is no use»): the first time ONE STORE A TURN,
// each file read off the loop, each turn asking the vault's door again and zeroing what it got at the turn's end (V3: a lock between
// turns ends the read, nothing kept); one read in flight (V5); while it runs the window shows its reading state (V8). THE ONE-ROW
// LOOKUP (appSecretRows) reads the kept rows; until the first read has landed it takes the release's synchronous road (Ask A — a
// named limit). A store has no size bound (Ask B — a named limit: one store is opened and parsed whole in its turn).
const KEPT = { dir: null, epoch: null, dirIdent: null, stores: null, reading: null };
const keptDrop = () => { KEPT.dir = null; KEPT.epoch = null; KEPT.dirIdent = null; KEPT.stores = null; };   // the vault's drop
const providerOf = (dataDir) => { try { return require('./secret-box').vaultForDir(dataDir); } catch { return null; } };
const epochOf = (v) => (v && typeof v.epoch === 'function' ? v.epoch() : null);
const sealedOf = (dataDir, id) => path.join(dataDir, 'desktop-apps', id, 'portal', require('./desktop-apps').SECRETS_STORE_FILE);
const identOf = (st) => (st ? `${st.size}:${st.mtimeMs}:${st.ino}` : null);
const rowsOf = (id, items) => items.map((it, i) => ({
  entry: id, field: `item.${i}.${Number(it && it.created) || 0}`, kind: 'login', label: String((it && it.label) || `#${i + 1}`), detail: id,
  createdAt: Number(it && it.created) ? Number(it.created) * 1000 : null, bytes: typeof (it && it.secret) === 'string' ? Buffer.from(it.secret, 'base64').length : null,
}));
function itemsFrom(raw, id, master) {
  const key = appKeyOf(master, id);
  try { const items = JSON.parse(require('./secret-box').decWith(key, JSON.parse(raw).sealed)); return Array.isArray(items) ? items : []; } finally { key.fill(0); }
}
/** The kept rows while the vault's epoch and every identity stand (one stat of the apps folder, one of each kept store) → rows | null. */
function keptRows(dataDir) {
  if (!KEPT.stores || KEPT.dir !== path.resolve(String(dataDir || ''))) return null;
  if (epochOf(providerOf(dataDir)) !== KEPT.epoch) { keptDrop(); return null; }
  let dirSt = null; try { dirSt = fs.statSync(path.join(dataDir, 'desktop-apps')); } catch { dirSt = null; }
  if (identOf(dirSt) !== KEPT.dirIdent) { keptDrop(); return null; }
  for (const s of KEPT.stores) { let st = null; try { st = fs.statSync(sealedOf(dataDir, s.id)); } catch { st = null; } if (identOf(st) !== s.ident) { keptDrop(); return null; } }
  return KEPT.stores.flatMap((s) => s.rows);
}
/** THE FIRST READ, off the loop and one store a turn → landed (true) | ended (false: a lock, an epoch that moved, a refusal). */
async function readKept(dataDir, { next = () => new Promise((r) => setImmediate(r)) } = {}) {
  const v = providerOf(dataDir), ep0 = epochOf(v);
  if (v && typeof v.onDrop === 'function') v.onDrop(keptDrop);
  const fsp = fs.promises, base = path.join(dataDir, 'desktop-apps');
  let dirSt = null, ids = [];
  try { dirSt = await fsp.stat(base); ids = (await fsp.readdir(base, { withFileTypes: true })).filter((d) => d.isDirectory() && /^[\w.-]{1,120}$/.test(d.name)).map((d) => d.name); } catch { dirSt = null; ids = []; }
  const stores = [];
  for (const id of ids) {
    let st = null, raw = null;
    try { st = await fsp.stat(sealedOf(dataDir, id)); raw = await fsp.readFile(sealedOf(dataDir, id), 'utf8'); } catch { continue; }   // no store: no rows
    await next();   // ONE STORE A TURN
    if (epochOf(v) !== ep0) return false;   // a lock (or an unlock) between two turns: the read ends, nothing kept
    let items = null;
    try { items = withMaster(dataDir, (master) => itemsFrom(raw, id, master), { use: false }); } catch { return false; }   // the vault's door asked again this turn; refused ⇒ the read ends
    stores.push({ id, ident: identOf(st), rows: rowsOf(id, items) });
  }
  if (epochOf(v) !== ep0) return false;
  KEPT.dir = path.resolve(dataDir); KEPT.epoch = ep0; KEPT.dirIdent = identOf(dirSt); KEPT.stores = stores;
  if (v && typeof v.contentsChanged === 'function') v.contentsChanged();   // the window reads again: the kept rows
  return true;
}
/** THE LISTING (the Vault window's): the kept rows, or {reading: true} while the first read runs (one in flight; it starts here). */
function appSecretListing({ dataDir } = {}) {
  const rows = keptRows(dataDir);
  if (rows) return { rows };
  if (!KEPT.reading) KEPT.reading = readKept(dataDir).catch(() => false).finally(() => { KEPT.reading = null; });
  return { rows: [], reading: true };
}
/** THE ONE-ROW LOOKUP's rows (vault-run-door rowOf, its ten sites): the kept rows; before the first read lands, the release's road. */
function appSecretRows({ dataDir } = {}) {
  const kept = keptRows(dataDir);
  if (kept) return kept;
  return releaseRows({ dataDir });
}
function releaseRows({ dataDir } = {}) {
  let ids = [];
  try { ids = fs.readdirSync(path.join(dataDir, 'desktop-apps'), { withFileTypes: true }).filter((d) => d.isDirectory() && /^[\w.-]{1,120}$/.test(d.name)).map((d) => d.name); } catch { return []; }
  const held = ids.filter((id) => fs.existsSync(path.join(dataDir, 'desktop-apps', id, 'portal', require('./desktop-apps').SECRETS_STORE_FILE)));
  if (!held.length) return [];
  return withMaster(dataDir, (master) => held.flatMap((id) => rowsOf(id, appItemsOf({ dataDir, id, master }))));
}
function appSecretReveal({ dataDir } = {}, id, field) {
  const m = /^item\.(\d{1,5})\.(\d{1,12})$/.exec(String(field || ''));
  if (!m || !/^[\w.-]{1,120}$/.test(String(id || ''))) return null;
  return withMaster(dataDir, (master) => {
    const it = appItemsOf({ dataDir, id, master })[Number(m[1])];
    return it && String(Number(it.created) || 0) === m[2] && typeof it.secret === 'string' ? Buffer.from(it.secret, 'base64').toString('utf8') : null;
  });
}
module.exports = { APP_SECRETS_SERVICE, APP_SECRETS_SEALER, APP_SECRETS_KEY_FILE, appSecretsFacts, appSecretsMaster, appSecretsOf, forgetAppSecrets, appSecretRows, appSecretListing, appSecretReveal, _kept: KEPT };
