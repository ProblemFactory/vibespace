'use strict';
// MAY AN INTERACTIVE CONVERSATION START, AND WITH WHAT (row B-1c52: the third mode, Chat (interactive)). A start asks for it by its `form`; its
// mode stays 'terminal', so a place that asks for the mode alone takes it for a terminal: a missing feature, never a chat's label or frame.
// NOBODY REACHES IT YET: behind a switch in the hub's own environment (=1) that is off and stands in no settings page and in no form of ours (主开发 r18540). Everything it cannot do is
// refused by name before anything starts: a start that quietly became a terminal would look like one that lost its cards.
const path = require('path');
const { capsOf } = require('../backend-caps.js'), C = require('../interactive-claude.js'), ROAD = require('./interactive-road.js');
const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs): the page words it through t()
const HERE = path.join(__dirname, '..', '..', 'data', 'bin');
const WORDS = Object.freeze({
  off: i18nKey('Chat (interactive) is not switched on in this VibeSpace.'),
  person: i18nKey('Only a person can start a conversation in Chat (interactive).'),
  here: i18nKey('Chat (interactive) starts Claude Code on this computer alone, in a new conversation or in one that is opened again. Nothing was started.'),
  file: i18nKey('The extra arguments name a settings file, and it would take the place of the settings that Chat (interactive) starts with. Nothing was started. Take that file out of the arguments, or start this conversation as a terminal.'),
});
const switchedOn = () => process.env.VIBESPACE_CHAT_INTERACTIVE === '1';
/** may a new conversation with this harness start in this form on the hub's own machine, as far as the hub itself knows: what the New Session form asks before it draws the row */
const offered = (backend, platform = process.platform) => switchedOn() && capsOf(backend).interactiveForm === true && platform === 'linux';
const asked = (data) => !!data && data.form === ROAD.FORM;
/** → null, or the word that says why not. `on` = the switch, `person` = a page a person opened (ws._personPage) */
function refusal(data, { on, person, backend, platform = process.platform }) {
  if (on !== true) return 'off'; if (!person || data.startedByKey) return 'person';
  return capsOf(backend).interactiveForm !== true || data.mode === 'chat' || data.hostId || data.fork || data.keeperSid || data.heldSid || platform !== 'linux' ? 'here' : null;
}
/** a conversation that is opened again while the mode is switched off goes on as a terminal, and that is said: its run has ended for it already. A new one is refused */
const goesOnAsTerminal = (why, data) => why === 'off' && !!(data.resume || data.startsOver);
/** the start's own line, as the adapter built it for a terminal → turned into this form in place; or the word that says why not */
function shape(spec, { node }) {
  if (spec.ownFileMerged) return 'file';   // (theirs, merged into the start's own, goes to a file of its own: no line carries it, and our address could not be told there)
  const r = C.startLine({ args: spec.args, env: spec.env }, { node, call: path.join(HERE, 'interactive-call.mjs') }); if (r.refuse) return r.refuse;
  Object.assign(spec, { args: r.args, env: r.env, wrapper: path.join(HERE, 'interactive-wrapper.js'), interactive: r.start }); return null;
}
/** the last step before the wrapper starts: what never comes along, whoever put it there, and what the wrapper is told */
function lastEnv(env, spec) { for (const k of C.LEFT_OUT) delete env[k]; env.VIBESPACE_INTERACTIVE_START = JSON.stringify(spec.interactive); }
const errorOf = (why, reqId) => ({ type: 'error', code: `interactive-${why}`, reqId, message: WORDS[why], i18n: { key: WORDS[why] } });

module.exports = { switchedOn, offered, WORDS, asked, refusal, goesOnAsTerminal, shape, lastEnv, errorOf };
