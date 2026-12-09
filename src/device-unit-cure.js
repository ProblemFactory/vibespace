'use strict';
/**
 * PURE (it imports only the PURE word for «cured», src/agentd/reexec.js) — ROW B-43ba ROAD (i) (主开发 r10402 (C), R1–R9; the owner's
 * answer of 2026-12-08: the hub cures the unit by itself through its existing command door, reads it back, and only then pushes the
 * update). A paired Linux machine whose device agent runs under the systemd user unit of an installer released before B-43ba has
 * KillMode and OOMPolicy at their defaults. Measured on a test machine (systemd 259): a stop, a restart, a crash, one process ended
 * for memory and EVERY agent update then end every conversation of that machine. A running unit obeys its file read again at once,
 * with no restart. So the hub writes the cured text and has the manager read it BEFORE the update that would end them.
 *
 *   STEP 1, READ (readLine): ONE sh line, run by the running agent's own command door (run-cmd: its CHILD, so its control group is
 *     the agent's). It prints the agent's root and the installer's key for it, the shell's own cgroup line, what the MANAGER reads for
 *     that unit, and the unit file's bytes. verdictOfRead decides from WHAT RUNS (R1):
 *       · no root, or an agent OUTSIDE its installer-named unit ⇒ nothing to do, no hold, today's update (even beside a stale file);
 *       · inside, and the manager reads the cured kill mode (curedOf, R3) ⇒ nothing to write, no hold (a machine cured by hand too);
 *       · inside and not cured ⇒ the FILE's bytes decide only whether the hub may write (R2): byte for byte a text a RELEASED
 *         installer wrote (ACCEPTED_FORMS: the heredoc's history, each form rendered for the machine's own key, root and node) or the
 *         cured installer's own text ⇒ CURE; anything else (a person's edit, a link, a file the manager does not read) ⇒ HELD, said,
 *         never touched.
 *   STEP 2, WRITE AND READ AGAIN (cureLine): the text compared again IN THE SAME LINE, by its own bytes (no digest tool, R4); written
 *     beside with the mode of the file it replaces (cp -p), its data synced (sync_file: `sync -d`, never the machine — a failed sync
 *     fails the write; a machine whose sync has no data-only form says so), renamed over it, the manager told to read its files again (NEVER a restart),
 *     then the manager's own show. readBackVerdict: cured only on the manager's KillMode=process (curedOf). OOMPolicy is written but
 *     never required (R3): a manager too old to know the key answers nothing for it.
 * The row's words are the client's (src/lib/exit-access-dialog.js unitCureText); this module gives the facts. The ORCH is
 * src/agentd/client.js _cureThenUpdate, once per hello whose update would be pushed (R6); the row's record is
 * src/server/device-upgrade-watch.js cure.
 * Gate: scripts/test-device-unit-cure.mjs.
 */
const { curedOf, parseShow, CURED_KILL_MODE } = require('./agentd/reexec.js');
const { SYNC_FILE } = require('./install-slot.js');   // PURE: THAT FILE's data synced before its rename, never the machine (B-bcb8)

