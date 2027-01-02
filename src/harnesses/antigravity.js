'use strict';
// Antigravity CLI (Google, `agy`) — lane antigravity-harness (the owner 2026-10-20: 「如果有 antigravity cli 就别搞 gemini
// cli 了」; design q-053 §6 P0d re-cut). MEASURED on agy 1.4.3 (scripts/fixtures/antigravity-cli-1.4.3.json — the real
// binary run offline with no sign-in, its own changelog, and the headless docs for the stream shapes):
//   · chat = ONE `agy --input-format stream-json --output-format stream-json` per conversation under
//     data/bin/agy-wrapper.js, which journals 'acp-events' records — the normalizer, the stdout consumer, the queue
//     strip and the artifacts reader are the ACP ones (caps.streamProtocol names the JOURNAL, not the agent);
//   · terminal = agy's TUI with the same flags (src/adapters/agy.js agyFlags);
//   · resume = `--conversation <conversation_id>` (the wrapper adopts the id agy names); a model / effort / mode
//     switch or Stop restarts agy on the same conversation (the stream has no cancel and no switch verb);
//   · a slash command is refused by the wrapper (agy would end the stream, exit 2) — ONLY agy's own, the closed
//     list AGY_SLASH_COMMANDS (./antigravity-slash.js: each word from a fixture's quoted or measured line); a line that starts with a path is text; an unauthenticated agy prints its
//     OAuth URL and waits 60 s for a pasted code ON STDIN — the wrapper kills it and says auth-required.
// Commit 1: the MACHINE's own Antigravity login. Commit 2 (creds below): named Google accounts, each its own HOME ROOT.
// Commit 3 shipped the `-p /usage` judge; lane antigravity-card-fixes the READING (AGY_QUOTA below); its pool is MEMBER-BOUND (B-4373: backend-caps `pool`).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { BACKEND_CAPS } = require('../backend-caps');
const { AgyAdapter, AGY_EFFORTS } = require('../adapters/agy');
const { AcpMessageManager, AcpSessionMessages } = require('../acp-message-manager');
const { NULL_QUOTA } = require('./null-quota');
const AGY_USAGE = require('./antigravity-usage');
const AGY_MODELS_REPORT = require('./antigravity-models'); // PURE: `agy models` parsed as data (the door reads stdout only)
const AGY_WALL = require('./antigravity-wall');
const { AGY_SLASH_COMMANDS } = require('./antigravity-slash');
const { HARNESS_SETTINGS } = require('../harness-settings');
const AS = require('../agy-store');
const AGY_ARTIFACTS = require('./artifacts-of.js').antigravity; // lane agy-status-bar-facts: reads agy's own write_file/edit_file (abs Path), else the ACP reader
const AGY_BACKFILL = require('../agy-backfill'); // a sub that ALREADY RAN under an older wrapper: its card from the store
const RR = require('../run-reads.js'); // one ask per file of the mount per synchronous run
const ASK = require('./antigravity-hook.js'), CFG = require('../harness-config.js');   // r19884: our entry in front of its question tool
const SR = require('../store-read.js'); // B-f276 (s1126): a stat that failed is «missing» only when it says ENOENT — never «not there»

/** The model slugs, each with its PROVENANCE. «measured»: `agy models` under a signed-in account on agy 1.5.5, 2026-11-10
 *  (Gemini 4 Carbon, generally available that day, first as agy orders it; the «low» level of Argon and 3.8 Flash).
 *  «docs»: the headless docs' list (`agy models` needs a sign-in — measured). The rows agy 1.5.5 no longer listed for that
 *  account (3.7 / 3.6 Flash, 3.1 Pro) STAY: another plan may still list them, and agy refuses an unknown slug by name
 *  (headless never falls back), so a stale row costs a refusal with words while dropping it costs a person on an older plan
 *  a row. The non-Gemini slugs agy offers (claude-opus-5-5-*, claude-sonnet-5-5-*, gpt-oss-120b-medium) are NOT rows —
 *  their windows through agy are not documented, and the bar may never guess — but they are typeable through Custom…
 *  (no validator on the way refuses them: test-agy-harness pins the road). THE ROOT (lane agy-models-report): this list is
 *  only the answer BEFORE agy has reported — `modelsReport` below: `agy models` read for ONE account when a person opens a
 *  model menu or presses «Refresh from Antigravity» (src/server/cli-models-door.js; never a timer — it is a vendor call under
 *  a subscription sign-in); the menu then offers exactly what agy reported for that account, labels and order its own. */
const AGY_MODEL_ROWS = [
  ['gemini-4-carbon-medium', 'measured'], ['gemini-4-carbon-high', 'measured'], ['gemini-4-carbon-low', 'measured'],
  ['gemini-4-argon-high', 'docs'], ['gemini-4-argon-medium', 'docs'], ['gemini-4-argon-low', 'measured'],
  ['gemini-3.8-flash-high', 'docs'], ['gemini-3.8-flash-medium', 'docs'], ['gemini-3.8-flash-low', 'measured'],
  ['gemini-3.7-flash-high', 'docs'], ['gemini-3.7-flash-medium', 'docs'], ['gemini-3.6-flash-high', 'docs'], ['gemini-3.6-flash-medium', 'docs'], ['gemini-3.1-pro-high', 'docs'],
];
const AGY_MODELS = Object.freeze(AGY_MODEL_ROWS.map(([id]) => Object.freeze({ id, label: id })));
const models = () => [{ id: '', label: 'Default' }, ...AGY_MODELS];
/** THE CONTEXT WINDOW PER MODEL (lane agy-status-bar-facts, 2026-10-21) — agy's stream names no window, so the status bar
 *  reads it from this table (`ui.statusBar.windows`, context 'table'). DOCUMENTED, not measured: Google's Gemini API model
 *  pages (ai.google.dev/gemini-api/docs/models/<code>), read 2026-10-21 — gemini-4-argon «Context window (unified input
 *  and output token limit) 1,048,576» (page of 2026-10-14); input token limit 1,048,576 for gemini-3.8-flash (2026-09-02),
 *  gemini-3.7-flash (2026-10-12; deprecated, routed to 3.8), gemini-3.6-flash (2026-07-30) and gemini-3.1-pro-preview
 *  (2026-10-09). agy's slugs are `<code>-<thinking level>`, so a row is a prefix (src/status-bar-facts.js windowOf). A slug
 *  not here (agy's other models, a newer one) ⇒ the bar says «window unknown» with the token count — never a guess. agy
 *  may checkpoint a long conversation before the model's window; the bar measures against the MODEL's window, as for
 *  claude and codex. The client META (src/lib/agent-meta.js) carries the same rows (test-harness-contract deep-compares). */
