'use strict';
/**
 * THE ATTACH ROAD — lane one-browser-b1 (design q-026 r1 §2.1 / §2.4 / §3 row B1, 2026-10-16). PURE: imports nothing.
 *
 * On a machine with xpra the keeper runs a profile's Google Chrome ITSELF, on a display session of its own (the desktop
 * keeper's `display-for-browser` kind: the xpra-seamless recipe, no app, no idle stop), and agent-browser ATTACHES to it:
 * of the keeper's 8 driver methods `launch` and `cdpUrl` become the keeper's (spawn Chrome, read its DevToolsActivePort),
 * `exec` is `agent-browser --cdp <the record's ws url> …`, the stream stays the driver's. Measured on agent-browser 0.38.2 + Google
 * Chrome 154.0.8037.57 (lane one-browser-b1, tools/probe1.sh + probe2.sh, a private Xvfb):
 *   · `--cdp <port>` on EVERY call never launches a browser, whatever profile / config env rides beside it; `connect
 *     <port>` stores nothing — the NEXT verb under a profile env started a second Chrome on that directory, under a
 *     config env one on a temp profile (the M0 trap, re-measured: it is `connect`'s, not the env's);
 *   · a CDP session's `close` and `close --all` never end the attached Chrome; `close --all` ends every session of its
 *     NAMESPACE under its socket root (a session of another namespace in the same root survived);
 *   · a call whose launch view differs REUSES the session's daemon (same pid, `restartedBackground: false`) — but its
 *     CONNECTION is re-launched (tools/probe4.sh, the stream server's own events): a call naming the CDP endpoint by
 *     another VALUE (`--cdp <port>` beside the agent's `AGENT_BROWSER_CDP=<ws url>`) drops and re-opens it every time
 *     (`tabs: 0`, `connected: false`), and one with another CONFIG ends the session's stream for good; the flag and the env
 *     twin with the SAME url and config are identical. So every keeper call names the record's ws url (the very value the
 *     agent's pairs carry) and the lease config (the file the agent's commands name);
 *   · `navigator.webdriver` is true from the debugging port alone (M0) — this argv hides it (AutomationControlled).
 * The DRIVER road (agent-browser launches Chrome itself) stays the rung below: no xpra, a headless ask, a provider with
 * its own launch flags, a paired machine, a conversation's own temporary browser — its argv always carries
 * --disable-sync, so it cannot sign in to Google, and the record says so.
 */

/** The flags every attach launch carries (design §2.1, verbatim) — the census reds a launch missing one. */
const ATTACH_REQUIRED = Object.freeze(['--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--ozone-platform=x11', '--disable-blink-features=AutomationControlled', '--disable-background-networking']);
/** NEVER on an attach launch: `--disable-sync` removes Chrome's sign-in entry and its SyncService (M0 ④). It was kept for q-026 B4
 *  (the Google account UI, never built), retired by the owner's A of 2026-12-17 (r13289: browser-level sign-in off, below); the row
 *  STAYS for a profile that already holds a browser-level sign-in: the guard gives it no sign-in switch, and its sync is never cut by
 *  an argv of ours. */
const ATTACH_FORBIDDEN = Object.freeze(['--disable-sync']);
/** Today's profile store choice (agent-browser's own: the basic store + a fixed key, lane browser-profile-clone measured
 *  it) — B4 decides the rest (libsecret for a signed-in profile). */
const PROFILE_STORE = Object.freeze(['--password-store=basic', '--use-mock-keychain']);
/** The executables the attach road looks for on the machine's PATH, in order — Google Chrome first (design §0: Chrome is
 *  the default, Chromium the legacy one). */
const CHROME_NAMES = Object.freeze(['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']);
/** Chrome writes the port it bound (line 1) and the browser target's path (line 2) here, in its user-data-dir. */
const PORT_FILE = 'DevToolsActivePort';
/** How long a launch waits for a NEW port file before the named refusal `cdp_port_missing` (measured: ~160–320 ms). */
const PORT_WAIT_MS = 5000;
const PORT_STEP_MS = 50;
/** The driver version the attach facts above were MEASURED on (VibeSpace's pin) — an older or unknown driver keeps the
 *  driver road: `--cdp` never launching, `close` never ending the attached Chrome, the connection rules are 0.38.2's. */
