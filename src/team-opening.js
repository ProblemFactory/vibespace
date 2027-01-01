'use strict';
// DO THE PERSON'S LIMITS LET THIS BE OPENED IN THIS TEAM? (row B-5418; 主开发 r18278 / r18279, lane bl-design). PURE.
//
// The limits are the person's (src/team-record.js): how many members, and for each agent program whether it may be used, which models, how high an effort and whose account. Asked at an
// opening and at each change of a member's model or effort. In which permission mode a member may run is not asked here (src/team-ceiling.js). In which folder: folderFits, below.
//   WHAT IS NOT SAID IS JUDGED TOO. An opening that names no model runs on the one the settings give; where a list stands and nobody can say which that is, the model has to be named.
//   A MODEL NOBODY CAN PLACE is refused in both kinds of list: it may be the very one that is left out, by another name.
//   AN ALLOW LIST WITH NOTHING IN IT OPENS NOBODY, and says so.
//   AN EFFORT THAT IS BOUND AND NOT NAMED runs at the bound: what a program does by itself may lie above it, and changes with its releases.
// Every refusal says what would be let through, so whoever asked can ask again.
// Below it, what is asked of a member that ended: who may bring it back, and why one is not started by itself.
const { agentLimits } = require('./team-record.js');
const { familyOfModel } = require('./model-family.js');
const { linkOf } = require('./internal-link.js');

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
/** a model's name without what does not tell models apart */
const core = (m) => String(m || '').toLowerCase().trim().replace(/^claude-/, '').replace(/\s*\[1m\]$/, '');
const isFamily = (e) => familyOfModel(e) === core(e);
/** Claude's name for «one to plan with, another to do the work» */
const PAIR = Object.freeze({ opusplan: Object.freeze(['opus', 'sonnet']) });

/** WHICH MODEL A NAME MEANS → { names, families, one } | null: nobody can say. `rows`: the agent's own list as the menus read it ([{ id, resolves? }]), null where it was not read.
 *  `one`: the name means one model and not «the newest of a family» */
function placeOf(model, rows = null) {
  const row = (rows || []).find((r) => r && r.id === model) || null, names = [...new Set([model, row && row.resolves].filter(Boolean).map(core))], pair = Object.prototype.hasOwnProperty.call(PAIR, names[0]) ? PAIR[names[0]] : null;
  const families = pair ? [...pair] : [...new Set(names.map(familyOfModel).filter(Boolean))], one = !pair && (families.length ? names.some((n) => /\d/.test(n)) : !!row);
  return families.length || one ? { names, families, one } : null;
}
/** does this entry of a list name that model → true, false, or null: nobody can say */
function names(entry, place) {
  if (!place) return null;
  if (place.names.includes(core(entry))) return true;
  const family = familyOfModel(entry); if (isFamily(entry)) return place.families.length ? place.families.includes(family) : place.one ? false : null;
  if (family && place.families.length && !place.families.includes(family)) return false;
  return place.one ? false : null;
}
/** the levels an effort may have under each bound; a word that stands in none of them is above */
const STEPS = Object.freeze(['minimal', 'low', 'medium', 'high', 'xhigh', 'max']), UNDER = Object.freeze(Object.fromEntries(['low', 'medium', 'high', 'xhigh', 'max'].map((top) => [top, Object.freeze(STEPS.slice(0, STEPS.indexOf(top) + 1))])));

const listed = (l) => l.map((x) => `"${x}"`).join(', ');
/** one agent's models, in words */
const modelsSaid = (row) => (row.by === 'only' ? (row.only.length ? `only ${listed(row.only)}` : 'none: the person has not chosen one yet') : row.not.length ? `all but ${listed(row.not)}` : 'all');
const accountsSaid = (row) => ({ default: 'the one the settings give, where that is a subscription', subscription: 'subscriptions alone', billed: 'any, those that bill by use too' })[row.accounts];

