// WHAT THE PAGE SAYS ABOUT A TEAM (row B-5418; 主开发 r18278 / r18288, lane bl-design): the hub answers with a code, and here is its sentence. A code this page does not know is said with the hub's own words.
import { t } from './i18n.js';
import { getBackendMeta } from './agent-meta.js';

/** an agent program by its name */
export const uiName = (agent) => getBackendMeta(agent).label;

/** why a conversation, or a new one of that program, cannot lead (src/server/team-press.js CANNOT_LEAD) */
const CANNOT_LEAD = {
  not_running: () => t('not running: start it first'),
  elsewhere: () => t('running on another machine: a team works only on the machine VibeSpace runs on'),
  copy_waits: () => t('this copy has no conversation yet: send it a message first'),
  in_terminal: () => t('running in a terminal: only a chat can lead, so resume it as a chat first'),
  not_told: () => t('this agent can’t receive instructions from VibeSpace'),
  no_messages: () => t('this agent can’t receive messages while running'),
  in_other_team: (r) => t('belongs to another team ({team})', { team: r.team || r.teamId || '' }),
};
/** `r`: a row of GET /api/teams/leaders, or a refusal; '' = it may */
export const cannotLead = (r) => (r && Object.hasOwn(CANNOT_LEAD, r.reason) ? CANNOT_LEAD[r.reason](r) : '');

/** ONE LINE THAT SAYS WHO HAS A THING, where somebody has it through a team besides (row B-5418): `who` as the line says it without them, '' = nobody. The thing's own page names each (src/lib/team-places.js) */
export const andThroughTeam = (who) => (who ? t('{who}, and through a team', { who }) : t('through a team'));
/** …and the chip that stands for them in a row of chips */
export const teamChip = () => ({ name: t('Through a team'), tip: t('Team leads, or conversations a team member shares this with. They are listed where you choose who can use this.') });

/** WHO ELSE HAS A THING NO MORE, once it was taken back from one of a team: whoever had it from that one (row B-5418, 主开发 r18803). `names` · `unsure`: of somebody it cannot be told now · `stays`: whose place the list did not let go · '' = nobody else */
export const lostWords = (names, unsure = false, stays = []) => [Array.isArray(names) && names.length ? t('Also removed for {names}, who had access through it.', { names: names.map((n) => `“${n}”`).join(t(', ')) }) : '', unsure ? t('It can’t be determined right now whether others had access through it.') : '', Array.isArray(stays) && stays.length ? t('The access of {names} couldn’t be removed from the list. You can revoke it on the page of that resource.', { names: stays.map((n) => `“${n}”`).join(t(', ')) }) : ''].filter(Boolean).join(' · ');

