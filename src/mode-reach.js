'use strict';
// HOW FAR A TOOL OF VIBESPACE MAY GO FOR A CONVERSATION BY ITS PERMISSION MODE: THE ONE ANSWER (the owner, 2026-12-23; 主开发 r16788 / r16807, lane bl-storage).
// An agent's own steps run inside its program, which keeps the mode there. What the hub does for it is done outside that program, so the door asks here. A REACH IS A
// FACT OF A MODE AT A DOOR, never of the mode alone: the door says whether the program was handed this very command as allowed.
//   own      the program answers for this command itself (it asks, refuses or checks it, or lets it through by a rule of the person's own), or the person chose never to be asked: the door adds nothing
//   folder   nobody asked, and the person did not choose that: the mode's promise is its folder
//   nothing  nobody asked, and the mode changes nothing
//   unknown  no mode was told, or no row names it
// PURE: its requires are PURE tables. What each mode of each program promises is its row in src/backend-caps.js (`modeReach`: the words are explained there), what Codex's modes run under its one
// table (src/codex-permission-table.js), which commands are handed over as allowed theirs (src/agent-tool-rules.js)
const { capsOf } = require('./backend-caps.js');
const { CODEX_MODES, codexPermissionOf } = require('./codex-permission-table.js');
const { coveredByAgentToolRules } = require('./agent-tool-rules.js');

const REACHES = Object.freeze(['own', 'folder', 'nothing', 'unknown']);
/** what a sandbox lets a command change; and the approval that asks before every command (src/codex-permission-table.js) */
const SANDBOX_REACH = Object.freeze({ 'read-only': 'nothing', 'workspace-write': 'folder', 'danger-full-access': 'own' });
const ASKS_EVERY = 'untrusted';
const own = (o, k) => typeof k === 'string' && !!o && Object.prototype.hasOwnProperty.call(o, k);
const word = (v) => (typeof v === 'string' ? v : '');

/** what a record of Codex's chat wrapper states of the permission it runs under → { sandbox, approval }, or null where it states no sandbox we know */
function codexSaid(p) {
  return p && own(SANDBOX_REACH, p.sandbox) ? { sandbox: p.sandbox, approval: word(p.approvalPolicy).slice(0, 40) } : null;
}

/** `said`: what the program or its wrapper states itself. Codex (codexSaid's answer): it goes before `pick`, the sandbox and approval picked by hand in New Session, and before
 *  the mode's row: those two are what was asked for, and stand until the first word, and in a terminal, where none comes. Antigravity ({ mode } its start named): only where no mode was picked, as at the badge. Claude ({ mode } its agent went into by itself, inside a turn):
 *  before the mode the run is on, unless a person chose there never to be asked. `fence` false: Codex's sandbox does not work on this machine.
 *  `held`: the program was NOT handed this command as allowed. `seen`: its line shows the whole of what runs (a stored command shows an id only) → { reach, mode, byHand?, itself? } */
function modeReach({ backend, mode = '', terminal = false, said = null, pick = null, fence = true, held = false, seen = true } = {}) {
  const caps = capsOf(backend).modeReach || null, m = word(mode);
  if (caps && caps.kind === 'sandbox') {
    const known = m === '' || own(CODEX_MODES, m), p = codexPermissionOf(m), at = said || {}, by = pick || {};
    const sandbox = word(at.sandbox) || word(by.sandbox) || (known ? p.sandbox : ''), approval = word(at.approval) || word(by.approval) || (known ? p.approval : '');
    const out = { reach: own(SANDBOX_REACH, sandbox) ? SANDBOX_REACH[sandbox] : 'unknown', mode: m, ...(known && sandbox && sandbox !== p.sandbox ? { byHand: true } : {}) };
    // where its sandbox cannot be made, a chat's command runs only once the agent asked to leave it and a person said yes; a terminal runs there without one, and the mode NAMED is what was promised
    return approval === ASKS_EVERY || (!fence && !terminal && sandbox !== 'danger-full-access') ? { ...out, reach: 'own' } : out;
  }
  const rows = caps && !(terminal && caps.terminal === false) ? caps.rows : null;
  const itself = caps && caps.within && !(own(rows, m) && rows[m].reach === 'own') ? word(said && said.mode) : '';
  const m1 = itself || m || (caps && caps.named ? word(said && said.mode) : '');   // a mode picked stands before the one its start named: that one may be the setting saved there
  if (!own(rows, m1)) return { reach: 'unknown', mode: m1 };
  const r = rows[m1], answers = r.asks === 'every' || (held && (r.asks === 'held' || (r.asks === 'seen' && seen)));
  return { reach: answers ? 'own' : r.reach, mode: m1, ...(itself && itself !== m ? { itself: true } : {}) };
}

