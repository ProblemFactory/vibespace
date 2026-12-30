'use strict';
// CLAUDE CHAT TRANSPORT ARGS — the stream-json flags a chat-mode claude needs,
// spelled ONCE (dc-harness-store, 2.369.213). PURE, no requires: the local
// data/bin/chat-wrapper.js lays them into its argv (in front of a text typed
// behind the program's own separator: flagsEnd, below), and the remote spawn
// (ws-create's ssh/dial leg, which runs claude without that wrapper) reads
// them through the adapter's chatTransportArgs() — never a backend check.
// Each entry = [flag, ...value]; laid only when the flag is absent.
const CHAT_TRANSPORT_ARGS = Object.freeze([
  ['--output-format', 'stream-json'],
  ['--input-format', 'stream-json'],
  ['--verbose'],
  ['--permission-prompt-tool', 'stdio'],
]);
// THE REPLY LETTER BY LETTER (row B-f955; src/claude-letters.js reads what comes of it): beside that list and never in it, for a paired computer is started with the list, and there the program's output lies in a file that nothing bounds
const LETTERS_FLAG = '--include-partial-messages';
/** THE FLAGS KNOWN TO TAKE A VALUE. It holds ONLY such flags: one in it that takes none would hide what stands right behind it (a resume typed there, src/adapters/claude-code.js). It is written from knowledge and compared with no
 *  installed copy yet: to be checked against the program's own help (row B-0848) */
const VALUE_FLAGS = new Set([...CHAT_TRANSPORT_ARGS.filter((a) => a.length > 1).map((a) => a[0]), '--model', '--fallback-model', '--effort', '--agent', '--agents', '--settings', '--setting-sources', '--system-prompt', '--system-prompt-file', '--append-system-prompt', '--append-system-prompt-file', '--permission-mode',
  '--mcp-config', '--add-dir', '--allowedTools', '--allowed-tools', '--disallowedTools', '--disallowed-tools', '--tools', '--betas', '--plugin-dir', '--session-id', '--json-schema', '--max-budget-usd', '--max-turns', '--name', '-n', '--debug-file', '--autocompact', '--system-prompt-snapshot', '--managed-settings']);
/** WHERE A LINE'S FLAGS END (row B-4b24). Behind a bare `--` every word is text for the program, no flag, whatever it looks like; and a flag typed last without its value takes the next word laid behind it for that value. A person may type
 *  either into the extra arguments, so what VibeSpace adds to a line goes in FRONT of this place, and whoever reads a line's flags reads the words in front of it alone. A `--` that is the value of a flag ends nothing.
 *  `takes` = the flags known to take a value: these, or those of another program (src/mode-args.js). PURE */