/** may a member of this agent run on that model → { ok: true } | a refusal. `model` '' or null: none was named and nobody knows which one it would be */
function modelFits(row, agent, model, rows = null) {
  const list = row[row.by]; if (row.by === 'not' && !list.length) return { ok: true };
  if (row.by === 'only' && !list.length) return no('no_model_allowed', `the person allows only chosen models for ${agent} in this team and has chosen none yet, so no member of ${agent} can be opened. The person chooses on the team's page`);
  const may = `Allowed for ${agent}: ${modelsSaid(row)}`; if (!model) return no('model_not_said', `the person limits the models of ${agent} in this team, and which one it would run on by itself is not known here: name one. ${may}`);
  const place = placeOf(model, rows), said = list.map((e) => names(e, place));
  // a name for two models goes only where both may: each family by its own word, or the name itself
  const both = place && place.families.length > 1, may2 = both && (list.some((e) => core(e) === place.names[0]) || place.families.every((f) => list.some((e) => isFamily(e) && familyOfModel(e) === f)));
  if (row.by === 'only') return (both ? may2 : said.includes(true)) ? { ok: true } : no(place ? 'model_left_out' : 'model_not_placed', `"${model}" is not among the models the person allows in this team. ${may}`);
  if (said.includes(true)) return no('model_left_out', `the person leaves "${model}" out in this team. ${may}`);
  return said.every((s) => s === false) ? { ok: true } : no('model_not_placed', `which model "${model}" is cannot be told here, and the person leaves some out in this team: name another. ${may}`);
}
/** at which effort → { ok: true, effort: a level to name, or null: say nothing } | a refusal. `takes`: the levels this agent takes with that model ([] = none), null where they were not read; `fixed`: the
 *  level the model's own name carries */
function effortFits(row, agent, effort, { takes = null, fixed = null } = {}) {
  const top = row.effort, may = top ? UNDER[top] : null; if (!top) return { ok: true, effort: effort || null };
  if (fixed) return may.includes(fixed) ? { ok: true, effort: null } : no('effort_too_high', `that model runs at "${fixed}" by its name, and the person allows at most "${top}" for ${agent} in this team`);
  if (effort) return may.includes(effort) ? { ok: true, effort } : no('effort_too_high', `the person allows at most "${top}" for ${agent} in this team`);
  if (Array.isArray(takes) && !takes.length) return { ok: true, effort: null };
  const most = Array.isArray(takes) ? [...may].reverse().find((l) => takes.includes(l)) || null : top;
  return most ? { ok: true, effort: most, picked: true } : no('effort_too_high', `no effort that ${agent} takes lies at or under "${top}", the most the person allows in this team`);
}
// ── what the LAYER of a team lets one have (src/team-values.js), beside the person's limits: whoever leads says it, or the person at a label ──
/** WHICH MODEL, BY THE LIST OF ITS LAYER → { ok: true, model } | { ok: false }. `model` null: none was named, and it is the first of the list that this program has. An empty list bounds nothing here: the caller asks only where a word was said */
function layerModel(list, model, rows = null) {
  if (!list.length) return { ok: true, model }; const has = (x) => { const r = rows ? rows.some((y) => y && y.id === x) : null; return r === null ? !!placeOf(x, null) : r || (!!familyOfModel(x) && rows.some((y) => y && familyOfModel(y.id) === familyOfModel(x))); };
  if (!model) { const first = list.find(has); return first ? { ok: true, model: first, picked: true } : { ok: false }; }
  const place = placeOf(model, rows); return list.some((e) => core(e) === core(model) || names(e, place) === true) ? { ok: true, model } : { ok: false };
}
/** AT WHICH EFFORT, UNDER THE HIGHEST OF ITS LAYER (`top`, null: no word there) → { effort: a level | '' as the program begins | null: nothing to say }. `want` '': none was picked: it begins at «high», or lower where the layer says so */
function layerEffort(top, want, { takes = null, fixed = null } = {}) {
  if (fixed || (Array.isArray(takes) && !takes.length)) return { effort: null }; if (!top) return { effort: want || '' };
  const may = UNDER[top], most = want && may.includes(want) ? want : want ? top : may.includes('high') ? 'high' : top, under = UNDER[most] || [most]; return { effort: Array.isArray(takes) && !takes.includes(most) ? [...under].reverse().find((l) => takes.includes(l)) || null : most };
}
/** DOES WHAT WAS NAMED STAY WITHIN THE LAYER, AND WHAT DOES ONE GET THAT WAS NAMED NOTHING → { ok: true, model, effort } | a refusal. `layer`: { models?, effort? }, each { v, at }, as src/server/team-values.js answers it */
function layerFits({ agent, model = null, effort = null, layer = {}, rows = null, takesOf = () => null, fixedOf = () => null, runsOn = null } = {}) {
  let on = model || null; if (layer.models) {
    const m = layerModel(layer.models.v, model || null, rows); if (!m.ok) return no('beyond', layer.models.v.length ? `${layer.models.at} has the models ${listed(layer.models.v)}${model ? `, and "${model}" is none of them` : `, and ${agent} has none of them: name another program`}` : `the models of ${layer.models.at} cannot be read, so nobody is opened there: set them anew`, { bound: layer.models.v }); on = m.model;
  }
  const runs = on || runsOn, fixed = fixedOf(runs), top = layer.effort ? layer.effort.v : null, high = (l) => top && !UNDER[top].includes(l), said = top && `${layer.effort.at} has the effort at ${top}`;
  if (fixed && high(fixed)) return no('beyond', `${said}, and that model runs at "${fixed}" by its name`, { bound: top }); if (effort && high(effort)) return no('beyond', `${said}, and nobody gives more than that`, { bound: top });
  return { ok: true, model: on, effort: top ? layerEffort(top, effort || '', { takes: takesOf(runs), fixed }).effort || null : effort || null };
}
/** on whose account. ONE THAT BILLS BY USE IS NEVER USED UNLESS THE PERSON SAID SO (`billed`): under «the one your settings give» as well, and one whose kind nobody can say counts as one. `named`: the opening named one; `type`: 'subscription' | 'billed' | 'beside', what stands in the person's own settings of the program pays for every start, whatever account it is given | null, not known | 'unread', nobody could look just now | 'none', the settings give none and no sign-in of the program's own is seen: of the named one, else of the one the settings give; `pool`: that is a pool, and one of its accounts is enough · `pays`: the right that the person gave the whole team to spend by use, as it stands (src/team-pay.js opens) | null. Whoever leads says by it who uses such an account, here and nowhere else */
function accountFits(row, agent, { named = false, type = null, pool = false, pays = null } = {}) {
  if (pays && !pays.old && ['billed', 'beside'].includes(type)) {
    if (pays.is === 'open') return type === 'billed' || pays.most === 'none' ? { ok: true } : no('account_not_allowed', `a key or a cloud in the person's own settings of ${agent}, or where VibeSpace runs, pays for every start of it, and what is spent there cannot be counted: the amount that the person gave this team does not reach it. Name one of the accounts`);
    return no('account_not_allowed', { used: 'what this team may spend on accounts billed by use is used up: the person gives more on the team\'s page', none: 'the person lets you spend nothing on accounts billed by use, so you put nobody else on one: name a subscription', over: 'the time for which this team may use accounts billed by use is over: the person gives more on the team\'s page', unknown: 'what this team has spent on accounts billed by use is still being counted: ask again in a moment' }[pays.is]);
  }
  if (row.accounts === 'billed') return { ok: true };
  const open = 'The person allows it on the team\'s page, or sets another account in the settings';
  if (row.accounts === 'default' && named) return no('account_not_allowed', `in this team ${agent} runs on the account the settings give: name none`);
  if (type === 'unread') return no('account_unread', `how ${agent} is signed in could not be read now, so nobody can say who pays: nothing was opened, ask again in a moment`);   // (a disk that stalled is no reason to ask the person for more)
  if (type === 'beside') return no('account_not_allowed', `a key or a cloud in the person's own settings of ${agent}, or where VibeSpace runs, pays for every start of it by use, whatever account is given, and the person has not allowed that in this team. The person allows it on the team's page, or takes it out there`);
  // (nothing bills here: whoever added an account and set no default is not sent to allow paid use)
  if (type === 'none') return no('account_not_allowed', `the settings give no account for ${agent}, and how its program is signed in by itself cannot be seen here, so nobody can say who would pay. The person sets one of the accounts as the default in Manage agents`);
  if (row.accounts === 'default') return type === 'subscription' ? { ok: true } : no('account_not_allowed', `${type ? `${pool ? 'an account of the pool' : 'the account'} the settings give for ${agent} bills by use` : `whether the account the settings give for ${agent} bills by use is not known here`}, and the person has not allowed one that does in this team. ${open}`);
  return type === 'subscription' ? { ok: true } : no('account_not_allowed', `the person allows only subscriptions for ${agent} in this team, and ${pool ? 'an account of ' : ''}${named ? (pool ? 'that pool' : 'that account') : pool ? 'the pool the settings give' : 'the account the settings give'} ${type ? 'bills by use' : 'is not known to be one'}`);
}

