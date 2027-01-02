#!/usr/bin/env node
// B-7e49 (lane bl-vault, 主开发 r2347): THE FAST HALF — ① the descriptor, ①b agy's slash list, ⑨ named accounts, ⑩ the /usage
// reading, ⑪ the executable (⑩ and ⑪ keep their short node children: the capture script 5 times, the wrapper's argv 6 times).
// The legs that drive the REAL wrapper through a chat over the fake agy (② – ⑧, ⑫ – ⑲) moved VERBATIM to the heavy
// twin scripts/test-agy-harness-wrappers.mjs; both files judge themselves at their end against ONE table of legs
// (scripts/lib/agy-harness-legs.mjs): each its own half, disjoint, whole — the 208 marks of the suite before the split. The
// header below describes the whole suite as it stood before the split.
// THE ANTIGRAVITY CLI HARNESS (lane antigravity-harness). The descriptor re-derived from what agy 1.4.3 MEASURED
// (scripts/fixtures/antigravity-cli-1.4.3.json), then the REAL data/bin/agy-wrapper.js drives the fake agy
// (scripts/fixtures/antigravity-agy, the headless stream-json contract) over plain pipes, and the journal it writes is
// read back through the ACP normalizer the harness shares:
//   ① the descriptor rows ⇄ the fixture (every flag the adapter passes is one agy's --help lists; effort / mode values;
//     the docs' model slugs; the derived never-armed auto-resume row; the job door's agy names)
//   ② one chat turn: the conversation id adopted from agy's init, the text, a tool step as a tool card, result = turn end,
//     the version recorded per spawn; the ACP normalizer renders the journal
//   ①b agy's OWN slash commands (lane agy-slash-guard-paths): ONE closed list = the measured fixture's, PURE, the wrapper's
//     one source; the table — a command answers its name, a line that starts with a path (the attachment's) or any other
//     "/…" is text — + its RED control (the base's first-character rule: the attachment message is «/home»); B-2063: + /settings and
//     /plugin, each pinned to a quoted line of the vendor's changelog since 1.4.3 (scripts/fixtures/antigravity-changes-1.6.1.json)
//   ㉝ THE UNPICKED MODE (B-2063): its words in three languages hold the vendor's condition (a saved mode first, else Auto where
//     available), and a start with no mode picked still carries no --mode + the reds
//   ㉞ THE PROBE'S ROAD (B-2063 unit 1): the heavy probe over the REAL program is run by word alone, so what it judges with is
//     driven here on planted texts (scripts/lib/agy-cli-record.mjs): which record judges a version, the help, its door and its
//     fence by its own text, and the record it prints without the sign-in link's query + the reds
//   ㉟ THE MODE THE CLI NAMED (B-2063 A + C): what the hub keeps and tells of the mode an init names where none is picked — the chat's
//     status from the journal, from an old sidecar alone, the live word to the windows — and the strict side of the settings row, Plan
//   ㊲ THE NEWEST RECORD (B-2063 unit 3): what the installed program printed offline, as it was printed and with nobody named in it; the
//     flags, modes and efforts the product sends, and its reader of the sign-in refusal, held to that record + the reds
//   ③ THE SLASH REFUSAL + its RED control (a wrapper copy that forwards it: agy ends the stream, exit 2)
//   ④ THE SOFT-DENY CARD + Allow once and retry (one turn with the bypass, then back) / Keep skipped / stale + its RED control
//     (a copy whose stderr reader drops it: the skip is silent); ④b the one-turn bypass never reaches a reordered user
//     turn + its RED control; ④c on a named account the rule door writes the ACCOUNT's settings.json (never through a
//     link — RED copy) and the auth notice names the account's sign-in door
//   ⑨ named accounts through the REAL accounts store: the HOME root + its farm, stat-only sign-in, the spawn env, the
//     remote refusal, the default, Sign in again, export without the login, remove never following a link
//   ⑩ the /usage reading: the judge's STOP rule (any turn sign ⇒ turn-started) + RED copy, no parser before a signed-in
//     capture, and scripts/agy-usage-capture.mjs against the fake agy (exit 2 / 0 / 3, redacted, the account env)
//   ⑤ a model / mode switch RESTARTS agy on the same conversation (--conversation), the next reply on the new flags
//   ⑥ Stop = restart on the same conversation, the turn ends cancelled; the queue's remove / edit
//   ⑦ resume (--conversation from the start), an agent error (AGY_ERROR + result ERROR), a text-only stream
//   ⑧ THE AUTH GATE: an unauthenticated agy is refused in seconds by name, and never gets a user line as its code
//   ⑫ THE SUBAGENT CARD (lane agy-subagent-cards): over a fixture agy store (scripts/fixtures/agy-store), the
//     invoke_subagent row → the `subagent` card record (linked by the task's spawning step), the sub's steps as `sub`
//     records, the row's own end, the card ending on the sub's answer (elapsed, files), the tail ON only while a sub
//     works and OFF after + its RED copy; an older agy (no subagent_info, no store) ⇒ no card, no error; no transcript ⇒
//     the db's rows (node:sqlite read-only) are the timeline; the ACP normalizer draws the card and the virtual session
//   ⑭ THE LIVE LANE (lane agy-peer-wake): the 'peer-message' frame — idle ⇒ a turn (the wake) with the «Message from»
//     head, busy ⇒ queued (a notification says steer:'unsupported'), no text ⇒ nothing, while agy restarts ⇒ queued and
//     delivered to the new process, not signed in ⇒ ok:false with its words, the queue at exit ⇒ back with its words; the
//     advert (peerMessage + notificationSteer:false) and the census of the answers (started early, run beside the rest)
// ⑮–⑲ lane agy-harness-fixes-2 (the owner 2026-10-25 — five linked bugs; started early, run beside the rest, each leg with
//   its RED copy): ⑮ THE MODE THROUGH THE RING — a chip-picked mode + a 1.2 MB reply: the journal's head (the `session`
//   record) is cut, the sidecar keeps meta.modes, chatStatus answers the mode AND its list (the base reader: an empty list);
//   ⑯ THE RESUME — the session's sidecar deleted (the hub's teardown), a new wrapper on the same conversation with no stated
//   mode runs in the conversation's own (--dangerously-skip-permissions), a stated mode wins (the base: agy's default);
//   ⑰ «required» is no tool: jetski's «a tool required the "command" permission» names `command` on the card and the retry;
//   ⑱ NO FALSE CARD on a nudge turn whose tool steps all completed, nor under bypass — a step never completed still gets
//   it; ⑲ A STOPPED PROCESS IS NEVER AN ERROR — steer / Stop: the old agy's «interrupted» raises nothing, while one from the
//   CURRENT process (no restart) is still said
// Run: node scripts/test-agy-harness.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratchDir, anchored, REAL_CLI_ALLOW, fencedProgram, fencedVerdict } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { LEGS, FILES, trackLegs, judge, controls } from './lib/agy-harness-legs.mjs';   // B-7e49 (主开发 r2347): the ONE table of this suite's legs and its twin's
import { verdictOf, gateOf } from './lib/check.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const WRAPPER = path.join(REPO, 'data/bin/agy-wrapper.js');
const STUB = path.join(REPO, 'scripts/fixtures/antigravity-agy');
const FX = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/antigravity-cli-1.4.3.json'), 'utf8'));
const CHANGES = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/antigravity-changes-1.6.1.json'), 'utf8'));   // B-2063: the vendor's changelog lines since 1.4.3, word for word
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 500) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = scratchDir('agy-harness');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
// a wrapper COPY lives at <root>/data/bin beside <root>/src → the repo's src, so its require of src/agy-store.js resolves
// (lane agy-subagent-cards: the wrapper's store parser is the shared module)
const MUTBIN = path.join(ROOT, 'data', 'bin');
fs.mkdirSync(MUTBIN, { recursive: true });
try { fs.symlinkSync(path.join(REPO, 'src'), path.join(ROOT, 'src')); } catch { }
const CLEAN_ENV = { ...process.env };
// THE CALLER'S OWN CONVERSATION IS NOT THIS SUITE'S (int402, 2026-11-14): a suite started from inside an agent
// conversation inherits the hub's injected CLAUDE_WEBUI_* names; the wrapper reads CLAUDE_WEBUI_SESSION_ID to keep a picture
// with its conversation when the cwd is temporary, so with the name left in, the picture leg wrote under data/chat-attachments/
// of the CALLER's conversation and was red. Every name the hub injects is dropped; a leg that wants one sets it itself.
for (const k of Object.keys(CLEAN_ENV)) if (/^VIBESPACE_|^ACP_WEBUI_|^AGY_|^CLAUDE_CODE_|^CLAUDE_WEBUI_/.test(k)) delete CLEAN_ENV[k];

