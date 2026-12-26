'use strict';
// THE KEY OF A READY-MADE TEAM, AND WHAT IS THE TEAM'S MATTER (row B-5418 M3, M5, M6; 主开发 r16006 / r16113, lane bl-design). PURE.
//
// A team is an ordinary Task Group T and the lead's place, a group whose one member leads (src/task-groups.js «A READY-MADE TEAM»). Its key's record names T (`team`), and:
//   THE TEAM'S WORK RIDES THE TEAM'S KEY: an opening into T, a bare opening by its lead, an act on one of its workers. No other key does any of it, named or not
//   …AND THAT KEY NOTHING ELSE: another group, another conversation, the lead itself. So the lead's other work rides its other keys, whatever their age
//   A WORKER = who a key of T opened (a key that was taken back too), and whom no person took out of T since
// Every refusal is by name, tells the way that is open, files no card and no notice: nothing here is cured by a grant.
// Who reads the store and the rows is src/server/team-facts.js and src/server/automation-engine.js; which key wins among what is left stays pickKey's (src/automation-keys.js).
const str = (v) => (typeof v === 'string' ? v : '');
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const called = (k) => `"${k.name}" (${k.id})`;
const OPEN = 'conversations.open', LIST = 'conversations.list';

/** what a team's key holds, and nothing beside it (the page draws a line for each) */
const TEAM_VERBS = Object.freeze([OPEN, 'conversations.rename', 'conversations.end', 'conversations.resume', 'conversations.archive', 'conversations.propose', 'conversations.status', LIST]);
/** the verbs that only look: which conversations a key may look at is its own reach, a worker or not */
const LOOKS = Object.freeze([LIST, 'conversations.status']);
/** the words of an act that are the person's, for a team's key: [verb, argument, code, why] */
const BY_PERSON = Object.freeze([
  [OPEN, 'effort', 'effort_by_person', 'a worker runs at the effort the person\'s settings name: open it without --effort'],
  [OPEN, 'permission', 'permission_by_person', 'what a worker may do without asking is what the person confirmed on the team\'s page: open it without --permission'],
  ['conversations.archive', 'resolveAsks', 'asks_by_person', 'what a worker asks the person is the person\'s to answer. Archive it once that is answered'],
  ['conversations.archive', 'force', 'force_not_yours', 'an archive puts away what has ended. End it first, then archive it'],
]);
/** what every key but the team's own is told of a worker, and the lead of an act that is nobody's but the person's. `of`: the team as it may be named; `k`: its live key | null */
const workerNo = (verb, of, k) => no('team_worker', TEAM_VERBS.includes(verb)
  ? `that conversation is a worker of ${of}: only the team's lead changes, ends or archives it, with the team's key${k ? ` ${called(k)}` : ''}. The person can, from its card`
  : `that conversation is a worker of ${of}, and ${verb} is none of what a team's lead does with one (it opens, renames, ends, resumes and archives): only the person can, from its card`);
/** every code of this file and of a worker's line (src/team-line.js), so that one place can say: no card, no notice for these (src/server/automation-engine.js) */
const TEAM_CODES = Object.freeze(['team_by_person_only', 'team_no_key', 'say_which', 'team_key', 'team_key_only', 'team_worker', 'team_resting', 'team_gone', 'ended_by_person', 'effort_by_person', 'permission_by_person', 'asks_by_person', 'plan_moved', 'folder_differs', 'agent_no_line', 'plan_unread']);

const targetsOf = (args) => [...(str(args.target) ? [args.target] : []), ...(Array.isArray(args.targets) ? args.targets.map(str).filter(Boolean) : [])];

/**
 * BEFORE THE PICK: which keys are in the running for one call.
 *   keys         every key record the hub has · named  the one the call names (`--key`), null where it names none or nobody has that name
 *   teams        { unread: the hold's words | null, leads: the team this caller leads | null, group: what args.task is { team, lead } | null, title(T), state(T): 'stands' | 'archived' | 'gone' }
 *   workerTeam   (a target as the caller wrote it) → the team it is a worker of | null (none, or the caller itself; not known here: the reach says it, reachOfTeam)
 *   maybeWorker  (…) → did a key of a team open it: said also while the Task Groups are not read, when nobody knows whether it is still its worker
 *   others       () → the keys of no team that let this caller do it now, with nobody asked · null: its Task Groups could not be read, so the pick says so
 * → { ok: true, keys, args, team } (`team`: this call is that team's matter; `args` name its group) | a refusal
 */
