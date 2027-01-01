'use strict';
/** PURE, constants alone: OUR ONE ENTRY of Antigravity's `~/.gemini/config/hooks.json` (r19884, r19889; what it is for: src/agy-ask.js), written by src/harness-config.js registerNamedHook and by an account's seeding (./antigravity.js). Apart from that module, for the description of a program goes into the device agent too. */
const TOOL = 'ask_question', ENV = 'VIBESPACE_AGY_ASK', SCRIPT = 'vibespace-agy-ask.mjs';
/** how long it is let wait, in seconds: no upper bound stands in its papers, 30 where none is named. The script answers a minute before that by itself, for past it the hook counts as none and the tool runs */
const HOLD_S = 7 * 24 * 3600;
/** OUR OWN COMMANDS ARE NOT LEFT OUT (r19889). In a stream it skips each command that wants a yes, `vibespace-msg` and `vibespace-status` among them: every piece of work ended with a card, and the message never went out. The same script answers in front of
 *  `run_command`, and says «auto_approve» (approves where its own policy would ask, while rules that the person wrote still count) to ONE plain call of a tool of ours that Claude's start lets through too, by the one judge that the product has for that
 *  (src/agent-tool-rules.js oneOwnCall: no join, no redirection, no variable, no verb that is held). `when`: only an input with one of these words starts our script at all; every other command costs a look by the shell */
const RUN = 'run_command', OWN = 'own';
const HOOK = Object.freeze({ name: 'vibespace', event: 'PreToolUse', script: SCRIPT, groups: Object.freeze([Object.freeze({ matcher: TOOL, timeout: HOLD_S }), Object.freeze({ matcher: RUN, timeout: 10, arg: OWN, env: ENV, when: Object.freeze(['"CommandLine":"vibespace-', '"CommandLine": "vibespace-']) })]) });

module.exports = Object.freeze({ TOOL, ENV, SCRIPT, HOLD_S, RUN, OWN, HOOK });
