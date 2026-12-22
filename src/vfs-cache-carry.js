'use strict';
/**
 * src/vfs-cache-carry.js — WHICH FOLDER OF ITS CACHE A MOUNT'S PROGRAM OPENS, AND WHEN THE LAST START'S IS HANDED ON (lane bl-storage,
 * 主开发 r15236 / r15248 B). rclone keeps what it has not uploaded in `<cache dir>/vfs/VS{xxxxx}` (the bytes) and `…/vfsMeta/VS{xxxxx}`
 * (the records), and at a start takes it up again ONLY from the folder of that start's own name. xxxxx is cut from a hash over every
 * setting of the remote given by flag or environment, the sign-in among them: a renewed key, another way of signing or a new switch is
 * another folder, and what waited in the old one was never uploaded, with no word.
 * THE LAW: a hub that moves a person's waiting files never guesses. The folder of THE LAST START alone is handed on, by one rename of each
 * of the two, and only when all of these are known: its name (a note of the last mount, proven by the folder the program made then), this
 * start's name, and that both starts are of ONE storage (`whoseOf`). Nothing is merged. Every other folder stays as it is.
 * No I/O here: src/mounts.js asks and decides by it, src/server/vfs-cache-child.js reads and renames in its own process.
 */
const crypto = require('crypto');
const { byId } = require('./mount-providers/index.js');

const ENV = 'RCLONE_CONFIG_VS_';
/** a folder the program names for our remote: with the cut of the hash, or bare (no setting at all) */
const FOLDER = /^VS(?:\{[\w-]{5}\})?$/;

/** The remote's settings as the program counts them into the name (fs/registry.go «Overridden»): every one given by environment (the kind
 *  itself is none) and by a flag of that kind → a Map, or null for a flag of the kind in a spelling not read here */
function settingsOf(env, args = []) {
  const set = new Map(), flag = `--${env[`${ENV}TYPE`]}-`;
  for (const [k, v] of Object.entries(env)) if (k.startsWith(ENV) && k !== `${ENV}TYPE` && v != null) set.set(k.slice(ENV.length).toLowerCase(), String(v));
  for (const a of args) {
    if (!String(a).startsWith(flag)) continue;
    const at = a.indexOf('=');
    if (at < 0) return null;
    set.set(a.slice(flag.length, at).replace(/-/g, '_'), a.slice(at + 1));
  }
  return set;
}
/** The name of the folder a start with these settings opens (fs/newfs.go + fs/config/configmap: sorted, `name='value'` with a quote doubled,
 *  joined by commas, the first five characters of the MD5 in base64url; the same text at rclone v1.69.3 and v1.76.1) → a name, or null */
function folderName(env, args = []) {
  const set = settingsOf(env, args);
  if (!set) return null;
  if (!set.size) return 'VS';
  const text = [...set.keys()].sort().map((k) => `${k}='${set.get(k).replace(/'/g, "''")}'`).join(',');
  return `VS{${crypto.createHash('md5').update(text).digest('base64url').slice(0, 5)}}`;
}

/** The settings that say WHO signs in or HOW a request is signed. Every other one says WHICH storage it is: one of those changed (a server
 *  address, a shared drive, a root folder, one this list does not know) is never taken for the same storage. */
const SIGN_IN = new Set(['TYPE', 'PASS', 'TOKEN', 'ACCESS_KEY_ID', 'SECRET_ACCESS_KEY', 'SESSION_TOKEN', 'V2_AUTH', 'CLIENT_ID', 'CLIENT_SECRET', 'BEARER_TOKEN', 'KEY_FILE',
  'USE_ACCEPT_ENCODING_GZIP', 'SIGN_ACCEPT_ENCODING']);
/** WHOSE STORAGE a start is of, as one salted digest (no address, name or sign-in can be read from it): what the kind's own row names (its
 *  `whose` cell, src/mount-providers/), beside every setting that says which storage it is (S3's and WebDAV's address among them); a kind whose
 *  row has no such cell (Google Drive) the renewal token itself: the same one is the same account, another one is not known.
 *  → a digest, or null: not known, and never the same as anything */
