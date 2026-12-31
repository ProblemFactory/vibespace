'use strict';
/**
 * THE FORM AN AGENT ASKS BY, AS A QUESTION CARD (主开发 r19496; the Agent Client Protocol's `elicitation/create`, mode `form`; read at agentclientprotocol.com/rfds/elicitation and measured at
 * OpenCode 2.7.0). An agent asks a client that says it can draw a form; one that cannot is told nobody will answer, and the agent goes on by itself. The chat has a question card already
 * (Claude's, Codex's), so a form becomes its questions and the answers become the form's content again.
 *   formOf(params)            → { message, questions, fields } | { no: what of it the card cannot draw }. THE WHOLE FORM OR NONE: a part left out in silence would be an answer nobody gave
 *   contentOf(form, answers)  → { content, said, wrong, needs }: `answers` = the card's (by the text of each question). WHAT THE PERSON DID NOT ANSWER IS NOT IN IT, with its default neither; `wrong` = the
 *                               answers that are none for their field (a word where a number is asked, a text too long for it), by the question's text: nothing is sent then; `needs` = what would fit each of them (needOf)
 *   needText(need)            → that in English; the page has it in its reader's language (src/lib/notice-words.js)
 * A schema is a flat object of fields: a text; a number; yes or no; one of several (`enum`, or `oneOf` of {const, title}); some of several (an array of those). A text field `<name>_custom` beside a
 * choice is that choice's «or type your own» (OpenCode's spelling). PURE; the wrapper (data/bin/acp-wrapper.js) loads it.
 */
