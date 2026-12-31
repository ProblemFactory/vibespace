'use strict';
// AT MOST WHAT ITS LEAD MAY DO WITHOUT ASKING: the permission modes in which a member of a team may run (row B-5418; 主开发 r18278, the owner's «最多和组长一样», lane bl-design). PURE.
//
// The modes of four programs have to be held against each other, and their names say nothing across programs. So a mode is told here by WHAT IT LETS RUN WITH NOBODY ASKED (`free`), and one is
// within another when all of that is in the other's:
//   edit                    changes files in its folder
//   run                     runs any command inside a sandbox that keeps its writes in the folder
//   judged by <program>     runs what that program's own check lets through. Two checks are two things: one is never within the other
//   all                     everything
// To read in its folder is what every mode has. That a mode ASKS for more is no more leave: a person's yes is a person's. `asks` picks between two that let the same run.
// THE NETWORK IS NOT TOLD APART. Codex's sandbox is opened to it for VibeSpace's own tools (codexNetworkOf), so a command there may send what it read; so may every Claude chat, through the
// browser tool that never asks (src/agent-tool-rules.js «THE ACCEPTED TRADE-OFF»).
// EACH ROW NAMES ITS SOURCE, the vendor's own words, read 27 December 2026. A mode without one is not known, and what is not known fits under nothing. `half`: the source names what it lets
// run and not all of it: enough for a lead (less than it may), not for a member, but in the lead's own program and mode.
// The order of ONE program's modes is its capability row's (src/backend-caps.js modeOrder), and this table keeps to it but in one place (scripts/test-team-ceiling.mjs names it): Claude's Plan.
const { modeReach, codexRuns } = require('./mode-reach.js');
const { codexHandedOver, codexPermissionOf } = require('./codex-permission-table.js');
const { modeNotRead } = require('./resume-continuity.js');
const { PLAN } = require('./saved-mode.js');

const EDIT = 'edit', RUN = 'run', ALL = 'all', judged = (program) => `judged by ${program}`;
const row = (free, asks, from, more = {}) => Object.freeze({ free: Object.freeze(free), asks, from, ...more });
const CLAUDE = 'code.claude.com/docs/en/permission-modes', AGY = 'antigravity.google/docs/cli/modes', OPENCODE = 'opencode.ai/docs/permissions', CODEX = 'learn.chatgpt.com/docs/agent-approvals-security';
/** the modes an opening may name, in the order they are taken where two let the same run: [the word, the mode handed over, what is picked over it] */
const starts = (...l) => Object.freeze(l.map((m) => Object.freeze(Array.isArray(m) ? m : [m, m])));
const ASKS_FIRST = 'asks-first';
const MODES = Object.freeze({
  claude: Object.freeze({
    rows: Object.freeze({
      default: row([], true, `${CLAUDE}: «File reads inside your working directories»; it «stops and asks you before most actions that edit files, run shell commands, or reach the network»`),
      manual: row([], true, `${CLAUDE}: «manual as an alias for default»`, { alias: 'default' }),
      dontAsk: row([], false, `${CLAUDE}: «File reads inside your working directories and pre-approved tools; anything that would prompt is denied»`),
      plan: row([judged('Claude')], true, `${CLAUDE}: «Reads, plus commands that the auto mode classifier reviews and approves»; «a shell command that runs during planning can change your files»`),
      acceptEdits: row([EDIT], true, `${CLAUDE}: «Reads, file edits, and common filesystem commands»`),
      auto: row([EDIT, judged('Claude')], true, `${CLAUDE}: «Everything, with background safety checks»; «file edits in your working directory are auto-approved»`),
      bypassPermissions: row([ALL], false, `${CLAUDE}: «Everything, with a few exceptions»`),
    }),
    starts: starts('default', 'dontAsk', 'plan', 'acceptEdits', 'auto', 'bypassPermissions'),
  }),
  // By the two halves it runs under, whatever mode it is called by: each half told by a mode that has it in the one table of them (src/codex-permission-table.js), no word of which is written here again
  codex: Object.freeze({
    sandbox: Object.freeze({
      'read-only': row([], true, `${CODEX}: it «can read files and run commands within the read-only sandbox»`),
      default: row([EDIT, RUN], true, `${CODEX}: it «can read files, make edits, and run commands in the working directory automatically»`),
      yolo: row([ALL], false, `${CODEX}: «No sandbox»`),
    }),
    // the approvals the vendor's page speaks of. The one that asks before everything is «no longer supported» there, so no mode has it and it is not known; of safe-yolo's the page says nothing: the sandbox holds under it, so that much is known
    approval: Object.freeze({ default: {}, 'read-only': { asks: false }, 'safe-yolo': { half: true } }),
    starts: starts([ASKS_FIRST, 'read-only', Object.freeze({ approval: codexPermissionOf('default').approval })], 'read-only', 'default', 'safe-yolo', 'yolo'),
  }),
  antigravity: Object.freeze({
    rows: Object.freeze({
      plan: row([], true, `${AGY}: «read-only search», an outline «for your approval before writing any code»; /permissions: «Commands outside auto mode default to Ask»`),
      default: row([], true, `${AGY}: «Pauses for interactive diff review before modifying or creating files, and asks before running terminal commands»`, { said: true }),
      'request-review': row([], true, `${AGY}: the default mode by its other name`, { said: true }),
      'accept-edits': row([EDIT], true, `${AGY}: «Automatically approves file creations and edits inside your workspace, but still asks before running terminal commands»`),
      auto: row([EDIT, judged('Antigravity')], true, `${AGY}: commands «run in the sandbox by default»; those outside it «are evaluated first», and safe ones run without approval`),
      bypassPermissions: row([ALL], false, `${AGY.replace('modes', 'permissions')}: always-proceed, «Allowed (unrestricted)»`),
      'always-proceed': row([ALL], false, `${AGY.replace('modes', 'permissions')}: «Allowed (unrestricted)»`, { said: true }),
    }),
    starts: starts('plan', 'accept-edits', 'auto', 'bypassPermissions'),
  }),
  opencode: Object.freeze({
    rows: Object.freeze({
      plan: row([ALL], false, `${OPENCODE}: the base policy «allows every action by default»; Plan is kept from «editing normal project files», its commands «remain permission-controlled»`),
      build: row([ALL], false, `${OPENCODE}: the base policy «allows every action by default»`),
    }),
    starts: starts('build', 'plan'),
  }),
  shell: null,   // no agent, so no permission mode: nobody opens one as a member
});

