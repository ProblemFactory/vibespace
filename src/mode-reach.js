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
const { coveredByAgentToolRules, splitShell } = require('./agent-tool-rules.js');
const { modeNotRead } = require('./resume-continuity.js');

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
/** TWO MODES IN ONE CODEX TURN (主开发 r17017 / r17035): a mode told to the program holds from its NEXT turn on (measured, 0.177.3, 2026-12-24). So `wrapper_meta` names the mode PICKED, at the pick, and
 *  `turn_context`, as `told`, what the turn that begins runs under: `turn` beside it. → what is stated now, or null where the record brings nothing new; a wrapper of an older start tells no `told` */
function codexHears(was, type, p) {
  const at = was || {}, said = codexSaid(type === 'turn_context' ? p && p.told : type === 'wrapper_meta' ? p : null);
  if (!said) return null;
  const now = type === 'turn_context' ? { ...at, turn: said } : { ...said, ...(at.turn ? { turn: at.turn } : {}) };
  return JSON.stringify(now) === JSON.stringify(at) ? null : now;
}

/** `said`: what the program or its wrapper states itself. Codex (codexSaid's answer): it goes before `pick`, the sandbox and approval picked by hand in New Session, and before
 *  the mode's row: those two are what was asked for, and stand until the first word, and in a terminal, where none comes. Antigravity ({ mode } its start named): only where no mode was picked, as at the badge. Claude ({ mode } its agent went into by itself, inside a turn):
 *  before the mode the run is on, unless a person chose there never to be asked; and { named }, the mode its own arguments name where none was picked (src/adapters/claude-code.js: a terminal says no other word). `fence` false: Codex's sandbox does not work on this machine.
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
  const m1 = itself || m || (caps && caps.named ? word(said && said.mode) : '') || word(said && said.named);   // a mode picked stands before the one its start named: that one may be the setting saved there
  if (!own(rows, m1)) return { reach: 'unknown', mode: m1 };
  const r = rows[m1], answers = r.asks === 'every' || (held && (r.asks === 'held' || (r.asks === 'seen' && seen)));
  return { reach: answers ? 'own' : r.reach, mode: m1, ...(itself && itself !== m ? { itself: true } : {}) };
}

const NARROWEST_FIRST = Object.freeze(['nothing', 'folder', 'own', 'unknown']);
/** the same of a live conversation's record, at a door named by its command («vibespace-job stop»). Where the turn that runs began under another mode than the one picked since, the NARROWER of the two answers
 *  (`turn: true` where that is the turn's): a wider pick opens no door to a turn that never heard it, a narrower one counts at once */
function reachOfSession(s, { command = '', seen = true, fence = true } = {}) {
  const said = (s && s._modeSaid) || null, ask = {
    backend: s && s.backend, mode: word(s && s._permissionMode), terminal: !s || s.mode !== 'chat', pick: (s && s._toolPick) || null, fence, seen,
    held: (!!said && said.oursAsked === true) || !coveredByAgentToolRules(command),   // only a row that says 'held' or 'seen' reads it: a program VibeSpace hands its rules to
  };
  // a window that went back into a program which ran already holds no mode that anybody read (B-a69b), and none is taken for it, until the program says a word or a person picks one
  const unread = modeNotRead(s) && !(said && (said.sandbox || said.mode)), now = unread ? { reach: 'unknown', mode: '' } : modeReach({ ...ask, said }), turn = said && said.turn ? modeReach({ ...ask, said: said.turn }) : null;
  return turn && NARROWEST_FIRST.indexOf(turn.reach) < NARROWEST_FIRST.indexOf(now.reach) ? { ...turn, turn: true } : now;
}

