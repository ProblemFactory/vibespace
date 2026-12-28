'use strict';
/**
 * WHICH CHROME BUILD A PROFILE RUNS — SHARED (node builtins + the PURE switch model; the daemon bundles it through
 * src/browser-serve.js). Lane browser-admin 2a (2026-10-01, the owner: "不能pin指定版本").
 *
 * THE FACT. The browser CLI keeps one directory per Chrome build it installed under the account's
 * `~/.agent-browser/browsers/` — measured on this box: `chrome-146.0.7680.153/chrome`, `chrome-151.0.7922.34/chrome`
 * (Chrome for Testing's linux layout: the executable `chrome` at the top of the build's directory). Which builds a
 * machine HAS is a fact about THAT machine (`listBuilds`, run where the browser runs: in-process for this machine, the
 * `browser-serve` op's `builds` action inside a paired machine's daemon — capability `browser-builds`; an older daemon
 * is never asked, it is refused "cannot list builds" by name, never a hang).
 *
 * THE CHOICE. `profile.browser` = `{kind:'default'}` (the CLI's own pick — what every profile ran before this lane)
 * | `{kind:'build', version}` (a build in that machine's list) | `{kind:'path', path}` (a chrome file the user names —
 * a HUMAN act, cookie-only) | `{kind:'plugin', id}` (lane engine-plugin: a
 * BROWSER ENGINE plugin's kernel — src/browser-engines.js; its probe answer is a fact the caller hands in). The agent can never set one:
 * `--executable-path` stays a refused LAUNCH flag, `install` stays NOT_OFFERED, and `by !== 'user'` is refused here.
 *
 * THE VERDICT (`browserChoiceVerdict`), one order everywhere (the create, Change build…, every launch): a choice is
 * well-formed · the user's · for chromium (a cdp / cloud browser is not started by us) · the build is in THAT machine's list and its `chrome` is a regular executable file (a path: the
 * same, read where it runs) · not older than the major that last wrote the profile's directory (the §7.4 version
 * ladder — `SW.versionLadder`; a directory nothing ever wrote has no ladder). A build that VANISHED is refused at the
 * launch by name (`browser_build_missing`) — never a silent fall back to another build.
 *
 * THE LAUNCH. The keeper hands the chosen executable to the CLI through `AGENT_BROWSER_EXECUTABLE_PATH`
 * (`SW.launchEnvFor('chromium', {executablePath})`) on EVERY call of the browser's own session — the measured relaunch
 * rule (a later call whose launch view differs relaunches Chrome, measured on 0.38.1).
 */
const fs = require('fs');
const path = require('path');
const SW = require('./browser-switch.js');
const BE = require('./browser-engines.js'); // lane engine-plugin: PURE — the {kind:'plugin'} fragment, its codes, its words

/** Where the CLI keeps its Chrome builds, relative to the account's home. */
const BUILDS_REL = path.join('.agent-browser', 'browsers');
/** A build directory's name: `chrome-<dotted version>` (Chrome for Testing: four parts; three accepted). */
const BUILD_DIR_RE = /^chrome-(\d{2,4}(?:\.\d{1,6}){2,3})$/;
const VERSION_RE = /^\d{2,4}(?:\.\d{1,6}){2,3}$/;
/** The listing's bound (a directory a person fills by hand stays small; a runaway one is cut, said by `cut`). */
const BUILDS_MAX = 64;
/** Every refusal this module answers — a closed set the routes' STATUS table mirrors. */
const BUILD_CODES = Object.freeze(['browser_choice_invalid', 'browser_choice_user_only', 'browser_choice_provider', 'builds_unsupported', 'builds_unreadable', 'browser_build_missing', 'browser_build_not_executable', 'browser_path_missing', 'browser_path_not_executable', 'downgrade_refused', 'downgrade_unknown', 'browser_engine_older',
  // lane chrome-builds-download (design 004): the download's refusals, each said by name
  'build_platform_unsupported', 'disk', 'build_present', 'build_version_invalid', 'build_version_unknown', 'build_list_invalid', 'build_list_unreachable', 'build_url_offhost', 'build_fetch_failed', 'build_check_failed', 'build_zip_shape', 'build_unpack_failed', 'build_verify_failed', 'build_in_use', 'build_not_downloaded', 'build_removing', 'build_being_removed', 'unzip_unavailable', 'install_running', 'build_stalled',
  // lane engine-plugin: a browser ENGINE's refusals (src/browser-engines.js ENGINE_CODES), each said by name
  ...BE.ENGINE_CODES]);

/** `chrome-151.0.7922.34` → `{version:'151.0.7922.34', major:151}`; null for anything else. */
function parseBuildDir(name) {
  const m = BUILD_DIR_RE.exec(String(name == null ? '' : name));
  return m ? { version: m[1], major: Number(m[1].split('.')[0]) } : null;
}
/** Numeric compare of two dotted versions (a missing part = 0). */
function compareVersions(a, b) {
  const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0 ? -1 : 1; }
  return 0;
}
/** The executable of a build directory (the measured linux layout; the same file name on every platform the CLI's
 *  `install` writes `chrome` for — a platform whose layout differs simply lists the build as not usable, with why). */
function buildExecutable(root, version) { return path.join(String(root), `chrome-${String(version)}`, 'chrome'); }

/** The facts of ONE file the launch would run: a regular file, executable. `{usable, why}` (why = a code). */
function fileFact(p, { fsImpl = fs } = {}) {
  let st;
  try { st = fsImpl.statSync(p); } catch { return { usable: false, why: 'missing' }; }
  if (!st.isFile()) return { usable: false, why: 'not-a-file' };
  if (!(st.mode & 0o111)) return { usable: false, why: 'not-executable' };
  return { usable: true, why: null };
}

/**
 * THE MACHINE FACT: the builds under `<homeDir>/.agent-browser/browsers` on the machine this runs on. Never throws.
 * → `{ok:true, root, builds:[{version, major, path, usable, why}], missing, cut}` (newest first; `missing` = no such
 * directory — no build was ever installed; `cut` = more than BUILDS_MAX entries) | `{ok:false, code:'builds_unreadable',
 * error, root}` (the directory exists and cannot be read — never reported as "no builds").
 */
function listBuilds({ homeDir, fsImpl = fs } = {}) {
  const root = path.join(String(homeDir || ''), BUILDS_REL);
  let names;
  try { names = fsImpl.readdirSync(root); }
  catch (e) {
    if (e && e.code === 'ENOENT') return { ok: true, root, builds: [], missing: true, cut: false };
    return { ok: false, code: 'builds_unreadable', error: `the Chrome builds folder ${root} could not be read (${e && e.code ? e.code : e && e.message})`, root };
  }
  const parsed = names.map((n) => parseBuildDir(n)).filter(Boolean).sort((a, b) => compareVersions(b.version, a.version));
  const cut = parsed.length > BUILDS_MAX;
  const builds = parsed.slice(0, BUILDS_MAX).map((b) => { const exe = buildExecutable(root, b.version); return { ...b, path: exe, ...fileFact(exe, { fsImpl }) }; });
  return { ok: true, root, builds, missing: false, cut };
}

/** A choice, normalised: the default | a build by version | an absolute path to a chrome file | an engine plugin by its id.
 *  null = not a choice. */
