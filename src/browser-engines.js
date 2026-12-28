'use strict';
/**
 * A BROWSER ENGINE PLUGIN — THE PURE HALF (lane engine-plugin, 2026-10-25; docs/design-custom-browser-plugin.zh.md §1, P0 of the
 * custom browser kernel). Imports nothing. The engine registry (src/server/browser-engines.js, ORCH) asks; this file JUDGES:
 *
 *   THE VERBS. An engine answers two verbs — `probe` (`GET /probe`: is its kernel here, runnable, which version, which
 *   protocol) and `launchOptions` (`POST /resolve-launch`: the program + arguments that start it for ONE profile). A manifest
 *   plugin answers them over the loader's IPC route ask (the plugin's code never enters this process — the loader law); a
 *   built-in plugin declares `provides: ['browser-engine']` and the same two verbs (src/plugins.js CAP_VERBS).
 *   THE ANSWERS (`engineAnswerVerdict`): a probe's `version: null` is a FACT (the kernel did not say), never an error;
 *   `protocol !== 1` ⇒ browser_engine_protocol; a launch answer's `env` keys outside ENGINE_ENV_KEYS (today: none) ⇒
 *   browser_engine_env; an argument that opens a debugging endpoint, picks the profile's directory or names a PROXY (all
 *   VibeSpace's) ⇒ browser_engine_protocol; HTTP 409 `no_binary` ⇒ browser_engine_kernel_missing.
 *   THE FEATURES (lane engine-spi-egress, design-desk q-056 §1): a CLOSED set of words (ENGINE_FEATURES — a word
 *   outside it means nothing here and is dropped from the fact). `surfaces` is OPTIONAL: an engine without it takes Chrome's
 *   dialog road (the dialog watch asks each browser's own `VibeSpace.getVersion`). `egress-allowlist` ⇒ the keeper wraps
 *   the browser in ITS allowlisting proxy (the plugin gives the list, never the proxy, and cannot turn it off): the list is
 *   the RESERVED settings row `plugin.<id>.egressAllowlist`, which the plugin's manifest must declare as a string
 *   (`contributes.settings`, the caller hands the manifest's rows in) — missing ⇒ browser_engine_protocol by name.
 *   THE CHOICE FRAGMENT (`engineChoiceVerdict`): `{kind:'plugin', id}` judged over the probe answer the CALLER hands in (a
 *   fact like a build list — PURE never asks): the engine is there · its kernel is installed and executable · the protocol.
 *   THE POLICY (`defaultEngineOf`): `browser.defaultEngine` — the user's own value › the fleet's (presets fleet.json
 *   `browserEngine`) › 'default'; read at a profile's CREATE and at a conversation's browser's first start, then WRITTEN on
 *   the record (a later flip changes new records only).
 */
const V = require('./browser-verbs.js'); // lane engine-args-string: the driver's `args` — its ONE writer + the keeper ∪ engine merge (PURE → PURE)
/** Every refusal of an engine — a closed set merged into src/browser-builds.js BUILD_CODES (the routes' STATUS: 409). */
const ENGINE_CODES = Object.freeze(['browser_engine_missing', 'browser_engine_kernel_missing', 'browser_engine_not_executable', 'browser_engine_protocol', 'browser_engine_unanswered', 'browser_engine_env',
  'browser_engine_environment_unread', 'browser_engine_location_unsupported', 'browser_engine_environment_refused', 'browser_engine_environment_mismatch']);   // B-9584 U2a: a profile's own environment
/** B-9584 U2a — A PROFILE'S OWN ENVIRONMENT ON AN ENGINE (the custom kernel conversation's two names, 主开发 r771; each name lives HERE
 *  only). ENVIRONMENT_WORD: the word an engine plugin STATES in its manifest (`capabilities.browserEngine`, kept by
 *  src/plugin-manifest.js) when its launch reads the profile's `environment` — a profile that sets anything starts on an engine
 *  ONLY when it states it (never «applied» on silence: r745 (b)). APPLIED_ECHO: the launch reply's echo of what the browser really
 *  got — { timezone: a zone | null, language: a tag | null, location: 'machine' | 'fixed' | 'blocked' }; a reply without it, for a
 *  profile that set something, is «not confirmed», never «applied». */
const ENVIRONMENT_WORD = 'environment';
const APPLIED_ECHO = 'appliedEnvironment';
const APPLIED_LOCATIONS = Object.freeze(['machine', 'fixed', 'blocked']);
/** 主开发 r4689 / r4691 — A WATCHED TAB DRAWS WHILE IT IS NOT IN FRONT (the custom kernel conversation's own spelling, verified by it
 *  against its source at its pinned version; each name lives HERE only). TAB_WATCH_WORD: the word an engine plugin STATES in its
 *  manifest's `capabilities.browserEngine`, beside ENVIRONMENT_WORD, AND the probe's top-level boolean of the same name (a row of
 *  PROBE_FLAGS) that MEASURES it — the keeper asks the command only of a browser whose launch had both (never on a name).
 *  TAB_WATCH_COMMAND: sent on the browser's OWN connection, `{targetId, watch}` → `{ok:true, targetId, watching, activeCount}` |
 *  `{ok:false, code ∈ TAB_WATCH_CODES, targetId, watching:false, activeCount, limit}`; idempotent (also `watch:false` after the tab
 *  closed); at most TAB_WATCH_LIMIT watched tabs a browser; its frames come by the ordinary screencast of that target; its leases end
 *  at `watch:false`, at the tab's close, and when the websocket that took them disconnects. The keeper: ON before the screencast
 *  starts, never the frozen lifecycle state on a watched tab. THE ONE EFFECT the person is told: the page still reads itself hidden,
 *  but while watched its timers and animation frames run at the foreground rate and a video already playing decodes again. */
const TAB_WATCH_WORD = 'tabWatch';
const TAB_WATCH_COMMAND = 'VibeSpace.setTabWatch';
const TAB_WATCH_CODES = Object.freeze(['no_such_target', 'not_a_page', 'target_crashed', 'too_many_watched_tabs']);
const TAB_WATCH_LIMIT = 4;
/** The probe's top-level BOOLEAN facts this VibeSpace reads — a closed set, ONE ROW each (its meaning). Read true ONLY when true:
 *  absent (an older plugin), false or any other shape reads false, never a refusal — the owner's rule for the kernel's own top-level
 *  facts (B-9584 r2911 / r2916, geolocationIsolated, on the .420 train: its row joins this table there). */
const PROBE_FLAGS = Object.freeze({ [TAB_WATCH_WORD]: 'a watched tab draws and streams while it is not the front tab of its window (VibeSpace.setTabWatch)' });
// THE VAULT's FOCUS PIN (the vault's fill under the custom kernel's pin — the owner's word 2026-12-01; 主开发 r7052 / r7070; the
// contract int359/board/kernel-focus-pin/contract.md): the kernel pins the fill's target control, so a typed insert lands IN THAT NODE
// OR NOWHERE, with NO write to the page. Known ONLY from the plugin's probe (`capabilities.vaultFocusPin`), before a fill — the probe
// alone (r7070): nothing rests on the word, since a pin that is not there answers a refusal and today's road runs. Stock Chrome: no call.
const VAULT_FOCUS_PIN_WORD = 'vaultFocusPin';
const VAULT_FOCUS_PIN_COMMAND = 'VibeSpace.setVaultFocusPin';
const VAULT_FOCUS_PIN_CODES = Object.freeze(['already_pinned', 'no_such_target', 'not_a_frame_or_page', 'target_detached', 'missing_target_id', 'missing_backend_node_id']);
const VAULT_FOCUS_PIN_RELEASE_CODES = Object.freeze(['missing_lease_id', 'lease_not_found']);
const VAULT_FOCUS_PIN_TTL_MAX = 10000;   // the kernel's own ceiling (it clamps a ttl to 100..10000 ms)
/** The probe's `capabilities` BOOLEANS this VibeSpace reads (the plugin answers them NESTED, unlike PROBE_FLAGS) — a closed set, ONE
 *  ROW each (its meaning); read true ONLY when exactly true: absent, false or another shape reads false, never a refusal. */
const PROBE_CAPABILITIES = Object.freeze({ [VAULT_FOCUS_PIN_WORD]: 'a vault fill\'s target control can be pinned: a typed insert lands in that node or nowhere, with no write to the page (VibeSpace.setVaultFocusPin)' });
/** The kernel's answer to a TAKE of the pin, judged — `reply` = the CDP reply as `call` resolves it (`{result}` | `{error}` |
 *  `{timeout}`) → `{ok:true, leaseId, ttlMs}` | `{ok:false, code}`: the kernel's six refusals by name (they ride the RESULT); no answer
 *  in the bound ⇒ `pin_unanswered`; an unknown method ⇒ `pin_unknown`; any other error or shape ⇒ `pin_failed`. Only «ok with a lease
 *  string» is a pin. */