function flagsEnd(argv, takes = VALUE_FLAGS) {
  for (let i = 0; i < argv.length; i++) { if (argv[i] === '--') return i; if (takes.has(argv[i]) && ++i >= argv.length) return i - 1; }
  return argv.length;
}
/** …the line cut there → { flags, text } (a copy; no text: []) */
function flagWords(argv) { const a = Array.isArray(argv) ? argv : [], end = flagsEnd(a); return { flags: a.slice(0, end), text: a.slice(end) }; }
// B-60a0 U3 (主开发 r13948 / r13950 (1)): THE CONVERSATION FLAGS the adapter's builder (src/adapters/claude-code.js buildSessionArgs,
// claudeForkArgs) spells from HERE — and THE IN-WRAPPER RESTART's LIST made from them, ONE function: a jump's «kill» ends the CLI a chat
// wrapper holds and starts a NEW one on the SAME conversation inside that wrapper (data/bin/chat-wrapper.js), from the START's list (the
// CLI's argv as the wrapper spawned it, its transport flags with it) and the conversation's current id (the CLI's own, read at its
// init) — the shape the builder gives a RESUME of that conversation:
//   · the fork flags out (a restart continues the fork's own conversation, it never forks again);
//   · a NEW conversation's own id flag out (--session-id: the id now is the CLI's, by --resume);
//   · the worktree flag out (the builder passes it on a new start and a fork, never on a plain resume — the CLI re-enters the tree it
//     recorded; backend-caps' worktree row spells it for the builder, and the parity leg holds the two equal);
//   · --resume <id> first, where the builder puts it;
//   · `now` = what was relayed into the running CLI since its start and ACCEPTED by it that a start flag spells: the model (a falsy one or
//     'default' = the CLI's default: no flag) and the permission mode — the flag's value replaced, or the flag placed where the builder
//     places it (after --name; the mode after the model). Effort and the fallback policy ride the CLI's flag-settings layer, never a flag
//     here: the wrapper hands the new CLI that frame itself (apply_flag_settings).
// The parity leg (scripts/test-claude-jump.mjs) holds it EQUAL, flag for flag, to the builder's resume of that conversation over every
// start shape — a flag the builder gains on a resume and this list lacks is red there. PURE (nothing required). → the list, or null
const CLAUDE_RESUME_FLAG = '--resume';
const CLAUDE_FORK_FLAG = '--fork-session';
const CLAUDE_FORK_AT_FLAG = '--resume-session-at';
const CLAUDE_SESSION_ID_FLAG = '--session-id';
const CLAUDE_WORKTREE_FLAG = '--worktree';
const CLAUDE_SKIP_PERMISSIONS_FLAG = '--dangerously-skip-permissions';   // r13973 J4: a CLI started with it runs in bypass
const RESTART_DROPS = new Map([[CLAUDE_RESUME_FLAG, 1], [CLAUDE_SESSION_ID_FLAG, 1], [CLAUDE_FORK_FLAG, 0], [CLAUDE_FORK_AT_FLAG, 1], [CLAUDE_WORKTREE_FLAG, 0]]);
const CONV_ID_RE = /^[0-9a-f][0-9a-f-]{7,63}$/i;
/** THE PERMISSION MODE A CLAUDE ARGV SPAWNS IN, read off the argv the CLI receives: the skip flag ⇒ 'bypassPermissions' (2.1.281 makes
 *  it the FIRST mode candidate, ahead of --permission-mode), else the LAST `--permission-mode <v>` / `--permission-mode=<v>` (commander
 *  keeps the last value), else null — no flag: the CLI's own setting decides, unknown here. ONE spelling (src/agent-tool-rules.js
 *  spawnPermissionMode reads it from here). PURE */
function claudeSpawnMode(line) {
  if (!Array.isArray(line)) return null;
  const argv = flagWords(line).flags;
  if (argv.includes(CLAUDE_SKIP_PERMISSIONS_FLAG)) return 'bypassPermissions';
  let mode = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--permission-mode' && typeof argv[i + 1] === 'string') mode = argv[++i];
    else if (typeof a === 'string' && a.startsWith('--permission-mode=')) mode = a.slice('--permission-mode='.length);
  }
  return mode || null;
}
/** r13987 road (a): THE ASK RULES FOLLOW THE RESTART's OWN SPAWN MODE, as the builder's do (src/adapters/claude-code.js merges VibeSpace's
 *  `permissions.ask` only into a spawn whose mode asks, and only where it merged VibeSpace's allow rules). `asks` = the hub's own rules
 *  as DATA the kill frame carries — { rules, modes (the modes that ask), allow (VibeSpace's allow rules: SOME of them in the start's
 *  settings mark the builder's merge) }, each list bounded at 512. They reach the start's own --settings OBJECT by the one rule
 *  settings-merge.js applies to a rule list (unionOf: the person's own first, each spelling once) — never words of a command; a mode that
 *  does not ask leaves the settings as they are (never removed, r14000 P4 (b)). → the list, or null: no settings object to place them in where one is needed */