function normalizeBrowserChoice(v) {
  if (v == null || v === '' || v === 'default') return { kind: 'default' };
  if (typeof v !== 'object' || Array.isArray(v)) return null;
  const kind = String(v.kind || '');
  if (kind === 'default') return { kind: 'default' };
  if (kind === 'build') { const ver = String(v.version == null ? '' : v.version).trim(); return VERSION_RE.test(ver) ? { kind: 'build', version: ver } : null; }
  if (kind === 'path') {
    const p = String(v.path == null ? '' : v.path);
    if (!p.startsWith('/') || p.length > 4096 || /[\0\n\r]/.test(p)) return null;
    const n = path.posix.normalize(p);
    return n === '/' ? null : { kind: 'path', path: n };
  }
  if (kind === 'plugin') { const id = String(v.id == null ? '' : v.id); return BE.ID_RE.test(id) ? { kind: 'plugin', id } : null; } // lane engine-plugin
  return null;
}
/** Two choices name the same thing. */
function sameChoice(a, b) {
  const x = normalizeBrowserChoice(a) || { kind: 'default' }, y = normalizeBrowserChoice(b) || { kind: 'default' };
  return x.kind === y.kind && (x.kind === 'default' || (x.kind === 'build' ? x.version === y.version : x.kind === 'plugin' ? x.id === y.id : x.path === y.path));
}

/**
 * THE VERDICT, in this order and no other (each rung closes a place that would otherwise fail silently):
 *   1 a well-formed choice · 2 the default asks nothing (ok, no executable) · 3 the USER's (an agent never chooses a
 *   build) · 4 chromium only · 5 the machine's list could be read (`builds` null ⇒ `buildsError` or builds_unsupported)
 *   · 6 the build is listed / the path exists · 7 its `chrome` is a regular executable file · 8 the version ladder when
 *   the directory was ever written (`written`) and the check asks for it (`ladder`, the create / Change build… — a
 *   launch runs the build already judged).
 * Inputs: `builds` = a `listBuilds` answer for THE machine the profile runs on; `pathFact` = `fileFact` of a named path
 * read on that machine (null ⇒ not read: a paired machine's path is judged there, at its start); `machine` = its name
 * in sentences; `engine` (lane engine-plugin) = an engine plugin's PROBE answer the caller read (src/server/browser-engines.js
 * probe → its `fact`, or the refusal `{code, error}`) — a fact like `builds`, never asked here (null ⇒ browser_engine_missing).
 * → `{ok:true, choice, executablePath, version, major}` | `{ok:false, code, error, …}`.
 */
function browserChoiceVerdict({ choice, provider = null, by = 'user', builds = null, buildsError = null, pathFact = null, engine = null, machine = 'this computer', label = 'this profile', recordedMajor = null, dirMajor = null, written = false, ladder = false, confirmed = false } = {}) {
  const c = normalizeBrowserChoice(choice);
  if (!c) return { ok: false, code: 'browser_choice_invalid', error: 'a browser build is {kind:"default"} | {kind:"build", version:"151.0.7922.34"} | {kind:"path", path:"/absolute/path/to/chrome"} | {kind:"plugin", id:"publisher.engine"}' };
  if (c.kind === 'default') return { ok: true, choice: c, executablePath: null, version: null, major: null };
  if (by !== 'user') return { ok: false, code: 'browser_choice_user_only', error: 'which Chrome build a profile runs is the user\'s choice (Agent browser panel → Change build…) — an agent never sets one; `vibespace-browser providers` lists the builds this machine has' };
  if (!(require('./browser-profiles.js').providerRow(provider) || {}).buildChoice) return { ok: false, code: 'browser_choice_provider', error: `a Chrome build is chosen for a Chromium profile only — "${label}" runs ${provider} (a connected or cloud browser is not started by VibeSpace)` };
  let executablePath, version = null, major = null;
  if (c.kind === 'build') {
    if (!builds || builds.ok === false) {
      const e = buildsError || (builds && builds.ok === false ? builds : null);
      return { ok: false, code: (e && e.code) || 'builds_unsupported', error: (e && e.error) || `the Chrome builds on ${machine} could not be listed` };
    }
    const b = (builds.builds || []).find((x) => x && x.version === c.version);
    if (!b) return { ok: false, code: 'browser_build_missing', version: c.version, error: `Chrome ${c.version} is not installed on ${machine} (no ~/.agent-browser/browsers/chrome-${c.version}) — pick another build, or install it there and choose it again` };
    if (!b.usable) return { ok: false, code: 'browser_build_not_executable', version: c.version, why: b.why, error: `Chrome ${c.version} on ${machine} has no runnable chrome file (${b.why === 'missing' ? 'chrome is missing from its folder' : b.why === 'not-executable' ? 'chrome is not executable' : 'chrome is not a regular file'})` };
    executablePath = b.path; version = b.version; major = b.major;
  } else if (c.kind === 'plugin') {
    // lane engine-plugin: the engine is there · its kernel installed and executable · its protocol (src/browser-engines.js)
    const ev = BE.engineChoiceVerdict({ choice: c, engine, machine });
    if (!ev.ok) return { ok: false, code: ev.code, error: ev.error, engine: c.id, ...(ev.failed ? { failed: ev.failed } : {}) };
    executablePath = ev.executablePath; version = ev.version; major = ev.major;
  } else {
    if (pathFact && !pathFact.usable) return { ok: false, code: pathFact.why === 'missing' ? 'browser_path_missing' : 'browser_path_not_executable', why: pathFact.why, error: pathFact.why === 'missing' ? `there is no file at ${c.path} on ${machine}` : `${c.path} on ${machine} is not a runnable file (${pathFact.why})` };
    executablePath = c.path;
  }
  if (ladder && written) {
    const lv = SW.versionLadder({ target: c.kind === 'plugin' ? `${BE.engineWords({ id: c.id, label: engine && engine.label })}${version ? ' (' + version + ')' : ''}` : version ? `Chrome ${version}` : `the chrome at ${c.path}`, targetMajor: major, recordedMajor, dirMajor, confirmed });
    // L1b r2: an OWNER's program VibeSpace has not measured yet (a new file, a stale record) is not judged by any other word — asked
    const unmeasured = c.kind === 'plugin' && engine && engine.source === 'user' && major == null;
    if (!lv.ok) return { ok: false, code: lv.code, error: unmeasured && lv.code === 'downgrade_unknown' ? `${BE.engineWords({ id: c.id, label: engine.label })}: the program you named is not measured yet (VibeSpace measures it at its next launch), so which Chromium major it runs is not known — ${lv.wrote != null ? `this directory was last written by Chromium ${lv.wrote}, and a lower major would be refused by Chromium one-way` : 'nothing has recorded which Chromium major wrote this directory'}; confirm once to switch anyway` : lv.error, needsConfirm: !!lv.needsConfirm, waysOut: lv.waysOut || [], wrote: lv.wrote != null ? lv.wrote : null, targetMajor: major, ...(unmeasured ? { unmeasured: true } : {}) };
  }
  return { ok: true, choice: c, executablePath, version, major };
}

/** The build a RUNNING browser reports (its own `/json/version` "Browser": `Chrome/151.0.7922.34`, `HeadlessChrome/…`)
 *  — the FACT, never the choice. null when it names none. */
function runningBuildOf(browserString) {
  const m = /(?:Headless)?(?:Chrome|Chromium)\/(\d{2,4}(?:\.\d{1,6}){1,3})/i.exec(String(browserString || ''));
  return m ? m[1] : null;
}
/** The choice as the USER's surfaces read it (the panel row, the Change build… dialog: the path he typed is his). */
function choiceView(choice) {
  const c = normalizeBrowserChoice(choice) || { kind: 'default' };
  return c.kind === 'build' ? { kind: 'build', version: c.version } : c.kind === 'path' ? { kind: 'path', path: c.path } : c.kind === 'plugin' ? { kind: 'plugin', id: c.id } : { kind: 'default' };
}
/** verify r1 (F5): what an AGENT may read of a choice — a FACT by kind: a build by its version, a chrome file the user named
 *  by KIND ONLY (its path is a place on the machine the user chose; versions only cross to an agent, never a path). */