// THE TEXTS A RELEASED INSTALLER WROTE (scripts/vibespace-agentd-install.sh's unit heredoc, its whole history: R2). Each is the heredoc's
// body as the installer's shell expands it; $KEY, $ROOT and $NODE_BIN are the machine's own. The census leg reads the history and
// holds this list to it (scripts/test-device-unit-cure.mjs).
const ACCEPTED_FORMS = Object.freeze([
  Object.freeze({ id: 'agentd-root', first: 'd8b6a88db', release: '2.162.0', text: '[Unit]\nDescription=VibeSpace device agent ($KEY)\n[Service]\nEnvironment=VIBESPACE_AGENTD_ROOT=$ROOT\nExecStart=$NODE_BIN $ROOT/current/vibespace-device.js\nRestart=always\nRestartSec=5\nStandardOutput=append:$ROOT/state/agentd.out\nStandardError=append:$ROOT/state/agentd.out\n[Install]\nWantedBy=default.target\n' }),
  Object.freeze({ id: 'device-root', first: '6ef2575fc', release: '2.169.0', text: '[Unit]\nDescription=VibeSpace device agent ($KEY)\n[Service]\nEnvironment=VIBESPACE_DEVICE_ROOT=$ROOT\nEnvironment=VIBESPACE_AGENTD_ROOT=$ROOT\nExecStart=$NODE_BIN $ROOT/current/vibespace-device.js\nRestart=always\nRestartSec=5\nStandardOutput=append:$ROOT/state/agentd.out\nStandardError=append:$ROOT/state/agentd.out\n[Install]\nWantedBy=default.target\n' }),
]);
// THE CURED TEXT: the installer's own (write_systemd_unit, B-43ba). A drift guard holds the two equal.
const CURED_FORM = '[Unit]\nDescription=VibeSpace device agent ($KEY)\n[Service]\nEnvironment=VIBESPACE_DEVICE_ROOT=$ROOT\nEnvironment=VIBESPACE_AGENTD_ROOT=$ROOT\nEnvironment=VIBESPACE_SUPERVISED=1\nExecStart=$NODE_BIN $ROOT/current/vibespace-device.js\nRestart=always\nRestartSec=5\nKillMode=process\nOOMPolicy=continue\nStandardOutput=append:$ROOT/state/agentd.out\nStandardError=append:$ROOT/state/agentd.out\n[Install]\nWantedBy=default.target\n';

const KEY_RE = /^[A-Za-z0-9.-]{1,120}$/;
const MARK = 'VS-CURE';
const FILE_END = 'VS-CURE-FILE-END';
const unitOf = (key) => `vibespace-device-${key}.service`;
/** a form for this machine — plain replacement, never a pattern (a root may hold any character) */
const render = (text, { key, root, node }) => String(text).split('$KEY').join(key).split('$ROOT').join(root).split('$NODE_BIN').join(node);
// the manager's runtime folder named when this shell lacks it (some remote logins), as the installer's own take-over does
const RUNTIME = '[ -n "${XDG_RUNTIME_DIR:-}" ] || { D="/run/user/$(id -u)"; [ -d "$D" ] && export XDG_RUNTIME_DIR="$D"; }';
const showOf = (props) => `S=$(systemctl --user show ${props.map((p) => `-p ${p}`).join(' ')} "$U" 2>&1) && printf '%s\\n' "$S" | sed 's/^/${MARK} SHOW /' || printf '${MARK} SHOW-FAILED %s\\n' "$(printf '%s' "$S" | tail -n 1)"`;

/** STEP 1's line: what runs, what the manager reads, and the file's bytes. Reads only; writes nothing. */
function readLine() {
  return [
    'R="${VIBESPACE_DEVICE_ROOT:-${VIBESPACE_AGENTD_ROOT:-}}"',
    `if [ -z "$R" ]; then echo '${MARK} NO-ROOT'; exit 0; fi`,
    // the installer's own key for a root (scripts/vibespace-agentd-install.sh: basename | tr -c | sed)
    "K=$(basename \"$R\" | tr -c 'A-Za-z0-9.-' '-' | sed 's/-*$//')",
    'U="vibespace-device-$K.service"; F="$HOME/.config/systemd/user/$U"',
    `printf '${MARK} ROOT %s\\n' "$R"; printf '${MARK} KEY %s\\n' "$K"; printf '${MARK} PATH %s\\n' "$F"`,
    // the file's own real path (a home reached through a link: the manager names the file by it)
    `printf '${MARK} REAL %s\\n' "$(readlink -f "$F" 2>/dev/null)"`,
    // the shell's OWN control group: the agent's (run-cmd starts it as the agent's child); cgroup v2's line, else v1's systemd line
    `grep -E '^0::|:name=systemd:' /proc/self/cgroup 2>/dev/null | sed 's/^/${MARK} CG /'`,
    RUNTIME,
    showOf(['KillMode', 'Restart', 'FragmentPath', 'DropInPaths']),
    `if [ -L "$F" ]; then echo '${MARK} LINK'; elif [ -f "$F" ]; then echo '${MARK} FILE-BEGIN'; cat "$F"; echo '${FILE_END}'; else echo '${MARK} NO-FILE'; fi`,
  ].join('\n');
}

