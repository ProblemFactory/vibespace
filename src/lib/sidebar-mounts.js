// Sidebar "Mounts" tab — rclone S3 mounts + share minting (collaboration P1).
// Third tab next to Folders | Groups: my-storage card (env-provisioned),
// mount list with live status, share-a-folder minting, import-a-link.
import { createModalShell, showToast, showConfirmDialog, showInputDialog, showContextMenu, copyText, escHtml, hostStateChip, getInstanceUrl, fetchJson, hostsHeldWords } from './utils.js';
import { protoChip } from './sidebar-rail.js'; // http/https/tcp chip (override menu = this._portProtoMenu, same prototype)
import { pluginProvides, relayRefusalWords } from './plugins-ui.js'; // the ONE relay probe (declared capability); a relay refusal's words (B-1217)
import { t as tr, tc, deviceLocale, resolveLang } from './i18n.js'; // sidebar cluster convention: local `t` is pervasively a task var (verify-r5 A1: + the device's locale for a time)
import { dateOf, clockOf, stampAt as when } from './page-time.js';
import { techFold } from './plain-words.js'; // lane ui-plain-words: the mechanics fold
import { api, oauthLinkRow, mountsDialog, wireOAuthConnect, reauthDialog, notUploadedLine } from './mounts-dialog.js'; // D1: the ONE dialog component (storage + channel accounts)
import { credentialDoorWords } from './account-tails.js';   // B-ee0a: a credential door's refusal in the page's words
import { revealHeaders, askRevealPassword } from './vault-reveal.js'; // lane vault-contents-window r2: a set-up vault prefills secrets only inside the reveal window of this page
import { classifyPrivateKey } from '../ssh-key-format.js'; // shared with the server (CJS pulled into the bundle, like task-color-seq.js)
import { readSshBlock, formOf, confirmRows, jumpVerdict, jumpTargetOk, MAX_CHARS as SSH_BLOCK_MAX, MAX_LINES as SSH_BLOCK_LINES } from '../ssh-config-block.js'; // B-2ca0 commit 2: a pasted ssh config block (PURE, bundled; the hub's add asks the same jump verdict)
import { dialRowState, pairNameVerdict, pairNameShown, deviceIdOf, commandOsOf, pairingDoorOf } from '../dial-facts.js'; // lane-pairing ③: THE one dial state of a machine row (PURE, bundled); verify-r4 F6: the name rule + its collision verdict
/** lane lg-remote-hardening (主开发 00:36Z smalls 4–5): the machine's dial link is IN but refused (its token, its greeting, a key) —
 *  the one row state read where a surface would otherwise call it live. */
const dialLinkRefused = (h) => { const r = dialRowState(h); return !!(r && /^(?:auth-fail|greeting-refused|key-refused)$/.test(r.state)); };
import { dialAddressPicker, dialStateText, dialHistoryLine, dialHistoryText, dialStateShort, generateConsequenceText, relayNoSignInText } from './dial-address-picker.js'; // lane-pairing ①③: the address choice + the state's words
import { openExitAccessDialog, exitCodeWords, exitSummaryText, exitGranted, lastRunText, agentUpgradeText, agentUpdateNow, unitCureSteps, hubHeldText } from './exit-access-dialog.js'; // lane-pairing ⑥: "Who can use it" 
import { openExitRunsDialog } from './exit-runs-dialog.js'; // lane exit-see-whole: the machine's command list, ONE click from its row (the icon + the last-run line)
import { UI_ICONS } from './icons.js';
import { byName } from './program-cards.js'; // row B-6631: the machines in one order here and on Manage agents, the one VibeSpace runs on in its place by name
import { openDeviceActsDialog } from './device-acts-dialog.js'; // …and what stood on that page's old tab of machines: what the hub did there,
import { runtimeWords, runtimeFixEl } from './machine-runtime-line.js'; // the Node its agent runs on, when that is too old (and the way to mend it)
import { pushRowState, driveFateText, awayTerminalsText, terminalsEndText, askingText, unpairedText, remountToastText, remountRefusalText, waitsThereText, leftThereText, leftLineText, keptLineText } from './mount-page-verdicts.js'; // B-1754's follow (r5954 (a)): a push row's state, PURE
import { needLine, needDoorButton, pairDoor, settingsDoor } from './need-line.js'; // lane ui-needs-a-button: a need sentence carries its door on its line // lane host-stale-dialer: the second-dialer line's warning glyph
import { keyFileWords } from './key-file-words.js'; // lane key-file-law-stores: .mounts-key cannot open a row's secret ⇒ the row says restore
import { platformLabel } from '../exit-shell.js'; // lane-exit-run-output E1: the device's stated platform on its row (its shell follows it: Windows ⇒ cmd.exe)
import { enterSubmits } from './chat-enter-keys.js';
import { FLAGS, SHOWN, IMPLIES, normalize, allowWord, allowArgOf, allowLineText, allowRemedyText } from './device-allow-words.js'; // lane device-allow-flags: the device's own allow list, ticked here
import * as FFI from '../ffmpeg-install.js'; // lane machine-needs-at-pairing pick 3: step ②'s ffmpeg row (the pinned build's facts)
import * as MDM from '../machine-desktop-model.js'; // lane machine-needs-at-pairing pick 3: step ②'s TightVNC row
import * as MN from '../machine-name.js'; // the machine rename's follow (主开发 r11541 G2 / G3 / G7): THE one rule of a machine's name (PURE CJS, shared with src/hosts.js)
import * as MW from '../mount-error-words.js'; // B-af94: a mount's words BY CODE (the hub's one table) — worded here in the reader's language
import { refusedByName } from '../device-acts.js'; // row B-0577: a machine's «no» to an ask nobody pressed, by its name
import { personChange, layRows } from './person-input.js'; // B-b589: a box that commits on change commits only what a person put there
import { coalesce, singleFlight, patchLastRunRow, rowsByHost, noteLastRun, overlayLastRuns, slowNote, patchHostFace } from './mounts-live.js'; // B-a31a: the panel under a burst — a row patch, one refresh at a time
/** the machine rename's last commit (主开发 r11586): a refused character NAMED in the person's language, its code beside it — the rule's own
 *  names (src/machine-name.js CHAR_NAMES) are the server's English; each has its row here (test-host-rename pins the two tables equal) */
function charWords(codes) {
  const W = {
    'U+200B': tr('a zero-width space'), 'U+200C': tr('a zero-width non-joiner'), 'U+200D': tr('a zero-width joiner, as inside an emoji'), 'U+FEFF': tr('a byte order mark'),
    'U+00AD': tr('a soft hyphen'), 'U+200E': tr('a direction mark'), 'U+200F': tr('a direction mark'), 'U+202A': tr('a direction embedding'), 'U+202B': tr('a direction embedding'),
    'U+202C': tr('a direction pop'), 'U+202D': tr('a direction override'), 'U+202E': tr('a direction override'), 'U+2066': tr('a direction isolate'), 'U+2067': tr('a direction isolate'),
    'U+2068': tr('a direction isolate'), 'U+2069': tr('a direction isolate'),
  };
  return (Array.isArray(codes) ? codes : []).map((c) => (W[c] ? `${c} (${W[c]})` : c)).join(', ');
}
/** THE MACHINE RENAME's follows (主开发 r11541 G2 / G7, r11573 H2): a refusal of THE name rule (src/machine-name.js) in the person's words —
 *  the rename dialog and the Add machine dialog say the same */
function nameRefusalWords(bad) {
  return ({
    'host-name-empty': tr('Give the machine a name'),
    'host-name-long': tr('A machine’s name is at most 60 characters'),
    'host-name-bad': tr('A machine’s name holds no control character'),
    'host-name-hidden': tr('A machine’s name holds no character a person cannot see ({codes})', { codes: charWords(bad.codes) }),
    'host-name-path': tr('A machine’s name holds no slash, back slash or tilde'),
  })[bad && bad.code] || (bad && bad.words) || '';
}
/** B-af94: a mount's words in the reader's language — the hub's CODE + params (src/mount-error-words.js: a cloud row, a pull
 *  row — B-fcc7 not empty, B-844b / B-6c4f a folder in use or nested —, every machine-mount refusal) through t(); the hub's
 *  English for a code this page does not know (its sentence, a tool's own text). */
export function mountErrorText(m) {
  // B-edbe's pictures (r7419): a row's time is said in the PAGE's zone by the page's one formatter, as the item, the door and the start say it
  return MW.wordsFor(m && m.errorCode, (m && m.errorParams) || {}, { t: tr, lang: resolveLang(), clock: (ms) => when(ms) }) || String((m && m.error) || '');
}
/** The program's own text under a row's sentence: ONE fold, «Details» (a machine's failure line; a storage's start that names its cause) */
export function detailsFold(raw) {
  const fold = document.createElement('details'); fold.className = 'mounts-errline-details';
  const sm = document.createElement('summary'); sm.textContent = tr('Details');
  const pre = document.createElement('pre'); pre.textContent = String(raw || '').slice(0, 2000);
  fold.append(sm, pre);
  return fold;
}
/** …a mounts route's refusal (mounts-dialog api(): e.code + e.body.params beside e.message) */
export function thrownText(e, fallback = '') {
  return MW.wordsFor(e && e.code, (e && e.body && e.body.params) || {}, { t: tr, lang: resolveLang() }) || (e && e.message) || fallback;
}
export function pullErrorText(m) { return mountErrorText(m); }
/** 主开发 r16131 (b): what a MOUNTED pull says of itself (`says`: codes of the same table), a sentence each, in the reader's language */
export function pullSaysTexts(m) { return m && m.live && Array.isArray(m.says) ? m.says.map((c) => mountErrorText({ errorCode: c })).filter(Boolean) : []; }
/** B-1754's follow (r5954): a push row's or a push answer's own state (`said`: { code, params }), in the reader's language */
export function pushSaidText(said) { return said ? mountErrorText({ errorCode: said.code, errorParams: said.params || {} }) : ''; }
/** B-1754 (3): a push mount whose program on that machine takes its pass in its own words alone (its manual's one road — the
 *  spawn census's REMOTE_ARGV_ROWS) says so on its card, in a person's words; '' for every other way it was mounted */
export function pushPassWords(method) {
  if (method === 'net-use') return tr('Windows’ net use holds this mount’s pass in its command-line arguments while the mount starts (its manual gives no way but its arguments or a person typing it): a program on that machine allowed to read other programs’ command lines can see it then.');
  if (method === 'mount_webdav') return tr('macOS’s mount_webdav takes this mount’s pass inside its address (its manual gives no way but the address or a person typing it) and keeps it in its command-line arguments while the mount is up: a program on that Mac allowed to read other programs’ command lines can see it. Mounting again once rclone’s own mount works there (for example with macFUSE installed) keeps the pass out of them.');
  return '';
}
/** api() for the mount doors: a refusal comes back WORDED (its message in the reader's language; code, body, door kept) —
 *  every toast and dialog line that shows err.message shows the reader's words */
/** 主开发 r12696 M-R: an answer that says the act GOES ON (push_goes_on, pull_goes_on, push_remount_goes_on) — said as it is, never styled as a failure */
const goesOnOf = (e) => /_goes_on$/.test(String((e && e.code) || ''));
const mmApi = (url, opts) => api(url, opts).catch((e) => { throw Object.assign(new Error(thrownText(e, tr('Failed'))), { code: e && e.code, body: e && e.body, door: e && e.door }); });


/** lane lg-remote-hardening (B-7f0b — the pictures' second take, 2026-11-18): a refused ssh host key, or a pin that cannot be
 *  used, in the PAGE's words. The row's red line and the Test toast printed the server's English sentence as it came, on a
 *  Chinese page; the test route hands its code + facts (fp, pinned) and the page words them here. Any other error = its own
 *  message, as before. */
function hostKeyErrorWords(h, e) { // lane lg-remote-hardening (unit 2; renamed at the move onto checkpoint 32: the train's hostErrorWords(raw, target) is the need line's)
  const name = (h && h.name) || '';
  if (e && e.code === 'hosts-unread') return hostsHeldWords(); // the meeting with bl-jobs' held store (B-f276 §8): worded by its code
  if (e && e.code === 'host-key-name') return tr('{name}: its host-key pin cannot be used — its address is not one plain host name, so VibeSpace does not connect to it. Remove it and add it again with its plain address (Remote → {name} → Remove host, then Remote → Add machine)', { name });
  // B-7f0b (r1602): the one-press pin's own refusals, worded by code (never the hub's English, never a path)
  // r3688 (its round's shoulds): the HOP's own refusals of a press — its configuration name, its silence at the press
  const ep = e && e.body && e.body.params && typeof e.body.params === 'object' ? e.body.params : {};
  if (e && e.code === 'host-key-via-config' && typeof ep.jump === 'string' && ep.jump) return tr('{name}\'s jump host {jump} takes its address or port from this hub\'s ssh configuration, so its key cannot be named from the record — check the key it shows now.', { name, jump: ep.jump });
  if (e && e.code === 'host-key-jump-no-answer') return tr('The jump host {jump} did not answer, so its key could not be read now.', { jump: typeof ep.jump === 'string' ? ep.jump : '' });
  if (e && e.code === 'host-key-jump-unchecked') return tr('{name}\'s jump host {jump}: this hub could not check which name ssh files its key under (no answer in time) — check the key it shows now.', { name, jump: typeof ep.jump === 'string' ? ep.jump : '' });   // r3873 (3)
  // r3873 (5): the scan's and the press's own refusals in the page's words (they showed the hub's English sentence)
  if (e && e.code === 'host-key-none-seen') return tr('{name} showed no ssh host key — check that it can be reached, then look again.', { name });
  if (e && e.code === 'host-key-not-seen') return tr('{name} does not show every key you chose any more, so nothing was pinned — look again before pinning.', { name });
  if (e && e.code === 'host-key-via-config') return tr('{name} takes its address or port from this hub\'s ssh configuration, so its key cannot be named from the record — check the key it shows now.', { name });
  if (e && e.code === 'host-key-known-too-big') return tr('This hub\'s known_hosts file is over 4 MiB, so it is not read for a pin — check the key {name} shows now.', { name });
  if (e && e.code === 'host-key-known-unreadable') return tr('This hub\'s known_hosts file could not be read — check the key {name} shows now.', { name });
  if (e && e.code === 'hub_key_renew_failed') return tr('A new hub key could not be written — this hub\'s key was not changed. Try again.');   // B-574d (lane nl-paired, 主开发 r4982): a failed renew says the key stands
  if (!e || e.code !== 'host-key-changed') return (e && e.message) || '';
  const b = e.body && typeof e.body === 'object' ? e.body : {};
  const fp = typeof b.fp === 'string' && b.fp ? b.fp : '?';
  if (typeof b.jump === 'string' && b.jump) {   // r3431 (B-7f0b's remainder): the key refused was the machine's JUMP HOST's
    const jump = b.jump;
    if (b.pinLine === 'none') return tr('{name}\'s jump host {jump}: the file that holds its pinned key has no line for it, so VibeSpace did not connect. A start of VibeSpace writes it again; or pin it again in Remote → {name} → Host key…', { name, jump });   // r3688
    return b.pinned === true
      ? tr('{name}\'s jump host {jump} showed an ssh host key that is not the key pinned for it ({fp}) — VibeSpace did not connect. If its key really changed, compare it on the jump host and pin it again in Remote → {name} → Host key…', { name, jump, fp })
      : tr('{name}\'s jump host {jump} showed an ssh host key that is not the key this VibeSpace saw before ({fp}) — VibeSpace did not connect. If its key really changed, compare it on the jump host and pin the key it shows now in Remote → {name} → Host key…', { name, jump, fp });
  }
  if (b.pinLine === 'none') return tr('{name}: the file that holds its pinned key has no line for it, so VibeSpace did not connect. A start of VibeSpace writes it again; or pin it again in Remote → {name} → Host key…', { name });   // r3688
  return b.pinned === true
    ? tr('{name} showed an ssh host key that is not the key pinned for it ({fp}) — VibeSpace did not connect. If its key really changed, compare it on the machine and pin it again in Remote → {name} → Host key…', { name, fp })
    : tr('{name} showed an ssh host key that is not the key this VibeSpace saw before ({fp}) — VibeSpace did not connect. If its key really changed, compare it on the machine and pin the key it shows now in Remote → {name} → Host key…', { name, fp });
}

// 16x16 stroke icons (project convention — no emoji in chrome)
const MI = {
  // Directional folder icons (user feedback: one 📁 carried THREE meanings).
  // folderPush = send OUR folder TO the machine (arrow leaving the folder up),
  // folderPull = bring the DEVICE's folder HERE (arrow coming down into it),
  // folderOpen = just open it in Files.
  clock: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M8 4.6V8l2.4 1.6"/></svg>',
  folderPush: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h4l2 2h6v3M2 3v10h5"/><path d="M11.5 14v-4M9.5 12l2-2 2 2"/></svg>',
  folderPull: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h4l2 2h6v3M2 3v10h5"/><path d="M11.5 8v4M9.5 10l2 2 2-2"/></svg>',
  retry: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 8a5 5 0 1 1-1.5-3.5"/><path d="M13 2v3h-3"/></svg>',
  folder: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h4l2 2h6v8H2V3z"/></svg>',
  eject: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l5-5 5 5H3z"/><path d="M3 12h10"/></svg>',
  plug: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v6"/><path d="M4.7 4.6a4.9 4.9 0 1 0 6.6 0"/></svg>',
  // port forwarding: a plug/connector (two prongs + body + cord) — NOT the
  // power symbol (real report: the old MI.plug read as an on/off switch).
  // Matches the rail Ports-panel connector shape for cross-surface consistency.
  ports: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5V2M10 5V2"/><rect x="4" y="5" width="8" height="5" rx="1.5"/><path d="M8 10v4"/></svg>',
  cross: '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
  importL: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v8M5 7l3 3 3-3M3 10v3h10v-3"/></svg>',
  link: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 9.5l3-3M5 8L3.5 9.5a2.5 2.5 0 003.5 3.5L8.5 11.5M8 5l1.5-1.5a2.5 2.5 0 013.5 3.5L11.5 8.5"/></svg>',
  plus: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M8 3v10M3 8h10"/></svg>',
  pencil: '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11.5 1.5l3 3L5 14H2v-3z"/></svg>',
  server: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2.5" width="12" height="4.5" rx="1"/><rect x="2" y="9" width="12" height="4.5" rx="1"/><path d="M4.5 4.75h.01M4.5 11.25h.01"/></svg>',
  bolt: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 1.5L3.5 9h3l-1 5.5L10.5 7h-3l1-5.5z"/></svg>',
  // on-demand exit / egress: a box (the agent) with an arrow leaving it
  exit: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2H3v12h6"/><path d="M7 8h7M11 5l3 3-3 3"/></svg>',
  wrench: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2.5a3.5 3.5 0 00-3.3 4.6L2.5 10.8a1.4 1.4 0 002 2l3.7-3.7a3.5 3.5 0 004.5-4.4L10.5 7 9 5.5l2.3-2.2a3.5 3.5 0 00-1.8-.8z"/></svg>',
  // lane exit-see-whole: the machine's command list (bulleted lines)
  list: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h8M6 8h8M6 12h8"/><path d="M2.5 4h.01M2.5 8h.01M2.5 12h.01"/></svg>',
  termNew: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M4 6l2.5 2L4 10M8.5 10.5h3.5"/></svg>',
  key: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="8" r="3"/><path d="M8 8h6M11.5 8v2.5M14 8v2"/></svg>',
};

// Private-key import errors: the SERVER sends a stable code, the CLIENT renders
// the localized prose (server strings are for logs / non-browser callers).
const KEY_ERR = {
  'key-encrypted': () => tr('This key needs a passphrase.'),
  'key-bad-passphrase': () => tr('Wrong passphrase — the key could not be unlocked.'),
  'key-not-a-key': () => tr('This does not look like a private key — check that you copied the whole file, including the BEGIN and END lines.'),
  'key-ppk': () => tr('PuTTY .ppk keys cannot be used by OpenSSH. Convert it first: puttygen key.ppk -O private-openssh-new -o key.pem'),
  'key-unsupported': () => tr('This key format is not supported — export it in OpenSSH format.'),
  'key-not-written': () => tr('This server could not save the key, so the machine was not added. Check its disk, then try again.'),   // 主开发 r15780: nothing is listed, nothing stays
  'key-no-ssh-keygen': () => tr('ssh-keygen is not available on this server, so a passphrase-protected key cannot be unlocked here. Remove its passphrase on your own machine first: ssh-keygen -p -N "" -f <keyfile>'),
  'key-unlock-unavailable': () => tr('Could not unlock the key on this server. Remove its passphrase on your own machine first: ssh-keygen -p -N "" -f <keyfile>'),
};
// every code that should re-open the key dialog instead of failing the add
const KEY_ERR_CODES = new Set([...Object.keys(KEY_ERR), 'key-unlock-failed', 'key-too-large']);
// …and the subset that means "we need a (different) passphrase"
const NEEDS_PASS = new Set(['key-encrypted', 'key-bad-passphrase']);

/** lane host-stale-dialer (B-6136): a second VibeSpace agent with an old token knocking while this machine's agent is in —
 *  the row NAMES it (the journal was the only reader for a day) with the platform's stop recipe to Copy: WORDS the person
 *  runs on that machine, never an op the hub runs. `dh` = the /api/hosts row's `dialHealth` (src/dial-health.js).
 *  lane mac-repair-retires-stale (B-06e9): + the LIVE install by name (`dh.live`, the address the current token was minted
 *  for), a recipe that stops the agent itself (not only its launch item), and the door — a re-pair retires them. */
function secondDialerLine(dh) {
  const line = document.createElement('div');
  line.className = 'mounts-path mounts-exit-line mounts-second-dialer';
  const since = when(Number(dh.since) || Date.now(), { words: true });
  const words = document.createElement('span');
  words.textContent = [tr('Another VibeSpace agent is also dialing in from {from} with an old token (refused every {every} s since {since}) — stop the extra agent on that machine (launchd / scheduled task / a second install), or pair again', { from: dh.from || '?', every: dh.every || 30, since }),
    dh.live ? tr('The live install on that machine is {live}; stop the others — the stop command stops its launch item and the agent itself.', { live: dh.live }) : '',
    tr('Pairing this machine again (its row in Remote) retires the older installs of this hub for you (an install too old to know this hub is listed with its stop command).')].filter(Boolean).join(' ');
  const glyph = document.createElement('span');
  glyph.className = 'mounts-second-dialer-glyph';
  glyph.innerHTML = UI_ICONS.alert;
  line.append(glyph, words);
  if (dh.recipe) {
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'mounts-second-dialer-copy';
    copy.textContent = tr('Copy the stop command');
    copy.title = dh.recipe;
    copy.onclick = (e) => { e.stopPropagation(); copyText(dh.recipe); showToast(tr('Copied — run it on that machine')); };
    line.appendChild(copy);
  }
  return line;
}

/** B-fb3d (主开发 r15441 3 b): a paired machine that cannot keep a terminal's program when its link drops says so on its row, with the command for
 *  THAT system to copy where its package manager is one this hub knows (`d` = the /api/hosts row's `terminalsEnd`: the hub's own words, src/dtach-fact.js).
 *  The person runs it there: VibeSpace installs no program of another maker on a person's machine. null = nothing to say */
function terminalsEndLine(d) {
  const words = terminalsEndText(d, tr);
  if (!words) return null;
  const copy = async () => { const ok = await copyText(d.command); showToast(ok === false ? tr('Could not copy — select the commands and copy them') : tr('Copied — run it on that machine'), ok === false ? { type: 'error' } : undefined); };
  const line = needLine({ words, tone: 'info', cls: 'mounts-path mounts-terminals-end', doors: d.command ? [{ label: tr('Copy the command'), kind: 'secondary', door: 'dtach-copy', title: d.command, run: copy }] : [] });
  if (d.command) { const c = document.createElement('code'); c.className = 'agents-mach-runtime-line'; c.textContent = d.command; line.querySelector('.need-words').append(' ', c); }
  return line;
}

/** lane vault-contents-window r2 (verify r1): outside the reveal window of this page the edit dialog's sealed fields come
 *  back MASKED (POST /api/mounts/:id/config — the GET kept — names them in `masked`) — each shows empty under a dotted placeholder and is sent
 *  only when a new value is typed (empty = keep). → the masked field keys. */
function maskVaultFields(fields, cfg) {
  const keys = Array.isArray(cfg && cfg.masked) ? cfg.masked : [];
  for (const f of fields) if (keys.includes(f[0])) { f[2] = '••••••••'; f[3] = ''; }
  return keys;
}
/** lane ui-controls-and-bugs — THE WRITE-ONLY LAW's page half (src/mounts.js writeOnly; 主开发's ruling 2026-11-13): a storage
 *  record's secrets come back only NAMED in `cfg.held`, never as bytes. A held secret is «已保存» with «替换…», which opens an EMPTY
 *  box sent only when typed (the Integrations page's shape); an unset one is an empty password box; the OAuth token is ONE line
 *  «已授权 · Google Drive»; its Re-authorize door stays in the footer, as the channel Edit's (`door`: the row has one — a row
 *  without one gets «替换…» to paste a new token). A secret field = a cell the server seals, or a raw rclone parameter the server
 *  names in `secretParams` (its own rule — the page keeps no copy); a held parameter also has «删除». */
const SECRET_CELL = (k) => /^(token|clientSecret|secretKey|sessionToken|pass|bearerToken|cephSecret)$/.test(k);
function heldFields(fields, cfg, provider, door) {
  const held = new Set(Array.isArray(cfg && cfg.held) ? cfg.held : []);
  // a raw rclone parameter is secret by THE SERVER'S rule (src/mounts.js SECRET_PARAM — every parameter but the plain ones):
  // it names each one it blanked in `secretParams`, so the page never keeps a second copy of the rule (the acceptance reader)
  const secretParams = new Set(Array.isArray(cfg && cfg.secretParams) ? cfg.secretParams : []);
  const SECRET_FIELD = (k) => SECRET_CELL(k) || secretParams.has(k);
  const replaceBtn = `<button type="button" class="mounts-btn mounts-held-replace">${escHtml(tr('Replace…'))}</button>`;
  for (const f of fields) {
    const k = f[0];
    if (k === 'token') {
      const on = held.has('token');
      const state = `<span class="mounts-signin-state ${on ? 'on' : 'off'}">${escHtml(on ? tr('Authorized · {provider}', { provider }) : tr('Not authorized · {provider}', { provider }))}</span>`;
      const paste = door ? '' : `<textarea name="token" hidden placeholder="${escHtml(tr('Paste the new token JSON'))}" style="min-height:60px;font-size:11px"></textarea>`;
      f[4] = { html: `<label>${escHtml(tr('Sign-in'))}<span class="mounts-signin">${state}${door ? '' : replaceBtn}</span>${paste}</label>` };
      f[3] = '';
    } else if (SECRET_FIELD(k)) {
      const box = `<input type="password" name="${escHtml(k)}" value="" placeholder="${escHtml(tr('Type the new value'))}" autocomplete="new-password"${held.has(k) ? ' hidden' : ''}>`;
      // a held rclone PARAMETER can also be removed (the dialog's «clear a parameter's value to remove it» stays true): «删除»
      // marks it, the submit sends the empty value the server deletes on
      const removeBtn = /^param:/.test(k) ? `<button type="button" class="mounts-btn mounts-held-remove">${escHtml(tr('Remove'))}</button><button type="button" class="mounts-btn mounts-held-undo" hidden>${escHtml(tr('Undo'))}</button>` : '';
      f[4] = { html: held.has(k) ? `<label>${escHtml(f[1])}<span class="mounts-held"><span class="mounts-held-state">${escHtml(tr('Saved'))}</span>${replaceBtn}${removeBtn}</span>${box}</label>` : `<label>${escHtml(f[1])}${box}</label>` };
      f[3] = '';
    }
  }
}
/** «替换…» opens its field's empty box; «删除» marks a held parameter for removal, «撤销» takes the mark back (one delegated listener per form). */
function wireHeld(form) {
  form.addEventListener('click', (e) => {
    const rm = e.target.closest('.mounts-held-remove');
    if (rm) {
      e.preventDefault(); const lab = rm.closest('label'), box = lab.querySelector('[name]');
      if (box) { box.dataset.remove = '1'; box.value = ''; box.hidden = true; }
      const st = lab.querySelector('.mounts-held-state'); if (st) st.textContent = tr('Removed when you save');
      lab.querySelectorAll('.mounts-held-replace, .mounts-held-remove').forEach((x) => { x.hidden = true; });
      const un = lab.querySelector('.mounts-held-undo'); if (un) un.hidden = false;
      return;
    }
    // «撤销»: the mark is reversible before Save (the closure: closing the dialog was the only road back) — the parameter is kept
    const un = e.target.closest('.mounts-held-undo');
    if (un) {
      e.preventDefault(); const lab = un.closest('label'), box = lab.querySelector('[name]');
      if (box) delete box.dataset.remove;
      const st = lab.querySelector('.mounts-held-state'); if (st) st.textContent = tr('Saved');
      lab.querySelectorAll('.mounts-held-replace, .mounts-held-remove').forEach((x) => { x.hidden = false; });
      un.hidden = true;
      return;
    }
    const b = e.target.closest('.mounts-held-replace'); if (!b) return;
    e.preventDefault(); const box = b.closest('label').querySelector('[name]');
    if (box) { box.hidden = false; box.focus(); } b.hidden = true;
  });
}
/** …and the dialog says so: Show = the second password (验证是你), then `reopen` (the dialog again, with them). */
function vaultMaskedNote(form, keys, reopen) {
  if (!keys.length) return;
  const note = document.createElement('div');
  note.className = 'mounts-note mounts-masked-note';
  note.textContent = tr('Saved secrets stay hidden and unchanged unless you type a new one.') + ' ';
  const show = document.createElement('button');
  show.type = 'button'; show.className = 'mounts-btn mounts-reveal-secrets'; show.textContent = tr('Show');
  show.onclick = async () => { if (await askRevealPassword()) reopen(); };
  note.appendChild(show);
  form.insertBefore(note, form.querySelector('.mounts-note'));
}

/** lane ui-needs-a-button (machines-1): an ssh machine's error text → its cause in the reader's words; `refused` = it refused the key
 *  (the row's door is then the public key to add). */
export function hostErrorWords(raw, target) {
  const refused = /Permission denied|publickey|Authentication failed|too many authentication/i.test(raw);
  const words = refused ? tr('Can’t sign in to {target}: it refused the key.', { target })
    : /Connection refused/i.test(raw) ? tr('Can’t reach {target}: the connection was refused.', { target })
      : /timed out|timeout/i.test(raw) ? tr('Can’t reach {target}: no answer.', { target })
        : /Could not resolve|Name or service not known|nodename nor servname/i.test(raw) ? tr('Can’t reach {target}: its name was not found.', { target })
          : /HOST IDENTIFICATION HAS CHANGED|Host key verification failed/i.test(raw) ? tr('Can’t reach {target}: its host key changed.', { target })
            : tr('Can’t reach {target}.', { target });
  return { refused, words };
}
/** reader follow-up #8: why the public key cannot be shown, by the route's code (src/server/exit-routes.js + hosts.js publicKeyOf). */
export function publicKeyWhy(code) {
  if (code === 'no_key') return tr('No public key to show — VibeSpace cannot read this machine’s key: there is no .pub file, or a passphrase guards it.');
  if (code === 'not_ssh') return tr('This machine dials in — it signs in with no ssh key.');
  if (code === 'human_only' || code === 'cross_site') return tr('The key is shown only to you, on this VibeSpace page — this request was refused.');
  return tr('Could not reach VibeSpace to read the key — press it again.');
}
/** 主开发 r8967 (2)(d) / r9081 (3): the machine row's note of a borrowed network its bound ended — its words, or '' (none: the
 *  machine's next use, an unpair or its removal took the hub's `exit.ended` away) */