function agentChoiceView(choice) {
  const c = normalizeBrowserChoice(choice) || { kind: 'default' };
  return c.kind === 'build' ? { kind: 'build', version: c.version } : c.kind === 'path' ? { kind: 'path' } : c.kind === 'plugin' ? { kind: 'plugin', id: c.id } : { kind: 'default' }; // lane engine-plugin: an engine plugin's id is a public name, never a path
}
/** verify r1 (F5): a vanished build's mark for an AGENT — the version of a build, never the path of a named file. */
function agentMissingView(m) {
  if (!m || typeof m !== 'object') return null;
  return { kind: m.kind || null, what: m.kind === 'path' ? null : (m.what || null), at: m.at || null, code: m.code || null };
}

/** A choice in the agent's / the journal's words (English — the client words its own with t()). `engineLabel` = an engine
 *  plugin's own label when the caller has it (else its id). */
function buildWords(choice, { engineLabel = '' } = {}) {
  const c = normalizeBrowserChoice(choice) || { kind: 'default' };
  return c.kind === 'build' ? `Chrome ${c.version}` : c.kind === 'path' ? `the chrome at ${c.path}` : c.kind === 'plugin' ? BE.engineWords({ id: c.id, label: engineLabel }) : 'the default build';
}
/** lane engine-spi-egress L1b r2: the For-you words of a refused OWNER's program (an engine whose source is `user`) — each an i18n key
 *  the client says in its language (the item's `i18n`), filled in English for the stored text. Never «kernel», never «install» or
 *  «download» (there is nothing to download: the door answers 409 engine_source_user), never the path: the door is the plugin's
 *  Program file row. scripts/i18n-check.mjs requires each in both dicts. */
const PROGRAM_NOTICE_WORDS = Object.freeze({
  unset: '"{task}" cannot start: {plugin} has no program set — open ⚙ → Plugins → {plugin} → Program file and name one',
  refused: '"{task}" cannot start: the program you named for {plugin} cannot be run ({why}) — open ⚙ → Plugins → {plugin} → Program file',
  detail: 'The profile "{task}" runs the program you name in the settings of {plugin}, so its browser did not start (VibeSpace never switches it to Chrome by itself). Name a program that runs in ⚙ → Plugins → {plugin} → Program file — or choose Change build… on "{task}" in the Agent browser panel to pick a Chrome build — and the next command starts it.',
  // L1b r3: an engine (either source) whose launch names ANOTHER program through a launcher switch (src/browser-engines.js LAUNCHER_SWITCHES)
  launcher: '"{task}" cannot start: {plugin} names another program through {switch} — a plugin never names the program it runs',
  launcherDetail: 'VibeSpace started nothing for "{task}": the launch answer of {plugin} names another program through {switch}, and VibeSpace runs only the program it judged. Update the plugin or turn it off in ⚙ → Plugins — or choose Change build… on "{task}" in the Agent browser panel to pick a Chrome build.',
  // L1b r6: every other launch rule the verdict refuses by (src/browser-engines.js engineAnswerVerdict `rule` / `arg`)
  proxy: '"{task}" cannot start: {plugin} asked to set the proxy of its browser ({switch}) — only VibeSpace sets that proxy',
  own: '"{task}" cannot start: {plugin} asked for {switch} — only VibeSpace sets the debugging endpoint and the profile folder',
  padded: '"{task}" cannot start: {plugin} named an argument with a space at its start or end («{arg}») — a plugin may send browser switches only',
  'switch-only': '"{task}" cannot start: {plugin} named «{arg}», which is not a browser switch — a plugin may send browser switches only',
  ruleDetail: 'VibeSpace started nothing for "{task}": the launch answer of {plugin} breaks a launch rule, and VibeSpace starts a browser only inside its rules. Update the plugin or turn it off in ⚙ → Plugins — or choose Change build… on "{task}" in the Agent browser panel to pick a Chrome build.',
});
/** …and why the program cannot run, by the core's `why` (src/browser-engines.js userBinaryVerdict) — the card's words too. */
const PROGRAM_WHY_WORDS = Object.freeze({
  missing: 'it is not there', 'not-a-file': 'it is not a file', 'not-executable': 'it is not executable', script: 'it is a script',
  platform: 'it is not a program this computer runs', shape: 'it is not one absolute path', blocked: 'it is on a storage mount that is not answering',
  unreadable: "VibeSpace can't read the file to check it — give it read permission",
});
/** `{key}` filled with `params` the way the client's t() fills it (a `{name}` with no param is kept). */
const fillKey = (key, params) => String(key).replace(/\{(\w+)\}/g, (m, k) => (params[k] === undefined ? m : String(params[k])));
/** B-cf42: the ONE For-you notice per engine version whose RUNNING kernel answers otherwise than its plugin's probe
 *  (src/browser-engines.js kernelLiveVerdict) — the live answer rules; {probe} / {live} = the kernel's feature names. */
const LIVE_KERNEL_WORDS = Object.freeze({
  standard: '{plugin} runs as standard Chrome: its browser does not answer as a VibeSpace kernel',
  standardDetail: 'Its plugin says it offers {probe}, but the running browser does not answer VibeSpace.getVersion. VibeSpace follows the running browser, so page prompts, passkeys and sign-in notes work there as on standard Chrome. Update the plugin or its kernel; the Agent browser panel shows which profiles.',
  features: '{plugin}: its running kernel offers {live}, but its plugin says {probe}',
  featuresDetail: 'VibeSpace follows the running kernel and uses only what it offers. Update the plugin or its kernel; the Agent browser panel shows which profiles.',
  protocol: '{plugin}: its running kernel speaks another VibeSpace kernel protocol, so VibeSpace uses none of what its plugin says it offers ({probe})',
  none: 'none',
});
function liveKernelNotice({ engineLabel = '', id = '', version = null, verdict = null } = {}) {
  if (!verdict || typeof verdict !== 'object') return null;
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\0-\x1f\x7f]/g, ' ').trim().slice(0, n);
  const plugin = [clean(engineLabel || id, 80), clean(version, 60)].filter(Boolean).join(' ');
  const list = (a) => (Array.isArray(a) && a.length ? a.map((f) => clean(f, 40)).join(', ') : LIVE_KERNEL_WORDS.none);
  const key = verdict.why === 'standard' ? LIVE_KERNEL_WORDS.standard : verdict.why === 'protocol' ? LIVE_KERNEL_WORDS.protocol : LIVE_KERNEL_WORDS.features, dkey = verdict.why === 'standard' ? LIVE_KERNEL_WORDS.standardDetail : LIVE_KERNEL_WORDS.featuresDetail;
  const params = { plugin, probe: list(verdict.probe), live: list(verdict.live) };
  const listI = (a) => (Array.isArray(a) && a.length ? list(a) : { key: LIVE_KERNEL_WORDS.none }); // the client says «none» in its language
  const iparams = { plugin, probe: listI(verdict.probe), live: listI(verdict.live) };
  return { text: fillKey(key, params), detail: fillKey(dkey, params), i18n: { text: { key, params: iparams }, detail: [{ key: dkey, params: iparams }] } };
}
/** The ONE For-you notice of a chosen build that is gone (the keeper files it once per profile and choice): plain words,
 *  what to do — the English is the inbox's own (its items are stored strings, never re-translated); an owner's program's notice
 *  carries its `i18n` too (the client says it in its language). `source` / `why` = the engine's kernel source and the core's verdict
 *  on the owner's program (L1b r2); `launcher` = the launcher switch a launch answer named (L1b r3 — either source); `rule` / `arg` =
 *  the launch rule the verdict refused by and what it named (L1b r6: proxy · own · padded · switch-only — each said as itself). */