// gemini-4-carbon (2026-11-10): «Context window (unified input and output token limit) 1,048,576», thinking «Supported (low,
// medium, high)» — aistudio.google.com/docs/models/gemini-4-carbon («Latest update November 2026»), read 2026-11-10.
const AGY_CONTEXT_WINDOWS = Object.freeze([{ prefix: 'gemini-4-carbon', tokens: 1048576 }, { prefix: 'gemini-4-argon', tokens: 1048576 }, { prefix: 'gemini-3.8-flash', tokens: 1048576 }, { prefix: 'gemini-3.7-flash', tokens: 1048576 }, { prefix: 'gemini-3.6-flash', tokens: 1048576 }, { prefix: 'gemini-3.1-pro', tokens: 1048576 }].map(Object.freeze));

// ── NAMED ACCOUNTS = A HOME ROOT EACH (commit 2; 主开发's ruling 2026-10-20 11:29Z) ──
// MEASURED on agy 1.4.3 offline (bwrap --unshare-net, strace, no sign-in): agy keeps EVERYTHING under $HOME and
// ignores XDG_CONFIG_HOME; with no keyring it keeps the login in ONE file, `~/.gemini/antigravity-cli/
// antigravity-oauth-token` (read at every start, in every bus mode, after the keyring when one answers). The keyring
// is the OS one — SHARED by every HOME — and agy reaches it whenever a session bus is findable: the address in
// DBUS_SESSION_BUS_ADDRESS is dialed; with none, the hard-coded /run/user/<uid>/bus (present on a desktop) is
// probed; a `bus` under XDG_RUNTIME_DIR even makes it AUTOLAUNCH dbus-launch. `DBUS_SESSION_BUS_ADDRESS=disabled:`
// dials nothing and reads the file. So an account's spawn is HOME=<its root> + the bus disabled: the login is that
// root's file, never the person's keyring. The file is a SECRET AT REST we never read (only stat'ed for "signed
// in"), in a 0700 root (src/vault.js SECRETS_AT_REST names it).
const TOKEN_REL = path.join('.gemini', 'antigravity-cli', 'antigravity-oauth-token');
const ACCOUNT_MARK = '.vibespace-agy-account';   // the root is ours: the wrapper writes permission rules only under one
const LOGIN_CWD = '.vibespace-login';            // the login TUI's empty working dir (it trusts / indexes its cwd)
// THE ROOT IS A FARM of the person's HOME: every entry is a symlink to the real one, so the agent's own commands (git,
// ssh, npm, gh's files …) see the person's dotfiles — except agy's own state, which is per account: .gemini's
// antigravity* dirs and .config/antigravity (plugin secrets). Inside antigravity-cli the person's customizations are
// linked (hooks, skills, plugins, workflows); settings.json is the ACCOUNT'S OWN file (seeded once from the machine's)
// — a rule "Allow and retry" adds lands there, never in the person's global file.
const OWN_TOP = ['.gemini', '.config', ACCOUNT_MARK, LOGIN_CWD];
const OWN_GEMINI = ['antigravity-cli', 'antigravity', 'antigravity-ide'];
const OWN_CONFIG = ['antigravity'];
const SHARED_CLI = ['hooks.json', 'skills', 'plugins', 'workflows'];
const machineHome = () => os.homedir();
// B-f276 (lane login-request-card, s1126 — THE STORE-READ LAW on the account's root): the release asked `fs.existsSync`, which
// answers false on ANY failure — an I/O error, a refusal, a timeout on the storage — and then wrote over what was there (the
// account's own settings.json, its allow rules with it, replaced by the machine's copy or «{}»), unlinked a link whose target only
// could not be read, or emptied the whole farm when the machine's HOME could not be listed. Now a failed stat or listing is
// «missing» only when it says ENOENT (store-read's own answer); any other code is UNREAD: nothing is written, linked or removed on
// it, and it is said once per path and code (the next spawn's seed reads again — the heal). The same calls, no new one on the loop.
/** → { state: 'there' } | { state: 'missing' } | { state: 'unreadable', code } — whether `p` is there, by the law (stat follows a link,
 *  as existsSync did) */
function* presenceOf(p) {
  try { yield ['stat', p]; return { state: 'there' }; } catch (error) { const a = SR.storeAnswer({ error }); return a.state === 'missing' ? { state: 'missing' } : { state: 'unreadable', code: a.code }; }
}
const UNREAD_SAID = new Set();   // `${path}|${code}` said once (bounded: a long outage over many accounts clears it, then says again)
function saidUnread(p, code, what) {
  const k = `${p}|${code}`;
  if (UNREAD_SAID.has(k)) return;
  if (UNREAD_SAID.size >= 256) UNREAD_SAID.clear();
  UNREAD_SAID.add(k);
  try { console.warn(`[antigravity] ${what} could not be read (${code}): ${p} — nothing was written over it; the next start of this account reads it again`); } catch { }
}

/** Mirror `real`'s entries into `dir` as symlinks, `own` excepted. Idempotent (a spawn refreshes it): a link whose
 *  target left is removed, a new entry is linked; a REAL file or dir in `dir` is never touched. */
