'use strict';
/**
 * BYPASS ANSWERS THE CLI'S OWN ASKS (lane bypass-no-prompts, owner 2026-10-10: "我都开了 bypassPermissions 了
 * 就是不要看到这个"). Measured on the real CLI 2.1.288 (scratch HOME, --permission-mode bypassPermissions): the
 * Bash tool's own safety check still asks — `decision_reason_type: "safetyCheck"`, `classifier_approvable: false`,
 * `suppress_always_allow_rule: true`, no suggestions, "This shell -c script runs rm and could not be checked" —
 * for a -c script its parser cannot read that runs rm (a function definition, an ANSI-C $'…\n…' string; a plain
 * `bash -c "…; rm -f x"` or `env bash -c` is read and never asks). A PreToolUse hook answering
 * `permissionDecision: "allow"` does NOT stop it: the hook ran for every call and the ask came anyway. So the
 * answer is given HERE, at the protocol door, before the normalizer sees the record — no card forms, no
 * parked-turn / For-you machinery runs (main-ask files nothing: the ask never reached a card).
 *
 * The rule: a `can_use_tool` that reaches a CHAT session whose mode IS `bypassPermissions` — read per ask from
 * `session._permissionMode` (the CLI's own init / set_permission_mode facts), never cached here, so a switch away
 * from bypass mid-turn turns this off at the next ask; and A PRESS THAT LEAVES BYPASS TURNS IT OFF AT THE PRESS (`leavingBypass`, B-54e3,
 * 主开发 r15349 (4)), before any reply: the program may not have heard it yet, or never will —
 * is answered ALLOW at once with the EXACT input the CLI
 * asked about (what you approve is what runs). A helper's ask (agent_id) and the WebFetch provenance re-ask are
 * permission asks too. AskUserQuestion is a QUESTION for the person, never a permission — never answered here.
 * The switch: `permissions.bypassAnswersAsks` (default ON — bypass means bypass); OFF = the card, as before.
 *
 * Every auto-allow is written down three ways: the quiet line in the chat (a `system`/`vs_auto_allow` record
 * appended to the session buffer after the allow — the normalizer draws it live and on every rebuild, and takes the
 * replayed ask off its card), the server console ring the incident bundle carries (`[bypass] auto-allow {…}`,
 * secrets redacted), and the per-session count Session Properties shows (`session._autoAllowed`, this run).
 * If the answer cannot be written (no live process) the door steps aside and the card forms — never silent.
 * A KEY THAT ASKS AT EACH STEP (row B-36ef U3, 主开发 r18726): its start asks about each tool that a file lets through whole, and `Bash` among them would have each vibespace-* command of the agent's asked about, which the start allows by name
 * (src/agent-tool-rules.js). Those are answered here as well (`ownAsk`): ONE plain call that the table lets through, whatever a shell makes of the line (`oneOwnCall`), and only where that rule of the start's is all that asks. The record says so
 * (measured on 2.1.358, 主开发 r18943): the reason is a rule, its source the start's own settings, and nothing else stands beside it. A rule of the person's or the folder's, a hook, a path, a second rule of the start's, or a word nobody here
 * knows is a card, and so is each of them where the start was not handed our rules. BUT A FOLDER'S OWN RULE THAT ASKS STANDS IN THE START'S SETTINGS TOO where the folder's files were left out, and the record names no difference: so the run's record says
 * what it was started with (`asks` of `_openedMode`, 主开发 r19337), and this steps aside where the start asks about no commands by itself, and where a rule of a file's asks about this very line (src/unasked.js asksAbout).
 * No line is drawn and none is counted (`own`), and the journal has a word of its own for it, `[own-call]`: the bypass mode has no part in it.
 * One no bridge has taken yet (src/server/input-road.js: an ask read in a restore's catch-up, before its attach connected) is written down when
 * it went; judged again just before: the mode left meanwhile, or no bridge at all ⇒ the card opens; the CLI took the ask back ⇒ nothing.
 */