function missingNotice({ label = 'a profile', choice = null, code = null, engineLabel = '', source = null, why = null, launcher = null, rule = null, arg = null, wrote = null } = {}) {
  const c = normalizeBrowserChoice(choice) || { kind: 'default' };
  if (code === 'browser_engine_older') return folderNotice(OLDER_NOTICE_WORDS, { label, wrote });
  if (c.kind === 'plugin' && !launcher && (rule === 'proxy' || rule === 'own' || rule === 'padded' || rule === 'switch-only')) {
    const plugin = String(engineLabel || c.id || '').replace(/[\0-\x1f\x7f]/g, ' ').slice(0, 80), task = String(label), named = String(arg == null ? '' : arg).replace(/[\0-\x1f\x7f]/g, ' ').slice(0, 40);
    const key = PROGRAM_NOTICE_WORDS[rule], params = { task, plugin, ...(rule === 'proxy' || rule === 'own' ? { switch: named } : { arg: named }) };
    return { text: fillKey(key, params), detail: fillKey(PROGRAM_NOTICE_WORDS.ruleDetail, { task, plugin }),
      i18n: { text: { key, params }, detail: [{ key: PROGRAM_NOTICE_WORDS.ruleDetail, params: { task, plugin } }] } };
  }
  if (c.kind === 'plugin' && launcher) {
    const plugin = String(engineLabel || c.id || '').replace(/[\0-\x1f\x7f]/g, ' ').slice(0, 80), task = String(label), sw = String(launcher).replace(/[\0-\x1f\x7f]/g, ' ').slice(0, 40);
    const params = { task, plugin, switch: sw };
    return { text: fillKey(PROGRAM_NOTICE_WORDS.launcher, params), detail: fillKey(PROGRAM_NOTICE_WORDS.launcherDetail, params),
      i18n: { text: { key: PROGRAM_NOTICE_WORDS.launcher, params }, detail: [{ key: PROGRAM_NOTICE_WORDS.launcherDetail, params }] } };
  }
  if (c.kind === 'plugin' && source === 'user' && (code === 'browser_engine_kernel_missing' || code === 'browser_engine_not_executable')) {
    const plugin = String(engineLabel || c.id || '').replace(/[\0-\x1f\x7f]/g, ' ').slice(0, 80), task = String(label);
    const key = code === 'browser_engine_kernel_missing' || why === 'unset' ? PROGRAM_NOTICE_WORDS.unset : PROGRAM_NOTICE_WORDS.refused;
    const whyKey = PROGRAM_WHY_WORDS[why] || PROGRAM_WHY_WORDS.missing;
    const params = { task, plugin, ...(key === PROGRAM_NOTICE_WORDS.refused ? { why: whyKey } : {}) };
    return {
      text: fillKey(key, params), detail: fillKey(PROGRAM_NOTICE_WORDS.detail, { task, plugin }),
      i18n: { text: { key, params: key === PROGRAM_NOTICE_WORDS.refused ? { task, plugin, why: { key: whyKey } } : { task, plugin } }, detail: [{ key: PROGRAM_NOTICE_WORDS.detail, params: { task, plugin } }] },
    };
  }
  if (c.kind === 'plugin') { // lane engine-plugin: the engine's plugin or its kernel is gone — said by what is missing; never Chrome in its place
    const eng = BE.engineWords({ id: c.id, label: engineLabel });
    const what = code === 'browser_engine_kernel_missing' ? `${eng}'s kernel is not installed` : code === 'browser_engine_not_executable' ? `${eng}'s kernel cannot be run` : code === 'browser_engine_missing' ? `${eng}'s plugin is not running` : `${eng} does not answer as an engine`;
    return {
      text: `"${label}" cannot start: ${what} on this computer`,
      detail: `The profile "${label}" is set to run ${eng}, and ${what}, so its browser did not start (VibeSpace never switches it to Chrome by itself). Open the Agent browser panel and choose Change build… on "${label}" to pick a Chrome build or the default one — or ${code === 'browser_engine_missing' ? 'enable the plugin again in ⚙ → Plugins' : source === 'user' ? 'check the plugin in ⚙ → Plugins' : 'install its kernel again'}, and the next command starts it.`,
    };
  }
  const what = c.kind === 'build' ? `Chrome ${c.version}` : c.kind === 'path' ? `the browser at ${c.path}` : 'its browser';
  return {
    text: `"${label}" cannot start: ${what} is no longer on this computer`,
    detail: `The profile "${label}" is set to run ${what}, and it is not there any more, so its browser did not start (VibeSpace never switches it to another build by itself). Open the Agent browser panel and choose Change build… on "${label}" to pick another build or the default one — or install ${what} again, and the next command starts it.`,
  };
}
/** AT EVERY START (row B-e523): the program that is about to be started against what wrote the profile's folder last, by the version ladder. The folder's own stamp rules here, for a folder may have been emptied or replaced by hand;
 *  the record's major only where there is no stamp to read. Only what is known to be older refuses → { wrote, major } | null */
function olderThanFolder({ major = null, recordedMajor = null, dirMajor = null } = {}) {
  if (!Number.isInteger(major)) return null;
  const l = SW.versionLadder({ targetMajor: major, recordedMajor: Number.isInteger(dirMajor) ? null : recordedMajor, dirMajor });
  return !l.ok && l.code === 'downgrade_refused' ? { wrote: l.wrote, major } : null;
}
/** …what is said of it: to whoever asked for the start, and once in For you for a saved profile (keys the client says in its language) */
const olderStartText = ({ label, name, major, wrote }) => `"${label}" was not started: ${name} here is Chromium ${major}, and Chromium ${wrote} was the last to write its folder. An older browser damages what a newer one left there`;
const folderNotice = (words, { label, wrote }) => { const params = { task: String(label), wrote: String(wrote) }; return { text: fillKey(words.text, params), detail: fillKey(words.detail, params), i18n: { text: { key: words.text, params }, detail: [{ key: words.detail, params }] } }; };
/** Row B-e523: CHANGE BUILD… ONTO ONE THAT DID NOT STAY UP, and the one before is too old for the folder by now: the new one stays chosen (src/server/browser-builds-keeper.js wayBack). For you, which tells what happened and not what
 *  runs, for the next command may start it; and the record's own line */
const NEWER_STAYS_WORDS = Object.freeze({
  text: '"{task}": the browser just chosen for it closed again at once, and the one before was not put back',
  detail: 'Chromium {wrote} was the last to open this profile, and an older browser would damage its sign-ins. The new choice stays: the next browser command tries it again. In the Agent browser panel, Change build… on "{task}" has others: pick version {wrote} or newer.',
});
const newerStaysNotice = ({ label, wrote }) => folderNotice(NEWER_STAYS_WORDS, { label, wrote });
const newerStaysText = ({ to, wrote }) => `${to} stays chosen: Chromium ${wrote} was the last to open this profile, and the browser before it is older. The next command tries it again`;
/** a mark as the panel's row gets it: `code` says which of its sentences holds */
const missingView = (m) => (m ? { what: m.what, kind: m.kind, code: m.code || null, at: m.at } : null);
const OLDER_NOTICE_WORDS = Object.freeze({
  text: '"{task}" cannot start: the browser it runs is older than the one that last opened it',
  detail: 'An older browser damages what a newer one left in a profile, so nothing was started. In the Agent browser panel, choose Change build… on "{task}" and pick version {wrote} or newer, or bring the browser that it runs up to date.',
});
/** Row B-e523: A CONVERSATION's OWN BROWSER THAT CANNOT START — its engine's plugin is off, or its program cannot be had. A named profile's words send to Change build…,
 *  which such a browser does not have: these name the press that it has. `task` = the conversation's name; keys the client says in its language (the item's `i18n`). */
