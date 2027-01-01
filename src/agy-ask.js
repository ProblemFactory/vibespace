'use strict';
/**
 * ANTIGRAVITY ASKS, AND IT WAITS FOR THE PERSON (the owner, r19884 / r19885). In a stream its question tool comes back at once with an empty answer, and it goes on as if somebody had chosen. Its own hook in front of a tool
 * (`PreToolUse`, antigravity.google/docs/hooks, read 1 January 2027) is asked first and may take its time: ours holds the question (data/bin/vibespace-agy-ask.mjs) till the conversation's wrapper (data/bin/agy-wrapper.js) has the
 * person's answer from the same question card that every other program's question has, and hands it to the model as the reason why the tool itself did not run. PURE: what is registered, how a question is read, and the words that go back.
 *   ownCall(call)              may this command of its run with nobody asked: a plain call of a tool of ours, but for one where the hub's own door counts on the program's asking (THEIRS)
 *   HOOK                       our one entry of `~/.gemini/config/hooks.json`, by its name; written by src/harness-config.js
 *   formOf(args)               → a form of src/acp-form.js { message, questions, fields }, `odd`: nothing we know in it, so the person is asked by what it sent, word for word. Never nothing
 *   isAskStep(s), askedIn(s)   a step of its stream: is it that tool's, and what does it ask
 *   answered / closed / later  what the model reads
 * ITS FORM, by that page and as 1.6.4 sends it (scripts/fixtures/antigravity-hook-1.6.4.json): `questions`: a list of { question, options: [a word, …], is_multi_select }. Another build may spell it otherwise, so it is read loosely: a name in any spelling, one question or several, a choice as a word or as an object.
 */
const FORM = require('./acp-form.js'), { oneOwnCall } = require('./agent-tool-rules.js'), { hiddenCharsOf } = require('./helper-ask.js');
const { TOOL, ENV, SCRIPT, HOLD_S, RUN, OWN, HOOK } = require('./harnesses/antigravity-hook.js');
/** ONE IS LEFT TO THE PROGRAM: a storage's own commands, a download among them. The hub's door keeps such a one in the conversation's folder where nobody was asked; for Antigravity's asking modes it does not, for there the program itself answers for EACH command (src/backend-caps.js AGY_MODE_REACH, `every`),
 *  and a yes of ours would be nobody's: a file of another project could be written over unseen. So it is skipped as ever, and its card asks. scripts/test-mode-reach.mjs holds the two tables to each other */
const THEIRS = Object.freeze(['vibespace-channels api']), theirs = (line) => THEIRS.some((c) => line === c || line.startsWith(`${c} `));
/** what such a call may bring along: the line, how long it is waited for, and the program's own words about it. Anything else is not plain */
const RUN_ARGS = new Set(['CommandLine', 'WaitMsBeforeAsync', 'NotificationTimeoutSeconds', 'BypassSandbox', 'toolSummary', 'toolAction', 'Cwd']);
function ownCall(call) { const c = obj(call), a = c && c.name === RUN ? obj(c.args) : null; return !!a && Object.keys(a).every((k) => RUN_ARGS.has(k)) && !hiddenCharsOf(a).length && oneOwnCall(a.CommandLine, theirs); }   // (a sign that nobody sees on a card: as the hub's own yes for Claude looks, src/server/bypass-auto-allow.js)