function* linkFarm(dir, real, own) {
  let names = [];
  try { names = yield ['readdir', real]; } catch (error) {
    // B-f276 (s1126): a HOME that could not be LISTED is no empty HOME — the farm is kept as it is (its pass would unlink every link)
    const a = SR.storeAnswer({ error });
    if (a.state !== 'missing') { saidUnread(real, a.code, 'the folder the account mirrors'); return; }
    names = [];
  }
  const want = new Set(names.filter((n) => !own.includes(n)));
  let have = [];
  try { have = yield ['readdir', dir]; } catch { have = []; }
  for (const n of have) {
    if (own.includes(n) || want.has(n)) continue;
    try { if ((yield ['lstat', path.join(dir, n)]).isSymbolicLink()) yield ['unlink', path.join(dir, n)]; } catch { }
  }
  for (const n of want) {
    const p = path.join(dir, n);
    let st = null; try { st = yield ['lstat', p]; } catch { st = null; }
    if (st && !st.isSymbolicLink()) continue;
    if (st) { try { if ((yield ['readlink', p]) === path.join(real, n)) continue; yield ['unlink', p]; } catch { continue; } }
    try { yield ['symlink', path.join(real, n), p]; } catch { }
  }
}
function* mkdir700(d) { try { yield ['mkdir', d, { recursive: true, mode: 0o700 }]; yield ['chmod', d, 0o700]; } catch { } }
/** Build (or refresh) an account's HOME root `dir` from the machine's HOME `real`. */
function* seedWalk(dir, real, { hooks = false } = {}) {
  yield* mkdir700(dir);
  { const mark = path.join(dir, ACCOUNT_MARK), m = yield* presenceOf(mark);   // B-f276 (s1126): written only when truly missing
    if (m.state === 'missing') { try { yield ['writeFile', mark, 'An Antigravity account home kept by VibeSpace.\n', { mode: 0o600, flag: 'wx' }]; } catch { } }
    else if (m.state === 'unreadable') saidUnread(mark, m.code, 'the account mark'); }
  yield* mkdir700(path.join(dir, LOGIN_CWD));
  yield* linkFarm(dir, real, OWN_TOP);
  yield* mkdir700(path.join(dir, '.gemini'));
  yield* mkdir700(path.join(dir, '.config'));
  yield* linkFarm(path.join(dir, '.gemini'), path.join(real, '.gemini'), OWN_GEMINI);
  yield* linkFarm(path.join(dir, '.config'), path.join(real, '.config'), OWN_CONFIG);
  const cli = path.join(dir, '.gemini', 'antigravity-cli'), realCli = path.join(real, '.gemini', 'antigravity-cli');
  yield* mkdir700(cli);
  for (const n of SHARED_CLI) {
    const p = path.join(cli, n), t = path.join(realCli, n);
    let st = null; try { st = yield ['lstat', p]; } catch { st = null; }
    if (st && !st.isSymbolicLink()) continue;
    const tp = yield* presenceOf(t);   // B-f276 (s1126): the machine's file UNREAD keeps the account's link as it is
    if (tp.state === 'unreadable') { saidUnread(t, tp.code, 'a shared Antigravity file'); continue; }
    if (tp.state === 'missing') { if (st) { try { yield ['unlink', p]; } catch { } } continue; }
    if (!st) { try { yield ['symlink', t, p]; } catch { } }
  }
  if (hooks) yield* askHookHere(dir);   // (by a START, which makes the home off the hub's loop: a sign-in window's press asks nobody a question)
  const sp = path.join(cli, 'settings.json');
  const spHere = yield* presenceOf(sp);   // B-f276 (s1126): the account's OWN settings (its allow rules) — seeded ONLY when missing (a first run)
  if (spHere.state === 'unreadable') saidUnread(sp, spHere.code, "the account's own Antigravity settings");
  if (spHere.state === 'missing') {
    // B-f276 (s1126, the adversarial read's find): the machine's settings UNREAD is no «the machine has none» — a «{}» seeded then would
    // keep the account off the machine's rules for good (a file there is never seeded again): it is seeded at the next spawn that reads
    let seed = '{}\n', machineUnread = null;
    try { const raw = yield ['readFile', path.join(realCli, 'settings.json'), 'utf8']; try { JSON.parse(raw); seed = raw; } catch { } } catch (error) { const a = SR.storeAnswer({ error }); if (a.state !== 'missing') machineUnread = a.code; }
    if (machineUnread) saidUnread(path.join(realCli, 'settings.json'), machineUnread, "the machine's Antigravity settings (the account's first copy)"); else { try { yield ['writeFile', sp, seed, { mode: 0o600, flag: 'wx' }]; } catch { } }
  }
}
/** WHICH MODE ITS OWN SETTINGS NAME, FOR A START THAT NAMES NONE (主开发 r19992; the program's own page of its settings: src/harness-settings-words.js OWN_MODE) → a word of its modes · '' = none is saved there: it starts in Auto where that is available, else in
 *  its Default · null = not known. `agentMode`: its Default is saved as '' (the changelog of 1.5.7). `toolPermission` outranks it: «strict» asks of every mode but a plan, «always-proceed» of none; what the sandbox lets run without asking has no
 *  word among our modes, so beside an edits' mode it is not known */
function modeSavedIn(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  const m = s.agentMode, mode = m === undefined ? '' : m === '' ? 'default' : ['default', 'accept-edits', 'auto', 'plan'].includes(m) ? m : null, rule = s.toolPermission;
  if (!mode && mode !== '') return null;
  if (mode === 'plan' || rule === undefined || rule === 'request-review') return mode;
  return rule === 'strict' ? 'default' : rule === 'always-proceed' ? rule : rule === 'proceed-in-sandbox' && (mode === 'auto' || mode === '') ? mode : null;
}
const SETTINGS_REL = path.join('.gemini', 'antigravity-cli', 'settings.json'), SETTINGS_MAX = 1 << 20;
/** …read in the home that the conversation will run in. One that no start has made yet gets the machine's file (seedWalk), so that one is read for it. Nothing is made or written, and nothing else of the home is opened */
async function ownMode(home, real = machineHome()) {
  for (const root of home === real ? [real] : [home, real]) {
    const file = path.join(root, SETTINGS_REL);
    try { const st = await fs.promises.stat(file); if (!st.isFile() || st.size > SETTINGS_MAX) return null; return modeSavedIn(JSON.parse((await fs.promises.readFile(file, 'utf8')).replace(/^\uFEFF/, ''))); } catch (e) { if (!e || e.code !== 'ENOENT') return null; }
  }
  return '';
}
// THE HOOK IN FRONT OF ITS QUESTION TOOL (r19884), IN AN ACCOUNT'S OWN HOME. Its global hooks stand in ~/.gemini/config/hooks.json; the machine's own is written by the one writer of every CLI's file (src/harness-config.js), and an account's
// `.gemini/config` is a link to that folder where the person has one. Where not, the program makes a folder of its own there at its first start (it keeps its projects in it), which mirrors nothing: our one entry is then put into THAT folder's
// file, or taken out, by the same switch. `askWanted` → { on, cmd: our hook's command as the register writes it }, null: nobody here knows (a tool, a suite): the file is left as it is
const HOOKS_FILE = CFG.cliConfigFile(HARNESS_SETTINGS.antigravity.files.hooks, { createIfMissing: 'dir-exists' });
let askWanted = () => null;
function* askHookHere(dir) {
  const said = askWanted(); if (!said) return; const want = said.on === true, cfg = path.join(dir, '.gemini', 'config'), file = path.join(cfg, 'hooks.json');
  let st = null; try { st = yield ['lstat', cfg]; } catch { st = null; } if (st && !st.isDirectory()) return; if (!st) { if (!want) return; yield* mkdir700(cfg); }
  try { if ((yield ['lstat', file]).isSymbolicLink()) return; } catch { /* none there */ }   // (a link leads to a file that another one writes)
  let raw = null; try { raw = yield ['readFile', file, 'utf8']; } catch (error) { const a = SR.storeAnswer({ error }); if (a.state !== 'missing') { saidUnread(file, a.code, 'the account\'s own Antigravity hooks'); return; } }
  let root = {}; if (raw !== null) { try { root = JSON.parse(raw); } catch { root = null; } } if (!root || typeof root !== 'object' || Array.isArray(root)) { saidUnread(file, 'not JSON', 'the account\'s own Antigravity hooks'); return; }
  if (!(want ? CFG.registerNamedHook(root, ASK.HOOK, said.cmd) : CFG.stripNamedHook(root, ASK.HOOK))) return;
  try { yield ['replace', file, JSON.stringify(root, null, 2) + '\n']; } catch (e) { console.warn(`[accounts] an Antigravity account's own hooks could not be written (${(e && e.code) || 'an error'}): its question tool does not wait there till its next start`); }
}
// ONE WALK, RUN TWO WAYS (row B-04b2, lane hub-loop-stalls): a home is made or refreshed at every start of its account, in thirty calls and more. The walk hands each call out and is handed its
// answer, or its failure where it stands: `NOW` makes it on the spot (a sign-in window's press, a rig), `BESIDE` off the hub's loop (a start that waits: src/accounts.js resolveForStart).
// (`wx`: the mark and the settings are written where there is none, also when the program itself made one between the look and the write.)
const NOW = { stat: (p) => fs.statSync(p), lstat: (p) => fs.lstatSync(p), readdir: (p) => fs.readdirSync(p), readlink: (p) => fs.readlinkSync(p), readFile: (p, o) => fs.readFileSync(p, o), mkdir: (p, o) => fs.mkdirSync(p, o),
  chmod: (p, m) => fs.chmodSync(p, m), symlink: (to, p) => fs.symlinkSync(to, p), unlink: (p) => fs.unlinkSync(p), writeFile: (p, body, o) => fs.writeFileSync(p, body, o) };
