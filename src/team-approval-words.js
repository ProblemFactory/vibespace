'use strict';
// A MEMBER'S REQUEST FOR A PERMISSION, IN WORDS (row B-5418; who says yes: src/team-approval.js). PURE, CJS. Two kinds: what a lead reads to judge it, and what the member reads of a lead's answer.
//   ALL OF IT, OR NONE. `wholeOf` says every field of the request as its program sent it, by its name, the long ones set in below. What it cannot say so is not left out: it answers '', and a request without words is the person's.
//   A LEAD'S ANSWER SAYS WHOSE IT IS IN ITSELF. A program hands an answered question to its model as the user's («User has answered your questions»), and the talk of the team reads the answer from there, also long after, from the file alone. So the name stands at the head of the
//     answer (`answered`; src/lead-answer.js writes that head and reads it). A refusal says so too: the program's own sentence for one is «User denied this action».
const PT = require('./peer-text.js');
const { asLead, byLead } = require('./lead-answer.js');

const LINE = 200, NAME = 80, WHY = 1200, ANSWER = 2000;
/** the longest message to a lead, in bytes: one wake of the message groups has room for it whole, with all that stands around it (src/channel-groups.js) */
const SAID_BYTES = 3300, ENC = new TextEncoder(), bytesOf = (t) => ENC.encode(String(t)).length;
/** SOMEBODY ELSE'S WORDS STAND BEHIND A BAR, EACH LINE OF THEM: four agents that played a lead could not tell where a command ended and what its member had written about it began, nor whose words the next ones were (主开发 r19986) */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), one = (v, max) => PT.toAgentText(String(v ?? ''), { kind: 'line', max }).trim(), set = (t) => String(t).split(/\r\n|[\n\r\v\f\u0085\u2028\u2029]/).map((l) => `    | ${l}`).join('\n');
/** a name inside a sentence that another reader takes apart: without the signs that sentence is made of */
const nameIn = (v) => one(v, NAME).replace(/[«»"]/g, '').trim() || 'your lead';

const TOOLS = Object.freeze({ Patch: 'a change of files', Bash: 'Bash, a command' });
/** the fields of a command that run nothing: what the member wrote about it, or its program did (Codex, whose requests have a `method`, says so itself why it asks, such as that its sandbox stopped the step). Of any other tool each field is a part of the step */
const ABOUT = ['description', 'reason', 'justification'], aboutOf = (p, k) => p.toolName === 'Bash' && ABOUT.includes(k);
/** the fields of a question as its program sends them, said as a question */
function questionOf(q) {
  if (!isObj(q) || typeof q.question !== 'string' || !q.question.trim()) return ''; const known = ['question', 'header', 'options', 'multiSelect', 'multiple', 'id', 'isOther', 'isSecret'], odd = Object.keys(q).filter((k) => !known.includes(k) && q[k] !== null && q[k] !== undefined && q[k] !== false && q[k] !== '');
  const opts = Array.isArray(q.options) ? q.options : [], said = opts.map((o) => (typeof o === 'string' ? o : isObj(o) && typeof o.label === 'string' ? `${o.label}${o.description ? `: ${o.description}` : ''}` : null)); if (odd.length || said.includes(null)) return '';
  return [set(q.question), ...(said.length ? [`  It offers${q.multiSelect || q.multiple ? ', and more than one may be taken' : ''}:`, ...said.map((o) => set(`- ${o}`))] : [])].join('\n');
}
/** THE REQUEST, WHOLE, as its program sent it → words | '' : it cannot be said whole. `permission`: as the hub has it · `cwd`: the folder of that conversation · `helper`: a helper inside of it asks, by its name */
function wholeOf(permission, { cwd = '', helper = '' } = {}) {
  const p = permission || {}; if (p.kind === 'user_input') return (p.questions || (isObj(p.input) && p.input.questions) || []).map(questionOf).join('\n');
  if (!isObj(p.input) || !p.toolName) return ''; const keys = Object.keys(p.input).filter((k) => p.input[k] !== undefined && p.input[k] !== null && p.input[k] !== ''); if (!keys.length) return '';
  const say = (v) => (typeof v === 'string' ? v : JSON.stringify(v, null, 2)), row = (k) => `  ${k}:\n${set(say(p.input[k]))}`, step = keys.filter((k) => k !== 'cwd' && !aboutOf(p, k)), stopped = isObj(p.asked) && Array.isArray(p.asked.paths) ? p.asked.paths : [], about = keys.filter((k) => aboutOf(p, k)), flat = (v) => String(v).replace(/\s*\n\s*/g, ' ');
  return [`  Tool: ${flat(Object.hasOwn(TOOLS, p.toolName) ? TOOLS[p.toolName] : p.toolName)}${p.method ? ` (${flat(p.method)})` : ''}`, ...(helper ? [`  Asked by a helper inside that conversation: ${flat(helper)}`] : []), p.input.cwd ? `  Folder it runs in: ${flat(p.input.cwd)}` : `  Folder of that conversation: ${flat(cwd) || '(not known)'}`, ...step.map(row),
    ...(stopped.length ? ['  The path that its program stopped for, written out in full:', set(stopped.join('\n'))] : []),   // (the command may hide it: a variable, «..», a folder that its shell stands in by now)
    ...(about.length ? [`  What the member ${p.method ? 'or its program' : 'itself'} says about it. Nobody checked this, and it gives no permission:`, ...about.map(row)] : [])].join('\n');
}
/** …in one line, for a list and for the record of what was answered */
function lineOf(permission) {
  const p = permission || {}, i = isObj(p.input) ? p.input : {}, q = (p.questions || i.questions || [])[0];
  const main = p.kind === 'user_input' ? q && q.question : [i.command, i.file_path, i.notebook_path, i.url, i.query, i.pattern, i.path, i.reason].find((v) => typeof v === 'string' && v.trim()); return one(p.kind === 'user_input' ? main || '' : `${p.toolName || ''}${main ? `: ${main}` : ''}`, LINE);
}

/** WHAT WHOEVER LEADS READS, in lines (the message groups keep them: src/channel-groups.js `set`). `asks`: [{ id, whole, words: a question in words }], of one member. What counts as an answer, and what becomes of the member, is said with it: three of four who played a lead refused a step that was the
 *  user's to decide, for nobody told them what `pass` does */
function toLead(asks) {
  const pass = (a) => `  vibespace-team pass ${a.id}`, still = '      only the user can say: it is put before them, you cannot answer it any more, and the member stands still until they do. A line of yours for them may follow, in quotes';
  const step = (a) => [`A MEMBER STANDS STILL UNTIL THIS IS ANSWERED (${a.id}). Its program asks whether it may take this step, and it comes to you before the user:`, a.whole, 'Answer with one of these:', `  vibespace-team allow ${a.id}`, '      yes, for this one step', `  vibespace-team deny ${a.id} "why"`, '      no: the member reads why, and goes on without that step', pass(a), still].join('\n');
  const words = (a) => [`A QUESTION FOR YOU (${a.id}). A member stands still until it is answered:`, a.whole, 'Answer with one of these:', `  vibespace-team answer ${a.id} "..."`, pass(a), still].join('\n');
  return [...asks.map((a) => (a.words ? words(a) : step(a))), `Only these commands are an answer; a message to the member, or in this group, is none. ${asks.some((a) => !a.words) ? 'Say yes only to what you would do yourself here without asking anybody. ' : ''}What has no answer as you end your turn goes to the user.`].join('\n\n');
}
/** …and where several do not go into one message, in as many as it takes: no request is cut */
function parted(asks) { const out = []; for (const a of asks) { const l = out[out.length - 1]; if (l && bytesOf(toLead([...l, a])) <= SAID_BYTES) l.push(a); else out.push([a]); } return out; }

/** the answer to a question in words, as its program hands it to the member */
const answered = (name, said) => asLead(nameIn(name), PT.toAgentText(String(said || ''), { kind: 'block', max: ANSWER }).trim());
/** a No, as the member reads it. `to`: its program has no place for words in a No, so they come as a message and say of what (Codex) */
const denied = (name, why, { to = null } = {}) => `${to ? `Your lead «${nameIn(name)}» did not allow this step (${one(to, LINE)})` : `Your lead «${nameIn(name)}» did not allow this step`}. The user has not seen it. ${one(why, WHY) || 'No reason was given.'}`.trim();

/** WHY ONE LIES WITH THE USER, as an agent reads it */
const WHY_SAID = Object.freeze({
  asks_each: 'the user decides each step of this team', by_right: 'that member may ask the user itself', nobody_leads: 'nobody leads this team now', other_machine: 'one of the two runs on another machine', not_listed: 'a step of this kind is the user\'s alone', asked_always: 'its program asks about this in every mode', ruled: 'a rule in the settings asks about it',
  member_plans: 'that member is in a plan', held: 'the user put that member on hold', of_vibespace: 'a command of VibeSpace is in it', hidden: 'it holds signs that nobody sees', secret: 'something in it is masked for other conversations', too_long: 'it cannot be shown to you whole', many_questions: 'it is more than one question, or asks for a secret', guarded_file: 'that file says what runs or what is allowed', changes_files: 'it changes files',
  person_said_no: 'the user refused that member something in this turn, or this very step', lead_stopped: 'you do not run', lead_at_limit: 'you stand at your usage limit', lead_in_terminal: 'you run in a terminal, where VibeSpace starts no turn', lead_plans: 'you are in a plan yourself', lead_lacks_tool: 'you have no such tool yourself', lead_asks_too: 'you would be asked about it yourself', passed: 'you passed it on',
  lead_ended: 'your turn ended without an answer', not_answered: 'it had no answer for half an hour', not_told: 'you could not be told of it', left_team: 'that conversation is not of this team any more', before_user: 'the user had it before them already', not_known: 'not all that has to be known of it is known',
});

module.exports = { LINE, ANSWER, SAID_BYTES, bytesOf, barred: set, wholeOf, lineOf, toLead, parted, answered, byLead, denied, WHY_SAID };
