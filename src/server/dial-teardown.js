'use strict';
// THE HUB's TEARDOWN OF A DIAL-OUT (row B-a40d's second place; 主开发 r8037 / r8747 / r8749; lane bl-windows) — PURE: the ONE text the
// removal sends, and the ONE reading of what came back. src/server/mounts-plugins-wiring.js's graduate-dial «remove» sends teardownScript's
// text ONCE, on `bash -s` (no second send, no other text ever), and answers with teardownVerdict's reading.
//   · THE TEXT: `set -- '<the folder's name>'` (the word, never spliced into a command), the GUARD as the script's first act (the word has
//     the folder name's shape and nothing else; HOME is set and holds .vibespace: else it refuses, signals nothing, removes nothing), then
//     the installer's own blocks — B-8475 (the boot hook's drop), r8020 (the kill law: vs_same_proc, signal_seen) and B-a40d (the teardown
//     itself, vs_hub_teardown) — then the call. A block that cannot be read here: no text at all (the removal is «not run»).
//   · THE READING: the LAST line of the reply that matches the end line WHOLE; each field its own alphabet, numbers bounded, at most 8 left
//     entries (a number, or «-» for one past its bound) — never echoed. «not run» ONLY where no text was sent (no text could be made);
//     a text SENT with no end line back — the hub's deadline cut it, its output bound, a broken link — is «not confirmed»: the run may
//     still be going on that machine (r8804 (2)); never «did not run», never «removed». A send whose CONNECTION itself failed (ssh's own
//     exit 255, nothing on stdout, and ssh's own words for a session never opened) never reached the machine: «not reached» (r8930 (1)).
//   · WHAT THE PERSON IS ASKED TO END (r8804 (d)): only a number the run SHOWED to be VibeSpace's — judged by its own record and left
//     standing («stands», «time»); never one not read, one with no birth, nor a lock's number no record proves (it may be a stranger's).
const FOLDER_RE = /^device@[A-Za-z0-9][A-Za-z0-9.-]*$/;   // src/hosts.js dialRootOk's own alphabet, the folder's name alone
const MARKS = Object.freeze({
  hook: ["# >>> B-8475 THE IMAGE'S USER BOOT HOOK", '# <<< B-8475 <<<'],
  law: ['# >>> r8020 THE KILL LAW AT THE INSTALLER >>>', '# <<< r8020 <<<'],
  teardown: ["# >>> B-a40d THE HUB'S TEARDOWN >>>", '# <<< B-a40d <<<'],
});
// the script's FIRST act, before any function is defined: the word and the home, or a refusal (one end line, nothing else done)
const GUARD = [
  'case "$1" in device@[A-Za-z0-9]*) ;; *) echo \'VS_TEARDOWN refused why=word\'; exit 0;; esac',
  'case "$1" in *[!A-Za-z0-9.@-]*|*@*@*) echo \'VS_TEARDOWN refused why=word\'; exit 0;; esac',
  'if [ -z "${HOME:-}" ] || [ ! -d "$HOME/.vibespace" ]; then echo \'VS_TEARDOWN refused why=home\'; exit 0; fi',
].join('\n');

/** the text between a block's two marks, both included — or null when either is missing or out of order */
function blockOf(text, [a, b]) {
  const t = String(text || ''), i = t.indexOf(a), j = i < 0 ? -1 : t.indexOf(b, i + a.length);
  return i >= 0 && j > i ? t.slice(i, j + b.length) : null;
}

/** The ONE text the removal sends: `installer` = scripts/vibespace-agentd-install.sh's text, `folder` = the folder's name (the
 *  basename of the record's dialRoot). → { script } | { error } — an odd word or a missing block makes no text at all */
function teardownScript(installer, folder) {
  const word = String(folder || '');
  if (!FOLDER_RE.test(word)) return { error: 'word' };
  const blocks = ['hook', 'law', 'teardown'].map((k) => blockOf(installer, MARKS[k]));
  if (blocks.some((x) => x == null)) return { error: 'script' };
  return { script: [`set -- '${word}'`, GUARD, ...blocks, 'vs_hub_teardown "$1"', ''].join('\n') };
}

const WHY_LEFT = '(?:not-read|no-birth|stands|time)';
const LEFT_PID = '(?:\\d{1,7}|-)';   // a number of at most seven digits, or «-»: an entry past its bound, or not read in time
const END_RE = new RegExp('^VS_TEARDOWN (done|kept|refused)'
  + '(?: why=(word|home|time))?'
  + '(?: agent=(none|gone|ended|judged|left-not-read|left-no-birth|left-differs|left-stands|left-time))?'
  + '(?: pid=(\\d{1,7}|-))?'
  + '(?: ended=(\\d{1,4}))?'
  + '(?: nleft=(\\d{1,4}))?'
  + `(?: left=((?:${LEFT_PID}:${WHY_LEFT})(?:,${LEFT_PID}:${WHY_LEFT}){0,7})?)?`
  + '(?: folder=(absent|removed|link-removed|still-there|kept|untouched))?$');

