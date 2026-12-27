// THE RAW /usage PROBE LOG (2.369.109, owner 2026-09-17: "把最近一段时间的所有的
// /usage 的 raw 返回结果和对应的 parse 结果保存起来方便 debug").
//
// Every probe that asks the vendor for a quota panel — the `claude -p /usage`
// panel rung (the ⟳ button + the auto-cli loop) and the live session's
// `control:get_usage` rung — appends ONE line here with what it SENT (the
// account key, the credential dir, the argv, the machine-wide `~/.claude.json`
// oauthAccount BEFORE and AFTER the spawn — the org context B-855a hinges on),
// what came BACK verbatim (stdout/stderr, clipped), what the parser MADE of it
// and what the write path DID with it (written / refused / discarded, with the
// reason). A ring of two files: `data/usage-probe-log.ndjson` rotates to `.1`
// at MAX_BYTES, so "the last few days" survive a restart and a reader can
// diff raw ⇄ parsed ⇄ stored without reproducing a probe.
//
// Zero vendor calls (§ban-safety): this module only records what the two
// allowlisted producers already did. Secrets never enter it: the panel text
// carries no token, env values are not recorded (only the creds DIR path).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const FILE = 'usage-probe-log.ndjson';
const MAX_BYTES = 8 * 1024 * 1024;   // per file; two files kept
const RAW_CAP = 32 * 1024;           // a /usage panel is ~1-3 KB; a runaway stderr is clipped, never dropped
const ERR_CAP = 8 * 1024;

function clip(s, n) {
  s = s == null ? '' : String(s);
  return s.length > n ? s.slice(0, n) + `\n…[+${s.length - n} chars clipped]` : s;
}

/** The machine-wide login the CLI reads its org context from (`~/.claude.json`
 *  oauthAccount) — recorded beside every probe because it is the ONE input the
 *  probe does not control: whichever CLI process last rewrote it decides which
 *  org's panel comes back (the B-855a mechanism). Reads nothing else. */
function machineOauthAccount(home = null) {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(home || os.homedir(), '.claude.json'), 'utf8'));
    const o = j && j.oauthAccount;
    if (!o || typeof o !== 'object') return null;
    return { email: o.emailAddress || null, orgUuid: o.organizationUuid || null, orgName: o.organizationName || null };
  } catch { return null; }
}

/** THE PROGRAM'S OWN STORE OF THE VENDOR'S LAST ANSWER (主开发 r18190 / r18193, src/server/usage-answer.js): Claude Code keeps it with its
 *  time in the settings file it runs with (`cachedUsageUtilization`), and answers a usage question out of it. Read off the loop, that one
 *  field alone. `dir` = the folder of that file; none = where a program of this machine keeps it. → {at: ms, utilization: the vendor's own
 *  body}, at 0 = the file holds none (`none` = there is no such file) | null = the file was not read (torn, a home that fails): nothing is
 *  known of it. `was` = the answer before: the
 *  same file, by its size and time, is answered by that very object, unread (the settings file is large, and is parsed on the loop); `glance` =
 *  only whether it is another file by now: `{ moved: true }`, and nothing is read */
async function programUsageStore(dir = null, was = null, glance = false) {
  try {
    const file = path.join(dir || process.env.CLAUDE_CONFIG_DIR || os.homedir(), '.claude.json'), st = await fs.promises.stat(file), seen = `${st.ino}:${st.size}:${st.mtimeMs}`;
    if (was && was.seen === seen) return was;
    if (glance) return { moved: true };
    const s = JSON.parse(await fs.promises.readFile(file, 'utf8')).cachedUsageUtilization;
    return s && Number(s.fetchedAtMs) > 0 && s.utilization && typeof s.utilization === 'object' ? { at: Number(s.fetchedAtMs), utilization: s.utilization, seen } : { at: 0, utilization: null, seen };
  } catch (e) { return e && e.code === 'ENOENT' ? { at: 0, utilization: null, none: true } : null; }
}

