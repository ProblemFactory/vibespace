'use strict';
// MAY AN INTERACTIVE CONVERSATION START, AND WITH WHAT (row B-1c52: the third mode, Chat (interactive)). A start asks for it by its `form`; its
// mode stays 'terminal', so a place that asks for the mode alone takes it for a terminal: a missing feature, never a chat's label or frame.
// NOBODY REACHES IT YET: behind a switch in the hub's own environment (=1) that is off and stands in no settings page (主开发 r18540); New Session has a row for it only where that switch is on. Everything it cannot do is
// refused by name before anything starts: a start that quietly became a terminal would look like one that lost its cards.
const path = require('path');
const { capsOf } = require('../backend-caps.js'), { cliVersionOf } = require('../cli-caps.js'), C = require('../interactive-claude.js'), ROAD = require('./interactive-road.js');
const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs): the page words it through t()
const HERE = path.join(__dirname, '..', '..', 'data', 'bin');
const WORDS = Object.freeze({
  off: i18nKey('Chat (interactive) is not switched on in this VibeSpace.'),
  person: i18nKey('Only a person can start a conversation in Chat (interactive).'),
  here: i18nKey('Chat (interactive) starts Claude Code on this computer alone, in a new conversation or in one that is opened again. Nothing was started.'),
  old: i18nKey('Chat (interactive) works with Claude Code {since} and newer, and {version} is installed here. Nothing was started. Update Claude Code in Manage agents, or start this conversation as a chat.'),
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
/** the version of the program that would start, where it is too old for this form; null: it is not, or it did not say. Then a start goes on: where its first row does not come, no key of ours is pressed. `its` = the one this hub knows, `cmds` = who says which one a start takes (the one that ws-create asks before it spawns); it finds none: the start says that itself */
async function oldOne(its, cmds = null, ask = (c) => require('../machine-probes.js').cliVersion(c)) { const cmd = cmds && cmds.forSpawn ? await cmds.forSpawn('claude', its).catch(() => null) : its, v = cmd ? cliVersionOf(await Promise.resolve(ask(cmd)).catch(() => null)) : null; return v && C.tooOld(v) ? v : null; }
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
const errorOf = (why, reqId, params = null) => ({ type: 'error', code: `interactive-${why}`, reqId, message: params ? WORDS[why].replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)) : WORDS[why], i18n: { key: WORDS[why], ...(params ? { params } : {}) } });

module.exports = { switchedOn, offered, WORDS, asked, refusal, oldOne, SINCE: C.SINCE, goesOnAsTerminal, shape, lastEnv, errorOf };
