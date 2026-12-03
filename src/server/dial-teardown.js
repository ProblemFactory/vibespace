'use strict';
// THE HUB's TEARDOWN OF A DIAL-OUT (row B-a40d's second place; 主开发 r8037 / r8747 / r8749; lane bl-windows) — PURE: the ONE text the
// removal sends, and the ONE reading of what came back. src/server/mounts-plugins-wiring.js's graduate-dial «remove» sends teardownScript's
// text ONCE, on `bash -s` (no second send, no other text ever), and answers with teardownVerdict's reading.
//   · THE TEXT: `set -- '<the folder's name>'` (the word, never spliced into a command), the GUARD as the script's first act (the word has
//     the folder name's shape and nothing else; HOME is set and holds .vibespace: else it refuses, signals nothing, removes nothing), then
//     the installer's own blocks — B-8475 (the boot hook's drop), r8020 (the kill law: vs_same_proc, signal_seen) and B-a40d (the teardown
//     itself, vs_hub_teardown) — then the call. A block that cannot be read here: no text at all (the removal is «not run»).
//   · THE READING: the LAST line of the reply that matches the end line WHOLE; each field its own alphabet, numbers bounded, at most 8 left
//     pids — never echoed. No end line, no answer, or the deadline: «not run», with why (a cut run is never said removed).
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
const END_RE = new RegExp('^VS_TEARDOWN (done|kept|refused)'
  + '(?: why=(word|home))?'
  + '(?: agent=(none|gone|ended|judged|left-not-read|left-no-birth|left-differs|left-stands))?'
  + '(?: pid=(\\d{1,7}|-))?'
  + '(?: ended=(\\d{1,4}))?'
  + '(?: nleft=(\\d{1,4}))?'
  + `(?: left=((?:\\d{1,7}:${WHY_LEFT})(?:,\\d{1,7}:${WHY_LEFT}){0,7})?)?`
  + '(?: folder=(absent|removed|link-removed|still-there|kept))?$');

/** The reply's end line, read WHOLE (the last line that matches) → its fields, or null */
function parseTeardownEnd(out) {
  const lines = String(out || '').split('\n').map((l) => l.replace(/\r$/, ''));
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = END_RE.exec(lines[i]);
    if (!m) continue;
    const left = m[7] ? m[7].split(',').map((x) => { const [pid, why] = x.split(':'); return { pid: Number(pid), why }; }) : [];
    return { outcome: m[1], why: m[2] || null, agent: m[3] || null, pid: m[4] && m[4] !== '-' ? Number(m[4]) : null, ended: m[5] ? Number(m[5]) : 0,
      nleft: m[6] ? Number(m[6]) : left.length, left, folder: m[8] || null };
  }
  return null;
}

/** The removal's verdict, for the route's answer and the page's words: `ran` = the one ssh call's {ok, out, err, timedOut}, or null
 *  when no text could be made (`error` its why). → { outcome: done|kept|refused|not-run, … } — «clean» only for a done with nothing
 *  left and the folder gone (or never there) */
function teardownVerdict(ran, { error = null } = {}) {
  if (!ran) return { outcome: 'not-run', why: error === 'word' ? 'word' : 'script' };
  if (ran.timedOut) return { outcome: 'not-run', why: 'time' };   // the deadline cut it: not confirmed, never «removed»
  const end = parseTeardownEnd(ran.out);
  if (!end) return { outcome: 'not-run', why: ran.ok ? 'no-end' : 'no-answer' };
  if (end.outcome === 'refused') return { outcome: 'refused', why: end.why || 'word' };
  const clean = end.outcome === 'done' && !end.nleft && ['removed', 'link-removed', 'absent'].includes(end.folder);
  return { ...end, clean };
}

/** The conversations the machine's AGENT holds (a pipe session through it, src/spawn/dial.js and ssh.js `_agentdSession`): what its
 *  removal stops — said BEFORE the press */
function agentConversationsOn(activeSessions, hostId) {
  let n = 0;
  for (const s of (activeSessions && typeof activeSessions.values === 'function' ? activeSessions.values() : [])) {
    if (s && s._agentdSession && String(s.hostId || s.host || '') === String(hostId)) n += 1;
  }
  return n;
}

module.exports = { FOLDER_RE, MARKS, GUARD, blockOf, teardownScript, END_RE, parseTeardownEnd, teardownVerdict, agentConversationsOn };