const NO = {
  title_missing: () => t('Enter a team name'),
  too_long: (r) => t('Too long by {over}: at most {max} characters here. Nothing was sent; what you wrote stays in its box', { over: (Number(r.chars) || 0) - (Number(r.max) || 0), max: Number(r.max) || 0 }),   // (r19123: as too-long.js says it, which only a page can load)
  cannot_lead: (r) => t('This conversation can’t be the lead: {why}', { why: cannotLead(r) || r.error || '' }),
  in_other_team: (r) => t('This conversation belongs to the team “{team}”. A conversation can be in one team only, so remove it from there first.', { team: r.team || '' }),
  members_elsewhere: () => t('The team was not unarchived: some of its conversations now belong to another team. Remove them from one of the two teams first.'),
  team_no_parent: () => t('A team can’t contain other groups. Add the team to a Task Group instead.'),
  no_team: () => t('This team no longer exists'),
  team_away: () => t('This team is archived: unarchive it first'),
  team_whole: () => t('This team already exists. Delete it the same way as a Task Group'),
  unknown_parent: () => t('This Task Group no longer exists'),
  too_many_parents: () => t('The maximum number of parent Task Groups has been reached'),
  parent_self: () => t('A Task Group can’t be its own parent'),
  parent_cycle: () => t('This Task Group is already below the current one, so it can’t be its parent'),
  parents_stale: () => t('Not saved: this was changed on another page. The current values are shown.'),
  bad_model: (r) => t('Not saved: the model name “{model}” can’t be added to the list', { model: r.model || '' }),
  list_changed: () => t('Not saved: the limits were changed elsewhere. The current values are shown'),
  lead_changed: () => t('Nothing was changed: the team already has another lead'),
  no_member: () => t('This conversation is no longer in this team'),
  no_such_thing: () => t('It no longer has access. The list is up to date now.'),
  team_full: () => t('The team has reached its member limit. Archive a member, or raise the limit in the settings.'),
  agent_off: () => t('This program is not allowed in this team. You can change this in the team’s settings.'),
  no_folder: () => t('The team’s working folder is unknown. Create the first member manually in the folder it should use.'),
  mode_not_known: () => t('No member was created: the lead’s permissions can’t be read right now. Try again, or ask the lead to create one.'),
  in_it_already: () => t('Already in this team'),
  in_another_team: () => t('This conversation is in another team. A conversation can be in one team only, so remove it from there first.'),
  not_running: () => t('Not running. Resume it first: the permission mode can be changed only while it runs.'),
  amount_missing: () => t('Enter an amount limit, or choose “no limit”.'),
  bad_amount: () => t('The amount is in US dollars, $0.01 or more.'),
  end_missing: () => t('Choose an expiration, or “never expires”.'),
  bad_end: () => t('The end date can’t be in the past.'),
  nothing_given: () => t('Pay per use was already turned off here. The page is up to date now.'),
  nothing_set: () => t('There is no separate setting here any more: the setting above it applies. The page is up to date now.'),
  set_already: () => t('Already set to this'),
  nothing_to_take: () => t('This is no longer shared. The list is up to date now.'),
  not_shared: () => t('This setting covers many chats at once. Change it where it was set.'),
  list_full: () => t('This team has reached the maximum number of blocked items. Unblock one first.'),
  vault_locked: () => t('The vault is locked. Unlock it first.'),
  text_too_long: (r) => (r.most ? t('Nothing was changed: the text is over the limit of {n} characters.', { n: r.most }) : t('Too long for a task. Put the text in a file and enter the file name here.')),   // (a task's book says no number: what is longer belongs into a file)
  not_written: () => t('Couldn’t save. Nothing was changed. Try again.'), not_saved: () => t('Couldn’t save. Nothing was changed. Try again.'),
  mode_not_taken: () => t('The program didn’t accept the change now. It takes effect on the next start.'),
  TASK_GROUPS_UNREAD: () => t('Task Groups cannot be read right now — nothing was recorded. For you says why and what to do.'),
  // its tasks (src/team-task-book.js, src/server/team-tasks.js): what the person's own presses can meet
  no_label: () => t('This label no longer exists'), label_missing: () => t('Choose a label'), name_missing: () => t('Enter a name'), name_taken: () => t('A label with this name already exists'), name_too_long: () => t('The name is too long'),
  circle: () => t('A label can’t be moved under itself or its own sub-labels'), not_empty: () => t('This label still has members or sub-labels'), not_away: () => t('This label already exists'), leads_one: () => t('Already in charge of another label. A member can be in charge of one label only'), stands_there: () => t('Already there'),
  no_task: () => t('This task no longer exists'),
  task_over: () => t('This task has already ended'),
  has_it: () => t('This member already has this task'),
  not_its: () => t('This task is no longer assigned to this member'),
  not_in: () => t('This task has not been submitted yet'),
  not_free: () => t('This task has changed in the meantime. Check its current state.'),
  not_later: () => t('This task is no longer postponed'),
  too_many: () => t('This team has too many open tasks. Accept or cancel some first.'),
  text_missing: () => t('Enter some text first'),
  team_put_away: () => t('This team is archived: unarchive it first'),
  not_ready: () => t('VibeSpace is still starting. Try again in a moment.'),
  teams_not_open: () => t('Teams can’t be created in this version'),
  cross_site: () => t('Only a press on this page can do that'),
  human_only: () => t('Only a press on this page can do that'),
};
/** WHY A MEMBER'S QUESTION STANDS BEFORE THE PERSON, where a lead is there who could have answered it (`lies`, src/team-question.js) → one short line, '' where there is nothing to say: it is no member's, or it may ask by its own right */
const WHY_YOURS = {
  passed: (l) => (l.passed && l.passed.note ? t('Forwarded by “{name}”: {said}', { name: l.passed.name, said: l.passed.note }) : t('Forwarded by “{name}”', { name: (l.passed && l.passed.name) || t('Lead') })),
  nobody_leads: () => t('Its team has no lead'), lead_stopped: () => t('The lead is stopped'), lead_at_limit: () => t('The lead’s account has reached its limit'), lead_in_terminal: () => t('The lead is running in a terminal'),
  lead_rests: () => t('The lead has not replied'), not_answered: () => t('The lead has not replied'), not_told: () => t('The lead couldn’t be notified'), left_team: () => t('No longer in that team'),
};
export const whyYours = (l) => (l && l.with === 'person' && Object.hasOwn(WHY_YOURS, l.why) ? WHY_YOURS[l.why](l) : '');
/** does this page have words of its own for that code */
export const knowsNo = (code) => typeof code === 'string' && Object.hasOwn(NO, code);
/** …what was not done, and why, of an answer of /api/teams (or null: the server did not answer) */
export const teamNo = (r) => (r && knowsNo(r.code) ? NO[r.code](r) : t('Not done — {reason}', { reason: String((r && (r.error || r.code)) || t('server unreachable')) }));