const { redactSecrets } = require('../secret-shapes');
const { oneOwnCall } = require('../agent-tool-rules.js'), { hiddenCharsOf } = require('../helper-ask.js'), { asksOf } = require('../resume-line.js'), { asksAbout } = require('../unasked.js');   // PURE
const { trimRing } = require('../chat-ring.js');   // B-5a4d: the ring's ONE trim (the held copy + its queue records carried while owed)

const SETTING = 'permissions.bypassAnswersAsks';
const HEAD_MAX = 120;
const INPUT_MAX = 4000;
const NOT_PERMISSIONS = new Set(['AskUserQuestion']);

/** The card's words in one line: the command / path / url / pattern the ask is about, else the input itself. */
function headOf(tool, input) {
  const i = input && typeof input === 'object' ? input : {};
  const pick = [i.command, i.file_path, i.notebook_path, i.url, i.query, i.pattern, i.path].find((v) => typeof v === 'string' && v.trim());
  let s;
  try { s = pick != null ? pick : JSON.stringify(i); } catch { s = ''; }
  return String(s || '').replace(/\s+/g, ' ').trim().slice(0, HEAD_MAX);
}

/** Did the person press another mode than bypass and the program not answer yet? The LAST press decides (`_pendingModeReqs`, in press order:
 *  src/server/press-road.js notes each at the press, the stream's ack takes it and the ones before it off). Refused, or not
 *  delivered ⇒ the badge and this allowing come back together. */
function leavingBypass(session) {
  const last = session._pendingModeReqs && [...session._pendingModeReqs.values()].pop();
  return !!last && last.mode !== 'bypassPermissions';
}

/** what an ask holds where a rule of the start's own is all that asks, and what a call of a command may bring along. (`decision_reason_rule_source` came with 2.1.358 at the latest: an older program's ask is a card) */
const OWN_ASK = new Set(['subtype', 'tool_name', 'display_name', 'input', 'description', 'decision_reason_type', 'decision_reason_rule_source', 'server_policy_ask_only', 'tool_use_id', 'agent_id']), OWN_INPUT = new Set(['command', 'description', 'timeout', 'run_in_background']);
/** PURE: a plain call of a tool of ours, asked about by nothing but the rule that its key's tick put into the start */
function ownAsk(session, r) {
  const i = r.input, its = asksOf(session._openedMode);
  return !!its && its.tools.includes('Bash') && !(session._modeSaid && session._modeSaid.oursAsked === true)
    && r.tool_name === 'Bash' && r.decision_reason_type === 'rule' && r.decision_reason_rule_source === 'flagSettings' && !r.server_policy_ask_only && Object.keys(r).every((k) => OWN_ASK.has(k))
    && !!i && typeof i === 'object' && Object.keys(i).every((k) => OWN_INPUT.has(k)) && !hiddenCharsOf(i).length && oneOwnCall(i.command, (line) => asksAbout(its.but, line));
}
/** PURE: does this record get answered here? → the facts the answer and its notes need, else null. */
function judge(session, msg, { enabled = true } = {}) {
  if (!msg || msg.type !== 'control_request' || !msg.request || msg.request.subtype !== 'can_use_tool') return null;
  if (!session || session.mode !== 'chat') return null;
  const r = msg.request, own = ownAsk(session, r);
  if (!own) {
    if (!enabled) return null;
    if (session._permissionMode !== 'bypassPermissions' || leavingBypass(session)) return null;
  }
  if (NOT_PERMISSIONS.has(r.tool_name) || msg.request_id == null) return null;
  const input = r.input && typeof r.input === 'object' ? r.input : {};
  return {
    requestId: msg.request_id, toolUseId: r.tool_use_id || null, agentId: r.agent_id || null,
    tool: String(r.tool_name || '?').slice(0, 80), reasonType: r.decision_reason_type || null,
    reason: typeof r.decision_reason === 'string' ? r.decision_reason.slice(0, 300) : null,
    head: headOf(r.tool_name, input), input, ...(own ? { own: true } : {}),
  };
}

