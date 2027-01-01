'use strict';
// HOW FAR A TOOL OF VIBESPACE MAY GO FOR A CONVERSATION BY ITS PERMISSION MODE: THE ONE ANSWER (the owner, 2026-12-23; 主开发 r16788 / r16807, lane bl-storage).
// An agent's own steps run inside its program, which keeps the mode there. What the hub does for it is done outside that program, so the door asks here. A REACH IS A
// FACT OF A MODE AT A DOOR, never of the mode alone: the door says whether the program was handed this very command as allowed.
//   own      the program answers for this command itself (it asks, refuses or checks it, or lets it through by a rule of the person's own), or the person chose never to be asked: the door adds nothing
//   folder   nobody asked, and the person did not choose that: the mode's promise is its folder
//   nothing  nobody asked, and the mode is one in which no door here changes anything (row B-11ef: the program itself may let a command through there that does)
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
const ASKS_EVERY = 'untrusted', ASKS_NEVER = 'never';
const own = (o, k) => typeof k === 'string' && !!o && Object.prototype.hasOwnProperty.call(o, k);
const word = (v) => (typeof v === 'string' ? v : '');

/** what a record of Codex's chat wrapper states of the permission it runs under → { sandbox, approval }, or null where it states no sandbox we know */
function codexSaid(p) {
  return p && own(SANDBOX_REACH, p.sandbox) ? { sandbox: p.sandbox, approval: word(p.approvalPolicy).slice(0, 40) } : null;
}
/** TWO MODES IN ONE CODEX TURN (主开发 r17017 / r17035): a mode told to the program holds from its NEXT turn on (measured, 0.177.3, 2026-12-24). So `wrapper_meta` names the mode PICKED, at the pick, and
 *  `turn_context`, as `told`, what the turn that begins runs under: `turn` beside it. → what is stated now, or null where the record brings nothing new; a wrapper of an older start tells no `told`. A turn whose mode nobody has read tells
 *  none either, and may come behind one that did (the program refused the mode it was told meanwhile): what the turn before it ran under is no word of this one */
function codexHears(was, type, p) {
  const at = was || {}, said = codexSaid(type === 'turn_context' ? p && p.told : type === 'wrapper_meta' ? p : null);
  if (!said && type === 'turn_context' && p && p.wrapper && at.turn) { const { turn, ...rest } = at; return rest; }
  if (!said) return null;
  const now = type === 'turn_context' ? { ...at, turn: said } : { ...said, ...(at.turn ? { turn: at.turn } : {}) };
  return JSON.stringify(now) === JSON.stringify(at) ? null : now;
}

/** the two words Codex runs under → { sandbox, approval, row }: what is stated, else what was picked by hand, else the row of the mode (null and '' where the mode is not known) */
function codexRuns({ mode, said, pick }) {
  const row = mode === '' || own(CODEX_MODES, mode) ? codexPermissionOf(mode) : null, at = said || {}, by = pick || {};
  return { row, sandbox: word(at.sandbox) || word(by.sandbox) || (row ? row.sandbox : ''), approval: word(at.approval) || word(by.approval) || (row ? row.approval : '') };
}
/** `said`: what the program or its wrapper states itself. Codex (codexSaid's answer): it goes before `pick`, the sandbox and approval picked by hand in New Session, and before
 *  the mode's row: those two are what was asked for, and stand until the first word, and in a terminal, where none comes. Antigravity ({ mode } its start named): only where no mode was picked, as at the badge. Claude ({ mode } its agent went into by itself, inside a turn):
 *  before the mode the run is on, unless a person chose there never to be asked; and { named }, the mode its own arguments name where none was picked (src/adapters/claude-code.js: a terminal says no other word). `fence` false: Codex's sandbox does not work on this machine.
 *  `held`: the program was NOT handed this command as allowed. `seen`: its line shows the whole of what runs (a stored command shows an id only) → { reach, mode, byHand?, itself?, never? } (`never`: its folder is the promise, and its approval lets it ask nobody for more) */