const OWN_NOTICE_WORDS = Object.freeze({
  off: 'The temporary browser of "{task}" cannot start: {plugin} is off on this computer',
  gone: 'The temporary browser of "{task}" cannot start: {plugin} has no program on this computer',
  broken: 'The temporary browser of "{task}" cannot start: {plugin} cannot be run on this computer',
  detail: 'In the Agent browser panel its row, «Temporary browser · {task}», has the button «Use Chrome…». Or put {plugin} right in ⚙ → Plugins: then the next command starts it.',
});
const ownCannotOf = (code) => (code === 'browser_engine_missing' ? 'off' : code === 'browser_engine_kernel_missing' ? 'gone' : 'broken');
function ownMissingNotice({ label = '', name = '', code = null } = {}) {
  const clean = (x) => String(x || '').replace(/[\0-\x1f\x7f]/g, ' ').slice(0, 80), params = { task: clean(label).replace(/^\(ephemeral\)\s*/, ''), plugin: clean(name) }, key = OWN_NOTICE_WORDS[ownCannotOf(code)];
  return { text: fillKey(key, params), detail: fillKey(OWN_NOTICE_WORDS.detail, params), i18n: { text: { key, params }, detail: [{ key: OWN_NOTICE_WORDS.detail, params }] } };
}
/** …AND ONTO WHICH ENGINE IT MAY GO. `written`: has a browser ever written in its folder (then it may hold sign-ins: nobody here can tell one from any other cookie) →
 *   { is: 'free' }     nothing there that could be lost
 *   { is: 'keeps' }    the version ladder (§7.4) lets the engine open it: sign-ins and tabs stay. `oneWay`: the engine before it is older, and cannot open them again after that
 *   { is: 'older' }    the engine is older than the one that wrote there: only an emptied folder can go
 *   { is: 'unknown' }  one of the two versions is not known: a person says it
 *  with `wrote` (the major that last wrote there) and `major` (the engine's), null where not known. */
function ownMoveVerdict({ written = false, recordedMajor = null, dirMajor = null, major = null } = {}) {
  if (!written) return { is: 'free', wrote: null, major };
  const l = SW.versionLadder({ targetMajor: major, recordedMajor, dirMajor }), wrote = l.wrote == null ? null : l.wrote;
  return l.ok ? { is: 'keeps', wrote, major, oneWay: major > wrote } : { is: l.code === 'downgrade_refused' ? 'older' : 'unknown', wrote, major };
}
/** WHAT GOES ALONG WITH ITS KEPT FOLDER. A conversation's own browser record goes with its conversation (two minutes behind its end, at the hub's next start, at a detach); the folder with its sign-ins stays, and the
 *  key comes back at a Resume. So do these: the engine it has and the default it was set under, a person's pick, a press that waits, a move that no start followed, the sentence its agent has not heard, the major that
 *  wrote there last. `ranSince` = that move has run. → the facts for the kept entry (never a path, never a command) */
const ownEngineKept = (p, { ranSince = false } = {}) => ownEngineFacts({ browser: p.browser || null, of: p.engineOf, picked: p.enginePicked, name: p.engineName, next: p.engineNext, was: ranSince ? null : p.engineWas, back: p.engineBack, tell: p.engineTell, used: p.folderUsed, major: p.lastChromiumMajor });
/** …judged on the way out of the store, as every field there → null: nothing was noted */
function ownEngineFacts(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const str = (v, n) => (typeof v === 'string' ? v.replace(/[\0-\x1f\x7f]/g, ' ').slice(0, n) : ''), value = (v) => (BE.isDefaultEngineValue(v) ? v : null), choice = (v) => { const c = normalizeBrowserChoice(v); return c && c.kind === 'plugin' ? c : null; }, major = (v) => (Number.isInteger(v) && v > 0 && v < 10000 ? v : null), yes = (o, ...ks) => Object.fromEntries(ks.filter((k) => o[k] === true).map((k) => [k, true]));
  const said = (e) => (e && typeof e === 'object' && str(e.name, 80) ? { name: str(e.name, 80), version: versionIn(e.version) || (/^\d{2,4}$/.exec(String(e.version || '')) || [null])[0] } : null), n = x.next, w = x.was, b = x.back, t = x.tell, nm = x.name;
  return {
    browser: choice(x.browser), of: value(x.of), picked: x.picked === true, used: x.used === true, major: major(x.major),
    name: nm && BE.ID_RE.test(String(nm.id || '')) && str(nm.name, 80) ? { id: String(nm.id), name: str(nm.name, 80) } : null,
    next: n && value(n.engine) ? { engine: n.engine, ...yes(n, 'confirmed', 'emptied', 'picked') } : null,
    was: w && typeof w === 'object' && Number(w.at) > 0 ? { browser: choice(w.browser), at: Number(w.at), ...yes(w, 'confirmed', 'picked'), ...(major(w.wrote) ? { wrote: w.wrote } : {}), ...(w.failed ? { failed: str(w.failed, 60) } : {}) } : null,
    back: b && value(b.engine) && str(b.name, 80) ? { name: str(b.name, 80), engine: b.engine, ...(major(b.older) ? { older: b.older } : {}) } : null,
    tell: t && said(t.from) ? { from: said(t.from), ...yes(t, 'emptied') } : null,
  };
}
/** …and onto the record its next command makes */
function ownEngineBack(p, facts) {
  const f = ownEngineFacts(facts); if (!f) return false;
  if (f.browser) p.browser = f.browser; else delete p.browser;
  p.engineOf = f.of || (f.browser ? 'plugin:' + f.browser.id : 'default');
  for (const [k, v] of [['enginePicked', f.picked], ['folderUsed', f.used], ['lastChromiumMajor', f.major], ['engineName', f.name], ['engineNext', f.next], ['engineWas', f.was], ['engineBack', f.back], ['engineTell', f.tell]]) if (v) p[k] = v;
  return true;
}
const olderThan = (major, wrote) => Number.isInteger(major) && Number.isInteger(wrote) && major < wrote;
/** WHOSE FOLDER IS IT, where nothing was noted (a conversation that ended before this was noted, a list that was found again)? `wrote` = the major that last wrote there (null: not known); `engines` = [{ value, major }],
 *  Chrome (the automatic choice) first, then the default (`want`), then the others; a major null = not known. (1) The very version that wrote there: nothing goes one way by that. (2) Else, where the default is Chrome and
 *  Chrome is not known to be older: Chrome, as every start before this row. (3) Else none by itself → null: a person is asked, for an engine that is merely newer opens it one way, and the default is no exception */
function ownEngineOfFolder({ wrote = null, engines = [], want = 'default' } = {}) {
  const same = Number.isInteger(wrote) && engines.find((e) => e.major === wrote), chrome = engines.find((e) => e.value === 'default'); if (same) return same.value;
  return want === 'default' && !(chrome && olderThan(chrome.major, wrote)) ? 'default' : null;
}
/** …AND WHAT THE PERSON IS ASKED THEN: the presses of its row, two at most: the default, Chrome, and where neither can open it the first that may; those that keep its sign-ins first. `empty`: known to be older, so it goes there
 *  only emptied. → [{ engine, empty? }]; none: every engine here is older */