function placeAskRules(out, asks) {
  const si = out.indexOf('--settings');
  let obj = null;
  if (si >= 0 && typeof out[si + 1] === 'string') { try { obj = JSON.parse(out[si + 1]); } catch { obj = null; } }
  const perm = obj && typeof obj === 'object' && !Array.isArray(obj) && obj.permissions && typeof obj.permissions === 'object' && !Array.isArray(obj.permissions) ? obj.permissions : null;
  // r13996: SOME of the hub's allow rules mark the builder's merge — a wrapper outlives a hub update that adds one (its start then holds an
  // older, shorter list): never EVERY
  const merged = !!perm && Array.isArray(perm.allow) && asks.allow.length > 0 && asks.allow.some((r) => perm.allow.includes(r));
  if (!merged) return out;   // the builder merged nothing of VibeSpace's into this start (its tools off, the person's own file): it places no ask rule either
  // r14000 P4 (b): NEVER REMOVED — a mode that does not ask keeps the start's settings as they are (keeping a rule is never wider than the
  // running CLI was; a removal could take out a rule a person wrote in the same spelling). NOT MEASURED: whether such a mode honours one
  if (!asks.modes.includes(claudeSpawnMode(out))) return out;
  const list = Array.isArray(perm.ask) ? perm.ask.slice() : [], seen = new Set(list.map((x) => JSON.stringify(x)));
  for (const r of asks.rules) { const k = JSON.stringify(r); if (!seen.has(k)) { seen.add(k); list.push(r); } }
  if (list.length) perm.ask = list;
  out[si + 1] = JSON.stringify(obj);
  return out;
}
/** row B-853f: THE RESUME OF A CONVERSATION THAT HAS NO FILE YET, turned into its start under THAT SAME id, and nothing else about it changed. The program has an id seconds after its start and writes the file with the first message: a resume before
 *  that finds nothing and ends (measured on 2.1.358, 主开发 r19410; a start under an id that has a file is refused by name, «Session ID … is already in use.», and changes nothing). `line`: the start's words, the wrapper's own before the program's.
 *  `as` {model, effort, over}: what that start names besides (src/resume-continuity.js openedAgain), each where the builder puts it, in front of what a person typed; `over`: the line names a model of the builder's already, and this one takes its place.
 *  → the list, or null: it is no plain resume of that id */
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function claudeSameIdArgs(line, convId, as = null) {
  if (!Array.isArray(line) || !UUID.test(String(convId || ''))) return null;
  const at = line.findIndex((a, i) => a === CLAUDE_RESUME_FLAG && line[i + 1] === convId); if (at < 0 || line.includes(CLAUDE_FORK_FLAG) || line.some((a) => String(a).split('=')[0] === CLAUDE_SESSION_ID_FLAG)) return null;
  const out = line.slice(), { model = '', effort = '', over = false } = as || {}; out[at] = CLAUDE_SESSION_ID_FLAG;
  let i = at + 2; if (out[i] === '--name') i += 2;
  if (model) { out.splice(i, over && out[i] === '--model' ? 2 : 0, '--model', String(model)); i += 2; } else if (over && out[i] === '--model') i += 2;
  if (out[i] === '--permission-mode') i += 2;
  if (effort) out.splice(i, 0, '--effort', effort === 'ultracode' ? 'xhigh' : String(effort));
  if (effort === 'ultracode') {   // (a mode of its own beside that level, a word of the settings: src/adapters/claude-code.js. A person's own settings FILE governs, there as here)
    const s = out.indexOf('--settings', i), end = at + flagsEnd(out.slice(at)); if (s < 0 || s >= end) out.splice(i + 2, 0, '--settings', '{"ultracode":true}');
    else { let o = null; try { o = JSON.parse(out[s + 1]); } catch { o = null; } if (o && typeof o === 'object' && !Array.isArray(o)) out[s + 1] = JSON.stringify({ ...o, ultracode: true }); }
  }
  return out;
}
const asksOk = (a) => !!a && typeof a === 'object' && ['rules', 'modes', 'allow'].every((k) => Array.isArray(a[k]) && a[k].length <= 512 && a[k].every((x) => typeof x === 'string' && x.length <= 200 && !/[\r\n]/.test(x)));
/** (row B-4b24: what stood behind the start's flags goes on behind the restart's, as it was typed) */
function claudeRestartArgs(startArgs, convId, now = {}, asks = null) { const { flags, text } = flagWords(startArgs), list = Array.isArray(startArgs) ? restartFlags(flags, convId, now, asks) : null; return list && [...list, ...text]; }
function restartFlags(startArgs, convId, now, asks) {
  if (typeof convId !== 'string' || !CONV_ID_RE.test(convId) || !Array.isArray(startArgs)) return null;
  const out = [CLAUDE_RESUME_FLAG, convId];
  for (let i = 0; i < startArgs.length; i++) {
    const a = String(startArgs[i]);
    const flag = a.split('=')[0];
    if (RESTART_DROPS.has(flag)) { if (!a.includes('=')) i += RESTART_DROPS.get(flag); continue; }
    out.push(a);
  }
  const at = (flag) => out.findIndex((x) => x === flag || x.startsWith(flag + '='));
  // r13973 J4: EVERY spelling of the flag goes (`--flag value`, `--flag=value`, a person's own beside the builder's), and ONE takes the
  // place of the first — or, with none, the place the builder gives it; a falsy value leaves none
  const place = (flag, value, after) => {
    const first = at(flag);
    for (let i = out.length - 1; i >= 2; i--) {
      if (out[i] === flag) out.splice(i, i + 1 < out.length ? 2 : 1);
      else if (out[i].startsWith(flag + '=')) out.splice(i, 1);
    }
    if (value == null || value === '') return;
    let j = first >= 0 ? Math.min(first, out.length) : 2;
    if (first < 0) for (const f of after) { const k = at(f); if (k >= 0) j = Math.max(j, k + 2); }
    out.splice(j, 0, flag, String(value));
  };
  const n = now && typeof now === 'object' ? now : {};
  if (Object.prototype.hasOwnProperty.call(n, 'model')) place('--model', n.model && n.model !== 'default' ? n.model : null, ['--name']);
  if (Object.prototype.hasOwnProperty.call(n, 'permissionMode') && n.permissionMode) {
    place('--permission-mode', n.permissionMode, ['--name', '--model']);
    // r13973 J4: THE MODE NEVER COMES BACK WIDER — the skip flag starts a CLI in bypass whatever its mode flag says: out, unless the
    // mode the CLI last accepted IS bypass
    if (n.permissionMode !== 'bypassPermissions') for (let i = out.length - 1; i >= 2; i--) if (out[i] === CLAUDE_SKIP_PERMISSIONS_FLAG) out.splice(i, 1);
  }
  // r13987 road (a): a restart in its start's own spawn mode keeps its start's settings (they are the builder's for that mode already);
  // in another mode the hub's own rules are placed by that mode — and with none handed (a hub that sent none): no list (refused by name)
  if (claudeSpawnMode(out) === claudeSpawnMode(startArgs)) return out;
  if (!asksOk(asks)) return null;
  return placeAskRules(out, asks);
}
/** r13983 N7: WHAT DID NOT COME BACK AS THE PERSON HAD IT — the restart's mode is not the one the person last had (`personMode`: the mode
 *  the CLI started in by the person's start, else as its first word said it; then the last one the person set that the CLI accepted),
 *  or the restart drops the skip flag (the wider mode is then no longer offered). PURE → true when the notice must name «the mode» */
