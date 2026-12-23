'use strict';
// WHAT CODEX MAY DO WITHOUT ASKING, BY ITS PERMISSION MODE: THE ONE TABLE (the ready-made team's M4, 主开发 r16113 / r16127, lane bl-design).
// It stood three times: the adapter (a terminal's flags), the chat wrapper (what thread/start and turn/start really carry) and the New Session form's
// mirror; one check compared two of the three, and nothing the third, which is the one a chat conversation runs under. A line that tells a person «it
// writes in the folder without asking» is only as true as the table it is read from, so the three read this one:
//   src/adapters/codex.js · data/bin/codex-chat-wrapper.js · src/lib/new-session-form.js  (scripts/test-codex-permission-table.mjs holds them to it)
// PURE, nothing required: the page bundles it, the wrapper loads it in its own process.
const row = (approval, sandbox) => Object.freeze({ approval, sandbox });
/** the closed words of `--ask-for-approval` and `--sandbox`, the strictest first (codexPickWithin reads the order); the sandbox's name in the app-server's `sandboxPolicy` */
const CODEX_APPROVALS = Object.freeze(['untrusted', 'on-request', 'on-failure', 'never']);
const CODEX_POLICY_TYPES = Object.freeze({ 'read-only': 'readOnly', 'workspace-write': 'workspaceWrite', 'danger-full-access': 'dangerFullAccess' });
const CODEX_MODES = Object.freeze({
  default: row('on-request', 'workspace-write'),
  'read-only': row('never', 'read-only'),
  'safe-yolo': row('on-failure', 'workspace-write'),
  yolo: row('never', 'danger-full-access'),
});
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

/** the mode's word as VibeSpace knows it: a word it does not know is `default`, as at every reader before */
function codexModeOf(mode) { return own(CODEX_MODES, mode) ? mode : 'default'; }
/** → { approval, sandbox } of that mode */
function codexPermissionOf(mode) { return CODEX_MODES[codexModeOf(mode)]; }
/** MAY WHAT IT RUNS REACH THE NETWORK? Codex's own sandbox closes it, 127.0.0.1 too, and VibeSpace opens it where its agent tools, which post to this
 *  machine, must reach the hub: a chat conversation started with them (`hubTools`), and every terminal one that may write in its folder. Without a sandbox it is open */
function codexNetworkOf(sandbox, { terminal = false, hubTools = false } = {}) {
  if (sandbox === 'danger-full-access') return true;
  return terminal ? sandbox === 'workspace-write' : !!hubTools;
}
/** the app-server's `sandboxPolicy` of a sandbox word → { type, networkAccess? } (`network` null: not said), null for a word that is none */
function codexPolicyOf(sandbox, network = null) {
  if (!own(CODEX_POLICY_TYPES, sandbox)) return null;
  return { type: CODEX_POLICY_TYPES[sandbox], ...(network === null || sandbox === 'danger-full-access' ? {} : { networkAccess: !!network }) };
}
/** the mode a chat is handed in this one's place on a machine without codex-linux-sandbox: a read-only one cannot be kept there (src/adapters/codex.js) */
const codexBareModeOf = (mode) => (mode === 'read-only' ? 'default' : mode);
/** A SANDBOX OR AN APPROVAL PICKED BY HAND LIES OVER THE MODE, EACH OVER ITS OWN HALF: does what then runs stay WITHIN that mode? (主开发 r16227 (3): a key's resume, src/server/inbox-reopen.js.)
 *  Each half by itself, by its list's order, the strictest first. `never` counts as the loosest approval beside any sandbox: with «read-only» it writes nothing, but it is not
 *  what `default` promises, which asks. (`on-request` and `untrusted` over «read-only» are within by asking more, and yet more can end up run there than under `never`: what a
 *  person approves is run. It takes a person's press each time, and no key answers a question.) And it must keep within the mode handed over on a machine without the sandbox program too, where the sandbox half is dropped and the
 *  approval stays: `never` over «read-only» would write there without asking. A half not picked is the mode's own; a word neither list knows is not within */
function codexPickWithin(mode, { sandbox = null, approval = null } = {}) {
  const m = codexPermissionOf(mode), upTo = (list, picked, own1) => !picked || (list.includes(picked) && list.indexOf(picked) <= list.indexOf(own1));
  return upTo(Object.keys(CODEX_POLICY_TYPES), sandbox, m.sandbox) && upTo(CODEX_APPROVALS, approval, m.approval) && upTo(CODEX_APPROVALS, approval, codexPermissionOf(codexBareModeOf(mode)).approval);
}

module.exports = { CODEX_MODES, CODEX_APPROVALS, CODEX_POLICY_TYPES, codexModeOf, codexPermissionOf, codexNetworkOf, codexPolicyOf, codexBareModeOf, codexPickWithin };