function settingOf(key) {
  try { const p = require('../routes/persistence').router; return p.readSettings ? p.readSettings()[key] : undefined; } catch { return undefined; }
}

/** The claude adapter's own frame (the stream this door sits in is claude's) — its formatPermissionResponse, never a second builder. */
const CLAUDE_FRAMES = { get: () => require('../adapters/claude-code').ClaudeCodeAdapter.prototype };

const waiting = new WeakMap();   // session → Set of the request ids whose allow waits for a bridge and that the CLI has not taken back

/** The door: answered here ⇒ true (the caller skips the record); false ⇒ the record goes on to the card. */
function door(session, id, msg, { feedLive, serverSetting = settingOf, adapterRegistry = CLAUDE_FRAMES, log = console } = {}) {
  if (msg && msg.type === 'control_cancel_request') { waiting.get(session)?.delete(String(msg.request_id)); return false; }
  if (!msg || msg.type !== 'control_request') return false;
  const now = () => judge(session, msg, { enabled: serverSetting(SETTING) !== false });
  const v = now();
  if (!v) return false;
  const rid = String(v.requestId);
  const card = () => { if (waiting.get(session)?.delete(rid) && typeof feedLive === 'function') feedLive(session, msg); };
  const told = { still: () => !!waiting.get(session)?.has(rid) && !!now(), sent: () => { waiting.get(session)?.delete(rid); writeDown(session, id, v, { feedLive, log }); }, gone: card, lost: card,
    taken: (why) => { if (why === 'replaced') waiting.get(session)?.delete(rid); else card(); } };   // off before it went (主开发 r15374): by a Deny on its card ⇒ that one answers; by a Stop ⇒ the card asks
  // THE one answer path (permission-answer.js), reached through helper-asks like every other answer
  const r = require('./helper-asks').answerUnasked(session, { requestId: v.requestId, approved: true, toolInput: v.input }, { adapterRegistry, feedLive, sessionId: id, told });
  if (!r.ok) { try { log.warn(`${v.own ? '[own-call]' : '[bypass] auto-allow'} could not answer ${v.tool} (${r.why}) — the card asks instead`); } catch { } return false; }
  if (r.held) { if (!waiting.has(session)) waiting.set(session, new Set()); waiting.get(session).add(rid); }
  return true;
}

/** The allow went: the count, the quiet line, the console ring. */
function writeDown(session, id, v, { feedLive, log }) {
  if (!v.own) session._autoAllowed = (session._autoAllowed || 0) + 1;
  let input = '';
  try { input = JSON.stringify(v.input).slice(0, INPUT_MAX); } catch { }
  const mark = { type: 'system', subtype: 'vs_auto_allow', request_id: v.requestId, tool_use_id: v.toolUseId, agent_id: v.agentId,
    tool: v.tool, reason_type: v.reasonType, reason: v.reason, head: v.head, input, ...(v.own ? { own: true } : {}), at: Date.now() };
  session.buffer = trimRing(session.buffer + JSON.stringify(mark) + '\n', session, id);
  try { if (typeof feedLive === 'function') feedLive(session, mark); } catch (e) { try { log.warn(`${v.own ? '[own-call] its mark' : '[bypass] the auto-allow line'} was not drawn: ${e.message}`); } catch { } }
  try { log.log(`${v.own ? '[own-call] answered' : '[bypass] auto-allow'} ${JSON.stringify({ op: v.own ? 'own-call' : 'auto-allow', session: id, tool: v.tool, reasonType: v.reasonType, head: redactSecrets(v.head).text, helper: !!v.agentId })}`); } catch { }
  if (!v.own) try { global.__vsEvent?.('bypass-auto-allow', String(v.reasonType || 'none').slice(0, 40)); } catch { }
}

module.exports = { SETTING, HEAD_MAX, judge, door, headOf };