function runningFor({ keys = [], named = null, verb = '', args = {}, teams, workerTeam = () => null, maybeWorker = () => true, others = () => [] }) {
  const all = Array.isArray(keys) ? keys : [], rest = all.filter((k) => !k.team), mine = all.filter((k) => !k.team || k.team === teams.leads), pass = (list) => ({ ok: true, keys: list, args, team: null });
  const open = verb === OPEN, task = open ? str(args.task) : '', on = targetsOf(args), group = task ? teams.group : null, leads = teams.leads;
  const looks = LOOKS.includes(verb);
  if (!leads && !group && !(named && named.team) && !all.some((k) => k.team && !k.revokedAt) && !(on.length && !looks && all.some((k) => k.team))) return pass(all);   // no team has a key here, nor had one whose workers this call may be about
  // not read: who leads, which group is a team's, who was taken out. With a key of its own (named, or one that lets it do this now) a caller goes on where none of that matters: a look, a
  // target no team's key opened, an opening outside every group by the key it names. Without one it may be a lead, and a card would ask for some key nobody named
  if (teams.unread && ((named && named.team) || (open && (task || !named)) || (on.length && ((!looks && on.some((t) => maybeWorker(t))) || !(named || (others() || []).length))))) return no('TASK_GROUPS_UNREAD', teams.unread);
  const of = (T) => `the team «${teams.title(T)}»`, live = (T) => all.find((k) => k.team === T && !k.revokedAt) || null;
  const none = (T, own = []) => no('team_no_key', `${of(T)} has no key now, so nobody opens or ends its workers: the person makes a lead on the team's page${own && own.length ? `. Work of your own outside the team: add --key ${own[0].id}` : ''}`);
  // the team's own matter, with the key `k`
  const ours = (T, k, more = {}) => {
    const st = teams.state(T);
    if (st === 'archived') return no('team_resting', `${of(T)} is put away: its lead opens and ends nobody until the person brings it back`);
    if (st !== 'stands') return no('team_gone', 'the team of this key is not there any more, or was never made whole: its key does nothing');
    const mine = BY_PERSON.find(([v, a]) => v === verb && args[a]);
    return mine ? no(mine[2], mine[3]) : { ok: true, keys: [k], args: { ...args, ...more }, team: T };
  };
  if (named && named.team) {
    const T = named.team;
    if (named.revokedAt) return pass([named]);   // the verdict says so
    if (leads !== T) return no('team_key', `the key ${called(named)} is that of ${of(T)}: only its lead uses it, and who leads is said on the team's page`);
    if (task && !(group && group.team === T && !group.lead)) return no('team_key_only', `the key ${called(named)} opens workers of ${of(T)} (--task ${T}, or no --task) and nobody else. For another Task Group use a key of your own`);
    return ours(T, named, open ? { task: T } : {});
  }
  if (group && group.lead) return no('team_by_person_only', `that Task Group is the lead's place of ${of(group.team)}: only the person says who leads it, on the team's page. For a worker name the team itself (--task ${group.team})`);
  if (group) {
    const T = group.team, k = live(T);
    if (named || leads !== T) return no('team_key_only', `only the lead of ${of(T)} opens a conversation there, with the team's key${k ? ` ${called(k)}` : ''}`);
    return k ? ours(T, k) : none(T);
  }
  if (open && !task && !named && leads) {
    const k = live(leads), more = others(); if (!k) return none(leads, more);
    if (!more) return pass(mine);
    if (more.length) return no('say_which', `this conversation leads ${of(leads)} and holds another key that opens conversations. ${teams.state(leads) === 'stands' ? `A worker of the team: add --task ${leads} --key ${k.id}` : 'The team is put away, so no worker of it is opened now'}. Work of your own outside the team: add --key ${more[0].id}`, { names: [k, ...more].map((x) => x.name).slice(0, 20) });
    return ours(leads, k, { task: leads });
  }
  const theirs = on.map((t) => workerTeam(t)), T = theirs.length && theirs.every(Boolean) ? theirs[0] : null;   // T: every target is a worker (among others, each is told of at the target)
  if (T && !looks) {   // said before the pick: a card would ask the person for a grant that opens nothing here
    if (named || !TEAM_VERBS.includes(verb) || theirs.some((x) => x !== leads)) return workerNo(verb, of(T), live(T));
    const k = live(T); return k ? ours(T, k) : none(T);
  }
  if (named) return pass(all);   // a key of no team, for a matter of no team: whom it reaches is said at the target
  if (T && T === leads && theirs.every((x) => x === leads)) { const k = live(leads); return k ? ours(leads, k) : pass(rest); }
  if (verb === LIST) return pass(mine);
  const k = leads ? live(leads) : null;
  const held = k && k.scopes.includes(verb) ? others() : null;   // (else a card would ask the person for some key nobody named)
  if (held && !held.length) return no('team_key_only', `the key of ${of(leads)} reaches the workers it opened and nobody else, and this conversation holds no other key for that`);
  return pass(rest);
}

/**
 * AT THE TARGET, before the reach of the grant is asked: what a team has to say about it.
 *   key     { team, name } the key in use · worker  { team, key: the team's live key | null } — what the target is a worker of, null: of no team
 *   self    the target is the caller itself
 * → { ok: true, by: 'opener' } | a refusal | null: nothing, the grant's own reach decides
 */
function reachOfTeam({ key, worker = null, self = false, verb = '', title = String }) {
  if (key.team) return worker && worker.team === key.team ? { ok: true, by: 'opener' } : no('team_key_only', `the key "${key.name}" reaches the workers of the team «${title(key.team)}» and nobody else${self ? ', the lead itself neither' : ''}. A worker is whom that key opened, until the person takes it out of the team`);
  return !worker || self || LOOKS.includes(verb) ? null : workerNo(verb, `the team «${title(worker.team)}»`, worker.key);
}

/**
 * MAY A TEAM'S KEY BRING IT BACK? `how` = src/delivery-wake.js endedHow; `at` { mode, code }: chat or terminal, and the code its program ended with where it ended by itself.
 * What a person ended stays ended, and an end nobody can tell counts as a person's: a program that ended well in its terminal is very often a person's own «exit» → null | a refusal
 */
function resumeOfTeam(how, at = {}) {
  if (how && how.kind === 'person') return no('ended_by_person', 'the person ended that worker: only the person brings it back. Open another one if the work needs it');
  if (!how || how.kind === 'unknown' || how.kind === 'on_purpose' || (how.kind === 'by_itself' && at.mode === 'terminal' && at.code === 0)) return no('ended_by_person', 'how that worker ended is not known, so it may have been the person: only the person brings it back. Open another one if the work needs it');
  return null;
}

module.exports = { TEAM_VERBS, TEAM_CODES, LOOKS, runningFor, reachOfTeam, resumeOfTeam };
