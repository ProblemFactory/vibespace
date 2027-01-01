'use strict';
// WHO ASKS THE PERSON, AND HOW FAR A YES GOES (主开发 r19889, row B-5418). PURE, CommonJS: the page's cards, the talk with a team and the hub's items for the person say it in one way.
//
// WHAT HAPPENED. A helper that another conversation had opened asked twice for a permission. The card named the tool and nobody, so the person took it for a piece of their own work, allowed it, and then put it into the mode that never asks.
//   WHO: its name first. Below it, as far as it is known: its team, whether it leads that team, who opened it, and what it is here for: the words it was given in its team, else the one task it has claimed, else what the person last said to it. What nobody knows is left out, never guessed.
//   HOW FAR: a button says what the program does with it. «Once» is one step with Claude and with Codex's commands. What Codex asks of its sandbox is given for the rest of the turn, a change of its that names a folder asks for that folder from then on, and Antigravity, which has no single yes, starts again with every tool allowed for one turn (src/lib/notice-words.js skippedToolWords).
const i18nKey = (s) => s;
const { revealHidden } = require('./hidden-chars.js');
const MAX = 90;
const one = (v, max = MAX) => { const s = revealHidden(String(v || '').replace(/\s+/g, ' ').trim()); return s.length > max ? `${s.slice(0, max - 1)}…` : s; };
const HEAD = Object.freeze({ permission: i18nKey('“{name}” asks for your permission'), question: i18nKey('“{name}” asks you'), plan: i18nKey('“{name}” has a plan and waits for your yes') });
const BESIDE = Object.freeze({ permission: i18nKey('asks for your permission'), question: i18nKey('asks you'), plan: i18nKey('has a plan and waits for your yes') });
const TEAM = i18nKey('Team “{team}”'), LEADS = i18nKey('Leads the team “{team}”'), BY = i18nKey('Opened by “{name}”'), FOR = i18nKey('Here for: {what}'), LAST = i18nKey('Your last words to it: “{words}”'), OF = i18nKey('In the conversation “{name}”');
const ONLY = i18nKey('Changes only “{name}”'), STILL = i18nKey('the card in front of you still waits for your answer'), NOTE = i18nKey('“{name}” says: {words}');

/** the head of its card → { key, params } | null: it has no name. `row`: permission · question · plan */
const headOf = (f, row = 'permission') => { const name = one(f && f.name); return name ? { key: Object.hasOwn(HEAD, row) ? HEAD[row] : HEAD.permission, params: { name } } : null; };
/** …where the name stands there already, as over each line of a talk: what it does, beside it → { key }. `row`: as of headOf */
const besideOf = (row = 'permission') => ({ key: Object.hasOwn(BESIDE, row) ? BESIDE[row] : BESIDE.permission });
/** …and what stands below it: `f` { team, leads, by, what, tasks: what it has claimed, last } → [{ key, params }], in this order, none that is not known. `of`: the conversation itself is named too (an item that is headed by a helper's name) · `here`: it stands in the window of its team, which needs no name there */
function aboutOf(f, { of = false, here = false } = {}) {
  const x = f || {}, team = one(x.team), by = one(x.by), claimed = Array.isArray(x.tasks) ? x.tasks : [], what = one(x.what) || (claimed.length === 1 ? one(claimed[0]) : ''), last = one(x.last), name = one(x.name);
  return [...(of && name ? [{ key: OF, params: { name } }] : []), ...(team && !here ? [{ key: x.leads ? LEADS : TEAM, params: { team } }] : []), ...(by ? [{ key: BY, params: { name: by } }] : []), ...(what ? [{ key: FOR, params: { what } }] : last ? [{ key: LAST, params: { words: last } }] : [])];
}
const english = (l) => l.key.replace(/\{(\w+)\}/g, (_, k) => String((l.params || {})[k] ?? ''));
/** AN ITEM FOR THE PERSON SAYS IT TOO (`item`: as src/main-ask.js, interactive-ask-item.js, terminal-says.js and helper-ask.js make one). Its first line stays what it is, the conversation's name and what it asks for, for that is what the person has to read, and the hub finds such an
 *  item again by it (src/server/helper-asks.js resolveItems). What is known of the conversation begins its detail. `of`: a helper asks, its first line names that one, and the detail names the conversation too. `f.why`: why it came to the person and not to its lead (src/lead-answer.js whyOf) */
function withAbout(item, f, { of = false } = {}) {
  const lines = aboutOf(f, { of }); if (f && f.why) lines.push({ key: f.why.key, params: f.why.params }, ...(f.why.note ? [{ key: NOTE, params: { name: f.why.params.name || '', words: one(f.why.note, 300) } }] : []));   // (a request that its lead had, or might have had)
  return { ...item, detail: `${lines.map((l) => `${english(l)}\n`).join('')}${item.detail}`, i18n: { ...item.i18n, detail: [...lines, ...item.i18n.detail] } };
}
/** …and in the small line below an item, where else the conversation's name stands: its team, whether it leads that team, and who opened it → [{ key, params }]; [] where it is in none. `named`: does its first line name somebody else, so that the name has to stay */
function whoseOf(item) { const d = (item && !item.clearedAt && item.i18n && Array.isArray(item.i18n.detail) && item.i18n.detail) || []; return { lines: d.filter((l) => l && [TEAM, LEADS, BY].includes(l.key)), named: d.some((l) => l && l.key === OF) }; }
/** what the list of modes says above them: whose mode it is, and while something of it waits for the person (`waits`) that no mode answers that → [{ key, params }] */
const onlyOf = (name, { waits = false } = {}) => (one(name) ? [{ key: ONLY, params: { name: one(name) } }, ...(waits ? [{ key: STILL }] : [])] : []);

/** HOW FAR THE PLAIN YES OF A CARD GOES: 'turn', every further step of this turn that needs the same · 'folder', whatever is written under a folder from then on (a change of Codex that names one) · 'step', this one alone · 'plan', a plan is no step. `permission`: the card's own record (`method`: what Codex asked by) */
const TURN_METHODS = Object.freeze(['item/permissions/requestApproval']), PLANS = Object.freeze(['ExitPlanMode']);
const folderOf = (permission) => { const p = permission || {}; return p.method === 'item/fileChange/requestApproval' && p.input && typeof p.input.grantRoot === 'string' ? p.input.grantRoot.trim() : ''; };
const reachOf = (permission) => (TURN_METHODS.includes(String((permission && permission.method) || '')) ? 'turn' : folderOf(permission) ? 'folder' : PLANS.includes(permission && permission.toolName) ? 'plan' : 'step');
const YES = Object.freeze({ step: i18nKey('Allow once'), turn: i18nKey('Allow for this turn'), folder: i18nKey('Allow writing in {folder} from now on'), plan: i18nKey('Allow') });
/** which head its card has (HEAD) */
const rowOf = (permission) => (permission && permission.kind === 'user_input' ? 'question' : reachOf(permission) === 'plan' ? 'plan' : 'permission');
/** …in words → { key, params } */
const yesOf = (permission) => ({ key: YES[reachOf(permission)], params: folderOf(permission) ? { folder: one(folderOf(permission)) } : {} });

module.exports = { headOf, besideOf, aboutOf, whoseOf, withAbout, onlyOf, reachOf, rowOf, yesOf, HEAD, YES, MAX };