const ATTACH_MIN_DRIVER = '0.38.2';
/** Is `v` ('0.38.2', 'agent-browser 0.38.2') at least `min`? Unknown ⇒ false. */
function driverAtLeast(v, min = ATTACH_MIN_DRIVER) {
  const parse = (x) => { const m = /(\d+)\.(\d+)\.(\d+)/.exec(String(x == null ? '' : x)); return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null; };
  const a = parse(v), b = parse(min);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
}
/** The socket path tail past a socket root for our name shapes (`<root>/namespaces/vs-bp-<8 hex>/run/vs-bk-<8 hex>.sock`). */
const SOCKET_TAIL_BYTES = '/namespaces/vs-bp-00000000/run/vs-bk-00000000.sock'.length;
const SOCKET_PATH_MAX = 103;
const HUB_ID_RE = /^h[a-z2-7]{10}$/;   // a VibeSpace's own id (src/hub-mark.js; this file imports nothing: test-browser-attach-folder holds the two equal)
/** The launch keys a CDP call must never carry (any of them is a LAUNCH request of the driver's): dropped from every
 *  keeper call on an attach record — the endpoint rides `--cdp` instead, the socket root is the config's own. */
const ATTACH_DROP_ENV = Object.freeze(['AGENT_BROWSER_PROFILE', 'AGENT_BROWSER_CDP', 'AGENT_BROWSER_AUTO_CONNECT', 'AGENT_BROWSER_HEADED', 'AGENT_BROWSER_EXECUTABLE_PATH', 'AGENT_BROWSER_ARGS', 'AGENT_BROWSER_PROVIDER', 'AGENT_BROWSER_SOCKET_DIR']);

/** Is ONE argv item a switch the attach road forbids (the bare switch or its `=value` form)? The census and the engine's
 *  strip ask this one rule. B-0528: in either spelling — Chromium reads `-x` as `--x` (the engine walls' `^--?` rule,
 *  src/browser-engines.js), so an engine's single-dash `-disable-sync` reached Chrome unsaid before. */
const isForbiddenSwitch = (x) => { const s = /^-[^-]/.test(x) ? '-' + x : x; return ATTACH_FORBIDDEN.some((f) => s === f || s.startsWith(f + '=')); };
/** The census over ONE argv: `{ok, missing, forbidden, userDataDir}` — every required flag present, none forbidden, exactly
 *  one --user-data-dir. */
function argvVerdict(argv) {
  const a = Array.isArray(argv) ? argv.map(String) : [];
  const missing = ATTACH_REQUIRED.filter((f) => !a.includes(f));
  const forbidden = a.filter(isForbiddenSwitch);
  const userDataDir = a.filter((x) => x.startsWith('--user-data-dir=')).length === 1;
  return { ok: !missing.length && !forbidden.length && userDataDir, missing, forbidden, userDataDir };
}
/** lane hotfix-attach-engine-args (2.369.375; the owner's hub: the custom kernel's plugin passes a driver-road switch, and every
 *  profile on it was refused `bad_argv`): an ENGINE's launch arguments are additive switches the hub judges — one THIS road
 *  forbids is the hub's to DROP and SAY, never a reason to refuse the engine (its author cannot know this road's rules; the hub
 *  owns the attach argv, q-026 §2.1). → `{kept, dropped}`, each in the engine's order. Only the engine's part passes here: a
 *  forbidden switch the hub itself puts in the argv is still the census's red. */
function stripForbidden(extra) {
  const kept = [], dropped = [];
  for (const x of Array.isArray(extra) ? extra.map(String) : []) (isForbiddenSwitch(x) ? dropped : kept).push(x);
  return { kept, dropped };
}
/** argv items as ONE journal-safe text: a plain switch as it is, anything else (a space, a quote, a control character) JSON-quoted;
 *  at most 8, each cut at 200 characters. */
