'use strict';
// A MEMBER STOPS FOR A PERMISSION: WHO SAYS YES TO IT (主开发 r19889, row B-5418; read by the reviewer on 2027-01-01, whose six points this is built on). PURE, CJS. The words of a question have their own rule (src/team-question.js); this is the one for a step that a program will not take alone.
//
//   WHOEVER LEADS MAY SAY YES TO WHAT IT WOULD DO ITSELF WITH NOBODY ASKED, and to nothing else. So nobody comes to more than was there.
//   A LEAD'S YES AND THE PERSON'S ARE TWO THINGS. Whatever hears a yes of the person's hears none here: VibeSpace's own doors, a plan, a hold of a team, the limit on turns nobody typed. They are kept apart where they are written (src/server/team-approvals.js), and a name beside one field would not do.
//   A LIST SAYS WHAT MAY GO TO A LEAD (LIST, by program and by what it asks), and it is short. Everything beside it is the person's: a plan, a service, a sign-in, a tool of an MCP server, a yes that holds for more than the one step, a program of which no ask was ever recorded.
//   ONLY A LEAD THAT IS ASKED ABOUT NOTHING says yes to a step, also to one that changes a file: that a file lies in the lead's own folder, and is no door to everything, takes more proof than a mode that changes files is worth.
//   ITS MODE ALONE PROVES NOTHING, for some steps are asked about in every mode: a rule «ask me first» of the person's, a hook, a tool that needs the person. The program says so beside its ask (`asked`, src/ask-facts.js), and where it does, or says something this rule does not know, the person is asked.
//     It is proved without that too: a program that asks though its member's own mode lets that run would ask the lead as well. And whether a rule of the person's speaks of any part of a line is looked up besides, as a fact of its own (`ruled`).
//   WHAT IS NOT KNOWN IS THE PERSON'S. Each fact is asked for by its word: «no» is `false`, and one that nobody handed in is not «no». Whoever wires this and forgets one has given leave to nothing.
//   A LEAD'S YES IS FOR THE ONE STEP. «Always», a folder from then on, a whole turn and another mode are the person's buttons alone.
//   IT GOES ONE WAY, from the lead to the person, and never back (src/team-question.js), and so does the matter: behind a No of the person, whatever that member asks for in the same turn is the person's, and the very same step (`matterOf`) for as long as that conversation is there.
//   A MEMBER IN A PLAN asks the person: a yes to one step of it would be a way round the plan. So does one that the person put on hold: it runs its turn to the end, and a lead's yes would take it further than it gets by itself.
const RIGHTS = require('./team-rights.js');
const TQ = require('./team-question.js');
const { hiddenCharsOf } = require('./hidden-chars.js');

const WHOLE_MAX = 2200, ENC = new TextEncoder();   // in bytes: a request that the lead would not read whole is none it can judge, and one message has no room for more (team-approval-words.js SAID_BYTES)
const WAIT_MS = 30 * 60 * 1000;              // so long may one lie with a lead that works on
/** why one lies with the person */
const WHYS = Object.freeze(['asks_each', 'by_right', 'nobody_leads', 'other_machine', 'not_listed', 'asked_always', 'ruled', 'member_plans', 'held', 'of_vibespace', 'hidden', 'secret', 'too_long', 'many_questions', 'guarded_file', 'changes_files', 'person_said_no', 'lead_stopped', 'lead_at_limit', 'lead_in_terminal', 'lead_plans', 'lead_lacks_tool', 'lead_asks_too', 'passed', 'lead_ended', 'not_answered', 'not_told', 'left_team', 'before_user', 'not_known']);

/** WHAT MAY GO TO A LEAD, by the member's program and by the tool, or the method, it asks with → 'step' · 'file', a step that changes files · 'words'. OpenCode and Antigravity have no row: of the first no ask was ever
 *  recorded, and the second has no yes for one step (src/lib/notice-words.js skippedToolWords) */