/** the same of a live conversation's record, at a door named by its command («vibespace-job stop») */
function reachOfSession(s, { command = '', seen = true, fence = true } = {}) {
  const said = (s && s._modeSaid) || null;   // only a row that says 'held' or 'seen' reads `held`: a program VibeSpace hands its rules to
  return modeReach({
    backend: s && s.backend, mode: word(s && s._permissionMode), terminal: !s || s.mode !== 'chat', said, pick: (s && s._toolPick) || null, fence, seen,
    held: (!!said && said.oursAsked === true) || !coveredByAgentToolRules(command),
  });
}

/** a schedule that only sends its words to the conversation: it runs no command (a create's body, or the job) */
const isReminder = (j) => !!j && j.kind === 'cron' && !j.cmd && !!j.action && j.action.type === 'notify';

// ── THE REFUSAL's WORDS ── read by the agent, so English; the mode is called as its badge calls it, and each says what its person can do (the program's row, `nothing`)
const REFUSED = 'mode_changes_nothing';
/** `did`: what was not done, a whole sentence · `person`: what the person can do beside changing the mode · `goOn`: what still works */
function nothingSays(r, { backend, terminal = false, did = 'Nothing was done.', person = '', goOn = 'go on with what changes nothing' } = {}) {
  const said = (capsOf(backend).modeReach || {}).nothing, [face, way] = (!r.byHand && own(said, r.mode) && said[r.mode]) || [null, 'pick another mode in this chat'];
  const what = face ? `in «${face}», a mode that changes nothing` : `${terminal ? 'with' : 'in'} a read-only sandbox${terminal ? ' picked for it' : ''}, which changes nothing`;
  const why = terminal ? `This terminal was started ${what}, and VibeSpace does not hear a mode changed inside a terminal.` : `${r.itself ? 'You went into a plan by yourself: you are' : 'This conversation is'} ${what}, and this command follows it.`;
  const can = [person, terminal ? 'end this terminal and resume the conversation in another mode' : way].filter(Boolean).join('; or ');
  return `${did} ${why} Running it again, or doing the same another way, is not the way on: tell the user, who can ${can}. Until then ${goOn}.`;
}
/** THE DOOR's QUESTION → null (this door adds nothing), or { code, error } where the mode changes nothing. Only an agent's own call asks it: a person's press, a schedule's fire and the hub's own restarts never do */
function modeRefusal(s, { command = '', seen = true, fence = true, ...say } = {}) {
  const r = reachOfSession(s, { command, seen, fence });
  return r.reach === 'nothing' ? { code: REFUSED, error: nothingSays(r, { backend: s.backend, terminal: s.mode !== 'chat', ...say }) } : null;
}
/** DOES THE SANDBOX A PROGRAM RUNS ITS COMMANDS IN WORK WHERE THIS CONVERSATION RUNS? (`fence` above) Its adapter holds the hub's own check of this machine (row B-73e4, src/server/cli-env.js), asked at each call: that
 *  check answers after the start. A paired machine's is asked by nobody and is taken to work, as at a start there; so is one whose check gave no answer */
function fenceOf(s, adapters) {
  try { const ad = s && !s.host && adapters ? adapters.get(s.backend) : null; return !(ad && typeof ad.sandboxMissing === 'function' && ad.sandboxMissing()); } catch { return true; }
}
/** A DOOR's QUESTION, over the hub's adapters: modeRefusal, told of each conversation whether that sandbox works. The doors take it here, so that none can leave the fact out */
const modeDoor = (adapters) => (s, o = {}) => modeRefusal(s, { ...o, fence: fenceOf(s, adapters) });

module.exports = { REACHES, SANDBOX_REACH, REFUSED, codexSaid, modeReach, reachOfSession, isReminder, nothingSays, modeRefusal, fenceOf, modeDoor };