/** the door's answer → { lines: [[word, rest]], file: exact bytes | null } */
function parseRead(text) {
  const s = String(text || '');
  let file = null, head = s;
  const b = s.indexOf(`${MARK} FILE-BEGIN\n`);
  if (b >= 0) {
    const e = s.lastIndexOf(FILE_END);
    if (e > b) { file = s.slice(b + `${MARK} FILE-BEGIN\n`.length, e); head = s.slice(0, b); }
  }
  const lines = [];
  for (const l of head.split('\n')) {
    if (!l.startsWith(MARK + ' ')) continue;
    const rest = l.slice(MARK.length + 1), sp = rest.indexOf(' ');
    lines.push(sp < 0 ? [rest, ''] : [rest.slice(0, sp), rest.slice(sp + 1)]);
  }
  return { lines, file };
}
const firstOf = (lines, w) => { const x = lines.find(([k]) => k === w); return x ? x[1] : null; };
const showFrom = (lines) => parseShow(lines.filter(([k]) => k === 'SHOW').map(([, v]) => v).join('\n'));

/** whether one of the shell's cgroup lines ends in the unit's own name → true | false | null (no line read) */
function insideOf(lines, unit) {
  const cg = lines.filter(([k]) => k === 'CG').map(([, v]) => v);
  if (!cg.length) return null;
  return cg.some((l) => { const p = l.slice(l.lastIndexOf(':') + 1).trim(); return p.endsWith('/' + unit); });
}

/** the node the file's own start line names, when the line is the installer's shape for this root; else null */
function nodeOf(file, root) {
  const tail = ` ${root}/current/vibespace-device.js`;
  const l = String(file || '').split('\n').find((x) => x.startsWith('ExecStart='));
  if (!l || !l.endsWith(tail)) return null;
  const node = l.slice('ExecStart='.length, l.length - tail.length);
  return node ? node : null;
}

/**
 * STEP 1's verdict (R1, R2) → { act: 'none' | 'cure' | 'hold', why, key?, unit?, read? (the manager's KillMode), inside?, accepted?, cured?, form?, words? }
 *   none: no-root | outside | cured        cure: the accepted form's id in `form`
 *   hold: unread | key | silent | elsewhere | link | no-file | quote | text
 */
function verdictOfRead(text) {
  const { lines, file } = parseRead(text);
  if (!lines.length) return { act: 'hold', why: 'unread' };
  if (lines.some(([k]) => k === 'NO-ROOT')) return { act: 'none', why: 'no-root' };
  const key = firstOf(lines, 'KEY'), root = firstOf(lines, 'ROOT'), filePath = firstOf(lines, 'PATH');
  if (!key || !KEY_RE.test(key) || !root || !filePath) return { act: 'hold', why: 'key' };
  const unit = unitOf(key), base = { key, unit };
  const inside = insideOf(lines, unit);
  // R1: an agent outside its installer-named unit is ended alone by any stop of that unit — nothing to do, beside any file
  if (inside === false) return { act: 'none', why: 'outside', ...base, inside };
  const failed = firstOf(lines, 'SHOW-FAILED');
  const show = showFrom(lines);
  if (failed !== null || !show.KillMode) return { act: 'hold', why: 'silent', ...base, inside, words: String(failed || '').slice(0, 200) };
  const read = show.KillMode;
  if (curedOf(show)) return { act: 'none', why: 'cured', ...base, inside, read };
  const hold = (why, extra = {}) => ({ act: 'hold', why, ...base, inside, read, ...extra });
  if (lines.some(([k]) => k === 'LINK')) return hold('link');
  const real = firstOf(lines, 'REAL');
  if (show.FragmentPath && show.FragmentPath !== filePath && show.FragmentPath !== real) return hold('elsewhere', { fragment: show.FragmentPath.slice(0, 300) });
  if (file === null) return hold('no-file');
  const node = nodeOf(file, root);
  // a root or node holding a single quote or a line end is never written into a shell line (the texts are single-quoted there)
  if (/['\n\r]/.test(root) || (node && /['\n\r]/.test(node))) return hold('quote');
  if (!node) return hold('text');
  const vars = { key, root, node };
  const cured = render(CURED_FORM, vars);
  const form = file === cured ? { id: 'cured' } : ACCEPTED_FORMS.find((f) => render(f.text, vars) === file);
  if (!form) return hold('text');
  return { act: 'cure', why: 'accepted', ...base, inside, read, form: form.id, accepted: file, cured };
}