const BESIDE = { stat: (p) => fs.promises.stat(p), lstat: (p) => fs.promises.lstat(p), readdir: (p) => fs.promises.readdir(p), readlink: (p) => fs.promises.readlink(p), readFile: (p, o) => fs.promises.readFile(p, o), mkdir: (p, o) => fs.promises.mkdir(p, o),
  chmod: (p, m) => fs.promises.chmod(p, m), symlink: (to, p) => fs.promises.symlink(to, p), unlink: (p) => fs.promises.unlink(p), writeFile: (p, body, o) => fs.promises.writeFile(p, body, o), replace: replaceSynced };
/** a file's new bytes, on the disk before its name points at them: what stood there may be the person's own too */
async function replaceSynced(p, body) {
  const tmp = `${p}.vs-${process.pid}.tmp`; try { const fh = await fs.promises.open(tmp, 'w', 0o600); try { await fh.writeFile(body); await fh.sync(); } finally { await fh.close(); } await fs.promises.rename(tmp, p); } catch (e) { await fs.promises.unlink(tmp).catch(() => { }); throw e; }
}
function seedHomeRoot(dir, real = machineHome()) {
  const walk = seedWalk(dir, real);
  for (let r = walk.next(); !r.done;) { const [op, ...a] = r.value; let v, err = null; try { v = NOW[op](...a); } catch (e) { err = e; } r = err ? walk.throw(err) : walk.next(v); }
}
const seeding = new Map();   // an account's root → its walk while it is out: a second start of that account waits for the first one's
function seedHomeBeside(dir, real = machineHome()) {
  const out = seeding.get(dir); if (out) return out;
  const p = (async () => {
    const walk = seedWalk(dir, real, { hooks: true });
    for (let r = walk.next(); !r.done;) { const [op, ...a] = r.value; let v, err = null; try { v = await BESIDE[op](...a); } catch (e) { err = e; } r = err ? walk.throw(err) : walk.next(v); }
  })().finally(() => { seeding.delete(dir); });
  seeding.set(dir, p); return p;
}
/** Signed in? A STAT of the login file — never a read (it is the account's secret). B-f276 (s1126): a MISSING file is said apart
 *  from an unreadable one, as claude's reader says it (`absent`; any other failure carries its code as `unread`) — the accounts
 *  list's kept snapshot already holds an unreadable folder by name (account-display-facts seed) and never asks this then. */