const own = (o, k) => typeof k === 'string' && !!o && Object.prototype.hasOwnProperty.call(o, k), tableOf = (agent) => (own(MODES, agent) ? MODES[agent] : null);
/** the row whose mode has this word as its sandbox, or as its approval; null: no mode has it */
const halfOf = (rows, half, word) => { const m = Object.keys(rows).find((k) => codexPermissionOf(k)[half] === word); return m ? rows[m] : null; };
const step = (agent, mode, r, more = {}) => (r && r.from ? { agent, mode, free: r.free, asks: r.asks, ...(r.half ? { half: true } : {}), ...more } : null);

/** WHAT A CONVERSATION OF THIS PROGRAM MAY DO UNASKED IN THIS MODE → { agent, mode, free, asks, half? } | null: not known. `said`, `pick`: as src/mode-reach.js reads them. `fence` false: Codex's sandbox
 *  does not work on this machine, and it runs as the mode that is handed over there (codexHandedOver), whatever was picked: so «read only», which cannot be kept there, is no such step. There its commands
 *  fail unasked, so whoever is a bound for others (`bound`: a lead) is taken to let nothing run, and a member to let run what that mode names */
function stepOf({ agent, mode = '', said = null, pick = null, fence = true, bound = false } = {}) {
  const t = tableOf(agent); if (!t) return null;
  if (t.rows) { const m = modeReach({ backend: agent, mode, said }).mode, r = own(t.rows, m) ? t.rows[m] : null; return step(agent, r && r.alias ? r.alias : m, r); }
  const runs = fence ? codexRuns({ mode, said, pick }) : codexPermissionOf(codexHandedOver(mode, { fence }).as), at = halfOf(t.sandbox, 'sandbox', runs.sandbox), by = halfOf(t.approval, 'approval', runs.approval);
  return step(agent, mode || 'default', at && by ? { ...at, ...by, ...(bound && !fence && !at.free.includes(ALL) ? { free: [] } : {}) } : null, { runs: `${runs.sandbox} ${runs.approval}` });
}
/** IS IT IN A PLAN NOW: one that a press put it in, or one that its agent went into by itself inside a turn, which is no change of the run's mode (`_modeSaid`, src/server/stdout/claude-stream-json.js saysPlan). The one question for whoever
 *  asks it: either is a piece of work, and behind it the mode is what it was. (The program of a third kind names there the mode that its own settings started it in, where none was picked: that plan is one like a press's) */
const inPlan = (s) => !!s && (s._permissionMode === PLAN || (s._modeSaid || {}).mode === PLAN);
/** …of a live conversation's record, as a bound for others → the steps that all hold for it: where the turn that runs began under another mode than the one picked since, both do; null: not known. Of a terminal it is never known: a key there
 *  changes the mode, and the hub does not hear it */
function stepsOfSession(s, { fence = true } = {}) {
  if (!s || s.mode === 'terminal' || (modeNotRead(s) && !(s._modeSaid && (s._modeSaid.sandbox || s._modeSaid.mode)))) return null;
  const now = typeof s._permissionMode === 'string' ? s._permissionMode : '', said = s._modeSaid || null, of = (mode, word) => stepOf({ agent: s.backend, mode, said: word, pick: s._toolPick || null, fence, bound: true });
  const out = [of(now, said), ...(said && said.turn ? [of(said.turn.mode || now, said.turn)] : [])];
  return out.every(Boolean) ? out : null;
}