function vaultFocusPinAnswer(reply) {
  if (!reply || reply.timeout) return { ok: false, code: 'pin_unanswered' };
  if (reply.error) return { ok: false, code: reply.error.code === -32601 || /wasn't found|unknown method/i.test(String(reply.error.message || '')) ? 'pin_unknown' : 'pin_failed' };
  const r = isObj(reply.result) ? reply.result : null;
  if (!r) return { ok: false, code: 'pin_failed' };
  if (r.ok === true && r.pinned === true && typeof r.leaseId === 'string' && r.leaseId.length > 0 && r.leaseId.length <= 200) return { ok: true, leaseId: r.leaseId, ttlMs: Number.isInteger(r.ttlMs) ? r.ttlMs : null };
  if (r.ok === false && VAULT_FOCUS_PIN_CODES.includes(r.code)) return { ok: false, code: r.code };
  return { ok: false, code: 'pin_failed' };
}
/** The kernel's answer to a RELEASE by its lease, judged → `{ok:true}` | `{ok:false, code}` (missing_lease_id, lease_not_found by name;
 *  `pin_unanswered`; `pin_failed`) — a failed release is said by its code and nothing more (the kernel's own clock lets it go). */
function vaultFocusPinReleaseAnswer(reply) {
  if (!reply || reply.timeout) return { ok: false, code: 'pin_unanswered' };
  const r = !reply.error && isObj(reply.result) ? reply.result : null;
  if (r && r.ok === true && r.pinned === false) return { ok: true };
  if (r && r.ok === false && VAULT_FOCUS_PIN_RELEASE_CODES.includes(r.code)) return { ok: false, code: r.code };
  return { ok: false, code: 'pin_failed' };
}
/** Does this manifest's `capabilities` STATE that the engine draws a watched tab that is not in front? */
function statesTabWatch(capabilities) {
  const w = capabilities && typeof capabilities === 'object' ? capabilities.browserEngine : null;
  return Array.isArray(w) && w.includes(TAB_WATCH_WORD);
}
/** The kernel's answer to TAB_WATCH_COMMAND, judged — `reply` = the CDP reply as the page watch's `call` resolves it (`{result}` |
 *  `{error}` | `{timeout}`). → `{ok:true, watching, activeCount}` | `{ok:false, code, limit?, activeCount?}`: the kernel's own four codes
 *  by name; no answer in the bound ⇒ `tab_watch_unanswered`; anything else (an error, another shape) ⇒ `tab_watch_failed`. No address
 *  or title is in either (a target id at most, never carried on). */
function tabWatchAnswer(reply) {
  if (!reply || reply.timeout) return { ok: false, code: 'tab_watch_unanswered' };
  const r = isObj(reply.result) ? reply.result : null;
  if (!r) return { ok: false, code: 'tab_watch_failed' };
  const count = (v) => (Number.isInteger(v) && v >= 0 && v <= 64 ? v : null);
  if (r.ok === true && typeof r.watching === 'boolean') return { ok: true, watching: r.watching, activeCount: count(r.activeCount) };
  if (r.ok === false && TAB_WATCH_CODES.includes(r.code)) return { ok: false, code: r.code, activeCount: count(r.activeCount), limit: count(r.limit) || TAB_WATCH_LIMIT };
  return { ok: false, code: 'tab_watch_failed' };
}
/** Does this manifest's `capabilities` STATE that the engine reads a profile's environment? */
function statesEnvironment(capabilities) {
  const w = capabilities && typeof capabilities === 'object' ? capabilities.browserEngine : null;
  return Array.isArray(w) && w.includes(ENVIRONMENT_WORD);
}
/** The launch reply's echo, judged: absent ⇒ null; of its shape ⇒ the echo; of another shape ⇒ `false` (the verdict refuses it). */
function appliedEchoOf(body) {
  if (!body || typeof body !== 'object' || body[APPLIED_ECHO] === undefined || body[APPLIED_ECHO] === null) return null;
  const e = body[APPLIED_ECHO];
  const str = (v) => v === null || (typeof v === 'string' && v.length > 0 && v.length <= 64 && !/[\0\n\r]/.test(v));
  if (!e || typeof e !== 'object' || Array.isArray(e) || !str(e.timezone) || !str(e.language) || !APPLIED_LOCATIONS.includes(e.location)) return false;
  return { timezone: e.timezone, language: e.language, location: e.location };
}
/** B-9584 U2a cure (主开发 r991 MUST 1): «confirmed» means the echo EQUALS what was told, each of the three — the zone and the language
 *  as values (absent told = null), the location as its WORD only (machine / fixed / blocked: never a place). → the settings that
 *  differ, by key ([] = the echo confirms what was told). Round wyx4vuerd (3): EQUAL AFTER THE SAME CANONICAL FORM ON BOTH SIDES —
 *  `canon.zone` / `canon.tag` are the hub's own two forms (src/browser-environment.js canonicalZone / canonicalTag: a legacy alias of
 *  the same zone, another case of the same tag, read as one); what still differs after them is a real difference. This file is
 *  client-bundled and requires nothing, so the keeper hands them in. */
function echoMismatch(told, echo, canon = {}) {
  const t = told && typeof told === 'object' ? told : {};
  const want = { timezone: typeof t.timezone === 'string' ? t.timezone : null, language: typeof t.language === 'string' ? t.language : null,
    location: t.location === 'blocked' ? 'blocked' : t.location && typeof t.location === 'object' ? 'fixed' : 'machine' };
  const e = echo && typeof echo === 'object' ? echo : {};
  const form = { timezone: typeof canon.zone === 'function' ? canon.zone : (v) => v, language: typeof canon.tag === 'function' ? canon.tag : (v) => v, location: (v) => v };
  const same = (k) => e[k] === want[k] || (typeof e[k] === 'string' && typeof want[k] === 'string' && form[k](e[k]) === form[k](want[k]));
  return ['timezone', 'language', 'location'].filter((k) => !same(k));
}
/** The protocol this VibeSpace speaks (the kernel's `VibeSpace.getVersion` answers the same number). */
const PROTOCOL = 1;
/** The env keys an engine's launch answer may set on the browser's process — today NONE (a key outside ⇒ refused by name). */
const ENGINE_ENV_KEYS = Object.freeze([]);
/** The two verbs and the plugin route each rides (the IPC `route` message the /api/plugins/<id>/x/* proxy sends). */
const ENGINE_VERBS = Object.freeze({ probe: Object.freeze({ method: 'GET', path: '/probe' }), launchOptions: Object.freeze({ method: 'POST', path: '/resolve-launch' }) });
/** A plugin id — the SAME rule as src/plugin-manifest.js ID_RE (test-browser-builds pins the two equal); a built-in engine is
 *  addressed `builtin.<its id>`. */
const ID_RE = /^[a-z0-9][a-z0-9-]*\.[a-z0-9][a-z0-9-]*$/;
/** The probe's `features` words this VibeSpace READS — a closed set (lane engine-spi-egress: `surfaces` optional,
 *  `egress-allowlist` new). A word outside it is dropped from the fact. */
const ENGINE_FEATURES = Object.freeze(['surfaces', 'webauthn', 'credentials', 'egress-allowlist']);
/** THE EGRESS FEATURE and its RESERVED settings row (`contributes.settings` `{key: 'egressAllowlist', type: 'string'}` →
 *  `plugin.<id>.egressAllowlist`): the sites the engine's browser may reach, read by the keeper's proxy per request. The row's
 *  rule is THIS file's (`egressRowOf` — ONE parser: src/plugin-manifest.js hashes the same row into consent). */
const EGRESS_FEATURE = 'egress-allowlist';
const EGRESS_ROW_KEY = 'egressAllowlist';
const ARGS_MAX = 64;
const ARG_MAX = 1024;
/** Arguments only VibeSpace / the browser CLI set: the debugging endpoint, the profile's directory — and (lane
 *  engine-spi-egress) the browser's PROXY: the boundary an engine stays inside is VibeSpace's to set, never a plugin's
 *  (`--no-proxy-server` / `--proxy-auto-detect` would undo it). A POSIX Chromium also reads a single-dash switch. */
const OWN_ARG_RE = /^--?(?:remote-debugging-(?:port|pipe|address)|user-data-dir|proxy-server|proxy-bypass-list|proxy-pac-url|winhttp-proxy-resolver|no-proxy-server|proxy-auto-detect)(?:=|$)/;
/** lane engine-spi-egress L1b r3: THE LAUNCHER SWITCHES — Chromium switches that make the browser start ANOTHER PROGRAM (a child's
 *  executable, a command prefixed to a child's line) or load NATIVE CODE the switch names (a library run inside a child) — the
 *  program VibeSpace judged would then hand its work to one the plugin chose. A CLOSED census: each row says why it is in; adding
 *  one is a deliberate edit with its test (test-browser-builds ⑦c pins the exact set). Read off Chromium's switch list and source and
 *  this machine's Chrome 154 binary — the scan to re-run at a Chrome bump: `strings -n 6 <chrome> | grep -xE
 *  '[a-z0-9]+(-[a-z0-9]+)*-(path|paths|binary|library|lib|exe|executable|so|dll)(-for-testing)?'` and `… | grep -E
 *  '(cmd-prefix|launcher|subprocess-path)'`, each hit judged against Chromium's switch definition (most name data, not code). The
 *  Pepper / NaCl rows are for older builds an owner may install. EXTENSIONS ARE LEFT OUT, deliberately (`--load-extension`,
 *  `--disable-extensions-except`): they load code the BROWSER runs inside its own extension model — the plugin's business — never a
 *  program the OS runs (backlog B-18d0: revisit when a non-Chrome engine needs them). Refused BY NAME in a launch answer (engineAnswerVerdict — both sources, every road), and
 *  again where an engine's arguments become an argv: engineWrapperText, and the keeper's attachStart (src/browser-attach.js stays
 *  require-free). NOT an allowlist: every other switch is the plugin's to send. */
const LAUNCHER_SWITCHES = Object.freeze([
  { name: 'browser-subprocess-path', kind: 'program', why: 'the executable every child process (renderer, GPU, utility, network service) is started from' },
  { name: 'renderer-cmd-prefix', kind: 'program', why: 'a command put before every renderer\'s command line: it runs, the renderer becomes its argument' },
  { name: 'utility-cmd-prefix', kind: 'program', why: 'a command put before every utility process\'s command line (the network service among them)' },
  { name: 'gpu-launcher', kind: 'program', why: 'a command put before the GPU process\'s command line' },
  { name: 'zygote-cmd-prefix', kind: 'program', why: 'a command put before the zygote\'s command line — every renderer forks from it (Linux)' },
  { name: 'plugin-launcher', kind: 'program', why: 'the command a plugin process is started with (builds with NPAPI plugins)' },
  { name: 'ppapi-plugin-launcher', kind: 'program', why: 'the command a Pepper plugin process is started with (builds with Pepper)' },
  { name: 'nacl-loader-cmd-prefix', kind: 'program', why: 'a command put before the Native Client loader\'s command line (builds with NaCl)' },
  { name: 'nacl-gdb', kind: 'program', why: 'a debugger program started beside the Native Client loader (builds with NaCl)' },
  { name: 'ppapi-flash-path', kind: 'library', why: 'a native library loaded as the Pepper Flash plugin (builds with Pepper)' },
  { name: 'register-pepper-plugins', kind: 'library', why: 'native libraries loaded as Pepper plugins (builds with Pepper)' },
  { name: 'screen-ai-binary', kind: 'library', why: 'the native ScreenAI library a utility process loads (Linux / ChromeOS)' },
  { name: 'translate-kit-binary-path', kind: 'library', why: 'the native TranslateKit library the on-device translation process loads' },
  { name: 'clear-key-cdm-path-for-testing', kind: 'library', why: 'a testing switch that still loads the Clear Key CDM library the path names (media)' },
  { name: 'test-gl-lib', kind: 'library', why: 'the GL library tried FIRST for desktop GL (Linux; a testing switch that loads the library the path names)' },
]);
/** lane engine-spi-egress L1b r4: ONE READING of an engine argument for EVERY switch check (the launcher census, the proxy rule, the
 *  own-switch rule — user-data-dir, remote-debugging). Chromium trims whitespace from each argument BEFORE it reads it as a switch
 *  (POSIX: base::TrimWhitespaceASCII — space \t \n \v \f \r; Windows: Unicode whitespace), so « --x» IS --x: every rule judges the
 *  trimmed form (JS `\s` + U+0085 NEL, which `\s` lacks — the wider set), and an argument that is not its own trimmed form is refused
 *  by name — a whitespace-padded argument has no honest use. (The proxy / own rules match case-sensitively: POSIX Chromium reads
 *  switch names as written; the launcher census matches any case.) */
function switchFormOf(a) { return String(a == null ? '' : a).replace(/^[\s\u0085]+|[\s\u0085]+$/g, ''); }
/** The arguments that start or end with whitespace (each judged as its trimmed form too — this rule says the padding itself). */
function paddedArgsOf(list) { return (Array.isArray(list) ? list.map(String) : []).filter((a) => switchFormOf(a) !== a); }
/** lane engine-spi-egress L1b r5: THE SWITCH-ONLY RULE — an engine's launch argument must be a SWITCH (its trimmed form `-x` / `--x` /
 *  `--x=<any value>`, the name a letter or digit first). A bare `--` is Chromium's END OF SWITCHES: everything after it — the keeper's
 *  own proxy pair, which rides LAST — would be read as pages (the egress proxy off on a headed browser); a page, a path or a bare
 *  word would open as a start-up page. → the arguments that are not switches. */
const SWITCH_FORM_RE = /^--?[A-Za-z0-9][A-Za-z0-9_-]*(?:=.*)?$/s; // r6: `s` — a value may hold U+2028 / U+2029 (\n / \r are refused before, by the one-line rule)
function nonSwitchArgsOf(list) { return (Array.isArray(list) ? list.map(String) : []).filter((a) => !SWITCH_FORM_RE.test(switchFormOf(a))); }
/** lane engine-spi-egress L1b r6: the PERSON's own list on a WRAPPED launch (their browser config's switches ride the driver's line
 *  BEFORE the wrapper's, and the keeper's proxy pair rides last): their proxy switches dropped (withoutProxyArgs), and every argument
 *  that is not a switch dropped too — a bare -- there would end the switches before the proxy pair. The person's config is theirs, so
 *  nothing is refused: → `{args, dropped}`, and the caller SAYS what it dropped (the journal). */
function wrappedOwnArgs(list) { const l = withoutProxyArgs(list).filter((a) => !PROXY_UDP_RE.test(String(a).trim())), dropped = nonSwitchArgsOf(l); /* + the person's own WebRTC policy: the egress pair carries the core's */ return { args: l.filter((a) => !dropped.includes(a)), dropped }; }
/** The switch-only refusal's words (one sentence for the three walls). */
const notSwitchWords = (list) => `an engine launch takes switches only; ${list.slice(0, 3).map((a) => `«${clip(a, 40)}»`).join(', ')} ${list.length > 1 ? 'are not switches' : 'is not a switch'} (a page, a path or a bare -- would reorder what the browser reads)`;
/** A launcher switch in every spelling Chromium reads as one — tested on the argument's TRIMMED form (switchFormOf, r4): `--x` /
 *  `--x=v`, a single dash (POSIX Chromium reads `-x` as a switch), any case (Windows Chromium lowercases switch names), with any
 *  whitespace around it. A value is never a switch: Chromium splits each argument at its FIRST `=`
 *  (`--fingerprint=--gpu-launcher=x` is the switch `fingerprint`), and no road re-splits an engine's argument (the keeper's wrapper
 *  hands each as one shell word, the attach argv as one element). `--gpu-launcherx` is another switch. */
const LAUNCHER_ARG_RE = new RegExp(`^--?(?:${LAUNCHER_SWITCHES.map((r) => r.name).join('|')})(?:=|$)`, 'i');
/** The launcher switches among an engine's arguments → their names as written (before any `=`), once each. */
function launcherArgsOf(list) { return [...new Set((Array.isArray(list) ? list.map(String) : []).map(switchFormOf).filter((a) => LAUNCHER_ARG_RE.test(a)).map((a) => clip(a.split('=')[0], 40)))]; }
/** The proxy half of OWN_ARG_RE (refused in its own words; dropped from the keeper's own list on a wrapped launch). */
const PROXY_ARG_RE = /^--?(?:proxy-server|proxy-bypass-list|proxy-pac-url|winhttp-proxy-resolver|no-proxy-server|proxy-auto-detect)(?:=|$)/;
/** B-8b87 (主开发 2026-11-17 14:25Z — «never direct» by the UDP road too): a browser launched with a PROFILE'S proxy also carries
 *  Chromium's WebRTC policy that lets UDP out only through a proxy that carries it (content_switches.cc kForceWebRtcIPHandlingPolicy;
 *  the value from blink webrtc_ip_handling_policy.cc) — the keeper's forwarder carries none, so a call goes over TCP through the
 *  proxy or does not connect. The person's own setting of that switch is replaced (PROXY_UDP_RE). The core's two roads only (the
 *  driver's derived config, the attach argv) and — 14:28Z — the engine's egress pair (egressArgs: a profile's proxy or the allowlist alone);
 *  an engine's own copy is dropped (browser-verbs KEEPER_ONLY_RE), so the browser gets exactly one, the core's. */
const PROXY_UDP_ARG = '--force-webrtc-ip-handling-policy=disable_non_proxied_udp';
const PROXY_UDP_RE = /^--?force-webrtc-ip-handling-policy(?:=|$)/;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const strList = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');
const clip = (s, n = 160) => String(s == null ? '' : s).replace(/[\0-\x1f\x7f]/g, ' ').slice(0, n);

/** lane engine-spi-egress: the manifest's RESERVED row among its `contributes.settings` (a string row keyed egressAllowlist)
 *  → `{default}` | null; its settings path; the keeper's OWN proxy arguments for a browser it wraps (`<-loopback>`: Chromium
 *  bypasses a proxy for loopback by default — removed, so the proxy, which never admits loopback, answers those too). */
function egressRowOf(settings) {
  const r = (Array.isArray(settings) ? settings : []).find((s) => isObj(s) && s.key === EGRESS_ROW_KEY && s.type === 'string');
  return r ? { default: typeof r.default === 'string' ? r.default : '' } : null;
}
function egressRowPath(id) { return `plugin.${String(id || '')}.${EGRESS_ROW_KEY}`; }
// B-8b87 (主开发 14:28Z, the plugin's answer: it returns no WebRTC policy since 0.2.0 and asks the core): THE ONE RULE — a browser pointed
// at the keeper's forwarder (a profile's proxy, or the allowlist alone) also carries the policy that lets UDP out only through a proxy
const PROXY_WHOLE_ARG = '--proxy-bypass-list=<-loopback>';   // …by itself, for a stock browser that goes out by a paired computer (row B-1c15)
function egressArgs(url) { return url ? [`--proxy-server=${String(url)}`, '--proxy-bypass-list=<-loopback>', PROXY_UDP_ARG] : []; }
/** An engine's launch switches as the KERNEL receives them after the driver's own (the keeper's wrapper on both driver roads, the
 *  attach argv): the plugin's — its part of the split (browser-verbs splitLaunchArgs: one per name, never a control / display /
 *  proxy switch) — then, when the launch is WRAPPED (`egress` = the keeper's proxy url), the keeper's own proxy switches LAST
 *  (Chromium reads a switch's last value: nothing the driver adds before them can undo them). */
function engineArgs({ args = [], egress = null } = {}) { return [...V.splitLaunchArgs([], Array.isArray(args) ? args.map(String) : []).engine, ...egressArgs(egress)]; }
/** The keeper's OWN list for a wrapped launch (the config's switches it carries onto an engine's env list — L2's F4) without any
 *  proxy switch: Chromium ranks `--no-proxy-server` / `--proxy-pac-url` / `--proxy-auto-detect` ABOVE `--proxy-server`, so a
 *  user's own proxy switch would undo the boundary. */
// ── lane engine-spi-egress L1b (design-desk q-056 addendum §0/§1 — the owner 2026-11-02: «用更系统的方式支持“自定义内核”» — one of
// the options being a browser the user installs themselves): ONE engine interface, TWO kernel sources. `download` = the package's kernel.json (the receipt
// road); `user` = the manifest's RESERVED row `executablePath` (a string) — the program the OWNER names in the plugin's settings
// (`plugin.<id>.executablePath`, read live; written by the owner's cookie only). The plugin never names it: its process cannot even
// read a path outside its package + state dir (node --permission), so VibeSpace JUDGES the file and its word on installed /
// executable is not read. A program is VibeSpace's fact — downloaded with a receipt, or named by the owner and judged here.
const BINARY_ROW_KEY = 'executablePath';
/** The manifest's RESERVED program row (a string row keyed executablePath) → `{key}` | null — PRESENCE only (L1b r2): the row carries
 *  no default VibeSpace reads (plugin-manifest refuses one by name), so nothing of the manifest can name the program it runs. */
function binaryRowOf(settings) {
  const r = (Array.isArray(settings) ? settings : []).find((s) => isObj(s) && s.key === BINARY_ROW_KEY && s.type === 'string');
  return r ? { key: BINARY_ROW_KEY } : null;
}
function binaryRowPath(id) { return `plugin.${String(id || '')}.${BINARY_ROW_KEY}`; }
/** An engine plugin's settings keys only the OWNER writes (a bearer — an agent, a job, an automation key — is refused at the settings
 *  door): the program it runs, the sites its browser may reach. */
const ENGINE_OWNER_ROW_RE = /^plugin\.[a-z0-9][a-z0-9-]*\.[a-z0-9][a-z0-9-]*\.(?:executablePath|egressAllowlist)$/;
/** THE SOURCE of an engine's kernel: the program row ⇒ 'user', else 'download' (kernel.json — its absence is the download road's own
 *  refusal, as today); BOTH ⇒ browser_engine_protocol by name. → `{ok:true, source}` | `{ok:false, code, error}`. */
function engineSourceOf({ row = null, kernelJson = false, id = '', label = '' } = {}) {
  if (row && kernelJson) return { ok: false, code: 'browser_engine_protocol', error: `${engineWords({ id, label })} names both a kernel.json and an executablePath row — an engine has one source` };
  return { ok: true, source: row ? 'user' : 'download' };
}
/** The magic a program of `platform` starts with: ELF (linux), Mach-O 32 / 64 either order or fat (macos), MZ (windows). */
function programMagicOk(magic, platform = 'linux') {
  const b = magic ? Array.from(magic).slice(0, 4) : [];
  const hex = b.map((x) => Number(x).toString(16).padStart(2, '0')).join('');
  if (platform === 'macos') return ['feedface', 'feedfacf', 'cefaedfe', 'cffaedfe', 'cafebabe', 'bebafeca'].includes(hex);
  if (platform === 'windows') return hex.startsWith('4d5a');
  return hex === '7f454c46';
}
/** THE FILE VERDICT of the owner's program (the CORE's — never the plugin's): `path` = the row's value; `fact` = browser-builds
 *  fileFact over it (`{usable, why}`); `magic` = its first 4 bytes (null = they could not be READ — an execute-only file, L1b r2:
 *  `unreadable`, never «another platform's build»). → `{ok:true}` | `{ok:false, code, why, error}` — the error names the row, never
 *  the path. */
function userBinaryVerdict({ path = '', fact = null, magic = null, platform = 'linux', id = '', label = '' } = {}) {
  const who = engineWords({ id, label }), name = clip(label, 80) || clip(id, 80) || 'its plugin';
  const p = String(path == null ? '' : path);
  if (!p) return { ok: false, code: 'browser_engine_kernel_missing', why: 'unset', error: `${who} has no program set — open ⚙ → Plugins → ${name} → Program file` };
  if (!p.startsWith('/') || p.length > 4096 || /[\0\n\r]/.test(p)) return { ok: false, code: 'browser_engine_not_executable', why: 'shape', error: `${who}'s Program file is not one absolute path` };
  const why = fact && fact.usable ? null : (fact && fact.why) || 'missing';
  const words = { missing: 'it is not there', 'not-a-file': 'it is not a file', 'not-executable': 'it is not executable', blocked: 'it is on a storage mount that is not answering', unreadable: "VibeSpace can't read the file to check it — give it read permission" };
  if (why) return { ok: false, code: 'browser_engine_not_executable', why, error: `the program you named for ${who} can't be run (${words[why] || why}) — check ⚙ → Plugins → ${name} → Program file` };
  if (magic == null) return { ok: false, code: 'browser_engine_not_executable', why: 'unreadable', error: `the program you named for ${who} can't be run (${words.unreadable}) — check ⚙ → Plugins → ${name} → Program file` };
  const b = Array.from(magic);
  if (b[0] === 0x23 && b[1] === 0x21) return { ok: false, code: 'browser_engine_not_executable', why: 'script', error: `the program you named for ${who} is a script — VibeSpace runs a browser program itself (its own launch wrapper carries the plugin's switches)` };
  if (!programMagicOk(b, platform)) return { ok: false, code: 'browser_engine_not_executable', why: 'platform', error: `the program you named for ${who} is not a program this machine runs (a script or another platform's build)` };
  return { ok: true };
}
function withoutProxyArgs(list) { return (Array.isArray(list) ? list.map(String) : []).filter((a) => !PROXY_ARG_RE.test(a.trim())); }
/** The platform word an engine's verbs take (the kernel side's `linux | macos | windows`). */
function platformOf(nodePlatform) { return nodePlatform === 'darwin' ? 'macos' : nodePlatform === 'win32' ? 'windows' : 'linux'; }
/** An engine in a sentence: «the Custom Browser Kernel engine». */
function engineWords({ id = '', label = '' } = {}) { const n = clip(label, 80) || clip(id, 80) || 'browser'; return /\bengine$/i.test(n) ? `the ${n}` : `the ${n} engine`; }

/** B-a470: the plugin's OWN error in an answer that is not 200 (the kernel side's server.js catches a throw — an import-time
 *  ERR_ACCESS_DENIED — and answers 500 `{error, code}`) → `{status, code, message, permission, resource}` | null (no error of its
 *  own: the generic refusal stands). An ERR_ACCESS_DENIED names what it was denied: the body's `permission` / `resource`, else
 *  Node's own trace words in its message (`permission: '…'`, `resource: '…'`). Every field one clipped line. */
function pluginErrorOf(status, body) {
  if (Number(status) === 200 || !isObj(body)) return null;
  const msg = typeof body.error === 'string' ? body.error : typeof body.message === 'string' ? body.message : '';
  const code = typeof body.code === 'string' ? body.code : '';
  if (!msg.trim() && !code.trim()) return null;
  const line = (s, n) => clip(String(s || '').replace(/\s+/g, ' ').trim(), n) || null;
  const permission = typeof body.permission === 'string' ? body.permission : (msg.match(/permission: '([^']+)'/) || [])[1];
  const resource = typeof body.resource === 'string' ? body.resource : (msg.match(/resource: '([^']+)'/) || [])[1];
  return { status: Number(status) || null, code: line(code, 60), message: line(msg, 240), permission: line(permission, 40), resource: line(resource, 200) };
}
const isDenied = (pe) => !!pe && (pe.code === 'ERR_ACCESS_DENIED' || /ERR_ACCESS_DENIED/.test(String(pe.message || '')));
/** …in a sentence (the hub's English: the journal, the agent, the error the card falls back to). `denied` = the loader's words for
 *  Node's ERR_ACCESS_DENIED (src/server/plugin-loader.js deniedWords, handed in — this file is client-bundled, it requires nothing). */
function pluginErrorWords(pe, verbWord, denied) {
  const quote = [pe.code, pe.message].filter(Boolean).join(': ');
  const head = `failed its ${verbWord} (HTTP ${pe.status || '?'}${quote ? ' — ' + quote : ''})`;
  if (!isDenied(pe)) return `${head} — the plugin's own error`;
  const d = typeof denied === 'function' ? denied({ permission: pe.permission || '', resource: pe.resource || '' }) : `denied ${pe.resource || 'access'} outside its declared capabilities (ERR_ACCESS_DENIED)`;
  return `${head} — the plugin was ${d}; a plugin that reads outside its own folder has a bug, unless its manifest declares the path`;
}

/** B-cf42: what an ENGINE profile's two answers about its kernel say — its plugin's probe (`probe` = the probe's features) and the
 *  running browser's own `VibeSpace.getVersion` (`live` = the features it ANSWERED; `why` = the watch's reason for today's road: 'no-method'
 *  (CDP's -32601) | 'protocol' | 'no-surfaces' | null). Only the KERNEL'S features are compared (`egress-allowlist` is VibeSpace's
 *  own proxy, never the kernel's answer). → null (they agree) | `{why: 'standard' (the running browser answers as standard Chrome) |
 *  'protocol' (another kernel protocol: VibeSpace uses none of it) | 'features', probe, live}` (sorted lists). */
const KERNEL_FEATURES = Object.freeze(ENGINE_FEATURES.filter((f) => f !== EGRESS_FEATURE));
function kernelLiveVerdict({ probe = [], live = [], why = null } = {}) {
  const side = (a) => [...new Set((Array.isArray(a) ? a : []).map(String).filter((f) => KERNEL_FEATURES.includes(f)))].sort();
  const p = side(probe), l = side(live);
  if (why === 'protocol') return p.length ? { why: 'protocol', probe: p, live: [] } : null;
  if (JSON.stringify(p) === JSON.stringify(l)) return null;
  return { why: !l.length && why === 'no-method' ? 'standard' : 'features', probe: p, live: l };
}

/** THE ANSWER VERDICT of one verb. `reply` = the loader's route reply `{status, body}`; `settings` = the plugin's manifest
 *  `contributes.settings` (where the egress row is looked for). →
 *  probe: `{ok:true, fact:{id, installed, executable, binaryPath, version, protocol, kinds, features, egress}}` (`egress` =
 *  `{setting, default}` when it declares egress-allowlist, else null); launchOptions: `{ok:true, launch:{executablePath,
 *  args, env}}`; else `{ok:false, code, error}`. */
function engineAnswerVerdict(verb, reply, { id = '', label = '', settings = null, denied = null, told = false } = {}) {
  const who = engineWords({ id, label });
  const bad = (code, why) => ({ ok: false, code, error: `${who} ${why}` });
  const status = reply && Number(reply.status);
  const body = reply ? reply.body : null;
  // B-a470: a plugin that answered with ITS OWN error is quoted (its code, its message, what Node denied it) — never the generic
  // «does not speak this VibeSpace's engine protocol» over it (the code stays browser_engine_protocol; `failed` carries the facts)
  // B-9584 (round wyx4vuerd, also cured): a launch that was TOLD an environment quotes the plugin's own error by its CODE only — its text
  // may echo the input (a fixed place's numbers), and these words reach the journal and a For-you line
  const codeOnly = (pe) => (pe && told && verb === 'launchOptions' ? { ...pe, message: isDenied(pe) ? 'ERR_ACCESS_DENIED' : null } : pe);   // r1120: an access refusal keeps its mark (its words), never the text
  const failedAs = (verbWord) => { const pe = pluginErrorOf(status, body); return pe ? { ...bad('browser_engine_protocol', pluginErrorWords(codeOnly(pe), verbWord, denied)), failed: { ...codeOnly(pe), label: clip(label || id, 80) || null } } : null; };
  if (verb === 'probe') {
    { const f = status === 200 ? null : failedAs('probe'); if (f) return f; }
    if (status !== 200 || !isObj(body)) return bad('browser_engine_protocol', `answered its probe with ${status === 200 ? 'no JSON object' : 'HTTP ' + (status || '?')} — it does not speak this VibeSpace's engine protocol`);
    if (typeof body.installed !== 'boolean' || typeof body.executable !== 'boolean' || !(body.version === null || typeof body.version === 'string') || !strList(body.kinds) || !strList(body.features) || !(body.binaryPath === undefined || typeof body.binaryPath === 'string')) return bad('browser_engine_protocol', 'answered a probe of another shape (installed, executable, version, protocol, kinds, features) — it does not speak this VibeSpace\'s engine protocol');
    if (body.protocol !== PROTOCOL) return bad('browser_engine_protocol', `speaks engine protocol ${clip(body.protocol, 20)}, this VibeSpace speaks ${PROTOCOL} — update the plugin or VibeSpace`);
    const features = [...new Set(body.features.slice(0, 16).map((f) => clip(f, 40)))].filter((f) => ENGINE_FEATURES.includes(f));
    const egress = features.includes(EGRESS_FEATURE) ? egressRowOf(settings) : null;
    if (features.includes(EGRESS_FEATURE) && !egress) return bad('browser_engine_protocol', `declares the "${EGRESS_FEATURE}" feature but its manifest has no "${EGRESS_ROW_KEY}" settings row of type string — the sites its browser may reach have no place to be listed`);
    // L2's acceptance (A), the owner's «a plugin cannot turn the proxy off»: the row its trust covers (consent hashes it) without the
    // word is a downgrade — refused by name, never run unwrapped (a version that drops the row too loses its trust: re-enable it)
    if (!features.includes(EGRESS_FEATURE) && egressRowOf(settings)) return bad('browser_engine_protocol', `no longer declares the site list it was trusted with (its manifest keeps the "${EGRESS_ROW_KEY}" row, its probe dropped "${EGRESS_FEATURE}") — VibeSpace never runs it outside its proxy; update the plugin, or remove it`);
    // lane engine-distribution (the kernel side's v0.1.1, settled 2026-10-25): two OPTIONAL facts — `declaredVersion` (its
    // kernel.json's, not measured) and `integrity` (its read of the receipt VibeSpace wrote at install) — judged when present
    const dv = body.declaredVersion, ig = body.integrity;
    if (!(dv === undefined || dv === null || typeof dv === 'string')) return bad('browser_engine_protocol', 'answered a declaredVersion of another shape (a string or null)');
    if (!(ig === undefined || ig === null || (isObj(ig) && typeof ig.verified === 'boolean' && (ig.sha256 == null || /^[0-9a-f]{64}$/.test(String(ig.sha256)))))) return bad('browser_engine_protocol', 'answered an integrity of another shape ({verified, sha256, verifiedAt})');
    return { ok: true, fact: { id: String(id), installed: body.installed, executable: body.executable, binaryPath: typeof body.binaryPath === 'string' ? body.binaryPath : null, version: body.version === null ? null : clip(body.version, 120), protocol: body.protocol, kinds: body.kinds.slice(0, 64).map((k) => clip(k, 40)), features, egress: egress ? { setting: egressRowPath(id), default: egress.default } : null,
      declaredVersion: typeof dv === 'string' && dv ? clip(dv, 64) : null, integrity: isObj(ig) ? { verified: ig.verified, sha256: ig.sha256 == null ? null : String(ig.sha256), verifiedAt: Number.isFinite(Number(ig.verifiedAt)) && ig.verifiedAt != null ? Number(ig.verifiedAt) : null } : null,
      ...Object.fromEntries(Object.keys(PROBE_FLAGS).filter((k) => body[k] === true).map((k) => [k, true])), // r4691: a probe flag rides the fact only when TRUE (r4745: every other engine's fact unchanged)
      ...Object.fromEntries(Object.keys(PROBE_CAPABILITIES).filter((k) => isObj(body.capabilities) && body.capabilities[k] === true).map((k) => [k, true])), // the focus pin (r7070): a NESTED capability rides the fact only when exactly TRUE
      // B-9584, the owner's decision (主开发 r2911 / r2916): the kernel's OWN fact that it has no source of the machine's real place (a
      // build carrying the isolation patch; the plugin reads it from the binary, never VibeSpace) — the TOP-LEVEL boolean only; absent (an
      // older plugin), false or any other shape reads as false, never a refusal
      geolocationIsolated: body.geolocationIsolated === true } };
  }
  if (verb === 'launchOptions') {
    if (status === 409 && isObj(body) && body.code === 'no_binary') return bad('browser_engine_kernel_missing', 'has no kernel installed on this computer (its launch answered no_binary)');
    // B-9584 U2a (主开发 r745 (a)): the kernel's own refusals of a profile's environment, RELAYED BY NAME — its build that cannot apply
    // or block a place (409 location_unsupported_by_kernel), and a value it refuses (400 bad_environment / bad_timezone /
    // bad_language / bad_location: the hub judged the same rules first, so this is said, never started with another value)
    if (status === 409 && isObj(body) && body.code === 'location_unsupported_by_kernel') return bad('browser_engine_location_unsupported', 'cannot set or block the location in this browser build yet — the kernel update brings it; set the location to «This machine\'s» to start this profile now');
    // r991 (the owner's fourth decision: a location is never in an error's words): the relay carries the kernel's CODE only — never its
    // text, which may echo the bad input (a fixed place's numbers)
    if (status === 400 && isObj(body) && ['bad_environment', 'bad_timezone', 'bad_language', 'bad_location'].includes(body.code)) return { ...bad('browser_engine_environment_refused', `refused this profile's environment (${body.code}) — set that setting to «This machine's», or update the browser plugin`), refusedCode: body.code };   // round wyx4vuerd (1): no `failed` block — the page's words take the environment's own sentence (the kernel's code rides `refusedCode` and the text)
    { const f = status === 200 ? null : failedAs('launch options'); if (f) return f; }
    if (status !== 200 || !isObj(body)) return bad('browser_engine_protocol', `answered its launch options with ${status === 200 ? 'no JSON object' : 'HTTP ' + (status || '?')}`);
    const exe = body.executablePath;
    if (typeof exe !== 'string' || !exe.startsWith('/') || exe.length > 4096 || /[\0\n\r]/.test(exe)) return bad('browser_engine_protocol', 'named no absolute program to start');
    const args = body.args === undefined ? [] : body.args;
    // lane engine-args-string: an argument is refused only for what no road carries whole — a NUL byte (no argv holds one), a
    // line break (the protocol's one-line rule), nothing, > ARG_MAX; a comma, a space, a quote ride the keeper's wrapper whole
    if (!strList(args) || args.length > ARGS_MAX || args.some((a) => !a || a.length > ARG_MAX || /[\0\n\r]/.test(a))) return bad('browser_engine_protocol', `named launch arguments of another shape (a list of at most ${ARGS_MAX} one-line strings)`);
    // lane engine-spi-egress L1b r3: a launch that names ANOTHER program through a launcher switch — refused by name, both sources
    const launchers = launcherArgsOf(args);
    if (launchers.length) return { ok: false, code: 'browser_engine_protocol', rule: 'launcher', arg: launchers[0], launcher: launchers[0], error: `${who}'s launch names another program through ${launchers.join(', ')}; a plugin never names the program it runs` };
    // L1b r4: every rule reads the argument as Chromium will — its TRIMMED form (switchFormOf)
    const proxied = args.map(switchFormOf).filter((a) => PROXY_ARG_RE.test(a)); // lane engine-spi-egress: the boundary an engine stays inside is VibeSpace's
    if (proxied.length) return { ...bad('browser_engine_protocol', `asked for ${proxied.map((a) => clip(a.split('=')[0], 40)).join(', ')} — the browser's proxy is VibeSpace's to set: an engine that must reach only some sites declares "${EGRESS_FEATURE}", and VibeSpace wraps it in its own allowlisting proxy`), rule: 'proxy', arg: clip(proxied[0].split('=')[0], 40) };
    const own = args.map(switchFormOf).filter((a) => OWN_ARG_RE.test(a));
    if (own.length) return { ...bad('browser_engine_protocol', `asked for ${own.map((a) => clip(a.split('=')[0], 40)).join(', ')} — the debugging endpoint and the profile's directory are VibeSpace's to set`), rule: 'own', arg: clip(own[0].split('=')[0], 40) };
    const padded = paddedArgsOf(args);
    if (padded.length) return { ...bad('browser_engine_protocol', `named an argument that starts or ends with whitespace (${padded.slice(0, 3).map((a) => JSON.stringify(clip(a, 40))).join(', ')}) — an engine switch may not start or end with whitespace: Chromium would read « --x» as --x`), rule: 'padded', arg: clip(padded[0], 40) };
    const nonSwitch = nonSwitchArgsOf(args); // L1b r5: a bare --, a page, a path, a word — refused by name
    if (nonSwitch.length) return { ok: false, code: 'browser_engine_protocol', rule: 'switch-only', arg: clip(nonSwitch[0], 40), error: `${who}'s launch: ${notSwitchWords(nonSwitch)}` };
    const env = body.env === undefined || body.env === null ? {} : body.env;
    if (!isObj(env) || Object.values(env).some((v) => typeof v !== 'string')) return bad('browser_engine_protocol', 'named a launch env of another shape (string values)');
    const extra = Object.keys(env).filter((k) => !ENGINE_ENV_KEYS.includes(k));
    if (extra.length) return bad('browser_engine_env', `asked to set ${extra.slice(0, 8).map((k) => clip(k, 40)).join(', ')} on its browser's environment — an engine sets ${ENGINE_ENV_KEYS.length ? 'only ' + ENGINE_ENV_KEYS.join(', ') : 'no environment variable'} (the values were not read)`);
    const echo = appliedEchoOf(body);   // B-9584 U2a: what the browser really got (absent ⇒ null: «not confirmed»)
    if (echo === false) return { ...bad('browser_engine_protocol', `answered an ${APPLIED_ECHO} of another shape (timezone and language a name or null, location one of ${APPLIED_LOCATIONS.join(' / ')}) — the kernel's protocol fault; update the browser plugin`), echo: 'malformed' };   // round wyx4vuerd (4): no build is missing — the keeper marks none
    return { ok: true, launch: { executablePath: exe, args: args.slice(), env: { ...env }, ...(echo ? { applied: echo } : {}) } };
  }
  return bad('browser_engine_protocol', `was asked an unknown verb ${clip(verb, 40)}`);
}
/** The refusal of an ask the plugin never answered (the loader's IPC cap) / of an engine that is not in the table. */
function unansweredOf({ id = '', label = '', ms = null } = {}) { return { ok: false, code: 'browser_engine_unanswered', error: `${engineWords({ id, label })} did not answer${ms ? ' within ' + Math.round(ms / 1000) + ' s' : ''} — its plugin is running but busy or stuck; restart it in ⚙ → Plugins` }; }
function missingOf({ id = '', machine = 'this computer' } = {}) { return { ok: false, code: 'browser_engine_missing', error: `the browser engine plugin "${clip(id, 80)}" is not installed, enabled, trusted and running on ${machine} — open ⚙ → Plugins and enable it with "Enable (trusted)", or ${ANOTHER_BUILD}` }; }
/** Row B-e523 (主开发 r18977): …and of one whose plugin is on and comes again by itself in a moment (src/server/plugin-loader.js comesBack: an update ends its program for some seconds). No fault of the engine's: nothing is marked
 *  missing, and a conversation that was just moved to it is not put back (its code is none of ENGINE_CODES: src/browser-builds.js ownStartFailed) */
const RESTARTS = 'engine_plugin_restarting';
function restartsOf({ id = '' } = {}) { return { ok: false, code: RESTARTS, error: `the browser engine plugin "${clip(id, 80)}" is starting again just now (it was updated, or its program ended) — try again in some seconds` }; }
/** Row B-e523: the way out these refusals name is a NAMED profile's (Change build…). A conversation's own browser has none; what it has is one press on its row in the
 *  Agent browser panel. `ownRefusalText`: the same refusal, with the door that is there. */
const ANOTHER_BUILD = 'choose another build (Change build…)', OWN_WAY = 'the person moves this conversation\'s browser to Chrome: «Use Chrome…» on its row in the Agent browser panel';
const ownRefusalText = (text) => { const s = String(text || ''); return s.includes(ANOTHER_BUILD) ? s.split(ANOTHER_BUILD).join(OWN_WAY) : `${s}; or ${OWN_WAY}`; };
/** …and the button that its row has, by its words, behind a refusal that names no other way out */
const ownRowDoor = (button) => `. The person can press «${button}» on this conversation's row in the Agent browser panel`;

/** A version string's major ("Chromium 150.0.7871.186 …" → 150), null when it names none. */
function majorOfVersion(v) { const m = /(\d{2,4})\.\d{1,6}\.\d{1,6}(?:\.\d{1,6})?/.exec(String(v || '')); return m ? Number(m[1]) : null; }
/**
 * THE CHOICE FRAGMENT of `{kind:'plugin', id}` (browser-builds browserChoiceVerdict asks it after the user · chromium rungs).
 * `engine` = the probe's fact the caller read (`{id, installed, executable, binaryPath, version, …}`) or a refusal `{code,
 * error}` (missing / unanswered / protocol); null = nobody asked ⇒ missing. → `{ok:true, executablePath, version, major,
 * versionKind}` — lane engine-distribution: the version is the one VibeSpace MEASURED (`measuredVersion`, the keeper's
 * `--version` once after the install) › the plugin's own (`version`) › the declared one (kernel.json, not measured).
 */
function engineChoiceVerdict({ choice = null, engine = null, machine = 'this computer' } = {}) {
  const id = choice && typeof choice.id === 'string' ? choice.id : '';
  if (!engine || typeof engine !== 'object') return missingOf({ id, machine });
  // B-f276 (主开发 r3305 (a)): the plugin registry HELD is no engine's fault — refused by the registry's own code, never «another protocol»
  if (engine.code) return { ok: false, code: ENGINE_CODES.includes(engine.code) || engine.code === 'plugin_registry_unread' || engine.code === RESTARTS ? engine.code : 'browser_engine_protocol', error: String(engine.error || engine.code), ...(isObj(engine.failed) ? { failed: engine.failed } : {}) }; // B-a470: the plugin's own error rides the refusal
  const who = engineWords({ id, label: engine.label });
  // lane engine-spi-egress L1b: the OWNER's program, judged by the core (the fact carries the verdict) — said by its own words
  if (engine.source === 'user' && isObj(engine.userBinary)) return { ok: false, code: ENGINE_CODES.includes(engine.userBinary.code) ? engine.userBinary.code : 'browser_engine_not_executable', error: String(engine.userBinary.error || engine.userBinary.code) };
  if (!engine.installed) return { ok: false, code: 'browser_engine_kernel_missing', error: `${who}'s kernel is not installed on ${machine} — install it again (its plugin's own steps), or ${ANOTHER_BUILD}; VibeSpace never starts Chrome in its place` };
  if (!engine.executable || typeof engine.binaryPath !== 'string' || !engine.binaryPath.startsWith('/')) return { ok: false, code: 'browser_engine_not_executable', error: `${who}'s kernel on ${machine} cannot be run (its program is not executable)` };
  if (engine.protocol !== PROTOCOL || !Array.isArray(engine.features)) return { ok: false, code: 'browser_engine_protocol', error: `${who} does not speak this VibeSpace's engine protocol ${PROTOCOL}` };
  // lane engine-spi-egress: an engine that must stay inside a list is never started without the list's place (the probe's row)
  if (engine.features.includes(EGRESS_FEATURE) && !(isObj(engine.egress) && engine.egress.setting === egressRowPath(id))) return { ok: false, code: 'browser_engine_protocol', error: `${who} declares the "${EGRESS_FEATURE}" feature without its "${EGRESS_ROW_KEY}" settings row — VibeSpace never starts it unwrapped` };
  // L1b r2: the OWNER's program is judged by VibeSpace's measurement of THAT file only (the record's stamp = the file now) — never the
  // plugin's word: not measured yet ⇒ no version, so the ladder asks instead of judging
  const vk = engine.measuredVersion ? 'measured' : engine.source === 'user' ? 'none' : engine.version ? 'reported' : engine.declaredVersion ? 'declared' : 'none';
  const ver = vk === 'measured' ? engine.measuredVersion : vk === 'reported' ? engine.version : vk === 'declared' ? engine.declaredVersion : null;
  return { ok: true, executablePath: engine.binaryPath, version: ver == null ? null : String(ver), major: majorOfVersion(ver), versionKind: vk };
}
/** An engine's launch as the browser CLI's env view (lane engine-args-string, r2 — THE WRAPPER ROAD): the CLI starts the keeper's
 *  wrapper (engineWrapperText — AGENT_BROWSER_EXECUTABLE_PATH, the caller's) and AGENT_BROWSER_ARGS carries ONLY the keeper's
 *  part of the split (browser-verbs splitLaunchArgs: `base` = the arguments the launch carries anyway — the mark, the automation
 *  flag, the quiet switches; an env list REPLACES the config's, so they ride it — minus every name the engine gives) as the
 *  driver's ONE comma-separated line (driverArgsText; measured on 0.38.2 the CLI cuts at every comma AND newline). The engine's
 *  own switches and env ride the wrapper, never the CLI (its env never reached the browser either: the CLI scrubs it). No
 *  engine argument ⇒ no list (the config's stays). A keeper switch the line cannot carry throws by name (a bug: the keeper's
 *  switches are comma-free by construction). */
function engineLaunchEnv({ args = [] } = {}, { base = [], always = false } = {}) {
  const out = {};
  if ((Array.isArray(args) && args.length) || always) { // lane engine-spi-egress: `always` = a WRAPPED launch — its proxy switches are in no config
    const line = V.driverArgsText(V.splitLaunchArgs(Array.isArray(base) ? base : [], args).keeper);
    if (!line.ok) throw Object.assign(new Error(line.error), { code: line.code });
    out.AGENT_BROWSER_ARGS = line.args;
  }
  return out;
}
/** One POSIX shell word: single-quoted, a `'` inside as `'\''` — every byte but NUL rides it verbatim. */
const shellWord = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
/** THE ENGINE'S WRAPPER (lane engine-args-string r2 — the owner's custom kernel names `--window-size=1920,1080`,
 *  `--accept-lang=en-US,en`, `--window-position=24,36`, `--disable-features=A,B,…`; the driver cuts its text at every comma, so
 *  an engine's switches never cross it): the program the driver starts on an engine launch — POSIX sh, the engine's env as
 *  `export` lines, then `exec '<kernel>' "$@" '<switch>'…` (the driver's own switches — the keeper's line + its defaults —
 *  first, the engine's after: Chromium reads a switch's last value, so the engine's win; exec keeps the pid the driver
 *  watches). `args` = splitLaunchArgs's engine part; each one shell word, whole. Refused by name: a program not absolute, a
 *  NUL anywhere (no argv / env holds one), an env name that is no shell name. → `{ok:true, text}` | `{ok:false, code, error}`. PURE. */
function engineWrapperText({ program = '', args = [], env = {} } = {}) {
  const no = (error) => ({ ok: false, code: 'browser_engine_wrapper', error: `the engine's launch wrapper cannot be written: ${error}` });
  if (typeof program !== 'string' || !program.startsWith('/') || program.includes('\0')) return no('its program is not an absolute path');
  const list = Array.isArray(args) ? args.map(String) : [];
  const nul = list.filter((a) => a.includes('\0'));
  if (nul.length) return no(`${nul.length} argument(s) hold a NUL byte`);
  const launchers = launcherArgsOf(list); // L1b r3: the second wall (the launch verdict refused them first) — r4: on the trimmed form
  if (launchers.length) return no(`its arguments name another program through ${launchers.join(', ')}; a plugin never names the program it runs`);
  if (paddedArgsOf(list).length) return no('an argument starts or ends with whitespace — an engine switch may not: Chromium would read « --x» as --x');
  const nonSwitch = nonSwitchArgsOf(list); // L1b r5: the wrapper is never written with a bare -- (the keeper's proxy pair rides after it)
  if (nonSwitch.length) return no(notSwitchWords(nonSwitch));
  const vars = Object.entries(isObj(env) ? env : {}).map(([k, v]) => [k, String(v)]);
  const badEnv = vars.filter(([k, v]) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) || v.includes('\0')).map(([k]) => clip(k, 40));
  if (badEnv.length) return no(`the environment name(s) ${badEnv.join(', ')} are not shell names, or a value holds a NUL byte`);
  const text = ['#!/bin/sh',
    '# VibeSpace: a browser ENGINE\'s launch (written by the keeper; lane engine-args-string). The browser driver starts this as',
    '# the browser: its own switches arrive as "$@", the engine\'s are appended whole here — never through the driver\'s text.',
    ...vars.map(([k, v]) => `export ${k}=${shellWord(v)}`),
    `exec ${shellWord(program)} "$@"${list.map((a) => ' ' + shellWord(a)).join('')}`, ''].join('\n');
  return { ok: true, text };
}