const H = require(path.join(REPO, 'src/harnesses/index.js'));
const g = H.get('antigravity');
const { capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
const { HARNESS_SETTINGS } = require(path.join(REPO, 'src/harness-settings.js'));
const { AgyAdapter, agyFlags, AGY_MODES, AGY_EFFORTS } = require(path.join(REPO, 'src/adapters/agy.js'));
const { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
const HE = require(path.join(REPO, 'src/harness-env.js'));
const AS = require(path.join(REPO, 'src/agy-store.js'));   // the timing pair (2.369.405): the card a tail tick settles on, by the store's own cardOf

const LEG = trackLegs(console);   // B-7e49: each printed mark counted under its section's heading (judged at ⓣ)
console.log('— ① the descriptor, re-derived from what agy 1.4.3 measured');
{
  const helpFlags = Object.keys(FX.help.flags);
  {
    // r11718 U1 (the memo's unit 6): THE WRAPPER's END BOUND IS A FACT THE HARNESS STATES — agy's row covers its wrapper's own end (SIGKILL at
    // END_KILL_MS, then its last words' tail); NO other harness states one, so every other end waits as before; the hub's end reads it
    // through the registry (never a branch on a name)
    const wsrc = fs.readFileSync(path.join(REPO, 'data/bin/agy-wrapper.js'), 'utf8'), hsrc = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
    const killMs = Number((/: 5000;   \/\/ \(the env: a suite's seam\)/.test(wsrc) && 5000) || 0), tailMs = 500 + 100;
    const others = H.list().filter((x) => x && x.id !== 'antigravity' && x.wrapperEndBoundMs != null).map((x) => x.id);
    const bsrc = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
    // r11870 C3: the suites' seam never moves the wrapper's own hard signal past the built 5 s; C6: a survivor listed while its files were
    // read hands its harness to the end (its record read: the bound read there too)
    ok('r11718 U1: agy\'s descriptor STATES its wrapper\'s end bound, at least the wrapper\'s SIGKILL and its tail; no other harness states one; the hub\'s end waits max(its own, that) — read through the registry (r11870: the seam capped at the built 5 s; a listed survivor whose record was read hands its harness to the end)',
      Number(g.wrapperEndBoundMs) >= killMs + tailMs && killMs === 5000 && others.length === 0 && hsrc.includes('Math.max(END_BOUNDS.namedMs, ownBound)')
        && hsrc.includes('harnessOf(session.backend || (session._metaUnread && session._metaUnread.backend) || \'claude\') || {}).wrapperEndBoundMs')
        && wsrc.includes('Math.min(Number(process.env.AGY_WEBUI_END_KILL_MS), 5000) : 5000;') && /why: 'files', [^\n]*backend: typeof meta\.backend === 'string'/.test(bsrc),
      { bound: g.wrapperEndBoundMs, killMs, others });
  }
  {
    // r11724 (b): A CONFIRMED FACT IS BELIEVED ONLY FOR THE CLI THAT GAVE IT — the record names its CLI by number AND start and carries its own
    // moment; the hub keeps them AS STATED; a reader believes it only where they equal the wrapper's child NOW (a replayed record proves nothing)
    const WF = require(path.join(REPO, 'src/server/wrapper-files.js')), ev = fs.readFileSync(path.join(REPO, 'src/server/stdout/acp-events.js'), 'utf8');
    const rec = { id: 'c1', pid: 4242, start: 's9', at: 1000 };
    const cn = typeof WF.confirmedNow === 'function' ? WF.confirmedNow : () => true;
    const line = ev.split('\n').find((l) => l.includes("msg.how === 'confirmed'")) || '';
    ok('r11724: a confirmed record is believed only where it names the wrapper\'s child NOW (number AND start); an older CLI\'s (a restart, a replay) or one with no start proves nothing; the hub keeps its stated moment, never the read\'s clock',
      cn(rec, { childPid: 4242, childStart: 's9' }, 'c1') === true && cn(rec, { childPid: 4243, childStart: 's9' }) === false && cn(rec, { childPid: 4242, childStart: 's8' }) === false
        && cn({ ...rec, start: '' }, { childPid: 4242, childStart: '' }) === false && cn(rec, { childPid: 4242, childStart: 's9' }, 'c2') === false
        && cn(rec, { childPid: 4242, childStart: 's9', cliEnd: { pid: 4242, code: 0, signal: null, at: 2000 } }, 'c1') === false   // r11870 C2: never true of a CLI that is gone
        && /at: Number\.isFinite\(msg\.at\) \? msg\.at : null/.test(line) && !line.includes('Date.now()'), { line: line.trim().slice(0, 200) });
  }
  {
    // r11870 C5: the «confirmed» record is a fact for the hub — the page's reader stays off it, so what the page shows of the agent stands
    const mm = new AcpMessageManager('p');
    mm.convertHistory([{ type: 'acp', kind: 'session', sessionId: 'c1', how: 'load', agentInfo: { name: 'agy', title: 'Antigravity CLI', version: '1.5.20' } },
      { type: 'acp', kind: 'session', sessionId: 'c1', how: 'confirmed', pid: 4242, start: 's9', at: 1000 }]);
    const ai = mm._status && mm._status.agentInfo;
    ok('r11870 C5: a «confirmed» record leaves what the page shows of the agent as it was (its reader stays off that record)', !!ai && ai.name === 'agy' && ai.version === '1.5.20', ai);
  }
  ok('the executable is `agy` (cli-env resolves exe.command; ANTIGRAVITY_CMD overrides), the chat wrapper is agy\'s own', g.exe.command === 'agy' && g.wrapper === 'data/bin/agy-wrapper.js' && g.Adapter === AgyAdapter && verdictOf(fs.existsSync(path.join(REPO, g.wrapper))));
  ok('the journal is the ACP one: caps.streamProtocol acp-events + the ACP normalizer (agy itself is not ACP)', capsOf('antigravity').streamProtocol === 'acp-events' && g.Normalizer === AcpMessageManager && g.caps === capsOf('antigravity'));
  const all = agyFlags({ model: 'm', effort: 'max', permissionMode: 'plan', resumeId: 'c-1' });
  ok('every flag the adapter passes is one agy 1.4.3 --help lists', gateOf(['--model', '--effort', '--mode', '--conversation', '--dangerously-skip-permissions', '--prompt-interactive', '--input-format', '--output-format'].every((f) => helpFlags.includes(f))) && verdictOf(all.filter((a) => a.startsWith('--')).every((f) => helpFlags.includes(f))), all);
  ok('effort values = the binary\'s low|medium|high|xhigh|max (the docs said three)', AGY_EFFORTS.join('|') === 'low|medium|high|xhigh|max' && verdictOf(/low\|medium\|high\|xhigh\|max/.test(FX.help.flags['--effort'])));
  // lane effort-menu-per-harness: a level agy does not have is REFUSED BY NAME (it used to ride as no --effort at all, without a word)
  { let e = null; try { agyFlags({ effort: 'ultracode' }); } catch (x) { e = x; }
    ok('an effort agy does not have (claude\'s ultracode) THROWS effort_not_supported naming agy\'s levels — never dropped', e?.code === 'effort_not_supported' && JSON.stringify(e.levels) === JSON.stringify([...AGY_EFFORTS]) && verdictOf(/"ultracode"/.test(e.message)), e?.message);
    ok('the descriptor declares the SAME array as its effort menu (ui.effortLevels), no extras', g.ui.effortLevels === AGY_EFFORTS && !g.ui.effortExtras); }
  ok('our modes onto agy\'s: accept-edits / auto / plan = --mode (the binary\'s values), bypass = --dangerously-skip-permissions', gateOf(AGY_MODES.filter((m) => m !== 'bypassPermissions').every((m) => FX.help.flags['--mode'].includes(m)))
    && JSON.stringify(agyFlags({ permissionMode: 'bypassPermissions' })) === '["--dangerously-skip-permissions"]' && JSON.stringify(agyFlags({ permissionMode: 'default' })) === '[]');
  const ad = new AgyAdapter(g.adapterConfig({ acpCommands: { antigravity: '/opt/agy' }, acpWrapper: '/w/acp-wrapper.js', ptyWrapper: '/w/pty' }));
  const term = ad.buildSessionArgs({ mode: 'terminal', model: 'gemini-4-argon-high', effort: 'high', permissionMode: 'auto', resumeId: 'c-9' });
  ok('terminal = agy\'s TUI: --model / --effort / --mode / --conversation', term.cmd === '/opt/agy' && JSON.stringify(term.args) === JSON.stringify(['--model', 'gemini-4-argon-high', '--effort', 'high', '--mode', 'auto', '--conversation', 'c-9']) && term.wrapper === '/w/pty', term);
  // Gemini 4 Carbon (agy 1.5.5, 2026-11-10) rides both roads as typed
  const asked = ad.buildSessionArgs({ mode: 'terminal', permissionMode: 'auto', initialPrompt: 'look at the tide', extraArgs: ['--verbose', '--', 'a text'] }).args;
  ok('row B-4b24: the first prompt\'s flag stands in front of a bare «--» typed into the extra arguments (behind it, it would be text)', asked.slice(-5).join('|') === '--verbose|--prompt-interactive|look at the tide|--|a text', asked);
  const carbC = ad.buildSessionArgs({ mode: 'chat', model: 'gemini-4-carbon-medium', permissionMode: 'auto' }), carbT = ad.buildSessionArgs({ mode: 'terminal', model: 'gemini-4-carbon-high', permissionMode: 'auto' });
  ok('Gemini 4 Carbon: the wrapper env (chat) and --model (terminal), as typed', carbC.env.AGY_WEBUI_MODEL === 'gemini-4-carbon-medium' && verdictOf(carbT.args.join(' ').includes('--model gemini-4-carbon-high')));
  // A SLUG AGY OFFERS THAT IS NOT GEMINI is typeable through Custom… TODAY (the question of 2026-11-10): no provider record
  // serves the antigravity harness (accountProviderId → null ⇒ the menu is OPEN: the harness judges its own spellings),
  // resolvePick passes the id as typed, the descriptor carries it; the wrapper leg that runs it to agy's argv is the heavy twin's ⑦ (B-7e49)
  {
    const MPx = require(path.join(REPO, 'src/model-providers.js'));
    const pick = MPx.resolvePick(null, 'claude-opus-5-5-low'), menu = MPx.menuOf(null, [{ id: '', label: 'Default' }, { id: 'gemini-4-carbon-medium', label: 'x' }]);
    const nonG = ad.buildSessionArgs({ mode: 'chat', model: 'gpt-oss-120b-medium', permissionMode: 'auto' });
    ok('a non-Gemini slug agy offers (claude-opus-5-5-low, gpt-oss-120b-medium) passes every door on the way: no provider for the harness, an open menu, resolvePick as typed, the wrapper env',
      MPx.accountProviderId({ backend: 'antigravity' }) === null && menu.open === true && pick.ok === true && pick.model === 'claude-opus-5-5-low' && nonG.env.AGY_WEBUI_MODEL === 'gpt-oss-120b-medium', JSON.stringify({ pick, open: menu.open }));
  }
  const chat = ad.buildSessionArgs({ mode: 'chat', model: 'gemini-4-argon-high', permissionMode: 'bypassPermissions', resumeId: 'c-9' });
  ok('chat = the agy wrapper with the facts in AGY_WEBUI_* (never argv)', chat.wrapper === '/w/agy-wrapper.js' && chat.env.AGY_WEBUI_MODEL === 'gemini-4-argon-high' && chat.env.AGY_WEBUI_MODE === 'bypassPermissions' && chat.env.AGY_WEBUI_RESUME_ID === 'c-9' && chat.args.length === 0, chat);
  { // lane agy-gemini-4-carbon: the table = the docs' slugs (provenance «docs», in the docs' order) + the rows agy 1.5.5 listed
    // for a signed-in account (provenance «measured», 2026-11-10), each once — nothing else
    const AR = require(path.join(REPO, 'src/harnesses/antigravity.js')).AGY_MODEL_ROWS;
    const prov = (p) => AR.filter((r) => r[1] === p).map((r) => r[0]).join();
    const MEASURED = ['gemini-4-carbon-medium', 'gemini-4-carbon-high', 'gemini-4-carbon-low', 'gemini-4-argon-low', 'gemini-3.8-flash-low'];
    ok('the model table = the docs\' slugs (provenance «docs», their order) + the rows agy 1.5.5 listed signed in (provenance «measured») — each once, nothing else (agy models needs a sign-in — measured)',
      g.models().slice(1).map((m) => m.id).join() === AR.map((r) => r[0]).join() && prov('docs') === FX.models.slugs.join() && prov('measured') === MEASURED.join()
      && gateOf(AR.every((r) => r[1] === 'docs' || r[1] === 'measured')) && new Set(AR.map((r) => r[0])).size === AR.length && verdictOf(/sign in/i.test(FX.unauthenticated.models)));
  }
  const tbl = HARNESS_SETTINGS.antigravity;
  ok('settings: the table IS the descriptor\'s; its effort / mode options are agy\'s own values', g.settings === tbl && gateOf(tbl.rows.find((r) => r.key === 'defaultEffort').options.filter((o) => o.value).every((o) => AGY_EFFORTS.includes(o.value)))
    && verdictOf(tbl.rows.find((r) => r.key === 'defaultPermissionMode').options.filter((o) => o.value).every((o) => AGY_MODES.includes(o.value))));
  ok('auto-resume: a limit signal and a resume verb for ONE occasion, its pool\'s move at a limit (the owner\'s word of 2026-12-22)', JSON.stringify(capsOf('antigravity').autoResume) === JSON.stringify({ signal: true, resume: 'prompt', supported: true, only: 'bound-move' }));
  ok('commit 2 = named Google accounts, each its own HOME root (localOnly, nothing shipped); its pool member-bound (B-4373 unit C\'s flip)', !!g.creds && g.creds.spawnForm === 'isolated-home' && g.creds.localOnly === true && g.creds.files.length === 0 && capsOf('antigravity').pool === true && capsOf('antigravity').memberBound === true);
  ok('the job door strips agy\'s login names (GEMINI_API_KEY / AGY_ADC_AUTH / GOOGLE_GEMINI_BASE_URL — names the binary holds)', verdictOf(['GEMINI_API_KEY', 'AGY_ADC_AUTH', 'GOOGLE_GEMINI_BASE_URL'].every((n) => HE.VENDOR_CREDENTIAL_ENV.includes(n) && FX.env.names.includes(n))));
}

console.log('— ①b agy\'s OWN slash commands: ONE closed list (the measured fixture), a line that starts with a path is text');
{
  const SL = require(path.join(REPO, 'src/harnesses/antigravity-slash.js'));
  const modSrc = fs.readFileSync(path.join(REPO, 'src/harnesses/antigravity-slash.js'), 'utf8');
  const wSrc = fs.readFileSync(WRAPPER, 'utf8');
  const pinned = (list) => JSON.stringify(list) === JSON.stringify([...FX.slashInPrint.answeredWithoutATurn, ...CHANGES.slashInPrint.answeredWithoutATurn]);
  ok('the list IS the one agy 1.4.3 measured (the fixture\'s slashInPrint.answeredWithoutATurn — its own changelog) and the words the vendor\'s changelog puts in print mode since (antigravity-changes-1.6.1.json), nothing else, frozen; the descriptor exports the SAME array',
    pinned(SL.AGY_SLASH_COMMANDS) && FX.slashInPrint.provenance === 'changelog' && CHANGES.slashInPrint.provenance === 'changelog' && gateOf(Object.isFrozen(SL.AGY_SLASH_COMMANDS))
    && require(path.join(REPO, 'src/harnesses/antigravity.js')).AGY_SLASH_COMMANDS === SL.AGY_SLASH_COMMANDS, SL.AGY_SLASH_COMMANDS);
  const quoted = (word) => CHANGES.slashInPrint.lines.some((l) => /^\d+\.\d+\.\d+$/.test(l.version) && l.text.includes('`-p "' + word));
  ok(`B-2063: each of these words stands in a quoted line as the vendor writes a command print mode answers (\`-p "/word\`): ${CHANGES.slashInPrint.answeredWithoutATurn.join(', ')}; the words whose fate in a stream the vendor does not say are named and stay off the list (${CHANGES.notAdded.words.join(', ')})`,
    CHANGES.slashInPrint.answeredWithoutATurn.length === 2 && CHANGES.slashInPrint.answeredWithoutATurn.every(quoted) && !CHANGES.notAdded.words.some((w) => quoted(w) || SL.agySlashCommand(w) !== null), CHANGES.slashInPrint);
  ok('the module is PURE (no require, no import — the wrapper loads it beside src/) and names the fixtures its rows come from',
    !/\brequire\(|\bimport\b/.test(modSrc.replace(/^\s*\/\/.*$/gm, '')) && verdictOf(['antigravity-cli-1.4.3.json', 'antigravity-changes-1.6.1.json'].every((f) => modSrc.includes(`scripts/fixtures/${f}`))));
  ok('ONE definition: the wrapper requires that module and its guard asks agySlashCommand — no first-character test, no list of its own',
    gateOf(wSrc.includes("require(path.join(__dirname, '..', '..', 'src', 'harnesses', 'antigravity-slash.js'))")) && gateOf(wSrc.includes('  const word = agySlashCommand(text);\n')) && !wSrc.includes('^\\/[A-Za-z]') && !wSrc.includes("'/credits'"));
  const CMD = [['/model', '/model'], ['/usage opus', '/usage'], ['/help', '/help'], ['  /MODEL', '/model'], ['/Config\nthe next line', '/config'], ['/credits　全角空格', '/credits'], ['/plugin list', '/plugin'], ['/Settings', '/settings'], ...SL.AGY_SLASH_COMMANDS.map((c) => [c, c])];
  const TEXT = ['/home/u/x.zip 这里是…', '/tmp/a.txt', '~/x', './run.sh', '../up.sh', '/ 2', '/2026', '/notacommand hello', '/models', '/model/x', '/usage.txt', '/settings.json', '/plugins', '/plugin/x', '/plugin.zip 看看', 'hello /model', '', null, undefined];
  const bad = CMD.filter(([t, w]) => SL.agySlashCommand(t) !== w).concat(TEXT.filter((t) => SL.agySlashCommand(t) !== null).map((t) => [t, SL.agySlashCommand(t)]));
  ok(`the table: ${CMD.length} command lines answer their command (any case, args after whitespace); ${TEXT.length} lines are TEXT — the attachment's path first, /tmp/a.txt, ~/x, ./run.sh, "/ 2", /2026, /notacommand, /models, /model/x, /usage.txt, /settings.json, /plugins, /plugin/x`, bad.length === 0, bad);
  // RED CONTROL = the base's rule (2.369.340): the guard read the FIRST CHARACTER ("/" + a letter) and named the word after it
  const cut = "  const head = String(text == null ? '' : text).trimStart().split(/\\s/, 1)[0].toLowerCase();\n  return AGY_SLASH_COMMANDS.includes(head) ? head : null;\n";
  const BASE_RULE = "  const t = String(text == null ? '' : text).trimStart();\n  return /^\\/[A-Za-z]/.test(t) ? (t.match(/^\\/[\\w:-]+/) || ['/'])[0] : null;\n";
  const mp = path.join(ROOT, 'antigravity-slash-base.js');
  fs.writeFileSync(mp, editAnchor(modSrc, cut, BASE_RULE, "src/harnesses/antigravity-slash.js"));
  const base = require(mp).agySlashCommand;
  ok('RED CONTROL (the base\'s first-character rule): the attachment message IS the command «/home», /tmp/a.txt «/tmp», /notacommand a command',
    gateOf(modSrc.includes(cut)) && base('/home/u/x.zip 这里是…') === '/home' && base('/tmp/a.txt') === '/tmp' && base('/notacommand hello') === '/notacommand' && base('/model') === '/model', [base('/home/u/x.zip 这里是…'), base('/tmp/a.txt'), base('/notacommand hello')]);
  // B-2063, two more: the release's eleven words let both new commands through as text; a word no fixture names fails the pin above
  const MS = mutantCopies('agy-slash', REPO), TWO = ",\n  '/settings', '/plugin']);";
  const eleven = MS.load('src/harnesses/antigravity-slash.js', anchored(modSrc, TWO, ']);', 'the release\'s eleven words'), 'eleven');
  ok('RED CONTROL (the release\'s eleven words): /settings and «/plugin list» are TEXT there — they would reach agy\'s stream', eleven.AGY_SLASH_COMMANDS.length === 11 && eleven.agySlashCommand('/settings') === null && eleven.agySlashCommand('/plugin list') === null && eleven.agySlashCommand('/model') === '/model', eleven.AGY_SLASH_COMMANDS);
  const extra = MS.load('src/harnesses/antigravity-slash.js', anchored(modSrc, TWO, ",\n  '/settings', '/plugin', '/clear']);", 'a word no fixture names'), 'unpinned');
  ok('RED CONTROL (a word in the module that no fixture names, /clear): the pin of the list reads it false', extra.agySlashCommand('/clear') === '/clear' && !pinned(extra.AGY_SLASH_COMMANDS), extra.AGY_SLASH_COMMANDS);
}

console.log('— ⑨ NAMED ACCOUNTS: «Add Google account (Antigravity)» = a HOME root each (the real accounts store, a scratch data dir)');
{
  const H8 = require(path.join(REPO, 'src/harnesses/antigravity.js'));
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  // a scratch MACHINE HOME (os.homedir() reads HOME): the person's dotfiles, their agy customizations, their own login
  const MACHINE = path.join(ROOT, 'machine-home'), DATA = path.join(ROOT, 'data');
  for (const d of ['.ssh', '.gemini/config', '.gemini/antigravity-cli/skills', '.config/gh', '.config/antigravity']) fs.mkdirSync(path.join(MACHINE, d), { recursive: true });
  fs.writeFileSync(path.join(MACHINE, '.ssh/id_ed25519'), 'machine-key\n');
  fs.writeFileSync(path.join(MACHINE, '.gitconfig'), '[user]\n\tname = u\n');
  fs.writeFileSync(path.join(MACHINE, '.config/gh/hosts.yml'), 'gh\n');
  fs.writeFileSync(path.join(MACHINE, '.config/antigravity/plugin-secrets.json'), '{"machine":1}\n');
  fs.writeFileSync(path.join(MACHINE, '.gemini/antigravity-cli/settings.json'), '{"permissions":{"allow":["command(git)"]}}\n');
  fs.writeFileSync(path.join(MACHINE, H8.TOKEN_REL), 'MACHINE-LOGIN');
  fs.mkdirSync(DATA, { recursive: true });
  const prevHome = process.env.HOME; process.env.HOME = MACHINE;
  try {
    const am = new AccountManager({ dataDir: DATA });
    const c = am.createHomeSubscription('antigravity', { name: '' });
    ok('createHomeSubscription: an agy- id whose dir data/agy-subs/<id> is a 0700 HOME root, named by the login label', gateOf(/^agy-[0-9a-f]{12}$/.test(c.id)) && c.dir === path.join(DATA, 'agy-subs', c.id) && (fs.statSync(c.dir).mode & 0o777) === 0o700 && am.get(c.id).name === 'Google' && am.get(c.id).backend === 'antigravity');
    ok('…the login is agy\'s OWN sign-in (its TUI: a link + a pasted code) on that root, the bus disabled, in an empty working dir', c.loginCmd === `cd '${c.dir}/.vibespace-login' && HOME='${c.dir}' DBUS_SESSION_BUS_ADDRESS=disabled: 'agy'`, c.loginCmd);
    const L = (rel) => { try { return fs.readlinkSync(path.join(c.dir, rel)); } catch { return null; } };
    ok('THE FARM: the agent\'s own commands see the person\'s dotfiles (.ssh, .gitconfig, .config/gh, ~/.gemini/config are links)',
      L('.ssh') === path.join(MACHINE, '.ssh') && L('.gitconfig') === path.join(MACHINE, '.gitconfig') && L('.config/gh') === path.join(MACHINE, '.config/gh') && L('.gemini/config') === path.join(MACHINE, '.gemini/config'));
    ok('…agy\'s own state is per account: .gemini/antigravity-cli and .config/antigravity are the root\'s (no machine login, no machine plugin secrets)',
      gateOf(fs.lstatSync(path.join(c.dir, '.gemini/antigravity-cli')).isDirectory()) && !fs.existsSync(path.join(c.dir, H8.TOKEN_REL)) && !fs.existsSync(path.join(c.dir, '.config/antigravity')));
    const acctSettings = path.join(c.dir, '.gemini/antigravity-cli/settings.json');
    ok('…the person\'s agy customizations are linked (skills), settings.json is the ACCOUNT\'S OWN file seeded from the machine\'s',
      L('.gemini/antigravity-cli/skills') === path.join(MACHINE, '.gemini/antigravity-cli/skills') && gateOf(fs.lstatSync(acctSettings).isFile()) && JSON.parse(fs.readFileSync(acctSettings, 'utf8')).permissions.allow[0] === 'command(git)');
    let threw = ''; try { am.resolveForSpawn(c.id, 'antigravity'); } catch (e) { threw = e.message; }
    ok('before the sign-in: listed not logged in, and a spawn on it refuses by name', am.list().accounts.find((a) => a.id === c.id).loggedIn === false && verdictOf(/not logged in/.test(threw)), threw);
    fs.writeFileSync(path.join(c.dir, H8.TOKEN_REL), 'ACCOUNT-LOGIN', { mode: 0o600 }); // what agy's sign-in writes
    const fin = am.finalizeHomeSubscription(c.id);
    ok('finalize: logged in by a stat of agy\'s file (no identity read — the name stays until the person renames it)', fin.loggedIn === true && fin.email === null && am.get(c.id).name === 'Google', fin);
    fs.writeFileSync(path.join(MACHINE, '.npmrc'), 'registry\n'); // the person's HOME gains an entry after the account was made
    const sp = am.resolveForSpawn(c.id, 'antigravity');
    ok('a spawn on it: HOME = the account root + the bus disabled (process env, never argv), no secret, nothing to ship', sp.localEnv.HOME === c.dir && sp.localEnv.DBUS_SESSION_BUS_ADDRESS === 'disabled:' && sp.secret === null && sp.remoteCreds === null && sp.kind === 'antigravity-subscription', sp);
    ok('…and the spawn REFRESHED the farm (the new ~/.npmrc is linked)', L('.npmrc') === path.join(MACHINE, '.npmrc'));
    let rt = ''; try { am.resolveForSpawn(c.id, 'antigravity', { remote: true }); } catch (e) { rt = e.message; }
    ok('a REMOTE spawn on a named account is refused by name (localOnly: the login never leaves this machine)', verdictOf(/run on this machine only/.test(rt)), rt);
    // what the create refuses is never offered: the ONE verdict every page reads (evaluateOnHost) said «ship» for it wherever «Ship subscription logins» was on
    const onHost = (o, transport = 'ssh') => { const v = am.evaluateOnHost(am.get(c.id), { subscription: {}, codex: {}, hostSubs: [], hostSubEmails: {}, transport, hostId: 'host-b' }, o); return [v.usable, v.how, v.reason].join(); };
    const seen = [onHost({ allowShip: true }), onHost({}), onHost({ allowShip: true }, 'dial'), (() => { const v = am.evaluateOnHost(am.get(c.id), null); return [v.usable, v.how].join(); })()];
    ok('…and the verdict the pages read says so, «Ship subscription logins» on or off, an ssh machine or a paired one: this-machine-only; on this machine it starts', JSON.stringify(seen) === JSON.stringify(['false,,this-machine-only', 'false,,this-machine-only', 'false,,this-machine-only', 'true,local-env']), seen);
    const rel = (() => { const was = am._credsOf; am._credsOf = (b) => ({ ...was.call(am, b), localOnly: false }); try { return onHost({ allowShip: true }); } finally { delete am._credsOf; } })();
    ok('…CONTROL: the verdict without the harness\'s declaration is the release\'s — «ship», for a start the create refuses', rel === 'true,ship,', rel);
    const claudeRow = am.add({ name: 'A key', key: 'sk-ant-api03-' + 'k'.repeat(80) }).id, team = am.createPool({ name: 'Team', backend: 'antigravity' }).id, rowsNow = am.list().accounts;
    ok('…its row tells the page before any machine answers (hereOnly), from the harness\'s own creds.localOnly, a pool of its accounts too; a Claude row carries no such field', rowsNow.find((a) => a.id === c.id).hereOnly === true && rowsNow.find((a) => a.id === team).hereOnly === true && !('hereOnly' in rowsNow.find((a) => a.id === claudeRow)), rowsNow.map((a) => [a.backend, a.hereOnly]));
    am.remove(claudeRow); am.remove(team);
    am.setDefault(c.id, 'antigravity');
    ok('the default is the descriptor\'s field (defaultAntigravityAccountId), a no-pick spawn takes it, "subscription" = the machine login', am.list().defaultAntigravityAccountId === c.id && am.resolveForSpawn(undefined, 'antigravity')?.id === c.id && am.resolveForSpawn('subscription', 'antigravity') === null);
    ok('…the claude / codex defaults are untouched', am.list().defaultAccountId === null && am.list().defaultCodexAccountId === null);
    const again = am.homeLoginCommand(c.id);
    ok('"Sign in again" answers the same login command on the existing root', again.id === c.id && again.loginCmd === c.loginCmd);
    const exp = JSON.stringify(am.exportBundle());
    ok('export carries the account record and NOT its login (files: nothing — a secret we never read)', gateOf(exp.includes(c.id)) && !exp.includes('ACCOUNT-LOGIN') && !exp.includes('MACHINE-LOGIN'));
    am.remove(c.id);
    ok('remove: the root goes and NOTHING it linked is touched (rm never follows: the person\'s .ssh key, gh, agy settings, machine login all intact)',
      !fs.existsSync(c.dir) && am.list().defaultAntigravityAccountId === null && fs.readFileSync(path.join(MACHINE, '.ssh/id_ed25519'), 'utf8') === 'machine-key\n'
      && gateOf(fs.existsSync(path.join(MACHINE, '.config/gh/hosts.yml'))) && gateOf(fs.existsSync(path.join(MACHINE, '.gemini/antigravity-cli/skills'))) && fs.readFileSync(path.join(MACHINE, H8.TOKEN_REL), 'utf8') === 'MACHINE-LOGIN');
    const ms = g.creds.machineStatus({ cmd: null });
    fs.rmSync(path.join(MACHINE, H8.TOKEN_REL));
    const ms2 = g.creds.machineStatus({ cmd: '/opt/agy' });
    ok('machineStatus (the Agents row): a stat only — the machine\'s file ⇒ signed in; no file ⇒ UNKNOWN (null: with a session bus agy keeps it in the OS keyring)', ms.installed === false && ms.loggedIn === true && ms2.installed === true && ms2.loggedIn === null, { ms, ms2 });
  } finally { process.env.HOME = prevHome; }
}

console.log('— ⑩ THE /usage READING: the judge (the brief\'s STOP rule) + the capture script (no parser until a signed-in capture)');
{
  const U = require(path.join(REPO, 'src/harnesses/antigravity-usage.js'));
  const measured = U.judgeUsageAnswer({ code: 1, stdout: JSON.stringify(FX.unauthenticated.usageStdout), stderr: FX.unauthenticated.streamPipe.stderr.join('\n') });
  ok('the MEASURED unauthenticated answer (agy 1.4.3 offline) is auth-required — and shows no turn', measured.verdict === 'auth-required' && U.turnSigns(FX.unauthenticated.usageStdout).length === 0, measured);
  const clean = { conversation_id: '', status: 'SUCCESS', response: 'x', num_turns: 0, usage: { input_tokens: 0, output_tokens: 0 } };
  ok('a SUCCESS with no turn in a shape no signed-in capture pinned is "unparsed" — the one pinned shape is the 1.4.3 capture\'s (usage-groups; its parser legs: test-antigravity-usage)', U.KNOWN_SHAPES.length === 1 && U.KNOWN_SHAPES[0].id === 'usage-groups' && U.judgeUsageAnswer({ code: 0, stdout: JSON.stringify(clean) }).verdict === 'unparsed');
  const billed = [{ ...clean, num_turns: 1 }, { ...clean, conversation_id: 'c-1' }, { ...clean, usage: { input_tokens: 0, output_tokens: 3 } }, { event: 'result', result: { ...clean, num_turns: 2 } }];
  ok('THE STOP RULE: any sign of a turn — num_turns, a conversation, one token, the stream-json result shape — is turn-started', verdictOf(billed.every((e) => U.judgeUsageAnswer({ code: 0, stdout: JSON.stringify(e) }).verdict === 'turn-started')), billed.map((e) => U.judgeUsageAnswer({ code: 0, stdout: JSON.stringify(e) }).verdict));
  const src = fs.readFileSync(path.join(REPO, 'src/harnesses/antigravity-usage.js'), 'utf8');
  const cut = '  if (signs.length) return { verdict: \'turn-started\'';
  const mutated = path.join(ROOT, 'antigravity-usage-noturn.js');
  fs.writeFileSync(mutated, editAnchor(editAnchor(src, cut, '  if (false && signs.length) return { verdict: \'turn-started\'', "src/harnesses/antigravity-usage.js"), "require('../quota-model.js')", `require(${JSON.stringify(path.join(REPO, 'src/quota-model.js'))})`, "src/harnesses/antigravity-usage.js")); // the copy lives in scratch: its one relative require made absolute
  ok('RED control: a judge copy without the turn check calls a billed answer "unparsed" (the STOP rule can go red)', gateOf(src.includes(cut)) && require(mutated).judgeUsageAnswer({ code: 0, stdout: JSON.stringify(billed[0]) }).verdict === 'unparsed');
  ok('redactCapture: e-mails, project ids and opaque tokens become placeholders', JSON.stringify(U.redactCapture({ a: 'me@x.com', p: 'proj-name-123456', t: 'x'.repeat(48) })) === '{"a":"<email>","p":"<project>","t":"<opaque>"}');
  // the capture script, against the fake agy
  const CAP = path.join(REPO, 'scripts/agy-usage-capture.mjs');
  const run = (args, env = {}) => new Promise((res) => { const log = path.join(ROOT, `cap-${Math.random().toString(36).slice(2)}.log`); const c = spawn(process.execPath, [CAP, '--agy', STUB, ...args], { env: { ...CLEAN_ENV, AGY_STUB_LOG: log, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); c.on('close', (code) => res({ code, out, log: (() => { try { return fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } })() })); });
  const outOf = (n) => path.join(ROOT, `usage-${n}.json`);
  const a = await run(['--out', outOf('auth')]);
  ok('capture, not signed in: exit 2, nothing written', a.code === 2 && gateOf(/auth-required/.test(a.out)) && !fs.existsSync(outOf('auth')), a.out);
  const o = await run(['--out', outOf('ok')], { AGY_STUB_USAGE: 'ok' });
  const capOk = fs.existsSync(outOf('ok')) ? JSON.parse(fs.readFileSync(outOf('ok'), 'utf8')) : null;
  ok('capture, no turn: exit 0, the redacted answer written (version, argv, verdict unparsed, no e-mail left)', o.code === 0 && gateOf(capOk) && capOk.version === FX.version && capOk.verdict === 'unparsed' && JSON.stringify(capOk.argv) === JSON.stringify(U.USAGE_ARGV) && !/@example\.com/.test(JSON.stringify(capOk)), o.out);
  const tr = await run(['--out', outOf('turn')], { AGY_STUB_USAGE: 'turn' });
  ok('capture, a turn started: exit 3 (STOP) and the evidence written marked turn-started', tr.code === 3 && JSON.parse(fs.readFileSync(outOf('turn'), 'utf8')).verdict === 'turn-started', tr.out);
  const H8 = require(path.join(REPO, 'src/harnesses/antigravity.js'));
  const machine = path.join(ROOT, 'cap-machine'); fs.mkdirSync(machine);
  const root = path.join(ROOT, 'cap-acct'); H8.seedHomeRoot(root, machine);
  const ac = await run(['--account', root, '--out', outOf('acct')], { AGY_STUB_USAGE: 'ok' });
  const usageCall = ac.log.find((x) => x.argv && x.argv[0] === '-p');
  ok('--account runs it on the account\'s root: HOME = the root, the bus disabled (the spawn env), the CLI\'s own argv', ac.code === 0 && gateOf(usageCall) && usageCall.home === root && usageCall.bus === 'disabled:' && JSON.stringify(usageCall.argv) === JSON.stringify(U.USAGE_ARGV), { log: ac.log, out: ac.out });
  const bad = await run(['--account', machine, '--out', outOf('bad')]);
  ok('--account on a directory that is not an account root is refused (exit 1), agy never runs', bad.code === 1 && !bad.log.some((x) => x.argv && x.argv[0] === '-p'), bad.out);
}

console.log('— ⑪ THE EXECUTABLE (lane antigravity-spawn-argv): argv[4] is agy itself, anything else is refused BY NAME');
{
  // the owner's 2.369.334 hub handed `/usr/bin/env K=V … agy` here: `env --input-format …` ⇒ exit 125, «see agy-wrapper.log»
  const run = (cmd, wrapper = WRAPPER) => new Promise((res) => {
    const dir = fs.mkdtempSync(path.join(ROOT, 'x-')), log = path.join(dir, 'stub.log');
    const c = spawn(process.execPath, [wrapper, path.join(dir, 's.buf'), path.join(dir, 's.json'), cmd, '--extra'], { env: { ...CLEAN_ENV, AGY_WEBUI_CWD: dir, AGY_WEBUI_BACKEND: 'antigravity', AGY_STUB_LOG: log }, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = ''; c.stdout.on('data', (d) => { out += d; });
    const t = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 8000);
    c.on('exit', (code) => { clearTimeout(t); const recs = out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
      res({ code, errors: recs.filter((r) => r.kind === 'notice' && r.level === 'error').map((r) => r.text), ran: fs.existsSync(log) }); });
    try { c.stdin.end(); } catch { }
  });
  const unresolved = (c) => `agy-wrapper: the command is not an executable: ${c} — the hub's Antigravity path is unresolved; reinstall agy or set ANTIGRAVITY_CMD`;
  const plain = path.join(ROOT, 'not-executable'); fs.writeFileSync(plain, '#!/bin/sh\n', { mode: 0o644 });
  const cases = [['agy', unresolved('agy')], ['/nope/agy', unresolved('/nope/agy')], [plain, unresolved(plain)], [ROOT, unresolved(ROOT)],
    ['/usr/bin/env', "agy-wrapper: the command is /usr/bin/env, a launcher, not agy — the hub put an env prefix where the executable goes (agy's flags would land in front of it); update VibeSpace"]];
  for (const [cmd, words] of cases) {
    const r = await run(cmd);
    ok(`argv[4] = ${cmd === plain ? '<a file that is not executable>' : cmd === ROOT ? '<a directory>' : cmd}: exit 1, the ONE error line names it, nothing spawned`, r.code === 1 && r.errors.length === 1 && r.errors[0] === words && !r.ran, r);
  }
  // RED copy: the refusal cut ⇒ /usr/bin/env runs and the session says only the exit code (the owner's 125)
  const src = fs.readFileSync(WRAPPER, 'utf8'), cut = "  if (refused) { notice('error', refused, 'spawn-failed'); finalizeExit(1); return; }\n";
  const mutated = path.join(MUTBIN, 'agy-wrapper-no-refusal.js');
  fs.writeFileSync(mutated, editAnchor(src, cut, '', "data/bin/agy-wrapper.js"));
  const m = await run('/usr/bin/env', mutated);
  ok('RED copy (the refusal cut): /usr/bin/env runs and the session says only «exit code 125 — see agy-wrapper.log»', src.split(cut).length === 2 && m.code === 125 && verdictOf(m.errors.some((t) => /exited \(exit code 125\) — see agy-wrapper\.log/.test(t))), m);
}


console.log('— ㉖ B-f3d9 W2 (主开发 r10251 / r10283 / r10383 (5)): THE PURE PINS of the twin\'s ㉓ and ㉕ — the closed list in one place (made seven, read eight), an old record read, the frame id\'s prefix one constant');
{
  const NW = require(path.join(REPO, 'src/agy-not-written.js')), FRAME_ID = require(path.join(REPO, 'src/agy-frame-id.js'));
  const wsrc = fs.readFileSync(WRAPPER, 'utf8'), made = ['removed', 'stop', 'exit', 'exit-while-sending', 'steered-over', 'not-signed-in', 'not-running'];
  ok('THE CLOSED LIST (W2, 主开发 r10283) — MADE: SEVEN, READ: EIGHT: the wrapper makes r9903\'s eight less «ended-before-written» (no road says it under the order), read from ONE place (src/agy-not-written.js) and typed nowhere else; a reader reads the eight, the eighth an OLDER record\'s', JSON.stringify(NW.NOT_WRITTEN_MADE) === JSON.stringify(made) && JSON.stringify(NW.NOT_WRITTEN_READ) === JSON.stringify([...made, 'ended-before-written']) && wsrc.includes("require(path.join(__dirname, '..', '..', 'src', 'agy-not-written.js')).NOT_WRITTEN_MADE") && !wsrc.includes("'ended-before-written'"), { made: NW.NOT_WRITTEN_MADE, read: NW.NOT_WRITTEN_READ });
  const OLD_REC = { type: 'acp', kind: 'not_written', queueId: null, msgId: 'e2', promptId: 'p2-4242', why: 'ended-before-written' };   // as a wrapper before W2 wrote it
  ok('AN OLD RECORD READ (W2, 主开发 r10283): «not_written» {why: ended-before-written}, as a wrapper before W2 wrote it — read as an OLDER record\'s; steered-over as made; a why in neither list as none', NW.notWrittenWhyOf(OLD_REC.why) === 'older' && NW.notWrittenWhyOf('steered-over') === 'made' && NW.notWrittenWhyOf('ended') === null && NW.NOT_WRITTEN_OLDER.join() === 'ended-before-written', { old: OLD_REC, read: NW.notWrittenWhyOf(OLD_REC.why) });
  const prefix = FRAME_ID.PEER_FRAME_ID_PREFIX, typed = ['data/bin/agy-wrapper.js', 'src/acp-message-manager.js', 'src/lib/chat-status-bar.js'].filter((f) => { const s = fs.readFileSync(path.join(REPO, f), 'utf8'); return s.includes(`'${prefix}`) || s.includes(`"${prefix}`); });
  ok('W2 THE PREFIX, ONE CONSTANT (主开发 r10251): no reader types it — the wrapper mints with FRAME_ID.PEER_FRAME_ID_PREFIX', typed.length === 0 && wsrc.includes('${FRAME_ID.PEER_FRAME_ID_PREFIX}'), typed);
}


console.log('— ㉗ B-f3d9\'s last piece (主开发 r10886): the steer notice says what a steer does on this harness, true for whoever reads it');
{
  const wsrc = fs.readFileSync(WRAPPER, 'utf8');
  const WORDS = 'Steered — Antigravity takes no new message mid-turn, so the running turn was stopped (what it already did stays) and the steered message runs now on the same conversation.';
  const noticeOf = (src) => { const m = /notice\('info', '([^']*)', 'steer-restart'[,)]/.exec(src); return m ? m[1] : null; };
  const holds = (src) => noticeOf(src) === WORDS && !/\byour?\b/i.test(noticeOf(src));
  ok('THE STEER NOTICE (data/bin/agy-wrapper.js handleQueueOp «steer»): it says what happens on this harness — the running turn stopped, what it did stays, the steered message runs now on the same conversation — in words true for whoever reads it (no «you», no «your»: an older page could still steer a peer\'s frame)', holds(wsrc), noticeOf(wsrc));
  const tip = anchored(wsrc, 'and the steered message runs now on the same conversation.', 'and your message runs now on the same conversation.', "the tip 2622614ca's words");
  ok('RED, run here (the tip\'s words, a copy through anchored()): «… and your message runs now …» — the pin above reads it false', noticeOf(tip) !== null && !holds(tip), noticeOf(tip));
}


console.log('— ㉝ B-2063: THE UNPICKED MODE — its words hold the vendor\'s condition in three languages, and a start with none picked still carries no --mode');
{
  const WORDS_REL = 'src/harness-settings-words.js', wordsSrc = fs.readFileSync(path.join(REPO, WORDS_REL), 'utf8'), adSrc = fs.readFileSync(path.join(REPO, 'src/adapters/agy.js'), 'utf8'), DECLARED = require(path.join(REPO, 'src/harness-settings.js'));
  const [ZH, JA] = await Promise.all([path.join(REPO, 'src/lib/i18n-zh.js'), path.join(REPO, 'src/lib/i18n-ja.js')].map((f) => import(pathToFileURL(f).href)));
  // what the setting's own line must say, in this order: the SAVED mode first, then Auto by the name the menu gives it, where it is available, and what happens where it is not (the version it began at, 1.5.7, stands in the fixture and the kb, never in
  // the sentence — 主开发 r15087). The first row of the list itself is short since r19992 and names the mode that is saved there now: scripts/test-own-mode-row.mjs
  const NEED = { en: ['the one saved in Antigravity counts', 'With none saved there either, it starts in “Never ask, stop what is risky”', 'where Antigravity offers that mode', 'in “Ask every time” where it does not'], zh: zhSays('With no mode picked here, the one saved in Antigravity counts. With none saved there either, it starts in “Never ask, stop what is risky” where Antigravity offers that mode, and in “Ask every time” where it does not.').split(/[。，；]/).filter(Boolean), ja: ['Antigravity に保存したモードに従います', 'そちらにも保存がなければ', '「聞かない、危険なことは止める」があればそれで始まり', 'なければ「毎回聞く」になります'] };
  const saidBy = (W) => { const key = ((DECLARED.rowOf(W.withWords(DECLARED.HARNESS_SETTINGS.antigravity), 'defaultPermissionMode') || {}).details || []).join(' '); return { en: key, zh: ZH.default[key], ja: JA.default[key] }; };   // (in the row's «Details»: three readers of three stumbled over it in the line itself)
  const lacks = (said) => Object.entries(NEED).flatMap(([lang, parts]) => parts.filter((p, i) => { const s = String(said[lang] || ''), at = s.indexOf(p); return at < 0 || (i > 0 && at < s.indexOf(parts[i - 1])); }).map((p) => `${lang}: ${p}`));
  const said = saidBy(require(path.join(REPO, WORDS_REL))), since = CHANGES.unpickedMode;
  ok(`the unpicked mode's words say the saved mode first, then Auto where available, in en / zh / ja, as the vendor's ${since.since} line has it («${said.zh}»)`,
    lacks(said).length === 0 && since.since === '1.5.7' && since.lines[0].version === since.since && since.lines[0].text.includes('sessions with no saved mode') && since.lines[0].text.includes('now start in Auto wherever Auto mode is available'), { said, lacks: lacks(said) });
  const MW = mutantCopies('agy-unpicked', REPO), TAIL = `[t("${said.en}")]`;
  const word = (to, tag) => saidBy(MW.load(WORDS_REL, anchored(wordsSrc, TAIL, to, tag), tag));
  const old = word('[]', 'the-release-words'), bold = word('[t("With no mode picked here, it starts in “Never ask, stop what is risky” where Antigravity offers that mode, and in “Ask every time” where it does not.")]', 'auto-with-no-saved-mode');
  ok('RED (words that say nothing of it; and words that promise Auto and leave the saved mode out): both read false', lacks(old).includes('en: With none saved there either, it starts in “Never ask, stop what is risky”') && lacks(bold).includes('en: the one saved in Antigravity counts') && !lacks(bold).includes('en: where Antigravity offers that mode'), { old: lacks(old), bold: lacks(bold) });
  const startsOf = (A) => { const ad = new A.AgyAdapter(g.adapterConfig({ acpCommands: { antigravity: '/opt/agy' }, acpWrapper: '/w/acp-wrapper.js', ptyWrapper: '/w/pty' }));
    return ['', undefined, 'default'].flatMap((permissionMode) => [A.agyFlags({ permissionMode }).join(' '), ad.buildSessionArgs({ mode: 'terminal', permissionMode }).args.join(' '), ad.buildSessionArgs({ mode: 'chat', permissionMode }).env.AGY_WEBUI_MODE]); };
  const plain = startsOf({ AgyAdapter, agyFlags });
  ok('what is SENT did not change: no mode picked ⇒ no --mode in the flags and in the terminal\'s line, an empty AGY_WEBUI_MODE in the chat\'s (its wrapper\'s own argv: the twin\'s ②)', plain.length === 9 && plain.every((x) => x === ''), plain);
  const auto = startsOf(MW.load('src/adapters/agy.js', anchored(adSrc, "else if (AGY_MODES.includes(permissionMode)) a.push('--mode', permissionMode);", "else a.push('--mode', permissionMode || 'auto');", 'a start that sends Auto'), 'sends-auto'));
  ok('RED (a copy whose unpicked start sends --mode auto): the line above reads it false', auto.includes('--mode auto') && !auto.every((x) => x === ''), auto);
}


console.log('— ㉞ B-2063: THE PROBE\'S ROAD — which record judges a version, the help judged, the door, the fence, and a printed record with nothing of the sign-in link');
{
  const PROBE = path.join(REPO, 'scripts/test-agy-cli-probe.mjs'), REC_REL = 'scripts/lib/agy-cli-record.mjs';
  const probeSrc = fs.readFileSync(PROBE, 'utf8'), recSrc = fs.readFileSync(path.join(REPO, REC_REL), 'utf8');
  const REC = await import(pathToFileURL(path.join(REPO, REC_REL)).href), MR = mutantCopies('agy-record', REPO);
  const recordCopy = (tag, ...edits) => import(pathToFileURL(MR.write(REC_REL, edits.reduce((s, [from, to]) => anchored(s, from, to, tag), recSrc), tag, { esm: true })).href);
  // WHICH RECORD
  const NAMES = ['antigravity-cli-1.6.1.json', 'antigravity-agy', 'antigravity-usage-9.9.9.json', 'antigravity-cli-1.10.0.json', 'antigravity-cli-1.4.3.json', 'antigravity-changes-9.9.9.json'];
  const newest = (R) => R.planFor(NAMES, '1.12.0').against;
  ok('the newest record is picked by NUMBER: of 1.4.3, 1.6.1 and 1.10.0 it is 1.10.0, and no other fixture\'s name counts', newest(REC) === '1.10.0' && REC.recordedIn(NAMES).join() === '1.4.3,1.6.1,1.10.0', REC.recordedIn(NAMES));
  const asText = await recordCopy('sorts-as-text', ['.sort(byNumber)', '.sort()']);
  ok('RED (a copy that sorts the versions as text): it takes 1.6.1', newest(asText) === '1.6.1', newest(asText));
  // THE HELP
  const helpWith = (flags) => ['Usage of agy:', '', 'Flags:', ...Object.entries(flags).map(([f, w]) => `  ${f.padEnd(34)}${w}`), '', 'Available subcommands:', ...FX.help.subcommands.map((c) => `  ${c.padEnd(18)}words`), ''].join('\n');
  const { '--conversation': cut, ...fewer } = FX.help.flags, HELP = helpWith({ ...FX.help.flags, '--brand-new': 'A flag of a later version' }), SHORT = helpWith(fewer);
  const read = REC.helpOf(HELP), lost = (R) => R.missingFlags(FX, R.helpOf(SHORT).flags);
  ok('the help is judged from its text: every flag and subcommand of the 1.4.3 record is read back with its words, a flag more is no fault (named), a missing --conversation is named',
    cut.length > 0 && JSON.stringify({ ...read.flags, '--brand-new': undefined }) === JSON.stringify(FX.help.flags) && JSON.stringify(read.subcommands) === JSON.stringify(FX.help.subcommands)
    && REC.missingFlags(FX, read.flags).length === 0 && REC.newFlags(FX, read.flags).join() === '--brand-new' && lost(REC).join() === '--conversation', { lost: lost(REC), more: REC.newFlags(FX, read.flags) });
  const blind = await recordCopy('compares-nothing', ['.filter((f) => !(f in flags))', '.filter(() => false)']);
  ok('RED (a copy that does not compare): the help without --conversation passes', lost(blind).length === 0, lost(blind));
  // ANY VERSION IS JUDGED
  const OLD = ['antigravity-cli-1.4.3.json'], later = REC.planFor(OLD, '1.6.1'), same = REC.planFor(OLD, '1.4.3');
  ok(`a version with no record of its own is judged against the newest, in one line («${later.line}»); one with its own against that; no version stated, or no record at all, is red`,
    later.act === 'run' && later.own === false && later.line === 'agy 1.6.1, measured against 1.4.3 (the newest record; it has none of its own)' && same.act === 'run' && same.own === true && same.line === 'agy 1.4.3, measured against its own record'
    && REC.planFor(OLD, null).act === 'red' && REC.planFor([], '1.6.1').act === 'red' && REC.statedVersion('1.6.1\n') === '1.6.1' && REC.statedVersion('agy version 1.7.0-rc.1\n') === '1.7.0-rc.1' && REC.statedVersion('unknown\n') === null, { later, same });
  const exact = await recordCopy('the-exact-file-rule', ['own ? version : have[have.length - 1];', "own ? version : have[have.length - 1];\n  if (!own) return { act: 'skip', why: 'no fixture records that version' };"]);
  ok('RED (the release\'s exact-file rule): 1.6.1 beside a 1.4.3 record is a whole skip', exact.planFor(OLD, '1.6.1').act === 'skip' && exact.planFor(OLD, '1.4.3').act === 'run', exact.planFor(OLD, '1.6.1'));
  const RC = 'antigravity-cli-1.7.0-rc.1.json', FULL = 'antigravity-cli-1.7.0.json', builds = (R) => [R.planFor([...OLD, RC], '1.7.0-rc.1').own, R.planFor([RC, FULL], '1.8.0').against, R.planFor([FULL, RC], '1.8.0').against].join(' ');
  ok('a build ahead of its release (1.7.0-rc.1) is judged by the record it printed, and it is older than the release itself', builds(REC) === 'true 1.7.0 1.7.0', builds(REC));
  const plainNames = await recordCopy('plain-numbers-only', ['const FILE_RE = new RegExp(`^antigravity-cli-(${VERSION})\\\\.json$`);', 'const FILE_RE = /^antigravity-cli-(\\d+(?:\\.\\d+)+)\\.json$/;']);
  ok('RED (a copy that reads plain numbers in a file\'s name): that record is never loaded', plainNames.planFor([...OLD, RC], '1.7.0-rc.1').own === false, plainNames.recordedIn([...OLD, RC]));
  // THE DOOR (its row in ci.mjs: test-ci-gate-hosts §8c; its allow row both ways: test-architecture §113; its run row: test-vendor-whitelist)
  const ASKS = ['Candidates', 'Named'].map((n) => ['handedCli', n, "('agy')"].join(''));   // spelled in pieces: this file is no caller
  const HANDED = [`NO_REAL_CLI ? [] : ${ASKS[0]}`, `NO_REAL_CLI ? null : ${ASKS[1]}`, 'fencedProgram({ off: NO_REAL_CLI, named: agyNamed, candidates: agyCands, usable: usableAgy })', 'fencedVerdict({ off: NO_REAL_CLI, named: agyNamed, found: agy })'];   // what the suite hands on, word for word
  const byAccessor = (src) => ASKS.every((c) => src.split(c).length === 2) && HANDED.every((c) => src.includes(c)) && src.includes("NO_REAL_CLI = process.env.VS_NO_REAL_CLI === '1'") && !/_PROBE_CMD|which\('agy'\)|ANTIGRAVITY_CMD/.test(src);
  const usable = (p) => (p === '/there/agy' ? p : null), verdict = (o) => fencedVerdict({ ...o, found: fencedProgram({ candidates: [], usable, ...o }) }).act;
  ok('the program comes through the shared accessor alone, the suite is a row of the allow table; the switch on skips, a NAMED program that is absent is red though another stands there, a found one runs, none is a skip',
    byAccessor(probeSrc) && REAL_CLI_ALLOW.some((r) => r.suite === path.basename(PROBE) && r.kind === 'suite')
    && verdict({ off: true, named: '/there/agy' }) === 'skip' && verdict({ named: '/gone/agy', candidates: ['/there/agy'] }) === 'red' && verdict({ named: '/there/agy' }) === 'run' && verdict({ candidates: ['/there/agy'] }) === 'run' && verdict({}) === 'skip');
  const kid = (args) => new Promise((res) => { const c = spawn(process.execPath, [PROBE, ...args], { env: { ...CLEAN_ENV, VS_NO_REAL_CLI: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; }); c.on('close', (code) => res({ code, out, err })); });
  const [plainRun, recordRun] = await Promise.all([kid([]), kid(['--record'])]);
  ok('with the lanes\' switch on the suite itself says its skip and passes nothing (0 legs); its record mode prints nothing and ends 2 with the reason',
    plainRun.code === 0 && gateOf(/^ {2}- SKIP: VS_NO_REAL_CLI=1 /m.test(plainRun.out)) && gateOf(/\nALL PASS \(0, the probe SKIPPED\)\n$/.test(plainRun.out)) && recordRun.code === 2 && recordRun.out === '' && verdictOf(/not run: VS_NO_REAL_CLI=1 /.test(recordRun.err)), { plainRun, recordRun });
  const ownLookup = anchored(probeSrc, 'const agy = fencedProgram({', `const agy = ${['process.env.AGY', '_PROBE_CMD'].join('')} || which('agy') || fencedProgram({`, 'the release\'s own lookup');
  const unnamed = anchored(probeSrc, 'off: NO_REAL_CLI, named: agyNamed, candidates', 'off: NO_REAL_CLI, named: null, candidates', 'a named program left out'), asked = anchored(probeSrc, 'NO_REAL_CLI ? [] : ', '', 'the accessor asked under the switch');
  ok('RED (the release\'s own lookup in front of the accessor; a named program never handed on; the accessor asked under the switch): the line above reads each false', !byAccessor(ownLookup) && !byAccessor(unnamed) && !byAccessor(asked));
  // THE FENCE: every start of the suite but the shell's lookup and the sandbox's own trial is the whole box, in this order
  const BOX = "['--unshare-net', '--die-with-parent', '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--tmpfs', '/run/user', '--bind', H, H, 'env', '-i', `HOME=";
  const fenceOf = (src) => {
    const flat = src.split('\n').filter((l) => !/^\s*(?:\/\/|\/?\*)/.test(l)).join('\n').replace(/\s+/g, ' ');
    const starts = [...flat.matchAll(/\b(?:spawn|spawnSync|exec|execSync|execFile|execFileSync|fork|runAsync)\((?!cmd, args)/g)].map((m) => flat.slice(m.index + m[0].length));
    const whole = (s) => s.startsWith("'bwrap', boxed(") || s.startsWith(`'bwrap', ${BOX}`), aside = (s) => s.startsWith("'sh', ['-c', `command -v ${c}`]") || s.startsWith("'bwrap', ['--unshare-net', '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', 'true']");
    return { boxedIs: flat.includes(`const boxed = (args) => ${BOX}`), atHome: (flat.match(/'bwrap', boxed\((?:args|argv)\), \{ cwd: H, /g) || []).length, inside: starts.filter(whole).length, open: starts.filter((s) => !whole(s) && !aside(s)).map((s) => s.slice(0, 60)) };
  };
  const fence = fenceOf(probeSrc);
  ok(`THE FENCE: each of the suite's ${fence.inside} starts of the program is inside the whole box — no network, empty /tmp and /run/user, an environment of its own — and nothing starts outside it; what a record is printed from starts in the scratch home, never in the caller's folder`, fence.boxedIs && fence.atHome === 2 && fence.inside === 6 && fence.open.length === 0, fence);
  const noNet = fenceOf(anchored(probeSrc, /\['--unshare-net', ('--die-with-parent', [^\n]*\n\s*'env', '-i', `HOME=\$\{H\}`, 'PATH=\/usr\/bin:\/bin', `TMPDIR)/, '[$1', 'the capture with a network'));
  const bare = fenceOf(`${probeSrc}\nspawnSync(agy, ['--version']);\n`), roams = fenceOf(anchored(probeSrc, 'boxed(argv), { cwd: H, ', 'boxed(argv), { ', 'a start in the caller\'s folder'));
  ok('RED (a copy whose capture keeps its network; a copy with one bare start; a copy that starts in the caller\'s folder): each is named', roams.atHome === 1 && noNet.open.length === 1 && noNet.inside === 5 && bare.open.length === 1 && bare.open[0].startsWith("agy, ['--version']"), { noNet, bare });
  // THE PRINTED RECORD
  const CID = ['123456789012-planted', '.apps.google', 'usercontent.com'].join(''), STATE = 'planted-state-0001';
  const LINK = `https://accounts.google.com/o/oauth2/v2/auth?access_type=offline&${['client', 'id'].join('_')}=${CID}&redirect_uri=https%3A%2F%2Fexample.com%2Fcb&state=${STATE}`;
  const start = (argv, err) => ({ argv, ended: 'killed at the sign-in link', err, out: `${JSON.stringify({ event: 'result', result: { status: 'ERROR', error: 'authentication failed or timed out', where: LINK } })}\n` });
  const print = (R, said = '') => { const stream = start(['--output-format', 'stream-json'], `Authentication required. Please visit the URL to log in:\n  ${LINK}\nlog: /scratch/h/log\n${said}`), slash = { argv: ['-p', '/help'], ended: 'exit 0', err: '', out: '/usage\twords\n/settings\twords\n' };
    const hide = R.hiddenOf({ scratch: '/scratch/h', program: '/home/al/.local/bin/agy', homes: ['/home/al', undefined], machine: 'box-7.example', user: 'al' });
    return R.printedRecord(R.recordOf({ version: '1.6.1', measuredAt: '2026-12-22', help: HELP, stream, slash, hide }), [stream.err, stream.out].join('\n'), hide); };
  const printed = print(REC), rec = printed.text ? JSON.parse(printed.text) : null, holdsLink = (t) => [CID, STATE].filter((v) => String(t).includes(v)).length;
  ok('THE PRINTED RECORD has the fixtures\' shape (its flags are the help\'s own, its refusal\'s first line, its one result event and that event\'s error), names the home by a stand-in, and holds neither the sign-in link\'s client id nor its state: the link stands without its query',
    printed.refused === null && gateOf(rec) && rec.version === '1.6.1' && JSON.stringify(rec.help.flags) === JSON.stringify(read.flags) && rec.unauthenticated.streamPipe.stderr[0] === 'Authentication required. Please visit the URL to log in:' && rec.unauthenticated.streamPipe.stdout.event === 'result' && rec.unauthenticated.streamPipe.stdout.result.error === 'authentication failed or timed out'
    && rec.unauthenticated.streamPipe.stderr[1] === '  https://accounts.google.com/o/oauth2/v2/auth?<redacted>' && rec.unauthenticated.streamPipe.stderr[2] === 'log: <home>/log' && rec.slashHelp.stdout.length === 2 && holdsLink(printed.text) === 0, printed.refused || rec.unauthenticated);
  const apart = print(REC, `the state is ${STATE}\n`);
  ok('…a value of the link said apart from it: NOTHING is printed, and the reason does not say the value', apart.text === null && gateOf(/^NOT PRINTED: /.test(apart.refused)) && holdsLink(apart.refused) === 0, apart.refused);
  const CUT = ['return at < 0 ? link : `${link.slice(0, at)}?<redacted>`;', 'return link;'], REREAD = ['left = linkLeft(text, raw) || ', 'left = '];
  const uncut = print(await recordCopy('link-uncut', CUT)), unread = print(await recordCopy('link-uncut-unread', CUT, REREAD));
  ok('RED (a copy that leaves the link whole): the second reading prints nothing; without that reading too, the client id and the state are printed', uncut.text === null && unread.refused === null && holdsLink(unread.text) === 2, { uncut: uncut.refused, unread: unread.refused });
  // NO PERSON AND NO MACHINE
  const SAID = 'workspace /home/al/work of al on box-7 (al-1, al_2, box-7.example)\nrun by /home/al/.local/bin/agy, also with --al-flag\n', KEPT = ['workspace <their home>/work of <user> on <machine> (<user>-1, <user>_2, <machine>)', 'run by <agy>, also with --al-flag'];
  const saidOf = (p) => (p.text ? JSON.parse(p.text).unauthenticated.streamPipe.stderr.slice(3) : null), clean = print(REC, SAID);
  ok('…it names no person and no machine: a two-letter user name, a folder of that person, the program\'s place and the machine\'s name each stand as a stand-in, a flag\'s own name is left alone', JSON.stringify(saidOf(clean)) === JSON.stringify(KEPT), clean.refused || saidOf(clean));
  const longOnly = print(await recordCopy('long-names-only', ['.filter(([n]) => n && !NOBODY.test(n))', '.filter(([n]) => n && n.length >= 5)']), SAID), kept = print(await recordCopy('replaces-nothing', ['hide.reduce((s, [from, to]) => s.split(from).join(to), cutLinks(text))', 'cutLinks(text)']), SAID);
  ok('RED (a copy that replaces names of five letters and more: the short name is printed; a copy that replaces nothing: the second reading prints nothing)', gateOf(/ of al on /.test((saidOf(longOnly) || []).join('\n'))) && kept.text === null && gateOf(/^NOT PRINTED: a folder of this machine /.test(kept.refused)), { longOnly: saidOf(longOnly), kept: kept.refused });
  const PAIRS = [[{ machine: 'dev', user: 'dev.al' }, 'dev.al on dev', '<user> on <machine>'], [{ machine: 'dev-box.lan', user: 'dev' }, 'dev on dev-box.lan, dev-box', '<user> on <machine>, <machine>'], [{ machine: 'agy', user: 'result' }, "Run 'agy' to log in (result)", "Run 'agy' to log in (result)"]];
  const told = (R) => PAIRS.map(([who, line]) => R.startOf({ argv: [], ended: 'exit 1', out: '', err: `${line}\n` }, R.hiddenOf(who)).stderr[0]);
  ok('…where one name is the beginning of the other, the longer goes first and nothing of it stays; a name that is a word of the program\'s own lines is no name', JSON.stringify(told(REC)) === JSON.stringify(PAIRS.map((p) => p[2])), told(REC));
  const asListed = told(await recordCopy('names-as-listed', ['.sort(([a], [b]) => b.length - a.length).map(([n, to]) =>', '.map(([n, to]) =>'])), ownWords = told(await recordCopy('own-words-hidden', ['|agy|result)$/i', ')$/i']));
  ok('RED (a copy that takes the names as they are listed: the rest of the person\'s name is printed; a copy that hides the program\'s own words: a true line reads false)', asListed[0] === '<machine>.al on <machine>' && ownWords[2] === "Run '<machine>' to log in (<user>)", { asListed, ownWords });
  // A START IS COMPARED AS A RECORD KEEPS IT
  const again = { argv: [], ended: 'exit 1', out: '', err: '\nlogin kept in /scratch/other: none\r\n' }, HOME2 = REC.hiddenOf({ scratch: '/scratch/other' }), was = REC.startOf({ ...again, err: again.err.replace('/other', '/first') }, REC.hiddenOf({ scratch: '/scratch/first' })).stderr[0];
  const asKept = (src) => ["pipeStart(STREAM), kept = startOf(r, HIDE);", 'kept.stderr[0] === want.stderr[0]', 'kept.stdout.result.error === want.stdout.result.error'].every((c) => src.includes(c));
  ok('a start is compared as a record keeps it: another scratch home, an empty first line and a line end of its own make no difference, and the suite compares so', REC.startOf(again, HOME2).stderr[0] === was && was === 'login kept in <home>: none' && asKept(probeSrc), { was, now: REC.startOf(again, HOME2).stderr });
  ok('RED (the first line as it came): the same start differs from its own record; a suite that compares so is read false', again.err.split('\n')[0] !== was && !asKept(anchored(probeSrc, 'kept.stderr[0] === want.stderr[0]', "r.err.split('\\n')[0] === want.stderr[0]", 'the raw first line')));
}


console.log('— ㉟ B-2063 A + C: THE MODE THE CLI NAMED at its start, kept and told beside the picked one; and the settings row held strict is Plan');
{
  const MN = mutantCopies('agy-mode-named', REPO), AMM = 'src/acp-message-manager.js', EV = 'src/server/stdout/acp-events.js', HELD = 'src/settings-held-strict.js';
  const srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  const { AcpSessionMessages } = require(path.join(REPO, AMM));
  const FOUR = ['accept-edits', 'auto', 'plan', 'bypassPermissions'];
  const rec = (kind, more) => ({ type: 'acp', kind, ts: '2026-12-22T03:00:00.000Z', modeValues: FOUR, model: 'stand-in-model', mode: '', ...more });
  const line = (r) => JSON.stringify(r) + '\n';
  let seq = 0;
  const statusBy = (Cls, records, side) => { const dir = path.join(ROOT, `named-${++seq}`); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 's.json'), JSON.stringify(side)); return new Cls({ buffer: records.map(line).join('') }, 's', { buffersDir: dir }).chatStatus(); };
  const two = (st) => (st ? [st.permissionMode, st.permissionModeNamed] : null);
  // THE STATUS: the last record's word; an init that named none takes it back; a sidecar an older wrapper wrote (its journal never says it)
  const START = rec('session', { sessionId: 'c-1', cwd: '/w', modeNamed: 'request-review' }), AFTER = rec('config', { source: 'init', mode: 'bypassPermissions', modeNamed: 'always-proceed' }), NONE = rec('config', { source: 'init', modeNamed: null });
  const OLD = rec('session', { sessionId: 'c-1', cwd: '/w' }), OLD_SIDE = { modes: { availableModes: FOUR.map((id) => ({ id })), currentModeId: null }, agy: { permissionMode: 'request-review' } };
  const read = (Cls) => ({ start: two(statusBy(Cls, [START], {})), after: two(statusBy(Cls, [START, AFTER], {})), none: two(statusBy(Cls, [START, NONE], {})), old: two(statusBy(Cls, [OLD], OLD_SIDE)), side: two(statusBy(Cls, [], OLD_SIDE)) });
  const WANT = { start: ['', 'request-review'], after: ['bypassPermissions', 'always-proceed'], none: ['', ''], old: ['', 'request-review'], side: ['', 'request-review'] };
  const now = read(AcpSessionMessages);
  ok('the chat\'s status says the named mode beside the picked one: from the journal\'s records (the last word stands, a start that names none takes it back), and from the sidecar alone where an older wrapper\'s journal never said it', JSON.stringify(now) === JSON.stringify(WANT), now);
  const was = read(MN.load(AMM, anchored(anchored(srcOf(AMM), "    if ('modeNamed' in rec) this._status.permissionModeNamed = String(rec.modeNamed || '');", '', 'the record unread'), "permissionModeNamed: st.permissionModeNamed || meta?.agy?.permissionMode || '',", '', 'the sidecar unread'), 'named-unread').AcpSessionMessages);
  ok('RED (the release\'s reader): the same journal and the same sidecar say no named mode', Object.values(was).every((v) => v === null || v[1] === undefined) && was.after[0] === 'bypassPermissions', was);
  // THE LIVE WORD: over the hub's consumer, the lines its dtach client reads
  const toldBy = async (mod, records) => {
    const S = { backend: 'antigravity', mode: 'chat', buffer: '', sockName: 'cw-named', _permissionMode: null }, told = []; let onData = null;
    mod.create({ engine: { noteTurnEnd() { } }, noteHarnessModels() { }, deliverRef: null, permissionRulesRef: null })
      .attach(S, 's', { onData: (cb) => { onData = cb; } }, { feedLive() { }, broadcastToSession: (_s, _id, m) => told.push(m), broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
    onData(records.map(line).join(''));
    await new Promise((r) => setImmediate(r));
    return { named: told.filter((m) => m.type === 'permission-mode-named').map((m) => [m.sessionId, m.mode]), acks: told.filter((m) => m.type === 'permission-mode-ack').map((m) => m.mode), kept: S._permissionMode };
  };
  const LIVE = [rec('session', { modeNamed: 'request-review' }), rec('config', { source: 'set_model' }), NONE];
  const live = await toldBy(require(path.join(REPO, EV)), LIVE);
  ok('the open windows are told at once by a word of its own, `permission-mode-named` — each record that says the field, empty where the start named none; a record without it says nothing; no ack goes out and the hub\'s own copy of the PICKED mode stands',
    JSON.stringify(live) === JSON.stringify({ named: [['s', 'request-review'], ['s', '']], acks: [], kept: null }), live);
  const mute = await toldBy(MN.load(EV, anchored(srcOf(EV), /^ {6}if \('modeNamed' in rec\) broadcastToSession\([^\n]*\n/m, '', 'the word unsaid'), 'named-unsaid'), LIVE);
  ok('RED (the release\'s consumer): the same records tell the windows nothing', mute.named.length === 0 && mute.acks.length === 0, mute);
  // C: while the settings are HELD the row's strict side is Plan — «the CLI's own mode» can be its Auto since 1.5.7
  const KEY = 'antigravity.defaultPermissionMode', flagsBy = (H2) => agyFlags({ permissionMode: H2.strictValues()[KEY] }).join(' ');
  const strict = flagsBy(require(path.join(REPO, HELD))), loose = flagsBy(MN.load(HELD, anchored(srcOf(HELD), `'${KEY}': row('safety', 'plan', `, `'${KEY}': row('safety', '', `, 'the empty strict side'), 'strict-empty'));
  ok('while the settings are held a start that takes this row runs in Plan: `--mode plan`', strict === '--mode plan', strict);
  ok('RED (the release\'s strict side, the empty mode): the start says no mode at all, so since 1.5.7 it can run in Auto', loose === '', loose);
}


console.log('— ㊲ B-2063: THE NEWEST RECORD — what the installed program printed offline, as it was printed, and what the product sends and reads held to it');
{
  const REC = await import(pathToFileURL(path.join(REPO, 'scripts/lib/agy-cli-record.mjs')).href), DIR = path.join(REPO, 'scripts/fixtures');
  const version = REC.recordedIn(fs.readdirSync(DIR)).at(-1), text = fs.readFileSync(path.join(DIR, REC.recordFile(version)), 'utf8'), NEW = JSON.parse(text);
  // AS PRINTED: the file is the printer's own text, and its lists are what its help text says — nothing was typed into it
  const asPrinted = (t) => { const r = JSON.parse(t), again = REC.helpOf(r.help.text.join('\n')); return r.version === version && t === REC.printedRecord(r).text && JSON.stringify(again.flags) === JSON.stringify(r.help.flags) && JSON.stringify(again.subcommands) === JSON.stringify(r.help.subcommands); };
  // NOBODY IN IT: no piece of a sign-in link, no folder of a person or of a run, no address
  const named = (t) => [REC.linkLeft(t), ...['/(?:home|Users|root|tmp|run/user)/', '[\\w.+-]+@[\\w-]+\\.\\w', '[a-z][a-z0-9+.-]*://'].map((re) => new RegExp(re).exec(t)?.[0])].filter(Boolean);
  ok(`the newest record, ${version}, is the text the probe printed (its flags and subcommands are its own help's) and names no person, place or link`, REC.byNumber(version, '1.6.1') >= 0 && asPrinted(text) && named(text).length === 0, { version, named: named(text) });
  const typed = text.replace('"--model": "Model for', '"--model": "The model for'), linked = text.replace('"Error: authentication required.', '"Error: authentication required. Visit https://accounts.google.com/o/oauth2/auth?client_id=1-abcdefgh'), homed = text.replace("Run 'agy'", "Run '/home/someone/agy'");
  ok('RED (planted texts): a flag\'s words typed over, a link with its client id, a person\'s folder — each is read as what it is', typed !== text && asPrinted(typed) === false && named(linked).length > 0 && JSON.stringify(named(homed)) === JSON.stringify(['/home/']), { linked: named(linked).length, homed: named(homed) });
  // WHAT WE SEND: every flag of the terminal's builder, of the chat wrapper's own (childArgs) and of the usage reading stands in that help
  const wrapperArgs = /^function childArgs\(run\) \{[\s\S]*?^\}/m.exec(fs.readFileSync(WRAPPER, 'utf8'))?.[0] || '';
  const sent = [...new Set([...wrapperArgs.matchAll(/'(--?[a-z][\w-]*)'/g)].map((m) => m[1]).concat([{ permissionMode: 'plan' }, { permissionMode: 'bypassPermissions' }].flatMap((o) => agyFlags({ model: 'm', effort: 'max', resumeId: 'c-1', ...o })), require(path.join(REPO, 'src/harnesses/antigravity-usage.js')).USAGE_ARGV).filter((a) => /^--?[a-z]/.test(a)))].sort();
  const lacks = (r) => sent.filter((f) => !(f in r.help.flags));
  ok(`every flag the product sends stands in the help of ${version}`, gateOf(['--conversation', '--dangerously-skip-permissions', '--effort', '--input-format', '--mode', '--model', '--output-format', '--print-timeout', '-p'].every((f) => sent.includes(f))) && lacks(NEW).length === 0, { sent, lacks: lacks(NEW) });
  const { '--print-timeout': gone, ...rest } = NEW.help.flags;
  ok('RED (that help without --print-timeout): it is named', gone.length > 0 && lacks({ help: { flags: rest } }).join() === '--print-timeout', lacks({ help: { flags: rest } }));
  // THE VALUES: the list in the brackets of a flag's own words
  const listed = (r, flag) => (/\(([\w-]+(?:(?:\||, )[\w-]+)+)\)/.exec(r.help.flags[flag])?.[1] || '').split(/\||, /);
  const more = (r) => ({ modes: listed(r, '--mode').filter((m) => !AGY_MODES.includes(m)), efforts: listed(r, '--effort').filter((e) => !AGY_EFFORTS.includes(e)) });
  ok(`the modes and efforts the product offers are values that help lists; it lists one more effort, «none», which no menu of ours offers`, AGY_MODES.filter((m) => m !== 'bypassPermissions').every((m) => listed(NEW, '--mode').includes(m)) && AGY_EFFORTS.every((e) => listed(NEW, '--effort').includes(e)) && JSON.stringify(more(NEW)) === JSON.stringify({ modes: [], efforts: ['none'] }) && JSON.stringify(more(FX)) === JSON.stringify({ modes: [], efforts: [] }), { now: more(NEW), at143: more(FX) });
  // THE REFUSAL: the same words as 1.4.3's, read by the usage door as «not signed in»
  const { judgeUsageAnswer } = require(path.join(REPO, 'src/harnesses/antigravity-usage.js')), refusal = NEW.unauthenticated.streamPipe, was = FX.unauthenticated.streamPipe;
  const read = (r) => judgeUsageAnswer({ code: 1, stdout: JSON.stringify(r.stdout.result), stderr: r.stderr.join('\n') }).verdict;
  ok(`the refusal of a start that is not signed in reads as at 1.4.3 (${version}: the same lines, the same error), and our usage reader takes it as «auth-required»`, JSON.stringify(refusal.stderr) === JSON.stringify(was.stderr) && refusal.stdout.result.error === was.stdout.result.error && refusal.ended === 'exit 1' && read(refusal) === 'auth-required', { stderr: refusal.stderr, ended: refusal.ended, read: read(refusal) });
  const other = { stderr: ['Error: no account'], stdout: { result: { ...refusal.stdout.result, error: 'no account' } } };
  ok('RED (a refusal in other words): the same reader says «error», never «auth-required»', read(other) === 'error', read(other));
}


console.log('— ⓣ THE ONE TABLE (B-7e49, 主开发 r2347): this file and its twin run disjoint halves of one table of legs, whole');
{
  const OWN = fs.readFileSync(path.join(REPO, FILES.fast), 'utf8'), OTHER = fs.readFileSync(path.join(REPO, FILES.heavy), 'utf8');
  for (const [n, c, e] of [...judge('fast', LEG, OWN, OTHER), ...controls('fast', LEG, OWN, OTHER)]) ok(n, verdictOf(c), e);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
