// WHAT THE PAGE SAYS ABOUT A TEAM (row B-5418; 主开发 r18278 / r18288, lane bl-design): the hub answers with a code, and here is its sentence. A code this page does not know is said with the hub's own words.
import { t } from './i18n.js';
import { getBackendMeta } from './agent-meta.js';

/** an agent program by its name */
export const uiName = (agent) => getBackendMeta(agent).label;

/** why a conversation, or a new one of that program, cannot lead (src/server/team-press.js CANNOT_LEAD) */
const CANNOT_LEAD = {
  not_running: () => t('it does not run now: start it first'),
  elsewhere: () => t('it runs on another machine, and a team works on this one'),
  copy_waits: () => t('this copy has no conversation of its own yet: send it one message first'),
  in_terminal: () => t('it runs in a terminal, and only a chat leads: resume it as a chat first'),
  not_told: () => t('its agent is told nothing by VibeSpace'),
  no_messages: () => t('its agent takes no message while it runs'),
  in_other_team: (r) => t('it is of another team ({team})', { team: r.team || r.teamId || '' }),
};
/** `r`: a row of GET /api/teams/leaders, or a refusal; '' = it may */
export const cannotLead = (r) => (r && Object.hasOwn(CANNOT_LEAD, r.reason) ? CANNOT_LEAD[r.reason](r) : '');

/** ONE LINE THAT SAYS WHO HAS A THING, where somebody has it through a team besides (row B-5418): `who` as the line says it without them, '' = nobody. The thing's own page names each (src/lib/team-places.js) */
export const andThroughTeam = (who) => (who ? t('{who}, and through a team', { who }) : t('through a team'));
/** …and the chip that stands for them in a row of chips */
export const teamChip = () => ({ name: t('Through a team'), tip: t('Whoever leads a team, or somebody that one of a team lets use it. Where you choose who may use this, each is named.') });

/** WHO ELSE HAS A THING NO MORE, once it was taken back from one of a team: whoever had it from that one (row B-5418, 主开发 r18803). `names` · `unsure`: of somebody it cannot be told now · `stays`: whose place the list did not let go · '' = nobody else */
export const lostWords = (names, unsure = false, stays = []) => [Array.isArray(names) && names.length ? t('Taken from {names} too: they had it through that.', { names: names.map((n) => `“${n}”`).join(t(', ')) }) : '', unsure ? t('Whether somebody else had it through that cannot be told right now.') : '', Array.isArray(stays) && stays.length ? t('The share of {names} could not be taken off the list. It can be taken back on the page of that thing.', { names: stays.map((n) => `“${n}”`).join(t(', ')) }) : ''].filter(Boolean).join(' · ');