function parseAgyAuthDir(dir, rd = RR) {   // rd: run-reads (the decision roads: a round or a start finds the file's stat read ahead, B-04b2), or the accounts list's kept snapshot (B-360d)
  let st = null, failed = null; try { st = rd.stat(path.join(dir, TOKEN_REL)); } catch (error) { st = null; failed = SR.storeAnswer({ error }); }
  if (st && st.isFile() && st.size > 0) return { loggedIn: true, authMode: 'google-login', email: null, subscriptionType: null };
  return failed && failed.state === 'missing' ? { loggedIn: false, absent: true } : failed ? { loggedIn: false, unread: failed.code } : { loggedIn: false };
}
const shq = (v) => "'" + String(v).replace(/'/g, "'\\''") + "'";
/** The spawn env of an account: its root as HOME and the bus disabled (the login is the root's file). */
const spawnEnvOf = (dir) => ({ HOME: dir, DBUS_SESSION_BUS_ADDRESS: 'disabled:' });
/** 主开发 r11691 S1 — THE CAPTURE READS, IT NEVER SEEDS: a named account's spawn environment for scripts/agy-usage-capture.mjs (run by hand)
 *  WITHOUT the seeding step — the home as the hub keeps it (the seed reads the CALLER's home: run under another home it would unlink every
 *  link of the account's home that home lacks). Refused by name where the account's login folder is absent. */
function captureEnvOf(dir) {
  const login = path.join(dir, path.dirname(TOKEN_REL));
  if (!fs.existsSync(login)) throw Object.assign(new Error(`${dir} has no Antigravity login folder (${path.dirname(TOKEN_REL)}) — not captured`), { code: 'no-login-folder' });
  return spawnEnvOf(dir);
}

/** THE QUOTA CONTRACT (lane antigravity-card-fixes): NULL_QUOTA's honest nothing — NO probe rung (`'cli-usage'` would arm claude's auto-cli TIMER, src/server/auto-cli-loop.js,
 *  and spawn `claude -p /usage` on these accounts) — plus `onDemand`: the usage command agy answers without a turn,
 *  read for ONE named account on a person's Re-check by src/server/cli-usage-door.js, in the account's own HOME root
 *  (cwd = its empty login dir), judged + parsed by antigravity-usage.js. Its pool is MEMBER-BOUND (B-4373): agy keeps a
 *  conversation in its HOME root's own store, so a conversation never moves to another account — the pool picks the account a NEW one starts on.
 *  THE PASSIVE HALF (lane agy-wall-signal, 2026-11-02): a wall the stream names IS a reading — `signalFromStream` reads the
 *  wrapper's refusal (./antigravity-wall.js) and src/server/stream-wall.js writes it (the limit at 100 % until the reset
 *  agy named); `onDemand.onWallSignal` (the owner's ruling «A»): that wall fires ONE on-demand read of the account
 *  (judge-gated, once per account per reset, never a timer) whose measured numbers replace the stream's 100 %.
 *  `onDemand.afterTurn` (the owner's ruling of 2026-12-01, which replaced the stretch-of-work read of 2026-11-14): ONE read after
 *  each turn of the account (src/server/after-turn-read.js; at most one in five minutes an account, an owed one at the floor's end). */
const AGY_QUOTA = Object.freeze({
  ...NULL_QUOTA,
  predict: 'antigravity', // its prediction adapter, by name (src/harnesses/predict-adapters.js)
  signalFromStream: AGY_WALL.signalFromStream,
  // THE LIMIT A MODEL SPENDS (B-4373 unit A, the memo's unit 1): the limit id agy's quota names for a model — its model GROUP
  // ('Gemini Models' | 'Claude and GPT models', antigravity-wall modelGroupOf, the rule the stream's wall reads by); null = no
  // known group (the pick then judges by the tightest limit, never a guess). Read by the member-bound pool's pick only
  limitIdOf: (model) => AGY_WALL.modelGroupOf(model),
  onDemand: Object.freeze({ argv: AGY_USAGE.USAGE_ARGV, source: AGY_USAGE.USAGE_SOURCE, judge: AGY_USAGE.judgeUsageAnswer, cwdOf: (env) => path.join(env.HOME, LOGIN_CWD), onWallSignal: true, afterTurn: true }),
});
/** THE MODELS AGY REPORTS FOR AN ACCOUNT (lane agy-models-report, the owner 2026-11-10): `agy models` — MEASURED on agy 1.5.5:
 *  «Fetching available models...» then `<id>\t<label>` per model the sign-in may use; signed out «Please sign in …», rc 0.
 *  Run by src/server/cli-models-door.js on a person's act only (a model menu OPENED, or «Refresh from Antigravity»), in the
 *  account's own HOME root (cwd = its empty login dir, as for `-p /usage`), at most once per 6 h per account (a failure: 15 min). */
const AGY_MODELS_REPORT_DOOR = Object.freeze({ argv: Object.freeze(['models']), parse: AGY_MODELS_REPORT.parseModelsAnswer, cwdOf: (env) => path.join(env.HOME, LOGIN_CWD), by: 'Antigravity' }); // `by`: who reports, in the menu's words

/** BILLING IDENTITY of a live agy session: a named Google account (its own HOME root) or the machine's own login. */
function agyBillingIdentity(s, { accounts, withHost }) {
  if (s._accountId) {
    const a = accounts.get(s._accountId);
    // B-4373 unit B (the memo's unit 3): a conversation of a member-bound pool keeps source login-account (the account it is bound to)
    // and adds its pool's NAME — never a pool source, so the pool-pin controls are never drawn for it
    const pool = s._poolMark && s._poolMark.pool ? accounts.get(s._poolMark.pool) : null;
    return withHost({ source: 'login-account', label: 'Google account', name: a?.name || 'Google', accountId: s._accountId, ...(pool ? { pool: pool.name || s._poolMark.pool, poolId: s._poolMark.pool, ...(s._poolPick && s._poolPick.pool === s._poolMark.pool ? { pick: s._poolPick } : {}) } : {}) });   // accountId / poolId: unit C's Pool row; the pick only while the conversation is in the pool it was made in (主开发 r10031 R1: a line never claims room it did not read, after a move too) (Session Properties)
  }
  return withHost({ source: 'login-cli', label: 'Google login' });
}

// ── SUBAGENTS (lane agy-subagent-cards, 2026-10-21) ──
/** THE HELPER DOOR: a FINISHED subagent card (the wrapper's `subagent` record — its status no longer running) names the
 *  sub's own transcript in the store it was read from (the record's account HOME root — data/agy-subs/<id> or this
 *  machine's login); its write_file / edit_file calls become THIS conversation's Artifacts rows `via` the sub. A running
 *  card, any other record, an id that is not a conversation id ⇒ [] with no disk read (src/agy-store.js builds the path —
 *  never the login file). */
function agyHelperTranscripts(record, ctx = {}) {
  const r = record || {};
  if (r.type !== 'acp' || r.kind !== 'subagent' || !r.status || r.status === 'running') return [];
  const rel = AS.storePaths(r.subId)?.transcriptFull;
  if (!rel || !AS.storeReadable(rel)) return [];
  const home = typeof ctx.home === 'string' && ctx.home ? ctx.home
    : (typeof r.home === 'string' && path.isAbsolute(r.home) && path.normalize(r.home) === r.home ? r.home : machineHome());
  return [{ file: path.join(home, '.gemini', 'antigravity-cli', ...rel.split('/')), via: { kind: 'subagent', name: String(r.role || r.typeName || 'subagent').slice(0, 120) } }];
}
/** The artifacts reader: the journal's ACP records (the ACP reader) and, through the helper door, a SUB's transcript
 *  lines — a write call names its path (agy-store artifactRecordsOf; MEASURED: write_file {Path, Content, Overwrite}). */
function agyArtifactsOf(rec) {
  if (rec && (rec.type === 'acp' || rec.method)) return AGY_ARTIFACTS(rec);
  return AS.artifactRecordsOf(rec).flatMap((x) => AGY_ARTIFACTS(x));
}

const creds = {
  subsDirName: 'agy-subs',                   // data/agy-subs/<id> = the account's HOME root (0700)
  idPrefix: 'agy',                           // agy-<12 hex> (accounts.createHomeSubscription)
  files: [],                                 // NOTHING is exported, imported or shipped: the login is a secret we never read
  authFile: TOKEN_REL,
  signInMark: null,                          // row B-8764: its login file is never read. Nor is it asked for: a conversation of its pool is bound to one account, so no member is ever set aside for a refusal
  bumpFile: null,
  hostFactsKey: 'antigravity',
  longLivedToken: false,
  supportsApiKeys: false,                    // Google logins only
  localOnly: true,                           // a named account runs on THIS machine (its login never leaves it)
  remoteSymlinks: {},
  ensureTargets: [],
  probe: null,
  sharedHome() { return machineHome(); },
  seedDir(dir) { seedHomeRoot(dir); },
  /** The spawn env (accounts._resolveHomeSpawn): refreshes the root's farm, then HOME + the bus disabled. NOT an
   *  `*EnvVar` field: those names are stripped from every agent and job (src/harness-env.js) — HOME never is. */
  spawnEnv(dir) { seedHomeRoot(dir); return spawnEnvOf(dir); },
  /** …for a start that can wait (row B-04b2): the same two, apart — the env at once, the home made beside the loop, before anything starts in it */
  spawnEnvBeside(dir) { return { env: spawnEnvOf(dir), home: () => seedHomeBeside(dir) }; },
  /** The login terminal («Add Google account (Antigravity)»): agy's OWN sign-in in its TUI — it prints a link and
   *  reads the code pasted back (the hub never sees a token), on the account's root, in an empty working dir. */
  loginCommand(dir) {
    const env = spawnEnvOf(dir);
    return `cd ${shq(path.join(dir, LOGIN_CWD))} && HOME=${shq(env.HOME)} DBUS_SESSION_BUS_ADDRESS=${env.DBUS_SESSION_BUS_ADDRESS} ${shq(process.env.ANTIGRAVITY_CMD || 'agy')}`;
  },
  ledgerType: 'antigravity-subscription',
  // the names agy reads as a login (its binary + docs): an ambient copy would bill a session for a login it did not
  // pick — stripped from agents and jobs (src/harness-env.js); there is no homeEnvVar (HOME is everyone's)
  keyEnvVars: ['GEMINI_API_KEY', 'AGY_ADC_AUTH', 'GOOGLE_GEMINI_BASE_URL'],
  loginLabel: 'Google',
  defaultIdField: 'defaultAntigravityAccountId',
  spawnForm: 'isolated-home',                // accounts.resolveForSpawn: spawnEnv(the account's root)
  keychainSensitive: false,
  parseAuth: parseAgyAuthDir,
  displayFiles: (dir) => [{ path: path.join(dir, TOKEN_REL), stat: true }],   // the file parseAuth stats — its STAT alone, off the loop (B-360d): never read, as at the release (it is the account's secret)
  parseAuthFile: (file) => parseAgyAuthDir(path.resolve(path.dirname(file), '..', '..')),
  machineFile: TOKEN_REL,   // …and the same file under a paired machine's home (row B-6631, src/program-facts.js): does it hold something, never what
  /** The machine's own login for the Agents panel (GET /api/backend-status) — a stat, never a spawn, never a read.
   *  No file may still mean signed in: with a session bus agy keeps the machine login in the OS keyring (unknown). */
  machineStatus({ cmd } = {}) {
    const installed = typeof cmd === 'string' && cmd.startsWith('/');
    const info = parseAgyAuthDir(machineHome());
    return { installed, cmdPath: installed ? cmd : null, version: null, loggedIn: info.loggedIn ? true : null, email: null, loginMethod: info.loggedIn ? 'google-login' : null };
  },
};

/** the files of one conversation, in the accounts' folders, or in those that VibeSpace set aside (there a second state of it may lie beside the first: src/agy-aside.js). Folders that cannot be listed are not «none» */
const filesIn = (kept) => ({ home: '.gemini/antigravity-cli', homes: async (dataDir) => { const D = require('../agy-discover'), roots = await D.rootsOf(dataDir); if (roots.unread.includes(kept ? D.KEPT : D.SUBS)) throw Object.assign(new Error('the folders of the accounts could not be listed'), { code: 'roots-unread' }); return roots.filter((r) => !!r.kept === kept).map((r) => path.join(r.home, '.gemini', 'antigravity-cli')); }, globs: (id) => [`conversations/${id}.db`, `conversations/${id}.db-*`, `brain/${id}`, ...(kept ? [`brain/${id}-again*`] : [])], itself: (id) => [`conversations/${id}.db`], below: (id) => `brain/${id}/.system_generated/subagents`, shared: ['title'] });

module.exports = {
  id: 'antigravity',
  label: 'Antigravity CLI',
  kind: 'chat',
  caps: BACKEND_CAPS.antigravity,
  Adapter: AgyAdapter,
  // cli-env resolves the executable at boot (exe.command, ANTIGRAVITY_CMD overrides; the bare name when nothing is
  // found) and hands the shared wrapper paths; a status read re-checks it (src/server/cli-cmd.js `check` — an agy
  // installed after boot is seen without a restart, lane antigravity-card-fixes); the chat wrapper is agy's own
  adapterConfig: (cfg) => ({
    harnessId: 'antigravity',
    label: 'Antigravity CLI',
    commandName: 'agy',
    command: (cfg.acpCommands && cfg.acpCommands.antigravity) || null,
    env: {},
    chatWrapper: path.join(path.dirname(cfg.acpWrapper || path.join(__dirname, '..', '..', 'data', 'bin', 'acp-wrapper.js')), 'agy-wrapper.js'),
    ptyWrapper: cfg.ptyWrapper,
    modeOrder: BACKEND_CAPS.antigravity.modeOrder,   // row B-b79a: which of its modes is narrower, for its wrapper
  }),
  exe: { command: 'agy' },     // the agent executable cli-env resolves (the `acp` row's twin for a non-ACP agent)
  laidAt: Object.freeze([Object.freeze({ word: '.local/bin/agy', file: '.local/bin/agy' })]),   // row B-6631: where its installer lays it (src/cli-update-plan.js planRemove)
  ownUpdate: Object.freeze(['update']),   // 主开发 r5800: agy's own updater (`agy update`) — the update door runs it as the shell's path
  wrapper: 'data/bin/agy-wrapper.js',
  // r11718 U1 (the memo's unit 6): the wrapper ends ONLY AFTER ITS CLI (its input closed, SIGTERM at 0.5 s, SIGKILL at 5 s, then its
  // last words' tail): the hub's end never signals it harder before this bound (src/ws-handler.js endLocalDtach) — a fact this row states
  wrapperEndBoundMs: 6500,
  Normalizer: AcpMessageManager,
  store: {
    // what the program keeps of one conversation (row B-333c: src/program-files.js), in each account's folder: its database, and the folder with its transcripts, messages and long answers. Each helper it began is a conversation of its own that no list shows: named in that
    // folder (`below`), it goes with it. The title stands in one index for all of them, which is the program's, and stays
    ownFiles: filesIn(false),
    asideFiles: filesIn(true),   // …and where VibeSpace set them aside (src/agy-aside.js): its own by then, so they go with a deletion whatever is said of the program's (src/server/conversation-delete-wiring.js)
    // THE LIST (lane dead-socket-keeps-chat-meta): every account root's own index (conversation_summaries.db) — a title and
    // the last write per conversation, read by a child (src/agy-discover.js); a stopped one resumes with its row's account
    discover: (opts) => require('../agy-discover').discover({ ...(opts || {}), harnessId: 'antigravity' }),
    // 主开发 r7105 (B3): the accounts that HOLD a conversation, by its own file in each account root (a pool's resume lands only on one)
    holders: (id) => require('../agy-discover').holdersOf(id),
    // row B-333c: its conversations stand in the folder of their account. Before that is wiped they are set aside (src/accounts.js), and how many that are is asked first
    setAside: (home, id, dataDir) => require('../agy-aside').setAside(home, id, dataDir),
    asideForget: (ids, dataDir) => require('../agy-aside').forget(ids, dataDir),   // …and the titles of those that a person deletes go out of the index there
    countOf: (accountId, opts) => require('../agy-discover').countOf(accountId, opts),
    // agy keeps conversations in its own sqlite (~/.gemini/antigravity-cli/conversation_summaries.db) — no per-
    // conversation file to locate; the wrapper journal is the history (the ACP rule) — read with the cards of subs that
    // already ran under a wrapper older than the cards (src/agy-backfill.js, the cards' addendum) and, before the
    // kept head and the ring, the conversation's own steps from agy's transcript.jsonl (lane agy-harness-fixes)
    locate: () => null,
    resumeIdOf: (meta) => (meta && AS.isId(meta.backendSessionId) ? meta.backendSessionId : null), // THE RESUMABLE ID (boot-restore): agy's conversation uuid (`--conversation <id>`)
    accountBound: true, // a conversation lives in ITS account root's store (routes/sessions heldAccountOf): a resume goes to that account or is refused — never the default
    SessionMessages: AGY_BACKFILL.AgySessionMessages,
    ringReader: true,   // B-54e3 (主开发 r14465): its reader with { ringOnly: true } reads the journal ring alone; a shown attach reads the kept steps and the helper cards again by the warm, off the loop
    // E8 unit 8a (主开发 r15393): what the hub's ring of the journal cuts is KEPT ON DISK (src/server/journal-head.js, the ACP stores' own word), so the
    // whole read holds what agy's transcript does not: a skipped tool's card and its answer, the notices, a helper's card and steps. (A picture sent is
    // no such thing: this wrapper records it as text, its file's path.) The transcript gives what stands before the head. A session whose keep failed is
    // judged per session (ringReadable / onlyHere)
    keepsHead: true,
    // row B-333c: a conversation's record is made of the lines VibeSpace has of it, by the reader that says what those lines made; its history is opened from that
    recordFrom: 'lines', recordMakes: 'antigravityLines',
    recordBeside: 'agy',   // …and who lays its transcript beside them, for a list that is read with no record (src/record-source.js joinOf)
    // …and its transcript fills the places that none of our lines have (src/agy-record-source.js). IN WHOSE HOME IT STANDS: of a window that runs in its account's; of a conversation that nobody runs in those of the accounts that hold it, as its resume asks (`holders`). Where that could not be read there is no record now: «not read» is no «there is none». No home at all: agy does not have it any more. `kept`: its account was removed here, and VibeSpace set its conversations aside (src/agy-aside.js): they are read there, and nobody can go on with them
    recordFill: async (conv, { account, dataDir } = {}) => {
      const homeOf = (id) => AGY_BACKFILL.homeOf({ _accountId: id }, { dataDir, stat: false }); if (account !== undefined) return { by: 'agy', homes: [homeOf(account)].filter(Boolean) };
      const h = await require('../agy-discover').holdersOf(conv, dataDir); if (!h) return null; const its = h.holders.length ? h.holders : h.kept; if (!its.length && (h.unread.length || h.keptUnread)) return { no: 'storage' };
      return { by: 'agy', homes: its.map(homeOf).filter(Boolean), ...(its === h.kept && its.length ? { kept: true } : {}) };
    },
    // the pre-read hook (S3): the conversation's transcript read ONCE, async, kept bounded — the reader splices the steps
    // before the ring from it (never a synchronous read on the attach path); opts.session names the account's root. B-299b
    // A1: + the cards of its subs that already ran, read off the loop — for a reader with no live session (View History,
    // the history page of a stopped conversation) under the login of the account that holds it (`findHolder`). THE CARDS ARE ASKED FOR AND NOT
    // WAITED FOR (row B-512b): the history goes out, and each card comes to its row when it is read (`lateCards`)
    warmTranscript: async (id, cwd, opts) => {
      const o = opts || {}, ok = await AGY_BACKFILL.warmHistory(id, { session: o.session || null, remote: !!o.remote });
      const cards = o.remote ? null : AGY_BACKFILL.warmCards(o.session || { backend: 'antigravity', backendSessionId: id, buffer: '' });
      if (AGY_BACKFILL.readInPlace()) await cards;   // (a machine's agent ships no worker: they are read already)
      return ok;
    },
    // what a drawn list still waits for, given to its rows as it is read (src/normalizers.js helperCardsLate, helperCardsAsked: `cardsFor` = the rows a
    // window names by their calls), and the one answer that waits for the cards because it comes once: the search of a stopped conversation
    // (src/transcript-service.js searchIndexed)
    lateCards: (session, how) => AGY_BACKFILL.lateCards(session, how),
    cardsFor: (session, calls) => AGY_BACKFILL.cardsFor(session, calls),
    cardsForOnce: async (id, { session = null } = {}) => { await AGY_BACKFILL.warmHistory(id, { session }); await AGY_BACKFILL.warmCards(session || { backend: 'antigravity', backendSessionId: id, buffer: '' }, { waitMs: session ? AGY_BACKFILL.CARDS_ONCE_LIVE_MS : AGY_BACKFILL.CARDS_ONCE_WAIT_MS }); },
    // the turn end of a conversation an OLD wrapper still serves (dtach kept its code across the update): the cards of
    // its card-less invoke_subagent rows, read from the store — records acp-events routes as if journaled
    afterTurn: (session) => AGY_BACKFILL.afterTurn(session),
  },
  // THE COMMAND SANDBOX (lane lg-providers, 主开发 r5749 unit two / r5751): agy runs each agent shell command in a Linux namespace
  // sandbox that hides the host's processes — a nested PID namespace with its OWN /proc. A machine whose /proc is masked (a
  // container's) refuses that mount while every switch the vendor reads says «available», so the CLI does not fall back and its
  // helper dies at use. DECLARED here, never a branch on the vendor's name: `needs` = what the check tries (src/machine-probes.js
  // nestedProcFact), `failWords` = the CLI's own words on a command its sandbox failed (the wrapper's card). No default mode rides it:
  // what another mode does with the sandbox is not stated by the CLI's pages (主开发 r6248 — a measure first).
  sandbox: Object.freeze({ needs: 'nested-proc', failWords: 'connecting to sandbox server' }),
  quota: AGY_QUOTA,            // the wall signal (passive) + the `-p /usage` reading on a Re-check or ONE per wall (no turn — agy's own changelog)
  // AUTO-RESUME'S RESUME VERB (the owner's word of 2026-12-22, 主开发 r15151 / r15169): a user line on the wrapper's stdin, as every
  // harness on this road is typed to — for ONE occasion only (`only`): its pool moved the conversation to another account at a limit and
  // it goes on there. No timed wait is ever armed for it (the core refuses every other cause), so its switch says that and no more.
  // `stopReached` = the proof asked before that continue: the stopped message is in the conversation's own transcript; else nothing is sent.
  resume: {
    form: 'prompt',
    only: 'bound-move',
    deliver: (session, text, deps) => !!deps.sendChatInput(session, text),
    stopReached: (stop, opts) => AGY_BACKFILL.stopReached(stop, opts),
  },
  // the billing row: a Google login per account (its HOME root), no API keys / long-lived token; the usage of a named
  // account rides /api/usage's homeAccounts map (the Re-check reading), not a billing-row store. effortLevels = agy's own
  // --effort list (the adapter's AGY_EFFORTS, the one place) and NO effortExtras: the menu offers exactly these (lane
  // effort-menu-per-harness — it used to offer claude's ultracode); effortReport null = no turn reports its effort.
  // modelEffort 'slug-suffix' (lane lg-providers, 主开发 r5749): agy's own model slugs end in their thinking level (`agy models`:
  // «gemini-4-carbon-high» = «Gemini 4 Carbon (High)»), so a model FIXES its effort — no second control, no --effort sent
  // (src/effort-verdict.js, the ONE verdict every door reads: the CLI refused «max» beside a «-high» slug and ended the conversation).
  ui: { billing: { globalLogin: 'Google login', cliLogin: 'Google login', pickLogin: 'Google login (Antigravity CLI)', pickLoginHost: 'Google login (on the host)', planSuffix: '', switchLogin: 'Google login', accountLogin: 'Google', defaultIdField: 'defaultAntigravityAccountId', apiKeys: false, longLivedToken: false, hostLogin: false, machineUsage: false, usage: null, globalUsageKey: null, estimates: false }, effortReport: null, effortLevels: AGY_EFFORTS, modelEffort: 'slug-suffix', modelLock: true, legacyIds: false, resumeResend: false, subagents: 'cards', statusBar: { context: 'table', cache: true, odometer: true, model: true, duration: true, windows: AGY_CONTEXT_WINDOWS } },
  creds,
  billingIdentity: agyBillingIdentity,
  settingsPrefix: 'antigravity',
  settings: HARNESS_SETTINGS.antigravity,
  spawn: { permissionOrder: BACKEND_CAPS.antigravity.modeOrder },   // row B-4492: which of its modes is the stricter
  ownMode,   // 主开发 r19992: which mode its own setting names now, for a person who picks none (src/server/permission-rules.js modeNow)
  configFiles: { hooks: HOOKS_FILE },   // (our one entry, in front of its question tool: `inject.askHook`)
  models,
  // the models agy reports for an account (the menu's rows once it has; `models` above = the answer before) — a person's act only
  modelsReport: AGY_MODELS_REPORT_DOOR,
  artifactTools: require('./artifacts-of.js').AGY_ARTIFACT_TOOLS,
  // the journal's tool records carry agy's tool_info (no `diff` content): agy's OWN reader (lane agy-status-bar-facts —
  // MEASURED: write_file / edit_file with an absolute `Path`) reads the parent's writes (agyArtifactsOf below), and a
  // SUB's writes arrive through the helper door; text chunks still go through the ACP reader
  refusalOf: null,   // B-e243: the vendor's refusal of a model is NOT MEASURED for Antigravity — no card, its words as today
  // row B-5418: how each state is known (./now-from.js)
  nowFrom: (({ recorded, format, count, names }) => Object.freeze({
    begins: recorded('1.5.25', 'the prompt goes to its process'), ends: recorded('1.5.25', 'the line «result» of its stream'), thinks: null, writes: recorded('1.5.25', 'the pieces of its answer, till that step is done'),
    runs: format('the step of a command, active till it is done'), works: recorded('1.5.25', 'any other step of a tool, active till it is done'), yes: format('a step that it left out for want of a yes, once its turn is over: it cannot stand still for one'), asks: recorded('1.6.4', 'our hook in front of its question tool (ask_question), held till the person answers: src/agy-ask.js'),
    helpers: recorded('1.5.25', 'the step invoke_subagent, and the helper\'s own record'), behind: format('each helper\'s own conversation in its store, till its last step is done'), terminal: null,
    kept: (side) => ({ helpers: count(side.helpersOn) ?? count(side.subsOpen), asks: names(side.pendingRequests).filter((k) => (side.pendingRequests[k] || {}).last === true && side.pendingRequests[k].method === 'ask-question'), left: names(side.pendingRequests).filter((k) => (side.pendingRequests[k] || {}).last === true) }),   // (`subsOpen`: an older wrapper's, with those it still looks for · `last`: what its newest turn left out. A card stays open till somebody presses it, and the turns go on behind it; an older wrapper does not say which, and then nothing is said. A question of its own holds its turn; one that stands behind the turn, a helper's or one whose hook gave up, waits as a step that was left out does)
  }))(require('./now-from.js')),
  compactionSaid: null,   // its wrapper writes no word of one
  artifactsOf: agyArtifactsOf,
  // lane agy-subagent-cards: ui.subagents 'cards' — each invoke_subagent row is a card (the wrapper reads the store) that
  // opens the sub's own timeline as the virtual session sub-<id>; a finished sub's writes reach the Artifacts chip
  helperTranscriptsOf: agyHelperTranscripts,
  helperFilesBehind: true,   // row B-512b: a history does not wait for the files its helpers wrote (their transcripts are read beside it, up to 2 s long before): they are learned behind it
  // `askHook` (r19884): the entry that holds its question till the person answers, in a file of NAMED entries, for the hub's own machine alone (its other end is a wrapper, and those run here). `wantedBy`: who says whether our hooks are wanted (src/server/harness-config-sync.js)
  inject: { kind: 'acp', hookFile: null, hookEvents: [], sessionStartHonoured: false, askHook: Object.freeze({ file: HOOKS_FILE, entry: ASK.HOOK, wantedBy: (f) => { askWanted = f; } }) },
  brand: '/brand/antigravity.svg',
};
module.exports.AGY_MODELS = AGY_MODELS;
module.exports.AGY_MODEL_ROWS = Object.freeze(AGY_MODEL_ROWS.map((r) => Object.freeze([...r]))); // [slug, provenance] — test-agy-harness pins both halves
module.exports.AGY_QUOTA = AGY_QUOTA;
module.exports.AGY_SLASH_COMMANDS = AGY_SLASH_COMMANDS;   // the commands agy answers itself — the wrapper keeps exactly these out of its stream
module.exports.AGY_CONTEXT_WINDOWS = AGY_CONTEXT_WINDOWS;
module.exports.TOKEN_REL = TOKEN_REL;
module.exports.captureEnvOf = captureEnvOf;   // r11691 S1: the by-hand capture's env — read, never seeded
module.exports.ACCOUNT_MARK = ACCOUNT_MARK;
module.exports.seedHomeRoot = seedHomeRoot;
module.exports.seedHomeBeside = seedHomeBeside;
module.exports.parseAgyAuthDir = parseAgyAuthDir;