/** The reply's end line, read WHOLE (the last line that matches) → its fields, or null */
function parseTeardownEnd(out) {
  const lines = String(out || '').split('\n').map((l) => l.replace(/\r$/, ''));
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = END_RE.exec(lines[i]);
    if (!m) continue;
    const left = m[7] ? m[7].split(',').map((x) => { const [pid, why] = x.split(':'); return { pid: pid === '-' ? null : Number(pid), why }; }) : [];
    return { outcome: m[1], why: m[2] || null, agent: m[3] || null, pid: m[4] && m[4] !== '-' ? Number(m[4]) : null, ended: m[5] ? Number(m[5]) : 0,
      nleft: m[6] ? Number(m[6]) : left.length, left, folder: m[8] || null };
  }
  return null;
}

// ssh's OWN words for a session that never opened (OpenSSH's client): the text was never handed to the machine. A link that broke
// mid-run says other words («Connection to … closed by remote host», «Broken pipe») and stays «not confirmed»
const NOT_REACHED_RE = /^(?:ssh: connect to host |ssh: Could not resolve hostname |Host key verification failed|Permission denied \(|Connection timed out during banner exchange|kex_exchange_identification: |ssh_exchange_identification: |Connection closed by \S+ port \d+)/m;
/** a send that never reached the machine: ssh's own exit (255), nothing back on stdout, and ssh's own words for a session never opened */
function notReached(ran) {
  return !!ran && !ran.ok && !ran.timedOut && ran.code === 255 && !String(ran.out || '').trim() && NOT_REACHED_RE.test(String(ran.err || ''));
}

/** The numbers the person may be asked to end by hand: only those the run SHOWED to be VibeSpace's (judged by their own record, then
 *  left «stands» or «time»), each once — never one not read, one with no birth, or a lock's number no record proves (r8804 (d)) */
function askOf(end) {
  const out = [];
  for (const x of (end && end.left) || []) if (x && x.pid && (x.why === 'stands' || x.why === 'time') && !out.includes(x.pid)) out.push(x.pid);
  return out;
}

/** The removal's verdict, for the route's answer and the page's words: `ran` = the one ssh call's {ok, out, err, timedOut}, or null
 *  when no text could be made (`error` its why). → { outcome: done|kept|refused|not-run|not-reached|not-confirmed, … } — «clean» only for a done
 *  with nothing left and the folder gone (or never there); `ask` = the numbers the page may ask the person to end */
function teardownVerdict(ran, { error = null } = {}) {
  if (!ran) return { outcome: 'not-run', why: error === 'word' ? 'word' : 'script' };   // nothing was sent
  if (ran.timedOut) return { outcome: 'not-confirmed', why: 'cut' };   // the hub cut its ssh (its deadline, or its output bound): the run may go on there
  const end = parseTeardownEnd(ran.out);
  if (!end && notReached(ran)) return { outcome: 'not-reached', why: 'connect' };   // r8930 (1): the connection itself failed — the text never arrived
  if (!end) return { outcome: 'not-confirmed', why: ran.ok ? 'no-end' : 'no-answer' };   // sent, and no end line came back: not confirmed
  if (end.outcome === 'refused') return { outcome: 'refused', why: end.why || 'word' };
  const clean = end.outcome === 'done' && !end.nleft && ['removed', 'link-removed', 'absent'].includes(end.folder);
  return { ...end, clean, ask: askOf(end) };
}

/** The conversations THAT device folder's agent holds (the dial road's sessions, src/spawn/dial.js `_dialDeviceId` = the record's
 *  deviceId): what its removal stops — said BEFORE the press. Never a session of the ssh-standing agent at ~/.vibespace/agentd (ssh.js
 *  marks those `_agentdSession` too; the teardown never touches them — r8804 (c)) */
function agentConversationsOn(activeSessions, deviceId) {
  let n = 0;
  if (!deviceId) return 0;
  for (const s of (activeSessions && typeof activeSessions.values === 'function' ? activeSessions.values() : [])) {
    if (s && s._dialDeviceId && String(s._dialDeviceId) === String(deviceId)) n += 1;
  }
  return n;
}

module.exports = { FOLDER_RE, MARKS, GUARD, blockOf, teardownScript, END_RE, parseTeardownEnd, NOT_REACHED_RE, notReached, askOf, teardownVerdict, agentConversationsOn };