export function exitEndedWords(h) {
  const en = h && h.exit && h.exit.ended;
  return en && en.why === 'folder-unread' ? tr('{name}: its borrowed network was ended — its folder could not be read', { name: String(en.name || '?') }) : '';
}
export function installSidebarMounts(Sidebar) {
  Object.assign(Sidebar.prototype, {

    _initMountsSync() {
      if (this._mountsSyncInit) return;
      this._mountsSyncInit = true;
      // B-a31a cure: frames sent while the page's connection was down are lost — the open panel asks ONCE when it comes back
      // (the coalesced, single-flight refresh); the dots' timer starts again when the page is shown again
      this.app.ws.onStateChange?.((up) => { if (up && this._activeTab === 'mounts') this._renderMountsSoon(); });
      document.addEventListener?.('visibilitychange', () => { if (!document.hidden) this._mountsDotsNow(); });
      // B-a31a cure 2: the list coming into view (the sidebar unfolded, the phone's drawer opened) probes the stale dots at once
      try { new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) this._mountsDotsNow(); }).observe(this.listEl); } catch { }
      this.app.ws.onGlobal((msg) => {
        // B-a31a: a RECORDED command is its row's new fact, patched in place (coalesced); a record's own change refreshes ONCE
        // (coalesced, single-flight) — never a whole refetch and redraw per pushed frame
        if (msg.type === 'host-last-run' && msg.hostId) this._patchHostLastRun(msg.hostId, msg.lastRun || null);
        if ((msg.type === 'mounts-updated' || msg.type === 'machine-mounts-updated' || msg.type === 'hosts-updated') && this._activeTab === 'mounts') this._renderMountsSoon();
        // THE MACHINE RENAME (主开发 r11346 U2; its follow G5): every page, ON ANY TAB, reads the machines list again (sidebar-workbench.js)
        if (msg.type === 'hosts-updated') this._hostsChanged?.(msg);
        // vscode-style port discovery: a machine started listening on a new
        // port — offer it (the 🔌 dialog on its row forwards/publishes it)
        if (msg.type === 'machine-ports-new' && Array.isArray(msg.ports) && msg.ports.length) {
          const head = msg.ports.slice(0, 3).map((p) => `${p.port}${p.proc ? ' (' + p.proc + ')' : ''}`).join(', ');
          const extra = msg.ports.length > 3 ? ` +${msg.ports.length - 3}` : '';
          // P2-1 (lane phone-refusal-wrap): plain words — what started, where — and the Forward button's own SVG (it said 🔌)
          const ports = head + extra, name = msg.hostName || msg.hostId, many = msg.ports.length > 1;
          const said = msg.hostId === '__local__'
            ? (many ? tr('Programs on this machine started listening on ports {ports}', { ports }) : tr('A program on this machine started listening on port {ports}', { ports }))
            : (many ? tr('Programs on "{name}" started listening on ports {ports}', { name, ports }) : tr('A program on "{name}" started listening on port {ports}', { name, ports }));
          showToast(said + ' — ' + tr('to open it here, use the plug button on its row under Remote'), { icon: MI.ports });
          this._portsDialogRefresh?.(msg.hostId);
        }
        // B-16d9: a listener running from a DELETED working directory — a
        // removed worktree left its dev server behind, silently eating memory
        if (msg.type === 'machine-ports-orphan' && Array.isArray(msg.ports) && msg.ports.length) {
          const head = msg.ports.slice(0, 3).map((p) => `${p.port}${p.proc ? ' (' + p.proc + ')' : ''}`).join(', ');
          showToast(tr('Orphaned dev server: {ports} — its working directory was deleted; the Ports panel can kill it', { ports: head }), { type: 'error', duration: 8000 });
          this._portsDialogRefresh?.(msg.hostId);
        }
      });
    },

    async _renderMounts() {
      // B-a31a cure: NEVER A BLANK PANEL — a list with no panel (a tab change while a refresh is held) says «Loading…» at once,
      // before it joins the flight (the trailing run may wait up to its 20-s bound behind the held one)
      if (this.listEl && !this.listEl.querySelector(':scope > .mounts-panel') && !this.listEl.querySelector(':scope > .mounts-loading')) {
        const l = document.createElement('div'); l.className = 'mounts-loading'; l.textContent = tr('Loading…'); this.listEl.replaceChildren(l);
      }
      // B-a31a: ONE render in flight and ONE trailing — a burst of pushes never stacks overlapping redraws
      if (!this._mountsFlight) this._mountsFlight = singleFlight(() => this._renderMountsOnce());
      return this._mountsFlight();
    },
    /** B-a31a: a pushed change refreshes the open panel ONCE per 250 ms, however many frames arrive */
    _renderMountsSoon() {
      if (!this._mountsSoon) this._mountsSoon = coalesce(() => { if (this._activeTab === 'mounts') this._renderMounts(); }, 250);
      this._mountsSoon();
    },
    /** B-a31a THE ROW'S NEW FACT: a machine's last run patched IN PLACE — its one line in its keyed row; the panel is never
     *  refetched, redrawn or scrolled for a recorded command, and a burst paints at most ~4 times a second */
    _patchHostLastRun(hostId, lastRun) {
      // the cache the doors read stays current; the pushed run is also kept for a refresh already in flight (its list may be
      // older than this frame — overlayLastRuns keeps the newer `at` when that list lands)
      noteLastRun(this._hostsData && this._hostsData.hosts, hostId, lastRun);
      if (lastRun) (this._lastRunSeen || (this._lastRunSeen = new Map())).set(hostId, lastRun);
      else if (this._lastRunSeen) this._lastRunSeen.delete(hostId); // a host with no run: an older pushed one is never put back
      (this._lastRunDue || (this._lastRunDue = new Set())).add(hostId);
      if (!this._lastRunPaint) {
        this._lastRunPaint = coalesce(() => {
          const due = [...this._lastRunDue]; this._lastRunDue.clear();
          if (this._activeTab !== 'mounts' || !this.listEl) return;
          const now = this._hostsData && Array.isArray(this._hostsData.hosts) ? this._hostsData.hosts : [];
          const rows = rowsByHost(this.listEl);
          for (const id of due) {
            const row = rows.get(id), hh = now.find((x) => x && x.id === id);
            if (row && hh) patchLastRunRow(row, this._lastRunLine(hh));
          }
        }, 250);
      }
      this._lastRunPaint();
    },
    /** the machine row's last-run line — a way into its command list — or null */
    _lastRunLine(h) {
      if (!h || !h.exit || !h.exit.lastRun) return null;
      // lane exit-see-whole: the last-run line IS a way in — it opens the command list (the whole command there, no hover title)
      const lr = document.createElement('button');
      lr.type = 'button';
      lr.className = 'mounts-path mounts-exit-line mounts-exit-last';
      lr.textContent = lastRunText(h.exit.lastRun);
      lr.onclick = (e) => { e.stopPropagation(); openExitRunsDialog(this.app, { hostId: h.id, name: h.name }); };
      return lr;
    },
    /** B-a31a A SLOW ANSWER IS NOT A FAILURE: the panel keeps what it showed and says the hub is slow, with its Retry */
    _mountsSlow() {
      // B-a31a cure 2: the note is made ONCE with ONE bounded self-retry (15 s); a refresh that fails again only says its words again
      const panel = this.listEl && this.listEl.querySelector('.mounts-panel');
      slowNote(panel, { words: tr('The server is slow to answer — this is the list it gave last.'), retry: tr('Retry'), retrying: tr('Retrying…'),
        onRetry: () => this._renderMounts(), onSelfRetry: () => { if (this._activeTab === 'mounts') this._renderMounts(); } });
    },
    /** B-a31a cure (a) A STATUS DOT DOES NOT LIE BY AGE: ONE timer for the panel while the Remote tab shows and the page is
     *  visible — the ssh rows are re-probed on their own 2-minute rule (_autoTestHosts skips a fresher one). It stops when the
     *  tab or the page is hidden; a paint or the page shown again starts it. */
    _mountsDotsTick() {
      if (this._mountsDotsT) return;
      this._mountsDotsT = setTimeout(() => {
        this._mountsDotsT = null;
        if (!this._mountsOnScreen()) return; // stops: a folded sidebar, a closed drawer, a hidden page probe nothing
        this._mountsProbeStale();
        this._mountsDotsTick();
      }, 60000);
    },
    /** B-a31a cure 2: the panel is REALLY on screen — the Remote tab, the page shown, the list laid out inside the viewport */
    _mountsOnScreen() {
      if (document.hidden || this._activeTab !== 'mounts' || !this.listEl || typeof this.listEl.getBoundingClientRect !== 'function') return false;
      const r = this.listEl.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < (window.innerWidth || 0) && r.top < (window.innerHeight || 0);
    },
    /** the panel seen again: the stale dots probed at once (their own 2-minute rule), and the timer running */
    _mountsDotsNow() {
      if (!this._mountsOnScreen()) return;
      this._mountsProbeStale();
      this._mountsDotsTick();
    },
    _mountsProbeStale() {
      const hlist = this._mountsHostList;
      const hs = this._hostsData && Array.isArray(this._hostsData.hosts) ? this._hostsData.hosts.filter((h) => h.transport !== 'dial') : [];
      if (hlist && hlist.isConnected && hs.length) this._autoTestHosts(hs, hlist);
    },
    async _renderMountsOnce() {
      this._initMountsSync();
      // Only blank to "Loading…" on the FIRST paint — on refreshes we keep the
      // existing panel up and swap in the new one when ready (no flicker).
      const had = !!this.listEl.querySelector('.mounts-panel');
      if (!had) {
        this.listEl.innerHTML = '<div class="mounts-loading">Loading…</div>';
      }
      let d, hd;
      let mt, mm;
      const slowT = had ? setTimeout(() => this._mountsSlow(), 4000) : null; // B-a31a: a held hub is said, the panel kept
      // B-a31a: an answer that never comes ends this refresh at 20 s like a failed one — the next refresh (a Retry) is never
      // stuck behind it (the late answer is dropped)
      let heldT = null;
      const held = new Promise((_, no) => { heldT = setTimeout(() => no(new Error('held')), 20000); });
      try { [d, hd, mt, mm] = await Promise.race([Promise.all([api('/api/mounts'), api('/api/hosts'), api('/api/mount-tokens').catch(() => ({ tokens: [] })), api('/api/machine-mounts').catch(() => ({ mounts: [] }))]), held]); }
      catch {
        clearTimeout(slowT); clearTimeout(heldT);
        if (this._activeTab !== 'mounts') return; // the person moved to another tab meanwhile — nothing is written there
        if (had) { this._mountsSlow(); return; } // B-a31a: one failed fetch never blanks a panel that was showing
        const box = document.createElement('div');
        box.className = 'mounts-loading';
        const again = document.createElement('button');
        again.type = 'button'; again.className = 'btn-cancel mounts-slow-retry'; again.textContent = tr('Retry');
        again.onclick = () => this._renderMounts();
        box.append(tr('Failed to load'), ' ', again);
        this.listEl.replaceChildren(box);
        return;
      }
      clearTimeout(slowT); clearTimeout(heldT);
      if (this._activeTab !== 'mounts') return; // user switched away mid-fetch
      overlayLastRuns(hd && hd.hosts, this._lastRunSeen); // B-a31a: a run pushed while this list was on its way stays shown
      d.mountTokens = mt?.tokens || [];
      d.mountTokensUnread = !!(mt && mt.unread);   // B-f276 family unit 1: mount-tokens.json held — why no link is listed
      d.mountTokensTorn = (mt && typeof mt.torn === 'string' && mt.torn) || null;   // …and a lift from torn bytes: where the old bytes are
      this._machineMountsData = mm?.mounts || []; // push AND pull mounts, keyed by hostId (B-f3e8)
      this._mountsData = d;
      // B-54b7 (the B-f276 remainder's cure, 主开发 23:20Z): a list that arrives with the HOLD's mark (`unread`: hosts.json /
      // machine-mounts.json cannot be read) is no roster — never cached as one (the Recent/History machine picks read this cache:
      // an empty held list would wipe them); the panel says WHY it is empty, and no mount reads as «on a removed machine»
      const hostsHeld = !!(hd && hd.unread), mountsHeld = !!(mm && mm.unread);
      if (!hostsHeld) { this._hostsData = hd; this._moveFoldKeys?.(hd && hd.hosts); }   // the rename's U1: this page's old fold keys, turned by the list (in memory)
      this._hostsHeld = hostsHeld;   // the pair dialog says the hold before its button (and the route refuses it by name)
      // B-a31a: a refresh keeps the place the person scrolled to — both scrollers, as Sidebar._render keeps them (2.228.3)
      const scrollers = [this.listEl, this.listEl.closest && this.listEl.closest('.sidebar-section')].filter(Boolean), keepScroll = scrollers.map((el) => el.scrollTop);
      // verifier #2: a key answer leaves with its machine (removed here, or replaced by «Add it again with a key…»)
      if (this._keyAnswers) for (const id of [...this._keyAnswers.keys()]) if (!hd.hosts.some((h) => h.id === id)) this._keyAnswers.delete(id);
      this.listEl.innerHTML = '';
      const root = document.createElement('div');
      root.className = 'mounts-panel';

      // ── Machines section (B-f3e8 one machine model: local + ssh + dial) ──
      const hHead = document.createElement('div');
      hHead.className = 'mounts-sec-head';
      hHead.innerHTML = `${escHtml(tr('Machines'))}<span class="mounts-sec-sub">${escHtml(tr('Run agent sessions on this or other computers'))}</span>`;
      root.appendChild(hHead);
      {
        const hlist = document.createElement('div');
        hlist.className = 'mounts-list';
        if (hd && typeof hd.torn === 'string' && hd.torn) hlist.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline mounts-torn-hint', textContent: tr('VibeSpace could not use its list of machines (the file was damaged), so it started empty. The old bytes are kept beside it as {name}. The mounts below are kept and their records are not removed. A device that pairs again gets its mounts back; an ssh machine added again counts as a new machine, so its old mounts stay below until you unmount them.', { name: hd.torn }) }));   // the MOVE: hosts.json's torn lift
        if (mm && typeof mm.torn === 'string' && mm.torn) hlist.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline mounts-torn-hint', textContent: tr('VibeSpace could not use its list of machine mounts (the file was damaged), so it started empty. The old bytes are kept beside it as {name}. The machines’ folder links stay valid: a paired machine’s end when you remove it; any other ends by its Revoke under Bridge tokens.', { name: mm.torn }) }));   // B-f276 family unit 2 (r3081)
        if (hostsHeld || mountsHeld) hlist.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline mounts-held-hint',
          textContent: hostsHeld ? tr('VibeSpace cannot read its paired machines right now, so none are listed. Nothing is lost: they come back here when they read (it tries again every few minutes); changes to machines wait until then.')
            : tr('VibeSpace cannot read the machines’ mounts right now, so none are listed. Nothing is lost: they come back here when they read (it tries again every few minutes); changes to mounts wait until then.') }));
        // ONE machine model (B-f3e8): every machine — ssh host or dial-out
        // device — is a host record rendered by the SAME builder; its mounts
        // (both directions) are children keyed by hostId.
        const self = { self: true, name: (hd.self && hd.self.name) || tr('This machine') };   // (the computer VibeSpace runs on is one of them, by its own name, where the names put it: a small house tells it)
        for (const h of [...hd.hosts, self].sort((a, b) => byName(a.name || a.id, b.name || b.id))) {
          if (h.self) { hlist.appendChild(this._buildLocalMachineRow(h.name)); continue; }
          hlist.appendChild(this._buildHostRow(h));
          for (const m of this._machineMountsData.filter((m) => m.hostId === h.id)) {
            hlist.appendChild(this._buildMachineMountRow(h, m));
          }
        }
        root.appendChild(hlist);
        // B-7f0b (r1220 (2)): «Pin all N» — every ssh machine not pinned, at once, when there are several (each pins the key this hub
        // already trusts for it; one with none keeps its Host key… dialog)
        const unpinned = hostsHeld ? [] : hd.hosts.filter((x) => x.transport !== 'dial' && !(x.hostKeys && x.hostKeys.length) && !x.hostKeysUnusable && !(this._hostStatus?.[x.id] && /^host-key-/.test(this._hostStatus[x.id].code || '')));
        if (unpinned.length >= 2) {
          const all = document.createElement('button');
          all.className = 'mounts-action mounts-pin-all';
          all.innerHTML = `<span class="mounts-action-icon">${MI.key}</span><span>${escHtml(tr('Pin all {n}', { n: unpinned.length }))}</span>`;
          all.title = tr('Pin the key this hub already trusts for every machine that is not pinned');
          all.onclick = async () => {
            all.disabled = true;
            // r1602: the toast says WHICH machines did not pin and why, each in its own words (never one count under one cause)
            // r3966: a machine pinned while its jump host was left (hopLeft) says so here too, in the one press's own words
            let pinnedN = 0; const missed = [], hopLeft = [];
            for (const x of unpinned) { const o = await this._pinKnown(x); if (o.kind === 'pinned') { pinnedN++; if (o.words) hopLeft.push(o.words); } else missed.push(o.words); }
            const head = missed.length ? tr('{n} pinned; not pinned — {list}', { n: pinnedN, list: missed.join(' · ') }) : tr('{n} pinned.', { n: pinnedN });
            showToast(hopLeft.length ? head + ' ' + hopLeft.join(' ') : head, missed.length || hopLeft.length ? { type: 'warn' } : {});
            this._renderMounts();
          };
          root.appendChild(all);
        }
        this._mountsHostList = hlist; // B-a31a cure (a): the dots' timer re-probes THIS list's stale rows
        // (the render's own probe runs at its END, through the on-screen gate, once the list is on the page — _mountsDotsNow)
      }
      // Orphan mounts: mounts whose machine was removed (or none listed).
      // Without this they'd be invisible AND unmanageable (review finding).
      const liveHostIds = new Set(hd.hosts.map((h) => h.id));
      const orphans = hostsHeld ? [] : this._machineMountsData.filter((m) => !liveHostIds.has(m.hostId) && !m.hostInCopy && !m.hostUnknown); // held: no machine is known, none is «removed»
      // the MOVE (part one): a mount whose machine a kept copy of the damaged list may name is never offered as «removed» — kept, said; the
      // person's own unmount stays theirs (r3428: a hold for a pass never stops a person's own press)
      const inCopy = hostsHeld ? [] : this._machineMountsData.filter((m) => !liveHostIds.has(m.hostId) && m.hostInCopy);
      if (inCopy.length) {
        const clist = document.createElement('div');
        clist.className = 'mounts-list';
        clist.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline', textContent: tr('Mounts on machines the damaged list may still name — kept; unmount one only if you no longer want it') }));
        for (const m of inCopy) clist.appendChild(this._buildMachineMountRow({ id: m.hostId, name: tr('(not listed now — the damaged list may name it)'), notListed: true }, m));
        root.appendChild(clist);
      }
      // part one's words follow (r3792): UNKNOWN — the kept copies not read yet, a copy that cannot be read, more copies than the look
      // reads — said neutrally (neither «removed» nor «may still name»); the hub tells the page once they are read
      const unknownHost = hostsHeld ? [] : this._machineMountsData.filter((m) => !liveHostIds.has(m.hostId) && !m.hostInCopy && m.hostUnknown);
      if (unknownHost.length) {
        const ulist = document.createElement('div');
        ulist.className = 'mounts-list';
        ulist.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline', textContent: tr('Mounts on machines not in the list now — kept') }));
        for (const m of unknownHost) ulist.appendChild(this._buildMachineMountRow({ id: m.hostId, name: tr('(not listed now)'), notListed: true }, m));
        root.appendChild(ulist);
      }
      if (orphans.length) {
        const olist = document.createElement('div');
        olist.className = 'mounts-list';
        olist.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline', textContent: tr('Mounts on removed machines — unmount to clean up') }));
        for (const m of orphans) olist.appendChild(this._buildMachineMountRow({ id: m.hostId, name: tr('(removed machine)'), notListed: true }, m));
        root.appendChild(olist);
      }
      const addHost = document.createElement('button');
      addHost.className = 'mounts-action';
      addHost.innerHTML = `<span class="mounts-action-icon">${MI.server}</span><span>${escHtml(tr('Add machine'))}</span>`;
      addHost.onclick = () => this._showAddHostDialog(hd);
      root.appendChild(addHost);
      // Dial-out DEVICE pairing (B-e5e7): the no-ssh path — laptops/Macs
      // behind NAT dial OUT to this instance (docs/device-agent.md).
      const pairDev = document.createElement('button');
      pairDev.className = 'mounts-action';
      pairDev.innerHTML = `<span class="mounts-action-icon">${MI.plus}</span><span>${escHtml(tr('Pair a device (no ssh — it dials out)'))}</span>`;
      pairDev.onclick = () => this._showDevicePairDialog();
      root.appendChild(pairDev);

      const sHead = document.createElement('div');
      sHead.className = 'mounts-sec-head';
      sHead.innerHTML = `${escHtml(tr('Storage'))}<span class="mounts-sec-sub">${escHtml(tr('Connect cloud folders and shared datasets'))}</span>`;
      root.appendChild(sHead);

      // rclone powers every mount type — offer a one-click install when absent
      if (d.rcloneAvailable === false) {
        const warn = document.createElement('div');
        // lane ui-phone-and-fit pick 1 (the hosted fit run — a runner with no rclone drew this card at 200–360 px with its sentence
        // cut to «Connecting storage needs…» and «Install rclone» on two lines, in English on a zh page): the BUTTON BAR — the
        // words wrap, the button wraps WHOLE to the next line — and every word in the person's language
        warn.className = 'mounts-env-card mounts-rclone-warn btn-bar';
        warn.innerHTML = `<div class="mounts-env-head btn-bar-text"><b>${escHtml(tr('One-time setup needed'))}</b><span>${escHtml(tr('Connecting storage needs a small helper tool. Install it here — no terminal required.'))}</span></div>`;
        const ib = document.createElement('button');
        ib.className = 'mounts-btn mounts-btn-primary';
        ib.textContent = tr('Install rclone');
        ib.onclick = async () => {
          ib.disabled = true; ib.textContent = tr('Downloading…');
          try {
            const r = await api('/api/mounts/rclone/install', { method: 'POST' });
            showToast(tr('rclone {version} installed', { version: r.version }));
          } catch (e) { showToast(e.message || tr('Install failed'), { type: 'error' }); }
          this._renderMounts();
        };
        warn.appendChild(ib);
        root.appendChild(warn);
      }

      // ONE flat list of connections (no special "My storage" slot). Each row
      // is a connected place — S3, Drive, WebDAV, SFTP, a shared folder, etc.
      const list = document.createElement('div');
      list.className = 'mounts-list';
      if (typeof d.torn === 'string' && d.torn) list.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline mounts-torn-hint', textContent: tr('VibeSpace could not use its storage list (the file was damaged), so it started empty. The old bytes are kept beside it as {name}.', { name: d.torn }) }));   // round wom600meg (4)
      if (d.unread) list.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline mounts-held-hint', textContent: tr('VibeSpace cannot read its storage list right now, so none is listed. Nothing is lost: it comes back here when it reads (it tries again every few minutes); changes to storage wait until then.') }));   // B-f276 family unit 1: mounts.json held
      else if (!d.mounts.length) {
        list.innerHTML = `<div class="mounts-empty">${escHtml(tr('Nothing connected yet. Click “Connect storage” below to add a cloud folder (S3, Google Drive, Nextcloud, SFTP…), or “Import share link” to open a folder someone shared with you.'))}</div>`;
      }
      // Credentials render as parent rows with their mount points nested under
      // them; standalone mounts render flat as before.
      const byParent = new Map();
      for (const m of d.mounts) {
        if (!m.parentId) continue;
        if (!byParent.has(m.parentId)) byParent.set(m.parentId, []);
        byParent.get(m.parentId).push(m);
      }
      for (const m of d.mounts) {
        if (m.parentId && d.mounts.some(r => r.id === m.parentId)) continue; // rendered under parent
        list.appendChild(this._buildMountRow(m));
        for (const c of byParent.get(m.id) || []) list.appendChild(this._buildMountRow(c));
      }
      root.appendChild(list);

      // Shares I minted
      if (d.shares.length) {
        const sh = document.createElement('div');
        sh.className = 'mounts-shares';
        sh.innerHTML = `<div class="mounts-sec-head">${escHtml(tr('Shares I created'))}</div>`;
        for (const s of d.shares) {
          const row = document.createElement('div');
          row.className = 'mounts-share-row';
          const exp = s.expiresAt ? ' · ' + tr('expires {date}', { date: dateOf(s.expiresAt, { words: true }) }) : '';
          const sub = s.kind === 'cephmount'
            ? `${escHtml(s.path || '')} · ${s.mode === 'ro' ? tr('Read-only') : tr('Read-write')} · ${escHtml(tr('direct CephFS'))}`
            : `${escHtml(s.prefix || s.bucket || '')} · ${s.mode === 'ro' ? tr('Read-only') : tr('Read-write')} · ${s.method === 'sts' ? tr('expires in 7 days') : tr('no expiry')}${exp}`;
          row.innerHTML = `<span class="mounts-share-text"><b>${escHtml(s.name)}</b><span>${sub}</span></span>`;
          const rm = document.createElement('button');
          rm.className = 'mounts-btn mounts-btn-danger';
          rm.textContent = tr('Revoke');
          rm.onclick = async () => {
            const ok = await showConfirmDialog({ title: tr('Revoke share?'), message: tr('Everyone who imported "{name}" loses access immediately.', { name: s.name }), confirmText: tr('Revoke'), danger: true });
            if (!ok) return;
            try { await api(`/api/mounts/shares/${s.id}`, { method: 'DELETE' }); showToast('Share revoked'); }
            catch (e) { showToast(e.message || 'Failed', { type: 'error' }); }
            this._renderMounts();
          };
          row.appendChild(rm);
          sh.appendChild(row);
        }
        root.appendChild(sh);
      }

      // Footer actions — stacked, icon + label, equal width
      const foot = document.createElement('div');
      foot.className = 'mounts-foot';
      const action = (svg, label, fn, opts = {}) => {
        const b = document.createElement('button');
        b.className = 'mounts-action';
        b.innerHTML = `<span class="mounts-action-icon">${svg}</span><span>${escHtml(label)}</span>`;
        b.disabled = !!opts.disabled;
        if (opts.title) b.title = opts.title;
        b.onclick = fn;
        return b;
      };
      foot.append(
        action(MI.plus, tr('Connect storage'), () => this._showAddMountDialog()),
        action(MI.importL, tr('Import share link'), () => this._showImportShareDialog()),
        action(MI.importL, tr('Import rclone config'), () => this._showRcloneConfDialog()),
        action(MI.server, tr('Share a local folder'), () => this._showBridgeShareDialog(), {
          title: 'Create a link that lets another VibeSpace open a folder from this computer.',
        }),
      );
      root.appendChild(foot);
      // Bridge tokens I minted (revocable)
      if ((d.mountTokens || []).length || d.mountTokensUnread || d.mountTokensTorn) {
        const bt = document.createElement('div');
        bt.className = 'mounts-shares';
        bt.innerHTML = `<div class="mounts-sec-head">${escHtml(tr('Bridge tokens'))}</div>`;
        if (d.mountTokensTorn) bt.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline mounts-torn-hint', textContent: tr('VibeSpace could not use its folder links (the file was damaged), so they started empty: each machine’s push mount must be pushed again. The old bytes are kept beside it as {name}.', { name: d.mountTokensTorn }) }));   // round wom600meg (4)
        if (d.mountTokensUnread) bt.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline mounts-held-hint', textContent: tr('VibeSpace cannot read its folder links right now, so none is listed and links into this computer are refused. Nothing is lost: they come back here when they read (it tries again every few minutes); new links wait until then.') }));   // B-f276 family unit 1: mount-tokens.json held
        for (const t of d.mountTokens) {
          const row = document.createElement('div');
          row.className = 'mounts-share-row';
          // classify by the STRUCTURED kind/owner (2.162.2), not a name hack
          const isReverse = t.kind === 'reverse-mount';
          const hostRec = isReverse && t.owner && (hd.hosts || []).find((x) => x.id === t.owner);
          const title = hostRec ? tr('Reverse-mount token — "{name}" accesses {root}', { name: hostRec.name, root: t.root })
            : isReverse ? tr('Reverse-mount token (machine removed) — {root}', { root: t.root })
            : t.name;
          const subNote = isReverse
            ? tr('{mode} · revoking breaks that machine’s mount', { mode: t.mode === 'ro' ? tr('Read-only') : tr('Read-write') })
            : `${t.root} · ${t.mode === 'ro' ? tr('Read-only') : tr('Read-write')}`;
          row.innerHTML = `<span class="mounts-share-text"><b>${escHtml(title)}</b><span>${escHtml(subNote)}</span></span>`;
          const rm = document.createElement('button');
          rm.className = 'mounts-btn mounts-btn-danger';
          rm.textContent = tr('Revoke');
          rm.onclick = async () => {
            const ok = await showConfirmDialog({ title: tr('Revoke bridge token?'), message: tr('Anyone mounting "{name}" loses access immediately.', { name: t.name }), confirmText: tr('Revoke'), danger: true })
            if (!ok) return;
            try { await api(`/api/mount-tokens/${t.id}`, { method: 'DELETE' }); showToast('Token revoked'); }
            catch (e) { showToast(e.message || 'Failed', { type: 'error' }); }
            this._renderMounts();
          };
          row.appendChild(rm);
          bt.appendChild(row);
        }
        root.appendChild(bt);
      }
      const note = document.createElement('div');
      note.className = 'mounts-note';
      // B-323e (its read): the server's «don't know» (null — its starter gave no answer) says neither «stay valid» nor «expire»
      note.textContent = d.mcAvailable === true
        ? tr('Connected folders live under {base}. Shared links stay valid until you revoke them.', { base: d.mountBase })
        : d.mcAvailable === false
          ? tr('Connected folders live under {base}. Shared links currently expire after 7 days; to create links that never expire, an admin can install the “mc” tool on the server.', { base: d.mountBase })
          : tr('Connected folders live under {base}.', { base: d.mountBase });
      root.appendChild(note);
      this.listEl.appendChild(root);
      scrollers.forEach((el, i) => { if (keepScroll[i]) el.scrollTop = keepScroll[i]; });
      this._mountsDotsNow(); // B-a31a cure (a) + cure 2: on screen only
    },

    _buildMountRow(m) {
      const isCred = m.kind === 'credential';
      const row = document.createElement('div');
      row.className = 'mounts-row' + (isCred ? ' mounts-row-cred' : '') + (m.parentId ? ' mounts-row-child' : '');
      row.dataset.mountName = m.name || '';   // B-ce65: a refusal's «Show in Remote» brings THIS row into view
      // B-a391 (主开发 r9789 (1) / r10627): a HELD remount (the daemon the hub killed has not ended yet; the row not connected) is a
      // WAIT, not a failure, and so is a start that waits for the drive with the hub's data (r18910)
      const waits = ['liveness_remountHeld', 'start_data_away'].includes(String(m.errorCode || ''));
      const dot = m.mounted ? 'ok' : (m.error && !waits ? 'err' : 'off');
      const expired = m.expiresAt && Date.now() > m.expiresAt;
      const top = document.createElement('div');
      top.className = 'mounts-row-top';
      // Credential-only records (bucket-scoped token, root not mountable):
      // ICON-ONLY marker in place of the status dot (user directive — no text
      // label, no Connect action; its submounts carry the mount state).
      top.innerHTML = `
        ${isCred
          ? `<span class="mounts-cred-key" title="${escHtml(tr('Credential only — this token can’t open the storage root; add submounts (specific buckets/paths) under it.'))}">${MI.key}</span>`
          : `<span class="mounts-dot mounts-dot-${dot}" title="${m.disconnecting ? escHtml(tr('Disconnecting…')) : m.mounted ? escHtml(tr('Mounted')) : escHtml(m.connecting ? tr('Connecting…') : (m.error ? mountErrorText(m) : tr('Not mounted')))}"></span>`}
        ${m.parentId ? '<span class="mounts-child-arrow">↳</span>' : ''}
        <b class="mounts-name" title="${escHtml(m.name)}">${escHtml(m.name)}</b>
        ${m.mode === 'ro' ? '<span class="mounts-badge">RO</span>' : ''}
        ${expired ? '<span class="mounts-badge mounts-badge-red">EXPIRED</span>' : ''}`;
      // A connect legitimately takes 10-25s (server-side _connecting window).
      // Without this chip the row said "Not mounted" the whole time on every
      // client, and the initiating client's row-dimming was wiped by any
      // mounts-updated broadcast that re-rendered the panel mid-connect.
      if (m.connecting && !m.mounted) top.appendChild(hostStateChip('pending', { text: tr('Connecting…'), title: tr('Opening the connection — this can take a few seconds') }));
      if (m.disconnecting) top.appendChild(hostStateChip('pending', { text: tr('Disconnecting…'), title: tr('Closing the connection — this can take a while when the storage does not answer') }));   // B-323e (主开发 r1501 (8)): on the mark alone — an rclone row is unmounted at once while its daemon's wait runs
      const actions = document.createElement('span');
      actions.className = 'mounts-row-actions';
      const ibtn = (svg, title, fn, cls = '') => {
        const b = document.createElement('button');
        b.className = 'mounts-icon-btn ' + cls;
        b.innerHTML = svg;
        b.title = title;
        b.onclick = async (e) => {
          e.stopPropagation(); b.disabled = true;
          try { await fn(); } catch (err) { showToast(err.message || 'Failed', { type: 'error' }); }
          this._renderMounts();
        };
        return b;
      };
      // Credential-only records get NO Connect — their root is known
      // unmountable; submounts carry the mount state.
      if (m.mounted) {
        actions.append(
          ibtn(MI.folder, 'Browse in file explorer', () => { this.app.openFileExplorer(m.path, { attended: true }); }),   // B-23e5 (a): pressed
          ibtn(MI.eject, m.disconnecting ? tr('Disconnecting…') : this._providerRow(m.type).unmountLabel ? tr(this._providerRow(m.type).unmountLabel) : tr('Disconnect'), async () => {   // its follow (r1890 (5)): its own word translated too
            // B-323e (主开发 r1501 (8)): a Disconnect in flight is SAID (the hub's own mark: every client's row, through every redraw), and
            // one that did not end the mount SAYS SO — the route answers success:false with a 200, which the page used to show as nothing
            if (m.disconnecting) { showToast(tr('Already disconnecting…')); return; }
            const r = await api(`/api/mounts/${m.id}/unmount`, { method: 'POST' });
            if (r && r.success === false) throw new Error(tr('{name} did not disconnect — it is still mounted; try again in a moment', { name: m.name || m.id }));
          }),
        );
      } else if (!isCred && !m.starting) { // STARTING: no Connect — the row's line says what it waits for
        // Power icon (⏻) in the same icon-button family — the old glyph read
        // as a "download" button and a text chip among icons read worse
        // (user feedback, twice). The ROW itself is also click-to-connect.
        actions.append(ibtn(MI.plug, m.connecting ? tr('Connecting…') : m.disconnecting ? tr('Connects once the disconnect has finished') : tr('Connect'), async () => {
          // a connect is already in flight — a second POST is refused server-
          // side (success:false) and would report a bogus connect FAILURE
          if (m.connecting) { showToast(tr('Already connecting…')); return; }
          if (m.disconnecting) showToast(tr('Connects once the disconnect has finished'));   // its follow (r1890 (4)): the press is held by the hub until the disconnect ends — said, never a silent wait
          const r = await mmApi(`/api/mounts/${m.id}/mount`, { method: 'POST' });
          if (!r.success) throw new Error(tr('Couldn’t connect — hover the status dot for details'));
          if (r.held) showToast(mountErrorText((r.mounts || []).find((x) => x.id === m.id) || m));   // B-a391 (r10633): held — the hub's own wait words, at once
        }, 'mounts-icon-accent'));
      }
      // Share a folder FROM this connection — S3 (STS/service-account link) or
      // CephFS My storage (direct kernel-mount link, minted path-scoped key).
      if (m.canShare || m.canCephShare) {
        const shareBtn = document.createElement('button');
        shareBtn.className = 'mounts-icon-btn';
        shareBtn.innerHTML = MI.link;
        shareBtn.title = tr('Share a folder from this storage (creates a link)');
        shareBtn.onclick = (e) => { e.stopPropagation(); if (m.canCephShare) this._showCephShareDialog(m); else this._showMintShareDialog(m); };
        actions.append(shareBtn);
      }
      // EVERY top-level storage can act as a credential (user directive):
      // ＋ adds a submount (remote:path) under it, for types with a path notion.
      if (!m.parentId && this._providerRow(m.type).offersChild) {   // the row offers the ＋ (client.offersChild)
        actions.append(ibtn(MI.plus, tr('Add a submount (a specific bucket/path of this storage)'), () => { this._showAddChildDialog(m); }, isCred ? 'mounts-icon-accent' : ''));
      }
      actions.append(ibtn(MI.pencil, 'Edit connection (path, credentials, name)', () => { this._showEditMountDialog(m); }));
      // Duplicate + Remove used to live here as row icons — duplicate is
      // superseded by submounts, and Remove moved into the Edit dialog
      // (user directive: fewer per-row icons).
      top.appendChild(actions);
      // Detail line: [TYPE] → /mount/path — the type tag rides HERE instead
      // of the name row (user directive: keep the first line lean). Shown for
      // every type incl. s3; a credential-only row shows its remote source.
      const pathEl = document.createElement('div');
      pathEl.className = 'mounts-path';
      pathEl.title = isCred ? (m.source || '') : `${m.source || ''} → ${m.path}`;
      const tag = document.createElement('span');
      tag.className = 'mounts-typetag';
      const tagRow = this._providerRow(m.type);   // the row's chip: its tag, or (a remote-backed row) the source's remote name
      tag.textContent = tagRow.tagFromSource ? (m.source || tagRow.tagFromSource).split(':')[0] : (tagRow.tag || m.type);
      // The path keeps its rtl left-truncation trick in its OWN span — the
      // chip must stay outside the rtl context or bidi reorders it to the end.
      const pt = document.createElement('span');
      pt.className = 'mounts-path-text';
      pt.textContent = isCred ? (m.source || '') : m.path;
      pathEl.append(tag, pt);
      row.append(top, pathEl);
      // Gmail rows: this is a SYNC, not a filesystem — say so, with a live
      // progress bar while a pass is fetching (server broadcasts throttled
      // mounts-updated during the pass, so this re-renders as it moves).
      if (this._providerRow(m.type).sync && !m.parentId) {
        const sync = document.createElement('div');
        sync.className = 'mounts-syncline';
        const prog = m.gmailProgress;
        if (m.mounted && m.gmailState === 'waiting') {   // also in the middle of a pass: its count stands still
          sync.textContent = tr('Waiting: the drive that holds VibeSpace’s data does not answer. It goes on by itself once the drive answers.');
        } else if (m.mounted && prog && prog.total > 0) {
          const pct = Math.min(100, Math.round((prog.done / prog.total) * 100));
          sync.innerHTML = `<span class="mounts-sync-label">${escHtml(tr('Syncing {done}/{total}…', { done: prog.done, total: prog.total }))}</span>
            <span class="mounts-syncbar"><i style="width:${pct}%"></i></span>`;
        } else if (m.mounted && m.gmailState === 'syncing') {
          sync.innerHTML = `<span class="mounts-sync-label">${escHtml(tr('Checking for new mail…'))}</span>
            <span class="mounts-syncbar mounts-syncbar-ind"><i></i></span>`;
        } else if (m.mounted && m.gmailState === 'error') {
          // lane hub-sync-holds rank 16: a pass that failed (a folder that could not be read, the API) is SAID — never
          // «Synced — N emails» over a failure; the worker tries again at its 120 s backoff
          sync.textContent = tr('Sync stopped: {error} — it tries again in 2 minutes', { error: m.gmailError || '?' });
        } else if (m.mounted) {
          const when = m.lastSyncAt ? clockOf(m.lastSyncAt) : '';
          sync.textContent = tr('Synced — {n} emails', { n: m.gmailCount ?? 0 }) + (when ? ` · ${when}` : '') + (m.email ? ` · ${m.email}` : '');
        } else {
          sync.textContent = tr('Sync paused — emails stay in the folder; connect to resume');
        }
        row.appendChild(sync);
      }
      // Row body = the primary action users try anyway: a disconnected row
      // CONNECTS on click, a mounted row opens its folder. Buttons/expanders
      // inside keep their own handlers.
      if (!isCred && !m.starting) {
        row.classList.add('mounts-row-clickable');
        row.setAttribute('data-tip', m.mounted ? tr('Open in file explorer') : m.disconnecting ? tr('Connects once the disconnect has finished') : tr('Click to connect'));
        row.onclick = async (e) => {
          if (e.target.closest('button, a, input, details, .mounts-row-actions')) return;
          if (m.mounted) { this.app.openFileExplorer(m.path, { attended: true }); return; }   // B-23e5 (a): a mounted row pressed
          if (m.connecting) { showToast(tr('Already connecting…')); return; } // see the Connect button
          if (m.disconnecting) showToast(tr('Connects once the disconnect has finished'));   // its read (S2): the row's own Connect says the wait too
          row.style.opacity = '0.6';
          try {
            const r = await mmApi(`/api/mounts/${m.id}/mount`, { method: 'POST' });
            if (!r.success) throw new Error(tr('Couldn’t connect — hover the status dot for details'));
            if (r.held) showToast(mountErrorText((r.mounts || []).find((x) => x.id === m.id) || m));   // B-a391 (r10633): held — the hub's own wait words, at once
          } catch (err2) { showToast(err2.message || 'Failed', { type: 'error' }); }
          this._renderMounts();
        };
      }
      // STARTING (2.369.213): rclone rebuilds its cache index before it mounts.
      // Keyed line, its elapsed time patched in place every second.
      if (m.starting && !m.mounted) {
        const sl = document.createElement('div');
        sl.className = 'mounts-syncline mounts-startline';
        sl.dataset.key = 'mount-start:' + m.id;
        const st = m.starting;
        const words = () => {
          const s = Math.max(0, Math.round((Date.now() - st.since) / 1000));
          return tr('Starting — rebuilding its cache index ({files} files), {elapsed} so far; it mounts by itself when the scan ends (waits up to {max} min)', {
            files: st.files == null ? '…' : String(st.files).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (st.capped ? '+' : ''),
            elapsed: s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`, max: st.maxMin });
        };
        sl.textContent = words();
        const tick = setInterval(() => { if (!sl.isConnected) { clearInterval(tick); return; } sl.textContent = words(); }, 1000);
        row.appendChild(sl);
      }
      if (m.stranded) {
        const sd = document.createElement('div');
        sd.className = 'mounts-syncline';
        sd.textContent = tr('Files written while it was not mounted were moved to {dest} — nothing was deleted', { dest: m.stranded });
        row.appendChild(sd);
      }
      for (const l of m.cacheLeft || []) {   // r15248 B (5): files that wait in the cache folder of an earlier connection — said, one line a folder and one for the folders past the third, until they hold none
        const ll = document.createElement('div');
        ll.className = 'mounts-syncline mounts-leftline';
        ll.textContent = l.more ? tr('More folders like these: {k}. Files in them that were not uploaded: {n}.', { k: l.more, n: l.files })
          : tr('Files that were not uploaded: {n}. They are in {dir}, and VibeSpace will not upload them by itself.', { n: l.files, dir: l.folder });
        row.appendChild(ll);
      }
      // 主开发 r15291 (2) (the owner's word, 2026-12-22): a storage on the Google client all rclone users share says so, quietly, and names the
      // way out; its words and page are its provider row's, gone as soon as the storage has another client
      const sc = m.sharedClient && this._providerRow(m.type).sharedClient;
      if (sc && sc[m.sharedClient]) {
        const gl = document.createElement('div');
        gl.className = 'mounts-syncline mounts-sharedclient';
        gl.textContent = tr(sc[m.sharedClient]);
        gl.title = sc.page;
        row.appendChild(gl);
      }
      // lane vfs-cache-local: the cache's ONE line — only while it sits on a network filesystem (the dir in its title)
      if (m.cache && m.cache.why) {
        const cl = document.createElement('div');
        cl.className = 'mounts-syncline mounts-cacheline';
        const cacheDoor = () => [settingsDoor(this.app, 'mounts.vfsCacheRoot', { label: tr('Choose a cache folder…'), kind: 'secondary' })];   // lane ui-needs-a-button
        cl.textContent = m.cache.why === 'dirty' ? tr('Cache kept on a network filesystem: {n} items still uploading — it moves to local disk at the next reconnect once they are done', { n: m.cache.items })
          : m.cache.why === 'unread' ? tr('Cache kept where it is: its state could not be read ({code}) — not moved until it reads clean', { code: m.cache.code || '?' })
          : m.cache.why === 'override-refused' ? tr('Cache folder setting refused: {dir} is not a writable folder ({code}) — every cache stays where it is until it is fixed or cleared', { dir: m.cache.override || '', code: m.cache.code || '?' })
          : m.cache.why === 'ephemeral-home' ? tr('Cache on a network filesystem: the home folder is not a persistent disk — the cache needs a persistent local folder')
          : m.cache.why === 'at-remount' ? tr('Cache on a network filesystem — it moves to local disk at the next reconnect if nothing is waiting to upload')
          : tr('Cache on a network filesystem with no local disk to move it to — the cache needs a local folder');
        cl.title = m.cache.dir;
        if (!['dirty', 'unread', 'override-refused', 'at-remount'].includes(m.cache.why)) { const w = cl.textContent; cl.textContent = ''; cl.appendChild(needLine({ words: w, tone: 'need', doors: cacheDoor() })); }
        row.appendChild(cl);
      }
      // 主开发 r10320 / r10322: THE PROGRAM's ONE LINE — only when the hub could not install its pinned mount program (which program runs
      // instead — its own older copy, or none — and why); nothing at all when all is well
      if (m.program && m.program.pin) {
        const pl = document.createElement('div');
        pl.className = 'mounts-syncline mounts-programline';
        // r10398 (4): the line gives the next step, not only the reason (an older copy: the next start tries again; none: the page's own
        // «Install rclone», or a restart)
        pl.textContent = m.program.runs
          ? tr('Its mount program is VibeSpace\'s own older copy {runs}: the pinned {pin} could not be installed — {why}', { runs: m.program.runs, pin: m.program.pin, why: m.program.why || '?' }) + ' ' + tr('VibeSpace tries to install it again at its next start.')
          : tr('No mount program: the pinned {pin} could not be installed — {why}', { pin: m.program.pin, why: m.program.why || '?' }) + ' ' + tr('Press «Install rclone» on this page, or restart VibeSpace to try again.');
        row.appendChild(pl);
      }
      if (m.keyFile && keyFileWords(m.keyFile.code, m.keyFile.file)) { // THE KEY-FILE LAW: the store's key is why, never the credential
        const kl = document.createElement('div');
        kl.className = 'mounts-errline mounts-keyline';
        kl.textContent = keyFileWords(m.keyFile.code, m.keyFile.file);
        row.appendChild(kl);
      }
      if (!m.errorParams?.said) this._saidOpen?.delete(m.id);   // r16266: an opened «Details» is this fault's own; the next fault draws its fold shut
      if (m.error) {
        const err = document.createElement('div');
        err.className = 'mounts-errline';
        // no aggressive truncation — our own messages are meaningful to the
        // END (user report: "…disconnected to protect the s" cut mid-word);
        // 300 caps only pathological rclone log tails, full text in title
        // B-edbe «limited»: a CONNECTED row whose words are the sweep's own verdict (slow, busy, limited by its provider…) did connect —
        // its words stand alone; «Couldn’t connect:» heads only a row that is not connected
        const swept = m.mounted && /^liveness_/.test(String(m.errorCode || ''));
        // a wait's line (a held remount's: the teardown's cause first, the wait beside it) as a wait: no «Couldn’t connect:» head
        const asWait = swept || waits;
        err.textContent = (asWait ? '' : tr('Couldn’t connect:') + ' ') + mountErrorText(m).slice(0, 300);   // B-af94: the hub's code, in the reader's language
        // 主开发 r7607: those words are no failure — drawn in the theme's WARNING text colour (under the row's green dot, or a held
        // remount's wait); the error red stays for a row that is not connected and not waiting
        if (asWait) err.classList.add('mounts-errline-warn');
        err.title = mountErrorText(m);
        // Dead Google OAuth token (invalid_grant: revoked/expired) — offer the
        // guided re-authorization right where the failure is visible.
        // "sign-in has expired…re-authorize" = the server's OAuth-death health
        // message (2.368.6: a dead OneDrive token EIO'd every read while the
        // mount looked healthy and NO string here matched it — the button is
        // the fix path, so it must appear for every auth-death phrasing).
        if (this._isDriveBacked(m) && /invalid_grant|token expired|couldn.t fetch token|unauthenticated|re-authorize/i.test(m.error)) {
          const fix = document.createElement('button');
          fix.className = 'mounts-btn mounts-btn-primary mounts-reauth-btn';
          fix.textContent = tr('Re-authorize {provider}…', { provider: this._oauthProviderNames(m).product });
          fix.onclick = (e) => { e.stopPropagation(); this._showDriveReauthDialog(m); };
          err.appendChild(fix);
        }
        row.appendChild(err);
        // 主开发 r16059: what the program itself said stays readable under the sentence that stands for it; a fold the person opened stays open over a redraw
        const said = m.errorParams && m.errorParams.said, open = this._saidOpen ||= new Set();
        if (said) { const fold = detailsFold(said); fold.open = open.has(m.id); fold.ontoggle = () => { if (fold.open) open.add(m.id); else open.delete(m.id); }; row.appendChild(fold); }
      }
      // B-1e09 (主开发 r14128 §2 / r14130 M6): A STORAGE USED DIRECTLY — ONE line on a row THE SERVER calls a direct storage (`direct`:
      // the provider's fact, never a type name here), built as the machine row's «who may use it» line; its count rides the same row
      // (`directGrants`, repainted by the list's own broadcast — nothing asked at a render); its press opens the EXISTING API access dialog
      if (m.direct === true) {
        const dl = document.createElement('button');
        dl.type = 'button';
        dl.className = 'mounts-exit-line mounts-exit-door mounts-direct-line';
        dl.dataset.cred = `mount:${m.id}`;
        dl.dataset.name = m.name || m.id;
        this._paintDirectLine(dl, Number(m.directGrants) || 0);
        dl.onclick = (e) => { e.stopPropagation(); import('./channel-api-dialog.js').then(({ showApiAccessDialog }) => showApiAccessDialog(this.app, dl.dataset.cred)).catch((err) => showToast(String((err && err.message) || err))); };   // never also a row's own press
        row.appendChild(dl);
      }
      return row;
    },
    /** B-1e09: the line's words — how many principals may use the storage directly (`n`: the row's own count of the API access grants) */
    _paintDirectLine(dl, n) {
      const words = n ? tr('Agents may use it directly: {n}', { n }) : tr('Agents: through the folder only');
      dl.classList.toggle('mounts-exit-door-open', n > 0);
      dl.title = tr('Who may use "{name}" directly…', { name: dl.dataset.name || '' });
      dl.setAttribute('aria-label', `${dl.title} ${words}`);
      dl.textContent = '';
      const tx = document.createElement('span'); tx.className = 'mounts-exit-door-text'; tx.textContent = words;
      const ch = document.createElement('span'); ch.className = 'mounts-exit-door-chev'; ch.setAttribute('aria-hidden', 'true'); ch.innerHTML = UI_ICONS.chevronRight;
      dl.append(tx, ch);
    },

    // lane dc-mount-client: the storage providers' CLIENT cells — src/mount-providers/<id>.js `client`, published once
    // by GET /api/mounts (`providers`) and cached with the panel's data. Every word, field, widget and rule below reads
    // a row; nothing here names a provider (test-architecture §78 family `mount`).
    _providerRows() { return this._mountsData?.providers || this._providersSeen || []; },   // (B-e40d: For you's door may come before the Storage tab ever drew)
    _providerRow(type) {
      const rows = this._providerRows();
      return rows.find((r) => r.id === (type || rows.find((x) => x.default)?.id)) || {};
    },
    _hasWidget(type, w) { return (this._providerRow(type).widgets || []).includes(w); },
    _signins() { return Object.assign({}, ...this._providerRows().map((r) => r.signins || {})); },
    // A row's declared field → the dialog's field: words through tr(), the OAuth-client select over the instance
    // presets, a host-list select, the host dir-complete, and `when` (the row's type picked + the cell's key tests).
    _fieldOf(f, presets = [], typeId = null) {
      const o = { ...f };
      for (const k of ['label', 'placeholder']) if (typeof o[k] === 'string') o[k] = tr(o[k]);
      const picks = !!this._hubPreset(presets);   // r15309 (5): the hub signs in with that preset where none is named — the built-in client is not reached, so it is no choice
      if (o.hint && typeof o.hint === 'object') o.hint = !presets.length ? o.hint.none : o.hint.shared && !picks ? [o.hint.presets, o.hint.shared] : o.hint.presets;
      if (Array.isArray(o.hint)) o.hint = o.hint.map((h) => tr(h));   // one line a fact
      if (typeof o.hint === 'string') o.hint = tr(o.hint);
      if (o.clients) o.options = [...presets.map((p) => [p.key, tr('Preset: {name}', { name: p.label })]), ['custom', tr('Custom (own client id/secret)')], ...(o.clients.builtin && !picks ? [['', tr(o.clients.builtin)]] : [])];   // r15291 (2): the shared client stands last
      else if (o.options) o.options = [...o.options.map(([v, l]) => [v, tr(l)]), ...(o.hosts ? (this._hostsData?.hosts || []).map((h) => [h.id, h.name]) : [])];
      if (o.value && typeof o.value === 'object') o.value = presets[0]?.key || o.value.preset;
      if (o.autocomplete?.hostDir) { const k = o.autocomplete.hostDir; o.autocomplete = (inputs) => (inputs[k]?.value ? `/api/hosts/${inputs[k].value}/dir-complete` : '/api/hosts/none/dir-complete'); }
      const w = o.when;
      if (typeId != null || w) o.when = (v) => (typeId == null || v.type === typeId) && (!w || Object.entries(w).every(([k, c]) => (c && typeof c === 'object' ? v[k] !== c.not : v[k] === c)));
      delete o.clients; delete o.hosts;
      return o;
    },
    // A row's declared widget on an open dialog: a guided OAuth connect over rclone authorize, or a named one below.
    _wireWidget(ctx, w) {
      if (w && w.oauth) {
        const o = w.oauth;
        return this._wireOAuthConnect(ctx, { tokenKey: o.tokenKey, backend: o.backendKey ? () => ctx.inputs[o.backendKey]?.value || o.backend : o.backend,
          label: tr(o.label), ...(o.clientIdKey ? { clientIdKey: o.clientIdKey, clientSecretKey: o.clientSecretKey } : {}) });
      }
      const fn = { 'host-prefill': '_wireHostPrefill', 'drive-connect': '_wireDriveConnect', 'shared-drives': '_wireSharedDrivePicker', 'gmail-connect': '_wireGmailConnect', 'gmail-labels': '_wireGmailLabelsPicker' }[w];
      return fn ? this[fn](ctx) : undefined;
    },
    // picking a registered host prefills connection fields (key incl.)
    _wireHostPrefill(ctx) {
      ctx.inputs.fromHost?.addEventListener('change', () => {
        const h = (this._hostsData?.hosts || []).find(x => x.id === ctx.inputs.fromHost.value);
        const err = ctx.body && ctx.body.querySelector('.cfg-err');
        if (err) err.textContent = '';
        if (!h) return;
        // B-2ca0 commit 2 (its read): rclone's SFTP dials the address itself — a machine reached through another host is said, not filled in
        if (h.jump || (h.sshConfig && h.sshConfig.proxied)) {
          if (err) err.textContent = tr('“{name}” is reached through another host, and SFTP dials the machine directly. Mount its folders from the machine’s own row: read-only, over the device link.', { name: h.name });
          for (const k of ['sshHost', 'sshUser', 'sshPort', 'keyPath']) if (ctx.inputs[k]) ctx.inputs[k].value = '';   // its delta read: no earlier pick's address left behind
          return;
        }
        const c = h.sshConfig || {};   // B-2ca0 (its read 2): rclone's sftp reads no ssh config — an ssh-config entry gives what ssh resolves
        ctx.inputs.sshHost.value = c.host || h.host;
        ctx.inputs.sshUser.value = h.user || c.user || '';
        ctx.inputs.sshPort.value = String(h.port || c.port || 22);
        ctx.inputs.keyPath.value = h.keyPath || c.identityFile || '';   // B-2ca0 (ALSO CURED, its third read): a machine with no key leaves no earlier pick's key
        if (!ctx.inputs.name.value) ctx.inputs.name.value = h.name.toLowerCase().replace(/[^\w-]+/g, '-') + '-files';
      });
    },

    _isDriveBacked(m) { return MW.offersReauth(this._providerRow(m?.type).driveReauth, m); },   // r16266: the hub asks the same test before its sentence names the button

    // Product + sign-in-provider names for the re-auth surfaces — the flow is
    // shared across every OAuth-backed type, so the wording must follow the
    // record's actual provider (a OneDrive mount offered "Re-authorize Google
    // Drive…" was a real report). Brand names stay untranslated.
    _oauthProviderNames(m) {
      const n = this._providerRow(m?.type).names || {};   // the row's names; a multi-vendor row names them per backend
      if (n.byBackend) {
        const label = n.byBackend[m.backend] || (m.source || '').split(':')[0] || n.fromSource;
        return { product: label, signin: label };
      }
      return { product: n.product || m?.type, signin: n.signin || m?.type };
    },

    // B-e40d: FOR YOU's DOOR for a mount still on a replaced preset client (src/server/mount-for-you.js clientSwaps): its own
    // Re-authorize — a Drive-backed one's guided sign-in (minted under the preset's NEW client), a Gmail one's Edit dialog
    // (its sign-in lives there); a mount that is gone says so
    async openMountReauth(id) {
      let d = null;
      try { d = await api('/api/mounts'); } catch (e) { showToast(tr('Could not read the storage list: {error}', { error: (e && e.message) || String(e) })); return; }
      if (d && Array.isArray(d.providers)) this._providersSeen = d.providers;   // the rows' cells, though the Storage tab never drew
      const m = ((d && d.mounts) || []).find((x) => x && x.id === id) || null;
      if (!m) { showToast(tr('That storage is no longer here')); return; }
      // the sign-in under the client its preset names NOW: the shared client-switch Re-authorize (Drive: drive-token with the
      // client; Gmail: one PATCH with the token — its row's clientSwitch rule), else the plain Re-authorize, else its Edit dialog
      if (this._providerRow(m.type).clientSwitch && !m.parentId) {
        let presets = []; try { presets = (await api('/api/mounts/drive-defaults')).presets || []; } catch { }
        this._showClientSwitchReauthDialog(m, m, { type: m.type, start: { clientPreset: m.clientPreset || undefined }, client: { clientPreset: m.clientPreset || '' } }, presets);
        return;
      }
      if (this._isDriveBacked(m)) { this._showDriveReauthDialog(m); return; }
      await this._showEditMountDialog(m);
    },

    // Re-authorize an EXISTING Drive mount/credential whose token died. Same
    // guided flow as adding one (server runs `rclone authorize drive` with the
    // mount's own OAuth client), but the minted token writes back into the
    // record (+ its children) instead of a form field.
    _showDriveReauthDialog(m) {
      // the dialog's shape lives in the shared component (chunk 3 of the
      // integrations lane: the channel accounts' re-authorize is the SAME
      // dialog); the three storage calls are its parameters
      const prov = this._oauthProviderNames(m);
      return reauthDialog({ key: m.id,   // (its id: the module's own — one re-authorize per mount, keyed)
        title: tr('Re-authorize "{name}"', { name: m.name }),
        hint: tr('{provider} reported the saved sign-in as expired or revoked. Sign in again to mint a fresh token — nothing else about the mount changes.', { provider: prov.signin }),
        signinLabel: tr('Sign in with {provider}', { provider: prov.signin }),
        provider: prov.signin,
        start: () => api('/api/mounts/gdrive-auth/start', { method: 'POST', body: JSON.stringify({ mountId: m.id }) }),
        status: () => api('/api/mounts/gdrive-auth/status'),
        callback: (url) => api('/api/mounts/gdrive-auth/callback', { method: 'POST', body: JSON.stringify({ url }) }),
        finish: async (token, { close }) => {
          await api(`/api/mounts/${m.id}/drive-token`, { method: 'POST', body: JSON.stringify({ token }) });
          showToast(tr('{provider} re-authorized', { provider: prov.product }));
          close(); this._renderMounts();
        },
      });
    },

    /** The preset the hub signs in with where a record names none (MountManager._driveClient): the only one, or `default`; '' = none. */
    _hubPreset(presets = []) { return presets.length === 1 ? presets[0].key : (presets.find((p) => p.key === 'default')?.key || ''); },
    /** r15291 (2): the own client chosen with an empty field ⇒ the row's sentence (`submit.client.need`), else ''. Without it the hub signs in
     *  with a client the person did not choose, and says nothing. `c` = the row's submit.client, `v` = the dialog's values. */
    _ownClientNeed(c, v, presets = []) {
      if (!c || !c.need || v[c.choice] !== 'custom' || (v[c.id || 'clientId'] && v[c.secret || 'clientSecret'])) return '';
      return tr(this._hubPreset(presets) ? c.need.preset : c.need.shared);
    },

    // D2 (docs/design-integrations-per-account.zh.md §6 — the storage side
    // adopts the channel accounts' rule: switching the client IS a
    // re-authorization). The client a Drive / Gmail record RESOLVES to, the
    // way the server resolves it (MountManager._driveClient / gmail-sync
    // _client): a custom id wins (Gmail: id + secret), else the preset key,
    // else the resolver's own fallback (the only preset, else `default`, else
    // rclone's built-in). The SECRET is not the identity — a rotated secret of
    // the same client keeps its tokens and saves directly. Returns null when
    // the Save does not switch the client, else what the consent starts with
    // (`start`) and what lands with the token (`client`).
    _mountClientSwitch(cfg, cur, presets = []) {
      const sw = this._providerRow(cfg.type).clientSwitch;   // the row's D2 rule (client.clientSwitch)
      if (!sw || cfg.parentId || cfg.envLocked || cfg.origin === 'my-storage') return null;
      const type = cfg.type;
      const fallback = this._hubPreset(presets);
      const of = (r) => {
        const custom = sw.identity === 'id' ? (r.clientId || '') : (r.clientId && (r.clientSecret || (r.held || []).includes('clientSecret')) ? r.clientId : '');   // a held secret counts (never sent)
        return custom ? `custom:${custom}` : `preset:${r.clientPreset || fallback}`;
      };
      const next = { ...cfg, ...cur };
      if (of(cfg) === of(next)) return null;
      if (sw.customStart && next.clientId) {
        const client = { clientId: next.clientId, clientSecret: next.clientSecret || '' };
        return { type, start: client, client };
      }
      return { type, start: { clientPreset: next.clientPreset || undefined }, client: { clientPreset: next.clientPreset || '' } };
    },

    // The storage Re-authorize dialog under a SWITCHED client (D2): the same
    // shared dialog as _showDriveReauthDialog (hint, Sign in with {provider},
    // status, the cross-browser link row, paste-back), but the consent starts
    // with the NEW client and the minted token lands WITH it — Drive through
    // drive-token {token, client}, Gmail through one PATCH {clientPreset,
    // token}. Abandoned, the record keeps its current client and sign-in.
    _showClientSwitchReauthDialog(m, cfg, sw, presets = []) {
      const rule = this._providerRow(sw.type).clientSwitch || {};
      const prov = this._oauthProviderNames(cfg);
      const preset = presets.find((p) => p.key === sw.client.clientPreset);
      const clientName = sw.client.clientId || (preset ? tr('Preset: {name}', { name: preset.label }) : tr('(custom / built-in client)'));
      const base = rule.authBase;
      return reauthDialog({ key: `${m.id}:client-switch`,   // (the plain re-authorize's id; another subject — a sign-in under the NEW client: an open plain one goes through its door)
        title: tr('Re-authorize "{name}"', { name: m.name }),
        hint: tr('The OAuth client changed to {client}. A token only works with the client that minted it — sign in with {provider} again to finish the switch. Until then the connection keeps its current client and sign-in.', { client: clientName, provider: prov.signin }),
        signinLabel: tr('Sign in with {provider}', { provider: prov.signin }),
        provider: prov.signin,
        start: () => api(`${base}/start`, { method: 'POST', body: JSON.stringify(sw.start) }),
        // a row whose status names a failure otherwise (Gmail: `error`) maps it onto the storage block's `fail`
        status: rule.statusFail ? async () => { const st = await api(`${base}/status`); return { token: st.token, fail: st[rule.statusFail] }; } : () => api(`${base}/status`),
        callback: async (url) => {
          const r = await api(`${base}/callback`, { method: 'POST', body: JSON.stringify({ url }) });
          if (!r.token) throw new Error(r.error || tr('Failed'));
          return r;
        },
        ...(rule.pastePlaceholder ? { pastePlaceholder: rule.pastePlaceholder } : {}),
        finish: async (token, { close }) => {
          if (rule.finish === 'patch') await api(`/api/mounts/${m.id}`, { method: 'PATCH', body: JSON.stringify({ clientPreset: sw.client.clientPreset, token }) });
          else await api(`/api/mounts/${m.id}/drive-token`, { method: 'POST', body: JSON.stringify({ token, client: sw.client }) });
          showToast(tr('{provider} re-authorized', { provider: prov.product }));
          close(); this._renderMounts();
        },
      });
    },

    // Add a submount under any storage — the rclone remote:path model:
    // the parent connection is the part before the colon, this adds the path.
    _showAddChildDialog(cred) {
      const ch = this._providerRow(cred.type).child;   // the row's submount cells: its path field + extras
      if (!ch) { showToast(tr('This storage type doesn’t support submounts'), { type: 'error' }); return; }
      this._mountsDialog(tr('New submount under "{name}"', { name: cred.name }), [
        { key: 'name', label: tr('Name'), value: `${cred.name}-`, placeholder: 'datasets' },
        this._fieldOf(ch.path),
        ...(ch.extra || []).map((f) => this._fieldOf(f)),
        { key: 'customPath', label: tr('Mount point (blank = default)'), placeholder: '/absolute/path' },
        { key: 'mode', label: tr('Access'), type: 'select', options: [['rw', 'Read-write'], ['ro', 'Read-only']] },
      ], tr('Create & connect'), async (v, { close }) => {
        const r = await api(`/api/mounts/${cred.id}/children`, { method: 'POST', body: JSON.stringify(v) });
        try { await mmApi(`/api/mounts/${r.id}/mount`, { method: 'POST' }); }
        catch (e) { showToast(e.message || tr('Created, but connecting failed — check the path'), { type: 'error' }); }
        close(); this._renderMounts();
      }, { id: 'mount-submount-dialog', key: cred.id });
      // Shared-drive picker over the PARENT's stored credentials (id-based)
      if (this._hasWidget(cred.type, 'shared-drives')) this._wireSharedDrivePicker(this._lastMountsDialog, cred.id);
    },

    // Auto-probe connectivity so the dots are meaningful without clicking:
    // test any host with no status or one older than 2 minutes, in parallel,
    // and swap JUST that row in place (no full re-render → no flicker).
    _autoTestHosts(hosts, hlist) {
      const now = Date.now();
      this._hostStatus = this._hostStatus || {};
      for (const h of hosts) {
        const st = this._hostStatus[h.id];
        if (st && now - (st.at || 0) < 120000) continue;
        if (this._hostTesting?.has(h.id)) continue;
        (this._hostTesting = this._hostTesting || new Set()).add(h.id);
        // B-a31a cure 2: the row is PATCHED IN PLACE, never rebuilt. A FIRST probe says «checking» on the row that is on the
        // page (the probe starts once the render's list is attached — a grey never-tested dot looked like a dead machine); a
        // re-probe keeps what the row shows until its answer DIFFERS — an equal answer touches no node (a focused button or an
        // open control in the row is never torn away); the answer patches the list on the page NOW (_patchHostFace)
        if (!st) this._patchHostFace(h, hlist);
        api(`/api/hosts/${h.id}/test`, { method: 'POST' })
          .then((r) => { this._hostStatus[h.id] = { ...r, at: Date.now() }; })
          .catch((e) => { this._hostStatus[h.id] = { error: hostKeyErrorWords(h, e), code: e.code || null, jump: (e.body && e.body.jump) || null, at: Date.now() }; })
          .finally(() => {
            this._hostTesting.delete(h.id);
            this._patchHostFace(h, hlist);
          });
      }
    },

    /** B-a31a cure 2: an ssh row's STATUS face — what its dot, the dot's words, the tools badge and the state chip show (the
     *  builder draws it, the probe patches it in place) */
    _hostFace(h) {
      const st = this._hostStatus?.[h.id];
      const testing = this._hostTesting?.has(h.id);
      return {
        dot: (st ? (st.ok ? 'ok' : 'err') : 'off'),
        dotTip: (testing ? tr('Checking the connection…') : (st ? (st.ok ? `${st.latencyMs}ms` : (st.error || 'unreachable')) : 'Not tested yet')),
        badge: (st?.ok && st.tools ? `<span class="mounts-badge${st.tools.claude && st.tools.dtach ? '' : ' mounts-badge-red'}" title="Ready to run sessions — dtach ${st.tools.dtach ? '✓' : '✗ (missing)'}, Node ${st.tools.node ? '✓' : '✗ (missing)'}, Claude ${st.tools.claude ? '✓' : '✗ (missing)'}. Click Set up to install what’s missing.">${st.tools.claude && st.tools.dtach ? 'READY' : 'NEEDS SETUP'}</span>` : ''),
        chip: testing ? { kind: 'pending', text: tr('testing…'), title: tr('Checking the connection…') } : (st && !st.ok ? { kind: 'error', text: st.code === 'host-key-changed' ? (st.jump ? tr('jump host key changed') : tr('host key changed')) : st.code === 'host-key-name' ? tr('pin cannot be used') : tr('unreachable'), title: st.error || '' } : null), // lane lg-remote-hardening units 2–3: a refused host key, an unusable pin, are named, never «unreachable»
        // a FAILED probe surfaced in the row itself (real report: the error lived only in the dot's hover tooltip)
        errline: st && !st.ok ? this._hostErrFacts(h, st) : null,   // + the need line's inputs (the meeting with ui-needs-a-button)
      };
    },
    /** lane ui-needs-a-button (machines-1), carried into the face at the restack for 2.369.412 (the meeting with B-a31a, ruling (a)):
     *  a failed probe's reason in the reader's language (hostErrorWords) — the need line's words, the system's own text (its title
     *  and its Details fold), and whether the key door is offered */
    _hostErrFacts(h, st) {
      const raw = String(st.error || 'unreachable');
      const target = `${h.user ? h.user + '@' : ''}${h.host || h.name || ''}`;
      const { refused, words } = hostErrorWords(raw, target);
      return { text: words, title: raw, refused, target };
    },
    /** lane ui-needs-a-button (machines-1): THE NEED LINE and its Details fold drawn from the face's failure line — the reason and its
     *  doors ON THE LINE: the public key to add (a READ: POST /api/hosts/:id/public-key/read, never a new key) and a retry; the system's own
     *  text in a fold. The builder's and the in-place patch's one door (patchHostFace's errOf) → { nodes: [line, fold], place } */
    _hostErrLine(h, e, row) {
      const raw = String(e.title || ''), target = e.target, refused = !!e.refused;
      const doors = [];
      let more = null;
      // reader follow-up #0 / #8: the door's answer lands on THIS row — the key copied, or shown in a field to select, or the cause by code
      // verifier #2: …and it is the PANEL's, per machine (`_keyAnswers`): every row a render builds for this machine gets it back, until
      // the person dismisses it, the machine is removed or a re-test passes
      const place = (n) => { for (const o of [...row.querySelectorAll('.mounts-key-shown')]) o.remove(); row.insertBefore(n, more); (this._keyAnswers ||= new Map()).set(h.id, n); };
      if (refused) doors.push({ label: tr('Copy the public key to add'), kind: 'primary', door: 'public-key', run: () => this._publicKeyDoor(h, target, place) });
      doors.push({ label: tr('Try again'), kind: refused ? 'secondary' : 'primary', door: 'retest', run: async () => {
        this._hostStatus = this._hostStatus || {};
        try { this._hostStatus[h.id] = await api(`/api/hosts/${h.id}/test`, { method: 'POST' }); } catch (x) { this._hostStatus[h.id] = { ok: false, error: String((x && x.message) || x) }; }
        this._renderMounts();
      } });
      const err = needLine({ words: e.text, doors, tone: 'fail', cls: 'mounts-errline' });
      err.title = raw;
      more = detailsFold(raw);
      return { nodes: [err, more], place };
    },
    /** B-a31a cure 2: the row's status face patched IN PLACE (mounts-live.js patchHostFace) → 'same' | 'patched' | 'none' */
    _patchHostFace(h, hlist) {
      // the list on the page NOW — a refresh during a probe replaced the one the probe captured (its row would keep «testing…»)
      const list = this._mountsHostList && this._mountsHostList.isConnected ? this._mountsHostList : hlist;
      if (!list || !list.isConnected) return 'none';
      const row = [...list.children].find((el) => el._hostId === h.id);
      if (!row) return 'none';
      const face = this._hostFace(h);
      const did = patchHostFace(row, row._face, face, {
        chipOf: (c) => hostStateChip(c.kind, { text: c.text, title: c.title }),
        badgeOf: (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
        errOf: (e) => this._hostErrLine(h, e, row).nodes,   // the need line + its fold, replaced whole when their words or title change (the meeting with ui-needs-a-button)
      });
      row._face = face;
      return did;
    },

    // This machine as machine #0 (B-f3e8 ⑤): the local device is the same
    // architecture as every other machine (its sessions run in the local
    // daemon since the CS graduation) — the list says so. Presentation-level;
    // sessions/files paths keep their local fast paths.
    _buildLocalMachineRow(name) {
      const row = document.createElement('div');
      row.className = 'mounts-row';
      const top = document.createElement('div');
      top.className = 'mounts-row-top';
      top.innerHTML = `
        <span class="mounts-dot mounts-dot-ok" title="${escHtml(tr('This VibeSpace instance'))}"></span>
        <b class="mounts-name">${escHtml(name)} <span class="mach-home" role="img" title="${escHtml(tr('The machine VibeSpace itself runs on — sessions and files here need no transport'))}" aria-label="${escHtml(tr('VibeSpace runs here'))}">${UI_ICONS.home}</span></b>`;
      row.dataset.hostId = 'local';
      const actions = document.createElement('span');
      actions.className = 'mounts-row-actions';
      const pb = document.createElement('button');
      pb.className = 'mounts-icon-btn';
      pb.innerHTML = MI.ports; pb.title = tr('Ports on this instance (open via the app, publish to the internet)');
      pb.onclick = (e) => { e.stopPropagation(); this._showPortsDialog({ id: '__local__', name, transport: 'local' }); };
      const nb = document.createElement('button');
      nb.className = 'mounts-icon-btn';
      nb.innerHTML = MI.termNew; nb.title = tr('New session on this machine');
      nb.onclick = (e) => { e.stopPropagation(); this.app.showNewSessionDialog?.({}); };
      const ab = document.createElement('button');
      ab.className = 'mounts-icon-btn';
      ab.innerHTML = MI.clock; ab.title = tr('Activity on {machine}', { machine: name });
      ab.onclick = (e) => { e.stopPropagation(); openDeviceActsDialog(this.app, { hostId: 'local', name }); };
      actions.append(pb, ab, nb);
      top.appendChild(actions);
      const sub = document.createElement('div');
      sub.className = 'mounts-path';
      sub.style.direction = 'ltr';
      sub.textContent = tr('local · runs this VibeSpace');
      row.append(top, sub);
      return row;
    },

    // THE MACHINE RENAME (主开发 r11346 U2): the house one-field dialog — its validate refuses inline what the page can see (empty, past
    // 60 characters, a control character, a name another machine of the list holds); the ONE door (PATCH /api/hosts/:id) answers after
    // the store's write is on disk. A refusal it gives after the dialog closed (a name taken meanwhile, a held list) is said by a toast
    // (the house dialog's validate is synchronous). A paired device keeps its pairing id — said in the field's label.
    async _renameHost(h) {
      const isDial = h.transport === 'dial';
      const others = (this._hostsData?.hosts || []).filter((x) => x && x.id !== h.id);   // (captured before the dialog opens — the approval census' rule)
      const takenWords = (n) => tr('A machine named “{name}” already exists — pick another name.', { name: n });
      const refusalWords = nameRefusalWords;   // its follow G2 / G7: THE one rule the store asks, in the person's words (shared with the Add dialog)
      const name = await showInputDialog({
        title: tr('Rename “{name}”', { name: h.name || h.id }),
        label: isDial && h.deviceId ? tr('Name (the device keeps its pairing id “{id}”)', { id: h.deviceId }) : tr('Name'),
        value: h.name || '', confirmText: tr('Rename'),
        validate: (v) => {
          const bad = MN.nameRefusal(v);
          if (bad) return refusalWords(bad);
          const holder = MN.takenBy(v, others);   // without case, folded — as the store compares
          return holder ? takenWords(holder.name) : '';
        },
        // its follow G3: a FORMER name another machine kept is the person's choice — SAID (only then), never refused
        note: (v) => { const was = MN.formerNoteOf(v, others); return was ? tr('“{name}” is a former name of “{machine}” — it becomes this machine’s name', { name: String(v).trim(), machine: was.name || was.id }) : ''; },
      });
      if (name == null) return;
      try {
        const r = await api(`/api/hosts/${encodeURIComponent(h.id)}`, { method: 'PATCH', body: JSON.stringify({ name }) });
        if (r && r.changed) showToast(tr('Renamed to “{name}”', { name: r.name }), { type: 'success' });
      } catch (e) { const bad = e && e.code && e.code !== 'host-name-taken' ? MN.nameRefusal(name) : null; showToast(e && e.code === 'host-name-taken' ? takenWords(String(name).trim()) : bad && bad.code === e.code ? refusalWords(bad) : (e && e.message) || String(e), { type: 'error' }); }
    },

    // ONE row builder for every machine (B-f3e8): transport ssh (default) or
    // dial. Status source differs (ssh = probe result, dial = live dialed-in
    // link), actions differ only where a capability genuinely differs (dial
    // has no Set-up — the pair command installs everything).
    _buildHostRow(h) {
      const isDial = h.transport === 'dial';
      const row = document.createElement('div');
      row.className = 'mounts-row';
      row._hostId = h.id; // in-place replacement key (_autoTestHosts)
      row.dataset.hostId = h.id; // lane ui-needs-a-button: «Open that machine» finds its row
      const st = this._hostStatus?.[h.id]; // {ok, latencyMs, tools} | {error} | undefined
      if (st && st.ok) this._keyAnswers?.delete(h.id);   // verifier #2: a re-test that passed ends the key answer
      // lane-pairing ③: a dial row's dot, badge, sub-line and tooltip all read THE one state (PURE dialRowState) —
      // never `online` alone (a refused dial read "offline" while the server had refused it by name)
      const rs = isDial ? dialRowState(h) : null;
      const dialWords = rs ? dialStateText(rs) : '';
      const face = isDial ? null : this._hostFace(h); // B-a31a cure 2: the status face the probe patches in place
      row._face = face;
      const dot = isDial ? (rs.state === 'connected' ? 'ok' : (rs.state === 'auth-fail' || rs.state === 'greeting-refused' || rs.state === 'key-refused' || rs.state === 'refused') ? 'err' : 'off') : face.dot;
      const dotTip = isDial
        ? [dialWords, dialHistoryText(rs)].filter(Boolean).join(' · ') + (rs.state === 'refused' && h.dial?.lastRefusal?.from ? ` · ${tr('from {addr}', { addr: h.dial.lastRefusal.from })}` : '')
        : face.dotTip;
      const nameTip = isDial ? tr('Dial-out device — it connects TO this instance over a websocket (no ssh)') : `${h.user ? h.user + '@' : ''}${h.host}${h.port == null ? '' : ':' + h.port}`;   // B-2ca0: a port left to the ssh config is not said
      const badge = isDial
        ? `<span class="mounts-badge${rs.state === 'connected' ? '' : ' mounts-badge-red'}" title="${escHtml(tr('Dial-out device — it connects TO this instance over a websocket (no ssh)'))}">${escHtml(rs.state === 'connected' ? tr('DEVICE') : rs.state === 'auth-fail' ? tr('KEY REFUSED') : rs.state === 'refused' ? tr('REFUSED') : rs.state === 'greeting-refused' ? tr('GREETING REFUSED') : rs.state === 'key-refused' ? (/-mismatch$/.test(rs.code || '') ? tr('KEY MISMATCH') : tr('KEY REFUSED')) : tr('OFFLINE'))}</span>`
        : face.badge;
      // lane win-input-elevated: a Windows device agent the owner raised to run as administrator wears an ADMIN badge; a Windows
      // device at normal rights offers the 「Run as administrator…」 door (below). Elevation is Windows-only and the owner's choice.
      const winDev = isDial && h.dial && h.dial.lastAccept && h.dial.lastAccept.platform === 'win32';
      const deviceElevated = h.deviceElevated === true;
      const elevBadge = winDev && deviceElevated ? `<span class="mounts-badge" title="${escHtml(tr('The device agent runs as administrator — agents can type into windows you opened as administrator (you choose which, in the allow list)'))}">${escHtml(tr('ADMIN'))}</span>` : '';
      const top = document.createElement('div');
      top.className = 'mounts-row-top mounts-host-top'; // naive-user N-row: wraps its 8 actions under the name (style.css)
      top.innerHTML = `
        <span class="mounts-dot mounts-dot-${dot}" title="${escHtml(dotTip)}"></span>
        <b class="mounts-name" title="${escHtml(nameTip)}">${escHtml(h.name)}</b>${isDial && h.deviceId && h.deviceId !== h.name ? ` <span class="mounts-typetag" title="${escHtml(tr('The device keeps the id it was paired with; its own words say this id'))}">${escHtml(tr('pairing id {id}', { id: h.deviceId }))}</span>` : ''}
        ${badge}${elevBadge}`;
      // The auto-probe can take up to 10s (fresh ssh) — during it the grey dot
      // was indistinguishable from "never tested / dead machine". Say checking.
      if (face && face.chip) top.appendChild(hostStateChip(face.chip.kind, { text: face.chip.text, title: face.chip.title }));
      const pinChip = (kind, o) => { const n = hostStateChip(kind, o); n.classList.add('host-pin-chip'); return n; }; // a key-pin chip: the probe's face patch (mounts-live patchHostFace) leaves it alone
      if (h.deviceKeyRefused && /^hub[-_]/.test(h.deviceKeyRefused.code || '')) top.appendChild(pinChip('error', { text: h.deviceKeyRefused.code === 'hub_identity_lost' ? tr('this hub lost its key') : tr('refused this hub\'s key'), title: tr('This machine pins the key of the hub it was paired with and this hub did not prove it — Host key… says what to do.') })); // lane lg-remote-hardening (D3 half b)
      else if (h.deviceKeyRefused) top.appendChild(pinChip('error', h.deviceKeyRefused.code === 'device-key-missing' && !h.deviceKey
        ? { text: tr('no device key proved'), title: tr('Its agent proved no device key, and this machine\'s record asks for one — Host key… says what to do.') }
        : { text: tr('device key changed'), title: pairingDoorOf(h) === 'pairing' ? tr('Its agent did not prove the device key VibeSpace pinned — this hub\'s link to its agent is refused until you pair it again or forget the key (Host key…).') : tr('Its agent did not prove the device key VibeSpace pinned — this hub\'s link to its agent is refused until you forget the key (Host key…).') })); // lane lg-remote-hardening (D3): the words by code and by the row's own door
      // B-7f0b (the coordinator's r1220 (2)): an ssh machine with NO host-key pin SAYS so on its row (it showed only inside the
      // dialog), and ONE PRESS pins the key this hub already trusts for it (its known_hosts line); none ⇒ the dialog's scan-and-confirm
      if (!isDial && !(h.hostKeys && h.hostKeys.length) && !h.hostKeysUnusable && !(st && /^host-key-/.test(st.code || ''))) {   // r1602: a REFUSED pin is not «not pinned»
        top.appendChild(pinChip('stale', { text: tr('not pinned'), title: h.jump ? tr('VibeSpace trusts the keys this machine and its jump host showed the first time they connected. One press pins both: a different key is refused from then on.') : tr('VibeSpace trusts the key this machine showed the first time it connected. One press pins it: a different key is refused from then on.') }));
        const pb = document.createElement('button');
        pb.className = 'mounts-pin-btn';
        pb.textContent = tr('Pin key');
        pb.title = tr('Pin the key this hub already trusts for {name}', { name: h.name });
        pb.onclick = async (ev) => { ev.stopPropagation(); pb.disabled = true; try { await this._pinKnown(h, { one: true }); } finally { pb.disabled = false; } };
        top.appendChild(pb);
      } else if (!isDial && h.jumpPin && !h.jumpPin.hostKeys && !h.jumpPin.hostKeysUnusable && !h.hostKeysUnusable && !(st && /^host-key-/.test(st.code || ''))) {   // r3688: the hop's pin from its own view (jumpPin)
        // r3431 (B-7f0b's remainder): a machine pinned behind a JUMP HOST whose key is not pinned SAYS so (nothing pins the hop by itself
        // at an update); the same one press pins the hop by the key this hub already trusts for it — never a greyed control
        top.appendChild(pinChip('stale', { text: tr('jump host not pinned'), title: tr('VibeSpace trusts the key {name}\'s jump host showed the first time it connected. One press pins it: a different key is refused from then on.', { name: h.name }) }));
        const pj = document.createElement('button');
        pj.className = 'mounts-pin-btn';
        pj.textContent = tr('Pin key');
        pj.title = tr('Pin the key this hub already trusts for {name}\'s jump host', { name: h.name });
        pj.onclick = async (ev) => { ev.stopPropagation(); pj.disabled = true; try { await this._pinKnown(h, { one: true }); } finally { pj.disabled = false; } };
        top.appendChild(pj);
      }
      const actions = document.createElement('span');
      actions.className = 'mounts-row-actions';
      const ibtn = (svg, title, fn, cls = '') => {
        const b = document.createElement('button');
        b.className = 'mounts-icon-btn ' + cls;
        b.innerHTML = svg; b.title = title;
        b.onclick = async (e) => {
          e.stopPropagation(); b.disabled = true;
          try { await fn(); } catch (err) { showToast(err.message || 'Failed', { type: 'error' }); }
          this._renderMounts();
        };
        return b;
      };
      actions.append(
        ibtn(MI.bolt, tr('Test connection'), async () => {   // Known K57 (2.369.413): the row's words in the reader's language (its zh / ja rows existed; the title skipped them)
          this._hostStatus = this._hostStatus || {};
          try {
            const r = await api(`/api/hosts/${h.id}/test`, { method: 'POST' });
            this._hostStatus[h.id] = r;
            if (r.dial) {
              const i = r.info || {};
              showToast(tr('{id} reachable — agent {v} on {plat}', { id: h.name, v: i.daemonVersion || '?', plat: [i.platform, i.arch].filter(Boolean).join('/') || '?' }));
            } else {
              const t = r.tools || {};
              const tools = ['dtach', 'node', 'claude', 'codex'].filter(k => t[k]);
              showToast(`${h.name} reachable · ${r.latencyMs}ms · ${tools.length ? tools.join(', ') : 'not set up yet — click Set up'}`);
            }
          } catch (e) { const said = hostKeyErrorWords(h, e); this._hostStatus[h.id] = { ok: false, error: said, code: e.code || null, jump: (e.body && e.body.jump) || null, at: Date.now() }; throw Object.assign(new Error(said), { code: e.code }); }
        }),
      );
      if (!isDial) actions.append(ibtn(MI.wrench, 'Set up (install the tools needed to run agents)', () => { this._showBootstrapDialog(h); }));
      // lane lg-remote-hardening (B-7f0b): the ssh host-key pin's door — accent while the machine refuses a changed key
      // lane lg-remote-hardening (D3): on a dial row the same door shows its DEVICE key (accent while it was refused)
      actions.append(ibtn(MI.key, tr('Host key of "{name}"…', { name: h.name }), () => { this._showHostKeyDialog(h); }, (st && st.code === 'host-key-changed') || h.deviceKeyRefused ? 'mounts-icon-accent' : ''));
      // B-6640: graduate an ssh machine to dial-out (installs the daemon as a
      // persistent service so it dials back over ws — banner-hang/ControlMaster/
      // per-op-child taxes gone; ssh stays as the rescue channel). h.graduated
      // + h.dialLive come from hosts.list().
      const linkRefused = h.graduated && h.dialLive && dialLinkRefused(h); // lane lg-remote-hardening (主开发 00:36Z small 4): a refused link is no «LIVE»
      if (pairingDoorOf(h) !== 'pairing') actions.append(ibtn(MI.bolt, h.graduated
        ? tr('Dial-out: {state} — click to manage (ssh stays as rescue)', { state: h.dialLive ? (linkRefused ? tr('dialed in, but its link is refused') : tr('LIVE')) : tr('installed, not dialed in') })
        : tr('Upgrade "{name}" to dial-out (faster + self-healing over a flaky link; ssh kept as rescue)', { name: h.name }),
        () => { this._showGraduateDialog(h); }, h.graduated ? (h.dialLive && !linkRefused ? 'mounts-icon-accent' : '') : ''));
      // lane-pairing ②: the pairing SHEET — opening it mints nothing; its head says whether the old command ever
      // worked, and only "Generate a new command" rotates the token (saying the old one stops working)
      if (pairingDoorOf(h) === 'pairing') actions.append(ibtn(MI.retry, tr('Pairing command — see the dial state, pick an address, generate a new command (keeps the row)'), async () => {
        this._showDevicePairDialog(h);
      }));
      // lane win-input-elevated: a Windows device at normal rights ⇒ the door to raise it (the owner runs the consent-prompted
      // re-registration). Shown iff we KNOW it is Windows and NOT elevated; never for a Mac/Linux device (elevation is Windows-only).
      if (winDev && !deviceElevated) actions.append(ibtn(MI.bolt, tr('Run as administrator…'), async () => {
        const { body, close, raised } = createModalShell({ id: 'device-elevate-dialog', key: h.id, title: tr('Run "{name}"’s device agent as administrator', { name: h.name }), bodyClass: 'mounts-dialog-body', escapeToClose: true, kind: 'form' });
        if (raised) return;   // raised: the same subject's form, as it was
        const p1 = document.createElement('p'); p1.className = 'agents-note';
        p1.textContent = tr('When the device agent runs as administrator, agents can type into windows you opened as administrator — and you choose which, in the allow list. VibeSpace never elevates on its own; Windows asks you to confirm.');
        // lane ui-needs-a-button (machines-29): the easiest way is a DOOR (the machine's pairing sheet, primary); the recipe is the second way
        const p2 = needLine({ words: tr('Easiest: run the pairing command again on the machine — it runs as administrator and asks you to confirm once.'), cls: 'agents-note', doors: [pairDoor(this.app, h, { kind: 'primary' }) && { ...pairDoor(this.app, h, { kind: 'primary' }), run: () => { close(); this._showDevicePairDialog(h); } }] });
        p2.appendChild(Object.assign(document.createElement('div'), { className: 'agents-note device-elevate-or', textContent: tr('Or, in an administrator PowerShell on the machine, run:') }));
        const pre = document.createElement('pre'); pre.className = 'device-elevate-recipe';
        pre.textContent = "$t = Get-ScheduledTask -TaskName 'VibeSpaceDevice-*' | Select-Object -First 1\n$p = New-ScheduledTaskPrincipal -UserId $t.Principal.UserId -LogonType $t.Principal.LogonType -RunLevel Highest\nSet-ScheduledTask -TaskName $t.TaskName -Principal $p\n# back to normal rights: re-run with -RunLevel Limited";
        const copy = document.createElement('button'); copy.className = 'btn-cancel'; copy.textContent = tr('Copy'); copy.onclick = () => { copyText(pre.textContent); showToast(tr('Copied — run it in an administrator PowerShell on the machine')); };
        const closeBtn = document.createElement('button'); closeBtn.className = 'btn-cancel'; closeBtn.textContent = tr('Close'); closeBtn.onclick = () => close();
        const acts = document.createElement('div'); acts.className = 'dialog-actions'; acts.append(closeBtn, copy);
        body.append(p1, p2, pre, acts);
      }, 'mounts-icon-accent'));
      actions.append(
        ibtn(MI.folderPush, tr('Mount a folder from this VibeSpace onto "{name}"', { name: h.name }), () => { this._showHostMountDialog(h); }),
        ibtn(MI.folderPull, tr('Mount a folder from "{name}" into this VibeSpace', { name: h.name }), () => { this._showMachinePullDialog(h); }),
        ibtn(MI.ports, tr('Forward a port from "{name}" (open its dev servers here)', { name: h.name }), () => { this._showPortsDialog(h); }),
        // B-cb72 (the owner's pick A, 2026-11-18): «Who can use it» is no longer an icon here — the row's own summary of who
        // may use the machine IS its door (below, after the sub line)
        // lane exit-see-whole (design 013 piece 1c): the machine's command list ONE click from its row (it was two deep, under the exit door)
        ibtn(MI.list, tr('Commands run on {machine}', { machine: h.name }) + '…', async () => { openExitRunsDialog(this.app, { hostId: h.id, name: h.name }); }),
        ibtn(MI.clock, tr('Activity on {machine}', { machine: h.name }), async () => { openDeviceActsDialog(this.app, { hostId: h.id, name: h.name }); }),   // (design q-042 D4: every act the hub took there, and who asked)
        ibtn(MI.termNew, isDial ? tr('New session on this device') : 'New session on this host', () => { this.app.showNewSessionDialog?.({ hostId: h.id, hostName: h.name }); }),
        ibtn(MI.pencil, isDial ? tr('Rename this device') : tr('Rename machine'), () => { this._renameHost(h); }),   // the machine rename (主开发 r11346 U2): the house dialog, one store act
        ibtn(MI.cross, isDial ? tr('Unpair (the device can no longer dial in)') : 'Remove host', async () => {
          // B-dfaf's cure round (r6092 (e)): the unpair removes this hub's drives on a Windows machine (net use /delete /y closes the files open there) — said before
          const winDrives = (this._machineMountsData || []).filter((x) => x.hostId === h.id && x.dir === 'push' && x.method === 'net-use' && /^[A-Z]:$/.test(String(x.mountpoint || ''))).map((x) => x.mountpoint);
          const waits = isDial && (this._machineMountsData || []).some((x) => x.hostId === h.id && x.dir === 'push' && x.mode === 'rw') ? waitsThereText(await mmApi(`/api/machine-mounts/${encodeURIComponent(h.id)}/not-uploaded`).catch(() => null), 'end', tr) : '';   // 主开发 r18809 B
          const ok = await showConfirmDialog(isDial
            ? { title: tr('Unpair "{id}"?', { id: h.name }), message: [tr('Its dial token is revoked; re-pairing mints a new one. Its mounted folders here are unmounted. An agent of this release then removes its own start and stops, with what it runs.'), awayTerminalsText(h, tr), winDrives.length ? tr('The drives this hub mapped on it ({drives}) are removed there only where that machine still names this hub’s exact address for them — any file open on them is closed; any other drive is left, and the toast after the Unpair says so.', { drives: winDrives.join(', ') }) : '', waits].filter(Boolean).join(' '), confirmText: tr('Unpair'), danger: true }
            : { title: `Remove "${h.name}"?`, message: 'Only the registry entry goes away — nothing on the remote machine is touched.', confirmText: 'Remove', danger: true });
          // verify-r6 U1: a refused / failed removal is SAID (the api() throw was unguarded — the click did nothing, silently)
          if (ok) {
            const words = isDial ? askingText(h, tr) : '', asking = words ? showToast(words, { pinned: true }) : null;   // r15243: the asking alone may take 15 s; it goes when the answer is here
            // B-dfaf's cure round (its fresh read's S3): each mount's machine side that was not plain is said (the answer's machineSides)
            try { const gone = await api(`/api/hosts/${h.id}`, { method: 'DELETE' }); if (isDial) { const fates = ((gone && gone.machineSides) || []).map((x) => driveFateText(x.side, x.drive, tr, x.left)).filter(Boolean); showToast(unpairedText(gone, h.name, fates, tr)); } }
            catch (e) { showToast(tr('Could not remove "{name}" — {why}', { name: h.name, why: e && e.code === 'hosts-unread' ? hostsHeldWords() : e && e.code === 'tokens_unread' ? thrownText(e) : (e && e.message) || tr('server unreachable') }), { type: 'error' }); }   // 主开发 01:20Z (5); B-f276 family unit 1: the folder links held, worded by code
            finally { asking?.remove(); }
          }
        }, 'mounts-icon-danger'),
      );
      top.appendChild(actions);
      const sub = document.createElement('div');
      sub.className = 'mounts-path';
      sub.style.direction = 'ltr';
      if (isDial) {
        // lane-exit-run-output E1: the device's STATED platform (the hub keeps it from its dial headers) — a Windows
        // machine runs an agent's command under cmd.exe, so the row says what it is
        const plat = platformLabel(h.dial && h.dial.lastAccept && h.dial.lastAccept.platform);
        // lane ui-needs-a-button (machines-6): an offline device says its state SHORT with its door on the line — the pairing
        // sheet of this machine (pair-dialog-polish's dialog, opened); the check-list sentence folds under it
        const shortOff = dialStateShort(rs);
        if (shortOff) {
          sub.append(needLine({ words: shortOff + (plat ? ` · ${plat}` : ''), tone: 'off', cls: 'mounts-dial-need', doors: [pairDoor(this.app, h, { kind: 'secondary' })] }));
          const fold = document.createElement('details'); fold.className = 'mounts-errline-details';
          const sm = document.createElement('summary'); sm.textContent = tr('What to check');
          const tx = document.createElement('div'); tx.textContent = dialWords;
          fold.append(sm, tx); sub.append(fold);
        } else sub.textContent = (rs.state === 'connected' ? `${tr('dial-out device')} · ${dialWords}` : dialWords) + (plat ? ` · ${plat}` : '');
        sub.title = dotTip || '';
        if (h.deviceId) { const hist = document.createElement('button'); hist.type = 'button'; hist.className = 'mounts-dial-hist'; hist.textContent = tr('Dial history…'); hist.onclick = (e) => { e.stopPropagation(); this._showDialHistory(h, dialWords); }; sub.append(' ', hist); }
        sub.classList.add('mounts-dial-state');
        sub.dataset.dialState = rs.state;
      } else {
        const keyLabel = h.keySource === 'imported' ? tr('using imported key')
          : h.keySource === 'app' ? tr('using VibeSpace key')
          : h.keySource === 'file' ? tr('using a key file on this server')   // B-2ca0 commit 2
          : h.keySource === 'default' ? tr('using system ssh keys')
          : (h.keyPath ? tr('using stored key') : ''); // pre-2.153.4 records: provenance unknown
        sub.textContent = `${h.user ? h.user + '@' : ''}${h.host}${h.port != null ? (h.port !== 22 ? ':' + h.port : '') : (h.sshConfig && h.sshConfig.port && h.sshConfig.port !== 22 ? ':' + h.sshConfig.port : '')}${keyLabel ? ' · ' + keyLabel : ''}${h.jump ? ' · ' + tr('through {host}', { host: h.jump }) : (h.sshConfig && h.sshConfig.proxied ? ' · ' + tr('through another host, by its ssh config') : '')}`;   // its read 3: a port the ssh config gives is said; commit 2: the jump host
      }
      row.append(top, sub);
      // (row B-6631) WHAT THE MACHINE ITSELF ALLOWS, AND WHO ALONE CHANGES THAT, AND ITS NODE: once they were lines of its card in Manage agents. In a fold of the row, for a finger and for the keys: a tooltip is for a pointer alone
      const own = [h.devicePolicy ? `${allowLineText(h.devicePolicy)} · ${allowRemedyText(h.name || h.id)}` : '', h.transport === 'dial' || (h.runtime && h.runtime.node) ? runtimeWords(h.runtime, { dial: h.transport === 'dial' }).text : ''].filter(Boolean);   // (a paired one whose agent never said it says that)
      if (own.length) { const f = document.createElement('details'), sm = document.createElement('summary'); f.className = 'mounts-errline-details mounts-own-facts'; f.dataset.ownFacts = h.id; f.onclick = (e) => e.stopPropagation(); sm.textContent = h.devicePolicy ? tr('What it allows, and its Node') : tr('Its Node'); f.append(sm, ...own.map((w) => { const x = document.createElement('div'); x.textContent = w; return x; })); row.append(f); }
      // lane-pairing ⑥: the exit lists' summary (every machine — a record with no `exit` reads nobody / nobody through
      // the ONE reader) + the last command run on the machine (who / when / exit code)
      {
        // B-cb72 (the owner's pick A): THE WORDS THAT SAY WHO MAY USE THE MACHINE ARE ITS DOOR — a full-width button (keyboard
        // reaches it as any button), the exit glyph at its head and a chevron at its end, a button's skin at rest, accent while
        // either grant is not nobody (the strip icon's rule, moved with it); the words unchanged, the title the icon's own
        const ex = document.createElement('button');
        ex.type = 'button';
        ex.className = 'mounts-exit-line mounts-exit-door' + (exitGranted(h.exit) ? ' mounts-exit-door-open' : '');
        ex.title = tr('Who can use "{name}" as an exit…', { name: h.name });
        // cure: the NAME a screen reader hears says what the door OPENS and joins the status words («Who can use NAME as an
        // exit: network — …, commands — …») — one label, its own dictionary key (zh / ja)
        ex.setAttribute('aria-label', tr('Who can use "{name}" as an exit: {summary}', { name: h.name, summary: exitSummaryText(h.exit) }));
        const exG = document.createElement('span'); exG.className = 'mounts-exit-door-glyph'; exG.setAttribute('aria-hidden', 'true'); exG.innerHTML = MI.exit;
        const exT = document.createElement('span'); exT.className = 'mounts-exit-door-text'; exT.textContent = exitSummaryText(h.exit);
        const exC = document.createElement('span'); exC.className = 'mounts-exit-door-chev'; exC.setAttribute('aria-hidden', 'true'); exC.innerHTML = UI_ICONS.chevronRight;
        ex.append(exG, exT, exC);
        ex.onclick = (e) => { e.stopPropagation(); openExitAccessDialog(this.app, { hostId: h.id, name: h.name }); }; // never also a row's own press
        row.appendChild(ex);
        { const lr = this._lastRunLine(h); if (lr) row.appendChild(lr); } // B-a31a: the same line the row patch replaces in place
        // 主开发 r8967 (2)(d): a conversation's borrowed network WITHDRAWN because its folder could not be read for a minute — said ONCE on
        // the row (until the machine's next use), never as a person's revoke
        { const ew = exitEndedWords(h); if (ew) { const en = document.createElement('div'); en.className = 'mounts-path mounts-exit-line mounts-exit-ended'; en.textContent = ew; row.appendChild(en); } }
        // lane device-upgrade-stuck: the agent's failed update stays on the row until the device reports the version
        const up = agentUpgradeText(h);
        if (up) { const ul = document.createElement('div'); ul.className = 'mounts-path mounts-exit-line mounts-agent-stuck'; ul.textContent = up; row.appendChild(ul); }
        { const now = agentUpdateNow(h, { cls: 'mounts-btn agent-update-door' }); if (now) { const nl = document.createElement('div'); nl.className = 'mounts-path mounts-exit-line'; nl.appendChild(now); row.appendChild(nl); } }   // row B-0577
        // B-43ba road (i) (r10421 (5)(a)): the unit's steps one press away, in the house fold (plain-words techFold, «Details»)
        { const cs = unitCureSteps(h); const more = cs ? techFold(cs.split('\n'), { summary: 'details', mono: true }) : null; if (more) row.appendChild(more); }
        { const old = runtimeFixEl(runtimeWords(h.runtime, { dial: isDial && !!h.deviceId }), { onReinstall: isDial && h.deviceId ? () => this._showDevicePairDialog(h) : null }); if (old) row.appendChild(old); }   // lane device-node-version: a Node too old, said with its way out
        if (h.dialHealth) row.appendChild(secondDialerLine(h.dialHealth)); // lane host-stale-dialer (B-6136)
        { const te = terminalsEndLine(h.terminalsEnd); if (te) row.appendChild(te); }   // B-fb3d: what its agent said of dtach there, kept while it is away
      }
      // Surface a FAILED probe in the row itself (real report: red dot with
      // no visible reason — the error lived only in the dot's hover tooltip,
      // invisible on touch and undiscoverable on a 6px target). Same errline
      // pattern as storage rows; full text in title.
      // lane ui-needs-a-button (machines-1) MEETS B-a31a at the restack for 2.369.412 (主开发 20:03Z, ruling (a), both meanings): the
      // face's failure line carries the need line's inputs (_hostErrFacts); the builder draws the need line and its Details fold
      // from it (_hostErrLine), and the probe's in-place patch replaces them WHOLE only when their words or title change (errOf)
      if (face && face.errline) {
        const { nodes, place } = this._hostErrLine(h, face.errline, row);
        for (const n of nodes) row.appendChild(n);
        const kept = this._keyAnswers?.get(h.id);
        if (kept) place(kept);
      }
      return row;
    },

    /** the device's own record of its dials (its `dial-status` op; a person's press, never at a render) */
    async _showDialHistory(h, dialWords = '') {
      const { body, raised } = createModalShell({ id: 'dial-history-dialog', key: h.id, title: tr('Dial history of {machine}', { machine: h.name || h.id }), minWidth: 'min(420px, 92vw)', kind: 'form', escapeToClose: true });
      if (raised) return;
      const say = (w) => { body.textContent = ''; body.appendChild(Object.assign(document.createElement('p'), { className: 'agents-note', textContent: w })); }; say(tr('Loading…'));
      const r = await fetchJson(`/api/hosts/${encodeURIComponent(h.id)}/dial-status`).catch(() => null); if (!body.isConnected) return;
      if (!r || r.error) { say(r && r.code === 'offline' ? dialWords : exitCodeWords(r && r.code, { error: (r && r.error) || tr('server unreachable') })); return; }
      const list = (r.status && Array.isArray(r.status.history) ? r.status.history : []).slice().reverse(); if (!list.length) { say(tr('No dial recorded on the device yet')); return; }
      body.textContent = ''; for (const ev of list) body.appendChild(Object.assign(document.createElement('div'), { className: 'agents-mach-hist-row', textContent: dialHistoryLine(ev) }));
    },

    // A machine-mount child row (B-f3e8 — BOTH directions, one builder):
    //   push (dir:'push'): one of THIS instance's folders mounted on the
    //     machine — badge shows the transport (tunnel/address), eject unmounts.
    //   pull (dir:'pull'): the machine's folder mounted into THIS workspace —
    //     3-state dot (live / machine-online / offline), remount ↻ when down,
    //     open-in-Files, unmount.
    _buildMachineMountRow(h, m) {
      const row = document.createElement('div');
      row.className = 'mounts-row mounts-row-child';
      const top = document.createElement('div');
      top.className = 'mounts-row-top';
      const actions = document.createElement('span');
      actions.className = 'mounts-row-actions';
      if (m.dir === 'pull') {
        // B-fcc7 cure: a pull whose folder could not be released says so here (the server's words, as a cloud mount's error)
        const state = m.live ? 'ok' : (m.error ? 'err' : (m.online ? 'off' : 'err'));
        top.innerHTML = `
          <span class="mounts-dot mounts-dot-${state}" title="${m.live ? escHtml(tr('Mounted')) : m.error ? escHtml(pullErrorText(m)) : escHtml(tr('Pending — remounts when the machine is reachable'))}"></span>
          <b class="mounts-name" title="${escHtml(h.name || m.hostId)}:${escHtml(m.remotePath)} → ${escHtml(m.mountpoint)}">${escHtml(m.remotePath.split('/').pop() || m.remotePath)}</b>
          <span class="mounts-badge" title="${escHtml(tr('Mounted at {mp} (read-only, over the device link)', { mp: m.mountpoint }))}">⬇ ${escHtml(tr('from machine'))}</span>`;
        if (!m.live && !(m.errorParams && m.errorParams.held) && !h.notListed) {   // B-844b r4: a HELD row offers no Remount (it can only be refused) — its words are drawn below; r3813: nor a row whose machine is not listed (refused by name: machine_not_listed — never «start its daemon»)
          const re = document.createElement('button');
          re.className = 'mounts-icon-btn';
          re.innerHTML = MI.retry; re.title = m.online ? tr('Remount now') : tr('Remount (machine is offline — start its daemon first)');
          re.onclick = async (e) => {
            e.stopPropagation(); re.disabled = true;
            try { const r = await mmApi(`/api/machine-mounts/${encodeURIComponent(m.id)}/remount`, { method: 'POST' }); showToast(remountToastText(r, { t: tr, saidText: pushSaidText }), r && r.unconfirmed ? { type: 'error' } : undefined); }   // B-1754 follow: an unconfirmed net use is never «Mounted»
            catch (err) { showToast(remountRefusalText(err, { t: tr }), goesOnOf(err) ? undefined : { type: 'error' }); }   // 主开发 r12696 M-R: a re-mount that GOES ON is no error; r12770 (d): the old drive's fate said
            this._renderMounts();
          };
          actions.append(re);
        }
        const open = document.createElement('button');
        open.className = 'mounts-icon-btn';
        open.innerHTML = MI.folder; open.title = tr('Open in Files');
        open.onclick = () => this.app.openFileExplorer(m.mountpoint, { attended: true });   // B-23e5 (a): pressed (a plain call: the census sees it)
        actions.append(open);
      } else {
        const viaLabel = m.via === 'tunnel' ? tr('via tunnel') : tr('via address');
        const viaTip = m.via === 'tunnel'
          ? tr('Rides the device agent link — no public address or VPN needed')
          : tr('Reached over the instance public address (no device agent on this host)');
        // the push dot was hardcoded 'ok' and kept glowing green while the
        // machine was OFFLINE (real report: 薛定谔的连接) — for dial machines
        // the tunnel dies with the link, so the dot follows h.online
        const pushDown = h.transport === 'dial' && !h.online;
        // the machine's own mount table says the mount is GONE (real report:
        // the user umounted it ON the Mac; the row stayed green with no way
        // to re-mount) — amber + a ↻
        const pState = pushRowState(m, { down: pushDown }), pushGone = pState === 'gone', pushUnconf = pState === 'unconfirmed';   // r5954 (a): an unconfirmed mount is never drawn mounted
        const pushDotTip = pushUnconf
          ? tr('Asked, not confirmed: no answer came after net use was asked — Unmount takes its pass back')
          : pushDown
            ? tr('Machine is offline — the tunnel is down; the mount heals when its daemon reconnects')
            : pushGone
              ? tr('Not mounted on the machine anymore (unmounted there?) — ↻ re-mounts it')
              : (m.mode === 'rw' ? tr('Read-write') : tr('Read-only'));
        top.innerHTML = `
          <span class="mounts-dot mounts-dot-${pushDown ? 'err' : pushGone || pushUnconf ? 'off' : 'ok'}" title="${escHtml(pushDotTip)}"></span>
          <b class="mounts-name" title="${escHtml(m.folder)}">${escHtml(m.folder.split('/').pop() || m.folder)}</b>
          <span class="mounts-badge" title="${escHtml(viaTip)}">⬆ ${escHtml(pushUnconf ? tr('asked, not confirmed') : pushGone ? tr('gone on machine') : tr('on machine'))} · ${escHtml(viaLabel)}</span>`;
        if (pushGone && !h.notListed) {   // r3813: a machine not listed cannot be reached — no Re-mount offered
          const re = document.createElement('button');
          re.className = 'mounts-icon-btn';
          re.innerHTML = MI.retry; re.title = tr('Re-mount on the machine');
          re.onclick = async (e) => {
            e.stopPropagation(); re.disabled = true;
            if (!(await this._waitsThere(m, 'again'))) { re.disabled = false; return; }
            try { const r = await mmApi(`/api/machine-mounts/${encodeURIComponent(m.id)}/remount`, { method: 'POST' }); showToast(remountToastText(r, { t: tr, saidText: pushSaidText }), r && r.unconfirmed ? { type: 'error' } : undefined); }   // B-1754 follow: an unconfirmed net use is never «Mounted»
            catch (err) { showToast(remountRefusalText(err, { t: tr }), goesOnOf(err) ? undefined : { type: 'error' }); }   // 主开发 r12696 M-R: a re-mount that GOES ON is no error; r12770 (d): the old drive's fate said
            this._renderMounts();
          };
          actions.append(re);
        }
      }
      const un = document.createElement('button');
      un.className = 'mounts-icon-btn mounts-icon-danger';
      un.innerHTML = m.dir === 'pull' ? MI.cross : MI.eject;
      un.title = m.dir === 'pull' ? tr('Unmount') : tr('Unmount from this machine');
      un.onclick = async (e) => {
        e.stopPropagation(); un.disabled = true;
        if (m.dir === 'push' && !(await this._waitsThere(m, 'end'))) { un.disabled = false; return; }
        try { const r = await mmApi(`/api/machine-mounts/${encodeURIComponent(m.id)}`, { method: 'DELETE' }); showToast(r && r.machineSide === 'not-listed' ? tr('Unmounted here — its machine is not in the list now, so the machine’s side was not reached; its link no longer opens anything') : r && r.machineSide === 'not-reached' ? tr('Unmounted here — its machine did not answer, so the folder may still be mounted on that machine; its link no longer opens anything. Unmount it on that machine once it is back') : r && r.machineSide === 'drive-unknown' ? tr('Unmounted here — this hub does not know which drive on that machine is this mount’s, so a drive it mapped there stays; its link no longer opens anything. Remove it there (net use)') : r && driveFateText(r.machineSide, r.drive, tr) ? `${tr('Unmounted here.')} ${driveFateText(r.machineSide, r.drive, tr)}` : leftThereText(r, tr) ? `${tr('Unmounted here.')} ${leftThereText(r, tr)}` : tr('Unmounted')); }   // r3813: a push mount's machine side not reached is said
        catch (err) { showToast(err.message || 'Failed', { type: 'error' }); }
        this._renderMounts();
      };
      actions.append(un);
      top.appendChild(actions);
      const sub = document.createElement('div');
      sub.className = 'mounts-path';
      sub.style.direction = 'ltr';
      // full journey, each side labeled — two sibling rows with bare '→ path'
      // were indistinguishable in a bidirectional pair (real report)
      sub.textContent = m.dir === 'pull'
        ? `${h.name}:${m.remotePath} → ${tr('here')}:${m.mountpoint}`
        : `${tr('here')}:${m.folder} → ${h.name}:${m.method === 'net-use' && !/^[A-Z]:$/.test(String(m.mountpoint || '')) ? '(' + tr('a drive whose letter is not known here') + ')' : m.mountpoint}`;   // B-dfaf: a drive's letter, or said unknown — never a path that is not there
      row.append(top, sub);
      const passW = m.dir === 'push' ? pushPassWords(m.method) : '';   // B-1754 (3): the pass in that machine's program's own words, said
      if (m.dir === 'push' && m.left) {   // 主开发 r18809 B: files on that machine that no mount uploads any more: counted and named, never moved
        const ll = document.createElement('div');
        ll.className = 'mounts-syncline mounts-leftline';
        ll.textContent = leftLineText(m.left, tr);
        row.append(ll);
      }
      if (m.dir === 'push' && m.kept) {   // 主开发 r19005: what was changed here while that machine was away, kept beside what came in
        const kl = document.createElement('div');
        kl.className = 'mounts-syncline mounts-leftline';
        kl.textContent = keptLineText(m, tr);
        row.append(kl);
      }
      if (m.dir === 'push' && m.said && pushSaidText(m.said)) {   // B-1754 follow (r5828 (1), (3)): the row's own words — a refused re-mount, an unconfirmed net use — with their door on the line
        const sc = m.said.code, door = sc === 'push_windows_needs_device' ? this._pushPairDoor(h) : /^(?:push_device_silent|push_again_silent|os_unknown)$/.test(sc) ? this._pushRemountDoor(m) : null;
        row.append(needLine({ words: pushSaidText(m.said), doors: door ? [door] : [], tone: 'fail', cls: 'mounts-push-said' }));
      }
      if (passW) { const pw = document.createElement('div'); pw.className = 'mounts-path'; pw.textContent = passW; row.append(pw); }
      if (m.dir === 'pull' && !m.live && ((m.errorParams && m.errorParams.held) || m.errorCode === 'mount_not_let')) {   // B-844b r4: why it waits, as text (a phone has no hover); row B-0577: and why the hub did not mount it
        const held = document.createElement('div');
        held.className = 'mounts-errline';
        held.textContent = pullErrorText(m);
        row.append(held);
      }
      if (m.dir === 'pull') for (const words of pullSaysTexts(m)) { const says = document.createElement('div'); says.className = 'mounts-errline'; says.textContent = words; row.append(says); }   // 主开发 r16131 (b): as text (a phone has no hover)
      for (const s of (m.dir === 'pull' && Array.isArray(m.shares) ? m.shares : [])) {   // B-844b r5/r6: a HOLDER says it shares its folder — each waiting row, by which way it nests
        // r8c (read 8 #5): an OUTER waiting row ('over') cannot mount over a folder that holds this mount point — it says remove one of the two
        const shl = document.createElement('div');
        shl.className = 'mounts-path';
        const who = s.removed ? tr('a removed machine’s {remotePath}', { remotePath: s.remotePath }) : tr('“{machine}”’s {remotePath}', { machine: s.machine, remotePath: s.remotePath });
        shl.textContent = s.removed
          ? (s.kind === 'inside' ? tr('a folder inside this one is the mount point of {who} — that row cannot mount; remove it', { who }) : s.kind === 'over' ? tr('this folder is inside the mount point of {who} — that row cannot mount; remove it', { who }) : tr('this folder is also the mount point of {who} — that row cannot mount; remove it', { who }))
          : (s.kind === 'inside' ? tr('a folder inside this one is the mount point of {who} (waiting) — while this machine is away, that row takes it', { who }) : s.kind === 'over' ? tr('this folder is inside the mount point of {who} (waiting) — remove one of the two rows', { who }) : tr('this folder is also the mount point of {who} (waiting) — while this machine is away, that row takes the folder', { who }));
        row.append(shl);
      }
      return row;
    },

    // Mount one of THIS instance's folders onto a remote host (reverse mount).
    // Primary transport = the device tunnel (NAT-proof, no public address);
    // falls back to the instance public address only for hosts without the device agent.
    // Pick a machine to mount a folder onto (from the folder right-click, where
    // no host is chosen yet). One machine → straight to the mount dialog.
    async _showHostMountPicker(folder) {
      let hosts = [], held = false;
      try { const hd = await api('/api/hosts'); hosts = hd.hosts || []; held = !!hd.unread; } catch {}
      if (held) { showToast(tr('VibeSpace cannot read its paired machines right now, so none are listed. Nothing is lost: they come back here when they read (it tries again every few minutes); changes to machines wait until then.'), { type: 'error' }); return; }   // the B-f276 remainder's cure: a held list is no «no machines yet»
      if (!hosts.length) { showToast(tr('No remote machines yet — add one in the Remote tab'), { type: 'error' }); return; }
      if (hosts.length === 1) return this._showHostMountDialog(hosts[0], folder);
      this._mountsDialog(tr('Mount this folder onto a machine'), [
        { key: 'hostId', label: tr('Machine'), type: 'select', options: hosts.map((h) => [h.id, h.name]) },
        { key: 'folder', label: tr('Folder on THIS instance to mount'), value: folder || '', autocomplete: 'local' },
        { key: 'mode', label: tr('Access'), type: 'select', options: [['ro', tr('Read-only')], ['rw', tr('Read-write')]] },
      ], tr('Mount'), async (v, { close }) => {
        if (!v.folder) throw new Error(tr('Choose a folder to share'));
        const h = hosts.find((x) => x.id === v.hostId) || { id: v.hostId, name: v.hostId };
        const r = await mmApi(`/api/machine-mounts/${v.hostId}`, { method: 'POST', body: JSON.stringify({ dir: 'push', folder: v.folder, mode: v.mode }) }).catch((e) => { throw this._pushRefusalDoor(e, h); });
        close();
        const via = r.via === 'tunnel' ? tr('over the device tunnel') : tr('over the public address');
        if (r.said) showToast(pushSaidText(r.said), r.unconfirmed ? { type: 'error' } : undefined);   // B-1754 follow + B-dfaf: the state as it is (unconfirmed, a letter not known), never «Mounted at null»
        else showToast(tr('Mounted at {mp} on {name} ({via})', { mp: r.mountpoint, name: h.name, via }));
        this._renderMounts?.();
      }, { id: 'mount-onto-dialog', key: (folder && folder.path) || folder });
    },

    _showHostMountDialog(h, prefillFolder) {
      this._mountsDialog(tr('Share a folder onto "{name}"', { name: h.name }), [
        { key: 'folder', label: tr('Folder on THIS instance to mount on the machine'), placeholder: '/home/me/project', autocomplete: 'local', value: prefillFolder || '' },
        { key: 'mode', label: tr('Access'), type: 'select', options: [['ro', tr('Read-only')], ['rw', tr('Read-write')]] },
        { key: 'mountpoint', label: tr('Mount point on the machine (optional)'), placeholder: tr('default: a folder of the same name in vibespace-remote, in its home folder'), autocomplete: () => `/api/hosts/${h.id}/dir-complete` },
      ], tr('Mount'), async (v, { close }) => {
        if (!v.folder) throw new Error(tr('Choose a folder to share'));
        const r = await mmApi(`/api/machine-mounts/${h.id}`, { method: 'POST', body: JSON.stringify({ dir: 'push', folder: v.folder, mode: v.mode, mountpoint: v.mountpoint || undefined }) }).catch((e) => { throw this._pushRefusalDoor(e, h); });
        close();
        const via = r.via === 'tunnel' ? tr('over the device tunnel') : tr('over the public address');
        if (r.said) showToast(pushSaidText(r.said), r.unconfirmed ? { type: 'error' } : undefined);   // B-1754 follow + B-dfaf: the state as it is (unconfirmed, a letter not known), never «Mounted at null»
        else showToast(tr('Mounted at {mp} on {name} ({via})', { mp: r.mountpoint, name: h.name, via }));
        this._renderMounts();
      }, { id: 'share-onto-dialog', key: `${h.id}:${(prefillFolder && prefillFolder.path) || prefillFolder || ''}` });   // the machine AND the folder (lane dialog-yield r5: F2 on a one-machine hub raised F1's form and mounted F1)
      this._offlineMountNeed(h); // lane ui-needs-a-button (storage-5)
    },
    /** lane ui-needs-a-button (storage-5): a mount dialog for a dial machine that is not connected says so FIRST, with the
     *  machine's pairing sheet on the line — the Mount button still works once it connects (nothing is greyed). */
    _offlineMountNeed(h) {
      const ctx = this._lastMountsDialog;
      if (!ctx || ctx.raised || !ctx.body || !h || h.transport !== 'dial') return;
      const rs = dialRowState(h);
      if (!rs || rs.state === 'connected') return;
      ctx.body.prepend(needLine({ words: tr('“{name}” is offline — a mount works once it is connected.', { name: h.name }), tone: 'off', cls: 'mounts-offline-need', doors: [pairDoor(this.app, h, { kind: 'secondary' })] }));
    },

    // The PULL direction on any machine row (B-f3e8 — ONE dialog for ssh and
    // dial): the machine's folder mounted into this workspace over the device
    // link (read-only). Path autocompletes against the MACHINE's own
    // filesystem (real report: it completed LOCAL folders). ssh machines keep
    // a read-write escape hatch — an SFTP storage mount (dial has no ssh).
    _showMachinePullDialog(h) {
      const isDial = h.transport === 'dial';
      const fields = [
        { key: 'remotePath', label: tr('Folder on the machine (absolute path)'), placeholder: isDial ? '/Users/me/Documents' : `/home/${h.user || 'me'}`, autocomplete: () => `/api/hosts/${h.id}/dir-complete` },
        { key: 'mountpoint', label: tr('Mount point here (optional)'), placeholder: tr('default: a folder named after the machine and the folder, in vibespace-machines in your home folder'), autocomplete: 'local' },
      ];
      // B-2ca0 commit 2: rclone's SFTP dials the address itself — a machine reached through another host (a jump, a config's proxy) has no read-write road
      const proxied = !isDial && !!(h.jump || (h.sshConfig && h.sshConfig.proxied));
      if (!isDial && !proxied) fields.push({ key: 'access', label: tr('Access'), type: 'select', options: [['ro', tr('Read-only (device link)')], ['rw', tr('Read-write (SFTP over ssh)')]] });
      if (proxied) fields.push({ key: 'accessNote', type: 'note', value: tr('Read-only, over the device link: this machine is reached through another host, and read-write (SFTP) dials the machine directly.') });
      this._mountsDialog(tr('Mount a folder from "{name}" into this VibeSpace', { name: h.name }), fields, tr('Mount'), async (v, { close }) => {
        if (!v.remotePath) throw new Error(tr('Enter the folder path on the machine'));
        if (!isDial && v.access === 'rw') {
          // read-write wanted → the SFTP storage-mount path (ssh only)
          const base = v.remotePath.split('/').filter(Boolean).pop() || 'files';
          const r = await api('/api/mounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
            type: 'sftp', name: `${h.name}: ${base}`,
            sshHost: (h.sshConfig && h.sshConfig.host) || h.host, sshUser: h.user || (h.sshConfig && h.sshConfig.user) || undefined, sshPort: h.port || (h.sshConfig && h.sshConfig.port) || 22,   // B-2ca0: rclone reads no ssh config
            keyPath: h.keyPath || (h.sshConfig && h.sshConfig.identityFile) || undefined, sshPath: v.remotePath,
          }) });
          if (!await this._connectNewMount(r.id, close)) return;
          close(); showToast(tr('Storage connected')); this._renderMounts();
          return;
        }
        const r = await mmApi(`/api/machine-mounts/${h.id}`, { method: 'POST', body: JSON.stringify({ dir: 'pull', remotePath: v.remotePath, mountpoint: v.mountpoint || undefined }) });
        close();
        showToast(tr('Mounted at {mp} (read-only, over the device link)', { mp: r.mountpoint }));
        this._renderMounts();
      }, { id: 'mount-from-dialog', key: h.id });
      this._offlineMountNeed(h); // lane ui-needs-a-button pick 5 (storage-5, the PULL direction): the same line + pairing door
    },

    // Port forwarding (B-0b60 tunnel path): expose a machine's loopback dev
    // server here over the device link. Detected ports + a manual box; each
    // becomes http://127.0.0.1:<localPort> opened in the embedded browser.
    async _showPortsDialog(h) {
      const { body, close, raised, ready, live } = createModalShell({ id: 'ports-dialog', key: h.id, title: tr('Forward a port from "{name}"', { name: h.name }), bodyClass: 'mounts-dialog-body', escapeToClose: true, kind: 'form' });
      if (raised) return null;   // raised: the same subject's form, as it was
      // The forward binds on THIS SERVER's loopback (the browser can't reach
      // it directly), so "Open" routes through the embedded browser's proxy
      // (node-unblocker on the server → the server's loopback → the tunnel).
      const openForward = (url) => { if (url) { this.app.openBrowser?.(url, { proxy: true }); close(); } };
      // is a relay (public URLs) available on this instance? — the declared capability, never a plugin id
      const frpOk = await pluginProvides('relay');
      if (!(await ready)) return null;   // r4: queued behind another machine's open Ports (its ask) — drawn when it opens; null: the person kept that one
      let read = null;   // the ports as this window read them last
      let drawing = 0, laid = 0, listed = 0;   // the draws counted; the newest whose parts are laid, and whose ports are listed
      const intro = document.createElement('p'); intro.className = 'empty-hint'; intro.style.margin = '0 0 8px';
      intro.textContent = tr('A service listening on this machine’s 127.0.0.1 becomes reachable here (opened through the app’s proxy). Runs over the device link — no public exposure.');
      const listWrap = document.createElement('div');
      listWrap.innerHTML = `<div class="usage-section-title">${escHtml(tr('Detected listening ports'))}</div><div class="empty-hint">${escHtml(tr('scanning…'))}</div>`;
      // THE BOX FOR A PORT IS MADE ONCE (row B-b4ff): a program that begins to listen there, or a Stop on another row, draws the parts round it. Accepts a bare port (a service on THIS machine) OR
      // ip:port / host:port to reach ANOTHER machine on this machine's LAN —
      // the machine becomes a jump host into its internal network.
      const manual = document.createElement('div'); manual.style.display = 'flex'; manual.style.gap = '6px'; manual.style.margin = '4px 0 10px';
      const inp = document.createElement('input'); inp.type = 'text'; inp.placeholder = tr('port or ip:port (e.g. 5173, or 10.0.0.5:8080 for a LAN machine)'); inp.className = 'settings-input-text'; inp.style.flex = '1';
      const fwd = document.createElement('button'); fwd.className = 'btn-create'; fwd.textContent = tr('Forward');
      const parseTarget = (v) => {
        v = String(v || '').trim();
        const m = v.match(/^(?:(\[[0-9a-fA-F:]+\]|[A-Za-z0-9._-]+):)?(\d{1,5})$/); // [host:]port
        if (!m) return null;
        const port = Number(m[2]); if (port < 1 || port > 65535) return null;
        return { port, targetHost: (m[1] || '').replace(/^\[|\]$/g, '') };
      };
      const doForward = async (raw) => {
        const t = parseTarget(raw);
        if (!t) { showToast(tr('Enter a port (5173) or ip:port (10.0.0.5:8080)'), { type: 'error' }); return; }
        fwd.disabled = true;
        try { const r = await api(`/api/hosts/${h.id}/port-forward`, { method: 'POST', body: JSON.stringify({ port: t.port, targetHost: t.targetHost }) });
          if (r?.error) throw new Error(r.error);
          const label = t.targetHost ? `${t.targetHost}:${t.port}` : `:${t.port}`;
          fwd.disabled = false; if (inp.value === String(raw)) inp.value = '';
          if (r.url) { showToast(tr('Forwarded {p} → {u}', { p: label, u: r.url })); openForward(r.url); } else render();
        } catch (e) { showToast(e.message, { type: 'error' }); fwd.disabled = false; }
      };
      fwd.onclick = () => doForward(inp.value);
      inp.onkeydown = (e) => { if (enterSubmits(e)) doForward(inp.value); };
      manual.append(inp, fwd);
      const render = async ({ byItself = false } = {}) => {   // `byItself` (row B-0577): drawn again at the hub's word of a new port, nobody pressed
        // live refresh hook: the machine-ports-new broadcast re-renders an
        // OPEN dialog for this machine; self-clears once the dialog is gone
        this._portsDialogRefresh = (hid) => {
          if (!live()) { this._portsDialogRefresh = null; return; }   // r4: THE liveness predicate (never the body's isConnected)
          if (hid === h.id) render({ byItself: true }).catch(() => {});
        };
        const mine = ++drawing, old = (newest) => !live() || mine < newest, parts = [intro];   // a newer one is drawn already
        const hint = (text) => { const p = document.createElement('p'); p.className = 'empty-hint'; p.style.margin = '0 0 8px'; p.textContent = text; parts.push(p); };
        if (mine === 1) layRows(body, [intro, manual, listWrap]);
        // active forwards for this machine
        let active = [], fwHeld = null, fwTorn = null;   // r3228: the list held (unread, never «none») or torn — said here as on the Ports panel
        try { const fr = (await api('/api/port-forwards')) || {}; active = (fr.forwards || []).filter((f) => f.hostId === h.id); fwHeld = fr.held || null; fwTorn = fr.torn || null; } catch {}
        if (old(laid)) return;
        laid = mine;
        if (fwHeld) hint(tr('VibeSpace could not read its list of port forwards; it reads it again every few minutes. Nothing is lost: new forwards wait until it reads. Addresses published before stay published at the relay; to take them all down now, stop the relay plugin.'));
        else if (fwTorn) hint(tr('The list of port forwards was damaged; its damaged bytes are kept beside it as {name}. Addresses published before stay published at the relay and keep their names: a forward added again for the same port takes its old address back; one on another port that chooses one of those names is refused by the relay until you stop the relay plugin (which takes them all down) or choose another name. Add the forwards again, or mend the file by hand and restart VibeSpace.', { name: fwTorn }));
        if (active.length) {
          const sec = document.createElement('div'); sec.style.marginBottom = '10px';
          sec.innerHTML = `<div class="usage-section-title">${escHtml(tr('Active'))}</div>`;
          for (const f of active) {
            const r = document.createElement('div'); r.className = 'mounts-row'; r.style.padding = '4px 0'; r.style.flexWrap = 'wrap';
            const info = document.createElement('span'); info.style.flex = '1'; info.style.minWidth = '160px';
            info.innerHTML = `<b>${f.targetHost ? escHtml(f.targetHost) + ':' : ':'}${f.remotePort}</b> → <span class="mounts-name" style="color:var(--accent)">127.0.0.1:${f.localPort || '?'}</span> ${protoChip(f.proto, { over: !!f.protoOverride })}${f.error && !f.notLet ? ` <span style="color:var(--red,#e55)">(${escHtml(f.error)})</span>` : ''}`;
            if (f.notLet) { const held = document.createElement('div'); held.className = 'mounts-errline ports-held'; held.textContent = hubHeldText('agent'); info.append(held); }   // row B-0577: no fault: that machine's list holds the way there back
            const chip = info.querySelector('.ports-proto');
            if (chip) chip.onclick = (ev) => this._portProtoMenu(ev, f, render);
            const open = document.createElement('button'); open.className = 'btn-create'; open.textContent = tr('Open'); open.disabled = !f.url;
            open.onclick = () => openForward(f.url);
            const stop = document.createElement('button'); stop.className = 'mounts-btn'; stop.textContent = tr('Stop');
            stop.onclick = async () => { try { await api(`/api/port-forward/${encodeURIComponent(f.id)}`, { method: 'DELETE' }); render(); } catch (e) { showToast(e.message, { type: 'error' }); } };
            const acts = document.createElement('span'); acts.style.display = 'flex'; acts.style.gap = '6px'; acts.append(open, stop);
            // public exposure (frp relay) — a shareable internet URL
            if (frpOk) {
              const pub = document.createElement('button'); pub.className = 'mounts-btn';
              pub.textContent = f.published ? tr('Stop public') : tr('Publish public');
              pub.title = f.published ? tr('Stop sharing publicly')
                : f.proto === 'tcp' ? tr('Publish (raw TCP → tcp://host:port)')
                : f.proto === 'https' ? tr('Publish (HTTPS backend → https://host:port passthrough)')
                : f.proto === 'http' ? tr('Publish (HTTP → trusted https:// link)')
                : tr('Make a public internet URL via the relay (shareable preview link)');
              pub.onclick = async () => {
                pub.disabled = true;
                try {
                  // fetchJson never throws — a 4xx comes back as {error}
                  const r2 = await api(`/api/port-forward/${encodeURIComponent(f.id)}/publish`, { method: f.published ? 'DELETE' : 'POST' });
                  if (r2?.error) throw new Error(relayRefusalWords(r2));   // B-1217 its round: a relay refusal in the page's words
                  showToast(f.published ? tr('Public URL removed') : tr('Public URL: {u}', { u: r2?.publicUrl || '?' }));
                  render();
                } catch (e) { showToast(e.message, { type: 'error' }); pub.disabled = false; }
              };
              acts.append(pub);
            }
            r.append(info, acts);
            if (f.publicUrl) {
              const pubRow = document.createElement('div'); pubRow.style.cssText = 'flex-basis:100%;display:flex;gap:6px;align-items:center;padding:2px 0 0';
              const link = document.createElement('a'); link.href = '#'; link.textContent = '🌐 ' + f.publicUrl; link.style.cssText = 'color:var(--accent);font-size:11px;text-decoration:none;word-break:break-all';
              link.onclick = (e) => { e.preventDefault(); this.app.openBrowser?.(f.publicUrl); close(); };
              const copy = document.createElement('button'); copy.className = 'mounts-btn'; copy.textContent = tr('Copy'); copy.style.padding = '0 6px';
              copy.onclick = () => { copyText(f.publicUrl); showToast(tr('Copied')); };
              pubRow.append(link, copy); r.append(pubRow);
            }
            sec.append(r);
          }
          parts.push(sec);
        }
        layRows(body, [...parts, manual, listWrap]);
        try {
          const got = await api(`/api/hosts/${h.id}/ports`, { byItself }).catch((e) => { if (byItself && read && refusedByName(e)) return read; throw e; });   // that machine's «no» to a look of the page's own takes nothing away
          if (old(listed)) return;
          listed = mine;
          const ports = (read = got).ports || [];
          const forwarded = new Set(active.map((f) => f.remotePort));
          listWrap.innerHTML = `<div class="usage-section-title">${escHtml(tr('Detected listening ports'))}</div>`;
          if (!ports.length) { listWrap.innerHTML += `<div class="empty-hint">${escHtml(tr('no listening TCP ports found'))}</div>`; }
          const portRow = (p) => {
            const r = document.createElement('div'); r.className = 'mounts-row'; r.style.padding = '3px 0';
            if (p.hidden) r.style.opacity = '0.55';
            const lbl = document.createElement('span'); lbl.style.flex = '1'; lbl.innerHTML = `<b>:${p.port}</b>${p.proc ? ` <span class="empty-hint">${escHtml(p.proc)}</span>` : ''} ${protoChip(p.proto)}${p.orphan ? ` <span class="ports-orphan" title="${escHtml(tr('This process is listening from a DELETED working directory — a removed worktree left its dev server running'))}">${escHtml(tr('orphan'))}</span>` : ''}`;
            // orphan (deleted cwd) + local: offer Kill instead of Forward
            if (p.orphan && p.pid && h.id === '__local__') {
              const kb = document.createElement('button'); kb.className = 'mounts-btn'; kb.textContent = tr('Kill');
              kb.title = tr('Kill this orphaned process');
              kb.onclick = async () => {
                try {
                  const kr = await api('/api/ports/kill-orphan', { method: 'POST', body: JSON.stringify({ pid: p.pid, start: p.pidStart || null }) });   // B-55ac: the process the row showed — its number and its start
                  showToast(kr?.gone ? tr('It had already ended') : tr('Orphaned process killed')); render();
                } catch (e) {   // api() throws a refusal, its whole answer on `body`
                  const w = e.body?.i18n;
                  showToast(w?.key ? tr(w.key, w.params || {}) : e.message, { type: 'error' });
                  if (e.code === 'end_moved') render();   // the row was old: the ports are read again, as the sentence says
                }
              };
              r.append(lbl, kb); return r;
            }
            const b = document.createElement('button'); b.className = 'mounts-btn';
            b.textContent = forwarded.has(p.port) ? tr('forwarded') : tr('Forward'); b.disabled = forwarded.has(p.port);
            b.onclick = () => doForward(p.port);
            r.append(lbl, b); return r;
          };
          // vscode-style: known non-web system listeners fold behind an expander
          const hid = ports.filter((p) => p.hidden);
          for (const p of ports.filter((p) => !p.hidden)) listWrap.append(portRow(p));
          if (hid.length) {
            const ex = document.createElement('button'); ex.className = 'ports-sys-expander';
            ex.textContent = tr('+ {n} system listeners', { n: hid.length });
            ex.onclick = () => { ex.replaceWith(...hid.map(portRow)); };
            listWrap.append(ex);
          }
        } catch (e) {
          if (old(listed)) return;
          listWrap.innerHTML = `<div class="usage-section-title">${escHtml(tr('Detected listening ports'))}</div><div class="empty-hint" style="color:var(--red,#e55)">${escHtml(e.message)}</div>`;
        }
      };
      render();
    },

    /**
     * The "Private key" sub-dialog. Resolves {privateKey, keyPassphrase} or
     * null if dismissed. Re-openable PREFILLED so a wrong passphrase doesn't
     * make the user paste the key again.
     *
     * Detection here is an AFFORDANCE ONLY — it reveals the passphrase row, it
     * NEVER blocks submit (the server is authoritative, and a format we
     * misjudge must not become a wall). The «the key has a passphrase» checkbox is
     * always reachable for exactly that case.
     */
    _askPrivateKey({ text = '', error = '', showPass = false } = {}) {
      return new Promise((resolve) => {
        let settled = false;
        const done = (v) => { if (!settled) { settled = true; resolve(v); } };
        // one subject: the private-key step of the one machine being added
        this._mountsDialog(tr('Private key'), [], tr('Use this key'), async (_, ctx) => {
          const val = ta.value || '';
          if (!val.trim()) throw new Error(tr('Paste or upload the key first'));
          // RAW values — a passphrase may legitimately have leading/trailing
          // whitespace (verified: ssh-keygen accepts 'p@ss w/ spaces '), so
          // this deliberately bypasses _mountsDialog's trimming field reader.
          // ORDER IS LOAD-BEARING: settle BEFORE close(). createModalShell's
          // close() invokes onClose on EVERY path including this one, so a
          // close-then-resolve would let the onClose fire done(null) first and
          // "Use this key" would behave exactly like Cancel (caught by the
          // headless dialog test — idempotency alone does not save you, the
          // FIRST settle wins).
          done({ privateKey: val, keyPassphrase: passIn.value || '' });
          ctx.close();
        }, { id: 'mounts-key-dialog', onClose: () => done(null) });   // its own id, ONCE (主开发 r1835: a first id here was dead — the second won)

        const ov = document.getElementById('mounts-key-dialog');
        const body = ov.querySelector('.dialog-body');

        const note = document.createElement('p');
        note.className = 'agents-note';
        note.textContent = tr('Stored securely on the server. If the key is passphrase-protected, enter the passphrase below — it unlocks the key once and is never saved.');

        const ta = document.createElement('textarea'); ta.dataset.noDictation = '1'; // a private key: never a dictation's context (lane voice-follows-focus)
        ta.id = 'mounts-key-paste';
        ta.placeholder = '-----BEGIN OPENSSH PRIVATE KEY-----';
        ta.style.cssText = 'min-height:130px;font-size:10px;font-family:monospace';
        ta.value = text;

        // lane ui-language (the walk's machines-16): the browser's own «Choose File / No file chosen» spoke the BROWSER's
        // language — the input is hidden behind a themed button and a file-name line in the page's words
        const up = document.createElement('input');
        up.type = 'file';
        up.style.display = 'none';
        const upRow = document.createElement('div');
        upRow.className = 'mounts-file-row';
        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'mounts-btn';
        upBtn.textContent = tr('Choose a key file…');
        upBtn.onclick = () => up.click();
        const upName = document.createElement('span');
        upName.className = 'mounts-field-hint';
        upName.textContent = tr('No file chosen');
        upRow.append(upBtn, upName, up);
        up.onchange = () => {
          const f = up.files[0];
          if (f) { upName.textContent = f.name; const r = new FileReader(); r.onload = () => { ta.value = r.result; detect(); }; r.readAsText(f); }
        };

        // status line for detection verdicts (never a blocker)
        const status = document.createElement('div');
        status.className = 'mounts-field-hint';

        // a checkbox, not a full-width bar that did not read as a control (the walk's machines-16)
        const passToggle = document.createElement('label');
        passToggle.className = 'mounts-check';
        passToggle.style.marginTop = '6px';
        const passBox = document.createElement('input');
        passBox.type = 'checkbox';
        passToggle.append(passBox, ' ', tr('The key has a passphrase'));
        passBox.onchange = () => { if (passBox.checked) { revealPass(true); passIn.focus(); } };

        const passWrap = document.createElement('div');
        // NOTE: display:none, NOT a `hidden` class — this project has no global
        // `.hidden {display:none}` rule (that exact trap already bit the
        // minimap label and the chat drop overlay).
        passWrap.style.display = 'none';
        const passLabel = document.createElement('label');
        passLabel.textContent = tr('Passphrase');
        const passIn = document.createElement('input');
        passIn.type = 'password';
        passIn.autocomplete = 'off';
        const passHint = document.createElement('div');
        passHint.className = 'mounts-field-hint';
        passHint.textContent = tr('Used once to unlock the key, then discarded — VibeSpace never stores it.');
        passWrap.append(passLabel, passIn, passHint);

        const revealPass = (on) => {
          // once revealed it STAYS revealed — auto-hiding would yank a field
          // the user is typing into
          if (on) { passWrap.style.display = ''; passToggle.style.display = 'none'; }
        };

        const detect = () => {
          const v = ta.value || '';
          if (!v.trim()) { status.textContent = ''; status.style.color = ''; status.title = ''; return; }
          const info = classifyPrivateKey(v);
          status.title = info.cipher || '';
          if (info.format === 'ppk') {
            status.style.color = 'var(--red, #e55)';
            status.textContent = KEY_ERR['key-ppk']();
          } else if (info.format === 'ssh2') {
            status.style.color = 'var(--red, #e55)';
            status.textContent = KEY_ERR['key-unsupported']();
          } else if (info.format === 'unknown' || info.malformed) {
            status.style.color = 'var(--yellow, #e5c07b)';
            status.textContent = KEY_ERR['key-not-a-key']();
          } else if (info.encrypted) {
            status.style.color = '';
            status.textContent = tr('This key is passphrase-protected — enter its passphrase below.');
            revealPass(!passIn.value); // don't steal focus from a passphrase already being typed
          } else {
            status.style.color = '';
            status.textContent = '';
          }
        };
        ta.addEventListener('input', detect);

        body.prepend(note, ta, upRow, status, passToggle, passWrap);
        if (error) {
          const errEl = ov.querySelector('.cfg-err');
          if (errEl) errEl.textContent = error;
        }
        if (showPass) revealPass(true);
        detect();
        if (showPass) passIn.focus(); else ta.focus();
      });
    },

    /** B-1754 follow (r5828 (3)): a push refusal that sends the person to put the device agent on the machine carries THAT door on
     *  its line (an ssh machine's upgrade to dial-out; its pairing command when no upgrade is drawn), never a menu name */
    _pushPairDoor(h) {
      if (h && typeof this._showGraduateDialog === 'function') return { label: tr('Upgrade "{name}" to dial-out', { name: h.name || h.id }), kind: 'primary', door: 'graduate:' + (h.id || ''), run: () => this._showGraduateDialog(h) };
      return pairDoor(this.app, h);
    },
    _pushRefusalDoor(e, h) {
      if (e && e.code === 'push_windows_needs_device' && !e.door) { const d = this._pushPairDoor(h); if (d) e.door = d; }
      return e;
    },
    /** 主开发 r18809 B (lane bl-storage): files saved into a folder mounted on a machine wait there until they are uploaded. Before an Unmount, and before a mount that was made
     *  without a place of its own there is mounted again, that machine is asked; the person is asked only where some wait or nobody knows. → go on? */
    async _waitsThere(m, why) {
      const again = why === 'again'; if (m.mode !== 'rw' || (again && m.keeps)) return true;
      let r = null; try { r = await mmApi(`/api/machine-mounts/${encodeURIComponent(m.id)}/not-uploaded`); } catch { }
      const words = waitsThereText(r, why, tr), name = String(m.folder || '').split('/').pop() || m.folder;
      return !words || !!(await showConfirmDialog(again ? { title: tr('Re-mount "{name}" on the machine?', { name }), message: words, confirmText: tr('Re-mount on the machine') } : { title: tr('Unmount "{name}" from this machine?', { name }), message: words, confirmText: tr('Unmount'), danger: true }));
    },
    /** B-1754 follow: «try again» on a push row's line — its re-mount, said as it lands (an unconfirmed net use is never «Mounted») */
    _pushRemountDoor(m) {
      return { label: tr('Re-mount on the machine'), kind: 'secondary', door: 'remount:' + m.id, run: async () => {
        if (!(await this._waitsThere(m, 'again'))) return;
        try { const r = await mmApi(`/api/machine-mounts/${encodeURIComponent(m.id)}/remount`, { method: 'POST' }); showToast(remountToastText(r, { t: tr, saidText: pushSaidText }), r && r.unconfirmed ? { type: 'error' } : undefined); }
        catch (err) { showToast(remountRefusalText(err, { t: tr }), goesOnOf(err) ? undefined : { type: 'error' }); }   // 主开发 r12696 M-R: a re-mount that GOES ON is no error; r12770 (d): the old drive's fate said
        this._renderMounts();
      } };
    },
    /** lane ui-needs-a-button (machines-12): the door to the machine a refused name already belongs to — the dialog closes and
     *  that row is shown (scrolled to, marked a moment). null when no row of that name is drawn. */
    _hostRowDoor(name, close) {
      const h = (this._hostsData?.hosts || []).find((x) => x && x.name === name);
      if (!h) return null;
      return { label: tr('Open that machine'), kind: 'secondary', door: 'host-row', run: () => { try { close(); } catch { } this._focusHostRow(h.id); } };
    },
    /** B-ce65: the mount refusal's door — the row of the mount `name`, else of the machine `name` (a pulled machine folder waits on
     *  its machine); true once drawn and shown */
    _focusMountRow(name) {
      const row = [...document.querySelectorAll('.mounts-row[data-mount-name]')].find((r) => r.dataset.mountName === String(name));
      if (row) { row.scrollIntoView({ block: 'center' }); row.classList.add('need-focus'); setTimeout(() => row.classList.remove('need-focus'), 2500); return true; }
      const h = (this._hostsData?.hosts || []).find((x) => x && (x.name || x.host || x.id) === name);   // the hub's machineName: name, else host, else id
      if (!h || ![...document.querySelectorAll('.mounts-row[data-host-id]')].some((r) => r.dataset.hostId === String(h.id))) return false;
      this._focusHostRow(h.id);
      return true;
    },
    _focusHostRow(id) {
      const row = [...document.querySelectorAll('.mounts-row[data-host-id]')].find((r) => r.dataset.hostId === String(id));
      if (!row) return;
      row.scrollIntoView({ block: 'center' }); row.classList.add('need-focus'); setTimeout(() => row.classList.remove('need-focus'), 2500);
    },
    _showAddHostDialog(hd, from = null) {
      // verifier #3: «Add it again with a key…» opens THIS form for the ssh machine `from` — its name, user, address and port filled
      // in; the new record REPLACES it (POST /api/hosts `replaces`: its name is no clash, and it is removed once the new one is saved)
      const again = from && from.id && from.transport !== 'dial' ? from : null;
      // one subject: one machine being added (or added again in place of `again`)
      // not the subject: from — the machine whose words fill the fields; the form is the one Add machine form
      // B-2ca0 commit 2: «Paste an ssh config block…» — a step beside this form that fills it (the form, as filled, is what is added)
      const pasteDoor = document.createElement('div');
      pasteDoor.className = 'mounts-file-row';
      const pasteBtn = document.createElement('button');
      pasteBtn.type = 'button'; pasteBtn.className = 'mounts-btn'; pasteBtn.dataset.door = 'ssh-block';
      pasteBtn.textContent = tr('Paste an ssh config block…');
      const pasteHint = document.createElement('span');
      pasteHint.className = 'mounts-field-hint';
      pasteHint.textContent = tr('Fills this form from a Host entry, as VS Code’s Remote-SSH writes one.');
      pasteDoor.append(pasteBtn, pasteHint);
      const formCtx = this._mountsDialog(tr('Add remote machine'), [
        ...(again ? [{ key: 'replaces', type: 'note', value: tr('This replaces “{name}”: it is added again with the key you choose in this form, and the old entry is removed once the new one is saved.', { name: again.name || again.host }) + ' ' + tr('Its exit grants and port forwards go with the old entry — set them again once the machine is added.') }] : []),
        { key: 'sshBlock', type: 'node', node: pasteDoor },
        { key: 'name', label: tr('Name'), placeholder: 'gpu-01', value: again ? again.name : '', hint: tr('Any label you like — how this machine shows in your lists.') },
        { key: 'user', label: tr('Username on that machine'), placeholder: 'ubuntu', value: again ? again.user : '' },
        { key: 'host', label: tr('Address'), placeholder: tr('10.0.0.5 or gpu01.example.com'), value: again ? again.host : '', hint: tr('The machine’s IP address or hostname — or a Host name of the hub’s own ssh config.') },   // B-2ca0: an alias is a stated form
        { key: 'port', label: tr('Port'), value: again && again.port != null ? String(again.port) : '', placeholder: '22', hint: tr('Leave empty for 22, or for the port the hub’s ssh config gives that name.') },   // B-2ca0: a port only when typed
        { key: 'keyChoice', label: tr('How to log in'), type: 'select', value: again && again.keySource === 'file' ? 'file' : '', options: [
          ['default', tr('The SSH keys already on this server')],
          ['app', hd.key.exists ? tr('VibeSpace’s own key (recommended)') : tr('Create a key for VibeSpace (recommended)')],
          ['paste', tr('Paste or upload my own key…')],
          ['file', tr('A key file on this server, by its path')],   // B-2ca0 commit 2: a pasted block's IdentityFile
        ], hint: tr('An SSH key lets VibeSpace log in without a password. If unsure, pick the VibeSpace key — we’ll show you a line to add on the other machine.') },
        // B-2ca0 commit 2: the path is the HUB's (ssh reads the file there; its bytes never reach the page) — the path field checks it on this server
        { key: 'keyFile', label: tr('Key file on this server'), placeholder: '~/.ssh/id_ed25519', value: again && again.keySource === 'file' ? again.keyPath : '', autocomplete: 'local', pathKind: 'file', when: (v) => v.keyChoice === 'file',
          hint: tr('A path on the machine VibeSpace runs on, not on the computer you browse from. A key only your own computer holds: pick VibeSpace’s own key instead, and add its line on that machine.') },
        { key: 'jump', label: tr('Jump host'), placeholder: 'me@bastion:2200', value: again && again.jump ? again.jump : '', advanced: true,
          hint: tr('Optional — reach this machine through another one first, as ssh -J does: one host, [user@]host[:port].') },
      ], again ? tr('Add and replace') : tr('Add machine'), async (v, { close, err }) => {
       // A sub-dialog (key paste / generated public key) stands BESIDE this one under its own id (lane dialog-yield r2: a form
       // is never replaced — before, it reused this id and removed this dialog); a thrown error after this dialog closed is
       // still surfaced as a toast instead of failing silently.
       try {
        let keyPath = null;
        let privateKey = null;
        let keyPassphrase = '';
        // B-2ca0 commit 2: the jump host and a key file of this server, asked before anything is made
        const jv = jumpVerdict(v.jump);
        if (!jv.ok) throw new Error(jv.code === 'chain' ? tr('One jump host only — a chain of them is not used yet.') : tr('The jump host reads as [user@]host[:port] — for example me@bastion.example.com.'));
        if (jv.jump && !jumpTargetOk(v.host)) throw new Error(tr('Behind a jump host, the address is a plain name or IP address: letters, digits, dots, dashes, underscores and colons.'));   // its third read: the hop carries it as ssh's %h
        if (v.keyChoice === 'file') {
          if (!v.keyFile) throw new Error(tr('Give the key file’s path on this server, or pick another way to log in.'));
          keyPath = v.keyFile;
        }
        if (v.keyChoice === 'paste') {
          const k = await this._askPrivateKey();
          if (!k) throw new Error(tr('Key import cancelled'));
          ({ privateKey, keyPassphrase } = k);
        }
        if (v.keyChoice === 'app') {
          let k = hd.key;
          if (!k.exists) {
            const r = await api('/api/hosts/key', { method: 'POST' }).catch((e) => { throw e && e.code === 'key-half' ? new Error(tr('VibeSpace already has a private key on this server, but its public half (id_ed25519.pub) is missing. Nothing was made or overwritten. Put that file back, or move the private key away, then try again.')) : e; });
            k = r.key;
            // surface the public key so the user can install it on the target
            // Done = the line is on the other machine: the add goes on; Cancel / ✕ = it is not: the add stops (the key stays
            // for the next try). Before, the ✕ left this await hanging for ever.
            const placed = await new Promise((done) => {
              // one subject: the public key just generated for the one machine being added
              this._mountsDialog(tr('Public key generated'), [], tc('select', 'Done'), async (_, ctx) => { done(true); ctx.close(); }, { id: 'mounts-pubkey-dialog', onClose: () => done(false) });   // its own form, its own id (主开发 r1835: it shared the private-key form's)
              const ov = document.getElementById('mounts-pubkey-dialog');
              const body = ov.querySelector('.dialog-body');
              const ta = document.createElement('textarea');
              ta.readOnly = true; ta.value = k.publicKey; ta.style.minHeight = '64px'; ta.style.fontSize = '11px';
              const note = document.createElement('p');
              note.className = 'agents-note';
              note.textContent = tr('This lets VibeSpace log in to that machine. Add this line to the user’s ~/.ssh/authorized_keys on the target machine (or ask whoever manages it to), then press Done.');
              const copy = document.createElement('button');
              copy.className = 'btn-cancel';
              copy.textContent = tr('Copy');
              copy.onclick = () => { copyText(k.publicKey); showToast(tr('Public key copied')); };
              body.prepend(note, ta, copy);
            });
            if (!placed) throw new Error(tr('Cancelled — the machine was not added.'));
          }
          keyPath = k.path;
        }
        // Key errors RETRY in place: re-open the key sub-dialog prefilled with
        // what was pasted (+ the localized reason) instead of dead-ending the
        // whole Add-machine flow. The passphrase is only ever sent with the
        // attempt that needs it — never stored client-side beyond this loop.
        // the rename's second follow H2 (主开发 r11573): THE name rule, asked here as the rename dialog asks it (an empty name is the address's)
        { const bad = v.name ? MN.nameRefusal(v.name) : null; if (bad && bad.code !== 'host-name-long') throw new Error(nameRefusalWords(bad)); }
        let r;
        for (;;) {
          try {
            r = await api('/api/hosts', {
              method: 'POST',
              body: JSON.stringify({ name: v.name, user: v.user, host: v.host, port: v.port, keyPath, privateKey, keyPassphrase: keyPassphrase || undefined, replaces: again ? again.id : undefined, jump: jv.jump || undefined }),
            });
            break;
          } catch (e) {
            // the server names its refusal by code; the words are the page's (lane ui-language, the walk's machines-12)
            if (e.code === 'host-name-taken') throw new Error(tr('A machine named “{name}” already exists — pick another name.', { name: v.name }));
            { const bad = MN.nameRefusal(v.name); if (bad && bad.code === e.code) throw new Error(nameRefusalWords(bad)); }   // the rename's second follow H2: the name rule's refusals in the person's words
            if (e && e.code === 'host-name-taken') e.door = this._hostRowDoor(v.name, close); // lane ui-needs-a-button (machines-12)
            // B-2ca0 follow-up: the record verdict's own refusals, worded (the hub's English is for logs and other callers)
            if (e && e.code === 'port-form') throw new Error(tr('The port is a whole number from 1 to 65535.'));
            if (e && (e.code === 'dash' || e.code === 'control')) throw new Error(tr('The address and the username are plain words: none starts with “-” or holds a control character.'));
            // B-2ca0 commit 2 (its read): a key file of this server that BatchMode ssh cannot use, refused by the hub by code
            if (e && (e.code === 'key-file-encrypted' || e.code === 'key-file-unusable' || e.code === 'key-file-open')) throw new Error(e.code === 'key-file-encrypted' ? tr('That key file is protected by a passphrase, and VibeSpace logs in without typing one. Pick “Paste or upload my own key…” to unlock it once, or use a key without a passphrase.') : e.code === 'key-file-open' ? tr('Other users of this server can read that key file, and ssh refuses such a key. Make it private (chmod 600), then add the machine again.') : tr('This server cannot use that key file: it is not readable here, or it is not a private key.'));
            if (!privateKey || !KEY_ERR_CODES.has(e.code)) throw e;
            const again = await this._askPrivateKey({
              text: privateKey,
              error: (KEY_ERR[e.code] || (() => e.message))(),
              showPass: NEEDS_PASS.has(e.code),
            });
            if (!again) throw new Error(tr('Key import cancelled'));
            ({ privateKey, keyPassphrase } = again);
          }
        }
        close();
        if (r.key && r.key.fingerprint) {
          showToast(tr('Imported {type} key {fp}', { type: r.key.type || '', fp: r.key.fingerprint }));
        }
        // lane lg-remote-hardening (B-7f0b, q-042 D6): a NEW machine's first connection is the window a pin closes — the key it
        // shows (a scan into a scratch file: nothing trusted) is offered for a pin BEFORE the test below dials it; closing the
        // dialog without pinning leaves it trusted on first use, as before; a dialog that fails to open ends the wait too
        await new Promise((resolve) => { Promise.resolve(this._showHostKeyDialog({ id: r.id, name: v.name || v.host, transport: 'ssh' }, { scanNow: true, done: resolve })).catch(() => { resolve(); try { showToast(tr('The host key of "{name}" could not be shown for a pin — open Host key… on its row to check it.', { name: v.name || v.host }), { type: 'error' }); } catch { } }); });
        // immediate connectivity test so the row shows a real status
        this._hostStatus = this._hostStatus || {};
        try { this._hostStatus[r.id] = await api(`/api/hosts/${r.id}/test`, { method: 'POST' }); showToast(tr('Machine reachable')); }
        catch (e) { const said = hostKeyErrorWords({ name: v.name || v.host }, e); this._hostStatus[r.id] = { ok: false, error: said, code: e.code || null, at: Date.now() }; showToast(tr('Added, but not reachable: {error}', { error: said }), { type: 'error' }); }
        this._renderMounts();
       } catch (e) {
         if (!err.isConnected) { showToast(e.message || tr('Failed'), { type: 'error' }); return; }
         throw e; // dialog still on screen — let it render the error inline
       }
      }, { id: 'host-add-dialog', onClose: () => this._endSshBlockStep(formCtx) });   // its read: the paste step lives and ends with ITS form
      pasteBtn.onclick = () => this._showSshBlockDialog(formCtx);
    },

    /** B-2ca0 (commit 2): «Paste an ssh config block…» — a step BESIDE Add remote machine (its own id), tied to THAT form (its read:
     *  a second press raises it as it is; a press from another form ends the old step first; the form's close ends it; «Fill the form»
     *  into a form that is gone is refused by its words). The PURE readSshBlock reads the block as it is typed; the step shows what it
     *  understood, field by field with the line each came from, and EVERY line it does not use with why (the other Host blocks of the
     *  paste too); «Fill the form» puts the block's values in the form — the address, its port and jump host (cleared when the block
     *  has none), its key file; a User the block does not name keeps what was typed. Nothing is saved here: the form's own «Add
     *  machine» adds the machine as the form says. */
    _endSshBlockStep(formCtx = null) {
      const st = this._sshBlockStep;
      if (!st || (formCtx && st.formCtx !== formCtx)) return;
      this._sshBlockStep = null;
      try { st.ctx.close(); } catch { /* already gone */ }
    },
    _showSshBlockDialog(formCtx) {
      const title = tr('Paste an ssh config block'), fill = tr('Fill the form');
      const live = (c) => !!c && (typeof c.live !== 'function' || c.live());
      const was = this._sshBlockStep;
      if (was && live(was.ctx)) {
        // one subject: the pasted ssh config block of the one machine being added — the open step is raised as it is
        if (was.formCtx === formCtx) { this._mountsDialog(title, [], fill, async () => {}, { id: 'host-paste-dialog' }); return; }
        this._endSshBlockStep();
      }
      let read = null;
      const pick = () => (read && read.ok ? read.hosts[Number(sel.value)] || read.hosts[0] || null : null);
      const tooBig = () => tr('That is more than one machine’s block — at most {n} characters, {lines} lines. Paste only the Host entry of the machine to add.', { n: SSH_BLOCK_MAX, lines: SSH_BLOCK_LINES });
      // one subject: the pasted ssh config block of the one machine being added
      const ctx = this._mountsDialog(title, [], fill, async (_, { close }) => {
        if (!live(formCtx)) throw new Error(tr('The Add machine form this step fills was closed — nothing was filled. Open Add machine again.'));
        const h = pick();
        if (!h) throw new Error(read && !read.ok ? tooBig() : tr('No Host entry for one machine in what is pasted yet.'));
        const vals = formOf(h);
        const ins = (formCtx && formCtx.inputs) || {};
        // its read: a block that names no key file ends an earlier fill's key-file choice (back to the form's first choice); its delta read: a
        // User an earlier FILL wrote is cleared when this block names none — one the person typed stays
        if (!vals.keyChoice && ins.keyChoice && ins.keyChoice.value === 'file') vals.keyChoice = 'default';
        const prev = (formCtx && formCtx._sshFilled) || {};
        for (const k of ['user', 'host']) if (!(k in vals) && prev[k] && ins[k] && ins[k].value === prev[k]) vals[k] = '';   // follow-up: a refused HostName fills no address
        if (formCtx) formCtx._sshFilled = { ...vals };
        for (const [k, val] of Object.entries(vals)) if (ins[k]) { ins[k].value = val; ins[k].dispatchEvent(new Event('change', { bubbles: true })); }
        if (vals.jump && formCtx && formCtx.body) { const adv = formCtx.body.querySelector('details.mounts-advanced'); if (adv) adv.open = true; }
        if (formCtx && typeof formCtx.applyConds === 'function') formCtx.applyConds();
        this._sshBlockStep = null;
        close();
        showToast(tr('The form is filled from the block — read it, then add the machine.'));
      }, { id: 'host-paste-dialog' });
      if (!ctx || !ctx.body || ctx.raised) return;
      if ([...ctx.body.querySelectorAll('textarea')].some((t) => t.id === 'host-paste-block')) return;   // an open step RAISED as it is (never a second box in it)
      this._sshBlockStep = { ctx, formCtx };
      const hint = document.createElement('p');
      hint.className = 'agents-note';
      hint.textContent = tr('Paste one Host entry as it stands in an ssh config — the block VS Code’s Remote-SSH writes, for example. It is read here; nothing is written to any ssh config.');
      const ta = document.createElement('textarea'); ta.dataset.noDictation = '1';   // a config block names hosts and key paths: never a dictation's context
      ta.id = 'host-paste-block';
      ta.placeholder = '# ~/.ssh/config\nHost gpu-01\n  HostName 10.0.0.5\n  User ubuntu\n  Port 2222\n  IdentityFile ~/.ssh/id_ed25519';
      ta.style.cssText = 'min-height:120px;font-size:11px;font-family:monospace';
      const selRow = document.createElement('label');
      selRow.className = 'mounts-field-hint';
      selRow.textContent = tr('Which machine:') + ' ';
      const sel = document.createElement('select');
      selRow.appendChild(sel);
      selRow.hidden = true;
      const out = document.createElement('div');
      out.className = 'ssh-block-read';
      const WHY = {
        unknown: () => tr('a setting VibeSpace does not read'),
        match: () => tr('a Match block — its settings apply by a condition'),
        include: () => tr('an Include — only what is pasted is read'),
        pattern: () => tr('a Host pattern — it applies to many names, not to one machine'),
        'more-names': () => tr('the Host line’s other names — its first name names the machine'),
        repeat: () => tr('said again — ssh takes the first'),
        'more-keys': () => tr('another key file — one key file is offered'),
        value: () => tr('a value that does not read: a port outside 1–65535, a value starting with “-”, or more than one word'),
        token: () => tr('a %-token or an environment variable — ssh expands it, VibeSpace does not'),
        chain: () => tr('a chain of jump hosts — one jump host only'),
        'identities-no': () => tr('IdentitiesOnly no — VibeSpace offers only the key it is given'),
        'before-host': () => tr('before any Host line — in an ssh config it applies to every host'),
        syntax: () => tr('not a «key value» line'),
        'bad-host': () => tr('a Host whose name starts with “-” — not a machine to add'),
        'jump-none': () => tr('ProxyJump none — no jump host'),
        'identities-alone': () => tr('IdentitiesOnly with no IdentityFile — no key is named, nothing changes'),
        'jump-key': () => tr('the jump host’s key file — the jump connects with this server’s own ssh keys'),
        long: () => tr('a line over 1 024 characters — not read'),
        'jump-unread': () => tr('a jump through a Host of this paste whose address cannot be one jump host — no jump is filled'),
      };
      const LABEL = { name: () => tr('Name'), host: () => tr('Address'), user: () => tr('Username on that machine'), port: () => tr('Port'),
        keyFile: () => tr('Key file on this server'), identitiesOnly: () => tr('Only this key'), jump: () => tr('Jump host') };
      const para = (text, cls) => { const d = document.createElement('div'); d.className = cls || 'mounts-field-hint'; d.textContent = text; return d; };
      const draw = () => {
        read = readSshBlock(ta.value);
        out.replaceChildren();
        if (!read.ok) { selRow.hidden = true; out.append(para(tooBig(), 'cfg-err')); return; }
        // the pick is by POSITION (two entries may share a name), shown with its line
        const opts = read.hosts.map((h, i) => [String(i), tr('{name}, line {n}', { name: h.name, n: h.line })]);
        if ([...sel.options].map((o) => o.value + '\t' + o.textContent).join('\n') !== opts.map((o) => o.join('\t')).join('\n')) {
          const was = sel.value;
          sel.replaceChildren(...opts.map(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; return o; }));
          if (opts.some(([v]) => v === was)) sel.value = was;
        }
        selRow.hidden = opts.length < 2;
        const h = pick();
        if (h) {
          const dl = document.createElement('dl');
          dl.className = 'ssh-block-fields';
          for (const r of confirmRows(h)) {
            const dt = document.createElement('dt'); dt.textContent = LABEL[r.field]();
            const dd = document.createElement('dd');
            dd.textContent = r.value == null ? (r.refused ? tr('its HostName line is not used — type the address in the form') : tr('not in the block — type it in the form')) : r.value === true ? tr('yes — the named key only') : String(r.value);
            if (r.line) dd.appendChild(para(r.via ? tr('{key}, line {n} — the Host {name} of this paste, line {m}', { key: r.from, n: r.line, name: r.via.name, m: r.via.line }) : tr('{key}, line {n}', { key: r.from, n: r.line }), 'mounts-field-hint ssh-block-from'));
            dl.append(dt, dd);
          }
          out.append(dl);
          if (h.fields.keyFile) out.append(para(tr('IdentityFile is a path on this server, the machine VibeSpace runs on — the form checks that it is there.')));
        } else if (ta.value.trim()) out.append(para(tr('No Host entry for one machine in what is pasted yet.')));
        // every line not used: the picked block's and the lines outside any block, each with why; then the OTHER Host entries of the
        // paste, by their lines, under their own heading (its delta read: an entry read as the jump host is used, not «not used»)
        const list = (head, texts) => {
          if (!texts.length) return;
          out.append(para(head, 'mounts-field-hint ssh-block-head'));
          const ul = document.createElement('ul');
          ul.className = 'ssh-block-unused';
          for (const t of texts) { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); }
          out.append(ul);
        };
        const unused = [...(h ? h.notUsed : []), ...read.outside].sort((a, b) => a.line - b.line);
        list(tr('Lines not used: {n}', { n: unused.length }), unused.map((u) => tr('line {n}: {text} — {why}', { n: u.line, text: u.part ? u.part : u.text, why: WHY[u.why] ? WHY[u.why]() : u.why })));
        list(tr('Other Host entries of this paste:'), read.hosts.filter((o) => o !== h).map((o) => (h && h.jumpVia && h.jumpVia.line === o.line
          ? tr('lines {a}–{b}: Host {name} — read as the jump host', { a: o.line, b: o.end, name: o.name })
          : tr('lines {a}–{b}: Host {name} — another machine of this paste', { a: o.line, b: o.end, name: o.name }))));
      };
      ta.addEventListener('input', draw);
      sel.addEventListener('change', draw);
      const err = ctx.body.querySelector('.cfg-err');
      ctx.body.insertBefore(hint, err); ctx.body.insertBefore(ta, err); ctx.body.insertBefore(selRow, err); ctx.body.insertBefore(out, err);
      ta.focus();
    },


    /** lane ui-needs-a-button (machines-1; reader follow-up #0 / #8): «Copy the public key to add» — the key READ from the hub (POST
     *  /api/hosts/:id/public-key/read) and copied; a clipboard that refused shows the key itself in a read-only field to select (the words
     *  point at THAT field); a key the hub cannot read says its cause by code, and «no key» offers the key door (Add machine's
     *  «create a key for VibeSpace» / «paste my own key»). `place(node)` puts the answer on the machine's row. verifier #2: the answer
     *  stays the machine's until its «Dismiss»; verifier #3: «Add it again with a key…» opens THIS machine's form (its fields filled,
     *  the new record replacing it). */
    async _publicKeyDoor(h, target, place) {
      const r = await fetchJson(`/api/hosts/${encodeURIComponent(h.id)}/public-key/read`, { method: 'POST' });
      const k = r && r.ok && Array.isArray(r.keys) && r.keys[0] && r.keys[0].publicKey;
      let shown = null;
      const dismiss = { label: tr('Dismiss'), kind: 'secondary', door: 'dismiss', run: () => { if (shown) shown.remove(); if (this._keyAnswers?.get(h.id) === shown) this._keyAnswers.delete(h.id); } };
      if (!k) {
        const code = (r && r.code) || 'network';
        const doors = code === 'no_key' && this._hostsData ? [{ label: tr('Add it again with a key…'), kind: 'primary', door: 'key-setup', run: () => this._showAddHostDialog(this._hostsData, h) }] : [];
        shown = needLine({ words: publicKeyWhy(code), doors: [...doors, dismiss], tone: 'fail', cls: 'mounts-key-shown' });
        shown.dataset.code = code;
        place(shown);
        return;
      }
      if (await copyText(k)) { showToast(tr('Copied — add it to ~/.ssh/authorized_keys of {target}', { target }), { duration: 6000 }); return; }
      const box = document.createElement('label');
      box.className = 'mounts-key-shown';
      box.dataset.code = 'copy_refused';
      const words = document.createElement('span'); words.className = 'need-words'; words.textContent = tr('Could not copy — select the key in this field and copy it:');
      const field = document.createElement('textarea');
      field.readOnly = true; field.rows = 2; field.value = k; field.className = 'mounts-key-field'; field.spellcheck = false;
      field.onfocus = () => field.select();
      shown = box;
      box.append(words, field, needDoorButton(dismiss));
      place(box);
      try { field.focus(); field.select(); } catch { /* not in a page */ }
    },

    // Shared by "Pair a device" and the machine row's pairing sheet: fill a modal body with the per-OS installer
    // command for a mint result. lane-pairing ①: BOTH urls of every command are the address the user CHOSE
    // (`r.httpBase` + the bundle / installer paths, and `r.dialUrl`) — never location.origin, never a guess.
    _fillPairCommandBody(body, close, r, { regenerated = false, deviceOs = null, allowNow = null } = {}) {
      const httpBase = String(r.httpBase || '').replace(/\/$/, '');
      const dialUrl = String(r.dialUrl || '');
      // The full installer line: bundle + dial URL + BOTH tokens — the hostToken is what the daemon verifies OUR
      // mux hello against; an install without it can dial in but rejects every server command. Per-OS commands:
      // macOS/Linux share the bash installer; Windows gets the PowerShell one (EXPERIMENTAL). The installer
      // CHECKS the dial address before it writes anything (--dial-check) and stops with the reason.
      const CMDS = {
        // verify-r3 B-inst: the tokens in the ENVIRONMENT of the installer's shell — a flag sat in `bash`'s command line,
        // readable by every user of the device (ps / /proc) for the whole install
        mac: `curl -fsSL ${httpBase}/vibespace-device-install.sh | \\\n  VIBESPACE_DIAL_TOKEN=${r.dialToken} \\\n  VIBESPACE_HOST_TOKEN=${r.hostToken} \\\n  bash -s -- \\\n  --bundle-url ${httpBase}/vibespace-device.js \\\n  --dial '${dialUrl}'`,
        linux: `curl -fsSL ${httpBase}/vibespace-device-install.sh | \\\n  VIBESPACE_DIAL_TOKEN=${r.dialToken} \\\n  VIBESPACE_HOST_TOKEN=${r.hostToken} \\\n  bash -s -- \\\n  --bundle-url ${httpBase}/vibespace-device.js \\\n  --dial '${dialUrl}'`,
        win: `& ([scriptblock]::Create((iwr -UseBasicParsing ${httpBase}/vibespace-device-install.ps1).Content)) \`\n  -BundleUrl ${httpBase}/vibespace-device.js \`\n  -Dial '${dialUrl}' \`\n  -DialToken ${r.dialToken} -HostToken ${r.hostToken}`,
      };
      // lane device-allow-flags (design q-042 D5, owner ③): the command carries the device's OWN allow list — ticked below
      // (default: the list the device itself states, else this instance kind's: a cluster's leaves SOCKS / LAN / keyboard
      // & mouse off); the device keeps it, and only running the command again THERE changes it
      let allow = normalize(Array.isArray(allowNow) ? allowNow : Array.isArray(r.allowDefault) ? r.allowDefault : FLAGS);
      let winNoElevate = false; // lane win-input-elevated: the Windows command registers the agent to run as administrator by DEFAULT; this appends -NoElevate for a normal-rights install
      // lane machine-needs-at-pairing pick 3: WHAT THIS DEVICE WILL BE USED FOR — the ticks of step ② (主开发's Q1–Q4: Windows' desktop set
      // and a Mac's screen set ticked; a Mac's Screen Sharing — it listens on the local network — and Linux's xpra unticked)
      const setupOn = { win: { desktop: true }, mac: { mac: true, sharing: false }, linux: { xpra: false } };
      const setupArg = (k) => { const on = Object.keys(setupOn[k]).filter((w) => setupOn[k][w]); return !on.length ? '' : k === 'win' ? ' `\n  -Setup ' + on.join(',') : ' \\\n  --setup ' + on.join(','); };
      const cmdOf = (k) => CMDS[k] + (k === 'win' ? ` \`\n  -Allow ${allowArgOf(allow)}${winNoElevate ? ' `\n  -NoElevate' : ''}` : ` \\\n  --allow ${allowArgOf(allow)}`) + setupArg(k);
      let curOs = null;
      // lane pair-dialog-polish (for 2.369.399 — the owner's screen, 2026-11-13: «你看看这个界面是不是应该优化下»): the sheet leads with
      // what the person DOES — three numbered steps (the system · the command, shown WHOLE, and its Copy · where to run it) — then
      // what they MAY change (the allow list; Windows' rights), then THIS system's install facts under ONE fold. Each tab says its
      // own system's facts and only those; no control stands greyed (a box that sessions holds on is said in words, its box hidden);
      // every box is a house check row (label.dialog-check-row: the box beside its word, the whole row the target, a hint line under
      // the word). The command, the allow flags and the route are as before.
      const OS = {
        mac: {
          need: tr('Nothing to install first: the command brings its own Node if the Mac has none.'), run: tr('Run it in Terminal on the Mac.'),
          starts: tr('It registers a launchd agent: it starts when you log in and restarts if it stops.'), dir: '~/.vibespace',
        },
        linux: {
          need: tr('Needs curl (or wget); Node is installed automatically if the machine has none.'), run: tr('Run it in a terminal on the machine.'),
          starts: tr('It registers a systemd user service: it starts when you log in and restarts if it stops (the installer says whether it also runs while you are logged out). Without systemd it runs until the next reboot — run the command again then.'), dir: '~/.vibespace',
        },
        win: {
          need: tr('Experimental. Node is downloaded automatically if the PC has none.'), run: tr('Run it in PowerShell on the PC.'),
          starts: tr('It registers a scheduled task: it starts, hidden, when you sign in to Windows.'), dir: '%USERPROFILE%\\.vibespace',
        },
      };
      body.innerHTML = '';
      const done = document.createElement('p');
      done.className = 'agents-note device-pair-head';
      done.textContent = r.updatedInPlace
        ? tr('Re-paired "{id}" — the connected device was updated in place; the new pairing takes effect within ~30s. Run the command below only if the dot doesn’t come back:', { id: r.deviceId })
        : (regenerated || r.repair)
          ? (r.holderConnected
            // verify-r2 B8-r2: the holder is DISCONNECTED at the mint (its link was what the retired command kept), never left connected "until its next dial"
            ? tr('A new command for "{id}" — the device that was connected has been disconnected; it holds the previous command, which no longer works. Run this on the device:', { id: r.deviceId })
            : regenerated
              ? tr('A new command for "{id}" — the one you generated before stops working now. Run this on the device:', { id: r.deviceId })
              // verify-r5 A1: "Replace its pairing" from "Pair a device" — the command it replaced was made elsewhere
              : tr('Replaced the pairing of "{id}" — the command it held stops working now. Run this on the device:', { id: r.deviceId }))
          : tr('Paired as "{id}". Put it on the device in four steps:', { id: r.deviceId }); // machine-needs pick 3: step ② «what this device will be used for» made it four
      // ① ② ③ ④ — what the person does, in order
      const steps = document.createElement('ol');
      steps.className = 'device-pair-steps';
      const step = (key, title) => {
        const li = document.createElement('li');
        li.className = 'device-pair-step'; li.dataset.step = key;
        const h = document.createElement('p');
        h.className = 'device-pair-step-title'; h.textContent = title;
        li.appendChild(h); steps.appendChild(li);
        return { li, h };
      };
      const s1 = step('os', tr('Choose the device’s system'));
      const seg = document.createElement('div');
      seg.className = 'device-pair-os';
      s1.li.appendChild(seg);
      // ② WHAT THIS DEVICE WILL BE USED FOR (lane machine-needs-at-pairing pick 3, the owner 2026-11-13: «需要 ffmpeg 之类的事情不能在安装的
      // 时候自动解决吗？» — the place agreed with pair-dialog-polish: between the system and the command, since the tick changes the
      // command). Each thing by name, its source, its size and what it listens on, BEFORE the person copies; nothing here can stop
      // the pairing (law 3). The rows' facts come from the PURE rows (src/ffmpeg-install.js, src/machine-desktop-model.js TIGHTVNC).
      const sN = step('needs', tr('What this device will be used for'));
      const needsRows = document.createElement('div');
      needsRows.className = 'device-pair-needs';
      const needsNote = document.createElement('p');
      needsNote.className = 'agents-note device-pair-needs-note';
      needsNote.textContent = tr('Nothing here can stop the pairing: whatever is not set up keeps its own button in the machine’s windows, and the command’s last lines say what is ready.');
      sN.li.append(needsRows, needsNote);
      const MB = (n) => Math.max(1, Math.round(n / 1e6 * 10) / 10);
      const NEEDS_OF = {
        win: [{ key: 'desktop', word: tr('Its desktop and streaming (recommended)'), hints: [
          tr('{app} ({publisher}, {mb} MB, {licence}) from its release on GitHub ({where}) into {folder}. VibeSpace did not build it; no publisher signs ffmpeg, so its bytes are checked against two fixed SHA-256 fingerprints. It needs no administrator rights (run this command as administrator and it is fetched as administrator), and it listens on nothing.', { app: FFI.FFMPEG.label, publisher: FFI.FFMPEG.publisher, mb: Math.round(MB(FFI.FFMPEG.bytes)), licence: FFI.FFMPEG.licence, where: FFI.FFMPEG.url.replace(/^https:\/\/(github\.com\/[^/]+\/[^/]+)\/.*$/, '$1'), folder: FFI.FFMPEG_FOLDER }), // pick 3g: the release's repository (the asset's whole address is one unbreakable word — a 390 px sheet scrolled sideways; the Get FFmpeg sheet names it whole); pick 3d: what, from where, where it lands, not built by VibeSpace, who runs it
          tr('{app} (tightvnc.com, {mb} MB): Windows asks for administrator rights once and you type its VNC password there; it listens on this PC only (127.0.0.1 and ::1, port 5900).', { app: MDM.TIGHTVNC.label, mb: MB(MDM.TIGHTVNC.bytes) }),
        ] }],
        mac: [
          { key: 'mac', word: tr('Its screen, sound, keys and clicks (recommended)'), hints: [tr('System Settings opens at Screen & System Audio Recording and at Accessibility: switch vibespace-screen on in each. Its screen helper comes from this VibeSpace, or the Command Line Tools installer opens. Nothing listens on the network.')] },
          { key: 'sharing', word: tr('Its whole desktop through macOS Screen Sharing'), hints: [tr('Opens General › Sharing for you to turn Screen Sharing on. macOS’s Screen Sharing listens on the local network (port 5900, your Mac’s sign-in), not only on this Mac.')] },
        ],
        linux: [{ key: 'xpra', word: tr('Desktop apps (xpra 6.x)'), hints: [tr('From the distribution, or from xpra.org: then xpra.org stays an apt source on this machine (its key file checked against a pinned SHA-256) and xpra is held at 6.x. It installs xpra, xterm, xdotool, xauth and xvfb, all under one sudo — it asks for your password once. Each app listens on this machine only.')] }], // pick 3d: what persists (the apt source, the 6.x hold), what is installed, what runs as root
      };
      const drawNeeds = (k) => {
        needsRows.replaceChildren(...NEEDS_OF[k].map((n) => {
          const lab = document.createElement('label');
          lab.className = 'dialog-check-row device-pair-need-row'; lab.dataset.need = n.key;
          const cb = document.createElement('input');
          cb.type = 'checkbox'; cb.checked = !!setupOn[k][n.key];
          cb.onchange = () => { setupOn[k][n.key] = cb.checked; setOs(k); };
          const word = document.createElement('span');
          word.className = 'device-pair-allow-word'; word.textContent = n.word;
          lab.append(cb, word);
          for (const h of n.hints) { const hint = document.createElement('span'); hint.className = 'dialog-check-hint'; hint.textContent = h; lab.append(hint); }
          return lab;
        }));
        // 主开发's Q2: with normal rights, TightVNC alone asks — said above the command
        if (k === 'win' && winNoElevate && setupOn.win.desktop) { const q2 = document.createElement('p'); q2.className = 'agents-note device-pair-need-rights'; q2.textContent = tr('With normal rights, TightVNC alone still asks Windows for administrator rights once.'); needsRows.append(q2); }
        afterSetup.style.display = Object.values(setupOn[k]).some(Boolean) ? '' : 'none';
      };
      const s2 = step('copy', tr('Copy the command'));
      const ta = document.createElement('textarea');
      ta.readOnly = true; ta.className = 'device-pair-cmd'; ta.spellcheck = false; ta.rows = 1;
      const copyRow = document.createElement('div');
      copyRow.className = 'device-pair-copyrow';
      const copy = document.createElement('button');
      copy.className = 'btn-create device-pair-copy';
      const copyState = document.createElement('span');
      copyState.className = 'device-pair-copy-state'; copyState.setAttribute('aria-live', 'polite');
      copyRow.append(copy, copyState);
      s2.li.append(ta, copyRow);
      const s3 = step('run', '');
      const note = document.createElement('p');
      note.className = 'agents-note device-pair-need';
      const after = document.createElement('p');
      after.className = 'agents-note device-pair-after';
      after.textContent = tr('Once it connects, the device shows in Machines with a green dot.');
      const afterSetup = document.createElement('p'); // lane machine-needs-at-pairing pick 3: the run's last lines name what is set up
      afterSetup.className = 'agents-note device-pair-after-setup';
      afterSetup.textContent = tr('Its last lines say what was set up for it and what was not.');
      s3.li.append(note, after, afterSetup);
      // the command shows WHOLE — wrapped, at its own height, never a box that cuts lines off — re-measured when its text or width changes
      const fitCmd = () => { if (!ta.isConnected) return; ta.style.height = 'auto'; ta.style.height = `${ta.scrollHeight + 2}px`; };
      if (typeof ResizeObserver === 'function') {
        let cmdW = 0;
        const ro = new ResizeObserver(() => { if (!ta.isConnected) { ro.disconnect(); return; } if (ta.clientWidth !== cmdW) { cmdW = ta.clientWidth; fitCmd(); } });
        ro.observe(ta);
      }
      // Copy says it copied — only while what it copied is still the command (a tab or a box changes it: «copy it again»)
      let copied = null;
      const paintCopy = () => {
        const same = copied !== null && copied === ta.value;
        copy.textContent = same ? tr('Copied') : tr('Copy command');
        copy.classList.toggle('is-copied', same);
        copyState.textContent = copied !== null && !same ? tr('The command changed — copy it again.') : '';
      };
      copy.onclick = () => { copyText(ta.value); copied = ta.value; showToast(tr('Command copied')); paintCopy(); };
      // lane win-input-elevated: Windows-only — the agent runs as administrator by default (one OS consent at install); a tick to opt out
      const elevWrap = document.createElement('div');
      elevWrap.className = 'device-pair-elev';
      const elevLab = document.createElement('label');
      elevLab.className = 'dialog-check-row device-pair-elev-flag';
      const elevCb = document.createElement('input');
      elevCb.type = 'checkbox';
      elevCb.onchange = () => { winNoElevate = elevCb.checked; if (curOs) setOs(curOs); };
      const elevWord = document.createElement('span');
      elevWord.className = 'device-pair-allow-word'; elevWord.textContent = tr('Install with normal rights (no administrator)');
      const elevHint = document.createElement('span');
      elevHint.className = 'dialog-check-hint';
      elevHint.textContent = tr('By default the agent runs as administrator (Windows asks you to confirm once), so with keyboard & mouse it can also type into windows you opened as administrator.');
      elevLab.append(elevCb, elevWord, elevHint);
      elevWrap.append(elevLab);
      // the rarely needed facts — THIS system's — under one fold
      const more = document.createElement('details');
      more.className = 'device-pair-more';
      const sum = document.createElement('summary');
      sum.textContent = tr('About this install');
      const facts = document.createElement('ul');
      more.append(sum, facts);
      // verify-r4 F7: a paired device's command in ITS OS's form (the OS its daemon states on every dial — the receiver's
      // fact); only a device nobody has heard from yet gets the browser's OS as a guess (the tabs are the choice). The owner
      // opens VibeSpace on Windows: a paired Mac's "new command" was the PowerShell form
      const guessOs = deviceOs || (/Mac/i.test(navigator.platform || '') ? 'mac' : /Win/i.test(navigator.platform || '') ? 'win' : 'linux');
      const chips = {};
      const setOs = (k) => {
        curOs = k; drawNeeds(k); ta.value = cmdOf(k); fitCmd(); paintCopy();
        s3.h.textContent = OS[k].run; note.textContent = OS[k].need;
        elevWrap.style.display = k === 'win' ? '' : 'none';
        facts.replaceChildren(...[OS[k].starts, tr('Everything it installs, including a private Node if the device had none, lives under {dir}; removing that folder removes it all.', { dir: OS[k].dir }), tr('Pairing the same name again replaces its token.'), tr('One machine can pair with several VibeSpace instances — each install keeps its own state.')].map((x) => { const li = document.createElement('li'); li.textContent = x; return li; }));
        for (const [ck, el] of Object.entries(chips)) el.className = ck === k ? 'btn-create' : 'btn-cancel';
      };
      for (const [k, label] of [['mac', 'macOS'], ['linux', 'Linux'], ['win', 'Windows']]) {
        const b = document.createElement('button');
        b.textContent = label; b.onclick = () => setOs(k);
        chips[k] = b; seg.appendChild(b);
      }
      const act2 = document.createElement('div');
      act2.className = 'dialog-actions device-pair-actions';
      const closeBtn = document.createElement('button');
      closeBtn.className = 'btn-cancel'; closeBtn.textContent = tr('Close'); closeBtn.onclick = () => close();
      act2.append(closeBtn);
      // what it may do (the allow list): a box `sessions` brings is ON and not a control — its row says so in words (a conversation
      // runs commands and writes its tools), its box hidden; every item says in plain words what it lets this VibeSpace do there
      const box = document.createElement('fieldset');
      box.className = 'device-pair-allow';
      const lg = document.createElement('legend');
      lg.textContent = tr('What this VibeSpace may do on the device');
      box.appendChild(lg);
      const HINT = {
        run: tr('Run commands, and open apps or a browser there.'),
        files: tr('Write, move and delete files there — reading is always allowed.'),
        sessions: tr('Run conversations and terminals there.'),
        upgrade: tr('Update its agent to a newer version.'),
        socks: tr('Send this VibeSpace’s web traffic out through the device.'),
        lan: tr('Connect to other machines on the device’s network.'),
        input: tr('Type and click on the device’s screen.'),
      };
      const ticks = {}, hints = {};
      const paintTicks = () => {
        const held = new Set(allow.flatMap((f) => IMPLIES[f] || []));
        for (const f of SHOWN) {
          const h = held.has(f);
          ticks[f].checked = allow.includes(f); ticks[f].disabled = h;
          ticks[f].parentElement.classList.toggle('is-held', h);
          hints[f].textContent = h ? tr('On while sessions is ticked — a conversation needs it.') : HINT[f];
        }
      };
      for (const f of SHOWN) {
        const lab = document.createElement('label');
        lab.className = 'dialog-check-row device-pair-allow-flag'; lab.dataset.flag = f;
        const cb = document.createElement('input');
        cb.type = 'checkbox'; cb.dataset.flag = f;
        cb.onchange = () => { allow = normalize(cb.checked ? [...allow, f] : allow.filter((x) => x !== f)); paintTicks(); if (curOs) setOs(curOs); };
        const word = document.createElement('span');
        word.className = 'device-pair-allow-word'; word.textContent = allowWord(f);
        const hint = document.createElement('span');
        hint.className = 'dialog-check-hint device-pair-allow-hint';
        lab.append(cb, word, hint);
        ticks[f] = cb; hints[f] = hint; box.appendChild(lab);
      }
      const allowNote = document.createElement('p');
      allowNote.className = 'agents-note device-pair-allow-note';
      allowNote.textContent = tr('The device keeps this list; only running the command again on the device changes it — this VibeSpace cannot.') + (r.clusterInstance ? ' ' + tr('On a cluster instance SOCKS, LAN and keyboard & mouse start off.') : '');
      box.appendChild(allowNote);
      paintTicks();
      body.append(done, steps, box, elevWrap, more, act2);
      // verify-r5 A1: THIS command can be replaced while it is on screen (another window pressed Generate / Replace, or
      // another user) — the device row's generation moves past the one minted here: said on this sheet, once
      const gen = Number(r.generation) || 0;
      if (gen && r.deviceId) {
        const gone = document.createElement('p');
        gone.className = 'agents-note device-pair-replaced'; gone.style.display = 'none';
        body.insertBefore(gone, steps);
        const genTick = setInterval(() => {
          if (!body.isConnected) { clearInterval(genTick); return; }
          const h2 = (this._hostsData?.hosts || []).find((x) => x && x.deviceId === r.deviceId);
          const d2 = h2 && h2.dial;
          if (d2 && Number(d2.generation) > gen) {
            gone.textContent = tr('This command no longer works — a newer one was generated for "{id}" at {time} (another window, or another user). Use the newest command.', { id: r.deviceId, time: clockOf(Number(d2.tokenMintedAt) || Date.now()) });
            gone.style.display = ''; clearInterval(genTick);
          }
        }, 1000);
      }
      setOs(guessOs);
      ta.onclick = () => ta.select();
    },

    // Pair a NAT'd machine as a dial-out DEVICE (B-e5e7, docs/device-agent.md) — and, with `h`, the machine row's
    // PAIRING SHEET for an existing device (lane-pairing ①②): the ADDRESS the device dials is CHOSEN from what the
    // server can name for itself (GET /api/device/dial-addresses), and the token is minted ONLY by the button
    // ("Create pairing" / "Generate a new command") — opening this never rotates anything (the owner's Mac: every
    // re-open minted a new token and the device kept dialing with the old one). Machines you can ssh into never
    // need this — Add machine installs the agent over ssh at first use.
    async _showDevicePairDialog(h = null) {
      const existing = !!(h && h.deviceId);
      const { body, close, raised, ready, live } = createModalShell({ id: 'device-pair-dialog', key: h ? h.id : 'new', title: existing ? tr('Pairing command — "{name}"', { name: h.name }) : tr('Pair a device'), bodyClass: 'device-pair-body', escapeToClose: true, kind: 'form' });
      if (raised) return;   // raised: the same subject's form, as it was
      if (existing) {
        // the sheet's head: the device's dial state, so the user sees whether the OLD command ever worked
        const stp = document.createElement('p');
        const rs = dialRowState(h);
        stp.className = 'agents-note device-pair-state';
        stp.dataset.dialState = rs.state;
        stp.textContent = dialStateText(rs);
        body.appendChild(stp);
      }
      if (this._hostsHeld) {   // the B-f276 remainder's cure: the hold is said before the button — the route refuses a pairing while it lasts
        const hn = document.createElement('p');
        hn.className = 'agents-note device-pair-held';
        hn.textContent = tr('VibeSpace cannot read its paired machines right now — pairing waits until it can (it reads them again by itself).');   // its read r2 (N15): the dialog's own words
        body.appendChild(hn);
      }
      if (!existing) {
        const note = document.createElement('p');
        note.className = 'agents-note';
        note.textContent = tr('For machines you can’t ssh into (a laptop, a Mac at home): the device dials OUT to this instance over a websocket, so it works behind NAT with nothing to expose. Nothing to install first — the installer brings its own Node when the machine has none.');
        const note2 = document.createElement('p');
        note2.className = 'agents-note';
        note2.textContent = tr('Re-running the command on the device REPLACES its pairing with this instance. Pairing the same device with several VibeSpace instances is fine — each instance gets its own daemon on the device.');
        body.append(note, note2);
      }
      // verify-r1 B8: while a device is dialed in, the user CHOOSES whether the new command is handed to it over its
      // link (a device they trust: a new address) or whether whoever holds the previous command is locked out (the
      // default — a rotation is also how a leaked command is retired)
      let keepBox = null, keepLbl = null, keepNote = null;
      const keepSince = existing && h.dial ? (h.dial.lastConnectAt ?? null) : null; // verify-r6 P1: the link this sheet shows
      if (existing && (h.online || h.dialLive) && !dialLinkRefused(h)) { // lane lg-remote-hardening (主开发 00:36Z small 5): a refused link carries nothing
        keepLbl = document.createElement('label');
        keepLbl.className = 'device-pair-keep';
        keepBox = document.createElement('input'); keepBox.type = 'checkbox'; keepBox.checked = false;
        const keepTxt = document.createElement('span');
        keepTxt.textContent = tr('Send the new command to the connected device over its link (it keeps working without running anything)');
        keepLbl.append(keepBox, keepTxt);
        keepNote = document.createElement('p');
        keepNote.className = 'agents-note';
        keepNote.textContent = tr('Unchecked: the connected device is disconnected now and its command stops working — run the new command on the device yourself.');
        body.append(keepLbl, keepNote);
      } else if (existing) {
        // verify-r4 F8: a device NOT dialed in hears what Generate does to it before the button, not after
        const cons = generateConsequenceText(h);
        if (cons) { const cn = document.createElement('p'); cn.className = 'agents-note device-pair-consequence'; cn.textContent = cons; body.append(cn); }
      }
      let inp = null, nameNote = null, willBe = null;
      if (!existing) {
        const label = document.createElement('label');
        label.textContent = tr('Device name');
        inp = document.createElement('input');
        inp.type = 'text'; inp.placeholder = 'my-mac'; inp.maxLength = 32; inp.className = 'device-pair-name';
        // verify-r4 F6: a name that is ALREADY paired is a replacement, said BEFORE the button (the route re-pairs it: the
        // token rotates, the device on the old command is disconnected, its record + lists go to whatever runs the new one)
        nameNote = document.createElement('p');
        nameNote.className = 'agents-note device-pair-exists';
        nameNote.style.display = 'none';
        // verify-r5 A2: what the typed name BECOMES (the rule keeps letters, digits, - and _): "办公室Mac" is paired as "Mac"
        willBe = document.createElement('p');
        willBe.className = 'agents-note device-pair-willbe';
        willBe.style.display = 'none';
        body.append(label, inp, willBe, nameNote);
      }
      const pickHost = document.createElement('div');
      pickHost.className = 'device-pair-addr';
      pickHost.textContent = tr('Loading addresses…');
      const hint = document.createElement('p');
      hint.className = 'agents-note device-pair-hint';
      hint.textContent = tr('The device checks the chosen address before it installs anything and stops with the reason if it cannot reach it — pick the one its network can see.');
      const err = document.createElement('div');
      err.className = 'device-pair-err';
      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      const cancel = document.createElement('button');
      cancel.className = 'btn-cancel'; cancel.textContent = tr('Cancel'); cancel.onclick = () => close();
      const go = document.createElement('button');
      go.className = 'btn-create device-pair-go';
      const goWord = existing ? tr('Generate a new command') : tr('Create pairing');
      go.textContent = goWord; go.disabled = true;
      actions.append(cancel, go);
      // verify-r5 A1: what the ROUTE said about this name (a 409 already_paired: the list here lagged — another window or
      // user paired it a moment ago) counts until the name is edited
      let raced = null;
      // verify-r6 P3: what the USER was shown when they last acted — the label their own typing (or the route's own
      // answer) produced. The 1 s tick below also re-labels the button (another window paired this name meanwhile),
      // and a press landing right after that flip read "Replace its pairing" off the live label — a click aimed at
      // "Create pairing" replaced another window's fresh pairing. The tick never upgrades a press to a replace: a
      // press it has not been shown is sent as `new`, and the route's 409 already_paired then says so
      let seenReplace = false;
      const syncName = (source = 'input') => {
        if (!inp || !nameNote) return;
        const shown = pairNameShown(inp.value);
        if (willBe) {
          willBe.textContent = shown.empty ? tr('This name has no letters, digits, - or _ — it will be paired under a random name (dev-…).')
            : shown.reduced ? tr('It will be paired as "{id}" — a device name keeps only letters, digits, - and _.', { id: shown.id }) : '';
          willBe.style.display = willBe.textContent ? '' : 'none';
        }
        const v0 = pairNameVerdict(inp.value, this._hostsData?.hosts || []);
        const v = !v0.exists && raced && raced.deviceId === v0.deviceId ? { ...v0, exists: true, online: raced.online, name: raced.deviceId } : v0;
        // verify-r5 A3: a name that differs from a paired one only by case is refused by the route — said here first
        nameNote.style.display = v.exists || v.caseTwin ? '' : 'none';
        nameNote.textContent = v.caseTwin && !v.exists ? tr('"{name}" differs from the paired device "{twin}" only in upper / lower case — VibeSpace treats them as one name. Pick another name, or give "{twin}" a new command from the pairing icon on its row.', { name: v.deviceId, twin: v.caseTwin })
          : !v.exists ? '' : v.online
          ? tr('"{name}" is already paired and connected. Creating replaces its pairing: that device is disconnected now and its command stops working. To give it a new command instead, use the pairing icon on its row.', { name: v.name })
          : tr('"{name}" is already paired. Creating replaces its pairing: the command it holds stops working. To give it a new command instead, use the pairing icon on its row.', { name: v.name });
        if (go.textContent === goWord || go.textContent === tr('Replace its pairing')) go.textContent = v.exists ? tr('Replace its pairing') : goWord;
        if (source !== 'tick') seenReplace = go.textContent === tr('Replace its pairing');
      };
      if (inp) inp.addEventListener('input', syncName);
      // verify-r5 A1: the note follows the machine list while the dialog is open — a second window pairing this name, or
      // the device coming online, changes what Create does (the note was judged once, at the keystroke)
      const nameTick = inp ? setInterval(() => { if (!live() || !body.contains(inp)) { clearInterval(nameTick); return; } syncName('tick'); }, 1000) : null;   // r4: live() — a queued sheet's body is detached, not closed (its field still in it)
      body.append(pickHost, hint, err, actions);
      if (inp) ready.then((s) => { if (s) setTimeout(() => inp.focus(), 50); });   // once it opens (r4: a queued form waits behind the open one's ask)
      let picker = null;
      try {
        const a = await api(`/api/device/dial-addresses?device=${encodeURIComponent(existing ? h.deviceId : 'DEVICE')}`);
        picker = dialAddressPicker({ candidates: a.candidates || [], relayPublishable: !!a.relayPublishable, relayLeftOut: a.relayLeftOut || null, listen: a.listen || null, deviceId: existing ? h.deviceId : 'DEVICE', dial: existing ? (h.dial || {}) : null, online: !!(existing && (h.online || h.dialLive)), onChange: () => { err.textContent = ''; } }); // naive-user N-sheet: the device's own address checked (verify-r4 F1: as the device states it; the tense = the link's)
        pickHost.textContent = '';
        pickHost.appendChild(picker.el);
        go.disabled = false;
      } catch (e) {
        pickHost.textContent = tr('Could not list this server’s addresses: {why}', { why: e.message || '' });
        showToast(tr('Could not list this server’s addresses: {why}', { why: e.message || '' }), { type: 'error' });
      }
      const pair = async () => {
        if (!picker || go.disabled) return;
        const v = picker.value();
        if (v.error) { err.textContent = v.error; return; }
        const name = existing ? h.deviceId : (deviceIdOf(inp.value) || undefined); // THE one name rule (the route's)
        // verify-r5 A1: the dialog says what it EXPECTS (read before the button's label changes) — the route refuses a
        // "new" pairing under a name that is paired NOW (409 already_paired) instead of silently replacing it
        const expect = existing || seenReplace ? 'existing' : 'new'; // verify-r6 P3: what the user was SHOWN, never the tick's flip
        go.disabled = true; go.textContent = v.viaRelay ? tr('Publishing to relay…') : tr('Pairing…');
        try {
          // verify-r6 P1: a requested push names the link this sheet showed (its lastConnectAt) — a link that is gone or is
          // another one is refused by name, nothing minted
          const keep = !!(keepBox && keepBox.checked);
          const r = await api('/api/device/dial-pair', { method: 'POST', body: JSON.stringify({ deviceId: name, base: v.base, viaRelay: !!v.viaRelay, updateInPlace: keep, ...(keep ? { keepLinkSince: keepSince } : {}), expect }) });
          if (nameTick) clearInterval(nameTick);
          this._fillPairCommandBody(body, close, r, { regenerated: existing, deviceOs: existing ? commandOsOf(h.dial && h.dial.lastAccept && h.dial.lastAccept.platform) : null, allowNow: existing && h.devicePolicy && h.devicePolicy.source === 'install' ? h.devicePolicy.allow : null }); // lane device-allow-flags: a re-pair keeps the device's own list
        } catch (e) {
          go.disabled = false; go.textContent = goWord;
          if (e && e.code === 'already_paired') raced = { deviceId: name, online: !!(e.body && e.body.online) };
          if (e && e.code === 'not_paired') raced = null;
          // verify-r6 P1: the device is gone — the keep-its-link choice no longer exists on this sheet (the next press is
          // the plain rotation the message just described)
          if (e && e.code === 'link_gone' && keepLbl) { keepBox.checked = false; keepLbl.style.display = 'none'; if (keepNote) keepNote.style.display = 'none'; }
          syncName('route'); // the route's answer is SHOWN to the user (the message below) — it counts as seen
          const msg = e && e.code === 'hosts-unread' ? tr('VibeSpace cannot read its paired machines right now — nothing was paired or changed. Try again in a few minutes (it reads them again by itself).')
            : e && e.code === 'bad_base' ? tr('That is not an address VibeSpace can dial')
            : e && e.code === 'publish_no_sign_in' ? relayNoSignInText()
            : e && e.code === 'already_paired' ? tr('"{name}" was paired a moment ago — in another window, or by another user. Nothing was created. To replace that pairing, press "Replace its pairing".', { name })
            : e && e.code === 'name_case_taken' ? tr('"{name}" differs from the paired device "{twin}" only in upper / lower case — VibeSpace treats them as one name. Pick another name, or give "{twin}" a new command from the pairing icon on its row.', { name, twin: (e.body && e.body.twin) || '' })
            // verify-r6 P1: the link the owner asked to keep is gone / is another one — nothing was minted
            // verify-r6 P2: the device this sheet was for was removed while it was open — nothing re-created
            : e && e.code === 'not_paired' ? tr('"{name}" is no longer paired (it was removed — in another window, or by another user). Nothing was created. To pair a device under this name, use "Pair a device".', { name })
            : e && e.code === 'link_gone' ? tr('"{name}" is no longer connected, so its new command cannot be sent over its link — nothing was changed. Press the button again to make a new command you run on the device yourself (the one it holds stops working).', { name })
            : e && e.code === 'link_changed' ? tr('"{name}" reconnected after this sheet opened (or another device dialed in under its name) — nothing was changed. Close this sheet and open it again to see what is connected now.', { name })
            : ((e && e.message) || tr('pairing failed'));
          err.textContent = msg;
          showToast(msg, { type: 'error' });
        }
      };
      go.onclick = pair;
      if (inp) inp.onkeydown = (e) => { if (enterSubmits(e)) pair(); };
    },

    // B-6640: upgrade an ssh machine to a dial-out device (or roll it back).
    async _showGraduateDialog(h) {
      const { body, close, raised } = createModalShell({ id: 'dialout-dialog', key: h.id, title: h.graduated ? tr('Dial-out — "{name}"', { name: h.name }) : tr('Upgrade "{name}" to dial-out', { name: h.name }), bodyClass: 'mounts-dialog-body', escapeToClose: true, kind: 'form' });
      if (raised) return;   // raised: the same subject's form, as it was
      if (h.graduated) {
        const st = document.createElement('div'); st.className = 'tiny'; st.style.marginBottom = '10px';
        st.innerHTML = h.dialLive && dialLinkRefused(h)
          ? tr('The daemon on this machine is <b>dialed in, but its link is refused</b> — ops fall back to ssh until it is let in; the machine\'s row says why and what to do.') // small (4)
          : h.dialLive
          ? tr('The daemon on this machine is <b>dialing in</b> — data-plane ops (files, discovery, transcripts) ride that ws link instead of ssh. ssh stays as the rescue channel.')
          : tr('The daemon is installed but <b>not currently dialed in</b> — ops fall back to ssh until it reconnects (it retries from the machine side).');
        body.appendChild(st);
        // lane ui-needs-a-button (machines-27): not dialed in ⇒ the repair is the primary (the install form again, on this machine:
        // POST graduate-dial re-installs an ssh machine's daemon); the removal stays, a secondary danger
        if (!h.dialLive) {
          const re = document.createElement('button'); re.className = 'btn-create'; re.dataset.door = 'dial-reinstall'; re.textContent = tr('Reinstall…');
          re.onclick = () => { close(); this._showGraduateDialog({ ...h, graduated: false }); };
          body.appendChild(re);
        }
        // B-a40d's second place (主开发 r8747 (5) / r8749): BEFORE the press — the conversations the machine's agent holds stop with it, said first
        const nConv = Number(h.agentConversations) || 0;
        if (nConv > 0) { const wn = document.createElement('div'); wn.className = 'tiny'; wn.dataset.door = 'dial-remove-stops'; wn.style.cssText = 'margin:0 0 8px;color:var(--warn-text)'; wn.textContent = tr('Removing dial-out stops the {n} conversation(s) running on "{name}" through it.', { n: nConv, name: h.name }); body.appendChild(wn); }
        const rm = document.createElement('button'); rm.className = h.dialLive ? 'btn-create danger' : 'btn-cancel danger'; rm.textContent = tr('Remove dial-out (keep the ssh machine)');
        rm.onclick = async () => {
          rm.disabled = true; rm.textContent = tr('Removing…');
          try { const r = await fetchJson(`/api/hosts/${h.id}/graduate-dial`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ remove: true }) }); // lane lg-remote-hardening (主开发 01:11Z small 3): its not-saved answer worded here, by its code
            const unsaved = !!r && r.code === 'not_durable';   // done here, its record not on the disk: what became of the agent over there is said all the same (row B-574d (c))
            if (unsaved) { showToast(tr('Dial-out is removed from "{name}", but the change is not saved yet — VibeSpace keeps trying; if the hub restarts first, the machine shows its dial-out again.', { name: h.name }), { type: 'warn', duration: 12000 }); }
            if (!r) throw new Error(tr('server unreachable'));
            if (r?.error && !unsaved) throw new Error(r.error);
            // r8749: what the ONE run did on the machine (the route's `teardown`) — the success words only for a clean run
            const td = r.teardown;
            if (td === 'skipped' || (td && (td.outcome === 'not-run' || td.outcome === 'refused'))) showToast(tr('The removal did not run on "{name}" — its agent may still run there.', { name: h.name }), { type: 'warn', duration: 15000 });
            else if (td && td.outcome === 'not-reached') showToast(tr('The removal did not reach "{name}": no connection to it could be made, so nothing was done there — its agent may still run there.', { name: h.name }), { type: 'warn', duration: 15000 });   // r8930 (1): the connection itself failed — the text never arrived
            else if (td && td.outcome === 'not-confirmed') showToast(tr('The removal on "{name}" is not confirmed: it may still be running there — check that machine before you pair it again.', { name: h.name }), { type: 'warn', duration: 15000 });   // r8804 (2): the text was sent, no end line came back
            else if (td && td.outcome === 'kept') {   // r8804 (d): the numbers to end by hand are only those the run SHOWED to be VibeSpace's (td.ask)
              const ask = (Array.isArray(td.ask) ? td.ask : []).filter((x) => Number.isInteger(x) && x > 1).slice(0, 8);
              if (ask.length) showToast(tr('Dial-out removed from "{name}", but its folder on that machine was kept: {n} process(es) VibeSpace started there may still run ({pids}) — end them on that machine.', { name: h.name, n: ask.length, pids: ask.join(', ') }), { type: 'warn', duration: 15000 });
              else if (!(Number(td.nleft) > 0) && !/^left-/.test(String(td.agent || ''))) showToast(tr('Dial-out removed from "{name}", but its folder on that machine could not be removed — remove it there by hand.', { name: h.name }), { type: 'warn', duration: 15000 });   // its own deadline came before the removal, nothing left running
              else showToast(tr('Dial-out removed from "{name}", but its folder on that machine was kept: something there may still run that could not be shown to belong to VibeSpace — check that machine.', { name: h.name }), { type: 'warn', duration: 15000 });
            }
            else if (td && td.outcome === 'done' && !td.clean) showToast(tr('Dial-out removed from "{name}", but its folder on that machine could not be removed — remove it there by hand.', { name: h.name }), { type: 'warn', duration: 15000 });
            else if (!unsaved) showToast(tr('Dial-out removed — "{name}" is a plain ssh machine again', { name: h.name }));
            close(); this._refresh?.();
          } catch (e) { rm.disabled = false; rm.textContent = tr('Remove dial-out (keep the ssh machine)'); showToast(e.message, { type: 'error' }); }
        };
        body.appendChild(rm);
        return;
      }
      const info = document.createElement('div'); info.className = 'tiny'; info.style.marginBottom = '10px';
      // lane ui-plain-words machines-25: what it does in plain words (no markup); the mechanics fold under it
      info.textContent = tr('Installs a VibeSpace service on the machine that connects back to this VibeSpace, so its files and conversations stop going through ssh. ssh stays as the way in to set it up or fix it, and you can remove this anytime.');
      info.appendChild(techFold([tr('The service dials this instance over a WebSocket; every file, discovery and transcript op then uses that link — no ssh banner hang, no ControlMaster staleness, no child process per op.')]));
      body.appendChild(info);
      // lane-pairing ①: the SAME address list as the pairing dialog (the machine dials the address chosen here; the
      // server's ssh-side curl precheck stays — it is this path's twin of the device's --dial-check)
      const pickHost = document.createElement('div'); pickHost.className = 'device-pair-addr'; pickHost.textContent = tr('Loading addresses…');
      body.appendChild(pickHost);
      let picker = null;
      api(`/api/device/dial-addresses?device=${encodeURIComponent(h.deviceId || ('grad-' + h.id))}`).then((a) => {
        picker = dialAddressPicker({ candidates: a.candidates || [], relayPublishable: !!a.relayPublishable, relayLeftOut: a.relayLeftOut || null, listen: a.listen || null, deviceId: h.deviceId || ('grad-' + h.id), dial: h.dial || null, online: !!h.dialLive });
        pickHost.textContent = ''; pickHost.appendChild(picker.el);
      }).catch((e) => { pickHost.textContent = tr('Could not list this server’s addresses: {why}', { why: e.message || '' }); });
      const err = document.createElement('div'); err.className = 'tiny device-pair-err'; err.style.margin = '6px 0'; body.appendChild(err);
      const go = document.createElement('button'); go.className = 'btn-create'; go.textContent = tr('Upgrade to dial-out');
      go.onclick = async () => {
        const v = picker ? picker.value() : { error: tr('Loading addresses…') };
        if (v.error) { err.textContent = v.error; return; }
        err.textContent = ''; go.disabled = true; go.textContent = tr('Installing on the machine…');
        try {
          const viaRelay = !!v.viaRelay;
          const r = await api(`/api/hosts/${h.id}/graduate-dial`, { method: 'POST', body: JSON.stringify({ base: v.base, viaRelay }) });
          if (r?.error) throw new Error(r.error);
          showToast(r.dialedIn ? tr('"{name}" upgraded — dial link is live', { name: h.name }) : tr('"{name}" installed — waiting for it to dial in', { name: h.name })); close(); this._refresh?.();
        } catch (e) { go.disabled = false; go.textContent = tr('Upgrade to dial-out'); const why = e && e.code === 'publish_no_sign_in' ? relayNoSignInText() : e.message; if (!err.isConnected) showToast(why, { type: 'error' }); else err.textContent = why; }
      };
      body.appendChild(go);
    },

    // lane lg-remote-hardening (B-7f0b, q-042 D6): THE HOST-KEY PIN of an ssh machine — what is pinned, what the machine
    // shows now, pin it / remove the pin. The person compares the fingerprint with the machine's own (the recipe is shown);
    // the hub pins only a key the machine shows again at that moment (src/hosts.js pinHostKeys).
    /** B-7f0b (r1220 (2)): ONE press pins the key this hub already trusts for a machine (POST …/host-keys/known). → { kind:
     *  'pinned' | 'unknown' (no certain key: the hub trusts none for it, or ssh files it under its configuration's name — a single
     *  press opens the Host key… dialog's scan-and-confirm) | 'failed', words } (r1602: «Pin all N» names each one's words) */
    async _pinKnown(h, { one = false } = {}) {
      try {
        const r = await api(`/api/hosts/${encodeURIComponent(h.id)}/host-keys/known`, { method: 'POST' });
        // r3873 (2): the machine pinned as at the release; a jump host this press could not pin with certainty is SAID (its chip stays)
        const left = r && r.hopLeft ? tr('{name}: pinned to the key this hub already trusts. Its jump host {jump} is not pinned yet — check the key it shows now in Remote → {name} → Host key…', { name: h.name, jump: (r.jumpPin && r.jumpPin.host) || '' }) : '';
        if (one) { showToast(left || tr('{name}: pinned to the key this hub already trusts.', { name: h.name })); this._renderMounts(); }
        return { kind: 'pinned', words: left };
      } catch (e) {
        const scan = !!e && ['host-key-not-known', 'host-key-via-config', 'host-key-known-too-big', 'host-key-known-unreadable', 'host-key-jump-unchecked'].includes(e.code);   // no certain key from this hub ⇒ the scan-and-confirm
        const hopNk = e && e.code === 'host-key-not-known' && e.body && e.body.params && e.body.params.jump;   // r3431: the hop had no known line
        const words = e && e.code === 'host-key-not-known' ? (hopNk ? tr('This hub trusts no key for {name}\'s jump host yet — check the key it shows now.', { name: h.name }) : tr('This hub trusts no key for {name} yet — check the key it shows now.', { name: h.name })) : (hostKeyErrorWords(h, e) || tr('Failed'));
        if (one) { showToast(words, scan ? {} : { type: 'error' }); if (scan) this._showHostKeyDialog(h, { scanNow: true }); }
        return { kind: scan ? 'unknown' : 'failed', words };
      }
    },

    async _showHostKeyDialog(h, { scanNow = false, done = null } = {}) {
      // the reader of unit 3 (a must): an item's jump hands {id, name} — the dialog draws from the machine's WHOLE record (its
      // transport, its device key, a refusal), so a partial one is read from the hosts route first (fresh, never this tab's cache)
      if (h && h.id && h.transport === undefined) { try { h = ((await api('/api/hosts')).hosts || []).find((x) => x.id === h.id) || h; } catch { } }
      const { body, close, raised } = createModalShell({ id: 'host-key-dialog', key: h.id, title: tr('Host key of "{name}"', { name: h.name }), bodyClass: 'mounts-dialog-body', escapeToClose: true, kind: 'form', minWidth: '420px', onClose: () => { try { done?.(); } catch { } } });
      if (raised) { try { done?.(); } catch { } return; }   // raised: the same subject's form, as it was
      const url = `/api/hosts/${encodeURIComponent(h.id)}/host-keys`;
      const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
      const typeWord = (t) => String(t || '').replace(/^ssh-|^ecdsa-sha2-|@openssh\.com$/g, '').toUpperCase();
      const row = (k, mark) => { const d = el('div', 'host-key-row'); d.append(el('code', 'host-key-fp', `${typeWord(k.type)} ${k.fp}`)); if (mark) d.append(el('span', 'host-key-mark ' + mark.cls, mark.text)); return d; };
      const btn = (text, cls, fn) => { const b = el('button', cls, text); b.onclick = async () => { b.disabled = true; try { await fn(); } catch (e) { showToast(hostKeyErrorWords(h, e) || tr('Failed'), { type: 'error' }); } finally { b.disabled = false; } }; return b; };
      // 主开发 r11789 / r11790 (row B-ae8c): THE MACHINE'S ID — the word every journal line names this machine by — the dialog's FIRST
      // line, read only, copied with the conversation properties' own control (src/lib/session-props.js row(): click to copy)
      { const idRow = el('div', 'session-detail-row host-key-id'); idRow.append(el('span', 'session-detail-label', tr('ID')));
        const idv = el('span', 'session-detail-value session-detail-copyable', String(h.id || '')); idv.dataset.tip = tr('Click to copy');
        idv.onclick = () => { copyText(String(h.id || '')); idv.dataset.tip = tr('Copied!'); setTimeout(() => { idv.dataset.tip = tr('Click to copy'); }, 900); };
        idRow.append(idv); body.append(idRow); }
      const isDialRow = h.transport === 'dial';
      // lane lg-remote-hardening (D3): the DEVICE key its agent proves — pinned at its first proof, refused when it changed
      const deviceSection = () => {
        const dk = h.deviceKey, dr = h.deviceKeyRefused;
        body.append(el('p', 'agents-note', dk && dk.fp ? tr('Device key: {fp}, pinned at its first connection.', { fp: dk.fp }) : tr('Device key: not pinned yet — its agent proves one at its next connection after it updates.')));
        const hubSide = dr && /^hub[-_]/.test(dr.code || '');
        if (dr && !hubSide) body.append(row({ type: '', fp: dr.fp || '—' }, { cls: 'host-key-diff', text: dr.code === 'device-key-missing' ? tr('Refused: its agent proved no key.') : tr('Refused: its agent showed another key.') }));
        // D3 half b: the machine refused THIS hub's key — its door is pairing again; a hub that lost its key makes a new one first
        // must B (主开发's verdict of 2026-11-18): the door is on THIS row's road — a dialed device pairs again; an ssh machine is let
        // pin this hub's key again over ssh (DELETE /api/hosts/:id/hub-pin)
        // lane lg-remote-hardening (the third read): «Let it pin this hub's key» for a mismatch on an ssh road, and for any of a plain ssh row's own pin refusals
        if (hubSide && !isDialRow && (dr.code === 'hub-key-mismatch' || (/^hub-/.test(dr.code || '') && pairingDoorOf(h) === 'none'))) { body.append(el('p', 'agents-note host-key-diff', tr("This machine refused this hub's key: it pins the key of the hub it was set up with. If that is this hub, let it pin this hub's key again (VibeSpace removes the old pin over ssh)."))); const a = el('div', 'dialog-actions'); a.append(btn(tr("Let it pin this hub's key"), 'btn-create', async () => { if (!(await showConfirmDialog({ title: tr("Let {name} pin this hub's key?", { name: h.name }), message: tr("Do this only if {name} was set up with this hub. It then trusts this hub's current key.", { name: h.name }), confirmText: tr("Let it pin this hub's key") }))) return; await api(`/api/hosts/${encodeURIComponent(h.id)}/hub-pin`, { method: 'DELETE' }); showToast(tr("It pins this hub's key at its next connection")); h.deviceKeyRefused = null; h.hubPinned = null; this._renderMounts(); close(); })); body.append(a); }
        else if (hubSide) body.append(el('p', 'agents-note host-key-diff', dr.code === 'hub_identity_lost' ? tr('This hub lost its own key, and this machine pins it. Make a new hub key, then pair every machine again.') : dr.code === 'hub_identity_unavailable' ? tr('This hub could not read its own key to prove it to this machine. Its link is refused until it can; it is read again when this machine next greets the hub (at most every five minutes). Check that VibeSpace can read its own key file (its owner, its permissions, the storage it is on).') : isDialRow ? tr('This machine refused this hub\'s key: it pins the hub it was paired with. If that is this hub, pair it again (Pairing command…).') : tr('This machine refused this hub\'s proof of its key. Make a new pairing: Dial-out → Remove dial-out, then Upgrade to dial-out.'))); // lane lg-remote-hardening (the third read): the doors THIS row draws
        if (dr && dr.code === 'hub_identity_lost') { const a = el('div', 'dialog-actions'); a.append(btn(tr('Make a new hub key'), 'btn-create', async () => { if (!(await showConfirmDialog({ title: tr('Make a new hub key?'), message: tr('Every machine that pinned the old key refuses this hub until it is paired again.'), confirmText: tr('Make a new hub key'), danger: true }))) return; await api('/api/hosts/hub-identity/renew', { method: 'POST' }); showToast(tr('A new hub key was made — pair each machine again')); this._renderMounts(); close(); })); body.append(a); }
        if (!dk && h.deviceKeyForgotAt) { body.append(el('p', 'agents-note', tr('Device key forgotten: the next agent that proves a key is pinned, and one that proves none is refused. An agent that cannot prove one can be let in without a key.'))); const a = el('div', 'dialog-actions'); a.append(btn(tr('Let in without a key'), 'btn-cancel', async () => { await api(`/api/hosts/${encodeURIComponent(h.id)}/device-key?unproven=1`, { method: 'DELETE' }); showToast(tr('Let in without a key')); h.deviceKeyForgotAt = null; h.deviceKeyRefused = null; this._renderMounts(); close(); })); body.append(a); }
        if (dk) { const a = el('div', 'dialog-actions'); a.append(btn(tr('Forget the device key'), 'btn-cancel', async () => { await api(`/api/hosts/${encodeURIComponent(h.id)}/device-key`, { method: 'DELETE' }); showToast(tr('Device key forgotten')); h.deviceKey = null; h.deviceKeyRefused = null; this._renderMounts(); close(); })); body.append(a); }
      };
      if (isDialRow) { deviceSection(); const a = el('div', 'dialog-actions'); a.append(btn(tr('Close'), 'btn-cancel', async () => close())); body.append(a); return; }
      const draw = (v) => {
        body.textContent = '';
        if (h.deviceKey || h.deviceKeyRefused || h.deviceKeyForgotAt) deviceSection(); // a forgotten key's ask and its «Let in without a key» show on every row
        const pinned = !!(v.hostKeys && v.hostKeys.length);
        const isPinned = (k) => pinned && v.hostKeys.some((p) => p.fp === k.fp);
        body.append(el('p', 'agents-note', pinned ? tr('Pinned: VibeSpace connects to {name} only while it shows this key.', { name: h.name }) : tr('Not pinned: VibeSpace trusts the key {name} showed the first time it connected.', { name: h.name })));
        if (pinned) for (const k of v.hostKeys) body.append(row(k));
        if (v.seen) {
          body.append(el('p', 'agents-note', tr('{name} shows now:', { name: h.name })));
          for (const k of v.seen) body.append(row(k, pinned ? (isPinned(k) ? { cls: 'host-key-same', text: tr('the pinned key') } : { cls: 'host-key-diff', text: tr('not the pinned key') }) : null));
          body.append(el('p', 'agents-note', tr('Compare it with the key on the machine itself (its command is below).')));
          { const f = techFold([tr('On the machine: ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub')], { mono: true }); if (f) body.append(f); }
        }
        // r3431 (B-7f0b's remainder): the machine's JUMP HOST — its pin, what it shows now; ONE press pins both shown keys
        const j = v.jumpPin || null;   // r3688: the hop's view under its own name (the record's `jump` stays its string)
        const jPinned = !!(j && j.hostKeys && j.hostKeys.length);
        const jIsPinned = (k) => jPinned && j.hostKeys.some((p) => p.fp === k.fp);
        if (v.seenWhy) { body.append(el('p', 'agents-note host-key-diff', tr('{name} did not answer, so its own key could not be read now.', { name: h.name }))); const f = techFold([v.seenWhy], { mono: true }); if (f) body.append(f); }
        if (j) {
          body.append(el('p', 'agents-note', jPinned ? tr('Its jump host {jump} is pinned: VibeSpace reaches {name} through it only while it shows this key.', { jump: j.host, name: h.name }) : tr('Its jump host {jump} is not pinned: VibeSpace trusts the key it showed the first time it connected.', { jump: j.host })));
          if (jPinned) for (const k of j.hostKeys) body.append(row(k));
          if (v.seenJump) {
            body.append(el('p', 'agents-note', tr('The jump host {jump} shows now:', { jump: j.host })));
            for (const k of v.seenJump) body.append(row(k, jPinned ? (jIsPinned(k) ? { cls: 'host-key-same', text: tr('the pinned key') } : { cls: 'host-key-diff', text: tr('not the pinned key') }) : null));
            if (v.seenJumpWhy) { body.append(el('p', 'agents-note host-key-diff', tr('The jump host {jump} did not answer, so its key could not be read now.', { jump: j.host }))); const f = techFold([v.seenJumpWhy], { mono: true }); if (f) body.append(f); }
          }
        }
        const acts = el('div', 'dialog-actions');
        acts.append(btn(tr('Close'), 'btn-cancel', async () => close()));
        if (pinned || jPinned) acts.append(btn(tr('Remove the pin'), 'btn-cancel', async () => { const r = await api(url, { method: 'DELETE' }); showToast(tr('Host key pin removed')); draw({ ...r, seen: v.seen, seenJump: v.seenJump }); this._renderMounts(); }));   // r3431: both pins go
        if (!v.seen) acts.append(btn(tr('Check the key now'), 'btn-create', async () => draw(await api(url + '?scan=1'))));
        else {
          const needOwn = !!(v.seen.length && !v.seen.every(isPinned)), needHop = !!(v.seenJump && v.seenJump.length && !v.seenJump.every(jIsPinned));
          if (needOwn || needHop) acts.append(btn(needOwn && needHop ? tr('Pin both keys') : needHop ? tr('Pin the jump host\'s key') : pinned ? tr('Pin the key it shows now') : tr('Pin this key'), 'btn-create', async () => { const r = await api(url, { method: 'POST', body: JSON.stringify({ fps: [...(needOwn ? v.seen : []), ...(needHop ? v.seenJump : [])].map((k) => k.fp) }) }); showToast(tr('Host key pinned')); draw({ ...r, seen: v.seen, seenJump: v.seenJump }); this._renderMounts(); }));
        }
        body.append(acts);
      };
      try { draw(await api(scanNow ? url + '?scan=1' : url)); } catch (e) { showToast(hostKeyErrorWords(h, e) || tr('Failed'), { type: 'error' }); close(); }
    },

    // Bootstrap: dedicated step-progress UI with an expandable live log
    // (user-specified design — not a bare terminal window).
    async _showBootstrapDialog(h) {
      let off = null; // assigned after the handler registers — close() can run first (TDZ trap)
      // No backdrop close: a stray click mid-bootstrap must not dismiss the progress view.
      const { overlay, body, close, raised, live } = createModalShell({ id: 'host-setup-dialog', key: h.id, undismissable: true,   // a running set-up is never closed by a neighbour's open (round 3)
        title: tr('Set up {name}', { name: h.name }), minWidth: '400px',   // lane ui-controls-and-bugs (the acceptance reader: English chrome on a zh page)
        closeOnBackdrop: false, escapeToClose: false, onClose: () => off?.(), kind: 'form', // (no Escape either: the set-up runs on — its ✕ is the one door)
      });
      if (raised) return;   // raised: the same subject's form, as it was
      body.innerHTML = `<p class="mounts-field-hint">${escHtml(tr('This installs what VibeSpace needs on that machine: dtach (keeps sessions alive), Node.js and Claude Code.'))}</p>
        <div class="bs-steps"></div>
        <details class="bs-log-wrap" hidden><summary>${escHtml(tr('Log'))}</summary><pre class="bs-log"></pre></details>
        <div class="dialog-actions"><button class="btn-create bs-start">${escHtml(tr('Start installing'))}</button></div>`;
      const stepsEl = overlay.querySelector('.bs-steps');
      const logEl = overlay.querySelector('.bs-log');
      const logWrap = overlay.querySelector('.bs-log-wrap');   // lane ui-controls-and-bugs (machines-17): drawn once it has a line — never a fold that opens onto an empty box
      const { steps } = await api('/api/hosts/bootstrap-steps');
      // the steps in the page's words (src/hosts.js names them by key; a step it adds later shows its own label)
      const STEP_WORDS = { connect: tr('Connect'), dtach: tr('dtach (keeps sessions running across disconnects)'), node: 'Node.js', claude: 'Claude Code CLI' };
      const state = {};
      const paint = () => {
        stepsEl.innerHTML = steps.map(s => {
          const st = state[s.key] || 'pending';
          const icon = st === 'ok' ? '<span class="bs-ic bs-ok">✓</span>'
            : st === 'fail' ? '<span class="bs-ic bs-fail">✗</span>'
            : st === 'running' ? '<span class="bs-ic bs-spin"></span>'
            : '<span class="bs-ic bs-pend"></span>';
          return `<div class="bs-step">${icon}<span>${escHtml(STEP_WORDS[s.key] || tr(s.label))}</span></div>`;
        }).join('');
      };
      paint();
      const appendLog = (line) => { logWrap.hidden = false; logEl.textContent += line + '\n'; logEl.scrollTop = logEl.scrollHeight; };
      const handler = (msg) => {
        // Overlay can be removed by paths that never call close() (another
        // dialog's dedup overlay.remove()) — self-unregister on first message.
        if (!live()) { this.app.ws.offGlobal(handler); return; }   // r4: THE liveness predicate
        if (msg.type !== 'host-bootstrap' || msg.hostId !== h.id) return;
        if (msg.kind === 'step' && msg.key) { state[msg.key] = msg.status; paint(); }
        else if (msg.kind === 'log' && msg.line) appendLog(msg.line);
        else if (msg.kind === 'done' && msg.steps) { Object.assign(state, msg.steps); paint(); }
      };
      this.app.ws.onGlobal(handler);
      off = () => this.app.ws.offGlobal(handler);
      const startBtn = overlay.querySelector('.bs-start');
      startBtn.onclick = async () => {
        startBtn.disabled = true; startBtn.textContent = tr('Installing…');
        overlay.querySelector('.bs-log-wrap').open = true; // show the log live
        appendLog(`$ connecting to ${h.user ? h.user + '@' : ''}${h.host}…`);
        try {
          const r = await api(`/api/hosts/${h.id}/bootstrap`, { method: 'POST' });
          Object.assign(state, r.steps); paint();
          // the button was disabled for the run — a terminal label on a still-
          // disabled button read as a dead "All done" (real report: clicking
          // did nothing). Completion turns it into a real close button.
          startBtn.textContent = r.success ? tr('All done — close') : tr('Finished with failures — close');
          startBtn.disabled = false;
          startBtn.onclick = () => close();
          this._hostStatus = this._hostStatus || {};
          try { this._hostStatus[h.id] = await api(`/api/hosts/${h.id}/test`, { method: 'POST' }); } catch {}
          this._renderMounts();
        } catch (e) { startBtn.textContent = tr('Retry'); startBtn.disabled = false; showToast(e.message, { type: 'error' }); }
      };
    },

    // The connect step of "add a storage / import a share": the record was
    // already created, only the fuse mount can still fail — and it is exactly
    // the failure-prone half (unreachable/denied/slow backend). It used to be
    // a BARE fetch with the response unchecked, so a failed connect toasted
    // "Storage connected" and the truth only showed if the user later noticed
    // the row's error state. Returns false when the caller must NOT claim
    // success. The dialog is CLOSED on failure rather than re-thrown into it:
    // the record exists, so a retried submit would add a duplicate — the row
    // (+ this toast) carries the reason.
    async _connectNewMount(id, close) {
      try {
        const r = await mmApi(`/api/mounts/${id}/mount`, { method: 'POST' });
        if (!r.success) throw new Error(tr('the connection did not come up — hover the row’s status dot for details'));
        return true;
      } catch (e) {
        close();
        showToast(tr('Storage added, but connecting failed: {msg}', { msg: e.message || tr('unknown error') }), { type: 'error' });
        this._renderMounts();
        return false;
      }
    },

    // opts.onClose: fires on X / backdrop dismissal — REQUIRED by any caller
    // that awaits a Promise from this dialog, or cancelling it hangs the
    // awaiting flow forever. Callers must make their resolve idempotent
    // (close() runs on the submit path too).
    // The renderer lives in ./mounts-dialog.js since D1 (one component for the
    // storage AND the channel account dialogs); `_lastMountsDialog` stays here
    // because only this mixin's callers read it.
    _mountsDialog(title, fields, submitLabel, onSubmit, opts = {}) {
      const ctx = mountsDialog(title, fields, submitLabel, onSubmit, opts);
      this._lastMountsDialog = ctx;
      return ctx;
    },

    _showRcloneConfDialog() {
      // one subject: one rclone config pasted at a time
      const { body, close, raised } = createModalShell({ id: 'rclone-import-dialog', title: tr('Import rclone config'), escapeToClose: true, kind: 'form' });
      if (raised) return;   // raised: the same subject's form, as it was
      const hint = document.createElement('div');
      hint.className = 'mounts-field-hint';
      hint.textContent = tr('Paste the contents of your rclone.conf (from “rclone config file” — usually ~/.config/rclone/rclone.conf). Every remote inside it becomes a mount you can pick.');
      const ta = document.createElement('textarea'); ta.dataset.noDictation = '1'; // an rclone.conf holds tokens: never a dictation's context (lane voice-follows-focus)
      ta.placeholder = '[gdrive]\ntype = drive\ntoken = {…}\n\n[b2]\ntype = b2\naccount = …\nkey = …';
      ta.style.minHeight = '120px'; ta.style.fontSize = '11px'; ta.style.fontFamily = 'monospace';
      const parseBtn = document.createElement('button');
      parseBtn.className = 'btn-create';
      parseBtn.textContent = tr('Find storage in this config');
      const list = document.createElement('div');
      list.className = 'mounts-conf-list';
      const err = document.createElement('div');
      err.className = 'cfg-err';
      body.append(hint, ta, parseBtn, list, err);

      let confText = '';
      parseBtn.onclick = async () => {
        err.textContent = ''; list.innerHTML = '';
        confText = ta.value;
        let d;
        try { d = await api('/api/mounts/rclone-conf/parse', { method: 'POST', body: JSON.stringify({ text: confText }), headers: { 'Content-Type': 'application/json' } }); }
        catch (e) { err.textContent = e.message || tr('Parse failed'); return; }
        if (!d.remotes?.length) { err.textContent = tr('No remotes found in that config.'); return; }
        const checks = [];
        for (const r of d.remotes) {
          const row = document.createElement('label');
          row.className = 'mounts-conf-row';
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = !r.wraps;
          cb.disabled = r.wraps;
          cb.dataset.name = r.name;
          checks.push(cb);
          const txt = document.createElement('span');
          txt.innerHTML = `<b>${escHtml(r.name)}</b> <span class="mounts-typetag">${escHtml(r.type)}</span>` +
            (r.wraps ? ` <span class="mounts-field-hint" style="display:inline">${escHtml(tr('references another remote — not supported'))}</span>` : '');
          row.append(cb, txt);
          list.appendChild(row);
        }
        // mode + import button
        const modeWrap = document.createElement('div');
        modeWrap.className = 'mounts-conf-mode';
        modeWrap.innerHTML = `<label>${escHtml(tr('Mount as'))}</label>`;
        const modeSel = document.createElement('select');
        for (const [v, l] of [['rw', tr('Read-write')], ['ro', tr('Read-only')]]) { const o = document.createElement('option'); o.value = v; o.textContent = l; modeSel.appendChild(o); }
        modeWrap.appendChild(modeSel);
        const importBtn = document.createElement('button');
        importBtn.className = 'btn-create';
        importBtn.textContent = tr('Import & connect selected');
        importBtn.onclick = async () => {
          const names = checks.filter(c => c.checked).map(c => c.dataset.name);
          if (!names.length) { err.textContent = tr('Pick at least one remote.'); return; }
          importBtn.disabled = true; importBtn.textContent = tr('Importing…');
          try {
            const r = await api('/api/mounts/rclone-conf/import', { method: 'POST', body: JSON.stringify({ text: confText, names, mode: modeSel.value }), headers: { 'Content-Type': 'application/json' } });
            close(); showToast(tr('Imported {n} remotes', { n: r.added.length })); this._renderMounts();
          } catch (e) { err.textContent = e.message || tr('Import failed'); importBtn.disabled = false; importBtn.textContent = tr('Import & connect selected'); }
        };
        list.append(modeWrap, importBtn);
      };
    },

    _showImportShareDialog() {
      // one subject: one share link pasted at a time
      this._mountsDialog(tr('Import share link'), [
        { key: 'link', label: tr('Share link'), placeholder: 'vibespace-share:v1:…' },
        { key: 'name', label: tr('Display name (optional)'), placeholder: 'team-dataset', hint: tr('What to call this folder in your file list.') },
      ], tr('Import & connect'), async (v, { close }) => {
        if (!v.link) throw new Error(tr('Paste the share link'));
        const r = await api('/api/mounts/import', { method: 'POST', body: JSON.stringify({ link: v.link, name: v.name || undefined }), headers: { 'Content-Type': 'application/json' } });
        if (!await this._connectNewMount(r.id, close)) return;
        close(); showToast(tr('Share imported')); this._renderMounts();
      }, { id: 'share-import-dialog' });
    },

    async _showAddMountDialog() {
      const rows = this._providerRows();
      // Instance-preset Google clients (admin-injected; keys+labels only)
      let presets = [];
      try { presets = (await api('/api/mounts/drive-defaults')).presets || []; } catch {}

      // one subject: one storage being connected
      this._mountsDialog(tr('Connect storage'), [
        { key: 'type', label: tr('Source type'), type: 'select', options: rows.filter((r) => r.pickLabel).sort((a, b) => (a.pick || 0) - (b.pick || 0)).map((r) => [r.id, tr(r.pickLabel)]) },
        { key: 'name', label: tr('Name'), placeholder: 'my-mount' },
        // each provider's own fields (its row's client.connect cells), shown while its type is picked
        ...rows.filter((r) => r.connect).sort((a, b) => (a.form || 0) - (b.form || 0)).flatMap((r) => r.connect.map((f) => this._fieldOf(f, presets, r.id))),
        // common
        { key: 'extraParams', label: tr('Extra options (key = value per line)'), type: 'textarea', placeholder: 'e.g.  chunk_size = 64M', hint: tr('Passed to the underlying transfer engine (rclone) — custom API keys, tuning, provider quirks. See rclone.org/docs.'), advanced: true },
        { key: 'mode', label: tr('Mode'), type: 'select', options: [['rw', tr('Read-write')], ['ro', tr('Read-only')]] },
        { key: 'customPath', label: tr('Where to put it on this computer (optional)'), placeholder: tr('leave blank — we choose automatically'), hint: tr('Advanced: an absolute path if you need it in a specific place.'), advanced: true, autocomplete: 'local' },
      ], tr('Connect'), async (v, { close }) => {
        const parseKV = (text) => {
          const o = {};
          for (const line of String(text || '').split('\n')) {
            const i = line.indexOf('=');
            if (i < 0) continue;
            const k = line.slice(0, i).trim(); if (!k) continue;
            o[k] = line.slice(i + 1).trim();
          }
          return o;
        };
        const sub = rows.find((r) => r.id === v.type)?.submit || {};   // the picked row's submit cells
        for (const k of sub.kv || []) v[k] = parseKV(v[k]);
        if (v.extraParams) v.extraParams = parseKV(v.extraParams);
        for (const [to, from] of Object.entries(sub.map || {})) v[to] = v[from];
        for (const [to, from] of Object.entries(sub.orNull || {})) v[to] = v[from] || null;
        for (const [to, from] of Object.entries(sub.orUndef || {})) v[to] = v[from] || undefined;
        Object.assign(v, sub.set || {});
        const c = sub.client;   // the OAuth-client choice: custom (the row's own id/secret keys, else the form's) or a preset
        const need = this._ownClientNeed(c, v, presets); if (need) throw new Error(need);
        if (c && v[c.choice] === 'custom') { if (c.id) { v.clientId = v[c.id]; v.clientSecret = v[c.secret]; } v.clientPreset = null; }
        else if (c) { v.clientPreset = v[c.choice] || null; if (!c.id) { v.clientId = ''; v.clientSecret = ''; } }
        for (const r of rows) for (const k of r.submit?.drop || []) delete v[k];   // every row's UI-only keys leave the body
        const r = await api('/api/mounts', { method: 'POST', body: JSON.stringify(v), headers: { 'Content-Type': 'application/json' } });
        if (!await this._connectNewMount(r.id, close)) return;
        close(); showToast(tr('Storage connected')); this._renderMounts();
      }, { id: 'mount-add-dialog' });
      const ctx = this._lastMountsDialog;
      if (!ctx) return;
      ctx.clientPresets = presets;
      // each row's widgets in row order (client.widgets): a host prefill, a guided OAuth connect, a picker
      for (const r of rows) for (const w of r.widgets || []) this._wireWidget(ctx, w);
    },

    // Generic guided OAuth (rclone authorize <backend>) for a native record —
    // reused by OneDrive and (via edit) any OAuth rclone backend. Mirrors the
    // Drive connect flow: same-machine completes hands-free, remote pastes the
    // 127.0.0.1 redirect back.
    // (the block itself lives in ./mounts-dialog.js since D1 — shared with the
    // channel account dialogs; this delegate keeps every storage caller as is)
    _wireOAuthConnect(ctx, opts) {
      return wireOAuthConnect(ctx, { signins: this._signins(), ...opts });
    },

    // "List labels" next to the Gmail labels filter: real labels from the
    // account (labels.list, 1 quota unit). Clicking a label APPENDS it to the
    // comma list (click several to build a multi-label filter); by record id
    // when editing, by the pasted/connected token in the add dialog.
    _wireGmailLabelsPicker(ctx, recordId) {
      const inp = ctx.inputs.labelIds;
      if (!inp) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mounts-btn';
      btn.textContent = tr('List labels');
      btn.style.marginTop = '4px';
      inp.after(btn);
      const sync = () => { btn.style.display = inp.style.display; };
      new MutationObserver(sync).observe(inp, { attributes: true, attributeFilter: ['style'] });
      sync();
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const choice = ctx.inputs.gmailClientChoice?.value;
          const body = recordId ? { id: recordId } : {
            token: ctx.inputs.gmailToken?.value || '',
            clientId: (choice === 'custom' && ctx.inputs.gmailClientId?.value) || '',
            clientSecret: (choice === 'custom' && ctx.inputs.gmailClientSecret?.value) || '',
            clientPreset: (choice && choice !== 'custom' && choice) || '',
          };
          if (!recordId && !String(body.token).trim()) throw new Error(tr('Connect Gmail first (the token field must be filled)'));
          const r = await api('/api/mounts/gmail-labels', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
          const labels = r.labels || [];
          if (!labels.length) { showToast(tr('No labels found')); return; }
          const rect = btn.getBoundingClientRect();
          showContextMenu(rect.left, rect.bottom + 4, labels.map((l) => ({
            label: l.name + (l.type === 'user' ? ' •' : ''),
            action: () => {
              const cur = inp.value.split(',').map((x) => x.trim()).filter(Boolean);
              if (!cur.includes(l.id)) cur.push(l.id);
              inp.value = cur.join(', ');
            },
          })));
        } catch (e) { showToast(e.message || tr('Failed'), { type: 'error' }); }
        finally { btn.disabled = false; }
      };
    },

    // "Connect Gmail" guided OAuth — same pattern as the Drive flow but over
    // the gmail-auth endpoints (our own loopback exchange; rclone authorize
    // is drive-only). Same-machine completes hands-free; remote pastes the
    // 127.0.0.1 redirect back.
    _wireGmailConnect(ctx) {
      const tokenInput = ctx.inputs.gmailToken;
      if (!tokenInput) return;
      const wrap = document.createElement('div');
      wrap.className = 'mounts-drive-connect';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mounts-btn mounts-btn-primary';
      btn.textContent = tr('Connect Gmail');
      const status = document.createElement('div');
      status.className = 'mounts-field-hint';
      wrap.append(btn, status);
      tokenInput.before(wrap);
      const sync = () => { wrap.style.display = tokenInput.style.display; };
      new MutationObserver(sync).observe(tokenInput, { attributes: true, attributeFilter: ['style'] });
      sync();
      let pasteBox = null, poll = null;
      const stopPoll = () => { clearInterval(poll); poll = null; };
      const finish = (token) => {
        stopPoll();
        tokenInput.value = token;
        status.textContent = tr('✓ Connected — finish with the “Connect” button below.');
        btn.textContent = tr('Reconnect');
        btn.disabled = false;
        pasteBox?.remove(); pasteBox = null;
      };
      btn.onclick = async () => {
        btn.disabled = true;
        status.textContent = tr('Preparing authorization…');
        try {
          const choice = ctx.inputs.gmailClientChoice?.value;
          const r = await api('/api/mounts/gmail-auth/start', {
            method: 'POST',
            body: JSON.stringify({
              clientId: (choice === 'custom' && ctx.inputs.gmailClientId?.value) || undefined,
              clientSecret: (choice === 'custom' && ctx.inputs.gmailClientSecret?.value) || undefined,
              clientPreset: (choice && choice !== 'custom' && choice) || undefined,
            }),
            headers: { 'Content-Type': 'application/json' },
          });
          if (r.error) throw new Error(r.error);
          const _w = window.open(r.url, '_blank');
          status.parentElement?.querySelectorAll('.mounts-oauth-link').forEach((e) => e.remove());
          status.after(oauthLinkRow(r.url));
          status.textContent = tr('A Google sign-in page opened. Approve access, then come back here.');
          if (!_w) status.textContent = tr('Popup blocked — copy the link below and open it in a browser yourself.');
          if (!pasteBox) {
            pasteBox = document.createElement('div');
            pasteBox.innerHTML = `<div class="mounts-field-hint">${escHtml(tr("If the final page fails to load (address starts with 127.0.0.1 — VibeSpace runs on another machine, or you authorized in a different browser), copy that address and paste it here:"))}</div>`;
            const inp = document.createElement('input');
            inp.placeholder = 'http://127.0.0.1:…/?state=…&code=…';
            inp.onchange = personChange(inp, async () => {   // B-b589: only what a person pasted or typed goes to the callback
              try {
                status.textContent = tr('Completing…');
                const fr = await api('/api/mounts/gmail-auth/callback', { method: 'POST', body: JSON.stringify({ url: inp.value }), headers: { 'Content-Type': 'application/json' } });
                if (fr.error) throw new Error(fr.error);
                if (fr.token) finish(fr.token);
              } catch (e) { status.textContent = e.message || tr('Failed'); }
            });
            pasteBox.appendChild(inp);
            wrap.appendChild(pasteBox);
          }
          poll = setInterval(async () => {
            try {
              const st = await api('/api/mounts/gmail-auth/status');
              if (st.token) finish(st.token);
              else if (st.error) { stopPoll(); status.textContent = st.error; btn.disabled = false; }
              else if (!st.running) { stopPoll(); btn.disabled = false; }
            } catch { }
          }, 1500);
        } catch (e) {
          status.textContent = e.message || tr('Failed to start authorization');
          btn.disabled = false;
        }
      };
    },

    // "List shared drives" button next to the teamDriveId input: uses the
    // token already in the dialog (pasted or from the guided flow) to run
    // `rclone backend drives` server-side and pick from a menu.
    _wireSharedDrivePicker(ctx, credId) {
      const inp = ctx.inputs.teamDriveId;
      if (!inp) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mounts-btn';
      btn.textContent = tr('List shared drives');
      btn.style.marginTop = '4px';
      inp.after(btn);
      const sync = () => { btn.style.display = inp.style.display; };
      new MutationObserver(sync).observe(inp, { attributes: true, attributeFilter: ['style'] });
      sync();
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const choice = ctx.inputs.clientChoice?.value;
          const body = credId ? { id: credId } : { token: ctx.inputs.token?.value || '',
            clientId: (choice === 'custom' && ctx.inputs.clientId?.value) || '',
            clientSecret: (choice === 'custom' && ctx.inputs.clientSecret?.value) || '',
            clientPreset: (choice && choice !== 'custom' && choice) || '' };
          if (!credId && !body.token.trim()) throw new Error(tr('Connect Google Drive first (the token field must be filled)'));
          const r = await api('/api/mounts/shared-drives', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
          const drives = r.drives || [];
          if (!drives.length) { showToast(tr('No shared drives visible to this account')); return; }
          const rect = btn.getBoundingClientRect();
          showContextMenu(rect.left, rect.bottom + 4, drives.map((d) => ({
            label: d.name, action: () => {
              inp.value = d.id;
              const dm = ctx.inputs.driveMode; if (dm) dm.value = 'shared-drive';
              dm?.dispatchEvent(new Event('change', { bubbles: true })); // conditional rows re-evaluate
            },
          })));
        } catch (e) { showToast(e.message || tr('Failed'), { type: 'error' }); }
        finally { btn.disabled = false; }
      };
    },

    // Inject a "Connect Google Drive" button + guided flow into the add-mount
    // dialog. Server runs rclone authorize; same-machine browsers complete
    // hands-free, remote ones paste the redirect URL back (we forward it).
    _wireDriveConnect(ctx) {
      const tokenInput = ctx.inputs.token;
      if (!tokenInput) return;
      const wrap = document.createElement('div');
      wrap.className = 'mounts-drive-connect';
      const btn = document.createElement('button');
      btn.className = 'mounts-btn mounts-btn-primary';
      btn.textContent = tr('Connect Google Drive');
      const status = document.createElement('div');
      status.className = 'mounts-field-hint';
      wrap.append(btn, status);
      tokenInput.before(wrap);
      // show/hide with the drive fields
      const sync = () => { wrap.style.display = tokenInput.style.display; };
      new MutationObserver(sync).observe(tokenInput, { attributes: true, attributeFilter: ['style'] });
      sync();
      let pasteBox = null, poll = null;
      const stopPoll = () => { clearInterval(poll); poll = null; };
      const finish = (token) => {
        stopPoll();
        tokenInput.value = token;
        status.textContent = tr('✓ Connected — finish with the “Connect” button below.');
        btn.textContent = tr('Reconnect');
        btn.disabled = false;
        pasteBox?.remove(); pasteBox = null;
      };
      btn.onclick = async () => {
        const vals = Object.fromEntries(Object.entries(ctx.inputs).map(([k, el]) => [k, String(el.value || '').trim()]));
        const need = this._ownClientNeed(this._providerRow(vals.type).submit?.client, vals, ctx.clientPresets);
        if (need) { status.textContent = need; return; }
        btn.disabled = true;
        status.textContent = tr('Preparing authorization…');
        try {
          const r = await api('/api/mounts/gdrive-auth/start', {
            method: 'POST',
            body: JSON.stringify({
              clientId: (ctx.inputs.clientChoice?.value === 'custom' && ctx.inputs.clientId?.value) || undefined,
              clientSecret: (ctx.inputs.clientChoice?.value === 'custom' && ctx.inputs.clientSecret?.value) || undefined,
              clientPreset: (ctx.inputs.clientChoice && ctx.inputs.clientChoice.value !== 'custom' && ctx.inputs.clientChoice.value) || undefined,
            }),
            headers: { 'Content-Type': 'application/json' },
          });
          if (r.error) throw new Error(r.error);
          const _w = window.open(r.url, '_blank');
          status.parentElement?.querySelectorAll('.mounts-oauth-link').forEach((e) => e.remove());
          status.after(oauthLinkRow(r.url));
          status.textContent = tr('A Google sign-in page opened. Approve access, then come back here.');
          if (!_w) status.textContent = tr('Popup blocked — copy the link below and open it in a browser yourself.');
          if (!pasteBox) {
            pasteBox = document.createElement('div');
            pasteBox.innerHTML = `<div class="mounts-field-hint">${escHtml(tr("If the final page fails to load (address starts with 127.0.0.1 — VibeSpace runs on another machine, or you authorized in a different browser), copy that address and paste it here:"))}</div>`;
            const inp = document.createElement('input');
            inp.placeholder = 'http://127.0.0.1:53682/?state=…&code=…';
            inp.onchange = personChange(inp, async () => {   // B-b589: only what a person pasted or typed goes to the callback
              try {
                status.textContent = tr('Completing…');
                const fr = await api('/api/mounts/gdrive-auth/callback', { method: 'POST', body: JSON.stringify({ url: inp.value }), headers: { 'Content-Type': 'application/json' } });
                finish(fr.token);
              } catch (e) { status.textContent = e.message || tr('Failed'); }
            });
            pasteBox.appendChild(inp);
            wrap.appendChild(pasteBox);
          }
          // same-machine flow completes on its own — poll for the token
          poll = setInterval(async () => {
            // Dialog gone (closed or replaced) → stop polling the token
            // endpoint (used to keep firing for the full 10 minutes).
            if (!status.isConnected) { stopPoll(); return; }
            try {
              const st = await api('/api/mounts/gdrive-auth/status');
              if (st.token) finish(st.token);
            } catch {}
          }, 1500);
          setTimeout(stopPoll, 10 * 60 * 1000);
        } catch (e) {
          status.textContent = e.message || tr('Failed to start authorization');
          btn.disabled = false;
        }
      };
    },

    // Mint a scoped WebDAV mount token so another VibeSpace can mount a folder
    // of THIS instance (the "VibeSpace互挂" bridge).
    _showBridgeShareDialog(prefillRoot) {
      // one subject: one local folder being shared
      this._mountsDialog(tr('Share a local folder'), [
        { key: 'name', label: tr('Label'), placeholder: 'shared-with-bob' },
        { key: 'root', label: tr('Folder to share (absolute path on this machine)'), placeholder: '/home/me/project', autocomplete: 'local', value: prefillRoot || '' },
        { key: 'mode', label: tr('Access'), type: 'select', options: [['ro', tr('Read-only')], ['rw', tr('Read-write')]] },
      ], tr('Create link'), async (v, { close, body }) => {
        const r = await api('/api/mount-tokens', { method: 'POST', body: JSON.stringify(v), headers: { 'Content-Type': 'application/json' } });
        body.innerHTML = `<label>${escHtml(tr('Bridge link — embeds a scoped token; treat it like a key'))}</label>
          <textarea readonly style="min-height:84px;font-size:11px">${escHtml(r.link)}</textarea>
          <div class="mounts-note">${escHtml(tr('The other side pastes this into “Import share link” (or Connect storage → Another VibeSpace). Revoke any time under Bridge tokens.'))}</div>`
          + (r.token ? `<label style="margin-top:10px">${escHtml(tr('Mount on a Mac / Windows (Finder / Explorer)'))}</label>
          <div class="mounts-note">${escHtml(tr('Finder: Cmd+K → enter the server address; any username, password = the token below. Windows: map network drive to the same address.'))}</div>
          <div class="mounts-note" style="user-select:all">${escHtml(r.davUrl || '')}</div>
          <textarea readonly style="min-height:40px;font-size:11px">${escHtml(r.token)}</textarea>
          <label style="margin-top:10px">${escHtml(tr('Or paste into your rclone config (~/.config/rclone/rclone.conf)'))}</label>
          <textarea readonly style="min-height:96px;font-size:11px">${escHtml(`[${(v.name || 'vibespace-share').replace(/[^\w-]+/g, '-')}]\ntype = webdav\nurl = ${r.davUrl || ''}\nvendor = other\nbearer_token = ${r.token}`)}</textarea>
          <div class="mounts-note">${escHtml(tr('Then: rclone mount {name}: /path/to/local/folder', { name: (v.name || 'vibespace-share').replace(/[^\w-]+/g, '-') }))}</div>` : '');
        const copyBtn = document.createElement('button');
        copyBtn.className = 'btn-create';
        copyBtn.textContent = tr('Copy link');
        copyBtn.onclick = () => { copyText(r.link); showToast(tr('Link copied')); close(); this._renderMounts(); };
        const actions = document.createElement('div');
        actions.className = 'dialog-actions';
        actions.appendChild(copyBtn);
        body.appendChild(actions);
      }, { id: 'share-local-dialog' });
    },

    // Mint an S3 share link FROM a specific mount (uses that mount's own creds).
    // ── Edit / derive (2.107.0, user request: FishR2-class mounts needed a
    // bucket/path fix with no edit UI; one credential → many mounts) ──
    // Fields are PREFILLED with the real current connection settings, fetched from POST /api/mounts/:id/config (the GET kept) — EXCEPT every
    // secret (THE WRITE-ONLY LAW, lane ui-controls-and-bugs, 主开发's ruling 2026-11-13): the route names the secrets a record
    // holds (`held`) and never sends one; heldFields() draws them as «已保存» + «替换…» / the OAuth sign-in line.

    _mountEditFields(cfg, presets = []) {
      // [key, label, placeholder, currentValue] per type. `cfg` is the config from /api/mounts/:id/config: every value below
      // is the real, current setting (prefilled) — a secret is absent (named in cfg.held; heldFields() draws it).
      // Env-provisioned storage: connection is deployment-owned — only the
      // mount point (and name) are editable, both added by the caller.
      if (cfg.envLocked || cfg.origin === 'my-storage') return [];
      // A mount point under a credential owns ONLY its path — connection params are edited on the credential itself:
      // the row's editChild cells, else its edit cells; a `params` cell = each stored rclone parameter, prefilled
      // (clearing its value removes it).
      const row = this._providerRow(cfg.type);
      return ((cfg.parentId ? row.editChild : row.edit) || []).flatMap((f) => (f.params
        ? Object.entries(cfg.params || {}).map(([k, v]) => [`param:${k}`, k, '', v == null ? '' : String(v)])
        : [[f.key, tr(f.label), f.placeholder ? tr(f.placeholder) : '',
          f.keepZero ? (cfg[f.key] != null ? String(cfg[f.key]) : '') : String(cfg[f.key] || f.default || ''),
          ...(f.type ? [{ type: f.type, ...(f.options ? { options: [...f.options.map(([v, l]) => [v, tr(l)]), ...(f.presets ? presets.map((c) => [c.key, tr('Preset: {name}', { name: c.label })]) : [])] } : {}) }] : [])]]));
    },

    async _showEditMountDialog(m) {
      // the connection's current settings (its secrets only NAMED — the write-only law)
      let cfg;
      // a POST (B-ee0a): a plain-http page sends no Origin on a GET, and with no vault the hub asks the person verdict
      try { cfg = await api(`/api/mounts/${m.id}/config`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...revealHeaders() }, body: '{}' }); }
      catch (e) { showToast(credentialDoorWords(e.body) || e.message || tr('Failed to load connection'), { type: 'error' }); return; }
      const name = cfg.name || m.name;
      const { body, close, raised, ready, live } = createModalShell({ id: 'mount-edit-dialog', key: m.id, title: `${tr('Edit')} "${name}"`, bodyClass: 'mounts-dialog-body', escapeToClose: true, unsaved: { save: () => form.onsubmit({ preventDefault() {} }) }, kind: 'form' });
      if (raised) return null;   // raised: the same subject's form, as it was
      const form = document.createElement('form');
      form.className = 'mounts-form';
      let editPresets = [];
      if (this._providerRow(cfg.type).presets) {   // the row's OAuth client may be an instance preset
        try { editPresets = (await api('/api/mounts/drive-defaults')).presets || []; } catch {}
      }
      if (!(await ready) || !live()) return null;   // r4: queued behind another mount's open Edit (its ask) — its fields land when it opens; null: kept / closed
      const fields = [['name', tr('Name'), '', name], ...this._mountEditFields(cfg, editPresets)];
      const maskedKeys = maskVaultFields(fields, cfg);   // lane vault-contents-window r2
      heldFields(fields, cfg, this._oauthProviderNames(cfg).product, this._isDriveBacked(cfg) && !cfg.parentId);
      // Mount point: empty = default location — m.path shows the current/default
      // spot as a placeholder (prefilling the computed default would freeze it).
      fields.push(['customPath', tr('Mount point'), m.path || '/absolute/path', cfg.customPath || '']);
      const isRclone = (this._providerRow(cfg.type).edit || []).some((f) => f.params) && !cfg.parentId && !cfg.envLocked && cfg.origin !== 'my-storage';
      form.innerHTML = fields.map(([k, label, ph, val, opts]) => {
        if (opts?.html) return opts.html;
        if (opts?.type === 'select') {
          return `<label>${escHtml(label)}<select name="${k}">${(opts.options || []).map(([v, l]) =>
            `<option value="${escHtml(v)}"${v === val ? ' selected' : ''}>${escHtml(l)}</option>`).join('')}</select></label>`;
        }
        if (opts?.type === 'textarea') {
          return `<label>${escHtml(label)}<textarea name="${k}" placeholder="${escHtml(ph)}" style="min-height:60px;font-size:11px">${escHtml(val)}</textarea></label>`;
        }
        return `<label>${escHtml(label)}<input name="${k}" value="${escHtml(val)}" placeholder="${escHtml(ph)}" autocomplete="off"></label>`;
      }).join('')
        + `<div class="mounts-note">${tr('Applied on save — a connected mount reconnects with the new settings.')}</div>`
        + (isRclone ? `<div class="mounts-note">${tr("Clear a parameter's value to remove it.")}</div>` : '')
        + `<div class="cfg-err"></div>
           <div class="dialog-actions"><button type="submit" class="btn-create">${tr('Save')}</button></div>`;
      // 主开发 r11934 / r11953 (row B-ae8c, lane nl-mounts): THE STORAGE'S ID — the word the journal names this storage by (src/task-groups.js
      // «storage <id>», lane lg-vault-file) — the dialog's FIRST line, read only, copied with the conversation properties' own control
      // (src/lib/session-props.js row(): click to copy), as the Host key dialog shows a machine's (lane bl-windows)
      { const idRow = document.createElement('div'); idRow.className = 'session-detail-row mount-edit-id';
        const idLabel = document.createElement('span'); idLabel.className = 'session-detail-label'; idLabel.textContent = tr('ID');
        const idv = document.createElement('span'); idv.className = 'session-detail-value session-detail-copyable'; idv.textContent = String(m.id || ''); idv.dataset.tip = tr('Click to copy');
        idv.onclick = () => { copyText(String(m.id || '')); idv.dataset.tip = tr('Copied!'); setTimeout(() => { idv.dataset.tip = tr('Click to copy'); }, 900); };
        idRow.append(idLabel, idv); body.appendChild(idRow); }
      body.appendChild(form); wireHeld(form);
      vaultMaskedNote(form, maskedKeys, () => { close(); this._showEditMountDialog(m); });
      // Drive: teamDriveId gets the add dialog's «List shared drives» picker (resolved server-side by the record's id)
      if (this._hasWidget(cfg.type, 'shared-drives')) {
        const tdInput = form.querySelector('[name="teamDriveId"]');
        if (tdInput) {
          const pick = document.createElement('button');
          pick.type = 'button';
          pick.className = 'mounts-btn';
          pick.textContent = tr('List shared drives');
          pick.style.margin = '4px 0';
          pick.onclick = async () => {
            pick.disabled = true;
            try {
              const r = await api('/api/mounts/shared-drives', { method: 'POST', body: JSON.stringify({ id: m.id }), headers: { 'Content-Type': 'application/json' } });
              const drives = r.drives || [];
              if (!drives.length) { showToast(tr('No shared drives visible to this account')); return; }
              const rect = pick.getBoundingClientRect();
              showContextMenu(rect.left, rect.bottom + 4, drives.map((d) => ({
                label: d.name, action: () => {
                  tdInput.value = d.id;
                  const sel2 = form.querySelector('select[name="driveMode"]'); if (sel2) sel2.value = 'shared-drive';
                },
              })));
            } catch (e2) { showToast(e2.message || tr('Failed'), { type: 'error' }); }
            finally { pick.disabled = false; }
          };
          tdInput.after(pick);
        }
      }
      // Gmail records: labels picker over the record's stored credentials
      if (this._hasWidget(cfg.type, 'gmail-labels')) {
        const li = form.querySelector('[name="labelIds"]');
        if (li) this._wireGmailLabelsPicker({ inputs: { labelIds: li } }, m.id);
      }
      // the guided re-auth in the footer, as the channel Edit's (test-oauth-field-parity §7; the error line's button shows only once a mount FAILED)
      if (this._isDriveBacked(cfg) && !cfg.envLocked && cfg.origin !== 'my-storage' && !cfg.parentId) {
        const rb = document.createElement('button');
        rb.type = 'button';
        rb.className = 'mounts-btn';
        rb.textContent = tr('Re-authorize {provider}…', { provider: this._oauthProviderNames(cfg).product });
        rb.onclick = () => { close(); this._showDriveReauthDialog(m); };
        form.querySelector('.dialog-actions').prepend(rb);
      }
      // Remove lives HERE, not as a per-row icon (user directive). Env-
      // provisioned personal storage stays deployment-managed: no delete.
      if (m.origin !== 'my-storage') {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'mounts-btn mounts-btn-danger';
        del.textContent = tr('Remove…');
        del.title = tr('Remove this connection (nothing is deleted remotely)');
        del.onclick = async () => {
          del.disabled = true;
          const waits = await notUploadedLine(`/api/mounts/${encodeURIComponent(m.id)}`);
          del.disabled = false;
          const ok = await showConfirmDialog({ title: tr('Remove "{name}"?', { name }), message: [tr('The mount record and local mountpoint go away. Nothing is deleted remotely.'), waits], confirmText: tr('Remove'), danger: true });
          if (!ok) return;
          try {
            const r = await api(`/api/mounts/${m.id}`, { method: 'DELETE' });
            if (r?.error) throw new Error(r.error);
            close(); this._renderMounts();
          } catch (e2) { form.querySelector('.cfg-err').textContent = e2.message || 'Failed'; }
        };
        form.querySelector('.dialog-actions').prepend(del);
      }
      const err = form.querySelector('.cfg-err');
      form.onsubmit = async (e) => {
        e.preventDefault(); err.textContent = '';
        // send only what CHANGED (a cleared field is a change; a secret's box starts empty, so an untouched one sends nothing)
        const patch = {};
        const params = {};
        let newKey = '', newVal = '';
        for (const [k, , , orig] of fields) {
          const box = form.querySelector(`[name="${k}"]`);
          if (!box) continue;   // the sign-in line (a held token): no box, nothing to send
          const v = box.value;
          if (k.startsWith('param:')) {
            // prefilled with the current value; clearing it removes the
            // parameter (server deletes on empty), any other change updates it.
            if (box.dataset.remove === '1') params[k.slice(6)] = '';   // «删除» on a held parameter: the server deletes on empty
            else if (v !== orig) params[k.slice(6)] = v;
          }
          else if (k === 'newParamKey') newKey = v.trim();
          else if (k === 'newParamValue') newVal = v;
          else if (v !== orig) patch[k] = v;
        }
        if (newKey && newVal) params[newKey] = newVal;
        if (Object.keys(params).length) patch.params = params;
        // D2 (design-integrations-per-account §6): switching a Drive / Gmail
        // record's OAuth client IS a re-authorization — a token only works
        // with the client that minted it, so saving the new client beside the
        // old token ended in `invalid_client` at the next refresh. Save stores
        // every OTHER field, then Re-authorize opens under the NEW client and
        // the token minted there lands together with it. A token pasted into
        // the dialog by hand is the user bringing their own: a plain save.
        const cur = {};
        for (const k of ['clientPreset', 'clientId', 'clientSecret']) { const el = form.querySelector(`[name="${k}"]`); if (el) cur[k] = el.value; }
        const sw = patch.token === undefined ? this._mountClientSwitch(cfg, cur, editPresets) : null;
        if (sw) {
          if (sw.client.clientId && !sw.client.clientSecret) { err.textContent = tr('A custom OAuth client needs its client secret too'); return; }
          for (const k of ['clientPreset', 'clientId', 'clientSecret']) delete patch[k];
          let said = null;
          if (Object.keys(patch).length) {
            try { await api(`/api/mounts/${m.id}`, { method: 'PATCH', body: JSON.stringify(patch), headers: { 'Content-Type': 'application/json' } }); }
            catch (e2) { if (e2.code !== 'sync_point_not_removed') { err.textContent = e2.message || 'Failed'; return; } said = e2.message; }   // SAVED: closes as saved (below)
          }
          close(); this._renderMounts();
          if (said) showToast(said, { type: 'error' });
          this._showClientSwitchReauthDialog({ ...m, name: patch.name || name }, cfg, sw, editPresets);
          return;
        }
        if (!Object.keys(patch).length) { close(); return; }
        // item six's follow (主开发 r13011 (4)): sync_point_not_removed answers an edit that IS SAVED — the dialog closes as after a saved
        // edit and the list is drawn again; its sentence shows where the page shows a storage's refusal (the error toast). No new control
        let said = null;
        try { await api(`/api/mounts/${m.id}`, { method: 'PATCH', body: JSON.stringify(patch), headers: { 'Content-Type': 'application/json' } }); }
        catch (e2) { if (e2.code !== 'sync_point_not_removed') { err.textContent = e2.message || 'Failed'; return; } said = e2.message; }
        close(); this._renderMounts();
        if (said) showToast(said, { type: 'error' });
      };
      // lane dialog-unsaved-guard: `unsaved` above = the shell's OWN flag (an input / change in the form ⇒ ✕ / Esc / the backdrop
      // asks) and this submit as its Save — kept to one short property there: test-record-clear-census reads this method's
      // first 6000 characters, and the Remove confirm's `name` sits ~100 characters inside that window
    },

    _showMintShareDialog(m) {
      const under = `${m.bucket}${m.prefix ? '/' + m.prefix : ''}`;
      const mc = this._mountsData?.mcAvailable;
      this._mountsDialog(tr('Share a folder from “{name}”', { name: m.name }), [
        { key: 'name', label: tr('Share name'), placeholder: 'dataset-v2', value: m.name + '-share' },
        { key: 'folder', label: tr('Folder under {path} (empty = share everything)', { path: under }), placeholder: 'datasets/v2' },
        { key: 'mode', label: tr('Access'), type: 'select', options: [['ro', tr('Read-only')], ['rw', tr('Read-write')]] },
        // B-323e smalls (the reader's M1): the server's «don't know» (null) asks the days only as a condition — the mint asks for «mc»
        // afresh, and a key minted with it never expires (the days are not read)
        ...(mc === true ? [] : [{ key: 'expiryDays', label: mc === false ? tr('Link expires after (days, max 7)') : tr('Link expires after (days, max 7) — only if the server has no “mc” tool; with it, the link stays valid until you revoke it'), value: '7' }]),
      ], tr('Create link'), async (v, { close, body, err }) => {
        const r = await api(`/api/mounts/${m.id}/share`, { method: 'POST', body: JSON.stringify(v), headers: { 'Content-Type': 'application/json' } });
        // show the link with a copy button (it embeds the credential — a secret)
        body.innerHTML = `<label>${escHtml(tr('Share link — treat it like a key; send over company chat only'))}</label>
          <textarea readonly style="min-height:84px;font-size:11px">${escHtml(r.link)}</textarea>`;
        // …and what was made: the link's own end, from the mint's answer (a date, or valid until revoked)
        if (r && r.share) { const ends = document.createElement('div'); ends.className = 'mounts-note'; ends.textContent = r.share.expiresAt ? tr('This link expires on {date}.', { date: dateOf(r.share.expiresAt, { words: true }) }) : r.share.method === 'sts' ? '' : tr('This link stays valid until you revoke it.'); if (ends.textContent) body.appendChild(ends); }   // an STS key whose date was not read never says «until revoked»
        const copyBtn = document.createElement('button');
        copyBtn.className = 'btn-create';
        copyBtn.textContent = tr('Copy link');
        copyBtn.onclick = () => { copyText(r.link); showToast(tr('Link copied')); close(); this._renderMounts(); };
        const actions = document.createElement('div');
        actions.className = 'dialog-actions';
        actions.appendChild(copyBtn);
        body.appendChild(actions);
      }, { id: 'share-from-dialog', key: m.id });
    },

    // Direct CephFS subtree share (My storage): mints a path-scoped cephx key
    // cluster-side; the receiver kernel-mounts the subtree (no WebDAV proxy).
    _showCephShareDialog(m) {
      this._mountsDialog(tr('Share a folder from “{name}” (direct)', { name: m.name }), [
        { key: 'name', label: tr('Share name'), placeholder: 'dataset-v2', value: m.name + '-share' },
        { key: 'subpath', label: tr('Folder under this storage (empty = share everything)'), placeholder: 'datasets/v2' },
        { key: 'mode', label: tr('Access'), type: 'select', options: [['ro', tr('Read-only')], ['rw', tr('Read-write')]] },
      ], tr('Create link'), async (v, { close, body }) => {
        const r = await api(`/api/mounts/${m.id}/ceph-share`, { method: 'POST', body: JSON.stringify(v), headers: { 'Content-Type': 'application/json' } });
        if (r?.error) throw new Error(r.error);
        body.innerHTML = `<label>${escHtml(tr('Direct CephFS link — embeds a scoped key; only works inside this cluster. Send over company chat only; Revoke under Bridge tokens.'))}</label>
          <textarea readonly style="min-height:84px;font-size:11px">${escHtml(r.link)}</textarea>`;
        const copyBtn = document.createElement('button');
        copyBtn.className = 'btn-create';
        copyBtn.textContent = tr('Copy link');
        copyBtn.onclick = () => { copyText(r.link); showToast(tr('Link copied')); close(); this._renderMounts(); };
        const actions = document.createElement('div');
        actions.className = 'dialog-actions';
        actions.appendChild(copyBtn);
        body.appendChild(actions);
      }, { id: 'share-from-direct-dialog', key: m.id });
    },
  });
}