const TEXT_MAX = 2000, obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null), plain = (k) => String(k).toLowerCase().replace(/[^a-z]/g, '');
const text = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' || typeof v === 'boolean' ? String(v) : '');
/** the first of `names` that the object has, in whichever spelling */
function of(o, names) { for (const n of names) for (const k of Object.keys(o)) if (plain(k) === n && o[k] != null) return o[k]; return undefined; }
const unpacked = (v) => { if (typeof v !== 'string' || !/^\s*[[{]/.test(v)) return v; try { return JSON.parse(v); } catch { return v; } };
const ASKS = ['question', 'text', 'prompt', 'title', 'message'], CHOICES = ['options', 'choices', 'answers'], SAYS = ['label', 'text', 'title', 'value', 'name', 'option', 'id'];
/** → { question, header, many, options: [{ label, description }] } or null: it asks nothing that we can read */
function one(v) {
  const o = obj(v); if (!o) { const q = text(v); return q ? { question: q, header: '', many: false, options: [] } : null; }
  const q = text(of(o, ASKS)); if (!q) return null; const list = unpacked(of(o, CHOICES)), raw = Array.isArray(list) ? list : obj(list) ? Object.values(list) : [];
  const options = raw.map((c) => { const x = obj(c); return x ? { label: text(of(x, SAYS)), description: text(of(x, ['description', 'detail', 'details'])) } : { label: text(c), description: '' }; });
  if (options.some((c) => !c.label)) return null; const many = of(o, ['ismultiselect', 'multiselect', 'allowmultiple', 'multiple', 'multi']);
  return { question: q, header: text(of(o, ['header'])), many: many === true || many === 'true', options };
}
/** ALL OF THEM OR NONE: one that cannot be read would be left out in silence */
function listOf(args) {
  const v = unpacked(args), o = obj(v), inner = o ? unpacked(of(o, ['questions'])) : undefined, list = Array.isArray(v) ? v : Array.isArray(inner) ? inner : inner !== undefined ? [inner] : v == null ? [] : [v];
  const asked = list.map(one); return asked.length && asked.every(Boolean) ? asked : null;
}
/** …in the form that our card draws, a text of one's own beside each choice, as its own terminal offers one */
function formOf(args) {
  const asked = listOf(args), props = {};
  for (const [i, q] of (asked || []).entries()) {
    const choices = q.options.map((c) => ({ const: c.label, title: c.label, description: c.description })), base = { description: q.question, ...(q.header ? { title: q.header } : {}) };
    props[`q${i}`] = !choices.length ? { type: 'string', ...base } : q.many ? { type: 'array', ...base, items: { oneOf: choices } } : { type: 'string', ...base, oneOf: choices }; if (choices.length) props[`q${i}_custom`] = { type: 'string' };
  }
  const form = asked ? FORM.formOf({ requestedSchema: { type: 'object', properties: props, required: Object.keys(props) } }) : { no: 'its form' }; if (!form.no) return form;
  const sent = typeof args === 'string' ? args : JSON.stringify(args === undefined ? null : args);   // (a form we do not know, or one too long for a card: the person reads what was sent, and answers in their own words)
  return { ...FORM.formOf({ requestedSchema: { type: 'object', properties: { q0: { type: 'string', description: sent.trim().slice(0, TEXT_MAX) || '?' } }, required: ['q0'] } }), odd: true };
}

/** is this step of its stream one of that tool? By whichever field names it: nobody has recorded one of a program that held it back */
const isAskStep = (s) => [s && s.step_type, s && s.tool_name, s && s.tool_info && s.tool_info.name].some((n) => typeof n === 'string' && ['askquestion', 'askuserquestion', 'userquestion', 'askuser'].includes(plain(n)));
/** …what it asks, in one line, or '': the stream does not say */
function askedIn(s) {
  const places = [s && s.tool_info && s.tool_info.parameters, ...Object.values(obj(s) || {}).filter((v) => obj(v) && of(v, ['questions']) !== undefined)];
  for (const p of places) { const l = p == null ? null : listOf(p); if (l) return l.map((q) => q.question + (q.options.length ? ` (${q.options.map((c) => c.label).join(' / ')})` : '')).join(' · ').slice(0, 600); } return '';
}

/** WHAT THE MODEL READS. English, as all that a program reads of ours; the questions and the answers in the words they were written in. What was left open is said to be open: nobody chose */
const pairs = (form, said) => form.questions.map(({ question }) => `Question: ${question}\nAnswer: ${said && said[question] ? said[question] : '(left open: do not choose for them)'}`).join('\n\n');   // ui-words: read by a program
const answered = (form, said) => `The user has answered your question, so the tool itself did not run and does not have to.\n\n${pairs(form, said)}\n\nGo on with that. Do not ask the same again.`;   // ui-words: read by a program
const closed = () => 'The user closed your question without an answer. Do not choose for them, and do not ask the same again. Go on only with what does not depend on it, and say in your reply what you still need to know.';   // ui-words: read by a program
/** …as a message of its own: the answer came once the program had stopped waiting for it */
const later = (form, said) => `The user has now answered the question that you asked before.\n\n${pairs(form, said)}\n\nGo on with that.`;   // ui-words: read by a program

module.exports = { TOOL, ENV, SCRIPT, HOLD_S, HOOK, OWN, ownCall, formOf, isAskStep, askedIn, answered, closed, later };