const sq = (s) => `'${String(s)}'`;   // the texts hold no single quote (verdictOfRead refuses one)
/** STEP 2's line for a `cure` verdict: the text compared again by its bytes, written beside with its mode, renamed, read again, shown */
function cureLine({ key, accepted, cured } = {}) {
  if (!KEY_RE.test(String(key || ''))) throw new Error('cureLine: the key is not an installer key');
  if (typeof accepted !== 'string' || typeof cured !== 'string' || /'/.test(accepted + cured)) throw new Error('cureLine: a text is missing or holds a single quote');
  return [
    SYNC_FILE,
    `U=${sq(unitOf(key))}; F="$HOME/.config/systemd/user/$U"; T="$F.vs-cure"`,
    `O=${sq(accepted)}`,
    `N=${sq(cured)}`,
    // THE SECOND CHECK (R4), in the same line: the file is the text step 1 read, byte for byte (a trailing x keeps its last line ends)
    `if [ -L "$F" ] || [ ! -f "$F" ] || [ "$(cat "$F"; printf x)" != "\${O}x" ]; then echo '${MARK} CHANGED'; exit 0; fi`,
    `if cp -p "$F" "$T" && printf '%s' "$N" > "$T" && sync_file "$T" && mv -f "$T" "$F"; then echo '${MARK} WRITTEN'; else rm -f "$T"; echo '${MARK} WRITE-FAILED'; exit 0; fi`,
    RUNTIME,
    `if E=$(systemctl --user daemon-reload 2>&1); then echo '${MARK} RELOADED'; else printf '${MARK} RELOAD-FAILED %s\\n' "$(printf '%s' "$E" | tail -n 1)"; fi`,
    showOf(['KillMode', 'OOMPolicy', 'Restart']),
  ].join('\n');
}

/** STEP 2's answer → { cured, why: 'cured' | 'changed' | 'write' | 'silent' | 'readback' | 'unread', read, oom, restart, reload }.
 *  Only the standard output's own VS-CURE lines are read: a line on the error stream (sync_file's note on a machine with no data-only
 *  sync, a manager's own words) never turns a verdict. */
function readBackVerdict(text) {
  const { lines } = parseRead(text);
  if (!lines.length) return { cured: false, why: 'unread' };
  if (lines.some(([k]) => k === 'CHANGED')) return { cured: false, why: 'changed' };
  if (lines.some(([k]) => k === 'WRITE-FAILED')) return { cured: false, why: 'write' };
  const show = showFrom(lines), reload = lines.some(([k]) => k === 'RELOADED') ? 'ok' : (firstOf(lines, 'RELOAD-FAILED') || 'failed').slice(0, 200);
  const facts = { read: show.KillMode || null, oom: show.OOMPolicy || null, restart: show.Restart || null, reload };
  if (firstOf(lines, 'SHOW-FAILED') !== null || !show.KillMode) return { cured: false, why: 'silent', ...facts };
  return curedOf(show) ? { cured: true, why: 'cured', ...facts } : { cured: false, why: 'readback', ...facts };
}

/** the hub's log line for a verdict that holds the update (English; the row's words are the client's) */
const WHY_WORDS = Object.freeze({
  unread: 'the read gave no answer it could read',
  key: "the agent's folder or its installer key could not be read",
  silent: 'its service manager did not answer',
  elsewhere: "its service manager reads the unit from another file than the installer's",
  link: "the unit's file is a link, not the installer's file",
  'no-file': "the unit's file is not where the installer writes it",
  quote: "the agent's folder or node holds a quote or a line end",
  text: 'the file is not a text a VibeSpace installer wrote (a person\'s own edit?) — not touched',
  changed: 'the file changed between the read and the write — nothing written',
  write: 'the cured text could not be written',
  readback: 'after the cure its service manager still reads another kill mode',
  'commands-off': "the machine's own allow list leaves commands off",
  door: 'its command door did not answer',
});
function logWords(v = {}) {
  const unit = v.key ? unitOf(v.key) : 'its unit';
  const fate = v.read && v.read !== CURED_KILL_MODE ? `${unit} reads KillMode=${v.read} (an update ${v.inside === true ? 'would end' : 'may end'} its conversations); ` : '';
  return `${fate}${WHY_WORDS[v.why] || v.why}${v.words ? ` (${v.words})` : ''}${v.fragment ? ` (${v.fragment})` : ''} — fix it by hand or run the install command again`;
}

/** the hub asks first only for a Linux agent (a systemd user unit is a Linux install; macOS and Windows: today's update) */
const asksFirst = (platform) => platform === 'linux';
// THE INSTALLER's FIRST UNIT came with 2.162.0 (d8b6a88db). An agent older than that was never started by an installer's unit — and an
// agent never runs older than the installer that started it (an update lands forward only) — so it is never read: today's update.
// Every agent from 2.162.0 on has the command door (run-cmd, read at d8b6a88db) and takes an op once its hello is authed.
const FIRST_UNIT_RELEASE = '2.162.0';
const verParts = (v) => { const m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(v || '')); return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null; };
/** true only for a version the grammar reads AND that is older than the installer's first unit (an unread version is read: false) */
function predatesUnit(version) {
  const a = verParts(version), b = verParts(FIRST_UNIT_RELEASE);
  if (!a) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}