/** `browser.defaultEngine`'s value shape — 'default' or 'plugin:<id>' (ID_RE). Lane engine-spi-egress: ids are DERIVED,
 *  never named here; an engine that is not in the table is a FACT (the Settings row's fact line says so), never a refusal. */
function isDefaultEngineValue(v) { return v === 'default' || (typeof v === 'string' && v.startsWith('plugin:') && ID_RE.test(v.slice('plugin:'.length))); }
/** `browser.defaultEngine`'s value → the choice it writes on a new record (null = the default, nothing written). */
function choiceOfDefault(value) {
  const v = String(value == null ? '' : value);
  if (!v.startsWith('plugin:')) return null;
  const id = v.slice('plugin:'.length);
  return ID_RE.test(id) ? { kind: 'plugin', id } : null;
}
/** THE POLICY: the user's own stored value › the fleet's (`fleet` = the presets' fleet.json `browserEngine`, parsed) ›
 *  'default'. A stored value of another shape is no value. → `{value, source: 'user' | 'fleet' | 'default'}`. */
function defaultEngineOf({ own = undefined, fleet = null } = {}) {
  if (isDefaultEngineValue(own)) return { value: own, source: 'user' };
  if (isObj(fleet) && typeof fleet.plugin === 'string' && ID_RE.test(fleet.plugin)) return { value: fleet.default === true ? 'plugin:' + fleet.plugin : 'default', source: 'fleet' };
  return { value: 'default', source: 'default' };
}