const LIST = Object.freeze({
  claude: Object.freeze({ by: 'toolName', rows: Object.freeze({ Bash: 'step', Read: 'step', Glob: 'step', Grep: 'step', WebFetch: 'step', WebSearch: 'step', Edit: 'file', Write: 'file', MultiEdit: 'file', NotebookEdit: 'file', AskUserQuestion: 'words' }) }),
  codex: Object.freeze({ by: 'method', rows: Object.freeze({ 'item/commandExecution/requestApproval': 'step', 'item/fileChange/requestApproval': 'file', 'item/tool/requestUserInput': 'words' }) }),
});
/** …and what may stand beside the ask without a word to it: any other field that holds something is a reason the rule does not know. Claude's as recorded (scripts/fixtures: 2.1.281, 2.1.332, 2.1.358). `blocked_path` is where it stopped, and no more: it stands beside every command that touches files, also inside the folder (主开发 r19983); what it points at is judged by itself (`paths`); Codex's by the names its app server gives them, not recorded here */
const PLAIN = Object.freeze({
  claude: Object.freeze(['subtype', 'tool_name', 'display_name', 'title', 'input', 'description', 'permission_suggestions', 'tool_use_id', 'agent_id', 'decision_reason', 'decision_reason_type', 'blocked_path']),
  codex: Object.freeze(['threadId', 'turnId', 'itemId', 'approvalId', 'startedAtMs', 'command', 'cwd', 'reason', 'commandActions', 'proposedExecpolicyAmendment', 'availableDecisions', 'questions']),
});
/** why Claude asks, in its own word, where that is no more than that its mode asks. A line of several commands has a word of its own (`JOINED`): with nothing beside it none of them is more than that; where one is, the reason of that one stands there (主开发 r19988, each asked of 2.1.358 itself). And what it reads outside the folder (`workingDir`) is a plain step of the tools that only read */
const PLAIN_WHY = Object.freeze(['other', 'mode']), JOINED = 'subcommandResults', OUTSIDE = 'workingDir', READS = Object.freeze(['Read', 'Glob', 'Grep']);
/** …and what does say that it is asked about in every mode: a rule (also in one command of several), a hook, a tool that needs the person. A safety check is none: with everything let by, most of them are not asked about. Whatever else is not plain is a step of a kind that this rule does not know, and no such thing is said of it */
const EVERY_TIME = Object.freeze(['matched_ask_rule', 'decision_reason_rule_source', 'hook_asked', 'requires_user_interaction', 'server_policy_ask_only', 'default_to_no']), EVERY_WHY = Object.freeze(['rule', 'hook']);
/** files that say what runs or what is allowed: a yes to one of them is leave for everything */
const GUARDED = Object.freeze(['.git', '.claude', '.claude.json', '.codex', '.gemini', '.opencode', '.agents', '.mcp.json', '.vscode', '.idea', '.husky', '.envrc', '.ssh', '.gitconfig', '.gitmodules', '.npmrc', '.bashrc', '.bash_profile', '.bash_login', '.bash_logout', '.profile', '.zshrc', '.zshenv', '.zprofile', '.zlogin', '.zlogout', '.ripgreprc']);
/** …and the places that do, which no name tells: what starts by itself, the programs that a name finds first, the settings that an administrator laid down. `home`: under the home folder; `root`: as they stand. VibeSpace's own folder is one too, where the rights and the limits of every team are written (src/server/team-line-read.js `house`) */
const PLACES = Object.freeze({
  home: Object.freeze(['.config/systemd', '.config/autostart', '.config/fish', '.config/git', '.config/opencode', '.local/bin', 'bin', '.vibespace', 'Library/LaunchAgents']),
  root: Object.freeze(['/etc/systemd', '/etc/init.d', '/etc/crontab', '/etc/cron.d', '/etc/cron.hourly', '/etc/cron.daily', '/etc/cron.weekly', '/etc/cron.monthly', '/etc/environment', '/etc/ld.so.preload', '/etc/pam.d', '/etc/profile', '/etc/profile.d', '/etc/bash.bashrc', '/etc/zsh', '/etc/sudoers', '/etc/sudoers.d', '/etc/ssh', '/etc/gitconfig', '/etc/claude-code', '/etc/codex', '/var/spool/cron', '/usr/local/bin', '/usr/local/sbin', '/Library/LaunchAgents', '/Library/LaunchDaemons', '/Library/Application Support/ClaudeCode']),
});