/** THE HAND COMMAND (R7, r10421 (5)(b)): the four measured shell lines, copyable as written — the file named, the two lines added
 *  after RestartSec=5 only when absent, the manager told to read its files again (never a restart), its show (must print
 *  KillMode=process). Measured by scripts/test-device-unit-cure.mjs ③ and by the measure's part K on a real manager. */
function handLines(key) {
  if (!KEY_RE.test(String(key || ''))) return null;
  const unit = unitOf(key);
  return [
    `F="$HOME/.config/systemd/user/${unit}"`,
    `grep -qx 'KillMode=process' "$F" || sed -i 's/^RestartSec=5$/RestartSec=5\\nKillMode=process\\nOOMPolicy=continue/' "$F"`,
    'systemctl --user daemon-reload',
    `systemctl --user show -p KillMode ${unit}`,
  ];
}
const HOLD_WHYS = Object.freeze(['unread', 'key', 'silent', 'elsewhere', 'link', 'no-file', 'quote', 'text', 'changed', 'write', 'readback', 'commands-off', 'door']);
// the holds where the file is NOT the installer's: the install command REWRITES that file (r10421 (5)(d))
const NOT_INSTALLERS = Object.freeze(['text', 'elsewhere', 'link', 'no-file']);

module.exports = { ACCEPTED_FORMS, CURED_FORM, CURED_KILL_MODE, KEY_RE, FIRST_UNIT_RELEASE, unitOf, render, readLine, parseRead, verdictOfRead, cureLine, readBackVerdict, asksFirst, predatesUnit, handLines, HOLD_WHYS, NOT_INSTALLERS, WHY_WORDS, logWords };