function ownEngineOffers({ wrote = null, engines = [], want = 'default' } = {}) {
  const may = engines.filter((e) => !olderThan(e.major, wrote)); if (!may.length) return [];
  const asked = [engines.find((e) => e.value === want), engines.find((e) => e.value === 'default'), may[0]].filter((e, i, all) => e && all.indexOf(e) === i);
  return [...asked.filter((e) => may.includes(e)), ...asked.filter((e) => !may.includes(e))].slice(0, 2).map((e) => ({ engine: e.value, ...(may.includes(e) ? {} : { empty: true }) }));
}
/** a version in a program's own words («Chromium 150.0.7871.186»); null: it names none */
const versionIn = (text) => (/(\d{2,4}(?:\.\d{1,6}){1,3})/.exec(String(text || '')) || [])[1] || null;
/** `{ name, version }` as one says it: «Chrome 153» */
const engineSaid = (e) => [e && e.name, e && e.version ? String(e.version).split('.')[0] : ''].filter(Boolean).join(' ');
/** WHAT THE AGENT HEARS of a move, once, in the answer to its first command behind it */
const ownMovedText = ({ from, to, emptied = false } = {}) => (emptied && from && to && from.name === to.name ? `your browser starts empty now, on ${engineSaid(to)}: its sign-ins and tabs were removed by the person` : `your browser runs ${engineSaid(to)} from now on, no longer ${engineSaid(from)}${emptied ? ', and starts empty' : ''}`);
/** IS A FAILED START THE ENGINE's OWN? By its code: the engine refused or did not answer, or the browser did not come up. A ceiling, a lock on its folder, a record that is not on the disk, a driver that is held: none of its doing,
 *  so the move stands and its next start tries it. Nor is a launch whose cause was read and is another's (`reason`: src/browser-profiles.js launchFatalOf): settings that VibeSpace wrote, a temp path too long or not writable */
const FOREIGN_CAUSES = Object.freeze(['config_refused', 'socket_path_too_long', 'tmp_dir_unwritable']);
const ownStartFailed = (code, reason = null) => /^browser_engine_|^launch_failed$/.test(String(code || '')) && !FOREIGN_CAUSES.includes(reason);
/** …and why, for its row: 'silent' (its plugin gives no answer) | 'failed' (it was started and did not come up) | 'older' (every engine here is older than what wrote its folder) | 'asked' (which one opens it is a person's to say) | 'broken' */
const ownFailedOf = (code) => (code === 'browser_engine_unanswered' ? 'silent' : code === 'launch_failed' ? 'failed' : code === 'own_engine_older' || code === 'browser_engine_older' ? 'older' : code === 'own_engine_asked' ? 'asked' : ownCannotOf(code));
/** AN ENGINE THAT WROTE THERE AND DOES NOT START, with the one before it too old for the folder by now: tried twice, then not at every command: this long after its last failure. `f` = the mark (p.engineFailed) → ms left, 0: try */
const OWN_RETRY_MS = 5 * 60000;
const ownRetryLeft = (f, now) => (f && f.noWayBack === true && Number(f.n) >= 2 ? Math.min(OWN_RETRY_MS, Math.max(0, Number(f.at) + OWN_RETRY_MS - now)) : 0);
const ownNotTriedText = ({ name, n, code, leftMs }) => `${name} did not start for this conversation's browser ${n} times (${code}), and the engine before it is older than what is in its folder now, so it is not tried again for ${Math.max(1, Math.ceil(leftMs / 60000))} min`;
const ownFolderNewerText = ({ wrote }) => `Chromium ${wrote} last wrote this browser's folder, and every engine on this computer is older: an older one cannot open its sign-ins, so nothing was started`;
const ownFolderAskedText = ({ wrote }) => `${Number.isInteger(wrote) ? `Chromium ${wrote} last wrote this browser's folder, and no engine on this computer is known to be that version` : 'which version last wrote this browser\'s folder is not known'}: which one opens it from now on is the person's to say (a newer one opens it one way), so nothing was started`;
/** WHERE IT STANDS TO THE DEFAULT, for its row, from what the hub has at hand (no folder is read for a row: the press and the start ask it) → null (nothing to say) |
 *  { is: 'asked' }  a person's press, or a move, waits for its next start
 *  { is: 'back' }   the engine it was moved to did not start, so it has the one before again
 *  { is: 'moves' }  the default is another one now, and nothing of it could be lost: it goes there at its next start
 *  { is: 'stays' }  …but its folder may hold sign-ins: a person's press moves it
 *  { is: 'picked' } …but a person picked the engine it has: it stays under every later default, and a press changes that
 *  { is: 'older' }  …and that engine is older than what last wrote there: only an emptied folder can go */
function ownNextVerdict({ asked = false, back = false, differs = false, picked = false, chosen = false, holds = false, wrote = null, major = null } = {}) {
  if (asked) return 'asked';
  if (back) return 'back';
  if (!differs) return null;
  if (picked) return 'picked';
  if (chosen) return null;
  return !holds ? 'moves' : Number.isInteger(wrote) && Number.isInteger(major) && major < wrote ? 'older' : 'stays';
}
/** The listing as an agent / a remote answer carries it (no `fs` handles, plain JSON). */
function buildsView(l) {
  if (!l || l.ok === false) return l ? { ok: false, code: l.code, error: l.error } : null;
  return { ok: true, root: l.root, missing: !!l.missing, cut: !!l.cut, builds: (l.builds || []).map((b) => ({ version: b.version, major: b.major, usable: !!b.usable, why: b.why || null })) };
}

// ── lane chrome-builds-download (design 004, B-80c1 — the owner: 「能不能自动从网上下载对应的版本？…下载前让用户检查是否互相兼容」) ──
// THE PURE HALF of "Download another build…": Google's two Chrome for Testing version documents parsed (an off-host download
// URL refused by name, never offered), THE compatibility verdict a version's row says before any byte moves (two HARD rows
// refuse; every other row is a chip the person reads), the download's paths (never outside the builds folder), and the zip's
// shape judged from `unzip`'s own listing BEFORE anything is extracted. The keeper (src/server/browser-keeper.js
// installChromeBuild) does the fetching, in THE install slot; the record of the hosts is browser-verbs CHROME_BUILDS_RECORD.
const CFT_CHANNELS = Object.freeze(['Stable', 'Beta', 'Dev', 'Canary']);
/** The one platform whose layout is measured (`chrome-<v>/chrome` after the rename) — Linux x64 = CfT's `linux64`. */
const DOWNLOAD_PLATFORM = 'linux-x64';
/** zip + unpacked + slack: a 196 MB zip unpacks to ≈ 390 MB (measured, F1/F8). */
const DISK_FACTOR = 3;
const LIST_MAX = 6000;
const ZIP_ENTRIES_MAX = 5000;
const WITNESS_FILE = 'vibespace-download.json';
const bareHost = (h) => String(h || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/:].*$/, '').replace(/\.$/, '');
/** A list document's download URL, judged against the record: https, on the record's file host — else refused BY NAME. */
function downloadUrlVerdict(url, { fileHost } = {}) {
  let x = null;
  try { x = new URL(String(url || '')); } catch { x = null; }
  if (!x) return { ok: false, code: 'build_list_invalid', error: `the list names a download that is not a URL (${String(url).slice(0, 120)})` };
  const want = bareHost(fileHost);
  if (x.protocol !== 'https:' || bareHost(x.hostname) !== want || x.username || x.password) return { ok: false, code: 'build_url_offhost', error: `the list names a download on ${x.protocol === 'https:' ? x.hostname : x.protocol + '//' + x.hostname}, not on ${want} — it is not offered` };
  return { ok: true, url: x.href, host: want };
}
function chromeDownloads(downloads, platform) { const a = downloads && Array.isArray(downloads.chrome) ? downloads.chrome : []; return a.find((d) => d && d.platform === platform) || null; }
/** The 10 KB last-known-good document → the four channel rows (`{channel, version, major, revision, url}`) + the rows refused
 *  by name (`refused`: an off-host URL, a malformed version). A document of another shape is refused whole (`build_list_invalid`). */
