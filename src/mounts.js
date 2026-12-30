/**
 * MountManager — rclone-backed mounts (S3 / Google Drive / WebDAV / SFTP /
 * VibeSpace bridge) + S3 share minting (collaboration P1).
 *
 * - Mount records are TYPED (m.type, default 's3' for legacy records); each
 *   type has its own rclone backend config built in _rcloneFor(). Passwords
 *   that rclone expects obscured are obscured at mount time (never stored
 *   obscured — obscure() is reversible, our AES-GCM is the real protection).
 * - "My storage" lives in VibeSpace config (state.myStorage, secrets
 *   encrypted) — VIBESPACE_S3_* env is imported ONCE when no config exists
 *   (Docker/legacy deployments keep working), after that the config wins.
 *
 * - Mount records live in data/mounts.json; S3 secrets are encrypted at rest
 *   (AES-256-GCM under a server-local key in data/.mounts-key — protects
 *   backups/casual file reads, not root).
 * - rclone mount runs DETACHED (setsid-style) so mounts survive server
 *   restarts (same philosophy as dtach sessions); on boot we adopt live
 *   mounts from /proc/mounts and auto-remount anything desired-but-dead.
 * - Credentials pass to rclone via child ENV (RCLONE_CONFIG_*), never argv —
 *   argv is world-readable in /proc.
 * - Share minting: mc CLI (permanent MinIO service account, revoke = delete)
 *   when available, else STS AssumeRole (temporary, ≤7 days) via plain
 *   SigV4-signed HTTP. Share links embed the derived credential:
 *   vibespace-share:v1:<base64url(json)> — treat links as secrets.
 * - Mount paths: VIBESPACE_MOUNT_BASE (default ~/vibespace-mounts)/<name>,
 *   or a per-mount custom absolute path.
 */

const fs = require('fs');
const os = require('os');
const FASTBIN_RETRY_MS = 15 * 60e3;   // B-323e (r1381 (4)): a FAILED local copy of the rclone binary is tried again after this — never at every look, never «for the process's life»
// THE DRIVE WITH THE HUB's DATA MAY NOT ANSWER (主开发 r18809, lane bl-storage): nothing that runs here by a clock or a reconnect asks it on the hub's thread
const PROG_EVERY_MS = 5 * 60e3;   // how often the sweep looks where the program is (_lookProg)
const DISK_WAIT_MS = 5000;        // how long a question to a disk is waited for
const DISK_ASK_PATH = '/usr/bin:/bin:/usr/sbin:/sbin';   // where the program of that question is looked for
const GIVE_UP_MS = 5 * 60e3;      // when a question that stands is given up and asked anew (_dataAnswers; oneOut where nobody can say which mount it stands at)
const DATA_FRESH_MS = 1000;       // how long an answer of the drive with the data holds for the next asker
const NOT_THERE = new Set(['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM']);   // a disk's own «there is no such file» (or none for us); any other failure says nothing of the file
const path = require('path');
// B-e783: the daemons' /proc walk is async and bounded (below); every kill goes through PI.signalIdentity (a recycled pid is
// never signalled)
const PI = require('./proc-identity.js');
// B-e783: one process's stat line → { state, start, comm } or { err } (no memory-map lock: safe for a process asleep in the kernel)
const procStat = async (root, pid) => { let s; try { s = await fs.promises.readFile(`${root}/${pid}/stat`, 'utf8'); } catch (e) { return { err: e }; } const rest = s.slice(s.lastIndexOf(')') + 2).split(' '); return { state: rest[0], start: Number(rest[19]), comm: s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')) }; };
const notOurs = (e) => !!e && ['ENOENT', 'ESRCH', 'EACCES', 'EPERM'].includes(e.code);   // ended, or another user's (hidepid): not ours
const READ_MS = 2000;   // B-e783: one /proc read that has not answered — the walk gives up («can't tell») and never asks that process again
const CANT_TELL_GAP_MS = 30 * 60e3;   // r9: a «can't tell» entry this old is an episode long over — the next one waits again
const DAEMON_ASK_MS = 15000;   // B-323e (主开发 r1299): the detached start's answer (its spawn) is awaited this long; past it: no verdict, no start said
/** line 385's small follow: `ps -o etime` («[[dd-]hh:]mm:ss») → seconds, NaN when it is not that shape (never a guess) */
const etimeSec = (s) => { const m = /^(?:(\d+)-)?(?:(\d+):)?(\d+):(\d+)$/.exec(String(s || '').trim()); return m ? ((Number(m[1] || 0) * 24 + Number(m[2] || 0)) * 60 + Number(m[3])) * 60 + Number(m[4]) : NaN; };
const unasked = (st) => !!st && !!st.unknown && (st.why === 'no starter' || st.why === 'the starter could not be started');   // its follow: a starter that never ran asked nothing
// B-323e's part 3 remainder (lane mask-value-shape, 主开发 r4379): the auto-reconnect's own starts (a CephFS connect's shim, mount and
// unmount, the rc socket's ask, the cache's witness and its old dir's removal) are asked of THE STARTER — never forked from the hub's
// process (a fork of the whole hub on a timer that retries a mount that stays down). The same argv, bound and buffer as before. An
// answer that is not an ended start (no reply, past its bound, output past its buffer) is NO VERDICT; each site words it below.
const viaStarter = (cmd, args, o) => Promise.resolve().then(() => require('./server/child-starter').childStarter().run(cmd, args, o)).catch((e) => ({ started: false, error: (e && e.message) || String(e) }));
const endedOk = (r) => !!r && r.started !== false && !r.unknown && !r.timedOut && !r.overflow && r.code === 0;
/** what `p` answers, or `none` once DISK_WAIT_MS have passed */
const waited = (p, none) => { let t; return Promise.race([p, new Promise((r) => { t = setTimeout(() => r(none), DISK_WAIT_MS); t.unref?.(); })]).finally(() => clearTimeout(t)); };
/** where a path stands → { mount: the kernel's number for the mount, answered: when its drive last answered anybody } or null: nobody can say (no table of mounts, as on a Mac) */
const theGate = () => { try { return require('./server/drive-gate.js').current(); } catch { return null; } };
const standsAt = (p) => { try { const g = theGate(); return g ? g.standsAt(p) : null; } catch { return null; } };
/** ONE QUESTION OF ITS KIND OUT AT A TIME, its answer for all who ask meanwhile. One that stands at `place` is asked anew only where a drive was taken off there and another one laid
 *  (the old question never returns), or where its drive has answered others since, five minutes later, the next time ten, twenty (it was lost on the way): a drive that is away holds one thread
 *  for it, however long (row B-e5ba). Where nobody can say which mount it is, by that clock alone */
function oneOut(mm, kind, ask, place) {
  const all = (mm._outs = mm._outs || {}), was = all[kind], now = performance.now(), at = place ? (mm._standsAt || standsAt)(place) : null;
  const early = was && now - was.at < was.patience, known = was && at && was.mount;
  if (was && (known ? at.mount === was.mount && (early || at.answered === null || at.answered <= was.at) : early)) return was.p;
  const mine = all[kind] = { at: now, mount: at && at.mount, patience: was ? was.patience * 2 : GIVE_UP_MS, p: null };
  return (mine.p = Promise.resolve().then(ask).finally(() => { if (all[kind] === mine) delete all[kind]; }));
}
const dataAnswers = async (mm) => !mm._dataAnswers || mm._dataAnswers();   // (suites call the checks on a bare `this`)
const PROG_GONE = /^(?:ENOENT|ESTALE|Unknown system error -116)$/;   // a start's error: no such file; the last is a network drive's stale one, as Node says it
const progLost = (mm, e) => { if (mm._lookProg && e && PROG_GONE.test(String(e.code))) void mm._lookProg(); };   // a start of a person's press that did not find it: refused as it is, and the look goes behind it, so the next press starts the right one
const placeKnown = async (mm) => { if (!mm._prog && mm._lookProg) await mm._lookProg(); };   // the first look of a hub's life, waited for by all that can wait
/** THE PROGRAM RUN through the starter, from its remembered place: gone from there (somebody took it, an update moved it) ⇒ one new look and, where that
 *  names a place to try, one more try; then the start's own refusal */
async function runProg(mm, args, o) {
  await placeKnown(mm);
  if (!mm._prog && mm._outs && mm._outs.prog) return { unknown: true, away: true, why: 'the drive with the program does not answer' };   // never started from there: the starter itself would stand in that start
  const bin = mm.rcloneBin(), r = await viaStarter(bin, args, o);
  if (!r || r.started !== false || !PROG_GONE.test(String(r.error)) || !mm._lookProg) return r;
  await mm._lookProg();
  return mm.rcloneBin() !== bin || (mm._prog && mm._prog.own) ? viaStarter(mm.rcloneBin(), args, o) : r;
}
const noAnswer = (r) => !r || !!r.unknown || !!r.timedOut;
// line 1004's follow (主开发 r4444): a sudo start past its bound ends as the release's execFile ended it — SIGTERM first, which sudo
// RELAYS to the mount / umount program under it; SIGKILL only after this grace (a SIGKILL sudo cannot relay would leave a root mount
// running after the hub said «failed», and the next reconnect pass could stack a second one beside it)
const SUDO_TERM_GRACE_MS = 2000;
const failWords = (r) => String((r && (r.error || (r.overflow ? 'its output passed its bound' : r.code != null ? `exit ${r.code}` : ''))) || 'not started').split('\n')[0];
/** B-ae8c (主开发 r15183): the REASON alone of a listing's words («ls: cannot access '<the folder>': Permission denied») — never the folder */
const lsReason = (stderr) => (/(?:^|: )([^:\x27\x22]+)$/.exec(String(stderr || '').trim()) || [])[1] || 'no reason given';
const CANT_TELL_MS = 60000;   // B-e783 r8: a connect waits at most this long on «can't tell» (a sleeper it cannot read may be ANY rclone: a pull mount's, another instance's) — then it connects, said
const hasProcMemo = new Map();   // no /proc (a hub on macOS): «can't tell» — the walks' callers keep their old answer; asked once per root
const hasProc = (opts) => { const k = (opts && opts.procRoot) || ''; if (!hasProcMemo.has(k)) hasProcMemo.set(k, PI.hasProc(opts)); return hasProcMemo.get(k); };
const crypto = require('crypto');
const LS = require('./loopback-share.js');   // B-4893: is rclone's fixed sign-in port open, and who has it
const RCLONE_PIN_MOD = require('./rclone-pin.js');   // THE mount program's pin, its digests and a paired machine's install script: ONE place (r10320)
const { spawn, execFile } = require('child_process');
// At-rest encryption is THE shared primitive (src/secret-box.js, design
// §14.7): same aes-256-gcm `iv.tag.data` bytes as the former inline
// `_enc`/`_dec` (parity-pinned by scripts/test-secret-box.mjs), but the key
// is created on ENOENT ONLY — the inline `_key()` used to mint a fresh key on
// ANY read failure and silently orphan every stored ciphertext.
const { secretBox, holdsCiphertext, BOX_CIPHERTEXT_RE, describeJsonError, vaultForDir } = require('./secret-box');
const { parseDriveClients } = require('./preset-layers.js');
const { serviceEnv, RCLONE_ENV_KEEP } = require('./agent-env.js');
const { obscure: rcloneObscure } = require('./rclone-obscure.js'); // lane mount-password-off-argv: rclone's public obscure, computed IN-PROCESS (a secret never rides argv)
const { newStart, startOf } = require('./rclone-obscure.js');   // r15248 B (1): one pass-phrase, one form (_keepPassStart)
/** EVERY rclone child's env (lane spawn-env-debts, 2026-10-20): the service list + RCLONE_ENV_KEEP + the egress door +
 *  the caller's RCLONE_CONFIG_* — never the hub's whole env (its tokens, an agent conversation's, a cloud key) in a mount
 *  daemon that lives for days (detached, it survives server restarts). */
const rcloneEnv = (cfg = {}) => serviceEnv(process.env, { keep: RCLONE_ENV_KEEP, egress: true, add: cfg });
const { redactSecrets } = require('./secret-shapes.js');
/** B-e23d r14358 (B): the tool's own words a storage sign-in's failure answer hands back («did not produce an auth URL», «did not
 *  return a token») pass THE SHARED MASKER of secret shapes (src/secret-shapes.js redactSecrets) over the last 8 KiB the tool printed,
 *  and only THEN the 200-character cut — a value the cut would split is masked whole first */
const signInTail = (buf) => redactSecrets(String(buf || '').slice(-8192)).text.slice(-200);
// 主开发 r10405 (the ten lines of r10379): A PROVIDER's RATE REFUSAL IS NOT A DEAD SIGN-IN. Each word from the provider's own published page, as
// rclone v1.76.1 prints it (one attempt: --low-level-retries 1): Google Drive answers its rate with 403 — userRateLimitExceeded, rateLimitExceeded,
// dailyLimitExceeded, sharingRateLimitExceeded («googleapi: Error 403: User Rate Limit Exceeded, userRateLimitExceeded»); the others with 429 / 503 / 509
// (OneDrive / Graph activityLimitReached, throttledRequest, TooManyRequests; Dropbox too_many_requests, too_many_write_operations; Box
// rate_limit_exceeded; a token endpoint's «429 Too Many Requests»). The fresh checks read it FIRST: «limited», never «denied»
// r10551 M2 (its short round): THE PREDICATE READS THE PROVIDER's WORDS, NEVER A NAME A PERSON GAVE. What the hub put into the call — the
// storage's path (the remote), the read target — is CUT from the program's output before anything is judged: every exact copy of them,
// the quoted remote of rclone's «Failed to create file system for "…"», and the object a log line names («ERROR : <object>: …»). A
// number counts as a status only where the program prints one («Error 429», «(403)», «HTTP 401», «status code: 403», «401 Unauthorized»):
// a folder «Project 429» or a first file «429.pdf» never makes a dead sign-in read «limited» (nor a «403» in a name a denial)
// r10601 (2): THE OBJECT A CHECK OPENED (the read check's first file, the access check's own path) is cut as an EXACT copy where a log line
// names it — the log-line cut ends at the first «: », so a name holding a colon and a status number («Re: (429).pdf») left the number in
// the judged text; never cut elsewhere (a bare name may be a provider's own word: «Error», «429», «Forbidden»)
function providerWords(out, names = [], objects = []) {
  let t = String(out || '');
  for (const o of objects) if (o) t = t.replace(new RegExp(String.raw`(\b(?:ERROR|NOTICE|INFO|DEBUG|CRITICAL)\s*:\s)` + String(o).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + String.raw`:(\s)`, 'g'), '$1«name»:$2');
  for (const n of names) if (n) t = t.split(String(n)).join('«name»');
  return t.replace(/(file system for )"(?:[^"\\]|\\.)*"/g, '$1«name»').replace(/(\b(?:ERROR|NOTICE|INFO|DEBUG|CRITICAL)\s*:\s)[^\n]*?:(\s)/g, '$1«name»:$2');
}
// v1.76.1 (r15207) says one line before anything else on a Google Drive storage signed in through its own shared client (lib/oauthutil SharedClientIDWarning):
// «NOTICE: VS: This remote uses rclone's shared Google Drive client_id, which will be heavily rate limited from 1st April 2027. …», some 250 characters.
// It is no cause of a failure, and it stood where a person reads the cause (the first 300 characters, or the last two lines): it is left out
// there. A text that holds nothing else stays as it is
const SHARED_CLIENT_LINE = /NOTICE: .*uses rclone's shared .* client_id\b/;
const causeLines = (lines) => { const rest = lines.filter((l) => !SHARED_CLIENT_LINE.test(l)); return rest.some((l) => l.trim()) ? rest : lines; };
const STATUS_AT = (n) => String.raw`\b(?:Error|HTTP|status code:?|StatusCode:?|code)\s*"?${n}\b|[([]${n}\b|\b${n}\s+(?:Unauthorized|Forbidden|Too Many Requests)`;
const RATE_REFUSAL = new RegExp(String.raw`\b(?:userRateLimitExceeded|rateLimitExceeded|dailyLimitExceeded|sharingRateLimitExceeded|activityLimitReached|throttledRequest|TooManyRequests|too_many_requests|too_many_write_operations|rate_limit_exceeded)\b|Rate Limit Exceeded|Too Many Requests|${STATUS_AT('429')}`, 'i');
const ACCESS_DENIED = new RegExp(String.raw`${STATUS_AT('40[13]')}|Unauthorized|unauthenticated|invalid_grant|InvalidAuthenticationToken|AccessDenied|Access Denied|expired|Forbidden|SignatureDoesNotMatch|InvalidAccessKeyId|no longer valid`, 'i');
// 主开发 r15278 (lane bl-storage): THE CLIENT REFUSED IS NO DEAD SIGN-IN — Google's two words for an OAuth client it does not take, as rclone hands them on
// («couldn't fetch token: deleted_client: maybe token expired? …», «… invalid_client: if you're using your own client id/secret …»). The first read as
// expired, and signing in again asks the same client; the second matched nothing. unauthorized_client is NOT one: a sign-in made with another client
// (src/channels/gmail.js, B-166e), which signing in again does cure — it stays with the words above
const CLIENT_REFUSED = /\b(?:deleted_client|invalid_client)\b/;
// 主开发 r16005 (lane bl-storage): A SIGN-IN THAT IS OVER, in the program's own words at a start — its token no longer renewed (lib/oauthutil, both
// versions), or refused by the vendor's service. Never a bare 401 or «expired»: a path or a certificate can hold those
const SIGN_IN_OVER = /couldn't fetch token: invalid_grant\b|: (?:InvalidAuthenticationToken|unauthenticated): /;
// …the last of a start's lines that says so ('' = none; none either where a LATER line of that start names another failure: the program had gone on past the
// refusal, r16266), as a person reads it under the row's sentence: the text that was judged, so with the names in it cut, each address cut to its host (a drive's
// id stands in its path), without the program's hint (r16059: a command for a settings file of its own that nobody here has), and masked as the sign-in's tail
// is. The refusal's own words are kept out of the masker, which reads «token: …» as a value
const signInOverLine = (lines) => {
  const said = lines.map((l) => providerWords(l)), at = said.findLastIndex((l) => SIGN_IN_OVER.test(l));
  if (at < 0 || said.slice(at + 1).some((l) => /\b(?:ERROR|CRITICAL)\s*:/.test(l))) return '';
  const line = said[at].replace(/ - try refreshing with "rclone config reconnect [^"\n]*"/g, '').replace(/(https?:\/\/[^/\s"]+)\/[^\s"]*/g, '$1/…').trim();
  const w = SIGN_IN_OVER.exec(line), from = w ? w.index : 0, to = w ? from + w[0].length : 0;
  return (redactSecrets(line.slice(0, from)).text + line.slice(from, to) + redactSecrets(line.slice(to)).text).slice(0, 1000);
};
const READ_DENIED = new RegExp(String.raw`${STATUS_AT('40[13]')}|Unauthorized|unauthenticated|invalid_grant|InvalidAuthenticationToken|AccessDenied|Forbidden`, 'i');
// r10551 (the rate refusal unit's short round): THE ROW's VERDICT AFTER THE FRESH CHECKS IS ONE PURE TABLE — from (the mountpoint lists ·
// what the row shows: none, the sign-in words, «downloads are rejected», the busy words · the access answer · the read answer · an
// episode open, and which check holds it) to (the row's words · the episode and its holder · the clocks). The manager calls it;
// test-mount-oauth-probe 2f walks EVERY row against its laws: «limited» never brings the sign-in words; a mountpoint that cannot be listed
// never gives silence (so its waiting jobs are never told it is back); «denied» always gives the sign-in words; «limited» restarts both
// clocks; an answer of «unknown» (a hang, no answer, inconclusive) is read as no answer and changes nothing that shows; an episode closes
// where the check that holds it answers fine (r10601 (4)).
//   answers: ok · denied · limited · anything else (unknown) · skipped (not asked: its clock not passed, or an episode holds)
//   words:   'signin' · 'downloads' · 'busy' (said now) · 'keep' (what shows stays) · 'clear'
const DOWNLOADS_REJECTED = 'connected but file downloads are rejected while listings work — disconnect and reconnect the mount to pick up the updated rclone; if it persists, check the account';
const LIST_FAILED = 'connected but the folder couldn’t be listed — the server may be busy or temporarily unreachable';
function freshVerdict({ lists, shows, access, read, episode }) {
  const a = access === 'ok' || access === 'denied' || access === 'limited' ? access : 'skipped';
  const r = a === 'ok' && (read === 'ok' || read === 'denied' || read === 'limited') ? read : 'skipped';
  const limited = a === 'limited' || r === 'limited';
  // r10601 (4): an episode is HELD BY the check whose refusal it met (`by`, kept with it: 'access' · 'read'; a read's refusal holds it
  // from then on) — the access check's closes at an access that answers fine where the read does not refuse (a storage with no file at
  // its root never has a read that answers); the read's only at a read that answers (one journal line while only downloads are throttled)
  const by = episode === 'read' || r === 'limited' ? 'read' : 'access';
  const ep = a === 'denied' || r === 'ok' || r === 'denied' || (episode && a === 'ok' && by === 'access') ? 'close' : limited ? (episode ? 'keep' : 'open') : 'keep';
  const restart = limited ? 'both' : 'none';
  if (a === 'denied') return { words: 'signin', episode: ep, restart, by };
  if (r === 'denied') return { words: 'downloads', episode: ep, restart, by };
  // what still stands of what showed: the sign-in words fall to an access check that answered; «downloads are rejected» to a read that
  // answered (or found no file to read: the release's road); the busy words are said again from the mountpoint, never kept by themselves
  let stands = shows === 'busy' ? 'none' : shows;
  if (a === 'ok' && stands === 'signin') stands = 'none';
  if (a === 'ok' && stands === 'downloads' && r !== 'limited') stands = 'none';
  // at a mountpoint that lists, what stands is left as it is; at one that cannot be listed it is said again (never silence), else the busy words
  const words = stands !== 'none' ? (lists ? 'keep' : stands) : !lists ? 'busy' : 'clear';
  return { words, episode: ep, restart, by };
}
const PROBE_OUT_MAX = 1024 * 1024;   // B-323e: a probe's output bound — the old road's (execFile's default maxBuffer; past it the child was ended and the answer read no proof)
const LIVENESS = require('./mount-liveness.js');
const { SYNC_FILE } = require('./install-slot.js');   // B-bcb8 slice 2 (主开发 r5972): THAT FILE's data synced, never the machine — the tree's one helper
const SR = require('./store-read.js');
const HOLD = require('./store-read-hold.js');   // B-f276 family unit 1: mounts.json under the store-read law
const MOUNTS_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);   // lane mount-liveness: THE sweep's verdict table (PURE)
const MW = require('./mount-error-words.js');   // B-af94: a row's words BY CODE — the page words them in its language
const CACHE_PLACE = require('./vfs-cache-place.js');   // lane vfs-cache-local: where the VFS cache lives + the dirty witnesses (PURE)
const CARRY = require('./vfs-cache-carry.js');   // r15248 B (2) (lane bl-storage): which folder of it a start opens, whose storage that is of, which one the last start's is
const CACHE_CHILD = require.resolve('./server/vfs-cache-child.js');   // …read and renamed in a process of its own (_cacheAct)
// The vfsMeta walk, run in a CHILD node (never the loop, never the threadpool: 164 788 files over NFS): each file judged
// by the PURE metaVerdict (PARSED — never a grep for a spelling) → one JSON summary on stdout.
const CACHE_META_CHILD = `const fs = require('fs'), path = require('path'), { metaVerdict } = require(process.argv[1]);
const dir = process.argv[2], here = process.argv[3] || '', out = { exists: false, files: 0, dirty: 0, unread: 0, left: 0 };
let own = true;   // is the walk in the last start's folder (named by the hub; not named: every folder counts as its)
// only a TRUE absence is 'no cache' (ENOENT under a root that exists); any other stat error, a non-dir, or an absent root
// (a mount not there yet) is UNKNOWN — exists null + the code, judged dirty (verify r1 #0)
try { const st = fs.statSync(dir); out.exists = st.isDirectory() ? true : null; if (!out.exists) out.error = 'ENOTDIR'; }
catch (e) {
  if (e.code !== 'ENOENT') { out.exists = null; out.error = e.code || 'EIO'; }
  else { try { fs.statSync(path.dirname(path.dirname(dir))); } catch (e2) { out.exists = null; out.error = 'ENOENT-root'; } }
}
const walk = (d) => { let es; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { if (e.code !== 'ENOENT') out.unread++; return; }
  for (const e of es) { const p = path.join(d, e.name); if (e.isDirectory()) { walk(p); continue; } if (!e.isFile()) continue;
    out.files++; let t = null; try { t = fs.readFileSync(p, 'utf8'); } catch {} const v = t == null ? 'unread' : metaVerdict(t);
    if (v === 'dirty') { if (own) out.dirty++; else out.left++; } else if (v === 'unread') out.unread++; } };
if (out.exists && !here) walk(path.join(dir, 'vfsMeta'));
else if (out.exists) { const top = path.join(dir, 'vfsMeta'); let es = []; try { es = fs.readdirSync(top); } catch (e) { if (e.code !== 'ENOENT') out.unread++; }
  for (const n of es) { own = n === here; walk(path.join(top, n)); } }
process.stdout.write(JSON.stringify(out));`;
const PROVIDERS = require('./mount-providers/index.js');   // lane dc-mount-providers: a storage provider = its row file + one list line
/** A record's storage-provider ROW (src/mount-providers/): every per-provider fact and branch is asked of it. A module
 *  function, not a method — suites call the manager's predicates on a bare `this`. */
const UNKNOWN_BLOCK_MS = 65000;   // B-91aa: a connect probe that got no answer blocks its path until the next sweep re-checks it (the liveness table's own slowBlockMs, src/mount-liveness.js), never longer
const healthOf = (r) => (r && typeof r === 'object') ? r.health : r;   // a probe answers {health, ms} (a stub may answer the bare word)
const rowOf = (m) => PROVIDERS.rowOf(m && m.type);                 // lane cluster-presets: ONE parser for the file and the env
/** THE effective row of a record (lane mount-liveness): a CHILD mount point (parentId, no type of its own) reads its PARENT's
 *  row — a drive child resolved to the s3 default row and its daemon got `--s3-use-accept-encoding-gzip=false`. Every row
 *  read in this file goes through here (test-mount-providers' census); `x` = the manager whose records hold the parent. */
const rowFor = (x, m) => rowOf((m && !m.type && m.parentId && x?._state?.mounts?.find((r) => r.id === m.parentId)) || m);
const clusterPresets = require('./server/cluster-presets.js');              // the presets DIRECTORY's reader (the file rung, live)
const { readExact } = require('./read-exact.js');   // the hub's one counted reader
const { rcloneMountArgs, rcSocketPath, LOG_ROTATE_BYTES, cutMountSecret, httpLineOf, s3SignArgs, SIGN_BARE, dirCacheOf, cacheRow, durationMs, isUnder } = require('./mount-argv.js');   // lane mount-argv-dir-cache: THE mount argv (hub + device twin)
/** r15278: does the program sign in to GOOGLE for this record — its row's backend, or a raw record's — and did Google refuse the CLIENT? Kept by the
 *  storage's id (`_clientNo`: which sentence a refusal gets, `_accessErrorMsg`), said once in the journal; another answer forgets it. A module
 *  function: suites call the checks on a bare `this` */
const googleClient = (x, m) => { const t = rowFor(x, m).rcloneType || (m.parentId ? x._connOf(m) : m).rcloneType; return !!t && PROVIDERS.rows.some((r) => r.rcloneType === t && r.oauth === 'google'); };
const clientRefused = (x, m, said) => {
  const w = CLIENT_REFUSED.exec(said);
  if (!w || !googleClient(x, m)) { x._clientNo?.delete(m.id); return false; }
  if (!x._clientNo?.has(m.id)) console.warn(`[mounts] ${m.id}: Google refused this storage's OAuth client (${w[0]}) — another client is needed, a new sign-in with the same one changes nothing`);
  (x._clientNo ??= new Set()).add(m.id);
  return true;
};
/** 主开发 r19000: WHERE THE LOG OF A STORAGE'S LAST START LIES: the folder its record names (`logAt`, MountManager._logPlace), else the data folder's own. The place beside the caches is
 *  one that several hubs of this machine share, and a process that holds a storage's log is taken for that storage's program (_logOwners): so each data folder has a folder of its own
 *  there (`logMark`), and one that a copied record names for another data folder is not this hub's by its log. Module functions: suites read a log on a bare `this` */
const logMark = (x) => (x._logMark ??= 'logs-' + crypto.createHash('sha256').update(path.resolve(x.dataDir)).digest('hex').slice(0, 12));
const logHome = (x, m) => (m && m.logAt && path.basename(m.logAt) === logMark(x) ? m.logAt : x._logDir);
/** 主开发 r19000 / r19047: LISTINGS KEPT A DAY REST ON THE PROGRAM'S OWN QUESTION FOR CHANGES, once a minute, and there are two of which that question never tells (a row that names
 *  `dirCache.stale`: OneDrive). (1) Its place in the vendor's list of changes may be one that the vendor has forgotten: it is refused at every question then, for as long as the program runs, and
 *  says so nowhere. Such a place grows old only while nobody can ask, and then the hub's half-hour check has no answer either: a silence before a good word that is longer than the row's
 *  bound ⇒ the listings are not trusted (`stale` in the record) until the program's next start, which asks for a new place. `heardAt`, the last good word, is kept in the record too, for the
 *  program outlives the hub (written at most every ten minutes). (2) A folder that somebody shared lies on another drive (farFolders). What is done about both: _forgets.
 *  `start`: a program of this hub's was started, or came up (one whose start was never answered is known by that alone). A module function: suites call the checks on a bare `this` */
const HEARD_STEP_MS = 10 * 60e3, staleMs = (x, m) => durationMs(dirCacheOf(cacheRow(rowFor(x, m), m.parentId ? x._connOf?.(m) : m)).stale) || 0;
const heard = (x, m, { start = false, listing = null, deep = false } = {}) => {
  const bound = staleMs(x, m); if (!bound) return;
  const now = x._nowMs ? x._nowMs() : Date.now(), silent = now - (Number(m.heardAt) || now), was = !!m.stale;
  if (start) { delete m.stale; x._forgetNext?.delete(m.id); }
  else if (silent > bound && !was) { m.stale = true; console.warn(`[mounts] mount ${m.id}: nobody here had a good word from its vendor for ${Math.round(silent / 3600e3)} h — what its program keeps of its folders is dropped once an hour, until its next connect`); }
  if (start || !m.heardAt || !!m.stale !== was || silent >= HEARD_STEP_MS || silent < 0) { m.heardAt = now; x._save?.(); }
  if (!start) x._forgets?.(m, listing, deep).catch(() => { });
};
/** Which entries of a listing (`lsf --format ip`: the number, «;», the path) lie on another drive than the storage's own → { all, dirs }; `all` of an empty one too. A number begins with its drive's, and an entry that stands for
 *  a folder of somebody else's has that one's (the pin's backend/onedrive/api/types.go, GetID); one drive's is written with other letters, or a nought in front, here and there */
const farFolders = (listing, own) => {
  const drive = (s) => String(s || '').toLowerCase().replace(/^0+/, ''), mine = drive(own), rows = mine ? String(listing || '').split('\n').filter((l) => l.includes(';')) : [];
  const far = rows.map((l) => [l.slice(0, l.indexOf(';')), l.slice(l.indexOf(';') + 1)]).filter(([n]) => n.includes('#') && drive(n.slice(0, n.indexOf('#'))) !== mine);
  return { all: !!mine && listing !== null && (far.length ? far.length === rows.length : !String(listing).trim()), dirs: far.filter(([, p]) => p.endsWith('/')).map(([, p]) => p.slice(0, -1)) };
};
/** r16266: does this storage's ROW offer Re-authorize — the page's own test (src/mount-error-words.js offersReauth) on what the row carries (a child's: its parent's) */
const offersReauth = (x, m) => MW.offersReauth(rowFor(x, m).client?.driveReauth, m.parentId ? x._connOf(m) : m);
/** B-b8a3's follow (主开发 r15060): HOW AN S3 STORAGE's REQUESTS ARE SIGNED — THE ONE PLACE every road that runs the program on such a
 *  storage asks (its mount, the question at its start, the access check, the read check, the root probe, the agents' direct door): a
 *  road that forgot one of the two cells failed behind a proxy that rewrites a signed header while the mount beside it worked.
 *  `isS3`: is this record's backend rclone's s3 (a child: its parent's)? `signFlags`: the flags, for a program that knows them; `bare` (the
 *  newer one, src/mount-argv.js) as its latest start was given it (_bareStart) — a record no start was noted of keeps no folder: given.
 *  `signingOf`: the kept verdict written into `env` (_rcloneFor's; V2) + the flag → the argv words, [] for any other backend. The flag's
 *  check reads the help text, so a road awaits `signReady` first. */
const isS3 = (x, m) => !!rowFor(x, m).s3Backend?.(m.parentId ? x._connOf(m) : m);
const signReady = (x, m) => (isS3(x, m) ? x._rcloneFlagsReady() : Promise.resolve(true));
const bareNow = (m) => !m.cacheNote || CARRY.bareOf(m.cacheNote, { mounted: false });
/** THE LAST START's CACHE FOLDER, for a start of the storage `of` (src/vfs-cache-carry.js whoseOf) → {name, ok}: `ok` = its name is proven and it held
 *  that very storage, so it may be handed on; `other` = it held a storage known to be another one, apart from one not known (主开发 r15372 (f)). `names`
 *  prove a start not looked at yet; no note ⇒ `was`, the name today's record gave it */
const lastFolder = (note, of, was, names = null) => {
  if (!note) return { name: was, ok: true };
  const up = note.next && note.next.up ? note.next : null, by = up ? { ...(names ? CARRY.madeBy({ name: up.name, before: up.before, names }) : { name: up.name, sure: false }), of: up.of } : note;
  const known = !!by.of && !!of;
  return { name: by.name || null, ok: !!by.sure && known && by.of === of, other: known && by.of !== of };
};
const KEPT_NAME = { unread: 'the folders in it were not read', both: 'a folder of this start\'s name stands beside the last start\'s', older: 'the folder a start without the new switch opens stands there, and it is not known to be the last start\'s', unknown: 'the folder of its last start, or whose storage it held, is not known for certain' };   // handOn's words, for the journal
const signFlags = (x, m, bare = bareNow(m)) => s3SignArgs({ s3: isS3(x, m), bare, hasFlag: (f) => x._rcloneSupportsAcceptEncodingFlag() && (f !== SIGN_BARE || x._rcloneHasFlag(f)) });
const signingOf = (x, m, env, bare) => { if (m.v2Auth && isS3(x, m) && verdictHere(m, env)) env.RCLONE_CONFIG_VS_V2_AUTH = 'true'; return signFlags(x, m, bare); };
/** …and WHERE a verdict was given: the server address and region the program is handed (a folder's: its parent's; a raw record's: its
 *  parameters), as a short digest — never the address, and a name, a password or a key inside one is cut before it is digested.
 *  `verdictHere`: is the kept verdict this address's (a record of before the digest: yes, until it is asked)? No road uses another's. */
const verdictHere = (m, env) => !m.v2At || m.v2At === signedAt(env);
const signedAt = (env) => crypto.createHash('sha256').update(String(env.RCLONE_CONFIG_VS_ENDPOINT || '').replace(/^([a-z][\w+.-]*:\/\/)?[^/]*@/i, '$1').replace(/[?#].*$/, '') + '\n' + String(env.RCLONE_CONFIG_VS_REGION || '')).digest('hex').slice(0, 12);
const SIGN_REFUSED = /SignatureDoesNotMatch/i;   // the storage's word for a signature that is not the one of the request as it arrived: a proxy on the way, or a wrong secret key — never «no access»
const V2_REFUSED = /SignatureDoesNotMatch|SignatureVersionNotSupported|not supported/i;   // …and for V2: its signature, or V2 itself, is not taken there (round 408: a busy server's word, or «no access», is neither)
/** BOTH FORMS REFUSED (round 408's MUST): the program and the address of a start whose V4 signature AND V2 were refused — no verdict, yet
 *  proof enough for the access check that THIS program is refused there (a share's key changed at its server). On the record: a storage is
 *  adopted after a restart of the hub with no start. */
const refusedBoth = (prog, at) => `${prog} ${at}`;
/** WHOSE WORD A VERDICT IS: one program's in ONE FORM of signing (主开发 r15350's cure): with the newer switch it may call a storage fine that
 *  the same program refuses without it, so a verdict of the other form is asked again as another program's is */
const progAs = (prog, bare) => (prog && bare ? `${prog} bare` : prog);
const { ensureSocketDir } = require('./sock-path.js');

const SHARE_PREFIX = 'vibespace-share:v1:';
const CEPHMOUNT_PREFIX = 'vibespace-cephmount:v1:';

/** lane vault-contents-window r2: what a sealed field answers outside the page's reveal window (never a character of it). */
const VAULT_MASK = '••••••••';
/** THE WRITE-ONLY LAW (lane ui-controls-and-bugs; 主开发's ruling 2026-11-13 — the walk found the storage Edit dialog showing a
 *  Drive record's OAuth token in an edit box): a storage record's SECRET bytes never travel to the page — not to the owner's
 *  cookie, inside the vault's reveal window or out of it. A secret is what the record SEALS: every `<cell>Enc` (the OAuth token,
 *  a client secret, an S3 secret key / session token, a WebDAV / SFTP password, a bearer token, a Ceph secret); a raw rclone
 *  record seals EVERY parameter, and there every parameter is a secret but the PLAIN ones (SECRET_PARAM, below). config() drops
 *  them, names the ones the record HOLDS in `held` and every write-only parameter field in `secretParams`; the dialog
 *  says «已保存» with an empty «替换…» (the OAuth token: «已授权» beside its Re-authorize door). Everything else stays readable. */
// THE rclone PARAMETER TABLE — DENY BY DEFAULT (主开发's closure 2026-11-13: «a raw parameter is secret unless its name is on an
// explicit allow-list of plain names kept in ONE table»). Every option a provider of this tree writes has its row here, plain or
// secret — scripts/test-write-only-secrets.mjs ② reads the options from the providers, and a new one with no row is red. A name
// with NO row (what the owner typed into a raw record) is a SECRET, whatever its value or its ending.
const RCLONE_PARAMS = Object.freeze({
  // plain: what kind, where, who, how big, which switch — never a credential
  type: 'plain', provider: 'plain', vendor: 'plain', drive_type: 'plain', env_auth: 'plain', region: 'plain', location: 'plain', location_constraint: 'plain',
  endpoint: 'plain', url: 'plain', host: 'plain', port: 'plain', user: 'plain', username: 'plain', account: 'plain', tenant: 'plain', domain: 'plain',
  bucket: 'plain', container: 'plain', scope: 'plain', acl: 'plain', bucket_acl: 'plain', object_acl: 'plain', storage_class: 'plain', server_side_encryption: 'plain',
  chunk_size: 'plain', upload_cutoff: 'plain', copy_cutoff: 'plain', upload_concurrency: 'plain', list_chunk: 'plain', encoding: 'plain', auth_version: 'plain',
  path: 'plain', dir: 'plain', root: 'plain', remote: 'plain', shell_type: 'plain',
  team_drive: 'plain', drive_id: 'plain', root_folder_id: 'plain', shared_with_me: 'plain', client_id: 'plain', access_key_id: 'plain', key_file: 'plain',
  token_url: 'plain', auth_url: 'plain',
  force_path_style: 'plain', no_check_bucket: 'plain', v2_auth: 'plain', key_use_agent: 'plain', ask_password: 'plain', client_credentials: 'plain',
  // secret: the tree's own credential options — decided here, never left to the default
  token: 'secret', client_secret: 'secret', pass: 'secret', secret_access_key: 'secret', session_token: 'secret', bearer_token: 'secret',
});
// …and a VALUE that is a CREDENTIAL URL is a secret whatever its row (the closure: rclone's http backend authenticates by
// `url = https://user:pass@host`, a webdav url / an S3 endpoint / sia's api_url the same; a signed query carries its key):
// a URL with userinfo, or a query naming a signature, a token or a key
const CREDENTIAL_QUERY = /^(sig|signature|x-amz-signature|x-amz-credential|x-amz-security-token|x-goog-signature|x-goog-credential|token|access_token|auth|key|api_key|apikey|password|pass|secret)$/i;
const CREDENTIAL_URL = (value) => {
  let u; try { u = new URL(String(value == null ? '' : value).trim()); } catch { return false; }
  return !!(u.username || u.password) || [...u.searchParams.keys()].some((k) => CREDENTIAL_QUERY.test(k));
};
const PLAIN_PARAM = (name, value) => RCLONE_PARAMS[String(name).toLowerCase()] === 'plain' && !CREDENTIAL_URL(value);
const SECRET_PARAM = (name, value) => !PLAIN_PARAM(name, value);
function writeOnly(out, m) {
  const held = [], secretParams = [];
  for (const [k, v] of Object.entries(m)) {
    if (!/Enc$/.test(k) || typeof v !== 'string') continue;   // a sealed CELL (the bags below are objects)
    const name = k.slice(0, -3);
    delete out[name];
    if (v) held.push(name);
  }
  for (const [bag, pre] of [['params', 'param:'], ['extraParams', 'extraParams:']]) {
    const b = out[bag];
    if (b && typeof b === 'object') for (const p of Object.keys(b)) if (SECRET_PARAM(p, b[p])) { secretParams.push(pre + p); if (b[p]) held.push(pre + p); b[p] = ''; }   // the key stays (its field), never its value
  }
  if (held.length) out.held = held;
  if (secretParams.length) out.secretParams = secretParams;   // which parameter fields are write-only (the page draws them so)
  return out;
}
/** B-bcb8 slice 2 (主开发 r5972, lane lg-remote-hardening): the mount program's cached copy takes its new name only after ITS data is
 *  synced (install-slot.js SYNC_FILE: that file's data, never the machine's; a machine whose sync has no data-only form makes none,
 *  said) — moved bare, a power loss could leave it EMPTY under the name every later start uses, and the copy is never made again (the
 *  prune runs only after a copy lands): every mount of the person's would fail until the file is removed. A failed sync moves nothing
 *  (the network path stands; the retry after FASTBIN_RETRY_MS, as for a failed copy). PURE.
 *  主开发 r6064's two smalls: (1) a copy, sync or move that FAILS removes its half-made file (else one more stayed beside the cached
 *  copy for each hub process number); (2) the three paths are never in the script's text — they are the shell's own positional words
 *  ($1 the program, $2 the half-made copy, $3 the cache name; fastBinCopyArgv), so no character of a path is ever read as shell. */
function fastBinCopyScript() {
  return `${SYNC_FILE}; cp -- "$1" "$2" && chmod 755 -- "$2" && sync_file "$2" && mv -- "$2" "$3" || { rm -f -- "$2"; exit 1; }`;
}
/** execFile('sh', …)'s argv: the script, its $0, then the three paths as positional words (never written into the script). PURE. */
function fastBinCopyArgv(binPath, tmp, cached) { return ['-c', fastBinCopyScript(), 'vs-fastbin', String(binPath), String(tmp), String(cached)]; }

class MountManager {
  constructor({ dataDir, broadcast, getSetting, storeWriter = null }) {
    this._storeWriter = storeWriter;   // B-574d «mounts-and-forwards» (主开发 r4751 / r4758 / r4796, lane nl-mounts): the store writer mounts.json is written by (a suite's; else the process's)
    // Gmail-as-a-folder engine (2.134.0) — lazy so plain deployments pay nothing
    const { GmailSync } = require('./gmail-sync');
    this.gmail = new GmailSync({ presets: () => MountManager.drivePresets(), onProgress: () => this._notify(), onClientProven: async (id, client, rt) => { try { if (!(await dataAnswers(this))) return; const m = this._state.mounts.find((x) => x.id === id); if (m && rt && MountManager._rtOf(this._dec(m.tokenEnc)) === rt) this._adoptClient(m, client); } catch { } } });   // B-e40d: adopted only while the record holds the token that refreshed
    this.dataDir = dataDir;
    this.broadcast = broadcast || (() => {});
    this._getSetting = getSetting || (() => undefined);
    this._file = path.join(dataDir, 'mounts.json');
    this._keyFile = path.join(dataDir, '.mounts-key');
    // decision 24: mounts keeps ITS OWN key file, byte-for-byte; THE KEY-FILE LAW (lane key-file-law-stores): a key is
    // minted only while mounts.json (and the state in memory) holds no ciphertext — else `key-missing`, the rows say restore
    this._box = secretBox(this._keyFile, { hasCiphertext: () => holdsCiphertext({ files: [this._file], values: [this._state] }) });
    this._logDir = path.join(dataDir, 'mount-logs');
    this.mountBase = process.env.VIBESPACE_MOUNT_BASE || path.join(os.homedir(), 'vibespace-mounts');
    this._state = { mounts: [], shares: [] };
    this._errors = new Map(); // id -> last mount error line
    this._load();
    if (!this._hold.held()) this._maybeImportEnvStorage();   // held: the env import (it saves) waits for the read — _lifted runs it
    void this._lookProg();   // where the program is: the first look, beside the hub's start
  }

  // One-time migration: VIBESPACE_S3_* env → persisted config. Runs only when
  // no myStorage config exists yet; afterwards the in-app config is canonical
  // (edit/remove in the UI, included in export/import).
  _maybeImportEnvStorage() {
    // CephFS takes precedence over S3 when both are provisioned (the all-flash
    // storage REPLACES the slow RGW S3 — user directive). Handled first so a
    // deployment that switched from VIBESPACE_S3_* to VIBESPACE_CEPHFS_* imports
    // the new backing and (if it deleted the S3 mount) doesn't re-import S3.
    this._maybeImportEnvCephfs();
    // One-time migration of VIBESPACE_S3_* → a normal S3 mount (auto-mounted).
    // Storage is now ONE flat list of connections — no special "My storage"
    // slot. Legacy state.myStorage (from earlier builds) also migrates here.
    const e = process.env;
    const legacy = this._state.myStorage; // earlier-build config
    const src = legacy
      ? { endpoint: legacy.endpoint, bucket: legacy.bucket, prefix: legacy.prefix || '', accessKey: legacy.accessKey, secretKey: this._dec(legacy.secretKeyEnc) }
      : (e.VIBESPACE_S3_ENDPOINT && e.VIBESPACE_S3_BUCKET && e.VIBESPACE_S3_ACCESS_KEY)
        ? { endpoint: e.VIBESPACE_S3_ENDPOINT, bucket: e.VIBESPACE_S3_BUCKET, prefix: e.VIBESPACE_S3_PREFIX || '', accessKey: e.VIBESPACE_S3_ACCESS_KEY, secretKey: e.VIBESPACE_S3_SECRET_KEY || '' }
        : null;
    // Import by SIGNATURE, not a one-shot flag (2.106.3): the old boolean
    // burned on the very FIRST boot even with no env set, so a managed
    // instance that gained VIBESPACE_S3_* later (helm upgrade) never imported.
    // Now: import whenever the env's endpoint|bucket|prefix differs from the
    // last import — a user-deleted mount stays deleted (same signature), a
    // changed provisioning re-imports.
    const sig = src ? (src.endpoint + '|' + src.bucket + '|' + (src.prefix || '')) : '';
    const already = this._state._envImportedSig !== undefined
      ? this._state._envImportedSig
      : (this._state._envImported ? sig : undefined); // legacy flag: treat current env as imported ONLY if it predates the signature scheme AND a my-storage mount exists
    this._state._envImported = true; // kept for downgrade compat
    const hasMyStorage = this._state.mounts.some(m => m.origin === 'my-storage');
    if (!src || (already === sig && (hasMyStorage || this._state._envImportedSig !== undefined))) {
      this._state._envImportedSig = already !== undefined ? already : '';
      this._save(); return;
    }
    this._state._envImportedSig = sig;
    if (!hasMyStorage) {
      try {
        const id = this.add({ type: 's3', origin: 'my-storage', name: 'My storage', mode: 'rw', ...src });
        const m = this._state.mounts.find(x => x.id === id);
        if (m) m.desired = 'mounted'; // restore() connects it on boot
      } catch {}
    }
    delete this._state.myStorage;
    this._save();
  }

  // Env-provisioned all-flash CephFS as "My storage" (deployment-managed).
  // Signature-gated like the S3 import: a helm change re-imports, a user
  // delete stays deleted (same sig). Precedence: if a cephfs my-storage
  // exists, the S3 import below no-ops (hasMyStorage true).
  _maybeImportEnvCephfs() {
    const e = process.env;
    if (!e.VIBESPACE_CEPHFS_MONS || !e.VIBESPACE_CEPHFS_SECRET) return;
    const path0 = e.VIBESPACE_CEPHFS_PATH || '/';
    const sig = 'cephfs|' + e.VIBESPACE_CEPHFS_MONS + '|' + path0;
    // Self-heal on EVERY boot: an env-provisioned CephFS "My storage" must
    // always want to be mounted (the user can't un-provision it — only
    // unmount transiently). This also covers the one-shot where a prior boot
    // (e.g. running the pre-cephfs code, or an import race) left it unmounted.
    const cephMs = this._state.mounts.find(m => m.origin === 'my-storage' && rowFor(this, m).replacesMyStorage);
    if (cephMs && cephMs.desired !== 'mounted') { cephMs.desired = 'mounted'; this._save(); }
    if (this._state._cephImportedSig === sig) return;
    const hadMyStorage = this._state.mounts.some(m => m.origin === 'my-storage');
    // A prior S3 my-storage is REPLACED by cephfs (user directive) — unmount
    // + drop it so the flash mount takes the "My storage" slot.
    if (!hadMyStorage || !this._state.mounts.some(m => m.origin === 'my-storage' && rowFor(this, m).replacesMyStorage)) {
      for (const old of this._state.mounts.filter(m => m.origin === 'my-storage' && !rowFor(this, m).replacesMyStorage)) {
        try { this.unmount(old.id); } catch {}
        this._state.mounts = this._state.mounts.filter(x => x.id !== old.id);
      }
      try {
        const id = this.add({
          type: 'cephfs', origin: 'my-storage', name: 'My storage', mode: 'rw',
          cephMonHosts: e.VIBESPACE_CEPHFS_MONS,
          cephFsName: e.VIBESPACE_CEPHFS_NAME || 'cephfs',
          cephPath: path0,
          cephUser: e.VIBESPACE_CEPHFS_USER || 'admin',
          cephSecret: e.VIBESPACE_CEPHFS_SECRET,
        });
        const m = this._state.mounts.find(x => x.id === id);
        if (m) m.desired = 'mounted'; // restore() connects it on boot
      } catch {}
    }
    this._state._cephImportedSig = sig;
    // Mark S3 as "already imported" to this sig so the S3 path won't re-add it.
    this._save();
  }

  // ── My storage config (in-app, canonical) ──

  getMyStorageConfig({ redact = true } = {}) {
    const c = this._state.myStorage;
    if (!c) return null;
    return {
      endpoint: c.endpoint, bucket: c.bucket, prefix: c.prefix || '',
      accessKey: c.accessKey,
      secretKey: redact ? undefined : this._dec(c.secretKeyEnc),
      importedFromEnv: !!c.importedFromEnv,
      configured: this._state.mounts.some(m => m.origin === 'my-storage'),
    };
  }

  setMyStorageConfig({ endpoint, bucket, prefix, accessKey, secretKey }) {
    this._hold.refuse('changing the storage settings');
    if (!endpoint || !bucket || !accessKey) throw new Error('endpoint, bucket and accessKey required');
    const prev = this._state.myStorage;
    // secretKey omitted on edit = keep the existing one
    const enc = secretKey ? this._enc(secretKey) : prev?.secretKeyEnc;
    if (!enc) throw new Error('secretKey required');
    this._state.myStorage = {
      endpoint: String(endpoint), bucket: String(bucket),
      prefix: String(prefix || '').replace(/^\/+|\/+$/g, ''),
      accessKey: String(accessKey), secretKeyEnc: enc,
      importedFromEnv: false, updatedAt: Date.now(),
    };
    this._save({ now: true, why: 'the storage settings' });
    this._afterSave(() => this._notify(), 'the storage settings');   // B-574d S-mounts: its broadcast rides the landing
  }

  // ── Import an rclone config file (rclone.conf) ──
  // Users who already configured remotes elsewhere (`rclone config`) can paste
  // the whole file. It's INI: [remote-name] then key = value lines. We turn
  // each [section] into a preview the UI lists; the user picks which to import
  // and each becomes a custom 'rclone' mount (all values encrypted at rest).
  static parseRcloneConf(text) {
    const remotes = [];
    let cur = null;
    for (const raw of String(text || '').split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith('#') || line.startsWith(';')) continue;
      const sec = line.match(/^\[([^\]]+)\]$/);
      if (sec) { cur = { name: sec[1].trim(), type: '', params: {} }; remotes.push(cur); continue; }
      if (!cur) continue;
      const eq = line.indexOf('=');
      if (eq < 0) continue;
      const k = line.slice(0, eq).trim();
      const v = line.slice(eq + 1).trim();
      if (k === 'type') cur.type = v;
      else if (k) cur.params[k] = v;
    }
    // Flag wrapping backends (crypt/alias/combine/union/chunker) — they
    // reference ANOTHER remote (a `remote =`/`upstreams =` value), which our
    // single-remote env model can't resolve. The UI greys these out.
    const WRAPPERS = new Set(['crypt', 'alias', 'combine', 'union', 'chunker']);
    return remotes.filter(r => r.type).map(r => ({
      ...r,
      wraps: WRAPPERS.has(r.type) || !!r.params.remote || !!r.params.upstreams,
    }));
  }

  /** Add a mount from one parsed rclone.conf remote (custom 'rclone' type). */
  addFromRcloneRemote(remote, { mode = 'rw', name } = {}) {
    // Google Drive remotes import as the native `drive` type (unified); add()
    // does the param→field normalization.
    return this.add({
      type: 'rclone', origin: 'rclone-conf',
      name: name || remote.name,
      rcloneType: remote.type,
      params: remote.params || {},
      mode,
    });
  }

  // ── rclone binary resolution + one-click install ──
  // Non-engineers shouldn't need a terminal: if rclone isn't on PATH we can
  // download the official static binary into data/bin (pinned to a version
  // we've verified end-to-end). It is on aws-sdk-go-v2 already (the vendor
  // moved to it at 1.68): what it does through a proxy that rewrites a signed
  // header is measured by scripts/test-mount-s3-proxy-sign.mjs (B-b8a3).
  // v1.65.2 → v1.69.3 (2.368.8, real incident): Microsoft's migrated consumer
  // OneDrive rejects 1.65.2's download path with "unauthenticated" on EVERY
  // file read while listings/uploads/token-refresh all work — A/B against the
  // live account: 1.65.2 fails, 1.69.3 and 1.75.0 both download fine.
  // v1.69.3 → v1.76.1 (2026-12-22, the owner's choice): src/rclone-pin.js says why.
  static RCLONE_PARAMS = RCLONE_PARAMS;   // THE table (the census reads every provider option against it)
  static SECRET_PARAM = SECRET_PARAM;   // the census (scripts/test-write-only-secrets.mjs) reads the law from here
  // 主开发 r10320 / r10322: THE PIN LIVES IN src/rclone-pin.js, with the vendor's digest of every zip either installer
  // may fetch; a paired machine's install reads the same place
  static RCLONE_PIN = RCLONE_PIN_MOD.VERSION;

  /** WHERE THE PROGRAM IS: remembered, never asked of a disk here (主开发 r18809: the hub's own copy lies on the drive with its data, and every
   *  probe, connect and page read came through a look at that drive on the hub's thread). The hub's own copy, else the PATH's; the hub's own
   *  path while the first look is not home. */
  rcloneBin() { return this._prog ? this._prog.use : path.join(this.dataDir, 'bin', 'rclone'); }

  /** ONE LOOK for it, beside the loop: at the hub's start, every PROG_EVERY_MS by the sweep, at once after the hub's own install, and once behind a start
   *  that did not find it (runProg). So a copy laid there or taken away by hand is met within minutes. → true: the hub's own copy is there ·
   *  false: it is not · null: no answer, and what is remembered stands. */
  _lookProg() {
    this._progAt = Date.now();
    return waited(oneOut(this, 'prog', async () => {
      const gen = this._progGen = (this._progGen || 0) + 1, own = path.join(this.dataDir, 'bin', 'rclone');
      const st = await fs.promises.stat(own).catch((e) => { if (NOT_THERE.has(e && e.code)) return null; throw e; });
      const use = st ? await this._fastBin(own, st) : 'rclone', key = st ? `${st.size}-${Math.floor(st.mtimeMs)}` : 'path';
      if (this._progGen !== gen) return null;   // the hub's own install landed meanwhile, or a later look: this one saw what was before
      if (this._prog && this._prog.key && this._prog.key !== key) this._newProgram();
      this._prog = { use, own: !!st, key };
      return !!st;
    }, this.dataDir).catch(() => null), null);
  }

  /** Another program than the one that was asked: what was learnt from the old one is forgotten */
  _newProgram() {
    this._rcloneAEFlag = undefined; // re-probe flags with the new binary
    this._rcloneFlagsHelp = undefined; this._rcloneFlagsGen = (this._rcloneFlagsGen || 0) + 1; this._rcloneFlagsAsk = null; this._rcloneFlagsUnsaid = false; this._rcloneFlagsTimeouts = 0; /* r6233: a new binary's count starts afresh */
    this._fastBinFailedAt = 0;
    this._toolsGen = (this._toolsGen || 0) + 1; this._tools?.delete('rclone');   // B-323e: the kept answer was about the old binary
  }

  // EXEC from a network/FUSE filesystem demand-pages the whole binary through
  // the mount on EVERY run — the 57MB pinned rclone measured ~22s wall per
  // invocation on an NFS-hosted workspace (419 major faults; page cache does
  // not persist through FUSE) vs 0.06s from local disk. Copy the binary ONCE
  // to a machine-local cache keyed by (size, mtime) and exec that instead.
  // A part of the look (_lookProg), its `st` the stat just taken.
  async _fastBin(binPath, st) {
    if (process.platform !== 'linux' || !(await this._onNetworkFs(binPath))) return binPath;
    const cacheDir = path.join(os.homedir(), '.cache', 'vibespace');
    const cached = path.join(cacheDir, `rclone-${st.size}-${Math.floor(st.mtimeMs)}`);
    if (await fs.promises.stat(cached).then(() => true, () => false)) return cached;
    // Copy in a CHILD process — 57MB over slow network storage is seconds
    // to tens of seconds. This look still answers the network path (one slow
    // exec); the look behind the copy finds the cache. One copy at a time, a
    // failed one not again before FASTBIN_RETRY_MS (B-323e).
    if (this._fastBinCopying || (this._fastBinFailedAt && Date.now() - this._fastBinFailedAt <= FASTBIN_RETRY_MS)) return binPath;
    this._fastBinCopying = true;
    try { await fs.promises.mkdir(cacheDir, { recursive: true }); }
    catch { this._fastBinCopying = false; this._fastBinFailedAt = Date.now(); return binPath; }
    const tmp = `${cached}.tmp-${process.pid}`;
    execFile('sh', fastBinCopyArgv(binPath, tmp, cached), { timeout: 180000 }, (err) => {   // r6064: the paths as the shell's positional words
      this._fastBinFailedAt = err ? Date.now() : 0;
      if (err) { this._fastBinCopying = false; return; }
      fs.promises.readdir(cacheDir).then((fsHere) => Promise.all(fsHere.filter((f) => f.startsWith('rclone-') && f !== path.basename(cached)).map((f) => fs.promises.unlink(path.join(cacheDir, f)))))   // prune superseded copies
        .catch(() => {}).finally(() => { this._fastBinCopying = false; void this._lookProg(); });
    });
    return binPath;
  }

  /** True when the path lives on a network-ish filesystem (fuse/nfs/cifs/…). */
  async _onNetworkFs(p) {
    try {
      const rp = await fs.promises.realpath(p);
      let best = null, bestLen = -1;
      for (const line of (await fs.promises.readFile('/proc/mounts', 'utf-8')).split('\n')) {
        const [, mp, fstype] = line.split(' ');
        if (!mp) continue;
        if ((rp === mp || rp.startsWith(mp.endsWith('/') ? mp : mp + '/')) && mp.length > bestLen) {
          best = fstype; bestLen = mp.length;
        }
      }
      return !!best && /^(fuse|nfs|cifs|smb|sshfs|9p|ceph|afs)/.test(best);
    } catch { return false; }
  }

  /** B-323e: is rclone there? Asked of THE STARTER (`rclone version`, 5 s) and KEPT — never a synchronous fork of the hub per
   *  Storage-panel read (each read held the loop the child's whole run; the panel re-reads at every mounts / hosts broadcast).
   *  → true · false · null (no answer: a dead or slow starter — the panel then offers no install; nothing is kept). */
  async rcloneAvailable() {
    await placeKnown(this);
    if (!this._prog && this._outs && this._outs.prog) return null;
    const at = this.rcloneBin(), has = await this._toolKnown('rclone', at, ['version'], 5000);
    if (has !== false || (await this._lookProg()) === null || this.rcloneBin() === at) return has;   // a «no» looks where the program is once more: laid there by hand, it is met at this very read
    this._tools?.delete('rclone');
    return this._toolKnown('rclone', this.rcloneBin(), ['version'], 5000);
  }

  /** B-323e: a program's presence (`<bin> <argv>` exits 0), asked of THE STARTER and kept for the process: a yes for good, a
   *  no asked again at most once a minute (a hand install is seen), an install drops both (the generation). One ask at a
   *  time; no answer keeps nothing and answers null. */
  _toolKnown(key, bin, argv, timeoutMs, { fresh = false } = {}) {
    const known = (this._tools = this._tools || new Map()), c = known.get(key);
    if (c && c.v === true) return Promise.resolve(true);
    if (c && c.v === false && !fresh && Date.now() - c.at < 60000) return Promise.resolve(false);
    if (c && c.ask) return c.ask;
    const gen = this._toolsGen || 0;
    const ask = require('./server/child-starter').childStarter().run(bin, argv, { timeoutMs, env: serviceEnv(process.env), envAdd: { PATH: process.env.PATH || '' } })   // resolved on the hub's PATH, as the direct start resolved it (B-e783's meeting); the starter's old road gets the service env, never the hub's whole env (its read)
      .then((r) => {
        if (!r || r.unknown || r.timedOut) return null;   // no answer, or slower than its bound: no proof either way, nothing kept
        const v = r.code === 0;
        if ((this._toolsGen || 0) === gen) known.set(key, { v, at: Date.now() });
        return v;
      }, () => null)
      .finally(() => { const e = known.get(key); if (e && e.ask === ask) { if (e.v === undefined) known.delete(key); else known.set(key, { v: e.v, at: e.at }); } });
    known.set(key, { ...(c || {}), ask });
    return ask;
  }

  /** THE ONE INSTALL of the hub's own copy (data/bin/rclone), at the pin (主开发 r10320): fetched into a fresh folder BESIDE the old
   *  copy, PROVEN before it is run — its SHA-256 against the vendor's published digest carried in src/rclone-pin.js — unpacked THERE,
   *  ASKED ITS VERSION THERE (r15229 (2)), then moved into place by ONE rename: a daemon running the old copy keeps its own image, a start never meets a missing or a
   *  half-written program, and a mismatch (or any failure) keeps the old copy and says why. `pin` is the one place (a leg hands its own). */
  async installRclone({ pin = RCLONE_PIN_MOD, runs } = {}) {
    // 主开发 r10398 (1): THE ROW's LINE IS THE INSTALL's OWN — whichever road installed (the boot self-heal, or a person's press of
    // «Install rclone» on the page: the route calls this), a landed install clears it and a failed one says its reason on it. `runs`:
    // the program that runs instead (the self-heal's older copy, or none); unsaid (the press), the line's own, else none
    // 主开发 r10520 (1): ONE INSTALL IN FLIGHT — a second caller (a person's press during the boot's self-heal, or the reverse) JOINS it,
    // so two installs never run side by side; and A FAILED INSTALL NEVER WRITES OVER A PROGRAM THAT STANDS: an install that landed in
    // this hub's life is the pin standing — a later failure keeps the line cleared
    if (this._installing) return this._installing;
    const run = (async () => {
      try { const r = await this._installRcloneWork({ pin }); this._pinLanded = true; this._pinSay(null); return r; }
      catch (e) { if (!this._pinLanded) this._pinSay({ runs: runs !== undefined ? runs : (this._pinNote ? this._pinNote.runs : null), pin: pin.VERSION, why: String((e && e.message) || e) }); throw e; }
    })();
    this._installing = run;
    try { return await run; } finally { if (this._installing === run) this._installing = null; }
  }

  async _installRcloneWork({ pin }) {
    const os = pin.osOf(process.platform === 'darwin'), arch = pin.hubArch(process.arch);
    const binDir = path.join(this.dataDir, 'bin'), there = await fs.promises.readdir(binDir).catch(() => []);
    const kept = there.includes('rclone') ? 'the old copy is kept' : 'it was not installed';   // how a refusal below that judges the program ends (a first install keeps nothing); a download, an unzip or an address that failed says its own words alone
    // r10398 (2): a kind with no row is refused by name, nothing fetched (it used to take the amd64 zip and rename it over a working copy)
    if (!arch) throw new Error(`this machine's kind «${process.arch}» has no download of the pinned program — nothing fetched, ${kept}`);
    const ver = pin.VERSION, file = pin.zipName(os, arch), want = pin.sumOf(file);
    if (!want) throw new Error(`no published digest is carried for ${file} — nothing fetched, ${kept}`);
    await fs.promises.mkdir(binDir, { recursive: true });
    // r10398 (4): a dead install's fresh folders (a kill between their making and the finally below) are swept here — only those older
    // than the pin's STALE_STAGE_MS: no live install's folder is that old (the fetch is bounded at 120 s, the unpack at 30 s, the ask at 60 s)
    for (const d of there) {
      if (!d.startsWith('.rclone-new-')) continue;
      const st = await fs.promises.stat(path.join(binDir, d)).catch(() => null);
      if (st && st.isDirectory() && Date.now() - st.mtimeMs > pin.STALE_STAGE_MS) await fs.promises.rm(path.join(binDir, d), { recursive: true, force: true }).catch(() => {});
    }
    const stage = await fs.promises.mkdtemp(path.join(binDir, '.rclone-new-'));   // the same folder's filesystem: the swap is one rename
    try {
      const zipPath = path.join(stage, file);
      await new Promise((resolve, reject) => {
        const url = pin.urlOf(file);   // the vendor's own host, never another (the egress census reads this literal: the request's decision)
        if (!url.startsWith('https://downloads.rclone.org/')) { reject(new Error(`refused: ${url} is not the vendor's download host`)); return; }
        execFile('curl', ['-fsSL', '-o', zipPath, url], { timeout: 120000 }, (err, _o, stderr) =>
          err ? reject(new Error('download failed: ' + (stderr || err.message).slice(0, 200))) : resolve());
      });
      const got = await new Promise((resolve, reject) => {
        const h = crypto.createHash('sha256');
        fs.createReadStream(zipPath).on('error', reject).on('data', (d) => h.update(d)).on('end', () => resolve(h.digest('hex')));
      });
      if (got !== want) throw new Error(`the download of ${file} did not match the vendor's published digest — ${kept}`);
      await new Promise((resolve, reject) => {
        execFile('unzip', ['-oj', zipPath, pin.zipEntry(os, arch), '-d', stage], { timeout: 30000 }, (err, _o, stderr) =>
          err ? reject(new Error('unzip failed: ' + (stderr || err.message).slice(0, 200))) : resolve());
      });
      await fs.promises.chmod(path.join(stage, 'rclone'), 0o755);
      const fh = await fs.promises.open(path.join(stage, 'rclone'), 'r');   // ITS DATA synced before it takes the name (that file only, never the machine)
      try { await fh.sync(); } finally { await fh.close(); }
      const not = await this._stagedNot(path.join(stage, 'rclone'), ver, pin.STAGE_ASK_MS);   // 主开发 r15229 (2): a program that does not run here never takes the place of one that does
      if (not) throw new Error(`${not} — ${kept}`);
      await fs.promises.rename(path.join(stage, 'rclone'), path.join(binDir, 'rclone'));   // THE SWAP: one rename, never a write into the program
    } finally {
      await fs.promises.rm(stage, { recursive: true, force: true }).catch(() => {});
    }
    this._progGen = (this._progGen || 0) + 1; if (this._outs) delete this._outs.prog;   // the place at once, whatever a look that is out will say
    this._prog = { use: path.join(binDir, 'rclone'), own: true, key: '' };
    this._newProgram(); await this._lookProg();
    if ((await this.rcloneAvailable()) === false) throw new Error('installed binary failed to run');   // no answer is no proof of failure
    return { version: ver, path: path.join(binDir, 'rclone') };
  }

  /** 主开发 r15229 (2): THE NEW PROGRAM, ASKED ITS VERSION WHERE IT WAS UNPACKED (by the starter, never a fork of the hub) → null when it
   *  answers as the pin, else why not, as a plain sentence for the row. Only its own answer lets it in: no answer keeps the old copy. */
  async _stagedNot(file, ver, timeoutMs) {
    const r = await viaStarter(file, ['version'], { timeoutMs, capture: true, maxBuffer: 64 * 1024, env: serviceEnv(process.env), envAdd: { PATH: process.env.PATH || '' } });
    if (r && r.timedOut) return `the new program did not answer within ${Math.round(timeoutMs / 1000)} seconds`;
    if (!r || r.unknown) return 'the new program could not be tried: VibeSpace had no answer from its own helper';
    if (!endedOk(r)) {
      const said = String(r.stderr || '').trim().split('\n').pop().slice(0, 160);
      return `the new program does not run on this machine${said ? ` (it said: ${said})` : ''}`;
    }
    const has = (/^rclone (v\S+)/m.exec(String(r.stdout || '')) || [])[1];
    return has === ver ? null : `the new program says it is ${has || 'no version of rclone'}, not ${ver}`;
  }

  /** Boot self-heal: a data/bin/rclone WE installed stays at its download
   *  version forever (nothing re-runs installRclone), so a pin bump alone
   *  never reaches existing deployments — the OneDrive download breakage
   *  would have stayed broken on every box that installed 1.65.2. Only OUR
   *  install target is touched (a user's own rclone lives on PATH, never in
   *  data/bin); best-effort, never blocks boot, failure keeps the old binary. */
  async maybeUpgradePinnedRclone() {
    const local = path.join(this.dataDir, 'bin', 'rclone'), there = await this._lookProg();
    this._pinOwed = there === null;   // no answer: asked again by the first round of the sweep that has one
    if (there === null) return;
    if (!there) {
      // 2.368.9 untracked the binary from git, so an update PULL deletes the
      // copy older releases committed — reinstall it when some mount actually
      // needs rclone and the PATH has none (a user's own PATH rclone is
      // respected; we never shadow it).
      const needsRclone = this._state.mounts.some((m) => rowFor(this, m).rclone !== false);
      // B-323e: asked of the starter (never a synchronous fork at boot); only a NO installs — no answer is no proof
      if (needsRclone) this.rcloneAvailable().then((has) => {
        if (has === null && !this._reinstallAskedAgain) { this._reinstallAskedAgain = true; setTimeout(() => this.maybeUpgradePinnedRclone(), 60000).unref?.(); return; }   // no answer at boot: once more, a minute on
        if (has !== false) return;
        console.log(`[mounts] data/bin/rclone missing and no PATH rclone — installing ${MountManager.RCLONE_PIN}`);
        this.installRclone().then(   // the row's line is the install's own (r10398 (1)): unsaid, none runs
          (r) => { console.log(`[mounts] rclone ${r.version} installed`); },
          (e) => { console.warn(`[mounts] rclone install failed: ${e.message}`); });
      });
      return;
    }
    // by the starter, as every start of it: a start from this process waits on the hub's thread for the drive the program lies on. The bound the new copy is
    // asked in: a program this size starts slowly from a network folder, and its silence kept the old one with no word
    const r = await viaStarter(local, ['version'], { timeoutMs: require('./rclone-pin.js').STAGE_ASK_MS, capture: true, maxBuffer: 64 * 1024, envAdd: { PATH: process.env.PATH || '' } });
    const have = (endedOk(r) && String(r.stdout || '').match(/rclone (v[\d.]+)/)?.[1]) || null;
    if (!have) { console.warn(`[mounts] data/bin/rclone did not say its version (${endedOk(r) ? 'no version in its answer' : noAnswer(r) ? 'no answer in time' : `it failed: ${r.code != null ? r.code : failWords(r)}`}) — it is kept, asked again at the next start`); return; }
    if (have === MountManager.RCLONE_PIN) return;
    console.log(`[mounts] pinned rclone ${have} → ${MountManager.RCLONE_PIN} (upgrading data/bin copy)`);
    this.installRclone({ runs: have }).then(   // the row's line is the install's own (r10398 (1))
      (r) => { console.log(`[mounts] rclone upgraded to ${r.version}`); },
      (e) => { console.warn(`[mounts] rclone upgrade failed (keeping ${have}): ${e.message}`); });
  }

  /** 主开发 r10320 (7): THE ROW's ONE PROGRAM LINE — set only when the hub could NOT install its pin (which program runs instead —
   *  its own older copy, or none — and why); null when all is well (no line on any page). Every storage that runs rclone carries it */
  _pinSay(note) {
    this._pinNote = note || null;
    this._notify?.();
  }

  // The former inline `_key()`/`_enc()`/`_dec()` live in src/secret-box.js
  // (design §14.7). The ciphertext format is unchanged; what changed is that a
  // key file that exists but cannot be read is now a TYPED error instead of a
  // silently minted replacement key.
  _key() { return this._box.readKey(); }
  _enc(text) { return this._keyed(() => this._box.enc(text)); }
  _dec(blob) { const how = {}; return this._keyed(() => this._box.dec(blob, how), how); }
  _keyed(use, how = null) { try { const v = use(); if (!(how && how.kept)) this._keyNo = null; return v; } catch (e) { if (e && e.reason) this._keyNo = { code: e.reason, file: path.basename(this._keyFile) }; throw e; } }
  /** What a row says of the key file (null: it opens; else { code, file }): from memory. Every list asks it and every change sends a list, so the file was read on the hub's
   *  thread at each of them while no second password is set (主开发 r18809). Remembered from the last use of the key; the sweep looks anew each round, right behind an
   *  answer of the drive; the first list of a hub's life asks the file itself. With the vault set up its own answer, which is in memory. */
  _keyFact() {
    const v = vaultForDir(this.dataDir), inFile = !v || v.state() === 'not_set_up';
    if (inFile && this._keyNo !== undefined) return this._keyNo;
    const no = this._box.refusal(); if (inFile) this._keyNo = no;
    return no;
  }

  // B-f276 family unit 1 (lane bl-jobs, 主开发 r2930): THE STORE-READ LAW (src/store-read-hold.js). The release read ANY failure as
  // «nothing connected» and the next save — a person's Connect storage, a migration — wrote over the file: every storage record and
  // its sealed credentials gone. HELD: no storage is listed (the list says why), every change is refused by name (_get and the doors
  // that make a record), nothing is written over it, the boot's restore and the env import wait, and it is read again off the
  // loop; torn bytes are kept aside once per content, then the list starts empty. A restart while held reads the same file again
  _load() {
    this._hold = HOLD.create({
      file: this._file, valid: MOUNTS_SHAPE, code: 'storage_unread', aside: (mark) => this._file + '.corrupt-' + mark,
      words: (h) => `mounts.json in VibeSpace's data folder could not be read (${h.code}); VibeSpace reads it again every few minutes. No storage is lost: nothing is written over it, and changes to storage wait until it reads.`,
      log: (s) => console.warn('[mounts] ' + s),
      onLift: (v) => this._lifted(v),
    });
    // B-574d (r4796): a list made AGAIN in this process (a suite's restart on the same data folder) lands what the last one still owed
    // before it reads the file; a hub's start owes nothing (pending() is false: no wait)
    { const W = this._writer(); if (W.pending(this._file)) W.flushSync([this._file], { waitedBy: 'mounts.json, a list made again in this process' }); }
    let read; try { read = { text: fs.readFileSync(this._file, 'utf-8') }; } catch (error) { read = { error }; }
    const a = SR.storeAnswer(read, { valid: MOUNTS_SHAPE });
    if (this._hold.start(a) === 'data') this._state = a.value;
    this._shapeState();
    this._asked = a.state === 'data' && !this._hold.held() ? JSON.stringify(this._state, null, 2) : null;   // B-574d (r4796 (b)): the bytes read — a save that would write them again writes nothing
    if (!this._hold.held()) this._maybeMigrateDrive();
  }
  _shapeState() {
    if (!Array.isArray(this._state.mounts)) this._state.mounts = [];
    if (!Array.isArray(this._state.shares)) this._state.shares = [];
  }
  /** the hold LIFTED (src/store-read-hold.js): the records read (null: empty) — what the start skipped runs now (the one-time
   *  migration, the env import, the boot's restore when it was asked), and every page is told */
  _lifted(v) {
    this._state = v || { mounts: [], shares: [] };
    this._shapeState();
    this._asked = v ? JSON.stringify(this._state, null, 2) : null;   // B-574d (r4796 (b)): read again — what it holds is on disk
    this._maybeMigrateDrive();
    this._maybeImportEnvStorage();
    this._notify();
    if (this._restoreAsked) { this._restoreAsked = false; this.restore().catch(() => { }); }
    try { const r = this.clientSwapCheck(); if (r && typeof r.catch === 'function') r.catch(() => { }); } catch { }   // the census's MS2: the check the hold made wait
    try { this.onBack?.({ id: null, name: 'the storage list' }, 'list-read'); } catch { }   // 主开发 r8170 (7): a run that waited for the list to read is judged now
  }
  /** the words a person reads while mounts.json is held (the storage list, a refused change) — null when it reads */
  unreadWords() { return this._hold.words(); }
  /** a lift from torn bytes in this run: the copy's base name (the Storage section says where the old bytes are) — null when none */
  tornCopy() { const t = this._hold.torn(); return t ? t.copy : null; }
  /** 主开发 r15780: does a storage row log in with this PRIVATE KEY FILE? (an SFTP storage made from a machine takes the machine's key path)
   *  Asked before a machine's key file goes (src/hosts.js _keyNamed), by the file's own NAME: a row made before the data folder moved spells
   *  another path to it. → true | false | null = a list held, or started empty over torn bytes, cannot tell */
  namesKeyFile(file) {
    const name = path.basename(String(file));
    if ((this._state.mounts || []).some((m) => m && typeof m.keyPath === 'string' && path.basename(m.keyPath) === name)) return true;
    return this.unreadWords() || this.tornCopy() ? null : false;
  }

  _save({ now = false, why = 'the storage change' } = {}) {
    if (!this._hold.writable('a storage change')) return;   // held: nothing is written over the file
    // B-574d «mounts-and-forwards» (主开发 r4751 / r4758 / r4796, lane nl-mounts): mounts.json goes through THE STORE WRITER (src/store-writer.js: its
    // thread writes the temp, SYNCS it and renames it — a power loss never leaves the list empty or torn), the bytes made AT the write;
    // ONE road for the file, so a later state always lands last. NO WRITE WHEN NOTHING CHANGED (r4796 (b)): the bytes the writer was
    // last handed are never asked again — the watchdog's remount of a mount that dies after each start (60 s floor), the boot's env
    // import, a landing that changes nothing write NOTHING. A save no person pressed (a remount or a landing, the watchdog's park,
    // the cache's place, a client refresh, a Gmail landing, the boot) rides the writer off the loop: a failed landing is the writer's
    // own line (its first failure and every tenth) and stays owed — never thrown into a sweep, a timer or a promise. A PERSON's own act
    // (`now`: add, add a child, convert, edit, remove, Disconnect, the Drive sign-in, a share minted or revoked, the storage settings, an
    // import; a Disconnect lands AFTER its detach — unmount's press) AWAITS its landing before it answers — B-574d S-mounts (主开发
    // r12116 / r12117): never the loop held for it (the release's flushSync); its roads below (_afterSave, whenSaved, _landed). An
    // unchanged state asks nothing, even while a write is owed (r4827)
    const W = this._writer(), json = JSON.stringify(this._state, null, 2);
    if (json === this._asked && !(now && W.pending(this._file))) return true;   // r4827: unchanged — nothing asked (a person's act still lands what is owed)
    W.dirty(this._file, { name: 'mounts.write', mode: 0o600, produce: () => {
      const j = JSON.stringify(this._state, null, 2); this._asked = j; return j;
    } });
    if (now) this._nowWhy = why;   // the act its landing answers for (the not-durable error's why) — the wait is the act's own (below)
    return true;
  }
  // B-574d S-mounts (lane nl-mounts, 主开发 r12116 / r12117 / r12120): A PERSON's ACT ON THE STORAGE LIST AWAITS mounts.json's LANDING —
  // the hub's loop is never held for it (the release's flushSync was the census's serving row). ONE bound, today's (R1): the writer's
  // own synchronous bound (W.flushDeadline() − W.flushDeadline(0), a third of the stop's grace). Three roads:
  //  · _afterSave(step): what an act did AFTER its save (its broadcast, a check) rides the landing — never before it, once (a write
  //    that failed or met the bound keeps it waiting: it runs when the change lands — afterLanding, no bound);
  //  · whenSaved(res, answer) / replySaved(res, body): A ROUTE's REPLY rides the same landing on the writer's own answer road
  //    (durable's answer: inside the writer's settle — the landing, a failed write AT ONCE as the release's flush said it, the
  //    bound, the exit's flush), asked after the act's steps (the writer answers its waiters in order: the broadcast, then the
  //    reply — today's order); so it is sent at the hub's stop too (a reply from a promise's then never is there, and the person
  //    would press again: a second row);
  //  · _landed(why) / _landing(): an act whose own work goes on after the landing (an edit's remount, a Drive sign-in's bounce, a
  //    Disconnect's mark) awaits it — not on disk ⇒ today's not-durable throw (_landed) or false (the Disconnect says it).
  // A save the hold refused (held, a second name) is no landing: «not on disk» at once (the pattern's law, r12116).
  _bound() { const W = this._writer(); return typeof W.flushDeadline === 'function' ? Math.max(0, W.flushDeadline() - W.flushDeadline(0)) : undefined; }
  _notDurable(why = null) {
    let w = null; try { const W = this._writer(); w = (typeof W.whyNotDurable === 'function' && W.whyNotDurable(this._file)) || null; } catch { }
    return Object.assign(new Error('Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.'), { code: 'not-durable', status: 503, owed: !!this._hold.writable('a storage change'), why: `${why || this._nowWhy || 'the storage change'}: ${(w && w.why) || 'the write failed'}` });
  }
  _afterSave(step, what) {
    const W = this._writer(), w = `mounts.json: ${what}`;
    if (typeof W.afterLanding !== 'function' || typeof W.durable !== 'function') return require('./store-writer.js').ride(W, this._file, step, { what: w, timeoutMs: null });   // a suite's writer that writes in place: now
    let ran = false; const once = () => { if (ran) return; ran = true; step(); };
    W.durable(this._file, { timeoutMs: this._bound(), answer: (ok) => { if (ok) once(); else W.afterLanding(this._file, once, { what: w, timeoutMs: null }); } });   // landed: now, before the reply asked after it; else at its landing
  }
  _landing({ press = false } = {}) {   // `press`: a page waits for it, and only as long as the drive answers (src/store-writer.js)
    if (!this._hold.writable('a storage change')) return Promise.resolve(false);
    const W = this._writer();
    if (typeof W.durable !== 'function') return Promise.resolve(true);   // a suite's writer that writes in place
    return Promise.resolve(W.durable(this._file, { timeoutMs: this._bound(), press })).catch(() => false);
  }
  async _landed(why, how) { if (!(await this._landing(how))) throw this._notDurable(why); }
  /** the route's answer ON the landing: `answer(null)` once on disk, `answer(e)` (today's not-durable Error) at the bound, at the
   *  exit's last pass or for a save the hold refused — once, inside the writer's settle (`res` marked for an answer made at the stop) */
  whenSaved(res, answer) {
    const SW = require('./store-writer.js');
    const toAnswer = (landed) => { SW.identityAtExit(res); answer(landed ? null : this._notDurable()); };
    if (!this._hold.writable('a storage change')) { toAnswer(false); return; }
    const W = this._writer();
    if (typeof W.afterLanding !== 'function' || typeof W.durable !== 'function') { toAnswer(true); return; }   // a suite's writer that writes in place
    W.durable(this._file, { timeoutMs: this._bound(), press: true, answer: (ok) => toAnswer(ok) });
  }
  /** …a route's reply on it: `body()` once on disk (the reply it makes today); not on disk ⇒ today's miss reply — 400 with the
   *  not-durable words (errorBody), plus the list where that route's catch adds it (`list`), and WITH WHAT WAS MADE (row B-574d (c)): a share's key
   *  is made at the storage and its link is told once, a new storage is connected by its id */
  replySaved(res, body, { list = false } = {}) {
    this.whenSaved(res, (e) => {
      const MW = require('./mount-error-words.js');
      if (!e) { let b0; try { b0 = body(); } catch (e2) { return res.status(400).json(MW.errorBody(e2)); } return res.json(b0); }   // a body that throws is answered as the route's catch answers it (never a request left open)
      const b = MW.errorBody(e); let made = {}; if (e.owed) try { made = body() || {}; } catch { /* its words alone */ }
      return res.status(400).json({ ...made, ...b, ...(list ? { mounts: this.list() } : {}) });
    });
  }
  /** B-574d S-mounts follow (主开发 r12289 MUST / r12293): the rclone.conf import's answer — the records its loop added LAND FIRST; on a
   *  true landing each is mounted (when asked: one after another, as the route did), then the reply; not on disk (the bound, a failed
   *  write, the exit's last pass) ⇒ today's not-on-disk words and NOTHING mounted (the records stay in memory and are written when the
   *  storage can). AT THE HUB's STOP (the writer's own word that its exit began — exitStartedAt, the one identityAtExit reads) a landing
   *  answered inside the exit's flush is answered success with the added list and NOTHING is mounted (the next start connects what is
   *  desired). Before the unit a remote whose landing missed was skipped (its add threw); the route answers here, on the writer's road.
   *  THE SECOND FOLLOW (主开发 r12394): an import that ADDED NOTHING is answered at once with its empty list — it never rides the landing
   *  (an unrelated owed write never makes «not on disk» words for a press that changed nothing) (M1); the stop is read before EACH mount
   *  — the writer's exitStartedAt is set at the SIGNAL itself (noteSignal: server.js's shutdown notes it before its settle window), not
   *  only at the exit's mark — and a loop cut by it answers at once (S1); the added list is read against the storages as they are at the
   *  answer: one removed by another page meanwhile is neither mounted nor counted (S2) */
  importedAnswer(res, added, { mount = true } = {}) {
    if (!added.length) return res.json({ success: true, added });   // (r12394 M1) nothing added: nothing to land
    this.whenSaved(res, (e) => {
      const MW = require('./mount-error-words.js');
      const W = this._writer(), stopping = () => typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null;   // (r12293) the hub's stop: landed, answered, nothing mounted
      const here = (a) => this._state.mounts.some((x) => x.id === a.id), present = () => added.filter(here);   // (r12394 S2) as they are now
      const word = (a) => this._word?.get(a.id) || 0, asked = new Map(added.map((a) => [a.id, word(a)]));   // a Connect or a Disconnect pressed since has the last word
      const connect = async () => { for (const a of added) { if (stopping()) break; if (!here(a) || word(a) !== asked.get(a.id)) continue; try { await this.mount(a.id); } catch { } } };
      if (e) {   // row B-574d (c): not on the disk in time: what was added stands in memory and is told; each is connected as the list lands, never before
        if (e.owed && mount) this._afterSave(() => { connect().catch(() => { }); }, 'the storages of an rclone.conf');
        return res.status(400).json({ ...(e.owed ? { added: present() } : {}), ...MW.errorBody(e) });
      }
      if (!mount || stopping()) return res.json({ success: true, added: present() });
      connect().then(() => res.json({ success: true, added: present() })).catch(() => { });   // mounted after a true landing, the stop read before EACH (r12394 S1), then answered
    });
  }
  _writer() { return this._storeWriter || require('./store-writer.js').storeWriter(); }

  _notify() { this.broadcast({ type: 'mounts-updated', mounts: this.list() }); }

  // ── Google Drive UNIFICATION (2.135.4) ──────────────────────────────────
  // There is ONE Google Drive. The native `drive` type IS rclone's drive
  // backend with first-class fields + guided OAuth; a `type:'rclone',
  // rcloneType:'drive'` record (rclone.conf import / custom-backend) is the
  // same thing wearing raw params. We normalize every such record to the
  // native `drive` type so users + code see a single concept.
  // the generic rclone row's record of a backend another row ADOPTS → that row's record (its adoptRecord moves the params)
  _adoptRawRclone(m) {
    const row = rowFor(this, m).rawRclone && this._adopterOf(m.rcloneType);
    if (!row) return false;
    row.adoptRecord(m, this);
    return true;
  }
  /** The providers' client cells for GET /api/mounts (`providers`) — lane dc-mount-client. */
  providers() { return PROVIDERS.clientRows(); }
  _adopterOf(rcloneType) { return PROVIDERS.rows.find((r) => r.adopts && r.adopts(rcloneType, MountManager)) || null; }

  _maybeMigrateDrive() {
    // v2 guard (2.137.1): the generic-cloud wave came AFTER _cloudUnified — a
    // fresh flag or old instances would never normalize their dropbox/box/…
    // rclone records (caught by smoke test, real-data hazard).
    if (this._state._cloudUnified2) return;
    let changed = false;
    for (const m of this._state.mounts) {
      if (this._adoptRawRclone(m)) changed = true;
    }
    this._state._cloudUnified = true;
    this._state._cloudUnified2 = true;
    if (changed) this._save();
  }


  // ── lane vault-contents-window: THE VAULT WINDOW's rows of this store — every `*Enc` field of every record (and the
  // params maps), plus My storage's secret key; masked (the ciphertext rides only to the length class) ──
  vaultRows() {
    const out = [];
    const each = (entry, label, detail, createdAt, rec) => {
      for (const [k, v] of Object.entries(rec || {})) {
        if (!/Enc$/.test(k) || !v) continue;
        const name = k.slice(0, -3);
        if (typeof v === 'string') out.push({ entry, field: name, label, detail, createdAt, cipher: v, kind: name === 'token' ? 'oauth-token' : name === 'cephSecret' ? 'secret-key' : undefined });
        else if (typeof v === 'object' && !Array.isArray(v)) for (const [p, b] of Object.entries(v)) if (typeof b === 'string' && /^[\w.:-]{1,100}$/.test(p)) out.push({ entry, field: `${name}.${p}`, kind: 'parameter', label, detail, createdAt, cipher: b });
      }
    };
    for (const m of this._state.mounts) if (m && m.id) each(m.id, m.name || m.id, m.type || 's3', m.createdAt || null, m);
    if (this._state.myStorage) each('my-storage', 'My storage', this._state.myStorage.bucket || '', this._state.myStorage.updatedAt || null, this._state.myStorage);
    return out;
  }
  /** lane vault-contents-window: ONE value — `field` names a `<name>Enc` field or `<map>.<param>`; null when gone. */
  vaultReveal(entry, field) {
    const rec = entry === 'my-storage' ? this._state.myStorage : this._state.mounts.find((x) => x && x.id === entry);
    if (!rec) return null;
    const [name, param] = String(field).split(/\.(.*)/s);
    const v = rec[name + 'Enc'];
    const blob = param ? (v && typeof v === 'object' ? v[param] : null) : (typeof v === 'string' ? v : null);
    return typeof blob === 'string' && blob ? this._dec(blob) : null;
  }

  // ── Config transfer ──
  // Secrets are stored encrypted under an INSTANCE-local key (data/.mounts-key),
  // so a raw mounts.json is useless elsewhere. Export decrypts to plaintext
  // (the caller re-encrypts under the user's export passphrase); import re-adds
  // each mount so it's re-encrypted under the new instance's key.
  exportBundle() {
    const mounts = this._state.mounts.map(m => ({
      name: m.name, type: m.type || 's3', origin: m.origin, mode: m.mode,
      kind: m.kind || undefined,
      parentName: m.parentId ? (this._state.mounts.find(x => x.id === m.parentId)?.name || undefined) : undefined,
      customPath: m.customPath, expiresAt: m.expiresAt,
      // s3
      endpoint: m.endpoint, bucket: m.bucket, prefix: m.prefix,
      accessKey: m.accessKey,
      secretKey: m.secretKeyEnc ? this._dec(m.secretKeyEnc) : undefined,
      sessionToken: m.sessionTokenEnc ? this._dec(m.sessionTokenEnc) : undefined,
      // drive
      token: m.tokenEnc ? this._dec(m.tokenEnc) : undefined,
      driveFolder: m.driveFolder, clientId: m.clientId,
      driveMode: m.driveMode, teamDriveId: m.teamDriveId, rootFolderId: m.rootFolderId, clientPreset: m.clientPreset,
      syncCount: m.syncCount, labelIds: m.labelIds, query: m.query, email: m.email, groupBy: m.groupBy,
      clientSecret: m.clientSecretEnc ? this._dec(m.clientSecretEnc) : undefined,
      mintedClient: MountManager._mintedExport(m, this),   // B-e40d: the client its token was minted under (sealed again at import)
      // webdav / vibespace
      url: m.url, vendor: m.vendor, user: m.user,
      pass: m.passEnc ? this._dec(m.passEnc) : undefined,
      bearerToken: m.bearerTokenEnc ? this._dec(m.bearerTokenEnc) : undefined,
      // sftp
      sshHost: m.sshHost, sshUser: m.sshUser, sshPort: m.sshPort, sshPath: m.sshPath, keyPath: m.keyPath,
      // generic cloud (dropbox/box/pcloud/…)
      backend: m.backend,
      // custom rclone
      rcloneType: m.rcloneType, remotePath: m.remotePath,
      params: m.paramsEnc ? Object.fromEntries(Object.entries(m.paramsEnc).map(([k, v]) => [k, this._dec(v)])) : undefined,
      extraParams: m.extraParamsEnc ? Object.fromEntries(Object.entries(m.extraParamsEnc).map(([k, v]) => [k, this._dec(v)])) : undefined,
    }));
    const myStorage = this.getMyStorageConfig({ redact: false }) || undefined;
    return { mounts, shares: this._state.shares, myStorage };
  }

  importBundle(bundle) {
    if (!bundle) return;
    this._hold.refuse('importing storage');
    if (bundle.myStorage && !this._state.myStorage) {
      try { this.setMyStorageConfig(bundle.myStorage); } catch {}
    }
    if (!Array.isArray(bundle.mounts)) return;
    // pass 1: credentials + standalone mounts (children need their parent first)
    for (const m of bundle.mounts) {
      if (m.parentName) continue;
      if (this._state.mounts.some(x => x.name === m.name)) continue; // skip dupes
      try {
        const nid = this.add(m);
        MountManager._mintedImport(this._get(nid), m.mintedClient, this);   // B-e40d: a restored mount keeps its minted client
        if (m.kind === 'credential') this._get(nid).kind = 'credential';
      } catch {}
    }
    // pass 2: mount points under credentials, re-linked by parent NAME
    for (const m of bundle.mounts) {
      if (!m.parentName) continue;
      if (this._state.mounts.some(x => x.name === m.name)) continue;
      const parent = this._state.mounts.find(x => x.name === m.parentName && this._kindOf(x) === 'credential');
      if (!parent) continue;
      try { this.addChild(parent.id, m); } catch {}
    }
    if (Array.isArray(bundle.shares)) {
      for (const s of bundle.shares) if (!this._state.shares.some(x => x.id === s.id)) this._state.shares.push(s);
    }
    this._save({ now: true, why: 'an import' });   // B-574d S-mounts: the import's whole state (a credential's kind, a minted client set after its add) in ONE landing its caller awaits
    this._afterSave(() => this._notify(), 'an import');
  }

  // ── Introspection ──

  _liveMounts() {
    try { return fs.readFileSync('/proc/mounts', 'utf-8'); } catch { return ''; }
  }

  isMounted(m, live = this._liveMounts()) {
    // a row with its own liveness (a sync worker is not a filesystem) answers itself
    const prow = rowFor(this, m);
    if (prow.isMounted) return prow.isMounted(m, this);
    // /proc/mounts escapes spaces as \040
    const p = this.pathOf(m).replace(/ /g, '\\040');
    // the row's fstype (a native KERNEL mount says its own), else fuse.rclone
    const fstypeRe = prow.fstype || /fuse\.rclone/;
    return live.split('\n').some(l => {
      const parts = l.split(' ');
      return parts[1] === p && fstypeRe.test(parts[2] || '');
    });
  }

  pathOf(m) {
    return m.customPath || path.join(this.mountBase, m.name.replace(/[^\w.-]+/g, '_'));
  }

  /** B-864f (src/server/cwd-wait.js): ONE row's wait facts by id — its connect / start in flight, its last error, whether its
   *  key waits for the vault — without building every row (list()); asked every 500 ms while a create waits for the mount. */
  waitFacts(m) {
    const conn = this._connOf(m), keyNo = BOX_CIPHERTEXT_RE.test(JSON.stringify(conn)) ? this._keyFact() : null;
    return { connecting: !!this._connecting?.has(m.id), starting: !!this._starting?.get(m.id), error: this._errors.get(m.id) || null, keyCode: (keyNo && keyNo.code) || null };
  }

  /** The registered storage whose mount point contains p but is NOT mounted
   *  right now, or null. A write landing there goes to the bare local
   *  directory: invisible once the storage reconnects, and the reconnect
   *  itself then fails "not empty" (real incident — a generated TASK.md
   *  recreated a whole folder tree under a disconnected OneDrive). Every
   *  server-side writer consults this before touching a path. */
  /** lane hub-fuse-sync-guard: THE STORAGE ROWS' MOUNT POINTS for the mount guard (src/server/sync-fs-witness.js →
   *  src/mount-path-class.js rootsOf) — every filesystem row (a sync worker's folder and a credential are not mounts),
   *  mounted or not: the main thread never waits on one, and an unmounted one is the bare folder shadowedBy guards. */
  storageRoots() {
    const out = [];
    for (const m of this._state?.mounts || []) {
      if (rowFor(this, m).filesystem === false || this._kindOf(m) === 'credential') continue;
      let mp; try { mp = this.pathOf(m); } catch { continue; }
      out.push({ mountpoint: mp, name: m.name, id: m.id });
    }
    return out;
  }

  shadowedBy(p, step = {}) {   // (`step`: what one step of the loop has read of the mounts already: src/task-groups.js _shadowOf asks for many paths at once)
    if (!p || !this._state?.mounts?.length) return null;
    const rp = String(p);
    for (const m of this._state.mounts) {
      if (rowFor(this, m).filesystem === false || this._kindOf(m) === 'credential') continue;
      let mp; try { mp = this.pathOf(m); } catch { continue; }
      if (rp !== mp && !rp.startsWith(mp + '/')) continue;
      if (!this.isMounted(m, step.live ??= this._liveMounts())) return m;
    }
    return null;
  }

  // ── Credentials (2.108.0) ──
  // A record with kind:'credential' holds ONLY connection settings (typically a
  // bucket-scoped S3/R2 token that can't list the account root — mounting it at
  // root fuse-mounts fine but EIOs on every IO, the FishR2 trap). It is not
  // mountable; MOUNT records reference it via parentId and add their own
  // path (bucket/prefix / remotePath / folder). _connOf() resolves a child to
  // its effective connection: parent's credentials + the child's path fields —
  // so refreshing a token on the credential heals every mount under it.
  _kindOf(m) { return m.kind === 'credential' ? 'credential' : 'mount'; }

  _childrenOf(id) { return this._state.mounts.filter(x => x.parentId === id); }

  _connOf(m) {
    if (!m.parentId) return m;
    const p = this._get(m.parentId);
    const conn = { ...p, id: m.id, name: m.name, mode: m.mode, kind: undefined, parentId: undefined, customPath: m.customPath, origin: m.origin };
    // child's own path fields override the parent's (that's the whole point)
    for (const k of ['remotePath', 'bucket', 'prefix', 'driveFolder', 'driveMode', 'teamDriveId', 'rootFolderId', 'clientPreset', 'sshPath']) {
      if (m[k] !== undefined && m[k] !== null) conn[k] = m[k];
    }
    if (m.extraParamsEnc) conn.extraParamsEnc = { ...p.extraParamsEnc, ...m.extraParamsEnc };
    return conn;
  }

  _sourceLabel(m) {
    m = this._connOf(m);
    const row = rowFor(this, m);
    return (row.label ? row : PROVIDERS.defaultRow).label(m, MountManager);
  }

  list() {
    let keyNo; const keyOf = () => (keyNo === undefined ? (keyNo = this._keyFact()) : keyNo); // THE KEY-FILE LAW: asked once, only for a row holding a secret (never mints)
    return this._state.mounts.map(m => {
      const conn = this._connOf(m);
      const st = this._starting?.get(m.id);
      return {
        id: m.id, name: m.name, type: conn.type || 's3', origin: m.origin, mode: m.mode,
        kind: this._kindOf(m), parentId: m.parentId || null,
        childCount: m.parentId ? undefined : this._childrenOf(m.id).length,
        endpoint: conn.endpoint, bucket: conn.bucket, prefix: conn.prefix,
        rcloneType: conn.rcloneType, remotePath: conn.remotePath, driveFolder: conn.driveFolder,
        driveMode: conn.driveMode || rowFor(this, conn).driveModeDefault, teamDriveId: conn.teamDriveId, clientPreset: conn.clientPreset,
        ...(rowFor(this, m).listFields?.(m, this) || {}),   // a row's own list cells (Gmail's sync state)
        // secret VALUES never leave the server; keys let the edit dialog offer
        // per-parameter replacement (blank = keep) for custom rclone records
        paramKeys: (rowFor(this, conn).rawRclone && !m.parentId) ? Object.keys(conn.paramsEnc || {}) : undefined,
        url: conn.url, user: conn.user, vendor: conn.vendor,
        sshHost: conn.sshHost, sshUser: conn.sshUser, sshPort: conn.sshPort, sshPath: conn.sshPath, keyPath: conn.keyPath,
        clientId: conn.clientId,
        accessKeyTail: conn.accessKey ? String(conn.accessKey).slice(-4) : undefined,
        customPath: m.customPath || null,
        source: this._sourceLabel(m),
        canShare: this.canShareFromMount(m),
        canCephShare: this.canCephShare(m),
        path: this.pathOf(m), desired: m.desired, expiresAt: m.expiresAt || null,
        mounted: this.isMounted(m), error: this._errors.get(m.id) || null, ...this._errorCodeOf(m.id),
        parked: m.parked ? { at: m.parked.at, verdict: m.parked.verdict, n: m.parked.n || 1, nextAt: m.parked.nextAt || 0, trying: !!m.parked.trying, stopped: m.parked.stopped || null } : null,   // B-5ce7 + B-edbe: parked, tried again by itself at nextAt
        ...(BOX_CIPHERTEXT_RE.test(JSON.stringify(conn)) && keyOf() ? { keyFile: keyOf() } : {}),   // { code, file } only on a refusal: a row with a secret says restore the key file
        ...((lv) => lv ? { probe: { verdict: lv.verdict, strikes: lv.strikes, lastMs: lv.lastMs } } : {})(this._liveness?.get(m.id)),   // the sweep's last verdict (lane mount-liveness)
        // B-1e09 (r14130 M6): the server states the row's direct facts — may an agent use it directly (a provider's fact, _directOk), and how
        // many principals the API access grants name on its credential (the grants store, read here: the line never asks the hub itself)
        ...(this._directOk(m) ? { direct: true, directGrants: this._directGrantCount(m.id) } : {}),
        // A connect legitimately spends 10-25s in mount()'s window (mountpoint
        // wait + IO probe + auth probes). Without this flag EVERY client showed
        // a plain grey "Not mounted" dot the whole time, and the initiating
        // client's local row-dimming was wiped by any mounts-updated broadcast.
        connecting: this._connecting?.has(m.id) || false,
        disconnecting: this._disconnecting?.has(m.id) || false,   // B-323e (主开发 r1501 (8)): a person's Disconnect in flight — every client's row says it
        // STARTING (2.369.213): the daemon lives, its fuse mount does not exist
        // yet — the row says what it waits for (cached files, elapsed, ceiling)
        starting: st ? { since: st.since, files: st.files, capped: st.capped, maxMin: Math.round((this._startingT || MountManager.STARTING).ceilingMs / 60e3) } : null,
        stranded: this._stranded?.get(m.id) || null,
        cache: rowFor(this, m).rclone === false || this._kindOf(m) === 'credential' ? null : this._cacheCell(m),   // lane vfs-cache-local: the row's one cache line
        cacheLeft: rowFor(this, m).rclone === false || this._kindOf(m) === 'credential' ? null : (m.cacheNote && m.cacheNote.left) || null,   // r15248 B (5): [{folder, files}, …, {more, files}] — files no start will upload by itself, as last read
        program: rowFor(this, m).rclone === false || this._kindOf(m) === 'credential' ? null : (this._pinNote || null),   // r10320 (7): only when the pin could not be installed
        createdAt: m.createdAt,
      };
    });
  }

  listShares() { return this._state.shares.map(s => ({ ...s, secretKey: undefined })); }

  // ── A STORAGE MOUNT'S OWN OAUTH CLIENT, LENT TO A CHANNEL ACCOUNT (2.369.195) ──
  // The owner typed a custom Google client (id + secret) once for Drive /
  // Gmail-as-a-folder; a Channels account (the Gmail adapter) may sign in
  // under the SAME client without anyone copying the secret by hand. Two
  // halves, split by who may see what:
  //  · `oauthClientsFor(vendor)` — the READ-ONLY list the account dialog
  //    offers: `{mountId, name, type, email, clientIdPrefix}` per top-level
  //    record holding its OWN client of that vendor (a client id AND a sealed
  //    secret). No secret, no ciphertext, not even the whole id — the route
  //    that serves it answers only the prefix.
  //  · `oauthClientIdOf(mountId, {vendor})` — SERVER-ONLY, KEY-LESS (verify
  //    r2): the mount's client ID + every refusal that needs no key (gone /
  //    no client / another vendor), nothing decrypted — what a caller asks
  //    FIRST when it can refuse on the id alone.
  //  · `oauthClientOf(mountId, {vendor})` — SERVER-ONLY: the same plus the
  //    secret DECRYPTED with `.mounts-key` (this store's key, decision 24),
  //    handed to the channels engine, which re-seals the secret under ITS
  //    key at once. No route answers it; a refusal is TYPED by `code` and
  //    never carries a value; a mount of another vendor is refused BEFORE
  //    its secret is opened (verify r1: nothing is decrypted for a body that
  //    will be refused).
  // A child mount never holds a client of its own (it resolves its parent's
  // at use time), so only top-level records are listed; a preset-backed
  // record holds no client to lend.
  static OAUTH_CLIENT_VENDOR = Object.freeze(Object.fromEntries(PROVIDERS.rows.filter((r) => r.oauth).map((r) => [r.id, r.oauth])));   // each row's `oauth` cell
  /** B-2198 (D3): a lent client's RAW-API ROW per vendor — the channel registry's one raw-API schema (`validateApi`), plus
   *  `refresh` (the token endpoint the raw API's orchestrator refreshes a mount's token at, in memory). Declared HERE, by
   *  the owner of the storage OAuth clients (the vendor map above, `oauthClientOf` / `oauthTokenOf`): the orchestrator
   *  lists a vendor's mounts as credentials only when its row is declared, and names no vendor itself. */
  /** B-1e09: THIS door's mark in a direct run's environment (the hub's identity and the run) — the next start's sweep reads it */
  static DIRECT_MARK = 'VS_DIRECT_RUN';
  /** r14130 M3: the sealed config — under a folder the hub's user CANNOT create (/ is root-owned on every hub), the vault run door's own kind
   *  (src/server/vault-run-door.js SEAL_NOWHERE; a pin holds the two under the same root): a renewed sign-in can never be written there */
  static DIRECT_SEAL = '/nonexistent/vibespace-rclone-direct/rclone.conf';
  static OAUTH_API = Object.freeze({
    google: Object.freeze({
      label: 'Google APIs',
      hosts: Object.freeze(['www.googleapis.com', 'gmail.googleapis.com', 'docs.googleapis.com', 'sheets.googleapis.com', 'slides.googleapis.com', 'drive.googleapis.com', 'people.googleapis.com', 'tasks.googleapis.com']),
      docs: Object.freeze(['https://developers.google.com/workspace/explore', 'https://developers.google.com/gmail/api/reference/rest']),
      // 主开发 r11562: as src/channels/gmail.js's Google row (the same hosts) — the release's suffix (/:batchGet$/) matched any path's end, and the batch gets
      // these hosts' pages name are GETs (https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/batchGet,
      // https://developers.google.com/people/api/rest/v1/people/getBatchGet, https://developers.google.com/people/api/rest/v1/contactGroups/batchGet) — no
      // page read names a POST that reads here, so none is listed (not known is a write)
      readByPost: Object.freeze([]),
      sensitive: Object.freeze([/\/permissions/, /trash/i, /delete/i, /\/acl/]),   // `batchDelete` too
      refresh: 'https://oauth2.googleapis.com/token',
    }),
  });
  /** The raw-API rows of the vendors whose lent clients are credentials (`{vendor: row}`) — read by the orchestrator. */
  oauthApiRows() { return MountManager.OAUTH_API; }
  _lendsOAuthClient(m) {
    return !!(m && !m.parentId && m.origin !== 'my-storage' && MountManager.OAUTH_CLIENT_VENDOR[m.type || 's3'] && m.clientId && m.clientSecretEnc);
  }
  oauthClientsFor(vendor) {
    const v = String(vendor || '');
    if (!v) return [];
    return this._state.mounts
      .filter((m) => this._lendsOAuthClient(m) && MountManager.OAUTH_CLIENT_VENDOR[m.type] === v)
      .map((m) => ({ mountId: m.id, name: MountManager.lentName(m), type: m.type, email: m.email || null, clientIdPrefix: String(m.clientId).slice(0, 12) }));
  }
  /** A lent mount's name as a message / list may carry it: control characters
   *  stripped, capped like add()/update() cap it (verify r2: a hand-edited
   *  record's 2 000-char name with a newline forged a journal line). */
  static lentName(m) { return String((m && m.name) || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); }
  /** THE KEY-LESS HALF (verify r2): every refusal that needs no key — the
   *  mount is gone / lends no client / holds another vendor's — and the
   *  client's ID, with NOTHING decrypted. `oauthClientOf` is this plus the
   *  secret; a caller that can refuse on the id alone (a sign-in's client
   *  compared by id, the registry's id rule) asks THIS first. */
  oauthClientIdOf(mountId, { vendor = null } = {}) {
    const refuse = (code, message) => { const e = new Error(message); e.code = code; return e; };
    const m = this._state.mounts.find((x) => x.id === String(mountId || ''));
    if (!m) { const held = this.unreadWords(); if (held) throw refuse('storage_unread', held); throw refuse('mount-gone', 'that storage mount no longer exists'); }   // B-f276 (r3230's table): held ⇒ by name, never «gone»
    if (!this._lendsOAuthClient(m)) throw refuse('mount-no-client', `the storage mount "${MountManager.lentName(m)}" holds no custom OAuth client of its own (a preset, or no client at all)`);
    const v = MountManager.OAUTH_CLIENT_VENDOR[m.type];
    // verify r1: the vendor is judged BEFORE the secret is opened — a body naming another vendor's
    // mount is refused with nothing decrypted, and its refusal names the vendor, never the key state
    // (an undecryptable OneDrive mount in a Gmail body answered `mount-secret-undecryptable`)
    if (vendor && v !== vendor) throw refuse('mount-client-vendor', `the storage mount "${MountManager.lentName(m)}" holds a ${v} client, not a ${vendor} one`);
    return { mountId: m.id, name: MountManager.lentName(m), vendor: v, clientId: String(m.clientId), _rec: m };
  }
  oauthClientOf(mountId, { vendor = null } = {}) {
    const refuse = (code, message) => { const e = new Error(message); e.code = code; return e; };
    const { _rec: m, ...head } = this.oauthClientIdOf(mountId, { vendor });
    let clientSecret;
    try { clientSecret = this._dec(m.clientSecretEnc); }
    catch (e) { throw refuse('mount-secret-undecryptable', `the storage mount "${head.name}"'s client secret cannot be decrypted with .mounts-key (${(e && e.code) || 'decrypt-failed'})`); }
    return { ...head, clientSecret };
  }
  /** B-2198 (D3): a Google mount as a raw-API credential — SERVER-ONLY, for src/server/channel-api.js's ONE fetch site:
   *  the lent client plus the mount's OAuth token (rclone's JSON), decrypted here and never answered on a route. */
  oauthTokenOf(mountId, { vendor = 'google' } = {}) {
    const c = this.oauthClientOf(mountId, { vendor });
    const m = this._state.mounts.find((x) => x.id === c.mountId);
    let token = null;
    try { token = m && m.tokenEnc ? JSON.parse(this._dec(m.tokenEnc)) : null; } catch { token = null; }
    if (!token || typeof token !== 'object') { const e = new Error(`the storage mount "${c.name}" holds no readable OAuth token — sign it in again`); e.code = 'mount-no-token'; throw e; }
    return { ...c, token };
  }

  // ═══ B-1e09 (主开发 r14128 / r14129): A STORAGE USED DIRECTLY — ONE rclone child with the storage's own remote ═══
  /** May this record be used directly? A top-level record run by rclone: not a submount, not Gmail or CephFS (no rclone remote). */
  _directOk(m) {
    if (!m || m.parentId) return false;
    try { const row = rowFor(this, m); return !!row && typeof row.rclone === 'function'; } catch { return false; }
  }
  /** The storage's own pace, as the flags the hub writes FIRST (joined form, r14129 (2)): its rate and its http form; `names` = the
   *  flags whose agent copy is refused; one run at a time on a row that declares a rate. */
  _directPace(m) {
    const MA = require('./mount-argv.js');
    const row = rowFor(this, m), r = MA.rateOf(row), flags = [], names = [];
    // the cap's cells from the ONE builder (src/mount-argv.js rateArgs: no mount flag is spelled here), each pair joined `--flag=value`
    const cap = MA.rateArgs(row);
    for (let i = 0; i + 1 < cap.length; i += 2) { flags.push(`${cap[i]}=${cap[i + 1]}`); names.push(cap[i]); }
    for (const f of MA.httpArgs(row, { http1: this._getSetting('mounts.onedriveHttp1') !== false, hasFlag: (f) => this._rcloneHasFlag(f) })) { flags.push(f); names.push(String(f).split('=')[0]); }
    return { flags, names, oneAtATime: !!(r && r.ok) };
  }
  /** B-1e09 (r14130 M6): how many principals the API access rows name on `mount:<id>` (the grants store's channel-api door, in memory) */
  _directGrantCount(id) {
    try {
      const st = this._grantsStore || require('./server/grants-store.js').forDir(this.dataDir);   // (a suite's stand-in store: _grantsStore)
      const rows = st && typeof st.rowsFor === 'function' ? st.rowsFor('channel-api', `mount:${id}`) : [];
      return (rows || []).reduce((n, r) => n + (Array.isArray(r && r.to) ? r.to.filter((e) => e && e.tier && e.tier !== 'none').length : 0), 0);
    } catch { return 0; }
  }
  /** a grant changed on a storage's credential: every client's list repaints through the list's own broadcast (the multi-client law) */
  directGrantsChanged() { try { this._notify(); } catch { } }
  /** the storage's own pace by its id (one public door: src/server/channel-api.js never reaches into this object's fields) */
  directPaceOf(id) { const m = this._state.mounts.find((x) => x.id === id); return this._directOk(m) ? this._directPace(m) : { flags: [], names: [], oneAtATime: false }; }
  /** The storages an agent may be granted directly — key-less (nothing decrypted): their ids, names, kinds and pace. */
  directStorages() {
    return this._state.mounts.filter((m) => this._directOk(m)).map((m) => { const p = this._directPace(m); return { mountId: m.id, name: m.name || m.id, type: m.type || 's3', backend: m.rcloneType || null, paced: p.names, oneAtATime: p.oneAtATime }; });
  }
  /** The storage's remote AS RCLONE NAMES IT (`VS:` and its root) — it decrypts, so null while the vault is locked or the record
   *  cannot be read; the agent writes its paths with it (no path grammar of ours) */
  directRemote(id) {
    const m = this._state.mounts.find((x) => x.id === id);
    if (!this._directOk(m)) return null;
    try { return this._rcloneFor(m).remote || null; } catch { return null; }
  }
  /** the refusals before anything is read (a storage gone, one its provider limits now) — runDirect's and directReadyOf's one list */
  _directRefusal(m) {
    if (!this._directOk(m)) return { ok: false, code: 'mount-gone', error: 'that storage is not connected here any more (or is not one rclone runs)' };
    const lv = this._liveness && this._liveness.get(m.id);
    if (lv && lv.verdict === 'limited') return { ok: false, code: 'storage_limited', error: 'the storage\'s provider is limiting its requests now (its folder reads «limited») — try again in a few minutes; nothing was run' };
    return null;
  }
  /** r14146 R3: would a direct run of this storage START now? null, or its refusal by name — gone, limited, busy (its cap), the vault
   *  locked (the sign-in cannot be read). An Approve asks it BEFORE its mark (the card stays pending) and again after it. */
  directReadyOf(id, { cwd = null } = {}) {
    const m = this._state.mounts.find((x) => x.id === id);
    const no = this._directRefusal(m); if (no) return no;
    // r14162: the run's folder judged here too, SYNCHRONOUSLY (the sweep's block, the one verdict's sync read): a card whose folder sits on a
    // wedged storage is refused before its mark — never «it runs» and a silent return to pending at every press
    if (typeof cwd === 'string' && cwd) {
      const DOOR = require('./mount-door.js'); if (DOOR.blocked(cwd)) return { ok: false, code: 'storage_blocked', error: `${DOOR.sentenceFor(cwd)} (the run's folder is on it)` };
      const CW = require('./server/cwd-wait.js'); let w = null; try { w = CW.askNow(cwd); } catch { w = null; } if (w) return { ok: false, code: 'storage_blocked', error: CW.doorWords(w, cwd, "the run's folder is on it") };
    }
    const pace = this._directPace(m), set = this._directLive().get(m.id);
    if (set && set.size >= (pace.oneAtATime ? 1 : 3)) return { ok: false, code: 'storage_busy', error: `this storage already runs ${set.size} direct command${set.size === 1 ? '' : 's'} (at most ${pace.oneAtATime ? 'one at a time: its provider sets a pace' : 'three at once'})` };
    try { this._rcloneFor(m); } catch (e) {
      if (e && e.code === 'vault_locked') return { ok: false, code: 'vault_locked', error: 'the storage\'s saved sign-in stays sealed until the vault opens — Unlock… in For you' };   // the person's press (an Approve): where to open it
      return { ok: false, code: 'mount-unreadable', error: 'the storage\'s saved sign-in could not be read' };
    }
    return null;
  }
  /** r14146: a storage REMOVED ends its own direct runs as a lock does (their group: SIGTERM, then SIGKILL after the grace) */
  endDirectRunsOf(id, why = 'storage-removed') { const set = this._directLive().get(id); for (const rec of [...(set || [])]) { try { rec.stop(why); } catch { } } }
  /** The runs going on now, by storage (their handles: an orderly exit and a lock end them by these) */
  _directLive() { if (!this._directRuns) this._directRuns = new Map(); return this._directRuns; }
  directBusy(id) { const s = this._directLive().get(id); return s ? s.size : 0; }
  /**
   * ONE DIRECT RUN of a storage (src/server/channel-api.js's run branch): the HUB spawns, never the CLI. The child's environment is
   * _rcloneFor's (serviceEnv with the rclone keep list and the egress door, plus the remote), signed as every other road (signingOf: V2 by
   * the kept verdict; an S3 storage's flag first on its argv), RCLONE_CONFIG SEALED TO A PATH THE HUB'S USER CANNOT CREATE (DIRECT_SEAL; measured: the environment's remote works,
   * nothing is created) and THIS door's mark (VS_DIRECT_RUN = the hub's identity and the run: the next start's sweep ends a child of a
   * hub that is gone). `cwd` = the run's folder, ABSOLUTE (else cwd_refused) and judged before the spawn as the vault run door judges
   * one (storage_blocked). `argv` = the command with the hub's own flags already first (rcloneArgv); no stored value on argv; stdin
   * closed. Held as the vault run door holds its own: its own process group; SIGTERM, then SIGKILL after the grace; a lock or an
   * orderly exit ends it by its handle. Stdout is read as TEXT up to `outMax`, the cut SAID (a file's bytes come by a copy to a local
   * path). Every text passes the run masker seeded with what the vault sealed (_directSecrets).
   * → { ok, exit, signal, stdout, stderr (a tail), bytes, truncated, ms, ended } | { ok: false, code, error } before a start.
   */
  async runDirect(id, argv, { cwd = null, outMax = 4 * 1024 * 1024, errTail = 16 * 1024, totalMs = 50 * 60e3, graceMs = 5000, pipeGraceMs = 2000, endAtCut = false, signal = null, spawnImpl = spawn, onStart = null, onExit = null, mayStart = null, killImpl = null } = {}) {
    // a stop's reason is a WORD of ours (caller-gone, access-ended, …) only when it carries one — a bare abort's DOMException code is a number
    const stopWord = (sg) => (sg && sg.reason && typeof sg.reason.code === 'string' && sg.reason.code ? sg.reason.code : 'caller-gone');
    // r14130 M4: THE RUN's FOLDER — absolute, or refused by name (never the hub's own folder); judged BEFORE the spawn exactly as the vault
    // run door judges a run's folder: the sweep's block, then the ONE verdict of src/server/cwd-wait.js (a child whose folder is on a
    // wedged storage would hold the hub's loop inside the spawn)
    if (typeof cwd !== 'string' || !path.isAbsolute(cwd)) return { ok: false, code: 'cwd_refused', error: 'the run\'s folder is not an absolute path — nothing ran' };
    { const m0 = this._state.mounts.find((x) => x.id === id); if (m0) await signReady(this, m0); }   // B-b8a3's follow: the help text its flag is judged by, read BEFORE the two checks of the folder (round 408: neither grows old behind it) and the last re-asks; kept for the process
    { const DOOR = require('./mount-door.js'); if (DOOR.blocked(cwd)) return { ok: false, code: 'storage_blocked', error: `${DOOR.sentenceFor(cwd)} (the run's folder is on it) — nothing ran` }; }
    { const CW = require('./server/cwd-wait.js'); let w = null; try { w = await (this._cwdAsk || CW.ask)(cwd, { label: `a run on storage ${id}` }); } catch { w = null; } if (w) return { ok: false, code: 'storage_blocked', error: CW.doorWords(w, cwd, "the run's folder is on it — nothing ran") }; }
    // 主开发 r14162 N3: AFTER the folder's await and BEFORE the spawn, with no await between them: a stop that came meanwhile (the caller
    // gone, an access ended) starts NOTHING, and the tier is asked AGAIN here (the orchestrator's synchronous hook — section 65c)
    if (signal && signal.aborted) return { ok: false, started: false, code: stopWord(signal), error: 'the run was stopped while its folder was judged — nothing ran' };
    if (typeof mayStart === 'function') { let no = null; try { no = mayStart(); } catch { no = { code: 'api_not_granted', error: 'the access could not be asked again — nothing ran' }; } if (no) return { ok: false, started: false, ...no }; }
    const m = this._state.mounts.find((x) => x.id === id);
    { const no = this._directRefusal(m); if (no) return no; }
    const pace = this._directPace(m), live = this._directLive(), set = live.get(m.id) || new Set();
    if (set.size >= (pace.oneAtATime ? 1 : 3)) return ({ ok: false, code: 'storage_busy', error: `this storage already runs ${set.size} direct command${set.size === 1 ? '' : 's'} (at most ${pace.oneAtATime ? 'one at a time: its provider sets a pace' : 'three at once'}) — wait for one to end; nothing was run` });
    let env, secrets;
    try {
      ({ env } = this._rcloneFor(m));
      secrets = this._directSecrets(m, env);
    } catch (e) {
      if (e && e.code === 'vault_locked') return { ok: false, code: 'vault_locked', error: require('./vault-blocked.js').agentWords('the storage\'s sign-in cannot be read until a person unlocks it on this instance\'s page; nothing was run') };   // the agent's words: the owner told, where to unlock
      return { ok: false, code: 'mount-unreadable', error: `the storage's saved sign-in could not be read (${String((e && e.code) || 'unreadable').slice(0, 60)}) — nothing was run` };   // r14146: by name, never a 500
    }
    argv = [argv[0], ...signingOf(this, m, env), ...argv.slice(1)];   // B-b8a3's follow: signed as the mount beside it — the flag among the hub's own, FIRST after the command word (r14129 (2))
    const ident = (() => { try { return require('./proc-identity.js').identityOf(process.pid); } catch { return null; } })();
    const runId = crypto.randomBytes(6).toString('hex');
    env.RCLONE_CONFIG = MountManager.DIRECT_SEAL;   // sealed: a path the hub's user cannot create (r14130 M3)
    env[MountManager.DIRECT_MARK] = `${ident ? `${ident.pid}.${ident.starttime}.${ident.bootId}` : `${process.pid}..`}:${runId}`;
    const t0 = Date.now(), masker = require('./vault-scrubber.js').createRunMasker(secrets, ['out', 'err']);
    let child;
    try { child = spawnImpl(this.rcloneBin(), argv, { env, cwd, stdio: ['ignore', 'pipe', 'pipe'], detached: true, windowsHide: true }); }
    catch (e) { return { ok: false, code: 'spawn-failed', error: `rclone could not be started (${String((e && e.code) || (e && e.message) || 'spawn').slice(0, 80)})` }; }
    // the start's error listener BEFORE any pipe is touched (test-hub-start-failures): a spawn that fails is said, never thrown on the loop
    let spawnErr = null, onSpawnErr = null;
    child.on('error', (e) => { progLost(this, e); spawnErr = String((e && e.code) || (e && e.message) || 'spawn').slice(0, 80); if (onSpawnErr) onSpawnErr(); });
    const rec = { child, ended: null, hard: null, exited: false };
    set.add(rec); live.set(m.id, set);
    // 主开发 r14162 N2: the group is signalled ONLY while its leader is unreaped — after the leader's «exit» every signal is a no-op (the
    // number may already be another's); the pipe grace's window included
    const killGroup = (sig) => { if (rec.exited || !child || !child.pid) return; try { if (typeof killImpl === 'function') killImpl(-child.pid, sig); else process.kill(-child.pid, sig); } catch { try { child.kill(sig); } catch { } } };   // killImpl: a suite's counting seam only
    rec.stop = (why) => { if (rec.ended || rec.exited) return; rec.ended = why; killGroup('SIGTERM'); rec.hard = setTimeout(() => killGroup('SIGKILL'), graceMs); rec.hard.unref?.(); };
    rec.killNow = (why) => { if (rec.exited) return; rec.ended = rec.ended || why; killGroup('SIGKILL'); };   // the hub's orderly exit: no grace timer outlives the process
    const bound = setTimeout(() => rec.stop('bound'), totalMs); bound.unref?.();
    const onAbort = () => rec.stop(stopWord(signal));
    if (signal) { if (signal.aborted) onAbort(); else signal.addEventListener('abort', onAbort, { once: true }); }
    // r14146 R2 — THE BYTES THE LOOP SCANS A RUN ARE BOUNDED: (a) stdout is decoded and masked only up to the cut; past it every chunk
    // is DISCARDED UNREAD (counted only); (b) a command whose stdout IS its result (`endAtCut`: the orchestrator reads PURE RCLONE_RESULT_ON_STDOUT) is ENDED at the cut;
    // (c) stderr is kept RAW in a ring bounded by twice the tail, cut at a line start, and masked ONCE at the end (the tail alone)
    let stdout = '', bytes = 0, outRaw = 0, truncated = false;
    const errRing = [], errMax = errTail * 2; let errLen = 0, errDropped = false;
    const NOTICE = /^.*NOTICE: Config file "[^"]*" not found - using defaults\s*$/gm;   // the sealed config's one line (r14128 §8)
    const { StringDecoder } = require('string_decoder');
    const dOut = new StringDecoder('utf8');
    child.stdout.on('data', (b) => {
      bytes += b.length;
      if (truncated) return;   // (a) past the cut: unread
      let chunk = b;
      if (outRaw + b.length > outMax) { chunk = b.subarray(0, Math.max(0, outMax - outRaw)); truncated = true; }
      outRaw += chunk.length;
      try { stdout += masker.push('out', dOut.write(chunk)).out || ''; } catch { }
      if (truncated && endAtCut) rec.stop('output-bound');   // (b)
    });
    child.stderr.on('data', (b) => {
      errRing.push(b); errLen += b.length;
      while (errLen > errMax && errRing.length > 1) { errLen -= errRing.shift().length; errDropped = true; }
      if (errLen > errMax) { errRing[0] = errRing[0].subarray(errLen - errMax); errLen = errMax; errDropped = true; }
    });
    if (child.pid && typeof onStart === 'function') { try { onStart({ pid: child.pid }); } catch { } }   // r14146 R3 / R4: the card's road hears «rclone STARTED» (a spawn that fails has no pid)
    return new Promise((resolve) => {
      let done = false, exitGrace = null;
      const finish = (exit, sig, spawnErr = null) => {
        if (done) return; done = true;
        clearTimeout(bound); if (rec.hard) clearTimeout(rec.hard); if (exitGrace) clearTimeout(exitGrace);
        if (signal) { try { signal.removeEventListener('abort', onAbort); } catch { } }
        // no group kill AFTER the leader's exit: its number may already be another's (rclone starts no child of its own; a bound, a lock
        // and an exit end the group while its leader is unreaped — the pid census's handle row)
        set.delete(rec); if (!set.size) live.delete(m.id);
        let rawErr = Buffer.concat(errRing).toString('utf8');
        if (errDropped) { const nl = rawErr.indexOf('\n'); rawErr = nl >= 0 ? rawErr.slice(nl + 1) : '[a stderr line longer than the kept tail was dropped]\n'; }   // (c) cut at a line start: never half a value
        let errOut = '';
        try { stdout += masker.push('out', dOut.end()).out || ''; const a = masker.push('err', rawErr); const z = masker.end(!!rec.ended); stdout += (a.out || '') + (z.out || ''); errOut = (a.err || '') + (z.err || ''); } catch { errOut = ''; }
        const stderr = errOut.replace(NOTICE, '').replace(/^\s*\n/gm, '').slice(-errTail);
        if (spawnErr) return resolve({ ok: false, code: 'spawn-failed', started: false, error: `rclone could not be started (${spawnErr})`, ms: Date.now() - t0 });
        resolve({ ok: exit === 0 && !rec.ended, started: true, exitCode: exit, signal: sig || null, stdout, stderr, bytes, truncated, ms: Date.now() - t0, ended: rec.ended, scanned: masker.scanned });
      };
      onSpawnErr = () => finish(null, null, spawnErr); if (spawnErr) onSpawnErr();
      // the smaller point of r14146: a helper that holds the pipes after rclone exits (an sftp remote's own ssh) holds neither the answer
      // nor the slot past a short grace — the answer at the exit plus the grace; the pipes let go (no signal: the leader is gone)
      child.on('exit', (code, sig) => {
        rec.exited = true; clearTimeout(bound); if (rec.hard) { clearTimeout(rec.hard); rec.hard = null; }   // N2: the leader is reaped — no timer signals its number
        if (typeof onExit === 'function') { try { onExit({ code, sig }); } catch { } }
        if (done || exitGrace) return; exitGrace = setTimeout(() => { try { child.stdout.destroy(); child.stderr.destroy(); } catch { } finish(code, sig); }, pipeGraceMs); exitGrace.unref?.();
      });
      child.on('close', (code, sig) => finish(code, sig));
    });
  }
  /** The run masker's seed (8 bytes and more: a shorter one cannot be masked without masking ordinary text — a said limit): the record's
   *  sealed cells, a token's access and refresh parts, and a password's obscured form (WebDAV and SFTP ride the environment obscured). */
  _directSecrets(m, env) {
    // r14130 M5: THE SEEDS ARE WHAT THE VAULT SEALED, NOTHING ELSE — the record's sealed cells as _connOf hands them (every `…Enc` cell,
    // decrypted; a sealed map's values each), the two parts inside a token's JSON, and a password's obscured form as it rides the
    // environment; never a plain field (a drive's id, a root folder's id, an access key's id: a listing prints those)
    const vals = new Set();
    const add = (v) => { if (typeof v === 'string' && Buffer.byteLength(v) >= 8) vals.add(v); };
    const conn = this._connOf(m) || {};
    const take = (blob) => {
      let plain = null; try { plain = this._dec(blob); } catch { plain = null; }
      if (typeof plain !== 'string') return;
      add(plain);
      let j = null; try { j = JSON.parse(plain); } catch { j = null; }
      if (j && typeof j === 'object' && !Array.isArray(j)) { add(j.access_token); add(j.refresh_token); }
    };
    for (const [f, cell] of Object.entries(conn)) {
      if (!/Enc$/.test(f) || !cell) continue;
      if (typeof cell === 'string') take(cell);   // a sealed cell (a blob is the string iv.tag.data)
      else if (typeof cell === 'object' && !Array.isArray(cell)) { for (const b of Object.values(cell)) if (typeof b === 'string') take(b); }   // a sealed map (paramsEnc, extraParamsEnc): each value
    }
    for (const [k, v] of Object.entries(env || {})) if (/^RCLONE_CONFIG_VS_PASS$/.test(k)) add(v);   // the obscured form a WebDAV / SFTP password rides in
    return [...vals].map((value, i) => ({ value, label: `storage-secret-${i + 1}` }));
  }
  /** An orderly exit, or a lock: every direct run ends by its handle (its group: SIGTERM, then SIGKILL after the grace). */
  endDirectRuns(why = 'hub-exit') { for (const set of this._directLive().values()) for (const rec of [...set]) { try { if (why === 'hub-exit') rec.killNow(why); else rec.stop(why); } catch { } } }
  /** THE NEXT START's SWEEP (r14129 (3)): a process that carries THIS door's mark of a hub that is GONE (provably: the identity the mark
   *  names answers false) is SIGKILLed; nothing wider — another hub's runs and an unprovable mark are left alone. Off the loop.
   *  r14130 M10 / r14146: per process, its IDENTITY first (proc-identity), then its PROGRAM's name (only rclone's own are opened further),
   *  then its environment — each read BOUNDED (`readMs`; a process stuck on a wedged mount holds such a read: the sweep gives up on it,
   *  and after one such read it stops, so a start spends at most one pool thread) — the mark matched at a NUL boundary only (never
   *  inside another variable's value), and the signal sent to the identity taken first, only while it still answers alive.
   *  The seams (`procRoot`, `readdir`, `readFile`, `PI`) are the suites' stand-in process table. → how many were ended. */
  async sweepDirectOrphans({ procRoot = '/proc', readdir = (d) => fs.promises.readdir(d), readFile = (f) => fs.promises.readFile(f, 'latin1'), PI = require('./proc-identity.js'), readMs = 2000, self = process.pid } = {}) {
    const needle = `${MountManager.DIRECT_MARK}=`;
    await placeKnown(this);
    const programs = new Set(['rclone', (() => { try { return path.basename(String(this.rcloneBin())).slice(0, 15); } catch { return 'rclone'; } })()]);
    let stuck = false;
    const bounded = (f) => new Promise((resolve) => {
      let done = false; const t = setTimeout(() => { if (!done) { done = true; stuck = true; resolve(null); } }, readMs); t.unref?.();
      Promise.resolve().then(() => readFile(f)).then((v) => { if (!done) { done = true; clearTimeout(t); resolve(typeof v === 'string' ? v : Buffer.isBuffer(v) ? v.toString('latin1') : null); } }, () => { if (!done) { done = true; clearTimeout(t); resolve(null); } });
    });
    let names = [];
    try { names = await readdir(procRoot); } catch { return 0; }
    let n = 0;
    for (const d of names) {
      if (stuck) break;
      if (!/^\d+$/.test(String(d)) || Number(d) === self) continue;
      const comm = await bounded(`${procRoot}/${d}/comm`);   // r14162: the program's name FIRST — the loop's work follows rclone's own
      if (comm == null || !programs.has(comm.replace(/\n$/, ''))) continue;
      let target = null; try { target = PI.identityOf(Number(d)); } catch { target = null; }
      if (!target) continue;   // an identity that cannot be read: left alone (taken BEFORE the environment is read)
      const environ = await bounded(`${procRoot}/${d}/environ`);
      if (environ == null) continue;
      const at = environ.startsWith(needle) ? 0 : (() => { const i = environ.indexOf(`\0${needle}`); return i < 0 ? -1 : i + 1; })();
      if (at < 0) continue;
      const end = environ.indexOf('\0', at);
      const val = environ.slice(at + needle.length, end < 0 ? undefined : end);
      const [hub] = val.split(':'); const [pid, starttime, bootId] = String(hub || '').split('.');
      if (!pid || !starttime) continue;
      let alive = null; try { alive = PI.aliveIdentity({ pid: Number(pid), starttime, bootId }); } catch { alive = null; }
      if (alive !== false) continue;   // only a hub PROVABLY gone (unprovable: left alone)
      try { const r = PI.signalIdentity(target, 'SIGKILL'); if (r && r.ok) n++; } catch { }
    }
    return n;
  }

  /**
   * The DECRYPTED connection config for the edit dialog (user directive: prefill the REAL current values instead of
   * "blank = keep" placeholders) — EXCEPT every SECRET (THE WRITE-ONLY LAW above: named in `held`, never sent).
   * Served only on the cookie-authed config route. Env-provisioned records return no secrets (their connection is
   * deployment-owned and not editable anyway).
   */
  /** Would config(id) carry any SEALED byte? (the acceptance reader: every Edit open inside the reveal window audited a
   *  «vault-reveal» for a record that, under the write-only law, reveals nothing sealed). Only a raw rclone record's PLAIN
   *  parameters are sealed AND shown — the route asks the vault's reveal (paced, audited) only then. */
  revealNeeded(id) {
    const m = this._get(id);
    // judged by the ANSWER's own `secretParams` (the rule read the value: a blanked credential URL is no longer a URL)
    const sp = new Set(this.config(id).secretParams || []);
    return [['paramsEnc', 'param:'], ['extraParamsEnc', 'extraParams:']].some(([k, pre]) => { const v = m && m[k]; if (!v || typeof v !== 'object' || Array.isArray(v)) return false; return Object.keys(v).some((p) => !sp.has(pre + p)); });
  }
  config(id, { masked = false } = {}) {
    const m = this._get(id);
    // lane vault-contents-window r2 (verify r1): outside the page's reveal window every sealed field answers the MASK and
    // is named in `masked` (the dialog leaves it as it is unless a new value is typed); the rest of the record is real
    if (masked) {
      const out = this.config(id);
      const names = [], secretOut = new Set(out.secretParams || []);   // the write-only fields stay blank — never the mask of a plain one
      for (const [k, v] of Object.entries(m)) {
        if (!/Enc$/.test(k) || !v) continue;
        const name = k.slice(0, -3);
        if (typeof v === 'string' && out[name] !== undefined) { out[name] = VAULT_MASK; names.push(name); }
        else if (typeof v === 'object' && !Array.isArray(v) && out[name] && typeof out[name] === 'object') for (const p of Object.keys(v)) if (p in out[name] && !secretOut.has(`${name === 'params' ? 'param' : name}:${p}`)) { out[name][p] = VAULT_MASK; names.push(`${name === 'params' ? 'param' : name}:${p}`); }
      }
      return { ...out, masked: names };
    }
    const dec = (b) => (b ? this._dec(b) : undefined);
    const base = {
      id: m.id, name: m.name, kind: this._kindOf(m), parentId: m.parentId || null,
      mode: m.mode, customPath: m.customPath || '', origin: m.origin,
    };
    if (m.origin === 'my-storage') return { ...base, type: m.type || 's3', envLocked: true };
    if (m.parentId) {
      const p = this._get(m.parentId);
      return {
        ...base, type: p.type || 's3',
        bucket: m.bucket, prefix: m.prefix, remotePath: m.remotePath,
        driveFolder: m.driveFolder, driveMode: m.driveMode, teamDriveId: m.teamDriveId, rootFolderId: m.rootFolderId,
        driveType: p.driveType, sshPath: m.sshPath,
      };
    }
    const out = { ...base, type: m.type || 's3' };
    rowFor(this, m).config?.(m, out, dec, this);
    if (m.extraParamsEnc) out.extraParams = Object.fromEntries(Object.entries(m.extraParamsEnc).map(([k, v]) => [k, this._dec(v)]));
    return writeOnly(out, m);
  }

  // ── CRUD ──

  add(cfg) {
    this._hold.refuse('connecting storage');
    // a raw rclone cfg of a backend another row ADOPTS (ONE Google Drive, OneDrive, the cloud list) is added as that row
    const adopter = rowFor(this, cfg).rawRclone && this._adopterOf(cfg.rcloneType);
    if (adopter) cfg = adopter.fromRclone(cfg);
    const type = cfg.type || 's3';
    if (!cfg.name) throw new Error('name required');
    if (this._state.mounts.some(m => m.name === cfg.name)) throw new Error('A mount with that name exists');
    if (cfg.customPath && !path.isAbsolute(cfg.customPath)) throw new Error('Custom path must be absolute');
    const m = {
      id: 'mnt-' + crypto.randomBytes(5).toString('hex'),
      name: String(cfg.name).slice(0, 60),
      type,
      origin: cfg.origin || 'manual',
      mode: cfg.mode === 'ro' ? 'ro' : 'rw',
      customPath: cfg.customPath || null,
      expiresAt: cfg.expiresAt || null,
      desired: 'unmounted',
      createdAt: Date.now(),
    };
    const row = PROVIDERS.byId[type];
    if (!row || !row.create) throw new Error('unknown mount type: ' + type);
    row.create(m, cfg, this);
    // Advanced: extra rclone params merged into ANY type's config (custom API
    // keys, tuning flags, etc.) — encrypted like everything else.
    if (cfg.extraParams && typeof cfg.extraParams === 'object' && Object.keys(cfg.extraParams).length) {
      m.extraParamsEnc = {};
      for (const [k, v] of Object.entries(cfg.extraParams)) m.extraParamsEnc[k] = this._enc(String(v));
    }
    this._state.mounts.push(m);
    this._save({ now: true, why: 'a storage added' });
    this._afterSave(() => this._notify(), 'a storage added');   // B-574d S-mounts: its broadcast rides the landing
    return m.id;
  }

  /**
   * Add a SUBMOUNT under any storage record (user-refined model: EVERY
   * connection can act as a credential — remote:path children). The child
   * carries only its own path (+ name/mode/mountpoint) and resolves
   * connection settings from the parent at use time — refreshing the
   * parent's token/keys heals every child.
   */
  addChild(parentId, cfg = {}) {
    const p = this._get(parentId);
    if (p.parentId) throw new Error('Submounts can\'t nest — add it under the top-level connection');
    if (!cfg.name) throw new Error('name required');
    if (this._state.mounts.some(m => m.name === cfg.name)) throw new Error('A mount with that name exists');
    if (cfg.customPath && !path.isAbsolute(cfg.customPath)) throw new Error('Custom path must be absolute');
    const m = {
      id: 'mnt-' + crypto.randomBytes(5).toString('hex'),
      name: String(cfg.name).slice(0, 60),
      parentId,
      origin: 'manual',
      mode: cfg.mode === 'ro' ? 'ro' : 'rw',
      customPath: cfg.customPath || null,
      desired: 'unmounted',
      createdAt: Date.now(),
    };
    const row = rowFor(this, p);
    if (!row.child) throw new Error(`credentials of type "${p.type}" don't support mount points yet`);
    row.child(m, cfg, p, this);
    this._state.mounts.push(m);
    this._save({ now: true, why: 'a folder added' });
    this._afterSave(() => this._notify(), 'a folder added');   // B-574d S-mounts: its broadcast rides the landing
    return m.id;
  }

  /** Manual convert: mount ⇄ credential (auto-detect covers the common case). */
  async convert(id, to) {
    const m = this._get(id);
    if (m.parentId) throw new Error('A mount point under a credential can\'t be converted');
    if (m.origin === 'my-storage') throw new Error('Deployment-provisioned storage can\'t be converted');
    if (to === 'credential') {
      if (this._upOrComing(m)) await this.unmount(id);
      m.kind = 'credential';
      m.desired = 'unmounted';
      this._errors.delete(id);
    } else {
      if (this._childrenOf(id).length) throw new Error('Remove its mount points first');
      delete m.kind;
    }
    this._save({ now: true, why: 'a storage converted' });
    this._afterSave(() => this._notify(), 'a storage converted');   // B-574d S-mounts: its broadcast rides the landing
    return m.id;
  }

  async remove(id) {
    const m = this._get(id);
    // Env-provisioned personal storage is managed by the DEPLOYMENT (user
    // directive): deleting it in-app is confusing (a changed provisioning
    // re-imports it) — rename/edit instead. Unmount still works.
    if (m.origin === 'my-storage') {
      throw new Error('This storage is provisioned by your deployment and can\'t be deleted here — you can rename or edit it, and Unmount disconnects it.');
    }
    // Children resolve their connection through the parent — deleting the
    // credential out from under them would break every one of them.
    if (this._kindOf(m) === 'credential' && this._childrenOf(id).length) {
      throw new Error('This credential still has mount points under it — remove those first.');
    }
    try { this.endDirectRunsOf(id, 'storage-removed'); } catch { }   // r14146 (B-1e09): after the two refusals — a person who removes a storage expects its direct runs to stop
    this._freshAfresh(id);   // r10551: a removed storage's two clocks and its episode are forgotten — r10601 (1): after the two refusals (a refused removal keeps them)
    const mpRemoved = this.pathOf(m);
    if (this._upOrComing(m)) await this.unmount(id);
    if (m.parked) this._unpark(m, 'removed');   // B-5ce7: its For-you item resolves with it
    fs.promises.rm(this._evidenceFile(id), { force: true }).catch(() => { });   // the cure (r7301 S6): its evidence leaves with the record
    if (logHome(this, m) !== this._logDir) for (const end of ['.log', '.log.1']) fs.promises.rm(path.join(logHome(this, m), id + end), { force: true }).catch(() => { });   // 主开发 r19000: a log beside the caches lies where nobody looks for it any more
    this._killedSaid?.delete(id); try { this.onAnswered?.(m); } catch { }
    try { this.onRemoved?.(m); } catch { }   // its stranded-files notice too (the cap counts live records)
    this._unmountWhy?.delete(id);   // its follow: a press's reason leaves with the record
    this._unmountNotOnDisk?.delete(id);   // B-574d (r4853): …and its «not on disk yet» mark
    this._mountGen?.delete(id); this._cantTell?.delete(mpRemoved);   // B-e783: its generation and any «can't tell» wait leave with the record (after the unmount, which moves it)
    this.unblockPath(mpRemoved);   // r9718 M3: the sweep's block (a hung root's hold) leaves with its record
    this._holdForget(id);   // r9865 (its read): and its holds' entries
    this._rates?.delete(id);   // 主开发 r9302 (4): its daemon's kept rate («paced») leaves with it
    this._state.mounts = this._state.mounts.filter(x => x.id !== id);
    setTimeout(() => this._cleanupEmptyMountpoint(mpRemoved, id), 1500);
    this._errors.delete(id); this._errorCodes?.delete(id);   // B-af94: the code goes with its record
    this._cursorOwed?.delete(id);   // item six: a removal owed for its old cursor goes with the record (its folder goes; a removal on the thread answers absent)
    this._reconnects?.delete(id); this._cacheLooks?.delete(id); this._cacheSaid?.delete(id); this._cacheUnread?.delete(id);
    // a CHILD removes the cache (up to vfsCacheMaxSizeGB, 164 788 files over NFS on the owner's box): fs.rm on the
    // libuv threadpool is the FUSE-threadpool outage class this module exists to prevent (lane vfs-cache-local)
    for (const dir of new Set([this._cacheDirOf(m), m.cacheOld].filter(Boolean))) this._dropCacheDir(m, dir, { removing: true });
    this._save({ now: true, why: 'a storage removed' });
    // B-574d S-mounts: its broadcast and the client check ride the landing; B-e40d: a removed mount is no longer counted on its preset's old client
    this._afterSave(() => { this._notify(); this.clientSwapCheck().catch(() => { }); }, 'a storage removed');
  }

  /**
   * Edit a mount's connection settings. Empty/undefined secret fields keep
   * the stored value. A mounted target is unmounted, patched, and remounted.
   * Renaming is refused while a bridge share references the mount's path
   * (the share's chroot would silently break — user-flagged risk).
   */
  /** ITEM SIX (主开发 r12289 / r12293 / r12393, lane nl-mounts): THE RESEED's CURSOR REMOVAL, OFF THE HUB's LOOP. A Gmail storage whose scope
   *  changed drops its sync worker's cursor (the state file in the storage's OWN folder — the mount base or a custom path, which may stand
   *  on a network file system): forgotten in the store writer FIRST, at the reseed (its owed write dropped; one already in flight lands and
   *  is unlinked after it — forget's own law), and the storage marked OWED its removal. The removal itself runs on the WRITER's THREAD
   *  (removeAfter), never fs.rmSync on the loop, handed by the first wait (_cursorWait): the edit's, AFTER its own record landed (an unlink
   *  holds the writer's whole-writes lane while it runs — handed first, a hung folder would hold the edit's own save), or a connect's. The
   *  storage stays owed until a removal answers removed (or absent: gone either way); one refused is handed again at the next connect. */
  _cursorOwe(id, file) {
    const W = this._writer();
    try { W.forget(file); } catch { }
    (this._cursorOwed || (this._cursorOwed = new Map())).set(id, { file, run: null, wait: null });
  }
  _cursorRun(id, e) {
    const W = this._writer();
    let p;
    // its follow (主开发 r13011 (1)): M2 ON EVERY ROAD — the removal is handed with `after` naming the store's own file (the writer's key), so
    // it waits for every owed state of mounts.json: a connect by another page (or a second reseed's entry) that hands it before the edit's
    // record landed still removes the cursor only after that record is on disk
    try { p = typeof W.removeAfter === 'function' ? Promise.resolve(W.removeAfter(e.file, { after: [this._file] })) : Promise.resolve({ removed: false }); } catch { p = Promise.resolve({ removed: false }); }
    const run = p.then((r) => r || { removed: false }, () => ({ removed: false }));
    // r12934 (a): GONE IS TRUE AND NOTHING ELSE — the writer's removed read as exactly true, or its own word for a file not there
    // ('absent'); (b) no why travels on: the edit and a connect read gone alone, so no error's message (it may hold a path) is kept
    const goneOf = (r) => !!r && (r.removed === true || r.why === 'absent');
    // ONE bounded wait a removal, from the removal's start: the edit and every connect of that storage JOIN it — ALWAYS bounded (_cursorBound)
    const ms = this._cursorBound();
    // its timer is NOT unref'd: the writer's thread never holds the process, so a process with nothing else alive (a suite) would exit with the
    // removal unanswered; the timer goes the moment the removal answers, and holds the hub at most the bound
    const bounded = Promise.race([run, new Promise((res) => { const t = setTimeout(() => res({ removed: false }), ms); run.then(() => clearTimeout(t)); })]);
    e.run = run;
    e.wait = bounded.then((r) => ({ gone: goneOf(r) }));
    run.then((r) => { if (this._cursorOwed?.get(id) !== e) return; if (goneOf(r)) this._cursorOwed.delete(id); else e.run = null; });   // answered: gone ⇒ owed no more; refused ⇒ still owed, handed again at the next connect
  }
  /** r12934 (c): THE CURSOR WAIT IS ALWAYS BOUNDED — the store's own bound (_bound: the writer's sync bound) when its writer states one. The
   *  real writer always does (flushDeadline), so it is nothing only for a writer without it (a suite's stand-in); then the writer's own
   *  default sync bound: a third of the stop's grace (store-pace syncBoundMs of stopGraceOf — 30 s under systemd, 10 s in a pod) */
  _cursorBound() { const b = this._bound(); if (Number.isFinite(b)) return b; const P = require('./store-pace.js'); return P.syncBoundMs(P.stopGraceOf(process.env).graceMs); }
  /** → { gone }: the wait a reseeding edit and any connect of that storage share — nothing owed ⇒ gone at once; a removal answered
   *  refused ⇒ handed again (a fresh bound); one still on the thread past its bound ⇒ { gone: false } at once */
  _cursorWait(id) {
    const e = this._cursorOwed?.get(id);
    if (!e) return Promise.resolve({ gone: true });
    if (!e.run) this._cursorRun(id, e);
    return e.wait;
  }
  async update(id, patch = {}) {
    const m = this._get(id);
    let reseeded = false;   // item six: this edit changed a sync worker's scope — its cursor's removal is awaited before any reconnect
    if (patch.name && patch.name !== m.name) {
      if (this._state.mounts.some(x => x.id !== id && x.name === patch.name)) throw new Error('A mount with that name exists');
      const myPath = this.pathOf(m);
      // pathGuard is injected by the server (bridge-share tokens live in
      // webdav.js's MountTokens — their chroot roots are filesystem paths
      // that a rename would silently break; user-flagged risk).
      if (this.pathGuard && this.pathGuard(myPath)) {
        throw new Error('A shared link points into this mount — revoke it before renaming (the share path would break).');
      }
    }
    // D2 (docs/design-integrations-per-account.zh.md §6), held HERE and not
    // only in the storage Edit dialog: switching the OAuth client of a record
    // that holds a token IS a re-authorization — a token only works with the
    // client that minted it, so a bare PATCH that re-points the client beside
    // the old token ends in `invalid_client` at the next refresh. Refused by
    // name BEFORE anything is touched; the client lands WITH its token
    // (drive-token {token, client}, or this PATCH carrying `token`).
    this._refuseClientSwitch(m, patch);
    // Fail-FAST on an unwritable new mountpoint BEFORE touching the live
    // mount (2.227.2, user report: the failure only surfaced at reconnect,
    // leaving a half-state stuck between old and new paths). An early throw
    // keeps the mount up and the record untouched.
    if (patch.customPath !== undefined) {
      const cpNew = String(patch.customPath || '').trim();
      if (cpNew && !path.isAbsolute(cpNew)) throw new Error('Custom path must be absolute');
      if (cpNew && cpNew !== (m.customPath || '')) await this._ensureMountpointDir(cpNew, { id: m.id });
    }
    const wasMounted = this._wanted(m);   // asked behind the wait for a new path's folder: a Disconnect pressed in it is the person's word (主开发 r18937)
    // The edit's own unmount moves the person's word at its call: what moves it behind that is a person's Disconnect, pressed while this edit waits (for
    // the unmount, the landing). It stands, and nothing reconnects against it (r13011 (2))
    if (wasMounted) this._goesOn(id);
    const down = this._upOrComing(m) ? this.unmount(id) : null, word0 = this._word?.get(id) || 0;
    await down;
    if (patch.name) m.name = String(patch.name).slice(0, 60);
    if (patch.mode === 'ro' || patch.mode === 'rw') m.mode = patch.mode;
    if (patch.customPath !== undefined) {
      const cp = String(patch.customPath || '').trim();
      if (cp && !path.isAbsolute(cp)) throw new Error('Custom path must be absolute');
      const oldMp = this.pathOf(m);
      m.customPath = cp || null;
      // Mountpoint moved → the old (already unmounted above) directory is a
      // leftover husk; sweep it if empty.
      if (this.pathOf(m) !== oldMp) setTimeout(() => this._cleanupEmptyMountpoint(oldMp, m.id), 1500);
    }
    // Env-provisioned storage: the CONNECTION is deployment-owned (endpoint/
    // bucket/keys come from env and a change re-imports) — name, mountpoint
    // and mode are the only editable fields (user directive).
    const envLocked = m.origin === 'my-storage';
    const connectionKeys = ['endpoint', 'bucket', 'prefix', 'accessKey', 'secretKey', 'sessionToken', 'rcloneType', 'remotePath', 'params', 'driveFolder', 'driveMode', 'teamDriveId', 'rootFolderId', 'token', 'clientId', 'clientPreset', 'clientSecret', 'syncCount', 'labelIds', 'query', 'groupBy', 'driveId', 'driveType', 'region', 'url', 'user', 'pass', 'bearerToken', 'sshHost', 'sshUser', 'sshPort', 'sshPath', 'keyPath', 'cephMonHosts', 'cephFsName', 'cephPath', 'cephUser', 'cephSecret'];
    if (envLocked && connectionKeys.some((k) => patch[k] !== undefined && patch[k] !== '')) {
      throw new Error('This storage is provisioned by your deployment — its connection settings can\'t be edited here (name and mount point can).');
    }
    const setIf = (k, transform = (v) => String(v)) => { if (patch[k] !== undefined && patch[k] !== '') m[k] = transform(patch[k]); };
    // A mount point under a credential owns ONLY its path — connection fields
    // live on (and are edited via) the parent credential.
    const parentType = m.parentId ? (this._get(m.parentId).type || 's3') : null;
    if (!envLocked) {
      // the row edits the record: a mount point's PARENT row its path (`updateChild`), a top-level record its own row
      const row = parentType ? PROVIDERS.rowOf(parentType) : rowFor(this, m);
      const said = parentType ? row.updateChild?.(m, patch, setIf, this) : row.update?.(m, patch, setIf, this);
      // a sync worker's scope change answers 'reseed': its state file goes (the folder is the dedup index)
      // B-574d (lane nl-journals): the Gmail cursor is the store writer's — forgotten there FIRST, so an owed write never brings the old cursor back;
      // item six (主开发 r12289 / r12293 / r12393): then REMOVED ON THE WRITER's THREAD, never on the hub's loop (_cursorOwe, _cursorWait)
      if (said === 'reseed' && row.syncStateFile) { reseeded = true; this._cursorOwe(m.id, path.join(this.pathOf(m), row.syncStateFile)); }
    }
    // STILL WANTED: written with the edit, so that an edit whose landing fails (a drive that does not answer) leaves a storage that the sweep starts. One whose old
    // sync point goes first says at its end whether it is connected again: there only a landing that fails writes it
    const wish = () => { if (wasMounted && (this._word?.get(id) || 0) === word0) m.desired = 'mounted'; };
    if (!reseeded) wish();
    const reads = this._editOwed ??= new Set(), before = reads.delete(id);   // the credentials whose readers wait for the landing of an edit; what an earlier one left to its landing is this one's now
    try { this._save({ now: true, why: 'a storage edited' }); await this._landed('a storage edited', { press: true }); } catch (e) {
      wish(); if (m.desired === 'mounted' && this._authRefused(m)) { this._errors.delete(id); this._notify(); }
      // row B-574d (c): the edit stands and lands by itself, so what reads this credential is connected anew as it does, once (as behind a Drive sign-in): nobody presses Save a second time
      if (e.owed && this._kindOf(m) === 'credential' && !reads.has(id)) { reads.add(id); this._afterSave(() => { if (!reads.delete(id) || !this._state.mounts.some((x) => x.id === id)) return; this._notify(); (async () => { for (const c of this._childrenOf(id)) await this._bounce(c); })().catch(() => { }); }, 'a storage edited'); }
      else if (before) reads.add(id);
      throw e;
    }   // B-574d S-mounts: awaited — its remount and bounce come after it. A refusal that its row still says was given to the settings before, and the sweep would never start it over that (主开发 r19169)
    // its follow (r13011 (3)): NO WAIT WHERE NOTHING RECONNECTS — a storage that was not connected is answered saved at once; its removal is
    // handed now (after its record lands, (1)) and the connect's own gate (mount) holds the owed mark
    if (reseeded && !wasMounted) this._cursorWait(id);
    const cursor = reseeded && wasMounted ? await this._cursorWait(id) : { gone: true };   // item six (r12393): the old cursor's removal, handed now (the record landed), answered BEFORE any reconnect under the writer's sync bound
    if (!this._state.mounts.some((x) => x.id === id)) throw MW.refusal('storage_removed_meanwhile');   // R2 (r12289 S2): removed (another page) while its landing waited — said by name; nothing is reconnected
    this._notify();
    this.clientSwapCheck().catch(() => { });   // B-e40d: a renamed mount, or one moved to another preset key, is said as it is now
    if (!cursor.gone) throw MW.refusal('sync_point_not_removed');   // item six, line (5): SAVED, its old sync point not removed yet — NOT reconnected (the worker would start from the old cursor), said once
    // Auto-remount after an edit — a FAILED remount must reach the row (the
    // swallowed catch here was why an unwritable path change looked like a
    // successful save; no-silent-failure rule).
    // its follow (r13011 (2)): THE PERSON's WORD READ AGAIN AFTER THE WAITS — a Disconnect pressed meanwhile (another page) stands: nothing
    // reconnects against it (word0, above)
    if (wasMounted && (this._word?.get(id) || 0) === word0) {
      try { await this.mount(id); }
      catch (e) { if (!this._errors.get(id)) { this._errors.set(id, this._sayE(id, e)); this._notify(); } }
    }
    // Editing a CREDENTIAL (token refresh, endpoint change) must reach every
    // mount point that resolves through it — bounce the mounted children.
    if (this._kindOf(m) === 'credential') {
      for (const c of this._childrenOf(id)) await this._bounce(c);
    }
    return m.id;
  }

  /** The OAuth client a Drive / Gmail record RESOLVES to, as an identity
   *  string — the way `_driveClient` / gmail-sync `_client` resolve it: a
   *  custom id wins (Gmail: id + secret), else the preset key, else the
   *  resolver's own fallback (the only preset, else `default`, else the
   *  built-in). The secret is NOT the identity (a rotated secret of the same
   *  client keeps its tokens). The client-side twin is sidebar-mounts
   *  `_mountClientSwitch`. */
  static _clientIdentity(type, r) {
    const presets = MountManager.drivePresets();
    const fallback = presets.length === 1 ? presets[0].key : (presets.find((p) => p.key === 'default')?.key || '');
    const custom = PROVIDERS.rowOf(type).presetClient?.idAlone ? (r.clientId || '') : (r.clientId && r.hasSecret ? r.clientId : '');
    return custom ? `custom:${custom}` : `preset:${r.clientPreset || fallback}`;
  }

  /** D2 at the server: throw `client-change-needs-reauth` when `patch`
   *  would re-point a token-holding Drive / Gmail record's client without
   *  the token minted under the new one. Mirrors update()'s own write
   *  semantics (Drive: `clientPreset` any value, `clientId` only when
   *  non-empty; Gmail: `clientPreset` only). */
  _refuseClientSwitch(m, patch) {
    const type = m.type || 's3', pc = rowFor(this, m).presetClient;
    if (!pc || m.parentId || m.origin === 'my-storage' || !m.tokenEnc) return;
    if (patch.token !== undefined && String(patch.token).trim() !== '') return; // the token lands with its client
    const cur = { clientId: m.clientId || '', clientPreset: m.clientPreset || null, hasSecret: !!m.clientSecretEnc };
    const next = { ...cur };
    if (patch.clientPreset !== undefined) next.clientPreset = patch.clientPreset ? String(patch.clientPreset) : null;
    if (pc.idAlone && patch.clientId !== undefined && patch.clientId !== '') next.clientId = String(patch.clientId);
    if (MountManager._clientIdentity(type, cur) === MountManager._clientIdentity(type, next)) return;
    const e = new Error('Switching the OAuth client needs a new sign-in — use Re-authorize (a token only works with the client that minted it; the new client is saved together with the token minted under it)');
    e.code = 'client-change-needs-reauth';
    throw e;
  }

  _get(id) {
    this._hold.refuse('this storage change');   // held: no record is known — refused by name, never «mount not found»
    const m = this._state.mounts.find(x => x.id === id);
    if (!m) throw new Error('mount not found');
    return m;
  }

  // ── Mount / unmount ──

  // rclone requires PASS-type params in its reversible obscured form. We store the
  // REAL secret AES-GCM'd (secret-box — our actual protection) and produce the
  // obscured form IN-PROCESS at use time (src/rclone-obscure.js, a public algorithm).
  // It used to shell out to `rclone obscure <plain>`: the password rode the child's
  // ARGV — readable in /proc/<pid>/cmdline by any local user — on a SYNC exec that
  // blocked the loop. A secret never rides argv; a public algorithm runs in-process.
  // `rec` = the record it is of: its kept start gives the SAME form at every start (_keepPassStart below); none kept — a check before its
  // first connect — is a new form, as before.
  _obscure(plain, rec = null) {
    return rcloneObscure(String(plain), this._passStart(rec, plain));
  }
  _passStart(rec, plain) {
    const kept = rec && rec.passStart && rec.passStart.sealed;
    if (!kept) return null;
    try { return startOf(this._dec(kept), plain); } catch { return null; }   // one that cannot be opened is none: the next connect makes another
  }
  /** A CONNECT's first step for a storage with a pass-phrase (主开发 r15248 B (1)): the record that holds it (a folder's is its parent's) gets the
   *  start of its obscured form, once for that pass-phrase — else the program's cache folder has another name at every connect and what waited
   *  in the old one is never uploaded. `passStart {sealed}`, not «…Enc»: no page field's secret (the convention of `mintedClient`). A changed
   *  pass-phrase gets a new one here; an export carries none (another hub makes its own). */
  _keepPassStart(m) {
    const h = m.parentId ? this._get(m.parentId) : m;
    if (!h.passEnc) return;
    const plain = this._dec(h.passEnc);
    if (this._passStart(h, plain)) return;
    h.passStart = { sealed: this._enc(newStart(plain)) };
    this._save();
  }

  /** Per-type rclone env + remote string for a mount record. */
  _rcloneFor(m) {
    m = this._connOf(m); // child mounts resolve to credential + own path
    const R = 'VS';
    const P = (k) => `RCLONE_CONFIG_${R}_${k}`;
    const cfg = {};   // the provider's RCLONE_CONFIG_VS_* — the remote's ONLY channel (credentials ride env, never argv)
    let remote;
    const row = rowFor(this, m);
    remote = (row.rclone ? row : PROVIDERS.defaultRow).rclone(m, cfg, P, R, this);
    // Advanced extra params (custom API keys, tuning) override/extend any type
    for (const [k, blob] of Object.entries(m.extraParamsEnc || {})) cfg[P(k.toUpperCase())] = this._dec(blob);
    const env = rcloneEnv(cfg);
    return { env, remote };
  }

  // Backends where the account root and a bucket/container are DIFFERENT
  // permission scopes — a bucket-scoped token root-mounts "successfully" and
  // then EIOs on every IO. Detection (below) only fires for these.
  static BUCKETY_BACKENDS = new Set(['s3', 'b2', 'azureblob', 'googlecloudstorage', 'swift', 'oos', 'qingstor']);

  /** Probe whether this record's token can list the account ROOT. */
  _probeRootDenied(m) {
    const { env } = this._rcloneFor(m);
    // B-323e (its mount half): by THE STARTER with the record's whole env (rcloneEnv), as the sweep's probes; DENIED only by an ended
    // run's own words — no answer, a run that never started or one ended at its bound says nothing (never «denied»)
    // B-b8a3's follow: signed as every other road, and a refused SIGNATURE is no denial (its 403 turned a storage behind a proxy that
    // rewrites a signed header into a key-only row): the question at the start judges it
    return signReady(this, m).then(() => this._rcloneProbeRun(['lsf', 'VS:', '--max-depth', '1', '--retries', '1', '--low-level-retries', '1', ...signingOf(this, m, env)], env, 20000))
      .then((r) => !!r && !r.unknown && !!r.started && !r.timedOut && r.code !== 0 && !SIGN_REFUSED.test(String(r.stderr || '')) && /AccessDenied|Access Denied|status code: 403/i.test(String(r.stderr || '')), () => false);
  }

  // B-edbe: `via` 'person' (a press, an edit, a re-authorization) | 'auto' (restore, the sweep's reconnect) | 'parkTry' (a parked
  // mount's own try) — only the person's connect ends a park and resets its ladder
  async mount(id, { via = 'person' } = {}) {
    // 主开发 r10379 / r10407 (A2's required follow): A PERSON's PRESS CHECKS AT ONCE; AN AUTOMATIC CONNECT KEEPS THE CLOCKS. A press is
    // attended, never counted against a timer: a person's Connect or Reconnect, an edit, a re-authorization (via 'person') starts the fresh
    // checks' two clocks (MountManager.FRESH) afresh for this storage, so the first sweep after it checks. The sweep's own reconnect, a
    // parked mount's own try and the boot's restore (via 'auto' / 'parkTry') keep them, as the release did: a throttling provider that keeps
    // a mount hanging is not sent the checks again at each reconnect. (The boot's first sweep checks every storage as before: its clocks
    // start empty.)
    if (via === 'person') this._freshAfresh(id);
    if (this._cursorOwed?.has(id)) { const cw = await this._cursorWait(id); if (!cw.gone) throw MW.refusal('sync_point_not_removed'); }   // item six (主开发 r12393 THE CHOICE): a connect while that storage's old cursor removal is pending WAITS for it (the same wait, the same bound), then connects; past the bound: line (5)'s words, once
    { const dj = this._pressJoins?.get(id); if (dj) await dj.catch(() => { }); }   // its follow (r1890 (1)): bounded by that road itself — the trio (10 s each), the daemon's wait (8 looks 0.5 s apart, each a bounded walk) and its end; a throw in it answers by what is known, so it always settles   // B-323e (r1501 (8)): a Disconnect in flight ends first — its daemon wait would kill a new one
    // B-5ce7: a connect ends a PARK — the automatic roads (restore, the sweep's reconnect) never call mount() for a parked
    // record, so a mount() here is the person's (the Reconnect door, Connect, an edit, a re-authorization)
    { const pm = this._state.mounts.find((x) => x.id === id); if (pm && pm.parked && via !== 'parkTry') this._unpark(pm, 'reconnect'); if (pm && via === 'person' && pm.ladder) { delete pm.ladder; this._save(); } if (pm) { try { this._forgetHeldProbes(this.pathOf(pm)); } catch { } } }   // B-edbe: a person's Reconnect resets the count
    // B-a391 (主开发 r9782 (1) / r10633): NEVER A SECOND DAEMON BESIDE ONE THAT STANDS on the same mount point and cache, whoever asks —
    // a person's press included: a daemon this hub killed there that has not ended yet holds the connect (`_connectHeld`), answered at once
    { const hm = this._state.mounts.find((x) => x.id === id); if (hm && !this.isMounted(hm) && this._connectHeld(hm)) return 'held'; }
    // One connect in flight per record — the watchdog's auto-reconnect must
    // never race a user-initiated connect (or itself).
    // A second connect JOINS the one in flight (2.369.213: one daemon per
    // mountpoint — it used to answer false, which the client called a failure).
    this._connecting = this._connecting || new Set();
    this._joins = this._joins || new Map();
    (this._askedUnder = this._askedUnder || new Map()).set(id, this._word?.get(id) || 0);   // the person's word this ask came under, one that joins below too (_wanted)
    if (this._connecting.has(id)) {
      const j = this._joins.get(id), w = this._word?.get(id) || 0;
      if (j && (this._connWord?.get(id) || 0) !== w) return j.catch(() => { }).then(() => ((this._word?.get(id) || 0) !== w || !this._state.mounts.some((x) => x.id === id) ? false : this.mount(id)));   // its follow: an Unmount since that connect began — this Connect is the last word: once that one ends, a connect anew, unless a later Unmount or a removal came
      return j || false;
    }
    this._connecting.add(id); (this._connWord || (this._connWord = new Map())).set(id, this._word?.get(id) || 0);   // its follow: the person's word this connect began under
    this._notify(); // every client shows "Connecting…" for the whole window
    const p = (async () => {
      let on = false; try { const r = await this._mountInner(id).finally(() => { on = !!this._endedByEdit?.delete(id); }); return r === false && on ? 'starting' : r; }   // an edit ended it and connects it anew: its press did not fail
      finally { this._connecting.delete(id); this._joins.delete(id); this._connWord?.delete(id); this._notify(); }
    })();
    this._joins.set(id, p);
    return p;
  }

  async _mountInner(id, opts = {}) {
    const m = this._get(id);
    if (this.isMounted(m)) { m.desired = 'mounted'; this._save(); this._notify(); return; }
    // STARTING (2.369.213): a connect while the daemon still rebuilds its
    // cache index JOINS it — never a second daemon, never a kill.
    { const s = this._starting?.get(id); if (s && (s.gen === undefined || s.gen === this._mountGen?.get(id))) return 'starting'; }   // one that an Unmount ended is no start to join: this Connect is the last word
    this._bumpGen(id);   // B-e783: a connect that really starts — a sweep or probe that walked meanwhile drops its verdict (a press on a mounted or starting record moves nothing)
    this._markDown(m);   // 主开发 r8170 (1), its read: a connect that really starts begins a turn to live (signalled once, at its end)
    const myGen = this._mountGen.get(id);   // r9: this connect's own turn — the person's Unmount during its walk moves it
    const moved = () => this._mountGen?.get(id) !== myGen || !this._state.mounts.some((x) => x.id === id);
    const there = await this._dataAnswers();   // before anything of it is read: its sign-in's key, its cache folder, its log lie there
    if (moved()) return false;
    if (this.isMounted(m)) { m.desired = 'mounted'; this._errors.delete(id); this._save(); this._notify(); return true; }   // it came up meanwhile
    // A row with its OWN mount (Gmail = a sync WORKER writing .eml files; CephFS = a native kernel mount) — not rclone.
    const prow = rowFor(this, m);
    if (!there && prow.mount) return this._startDataAway(m);
    if (prow.mount) { const r = await prow.mount(id, this); if (m.desired === 'mounted' && !m.parked && this.isMounted(m)) this._backSignal(m, 'mounted'); return r; }   // r8170 (1), its read: a row with its OWN mount ends its turn here
    // A daemon ALREADY on this mountpoint with no mount yet (a server restart
    // mid-scan, a Connect after the old 5 s verdict) is ADOPTED and watched
    // like a fresh spawn: killing it restarted its scan from zero (the
    // owner's three Connect clicks at 16:52, 2026-10-04).
    const pid0 = await this._adoptable(this.pathOf(m), id);
    if (!there && !pid0) { this._cantTell?.delete(this.pathOf(m)); return moved() ? false : this._startDataAway(m); }
    if (pid0 === null) {   // B-e783: a second daemon on one folder is worse than a wait — bounded (CANT_TELL_MS), the ask kept: an edit's or a
      if (this._mountGen?.get(id) !== myGen || !this._state.mounts.some((x) => x.id === id)) { this._cantTell?.delete(this.pathOf(m)); return false; }   // r9: unmounted or removed meanwhile — the person's word stands, nothing written (the wait the walk wrote back ends too)
      m.desired = 'mounted'; this._save();   // re-authorize's bounce unmounted first, so the sweep's backoff must ask again
      const ct = (this._cantTell && this._cantTell.get(this.pathOf(m))) || {};
      console.warn(`[mounts] mount ${id}: «can't tell» — process ${(ct.pids || []).join(', ') || '(a read that stalled)'} did not answer; waiting, at most ${Math.round(CANT_TELL_MS / 1000)} s from the first`);   // the pids here, never in the row's words (the backoff's auth test reads digits)
      const lostAt = hasProc(this._procOpts) ? undefined : this._lostStart?.get(this.pathOf(m));   // its follow (r1782 (4)): the hold after a lost reply says so, and what is left of it
      const leftMin = lostAt == null ? 0 : Math.max(1, Math.ceil(((this._startingT || MountManager.STARTING).ceilingMs - (Date.now() - lostAt)) / 60e3));
      this._errors.set(id, lostAt != null ? this._sayW(id, 'start_lost_wait', { min: String(leftMin) }) : 'could not tell whether this storage’s previous connection still runs (a process did not answer) — it is tried again by itself');
      this._notify(); return false;
    }
    if (pid0) { if (moved()) return false; m.desired = 'mounted'; this._save(); return this._watchStart(m, this.pathOf(m), pid0, opts); }
    // The row's own pre-flight (OneDrive resolves its drive through Graph; a VibeSpace bridge refuses a token THIS
    // instance minted — a self-mount deadlocks the server): `undefined` = go on, anything else is the answer.
    // a child's pre-flight runs on its parent (the record that holds the connection)
    if (prow.preMount) { const said = await prow.preMount(m.parentId ? this._get(m.parentId) : m, id, this); if (said !== undefined) return said; }
    // Credential model (user-refined): a credential IS the rclone remote (the
    // part before the colon); a mount is remote:path. A credential itself IS
    // mountable when its token can reach the remote's root (Google Drive,
    // account-wide S3 keys) — mounting it mounts the root. Bucket-scoped S3
    // tokens CAN'T list the root: the fuse mount would "succeed" and EIO on
    // every IO, so probe first and convert such records to credentials with
    // guidance instead of mounting a dead folder.
    if (!m.parentId && prow.rootMayBeDenied?.(m, MountManager) && !m.remotePath) {
      if (!(await this._dataAnswers())) return moved() ? false : this._startDataAway(m);
      const denied = await this._probeRootDenied(m);
      if (moved()) return false;   // converted, edited, disconnected or removed while the root was asked (up to 20 s): that act has the last word
      if (denied) {
        m.kind = 'credential';
        m.desired = 'unmounted';
        this._errors.delete(id);
        this._save();
        this._notify();
        throw MW.refusal('root_denied');
      }
      // Auto-heal: a previously credential-only record whose token can NOW
      // list the root (rescoped token) becomes root-mountable again.
      if (m.kind === 'credential') { delete m.kind; this._save(); }
    }
    const mp = this.pathOf(m);
    let dest = null;
    try { dest = await this._ensureMountpointDir(mp, { quarantine: true, id }); }
    catch (e) { this._strandedRefused(m, e); this._errors.set(id, this._sayE(id, e)); this._notify(); throw e; } // mount()'s finally clears _connecting
    if (dest) this._noteStranded(m, dest);
    await this._rcloneFlagsReady();   // B-323e: the help text through THE STARTER first — the argv's flag checks below then read the cache
    if (!(await this._dataAnswers())) return moved() ? false : this._startDataAway(m);   // asked again right before its sign-in is opened: what stands above may have taken a while
    this._keepPassStart(m);
    const { env, remote } = this._rcloneFor(m);
    // The argv is ONE PURE builder (src/mount-argv.js) over the record's EFFECTIVE row — read+write vfs cache on a
    // PERSISTENT per-mount --cache-dir (dirty writes survive a daemon crash), bounded timeouts, the row's directory
    // cache, the s3 proxy-signing flag for an s3 backend, the owner-only rc socket — every version-sensitive flag
    // gated on the installed rclone knowing it.
    const s3 = isS3(this, m), at = s3 ? signedAt(env) : null, prog = s3 ? await this._rcloneVersion() : null;
    const opens = (b) => { const then = { ...env }; return CARRY.folderName(then, signingOf(this, m, then, b)); };   // the cache folder a start by today's record opens, without the S3 switch or with it
    const older = opens(false), fresh = !m.cacheDir;   // 主开发 r15372: the folder the older form opens (c); no cache folder on record yet, read here, before _placeCache writes one (a)
    const was = m.cacheNote ? null : older;   // r15248 B (4): no note yet (the first start since the hub keeps one) ⇒ the name the start before this one gave its folder, worked out from today's record as that start did; a folder of that very name is the proof, none is «not known»
    const bare = s3 && !opts.signAsLast && await this._bareStart(m, { env, remote, was, now: opens(true), older, fresh }), by = progAs(prog, bare);
    if (s3 && m.v2At && m.v2At !== at) { delete m.v2Auth; delete m.v2By; delete m.v2At; }   // 主开发 r15068: another server address or region — the old one's verdict says nothing of it: as a storage never asked
    if (s3 && m.v2No && !m.v2No.endsWith(` ${at}`)) delete m.v2No;   // …nor does its «both forms refused»
    const had = m.v2Auth;
    // The signing question: some proxies (Cloudflare) rewrite the signed
    // Accept-Encoding header → SignatureDoesNotMatch on everything. V2 auth
    // avoids signing it and rescues PERMANENT-credential mounts; STS session
    // tokens require V4, so those need a program that leaves the header
    // unsigned (the pin does by its newer switch, `bare`: B-b8a3's table,
    // 2026-12-22) or an un-proxied endpoint — else fail with a message that says
    // so. The question is asked in the form THIS start's daemon signs in, and
    // its answer is kept as that form's (`by`).
    // B-b8a3's follow (主开发 r15060): THE VERDICT IS ONE PROGRAM's — kept with the version that gave it (`v2By`) and asked again HERE, at
    // the mount's own start, when the version differs or none is kept; no check and no timer of its own asks it (a storage that is down is
    // started again by the sweep, and each such start that still has no answer asks). It was asked once and kept for good: a storage
    // judged fine under 1.65.2 was never asked again under 1.69.3, whose library signs otherwise. Only an ANSWERED signing question
    // changes a kept verdict: with one kept, no reply, a refused access or any other word leaves it as it is and the start goes on
    // (`v2By` stays too, so the next start asks); a version that could not be read asks nothing of a kept verdict. A storage SERVED BY V2
    // is asked by V2 FIRST and keeps it when it answers (one listing): a listing that passes by V4 — a proxy may leave listings as they
    // are — never takes it off what works for it; V4 is asked only where V2's own answer was a refused signature or «not supported»
    // (round 408: a busy server's 503 took it off). BOTH FORMS REFUSED is kept beside the verdict (`v2No`), by a refusal of each, and never is one.
    if (s3 && (had === undefined || (by && by !== m.v2By))) {
      const says = (v2) => { m.v2Auth = v2; m.v2At = at; delete m.v2No; if (by) m.v2By = by; else delete m.v2By; };
      // B-323e (its mount half): by THE STARTER with the record's whole env, as the sweep's probes; an ended 0 = signed fine (null),
      // anything else its words (no answer / never started / ended at its bound: no verdict word — the record stays undecided)
      const probe = (extraEnv) => this._rcloneProbeRun(['lsf', remote, '--max-depth', '1', '--retries', '1', '--low-level-retries', '1',
        ...signFlags(this, m, bare)], { ...env, ...extraEnv }, 20000)
        .then((r) => (!r || r.unknown ? 'no answer' : !r.started || r.timedOut ? 'failed' : r.code === 0 ? null : String(r.stderr || 'failed')), () => 'failed');   // a run that never started or was ended at its bound answered nothing, whatever it had written
      const byV2 = () => probe({ RCLONE_CONFIG_VS_V2_AUTH: 'true' });
      const noAccess = (said) => had === undefined && /AccessDenied|Access Denied/i.test(said);
      const temporary = !!env.RCLONE_CONFIG_VS_SESSION_TOKEN;   // read where the program reads it: a folder's token is its parent's, a raw record's a parameter; V2 cannot carry one
      let v2err = had === true && !temporary ? await byV2() : undefined;
      const v4err = v2err === undefined || V2_REFUSED.test(v2err || '') ? await probe({}) : undefined;
      if (v2err === null) says(true);
      else if (v4err === null) says(false);
      else if (v4err !== undefined && SIGN_REFUSED.test(v4err)) {
        if (temporary) {
          this._errors.set(id, 'endpoint proxy rewrites signed headers (Cloudflare?) — temporary-credential (STS) shares do not work through it with this rclone; a service-account share or an un-proxied endpoint is needed');
          if (m.cacheDir) await this._makeCacheDir(m.cacheDir);   // 主开发 r15372 (a): no start reaches _placeCache here, so a remembered folder nobody made would be «not read», and this refused, at every connect
          this._notify();
          return false;
        }
        if (had !== true) v2err = await byV2();
        const said = providerWords(v2err, [remote], [remote.slice(remote.indexOf(':') + 1)]);   // the storage's words, never its path (as the access check reads them)
        if (v2err === null) says(true);
        else if (prog && (V2_REFUSED.test(said) || ACCESS_DENIED.test(said))) m.v2No = refusedBoth(by, at);   // V2's own answer was a REFUSAL (主开发 r15114): a busy server's 503 is a word too, and judged nothing
      }
      if (noAccess(v4err) || noAccess(v2err)) {
        // Definitive server answer (by V4, or by V2 once V4's signature was refused): the token can't list this path. Fail NOW
        // with a pointer instead of fuse-mounting a folder that EIOs on every
        // read (the FishR2 trap: bucket typo / out-of-scope bucket). v2Auth
        // stays undefined so a fixed path re-probes on the next mount.
        const target = remote.split(':').slice(1).join(':') || '(account root)';
        this._errors.set(id, this._sayW(id, 's3_access_denied', { target }));   // B-af94: worded by code (src/mount-error-words.js)
        this._notify();
        return false;
      }
      this._save();
    }
    signingOf(this, m, env);   // the verdict into the daemon's env; its flag is the argv builder's own (_mountArgv)
    // Belt to unmount()'s suspenders: never STACK a daemon — if a stale one
    // still serves this mountpoint (survived a lazy detach), kill it first,
    // or the new spawn either fails or shadows a daemon that keeps failing.
    let rcQueue = null; // the outgoing daemon's LIVE dirty witness (rc vfs/queue) — asked before it is killed
    if (await this._daemonAlive(mp, { witness: false })) {
      rcQueue = (await this._rcStats(m)).queue || { error: 'no answer' };
      console.warn(`[mounts] mount ${m.id}: a stale daemon still on its mount point at mount time — killing it`);
      await this._killMountDaemon(mp);
      await new Promise((r) => setTimeout(r, 300));
    }
    // WHERE the cache lives is decided HERE, at a remount, after the outgoing daemon is gone (lane vfs-cache-local)
    const cacheDir = await this._placeCache(m, rcQueue, was), logAt = await this._logPlaceTried(cacheDir);
    if (logHome(this, m) !== logAt) { if (logAt === this._logDir) delete m.logAt; else m.logAt = logAt; this._save(); }   // 主开发 r19000: …and where this start's log lies
    const args = this._mountArgv(m, { remote, mp, cacheDir, rcSocket: this._rcSocketReady(m), bare });
    const httpLine = httpLineOf(rowFor(this, m), args);   // 主开发 r10191 (4) / r10257: the form, one line at the daemon's start (the record id, never its name) —
    if (httpLine) console.warn(`[mounts] ${m.id}: ${httpLine}`);   // only for a row that declares the cell (OneDrive, its child): no other kind has the setting
    // THE LAST START's FOLDER TAKES THIS START's NAME (r15248 B): what waits in it is taken up by this daemon. Two halves apart ⇒ nothing starts
    const whole = await this._carryCache(m, cacheDir, { env, args, remote, was, older, fresh });
    if (this._mountGen?.get(id) !== myGen || !this._state.mounts.some((x) => x.id === id)) return false;   // a person's Disconnect, or a removal, meanwhile
    if (whole === 'again') return this._mountInner(id, { ...opts, signAsLast: true });   // 主开发 r15350 (2): the switch is new and the last start's folder kept its name — the start is made again as the last one was: its question, its argv, its note
    if (!whole) { m.desired = 'mounted'; this._errors.set(id, this._sayW(id, 'cache_carry_unfinished')); this._save(); this._notify(); return false; }
    // THE DAEMON'S OWN START (B-323e, 主开发 r1299): THE STARTER starts it DETACHED — never signalled, held nor counted by it — so it
    // outlives the starter and the hub and is adopted after a restart as before, and the hub never forks for it. Its output goes to the
    // record's OWN log (the path judged here; its folder, its rotation past LOG_ROTATE_BYTES to <id>.log.1 and one marker line a start by the
    // starter, beside its loop: 主开发 r18809); its env is the record's whole env (the starter keeps
    // none of it); its answer comes at its SPAWN (the pid, seeded and watched as before). No /proc (law 6): the watch reads its life by
    // signal 0 as before, the starter reaping it when it ends; adoption has no walk there — a start whose ANSWER WAS LOST holds the
    // next start on its mount point as «can't tell» does (bounded, CANT_TELL_MS), the rest as before (a connect starts one)
    const logPath = this._mountLogFile(m.id, logAt), askAt = Date.now();   // its follow: with no /proc a daemon is proven ours by a start not before this ask
    const st = await runProg(this, args, { detach: { log: logPath, mark: `${MountManager.LOG_MARK} ${new Date(askAt).toISOString()}`, rotateAt: LOG_ROTATE_BYTES }, wholeEnv: true, env, timeoutMs: DAEMON_ASK_MS });
    // its follow (主开发 r1782 (1)): A PERSON's DISCONNECT DURING THE START — the starter's answer may take DAEMON_ASK_MS: the mount's own
    // generation is read again; moved (an Unmount, a removal) ⇒ nothing is set wanted again, and a daemon that started meanwhile is
    // ended by its recorded identity (the person's word stands)
    if (this._mountGen?.get(id) !== myGen || !this._state.mounts.some((x) => x.id === id)) {
      if (st && st.started && st.pid) await this._endStartedDaemon(mp, st, askAt);
      else if (st && st.unknown && !unasked(st)) {   // its read (MUST 1): a LOST answer may have started one — with /proc its walk ends it; with none the next start on that mount point waits for it
        if (hasProc(this._procOpts)) await this._killMountDaemon(mp).catch(() => []);
        else (this._lostStart = this._lostStart || new Map()).set(mp, Date.now());
      }
      if (this._state.mounts.some((x) => x.id === id) && this.isMounted(m)) await Promise.resolve(this.unmount(id, { internal: true })).catch(() => { });   // its read (S2): it mounted before it was ended — the dead endpoint released, the person's word unchanged
      return false;
    }
    if (st && (st.error === 'LOG_AWAY' || st.away)) {   // its log did not open in time, or the program's place is not known: nothing was started, and nothing will be by this ask
      const away = !!st.away || !(await this._dataAnswers());
      if (moved()) return false;
      if (away) return this._startDataAway(m);
      st.error = 'LOG ETIMEDOUT';   // the drive answers and that one file does not: a log refused as by a disk (its own words, below), with the backoff of a start that failed
    }
    m.desired = 'mounted';
    if (!st || !st.started || !st.pid) {
      // NO REPLY IS NO VERDICT (law 5): «could not be started», never «died» — the person's words are today's for a start that never ran;
      // and A REPLY LOST IS NOT «NO START» (law 2): the next turn's own adoption look (the recorded identity, else the argv walk, above)
      // finds a daemon that lives before any new start — one daemon a mount point, whatever is lost
      console.warn(`[mounts] mount ${id}: the rclone daemon could not be started: ${(st && (st.error || (st.unknown ? (unasked(st) ? 'the starter could not be started' : 'no answer from the starter') : ''))) || 'not started'}`);
      if (st && st.unknown && !unasked(st) && !hasProc(this._procOpts)) (this._lostStart = this._lostStart || new Map()).set(mp, Date.now());   // an ask that may have started it: no /proc ⇒ the next look waits (_adoptable); with /proc its walk finds it
      this._errors.set(id, this._sayW(id, unasked(st) ? 'start_not_asked' : st && st.unknown ? 'start_unanswered' : 'start_exited'));   // line 385's small follow (r2259 (2)): nothing was started — its own words   // no reply: no verdict — never «exited»; no starter at all: nothing was asked (its follow: the could-not-be-started words)
      if (st && /^LOG /.test(String(st.error))) this._errors.set(id, this._sayW(id, 'start_log_refused', { why: String(st.error).slice(4) }));   // the disk's own refusal (full, not writable): nothing was started
      this._save(); this._notify();
      return false;
    }
    this._lostStart?.delete(mp);
    this._seedDaemonId(mp, st.pid, st.starttime);   // B-e783: known from its first moment — judged by its stat line, killed without a walk (its start time read by its starter at its spawn)
    this._errors.delete(id);
    heard(this, m, { start: true });   // 主开发 r19047: a new program asks for a new place among the vendor's changes, though this hub may not see it come up
    this._save();
    return this._watchStart(m, mp, st.pid, opts);
  }

  // ── STARTING (2.369.213, the owner's OneDrive, 2026-10-04) ──
  // rclone --vfs-cache-mode full REBUILDS its cache index (walks every cached
  // file) BEFORE it mounts: 164 788 files took 4.5 min (24 s CPU at 136 s).
  // The old fixed 5 s verdict called that "failed", unblocked the bare mount
  // point (an outside writer dropped .restore into it; rclone then died "not
  // empty"), and each Connect killed the scan before it. A live daemon with no
  // mount yet is STARTING: the path stays blocked (and shadowedBy answers the
  // record) until the fuse mount exists; only a daemon with no CPU progress
  // for 60 s, or past the ceiling, is killed. Ceiling 15 min ≈ 3× the measured
  // 164 788-file scan (the scan is ~linear in cached files).
  static STARTING = Object.freeze({ ceilingMs: 15 * 60e3, hungMs: 60e3, progressTicks: 30, pollMs: 500, quickMs: 5000, countCap: 200000 });
  // 主开发 r10334: THE FRESH CHECKS' TWO CLOCKS (src/mounts.js _accessErrorFor) — the access check, the read check — while they answer
  static FRESH = Object.freeze({ accessMs: 30 * 60e3, readMs: 60 * 60e3 });
  static freshVerdict = freshVerdict;   // r10551: the row's verdict after the fresh checks, ONE PURE table (the legs walk it)
  /** r10379: the two clocks of ONE storage forgotten — its next sweep checks (the connect road's first act) */
  _freshAfresh(id) { this._clientNo?.delete(id); this._oauthProbeAt?.delete(id); this._oauthReadAt?.delete(id); this._oauthLimitedRead?.delete(id); this._oauthLimited?.delete(id); }
  /** r10551: an episode of the provider's rate refusal holds this storage's fresh checks until the access clock has passed (fewer asks) */
  _freshHeld(id, now) { const at = this._oauthLimited?.get(id); return at != null && now - at < MountManager.FRESH.accessMs; }
  /** r10551: THE HUNG-LISTING ROAD's backend check under the same hold — no ask while a rate episode holds (read as «skipped»: a throttle
   *  leads to FEWER asks), and a rate refusal met there opens the episode */
  async _freshAsk(m) {
    const now = this._nowMs();
    if (this._freshHeld(m.id, now)) return 'skipped';
    const said = await this._probeBackendAccess(m);
    if (said === 'limited') this._freshLimited(m, now);
    return said;
  }
  /** r10405: a fresh check refused by the provider's RATE — both clocks restarted at `now` (the next check waits the access clock, no
   *  urgent road), the episode kept (`_oauthLimited`), ONE journal line at its start */
  _freshLimited(m, now) {
    const lim = (this._oauthLimited ??= new Map());
    if (!lim.has(m.id)) console.warn(`[mounts] ${m.id}: the fresh check was refused by the provider's rate limit — the next check in ${Math.round(MountManager.FRESH.accessMs / 60e3)} min`);
    lim.set(m.id, now);
    (this._oauthProbeAt ??= new Map()).set(m.id, now); (this._oauthReadAt ??= new Map()).set(m.id, now);
  }
  static PARK_BLOCK_MS = 10 * 365 * 24 * 3600e3;   // B-5ce7: a parked mount's path stays blocked until its park ends (_unpark unblocks it)

  /** Watch a spawned/adopted daemon until its fuse mount exists. A quick
   *  mount answers the caller with the real verdict; past quickMs the caller
   *  gets 'starting' and the watch carries on in the background. */
  async _watchStart(m, mp, pid, opts = {}) {
    const T = this._startingT || MountManager.STARTING;
    const st = { pid, since: Date.now(), files: null, capped: false, gen: this._mountGen?.get(m.id) }, moved = () => this._mountGen?.get(m.id) !== st.gen;   // moved: a person's Unmount, or a removal, since this start
    (this._starting = this._starting || new Map()).set(m.id, st);
    this.blockPath(mp, T.ceilingMs + 60e3); // no writer reaches the bare directory before the mount exists
    this._countCacheFiles(this._cacheDirOf(m), T.countCap)
      .then((c) => { st.files = c.n; st.capped = c.capped; this._notify(); }, () => {});
    this._notify();
    const done = this._waitMounted(m, pid, mp)
      .then(async (r) => {
        if (r === 'mounted') return this._startSettled(m, mp, r, opts);
        // its last words first, while the row still reads «starting»: a Connect meanwhile joins. A person's Unmount has the last word: no words, no second try, and the
        // folder is let go unless another start has it by now
        const said = moved() ? null : await this.tailMountLog(m.id, 20, { current: true });
        if (this._starting.get(m.id) === st) this._starting.delete(m.id);
        if (!moved()) return this._startSettled(m, mp, r, opts, said);
        if (!this._starting.has(m.id) && !this._connecting?.has(m.id)) this.unblockPath(mp);
        return false;
      })
      .catch((e) => { this._errors.set(m.id, this._sayE(m.id, e)); return false; })
      .finally(() => { if (this._starting.get(m.id) === st) this._starting.delete(m.id); this._notify(); });
    return Promise.race([done, new Promise((r) => { setTimeout(() => r('starting'), T.quickMs).unref?.(); })]);
  }

  /** Mounted, or on its way there: what an edit, a removal or a conversion takes down first. One still coming up went on with the old settings, or without its record */
  _upOrComing(m) { return this.isMounted(m) || !!this._starting?.has(m.id) || !!this._connecting?.has(m.id); }
  /** Meant to be up, asked before an edit takes it down: mounted, wanted by its record, or a Connect in flight that no Disconnect ended (a first Connect is written
   *  as wanted only behind its start; before that an edit ended it and connected nothing in its place) */
  _wanted(m) { return this.isMounted(m) || m.desired === 'mounted' || (!!this._connecting?.has(m.id) && this._askedUnder?.get(m.id) === (this._word?.get(m.id) || 0)); }
  /** A connect in flight that is ended now by an edit, which connects it anew: its press is answered «on its way» */
  _goesOn(id) { if (this._connecting?.has(id)) (this._endedByEdit = this._endedByEdit || new Set()).add(id); }
  /** Taken down and connected anew with what was just saved, where it is wanted; a person's Disconnect meanwhile has the last word */
  async _bounce(m) {
    if (!this._wanted(m)) return;
    this._goesOn(m.id);
    try { const down = this.unmount(m.id), word = this._word?.get(m.id) || 0; await down; if ((this._word?.get(m.id) || 0) === word) await this.mount(m.id); } catch { }
  }
  /** Wait for the fuse mount WHILE ITS DAEMON LIVES (never a fixed 5 s):
   *  'mounted' | 'died' (pid gone) | 'hung' (no CPU progress for hungMs) |
   *  'ceiling' — the last two SIGKILL it. Progress = utime+stime. */
  _waitMounted(m, pid, mp0) {
    const T = this._startingT || MountManager.STARTING;
    const o = this._procOpts || {}, popts = { ...(o.procRoot ? { procRoot: o.procRoot } : {}), ...(o.kill ? { kill: o.kill } : {}), ...(o.ps ? { ps: o.ps } : {}), what: 'the daemon of a storage mount point' };
    return new Promise((resolve) => {
      let t0 = Date.now(), mark = null, markAt = t0, ident = null, asked = false;   // B-e783: the first tick takes the mark (it runs at t0) and the daemon's identity
      const tick = async () => {
        if (this.isMounted(m)) return resolve('mounted');
        const cpu = await this._cpuTicks(pid);
        if (cpu == null) return resolve('died');
        if (mark == null) mark = cpu;
        if (!asked) { asked = true; const rec = this._daemonIds && this._daemonIds.get(mp0 || this.pathOf(m)); ident = rec && rec.pid === pid ? rec : PI.identityOf(pid, popts); }   // B-e783 cure: ONCE, at the first tick, while it lives — the record (the spawn's, the adopt's) or its own stat line (no /proc: PI's ps, once)
        const now = Date.now();
        if (cpu - mark >= T.progressTicks) { mark = cpu; markAt = now; }
        let verdict = now - markAt >= T.hungMs ? 'hung' : now - t0 >= T.ceilingMs ? 'ceiling' : null;
        if (verdict && !(await dataAnswers(this))) {   // the drive with the hub's data is away, and the index it rebuilds may lie there (主开发 r18809): not ended for that; both clocks go on from here, and the path stays blocked
          const mp = mp0 || this.pathOf(m); verdict = null; markAt = Date.now(); t0 = Math.max(t0, markAt - T.ceilingMs + T.hungMs); if (this._blockedPaths?.has(mp)) this.blockPath(mp, T.ceilingMs + T.hungMs);
        }
        if (verdict) {   // B-e783 cure: by identity, like every road (a recycled pid is never signalled; a refusal is said)
          const r = ident ? PI.signalIdentity(ident, 'SIGKILL', popts) : { ok: false, why: 'unknown-identity' };
          if (r.ok) { (this._killed || (this._killed = new Map())).set(ident.pid + ':' + ident.starttime, Date.now()); const mp = mp0 || this.pathOf(m); if (this._daemonIds && this._daemonIds.get(mp)?.pid === ident.pid) this._daemonIds.delete(mp); }   // cure 2: killed by this manager — never recorded or adopted while it lingers (the walk's mp, the wait's own)
          else if (r.why === 'gone' || r.why === 'pid-recycled') return resolve('died');   // cure 2: it ended (a zombie, or its pid now another process's) before the kill — «died», never «hung … killed»
          else console.warn(`[mounts] mount ${m.id}: the ${verdict} daemon was not signalled (${r.why})`);   // the record id, never its name
          return resolve(verdict);
        }
        setTimeout(tick, T.pollMs);
      };
      tick();
    });
  }

  /** utime+stime (clock ticks) of a live process; null when gone/zombie. */
  _cpuTicks(pid) {   // ONE stat line (no memory-map lock): read as the release did — a pool parked by a wedged mount never stalls a tick (B-e783 r6)
    try {
      const s = fs.readFileSync(`${(this._procOpts && this._procOpts.procRoot) || '/proc'}/${pid}/stat`, 'utf-8');
      const f = s.slice(s.lastIndexOf(')') + 2).split(' ');
      return (f[0] === 'Z' || f[0] === 'X') ? null : Number(f[11]) + Number(f[12]);
    } catch {
      // no /proc (non-Linux): alive = progressing, the ceiling still bounds it
      try { process.kill(pid, 0); return Math.floor(process.uptime() * 100); } catch { return null; }
    }
  }

  /** Files in a mount's VFS cache dir, counted by a CHILD `find` (never a
   *  walk on the event loop), stopped at `cap`. */
  _countCacheFiles(dir, cap) {
    // B-323e (its mount half): THE STARTER counts (a fork of a few MB, never the hub's): its dots captured up to the cap — past it the
    // child is ended (an overflow = the cap reached); bounded by the start's own ceiling; no answer = a failed count (0), as before.
    // (Said: a count ended at the ceiling answers 0 — the starter keeps no output past a bound — and stderr past the cap reads as capped)
    const T = this._startingT || MountManager.STARTING;
    return require('./server/child-starter').childStarter().run('find', [dir, '-type', 'f', '-printf', '.'], { timeoutMs: T.ceilingMs, capture: true, maxBuffer: cap, envAdd: { PATH: process.env.PATH || '' } })
      .then((r) => { const n = r && !r.unknown && r.overflow ? cap : String((r && !r.unknown && r.stdout) || '').length; return { n: Math.min(n, cap), capped: n >= cap }; }, () => ({ n: 0, capped: false }));
  }

  async _startSettled(m, mp, r, opts = {}, tailRead = null) {   // tailRead: the start's last lines, where the watch has them already
    if (r === 'mounted') {
      heard(this, m, { start: true });   // …up now, also where its start was never answered
      if (m.cacheNote && m.cacheNote.next) { m.cacheNote.next.up = true; this._save(); }   // r15248 B (2): this start IS the last one now, whatever its first check says
      const ok = await this._afterMounted(m, mp);
      if (ok && m.cacheOld) this._dropCacheDir(m, m.cacheOld); // the moved-from dir goes only once the new daemon MOUNTED
      if (ok) void this._lookCache(m);   // …and its folders are looked at: which one it made, what waits in another
      return ok;
    }
    const id = m.id;
    const lines = tailRead || await this.tailMountLog(id, 20, { current: true }), last = causeLines(lines.slice(-3)).slice(-2), tail = last.join(' ');
    // "not empty": something wrote into the bare directory while it started —
    // isolate the strays (the connect-time stranded move) and retry ONCE
    if (r === 'died' && /is not empty/i.test(tail) && !opts.retried) {
      console.warn(`[mounts] mount ${id}: rclone refused its non-empty mount point — isolating the strays, retrying once`);
      return this._mountInner(id, { retried: true });
    }
    const T = this._startingT || MountManager.STARTING;
    let msg = tail || 'rclone exited before mounting', coded = null;   // B-af94 (its read): the code is recorded WITH the words, after the kill's await
    if (r === 'died' && clientRefused(this, m, providerWords(tail))) { coded = ['google_client_refused', {}]; msg = MW.wordsFor(coded[0], coded[1]); }   // r15278: never the program's «maybe token expired?» (its own log keeps it)
    // r16005 / r16059: A REFUSED SIGN-IN, where this start's own lines name it (read before the kill): the program ends on it, its last lines saying so (box
    // row 3819, R1), or stands still behind it for ever, no port, no mount (R3), where the line may stand further up. The row says the one thing the
    // person can do; the program's line stays under it (`said`). A storage whose row has no Re-authorize keeps the words it had (r16266): no sentence names a button
    // that is not there
    const said = coded ? '' : signInOverLine(r === 'died' ? last : lines);
    const over = said && offersReauth(this, m) ? ['start_sign_in_over', { said }] : null;
    if (r === 'died' && over) { coded = over; msg = MW.wordsFor(coded[0], coded[1]); }
    if (r !== 'died') {
      coded = over || (r === 'hung' ? ['start_hung', { s: Math.round(T.hungMs / 1000) }] : ['start_ceiling', { min: Math.round(T.ceilingMs / 60e3) }]);
      msg = MW.wordsFor(coded[0], coded[1]);
      console.warn(`[mounts] mount ${id}: its ${r} daemon (never mounted) — killed`);
      await this._killMountDaemon(mp);
      this._noteReconnectBackoff(id);
    }
    this._errors.set(id, coded ? this._sayCoded(id, msg, coded[0], coded[1]) : msg);
    // r16266: the notice of a stopped storage says «… it reconnects by itself», so it stands only where the sweep does start it again (`_authRefused`, the sweep's own
    // test of the row's words). Where nobody does (a sign-in that is over, a client refused), none is filed, and one that an earlier plain stop left open is
    // closed: For you itself is asked, since a restart of the hub loses the memory of having said it
    if (this._authRefused(m)) { this._killedSaid?.delete(id); try { this.onAnswered?.(m); } catch { } }
    else if (r !== 'died') this._saidKilled(m);   // B-5ce7 (merged B-f230): the STARTING state too — a daemon stopped while it was coming up is said
    this.unblockPath(mp);
    this._notify();
    return false;
  }

  /** Stray files moved aside at connect: said on the row (the move itself
   *  broadcasts the level-2 server-notice). */
  _noteStranded(m, dest, { maybe = false } = {}) {
    if (!maybe) (this._stranded = this._stranded || new Map()).set(m.id, dest);   // the row's «were moved» line: a move KNOWN to have run
    try { this.onStranded?.(m, { dest, path: this.pathOf(m), ...(maybe ? { maybe: true } : {}) }); } catch (e) { console.warn(`[mounts] ${m.id}: the stranded notice was not filed: ${e.message}`); }   // B-5ce7 (merged B-f230): kept in For-you, not a toast only
  }

  /** B-323e (its re-read's S1/S3): a refusal AFTER the files may have moved — the move got no answer (mp_move_unanswered: «may
   *  have been moved») or the re-make after a known move failed (mp_not_recreated / mp_remake_unanswered) — is FILED For-you with the folder it names,
   *  never only a row error the next reconnect erases */
  _strandedRefused(m, e) {
    const dest = e && e.params && e.params.dest;
    if (!dest) return;
    if (e.code === 'mp_move_unanswered') {   // the journal names EVERY such folder (one For-you item a mount names only the latest)
      console.warn(`[mounts] mount ${m.id}: files may have been moved from ${e.params.mp} to ${dest} — no answer; filed For-you`);
      this._noteStranded(m, dest, { maybe: true });
    } else if (e.code === 'mp_not_recreated' || e.code === 'mp_remake_unanswered') this._noteStranded(m, dest);   // a known move (its quarantine line is journalled already)
  }

  /** The fuse mount exists: IO health probe, unblock, access check. */
  async _afterMounted(m, mp) {
    const id = m.id;
    // Post-mount IO health probe: a fuse mount to an UNREACHABLE backend
    // "succeeds" and then HANGS every IO — node's libuv threadpool fills with
    // stuck fs ops and the whole server stops answering (real incident: an
    // SMB mount whose host only resolves on the user's home LAN wedged a
    // deployed instance — /login took 130s, readiness failed, pod dropped
    // from the Service). Probe in a CHILD process (never node fs), and cut
    // the mount loose instead of serving a folder that would wedge us.
    // The same TWO QUESTIONS as the sweep (lane mount-liveness): a slow cold listing keeps the path blocked and says so;
    // only the table's teardown verdicts cut the mount loose (the first sweep after a mount starts from strike 0).
    const g0 = this._mountGen?.get(m.id), lv = await this._probeLiveness(m, mp).catch((e) => { this._holdForget(m.id, g0); throw e; });   // r9865: a probe that throws leaves no hold's entry
    if (lv.teardown) return false;
    // B-91aa (its read, M2): no answer at connect (the starter dead or slow) is no witness: the connect's block is re-armed to ONE
    // sweep, so the next sweep decides — never a healthy mount refused for the connect block's whole length
    if (lv.unknown) { this.blockPath(mp, UNKNOWN_BLOCK_MS); this._notify(); return this.isMounted(m); }
    if (lv.verdict !== 'alive') { this._notify(); return this.isMounted(m); }
    const health = lv.health;
    this.unblockPath(mp);
    // Revoke/expiry surfacing: a fuse mount to a REVOKED share still "mounts"
    // (and a cached mountpoint `ls` lies about it), so probe the BACKEND fresh
    // — it re-auths and returns 401/403. Stay mounted (may recover; the user
    // decides) but surface the error (user-flagged: "revoke了token接受方如何提示").
    const accErr = await this._accessErrorFor(m, mp, health);
    if (accErr) this._errors.set(id, accErr);
    this._notify();
    // 主开发 r8170 (1): THE STORAGE's BACK AT EVERY TURN FROM NOT LIVE TO LIVE, whoever caused it — a person's Reconnect, the reconnect
    // by itself, a sign-in mended and mounted again, the boot's restore: the mount answered its first check (every run waiting on a
    // storage is judged again, once each — src/jobs.js storageBack). A parked record's back is its own (_unpark 'back')
    if (!accErr && m.desired === 'mounted' && !m.parked && this.isMounted(m)) { (this._answeredOnce = this._answeredOnce || new Set()).add(m.id); this._backSignal(m, 'mounted'); }
    return this.isMounted(m);
  }

  // ── Path circuit breaker (2.108.4) ──
  // While a mount is CONNECTING (IO-probe window) or detected hanging, every
  // file-route op under its root fails fast instead of entering the libuv
  // threadpool — an open file-explorer window pointed at a dead mountpoint
  // stuffed the pool during the 6s probe window and degraded the whole server
  // for minutes even with the watchdog (real outage tail).
  blockPath(mp, ms) {
    (this._blockedPaths = this._blockedPaths || new Map()).set(mp, Date.now() + (this._parkHolds(mp) ? Math.max(ms, MountManager.PARK_BLOCK_MS) : ms));
    // r9782: a hung root's HOLD is known by its own value — any other block a road sets since (a mount's start, a teardown's own) is not one
    if (ms === LIVENESS.ROOT_HOLD.blockMs) (this._holds = this._holds || new Map()).set(mp, this._blockedPaths.get(mp)); else this._holds?.delete(mp);
  }
  unblockPath(mp) { if (this._parkHolds(mp)) return; this._blockedPaths?.delete(mp); this._holds?.delete(mp); }   // B-edbe: only _unpark lifts a parked path (it ends the park first)
  /** r9782: is the block standing on `mp` a hung root's hold (and no other road's since)? */
  _holdStands(mp) { return !!this._holds?.has(mp) && this._holds.get(mp) === this._blockedPaths?.get(mp); }
  /** 主开发 r9782 MUST ONE (M3's other half): THE HOLD ENDS WITH THE MOUNT DOWN, WHOEVER TOOK IT DOWN — a daemon that died by itself, a
   *  kernel mount that left the table: the hold gives way to the release's own short block (the last verdict's slowBlockMs, counted from
   *  it), so the reconnect is tried as the release tried it; a block another road set since (a mount's start, a teardown's own, a park)
   *  stands. `lastAt`: the last verdict's time before the mount went down; `at` ({hold}, r9865): the hold that stood before the road's
   *  await, by its value (the moved road's own test) — a newer mount's own hold set meanwhile (a Connect, its root check hung) stands */
  _endHold(m, lastAt, at = null) {
    const mp = this.pathOf(m);
    if (!this._holdStands(mp) || (at && this._blockedPaths?.get(mp) !== at.hold)) return;
    this.unblockPath(mp);
    const left = (Number(lastAt) || 0) + LIVENESS.probeCell(rowFor(this, m)).slowBlockMs - Date.now();
    if (left > 0) this.blockPath(mp, left);
  }
  /** r9718 M3 / r9782 (its read): THIS sweep's hold — set at once on a root check known hung, keyed by the record and the generation the
   *  sweep began with, so a dropped verdict lifts only its own hold, never one a newer mount's check set since. */
  _holdNow(m, mp, gen0) {
    this.blockPath(mp, LIVENESS.ROOT_HOLD.blockMs);
    this._holdForget(m.id);   // r9865 (its read): one entry a record — an older generation's (its probe gone) leaves
    (this._holdSet = this._holdSet || new Map()).set(`${m.id}:${gen0}`, this._blockedPaths.get(mp));
  }
  /** r9865 (its read): a hold's entry never outlives its probe or its record — a generation named: that one's entry, else the record's all */
  _holdForget(id, ...gen) {
    const hs = this._holdSet; if (!hs) return;
    if (gen.length) { hs.delete(`${id}:${gen[0]}`); return; }
    for (const k of [...hs.keys()]) if (k.startsWith(`${id}:`)) hs.delete(k);
  }
  /** No round renews a block while the drive with the hub's data is away (主开发 r18809): each that stands goes on till the round behind its answer; a hold stays one */
  _blocksGoOn() { const now = Date.now(), on = now + LIVENESS.DEFAULTS.slowBlockMs; for (const [mp, until] of this._blockedPaths || []) if (until < on && until > now - 10e3) { const hold = this._holdStands(mp); this._blockedPaths.set(mp, on); if (hold) this._holds.set(mp, on); } }
  /** B-edbe: is `mp` the path a PARKED record blocked? (an array walk, no fs) */
  _parkHolds(mp) { for (const m of this._state?.mounts || []) { if (!m.parked) continue; let pmp = m.parked.mp || ''; if (!pmp) { try { pmp = this.pathOf(m); } catch { continue; } } if (pmp === mp) return true; } return false; }
  /** B-edbe: the manager's clock for the park's ladder (a suite hands one in; the hub reads its own) */
  _nowMs() { return typeof this._clockNow === 'function' ? Number(this._clockNow()) : Date.now(); }
  /** Blocked mount root containing p, or false. */
  pathBlocked(p) {
    if (!p || !this._blockedPaths?.size) return false;
    const rp = String(p);
    for (const [mp, until] of this._blockedPaths) {
      if (Date.now() > until) { this._blockedPaths.delete(mp); continue; }
      if (rp === mp || rp.startsWith(mp + '/')) return mp;
    }
    return false;
  }

  /** Health of a mountpoint via a child `ls` (never node fs — that's what
   *  wedges the threadpool). Returns:
   *   'hung'  — the child timed out (unreachable backend; the dangerous case)
   *   'error' — non-zero exit (EIO / access denied — a REVOKED or expired
   *             share, changed creds; responsive but broken → surface it)
   *   'ok'    — listed fine.  */
  _probeMountpoint(mp, timeoutMs = 6000, verb = 'list') {
    // A killed `ls` on a FUSE mount whose daemon never answers stays in D state (request_wait_answer — measured, lane
    // mount-liveness): it only exits when the daemon answers. Never stack a second one — the held child IS the witness.
    const key = verb + ':' + mp, heldMap = (this._heldProbes = this._heldProbes || new Map()), held = heldMap.get(key);
    // B-91aa (its read, M1): a held child whose end the hub can no longer hear (its exit line lost, its starter replaced) is
    // asked of /proc by its pid — gone, or a zombie nobody reaped yet, ⇒ the mark goes and the mount is asked again. A SYNC read of
    // procfs (r4: an async read waits for a libuv pool thread, which a hung FUSE mount can hold; every other /proc read of the
    // sweep is sync); only «no such process» (ENOENT) is gone — a /proc we cannot read says nothing, the mark stays
    if (held && held.pid) {
      // the cure (its readers): a pid the kernel gave to another process (its start time differs) is gone too
      const st = PI.statOf(held.pid);   // B-91aa's held child's witness — read in src/proc-identity.js (B-e783: no /proc read here)
      const gone = st === null || (!!st && (st[0] === 'Z' || (!!held.start && st[1] !== held.start)));
      if (!gone) return Promise.resolve({ health: 'hung', ms: Date.now() - held.t0, held: true });
      if (heldMap.get(key) === held) heldMap.delete(key);
      return this._probeMountpoint(mp, timeoutMs, verb);
    }
    if (held) return Promise.resolve({ health: 'hung', ms: Date.now() - held.t0, held: true });
    // B-91aa: the `ls` is started by THE STARTER (src/server/child-starter.js) — never a fork of the hub from its sweep. Its
    // answer: exit 0 'ok', another exit 'error', past its bound 'hung' (killed there; the held key stays until it ends at
    // last), and NO ANSWER (a dead or slow starter) 'unknown' — never «the mount is down» (no strike, no heal, no remount).
    // B-e783 (met at 2.369.412's second checkpoint): a child that NEVER STARTED (the starter's spawn error) is `spawnErr` —
    // _zombieAt answers nothing for it, never «dead»; its `ls` is resolved on the hub's PATH as the direct spawn resolved it
    const t0 = Date.now();
    return require('./server/child-starter').childStarter().run('ls', verb === 'attr' ? ['-d', mp] : [mp], { timeoutMs, envAdd: { PATH: process.env.PATH || '' }, onTimeout: (pid) => heldMap.set(key, { t0, pid, start: pid ? ((PI.statOf(pid) || [])[1] || null) : null }), onLateExit: () => heldMap.delete(key) })
      .then((r) => {
        if (r.unknown) return { health: 'unknown', ms: Date.now() - t0 };
        if (r.timedOut) return { health: 'hung', ms: Date.now() - t0 };   // marked at the timeout itself (its read, M1)
        heldMap.delete(key);
        return { health: r.code === 0 ? 'ok' : 'error', ms: Date.now() - t0, ...(r.error && r.code == null ? { spawnErr: true } : {}) };
      });
  }
  /** Back-compat: true only when the mountpoint HANGS. */
  async _probeMountpointHung(mp, timeoutMs = 6000) { return healthOf(await this._probeMountpoint(mp, timeoutMs)) === 'hung'; }

  /** A mount whose access can be REVOKED/EXPIRE out from under us (an imported
   *  share, a VibeSpace bridge, or an STS-style expiring credential). Only
   *  these get the (heavier) backend re-auth probe — my own S3/Drive don't. */
  _revocable(m) { return m.origin === 'imported' || !!rowFor(this, m).revocable || !!m.expiresAt; }

  /** OAuth-backed mount (Drive/OneDrive/Dropbox/…): its refresh token can die
   *  out from under a HEALTHY-looking mount (revoked, password change, expiry)
   *  — the fuse dir cache keeps listings working while every download 401s,
   *  so the UI showed a fine mount whose every file open was EIO (real
   *  OneDrive incident: "unauthenticated: Unauthenticated" on every read). */
  _oauthBacked(m) {
    return !!rowFor(this, m).oauthBacked?.(m.parentId ? this._connOf(m) : m, MountManager);
  }

  /** Uncached BACKEND access probe (fresh rclone process re-auths, bypassing
   *  the fuse/dir cache that makes a mountpoint `ls` lie about a revoked
   *  token). Returns 'ok' | 'denied' | 'hung'. */
  async _probeBackendAccess(m, timeoutMs = 15000, plain = false) {
    if (!(await dataAnswers(this))) return 'unanswered';   // its sign-in is opened with the key that lies there
    let env, remote;
    try { ({ env, remote } = this._rcloneFor(m)); } catch { return Promise.resolve('ok'); }
    // 主开发 r19047: a row whose listings are kept a day reads with it which entries lie on another drive (farFolders); at the top of a drive its folders are enough
    const deep = !remote.endsWith(':'), numbers = !plain && staleMs(this, m) ? ['--format', 'ip', ...(deep ? [] : ['--dirs-only'])] : [];
    // B-323e: started by THE STARTER with the child's WHOLE env as rcloneEnv built it — never a fork of the hub from its sweep;
    // an s3 backend's flag check reads the help text the starter fetched (`_rcloneFlagsReady`), never two synchronous forks
    return signReady(this, m).then(() => this._rcloneProbeRun(['lsf', remote, '--max-depth', '1', ...numbers, '--retries', '1', '--low-level-retries', '1', ...signingOf(this, m, env)], env, timeoutMs)).then((r) => {
      // NO ANSWER (a dead or slow starter): 'unanswered' — no proof either way; every caller reads it as 'unknown', and the
      // access error's re-probe leaves the banner as it is (no banner flips on it). A program that never started: 'unknown'
      // (the old road read a start error so: execFile's own callback answered before the 'error' listener)
      if (!r || r.unknown) return 'unanswered';
      if (!r.started) return 'unknown';
      if (r.overflow && numbers.length) return this._probeBackendAccess(m, timeoutMs, true);   // 主开发 r19047: with the numbers it is too long: asked as ever
      if (r.overflow) return 'unknown';   // the output passed the bound: the child was ended (as execFile did) — no proof either way
      if (r.timedOut) return 'hung';
      if (String(r.stdout || '').length >= PROBE_OUT_MAX) return numbers.length ? this._probeBackendAccess(m, timeoutMs, true) : 'unknown';   // past the old road's 1 MB bound: the release's verdict — execFile ENDED the child with ERR_CHILD_PROCESS_STDIO_MAXBUFFER, which carries no `killed` flag (measured: killed undefined), so it read 'unknown' too, never 'hung' (unless its stderr named a timeout or an auth word: now 'unknown' there too)
      if (r.code === 0) { this._clientNo?.delete(m.id); return dataAnswers(this).then((there) => { if (there) { this._adoptProbed(m, env); heard(this, m, { listing: numbers.length ? String(r.stdout || '') : null, deep }); } return 'ok'; }); }   // B-e40d: an answer on a spent token proves the client ITS env carried
      const s = String(r.stderr || '');
      if (/ETIMEDOUT/.test(s)) return 'hung';
      const said = providerWords(s, [remote], [remote.slice(remote.indexOf(':') + 1)]);   // r10551 M2: the provider's words only — the storage's own path cut (r10601 (2): where a log line names it too)
      if (RATE_REFUSAL.test(said)) return 'limited';   // r10405: a provider's RATE refusal is not a dead sign-in — it wins over the words below
      if (clientRefused(this, m, said)) return 'denied';   // r15278: an answer like any refusal; its sentence is its own
      // "unauthenticated"/"invalid_grant"/"InvalidAuthenticationToken" are
      // the OAuth-refresh-token death phrasings (rclone onedrive / Google /
      // MS Graph) — a real OneDrive incident failed every read with
      // "unauthenticated: Unauthenticated" and matched NOTHING here.
      // B-b8a3's follow: A REFUSED SIGNATURE under a verdict THIS program did not give, or given at ANOTHER address, is no proof — a storage kept
      // mounted across the hub's change of program (its daemon the old one) is checked by the new one: «may have been revoked» was said of a share that works.
      // It IS one where this program's own start had both forms refused at this address (round 408: a share whose key was changed read «connected» for good)
      if (SIGN_REFUSED.test(said) && isS3(this, m)) return this._rcloneVersion().then((p) => progAs(p, bareNow(m) && this._rcloneHasFlag(SIGN_BARE))).then((v) => (v && ((v === m.v2By && verdictHere(m, env)) || m.v2No === refusedBoth(v, signedAt(env))) ? 'denied' : 'unknown'));
      if (ACCESS_DENIED.test(said)) return 'denied';   // the denied words read the same cut text (r10551 M2: a name holding 401 or 403 is no denial)
      // A NON-auth lsf failure is NOT a revocation — SMB especially fails
      // to enumerate the server root while the mounted share lists fine
      // (real report: a working NAS mount kept flashing "access denied").
      // 'unknown' → callers do not surface a scary revoked/denied banner.
      return 'unknown';
    });
  }

  /** B-323e: ONE rclone run of a sweep probe, through THE STARTER (src/server/child-starter.js), its child's WHOLE env as
   *  rcloneEnv built it (`wholeEnv`: the starter starts this one child with exactly it and keeps nothing). The env is never
   *  said — the probes return a word, never the child's output or its env. */
  _rcloneProbeRun(args, env, timeoutMs) {
    return runProg(this, args, { timeoutMs, capture: true, maxBuffer: PROBE_OUT_MAX, env, wholeEnv: true });
  }

  /** DOWNLOAD probe (2.368.8): the OneDrive incident's failure mode passes
   *  `lsf` — listings, uploads and token refresh all worked while EVERY file
   *  download 401'd (old rclone vs Microsoft's migrated consumer drive). So a
   *  list-only probe says "ok" about a mount whose every read is EIO. Read 1
   *  byte of the first file at the root; no file there → 'unknown' (skip).
   *  Returns 'ok' | 'denied' | 'unknown'. */
  async _probeBackendRead(m, timeoutMs = 20000) {
    if (!(await dataAnswers(this))) return 'unknown';
    let env, remote;
    try { ({ env, remote } = this._rcloneFor(m)); } catch { return Promise.resolve('ok'); }
    let sign = [];
    // B-323e: both runs through THE STARTER (the access probe's road); no answer is 'unknown'
    return signReady(this, m).then(() => { sign = signingOf(this, m, env); return this._rcloneProbeRun(['lsf', remote, '--files-only', '--max-depth', '1', '--retries', '1', '--low-level-retries', '1', ...sign], env, timeoutMs); }).then((r) => {
      const file = String((r && r.stdout) || '').split('\n').filter(Boolean)[0];
      if (!r || r.unknown || !r.started || r.timedOut || r.code !== 0 || !file || String(r.stdout).length >= PROBE_OUT_MAX) return 'unknown'; // list handled by the access probe; no root file (or past the old 1 MB bound) → can't tell
      const target = remote.endsWith(':') || remote.endsWith('/') ? remote + file : `${remote}/${file}`;
      return this._rcloneProbeRun(['cat', '--count', '1', target, '--retries', '1', '--low-level-retries', '2', ...sign], env, timeoutMs).then((r2) => {
        if (!r2 || r2.unknown || !r2.started) return 'unknown';
        if (r2.code === 0 && !r2.timedOut) return 'ok';
        const s = String(r2.stderr || '');
        const said = providerWords(s, [target, remote], [file]);   // r10551 M2: the read target's name and the storage's path cut (the longer first) — r10601 (2): the file's bare name where a log line names it
        if (RATE_REFUSAL.test(said)) return 'limited';   // r10405: the access check's rule
        if (READ_DENIED.test(said)) return 'denied';
        return 'unknown';
      });
    });
  }

  /** Is an rclone daemon still serving this mountpoint? A SIGKILLed/crashed
   *  daemon leaves a ZOMBIE fuse entry in /proc/mounts ("Transport endpoint
   *  is not connected") — isMounted() lies, so recovery must key off the
   *  PROCESS (same exact-argv /proc scan as _killMountDaemon). */
  _bumpGen(id) {
    (this._mountGen || (this._mountGen = new Map())).set(id, ((this._mountGen.get(id)) || 0) + 1);
    // 主开发 r9302 (2): A NEW DAEMON IS A NEW EPISODE — where the generation moves (a connect that really starts, the person's Unmount),
    // the liveness STATE starts empty: no strike chain, no episode clock carried to the next daemon. Its last verdict stays for its
    // readers (the row's probe, a Reconnect's seq, the cache placement); the park ladder's own count is not touched
    const lv = this._liveness?.get(id);
    if (lv) this._liveness.set(id, { ...lv, state: undefined });
  }
  /** 主开发 r8170 (1), its read: THE STORAGE's BACK, ONCE A TURN — a turn to live is MARKED where it begins (`_wentDown`: a connect that
   *  really starts, the sweep finding the storage unmounted) and SIGNALLED where it ends (the mount's first check alive; a row with its OWN
   *  mount mounted — CephFS, a sync worker: never through _afterMounted; or the sweep's first alive verdict while the mark stands — a first
   *  check that did not answer leaves it to the sweep); the signal clears the mark */
  _markDown(m) { if (m && m.id) (this._wentDown || (this._wentDown = new Set())).add(m.id); }
  _backSignal(m, how) { if (m && m.id) this._wentDown?.delete(m.id); try { this.onBack?.(m, how); } catch { } }
  /** its follow: the person's Unmounts of a record, counted — moved by nothing else (a connect bumps its generation, never this) */
  _bumpWord(id) { (this._word || (this._word = new Map())).set(id, ((this._word.get(id)) || 0) + 1); }

  /** Is a daemon serving this mount point? B-e783: «not found» means «dead» in this manager, so the walk's «can't tell» (a
   *  process it could not read, a read that did not answer) is never «dead» by itself: the sweep (`witness`) then asks the mount
   *  point itself — a FUSE entry whose daemon is gone fails `ls -d` (ENOTCONN) — and the teardown roads never wait on it (no 4 s
   *  loop, no false «survived», no rc question for an unknown). No /proc (a hub on macOS): alive, as the release. */
  async _daemonAlive(mp, { witness = true, attrMs = 0 } = {}) {
    const st = await this._daemonState(mp);
    if (st === 'alive' || st === 'noproc') return true;
    if (st === 'dead') return false;
    return witness ? !(await this._zombieAt(mp, attrMs)) : false;
  }

  /** → 'alive' | 'dead' | 'unknown' | 'noproc'. The daemon RECORDED for this mount point (at its spawn, its adopt, or the last
   *  walk that named it) is judged first by its stat line — one read, no walk (PI.aliveIdentity: the start time; a recycled pid
   *  is not it) — then the walk. */
  async _daemonState(mp) {
    if (!hasProc(this._procOpts)) return 'noproc';
    if (this._recordedAlive(mp)) return 'alive';
    let w; try { w = await this._walk({ mp }); } catch (e) { const named = this._unkilled((e && e.partial) || []); if (named.length) { this._record(mp, named[0]); return 'alive'; } return 'unknown'; }   // B-e783 cure: what the walk NAMED before a stall is alive (recorded)
    if (this._unkilled(w.ids).length) return 'alive';
    return w.unread > 0 ? 'unknown' : 'dead';
  }

  /** The mount point's own answer: a FUSE entry whose daemon is gone fails `ls -d` (ENOTCONN) — a child with the row's own
   *  patience (the probe's: the held child is shared by its key); a child that never started (`spawnErr`) answers nothing. */
  async _zombieAt(mp, ms) { try { const r = await this._probeMountpoint(mp, ms || LIVENESS.probeCell(null).attrMs, 'attr'); return !!r && r.health === 'error' && !r.spawnErr; } catch { return false; } }

  /** The recorded daemon of `mp` when its stat line still says it is that process (any state but a zombie); clears a stale one. */
  _recordedAlive(mp) {
    const rec = this._daemonIds && this._daemonIds.get(mp);
    if (!rec) return null;
    if (this._killed && this._killed.has(rec.pid + ':' + rec.starttime)) { this._daemonIds.delete(mp); return null; }   // killed by this manager: never alive for it again
    const o = this._procOpts && this._procOpts.procRoot ? { procRoot: this._procOpts.procRoot } : undefined;
    const a = PI.aliveIdentity(rec, o);
    if (a === true) return rec;
    if (a === false) this._daemonIds.delete(mp);
    return null;
  }
  /** cure 2: the ids a walk named, less any this manager killed while that walk ran, or that ended since — never handed out, never «alive» for it. */
  _unkilled(list) { if (!list.length) return list; const k = this._killed, o = this._procOpts && this._procOpts.procRoot ? { procRoot: this._procOpts.procRoot } : undefined; return list.filter((x) => !(k && k.has(x.pid + ':' + x.starttime)) && PI.aliveIdentity({ pid: x.pid, starttime: x.starttime }, o) !== false); }   // r5: nor one that has ended since (its key pruned by a later walk) — its stat line
  _record(mp, id) { if (this._killed && this._killed.has(id.pid + ':' + id.starttime)) return; (this._daemonIds || (this._daemonIds = new Map())).set(mp, { pid: id.pid, starttime: id.starttime }); }   // a daemon this manager killed is never recorded (it lingers)

  /** The daemon THIS hub spawned is known from its first moment: the pid and its start time — ONE stat line, read at once (no
   *  memory-map lock; never through the pool, which a wedged mount may hold — the record is what judges and kills with no walk). */
  _seedDaemonId(mp, pid, given = null) {
    if (!pid) return;
    const root = this._procOpts && this._procOpts.procRoot;
    const st = given != null && !root ? given : PI.starttimeOf(pid, root ? { procRoot: root } : undefined);
    if (st != null) this._record(mp, { pid, starttime: st });
  }

  /** its follow (主开发 r1782 (1)): a daemon THIS connect started for a mount the person disconnected meanwhile — ended by the
   *  identity its starter ANSWERED (the pid and the start time read at its spawn) and by nothing else: a record or an identity read
   *  NOW may name a pid the person's Unmount already ended and the kernel gave to another process (its read's MUST 2). Ended already
   *  (the Unmount's walk) or gone: nothing to do. NO /proc: no start time came back — ONE ps row (`_psRow`, by THE STARTER: off the
   *  hub's loop and its process) names the process: ours only when ITS PROGRAM is the mount's (rclone) and it began around this ask
   *  (`askAt`, by its age: a pid freed and taken by a stranger in that window is never signalled — line 385's small follow, r2259 (1));
   *  the signal's own judge reads that same row. Not provable ⇒ the next start on that mount point waits for it, said */
  async _endStartedDaemon(mp, st, askAt = 0) {
    const o = this._procOpts || {}, popts = { ...(o.procRoot ? { procRoot: o.procRoot } : {}), ...(o.kill ? { kill: o.kill } : {}), ...(o.ps ? { ps: o.ps } : {}), what: 'the daemon of a storage mount point' };
    const ident = { pid: Number(st.pid), starttime: st.starttime == null ? null : st.starttime }, key = ident.pid + ':' + ident.starttime;
    if (this._killed && this._killed.has(key)) return true;
    const proc = hasProc(this._procOpts);
    let target = ident;
    if (!proc) {   // no /proc: ONE ps row — its program the mount's, its age within two minutes of this ask (a clock stepped since the boot moves
      // a start by seconds); the signal's own judge reads that same row (a second ps may move lstart by a second: our own daemon read «recycled»)
      const row = await this._psRow(ident.pid);
      if (row && row.gone) return true;   // ps answered: no such process — ours ended (nothing to end, nothing to hold)
      const age = row ? etimeSec(row.etime) : NaN, prog = path.basename(this.rcloneBin() || 'rclone').slice(0, 15);   // a comm is 15 characters at most
      const ours = !!row && path.basename(row.comm || '').slice(0, 15) === prog && Number.isFinite(age) && Math.abs(Date.now() - age * 1000 - askAt) <= 120000;
      if (ours && this._killed && this._killed.has(ident.pid + ':' + row.lstart)) return true;   // ended already (its start: never a pid alone)
      target = ours ? { pid: ident.pid, starttime: null, lstart: row.lstart, bootId: '' } : null;
      if (target) popts.ps = (p) => (Number(p) === ident.pid ? { ran: true, state: row.state || 'S', lstart: row.lstart } : { ran: true, state: null, lstart: null });
    }
    const r = target ? PI.signalIdentity(target, 'SIGKILL', popts) : { ok: false, why: 'unknown-identity' };
    if (r.ok) { (this._killed || (this._killed = new Map())).set(proc ? key : ident.pid + ':' + target.lstart, Date.now()); const rec = this._daemonIds?.get(mp); if (rec && Number(rec.pid) === ident.pid) this._daemonIds.delete(mp); return true; }
    if (r.why === 'gone' || r.why === 'pid-recycled') return true;   // ours ended (its pid another's now: never signalled)
    if (!proc) (this._lostStart = this._lostStart || new Map()).set(mp, Date.now());   // only where no walk can look (with /proc the next connect's walk finds it)
    console.warn(`[mounts] the daemon started for a mount disconnected meanwhile was not ended (${r.why})${proc ? '' : ' — the next start on that mount point waits for it'}`);
    return false;
  }

  /** line 385's small follow (主开发 r2259 (1)(3)): ONE ps row of a pid — { state, etime, lstart, comm } — asked of THE STARTER (never a start
   *  from the hub's own process, never its loop: a person's Disconnect waits on nothing synchronous), the C locale; { gone: true } when
   *  ps answered that no such process runs; null when unanswered (its bound: the ask's 3 s, the starter's guard and one grace — about 7 s) */
  async _psRow(pid) {
    const r = await require('./server/child-starter').childStarter().run('ps', ['-o', 'stat=', '-o', 'etime=', '-o', 'lstart=', '-o', 'comm=', '-p', String(Number(pid))], { timeoutMs: 3000, capture: true, maxBuffer: 4096, envAdd: { PATH: process.env.PATH || '', LC_ALL: 'C' } }).catch(() => null);
    if (r && !r.unknown && r.started && r.code === 1 && !String(r.stdout || '').trim()) return { gone: true };   // ps: no such process
    const f = r && !r.unknown && r.started && r.code === 0 ? String(r.stdout || '').trim().split(/\s+/) : [];
    return f.length >= 8 ? { state: f[0], etime: f[1], lstart: f.slice(2, 7).join(' '), comm: f.slice(7).join(' ') } : null;
  }

  /** B-e783: the daemon a connect ADOPTS — its pid, 0 (none: spawn; no /proc: spawn, as the release), or null («can't tell»: a
   *  process the walk could not read, a read that stalled before it named one — neither adopt nor spawn, for CANT_TELL_MS at most:
   *  the sleeper may be any rclone, a pull mount's or another instance's, so the wait ends and the connect goes on, said). */
  async _adoptable(mp, id = '') {
    const ct = this._cantTell || (this._cantTell = new Map());
    let pids, noProc = false;
    try { const p = (await this._daemonPids(mp, { strict: true }))[0] || 0; ct.delete(mp); return p; }
    catch (e) {
      // B-323e (主开发 r1299, law 2 with NO /proc): a detached start whose ANSWER WAS LOST may live, and no walk can say so — the
      // connect waits on it as on «can't tell» (bounded; the mount table shows it if it mounts meanwhile), never a second daemon at once
      if (e && e.code === 'no_proc') { if (!this._lostStart?.has(mp)) return 0; noProc = true; pids = ['(a start whose answer was lost)']; }
      else pids = (e && e.unreadPids) || [];
    }
    const was = ct.get(mp), now = Date.now();   // r8: «can't tell» may be ANY rclone asleep (a pull mount's, another instance's) — bounded
    const since = was && now - was.at < CANT_TELL_GAP_MS ? was.since : now;   // r9: from the FIRST refusal of this episode
    ct.set(mp, { since, at: now, pids });
    const lost = this._lostStart?.get(mp);   // (no /proc) a lost start is held as long as a start may take — its ceiling — never «can't tell»'s 60 s
    if (noProc && lost != null && now - lost < (this._startingT || MountManager.STARTING).ceilingMs) return null;   // its follow (r1782 (2)): only where no walk can look
    if (now - since < (this._cantTellMs ?? CANT_TELL_MS)) return null;
    ct.delete(mp); this._lostStart?.delete(mp);
    console.warn(`[mounts] mount ${id}: «can't tell» for ${Math.round((Date.now() - since) / 1000)} s (unread: ${pids.join(', ') || 'a read that stalled'}) — connecting`);   // the record id, never its name
    return 0;
  }

  /** Pids of the rclone daemons serving a mountpoint — the recorded one if it still runs, else the walk; throws without /proc
   *  (`strict`: also when the walk named none but could not read a process — `walk_unknown`). */
  async _daemonPids(mp, { strict = false } = {}) {
    if (!hasProc(this._procOpts)) throw Object.assign(new Error('no /proc'), { code: 'no_proc' });
    const rec = this._recordedAlive(mp);
    if (rec) return [rec.pid];
    let w;
    try { w = await this._walk({ mp }); }
    catch (e) { const named = this._unkilled((e && e.partial) || []); if (named.length) { this._record(mp, named[0]); return named.map((x) => x.pid); } if (e) e.partial = named; throw e; }   // a stall's rethrow carries only the living (no caller adopts the dying daemon)   // B-e783 cure: what the walk NAMED before a stall is alive (the probe keeps its CPU witness)
    const ids = this._unkilled(w.ids);
    if (ids.length) this._record(mp, ids[0]);
    else if (strict && w.unread > 0) throw Object.assign(new Error('a process could not be read'), { code: 'walk_unknown', partial: [], unreadPids: w.unreadPids });
    return ids.map((x) => x.pid);
  }

  /** B-e783: THE walk of /proc for the daemons of a mount point (or, `authorize`, for orphaned rclone authorize processes) —
   *  ASYNC, one process at a time, BOUNDED per read. Its rules, each the answer to a read that refuted an earlier round:
   *  · OUR daemons are named by what they HOLD: the spawn gives each the mount's own log as stdout (<logDir>/<id>.log, .log.1
   *    after a rotation, « (deleted)» after a second), so readlink(/proc/<pid>/fd/1) says whose record it serves — in ANY state
   *    (stat and readlink take no memory-map lock): an rclone by its comm, of a record on this mount point.
   *  · Any OTHER process is judged by the release's rule (its argv: an rclone, «mount», the mount point) — an rclone by its comm
   *    only, and only while NO thread of it sleeps in the kernel (a command line read takes the memory map's lock and parks a
   *    pool thread for as long as a sleeper holds it). An rclone it cannot read safely is `unread` (the caller's «can't tell»).
   *  · fd/1 refused (EACCES/EPERM): another user's process is not ours; ours (its /proc dir is our uid — a non-dumpable rclone)
   *    is judged by its argv. A process that ended is not ours; any other read error is `unread`.
   *  · Every read has READ_MS: one that does not answer ends the walk (a throw carrying what it named so far, `partial`) and its
   *    process is never read again while it lives; the walk stops there. A daemon this manager SIGKILLed is never named again
   *    while it lingers (never adopted). `_procOpts` = a suite's planted /proc and kill. → { ids: [{pid, starttime, state}], unread } */
  async _walk({ mp = null, authorize = false } = {}) {
    if (!hasProc(this._procOpts)) throw new Error('no /proc');
    const root = (this._procOpts && this._procOpts.procRoot) || '/proc';
    let owners = new Map();   // log path as readlink states it → record id (asked inside the walk: its read is bounded too)
    const here = new Set(authorize ? [] : this._state.mounts.filter((x) => { try { return this.pathOf(x) === mp; } catch { return false; } }).map((x) => x.id));
    const killed = this._killed || (this._killed = new Map()), skip = this._unreadable || (this._unreadable = new Map());
    const myUid = typeof process.getuid === 'function' ? process.getuid() : null;
    const ids = [], seen = new Set();
    let unread = 0, inFlight = null, stalled = null, timer = null, stopped = false, listedAt = Infinity;
    const unreadPids = [], cant = (pid) => { unread++; unreadPids.push(Number(pid)); };
    const read = (key, p) => { inFlight = key; clearTimeout(timer); timer = setTimeout(() => stalled && stalled(), this._readMs || READ_MS); if (timer.unref) timer.unref(); return p.finally(() => { inFlight = null; clearTimeout(timer); }); };
    const stall = new Promise((_, rej) => { stalled = () => rej(Object.assign(new Error('a /proc read did not answer'), { code: 'walk_stalled' })); });
    const work = (async () => {
      if (!authorize) owners = await this._logOwners(read);
      if (stopped) return;
      const pids = (await read(null, fs.promises.readdir(root))).filter((n) => /^\d+$/.test(n) && Number(n) !== process.pid);
      listedAt = Date.now();   // cure 2 r3: a kill stamped after this listing is not judged by it
      for (const pid of pids) {
        if (stopped) return;
        seen.add(pid);
        if (!authorize) {
          let to = null;
          try { to = String(await read(null, fs.promises.readlink(`${root}/${pid}/fd/1`))).replace(/ \(deleted\)$/, ''); }
          catch (e) {
            if (e && (e.code === 'EACCES' || e.code === 'EPERM')) {   // another user's — or ours made non-dumpable (an rclone given file caps): its owner says
              const o = await read(null, fs.promises.stat(`${root}/${pid}`)).catch(() => null);
              if (!o || myUid == null || o.uid !== myUid) continue;
            }
          }
          if (stopped) return;
          if (to && owners.has(to)) {
            if (!here.has(owners.get(to))) continue;   // another record's daemon: never this mount point's, never «can't tell»
            const st = await read(null, procStat(root, pid));
            if (st.err || !/rclone/.test(st.comm) || st.state === 'Z' || st.state === 'X' || killed.has(pid + ':' + st.start)) continue;   // a child holding the log (a sleep) is no daemon
            ids.push({ pid: Number(pid), starttime: st.start, state: st.state });
            continue;
          }
        }
        const st = await read(null, procStat(root, pid));
        if (stopped) return;
        if (st.err) { if (!notOurs(st.err)) cant(pid); continue; }
        if (!/rclone/.test(st.comm) || st.state === 'Z' || st.state === 'X') continue;
        const key = pid + ':' + st.start;
        if (killed.has(key)) continue;
        if (skip.has(key) || st.state === 'D' || await this._threadAsleep(root, pid, read)) { cant(pid); continue; }
        if (stopped) return;
        let argv;
        try { argv = String(await read(key, fs.promises.readFile(`${root}/${pid}/cmdline`, 'utf8'))).split('\0'); } catch (e) { if (!notOurs(e)) cant(pid); continue; }
        const bin = /rclone/.test(path.basename(String(argv[0] || '')));
        if (bin && (authorize ? argv.includes('authorize') : (argv.includes('mount') && argv.includes(mp)))) ids.push({ pid: Number(pid), starttime: st.start, state: st.state });
      }
    })();
    try { await Promise.race([work, stall]); }
    catch (e) {
      stopped = true;
      if (e && e.code === 'walk_stalled' && inFlight) skip.set(inFlight, Date.now());
      work.catch(() => { });
      throw Object.assign(e, { partial: ids.slice(), unreadPids: unreadPids.concat(inFlight ? [Number(String(inFlight).split(':')[0])] : []) });
    }
    finally { clearTimeout(timer); }
    for (const k of [...skip.keys()]) if (!seen.has(k.split(':')[0])) skip.delete(k);   // that process is gone: forgotten
    for (const [k, at] of [...killed]) if (at < listedAt && !seen.has(k.split(':')[0])) killed.delete(k);   // cure 2: forgotten only when that process is gone from a listing taken AFTER its kill (a killed daemon asleep in the kernel can linger past any clock)
    return { ids, unread, unreadPids };
  }

  /** Any thread of `pid` asleep in the kernel (its tasks' stat lines — no memory-map lock): its command line must not be read. */
  async _threadAsleep(root, pid, read) {
    let tasks = [];
    try { tasks = await read(null, fs.promises.readdir(`${root}/${pid}/task`)); } catch { return false; }
    for (const t of tasks) { const st = await read(null, procStat(`${root}/${pid}/task`, t)); if (!st.err && st.state === 'D') return true; }
    return false;
  }

  /** Every record's own log — its daemon's stdout — as readlink states it (the log dirs and their real paths, the rotation): → id. */
  async _logOwners(read = (k, p) => p) {
    const real = (this._logReal ??= new Map());
    for (const d of new Set([this._logDir, ...this._state.mounts.map((m) => logHome(this, m))])) if (!real.has(d)) {   // a dir not made yet: asked again; ONE realpath in flight — a stalled one is joined by every walk until it is given up (oneOut)
      const p = oneOut(this, `log folder ${d}`, () => fs.promises.realpath(d).then((r) => { real.set(d, r); }, () => { }), d);
      await read(null, p);   // bounded like every read of the walk
    }
    const out = new Map(), claim = (d, id) => { for (const at of new Set([d, real.get(d)].filter(Boolean))) { const f = path.join(at, `${id}.log`); out.set(f, id); out.set(f + '.1', id); } };
    for (const m of this._state.mounts) for (const d of new Set([this._logDir, logHome(this, m)])) claim(d, m.id);   // the data folder's too: a program started before its log moved still holds that one
    return out;
  }

  // B-e783: the kill of a mount point's daemons — the RECORDED one first (judged by its stat line at the kill: no walk, so a pool
  // parked by a wedged mount never keeps it alive), then every one the walk names (awake or asleep in the kernel: a FUSE wait is
  // killable; what a stalled walk named so far still counts), each as itself (PI.signalIdentity), and remembered so the next
  // mount never adopts it while it lingers. → the pids signalled; non-Linux: no /proc — [] (the daemon exits with the unmount)
  async _killMountDaemon(mp) {
    const o = this._procOpts || {}, hit = [];
    const opts = { ...(o.procRoot ? { procRoot: o.procRoot } : {}), ...(o.kill ? { kill: o.kill } : {}), what: 'the daemon of a storage mount point' };
    const sig = (id) => {
      if (!id || hit.includes(id.pid)) return;
      const r = PI.signalIdentity(id, 'SIGKILL', opts);
      if (r.ok) {
        hit.push(id.pid); (this._killed || (this._killed = new Map())).set(id.pid + ':' + id.starttime, Date.now());
        // 主开发 r9714 (8): kept by its mount point until it has ended — a remount never starts over it (_killedStanding)
        const at = (this._killedAt = this._killedAt || new Map()); at.set(mp, [...(at.get(mp) || []).filter((x) => x.pid !== id.pid), { pid: id.pid, starttime: id.starttime }]);
      }
    };
    if (!hasProc(this._procOpts)) return hit;
    sig(this._daemonIds && this._daemonIds.get(mp));
    let ids = []; try { ids = (await this._walk({ mp })).ids; } catch (e) { ids = (e && e.partial) || []; }
    for (const id of ids) sig(id);
    if (hit.length && this._daemonIds) this._daemonIds.delete(mp);
    return hit;
  }


  /** Gather ONE sweep's witnesses for a mounted record and apply the table's verdict (lane mount-liveness): attr =
   *  `ls -d` (liveness — answered without a backend call), list = `ls` (readiness), backend = a fresh `rclone lsf` only
   *  when the listing hung, cpu = the daemon's tick Δ across the probes (/proc reads). Children with timeouts only. */
  async _probeLiveness(m, mp) {
    const row = rowFor(this, m), P = LIVENESS.probeCell(row);
    let pid = 0;
    const gen0 = this._mountGen?.get(m.id);   // B-e783: a teardown is never applied to a mount that moved while the witnesses were gathered
    try { pid = row.daemon === false ? 0 : ((await this._daemonPids(mp))[0] || 0); } catch {}
    const cpu0 = pid ? await this._cpuTicks(pid) : null;
    const st = (r) => { const x = typeof r === 'object' && r ? r : { health: r }; return { state: x.health || 'skipped', ms: x.ms || 0, held: !!x.held }; };
    const attr = st(await this._probeMountpoint(mp, P.attrMs, 'attr'));
    const list = attr.state === 'hung' || attr.state === 'unknown' ? st('skipped') : st(await this._probeMountpoint(mp, P.listMs));
    // B-91aa: a probe that got NO ANSWER (the starter dead or slow) is no witness at all — the table is not asked, the
    // verdict stands as it was (a false «down» would strike, heal or remount a healthy mount)
    if (attr.state === 'unknown' || list.state === 'unknown') return { verdict: 'unknown', unknown: true, health: 'unknown', teardown: false };
    if (attr.state === 'hung') this._holdNow(m, mp, gen0);   // r9718 M3 (_doorOf)
    let backend = st('skipped'), pacer = null, stacks = null, paced = null, door = null;
    const rootHung = attr.state === 'hung' && row.rclone !== false;
    if ((list.state === 'hung' || rootHung) && row.rclone !== false) {
      // B-edbe «limited» (主开发 r7275 / r7276): FIRST the daemon's own profile — ONE request to its control socket, no provider
      // request. Not answered in its bound, or unreadable: no «limited», today's verdicts. While «limited» stands (the table's
      // one rule), NO fresh backend process: it would ask the same account and client, against the very limit; and no new
      // listing either — the held one stays the witness (_probeMountpoint never stacks a second while it is held)
      stacks = await this._rcStacks(m);
      if (rootHung) door = this._doorOf(m, stacks);
      pacer = stacks.ok ? LIVENESS.pacerWitness(stacks.out) : null;
      if ((!rootHung || door === 'answered') && !LIVENESS.limitedNow(this._liveness?.get(m.id)?.state, { attr, list, pacer, now: this._nowMs() })) {
        const t0 = Date.now();
        const said = await this._freshAsk(m);   // ok · denied (an answer: the vendor is reachable) · hung · unknown · held (r10551)
        if (said === 'unanswered' && !(await dataAnswers(this))) return { verdict: 'unknown', unknown: true, health: 'unknown', teardown: false };   // the drive with the hub's data went meanwhile: this look is none, its clocks stay as they were
        backend = { state: said === 'ok' ? 'ok' : said === 'denied' ? 'error' : said === 'hung' ? 'hung' : 'skipped', ms: Date.now() - t0, held: false };
        // 主开发 r9278 «paced»: the SAME profile counts the calls waiting in the daemon's own rate limit; the rate the daemon itself
        // was given is asked only when the table's one rule holds for this sweep (the provider answered the fresh listing)
        const waiting = stacks.ok ? LIVENESS.pacedWitness(stacks.out).waiting : 0;
        if (waiting > 0) paced = { waiting, rate: LIVENESS.pacedNow(this._liveness?.get(m.id)?.state, { attr, list, backend, paced: { waiting }, now: this._nowMs() }) ? (rootHung ? this._keptRate(m) : await this._pacedRate(m)) : null };
      }
    }
    const cpu1 = pid ? await this._cpuTicks(pid) : null;
    const T = this._startingT || MountManager.STARTING;
    const cw = this._cpuWindow(m, { pid, gen0, cpu0, cpu1, held: attr.held });
    const w = { daemonAlive: true, attr, list, backend, pacer, paced, stacks, door, cut: !!(stacks && stacks.ok && stacks.cut), cpuTicks: cw.ticks, cpuWindowMs: cw.windowMs, progressTicks: T.progressTicks, now: cw.now, gen0 };
    const v = await this._livenessApply(m, mp, w);
    return { ...v, health: list.state };
  }

  /** 主开发 r9711 / r9714 (3) / r9718: THE HUNG ROOT CHECK's ROAD in _probeLiveness — M3: a root check known hung blocks its path at once,
   *  BEFORE any further witness is asked (LIVENESS.ROOT_HOLD; only a verdict ends it); it then asks the daemon's door ONCE (the same profile
   *  a hung listing reads; no stats, no listing, no rate ask); a door that did not answer gets no backend ask (its verdict is today's, the
   *  strikes), one that answered gets the listing road's fresh check. Its door — the profile the sweep read: answered (a profile) · silent
   *  (a socket that gave no answer in its bound, or no profile: «dead» as today) · none (no socket path, no socket file, or refused — an
   *  ABSENT door, never read as a silent one: the rule of rows with no door). */
  _doorOf(m, stacks) {
    if (!this._rcSocketPick(m).path || /^(ENOENT|ECONNREFUSED)$|^no control socket/.test(String((stacks && stacks.error) || ''))) return 'none';
    return stacks && stacks.ok && LIVENESS.isProfile(stacks.out) ? 'answered' : 'silent';
  }
  /** 主开发 r9714 (3): a hung ROOT check's sweep asks the door ONCE — «paced»'s rate only as already kept for this daemon (no options ask). */
  _keptRate(m) { const k = this._rates?.get(m.id); return k && k.gen === (this._mountGen?.get(m.id) ?? 0) ? k.rate : null; }
  /** 主开发 r9714 (4) / r9718 M2: the CPU the table reads. A HELD root check answers at once — its CPU is read over the WHOLE interval since
   *  the last sweep's read of the SAME process (its pid, its start time, the record's generation), never the instant around a check that
   *  returned at once (the owner's «cpu +0»); the table's bar is a rate stated for that window. → { ticks, windowMs, now } */
  _cpuWindow(m, { pid, gen0, cpu0, cpu1, held }) {
    const seen = (this._cpuSeen = this._cpuSeen || new Map()), prev = seen.get(m.id), now = this._nowMs();
    const start = pid ? PI.starttimeOf(pid, this._procOpts && this._procOpts.procRoot ? { procRoot: this._procOpts.procRoot } : undefined) : null;
    let ticks = cpu0 != null && cpu1 != null ? cpu1 - cpu0 : null, windowMs = null;
    if (held && prev && pid && prev.pid === pid && prev.start === start && prev.gen === gen0 && prev.ticks != null && cpu1 != null && now > prev.at) { ticks = cpu1 - prev.ticks; windowMs = now - prev.at; }
    if (pid && cpu1 != null) seen.set(m.id, { pid, start, gen: gen0, ticks: cpu1, at: now }); else seen.delete(m.id);
    return { ticks, windowMs, now };
  }

  /** Apply a verdict: the journal line + `mount-probe-ms` metric on every strike / teardown, the block, the row's words,
   *  the teardown (named cause). `list()` carries the last verdict as `probe`. */
  async _livenessApply(m, mp, w) {
    this._liveness = this._liveness || new Map();
    const prev = this._liveness.get(m.id), was = prev?.verdict;   // B-edbe: «limited» is said ONCE an episode (r9302 (2): a new daemon's state is empty — a new one)
    const v = LIVENESS.livenessStep(this._liveness.get(m.id)?.state, w, rowFor(this, m));
    // r9718 M3 / r9782: the hold this sweep set before the witnesses ends with a verdict DROPPED because the mount moved meanwhile (a
    // removal, the person's Disconnect, or a Disconnect and Connect inside the check's bound) — a block another road set since stands
    const own = w && 'gen0' in w ? `${m.id}:${w.gen0}` : null, ownHold = own && this._holdSet?.get(own); if (own) this._holdSet?.delete(own);
    if (w && w.attr && w.attr.state === 'hung' && ownHold && ownHold === this._blockedPaths?.get(mp) && (!this._state.mounts.some((x) => x.id === m.id) || this._mountGen?.get(m.id) !== w.gen0)) this.unblockPath(mp);
    if (!this._state.mounts.some((x) => x.id === m.id) || (w && 'gen0' in w && this._mountGen?.get(m.id) !== w.gen0)) return { ...v, verdict: 'moved', teardown: false, park: false, dropped: true };   // B-e783: removed, or moved while its witnesses were gathered — dropped whole (no strikes, no words, no teardown; its callers see no verdict to act on)
    this._liveness.set(m.id, { state: v.state, verdict: v.verdict, strikes: v.strikes.n, door: (w && w.door) || null, lastMs: Math.round((w.list && w.list.state !== 'skipped' ? w.list.ms : w.attr?.ms) || 0), at: Date.now(), seq: (this._livenessSeq = (this._livenessSeq || 0) + 1) });   // `seq`: B-5ce7's Reconnect reads only a verdict of THIS connect (a counter, never the clock: two verdicts in one millisecond are told apart)
    // 主开发 r10014 (A): THE PRODUCT NEVER RAISES A DAEMON's LOG LEVEL BY ITSELF. The coordinator's capture (12-07 17:49Z) read an attr of
    // the root waiting INSIDE the trace call for the directory's read lock — at DEBUG the trace formats the directory — while a listing held
    // its write lock across the vendor's re-read: the DEBUG raise B-edbe made at strike one MADE the root check hang. Strike one keeps its
    // goroutine profile (its stacks section: the evidence that told it) and asks nothing else of the daemon; once a chain (its count 0 → 1)
    const dkey = `${m.id}:${this._mountGen?.get(m.id) ?? 0}`;   // the daemon: its record and its generation (its «stats asked» mark)
    if (v.verdict === 'slow' && v.state && v.state.wedged === 1 && !(prev && prev.state && prev.state.wedged === 1) && this._state.mounts.includes(m) && m.desired !== 'unmounted') await this._wedgeStrikeOne(m, v, w.stacks).catch(() => false);
    // r10014 (A), the update: a mark an OLDER release left on the record (its daemon raised to DEBUG, still standing across the update) is
    // asked back to the hub's level ONCE, at this first sweep, and cleared whatever the reply — beside the road, never awaited (r9718 M4:
    // the hung root's road waits on no pool thread): a daemon left raised for good by an update is the fault this removes
    if (m.wedgeDebug) { delete m.wedgeDebug; this._save(); if (!v.teardown) Promise.resolve().then(() => this._levelBack(m)).catch(() => false); }   // after this verdict is said (its socket's stat is a pool call); a daemon this verdict ends (died, torn down) is asked nothing
    if (v.verdict === 'alive') {
      // B-edbe: a parked mount's TRY counts back at the sweep's first alive verdict (the root check AND a listing answered) — the
      // park ends (path unblocked, item resolved), its ladder kept for the probation; a probation of PARK_RETRY.probationMs of alive
      // sweeps returns the count to 0
      { const rs = this._reconnects?.get(m.id); if (rs && rs.afterSweep != null) delete rs.afterSweep; }   // r9714 (8): its next-sweep mark ends at an answer
      if (m.parked) this._parkBack(m);   // the cure (r7301 M3): an alive verdict on a parked record IS the back, whatever «trying» says (a restart mid-try)
      else if (m.ladder && this._nowMs() - Number(m.ladder.backAt || 0) >= LIVENESS.PARK_RETRY.probationMs) { delete m.ladder; this._save(); }
      if (v.unblock) this.unblockPath(mp);
      // B-5ce7 (B-f230): the stopped-process notice resolves itself at the answer — and the FIRST answer after a boot resolves one
      // a hub before this one filed (r1 #9: the said-set lives in memory)
      const first = !(this._answeredOnce = this._answeredOnce || new Set()).has(m.id);
      if (first || this._killedSaid?.has(m.id)) { this._answeredOnce.add(m.id); this._killedSaid?.delete(m.id); try { this.onAnswered?.(m); } catch { } }
      if ((first || (was && was !== 'alive') || this._wentDown?.has(m.id)) && m.desired === 'mounted' && !m.parked) this._backSignal(m, 'answered');   // 主开发 r7317 (5) / r8170 (1): THE storage's back — its first answer, EVERY alive verdict after one that was not, and the first while a turn's mark stands (its read)
      return v;
    }
    if (!((v.verdict === 'limited' || v.verdict === 'paced' || v.verdict === 'unanswered') && prev?.state && was === v.verdict)) console.warn(LIVENESS.verdictLine(m.id, v, w));   // the record id, never its name (the journal ring outlives a clear); «limited» and «paced» once an episode (the row keeps the count)
    if (m.ladder && !m.parked) { m.ladder.backAt = this._nowMs(); this._save(); }   // the cure (r7301 S5): the probation is two hours of ALIVE sweeps — any other verdict starts it again
    try { global.__vsMetric?.('mount-probe-ms', Math.round((w.list?.state === 'hung' ? w.list.ms : w.attr?.ms) || 0), `mount=${m.id} verdict=${v.verdict}`); } catch {}
    if (v.blockMs) this.blockPath(mp, v.blockMs);
    // 主开发 r9714 (9): THE STACKS KEPT — the profile this sweep read at the FIRST sweep of a run of hung root checks whose door answered
    // (whatever the episode showed before; a new daemon's state is empty: a new run), and at the teardown that ends one: the capture the
    // watch missed (why a root check hangs is not known). Bounded (the evidence file's cap), private (0600, the hub's own log folder) —
    // and NEVER AWAITED, after the block (r9718 M4): a write waits for the libuv pool, which readers asleep on a hung mount can hold; one
    // write at a time a file (a section met while its file's write is pending is counted, said in the next); their own keep (S: a routine
    // episode never pushes a wedge's account out)
    if (w && w.door === 'answered' && w.stacks && w.stacks.ok && (v.teardown || !prev?.state || prev.door !== 'answered')) this._rootEvidence(m, v, w);
    const words = this._sayCoded(m.id, LIVENESS.wordsFor(v.words.key, 'en', v.words.vars), MW.LIVE + v.words.key, v.words.vars);   // B-af94: the page words the verdict from the same table
    if (this._errors.get(m.id) !== words) { this._errors.set(m.id, words); if (!v.teardown) this._notify(); }
    if (v.teardown && v.verdict === 'died') this._statsAsked?.delete(dkey);   // r7383 (b): a died daemon's mark leaves with it (it meets no teardown below)
    if (v.teardown && v.verdict !== 'died') {
      // desired stays 'mounted' → the sweep's dead-mount branch reconnects with backoff; only a user Unmount ends supervision —
      // B-5ce7: unless the verdict PARKS (a wedge: the reconnect re-wedges — the flap loop): kept disconnected, said, a For-you
      // item with the Reconnect door; nothing automatic connects it again
      // B-edbe (主开发 r7243 (b)): THE WEDGE's EVIDENCE, strike two — BEFORE the teardown, the daemon's own account of itself through its
      // control socket, into ONE file beside its log (its path in the park's item); bounded children, never on the loop
      const evidence = v.verdict === 'wedged' ? await this._wedgeEvidence(m, v, w.stacks).catch(() => null) : null;
      this._statsAsked?.delete(dkey);   // the daemon it ends: its stats mark (r7301 S3 / S6)
      await this.unmount(m.id, { internal: true });
      await this._killMountDaemon(mp);
      this._forgetHeldProbes(mp);   // r1 #11: a stuck `ls` of the OLD daemon must not read «hung (still)» on the next mount
      // r1 #10: the teardown awaited up to seconds — a person's Unmount / Remove in that window wins (no park, no backoff)
      const live = this._state.mounts.find((x) => x.id === m.id);
      if (live && live.desired === 'mounted') {
        if (v.park) this._park(live, v, w, evidence);
        else this._noteReconnectBackoff(m.id, { sweep: this._sweepN || 0 });   // 主开发 r9714 (8): its first try at the NEXT sweep
        // B-5ce7 (merged B-f230): its process was stopped (silent, or its storage unreachable past the ceiling) — the person
        // KNOWS it until it answers again
        if (v.verdict === 'dead' || v.verdict === 'unreachable') this._saidKilled(live);
      }
      this._notify();
    }
    return v;
  }

  /**
   * Watchdog: every 60s, health-probe every mounted record from a child
   * process. A mount whose IO hangs is auto-disconnected (desired persisted,
   * daemon killed) — one bad mount must never take the whole server down.
   */
  startHealthWatchdog() {
    if (this._watchdog) return;
    this._watchdog = setInterval(() => { this._healthSweep().catch(() => {}); }, 60000);
    this._watchdog.unref?.();
    setTimeout(() => { this._healthSweep().catch(() => {}); }, 15000).unref?.();
  }

  /** Human error for a mount whose IO is denied. The "revoked / credentials
   *  changed" wording is ONLY right for a share you IMPORTED (someone else's
   *  token can be revoked) — for a backend YOU configured (SMB/NAS, SFTP, your
   *  own S3) there is no share to revoke, so a generic "couldn't list" message
   *  avoids the misleading banner (user report: a working SMB mount). */
  _accessErrorMsg(m) {
    if (this._clientNo?.has(m.id)) return MW.WORDS.google_client_refused;   // r15278: the last refusal was the CLIENT's
    if (rowFor(this, m).everyFileErrors) return rowFor(this, m).everyFileErrors;
    if (m.expiresAt && Date.now() > m.expiresAt) return 'connected but access denied — this share credential has expired';
    if (m.origin === 'imported') return 'connected but access denied — the share may have been revoked or its credentials changed';
    if (this._oauthBacked(m) && !offersReauth(this, m)) return MW.WORDS.oauth_dead_token;   // r16295: a custom record whose row has no Re-authorize: its sign-in is the token among its settings
    if (this._oauthBacked(m)) return 'connected but the sign-in has expired or been revoked — listings come from cache while every file read fails; re-authorize to fix';
    return 'connected but the folder couldn’t be listed — the server may be busy or temporarily unreachable';
  }

  /** Decide whether to surface an access error, avoiding single-shot false
   *  positives (an SMB root-enumeration quirk, a transient ls hiccup on a
   *  working mount — real report). Returns:
   *    string    — surface this message
   *    null      — confirmed accessible → CLEAR any prior error
   *    undefined — inconclusive (transient/unknown) → leave state as-is  */
  async _accessErrorFor(m, mp, health) {
    if ((this._revocable(m) || this._oauthBacked(m)) && !(await dataAnswers(this))) return undefined;   // before a clock of these checks is set: one that could not be made is not counted
    if (this._revocable(m)) {
      // Imported/expiring share: a cached mountpoint ls can't see a revoked
      // token, so the fresh backend re-auth is authoritative.
      // r10551: a rate refusal holds its checks too (an episode, until the access clock has passed): a throttle leads to FEWER asks
      // r10601 (3): at a mountpoint that cannot be listed, a check held or refused by the rate says what the table says there — the words
      // that show stand, else the busy words: never nothing (so its waiting jobs are not told it is back)
      const nowR = this._nowMs ? this._nowMs() : Date.now();
      const unlisted = () => (health === 'error' ? this._errors?.get(m.id) || LIST_FAILED : undefined);
      if (this._freshHeld?.(m.id, nowR)) return unlisted();
      const acc = await this._probeBackendAccess(m);
      if (acc === 'limited') { this._freshLimited(m, nowR); return unlisted(); }
      if (acc === 'ok' || acc === 'denied') { this._oauthLimitedRead?.delete(m.id); this._oauthLimited?.delete(m.id); }
      if (acc === 'denied') return this._accessErrorMsg(m);
      if (acc === 'ok') return null;
      return undefined; // hung/unknown — don't flip the banner either way
    }
    if (this._oauthBacked(m)) {
      // A dead refresh token hides behind a healthy mountpoint (dir cache
      // lists, downloads 401) — only a fresh backend probe can see it. Token
      // death is not a seconds-scale event, so probe on a slow clock instead
      // of hitting the provider every 60s sweep; probe every sweep only while
      // an auth error is already showing (so recovery clears fast) or the
      // mountpoint itself just failed.
      // 主开发 r10334 (the owner's word: the hub's own pressure down): TWO CLOCKS, MountManager.FRESH — the access check (ONE fresh
      // process) every 30 min and the read check (TWO fresh processes) every 60 min while they answer; both, every sweep, while an
      // access or a read error shows. These processes are the hub's only caller with a fixed period on every mounted storage, and they
      // run OUTSIDE the daemon's request cap and pacer. THE COST: a sign-in that died, or downloads refused while listings work, is seen
      // up to 30 / 60 min later (it was about 11: more than 10 on the 60 s sweep); the banner's words are unchanged
      // 主开发 r10405 / r10551: A RATE REFUSAL IS «limited», NEVER A SIGN-IN — the provider asked the hub to slow: no urgent road while an
      // episode holds (both clocks restarted at that answer), one journal line an episode; THE ROW's WORDS ARE THE TABLE's (freshVerdict)
      const now = this._nowMs ? this._nowMs() : Date.now();
      const last = (this._oauthProbeAt ??= new Map()).get(m.id) || 0;
      const lastRead = (this._oauthReadAt ??= new Map()).get(m.id) || 0;
      const err = this._errors.get(m.id) || '';
      const shows = /re-authorize/i.test(err) || err === MW.WORDS.google_client_refused || err === MW.WORDS.oauth_dead_token ? 'signin' : /downloads are rejected/i.test(err) ? 'downloads' : /couldn.t be listed/i.test(err) ? 'busy' : 'none';
      const limitedAt = this._oauthLimited?.get(m.id);
      const held = limitedAt != null && now - limitedAt < MountManager.FRESH.accessMs;
      // a failed listing is listed once more before it counts (a quirk is no fault); not while an episode holds (fewer asks, never more)
      const lists = health !== 'error' || (!held && healthOf(await this._probeMountpoint(mp)) === 'ok');
      const urgent = !held && (health === 'error' || shows === 'signin' || shows === 'downloads');
      let access = 'skipped', read = 'skipped';
      if (!held && (urgent || now - last >= MountManager.FRESH.accessMs)) {
        this._oauthProbeAt.set(m.id, now);
        access = await this._probeBackendAccess(m);
        if (access === 'ok' && (urgent || now - lastRead >= MountManager.FRESH.readMs)) {
          // Listing fine ≠ reads fine (the OneDrive incident passed lsf while
          // every download 401'd) — verify an actual 1-byte read too, on its own (slower) clock.
          this._oauthReadAt.set(m.id, now);
          read = await this._probeBackendRead(m);
          if (read === 'unknown' && !(await dataAnswers(this))) this._oauthReadAt.set(m.id, lastRead);   // it was not made: not counted
        }
      }
      const v = freshVerdict({ lists, shows, access, read, episode: limitedAt == null ? false : this._oauthLimitedRead?.has(m.id) ? 'read' : 'access' });
      if (v.restart === 'both') { this._oauthProbeAt.set(m.id, now); this._oauthReadAt.set(m.id, now); }
      if (v.restart === 'both' && v.by === 'read') (this._oauthLimitedRead ??= new Set()).add(m.id);   // r10601 (4): the episode held by the read
      else if (v.restart === 'both' || v.episode === 'close') this._oauthLimitedRead?.delete(m.id);
      if (v.episode === 'open') console.warn(`[mounts] ${m.id}: the fresh check was refused by the provider's rate limit — the next check in ${Math.round(MountManager.FRESH.accessMs / 60e3)} min`);
      if (v.restart === 'both') (this._oauthLimited ??= new Map()).set(m.id, now);
      else if (v.episode === 'close') this._oauthLimited?.delete(m.id);
      if (v.words === 'signin') return shows === 'signin' && access !== 'denied' ? err : this._accessErrorMsg(m);   // r15278: refused NOW is worded now (the client, or the sign-in)
      if (v.words === 'downloads') return shows === 'downloads' ? err : DOWNLOADS_REJECTED;
      if (v.words === 'busy') return LIST_FAILED;
      return v.words === 'clear' ? null : undefined;
    }
    if (health === 'error') {
      // User-owned backend (SMB/NAS, SFTP, own S3): a single non-zero ls is
      // NOT proof of denial. Re-probe; if it lists now it was transient, and
      // if the backend itself lists fine the ls error was a benign quirk.
      const again = healthOf(await this._probeMountpoint(mp));
      if (again === 'unknown' || again === 'hung') return undefined;   // B-91aa (its readers): no answer, or a hang, is no proof either way — the banner stands; only a listing clears it
      if (again !== 'error') return null;
      const acc = await this._probeBackendAccess(m);
      if (acc === 'ok') return null;
      if (acc === 'unanswered') return undefined;   // B-323e: the starter gave no answer — no proof, the banner stands as it is
      if (acc === 'limited') return undefined;   // r10405: the provider's rate refusal — no proof, never the sign-in words
      return this._accessErrorMsg(m); // persistently broken → honest message
    }
    return null; // healthy + not revocable → definitely fine
  }

  /** DOES THE FOLDER WITH THE HUB's DATA ANSWER (主开发 r18809)? One question to its drive, for a name nobody ever used (no cache on the way can answer it), by a child of
   *  THE STARTER as every check of a mount is: a hung storage may hold every file thread of the hub, and its rescue waits on none of them (r9718 M4). Any
   *  answer is one, a refusal too → true, good for a second; none within DISK_WAIT_MS → false. A child that stands there past its end IS the witness: no second one
   *  beside it, until it ends or is given up (after five minutes, then ten, then every twenty: a drive taken off and mounted anew never answers the old one). A starter with
   *  no answer: a file thread is asked. Its program is looked for in the system's folders alone (DISK_ASK_PATH): the hub's own path may name a folder of that drive. Asked before all that a clock or a reconnect does with a storage: its sign-in is opened with the key file that
   *  lies there, read on the hub's thread (src/secret-box.js), and a check made while that drive is away would judge a storage that is well. */
  _dataAnswers() {
    if (this._dataOkAt && performance.now() - this._dataOkAt < DATA_FRESH_MS) return Promise.resolve(true);
    return oneOut(this, 'data', async () => {
      const held = this._dataHeld; if (held && performance.now() - held.at < held.patience) return false;
      const name = path.join(this.dataDir, `.does-it-answer-${process.pid}-${this._dataAskN = (this._dataAskN || 0) + 1}`);
      let mine = null; const ended = () => { if (mine && this._dataHeld === mine) this._dataHeld = null; };
      const r = await viaStarter('test', ['-e', name], { timeoutMs: DISK_WAIT_MS, envAdd: { PATH: DISK_ASK_PATH }, onLateExit: ended, onLost: ended,
        onTimeout: () => { mine = this._dataHeld = { at: performance.now(), patience: held ? Math.min(held.patience * 2, 4 * GIVE_UP_MS) : GIVE_UP_MS }; } });
      const there = !!r && !!r.timedOut ? false : !!r && !r.unknown && r.started !== false ? true : await waited(oneOut(this, 'data by a thread', () => { const g = theGate(), ask = () => fs.promises.stat(name).then(() => true, () => true); return g ? g.past(ask) : ask(); }, this.dataDir), false);
      if (there) { this._dataOkAt = performance.now(); this._dataHeld = null; }
      return there;
    }).catch(() => true);
  }

  /** A start that met it away: said on the row. No try is counted, so the first sweep behind its answer starts the storage: through the block that a teardown left on
   *  its path too (each round without an answer renews it), as the teardown's own first try goes (`afterSweep`, r9714 (8)) */
  _startDataAway(m) {
    m.desired = 'mounted';
    if (!m.parked && this.pathBlocked(this.pathOf(m))) (this._reconnects = this._reconnects || new Map()).set(m.id, { attempts: 0, nextAt: 0, afterSweep: this._sweepN || 0 });
    else this._reconnects?.delete(m.id);
    if (m.parked && m.parked.trying) {   // a parked storage's own try: not counted either
      m.parked.trying = false; m.parked.nextAt = this._nowMs();
      try { this.onPark?.(m, { ...this._parkInfo(m), update: true }); } catch { }
    }
    this._errors.set(m.id, this._sayW(m.id, 'start_data_away'));
    this._save(); this._notify();
    return false;
  }

  /** The sweep's own question, before the round and before each storage of it. Away: the round waits, nothing is asked, struck, stopped or started, no clock of a storage's
   *  strikes or of its probation runs (nobody looked), and the paths that are blocked stay so; two journal lines an episode. */
  async _dataThere() {
    const there = await this._dataAnswers(), since = this._dataAwayAt || 0, now = this._nowMs();
    if (!there && !since) { this._dataAwayAt = now; console.warn('[mounts] the drive with VibeSpace\'s data does not answer: the storages\' checks and reconnects wait for it'); }
    if (!there) this._blocksGoOn();
    if (there && since) {
      this._dataAwayAt = 0;
      { const on = this._state.mounts.filter((m) => m.ladder && !m.parked && m.ladder.backAt); for (const { ladder } of on) ladder.backAt += now - Math.max(since, ladder.backAt); if (on.length) this._save(); }
      for (const [id, lv] of this._liveness || []) if (lv.state) this._liveness.set(id, { ...lv, state: LIVENESS.notCounted(lv.state, since, now) });
      console.warn(`[mounts] the drive with VibeSpace's data answers again after ${Math.round((now - since) / 1000)} s: the storages' checks go on`);
    }
    return there;
  }

  async _healthSweep() {
    if (this._sweepBusy) return;
    try { const { pruneSignIns } = require('./gmail-sync'); pruneSignIns(this._driveSignIns); pruneSignIns(this.gmail && this.gmail._signIns); } catch { }   // B-e40d: a sign-in's client leaves at its day's end
    this._sweepBusy = true;
    try {
      const any = this._state.mounts.length > 0;   // no storage: nothing here rests on that drive, and nobody is asked (the look for the program below has a bound of its own)
      if (any ? !(await this._dataThere()) : (this._dataAwayAt = 0)) return;
      this._sweepN = (this._sweepN || 0) + 1;   // 主开发 r9714 (8): a teardown's first try comes at the sweep after its own
      if (this._pinOwed) void this.maybeUpgradePinnedRclone();
      if (Date.now() - (this._progAt || 0) >= PROG_EVERY_MS) void this._lookProg();
      if (any && this._keyNo !== undefined) { const was = JSON.stringify(this._keyNo); this._keyNo = undefined; if (JSON.stringify(this._keyFact()) !== was) this._notify(); }   // the key file laid back, or lost: said within a round
      const all = [...this._state.mounts], from = Math.max(0, all.findIndex((x) => x.id === this._sweepAt)); this._sweepAt = null;   // a round that the drive cut short goes on where it ended
      for (const m of [...all.slice(from), ...all.slice(0, from)]) {
        if (this._kindOf(m) === 'credential') continue;
        if (!(await this._dataThere())) { this._sweepAt = m.id; return; }
        if (rowFor(this, m).filesystem === false) {
          // sync worker, not a filesystem — restart it if it died, skip all
          // fuse/mountpoint probing (a plain dir can't hang the pool)
          if (!this.isMounted(m) && m.desired === 'mounted') await this._maybeAutoRemount(m);
          continue;
        }
        this._cacheDue(m);
        if (!this.isMounted(m)) {
          // STARTING is not dead (2.369.213): never remount over / kill a
          // daemon that is still rebuilding its cache index.
          if (this._starting?.has(m.id)) continue;
          // Self-heal: desired-but-dead (daemon crashed/OOM-killed, kernel
          // mount evicted, or a prior hang teardown) — auto-remount with
          // backoff. Auth/revoke errors wait for the USER instead of looping.
          this._endHold(m, this._liveness?.get(m.id)?.at);   // r9782 MUST ONE: a mount out of the table — the hold ends with it, whatever is wanted of it
          if (m.desired === 'mounted') { this._markDown(m); await this._maybeAutoRemount(m); }   // r8170 (1), its read: a turn to live begins (its signal: the remount's end, or the sweep's first alive verdict)
          continue;
        }
        const mp = this.pathOf(m);
        // Daemon death check FIRST: a crashed daemon leaves a zombie fuse
        // entry, so isMounted() above said true — and the IO probe below
        // would read the zombie's ENOTCONN as an access error, poisoning the
        // record with a "revoked?" message that blocks auto-remount (found by
        // the 2.110.0 e2e). Overwrite any stale error and reconnect NOW.
        const gen0 = this._mountGen?.get(m.id);
        if (rowFor(this, m).daemon !== false && !(await this._daemonAlive(mp, { attrMs: LIVENESS.probeCell(rowFor(this, m)).attrMs }))) {
          // B-e783: the walk was awaited — a mount that began STARTING or CONNECTING meanwhile, that the person unmounted or
          // connected again (its generation moved), is not dead
          if (this._starting?.has(m.id) || this._connecting?.has(m.id) || !this.isMounted(m) || this._mountGen?.get(m.id) !== gen0) continue;
          const lastAt = this._liveness?.get(m.id)?.at;   // r9782: the last verdict before this one — the release's short block counts from it
          this._livenessApply(m, mp, { daemonAlive: false, now: Date.now() });
          const hold = this._blockedPaths?.get(mp);   // r9865: the hold standing before the await
          await this.unmount(m.id, { internal: true }); // clears the zombie entry
          this._endHold(m, lastAt, { hold });   // r9782 MUST ONE: the daemon died by itself — the hold ends with the mount down (r9865: that hold, by its value)
          if (m.desired === 'mounted') await this._maybeAutoRemount(m);
          this._notify();
          continue;
        }
        // THE TWO QUESTIONS (lane mount-liveness, 2026-10-09): one slow `ls` tore the owner's OneDrive down 37× in 7 days.
        // The sweep only GATHERS witnesses; src/mount-liveness.js's table decides (strike · block · teardown — no second
        // decision site). A slow listing is never a teardown; the daemon's own silence (or a wedge the backend proves) is.
        const g1 = this._mountGen?.get(m.id), lv = await this._probeLiveness(m, mp).catch((e) => { this._holdForget(m.id, g1); throw e; });   // r9865: a probe that throws leaves no hold's entry
        if (lv.verdict !== 'alive') continue;
        const health = lv.health;
        {
          // Not hung. Decide whether to surface an access error with re-confirm
          // (no single-shot false positives on a working SMB/NAS mount).
          const accErr = await this._accessErrorFor(m, mp, health);
          if (accErr === undefined) {
            // inconclusive (transient/unknown) — leave the current state as-is
          } else if (accErr) {
            if (this._errors.get(m.id) !== accErr) { this._errors.set(m.id, accErr); this._notify(); }
          } else if (this._errors.has(m.id)) {
            this._errors.delete(m.id); this._notify(); // confirmed accessible — clear
          }
        }
      }
    } finally { this._sweepBusy = false; }
  }

  // ── Auto-reconnect supervision (2.110.0) ──
  // A record whose desired='mounted' but whose mount is DEAD self-heals:
  // exponential backoff 1m → 2m → 5m → 10m (cap), reset on success. Each
  // attempt re-runs the full mount() pipeline (probe + circuit breaker), so a
  // still-unreachable backend is cut loose again within seconds per attempt —
  // bounded, threadpool-safe. Auth-class failures are excluded: retrying a
  // revoked/expired credential just hammers the backend and OVERWRITES the
  // actionable error the user needs to see.
  /** B-5ce7 cure: the PARKED record whose mount point holds p → {id, name, mp} | null — an array walk, no fs (the doors'
   *  question: a parked mount's refusal names it and its doors, never «try again in a moment»). */
  parkedAt(p) {
    if (!p) return null;
    const rp = String(p);
    for (const m of this._state.mounts) {
      if (!m.parked) continue;
      let mp = m.parked.mp || ''; if (!mp) { try { mp = this.pathOf(m); } catch { continue; } }   // the path it was parked AT (an edit may move the record's)
      if (mp && (rp === mp || rp.startsWith(mp + '/'))) return { id: m.id, name: m.name || m.id, mp, n: m.parked.n || 1, nextAt: m.parked.nextAt || 0, trying: !!m.parked.trying, stopped: m.parked.stopped || null };   // B-edbe: its next try
    }
    return null;
  }
  /** B-5ce7 cure: THE Reconnect door's answer (POST /api/mounts/:id/reconnect): mount() — which ends the park and forgets the
   *  last sweep's verdict — then {ok, state} as the For-you row's said words read: 'pass' only when the mount answers its
   *  checks, 'checking' when it came up still being checked (or rebuilds its cache index), else {ok:false, error}. */
  async reconnect(id) {
    const s0 = this._livenessSeq || 0;   // the last verdict before the press (a counter: the clock cannot order two verdicts in one ms)
    const ok = await this.mount(id);
    const row = this.list().find((x) => x.id === id);
    const coded = (r) => (r && r.errorCode ? { code: r.errorCode, params: r.errorParams || {} } : {});   // B-af94 (its read): the For-you Reconnect words the row's code
    if (ok === 'held' && row && row.error) return { ok: false, error: row.error, ...coded(row) };   // B-a391 (r10633): held — the row's own wait words, never «checking»
    if (!(ok || (row && row.mounted))) return row && row.error ? { ok: false, error: row.error, ...coded(row) } : { ok: false, error: MW.wordsFor('storage_not_connected'), code: 'storage_not_connected', params: {} };
    // 'pass' ONLY on THIS connect's own answer — the mount's first check said alive at or after the press (round 2 of the cure:
    // a verdict from before the press, or none at all, is 'checking'; the sweep's verdicts are never deleted — the cache
    // placement reads them); alive but the row says what is wrong (a sign-in that expired) is that error, never the success words
    const lv = this._liveness && this._liveness.get(id);
    if (ok !== 'starting' && lv && lv.verdict === 'alive' && lv.seq > s0) return row && row.error ? { ok: false, error: row.error, ...coded(row) } : { ok: true, state: 'pass' };
    return { ok: true, state: 'checking' };
  }
  /** B-5ce7 (B-f230): a stopped process is said once per episode (`onKilled`), resolved at its next answer. */
  _saidKilled(m) {
    (this._killedSaid = this._killedSaid || new Set()).add(m.id);
    try { this.onKilled?.(m, {}); } catch (e) { console.warn(`[mounts] ${m.id}: the stopped notice was not filed: ${e.message}`); }
  }
  /** r1 #11: the held probe children of a mount point (the `list:` / `attr:` keys of _probeMountpoint) are forgotten. */
  _forgetHeldProbes(mp) { this._heldProbes?.delete('list:' + mp); this._heldProbes?.delete('attr:' + mp); }
  /** B-5ce7: PARK a torn-down record — persisted (`m.parked`, so a restart keeps it disconnected), its words on the row, its
   *  path BLOCKED while parked (r1 #6: the hub's own doors answer, never write into the bare folder), and the For-you producer
   *  told (`onPark`, wired to src/server/mount-for-you.js). The record id in the journal, never its name. */
  _park(m, v, w, evidence = null) {
    const n = (v.strikes && v.strikes.n) || 0, wasParked = !!m.parked;   // the cure (r7301 S2): a RE-park of a try is no change of state
    // B-edbe: THE LADDER — a re-park of a TRY (still parked) or a wedge inside the probation of a try that came back climbs one
    // step; any other park starts at 1. The next try's time is persisted with the park (a restart keeps it).
    const now = this._nowMs(), R = LIVENESS.PARK_RETRY;
    const inProbation = !!m.ladder && now - Number(m.ladder.backAt || 0) < R.probationMs;
    const rung = (m.parked ? Number(m.parked.n) || 1 : inProbation ? Number(m.ladder.n) || 1 : 0) + 1;
    const firstAt = (m.parked && m.parked.firstAt) || (inProbation && m.ladder.firstAt) || now;
    delete m.ladder;
    let provider = ''; try { provider = String(this._sourceLabel(m) || ''); } catch { }
    const mp = this.pathOf(m);
    m.parked = { at: now, verdict: v.verdict, reason: String(v.reason || '').slice(0, 240), strikes: n, provider, mp, n: rung, nextAt: now + LIVENESS.parkWaitMs(rung), firstAt, evidence: evidence || (m.parked && m.parked.evidence) || null };   // provider + path kept: the same at every re-filing, unblocked where blocked; B-edbe: its ladder (n wedges, the next try, the first wedge)
    this._reconnects?.delete(m.id);
    this._save();
    this.blockPath(mp, MountManager.PARK_BLOCK_MS);
    if (this._killedSaid?.delete(m.id)) { try { this.onAnswered?.(m); } catch { } }   // r1 #8: a stopped-process notice ends with the park
    this._errors.set(m.id, this._parkedWords(m));
    console.warn(`[mounts] ${m.id} PARKED after the ${v.verdict} teardown (${n} strikes) — tried again by itself in ${Math.round(LIVENESS.parkWaitMs(rung) / 60e3)} min (try ${rung})`);   // the record id and the verdict only (the record-clear census)
    try { this.onPark?.(m, { ...this._parkInfo(m), update: wasParked }); } catch (e) { console.warn(`[mounts] ${m.id}: the parked notice was not filed: ${e.message}`); }
  }
  /** B-edbe: what the For-you item says of a park — its cause and its ladder (the next try, or the refusal that stopped the tries). */
  _parkInfo(m) {
    const pk = m.parked || {};
    return { verdict: pk.verdict, reason: pk.reason, strikes: pk.strikes, provider: String(pk.provider || ''), n: pk.n || 1, nextAt: pk.nextAt || 0, firstAt: pk.firstAt || pk.at || 0, trying: !!pk.trying, stopped: pk.stopped || null, evidence: pk.evidence || null };
  }
  /** B-edbe: A TRY CAME BACK — the sweep's first alive verdict after it: the park ends (path unblocked, item resolved) and the
   *  ladder is kept for the probation (a wedge inside it re-parks one step up). The record id in the journal, never its name. */
  _parkBack(m) {
    const n = Number(m.parked.n) || 1, firstAt = m.parked.firstAt || m.parked.at || 0;
    this._unpark(m, 'back');
    m.ladder = { n, backAt: this._nowMs(), firstAt };
    this._save();
    console.warn(`[mounts] ${m.id} back after try ${n} — the count is kept for ${Math.round(LIVENESS.PARK_RETRY.probationMs / 3600e3)} h of alive sweeps`);
  }
  /** B-edbe: THE PARKED MOUNT's OWN TRY, asked by the sweep's dead-mount branch (every 60 s, single-flight): at its time, ONE
   *  whole mount through the same road as a connect (children with deadlines only), the record still parked and its path still
   *  blocked until the sweep's first alive verdict (_parkBack); a try whose road ended without one counted and its wait
   *  lengthened; a try that met a REFUSAL (the sign-in words) stops the tries — the person's Reconnect or Unmount ends it. */
  async _parkTry(m) {
    const pk = m.parked;
    if (!pk || pk.stopped || m.desired !== 'mounted') return;
    if (this._connecting?.has(m.id) || this._starting?.has(m.id)) return;   // its road is still in flight
    const mp = pk.mp || this.pathOf(m), now = this._nowMs();
    if (pk.trying) {   // the try's road ended without the alive verdict that would have ended the park: counted, the wait lengthened
      pk.trying = false;
      if (this._authRefused(m)) { pk.stopped = 'refused'; console.warn(`[mounts] ${m.id} parked: try ${pk.n || 1} met a refusal — no more tries until the person's Reconnect`); }
      else { pk.n = (Number(pk.n) || 1) + 1; pk.nextAt = now + LIVENESS.parkWaitMs(pk.n); console.warn(`[mounts] ${m.id} parked: try ${pk.n - 1} did not come back — the next in ${Math.round(LIVENESS.parkWaitMs(pk.n) / 60e3)} min`); }
      this._save(); this.blockPath(mp, MountManager.PARK_BLOCK_MS);
      if (!pk.stopped) this._errors.set(m.id, this._parkedWords(m));
      try { this.onPark?.(m, { ...this._parkInfo(m), update: !pk.stopped }); } catch { }   // r7301 S2: a try's count updates an OPEN item; the tries stopped is a change of state (filed again)
      this._notify();
      return;
    }
    if ((Number(pk.nextAt) || 0) - now > LIVENESS.parkWaitMs(pk.n)) pk.nextAt = now;   // the cure (r7301 S4): a clock that went back — a next time further ahead than its own step is due now
    if (now < (Number(pk.nextAt) || 0)) return;
    if (this._remountHeld(m, mp)) return;   // 主开发 r9714 (8): the park's try never starts over a daemon not yet gone either
    pk.trying = true; pk.triedAt = now; this._save();
    this._errors.set(m.id, this._sayCoded(m.id, LIVENESS.wordsFor('parkedTrying', 'en', { n: pk.n || 1 }), MW.LIVE + 'parkedTrying', { n: pk.n || 1 }));
    console.warn(`[mounts] ${m.id} parked: try ${pk.n || 1} — mounting it again`);
    try { this.onPark?.(m, { ...this._parkInfo(m), update: true }); } catch { }   // r7301 S2: a try never re-opens an item the person dismissed
    this._notify();
    // the clearing pair (a dead endpoint blocks the fresh mount), as the sweep's reconnect: by the starter, each bounded 10 s
    if (rowFor(this, m).daemon !== false) {
      const S = require('./server/child-starter').childStarter(), envAdd = { PATH: process.env.PATH || '' };
      await S.run('fusermount3', ['-uz', mp], { timeoutMs: 10000, envAdd }).catch(() => null);
      await S.run('fusermount', ['-uz', mp], { timeoutMs: 10000, envAdd }).catch(() => null);
    }
    if (!(m.parked && m.desired === 'mounted' && !this._connecting?.has(m.id))) return;   // the cure (r7301 S1): a person's Unmount or Reconnect inside the pair's window wins
    await this.mount(m.id, { via: 'parkTry' }).catch(() => false);
  }
  /** The auth class of a row's error (a refused sign-in) — B-edbe: a parked mount's try stops on it. The SAME test as the sweep's
   *  reconnect (_maybeAutoRemount, B-323e: a mount point's OWN refusal (mp_*) is never one; 主开发 r9302 (1): nor a liveness verdict's
   *  OWN words (liveness_*: «paced» carries the count of calls waiting — 401 of them is no refusal)): test-mount-park-tries pins the
   *  two regular expressions as one text. */
  _authRefused(m) {
    const words = this._errors.get(m.id) || '', coded = this._errorCodes && this._errorCodes.get(m.id);
    if (words === MW.WORDS.google_client_refused) return true;   // r15278: only the person can cure it
    const pointOwn = !!coded && coded.words === words && /^(?:mp_|liveness_)/.test(String(coded.code || ''));
    return !pointOwn && /denied|revoked|expired|AccessDenied|SignatureDoesNotMatch|self-mount|bucket-scoped|credential|log ?in|invalid_grant|unauthorized|401|403/i.test(words);
  }
  /** B-5ce7: END a park (the person's connect / Unmount, the record removed) — the For-you item resolves (`onUnpark`). */
  _unpark(m, why) {
    if (!m || !m.parked) return;
    const parkedMp = m.parked.mp;
    delete m.parked;
    this._save();
    try { this.unblockPath(parkedMp || this.pathOf(m)); } catch { }   // the path it was blocked at (an edit may have moved the record's)
    if (this._errors.get(m.id) === this._parkedWordsFor(m.id)) this._errors.delete(m.id);
    console.warn(`[mounts] ${m.id} park ended (${why})`);
    try { this.onUnpark?.(m, why); } catch (e) { console.warn(`[mounts] ${m.id}: the parked notice was not resolved: ${e.message}`); }
    if (why === 'back') this._backSignal(m, 'back');   // 主开发 r7317 (5): THE storage's back — a parked storage back by itself
  }
  /** B-af94: a row's words with their code — recorded beside `_errors` (a code is shown only while ITS words are the row's;
   *  a paramless sentence of ours is found by its words, src/mount-error-words.js codeOfWords). → the words */
  _sayCoded(id, words, code, params) { (this._errorCodes = this._errorCodes || new Map()).set(id, { words, code, params: params || {} }); return words; }
  _sayW(id, code, params) { return this._sayCoded(id, MW.wordsFor(code, params), code, params); }
  _sayE(id, e) { const words = String((e && e.message) || e); if (e && MW.known(e.code)) this._sayCoded(id, words, e.code, e.params); return words; }
  _errorCodeOf(id) {
    const words = this._errors.get(id), c = words && this._errorCodes && this._errorCodes.get(id);
    if (c && c.words === words) return { errorCode: c.code, errorParams: c.params };
    const k = MW.codeOfWords(words);
    return k ? { errorCode: k.code, errorParams: k.params } : {};
  }

  _parkedWords(m) {
    // B-edbe: a resting park names its next try (the page words {at} in the reader's clock)
    const N = (m.parked && m.parked.strikes) || 2, n = (m.parked && m.parked.n) || 1, at = (m.parked && m.parked.nextAt) || 0;
    const words = this._sayCoded(m.id, LIVENESS.wordsFor('parked', 'en', { N, n, at }), MW.LIVE + 'parked', { N, n, at });   // the one verdict that parks
    (this._parkedSaid = this._parkedSaid || new Map()).set(m.id, words);
    return words;
  }
  _parkedWordsFor(id) { return this._parkedSaid?.get(id); }

  _noteReconnectBackoff(id, { sweep = null } = {}) {
    const r = (this._reconnects = this._reconnects || new Map());
    const st = r.get(id) || { attempts: 0, nextAt: 0 };
    st.attempts++;
    st.nextAt = Date.now() + [60, 120, 300, 600][Math.min(st.attempts - 1, 3)] * 1000;
    // 主开发 r9714 (8): a TEARDOWN's first try is at the NEXT sweep (`afterSweep`, the sweep's own number) — its first step was counted
    // from the teardown's END (the lazy unmount's wait for the daemon to leave, the kill), so the next sweep came a few seconds early and
    // the remount one sweep late: the owner's 2 minutes of a bare mount point. A try's own failure keeps the clock (120 · 300 · 600 s)
    if (sweep != null) st.afterSweep = sweep; else delete st.afterSweep;
    r.set(id, st);
  }
  /** 主开发 r9714 (8): A REMOUNT NEVER STARTS OVER A DAEMON NOT YET GONE — a daemon this manager KILLED at `mp` (_killMountDaemon's record)
   *  that still stands: its stat line says the same process, not a zombie (a kill meets a process asleep in the kernel only when it
   *  wakes). The ended are forgotten; «can't tell» (no /proc, a read that says nothing) holds nothing, as the release. */
  _killedStanding(mp) {
    const ids = this._killedAt?.get(mp);
    if (!ids || !ids.length) return false;
    const o = this._procOpts && this._procOpts.procRoot ? { procRoot: this._procOpts.procRoot } : undefined;
    const left = ids.filter((x) => PI.aliveIdentity(x, o) === true);
    if (left.length) this._killedAt.set(mp, left); else this._killedAt.delete(mp);
    return left.length > 0;
  }
  /** 主开发 r9714 (8): the ONE hold of both remount roads (the sweep's reconnect, the park's own try): a daemon this manager killed at
   *  `mp` still stands ⇒ the try waits for the next sweep, said once a mount point. → whether it is held */
  _remountHeld(m, mp) {
    if (!this._killedStanding(mp)) { this._heldSaid?.delete(mp); return false; }
    if (!(this._heldSaid = this._heldSaid || new Set()).has(mp)) {
      this._heldSaid.add(mp); console.warn(`[mounts] ${m.id} remount held: the daemon this hub killed at its mount point has not ended yet — tried again at the next sweep`);
      // r9782 (c): the row KEEPS the teardown's cause — its own sentence first, the wait beside it (`cause` + the cause's own vars)
      const c = this._errorCodes?.get(m.id), key = c && c.words === this._errors.get(m.id) && String(c.code || '').startsWith(MW.LIVE) ? String(c.code).slice(MW.LIVE.length) : '';
      const vars = LIVENESS.HELD_CAUSES.includes(key) ? { ...(c.params || {}), cause: key } : {};
      this._errors.set(m.id, this._sayCoded(m.id, LIVENESS.wordsFor('remountHeld', 'en', vars), MW.LIVE + 'remountHeld', vars)); this._notify();   // its read 2: said on the row
    }
    return true;
  }

  /** B-a391 (主开发 r10633): a connect over a daemon this hub killed that still stands is HELD — the press is answered at once with the
   *  wait (the row's `remountHeld` words, its teardown's cause kept; said again for a press unless the row says the wait already), the
   *  record stays wanted, and the remount hold's own road (the sweep's reconnect) connects it at its first check after that process
   *  ends. Never refused, never silent, no new number: what that road does with a process that never ends is the press's too. */
  _connectHeld(m) {
    let mp; try { mp = this.pathOf(m); } catch { return false; }
    if (!this._killedStanding(mp)) return false;
    const c = this._errorCodes?.get(m.id);
    if (!(c && c.words === this._errors.get(m.id) && c.code === MW.LIVE + 'remountHeld')) this._heldSaid?.delete(mp);
    this._remountHeld(m, mp);
    if (m.desired !== 'mounted') { m.desired = 'mounted'; this._save(); }
    return true;
  }

  async _maybeAutoRemount(m) {
    if (m.parked) return this._parkTry(m);   // B-5ce7 + B-edbe: a parked mount is never in the remount loop — it is tried by its own ladder
    const mp = this.pathOf(m);
    // 主开发 r9714 (8): a teardown's own block (its 90 s, for the hub's readers of the bare folder — the remount blocks it again at its
    // start) is no bar to its next-sweep try
    const torn = this._reconnects?.get(m.id)?.afterSweep != null;
    if ((!torn && this.pathBlocked(mp)) || this._connecting?.has(m.id) || this._starting?.has(m.id)) return; // connect/start/teardown in flight
    if (m.expiresAt && Date.now() > m.expiresAt) return;             // expired — user must re-import
    const err = this._errors.get(m.id) || '', said = this._errorCodes && this._errorCodes.get(m.id);
    // B-323e (its re-read): a mount point's OWN refusal (mp_*) is never an auth verdict — its words carry paths and a destination's
    // stamp («…0401…» read as «401»); 主开发 r9302 (1): nor a liveness verdict's OWN words (liveness_*: «paced» says how many calls
    // wait — 401, 4030); the words are tested only when the row's error is neither
    const mpOwn = !!said && said.words === err && /^(?:mp_|liveness_)/.test(String(said.code || ''));
    if (!mpOwn && /denied|revoked|expired|AccessDenied|SignatureDoesNotMatch|self-mount|bucket-scoped|credential|log ?in|invalid_grant|unauthorized|401|403/i.test(err)) return;
    if (err === MW.WORDS.google_client_refused) return;   // r15278: only the person can cure it
    const st = this._reconnects?.get(m.id);
    if (st && (st.afterSweep != null ? !((this._sweepN || 0) > st.afterSweep) : Date.now() < st.nextAt)) return;
    if (this._remountHeld(m, mp)) return;   // 主开发 r9714 (8): never over a daemon not yet gone
    this._noteReconnectBackoff(m.id);
    const n = this._reconnects.get(m.id).attempts, word = this._word?.get(m.id) || 0;
    this._errors.set(m.id, this._sayW(m.id, 'reconnecting', { n }));
    this._notify();
    // A crashed daemon leaves a dead fuse endpoint ("Transport endpoint is
    // not connected") that blocks the fresh mount — clear it first.
    if (rowFor(this, m).daemon !== false) {
      // B-323e (its mount half): the clearing pair by THE STARTER (a mount that stays down is retried every 10 minutes — never a
      // fork of the hub), in turn, whatever each says (as the release); each bounded (10 s), so a wedged one never holds the reconnect
      const S = require('./server/child-starter').childStarter(), envAdd = { PATH: process.env.PATH || '' };
      await S.run('fusermount3', ['-uz', mp], { timeoutMs: 10000, envAdd }).catch(() => null);
      await S.run('fusermount', ['-uz', mp], { timeoutMs: 10000, envAdd }).catch(() => null);
    }
    if ((this._word?.get(m.id) || 0) !== word || m.desired !== 'mounted') { this._errors.delete(m.id); this._notify(); return; }   // a Disconnect while the two above ran has the last word
    const ok = await this.mount(m.id, { via: 'auto' }).catch(() => false);   // B-edbe: an automatic road — never resets a ladder
    // r10669: «held» is no success on an AUTOMATIC road — a kill that lands between this road's own hold check and its connect (the
    // clearing pair's window) answers 'held'; the count of tries is cleared only on a connect
    if (ok && ok !== 'held') this._reconnects.delete(m.id); // mount() already cleared the error
  }

  // ── CephFS (native kernel mount; deployment-provisioned all-flash storage) ──
  // mount.ceph HARDCODES a /sbin/modprobe call and treats "command not found"
  // as FATAL (2.237.2, userW's recurring failure): images without the kmod
  // package (3.5.0 dropped it) die "sh: 1: /sbin/modprobe: not found" even
  // though the ceph module is ALREADY LOADED host-side (a container can never
  // modprobe the shared kernel anyway — on kmod-bearing images the call always
  // FAILED and mount.ceph ignored the failure; exit-127 is the only variant it
  // refuses). Ensure a no-op shim so the module state, not the image's package
  // list, decides the outcome. Idempotent; container-scoped; survives until
  // the pod is recreated, so it runs before every mount attempt.
  async _ensureModprobeShim() {
    // B-323e's part 3 remainder: asked of the starter; its answer is read by nobody, as before (the mount's own answer decides)
    await viaStarter('sh', ['-c', 'command -v /sbin/modprobe >/dev/null 2>&1 || sudo -n sh -c \'mkdir -p /sbin && printf "#!/bin/sh\\nexit 0\\n" > /sbin/modprobe && chmod 755 /sbin/modprobe\' 2>/dev/null; true'], { timeoutMs: 10000, envAdd: { PATH: process.env.PATH || '' } });
  }

  /** A KERNEL mount's unmount (no fuse daemon to stop) — the cephfs row's `unmount` hook. */
  _kernelUnmount(m, mp, finish) {
    return new Promise((resolve) => {
      viaStarter('sudo', ['-n', 'umount', '-l', mp], { timeoutMs: 10000, termFirst: SUDO_TERM_GRACE_MS, envAdd: { PATH: process.env.PATH || '' } }).then(() => { let v = false; try { v = finish(!this.isMounted(m)); } catch (e) { console.warn(`[mounts] unmount ${m.id}: its finish threw (${(e && (e.code || e.name)) || 'error'})`); } resolve(v); });   // B-323e: bounded as the trio is (a child that never ends no longer holds the press)
    });
  }

  async _mountCephfs(id) {
    const m = this._get(id), gen = this._mountGen?.get(id), moved = () => this._mountGen?.get(id) !== gen || (!!this._state && !this._state.mounts.includes(m));   // (a suite calls it on a bare `this`)
    const mp = this.pathOf(m);
    const dest = await this._ensureMountpointDir(mp, { quarantine: true, id }).catch((e) => { this._strandedRefused(m, e); this._errors.set(id, this._sayE(id, e)); this._notify(); throw e; }); // sudo -n fallback covers root-owned parents
    if (dest) this._noteStranded(m, dest);   // B-5ce7 (B-f230, r1 #19): a CephFS mount's stranded files reach For-you too
    await this._ensureModprobeShim(); // 3.5.0-class images lack kmod — see above
    if (!(await dataAnswers(this))) return moved() ? false : this._startDataAway(m);   // its key is opened next (主开发 r18809)
    // `sudo mount -t ceph <mons>:<path> <mp> -o name=<user>,secret=<key>,mds_namespace=<fs>`
    // Root-only, so sudo (the container has passwordless sudo). Secret rides in
    // the -o options (argv is world-readable in /proc for the ~1s the mount
    // runs — acceptable for a deployment-provisioned mount; the k8s secret is
    // the real boundary). Use secretfile? mount.ceph reads it, but writing a
    // temp keyfile is worse (persists); the option form is standard.
    const src = `${m.cephMonHosts}:${m.cephPath || '/'}`;
    const opts = `name=${m.cephUser},secret=${this._dec(m.cephSecretEnc)},mds_namespace=${m.cephFsName || 'cephfs'}${m.mode === 'ro' ? ',ro' : ''}`;
    return new Promise((resolve) => {
      // B-323e's part 3 remainder: asked of the starter (the secret rides its argv as before — the starter writes no argv anywhere). An
      // ended failure is cephfs_failed as before; a start with NO ANSWER is judged by the mount table alone (mounted ⇒ mounted)
      viaStarter('sudo', ['-n', 'mount', '-t', 'ceph', src, mp, '-o', opts], { timeoutMs: 30000, termFirst: SUDO_TERM_GRACE_MS, capture: true, maxBuffer: 1024 * 1024, envAdd: { PATH: process.env.PATH || '' } }).then(async (r) => {   // the buffer: execFile's own default, as the release had it
        // Disconnected, edited or removed while it ran (up to 30 s): that act found nothing to take down. What is mounted by now is let go, and nothing is written
        if (moved()) { if (endedOk(r) || noAnswer(r)) await this._kernelUnmount(m, mp, () => true); return resolve(false); }
        // B-98a7 (主开发 r9359 / r9420): the program's own error output is taken with the -o word and its key CUT OUT (the one helper of
        // both sites: src/mount-argv.js cutMountSecret), before any cut of length — sudo's refusal («Sorry, user … is not allowed to
        // execute '<the command>' …») quotes every argument; the starter's own words (codes, «no answer») carry none
        const cutKey = (t) => (t ? cutMountSecret(t, { word: opts, value: (/(?:^|,)secret=([^,]*)/.exec(opts) || [])[1] }) : t);
        const err = endedOk(r) ? null : { message: r && r.timedOut ? 'no answer in 30000 ms' : noAnswer(r) ? 'no answer from the starter' : failWords(r) }, stderr = cutKey(r && r.stderr);   // past its bound: the starter DID answer
        if ((err && !noAnswer(r)) || !this.isMounted(m)) {
          this._errors.set(id, this._sayW(id, 'cephfs_failed', { detail: String(stderr || err?.message || 'unknown').slice(0, 200 - 'CephFS mount failed: '.length) }));
          this._notify();
          return resolve(false);
        }
        m.desired = 'mounted';
        this._errors.delete(id);
        this._save();
        this._notify();
        resolve(true);
      });
    });
  }

  /** VFS cache root — per-mount subdirs. On K8s this rides the PVC (fast,
   *  persistent — dirty write-back survives pod-level restarts). Overridable
   *  for hosts whose data dir sits on slow network storage. */
  /** The rclone mount argv of a record (lane mount-argv-dir-cache): its EFFECTIVE row — a child (parentId, no type)
   *  mounts its parent's backend, but its own typeless row is the s3 DEFAULT row (/mnt/gdrive_39ai_shared carried the s3
   *  flag, its parent did not), read through rowFor (lane mount-liveness: ONE resolver) — through THE builder the device twin calls too. */
  _mountArgv(m, { remote, mp, cacheDir, rcSocket = null, bare = false }) {
    const conn = this._connOf(m), row = rowFor(this, m);
    return rcloneMountArgs({ row, remote, mountpoint: mp, cacheDir, s3: !!row.s3Backend?.(conn), bare, readOnly: m.mode === 'ro',
      cacheGB: this._getSetting('mounts.vfsCacheMaxSizeGB'), hasFlag: (f) => this._rcloneHasFlag(f), rcSocket, dataDir: this.dataDir,
      http1: this._getSetting('mounts.onedriveHttp1') !== false, record: conn });   // r10195: read at a daemon's START only (never a teardown for it)
  }

  /** Where this mount's rc socket lives (src/mount-argv.js rcSocketPath: a LOCAL per-user dir, never the data dir,
   *  never a network filesystem). → {path, dir, via} | {path: null, why}. */
  _rcSocketPick(m) {
    // 主开发 r7823 (c): kept for the daemon's life (its generation), never a statfs on the loop at each hung sweep
    const gen = (this._mountGen && this._mountGen.get(m.id)) || 0, kept = (this._rcPicks = this._rcPicks || new Map()).get(m.id);
    if (kept && kept.gen === gen) return kept.pick;
    const pick = rcSocketPath({ id: m.id, dataDir: this.dataDir, xdgRuntimeDir: process.env.XDG_RUNTIME_DIR || '',
      uid: typeof process.getuid === 'function' ? process.getuid() : null, network: (d) => MountManager._onNetworkFs(d) });
    this._rcPicks.set(m.id, { gen, pick });
    return pick;
  }

  /** The rc socket for a NEW daemon, or null (the mount still spawns, without rc): the dir created 0700 and verified
   *  (sock-path's ownership verdict), and a dead daemon's socket file removed — measured on v1.69.3: a socket left by
   *  a SIGKILLed daemon makes the next mount die "Failed to start remote control … address already in use". */
  _rcSocketReady(m) {
    if (!this._rcloneHasFlag('rc-addr')) return null;
    const pick = this._rcSocketPick(m);
    const v = pick.path ? ensureSocketDir(pick.dir) : { ok: false, why: pick.why };
    if (!v.ok) { console.warn(`[mounts] ${m.id}: no rc socket for this daemon — ${v.why}`); return null; }
    try { fs.unlinkSync(pick.path); } catch {}
    return pick.path;
  }

  /** Is `dir` (or its nearest existing ancestor) on a network / FUSE filesystem? statfs magic: NFS, SMB, CIFS, SMB2,
   *  FUSE (bindfs, rclone), Ceph. A unix socket there is refused. */
  static _onNetworkFs(dir) {
    const NET = new Set(CACHE_PLACE.NETWORK_FS_MAGIC);
    for (let d = dir; ; d = path.dirname(d)) {
      try { return NET.has(Number(fs.statfsSync(d).type) >>> 0); } catch {}
      if (d === path.dirname(d)) return false;
    }
  }

  /** B-edbe (主开发 r7243 / r7251): the evidence's bounds — the file keeps its last `keep` wedges; the stacks cut at `stacksBytes`, each
   *  stats answer at `answerBytes`; each question bounded at `askMs`. A wedge's account: its strike one's stacks, and at strike two the
   *  stacks + three stats answers (at most 352 KiB); the file keeps `keep` of them and never passes `capBytes` (a strike one that heals
   *  writes no wedge's end). */
  // THE LAW OF THE STATS (主开发 r7251, measured by the coordinator on real data at v1.69.3: every stats ask through its
  // control socket leaves ONE more goroutine behind — the stats average loop it starts and never ends; v1.76.1 starts it with the first
  // transfer only (its stats_groups.go), and the law STAYS: a daemon of the older program lives on until its storage is connected again):
  // the stats are asked `statsPerDaemon` (1) time a daemon, at strike two of a wedge, right before its teardown ends it — never at
  // strike one, never on a timer, never by a row's status. The other caller at the release (_mountInner: a STALE daemon's vfs/queue)
  // asks once, right before that daemon is killed. test-mount-park-tries pins every caller of the socket.
  static EVIDENCE = Object.freeze({ keep: 3, rootKeep: 2, answerBytes: 32 * 1024, stacksBytes: 128 * 1024, askMs: 3000, statsPerDaemon: 1, capBytes: 1536 * 1024 });
  _evidenceFile(id) { return path.join(this._logDir, `${id}.evidence`); }
  /** 主开发 r19047: WHAT THE PROGRAM KEEPS OF THE FOLDERS AND NO CHANGE WOULD CORRECT IS DROPPED, by its own word over its control socket (`vfs/forget`; read in the pin's vfs/rc.go and vfs/dir.go):
   *  the next look at a folder asks the vendor. Nothing is taken down, no upload is touched, nobody at work there is in the way. Asked at a good word of the vendor (`heard`), one at a time:
   *   · every listing, where they are not trusted (`stale`), until the program's next start, or where the storage itself lies on another drive (`deep`: each entry has another one's number, or there
   *     is none): once an hour, the time they were kept before
   *   · a folder at the top that lies on another drive, and all below it: at each good word of the half-hour check. A round that is asked more often (a root that lists slowly) says nothing more often
   *  A FOLDER IN WHICH, OR BELOW WHICH, A FILE IS BEING WRITTEN OR UPLOADED KEEPS ITS LISTING, and the answer does not say so: for the folders above each that waits (`vfs/queue`) the same word with
   *  the name of a file marks that folder old and leaves the file alone; and while something waited the next half hour says all of it again */
  async _forgets(m, listing, deep) {
    const id = m.id, on = (this._forgetting ??= new Set()), next = (this._forgetNext ??= new Map()), now = this._nowMs(), again = next.get(id) || {}; if (on.has(id) || !this.isMounted(m) || !this._rcSocketPick(m).path) return; on.add(id);
    try {
      const { all, dirs } = farFolders(listing, (m.parentId ? this._connOf(m) : m).driveId), all1 = (deep && all) || dirs.length > 200, whole = (!!m.stale || all1) && now >= (again.whole || 0), kind = whole ? 'whole' : 'dirs';
      if (!whole && (all1 || !dirs.length || now < (again.dirs || 0))) return;
      const until = (ms) => next.set(id, { ...again, [kind]: now + ms });
      // the names in portions: one argument of a program has a bound
      const forget = async (key, list) => {
        let r = null; for (let i = 0; i < list.length && (!r || r.ok);) { const what = {}; for (let n = 0, size = 0; i < list.length && size < 30000; n++, i++) { what[`${key}${n || ''}`] = list[i]; size += Buffer.byteLength(list[i]) * 2 + 16; } r = await this._rcAsk(m, 'vfs/forget', ['--json', JSON.stringify(what)]); }
        return r; };
      const said = whole ? await this._rcAsk(m, 'vfs/forget') : await forget('dir', dirs), no = (this._forgetNo ??= new Set());
      if (!said.ok) { until(MountManager.FORGET_MS / 2); if (!no.has(id)) { no.add(id); console.warn(`[mounts] mount ${id}: its program could not be asked to drop its listings (${said.error}) — asked again in half an hour`); } return; }
      no.delete(id); let waits = null; try { waits = JSON.parse((await this._rcAsk(m, 'vfs/queue')).out).queue.map((f) => String(f.name)); } catch { }
      const above = new Set(waits ? [] : ['']); for (const f of waits || []) for (let p = f; p;) { p = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : ''; above.add(p); }
      const old = [...above].filter((p) => whole || dirs.some((d) => p === d || p.startsWith(`${d}/`))).slice(0, 2000), marked = old.length ? await forget('file', old.map((p) => `${p && `${p}/`}-`)) : { ok: true };
      until(whole && waits && !waits.length && marked.ok ? MountManager.FORGET_MS : MountManager.FORGET_MS / 2);
    } finally { on.delete(id); }
  }
  static FORGET_MS = 55 * 60e3;   // (every second check of the half hour's)
  /** 主开发 r10014 (A), the update's ONE ask: a daemon an older release left at DEBUG (its mark read back from the record) is asked back to
   *  the hub's level (src/mount-argv.js LOG_LEVEL) — rc options/set through its own socket, a child bounded at askMs, said in the journal;
   *  never asked again whatever the reply. → its promise (true on the daemon's answer) */
  _levelBack(m) {
    const level = require('./mount-argv.js').LOG_LEVEL;
    return this._rcAsk(m, 'options/set', ['--json', JSON.stringify({ main: { LogLevel: level } })])
      .then((r) => { console.warn(`[mounts] ${m.id}: an older release left its daemon at DEBUG — asked back to ${level} once: ${r.ok ? `answered in ${r.ms} ms` : `not answered (${r.error})`}`); return r.ok; })
      .catch(() => false);
  }
  /** B-edbe: ONE rc question to the mount's own daemon over its own control socket — a child bounded at `timeoutMs`, never on the
   *  loop. → {ok, out, ms} | {ok: false, error, ms}: a socket that does not answer is said by its words, never «nothing». */
  async _rcAsk(m, cmd, args = [], timeoutMs = MountManager.EVIDENCE.askMs) {
    const t0 = Date.now(), pick = this._rcSocketPick(m);
    if (!pick.path) return { ok: false, error: `no control socket: ${pick.why}`, ms: 0 };
    try { if (!(await fs.promises.stat(pick.path)).isSocket()) return { ok: false, error: `${pick.path} is not a socket`, ms: Date.now() - t0 }; }
    catch { return { ok: false, error: `no control socket at ${pick.path}`, ms: Date.now() - t0 }; }
    const r = await runProg(this, ['rc', '--unix-socket', pick.path, cmd, ...args], { timeoutMs, capture: true, maxBuffer: 1024 * 1024, envAdd: { PATH: process.env.PATH || '' } });
    const ms = Date.now() - t0;
    if (!endedOk(r)) return { ok: false, error: r && r.timedOut ? `no answer in ${timeoutMs} ms` : noAnswer(r) ? 'no answer from the starter' : String((r && r.stderr) || failWords(r)).trim().split('\n').pop(), ms };
    return { ok: true, out: String(r.stdout || ''), ms };
  }
  /** 主开发 r9278 (3) «paced»: the rate the daemon was GIVEN (its --tpslimit, never typed here) — read through its control socket,
   *  rc options/get of the main block (rclone's rc at v1.76.1: «Returns an object where keys are option block names and values are
   *  an object with the current option values in», the block's options by their Go names: TPSLimit) — by the documentation, asked
   *  ONCE a daemon (its generation), at its first paced sweep; a failed read is asked again at the next one. → a positive number, or
   *  null (the words then say no rate) */
  async _pacedRate(m) {
    const gen = this._mountGen?.get(m.id) ?? 0, kept = (this._rates = this._rates || new Map()).get(m.id);
    if (kept && kept.gen === gen) return kept.rate;
    const r = await this._rcAsk(m, 'options/get', ['blocks=main']);
    let rate = null; try { rate = r.ok ? Number(JSON.parse(r.out).main.TPSLimit) : null; } catch { rate = null; }
    if (!(Number.isFinite(rate) && rate > 0)) return null;
    this._rates.set(m.id, { gen, rate });
    return rate;
  }
  /** B-edbe (主开发 r7268, measured by the coordinator on real data: the control socket ANSWERED through the owner's hang):
   *  STRIKE ONE takes the runtime's stacks — the one moment sure to precede the teardown, and they cost the daemon nothing — and asks
   *  NOTHING more (主开发 r10014 (A): its DEBUG ask made the root check hang). A socket that does not answer is said (evidence too).
   *  `read`: the stacks this sweep already read when its listing hung (B-edbe «limited»: one read a sweep). */
  async _wedgeStrikeOne(m, v, read) {
    const E = MountManager.EVIDENCE, why = `strike 1/${v.strikes.N}: the listing hung while the provider answered`, stacks = read || await this._rcStacks(m);
    await this._evidenceWrite(m, `=== ${new Date().toISOString()} ${why} — its goroutine stacks through its control socket (/debug/pprof/goroutine?debug=1: ${stacks.ok ? 'answered' : 'no answer'} in ${stacks.ms} ms${stacks.cut ? `; cut at ${E.stacksBytes} bytes` : ''})\n${stacks.ok ? stacks.out.replace(/\n?$/, '') : `NOT answered (${stacks.error})`}\n`);
    return true;   // r10014 (A): no level asked
  }
  /** B-edbe (主开发 r7251 (2)): THE RUNTIME's OWN STACKS — the profile path the control socket serves (rclone's rc documentation at
   *  v1.76.1: «If you use the `--rc` flag this will also enable the use of the go profiling tools on the same port.»; «See all active
   *  go routines using» …/debug/pprof/goroutine?debug=1), read by ONE request over the socket — it costs the daemon nothing (no
   *  stats loop), async, bounded by askMs and stacksBytes, never on the loop. → {ok, out, cut, ms} | {ok: false, error, ms} */
  _rcStacks(m) {
    const E = MountManager.EVIDENCE, t0 = Date.now(), pick = this._rcSocketPick(m);
    if (!pick.path) return Promise.resolve({ ok: false, error: `no control socket: ${pick.why}`, ms: 0 });
    return new Promise((resolve) => {
      let done = false, n = 0, req = null, timer = null; const chunks = [];
      const end = (r) => { if (done) return; done = true; clearTimeout(timer); try { req && req.destroy(); } catch { } resolve({ ...r, ms: Date.now() - t0 }); };
      timer = setTimeout(() => end({ ok: false, error: `no answer in ${E.askMs} ms` }), E.askMs);
      req = require('http').get({ socketPath: pick.path, path: '/debug/pprof/goroutine?debug=1', headers: { Host: 'localhost' } }, (res) => {
        if (res.statusCode !== 200) { res.resume(); return end({ ok: false, error: `HTTP ${res.statusCode}` }); }
        res.on('data', (d) => { if (n < E.stacksBytes) chunks.push(d.subarray(0, E.stacksBytes - n)); n += d.length; if (n > 4 * E.stacksBytes) end({ ok: true, out: Buffer.concat(chunks).toString(), cut: true }); });
        res.on('end', () => end({ ok: true, out: Buffer.concat(chunks).toString(), cut: n > E.stacksBytes }));
        res.on('error', (e) => end({ ok: false, error: String((e && e.message) || e) }));
      });
      req.on('error', (e) => end({ ok: false, error: String((e && (e.code || e.message)) || e) }));
    });
  }
  /** B-edbe (r7243 (b) / r7251 / r7276): THE DAEMON's OWN ACCOUNT before the teardown — FIRST its full goroutine stacks (they cost it
   *  nothing), then core/stats, vfs/queue, core/memstats (each named by rclone's rc documentation at v1.76.1), each a child of askMs —
   *  the stats ONCE a daemon (the law above: a second account of the same daemon asks only its stacks).
   *  NEVER vfs/stats (主开发 r7276, measured by the coordinator on real data): at v1.69.3 and v1.76.1 it walks the folder tree (vfs.root.walk),
   *  taking each cached folder's lock and holding it on the way down, so under a provider's throttle it waits on the folder whose read
   *  waits in the pacer — holding the root's lock, which hangs every attribute read of the mount. The three kept wait on no folder's
   *  lock: vfs/queue takes the write-back's own mutex, core/stats the accounting's, core/memstats none. `read`: the stacks this
   *  sweep already read when its listing hung (one read a sweep). → the file's path */
  async _wedgeEvidence(m, v, read) {
    const E = MountManager.EVIDENCE, asks = ['core/stats', 'vfs/queue', 'core/memstats'];
    const key = `${m.id}:${this._mountGen?.get(m.id) ?? 0}`, asked = (this._statsAsked = this._statsAsked || new Map());   // the daemon: its record and its generation
    const stats = (asked.get(key) || 0) < E.statsPerDaemon;
    const stacks = read || await this._rcStacks(m);
    let text = `=== ${new Date().toISOString()} strike ${v.strikes.n}/${v.strikes.N}, before the teardown — the daemon's own account of itself through its control socket\n`;
    text += `--- its goroutine stacks (/debug/pprof/goroutine?debug=1: ${stacks.ok ? 'answered' : 'no answer'} in ${stacks.ms} ms${stacks.cut ? `; cut at ${E.stacksBytes} bytes` : ''})\n${stacks.ok ? stacks.out.replace(/\n?$/, '') : `NOT answered (${stacks.error})`}\n`;
    if (!stats) { text += `--- its stats: not asked again of this daemon (once a daemon: each ask leaves a goroutine in it)\n--- end of this wedge's account\n`; return this._evidenceWrite(m, text, { wedge: true }); }
    asked.set(key, (asked.get(key) || 0) + 1);
    const answers = await Promise.all(asks.map((c) => this._rcAsk(m, c)));
    asks.forEach((c, i) => {
      const a = answers[i], body = a.ok ? a.out : `NOT answered (${a.error})`, cut = Buffer.byteLength(body) > E.answerBytes;
      text += `--- ${c} (${a.ok ? 'answered' : 'no answer'} in ${a.ms} ms${cut ? `; cut at ${E.answerBytes} bytes` : ''})\n${cut ? Buffer.from(body).subarray(0, E.answerBytes).toString() : body.replace(/\n?$/, '')}\n`;
    });
    text += "--- end of this wedge's account\n";
    return this._evidenceWrite(m, text, { wedge: true });
  }
  /** 主开发 r9714 (9) / r9718 M4: a HUNG ROOT CHECK's stacks, kept — the profile the sweep already read (its one ask), at the first sweep of a
   *  run of door-answered hung root checks and before the teardown that ends one; a section of the mount's evidence file (0600, the hub's
   *  log folder, function names only, never sent anywhere). BESIDE the road: never awaited by the sweep, ONE write at a time a file (a
   *  section met while its file's write is pending waits as the next — the newest kept, the others counted), at most EVIDENCE.rootKeep a file —
   *  their own keep, so a routine episode never pushes a wedge's account out. A late or failed write changes no verdict. → its promise */
  _rootEvidence(m, v, w) {
    const busy = (this._rootWriting = this._rootWriting || new Map()), next = (this._rootNext = this._rootNext || new Map()), missed = (this._rootMissed = this._rootMissed || new Map());
    if (busy.has(m.id)) {   // pending: this section waits as the NEXT one (the newest replaces an older waiting one, counted)
      if (next.has(m.id)) missed.set(m.id, (missed.get(m.id) || 0) + 1);
      next.set(m.id, { v, w }); return busy.get(m.id);
    }
    const E = MountManager.EVIDENCE, st = w.stacks, gone = missed.get(m.id) || 0; missed.delete(m.id);
    const head = `=== ${new Date().toISOString()} the root check hung${w.attr && w.attr.held ? ' (the same check, still hung)' : ''} while the daemon's control socket answered — ${v.teardown ? 'before the teardown' : "the run's first"} (${v.verdict}: ${v.reason})${gone ? ` — ${gone} section(s) not written while this file's last write was pending` : ''}`;
    const p = this._evidenceWrite(m, `${head}\n--- its goroutine stacks (/debug/pprof/goroutine?debug=1: answered in ${st.ms} ms${st.cut ? `; cut at ${E.stacksBytes} bytes` : ''})\n${String(st.out).replace(/\n?$/, '')}\n`, { rootKeep: E.rootKeep })
      .catch(() => null).finally(() => {
        if (busy.get(m.id) === p) busy.delete(m.id);
        const n = next.get(m.id); if (n) { next.delete(m.id); this._rootEvidence(m, n.v, n.w); }   // the waiting one, now
      });
    busy.set(m.id, p);
    return p;
  }
  /** B-edbe: the evidence file, ONE per mount beside its log, mode 0600, never sent anywhere: a wedge's account opens a section
   *  («=== … strike n/N, before the teardown»); only the last `keep` wedges are kept (a strike one's line belongs to the wedge it
   *  precedes). Off the loop: fs.promises, a temp then a rename. → the path */
  async _evidenceWrite(m, text, { wedge = false, rootKeep = 0, queued = false } = {}) {
    if (!queued) {   // r9718 (its read 2): ONE writer a file at a time — each write of this mount's file waits for the one before it
      // …and it holds nobody up (主开发 r18809): the drive asked first, five seconds waited for the write (its file lands by itself), one before it that stands given up after five minutes
      const q = (this._evidenceQ = this._evidenceQ || new Map()), was = q.get(m.id), prior = was ? Promise.race([was, new Promise((r) => { setTimeout(r, GIVE_UP_MS).unref?.(); })]) : Promise.resolve();
      const run = prior.catch(() => null).then(async () => ((await dataAnswers(this)) ? this._evidenceWrite(m, text, { wedge, rootKeep, queued: true }) : null));
      q.set(m.id, run); run.catch(() => null).finally(() => { if (q.get(m.id) === run) q.delete(m.id); });
      return waited(run, null);
    }
    if (!this._state.mounts.some((x) => x.id === m.id)) return null;   // removed meanwhile: its evidence left with it
    const f = this._evidenceFile(m.id), E = MountManager.EVIDENCE;
    let old = ''; try { old = await fs.promises.readFile(f, 'utf8'); } catch (e) { if (!(e && e.code === 'ENOENT')) { await fs.promises.appendFile(f, text, { mode: 0o600 }); return f; } }   // not read is not «empty»: this one goes behind what stands there
    let next = old + text;
    if (rootKeep) {   // r9718: a hung root check's sections keep only the newest `rootKeep` — their own keep, never a wedge's account
      const parts = next.split(/(?=^=== )/m), isRoot = (x) => /^=== \S+ the root check hung/.test(x);
      let roots = parts.filter(isRoot).length;
      next = parts.filter((x) => { if (!isRoot(x)) return true; if (roots > rootKeep) { roots--; return false; } return true; }).join('');
    }
    if (wedge) {
      const ends = [...next.matchAll(/^--- end of this wedge's account$/gm)].map((x) => x.index + x[0].length + 1);   // each wedge's end
      if (ends.length > E.keep) next = next.slice(ends[ends.length - E.keep - 1]);
    }
    // and never past capBytes: the oldest sections go first, cut at a section's start
    // r9782 (e): BY KIND before age — the oldest sections that are no wedge's account (a hung root's, a strike one's) go first; a wedge's
    // account (it cannot be asked of that daemon again) goes only when nothing else is left to cut; each cut at a section's start
    if (Buffer.byteLength(next) > E.capBytes) {
      const parts = next.split(/(?=^=== )/m), isWedge = (x) => x.includes("--- end of this wedge's account");
      // its read: a strike one's stacks are part of the wedge's account that follows it — r9865 (e): over every section the product writes
      // between them: a hung root's, the strike one's own log-level section (DEBUG asked) and the DEBUG log's bound (NOTICE asked)
      const isRoot = (x) => /^=== \S+ the root check hung/.test(x), owned = parts.map(() => false);
      const between = (x) => isRoot(x) || /^=== \S+ (?:strike 1\/\d+: [^\n]* — the daemon asked to log at DEBUG |its log at DEBUG grew past )/.test(x);
      for (let i = 0; i < parts.length; i++) if (/^=== \S+ strike 1\//.test(parts[i])) { let j = i + 1; while (j < parts.length && between(parts[j])) j++; owned[i] = j < parts.length && isWedge(parts[j]); }
      let size = Buffer.byteLength(next);
      for (let i = 0; i < parts.length && size > E.capBytes; i++) if (!isWedge(parts[i]) && !owned[i]) { size -= Buffer.byteLength(parts[i]); parts[i] = ''; }
      for (let i = 0; i < parts.length && size > E.capBytes; i++) if (parts[i]) { size -= Buffer.byteLength(parts[i]); parts[i] = ''; }
      next = parts.join('');
    }
    await fs.promises.mkdir(this._logDir, { recursive: true });
    const tmp = `${f}.${process.pid}.${(this._evidenceSeq = (this._evidenceSeq || 0) + 1)}.tmp`;   // unique a write (r7301 S6): two writes at once never share a temp
    const fh = await fs.promises.open(tmp, 'w', 0o600);
    try { await fh.writeFile(next); await fh.sync(); } finally { await fh.close(); }   // synced before its name (the census's synced-in-place)
    await fs.promises.chmod(tmp, 0o600);
    await fs.promises.rename(tmp, f);
    return f;
  }
  /** The owner's rclone daemon, asked for its own stats over its rc socket (a SEAM: nothing in the sweep calls it
   *  yet). `core/stats` (transfers, errors, retries) + `vfs/queue` (the dirty items still to upload), each ONE
   *  `rclone rc` child bounded at `timeoutMs` — never on the loop. → {stats, queue} | {error}. */
  async _rcStats(m, timeoutMs = 2000) {
    const pick = this._rcSocketPick(m);
    if (!pick.path) return { error: pick.why };
    try { if (!(await fs.promises.stat(pick.path)).isSocket()) return { error: `${pick.path} is not a socket` }; }
    catch { return { error: `no rc socket at ${pick.path}` }; }
    // B-323e's part 3 remainder: asked of the starter. The rc client over a unix socket needs none of the provider's sign-in values
    // (line 1004's follow, r4444 (f)): the starter's service env and PATH, never the record's whole rclone env
    const ask = (cmd) => runProg(this, ['rc', '--unix-socket', pick.path, cmd], { timeoutMs, capture: true, maxBuffer: 1024 * 1024, envAdd: { PATH: process.env.PATH || '' } }).then((r) => {
      if (!endedOk(r)) return { error: `${cmd}: ${r && r.timedOut ? `no answer in ${timeoutMs} ms` : noAnswer(r) ? 'no answer from the starter' : String((r && r.stderr) || failWords(r)).trim().split('\n').pop()}` };
      try { return { v: JSON.parse(String(r.stdout || '')) }; } catch { return { error: `${cmd}: not JSON` }; }
    });
    const [stats, queue] = await Promise.all([ask('core/stats'), ask('vfs/queue')]);
    if (stats.error) return { error: stats.error };
    return { stats: stats.v, queue: queue.error ? { error: queue.error } : queue.v };
  }

  /** WHERE A START'S LOG GOES (主开发 r19000): the program writes each line straight into the file it was handed, and such a write stands for as long as the drive under it gives no answer.
   *  Where the data folder lies on a network drive and this start's cache on the machine's own disk, the log lies beside that cache; else in the data folder, as ever. Asked right behind the
   *  cache's own placing; what a folder lies on is asked once in a hub's life (`_cacheFs`), and the data folder's drive has answered right before (`_dataAnswers`). An older log stays where it lies */
  _logPlace(cacheDir) {
    return !isUnder(cacheDir, this.dataDir) && this._cacheFs(this.dataDir) === 'network' && this._cacheFs(cacheDir) === 'local' ? path.join(path.dirname(cacheDir), logMark(this)) : this._logDir;
  }
  /** …made there for its owner alone, and tried beside the loop: the caches' folder may be one that others of this machine use too. Not this user's, not to be written, no answer ⇒ the data folder's, as ever */
  async _logPlaceTried(cacheDir) {
    const at = this._logPlace(cacheDir); if (at === this._logDir) return at;
    const tried = (async () => { await fs.promises.mkdir(at, { recursive: true, mode: 0o700 }); const st = await fs.promises.lstat(at); await fs.promises.access(at, fs.constants.W_OK); return st.isDirectory() && (!process.getuid || st.uid === process.getuid()); })().catch(() => false);
    return (await waited(tried, false)) ? at : this._logDir;
  }
  /** B-323e (主开发 r1299, law 4): THE LOG PATH IS THE HUB'S OWN — the record's own file under the mount logs folder, judged here before
   *  any child is asked to open it (an id that would leave the folder is refused, never opened) */
  _mountLogFile(id, folder = this._logDir) {
    const dir = path.resolve(folder), f = path.resolve(dir, `${id}.log`);
    if (String(id).includes('\0') || path.dirname(f) !== dir || path.basename(f) !== `${id}.log`) throw Object.assign(new Error('a mount log path outside its folder'), { code: 'log_path' });
    return f;
  }

  /** The last `n` lines of a mount's log — a bounded read (its last 64 KB), beside the loop, given up after DISK_WAIT_MS ([]). `current` = the
   *  newest daemon's lines only (after the last spawn marker); else the previous daemon's last words too, markers included. */
  async tailMountLog(id, n = 20, { current = false } = {}) {
    let text = await waited(oneOut(this, `tail ${id}`, async () => {
      const h = await fs.promises.open(path.join(logHome(this, this._state?.mounts?.find((m) => m.id === id)), `${id}.log`), 'r');
      try {
        const size = (await h.stat()).size, len = Math.min(size, 65536), b = Buffer.alloc(len);
        return b.subarray(0, await readExact(h, b, 0, len, size - len)).toString('utf8');
      } finally { await h.close(); }
    }, logHome(this, this._state?.mounts?.find((m) => m.id === id))).catch(() => ''), '');
    if (current) { const at = text.lastIndexOf(MountManager.LOG_MARK); if (at >= 0) text = text.slice(at).split('\n').slice(1).join('\n'); }
    return text.split('\n').filter((l) => l.trim()).slice(-n);
  }

  static LOG_MARK = '=== vibespace: rclone mount spawned';

  _vfsCacheRoot() {
    return process.env.VIBESPACE_VFS_CACHE_DIR || path.join(this.dataDir, 'vfs-cache');
  }

  // ── WHERE THE VFS CACHE LIVES (lane vfs-cache-local, B-4997) ── the PURE rule is src/vfs-cache-place.js; this only
  // gathers: statfs of each dir, the vfsMeta walk in a child, the outgoing daemon's rc vfs/queue. A cache MOVES only at a
  // remount whose outgoing daemon left nothing dirty — never a copy; the old dir is removed by a child after the mount.
  static CACHE_WITNESS_MS = 10 * 60e3;   // the vfsMeta walk's ceiling (164 788 files over NFS); past it ⇒ dirty (fail closed)
  static CACHE_RM_MS = 30 * 60e3;        // the old dir's removal child; killed ⇒ retried after the next mount
  static CACHE_WALK_RETRY_MS = 6 * 3600e3;   // a timed-out vfsMeta walk is retried after this, not at every reconnect

  /** The dir the record's cache uses now: its remembered m.cacheDir, else the legacy `<root>/<id>`. */
  _cacheDirOf(m) { return m.cacheDir || path.join(this._vfsCacheRoot(), m.id); }

  /** The class of the filesystem under `dir` (or its nearest existing ancestor): 'network' | 'ephemeral' | 'local' —
   *  statfs once per dir per process (list() runs at every broadcast). */
  _cacheFs(dir) {
    const memo = (this._cacheFsMemo = this._cacheFsMemo || new Map());
    if (!memo.has(dir)) memo.set(dir, CACHE_PLACE.fsClassOf(MountManager._statfsType(dir)));
    return memo.get(dir);
  }
  static _statfsType(dir) {
    for (let d = dir; ; d = path.dirname(d)) {
      try { return Number(fs.statfsSync(d).type) >>> 0; } catch {}
      if (d === path.dirname(d)) return null;
    }
  }

  /** The candidate per-mount dir: the owner's override (env, then mounts.vfsCacheRoot) — else the local home root
   *  ~/.cache/vibespace/vfs-cache (0700). `tried` = what _cacheRootTried said of that root: one that is not a writable dir
   *  carries writable:false + its code (an override is then REFUSED, verify r1 #1). */
  _cacheRoot() {
    const ov = process.env.VIBESPACE_VFS_CACHE_DIR || String(this._getSetting('mounts.vfsCacheRoot') || '').trim();
    return { root: ov || path.join(os.homedir(), '.cache', 'vibespace', 'vfs-cache'), override: !!ov };
  }
  /** That root made and tried, beside the loop (only at a remount, never from list()); no answer = not writable, said so */
  _cacheRootTried() {
    const { root } = this._cacheRoot();
    return waited((async () => {
      await fs.promises.mkdir(root, { recursive: true, mode: 0o700 });
      if (!(await fs.promises.stat(root)).isDirectory()) throw Object.assign(new Error('not a directory'), { code: 'ENOTDIR' });
      await fs.promises.access(root, fs.constants.W_OK);
      return { writable: true, why: null };
    })().catch((e) => ({ writable: false, why: e.code || 'not writable' })), { writable: false, why: 'no answer' });
  }
  _cacheCandidates(m, tried) {
    const { root, override } = this._cacheRoot(), { writable, why } = tried || { writable: true, why: null };
    return [{ dir: path.join(root, m.id), fs: this._cacheFs(root), writable, override, root, why }];
  }

  _cacheInputs(m, tried = null) {
    const recordDir = this._cacheDirOf(m);
    return { recordDir, recordFs: this._cacheFs(recordDir), dataDirNetwork: this._cacheFs(this.dataDir) === 'network',
      dataDirDefault: path.join(this.dataDir, 'vfs-cache', m.id), candidates: this._cacheCandidates(m, tried) };
  }

  /** The crash-surviving witness: the vfsMeta walk in a child, bounded → its summary | {timedOut} | null. */
  _readCacheMeta(dir, timeoutMs = MountManager.CACHE_WITNESS_MS, here = null) {
    return new Promise((resolve) => {
      // B-323e's part 3 remainder: asked of the starter; NO ANSWER reads as a walk past its bound (unread, fail closed, retried at its bound)
      viaStarter(process.execPath, ['-e', CACHE_META_CHILD, require.resolve('./vfs-cache-place.js'), dir, ...(here ? [here] : [])], { timeoutMs, capture: true, maxBuffer: 64 * 1024 }).then((r) => {
        if (!endedOk(r)) return resolve(noAnswer(r) || (r && r.overflow) ? { timedOut: true } : null);   // output past its buffer: as the release read it (the retry memo armed)
        try { resolve(JSON.parse(String(r.stdout || ''))); } catch { resolve(null); }
      });
    });
  }

  /** At a remount: the PURE rule over the gathered witnesses → the dir the new daemon gets. ONE journal line per decision. */
  async _placeCache(m, rcQueue = null, was = null) {   // was: with no note yet, the name the start before gave its folder (r15278 (4))
    const inp = this._cacheInputs(m, await this._cacheRootTried()), fresh = !m.cacheDir;
    let p = CACHE_PLACE.cachePlacement({ ...inp, exists: true });
    const own = CARRY.lastOf(m.cacheNote).name || was;   // r15248: «still uploading» counts the last start's folder alone
    if (p.needWitness) {
      // the walk is never started while the mount is down (the rel242 liveness verdict), and a walk that ran out its
      // ceiling is not repeated for CACHE_WALK_RETRY_MS — re-armed at EVERY timeout, cleared by a walk that finished
      // (verify r1 #2); both stay put, unread (fail closed)
      const memo = (this._cacheWalkFailed = this._cacheWalkFailed || new Map());
      const lv = this._liveness?.get(m.id)?.verdict;
      let meta;
      if (lv === 'unreachable' || lv === 'wedged' || lv === 'dead') meta = { exists: null, error: 'mount-' + lv };
      else if (Date.now() - (memo.get(m.id) || 0) < MountManager.CACHE_WALK_RETRY_MS) meta = { timedOut: true };
      else {
        meta = await this._readCacheMeta(inp.recordDir, undefined, own);
        if (meta && meta.timedOut) memo.set(m.id, Date.now()); else if (meta) memo.delete(m.id);
      }
      p = { ...CACHE_PLACE.cachePlacement({ ...inp, exists: meta && meta.exists === false ? false : true, witness: CACHE_PLACE.dirtyWitness(meta, rcQueue) }), own };
    }
    const prev = this._cachePlace?.get(m.id);
    (this._cachePlace = this._cachePlace || new Map()).set(m.id, p);
    if (p.move) {
      await this._makeCacheDir(p.dir, 0o700);
      m.cacheDir = p.dir;
      if (p.from) m.cacheOld = p.from;
      this._save();
      console.log(`[mounts] vfs cache ${m.id}: ${p.from ? `moved (clean: nothing left to upload) ${p.from} → ${p.dir} — the old dir is removed by a child once mounted` : `new cache on ${p.dir}`}`);
      return p.dir;
    }
    if (!m.cacheDir) { m.cacheDir = p.dir; this._save(); }   // the record remembers its dir (a later env change never orphans it)
    const SAY = { 'no-local': 'no writable persistent local disk to move it to', 'ephemeral-home': 'the home folder is not a persistent disk',
      dirty: `${p.items} items still uploading — moves at the next reconnect once clean`, left: `${p.items} files that were not uploaded lie in a folder of an earlier start — not moved`, unread: `its state could not be read (${p.code}) — not moved` };
    if (p.reason === 'override-refused') {
      const said = (this._cacheOverrideSaid = this._cacheOverrideSaid || new Set());   // once per boot per override
      if (!said.has(p.override)) { said.add(p.override); console.warn(`[mounts] vfs cache: the cache folder override ${p.override} is refused (${p.code}) — every cache stays where it is until it is fixed or cleared`); }
    } else if (SAY[p.reason] && (!prev || prev.reason !== p.reason || prev.items !== p.items || prev.code !== p.code)) {
      console.log(`[mounts] vfs cache ${m.id}: kept (${SAY[p.reason]}) ${p.dir}`);
    }
    if (fresh || (!p.pendingMove && p.reason !== 'override-refused')) await this._makeCacheDir(p.dir);   // fresh: remembered just now, so it is there for the next start's look too (主开发 r15372 (a))
    return p.dir;
  }
  _makeCacheDir(dir, mode) { return waited(fs.promises.mkdir(dir, { recursive: true, ...(mode ? { mode } : {}) }).catch(() => null), null); }

  // ── WHAT WAITS IS TAKEN UP AGAIN AFTER A CHANGED SIGN-IN (lane bl-storage, 主开发 r15236 / r15248 B) ── the rules and why:
  // src/vfs-cache-carry.js. The record keeps ONE note, `cacheNote`: {name, of, sure, bare} the folder of the last start that mounted (bare: _bareStart) · `next`
  // {name, of, before, up, bare} the start since, not looked at yet · `to` a carry begun (landed BEFORE the first rename, so an interrupted one is
  // known and finished before anything starts) · `left` [{folder, files}, …, {more, files}] what waits in every other folder, for the row (the CACHE_LEFT_LINES fullest, then how many more) · `salt`.
  static CACHE_ASK_MS = 20e3;       // names, a carry, a move aside: a few directory acts
  static CACHE_ANSWER_MAX = 4 * 1024 * 1024;   // a storage that made a folder at every connect holds thousands: some 90 bytes a folder
  static CACHE_LEFT_LINES = 3;
  static CACHE_LOOK_MS = 5 * 60e3;  // while something is said, it is read again (never sooner than twenty times what the last look took)
  static CACHE_PRESS_MS = 5e3;      // the count a person waits for at «Remove…»

  /** DOES THIS START LEAVE THE HEADER OUT OF ITS S3 SIGNATURE (src/mount-argv.js s3SignArgs «bare»; 主开发 r15229 (1) / r15248 / r15350)? One more
   *  setting is another folder, so a storage gets the switch at a start that leaves nothing behind by it: ONE VERDICT (src/vfs-cache-carry.js
   *  `handOn`), asked here before the signing question and again at the rename (_carryCache, which takes the switch back where the folder was in
   *  fact not renamed). Not read is never «empty»: this start then signs as the last one did, said once a record, and the next one asks again.
   *  Once given it stays given, read or not: the folder's name rests on it. A storage with no cache folder on record yet has none to read. */
  async _bareStart(m, { env, remote, was, now, older, fresh }) {
    if (!this._rcloneHasFlag(SIGN_BARE)) return false;
    const note = m.cacheNote;
    if (CARRY.bareOf(note) || (note && note.to)) return true;   // to: a carry begun is finished before anything starts, and its own answer decides
    const names = await this._cacheNames(this._cacheDirOf(m), { fresh });
    const v = CARRY.handOn({ last: lastFolder(note, note && CARRY.whoseOf(env, remote, note.salt), was, names), now, names, older });
    if (v === 'yes' || v === 'none') return true;
    const said = (this._bareSaid = this._bareSaid || new Set());
    if (!said.has(m.id)) { said.add(m.id); console.warn(`[mounts] vfs cache ${m.id}: ${KEPT_NAME[v]} — this start signs its requests as the last one did, so what waits there keeps its folder`); }
    return false;
  }

  /** one act of the cache's child (src/server/vfs-cache-child.js) → its answer, or null: no answer, never «empty» */
  async _cacheAct(act, dir, more = {}, timeoutMs = MountManager.CACHE_ASK_MS) {
    const r = await viaStarter(process.execPath, [CACHE_CHILD, act, dir], { input: JSON.stringify(more), timeoutMs, capture: true, maxBuffer: MountManager.CACHE_ANSWER_MAX });
    if (!endedOk(r)) return null;
    try { return JSON.parse(String(r.stdout || '')); } catch { return null; }
  }
  async _cacheNames(dir, { fresh = false } = {}) { const r = await this._cacheAct('names', dir, { fresh }); return r && Array.isArray(r.names) ? r.names : null; }

  /** BEFORE A START, no daemon of this record running: the last start's folder is given this start's name. The usual start (the same name, or
   *  another storage) asks nothing. ONLY THE NAMES are read before the rename: a rename keeps every byte and every record, whatever they say.
   *  Not read, not on disk, or a folder of that name there already ⇒ nothing is renamed and the start goes on; where the S3 switch is new at this
   *  start (_bareStart) → 'again': made once more without it, so that what waits is still found (主开发 r15350 (2)). → false ONLY when a carry
   *  began and did not finish: a start over one half would lose what the other holds. */
  async _carryCache(m, dir, { env, args, remote, was = null, older = null, fresh = false }) {
    const say = (words) => console.log(`[mounts] vfs cache ${m.id}: ${words}`);
    const bare = args.some((a) => String(a).startsWith(`--${SIGN_BARE}=`));   // what this start's argv holds, as the folder's name is read from it (主开发 r15372 (e))
    const first = bare && !CARRY.bareOf(m.cacheNote), goes = first ? 'this start signs its requests as the last one did' : 'the start goes on';   // first: no start that mounted had the switch
    await this._cacheAway?.get(m.id);   // clean folders on their way aside: this start may be about to open one of them
    if (m.cacheNote && m.cacheNote.to && !(await this._carryOn(m, dir, say))) return false;
    const { next = null, ...note } = m.cacheNote || {};
    note.salt = note.salt || CARRY.newSalt();
    const signed = (b) => { if (b) note.bare = true; else delete note.bare; };   // how the start behind note.name signed (_bareStart)
    const now = { name: CARRY.folderName(env, args), of: CARRY.whoseOf(env, remote, note.salt) };
    let stood = null;
    if (next && next.up) {   // the last start mounted and was not looked at: which folder did it make?
      stood = await this._cacheNames(dir);
      Object.assign(note, stood ? CARRY.madeBy({ name: next.name, before: next.before, names: stood }) : { name: next.name, sure: false }, { of: next.of });
      signed(next.bare);
    }
    const last = lastFolder(m.cacheNote ? note : null, now.of, was);
    if (!m.cacheNote && was) Object.assign(note, { name: was, of: now.of, sure: true });   // kept with the first note: a first start that never comes up (its sign-in had run out), then a renewed one, still knows it
    let kept = false;   // the last start's folder stands and keeps its name
    if (last.name && now.name && last.name !== now.name && (last.ok || first)) {
      if (!(next && next.up)) stood = await this._cacheNames(dir, { fresh });
      const v = CARRY.handOn({ last, now: now.name, names: stood, older: first ? older : null });
      if (v === 'yes') {
        m.cacheNote = { ...note, name: last.name, of: now.of, sure: true, to: now.name };
        this._save({ now: true, why: 'a storage\'s cache folder' });
        if (!(await this._landing())) say(`the storage list did not reach the disk — nothing is renamed, ${goes}`);
        else {
          if (!(await this._carryOn(m, dir, say, goes))) return false;
          stood = stood.map((n) => (n === last.name ? m.cacheNote.name : n));
        }
        const { to, ...on } = m.cacheNote; Object.assign(note, on);
        if (note.name === now.name) signed(bare); else kept = true;
      } else if (v !== 'none') { kept = true; say(`${KEPT_NAME[v]} — nothing is renamed, ${goes}`); }
    }
    if (kept && first) { m.cacheNote = note; this._save(); return 'again'; }
    m.cacheNote = { ...note, next: { ...now, before: stood, ...(bare ? { bare } : {}) } };
    this._save();
    return true;
  }
  /** the carry the note names (`name` → `to`), begun or half done: finished, or taken back whole → may a start go on? */
  async _carryOn(m, dir, say, goes = 'the start goes on') {
    const { to, ...note } = m.cacheNote, ask = () => this._cacheAct('carry', dir, { from: note.name, to });
    const r = (await ask()) || (await ask());   // no answer: asked once more — what is done is done
    if (!r || (!r.ok && r.half !== false)) { say(`the last start's folder is not carried whole (${r ? r.error : 'no answer'}) — nothing is started over it; tried again at the next connect`); return false; }
    m.cacheNote = r.ok ? { ...note, name: to } : note;
    this._save();
    say(r.ok ? `the last start's folder is carried to this start (${r.moved} of its 2 parts renamed now)` : `the last start's folder could not be renamed (${r.error}) — it stays as it was, ${goes}`);
    return true;
  }

  /** AFTER A MOUNT, and on a clock while something is said: which folder the program made (another than the one worked out ⇒ nothing is ever
   *  renamed or removed on that word), what waits in every other one (the row's sentence), and the ones where every record was read and
   *  nothing waits go. One look a record at a time; nothing here waits on the hub's loop. */
  _lookCache(m) {
    const looks = (this._cacheLooks = this._cacheLooks || new Map()), had = looks.get(m.id);
    if (!m.cacheNote) return Promise.resolve();
    if (had && had.run) return had.run;
    const it = { run: null, nextAt: 0 }, t0 = this._nowMs();
    looks.set(m.id, it);
    it.run = this._lookCacheNow(m).catch((e) => { console.warn(`[mounts] vfs cache ${m.id}: its folders were not looked at (${e.message})`); })
      .then(() => { it.run = null; const t = this._nowMs(); it.nextAt = t + Math.max(MountManager.CACHE_LOOK_MS, 20 * (t - t0)); });
    return it.run;
  }
  async _lookCacheNow(m) {
    if (!(await dataAnswers(this))) return;   // its sign-in names the folders: looked at on the clock
    const note = m.cacheNote; if (!note) return;
    const up = note.next && note.next.up ? note.next : null, gen = this._mountGen?.get(m.id), dir = this._cacheDirOf(m);
    let root = ''; try { const { remote } = this._rcloneFor(m); root = remote.slice(remote.indexOf(':') + 1); } catch { }   // a locked record: its own folder is not looked into
    const r = await this._cacheAct('look', dir, { root, ...(up ? { name: up.name, before: up.before } : { name: note.name, sure: !!note.sure }) }, MountManager.CACHE_WITNESS_MS);
    if (m.cacheNote !== note || !this._state.mounts.includes(m)) return;   // another start since (its own look), or removed
    if (!r || !Array.isArray(r.names)) {   // not read: the row's sentence stays as it was; asked again on the clock, said once a record
      const unread = (this._cacheUnread = this._cacheUnread || new Set());
      if (!unread.has(m.id)) { unread.add(m.id); console.warn(`[mounts] vfs cache ${m.id}: its folders were not read (${(r && r.error) || 'no answer'}) — nothing is removed there and what its row says stays; asked again`); }
      return;
    }
    const { next, left: said = [], bare, ...kept } = note, lost = !r.name && r.names.length > 0;   // lost: several stand and the program's own cannot be told — the last sentence stays, nothing is cleared
    const waits = r.folders.filter((f) => f.waits).sort((a, b) => b.waits - a.waits), rest = waits.slice(MountManager.CACHE_LEFT_LINES);
    const left = lost ? said : waits.slice(0, MountManager.CACHE_LEFT_LINES).map((f) => ({ folder: path.join(dir, 'vfs', f.name, ...f.at), files: f.waits }));
    if (!lost && rest.length) left.push({ more: rest.length, files: rest.reduce((n, f) => n + f.waits, 0) });
    const p = this._cachePlace?.get(m.id);   // one folder is never «still uploading» and «not uploaded» at once: this start did not take up what the placement counted
    if (p && p.reason === 'dirty' && waits.some((f) => (!p.own || f.name === p.own) && (!f.own || f.waits >= p.items))) p.reason = 'left';
    m.cacheNote = { ...kept, name: r.name, sure: r.sure, of: up ? up.of : note.of, ...((up ? up.bare : bare) ? { bare: true } : {}), ...(up || !next ? {} : { next }), ...(left.length ? { left } : {}) };
    this._save();
    if (JSON.stringify(said) !== JSON.stringify(left)) this._notify();
    if (up && !r.sure && r.names.length) console.warn(`[mounts] vfs cache ${m.id}: the program did not open the folder worked out for it — nothing is renamed or removed there`);
    if (lost) return;
    const old = r.folders.filter((f) => !f.own), clean = r.sure ? old.filter((f) => !f.waits && !f.unread && !f.bare).map((f) => f.name) : [];
    let gone = 0;
    if (clean.length && this._mountGen?.get(m.id) === gen && this.isMounted(m) && !this._connecting?.has(m.id)) {
      const aside = this._cacheAct('away', dir, { names: clean });
      (this._cacheAway = this._cacheAway || new Map()).set(m.id, aside);   // a start waits for it (_carryCache)
      const a = await aside;
      if (this._cacheAway.get(m.id) === aside) this._cacheAway.delete(m.id);
      gone = a && Array.isArray(a.done) ? a.done.length : 0;
    }
    if (gone || r.aside) void this._cacheAct('clear', dir, {}, MountManager.CACHE_RM_MS);
    const n = (k) => r.folders.reduce((sum, f) => sum + f[k], 0), words = `${old.length} of earlier starts, ${gone} removed (nothing waited there) · ${n('waits')} files not uploaded and said on the row · ${n('unread')} records not read, ${n('bare')} files with no record (kept)`;
    if ((old.length || left.length) && this._cacheSaid?.get(m.id) !== words) { (this._cacheSaid = this._cacheSaid || new Map()).set(m.id, words); console.log(`[mounts] vfs cache ${m.id}: ${words}`); }
  }
  /** the sweep's: a look owed (a mount no hub watched come up, a look not answered) or due (something is said on the row) */
  _cacheDue(m) {
    const note = m.cacheNote, k = this._cacheLooks?.get(m.id);
    if (!note || note.to || this._connecting?.has(m.id) || this._starting?.has(m.id)) return;
    if (note.next && !note.next.up && this.isMounted(m)) { note.next.up = true; heard(this, m, { start: true }); }   // …or with nobody watching: a hub before this one ended meanwhile
    if (!note.left && !(note.next && note.next.up)) return;
    if (!k || (!k.run && this._nowMs() >= k.nextAt)) void this._lookCache(m);
  }

  /** WHAT A REMOVAL TAKES WITH IT (主开发 r15269 (3)): the files not uploaded, in every folder of this storage's cache, counted once at the press
   *  by the child, bounded → {files, sure}. `sure` only where every record was read; no answer ⇒ what the last look left on the row, not sure:
   *  the question says that it is not known, never «none» */
  async notUploaded(id) {
    const m = this._get(id);
    if (rowFor(this, m).rclone === false || this._kindOf(m) === 'credential') return { files: 0, sure: true };   // it has no cache
    const r = await this._cacheAct('count', this._cacheDirOf(m), { fresh: !m.cacheDir }, MountManager.CACHE_PRESS_MS);
    if (r && Number.isInteger(r.waits)) return { files: r.waits, sure: !r.unread && !r.bare };
    return { files: ((m.cacheNote && m.cacheNote.left) || []).reduce((n, l) => n + l.files, 0), sure: false };
  }

  /** The row's cache cell: {dir, network, fs, pendingMove, why, items, code, override} — why null when nothing needs saying. */
  _cacheCell(m) {
    const dir = this._cacheDirOf(m), last = this._cachePlace?.get(m.id);
    const SAID = new Set(['no-local', 'ephemeral-home', 'override-refused']);
    if (last && last.dir === dir) {
      const why = SAID.has(last.reason) ? last.reason : last.pendingMove && last.reason !== 'left' ? (last.reason === 'unread' ? 'unread' : 'dirty') : null;   // left: the row says it by its own sentence (cacheLeft)
      return { dir, network: last.network, fs: last.fs, pendingMove: !!last.pendingMove, why, items: last.items ?? null, code: last.code ?? null, override: last.override ?? null };
    }
    const p = CACHE_PLACE.cachePlacement({ ...this._cacheInputs(m), exists: true });
    return { dir, network: p.network, fs: p.fs, pendingMove: false, why: p.needWitness ? 'at-remount' : SAID.has(p.reason) ? p.reason : null, items: null, code: null, override: null };
  }

  /** A cache dir removed by a CHILD with a timeout (never fs.rm on the threadpool). Only a dir named after the record;
   *  never the live one unless the record itself is being removed. */
  _dropCacheDir(m, dir, { removing = false } = {}) {
    if (!dir || !path.isAbsolute(dir) || path.basename(dir) !== m.id || (!removing && dir === this._cacheDirOf(m))) return;
    // B-323e's part 3 remainder: asked of the starter; no answer is «not removed», retried after the next mount (the old dir stays named)
    viaStarter('rm', ['-rf', '--one-file-system', '--', dir], { timeoutMs: MountManager.CACHE_RM_MS, envAdd: { PATH: process.env.PATH || '' } }).then((r) => {
      const err = endedOk(r) ? null : r && r.timedOut ? 'timed out' : noAnswer(r) ? 'no answer from the starter' : failWords(r);
      console.log(`[mounts] vfs cache ${m.id}: ${err ? `old dir not removed (${err}) — retried after the next mount` : 'old dir removed by a child'}: ${dir}`);
      if (!err && m.cacheOld === dir && !removing) { delete m.cacheOld; this._save(); }
    });
  }

  /** Remove a LEFTOVER mountpoint directory — only when it exists, is not a
   *  live mount, and is EMPTY (rmdir refuses non-empty; never recursive).
   *  RETRY LADDER (2.227.2, user report: husks stayed behind): lazy unmounts
   *  (`fusermount -uz` / `umount -l`) detach asynchronously — the old
   *  one-shot rmdir at 1.5s raced the kernel, hit EBUSY, and the swallowed
   *  error left the husk forever. Child-process rmdir only (§2.108.3: never
   *  node fs on an ex-mountpoint). THE JOURNAL (B-ae8c, 主开发 r15183): a removal is said by the storage's id (its folder is made of
   *  the name a person gave it); a folder LEFT keeps its whole path (r11931: the person who removes it needs all of it). */
  _cleanupEmptyMountpoint(mp, id, attempt = 0) {
    if (!mp || !path.isAbsolute(mp)) return;
    if (this._state.mounts.some((x) => this.pathOf(x) === mp && this.isMounted(x))) return;
    execFile('rmdir', [mp], { timeout: 5000 }, (err, _o, stderr) => {
      if (!err) { console.log(`[mounts] mount ${id}: removed its leftover mountpoint dir`); return; }
      const se = String(stderr || err.message || '');
      if (/no such file/i.test(se)) return;            // already gone
      if (/not empty/i.test(se)) return;               // real content — never recursive
      const delays = [3500, 10000, 30000, 60000];      // EBUSY etc: the unmount is still detaching
      if (attempt < delays.length) setTimeout(() => this._cleanupEmptyMountpoint(mp, id, attempt + 1), delays[attempt]).unref();
      else console.warn(`[mounts] leftover mountpoint dir not removable after retries: ${mp} (${se.trim().slice(0, 80)})`);
    });
  }

  /** Create + verify a mountpoint dir — child-process only (§2.108.3), with a
   *  NON-INTERACTIVE sudo fallback for unwritable parents (user-approved
   *  auto-escalation 2026-07-25: `sudo -n` never prompts — containers with
   *  passwordless sudo just work, everything else falls through to the honest
   *  error). Ownership is normalized to the service user so the unprivileged
   *  fuse daemon can use the dir. */
  async _ensureMountpointDir(mp, { quarantine = false, id = null } = {}) {   // id: the storage's, for the journal (B-ae8c)
    // B-323e (its mount half): by THE STARTER (a connect, and the sweep's reconnect of a mount that stays down); NO ANSWER from it is no
    // verdict — never «no permission» — said by its own code (mp_unanswered), and the reconnect asks again by itself
    const S = require('./server/child-starter').childStarter();
    // r1284 (6): a child KILLED AT ITS BOUND (a dead endpoint) is no verdict either; (1) an output past its bound is kept as `overflow`
    // (read FIRST: a listing past its bound is not empty, even when its end came at the bound); its re-read: a child that NEVER STARTED
    // (the starter's table full, EAGAIN, EMFILE) is no answer either — never «empty», «no permission» nor «not writable» on a guess;
    // `pid`: a child that may still run (a move is judged by it); the C locale, so an answered failure's words read as written
    const run = (cmd, args) => S.run(cmd, args, { timeoutMs: 8000, capture: true, envAdd: { PATH: process.env.PATH || '', LC_ALL: 'C' } }).then((r) => (!r || r.unknown || !r.started || (r.timedOut && !r.overflow)
      ? { ok: false, unknown: true, started: false, never: !!r && !r.unknown && !r.started, pid: (r && r.pid) || 0, stdout: '', stderr: '' }
      : { ok: !r.timedOut && r.code === 0 && !r.error, started: true, overflow: !!r.overflow, stdout: String(r.stdout || ''), stderr: String(r.stderr || r.error || '') }), () => ({ ok: false, unknown: true, started: false, pid: 0, stdout: '', stderr: '' }));
    const owner = `${typeof process.getuid === 'function' ? process.getuid() : 0}:${typeof process.getgid === 'function' ? process.getgid() : 0}`;
    // every no answer is no verdict (its reader's S1): never «no permission», «not writable», «not empty» nor «moved» on a guess
    const ask = async (cmd, args) => { const x = await run(cmd, args); if (x.unknown) throw MW.refusal('mp_unanswered', { mp }); return x; };
    let made = await ask('mkdir', ['-p', mp]);
    if (!made.ok && /permission denied|not permitted/i.test(made.stderr)) {
      const su = await run('sudo', ['-n', 'mkdir', '-p', mp]);   // a rescue with no answer: the plain step's answered verdict stands (its re-read's S2)
      if (su.ok) {
        await run('sudo', ['-n', 'chown', owner, mp]);
        global.__vsEvent?.('mount-mkdir-sudo');
        made = { ok: true };
      }
    }
    if (!made.ok) {
      throw MW.refusal('mp_no_permission', { mp, owner });
    }
    // Writability check catches a PRE-EXISTING root-owned dir too.
    let w = await ask('test', ['-w', mp]);
    if (!w.ok) {
      const su = await run('sudo', ['-n', 'chown', owner, mp]);   // (the same: its rescue's no answer leaves «not writable»)
      if (su.ok) { global.__vsEvent?.('mount-mkdir-sudo'); w = await ask('test', ['-w', mp]); }
    }
    if (!w.ok) throw MW.refusal('mp_not_writable', { mp, owner });
    if (!quarantine) return null;
    // Leftovers under an UNMOUNTED mount point are STRANDED writes: something
    // wrote into the bare directory while the storage was down. rclone
    // refuses "not empty" (and --allow-non-empty would only hide them under
    // the mount), so move the directory aside as a sibling — never delete,
    // never merge — and tell the user where it went. A dead fuse endpoint
    // answers ENOTCONN at once — it goes on as before (the reconnect's clearing pair, the stale-daemon belt); a listing with no answer
    // is «could not be checked», any other ANSWERED failure (EIO, ESTALE, EACCES…) «could not be read» (B-323e: never «empty» on a guess)
    const ls = await ask('ls', ['-A', mp]);
    if (!ls.ok && !ls.overflow && !/Transport endpoint is not connected/i.test(ls.stderr)) { console.warn(`[mounts] mount ${id}: its mount point could not be listed: ${lsReason(ls.stderr)}`); throw MW.refusal('mp_unreadable', { mp }); }
    const names = ls.ok || ls.overflow ? ls.stdout.split('\n').filter(Boolean) : [];   // r1284 (1): more names than the listing holds = NOT empty (the release mounted over them)
    if (ls.overflow && !names.length) names.push('…');
    const many = ls.overflow ? '+' : '';
    if (!names.length) return null;
    const dest = `${mp}.stranded-${new Date().toISOString().replace(/[-:]/g, '').slice(0, 13)}`;
    // a move with no answer may have run (the starter gone before its end): the destination itself says whether it did
    // its source gone AND its destination there (a same-minute destination of an earlier move is not this one's); r1284 (2): when the
    // checks get no answer either, the files may already sit at the destination — the refusal names it (mp_move_unanswered)
    const moved = async (x, { sudo = false } = {}) => {
      if (!x.unknown) return x;
      // a move that NEVER STARTED never ran (its third read): no folder to name — the plain move «could not be checked», the sudo one
      // as sudo absent (not moved)
      if (x.never) { if (sudo) return { ok: false }; throw MW.refusal('mp_unanswered', { mp }); }
      const unk = (y) => y.unknown;   // (a check that never started is no answer: run reads it so)
      const src = await run('test', ['-e', mp]), dst = await run('test', ['-e', dest]);
      // a child of the move MAY STILL RUN (its pid kept): only «source gone, destination there» is a verdict — anything else may yet land
      if (x.pid) { if (!unk(src) && !unk(dst) && !src.ok && dst.ok) return { ok: true }; throw MW.refusal('mp_move_unanswered', { mp, dest }); }
      if (!unk(dst) && !dst.ok) return { ok: false };   // its destination answered ABSENT and no child of the move may still run: the rename never ran (a rename is whole)
      if (unk(dst) || unk(src)) throw MW.refusal('mp_move_unanswered', { mp, dest });
      return { ok: !src.ok && dst.ok };
    };
    let mv = await moved(await run('mv', [mp, dest]));
    if (!mv.ok) mv = await moved(await run('sudo', ['-n', 'mv', mp, dest]), { sudo: true });
    if (!mv.ok) throw MW.refusal('mp_not_empty', { mp, names: `${names.slice(0, 5).join(', ')}${names.length > 5 ? ', …' : ''}` });
    const text = `${mp} held ${names.length}${many} item${names.length === 1 && !many ? '' : 's'} written while the storage was disconnected (${names.slice(0, 5).join(', ')}${names.length > 5 ? ', …' : ''}) — moved to ${dest}. Nothing was deleted; merge them into the storage yourself.`;
    console.warn(`[mounts] mount ${id}: stranded content quarantined: ${names.length}${many} item(s) written while it was disconnected moved from ${mp} to ${dest}`);   // both folders whole (r11931: the person merges them back); the files' own names stay in the notice
    global.__vsEvent?.('mount-stranded-quarantine');
    this.broadcast({ type: 'server-notice', key: `mount-stranded:${dest}`, text, level: 2 });
    // the re-make AFTER the notice (its re-read's S1): the files are already moved, so its failure — no answer included — names where
    const re = await run('mkdir', ['-p', mp]);
    if (re.unknown) throw MW.refusal('mp_remake_unanswered', { dest, mp });
    if (!re.ok) throw MW.refusal('mp_not_recreated', { dest, mp, detail: String(re.stderr || '') });
    return dest;
  }

  /** B-323e (主开发 r1501 (8)): A PERSON's DISCONNECT (the route's press: `press`) IS SAID WHILE IT RUNS — `_disconnecting`, a broadcast
   *  each way, so every client's row says it through every redraw — and a second press (another client) JOINS the one in flight: one
   *  road, one answer; the mark ends with the road, ok or not, a throw included. A connect meanwhile waits for it (mount()). Every other
   *  caller (an edit's or a re-authorization's bounce, a removal, a conversion, a teardown) is the road itself, unmarked */
  unmount(id, opts = {}) {
    if (!opts || !opts.press) return this._unmountRoad(id, opts);
    const joins = (this._pressJoins = this._pressJoins || new Map());
    if (joins.has(id)) return joins.get(id);
    (this._disconnecting = this._disconnecting || new Set()).add(id); this._notify();
    this._unmountWhy?.delete(id);   // its follow: a new road's reason is its own
    this._unmountNotOnDisk?.delete(id);
    let road; try { road = Promise.resolve(this._unmountRoad(id, opts)); } catch (e) { road = Promise.reject(e); }
    // B-574d (r4827): a person's Disconnect is DONE first (detached) and its record (desired «unmounted») lands AFTER — its own landing;
    // one that fails says what is true: detached, its record not yet on disk (unmountNotOnDisk — the route answers notOnDisk, the
    // writer keeps it owed and writes it when the storage can)
    road = road.then((ok) => { this._save({ now: true, why: 'a Disconnect' }); return this._landing({ press: true }).then((on) => { if (!on) (this._unmountNotOnDisk = this._unmountNotOnDisk || new Set()).add(id); return ok; }); });   // B-574d S-mounts: AWAITED, the loop never held
    const done = road.finally(() => { joins.delete(id); this._disconnecting.delete(id); this._notify(); });
    joins.set(id, done);
    return done;
  }

  /** its follow (主开发 r1890 (1)): when the person's last Disconnect of a record THREW — { code, why } (unmount_threw: not detached; unmount_unconfirmed:
   *  detached, its process not confirmed ended), null otherwise — the route words it */
  unmountWhyOf(id) { return (this._unmountWhy && this._unmountWhy.get(id)) || null; }
  /** B-574d (r4827): the person's last Disconnect of a record detached it while its record did not land inside the writer's bound — true */
  unmountNotOnDisk(id) { return !!(this._unmountNotOnDisk && this._unmountNotOnDisk.has(id)); }

  _unmountRoad(id, opts = {}) {
    { const um = this._state.mounts.find((x) => x.id === id); this._statsAsked?.delete(`${id}:${this._mountGen?.get(id) ?? 0}`); if (um && um.wedgeDebug) { delete um.wedgeDebug; this._save(); } }   // the cure (r7301 S3): the daemon ends, its marks with it (r10014: an older release's too)
    const m = this._get(id);
    if (!(opts && opts.internal)) { this._bumpGen(id); this._cantTell?.delete(this.pathOf(m)); }   // B-e783: the person's Unmount — a sweep that walked meanwhile drops its verdict; a «can't tell» wait ends
    const mp = this.pathOf(m);
    // internal teardown (hang defense / reconnect cycle) must NOT rewrite the
    // user's intent — only an explicit user Unmount clears desired.
    if (!opts.internal) {
      m.desired = 'unmounted';
      this._reconnects?.delete(id);
      this._bumpWord(id);   // its follow: the person's word — a Connect that joined a connect in flight reads it again before it connects anew
      if (m.parked) this._unpark(m, 'unmounted');   // B-5ce7: the person ended supervision — its For-you item resolves
      this._killedSaid?.delete(id); try { this.onAnswered?.(m); } catch { }   // …and a stopped-process notice with it (r1 #9: even one a hub before this one filed)
      this._save();   // B-574d (r4827): the Disconnect's record rides the writer — the act is DONE first; a person's press lands it after its detach (unmount)
    }
    const finish = (ok) => {
      // Lazy unmounts detach asynchronously — give the kernel a beat before
      // the empty-dir sweep. Internal teardowns keep the dir (auto-remount
      // re-creates it anyway, but skipping avoids churn).
      if (ok && !opts.internal) setTimeout(() => this._cleanupEmptyMountpoint(mp, id), 1500);
      if (ok && !opts.internal) this.unblockPath(mp);   // r9718 M3: the person's Disconnect took the mount down — the sweep's block ends with it (a park keeps its own)
      this._notify();
      return ok;
    };
    const urow = rowFor(this, m);   // a row with its own unmount (a sync worker stops; a kernel mount umounts)
    if (urow.unmount) return urow.unmount(m, id, mp, finish, this);
    return new Promise((resolve) => {
      // A lazy detach can leave the DAEMON alive: an EIO-wedged rclone (dead
      // OAuth token, VFS waiters stuck) survives `fusermount -uz`, and the
      // next mount() then stacks a fresh daemon on top while the old one
      // keeps failing every read (real OneDrive incident — the re-auth bounce
      // looked like it worked and changed nothing; 4 leaked daemons found).
      // Unmount is NOT done until the daemon is gone: wait briefly for a
      // clean exit, then kill by exact argv. This must complete BEFORE the
      // promise resolves — bounce callers mount() right after, and a kill
      // fired later would murder the fresh daemon instead.
      // its follow (主开发 r1890 (1)): THE ROAD ALWAYS SETTLES — a throw in its own body (the wait for the daemon, its end, a child's
      // answer read) answers by what is known, with its reason (unmountWhyOf: the route words it): not detached ⇒ «not disconnected»;
      // detached (a rung ended it) ⇒ disconnected, its process not confirmed ended. Never a promise left open — the row's
      // «Disconnecting…» and a Connect that waits on this press both hang on it — not even when finish itself (its notify) throws
      let settled = false;
      const settle = (v) => { if (settled) return; settled = true; let out = v; try { out = finish(v); } catch (e) { console.warn(`[mounts] unmount ${id}: its finish threw (${(e && e.message) || e}) — answered as it stood`); } resolve(out); };
      const threw = (e, detached = false) => {
        if (settled) return;
        const why = String((e && e.message) || e || 'failed').slice(0, 200);
        console.warn(`[mounts] unmount ${id}: its road threw (${why}) — ${detached ? 'detached, its process not confirmed ended' : 'not disconnected'}`);   // the record id, never its name
        if (opts && opts.press) (this._unmountWhy || (this._unmountWhy = new Map())).set(id, { code: detached ? 'unmount_unconfirmed' : 'unmount_threw', why });   // a person's press only (an internal road's throw is not its answer)
        settle(detached);
      };
      const ensureDaemonGone = async (ok) => {
        try {
          for (let i = 0; i < 8 && (await this._daemonAlive(mp, { witness: false })); i++) await new Promise((r) => setTimeout(r, 500));
          if (await this._daemonAlive(mp, { witness: false })) {
            console.warn(`[mounts] unmount ${id}: its daemon survived the lazy unmount — killing it`);
            await this._killMountDaemon(mp);
            await new Promise((r) => setTimeout(r, 300));
          }
        } catch (e) { threw(e, ok); return; }
        settle(ok);
      };
      // B-323e (its mount half, its reader's S4): the lazy-unmount trio by THE STARTER — the sweep's own road into a dead daemon's unmount
      // (every 60 s) and a person's Disconnect; in turn as before (the next only when one did not end 0), each bounded 10 s
      const S = require('./server/child-starter').childStarter(), envAdd = { PATH: process.env.PATH || '' };
      const ended0 = (r) => !!r && !r.unknown && !!r.started && !r.timedOut && r.code === 0 && !r.error;
      (async () => {
        if (ended0(await S.run('fusermount3', ['-uz', mp], { timeoutMs: 10000, envAdd }).catch(() => null))) return ensureDaemonGone(true);
        if (ended0(await S.run('fusermount', ['-uz', mp], { timeoutMs: 10000, envAdd }).catch(() => null))) return ensureDaemonGone(true);
        await S.run('umount', ['-l', mp], { timeoutMs: 10000, envAdd }).catch(() => null);
        return ensureDaemonGone(!this.isMounted(m));
      })().catch(threw);
    });
  }

  /** Boot: adopt live mounts, re-mount anything desired-but-dead. */
  async restore() {
    this.maybeUpgradePinnedRclone(); // async, best-effort — see the pin note (first, as the release: test-mount-oauth-probe wires it)
    if (this._hold.held()) { this._restoreAsked = true; this._notify(); return; }   // B-f276 family unit 1: held — the list is unread, not empty; the restore runs at the lift
    // B-5ce7 cure round 2: every parked mount's path is BLOCKED and its words set at once, before any connect is awaited —
    // the doors meet the parked words from the first request after a boot, not when the loop's turn comes
    for (const m of this._state.mounts) if (m.parked && !(Number(m.parked.nextAt) > 0)) m.parked.nextAt = this._nowMs();   // the cure (r7301 S7): a park the RELEASE made (no ladder) — its first try due now, its words naming now
    for (const m of this._state.mounts) if (m.parked) { try { this.blockPath(m.parked.mp || this.pathOf(m), MountManager.PARK_BLOCK_MS); this._errors.set(m.id, this._parkedWords(m)); } catch { } }
    // B-5ce7 (r1 #16): an item whose record is NOT parked any more (a crash between the park's end and its item's) resolves
    for (const m of this._state.mounts) if (!m.parked) { try { this.onUnpark?.(m, 'boot'); } catch { } }
    for (const m of this._state.mounts) {
      if (m.desired !== 'mounted') continue;
      if (m.parked) {   // B-5ce7: kept disconnected across a restart — said, its path blocked, its For-you item re-filed (merged)
        try { this.onPark?.(m, { ...this._parkInfo(m), update: true }); } catch { }   // B-edbe: with its ladder — r7383 (c): an UPDATE (a restart never re-opens an item the person dismissed)
        continue;
      }
      if (m.expiresAt && Date.now() > m.expiresAt) { this._errors.set(m.id, 'credential expired'); continue; }
      if (this.isMounted(m)) continue; // adopted — detached rclone survived
      try { await this.mount(m.id, { via: 'auto' }); } catch (e) { this._errors.set(m.id, this._sayE(m.id, e)); }   // B-edbe: the boot's restore is automatic
    }
    this._notify();
  }

  // ── My storage (env-provisioned) ──

  envStorage() {
    // Historical name — the source of truth is now the in-app config
    // (state.myStorage; env imported once at first boot, see constructor).
    const c = this.getMyStorageConfig({ redact: false });
    if (!c) return null;
    return { endpoint: c.endpoint, bucket: c.bucket, prefix: c.prefix, accessKey: c.accessKey, secretKey: c.secretKey, configured: c.configured };
  }

  // ── Share links ──

  buildShareLink(share) {
    const payload = {
      name: share.name, endpoint: share.endpoint, bucket: share.bucket,
      prefix: share.prefix, mode: share.mode,
      accessKey: share.accessKey, secretKey: share.secretKey,
      sessionToken: share.sessionToken || undefined, expiresAt: share.expiresAt || undefined,
    };
    return SHARE_PREFIX + Buffer.from(JSON.stringify(payload)).toString('base64url');
  }

  static parseShareLink(link) {
    const s = String(link).trim();
    if (!s.startsWith(SHARE_PREFIX)) throw new Error('Not a VibeSpace share link');
    const payload = JSON.parse(Buffer.from(s.slice(SHARE_PREFIX.length), 'base64url').toString('utf8'));
    for (const k of ['endpoint', 'bucket', 'accessKey', 'secretKey']) {
      if (!payload[k]) throw new Error('Share link is missing ' + k);
    }
    return payload;
  }

  /** B-323e: the help text the flag checks read (`rclone help flags` + `rclone mount --help`), asked of THE STARTER
   *  (src/server/child-starter.js) — never two synchronous forks of the hub from its sweep or a mount start. Cached for the
   *  process once both runs ANSWERED (a run that FAILED reads '' — as the synchronous road read it). 主开发 r6233 (2): a run that TIMED
   *  OUT is no fact — nothing is kept for the process: the ask is settled with no text, the flags read off for that act only
   *  (`_rcloneSupportsAcceptEncodingFlag` keeps no «false» while no text is kept), and the NEXT act that needs them asks again — the
   *  one ask in flight joined, never a timer of its own; three time-outs in a row keep the empty text (a count bound). No answer
   *  (a dead or slow starter) is asked AGAIN, up to three times: the starter is replaced after its first fault and takes its old
   *  road (an async start) after its second, so the third ask is answered — never a synchronous fork. One ask at a time; an
   *  install in between (the generation) discards the old binary's answer and asks the new one. */
  _rcloneFlagsReady(timeoutMs = 10000) {
    if (this._rcloneFlagsHelp !== undefined) return Promise.resolve(true);
    if (this._rcloneFlagsAsk) return this._rcloneFlagsAsk;
    const once = () => {
      const gen = this._rcloneFlagsGen || 0;
      return Promise.all([['help', 'flags'], ['mount', '--help']].map((argv) => runProg(this, argv, { timeoutMs, capture: true, maxBuffer: 4 * 1024 * 1024, env: serviceEnv(process.env), envAdd: { PATH: process.env.PATH || '' } })))
        .then((rs) => {
          if (gen !== (this._rcloneFlagsGen || 0)) return true;   // r6233 (its fresh read): an install meanwhile — this ask is stale, settled with nothing kept (the new binary is asked by the next act: never a second ask counting one hang twice)
          if (rs.some((r) => !r || r.unknown)) return false;
          // r6233 (2): a run that TIMED OUT is no fact — nothing kept, the next act that needs the flags asks again; bounded by a COUNT,
          // never a timer: after three in a row the empty text is kept for the process (as the release kept it after one) — an rclone
          // whose help always hangs never holds every mount start and every s3 probe a whole bound (its fresh read's S1)
          if (rs.some((r) => r.timedOut)) { this._rcloneFlagsTimeouts = (this._rcloneFlagsTimeouts || 0) + 1; if (this._rcloneFlagsTimeouts >= 3 && this._rcloneFlagsHelp === undefined) { this._rcloneFlagsHelp = rs.map((r) => (r.code === 0 && !r.timedOut ? String(r.stdout || '') : '')).join(''); console.warn('[mounts] rclone\'s help text timed out three times in a row — what it did answer is kept for this process, the version-gated flags it did not answer stay off until rclone is installed again or the hub restarts'); } return true; }
          this._rcloneFlagsTimeouts = 0;
          if (this._rcloneFlagsHelp === undefined) this._rcloneFlagsHelp = rs.map((r) => (r.code === 0 && !r.timedOut ? String(r.stdout || '') : '')).join('');
          return true;
        }, () => false);
    };
    const ask = (async () => { for (let i = 0; i < 3; i++) { if (this._rcloneFlagsHelp !== undefined || await once()) return true; } return false; })()
      .finally(() => { if (this._rcloneFlagsAsk === ask) this._rcloneFlagsAsk = null; });
    this._rcloneFlagsAsk = ask;
    return ask;
  }

  /** B-b8a3's follow: THE VERSION THE PROGRAM SAYS OF ITSELF (`rclone version`, its first line), asked of THE STARTER and kept as the
   *  help text is: for the process, dropped by an install (the generation). No answer keeps nothing. → 'v1.76.1' | null */
  _rcloneVersion(timeoutMs = 20000) {
    const gen = this._rcloneFlagsGen || 0;
    if (this._rcloneVer && this._rcloneVer.gen === gen) return this._rcloneVer.ask;   // kept, or in flight
    const kept = { gen, ask: null };
    kept.ask = runProg(this, ['version'], { timeoutMs, capture: true, maxBuffer: 64 * 1024, env: serviceEnv(process.env), envAdd: { PATH: process.env.PATH || '' } })
      .then((r) => { const v = endedOk(r) ? (/^rclone (v\S+)/m.exec(String(r.stdout || '')) || [])[1] || null : null; if (!v && this._rcloneVer === kept) this._rcloneVer = null; return v; });
    this._rcloneVer = kept;
    return kept.ask;
  }

  _rcloneSupportsAcceptEncodingFlag() {
    if (this._rcloneAEFlag !== undefined) return this._rcloneAEFlag;
    if (this._rcloneFlagsHelp === undefined) return false;   // B-323e (its read): a help text never read is no answer — off for this call, never kept as «false» for the process
    this._rcloneAEFlag = this._rcloneHasFlag('use-accept-encoding-gzip');
    return this._rcloneAEFlag;
  }

  /** Does the installed rclone know this flag? Cached probe over BOTH help
   *  outputs — `help flags` lists global/backend flags but NOT the vfs/mount
   *  flags (those only appear in `mount --help`; verified on 1.65.2). Passing
   *  an unknown flag makes rclone refuse to start at all, so gate every
   *  version-sensitive flag through this. */
  _rcloneHasFlag(flag) {
    // B-323e: the help text is fetched through THE STARTER first (`_rcloneFlagsReady` — every road that reads a flag awaits it:
    // the s3 sweep probe, the mount start). Never a synchronous fork of the hub here: a text never read (three asks with no
    // answer) leaves the version-gated flag OFF for this call — said once — and is asked again by the next road.
    if (this._rcloneFlagsHelp === undefined) {
      if (!this._rcloneFlagsUnsaid) { this._rcloneFlagsUnsaid = true; console.warn('[mounts] rclone\'s help text was not read (the starter gave no answer, or its run timed out) — its version-gated flags are left off until it is'); }
      return false;
    }
    return this._rcloneFlagsHelp.includes(flag);
  }

  // ── Guided Google Drive OAuth (no terminal needed) ──
  // We spawn `rclone authorize "drive"` ON THE SERVER: rclone prints the
  // Google consent URL and listens on 127.0.0.1:53682 for the redirect.
  //  - Browser on the same machine as the server: the redirect lands directly
  //    and the flow completes hands-free.
  //  - Remote deployment: the redirect to 127.0.0.1 fails in the USER'S
  //    browser, but the code is in the address bar — the UI asks them to
  //    paste that URL back and we FORWARD it to rclone's local listener.
  // Either way rclone performs the token exchange itself (its own OAuth
  // client credentials) and prints the token JSON, which we capture. No
  // Google secrets to configure, no terminal.

  /** Instance-preset Google OAuth clients (admin-provided, never persisted).
   *  lane cluster-presets (B-53fe): FIRST the presets DIRECTORY's
   *  `gdrive-clients.json` (ONE cluster Secret every pod mounts, the release's
   *  `override/` merged over it per key, re-read live when the kubelet swaps
   *  `..data` — src/server/cluster-presets.js); the env is the FALLBACK rung
   *  for an instance whose directory says nothing about Google clients:
   *  VIBESPACE_GDRIVE_CLIENTS = JSON [{key, label, clientId, clientSecret}, …]
   *  Legacy single pair VIBESPACE_GDRIVE_CLIENT_ID/SECRET = preset key 'default'.
   *  A mount stores only the preset KEY (clientPreset); id/secret resolve at
   *  authorize/mount time, so rotating the presets rotates every mount (a
   *  live rclone mount picks a rotated secret up at its next (re)mount). */
  static drivePresets() {
    const fromFile = clusterPresets.sharedPresets().entries('gdrive');
    if (fromFile) return fromFile;
    return MountManager._envDrivePresets();
  }
  /** The env rung: the rule the env has always been read with (src/preset-layers.js parseDriveClients). */
  static _envDrivePresets() {
    let out = [];
    try {
      const raw = process.env.VIBESPACE_GDRIVE_CLIENTS;
      if (raw) out = parseDriveClients(JSON.parse(raw));
    } catch (e) { console.error('[mounts] VIBESPACE_GDRIVE_CLIENTS unparseable:', describeJsonError(e)); } // never `e.message`: V8 quotes the bytes around the error (a client secret's tail)
    if (process.env.VIBESPACE_GDRIVE_CLIENT_ID && process.env.VIBESPACE_GDRIVE_CLIENT_SECRET
        && !out.some((c) => c.key === 'default')) {
      out.push({ key: 'default', label: 'Default', clientId: process.env.VIBESPACE_GDRIVE_CLIENT_ID, clientSecret: process.env.VIBESPACE_GDRIVE_CLIENT_SECRET });
    }
    return out;
  }

  /** The client a drive record should use: explicit custom client wins; else
   *  its chosen preset; else the single/first preset; else null (rclone's
   *  built-in client). */
  static _driveClient(m) {
    if (m.clientId) return null; // custom client on the record itself
    const presets = MountManager.drivePresets();
    if (m.clientPreset) return presets.find((c) => c.key === m.clientPreset) || null;
    return presets.length === 1 ? presets[0] : presets.find((c) => c.key === 'default') || null;
  }
  /** B-e40d (B-166e's rule — src/channels/gmail.js refreshClientOf — for the storage mounts): a Google refresh token answers
   *  only to the OAuth client it was MINTED under, and a preset-backed Drive / Gmail record stores only the preset KEY. So a
   *  record names the client its token was minted under (`mintedClient {id, key, sealed}`, the secret sealed with
   *  .mounts-key like every secret of the record). Taken from the SIGN-IN that minted the token — Drive's startDriveAuth or
   *  gmail-sync's startAuth keeps the client it used (kept a day after the flow ends — keepSignIn: a Save after the flow's 10
   *  minutes, or after another sign-in began), and the saved token is that sign-in's when their refresh tokens match —
   *  never guessed from the key at save time (a swap between the sign-in and Save, a withdrawn key whose sign-in fell to
   *  another preset, an import from another instance). A token no sign-in of this hub minted (or one from before a restart)
   *  names none here: its first proven-good refresh adopts the client (_adoptClient). A record with its own client names
   *  none. → the field or null. */
  static mintClientOf(m, x, tok) {
    if (!m || m.clientId || !tok || (m.type && !rowFor(x, m).mintedClient?.(m))) return null;   // only a record whose ROW takes a minted client (drive, gmail, an rclone Drive under a preset)
    const c = MountManager.signInOf(x, tok);
    return c ? { id: c.clientId, key: m.clientPreset || null, sealed: x._enc(c.clientSecret) } : null;
  }
  /** The client a sign-in of THIS hub minted `tok` under ({clientId, clientSecret}), or null: the live Drive / Gmail flow whose
   *  token has the same refresh token, else the one kept a day after its flow ended (keepSignIn). */
  static signInOf(x, tok) {
    const rt = MountManager._rtOf(tok);
    if (!rt) return null;
    for (const f of [x && x._driveAuth, x && x.gmail && x.gmail._auth]) {
      if (f && f.token && f.client && f.client.clientId && f.client.clientSecret && MountManager._rtOf(f.token) === rt) return { clientId: String(f.client.clientId), clientSecret: String(f.client.clientSecret) };
    }
    const { signInClient } = require('./gmail-sync');
    return signInClient(x && x._driveSignIns, rt) || signInClient(x && x.gmail && x.gmail._signIns, rt);
  }
  /** A Connect dialog's picker BEFORE Save (a transient token — the shared drives, the labels): the client its sign-in minted
   *  it under when the preset under the key now names another (a swap between the sign-in and Save), else the preset's. */
  static pickerClient(x, tok, clientPreset) {
    const pc = MountManager._driveClient({ clientPreset: clientPreset || null });
    const si = MountManager.signInOf(x, tok);
    return si && (!pc || String(pc.clientId) !== si.clientId) ? si : pc;
  }
  /** A record's sealed token: a Drive / Gmail record's `tokenEnc`, an rclone-type Drive record's `paramsEnc.token`. */
  static _sealedTokenOf(m) { return (m && (m.tokenEnc || (m.paramsEnc && typeof m.paramsEnc.token === 'string' ? m.paramsEnc.token : null))) || null; }
  /** The refresh token inside a token's JSON text, or null. */
  static _rtOf(tok) { try { const t = JSON.parse(String(tok)); return t && typeof t.refresh_token === 'string' && t.refresh_token ? t.refresh_token : null; } catch { return null; } }
  /** Set (or clear) a record's minted client for a token about to be saved — called BEFORE its tokenEnc is written. No key at
   *  all when none is known (a record's shape is unchanged for every record this rule does not touch); the SAME refresh token
   *  saved again (a re-paste) keeps the client it already names — only another token clears it. */
  static setMinted(m, x, tok) {
    const mc = MountManager.mintClientOf(m, x, tok);
    // B-e40d: who is counted may change. The check runs in a LATER microtask: setMinted is synchronous, so the record is complete
    // by then — an await inside setMinted would break that (the check would read the record half-written)
    if (x && typeof x.clientSwapCheck === 'function') x.clientSwapCheck().catch(() => { });
    if (mc) { m.mintedClient = mc; return; }
    let prev = null; try { const se = MountManager._sealedTokenOf(m); prev = se ? MountManager._rtOf(x._dec(se)) : null; } catch { prev = null; }
    if (!m.clientId && m.mintedClient && prev && prev === MountManager._rtOf(tok)) return;
    delete m.mintedClient;
  }
  /** The minted client opened ({clientId, clientSecret}), or null: none named — or its sealed secret cannot be opened, which
   *  is never silent (the hub's log says it once: the mount refreshes with the preset; re-authorize it). A LOCKED vault (the
   *  key sealed by the second password) is no unreadable copy: nothing is said, `why.locked` tells the caller, and the MANAGER
   *  keeps no opened copy — the lock reaches every reader; only a running worker holds the copy it opened (mintedReader), as it
   *  holds its token. */
  static mintedOf(m, x, why = null) {
    const mc = m && !m.clientId && m.mintedClient && typeof m.mintedClient === 'object' && typeof m.mintedClient.id === 'string' && m.mintedClient.id ? m.mintedClient : null;
    if (!mc) return null;
    let sec = null, locked = false;
    try { sec = typeof mc.sealed === 'string' && mc.sealed ? x._dec(mc.sealed) : null; } catch (e) { sec = null; locked = /vault_locked/.test(String((e && e.reason) || '')); }
    if (typeof sec === 'string' && sec) return { clientId: mc.id, clientSecret: sec };
    if (locked) { if (why) { why.locked = true; why.id = mc.id; } return null; }
    MountManager.sayMinted(m, mc.id, null, true);
    return null;
  }
  /** B-e40d: a running Gmail worker's READER of its record's minted client — read at EACH refresh (a client adopted while the
   *  worker runs is used at once). The copy it last opened is held ON THE WORKER (in this closure — as the worker holds its
   *  token), so a locked vault stops no running worker; it is used only while the record still names that client. */
  static mintedReader(x, id) {
    let held = null;
    return () => {
      const why = {};
      const r = MountManager.mintedOf(x._state.mounts.find((y) => y.id === id), x, why);
      if (r) { held = r; return r; }
      return why.locked && held && held.clientId === why.id ? held : null;
    };
  }
  /** The export carries the minted client like the record's other secrets (plaintext — the caller seals the bundle under the
   *  export passphrase); the import seals it again under this instance's key (_mintedImport). */
  static _mintedExport(m, x) {
    const mc = MountManager.mintedOf(m, x);
    return mc ? { id: mc.clientId, key: (m.mintedClient && m.mintedClient.key) || null, secret: mc.clientSecret } : undefined;
  }
  static _mintedImport(rec, mc, x) {
    if (!rec || rec.clientId || !['drive', 'gmail'].includes(rec.type) || !mc || typeof mc.id !== 'string' || !mc.id || mc.id.length > 300 || typeof mc.secret !== 'string' || !mc.secret || mc.secret.length > 500) return false;
    rec.mintedClient = { id: mc.id, key: rec.clientPreset || null, sealed: x._enc(mc.secret) };
    x._save();
    x.clientSwapCheck?.().catch(() => { });   // B-e40d: a restored mount on a replaced client is said
    return true;
  }
  /** THE CLIENT A REFRESH USES for a preset-backed record: the preset's values while they name the client the token was
   *  minted under (a rotated SECRET is the preset's — it reaches every mount, as before); the MINTED client when the preset
   *  under the key now names ANOTHER client, or is gone (the 2026-10-23 fleet outage: the presets were replaced under the
   *  same keys and every refresh was refused for hours); a token saved before this rule names none — the preset's. */
  static refreshClient(m, x) {
    const pc = MountManager._driveClient(m);
    const mc = MountManager.mintedOf(m, x);
    if (mc && (!pc || String(pc.clientId) !== mc.clientId)) { MountManager.sayMinted(m, mc.clientId, pc && pc.clientId); return { ...mc, minted: true }; }
    return pc;
  }
  /** Said ONCE per record and pair (the hub's log, the mount BY ITS ID — B-ae8c, 主开发 r11999: never the name a person lent it): the
   *  preset under its key now names another client (or none), so this mount
   *  keeps the client its token was minted under — re-authorize it to move it (deploy/README.md: before deleting a replaced client). */
  static sayMinted(m, minted, preset, unreadable = false) {
    const k = `${m && m.id}|${minted}|${unreadable ? 'unreadable' : preset || '-'}`;
    const said = MountManager._mintedSaid || (MountManager._mintedSaid = new Set());
    if (said.has(k)) return;
    said.add(k);
    const kw = m && m.clientPreset ? `preset «${m.clientPreset}»` : 'instance\'s default preset';
    if (unreadable) { console.log(`[mounts] ${m && m.id}: the sealed copy of the client its token was minted under (${String(minted).slice(0, 12)}…) cannot be opened — it refreshes with the ${kw}; re-authorize it`); return; }
    console.log(`[mounts] ${m && m.id}: the ${kw} ${preset ? 'now names another OAuth client' : 'is gone'} — this mount keeps the client its token was minted under (${String(minted).slice(0, 12)}…); re-authorize it to move it`);
  }
  /** B-e40d's remainder — THE CLIENT-SWAP NOTICE (B-166e part 2's shape, for the storage mounts). Per preset key: the client
   *  in force (`to` — the preset under the key, '' when it is withdrawn: nothing is said then, the mounts keep their minted
   *  client and the hub's log names them) and the mounts still on ANOTHER client — holders (no parent; a submount refreshes
   *  through its parent) whose row takes a minted client, with no own client, that NAME a minted client other than `to`. A
   *  record that names none (from before the rule, not proven yet) is not counted. Plaintext ids only: no vault is asked.
   *  → [{ key, preset (its label, else its key), to, need: [{ id, name }] }]. */
  clientSwapFacts() {
    const groups = new Map();
    for (const m of this._state.mounts) {
      if (!m || m.parentId || m.clientId || !rowFor(this, m).mintedClient?.(m)) continue;
      // the key the record RESOLVES to (no key: the single / default preset — the same one as an explicit key for it: ONE group)
      const pc = MountManager._driveClient({ clientPreset: m.clientPreset || null });
      const key = m.clientPreset || (pc && pc.key) || '';
      let g = groups.get(key);
      if (!g) { g = { key, preset: (pc && (pc.label || pc.key)) || key, to: pc && pc.clientId ? String(pc.clientId) : '', need: [] }; groups.set(key, g); }
      const minted = m.mintedClient && typeof m.mintedClient.id === 'string' ? m.mintedClient.id : '';
      if (g.to && minted && minted !== g.to) g.need.push({ id: m.id, name: MountManager.lentName(m) || m.id });
    }
    return [...groups.values()];
  }
  /** Say it now: the facts → the producer (`onClientSwaps`, wired to src/server/mount-for-you.js clientSwaps) → the memos it
   *  hands back (`_state.clientSwaps` — WHAT WAS SAID per key, B-166e's memo), saved when they changed. One check running, at
   *  most one queued (a burst coalesces — no timer). Asked at the boot, a presets reload, and every door that changes who is
   *  counted (a token saved, a client adopted, a record removed or imported). */
  clientSwapCheck() {
    if (this._swapQueued) return this._swapQueued;
    const run = (this._swapChain || Promise.resolve()).then(() => { this._swapQueued = null; return this._clientSwapCheckNow(); });
    this._swapQueued = run;
    this._swapChain = run.catch(() => { });
    return run;
  }
  _clientSwapCheckNow() {
    if (typeof this.onClientSwaps !== 'function') return;
    if (this._hold.held()) return;   // B-f276 family unit 2 (the census's MS2): held, its facts read EMPTY — nothing filed, redrawn or closed; the lift runs the check
    const was = this._state.clientSwaps && typeof this._state.clientSwaps === 'object' && !Array.isArray(this._state.clientSwaps) ? this._state.clientSwaps : {};
    const next = this.onClientSwaps(this.clientSwapFacts(), was);
    if (next && typeof next === 'object' && JSON.stringify(next) !== JSON.stringify(was)) { this._state.clientSwaps = next; this._save(); }
  }
  /** (`sealed`, not «…Enc»: in a mount record a «…Enc» name is a secret a PERSON writes in a page field — the convention
   *  test-write-only-secrets holds every one of them to; the minted secret is the hub's own — no page field, never in config
   *  or the list (test-mounts-oauth §4); the owner's export carries it like the record's other secrets (_mintedExport).)
   *  B-e40d: ADOPT the client a proven-good refresh used — a token no flow of this hub minted names none (its first good
   *  refresh adopts it, as B-166e's channel accounts do), and a secret rotated under the SAME client follows into the sealed
   *  copy (never a stale one). The minted client is the truth: a refresh under ANOTHER id never re-names it. Preset-backed
   *  Drive / Gmail records only (written on the credential holder — a child's token is its parent's). → whether it wrote. */
  _adoptClient(rec, used) {
    const holder = rec && rec.parentId ? this._state.mounts.find((x) => x.id === rec.parentId) : rec;
    const ruled = !!(holder && rowFor(this, holder).mintedClient?.(holder));   // the record's ROW declares it takes a minted client
    if (!holder || holder.clientId || !ruled || !used || !used.clientId || !used.clientSecret) return false;
    const mc = holder.mintedClient && typeof holder.mintedClient === 'object' ? holder.mintedClient : null;
    if (mc && mc.id !== String(used.clientId)) return false;
    let same = false; try { same = !!mc && this._dec(mc.sealed) === String(used.clientSecret); } catch { same = false; }
    if (same) return false;
    holder.mintedClient = { id: String(used.clientId), key: holder.clientPreset || null, sealed: this._enc(String(used.clientSecret)) };
    this._save();
    this.clientSwapCheck().catch(() => { });   // B-e40d: a mount that names its client now is counted
    return true;
  }
  /** B-e40d: a backend probe ANSWERED (rclone listed) while the token ITS env carried was SPENT — rclone refreshed it with the
   *  client that SAME env carried: adopt that one, never a client worked out again after the run (a preset swapped during the
   *  probe is not recorded), and only while the record still holds the token the probe ran with. → whether it wrote. */
  _adoptProbed(m, env) {
    try {
      let t = null; try { t = JSON.parse(String((env && env.RCLONE_CONFIG_VS_TOKEN) || '')); } catch { t = null; }
      const e = t ? (typeof t.expiry === 'number' ? t.expiry : Date.parse(t.expiry || '') || 0) : 0;
      if (!t || !t.refresh_token || !(e > 0 && e < Date.now() - 60e3)) return false;
      // the RECORD that holds the token: a submount's parent — never _connOf's merged copy, which no write reaches
      const holder = m && m.parentId ? this._state.mounts.find((x) => x.id === m.parentId) : m;
      let cur = null; try { const se = MountManager._sealedTokenOf(holder); cur = se ? MountManager._rtOf(this._dec(se)) : null; } catch { cur = null; }
      if (cur !== t.refresh_token) return false;
      return this._adoptClient(holder, { clientId: env.RCLONE_CONFIG_VS_CLIENT_ID, clientSecret: env.RCLONE_CONFIG_VS_CLIENT_SECRET });
    } catch { return false; }
  }

  static _driveMode(v) {
    return ['mydrive', 'shared-with-me', 'shared-drive'].includes(v) ? (v === 'mydrive' ? null : v) : null;
  }

  /** List the Shared Drives visible to a drive credential — the picker data
   *  for driveMode:'shared-drive'. Accepts an existing record id OR a
   *  transient {token, clientId, clientSecret} (the add-dialog case, before
   *  any record exists). Runs `rclone backend drives` with the same env
   *  _rcloneFor builds. */
  listSharedDrives({ id, token, clientId, clientSecret, clientPreset } = {}) {
    let env;
    if (id) {
      const m = this._connOf(this._get(id));
      if (!rowFor(this, m).sharedDrives) throw new Error('not a Google Drive record');
      ({ env } = this._rcloneFor(m));
    } else {
      if (!token) throw new Error('token required');
      let tok = String(token).trim();
      const jm = tok.match(/\{[\s\S]*\}/); if (jm) tok = jm[0];
      JSON.parse(tok); // validate
      env = rcloneEnv({ RCLONE_CONFIG_VS_TYPE: 'drive', RCLONE_CONFIG_VS_TOKEN: tok, RCLONE_CONFIG_VS_SCOPE: 'drive' });
      let cid = clientId, csec = clientSecret;
      if (!cid) { const pc = MountManager.pickerClient(this, tok, clientPreset); if (pc) { cid = pc.clientId; csec = pc.clientSecret; } }   // B-e40d: its sign-in's client after a swap
      if (cid) { env.RCLONE_CONFIG_VS_CLIENT_ID = cid; if (csec) env.RCLONE_CONFIG_VS_CLIENT_SECRET = csec; }
    }
    return new Promise((resolve, reject) => {
      execFile(this.rcloneBin(), ['backend', 'drives', 'VS:'], { env, timeout: 30000, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
        if (err) progLost(this, err);
        if (err) return reject(new Error(causeLines((stderr || err.message || '').toString().trim().split('\n')).join('\n').slice(0, 300)));
        try {
          const list = JSON.parse(String(stdout));
          resolve(list.map((d) => ({ id: d.id, name: d.name })));
        } catch { reject(new Error('unexpected rclone output')); }
      });
    });
  }

  /** Labels picker data — by existing record id (decrypt its creds) or a
   *  transient token from the add dialog. */
  listGmailLabels({ id, token, clientId, clientSecret, clientPreset } = {}) {
    if (id) {
      const m = this._get(id);
      if (!rowFor(this, m).labels) throw new Error('not a Gmail record');
      return this.gmail.listLabels({
        token: this._dec(m.tokenEnc),
        clientPreset: m.clientPreset || null,
        clientId: m.clientId || null,
        clientSecret: m.clientSecretEnc ? this._dec(m.clientSecretEnc) : null,
        id, name: MountManager.lentName(m) || id, minted: MountManager.mintedOf(m, this),   // B-e40d: a labels read that refreshed adopts too
      });
    }
    if (!token) throw new Error('token required');
    return this.gmail.listLabels({ token: String(token).trim(), clientId, clientSecret, clientPreset, minted: MountManager.signInOf(this, String(token).trim()) });   // B-e40d: its sign-in's client after a swap
  }

  _mountGmail(id) {
    const m = this._get(id);
    const dir = this.pathOf(m);
    fs.mkdirSync(dir, { recursive: true });
    this.gmail.start({
      id, dir,
      token: this._dec(m.tokenEnc),
      clientPreset: m.clientPreset || null,
      clientId: m.clientId || null,
      clientSecret: m.clientSecretEnc ? this._dec(m.clientSecretEnc) : null,
      // B-e40d: the client its token was minted under (gmail-sync uses it when the preset under the key names another) — read
      // AT EACH REFRESH, never a copy taken at start: a client adopted while this worker runs is the one its next refresh uses
      name: MountManager.lentName(m) || id, minted: MountManager.mintedReader(this, id), ready: () => dataAnswers(this),
      syncCount: m.syncCount, labelIds: m.labelIds, query: m.query, groupBy: m.groupBy,
    });
    m.desired = 'mounted';
    this._errors.delete(id);
    this._save();
    this._notify();
    // learn the account email on first sync (worker fills it async)
    setTimeout(() => {
      const st = this.gmail.status(id);
      if (st?.email && !m.email) { m.email = st.email; this._save(); this._notify(); }
    }, 15000).unref?.();
    return true;
  }

  // OAuth cloud backends that authorize through rclone's loopback flow — the
  // union of "native type" (drive/onedrive) and the generic friendly layer.
  static OAUTH_BACKENDS = ['drive', 'onedrive', 'dropbox', 'box', 'pcloud', 'yandex', 'premiumizeme', 'sharefile', 'hidrive', 'jottacloud'];

  // Generic friendly layer (2.137.1, B-2bbf): OAuth clouds that need nothing
  // beyond a token + optional folder. One `cloud` record type + this registry
  // covers them all — adding a provider is ONE line here + one UI option.
  static CLOUD_BACKENDS = {
    dropbox: { label: 'Dropbox' },
    box: { label: 'Box' },
    pcloud: { label: 'pCloud' },
    yandex: { label: 'Yandex Disk' },
    jottacloud: { label: 'Jottacloud' },
    hidrive: { label: 'HiDrive' },
  };

  // A server restart mid-auth orphans the non-detached `rclone authorize`
  // child (idle until the OAuth callback → no SIGPIPE) still holding the fixed
  // loopback port 53682 — every later auth then fails to bind and dies with
  // "did not produce an auth URL" until someone kills it by hand. Sweep
  // leftovers by exact /proc cmdline match (the _killMountDaemon pattern)
  // before each spawn; our own live child is nulled by cancelDriveAuth first.
  // B-e783: off the loop — the same walk asked for an rclone AUTHORIZE (its argv), each kill re-checked and through
  // PI.signalIdentity; non-Linux: no /proc — [] (the orphan clears with the machine)
  async _killOrphanAuthorize() {   // silent, as the release's
    const o = this._procOpts || {}, hit = [];
    let ids = []; try { ids = (await this._walk({ authorize: true })).ids; } catch (e) { ids = (e && e.partial) || []; }
    for (const id of ids) {
      const r = PI.signalIdentity(id, 'SIGKILL', { ...(o.procRoot ? { procRoot: o.procRoot } : {}), ...(o.kill ? { kill: o.kill } : {}), what: 'an orphaned rclone authorize' });
      if (r.ok) hit.push(id.pid);
    }
    return hit;
  }

  /** B-e23d: a sign-in's OAuth client as the authorize child's ENVIRONMENT, never its arguments (a process listing shows every
   *  argument for the sign-in's minutes). rclone reads a backend's options from `RCLONE_<prefix>_<option>`, the prefix its
   *  backend's name, into the same config its old two positional words filled (fs/config/authorize.go → fs.ConfigMap, v1.76.1;
   *  measured on the pinned binary: test-channel-api-rclone ⑪d) → { name: value } for rcloneEnv's `add` */
  static authorizeClientEnv(backend, clientId, clientSecret) {
    const at = 'RCLONE_' + String(backend).toUpperCase().replace(/[^A-Z0-9]/g, '_') + '_';
    return { [at + 'CLIENT_ID']: String(clientId), [at + 'CLIENT_SECRET']: String(clientSecret) };
  }

  /** The wait for the authorize child's consent address (r14358: a constant the suites can shorten — the stand-in prints none) */
  static AUTH_URL_WAIT_MS = 15000;
  /** rclone's own sign-in port, a constant of the program (lib/oauthutil bindPort; no option names another) — a static so a suite can stand its stand-in elsewhere */
  static AUTH_PORT = 53682;
  /** B-4893: rclone's own words when that port was not open to it, how often one press starts it again, how long it waits for the number */
  static AUTH_PORT_TAKEN = /bind: address already in use/i;
  static AUTH_AGAIN_MAX = 3;
  static AUTH_PORT_WAIT_MS = 8000;
  static authPortRefusal(who, port) {   // B-4893: who has the number, said as it is — never «another sign-in» for a connection
    if (who && who.listening) return MW.refusal('sign_in_port_listening', { port });
    if (who && who.connections.length) return MW.refusal('sign_in_port_connection', { port, peer: who.connections[0] });
    return MW.refusal(who && who.ended ? 'sign_in_port_ending' : 'sign_in_port_taken', { port });
  }

  async startDriveAuth({ backend = 'drive', clientId, clientSecret, clientPreset } = {}) {
    if (!MountManager.OAUTH_BACKENDS.includes(backend)) throw MW.refusal('sign_in_kind_refused', { backend: String(backend).slice(0, 40) });   // B-e23d r14358 (A): THE CLOSED CHECK — the backend is the command's second word and the middle of a variable's name: only the class's own sign-in kinds, refused by name BEFORE anything is started or cancelled (a dash-led word would be the tool's option)
    this.cancelDriveAuth();
    const gen = this._driveAuthGen;
    await this._killOrphanAuthorize();   // B-e783: the orphans are gone BEFORE the spawn (the authorize port)
    // r2: a Cancel, or a newer press, while the sweep ran — that one decides; this press spawns nothing
    if (gen !== this._driveAuthGen) return { error: 'the sign-in was cancelled or started again' };
    this._driveAuthPreset = clientPreset || null;
    // `rclone authorize "<backend>"`, its client in the child's ENVIRONMENT (B-e23d). For drive, no explicit
    // client falls back to the instance-preset client (VIBESPACE_GDRIVE_*);
    // other backends use their own custom client or rclone's built-in.
    const authArgs = ['authorize', backend];
    if (!clientId && PROVIDERS.rows.some((r) => r.rcloneType === backend && r.presetClient)) {   // the backend's row resolves preset clients
      const pc = MountManager._driveClient({ clientPreset: this._driveAuthPreset || null });
      if (pc) { clientId = pc.clientId; clientSecret = pc.clientSecret; }
    }
    const authEnv = clientId && clientSecret ? MountManager.authorizeClientEnv(backend, clientId, clientSecret) : {};
    authArgs.push('--auth-no-open-browser');
    // B-e40d: the client this sign-in mints under — a token saved from it names THAT client (MountManager.mintClientOf)
    const st = { child: null, url: null, token: null, error: null, buf: '', startedAt: Date.now(), client: clientId && clientSecret ? { clientId: String(clientId), clientSecret: String(clientSecret) } : null };
    this._driveAuth = st;
    const localRe = new RegExp(`http://127\\.0\\.0\\.1:${MountManager.AUTH_PORT}/auth\\?state=[\\w-]+`);
    const onData = (d) => {
      st.buf += d.toString();
      // rclone prints a LOCAL redirector URL (http://127.0.0.1:53682/auth?state=…)
      // that 302s to the real Google consent URL — resolve it server-side so a
      // user on ANOTHER machine gets a link that actually works.
      const m = st.buf.match(localRe);
      if (m && !st.localUrl) {
        st.localUrl = m[0];
        execFile('curl', ['-s', '-o', '/dev/null', '-w', '%{redirect_url}', st.localUrl], { timeout: 10000 },
          (err, stdout) => { if (!err && String(stdout).startsWith('http')) st.url = String(stdout).trim(); else st.url = st.localUrl; });
      }
      // token JSON is printed between marker lines on stdout
      const tok = st.buf.match(/--->\s*(\{[\s\S]*?\})\s*<---/);
      if (tok) { st.token = tok[1]; try { st.child.kill(); } catch {} }
    };
    const begin = () => {
      const child = spawn(this.rcloneBin(), authArgs, { env: rcloneEnv(authEnv), stdio: ['ignore', 'pipe', 'pipe'] });
      st.child = child; st.portTaken = false;
      child.on('error', (e) => progLost(this, e));
      child.on('error', (e) => console.warn(`[mounts] the drive sign-in's rclone could not be started: ${(e && e.code) || e}`));   // ckpt61 cure 2: the hub survives a start that fails (the road's own failure words owed: the next unit)
      child.stdout.on('data', onData);
      child.stderr.on('data', onData);
      child.on('close', () => { st.portTaken = !st.localUrl && MountManager.AUTH_PORT_TAKEN.test(st.buf); });   // B-4893: it ended because its port was not open
    };
    // B-4893: rclone could not open its port. Our own connection there is given back, another program's short one is waited
    // for, then rclone is started again BY ITSELF; a number that stays taken is said by name — and nothing of it is touched
    const beginAgain = async () => {
      const r = await LS.openFor(MountManager.AUTH_PORT, { waitMs: MountManager.AUTH_PORT_WAIT_MS, stop: () => gen !== this._driveAuthGen });
      if (gen !== this._driveAuthGen) return false;
      if (!r.open) { this.cancelDriveAuth(); throw MountManager.authPortRefusal(r.who, MountManager.AUTH_PORT); }
      if (r.moved) console.log(`[mounts] a connection of this hub had the sign-in port ${MountManager.AUTH_PORT} — it was ended and the sign-in starts again`);
      st.buf = ''; begin(); return true;
    };
    begin();
    // safety: kill after 10 minutes
    st.timer = setTimeout(() => this.cancelDriveAuth(), 10 * 60 * 1000);
    st.timer.unref?.();
    return new Promise((resolve, reject) => {
      let t0 = Date.now(), again = 0;
      const tick = () => {
        if (st.url) return resolve({ url: st.url });
        if (st.portTaken && again++ < MountManager.AUTH_AGAIN_MAX) { st.portTaken = false; return void beginAgain().then((go) => { if (!go) return resolve({ error: 'the sign-in was cancelled or started again' }); t0 = Date.now(); tick(); }, reject); }
        if (Date.now() - t0 > MountManager.AUTH_URL_WAIT_MS) return resolve({ error: 'rclone did not produce an auth URL: ' + signInTail(st.buf) });
        setTimeout(tick, 200);
      };
      tick();
    });
  }

  /**
   * Re-authorize an EXISTING Drive-backed mount/credential whose token died
   * (Google invalid_grant — revoked/expired). Runs the same guided flow with
   * the mount's OWN OAuth client (if it has one; rclone's built-in otherwise)
   * so the minted token matches the client that will use it.
   */
  startDriveAuthForMount(id) {
    const m = this._connOf(this._get(id));
    const row = rowFor(this, m);   // the row says which client re-signs it in (its own, a preset, rclone's)
    if (!row.reauthClient) throw new Error('Not an OAuth cloud connection');
    return this.startDriveAuth(row.reauthClient(m, this));
  }

  /** Write a freshly minted token back into a Drive-backed record + remount. */
  // rclone's onedrive backend REFUSES to create the fs without drive_id +
  // drive_type in config (the cryptic "if you are upgrading from older
  // versions of rclone" error) — its interactive `rclone config` resolves
  // them via Microsoft Graph, so our guided flow must do the same (2.268.8,
  // real local report: every FRESH native OneDrive add failed at first
  // connect; imported rclone.conf records only worked because the conf
  // already carried both).
  static GRAPH_BASE = { global: 'https://graph.microsoft.com', us: 'https://graph.microsoft.us', de: 'https://graph.microsoft.de', cn: 'https://microsoftgraph.chinacloudapi.cn' };
  async _resolveOneDriveDrive(m) {
    let tok;
    try { tok = JSON.parse(this._dec(m.tokenEnc)); } catch { throw new Error('OneDrive token unreadable — re-run the sign-in'); }
    const base = MountManager.GRAPH_BASE[m.region || 'global'] || MountManager.GRAPH_BASE.global;
    const r = await fetch(base + '/v1.0/me/drive', { headers: { Authorization: `Bearer ${tok.access_token || ''}` }, signal: AbortSignal.timeout(15000) });
    if (r.status === 401) throw new Error('OneDrive token expired before the drive could be resolved — sign in again ("Re-authorize OneDrive…" in the edit dialog)');
    if (!r.ok) throw MW.refusal('onedrive_lookup_failed', { status: r.status });
    const d = await r.json().catch(() => null);
    if (!d?.id) throw new Error('OneDrive drive lookup returned no drive id');
    m.driveId = String(d.id);
    m.driveType = d.driveType || m.driveType || 'personal';
  }

  //
  // `client` (D2 of docs/design-integrations-per-account.zh.md — switching a
  // record's OAuth client IS a re-authorization): the client the token was
  // minted under, `{clientPreset}` or `{clientId, clientSecret}`, written
  // TOGETHER with the token so a record never holds a new client beside the
  // old token (the silent edit that ended in `invalid_client` at the next
  // refresh). Google Drive records only — Gmail's switch lands through its
  // PATCH, which already writes the preset and the token in one save. The
  // two forms exclude each other because the custom id wins at resolve
  // (`_driveClient`): a preset beside a leftover custom id would mint under
  // the preset and refresh under the custom client.
  async applyDriveToken(id, token, client = null) {
    const rec = this._get(id);
    // token may target a child's parent credential — write where the token lives
    const holder = rec.parentId ? this._get(rec.parentId) : rec;
    let tok = String(token).trim();
    const jm = tok.match(/\{[\s\S]*\}/); if (jm) tok = jm[0];
    JSON.parse(tok); // validate
    // The client must NAME itself (integrations r1): `{clientPreset:'<k>'}`,
    // `{clientPreset:''}` (= the built-in, chosen explicitly) or
    // `{clientId, clientSecret}`. An object naming neither (`{}`, a secret
    // alone) or a non-object used to read as "built-in" / be ignored — a
    // caller that dropped the field by mistake silently downgraded the
    // record beside a token minted elsewhere.
    if (client != null && (typeof client !== 'object' || Array.isArray(client)
        || (!Object.prototype.hasOwnProperty.call(client, 'clientPreset') && !String(client.clientId || '').trim()))) {
      throw new Error('client must name a preset ("" = built-in) or a custom id + secret');
    }
    if (client && typeof client === 'object') {
      if (!rowFor(this, holder).presetClient?.reauthSwitch) throw new Error('Switching the OAuth client with a new sign-in is only for Google Drive records');
      const cid = String(client.clientId || '').trim();
      if (cid && !client.clientSecret) throw new Error('A custom OAuth client needs its client secret too');
      if (cid) { holder.clientId = cid; holder.clientSecretEnc = this._enc(String(client.clientSecret)); holder.clientPreset = null; }
      else { holder.clientPreset = client.clientPreset ? String(client.clientPreset) : null; holder.clientId = null; holder.clientSecretEnc = null; }
    }
    // OneDrive + generic cloud backends re-auth through the same dialog —
    // rejecting them here left the edit-dialog button dead for those types.
    const hrow = rowFor(this, holder);   // the row stores the token where its record keeps it
    if (!hrow.writeToken) throw new Error('Not an OAuth cloud connection');
    hrow.writeToken(holder, tok, this);
    const owed = (this._signInOwed ??= new Set()), there = () => this._state.mounts.some((x) => x.id === holder.id);
    try { this._save({ now: true, why: 'a Drive sign-in' }); await this._landed('a Drive sign-in'); }   // B-574d S-mounts: awaited — its follow-up and bounce come after it
    catch (e) {   // 主开发 r19169: SAVED IN MEMORY, NOT ON DISK (the drive with the hub's data does not answer): what follows runs as it lands, once. The sweep starts no storage whose row says that its sign-in is over, so it stayed off with a new one until a press
      if (!owed.has(holder.id) && this._hold.writable('a storage change')) { owed.add(holder.id); this._afterSave(() => { if (owed.delete(holder.id) && there()) this._signedIn(holder, hrow).catch(() => { }); }, 'a Drive sign-in'); }
      throw e;
    }
    owed.delete(holder.id);
    if (!there()) throw MW.refusal('storage_removed_meanwhile');   // R2 (r12289 S2): removed (another page) while its landing waited — said by name; no follow-up, nothing bounced
    await this._signedIn(holder, hrow);
    return holder.id;
  }
  /** What follows a new sign-in that is on disk: the row's own follow-up, and each storage that reads it connected anew, where it is wanted by then */
  async _signedIn(holder, hrow) {
    this._notify();
    if (hrow.afterToken) await hrow.afterToken(holder, this);   // the row's follow-up (OneDrive resolves its drive now)
    if (this._kindOf(holder) === 'credential') { for (const c of this._childrenOf(holder.id)) await this._bounce(c); }
    else {
      await this._bounce(holder);
      // r16266: a folder under a connected storage reads the sign-in that storage keeps; one whose own row waits for it is started by nobody else, one that works is left alone
      for (const c of this._childrenOf(holder.id)) if (this._authRefused(c)) await this._bounce(c);
    }
  }

  driveAuthStatus() {
    const st = this._driveAuth;
    if (!st) return { active: false };
    return { active: !st.token, url: st.url, token: st.token, error: st.error };
  }

  /** Remote-deployment fallback: forward the pasted redirect URL to rclone's listener. */
  async forwardDriveCallback(pastedUrl) {
    const st = this._driveAuth;
    if (!st) throw new Error('no authorization in progress');
    let u;
    try { u = new URL(String(pastedUrl).trim()); } catch { throw new Error('paste the full URL from the browser address bar'); }
    if (!u.searchParams.get('code')) throw new Error('that URL has no ?code= — paste the address the browser showed AFTER approving');
    await new Promise((resolve, reject) => {
      execFile('curl', ['-fsS', '-o', '/dev/null', `http://127.0.0.1:${MountManager.AUTH_PORT}${u.pathname}${u.search}`], { timeout: 20000 },
        (err, _o, stderr) => err ? reject(new Error('forward failed: ' + (stderr || err.message).slice(0, 150))) : resolve());
    });
    // token appears on rclone stdout momentarily
    const t0 = Date.now();
    return new Promise((resolve, reject) => {
      const tick = () => {
        if (st.token) return resolve({ token: st.token });
        if (st.error) return reject(new Error(st.error));
        if (Date.now() - t0 > 20000) return reject(new Error('rclone did not return a token: ' + signInTail(st.buf)));
        setTimeout(tick, 250);
      };
      tick();
    });
  }

  cancelDriveAuth() {
    this._driveAuthGen = (this._driveAuthGen || 0) + 1;   // B-e783 r2: a press still sweeping its orphans spawns nothing
    const st = this._driveAuth;
    if (st) { clearTimeout(st.timer); try { st.child.kill(); } catch {} }
    if (st && st.token) require('./gmail-sync').keepSignIn((this._driveSignIns ||= new Map()), st);   // B-e40d: a later Save still names its client
    this._driveAuth = null;
  }

  // ── Minting (mc service account → STS AssumeRole fallback) ──

  /** B-323e: is `mc` there? Asked of THE STARTER and kept (`_toolKnown`) — never a fork of the hub per Storage-panel read.
   *  The panel's read answers null when the starter gave no answer. A SHARE'S ACT (`act: true` — a mint, a revoke) never reads «no answer» as «no mc»: it asks afresh (a kept no is not
   *  enough), and when the starter gives no answer it asks the old way, once (a revoke that skipped `mc` would leave a
   *  never-expiring key alive; a mint would make a 7-day link the panel did not promise). */
  async mcAvailable({ act = false } = {}) {
    const v = await this._toolKnown('mc', 'mc', ['--version'], 10000, { fresh: act });
    if (!act) return v;   // the panel's read: true · false · null («don't know» — the panel then says neither «expires» nor «stays valid»)
    if (v !== null) return v === true;
    return new Promise((resolve) => execFile('mc', ['--version'], { timeout: 30000 }, (err) => resolve(!err)));
  }

  _sharePolicy(bucket, prefix, mode) {
    const objRes = `arn:aws:s3:::${bucket}${prefix ? '/' + prefix : ''}/*`;
    const actions = mode === 'rw'
      ? ['s3:GetObject', 's3:PutObject', 's3:DeleteObject', 's3:ListMultipartUploadParts', 's3:AbortMultipartUpload']
      : ['s3:GetObject'];
    return {
      Version: '2012-10-17',
      Statement: [
        // GetBucketLocation must be condition-free — MinIO rejects s3:prefix on it
        { Effect: 'Allow', Action: ['s3:GetBucketLocation'], Resource: [`arn:aws:s3:::${bucket}`] },
        {
          Effect: 'Allow', Action: ['s3:ListBucket'],
          Resource: [`arn:aws:s3:::${bucket}`],
          ...(prefix ? { Condition: { StringLike: { 's3:prefix': [`${prefix}/*`, prefix] } } } : {}),
        },
        { Effect: 'Allow', Action: actions, Resource: [objRes] },
      ],
    };
  }

  /**
   * Mint a down-scoped credential for bucket/prefix in the given mode using
   * the OWNER credential (my-storage env or an existing mount's key).
   */
  async mintShare({ name, endpoint, bucket, prefix, mode, ownerAccessKey, ownerSecretKey, expiryDays }) {
    this._hold.refuse('making a share');
    prefix = String(prefix || '').replace(/^\/+|\/+$/g, '');
    const policy = this._sharePolicy(bucket, prefix, mode);
    let cred, method;
    if (await this.mcAvailable({ act: true })) {
      cred = await this._mintViaMc({ endpoint, ownerAccessKey, ownerSecretKey, policy, name });
      method = 'service-account';
    } else {
      cred = await this._mintViaSts({ endpoint, ownerAccessKey, ownerSecretKey, policy, expiryDays });
      method = 'sts';
    }
    const share = {
      id: 'shr-' + crypto.randomBytes(4).toString('hex'),
      name: String(name || 'share').slice(0, 60),
      endpoint, bucket, prefix, mode, method,
      accessKey: cred.accessKey,
      expiresAt: cred.expiresAt || null,
      createdAt: Date.now(),
    };
    this._state.shares.push(share);
    this._save({ now: true, why: 'a share minted' });
    const link = this.buildShareLink({ ...share, secretKey: cred.secretKey, sessionToken: cred.sessionToken });
    return { share, link };
  }

  // Which mounts can mint an S3 share: full-credential S3 mounts (not an
  // imported down-scoped share, not a session-token STS credential).
  canShareFromMount(m) {
    m = this._connOf(m); // a child mount shares with its credential's keys
    return !!rowFor(this, m).s3Share && !!m.secretKeyEnc && !m.sessionTokenEnc && m.origin !== 'imported';
  }

  async mintShareFromMount(mountId, { folder, mode, name, expiryDays }) {
    const rec = this._get(mountId);
    if (!this.canShareFromMount(rec)) throw new Error('This connection can’t create share links (only your own S3 storage can).');
    const m = this._connOf(rec);
    const prefix = [m.prefix, folder].filter(Boolean).join('/').replace(/\/+/g, '/').replace(/^\/+|\/+$/g, '');
    return this.mintShare({
      name: name || m.name, endpoint: m.endpoint, bucket: m.bucket, prefix,
      mode: mode === 'rw' ? 'rw' : 'ro',
      ownerAccessKey: m.accessKey, ownerSecretKey: this._dec(m.secretKeyEnc), expiryDays,
    });
  }

  _mcEnv(endpoint, ak, sk) {
    const u = new URL(endpoint);
    return { ...process.env, MC_HOST_vsshare: `${u.protocol}//${ak}:${sk}@${u.host}` };
  }

  _mintViaMc({ endpoint, ownerAccessKey, ownerSecretKey, policy, name }) {
    const env = this._mcEnv(endpoint, ownerAccessKey, ownerSecretKey);
    const policyFile = path.join(os.tmpdir(), `vs-policy-${crypto.randomBytes(4).toString('hex')}.json`);
    fs.writeFileSync(policyFile, JSON.stringify(policy), { mode: 0o600 });
    const tryCmd = (args) => new Promise((resolve, reject) => {
      execFile('mc', args, { env }, (err, stdout, stderr) => {
        if (err) return reject(new Error(stderr || stdout || String(err)));
        resolve(stdout);
      });
    });
    // modern syntax first, legacy fallback
    const run = async () => {
      let out;
      try {
        out = await tryCmd(['admin', 'accesskey', 'create', 'vsshare/', '--policy', policyFile, '--name', name || 'vibespace-share', '--json']);
      } catch {
        out = await tryCmd(['admin', 'user', 'svcacct', 'add', 'vsshare', ownerAccessKey, '--policy', policyFile, '--json']);
      }
      const j = JSON.parse(out.trim().split('\n').pop());
      const accessKey = j.accessKey || j.svcaccAccessKey || j.serviceAccount?.accessKey;
      const secretKey = j.secretKey || j.svcaccSecretKey || j.serviceAccount?.secretKey;
      if (!accessKey || !secretKey) throw new Error('mc returned no credential: ' + out.slice(0, 200));
      return { accessKey, secretKey };
    };
    return run().finally(() => { try { fs.unlinkSync(policyFile); } catch {} });
  }

  // ── Direct CephFS subtree sharing (bypasses the WebDAV proxy) ──
  // Same-cluster instances mount a shared My-storage subfolder via the KERNEL
  // ceph client (full flash bandwidth) instead of relaying every byte through
  // the source instance's Node process. A cluster-side minter (ceph-mint,
  // holds ceph admin) issues a PATH-SCOPED cephx key on demand; the link
  // embeds it, the receiver adds a normal `cephfs` mount. Env-gated: absent
  // the minter, the row keeps only the WebDAV bridge.
  cephMintAvailable() { return !!(process.env.VIBESPACE_CEPHMINT_URL && process.env.VIBESPACE_CEPHMINT_TOKEN); }
  canCephShare(m) { return !!m && !!rowFor(this, m).cephShare && this.cephMintAvailable(); }

  async _mintCall(path, body) {
    const url = process.env.VIBESPACE_CEPHMINT_URL.replace(/\/+$/, '') + path;
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(url, { method: 'POST', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.VIBESPACE_CEPHMINT_TOKEN },
        body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || ('mint service ' + r.status));
      return j;
    } finally { clearTimeout(t); }
  }

  /** Mint a path-scoped key for a subfolder of a cephfs mount → share link. */
  async mintCephShare(id, { subpath = '', mode = 'ro', name } = {}) {
    const m = this._get(id);
    if (!this.canCephShare(m)) throw new Error('Direct CephFS sharing is not available for this storage.');
    const base = (m.cephPath || '/').replace(/\/+$/, '');
    const rel = String(subpath || '').replace(/^\/+|\/+$/g, '');
    const full = rel ? base + '/' + rel : base;
    const minted = await this._mintCall('/mint', { path: full, mode: mode === 'rw' ? 'rw' : 'ro' });
    const shareName = name || (rel ? rel.split('/').pop() : m.name) + '-share';
    const share = {
      id: 'cs_' + crypto.randomBytes(6).toString('hex'), kind: 'cephmount',
      name: shareName, path: full, mode: minted.mode, client: minted.client, createdAt: Date.now(),
    };
    this._state.shares.push(share);
    this._save({ now: true, why: 'a share minted' });
    const payload = {
      name: shareName, mons: minted.mons, fsName: minted.fsName, path: minted.path,
      user: minted.client, secret: minted.key, mode: minted.mode,
    };
    const link = CEPHMOUNT_PREFIX + Buffer.from(JSON.stringify(payload)).toString('base64url');
    return { link, id: share.id };
  }

  static parseCephMountLink(link) {
    const str = String(link || '').trim();
    if (!str.startsWith(CEPHMOUNT_PREFIX)) return null;
    const p = JSON.parse(Buffer.from(str.slice(CEPHMOUNT_PREFIX.length), 'base64url').toString('utf8'));
    for (const k of ['mons', 'path', 'user', 'secret']) if (!p[k]) throw new Error('malformed cephmount link');
    return p;
  }

  async revokeShare(id) {
    this._hold.refuse('revoking a share');
    const share = this._state.shares.find(s => s.id === id);
    if (!share) throw new Error('share not found');
    if (share.kind === 'cephmount' && share.client && this.cephMintAvailable()) {
      await this._mintCall('/revoke', { client: share.client }).catch(() => {});
      this._state.shares = this._state.shares.filter(x => x.id !== id);
      this._save({ now: true, why: 'a share revoked' }); this._afterSave(() => this._notify(), 'a share revoked');   // B-574d S-mounts: rides the landing
      return;
    }
    if (share.method === 'service-account') {
      // need the OWNER credential again — my-storage env is the canonical owner
      const env = this.envStorage();
      if (env && await this.mcAvailable({ act: true })) {
        const mcEnv = this._mcEnv(share.endpoint, env.accessKey, env.secretKey);
        await new Promise((resolve) => {
          execFile('mc', ['admin', 'accesskey', 'rm', 'vsshare/', share.accessKey], { env: mcEnv }, (err) => {
            if (!err) return resolve();
            execFile('mc', ['admin', 'user', 'svcacct', 'rm', 'vsshare', share.accessKey], { env: mcEnv }, () => resolve());
          });
        });
      }
    }
    // STS shares just expire; either way drop the record
    this._state.shares = this._state.shares.filter(s => s.id !== id);
    this._save({ now: true, why: 'a share revoked' });
    return true;
  }

  // Minimal SigV4 signer for STS AssumeRole (no deps)
  async _mintViaSts({ endpoint, ownerAccessKey, ownerSecretKey, policy, expiryDays }) {
    const url = new URL(endpoint);
    const region = 'us-east-1';
    const duration = Math.min(Math.max(1, Number(expiryDays) || 7), 7) * 86400;
    const body = new URLSearchParams({
      Action: 'AssumeRole', Version: '2011-06-15',
      DurationSeconds: String(duration),
      Policy: JSON.stringify(policy),
      RoleArn: 'arn:minio:iam:::role/dummy', RoleSessionName: 'vibespace-share',
    }).toString();
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const service = 'sts';
    const host = url.host;
    const canonicalHeaders = `content-type:application/x-www-form-urlencoded\nhost:${host}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = 'content-type;host;x-amz-date';
    const payloadHash = crypto.createHash('sha256').update(body).digest('hex');
    const canonicalRequest = `POST\n/\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
    const scope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n` + crypto.createHash('sha256').update(canonicalRequest).digest('hex');
    const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();
    const kSigning = hmac(hmac(hmac(hmac('AWS4' + ownerSecretKey, dateStamp), region), service), 'aws4_request');
    const signature = hmac(kSigning, stringToSign).toString('hex');
    const auth = `AWS4-HMAC-SHA256 Credential=${ownerAccessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
    const res = await fetch(url.origin + '/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Amz-Date': amzDate, Authorization: auth },
      body,
    });
    const text = await res.text();
    if (!res.ok) throw new Error('STS AssumeRole failed: ' + text.slice(0, 300));
    const get = (tag) => (text.match(new RegExp(`<${tag}>([^<]+)</${tag}>`)) || [])[1];
    const accessKey = get('AccessKeyId'), secretKey = get('SecretAccessKey'), sessionToken = get('SessionToken');
    if (!accessKey) throw new Error('STS response missing credentials');
    const expiresAt = get('Expiration') ? Date.parse(get('Expiration')) : Date.now() + duration * 1000;
    return { accessKey, secretKey, sessionToken, expiresAt };
  }
}

module.exports = { MountManager, rowFor, fastBinCopyScript, fastBinCopyArgv };