/**
 * THE VERDICT over one opening. `limits` as src/team-record.js read them; `members`: how many there are (an archived one does not count, a stopped one does), null for a change of one that is there.
 *   `rows`, `takes`, `fixed`   what is known of the agent's models and of that model's efforts (placeOf, effortFits)
 *   `account`                  { named, type }, null for a change
 * → { ok: true, effort, effortPicked } | a refusal
 */
function opening({ limits, agent, model = null, effort = null, account = null, members = null, rows = null, takes = null, fixed = null } = {}) {
  const row = agentLimits(limits, agent);
  if (members !== null && members >= limits.most) return no('team_full', limits.most ? `the person allows at most ${limits.most} member${limits.most === 1 ? '' : 's'} in this team, and ${members} ${members === 1 ? 'is' : 'are'} there: archive one first. One that is stopped still counts` : 'the limits of this team cannot be read, so nobody more is opened: the person sets them anew on the team\'s page', { most: limits.most, members });
  if (!row.on) return no('agent_off', `the person does not allow ${agent} in this team`);
  const m = modelFits(row, agent, model, rows); if (!m.ok) return m;
  const e = effortFits(row, agent, effort, { takes, fixed }); if (!e.ok) return e;
  const a = account ? accountFits(row, agent, account) : { ok: true }; if (!a.ok) return a;
  return { ok: true, effort: e.effort, effortPicked: !!e.picked };
}
/** MAY A MEMBER WORK IN THIS FOLDER? In the lead's own or below it, or in one that the person allowed for this team. Whoever may do everything without asking is asked nothing about folders (`free`). All of them
 *  as they really lie: a link in the lead's folder that leads out of it is out of it */
