'use strict';
// CLAUDE CHAT TRANSPORT ARGS — the stream-json flags a chat-mode claude needs,
// spelled ONCE (dc-harness-store, 2.369.213). PURE, no requires: the local
// data/bin/chat-wrapper.js appends them to its argv, and the remote spawn
// (ws-create's ssh/dial leg, which runs claude without that wrapper) reads
// them through the adapter's chatTransportArgs() — never a backend check.
// Each entry = [flag, ...value]; appended only when the flag is absent.
const CHAT_TRANSPORT_ARGS = Object.freeze([
  ['--output-format', 'stream-json'],
  ['--input-format', 'stream-json'],
  ['--verbose'],
  ['--permission-prompt-tool', 'stdio'],
]);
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
function claudeRestartArgs(startArgs, convId, now = {}) {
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
  return out;
}
/** B-60a0 U3 follow (主开发 r13973 J1): THE RESTART's FOLDER — where the CLI SAID it runs (its init's `cwd`: a worktree start's tree,
 *  where the hub's own resume of the conversation starts it — a stopped conversation is resumed in the folder its transcript names);
 *  before the CLI said one, the folder the wrapper was started in — except a start that asked for a worktree, which lives in a tree no
 *  word has named: null (the wrapper refuses «kill» by name). PURE */
function claudeRestartCwd({ startArgs = [], announced = null, launch = null } = {}) {
  if (typeof announced === 'string' && announced) return announced;
  if (Array.isArray(startArgs) && startArgs.some((x) => String(x).split('=')[0] === CLAUDE_WORKTREE_FLAG)) return null;
  return typeof launch === 'string' && launch ? launch : null;
}
module.exports = { CHAT_TRANSPORT_ARGS, CLAUDE_RESUME_FLAG, CLAUDE_FORK_FLAG, CLAUDE_FORK_AT_FLAG, CLAUDE_SESSION_ID_FLAG, CLAUDE_WORKTREE_FLAG, CLAUDE_SKIP_PERMISSIONS_FLAG, claudeRestartArgs, claudeRestartCwd };