const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** what this ask needs, by the list → one of its words | null: not on it */
function needOf(program, permission) {
  const p = permission || {}, t = has(LIST, program) ? LIST[program] : null, word = t && has(t.rows, p[t.by]) ? t.rows[p[t.by]] : null; if (!word || p.skipped || (Array.isArray(p.options) && p.options.length)) return null;
  return (word === 'words') === (p.kind === 'user_input') ? word : null;   // (a form that a service sends looks like a question, and a question is no step)
}
/** does its program say why it asks, and is that more than its mode → null · 'asked_always': it would ask in every mode · 'not_listed': it says something that nobody here knows, or nothing at all (a record from before this) */
function saysMore(program, permission, need) {
  const a = (permission || {}).asked; if (!a || !Array.isArray(a.fields)) return 'not_listed';
  const own = need === 'words' ? ['requires_user_interaction'] : [];   // (that a question is asked in every mode is what it is)
  const odd = a.fields.filter((f) => !(PLAIN[program] || []).includes(f) && !own.includes(f)), plain = a.why === null || PLAIN_WHY.includes(a.why) || (a.why === JOINED && !a.fields.includes('decision_reason')) || (a.why === OUTSIDE && READS.includes(permission.toolName)); return odd.some((f) => EVERY_TIME.includes(f)) || (!plain && EVERY_WHY.includes(a.why)) ? 'asked_always' : odd.length || !plain ? 'not_listed' : null;
}
/** the signs that nobody sees: in all of it, and in a step that runs the ones too that an emoji may have (a text or a question may hold one) */
const unseen = (p, whole, word) => hiddenCharsOf([p.toolName, p.input, p.questions, whole]).length > 0 || (word === 'step' && /[\p{Default_Ignorable_Code_Point}\ufe00-\ufe0f]/u.test(JSON.stringify([p.toolName, p.input, whole])));

/** the files that a step changes, each by the path it is named by and by its real one, the new names of moved ones too: 'none' of them is guarded · 'guarded' · null: not known */
const guarded = (parts) => parts.some((s) => GUARDED.includes(String(s).toLowerCase()));
const filesOf = (files) => (!Array.isArray(files) || !files.length || !files.every((f) => typeof f === 'string' && f.startsWith('/')) ? null : files.some((f) => guarded(f.split('/'))) ? 'guarded' : 'none');

/** the programs whose row in the table of modes (src/team-ceiling.js) bounds a member and gives no leave, each with why */
const NO_LEAVE = Object.freeze({ opencode: 'the row is what it does by default, which says nothing of what it does here' });
/** do these steps (src/team-ceiling.js stepsOfSession: each of them holds) let all of `free` run with nobody asked → null: not known */
const runs = (bounds, free) => (!Array.isArray(bounds) || !bounds.length || bounds.some((b) => !b || has(NO_LEAVE, b.agent)) ? null : bounds.every((b) => free.some((x) => b.free.includes(x))));

/**
 * THE VERDICT. Every fact is the hub's, and each «no» has to be handed in as `false`.
 *   `team`, `here`   the record and the list of the team that the member is of; null: of none        `asker`   its key        `program`   which one runs there
 *   `permission`     what its program asks, as the hub has it        `whole`   that request in words, as the lead would read it        `own`   is a tool of VibeSpace's own in it, wherever in the line
 *   `files`          of a step that changes files: all of them (filesOf). The hub hands in none yet, so every such step is the person's by its own name, `changes_files`        `mine`   the member's own steps (stepsOfSession)        `away`   is one of the two on another machine        `saidNo`   did the person say no to this member in this turn, or ever to this very step (`matterOf`)        `held`   did the person put this member on hold        `secret`   is something in that request masked where another conversation reads it: then the lead would judge what it does not see
 *   `paths`          of a step that runs: what its program stopped for, and what else its line names, looked up (src/server/team-line-read.js touches) → { guarded: its line names one of GUARDED, or a path of it is or lies in one, or in one of PLACES; null: not all of it could be looked up, known: where its program stopped, or what it reads outside, is a path that can be told }. That last one is asked for where its program stopped for a path or for the folder (`OUTSIDE`) alone; a line that names no path has nothing to tell
 *   `ruled`          does a rule «ask me first» of the person's, in any file of settings that counts there, speak of any part of this step        `plans`   is the member in a plan
 *   `lead`           { runs, limited, terminal, plans: it is in a plan now, lacks: it was refused that tool, or its program has none such, bounds } of whoever leads
 * → null: it is the person's as ever, of no team · { with: 'lead', lead } · { with: 'person', lead, why }
 */