const within = (p, dir) => !!dir && (p === dir || p.startsWith(dir.endsWith('/') ? dir : `${dir}/`));
const folderFits = ({ cwd, home = null, allowed = [], free = false }) => !!cwd && (free || within(cwd, home) || allowed.some((dir) => within(cwd, dir)));
/** the limits as an agent is told them, one line an agent program. `agents`: the ones this VibeSpace can start */
const limitsSaid = (limits, agents) => [`at most ${limits.most} members`, ...(limits.alone === 'ask' ? ['every member asks the person before each step'] : []), ...agents.map((a) => { const r = agentLimits(limits, a); return !r.on ? `${a}: not allowed` : `${a}: models ${modelsSaid(r)}${r.effort ? `; effort at most ${r.effort}` : ''}; account: ${accountsSaid(r)}`; })];

/** WHICH OF THE TEAM'S SETTINGS SAID NO, by a refusal's code: `most`, or the part of the program that was asked for. (A model that nobody can place, one that has to be named: the person can change that there as well) */
const SETTING_OF = Object.freeze({ team_full: 'most', ...Object.fromEntries(['agent_off', 'no_model_allowed', 'model_not_said', 'model_left_out', 'model_not_placed', 'effort_too_high', 'account_not_allowed'].map((c) => [c, null])) });
/** …and the refusal with the address of it, which is a press for the person (src/internal-link.js): «the person has to change something somewhere» left them to look for it */
function withDoor(r, team, agent) { if (!r || r.ok || !team || !Object.prototype.hasOwnProperty.call(SETTING_OF, r.code)) return r; const door = linkOf('team', `${team}:settings.${SETTING_OF[r.code] || agent}`); return { ...r, door, why: `${r.why}. If the work needs it, tell the person what for and give them this address, which opens that very setting: ${door}` }; }

// ── A MEMBER THAT ENDED, AND THE STARTS NOBODY PRESSED ──
/** WHAT A PERSON ENDED ONLY THE PERSON BRINGS BACK (row B-5418) → null: whoever may in the team may bring it back | a refusal. `how`: src/server/delivery-wake.js endedHow. How it ended is not known: it may have
 *  been the person. A terminal that ended by itself without a fault was left by its own exit, which a person may have typed */
function broughtBack(how, { mode = null, code = null } = {}) {
  if (how && how.kind === 'person') return no('ended_by_person', 'the person ended that member: only the person brings it back. Open another one if the work needs it');
  const unknown = !how || how.kind === 'unknown' || how.kind === 'on_purpose' || (how.kind === 'by_itself' && mode === 'terminal' && code === 0);
  return unknown ? no('ended_by_person', 'how that member ended is not known, so it may have been the person: only the person brings it back. Open another one if the work needs it') : null;
}
/** why a member is not started by a wake or by a person's reply (src/server/team-acts.js atStart; `elsewhere` below) */
const START_CODES = Object.freeze(['mode_not_known', 'no_mode_fits', 'agent_off', 'team_here_only', 'not_ready', 'settings_not_allowed', 'settings_unread', 'lead_in_terminal']);
/** A TEAM RUNS ON VIBESPACE'S OWN MACHINE: its modes are held against what that machine starts. A resume that names no machine may find its conversation on a paired one (src/ws-create.js), and whoever starts it
 *  says by `_lineHere` that it was judged for this one (src/server/inbox-reopen.js) → null | what the create's error frame carries */
const elsewhere = (creator, machine) => (creator && creator._lineHere === true ? { code: 'team_here_only', message: `it was last seen on ${machine}, and a team runs on VibeSpace's own machine alone: nothing was started there` } : null);

/** …and what a wake says besides: whoever wrote may not carry on the mode that the person picked by hand. A person's reply never meets it */
const WAKE_CODES = Object.freeze([...START_CODES, 'set_by_person']);
module.exports = { UNDER, placeOf, names, modelFits, effortFits, accountFits, opening, layerModel, layerEffort, layerFits, folderFits, limitsSaid, broughtBack, SETTING_OF, withDoor, START_CODES, WAKE_CODES, elsewhere };