/** THE RING's ONE QUEUE (B-574d, lane bl-accounts, 主开发 r15071): a record is QUEUED, in order, and the store writer's thread appends
 *  it, synced (src/device-audit.js journal, THE ONE APPENDER) — before, each was a mkdir, a stat and an append (a rename at the bound)
 *  on the hub's loop. The ring is that thread's too. A hard kill loses the records queued since the last landed append (the writer's
 *  pace, at least 0.5 s): a debug row, no fact of money. `maxBytes` is the first asker's (the hub has one). */
function ringOf(dataDir, maxBytes = MAX_BYTES) {
  const f = path.join(dataDir, FILE);
  const W = () => require('../store-writer.js').storeWriter();
  /** the hand-off to the store writer, under its timed-sync row's literal name (test-architecture §72) */
  function askProbeLog(o) { return W().dirty(f, { name: 'usage-probe-log.write', ...o }); }
  return require('../device-audit.js').journal({ file: f, bound: maxBytes, ask: askProbeLog, durable: () => W().durable(f), log: (m) => console.warn(m) });
}

/** Append one probe record. `rec` = {rung:'panel'|'control', key, name, …}. true = queued (ringOf). */
function appendProbeLog(dataDir, rec, { maxBytes = MAX_BYTES } = {}) {
  try {
    if (!dataDir) return false;
    const out = { at: Date.now(), ...rec };
    if ('rawStdout' in out) out.rawStdout = clip(out.rawStdout, RAW_CAP);
    if ('rawStderr' in out) out.rawStderr = clip(out.rawStderr, ERR_CAP);
    ringOf(dataDir, maxBytes).append(JSON.stringify(out) + '\n');
    return true;
  } catch { return false; }
}

/** The last `limit` records (oldest first), optionally for one account key,
 *  across the rotated file, the live one and the records still queued (the newest). */
function readProbeLog(dataDir, { limit = 200, key = null, rung = null } = {}) {
  const rows = [], texts = [];
  const queued = ringOf(dataDir).pending().map((t) => t.replace(/\n$/, '')), held = new Set(queued);
  for (const name of [FILE, FILE + '.1']) {   // the live file FIRST: the writer's thread may roll it between the two reads, and then the rolled one begins with what was just read
    let txt = ''; try { txt = fs.readFileSync(path.join(dataDir, name), 'utf8'); } catch { continue; }
    if (texts[0] && txt.startsWith(texts[0])) texts.length = 0;
    texts.unshift(txt);
  }
  for (const l of [...texts.flatMap((t) => t.split('\n').filter((x) => !held.has(x))), ...queued]) {   // a queued record already on disk (its answer not back) is read once, from the queue
    if (!l) continue;
    try { rows.push(JSON.parse(l)); } catch { }
  }
  const sel = rows.filter((r) => (!key || r.key === key) && (!rung || r.rung === rung));
  return sel.slice(Math.max(0, sel.length - Math.max(1, limit | 0)));
}

/** THE LOGIN OF AN ACCOUNT NAME — ONE reader (B-6a92 r7, 主开发 r848): the hub's own login ('__global__') is the home's
 *  `.claude.json`; any other name is its pool folder's (`dir` when the caller already derived it once — the panel's credsDir —
 *  else `accounts.subDir(name)`); a name with neither (a host's key, a gone row) → null. Every site that reads a login by a
 *  name for an identity verdict asks this (the panel's expected identity, the held row's door, the token's whose-is-it); a
 *  census in test-reading-truth pins every `machineOauthAccount(` call (a planted second reader is red by name).
 *  → {email, orgUuid, orgName} | null — the values stay in memory: no caller prints them */
function loginOfAccount(name, { accounts = null, dir = null } = {}) {
  if (name === '__global__') return machineOauthAccount();
  if (typeof name !== 'string' || !name) return null;
  let d = dir;
  if (!d && accounts && typeof accounts.subDir === 'function') { try { d = accounts.subDir(name); } catch { d = null; } }
  return d ? machineOauthAccount(d) : null;
}

module.exports = { appendProbeLog, readProbeLog, machineOauthAccount, programUsageStore, loginOfAccount, clip, FILE, MAX_BYTES, RAW_CAP, ERR_CAP };