function whoseOf(env, remote, salt) {
  const get = (k) => String(env[ENV + k] || ''), kind = get('TYPE');
  const bucket = String(remote || '').replace(/^[^:]*:\/*/, '').split('/')[0];
  const renewal = () => { try { const t = JSON.parse(get('TOKEN')); return t && typeof t.refresh_token === 'string' ? t.refresh_token : ''; } catch { return ''; } };
  const row = byId[kind], who = row && row.whose ? row.whose(get, bucket) : renewal();
  if (!who || !salt) return null;
  const place = Object.keys(env).filter((k) => k.startsWith(ENV) && !SIGN_IN.has(k.slice(ENV.length)) && env[k] != null).sort().map((k) => [k, String(env[k])]);
  return crypto.createHmac('sha256', salt).update(JSON.stringify([kind, who, place])).digest('base64url').slice(0, 22);
}
const newSalt = () => crypto.randomBytes(12).toString('base64url');

/** WHICH FOLDER THE PROGRAM MADE at a start, from the names that stand after it: `name` = the one worked out before it, `before` = the names
 *  that stood then (null: not asked) → {name, sure}. `sure` only when the worked-out one stands and no other appeared beside it. Else the one
 *  it must have made, when only one can be it, and null when that cannot be told: neither is ever renamed. */
function madeBy({ name, before = null, names }) {
  const fresh = before ? names.filter((n) => n !== name && !before.includes(n)) : [];
  if (name && names.includes(name) && !fresh.length) return { name, sure: true };
  const can = fresh.length || before ? fresh : names;
  return { name: can.length === 1 ? can[0] : null, sure: false };
}

/** MAY THIS START OPEN ANOTHER FOLDER THAN THE LAST ONE DID (主开发 r15350 (2))? One verdict for the rename and for a new switch, so that a start never
 *  has the one without the other. `last` {name, ok, other}: the last start's folder, whether it may be handed on (its name proven, the same storage)
 *  and whether it held a storage known to be another one; `now`: the name this start opens; `names`: what stands, null = not read; `older`: where a
 *  switch is new at this start, the name it would open without it. → 'yes' (it is the same one, or it takes this start's name) · 'none' (nothing of
 *  this storage is left behind: the last start's does not stand, or was another storage's) · or why this start opens no other folder: 'unread'
 *  (never «none»), 'older' (that folder stands and is not the last start's: a start without the switch takes up what waits there, and the next one
 *  hands it on by its note), 'both' (a folder of the new name stands beside the last start's: never merged), 'unknown' */
function handOn({ last, now, names, older = null }) {
  if (last.name && last.name === now) return 'yes';
  if (!names) return 'unread';
  if (older && names.includes(older) && (last.other || older !== last.name)) return 'older';
  if (last.other) return 'none';
  if (!last.name) return names.some((n) => n !== now) ? 'unknown' : 'none';
  if (!names.includes(last.name)) return 'none';
  return !last.ok ? 'unknown' : names.includes(now) ? 'both' : 'yes';
}

/** THE NOTE's folder of the last start that MOUNTED: {name, of, sure}. A start whose mount came up and whose folder was not looked at yet is the
 *  last one, not proven; one that never came up changes nothing. */
const lastOf = (note) => (!note ? { name: null, of: null, sure: false } : note.next && note.next.up ? { name: note.next.name, of: note.next.of, sure: false } : { name: note.name || null, of: note.of || null, sure: !!note.sure });

/** HOW THE LAST START SIGNED (S3; src/mount-argv.js s3SignArgs «bare»): kept in the note beside its folder's name, which rests on it.
 *  `mounted` (the default) = the last start that came up; else the last one given, come up or not. */
const bareOf = (note, { mounted = true } = {}) => !!(note && (note.next && (note.next.up || !mounted) ? note.next : note).bare);

module.exports = { FOLDER, settingsOf, folderName, whoseOf, newSalt, madeBy, handOn, lastOf, bareOf };