/** B-9584, the owner's decision (主开发 r2911 / r2916 / r3795): MAY A PROFILE's PAGE SAY «CANNOT LEAK»? Only when what STARTS next and
 *  what RUNS now (when its browser runs) are both a kernel whose own probe stated geolocationIsolated — r3795's law: the sentence
 *  speaks of what runs, never only of what is installed. Inputs (facts, read by the caller): `choice` the profile's build choice,
 *  `host` / `ephemeral` (no engine runs on a paired machine; a conversation's own browser is not a named profile), `row` its engine's
 *  row of the engines table (a FRESH probe: installed, executable, geolocationIsolated, `kernel` the record's {state, next, landing}),
 *  `running` the live browser's recorded choice (null = not running), `kernelLive` the keeper's mark (its running kernel answered
 *  otherwise than its probe). Anything else, and anything not known: false — the weaker sentence, true of every case. */
function placeIsolatedVerdict({ choice = null, host = null, ephemeral = false, row = null, running = null, kernelLive = null } = {}) {
  if (!choice || choice.kind !== 'plugin' || !choice.id || host || ephemeral) return false;
  // what STARTS next: this engine's kernel, in place and runnable, its own probe stating it
  if (!row || row.id !== choice.id || row.code || row.installed !== true || row.executable !== true || row.geolocationIsolated !== true) return false;
  // …and no other kernel to take its place at the next start (one waiting beside it, one landing, one downloading)
  { const k = row.kernel || null; if (k && (k.next || k.landing || k.state === 'downloading')) return false; }
  // what RUNS now: launched from this engine with that same fact, its live answer never otherwise than its probe
  // (r3946 should) a kernelLive mark counts when it is THIS engine's (liveOfEngine's own rule); a mark that names no engine counts too
  const markHere = !!kernelLive && (kernelLive.engine == null || kernelLive.engine === choice.id);
  if (running && !(running.kind === 'plugin' && running.id === choice.id && running.geolocationIsolated === true && !markHere)) return false;
  return true;
}