function parseLastKnownGood(doc, { fileHost, platform = 'linux64' } = {}) {
  if (!doc || typeof doc !== 'object' || !doc.channels || typeof doc.channels !== 'object') return { ok: false, code: 'build_list_invalid', error: 'the Chrome for Testing channel list has an unknown shape (no "channels")' };
  const rows = [], refused = [];
  for (const channel of CFT_CHANNELS) {
    const c = doc.channels[channel];
    if (!c || typeof c !== 'object') continue;
    const version = String(c.version || '');
    if (!VERSION_RE.test(version)) { refused.push({ channel, version: version.slice(0, 40), code: 'build_list_invalid', error: `the ${channel} row names no version` }); continue; }
    const d = chromeDownloads(c.downloads, platform);
    if (!d) { refused.push({ channel, version, code: 'build_list_invalid', error: `the ${channel} row has no ${platform} download` }); continue; }
    const u = downloadUrlVerdict(d.url, { fileHost });
    if (!u.ok) { refused.push({ channel, version, code: u.code, error: u.error }); continue; }
    rows.push({ channel, version, major: Number(version.split('.')[0]), revision: String(c.revision || ''), url: u.url });
  }
  if (!rows.length && !refused.length) return { ok: false, code: 'build_list_invalid', error: 'the Chrome for Testing channel list names no channel' };
  return { ok: true, timestamp: String(doc.timestamp || ''), rows, refused };
}
/** The 5.2 MB known-good document → every version with a `platform` chrome zip (`{version, major, revision, url}`, newest
 *  first) + the refused ones. Bounded (LIST_MAX). */
function parseKnownGood(doc, { fileHost, platform = 'linux64' } = {}) {
  if (!doc || typeof doc !== 'object' || !Array.isArray(doc.versions)) return { ok: false, code: 'build_list_invalid', error: 'the Chrome for Testing version list has an unknown shape (no "versions")' };
  const versions = [], refused = [];
  for (const v of doc.versions.slice(0, LIST_MAX)) {
    const version = String((v && v.version) || '');
    if (!VERSION_RE.test(version)) continue;
    const d = chromeDownloads(v.downloads, platform);
    if (!d) continue;
    const u = downloadUrlVerdict(d.url, { fileHost });
    if (!u.ok) { refused.push({ version, code: u.code, error: u.error }); continue; }
    versions.push({ version, major: Number(version.split('.')[0]), revision: String(v.revision || ''), url: u.url });
  }
  versions.sort((a, b) => compareVersions(b.version, a.version));
  return { ok: true, timestamp: String(doc.timestamp || ''), versions, refused, cut: doc.versions.length > LIST_MAX };
}
/** One row per major, newest first: `{major, newest, count}` (the "Older versions…" list; a major expands to its versions). */
function majorsOf(versions) {
  const m = new Map();
  for (const v of versions || []) { const e = m.get(v.major); if (!e) m.set(v.major, { major: v.major, newest: v.version, count: 1 }); else { e.count++; if (compareVersions(v.version, e.newest) > 0) e.newest = v.version; } }
  return [...m.values()].sort((a, b) => b.major - a.major);
}
/**
 * THE TWO HARD ROWS of a download (design 004 §2), said before any byte moves — the machine (`offered`: the platform tags a
 * download exists for; Chrome for Testing's measured layout is Linux x64's; `machine` = the caller's own tag) and the disk (free bytes on the target's
 * filesystem against the archive's length × DISK_FACTOR, when the length is known). Lane engine-distribution: a browser
 * engine's kernel download asks the same two rows (`offered` = its kernel.json's platforms, `place` = the folder said).
 * → `{hard: [{code, …, error}], needBytes, machine}`.
 */
function downloadHardRows({ platform = process.platform, arch = process.arch, machine: tag = null, offered = [DOWNLOAD_PLATFORM], freeBytes = null, archiveBytes = null, freePath = '', command = '', place = 'the builds folder', unsupported = null } = {}) {
  const hard = [];
  const machine = tag || SW.platformTag(platform, arch);
  if (!offered.includes(machine)) hard.push({ code: 'build_platform_unsupported', machine, command: String(command || ''), error: unsupported ? String(unsupported) : `Downloads are offered on Linux x64 computers; on ${machine} install by hand${command ? ': ' + command : ''}` });
  const zb = Number(archiveBytes), fb = Number(freeBytes);
  const needBytes = Number.isFinite(zb) && zb > 0 ? zb * DISK_FACTOR : null;
  if (needBytes != null && freeBytes != null && Number.isFinite(fb) && fb < needBytes) hard.push({ code: 'disk', need: needBytes, free: fb, path: String(freePath || ''), error: `needs about ${Math.ceil(needBytes / 1e6)} MB free, ${Math.floor(fb / 1e6)} MB left on ${freePath || place}` });
  return { hard, needBytes, machine };
}
/**
 * THE COMPATIBILITY VERDICT of one version, said BEFORE the download (design 004 §2's table). Two HARD rows refuse the
 * download (`hard`, the first is `code`/`error`): the machine (only Linux x64 has the measured layout) and the disk (free bytes
 * on the builds folder's filesystem against the zip's length × 3, when the length is known). Every other row is a CHIP
 * (structure; the client words it): `present` (already on this computer — the row offers nothing), `cli` (driven by the
 * measured agent-browser), `census` (the CDP census relation), `profile` (older than the Chrome that last opened THIS profile —
 * it can't be picked for it). Inputs are facts read by the caller (`census` = cdp-census chromeRelation(version),
 * `censusChrome` = its newest censused Chrome). → `{ok, offer, code, error, hard, chips, major, needBytes}`.
 */
function buildCompatVerdict({ version, channel = null, platform = process.platform, arch = process.arch, present = false, freeBytes = null, zipBytes = null, freePath = '', census = null, censusChrome = null, profile = null, cli = null, command = '', defaultBuild, defaultUsers = [] } = {}) {
  const v = String(version || '');
  if (!VERSION_RE.test(v)) return { ok: false, offer: false, code: 'build_version_invalid', error: `"${v.slice(0, 40)}" is not a Chrome version`, hard: [{ code: 'build_version_invalid' }], chips: [], major: null, needBytes: null };
  const major = Number(v.split('.')[0]);
  const chips = [];
  const { hard, needBytes } = downloadHardRows({ platform, arch, freeBytes, archiveBytes: zipBytes, freePath, command });
  if (present) chips.push({ kind: 'present' });
  if (cli) chips.push({ kind: 'cli', version: String(cli) });
  if (census) chips.push({ kind: 'census', relation: census === 'between' ? 'older' : String(census), census: censusChrome ? String(censusChrome) : null });
  const wrote = profile && Number.isInteger(profile.lastChromiumMajor) ? profile.lastChromiumMajor : null;
  if (wrote != null && major < wrote) chips.push({ kind: 'profile', label: String((profile && profile.label) || ''), wrote });
  // verify r1 (H1): with no executable path the CLI launches its NEWEST build (measured: agent-browser 0.38.1 ran chrome-157 over
  // chrome-150) — a download newer than every build here becomes the default of every default-choice profile and every
  // conversation's browser, and a profile it opens can't go back. Said on the row (`defaultBuild`: the newest build here, null = none).
  if (defaultBuild !== undefined && !present && (defaultBuild == null || compareVersions(v, String(defaultBuild)) > 0)) chips.push({ kind: 'default', from: defaultBuild == null ? null : String(defaultBuild), users: (Array.isArray(defaultUsers) ? defaultUsers : []).slice(0, 20).map(String) });
  return { ok: hard.length === 0, offer: hard.length === 0 && !present, code: hard[0] ? hard[0].code : null, error: hard[0] ? hard[0].error : null, hard, chips, major, needBytes, channel: channel || null };
}
/** THE PATHS of one download — all inside the builds folder (a version is VERSION_RE-checked: no `/`, no `..`): the zip's
 *  `.part`, the unpack folder, the target `chrome-<version>`, the removal's rename. */