// ── A PERSON's YES IN THE PROGRAM ITSELF ── (主开发 r17035, line 6) Codex's agent may ask to leave the sandbox for one command; a person who said yes to it is not refused behind it, so while that command
// runs the door adds nothing to the call it made. The yes was said to THE WORDS THAT WERE SHOWN: a call counts only where it stands in them word for word, written out (no variable, no «~», no script's own step), from the
// folder they name. Any other call of the conversation at that moment rides on nothing. Heard from the chat wrapper's own records, in the memory alone: a terminal is not heard, and neither is a yes from before a restart of the hub
const ASKED_COMMAND = 'item/commandExecution/requestApproval', SAID_YES = Object.freeze(['accept', 'acceptForSession']), RUNS_MAX = 64, LINE_MAX = 64 * 1024;
const TURN_EDGES = Object.freeze(['task_started', 'task_complete', 'turn_aborted', 'task_failed', 'jump_restart']), RUN_WORDS = Object.freeze(['exec_command_begin', 'exec_command_end', 'server_request', 'server_request_resolved', ...TURN_EDGES]);
/** one record of the wrapper, in its order → s._cmdYes: the commands that run now ({ command, cwd, yes }), and the asks not answered yet */
function noteCommand(s, msg) {
  const p = (msg && msg.payload) || {}, kind = msg && msg.type === 'event_msg' ? p.type : msg && msg.type;
  if (!RUN_WORDS.includes(kind)) return;
  const st = s._cmdYes || { runs: new Map(), asks: new Map() };
  const put = (m, id, v) => { m.set(String(id), v); s._cmdYes = st; if (m.size > RUNS_MAX) { st.runs.clear(); st.asks.clear(); } };   // more than that at once is not counted: every yes is dropped
  const line = (o, yes) => ({ command: typeof o.command === 'string' && o.command.length <= LINE_MAX ? o.command : '', cwd: word(o.cwd), yes });
  if (TURN_EDGES.includes(kind)) s._cmdYes = null;
  else if (kind === 'exec_command_begin') { const had = st.runs.get(String(p.call_id)); if (!had || !had.yes || !had.command) put(st.runs, p.call_id, line(p, !!had && had.yes)); }   // said yes to before its own start was told: the words shown stay
  else if (kind === 'exec_command_end') st.runs.delete(String(p.call_id));
  else if (kind === 'server_request' && p.method === ASKED_COMMAND && p.params && !p.params.networkApprovalContext && (!p.params.threadId || p.params.threadId === (s.backendSessionId || s.claudeSessionId))) put(st.asks, p.id, { item: p.params.itemId, ...line(p.params, true) });   // a yes to one address of the network is no yes to the command, and of a command of another thread (a sub-agent's) the wrapper tells no end, so its yes is not counted
  else if (kind === 'server_request_resolved' && st.asks.has(String(p.id))) { const { item, ...run } = st.asks.get(String(p.id)); st.asks.delete(String(p.id)); const now = st.runs.get(String(item)); if (item && SAID_YES.includes(p.decision)) put(st.runs, item, run.command || !now ? run : { ...now, yes: true }); }   // an ask that brings no line of its own, or a list, stands at its command's own row: the yes is to that row's line
}
/** the calls of `tool` that a command line shows → [{ words: those behind the tool's name, cwd: where it stands }]. A call is a command of the line that BEGINS with the tool (settings of its environment may stand before it), never its
 *  name behind another command's. A line the splitter does not read or that holds a comment shows none, and neither does a call with a word the shell makes at run time or one glued to a redirection («--dry-run>log») */
function shownCalls(command, tool, cwd) {
  const whole = splitShell(command) || [], [one] = whole, wrapped = whole.length === 1 && one.words.length === 3 && /^(?:\S*\/)?(?:ba|z|da)?sh$/.test(one.words[0]) && /^-l?c$/.test(one.words[1]) && !one.expand[2];
  const calls = [], line = (wrapped ? splitShell(one.words[2]) : whole) || []; let at = cwd;
  if (line.some((g) => g.words.some((w) => w[0] === '#'))) return calls;
  for (const g of line) {
    const words = [], made = []; let glued = false;
    for (let k = 0; k < g.words.length; k++) { const w = g.words[k]; if (!g.redir[k]) { words.push(w); made.push(g.expand[k]); } else if (!/^(?:\d+|&)?[<>]/.test(w)) glued = true; else if (/[<>]$/.test(w)) k++; }   // where its output goes is no word of the call
    if (words[0] === 'cd') { at = words.length === 2 && !glued && !made[1] && ['&&', ';', '\n'].includes(g.op) && words[1][0] === '/' ? words[1] : null; continue; }
    const n = words.findIndex((w) => !/^[A-Za-z_]\w*=/.test(w)), first = n < 0 ? '' : words[n];
    if (!glued && (first === tool || first.endsWith(`/${tool}`)) && !made.slice(n).some(Boolean)) calls.push({ words: words.slice(n + 1), cwd: at });
  }
  return calls;
}
/** did a person say yes to this very call of `tool`? `is` = are these its words · `cwd` = the folder it came from, null where no word of it depends on that. Where two commands that run now show it, each needs its yes */
function behindYes(s, { tool, is, cwd = null } = {}) {
  const runs = s && s.mode === 'chat' && s._cmdYes ? [...s._cmdYes.runs.values()] : [], shows = runs.map((r) => ({ yes: r.yes, calls: shownCalls(r.command, tool, r.cwd).filter((c) => is(c.words)) })).filter((r) => r.calls.length);
  return shows.length > 0 && shows.every((r) => r.yes && r.calls.some((c) => cwd === null || c.cwd === cwd));
}
/** a person said yes to a command that names `tool` and still runs: for the words of a refusal that this yes does not reach */
const yesBeside = (s, tool) => !!(s && s._cmdYes) && [...s._cmdYes.runs.values()].some((r) => r.yes && r.command.includes(tool));

/** a schedule that only sends its words to the conversation: it runs no command (a create's body, or the job) */
const isReminder = (j) => !!j && j.kind === 'cron' && !j.cmd && !!j.action && j.action.type === 'notify';

