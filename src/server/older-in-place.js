'use strict';
/**
 * WHAT IS KEPT FOR AN OLDER CONVERSATION THAT A TERMINAL BROUGHT BACK, asked by its id (row B-0848, step two) — ORCH over the PURE rule src/older-in-place.js: read its head first. The one that asks, and that carries out what comes of it:
 * src/server/window-standing.js. Nothing is written here and nothing is started.
 *
 *   itsOf(x, { cwd })   what is kept for conversation `x`, that works in `cwd` → { mode, tools, name, given, autoResume, note, opened, ran }, or null: some of it cannot be read now, and then nobody says what it might do
 *     mode        the permission mode a start of it would be in: as saved with it (a plan that stands there counts; a pick made by hand and one that was not alike, so the instance's arguments never make it wider here) · of a member of a team
 *                 the one its team holds it to, as at every Resume (src/server/conversation-ops.js teamResumes) · nothing saved: what a Resume of it takes, the mode the instance's arguments lay, else the one its settings name, else the program's
 *                 own by its settings files in that folder · '' = nobody can say
 *     tools       its pick, or null · name, given = its name, and whether a person gave it · autoResume = a person's word on going on by itself, or undefined · note = what is saved with it, as a start notes it (`_savedAtStart`) · opened = what it was opened with, by the
 *                 kept record of its last window: read here, for the list takes that record away as soon as a live window shows the conversation (src/server/boot-restore.js stoppedSessions)
 *     ran         the account that its last window ran on, by the same record, where none is saved with it: to be saved as VibeSpace's own word before that record goes (src/server/conversation-ops.js keepsRan), '' = nothing to save. Not one that the person took away
 *                 since that run began: «as the instance does» is their word (row B-ea64)
 *   modeBefore(s, cwd)  the mode that the run of window `s` goes back to from a plan
 *   args()              the instance's own arguments, split, or null: the settings cannot be read now
 */
const { savedMode, modeBeneath } = require('../saved-mode.js');
const { savedAtStart, leftPicksOf } = require('../resume-continuity.js');
const { ownIn } = require('../session-name.js');   // PURE: what a record says that its conversation is called by itself (row B-333c)
const { splitExtraArgs } = require('../mode-args.js');
const word = (v) => (typeof v === 'string' ? v.trim() : '');

function create({ ops, setting = () => '', laid = () => ({ mode: null, settings: false }), ownMode = async () => null, kept = async () => null, asks = 'default', backend = 'claude' } = {}) {
  const args = () => { try { return splitExtraArgs(setting('defaultExtraArgs')); } catch { return null; } };
  /** nothing is saved with it: what a Resume of it takes today (`runs`: asked of the terminal's own start, of which nobody can say it where no file picks one: fork-start.js ownModeOf) */
  async function byDefault(cwd, runs = false) {
    const own = args(); if (!own) return ''; const by = laid(own); if (by.mode) return by.mode;
    let named = ''; try { named = word(setting('defaultPermissionMode')); } catch { return ''; }
    return named || (by.settings ? '' : word(await ownMode(cwd, runs)));
  }
  async function itsOf(x, { cwd = '' } = {}) {
    const key = `${backend}:${x}`, saved = ops.savedWhole(backend, x); if (!saved) return null;
    let k = null; try { k = await kept(key); } catch { return null; }
    const m = (k && k.meta) || {}, facts = k ? require('./resume-line.js').keptFacts({ meta: m }) : null; let mode = savedMode(saved), tools = saved.tools || null;
    // (a member of a team does no more unasked than its lead may, whoever brings it back; where nobody can say what that is, it asks before each step)
    let team = null; try { team = await ops.teamHolds(key, { pressed: true, hostId: null, ranIn: facts ? facts.permission : null, saved: mode || null, ofTeam: !!facts && facts.ofTeam }); } catch { team = { ok: false }; }
    if (team && !team.ok) mode = asks; else if (team && !team.byHand) { mode = word(team.mode); if (team.pick !== undefined) tools = team.pick || null; }
    else if (!mode) mode = await byDefault(cwd);   // (the terminal may do no more than a start of it is known to: where no file picks a mode, that is the one that asks)
    const noted = m.savedAtStart && m.savedAtStart.id === x ? word(m.savedAtStart.account) : '', left = word(saved.account) || noted || m.host ? null : leftPicksOf({ backend, claudeSessionId: x, backendSessionId: x, _accountId: m.accountId, _billingHow: m.billingHow, _valuesNotKnown: m.valuesNotKnown }), ran = word(left && left.config.account);
    const given = ops.givenName(key), o = ownIn(m), last = o.explicit ? o.name : '', picks = { permission: modeBeneath(saved), effort: word(saved.effort), account: word(saved.account) || ran }, start = { backend, resume: true, resumeId: x, savedPicks: picks };
    return { mode, tools, name: given || last, given: !!(given || last), autoResume: typeof saved.autoResume === 'boolean' ? saved.autoResume : undefined, note: savedAtStart({ ...start, _savedAsked: ops.savedAsked(start, { hub: true }) }), opened: m.openedMode && typeof m.openedMode === 'object' ? m.openedMode : null, ran };
  }
  /** the mode that a run goes back to from a plan → its word, '' = nobody can say: the one it was started in, or was in as the plan began, else, where its start named none, what such a start takes today */
  async function modeBefore(s, cwd) { const now = word(s._permissionMode), was = now === 'plan' ? word((s._beforePlan || {}).mode) : now; return was || (now === 'plan' ? '' : byDefault(cwd, true)); }
  return { itsOf, args, modeBefore };
}

/** THE HUB'S OWN ONE (server.js, by src/server/window-standing.js wire) */
function wire({ ops, harnessSetting, accounts, adapter }) {
  const backend = 'claude', harness = () => require('../harnesses').harnessOf(backend);
  return create({ ops, backend, setting: (key) => String(harnessSetting(backend, key) ?? ''), laid: (words) => { const a = adapter(); return a && typeof a.modeOfArgs === 'function' ? a.modeOfArgs(words) : { mode: null, settings: true }; },
    ownMode: (cwd, terminal) => require('./fork-start.js').ownModeOf({ harness: harness(), backend, hostId: null, cwd, settings: false, accounts: accounts(), terminal }), kept: (key) => require('./boot-restore.js').keptRecordOf(key), asks: (harness().spawn || {}).strictestPermission || 'default' });
}

module.exports = { create, wire };