function argvItemsText(items) {
  const a = (Array.isArray(items) ? items : []).map(String);
  const shown = a.slice(0, 8).map((x) => (/^[\x21-\x7e]{1,200}$/.test(x) && !/["'\\`]/.test(x) ? x : JSON.stringify(x.slice(0, 200))));
  return shown.join(' ') + (a.length > 8 ? ` (+${a.length - 8} more)` : '');
}
/** The sentence a dropped engine switch is said in (the keeper's journal line): `engine` = the plugin's id. */
function droppedWords({ engine = '', dropped = [] } = {}) {
  const list = Array.isArray(dropped) ? dropped.map(String) : [];
  return `engine ${String(engine || '?').slice(0, 80)}'s launch switch${list.length === 1 ? '' : 'es'} ${argvItemsText(list)} dropped on the attach road (driver-only; the attach road needs Chrome's sign-in entry)`;
}
/** THE ARGV of an attach launch (design §2.1): the required flags, the profile's directory, the profile store, the quiet
 *  log switches and the keeper's launch mark (both handed in: browser-stderr / browser-profiles spell them), then
 *  `about:blank` (Chrome's first tab blank — no New Tab page fetching anything). `extra` (lane engine-plugin) = a browser
 *  ENGINE's own launch arguments, before the mark: a switch this road forbids is DROPPED (stripForbidden — the answer's
 *  `dropped`, for the caller to say), the rest judged by the same census (a second --user-data-dir refuses the whole argv).
 *  → `{ok, argv, dropped}` | `{ok:false, code, error, offending, dropped}` (`offending` = the argv items the census names). */
function attachArgv({ profileDir, mark = null, hub = null, quiet = [], url = 'about:blank', extra = [] } = {}) {   // row B-456e U3: `hub` = the hub's switch (browser-profiles hubMarkArg), beside the mark
  if (typeof profileDir !== 'string' || !profileDir.startsWith('/')) return { ok: false, code: 'bad_profile_dir', error: "the attach launch needs the profile's absolute directory" };
  const eng = stripForbidden(extra);
  eng.kept = eng.kept.filter((x) => !/^-{1,2}vibespace-(?:keeper|hub)(?:=|$)/.test(String(x)));   // row B-456e U3: an engine's list never carries the keeper's switches (only the keeper writes them)
  const argv = ['--remote-debugging-port=0', `--user-data-dir=${profileDir}`, '--no-first-run', '--no-default-browser-check', '--ozone-platform=x11',
    '--disable-blink-features=AutomationControlled', '--disable-background-networking', ...PROFILE_STORE, ...(Array.isArray(quiet) ? quiet.map(String) : []), ...eng.kept, ...(mark ? [String(mark)] : []), ...(mark && hub ? [String(hub)] : []), String(url || 'about:blank')];
  const v = argvVerdict(argv);
  if (v.ok) return { ok: true, argv, dropped: eng.dropped };
  const dirs = argv.filter((x) => x.startsWith('--user-data-dir='));
  return { ok: false, code: 'bad_argv', error: `the attach argv failed its census (missing ${v.missing.join(' ') || '-'}; forbidden ${v.forbidden.join(' ') || '-'}${v.userDataDir ? '' : `; --user-data-dir ×${dirs.length}`})`, offending: [...v.forbidden, ...(v.userDataDir ? [] : dirs)], dropped: eng.dropped };
}
/** `DevToolsActivePort`'s text → `{port, wsPath}` | null (a half-written file is null: line 2 not there yet). */
function parsePortFile(text) {
  const [l1 = '', l2 = ''] = String(text == null ? '' : text).split('\n');
  if (!/^\d{1,5}$/.test(l1.trim())) return null;
  const port = Number(l1.trim());
  if (port < 1 || port > 65535) return null;
  const p = l2.trim();
  return /^\/devtools\/browser\/[A-Za-z0-9-]+$/.test(p) ? { port, wsPath: p } : null;
}
/** THE PORT FILE'S THREE STATES for a launch spawned at `spawnedAt` (ms): `new` (written AFTER the spawn and whole ⇒ its
 *  port is this launch's `cdpUrl`), `stale` (there, but not written by this launch — a killed Chrome's names a dead port:
 *  NEVER connected to), `missing` (absent, or a new one still half-written ⇒ keep polling). */
function portFileVerdict({ text = null, mtimeMs = null, spawnedAt = 0 } = {}) {
  if (text == null || mtimeMs == null) return { state: 'missing', port: null, wsPath: null };
  if (!(Number(mtimeMs) > Number(spawnedAt))) return { state: 'stale', port: null, wsPath: null };
  const p = parsePortFile(text);
  return p ? { state: 'new', port: p.port, wsPath: p.wsPath } : { state: 'missing', port: null, wsPath: null };
}
const cdpUrlOf = (port, wsPath) => `ws://127.0.0.1:${Number(port)}${wsPath}`;
/** r13289 THE SIGN-IN GUARD (主开发 r13293 (11), after the vendor lens r13383): the sign-in switch (src/browser-verbs.js SIGNIN_OFF_ARG)
 *  goes ONLY to a user-data folder in which NO profile holds a browser-level sign-in. On one that holds one, a start with sign-in off
 *  clears that primary account AND revokes the refresh tokens of ALL its accounts on the server (their Google web cookies with them);
 *  under accepted management, at any consent level, Chrome instead shows its own «this profile will be deleted» box (the vendor's source
 *  at 159.0.8154.58: chrome/browser/signin/accounts_policy_manager.cc EnsurePrimaryAccountAllowedForProfile, at every regular profile's
 *  load) — NEVER for a person's profile by our hand.
 *  THE WITNESSES (the vendor's source at 159.0.8154.58): the primary account's id `google.services.account_id` (nested on disk; written
 *  for a sign-in without sync too, an EMPTY string after a sign-out, absent on a profile that never signed in —
 *  components/signin/public/base/signin_pref_names.cc, primary_account_manager.cc), read in BOTH of each profile directory's files:
 *  `Preferences` and `Secure Preferences` (on macOS and on Windows outside a domain it is a protected pref kept in Secure Preferences —
 *  chrome/browser/prefs/chrome_pref_service_factory.cc — and a folder carried from such a machine holds it there); and Local State's
 *  `profile.info_cache.<directory>.gaia_id`. EVERY profile directory the folder holds is judged (the switch acts on every profile the
 *  process loads; the vendor's own work-profile road leaves the account in «Profile 1»): each directory holding either file, and each
 *  one Local State's info_cache names, at most SIGNIN_DIRS_MAX (past that: unread).
 *  `reads` = the caller's bounded reads, off the loop: {folder: 'absent' | 'present' | {state:'unread', code}, overBound, localState: R,
 *  dirs: {<name>: {prefs: R, secure: R}}}, each R = {state:'absent'} | {state:'read', text} | {state:'unread', code}.
 *  → {give, why}: `new` ONLY for a folder that is absent or holds no profile directory and no Local State; `signed-in` when any witness
 *  holds a value; `unread:<code>` when a witness stands and cannot be read, is over its bound or does not parse, or a profile directory
 *  stands WITHOUT its Preferences (`no-preferences`: Chrome restores the file from its writer's leftover temp file before reading —
 *  base/files/important_file_writer.h); else `no-sign-in`. NOT READ IS NEVER «NO SIGN-IN». PURE. */
const SIGNIN_PROFILE_FILES = Object.freeze({ prefs: 'Preferences', secure: 'Secure Preferences' });
const SIGNIN_LOCAL_STATE = 'Local State';
const SIGNIN_PREFS_MAX_BYTES = 4 * 1024 * 1024;
const SIGNIN_DIRS_MAX = 16;
const SIGNIN_ENTRIES_MAX = 256;
const signinParse = (r) => {   // R → {absent} | {obj} | {why}
  if (!r || r.state === 'absent') return { absent: true };
  if (r.state !== 'read' || typeof r.text !== 'string') return { why: `unread:${String((r && r.code) || 'unknown').slice(0, 40)}` };
  if (r.text.length > SIGNIN_PREFS_MAX_BYTES) return { why: 'unread:too-big' };   // the caller bounds the bytes by its stat too
  let o = null;
  try { o = JSON.parse(r.text); } catch { return { why: 'unread:not-json' }; }
  return o && typeof o === 'object' && !Array.isArray(o) ? { obj: o } : { why: 'unread:not-json' };
};
const held = (v) => v !== undefined && v !== null && v !== '';   // an id, or a shape this rule does not know: it stands for a sign-in
const accountIn = (o) => { const g = o && o.google && typeof o.google === 'object' ? o.google : null, sv = g && g.services && typeof g.services === 'object' ? g.services : null; return sv ? sv.account_id : undefined; };
/** Local State's text → {names, signed, why}: the profile directories its info_cache names, and whether any carries a gaia_id. PURE. */
function signinInfoCacheOf(r) {
  const ls = signinParse(r);
  if (ls.absent) return { names: [], signed: false, why: null };
  if (ls.why) return { names: [], signed: false, why: ls.why };
  const ic = ls.obj.profile && typeof ls.obj.profile === 'object' && ls.obj.profile.info_cache && typeof ls.obj.profile.info_cache === 'object' && !Array.isArray(ls.obj.profile.info_cache) ? ls.obj.profile.info_cache : {};
  const names = Object.keys(ic).filter((n) => n && !n.includes('/') && n !== '.' && n !== '..');
  return { names, signed: names.some((n) => ic[n] && typeof ic[n] === 'object' && held(ic[n].gaia_id)), why: null };
}
function signinGuard(reads) {
  const r = reads && typeof reads === 'object' ? reads : {};
  if (r.folder === 'absent') return { give: true, why: 'new' };
  if (r.folder !== 'present') return { give: false, why: `unread:${String((r.folder && r.folder.code) || 'unknown').slice(0, 40)}` };
  if (r.overBound) return { give: false, why: 'unread:too-many' };
  const ls = r.localInfo && Array.isArray(r.localInfo.names) ? r.localInfo : signinInfoCacheOf(r.localState);   // r13425 (5): the reader's one parse, when handed
  const dirs = r.dirs && typeof r.dirs === 'object' ? r.dirs : {};
  const names = Object.keys(dirs);
  if (!names.length && (!r.localState || r.localState.state === 'absent')) return { give: true, why: 'new' };
  let signed = ls.signed, unread = ls.why;
  for (const n of names) {
    const d = dirs[n] || {};
    const pf = signinParse(d.prefs), sf = signinParse(d.secure);
    if (pf.absent) unread = unread || 'unread:no-preferences';
    for (const f of [pf, sf]) { if (f.why) unread = unread || f.why; else if (f.obj && held(accountIn(f.obj))) signed = true; }
  }
  if (signed) return { give: false, why: 'signed-in' };
  if (unread) return { give: false, why: unread };
  return { give: true, why: 'no-sign-in' };
}
/** r13289 THE ONE-WAY LAW's refusal (主开发 r13383, its sentence ruled r13384): a profile once given the switch is never started WITHOUT it
 *  by the product's own doubt — its Google web sign-ins made under the switch are cookies with no Chrome token, and the first start
 *  without it signs every Google account of that profile out (the vendor's source at 159.0.8154.58, read; NOT OBSERVED). The server's
 *  English sentence; the page says it in its own language by the code (src/lib/browser-build-model.js buildRefusalWords). PURE. */
const signinUnreadWords = (label, why) => `"${String(label || '').slice(0, 80)}" was not started: its sign-in state could not be read (${String(why || 'unread').slice(0, 60)}). Starting it now could sign its Google accounts out, so nothing was started. Try again in a moment.`;
/** The refusal when no new port file came: said by name — the keeper never connects to a port this launch did not write. */
function portMissing({ waitedMs = PORT_WAIT_MS, stale = false } = {}) {
  return { code: 'cdp_port_missing', error: `Chrome wrote no new ${PORT_FILE} within ${Math.round(waitedMs / 100) / 10} s${stale ? ' (only the stale one a previous Chrome left, naming a dead port)' : ''} — the keeper never connects to a port this launch did not write; the browser was ended` };
}
/** THE SOCKET DIR OF ONE CONFIG (design §2.1: `close --all` must not cross configs): `<base>/vs-ab-<uid>/<profileId>` —
 *  the short per-uid root (browser-profiles' `socketDirDecision` spelling) + the profile's own directory. Every keeper call
 *  on an attach record and the agent's own pairs name it, so a session of this config lives there and nowhere else.
 *  Row B-3f56 (主开发 r16825): …AND THE VIBESPACE'S OWN ID AFTER THE PROFILE'S (`<profileId>-<hub>`): a copy of a data folder holds the same
 *  profiles and the same conversations, so without it two VibeSpaces of one user met in one folder. `hub` null (an id that is not certain) =
 *  the name without it. THE ONE FUNCTION THAT GIVES THE NAME: every reader takes the folder from the record of the browser that was opened with
 *  it (`rec.socketDir`; test-browser-attach-folder's census), so a browser opened under an older name goes on where it is.
 *  → `{dir, parent, bytes, fits}` (bytes = the longest socket path our names make under it). */
function attachSocketDir({ base = '/tmp', uid = null, profileId, hub = null } = {}) {
  const b = /^\/[A-Za-z0-9._/-]*$/.test(String(base || '')) ? String(base).replace(/\/+$/, '') : '/tmp';
  const parent = `${b}/vs-ab-${Number.isInteger(uid) && uid >= 0 ? uid : 'u'}`;
  const id = /^[a-z0-9][a-z0-9-]{0,40}$/i.test(String(profileId || '')) ? String(profileId) : null;
  if (!id) return { dir: null, parent, bytes: 0, fits: false };
  const dir = `${parent}/${id}${HUB_ID_RE.test(String(hub == null ? '' : hub)) ? `-${hub}` : ''}`;
  const bytes = dir.length + SOCKET_TAIL_BYTES; // ASCII by construction (the base and the id are both checked above): characters = bytes
  return { dir, parent, bytes, fits: bytes <= SOCKET_PATH_MAX };
}
/** ONE keeper call on an attach record: `--cdp <the record's ws url>` first (the SAME value the agent's pairs carry — another
 *  spelling re-launches the session's connection, measured), the launch keys dropped, the config's own socket root. */
function attachCall(args, env, { cdp, socketDir } = {}) {
  const e = { ...(env || {}) };
  for (const k of ATTACH_DROP_ENV) delete e[k];
  if (socketDir) e.AGENT_BROWSER_SOCKET_DIR = String(socketDir);
  return { args: ['--cdp', String(cdp), ...(Array.isArray(args) ? args.map(String) : [])], env: e };
}
/**
 * THE ROAD of one launch → `{launch: 'attach' | 'driver', why}` (the record carries both — the fact the panel and the agent
 * read). Attach needs: a launch on THIS machine of a row that STARTS its own browser without its own launch flags, a
 * window wanted (an explicit headless ask keeps the driver's headless launch), the display keeper
 * wired, the driver at the version the attach facts were measured on (ATTACH_MIN_DRIVER), xpra + xauth on the machine, and
 * a Chrome executable found. Everything else is the driver road, said.
 */
function launchRoad({ local = true, starts = true, ownLaunch = false, headed = null, wired = false, driverVersion = null, xpra = false, exe = null } = {}) {
  const driver = (why) => ({ launch: 'driver', why });
  if (!local) return driver('on another machine — its own launch');
  if (!starts) return driver('not a browser VibeSpace starts');
  if (ownLaunch) return driver("this backend's own launch (its build carries its flags)");
  if (headed === false) return driver('a headless browser was asked for (Settings) — the driver launches it');
  if (!wired) return driver('no display keeper in this process');
  if (!driverAtLeast(driverVersion)) return driver(`the browser driver ${driverVersion || '(version unknown)'} is older than ${ATTACH_MIN_DRIVER}, the version the attach road was measured on — it launches its own browser`);
  if (!xpra) return driver(HIDDEN_WINDOW_WHY);
  if (!exe) return driver('no Google Chrome on this machine — the driver launches its own browser in a hidden window (cannot sign in to Google)');
  return { launch: 'attach', why: 'Google Chrome on its own display (xpra) — a real window you can take over, and it can sign in to Google' };
}
/** How the hidden-window fallback is said (the rung below; design §2.1): one sentence on the record. */
const HIDDEN_WINDOW_WHY = 'no xpra on this machine — the hidden window: the driver starts its own invisible display, and its launch always passes --disable-sync, so this browser cannot sign in to Google';

module.exports = {
  ATTACH_REQUIRED, ATTACH_FORBIDDEN, ATTACH_MIN_DRIVER, driverAtLeast, PROFILE_STORE, CHROME_NAMES, PORT_FILE, PORT_WAIT_MS, PORT_STEP_MS, SOCKET_TAIL_BYTES, SOCKET_PATH_MAX, ATTACH_DROP_ENV, HIDDEN_WINDOW_WHY,
  SIGNIN_PROFILE_FILES, SIGNIN_LOCAL_STATE, SIGNIN_PREFS_MAX_BYTES, SIGNIN_DIRS_MAX, SIGNIN_ENTRIES_MAX, signinInfoCacheOf, signinGuard, signinUnreadWords, // r13289: the sign-in guard (PURE)
  argvVerdict, attachArgv, stripForbidden, argvItemsText, droppedWords, parsePortFile, portFileVerdict, cdpUrlOf, portMissing, attachSocketDir, attachCall, launchRoad,
};