function claudeModeLost(start, now, personMode = null) {
  if (!Array.isArray(start) || !Array.isArray(now)) return false;
  const startArgs = flagWords(start).flags, list = flagWords(now).flags;
  if (startArgs.includes(CLAUDE_SKIP_PERMISSIONS_FLAG) && !list.includes(CLAUDE_SKIP_PERMISSIONS_FLAG)) return true;
  return typeof personMode === 'string' && !!personMode && claudeSpawnMode(list) !== personMode;
}
/** B-60a0 U3 (主开发 r13973 J1, r13983 N2): THE RESTART's FOLDER — THE HUB's OWN RULE EXACTLY: a start that asked for a worktree is
 *  restarted in the folder its CLI named (its newest main init's `cwd`, the one the hub's own record of the tree follows — src/server/stdout/
 *  claude-stream-json.js `_worktreePath`), and with none named yet: null (the wrapper refuses «kill» by name); ANY OTHER start in the
 *  folder the wrapper was started in (the launch folder — never a folder the agent moved into). PURE */
function claudeRestartCwd({ startArgs: line = [], announced = null, launch = null } = {}) {
  const startArgs = flagWords(line).flags;
  if (Array.isArray(startArgs) && startArgs.some((x) => String(x).split('=')[0] === CLAUDE_WORKTREE_FLAG)) return typeof announced === 'string' && announced ? announced : null;
  return typeof launch === 'string' && launch ? launch : null;
}
module.exports = { CHAT_TRANSPORT_ARGS, LETTERS_FLAG, VALUE_FLAGS, flagsEnd, flagWords, CLAUDE_RESUME_FLAG, CLAUDE_FORK_FLAG, CLAUDE_FORK_AT_FLAG, CLAUDE_SESSION_ID_FLAG, claudeSameIdArgs, CLAUDE_WORKTREE_FLAG, CLAUDE_SKIP_PERMISSIONS_FLAG, claudeSpawnMode, claudeRestartArgs, claudeRestartCwd, claudeModeLost };