const same = (a, b) => a.agent === b.agent && a.mode === b.mode && a.runs === b.runs;
/** is all that `a` lets run unasked in what `b` does */
const within = (a, b) => !!a && !!b && (b.free.includes(ALL) || same(a, b) || (!a.half && a.free.every((x) => b.free.includes(x))));
const fits = (a, bounds) => bounds.every((b) => within(a, b));
/** the ceiling of a team whose person said that its members ask before each step (`alone: 'ask'`, src/team-record.js) */
const ASK = Object.freeze({ agent: null, mode: null, free: Object.freeze([]), asks: true });

/** …what holds a member: these, and the person's limit of the team, first (`alone`, src/team-record.js) · may one that ran in this step go on in it */
const heldBy = (bounds, alone) => (alone === 'lead' ? bounds : [ASK, ...bounds]);
const stays = (step, bounds, alone = 'lead') => !!step && Array.isArray(bounds) && !!bounds.length && bounds.every(Boolean) && fits(step, heldBy(bounds, alone));

const startsOf = (agent) => (tableOf(agent) || { starts: [] }).starts;
/** …the modes that are handed over to the program at one, in its own words: what an opening of a team has to take (src/server/conversation-ops.js tablesFor) */
const handedOver = (agent) => [...new Set(startsOf(agent).map(([, mode]) => mode))];
/** an opening's word as it is started → { word, mode, pick, step } | null: no such word */
const startOf = (agent, word, fence = true) => { const t = tableOf(agent), r = t && own(t.rows, word) ? t.rows[word] : null, s = startsOf(agent).find(([w]) => w === (r && r.alias ? r.alias : word)); return s ? { word: s[0], mode: s[1], pick: s[2] || null, step: stepOf({ agent, mode: s[1], pick: s[2] || null, fence }) } : null; };
/** THE WIDEST MODE OF THIS PROGRAM WITHIN ALL OF THESE → { word, mode, pick, step } | null: none. Where two let the same run: the one that asks as the first of the bounds does */
function widest({ agent, bounds, fence = true }) {
  const all = startsOf(agent).map(([w]) => startOf(agent, w, fence)).filter((s) => s.step && fits(s.step, bounds));
  const top = all.filter((s) => !all.some((o) => within(s.step, o.step) && !within(o.step, s.step)));
  return top.find((s) => bounds[0] && same(s.step, bounds[0])) || top.find((s) => bounds[0] && s.step.asks === bounds[0].asks) || top[0] || null;
}

/**
 * MAY A MEMBER RUN IN THIS MODE, AND IN WHICH WHERE NONE IS NAMED? Asked at an opening and at a change against the lead AND whoever acts, at a bring-back and a wake against the lead.
 *   `bounds`   the steps that hold it (stepsOfSession of each, joined), or null where one of them is not known: then nothing starts
 *   `want`     the mode named, or null       `alone`: the person's limit of the team, src/team-record.js
 * → { ok: true, word, mode, pick, picked } (`picked`: nobody named it, the table did) | { ok: false, code, why, would }: `would` = the widest that fits, by the word an opening names, or null
 */
function ceiling({ agent, want = null, bounds, alone = 'lead', fence = true } = {}) {
  const no = (code, why, would = null) => ({ ok: false, code, why, would });
  if (!Array.isArray(bounds) || !bounds.length || bounds.some((b) => !b)) return no('mode_not_known', 'in which permission mode the lead of this team runs is not known now, so nothing is started that might do more than it may. Its next start, or the person picking a mode for it, says it');
  const all = heldBy(bounds, alone), most = widest({ agent, bounds: all, fence }), would = most ? most.word : null, than = alone === 'lead' ? 'the lead of this team, or whoever opens it, may' : 'the person allows in this team, where a member asks before each step';
  const other = would ? `The widest that fits: "${would}"` : `No mode of ${agent} fits: open a member of another program, or ask the person`;
  if (want === null || want === '') return most ? { ok: true, word: most.word, mode: most.mode, pick: most.pick, picked: true } : no('no_mode_fits', `each mode of ${agent} lets a member do more without asking than ${than}. Open a member of another program, or ask the person`);
  const s = startOf(agent, want, fence); if (!s) return no('mode_unknown', `"${String(want).slice(0, 40)}" is no permission mode that ${agent} can be started in here. ${other}`, would);
  return s.step && fits(s.step, all) ? { ok: true, word: s.word, mode: s.mode, pick: s.pick, picked: false } : no('mode_too_wide', `"${s.word}" lets a member do more without asking than ${than}. ${other}`, would);
}

/** WHY A MEMBER ASKS WHERE ITS LEAD DOES NOT: the lead's program checks its steps by itself, and no other program has that check (so Codex under a lead in Claude's Auto reads, and asks for the rest: 主开发 r18288, 1) */
const asksBeside = (own, bounds) => own.every((s) => s.asks && !s.free.length) && bounds.some((b) => b.agent !== own[0].agent && b.free.some((x) => x.startsWith(judged(''))));

module.exports = { MODES, ASKS_FIRST, ASK, handedOver, startOf, stepOf, inPlan, stepsOfSession, within, fits, stays, widest, ceiling, asksBeside };