// ── THE REFUSAL's WORDS ── read by the agent, so English; the mode is called as its badge calls it, and each says what its person can do (the program's row, `nothing`)
const REFUSED = 'mode_changes_nothing', ANOTHER = 'pick another mode in this chat';
// a message sent while a turn runs waits in the program's own line, and the program begins its turn by itself, in the mode it was told last; so do the turns of a goal (主开发 r17094)
const TURN_KEEPS = 'a mode picked while a turn runs counts from the first message sent when none runs any longer', NEXT_TURN = 'send a message once this turn has ended, which begins one in the mode picked (one sent before that waits in line and runs in the old mode, and so do the turns of a goal: clear a goal first)', LEAVE_TERMINAL = 'end this terminal and resume the conversation in another mode';
/** `did`: what was not done, a whole sentence · `person`: what the person can do beside changing the mode · `goOn`: what still works */
function nothingSays(r, { backend, terminal = false, did = 'Nothing was done.', person = '', goOn = 'go on with what changes nothing' } = {}) {
  const said = (capsOf(backend).modeReach || {}).nothing, [face, way] = (!r.byHand && own(said, r.mode) && said[r.mode]) || [null, ANOTHER];
  const what = face ? `in «${face}», a mode that changes nothing` : `${terminal ? 'with' : 'in'} a read-only sandbox${terminal ? ' picked for it' : ''}, which changes nothing`;
  const why = terminal ? `This terminal was started ${what}, and VibeSpace does not hear a mode changed inside a terminal.`
    : r.turn ? `This turn began ${what}, and this command follows it: ${TURN_KEEPS}.`
      : `${r.itself ? 'You went into a plan by yourself: you are' : 'This conversation is'} ${what}, and this command follows it.`;
  const can = [person, terminal ? LEAVE_TERMINAL : r.turn ? NEXT_TURN : way].filter(Boolean).join('; or ');
  return `${did} ${why} Running it again, or doing the same another way, is not the way on: tell the user, who can ${can}. Until then ${goOn}.`;
}
/** THE DOOR's QUESTION → null (this door adds nothing), or { code, error } where the mode changes nothing. Only an agent's own call asks it: a person's press, a schedule's fire and the hub's own restarts never do */
function modeRefusal(s, { command = '', seen = true, fence = true, ...say } = {}) {
  const r = reachOfSession(s, { command, seen, fence });
  return r.reach === 'nothing' ? { code: REFUSED, error: nothingSays(r, { backend: s.backend, terminal: s.mode !== 'chat', ...say }) } : null;
}
const KEPT = 'mode_keeps_folder';
/** the same where nobody was asked and the mode's promise is its FOLDER (`reach` 'folder'). `did`: what was not done, and why, whole sentences · `way`: how the agent does it within the mode, a whole sentence · `person`: what the person can do
 *  beside changing the mode */
function folderSays(r, { terminal = false, did = 'Nothing was done.', way = '', person = '' } = {}) {
  const mode = 'in a mode in which nothing outside its folder is changed without asking';
  const why = terminal ? `${r.mode || r.byHand ? `This terminal was started ${mode}, and VibeSpace` : 'No mode was picked for this terminal, so VibeSpace takes it for one in which nothing outside its folder is changed without asking, and'} hears neither a mode changed nor a yes given inside a terminal.` : `${r.turn ? 'This turn began' : 'This conversation is'} ${mode}, and nobody was asked about this${r.turn ? `; ${TURN_KEEPS}` : ''}.`;
  const can = [terminal ? LEAVE_TERMINAL : r.turn ? NEXT_TURN : ANOTHER, person].filter(Boolean).join('; or ');
  return `${did} ${why} ${way ? `${way} Where that cannot be done, tell` : 'Tell'} the user, who can ${can}. Running it again as it is changes nothing about that.`;
}
/** DOES THE SANDBOX A PROGRAM RUNS ITS COMMANDS IN WORK WHERE THIS CONVERSATION RUNS? (`fence` above) Its adapter holds the hub's own check of this machine (row B-73e4, src/server/cli-env.js), asked at each call: that
 *  check answers after the start. A paired machine's is asked by nobody and is taken to work, as at a start there; so is one whose check gave no answer */
function fenceOf(s, adapters) {
  try { const ad = s && !s.host && adapters ? adapters.get(s.backend) : null; return !(ad && typeof ad.sandboxMissing === 'function' && ad.sandboxMissing()); } catch { return true; }
}
/** A DOOR's QUESTION, over the hub's adapters: modeRefusal, told of each conversation whether that sandbox works. The doors take it here, so that none can leave the fact out */
const modeDoor = (adapters) => (s, o = {}) => modeRefusal(s, { ...o, fence: fenceOf(s, adapters) });
/** …and the other question: is it a mode whose promise is its folder, and nobody was asked? → that reach (folderSays reads it), or null */
const folderDoor = (adapters) => (s, { command = '', seen = true } = {}) => { const r = reachOfSession(s, { command, seen, fence: fenceOf(s, adapters) }); return r.reach === 'folder' ? r : null; };

module.exports = { REACHES, SANDBOX_REACH, REFUSED, KEPT, codexSaid, codexHears, modeReach, reachOfSession, noteCommand, shownCalls, behindYes, yesBeside, isReminder, nothingSays, folderSays, modeRefusal, fenceOf, modeDoor, folderDoor };