const NO = {
  title_missing: () => t('Give the team a name first'),
  too_long: (r) => t('Too long by {over}: at most {max} characters here. Nothing was sent; what you wrote stays in its box', { over: (Number(r.chars) || 0) - (Number(r.max) || 0), max: Number(r.max) || 0 }),   // (r19123: as too-long.js says it, which only a page can load)
  cannot_lead: (r) => t('That conversation cannot lead: {why}', { why: cannotLead(r) || r.error || '' }),
  in_other_team: (r) => t('That conversation is of the team “{team}”, and a conversation is of one team alone. Take it out of there first.', { team: r.team || '' }),
  members_elsewhere: () => t('This team stays where it is: some of its conversations are of another team by now. Take them out of here, or out of there, first.'),
  team_no_parent: () => t('Nothing is put under a team. Put the team into a Task Group instead.'),
  no_team: () => t('This team is not there any more'),
  team_away: () => t('This team is archived: bring it back first'),
  team_whole: () => t('This team is made: it ends where a Task Group is deleted'),
  unknown_parent: () => t('That Task Group is not there any more'),
  too_many_parents: () => t('No more Task Groups can stand above this one'),
  parent_self: () => t('A Task Group cannot stand above itself'),
  parent_cycle: () => t('That Task Group sits below this one already, so it cannot stand above it too'),
  parents_stale: () => t('This was changed on another page meanwhile. It is shown as it stands now, and yours was not saved.'),
  bad_model: (r) => t('A team’s list cannot hold the model “{model}”: nothing was saved', { model: r.model || '' }),
  list_changed: () => t('The limits were changed elsewhere since: they are shown as they stand now, and yours were not saved'),
  lead_changed: () => t('Another conversation leads by now: nothing was changed'),
  no_member: () => t('That conversation is not of this team any more'),
  no_such_thing: () => t('It may not use that any more. The list shows how it stands now.'),
  team_full: () => t('The team has as many members as you allow. Archive one first, or allow more in its settings.'),
  agent_off: () => t('You do not allow that program in this team. Its settings say which ones it may use.'),
  no_folder: () => t('Nobody of this team works in a folder that is known here. Open its first one by hand, in the folder it is to work in.'),
  mode_not_known: () => t('How far the lead may go is not known just now, so nobody was opened. Try again, or ask the lead to open one.'),
  in_it_already: () => t('It is in this team already'),
  in_another_team: () => t('It is in another team, and a conversation is in one team alone. Take it out of there first.'),
  not_running: () => t('It does not run. Resume it first: how far it may go is set while it runs.'),
  amount_missing: () => t('Enter an amount limit, or choose “no limit”.'),
  bad_amount: () => t('The amount is in US dollars, $0.01 or more.'),
  end_missing: () => t('Choose an expiration, or “never expires”.'),
  bad_end: () => t('The end date can’t be in the past.'),
  nothing_given: () => t('Pay per use was already turned off here. The page is up to date now.'),
  nothing_set: () => t('Nothing of its own was set there any more: it follows what is above it. The page shows how it stands now.'),
  set_already: () => t('It is set so already'),
  nothing_to_take: () => t('Nobody shares that with it any more. The list shows how it stands now.'),
  not_shared: () => t('That lets many chats in at once. It is changed where you gave it.'),
  list_full: () => t('This team keeps as many things from its members as its record can hold. Let one of them have something again first.'),
  vault_locked: () => t('The vault is locked. Unlock it first.'),
  text_too_long: (r) => (r.most ? t('That is longer than there is room for: at most {n} characters. Nothing was changed.', { n: r.most }) : t('That is too long for one task. Put it into a file and name the file here.')),   // (a task's book says no number: what is longer belongs into a file)
  not_written: () => t('It could not be saved, so nothing was changed. Try again.'), not_saved: () => t('It could not be saved, so nothing was changed. Try again.'),
  mode_not_taken: () => t('Its program did not take that now, so it goes on as before. It has it from its next start on.'),
  TASK_GROUPS_UNREAD: () => t('Task Groups cannot be read right now — nothing was recorded. For you says why and what to do.'),
  // its tasks (src/team-task-book.js, src/server/team-tasks.js): what the person's own presses can meet
  no_label: () => t('That label is not there any more'), label_missing: () => t('Say which label'), name_missing: () => t('Give it a name first'), name_taken: () => t('There is a label of that name already'), name_too_long: () => t('That name is too long'),
  circle: () => t('A label cannot stand below itself, or below one that stands in it'), not_empty: () => t('Something is under that label still'), not_away: () => t('That label is there already'), leads_one: () => t('It is in charge of another label already, and one is in charge of one label'), stands_there: () => t('It stands there already'),
  no_task: () => t('That task is not there any more'),
  task_over: () => t('That task has ended already'),
  has_it: () => t('That one has this task already'),
  not_its: () => t('That one does not have this task any more'),
  not_in: () => t('This task was not handed in yet'),
  not_free: () => t('This task has moved on meanwhile. Look at where it lies now.'),
  not_later: () => t('This task is not put off any more'),
  too_many: () => t('This team has too many open tasks. Accept some, or end some, first.'),
  text_missing: () => t('Say it in words first'),
  team_put_away: () => t('This team is archived: bring it back first'),
  not_ready: () => t('VibeSpace is still starting. Try again in a moment.'),
  teams_not_open: () => t('Nobody makes a team in this version: nothing was made'),
  cross_site: () => t('Only a press on this page can do that'),
  human_only: () => t('Only a press on this page can do that'),
};
/** WHY A MEMBER'S QUESTION STANDS BEFORE THE PERSON, where a lead is there who could have answered it (`lies`, src/team-question.js) → one short line, '' where there is nothing to say: it is no member's, or it may ask by its own right */
const WHY_YOURS = {
  passed: (l) => (l.passed && l.passed.note ? t('“{name}” passed it on: {said}', { name: l.passed.name, said: l.passed.note }) : t('“{name}” passed it on', { name: (l.passed && l.passed.name) || t('Lead') })),
  nobody_leads: () => t('Nobody leads its team now'), lead_stopped: () => t('Its lead is stopped'), lead_at_limit: () => t('The account of its lead is at its limit'), lead_in_terminal: () => t('Its lead runs in a terminal'),
  lead_rests: () => t('Its lead has not answered'), not_answered: () => t('Its lead has not answered'), not_told: () => t('Its lead could not be told'), left_team: () => t('It is of that team no more'),
};
export const whyYours = (l) => (l && l.with === 'person' && Object.hasOwn(WHY_YOURS, l.why) ? WHY_YOURS[l.why](l) : '');
/** does this page have words of its own for that code */
export const knowsNo = (code) => typeof code === 'string' && Object.hasOwn(NO, code);
/** …what was not done, and why, of an answer of /api/teams (or null: the server did not answer) */
export const teamNo = (r) => (r && knowsNo(r.code) ? NO[r.code](r) : t('Not done — {reason}', { reason: String((r && (r.error || r.code)) || t('server unreachable')) }));