function goesTo({ team = null, here = [], asker, program = null, permission = null, whole = '', own = null, mine = null, lead = null, away = null, saidNo = null, held = null, secret = null, ruled = null, plans = null, files = null, paths = null } = {}) {
  if (!team) return null; const s = RIGHTS.standing(team, here), me = s.at(asker); if (!me || me === s.lead) return null;
  const person = (why) => ({ with: 'person', lead: s.lead || null, why }), p = permission || {}, l = lead || {}, word = needOf(program, p);
  if (!team.limits || team.limits.alone !== 'lead') return person('asks_each'); if (s.has(me, 'ask')) return person('by_right'); if (!s.lead) return person('nobody_leads');
  if (!word) return person('not_listed'); if (away !== false) return person(away === true ? 'other_machine' : 'not_known'); if (saidNo !== false) return person(saidNo === true ? 'person_said_no' : 'not_known'); if (held !== false) return person(held === true ? 'held' : 'not_known');
  if (own !== false) return person(own === true ? 'of_vibespace' : 'not_known'); const more = saysMore(program, p, word); if (more) return person(more);
  if (unseen(p, whole, word)) return person('hidden'); if (!String(whole).trim() || ENC.encode(String(whole)).length > WHOLE_MAX) return person('too_long'); if (secret !== false) return person(secret === true ? 'secret' : 'not_known');
  if (word === 'words' && ((p.questions || []).length !== 1 || p.questions.some((q) => !q || q.isSecret || q.secret))) return person('many_questions');
  if (word === 'file' && filesOf(files) !== 'none') return person(filesOf(files) === 'guarded' ? 'guarded_file' : 'changes_files');
  if (word === 'step') { if (!paths || paths.guarded !== false) return person(paths && paths.guarded ? 'guarded_file' : 'not_known'); const stopped = p.asked.fields.includes('blocked_path'); if ((stopped && !(p.asked.paths || []).length) || (paths.known !== true && (stopped || p.asked.why === OUTSIDE))) return person('not_known'); }
  const deaf = TQ.cannotHear(lead, true); if (deaf) return person(deaf); if (l.limited !== false || l.terminal !== false) return person('not_known');   // (its member stands still, so it is as an urgent question: whoever is in a terminal cannot be woken for it)
  if (word === 'words') return { with: 'lead', lead: s.lead };
  if (l.plans !== false) return person(l.plans === true ? 'lead_plans' : 'not_known'); if (l.lacks !== false) return person(l.lacks === true ? 'lead_lacks_tool' : 'not_known');
  if (ruled !== false) return person(ruled === true ? 'ruled' : 'not_known'); if (plans !== false) return person(plans === true ? 'member_plans' : 'not_known');
  const allTheSame = runs(mine, word === 'file' ? ['all', 'edit'] : ['all']); if (allTheSame !== false) return person(allTheSame ? 'asked_always' : 'not_known');
  const may = runs(l.bounds, ['all']); return may ? { with: 'lead', lead: s.lead } : person(may === null ? 'not_known' : 'lead_asks_too');
}
/** ONE AND THE SAME STEP, asked for again: what it is, without the ids and the words that differ from one ask to the next. Kept of what the person refused */
const matterOf = (permission) => { const p = permission || {}, { description, reason, ...input } = p.input && typeof p.input === 'object' ? p.input : {}, flat = (x) => (Array.isArray(x) ? x.map(flat) : x && typeof x === 'object' ? Object.keys(x).sort().map((k) => [k, flat(x[k])]) : x); return JSON.stringify([p.toolName || null, p.method || null, flat(input), (p.questions || []).map((q) => (q && q.question) || null)]); };   // eslint-disable-line no-unused-vars
/**
 * …AND AS IT WAITS, and once more at the moment the lead answers: what stood then is judged anew by what stands now → null: it stays · { why }.
 *   `now`: the verdict of this moment · `lies`: { with, lead, since } · `ended`: the lead's turn that was begun for it, or that had it, is over · `at`: the hour
 */
function movesOn({ lies, now = null, ended = false, at, same = (a, b) => a === b } = {}) {
  if (!lies || lies.with !== 'lead') return null; if (!now) return { why: 'left_team' }; if (now.with !== 'lead') return { why: now.why };
  if (!same(now.lead, lies.lead)) return { why: 'nobody_leads' };   // (another one leads by now: its member has waited long enough)
  return ended ? { why: 'lead_ended' } : !(at - lies.since < WAIT_MS) ? { why: 'not_answered' } : null;   // (an hour that is not known is no reason to go on waiting)
}
/** MAY `by` ANSWER IT NOW → { ok: true } | { ok: false, code }: it still leads that team, it still would do that itself, and the member still asks for the very same (`mark`: over all of the request as its program sent it) */
function mayAnswer({ lies, by, now = null, mark = null, same = (a, b) => a === b, yes = true } = {}) {
  const no = (code) => ({ ok: false, code }); if (!lies) return no('no_question'); if (!lies.mark || lies.mark !== mark) return no('asks_other'); if (!now || !same(now.lead, by)) return no('not_lead');
  if (lies.with !== 'lead') return no('with_the_user'); return yes && now.with !== 'lead' ? no(now.why) : { ok: true };
}

module.exports = { WHYS, WHOLE_MAX, WAIT_MS, LIST, GUARDED, PLACES, READS, guarded, goesTo, matterOf, movesOn, mayAnswer };