module.exports = { placeIsolatedVerdict, ENGINE_CODES, PROTOCOL, ENGINE_ENV_KEYS, ENGINE_VERBS, ID_RE, OWN_ARG_RE, ENGINE_FEATURES, EGRESS_FEATURE, EGRESS_ROW_KEY,
  ENVIRONMENT_WORD, APPLIED_ECHO, APPLIED_LOCATIONS, statesEnvironment, appliedEchoOf, echoMismatch,   // B-9584 U2a
  VAULT_FOCUS_PIN_WORD, VAULT_FOCUS_PIN_COMMAND, VAULT_FOCUS_PIN_CODES, VAULT_FOCUS_PIN_RELEASE_CODES, VAULT_FOCUS_PIN_TTL_MAX, PROBE_CAPABILITIES, vaultFocusPinAnswer, vaultFocusPinReleaseAnswer,   // the vault's focus pin (主开发 r7052 / r7070)
  TAB_WATCH_WORD, TAB_WATCH_COMMAND, TAB_WATCH_CODES, TAB_WATCH_LIMIT, PROBE_FLAGS, statesTabWatch, tabWatchAnswer,   // 主开发 r4689 / r4691: a watched tab draws while not in front
  platformOf, engineWords, engineAnswerVerdict, kernelLiveVerdict, KERNEL_FEATURES, unansweredOf, missingOf, RESTARTS, restartsOf, ownRefusalText, ownRowDoor, majorOfVersion, engineChoiceVerdict, engineArgs, engineLaunchEnv, engineWrapperText, choiceOfDefault, isDefaultEngineValue, defaultEngineOf,
  egressRowOf, egressRowPath, egressArgs, PROXY_ARG_RE, withoutProxyArgs, PROXY_UDP_ARG, PROXY_WHOLE_ARG, PROXY_UDP_RE,
  BINARY_ROW_KEY, binaryRowOf, binaryRowPath, ENGINE_OWNER_ROW_RE, engineSourceOf, programMagicOk, userBinaryVerdict, // lane engine-spi-egress L1b
  LAUNCHER_SWITCHES, LAUNCHER_ARG_RE, launcherArgsOf, // lane engine-spi-egress L1b r3
  switchFormOf, paddedArgsOf, // lane engine-spi-egress L1b r4
  SWITCH_FORM_RE, nonSwitchArgsOf, notSwitchWords, // lane engine-spi-egress L1b r5
  wrappedOwnArgs }; // lane engine-spi-egress L1b r6