function downloadPlan({ version, url = null, bytes = null, buildsRoot } = {}) {
  const v = String(version || '');
  if (!VERSION_RE.test(v)) return { ok: false, code: 'build_version_invalid', error: `"${v.slice(0, 40)}" is not a Chrome version` };
  const root = path.resolve(String(buildsRoot || ''));
  const b = Number(bytes);
  return { ok: true, version: v, url, root, part: path.join(root, `chrome-${v}.part`), unpackDir: path.join(root, `.unpack-${v}`), targetDir: path.join(root, `chrome-${v}`), removingDir: path.join(root, `.removing-${v}`), witness: path.join(root, `chrome-${v}`, WITNESS_FILE), needBytes: Number.isFinite(b) && b > 0 ? b * DISK_FACTOR : null };
}
/** The version a removal's own folder name says (`.removing-<version>`, downloadPlan's removingDir); null for every other name. */
function removingVersionOf(name) {
  const m = /^\.removing-(.+)$/.exec(String(name == null ? '' : name));
  return m && VERSION_RE.test(m[1]) ? m[1] : null;
}
/** `unzip -Z1` (the names unzip itself will use) + `unzip -Zs` (each entry's type, first character of its mode) → entries
 *  `[{name, kind: 'file'|'dir'|'link'|'other'}]`. Two listings that do not pair up one to one are refused. */
function parseZipListing(namesText, longText) {
  const names = String(namesText || '').split('\n').filter((x) => x !== '');
  const longs = String(longText || '').split('\n').filter((x) => /^\S{7,10}\s+\d+\.\d+\s/.test(x));
  if (!names.length) return { ok: false, code: 'build_zip_shape', error: 'the zip lists no entry' };
  if (names.length !== longs.length) return { ok: false, code: 'build_zip_shape', error: `the zip's two listings disagree (${names.length} names, ${longs.length} entries) — a name with a line break?` };
  return { ok: true, entries: names.map((name, i) => { const c = longs[i][0]; return { name, size: Number(longs[i].trim().split(/\s+/)[3]) || 0, kind: c === 'l' ? 'link' : c === 'd' || (c === '-' && name.endsWith('/')) ? 'dir' : c === '-' ? 'file' : 'other' }; }) };
}
/** THE ZIP'S SHAPE, judged before `unzip` extracts anything: every entry under the measured layout's ONE top folder, no `..`,
 *  no `.`, no absolute name, no backslash or control character, no link or special entry, no duplicate, and the layout's
 *  `chrome` a regular file. Entries = names (a trailing `/` = a folder) or `{name, kind}`. */
function zipShapeVerdict(entries, { layout = 'chrome-linux64/', max = ZIP_ENTRIES_MAX } = {}) {
  const list = Array.isArray(entries) ? entries.map((e) => (typeof e === 'string' ? { name: e, kind: e.endsWith('/') ? 'dir' : 'file' } : e)) : [];
  const bad = (entry, why) => ({ ok: false, code: 'build_zip_shape', entry: String(entry).slice(0, 200), error: `the zip is not a Chrome for Testing build: ${why} (${JSON.stringify(String(entry).slice(0, 120))}) — nothing was extracted` });
  if (!list.length) return bad('', 'it lists no entry');
  if (list.length > max) return bad(list.length, `more than ${max} entries`);
  const seen = new Set();
  let files = 0, chrome = false, unpacked = 0; // verify r1 (L1): what the zip SAYS it unpacks to (`unzip -Zs`'s sizes)
  for (const e of list) {
    const n = String((e && e.name) || '');
    if (!n || /[\0-\x1f\x7f\\]/.test(n)) return bad(n, 'a name with a control character or a backslash');
    if (n.startsWith('/')) return bad(n, 'an absolute name');
    if (!n.startsWith(layout)) return bad(n, `an entry outside ${layout}`);
    const segs = n.replace(/\/$/, '').split('/');
    if (segs.some((s) => s === '..' || s === '.' || s === '')) return bad(n, 'a name with "..", "." or an empty part');
    if (e.kind !== 'file' && e.kind !== 'dir') return bad(n, e.kind === 'link' ? 'a link entry' : 'a special entry');
    if (seen.has(n)) return bad(n, 'the same name twice');
    seen.add(n);
    if (e.kind === 'file') { files++; unpacked += Number(e.size) || 0; if (n === layout + 'chrome') chrome = true; }
  }
  if (!chrome) return bad(layout + 'chrome', 'no chrome program in it');
  return { ok: true, files, entries: list.length, unpacked };
}
/** Does `chrome --version`'s output name exactly this version ("Google Chrome for Testing 154.0.8037.92")? */
function versionSays(out, version) {
  const m = /(?:Chrome|Chromium)[^\d\n]{0,40}(\d{2,4}(?:\.\d{1,6}){3})/.exec(String(out || ''));
  return { ok: !!m && m[1] === String(version), says: m ? m[1] : null };
}

module.exports = { buildWords, missingNotice, missingView, olderThanFolder, olderStartText, OLDER_NOTICE_WORDS, NEWER_STAYS_WORDS, newerStaysNotice, newerStaysText, OWN_NOTICE_WORDS, ownCannotOf, ownMissingNotice, ownMoveVerdict, ownEngineKept, ownEngineFacts, ownEngineBack, ownEngineOfFolder, ownEngineOffers, ownFolderAskedText, ownFailedOf, ownRetryLeft, ownNotTriedText, ownFolderNewerText, OWN_RETRY_MS, versionIn, engineSaid, ownMovedText, ownNextVerdict, ownStartFailed, PROGRAM_NOTICE_WORDS, PROGRAM_WHY_WORDS, LIVE_KERNEL_WORDS, liveKernelNotice, BUILDS_REL, BUILD_DIR_RE, BUILDS_MAX, BUILD_CODES, parseBuildDir, compareVersions, buildExecutable, fileFact, listBuilds, normalizeBrowserChoice, sameChoice, browserChoiceVerdict, runningBuildOf, choiceView, agentChoiceView, agentMissingView, buildsView,
  // lane chrome-builds-download (design 004)
  CFT_CHANNELS, DOWNLOAD_PLATFORM, DISK_FACTOR, WITNESS_FILE, VERSION_RE, downloadUrlVerdict, parseLastKnownGood, parseKnownGood, majorsOf, buildCompatVerdict, downloadPlan, removingVersionOf, parseZipListing, zipShapeVerdict, versionSays,
  downloadHardRows }; // lane engine-distribution: the two hard rows, shared with a browser engine's kernel download