const FIELDS_MAX = 24, CHOICES_MAX = 60, TEXT_MAX = 2000;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null), text = (v) => (typeof v === 'string' ? v.trim().slice(0, TEXT_MAX) : '');
/** the choices of a field → [{ value, label, description }], null: it names none, false: one of them cannot be drawn */
function choicesOf(p) {
  const titled = Array.isArray(p.oneOf) ? p.oneOf : Array.isArray(p.anyOf) ? p.anyOf : null, list = titled ? titled.map((o) => ({ value: obj(o) ? o.const : undefined, label: text(obj(o) && o.title), description: text(obj(o) && o.description) })) : Array.isArray(p.enum) ? p.enum.map((v) => ({ value: v, label: '', description: '' })) : null;
  if (!list) return null;
  if (!list.length || list.length > CHOICES_MAX || list.some((c) => !['string', 'number'].includes(typeof c.value))) return false;
  const seen = new Set(); return list.map((c) => { const plain = c.label || String(c.value).trim() || '""'; let label = seen.has(plain) ? `${plain} (${c.value})` : plain; for (let i = 2; seen.has(label); i++) label = `${plain} (${i})`; seen.add(label); return { ...c, label }; });   // (an answer comes without blanks at its ends)
}
/** SOME OF SEVERAL TRAVEL AS ONE TEXT, «a, b». A choice that holds a comma itself could be read there as two others («a, b» beside «a» and «b»): one that others can end and begin inside of is put in quotes, and the text has one reading */
function apart(choices) {
  const all = choices.map((c) => c.label.split(', ')), eq = (x, y) => x.length > 0 && x.join(', ') === y.join(', ');
  const split = (me) => me.some((_, i) => i > 0 && all.some((o) => o !== me && eq(o.slice(-i), me.slice(0, i).slice(-o.length))) && all.some((o) => o !== me && eq(o.slice(0, me.length - i), me.slice(i, i + o.length))));
  return choices.map((c, k) => (split(all[k]) ? { ...c, label: `«${c.label}»` } : c));
}
function formOf(params) {
  const s = obj(params && params.requestedSchema), props = obj(s && s.properties), names = props ? Object.keys(props) : [];
  if (!s || (s.type !== undefined && s.type !== 'object') || !props || !names.length) return { no: 'no fields' };   // (fields alone say that it is an object)
  if (names.length > FIELDS_MAX) return { no: `${names.length} fields` };
  const must = new Set(Array.isArray(s.required) ? s.required : []), questions = [], fields = [], used = new Set();
  const ownText = (n) => { const base = n.endsWith('_custom') ? n.slice(0, -7) : '', b = base && obj(props[base]); return !!b && obj(props[n]) && props[n].type === 'string' && !choicesOf(props[n]) && (!!choicesOf(b) || (b.type === 'array' && !!choicesOf(obj(b.items) || {}))); };
  for (const n of names) {
    if (ownText(n)) continue;
    const p = obj(props[n]) || {}, many = p.type === 'array', choices = p.type === 'boolean' ? [{ value: true, label: 'Yes', description: '' }, { value: false, label: 'No', description: '' }] : choicesOf(many ? obj(p.items) || {} : p), shown = many && choices ? apart(choices) : choices;   // ui-words: the two words of a yes or no as they travel to and fro; the card says them in its page's language (`yesNo`)
    if (choices === false || (many && !choices) || (!choices && !['string', 'number', 'integer'].includes(p.type))) return { no: `the field «${(text(p.title) || n).slice(0, 80)}»` };
    const custom = choices && ownText(`${n}_custom`) ? `${n}_custom` : null; let q = text(p.description) || text(p.title) || n; for (let i = 2, one = q; used.has(q); i++) q = `${one} (${i})`; used.add(q);
    const header = text(p.description) && text(p.title) && text(p.title) !== text(p.description) ? text(p.title).slice(0, 60) : '';
    questions.push({ question: q, header, multiSelect: many, options: (shown || []).map(({ label, description }) => ({ label, description })), ...(p.type === 'boolean' ? { yesNo: true } : {}), ...(choices && !custom ? { choicesOnly: true } : {}), ...(must.has(n) || (custom && must.has(custom)) ? {} : { optional: true }) });
    const bound = (k) => (Number.isFinite(p[k]) ? p[k] : null), [lo, hi] = many ? ['minItems', 'maxItems'] : p.type === 'string' ? ['minLength', 'maxLength'] : ['minimum', 'maximum'];
    fields.push({ name: n, custom, question: q, type: many ? 'array' : p.type, choices: shown, min: bound(lo), max: bound(hi) });   // (a `pattern` or a `format` is the agent's to look at)
  }
  return { message: text(params.message), questions, fields };
}
/** the labels a joined answer holds, in the form's order, or null: some piece of it is none of them (a label may hold a comma itself) */
function labelsIn(joined, choices) {
  let rest = joined; const got = new Set(), byLength = [...choices].sort((a, b) => b.label.length - a.label.length);
  while (rest) { const c = byLength.find((x) => rest === x.label || rest.startsWith(`${x.label}, `)); if (!c) return null; got.add(c); rest = rest === c.label ? '' : rest.slice(c.label.length + 2); }
  return choices.filter((c) => got.has(c));
}
/** what a field takes → { kind, range }: a whole number, a number, a text of so many letters, so many of its choices, or one of them; `range`: '4', '1–9', '≥ 1', '≤ 9', or '' */
function needOf(f) {
  const range = f.min !== null && f.max !== null ? (f.min === f.max ? `${f.min}` : `${f.min}–${f.max}`) : f.min !== null ? `≥ ${f.min}` : f.max !== null ? `≤ ${f.max}` : '';
  return f.choices ? (f.type === 'array' && range ? { kind: 'picks', range } : { kind: 'choice', range: '' }) : { kind: f.type === 'string' ? 'text' : f.type, range };
}
const needText = ({ kind, range = '' } = {}) => ({ integer: `a whole number${range && ` (${range})`}`, number: `a number${range && ` (${range})`}`, text: `${range} characters`, picks: `${range} of the choices`, choice: 'one of the choices' })[kind] || '';
function contentOf(form, answers) {
  const content = Object.create(null), said = Object.create(null), wrong = [], needs = [], given = obj(answers) || {}, fits = (f, n) => (f.min === null || n >= f.min) && (f.max === null || n <= f.max);
  for (const f of form.fields) {
    const a = Object.prototype.hasOwnProperty.call(given, f.question) ? given[f.question] : null, v = Array.isArray(a) ? a.map(String).join(', ') : a == null ? '' : String(a).trim(); if (!v) continue;
    const put = (name, value) => { content[name] = value; said[f.question] = v; }, no = () => { wrong.push(f.question); needs.push(needOf(f)); };
    if (f.choices) {
      const got = f.type === 'array' ? labelsIn(v, f.choices) : (f.choices.filter((c) => c.label === v).slice(0, 1));
      if (got && got.length && (f.type !== 'array' || fits(f, got.length))) put(f.name, f.type === 'array' ? got.map((c) => c.value) : got[0].value); else if (f.custom && !(got && got.length)) put(f.custom, v); else no();
    } else if (f.type === 'string') { if (fits(f, v.length)) put(f.name, v); else no(); }
    else { const n = Number(v); if (!Number.isFinite(n) || (f.type === 'integer' && !Number.isInteger(n)) || !fits(f, n)) no(); else put(f.name, n); }
  }
  return { content, said, wrong, needs };
}

module.exports = { formOf, contentOf, labelsIn, needText };