function modeReach({ backend, mode = '', terminal = false, said = null, pick = null, fence = true, held = false, seen = true } = {}) {
  const caps = capsOf(backend).modeReach || null, m = word(mode);
  if (caps && caps.kind === 'sandbox') {
    const { row, sandbox, approval } = codexRuns({ mode: m, said, pick });
    const out = { reach: own(SANDBOX_REACH, sandbox) ? SANDBOX_REACH[sandbox] : 'unknown', mode: m, ...(row && sandbox && sandbox !== row.sandbox ? { byHand: true } : {}), ...(sandbox === 'workspace-write' && approval === ASKS_NEVER ? { never: true } : {}) };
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
 *  (`turn: true` where that is the turn's): a wider pick opens no door to a turn that never heard it, a narrower one counts at once. `late`: the pick is the narrower, and its agent may ask for more, but the turn that runs began in a mode in
 *  which nobody is asked: the way on is the next turn, not another mode */
function reachOfSession(s, { command = '', seen = true, fence = true } = {}) {
  const said = (s && s._modeSaid) || null, ask = {
    backend: s && s.backend, mode: word(s && s._permissionMode), terminal: !s || s.mode !== 'chat', pick: (s && s._toolPick) || null, fence, seen,
    held: (!!said && said.oursAsked === true) || !coveredByAgentToolRules(command),   // only a row that says 'held' or 'seen' reads it: a program VibeSpace hands its rules to
  };
  // a window that went back into a program which ran already holds no mode that anybody read (B-a69b), and none is taken for it, until the program says a word or a person picks one
  const unread = modeNotRead(s) && !(said && (said.sandbox || said.mode)), now = unread ? { reach: 'unknown', mode: '' } : modeReach({ ...ask, said }), turn = said && said.turn ? modeReach({ ...ask, mode: word(said.turn.mode) || ask.mode, said: said.turn }) : null;
  if (turn && NARROWEST_FIRST.indexOf(turn.reach) < NARROWEST_FIRST.indexOf(now.reach)) return { ...turn, turn: true };
  return turn && now.reach === 'folder' && !now.never && said.turn.approval === ASKS_NEVER ? { ...now, late: true } : now;
}

// ── A PERSON's YES IN THE PROGRAM ITSELF ── (主开发 r17035, line 6) Codex's agent may ask to leave the sandbox for one command; a person who said yes to it is not refused behind it, so while that command
// runs the door adds nothing to the call it made. The yes was said to THE WORDS THAT WERE SHOWN: a call counts only where it stands in them word for word, written out (no variable, no «~», no script's own step), from the
// folder they name. Any other call of the conversation at that moment rides on nothing. A yes FOR THE WHOLE CONVERSATION (`acceptForSession`) is one to that very line in that very folder for as long as its program runs: Codex asks
// nobody about it again, so the line counts as asked each time it runs (主开发 r17082). Heard from the chat wrapper's own records, in the memory alone: a terminal is not heard, and neither is a yes from before a restart of the hub
const ASKED_COMMAND = 'item/commandExecution/requestApproval', FOR_ALL = 'acceptForSession', SAID_YES = Object.freeze(['accept', FOR_ALL]), SAID_NO = Object.freeze(['decline', 'cancel']), RUNS_MAX = 64, KEPT_MAX = 32, LINE_MAX = 64 * 1024;
/** the tools whose calls a yes is looked for (behindYes): of the lines said yes to for the whole conversation only those that name one are kept, so that no other line pushes one of them out */
const JOB_TOOL = 'vibespace-job', OUR_TOOLS = Object.freeze([JOB_TOOL, 'vibespace-channels']);
const TURN_EDGES = Object.freeze(['task_started', 'task_complete', 'turn_aborted', 'task_failed', 'jump_restart']), RUN_WORDS = Object.freeze(['exec_command_begin', 'exec_command_end', 'server_request', 'server_request_resolved', ...TURN_EDGES]);
/** may its agent be let out of the sandbox at all? Under «never» Codex runs every line inside it, one that was said yes to for the whole conversation too: so no such yes counts there, in the turn that runs or in the mode picked since */
const asksNobody = (s) => [s._modeSaid && s._modeSaid.turn, codexRuns({ mode: word(s._permissionMode), said: s._modeSaid, pick: s._toolPick })].some((m) => !!m && m.approval === ASKS_NEVER && m.sandbox !== 'danger-full-access');
/** one record of the wrapper, in its order → s._cmdYes: `runs` the commands that run now ({ command, cwd, yes }), `asks` those not answered yet, `kept` the lines of OUR_TOOLS (with their folder) that a person said yes to for the whole
 *  conversation, the newest KEPT_MAX of them, and `other`: a sub-agent's command said yes to in this turn
 *  `byLead(request, item)`: was it whoever leads its team that said so (src/server/team-approvals.js, from what is stored: also an answer given before a restart)? Codex writes «accept» for both. Such a yes lets the command run and is none of the person's: no door of ours opens for it. Not known (null): none either */
function noteCommand(s, msg, { byLead = () => false } = {}) {
  const p = (msg && msg.payload) || {}, kind = msg && msg.type === 'event_msg' ? p.type : msg && msg.type;
  if (!RUN_WORDS.includes(kind)) return;
  const st = s._cmdYes || { runs: new Map(), asks: new Map(), kept: new Set(), other: '' };
  const put = (m, id, v) => { m.set(String(id), v); s._cmdYes = st; if (m.size > RUNS_MAX) { st.runs.clear(); st.asks.clear(); } };   // more than that at once is not counted: the yes of each is dropped
  const line = (o, yes) => ({ command: typeof o.command === 'string' && o.command.length <= LINE_MAX ? o.command : '', cwd: word(o.cwd), yes });
  const keyOf = (r) => (r && r.command ? JSON.stringify([r.cwd, r.command]) : ''), ours = (r) => OUR_TOOLS.some((t) => word(r && r.command).includes(t)), keep = (...rows) => { for (const k of rows.filter(ours).map(keyOf)) { st.kept.delete(k); st.kept.add(k); if (st.kept.size > KEPT_MAX) st.kept.delete(st.kept.values().next().value); } };
  if (TURN_EDGES.includes(kind)) s._cmdYes = kind !== 'jump_restart' && st.kept.size ? { runs: new Map(), asks: new Map(), kept: st.kept, other: '' } : null;   // a program started again asks anew
  else if (kind === 'exec_command_begin') {
    const had = st.runs.get(String(p.call_id)), now = line(p, false), yes = !!had && had.yes;
    if (yes && had.all) keep(now);
    if (!yes || !had.command) put(st.runs, p.call_id, { ...now, yes: yes || (st.kept.has(keyOf(now)) && !asksNobody(s)) });   // said yes to before its own start was told: the words shown stay
  } else if (kind === 'exec_command_end') st.runs.delete(String(p.call_id));
  else if (kind === 'server_request' && p.method === ASKED_COMMAND && p.params && !p.params.networkApprovalContext) put(st.asks, p.id, { item: p.params.itemId, other: !!p.params.threadId && p.params.threadId !== (s.backendSessionId || s.claudeSessionId), ...line(p.params, true) });   // a yes to one address of the network is no yes to the command
  else if (kind === 'server_request_resolved' && st.asks.has(String(p.id))) {
    const { item, other, ...run } = st.asks.get(String(p.id)), now = st.runs.get(String(item)), lead = byLead(String(p.id), item), yes = SAID_YES.includes(p.decision) && lead === false, all = p.decision === FOR_ALL; st.asks.delete(String(p.id));
    if (other) { if (yes) st.other = run.command; }   // of a command of another thread (a sub-agent's) the wrapper tells no end, so its yes is not counted
    else if (item && yes) { put(st.runs, item, { ...(run.command || !now ? run : { ...now, yes: true }), all }); if (all) keep(run, now); }   // an ask that brings no line of its own, or a list, stands at its command's own row: the yes is to that row's line
    else if (item && SAID_NO.includes(p.decision)) { for (const r of [run, now]) st.kept.delete(keyOf(r)); if (now) now.yes = false; }   // the newest word counts
  }
}
/** the words that take a line to another folder; and the steps that may hold one unseen */
const GOES_AWAY = Object.freeze(['cd', 'chdir', 'pushd', 'popd']), HOLDS_ANY = Object.freeze(['.', 'source', 'eval', 'trap']);
/** the calls of `tool` that a command line shows → [{ words: those behind the tool's name, cwd: where it stands }]. A call is a command of the line that BEGINS with the tool (settings of its environment may stand before it), never its
 *  name behind another command's. A line the splitter does not read or that holds a comment shows none, and neither does a call with a word the shell makes at run time or one glued to a redirection («--dry-run>log»). `cwd` null: a step before it
 *  may have gone to another folder in a way that is not read here (a plain `cd` to a full path is) */
function shownCalls(command, tool, cwd) {
  const whole = splitShell(command) || [], [one] = whole, wrapped = whole.length === 1 && one.words.length === 3 && /^(?:\S*\/)?(?:ba|z|da)?sh$/.test(one.words[0]) && /^-l?c$/.test(one.words[1]) && !one.expand[2];
  const calls = [], line = (wrapped ? splitShell(one.words[2]) : whole) || []; let at = cwd;
  if (line.some((g) => g.note)) return calls;
  for (const g of line) {
    const words = [], made = []; let glued = false;
    for (let k = 0; k < g.words.length; k++) { const w = g.words[k]; if (!g.redir[k]) { words.push(w); made.push(g.expand[k]); } else if (!/^(?:\d+|&)?[<>]/.test(w)) glued = true; else if (/[<>]$/.test(w)) k++; }   // where its output goes is no word of the call
    if (words[0] === 'cd') { at = words.length === 2 && !glued && !made[1] && ['&&', ';', '\n'].includes(g.op) && words[1][0] === '/' ? words[1] : null; continue; }
    const n = words.findIndex((w) => !/^[A-Za-z_]\w*=/.test(w)), first = n < 0 ? '' : words[n];
    if (first !== tool && !first.endsWith(`/${tool}`)) { if (made[n] || HOLDS_ANY.includes(first) || words.some((w) => GOES_AWAY.includes(w))) at = null; }
    else if (!glued && !made.slice(n).some(Boolean)) calls.push({ words: words.slice(n + 1), cwd: at });
  }
  return calls;
}
/** did a person say yes to this very call of `tool`? `is` = are these its words · `cwd` = the folder it came from, null where no word of it depends on that, or a question of its own (a call → is that its folder). Where two commands that run now show it, each needs its yes */
function behindYes(s, { tool, is, cwd = null } = {}) {
  const there = typeof cwd === 'function' ? cwd : (c) => cwd === null || c.cwd === cwd;
  const runs = s && s.mode === 'chat' && s._cmdYes ? [...s._cmdYes.runs.values()] : [], shows = runs.map((r) => ({ yes: r.yes, calls: shownCalls(r.command, tool, r.cwd).filter((c) => is(c.words)) })).filter((r) => r.calls.length);
  return shows.length > 0 && shows.every((r) => r.yes && r.calls.some(there));
}
/** a person said yes to a command that names `tool` ('' = any command) and still runs: for the words of a refusal that this yes does not reach. `otherYes`: to a sub-agent's, in this turn */
const yesBeside = (s, tool) => !!(s && s._cmdYes) && [...s._cmdYes.runs.values()].some((r) => r.yes && r.command.includes(tool));
const otherYes = (s, tool) => !!(s && s._cmdYes && s._cmdYes.other) && s._cmdYes.other.includes(tool);

/** a schedule that only sends its words to the conversation: it runs no command (a create's body, or the job) */
const isReminder = (j) => !!j && j.kind === 'cron' && !j.cmd && !!j.action && j.action.type === 'notify';

// ── THE REFUSAL's WORDS ── read by the agent, so English; the mode is called as its badge calls it, and each says what its person can do (the program's row, `nothing`)
const REFUSED = 'mode_changes_nothing', ANOTHER = 'pick another mode in this chat';
// what waits runs in the mode it was sent in (row B-b79a, src/waits-as-typed.js), so a message sent behind the pick begins a turn in the picked one, and a goal's turns go on in the old one until it does (主开发 r17094). Said of a WIDER pick alone: a narrower one is told to the program as it is picked, so where the answer is `late` nothing runs in the old mode behind this turn (AT_ITS_END)
const TURN_KEEPS = 'a mode picked while a turn runs does not reach that turn', AT_ITS_END = 'send a message once this turn has ended, which begins one in the mode picked', NEXT_TURN = `${AT_ITS_END} (one sent before the pick runs in the mode it was sent in, and a goal goes on in the old one until then)`, LEAVE_TERMINAL = 'end this terminal and resume the conversation in another mode';
/** `did`: what was not done, a whole sentence · `person`: what the person can do beside changing the mode · `goOn`: what still works */
function nothingSays(r, { backend, terminal = false, did = 'Nothing was done.', person = '', goOn = 'go on with what changes nothing' } = {}) {
  const said = (capsOf(backend).modeReach || {}).nothing, [face, way] = (!r.byHand && own(said, r.mode) && said[r.mode]) || [null, ANOTHER];
  const what = face ? `in «${face}», where VibeSpace's own tools change nothing` : `${terminal ? 'with' : 'in'} a read-only sandbox${terminal ? ' picked for it' : ''}, which changes nothing`;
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
const KEPT = 'mode_keeps_folder', LATE = `this turn began in a mode in which nobody is asked, and ${TURN_KEEPS}`;
/** the same where nobody was asked and the mode's promise is its FOLDER (`reach` 'folder'). `did`: what was not done, and why, whole sentences · `way`: how the agent does it within the mode, a whole sentence · `person`: what the person can do
 *  beside changing the mode */
function folderSays(r, { terminal = false, did = 'Nothing was done.', way = '', person = '' } = {}) {
  const mode = 'in a mode in which nothing outside its folder is changed without asking';
  const why = terminal ? `${r.mode || r.byHand ? `This terminal was started ${mode}, and VibeSpace` : 'No mode was picked for this terminal, so VibeSpace takes it for one in which nothing outside its folder is changed without asking, and'} hears neither a mode changed nor a yes given inside a terminal.` : `${r.turn ? 'This turn began' : 'This conversation is'} ${mode}, and nobody was asked about this${r.turn ? `; ${TURN_KEEPS}` : r.late ? `; ${LATE}` : ''}.`;
  const can = [terminal ? LEAVE_TERMINAL : r.turn ? NEXT_TURN : r.late ? AT_ITS_END : ANOTHER, person].filter(Boolean).join('; or ');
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

// ── A JOB IS MADE OUTSIDE THE FENCE ── (主开发 r17078) A JOB RUNS OUTSIDE THE FENCE THE PROGRAM RUNS ITS OWN COMMANDS IN; WHERE THERE IS SUCH A FENCE AND NOBODY WAS ASKED, THE JOB IS NOT MADE, AND THE PROGRAM's OWN ASK IS THE WAY.
// Which program has one is its row's word (`fence`). A program without one runs the very same command itself, so a job is no wider there. A terminal goes as it does: its yes is not heard, so a refusal there would have no way on
const JOB_YES = ' The yes counts where the command they are shown is this very job: vibespace-job run written out in the line itself (in no script, not handed to another command, with no variable, no ~ and no comment), its command in single quotes, its name and its times as they are, and its folder in full with --cwd.';
/** did a person say yes, in the program itself, to this very job while its command runs? `is`, `from` = src/job-shown.js jobShown. Then no door here adds anything, that of a mode that changes nothing included */
const jobSaidYes = (s, { is, from } = {}) => behindYes(s, { tool: JOB_TOOL, is, cwd: from });
/** the create of a job or a schedule that runs a command, by the conversation's own agent, with no such yes → null (made as ever), or { code, error } */
const jobDoor = (adapters) => (s) => {
  const caps = s && s.mode === 'chat' ? capsOf(s.backend).modeReach : null, r = caps && caps.fence === true ? folderDoor(adapters)(s, { command: `${JOB_TOOL} run` }) : null;
  if (!r) return null;
  const asked = !r.never && yesBeside(s, '') ? 'the yes your person gave is not one to this very job.' : !r.never && otherYes(s, JOB_TOOL) ? 'a yes to a sub-agent\'s command does not count here, so run it from this conversation itself.' : 'nobody was asked about this one.';
  const did = `Nothing was made. A job runs outside the sandbox your own commands run in, and ${asked}`, turn = r.turn ? ` This turn began in a mode in which nothing outside its folder is changed without asking; ${TURN_KEEPS}.` : '', person = `your person, who can ${r.turn ? NEXT_TURN : ANOTHER}`;
  if (r.never) return { code: KEPT, error: `${did} In this mode you cannot ask for that.${turn} Tell ${person}.` };
  if (r.late) return { code: KEPT, error: `${did} You cannot ask for that now: ${LATE}. Tell your person, who can ${AT_ITS_END}. In the turn that begins then, run the same command again and ask to leave the sandbox for it: with a yes the job is made.${JOB_YES}` };
  return { code: KEPT, error: `${did} Run the same command again and ask to leave the sandbox for it: your person is asked in this chat, and with a yes the job is made.${JOB_YES}${turn} If nobody is asked, tell ${person}.` };
};

module.exports = { REACHES, SANDBOX_REACH, REFUSED, KEPT, codexSaid, codexHears, codexRuns, modeReach, reachOfSession, noteCommand, shownCalls, behindYes, yesBeside, isReminder, nothingSays, folderSays, modeRefusal, fenceOf, modeDoor, folderDoor, jobSaidYes, jobDoor };
