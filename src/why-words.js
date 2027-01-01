'use strict';
// WHERE A RIGHT COMES FROM, IN PLAIN ENGLISH (src/server/why.js asks, the book of decisions answers: src/trail.js) — PURE. For an agent's reader; a page has its own words. One step of the way back is one sentence, with its time and what it changed from what
// to what beside it. WHO IS CALLED WHAT is the caller's (`call(id, name)` a conversation, `group(id)` a Task Group): whoever asks may not know everybody. The person is «the user», and never the device. What no line says is said as that, in one of the sentences of NONE.
const { valueSaid, SAID: VALUE_SAID } = require('./team-values.js');
const PAY = require('./team-pay.js');
const { partsOf, idsIn, K, RULES, TEAM_HEADS } = require('./trail.js');
const { DOES } = require('./team-rights.js');

/** what is said where no line says it, closed. `{who}`: whom the answer is about, with «are not» or «is not» */
const NONE = Object.freeze({
  line: 'no line of this record says by whom',
  changed: 'changed since, and no line says by whom',
  unsaid: 'it lets that one in no more, and no line of this record says why',
  unbegun: 'this record has not begun for that yet: ask again in a moment',
  groups: 'who let it manage Task Groups is not recorded yet',
  team: 'by which right in its team it did that is not recorded',
  right: 'by which right it did that is not recorded yet',
  start: 'by the start in that group: its place on the list is written with its first message',
  giver: 'where whoever shared it has it from cannot be told now',
  'giver-lost': 'whoever shared it may not use it any more',
  'giver-gone': 'whoever shared it is not in that team any more, or may share nothing',
  'not-lead': '{who} the lead of that team now',
  over: 'its time is over',
  alone: 'whoever that is over is in the team no more, or leads it now',
  out: 'whoever is left out by name has it by no other road',
  'too-deep': 'and so on, for more than twelve steps',
  circle: 'and so on in a circle: each of them leans on the other',
});
const IN = { conversation: (r) => ({ kind: 'conversation', id: r }), member: (r) => { const [team, id, from] = r.split(' '); return { kind: 'member', team, id, from }; }, group: (r) => ({ kind: 'group', id: r.replace(/ .*$/, '') }), post: (r) => ({ kind: 'post', team: r }) };
/** a principal of a key of the grants → { kind, … } */
function whomOf(who) { const i = String(who).indexOf(':'), head = i < 0 ? String(who) : who.slice(0, i); return Object.prototype.hasOwnProperty.call(IN, head) ? IN[head](who.slice(i + 1)) : { kind: head === 'everyone' ? 'everyone' : 'other' }; }

/** whoever acted, as a reader knows it */
const actorOf = (by, call) => (by.kind === 'person' ? 'the user' : by.kind === 'agent' ? call(by.id, by.name) : by.kind === 'key' ? 'an automation key' : by.kind === 'hub' ? 'VibeSpace' : by.kind === 'program' ? 'its agent program' : 'somebody no record names');
/** a Task Group in a sentence: «the Task Group "Harbour works"», or what whoever asks may be told of it */
const theGroup = (group, id) => { const n = group(id); return n.startsWith('"') ? `the Task Group ${n}` : n; };
/** WHAT WAS DECIDED INSIDE A TEAM (src/trail-team.js has the keys). `T`: that team as a reader knows it */
function inTeam(line, set, { call, A, T, label: nameOf = (id) => `a label (${id})`, titled = () => true }) {
  const l = String(set.k).split('|'), head = l[0], to = set.to, had = set.from, X = () => call(l[2]), rest = (n) => l.slice(n).join('|'), label = (id) => { const n = nameOf(id, l[1]); return n.startsWith('"') || n.startsWith('a label (') ? `the label ${n}` : n; };
  if (head === 'team-value') {   // (src/team-values.js: where it is set, what of it, and whose word it is)
    const at = l[2], where = at === 'team' ? T : at.startsWith('label:') ? label(at.slice(6)) : call(at), what = VALUE_SAID[l[3]] || l[3], one = at !== 'team' && !at.startsWith('label:');
    return set.fell && to === null ? `${A} changed something else, and ${what} that was ${one ? 'picked for' : 'set at'} ${where} went with it` : set.fell ? `${A} changed something else, and ${what} that was ${one ? 'picked for' : 'set at'} ${where} is another one by it` : to === null ? `${A} took back ${what} that was ${one ? 'picked for' : 'set at'} ${where}` : `${A} ${one ? 'picked' : 'set'} ${what} ${one ? 'for' : 'at'} ${where}`;
  }
  if (set.fell && to === null && ['label', 'label-lead', 'under'].includes(head)) return head === 'label-lead' ? `${A} changed something else, and ${call(l[3])} ${call(l[3]) === 'you' ? 'lead' : 'leads'} ${label(l[2])} no more by it` : head === 'under' ? `${A} changed something else, and ${X()} ${X() === 'you' ? 'stand' : 'stands'} under ${label(had)} no more by it` : `${A} changed something else, and ${label(l[2])} went with it`;
  if (set.fell && to === null) {
    const led = idsIn(set.k).find((id) => line.sets.some((s) => s.k === K.lead(l[1], id) && s.to !== null)), out = idsIn(set.k).find((id) => line.sets.some((s) => s.k === K.in(l[1], id) && s.to === null)), what = head === 'lead' ? `${X()} ${X() === 'you' ? 'lead' : 'leads'} ${T} no more` : head === 'hold' ? `${X()} ${X() === 'you' ? 'are' : 'is'} on hold no more` : 'that right ended with it';
    return led ? `${A} made ${call(led)} the lead of ${T}, and ${what}` : out ? `${A} ${line.how === 'archived' ? `put ${call(out)} in the archive` : `took ${call(out)} out of ${T}`}, and ${what}` : head === 'right' ? `${A} took back what it hung on, and that right ended with it` : `${A} changed something else, and ${what}`;
  }
  // …the labels (src/team-labels.js): `label` says what one is called now, and a line of the label itself what it was called then
  if (head === 'label') {
    const name = (v) => (v && v.name && titled(l[1]) ? `the label "${v.name}"` : label(l[2])), bare = (n) => n.replace(/^the label /, '');
    return had === null ? `${A} made ${name(to)}${to.up ? ` below ${bare(label(to.up))}` : ''} in ${T}` : to === null ? `${A} took ${name(had)} out of ${T}` : had.name !== to.name ? (titled(l[1]) ? `${A} called ${name(had)} ${bare(name(to))}` : `${A} gave ${name(had)} another name`) : !!had.away !== !!to.away ? `${A} ${to.away ? 'put away' : 'brought back'} ${name(to)}` : `${A} put ${name(to)} ${to.up ? `below ${bare(label(to.up))}` : 'at the top of the team'}`;
  }
  if (head === 'label-lead') return to ? `${A} let ${call(l[3])} lead ${label(l[2])}` : `${A} let ${call(l[3])} lead ${label(l[2])} no more`;
  if (head === 'under') return to === null ? `${A} took ${X()} out from under ${label(had)}` : `${A} put ${X()} under ${label(to)}`;
  if (set.fell) return `${A} changed something else, and ${set.was ? `that right, which was over ${set.was.endsWith('|own') ? 'whom it opens itself' : 'the whole team'}, is over ${call(rest(5))} by name from then on` : 'it stayed as it was'}`;
  if (head === 'lead') return to ? `${A} made ${X()} the lead of ${T}` : `${A} took the lead of ${T} from ${X()}`;
  if (head === 'right') {
    const who = call(l[4]), over = rest(5), whom = over === 'team' ? ' everybody in the team' : over === 'own' ? ` whom ${who === 'you' ? 'you open yourself' : 'it opens itself'}` : over ? ` ${call(over)}` : '', does = `${DOES[l[2]] || l[2]}${whom}`;
    return to === null ? `${A} took it back from ${who} that ${who === 'you' ? 'you' : 'it'} may ${does}` : had === null ? `${A} let ${who} ${does}${to.pass ? ', and pass that on' : ''}` : `${A} said that ${who} may ${to.pass ? '' : 'not '}pass it on to ${does}`;
  }
  if (head === 'team-pay') { const who = l[2] === 'team' ? `whoever is in ${T}` : X(), on = 'accounts billed by use'; return to && to.none ? `${A} said that ${who} ${who === 'you' ? 'spend' : 'spends'} nothing on ${on}` : to === null ? (had && had.none ? `${A} let ${who} spend on ${on} again, as the team may` : `${A} lets ${who} spend on ${on} no more`) : had === null || had.none ? `${A} let ${who} spend on ${on}` : `${A} changed how much ${who} may spend on ${on}, or till when`; }   // (src/team-pay.js)
  if (head === 'limit') { const what = rest(2); return what === 'most' ? `${A} set how many members ${T} may have` : what === 'alone' ? `${A} set how far a member of ${T} may go by itself` : `${A} set what ${T} may use ${what.replace(/^agent:/, '')} for`; }
  if (head === 'not') { const what = rest(3); return what === 'shares' ? (to ? `${A} said that ${X()} lets nobody else use what ${X() === 'you' ? 'you have' : 'it has'}` : `${A} let ${X()} share again what ${X() === 'you' ? 'you have' : 'it has'}`) : to ? `${A} kept it from ${X()} ("not for this one")` : `${A} let ${X()} have it again`; }
  if (head === 'told') return to ? `${A} chose what ${X()} ${X() === 'you' ? 'are' : 'is'} told of the team's material` : `${A} let ${X()} be told all of the team's material`;
  if (head === 'hold') return to === null ? `${A} ended the hold on ${X()}` : had === null ? `${A} put ${X()} on hold` : `${A} changed until when ${X()} ${X() === 'you' ? 'are' : 'is'} on hold`;
  if (head === 'team-folder') return to ? `${A} let the members of ${T} work in ${rest(2)}` : `${A} let nobody more of ${T} work in ${rest(2)}`;
  return to ? `${A} let ${l[2]} be opened in ${rest(3)} with the settings that stood there` : `${A} took that back: ${l[2]} in ${rest(3)} is asked about again`;
}
/** …and what moved there, in short */
function teamChange(set, { when = null } = {}) {
  const head = partsOf(set.k).head, a = set.from, b = set.to, limit = (v) => (v && typeof v === 'object' ? 'a list' : v === null ? 'nothing' : String(v));
  if (head === 'hold') return b && b.until && when ? `until ${when(b.until)}` : b ? 'until somebody lifts it' : ''; if (head === 'told') return b ? (b.off ? 'nothing' : `${b.only} rows`) : '';
  if (head === 'team-value') { const k = String(set.k).split('|')[3], v = (x) => (x === null || x === undefined ? 'nothing' : typeof x === 'object' && !Array.isArray(x) ? `${x.only} rows` : valueSaid(k, x)); return a === null ? v(b) : `${v(a)} -> ${v(b)}`; }
  if (head === 'team-pay') { const v = (x) => (x && x.none ? 'nothing' : x ? PAY.said(x, when || undefined) : 'nothing'); return a === null ? v(b) : `${v(a)} -> ${v(b)}`; }
  return head !== 'limit' || (a && b && typeof a === 'object' && typeof b === 'object') ? null : a === null ? limit(b) : `${limit(a)} -> ${limit(b)}`;
}
/** what it did to whom. `subject`: whom the whole answer is about, as it is called · `door`: of which thing it is (the keys of another door name what they are of) · `named`: the line above has said which Task Group */
function didOf(line, set, { call, group, subject = '', door, named = false, again = false, label, titled }) {
  const p = partsOf(set.k), to = set.to !== null, A = actorOf(line.by, call), name = line.how, the = (id) => (named ? 'that group' : theGroup(group, id));
  const whom = () => { const w = whomOf(p.who); return w.kind === 'conversation' || w.kind === 'member' ? call(w.id) : w.kind === 'group' ? (the(w.id) === 'that Task Group' ? `a Task Group that ${subject === 'you' ? 'you were' : 'it was'} in` : the(w.id)) : w.kind === 'post' ? 'whoever leads the team' : 'everyone'; };
  if (p.head === 'grant') {
    const it = door === undefined || p.door === door ? 'it' : p.door === 'automation-key-use' ? 'an automation key' : `${p.door}`, shared = whomOf(p.who).kind === 'member';
    if (!to && name === 'machine-removed' && line.by.kind !== 'hub') return `${A} removed the machine it was on`;
    if (!to && name === 'left-team') return `${A} took one of the two out of the team, and what ${shared ? call(whomOf(p.who).from) : 'it'} had shared with ${whom()} ended with that`;
    if (!to) return name === 'group-deleted' && whomOf(p.who).kind === 'group' ? `${A} deleted the Task Group that had it` : `${A} took ${it} back from ${whom()}`;
    return set.from !== null ? `${A} changed ${it} for ${whom()}` : shared ? `${A} shared ${it} with ${whom()}` : `${A} gave ${it} to ${whom()}`;
  }
  if (p.head === 'except') return to ? `${A} left ${whom()} out of it` : `${A} let ${whom()} in again`;
  if (TEAM_HEADS.includes(p.head)) return inTeam(line, set, { call, A, T: the(p.a), ...(label ? { label } : {}), ...(titled ? { titled } : {}) });
  const X = () => call(p.rest), T = () => group(p.a); if (name === 'archived' && (p.head === 'in' || p.head === 'out')) return (p.head === 'in') === to ? `${A} took ${X()} out of the archive` : `${A} put ${X()} in the archive, and so out of ${T()}`;
  if (p.head === 'in') return to ? (A === X() ? `${A} joined ${T()}` : `${A} put ${X()} in ${T()}`) : `${A} took ${X()} out of ${T()}`;
  if (p.head === 'out') return to ? `${A} took ${X()} out of ${T()}` : `${A} let ${X()} into ${T()} again`;
  if (p.head === 'parent') return to ? `${A} put ${T()} under ${group(p.rest)}` : `${A} took ${T()} out from under ${group(p.rest)}`;
  if (p.head === 'folder') return to ? `${A} gave that group the folder` : `${A} took the folder from ${the(p.a)}`;
  if (p.head === 'group') { const was = set.from || {}, is = set.to || {}, old = group(p.a) === p.a && was.title ? `the Task Group "${was.title}"` : the(p.a); return !to ? `${A} deleted ${old}` : !!was.archived !== !!is.archived ? (is.archived ? `${A} put ${the(p.a)} away` : `${A} brought ${the(p.a)} back`) : `${A} changed ${the(p.a)}`; }   // (the person's page alone hears an id for what is there no more, and the title it had last)
  if (p.head === 'mode') {
    const own = call(p.a) === subject, C = call(p.a), it = own ? 'it' : C === 'you' ? 'your mode' : `the mode of ${C}`;
    if (!set.to || !set.to.mode) return `${own && C === 'you' ? 'you were' : own ? 'it was' : `${C} ${C === 'you' ? 'were' : 'was'}`} opened with no mode named, so the settings of the program say which`;
    if (name === 'ran') return `who picked it is not recorded: ${C} ran in it before, and ${A} opened ${C} in it last`; if (name === 'saved') return `who picked it is not recorded: it was kept with ${C}, and ${A} opened ${C} in it last`;   // (src/trail.js newest: where a line has who picked it, that one is told)
    if (line.by.kind === 'program') return `the agent program went into ${own ? 'it' : 'that mode'} by itself`; if (line.by.kind === 'hub') return name === 'default' ? `VibeSpace opened ${C}, in the mode that the settings give` : `VibeSpace set ${it}`;
    return name === 'card' ? `${A} accepted ${it} on a card` : name === 'plan' ? `${A} allowed a plan, and the program went on in ${own ? 'it' : 'that mode'}` : name === 'next' && !again ? `${A} set ${it} for ${C === 'you' ? 'your' : 'its'} next start` : name === 'named' ? `${A} opened ${C} in that mode` : name === 'default' ? `${A} opened ${C}, in the mode that the settings give` : `${A} ${line.by.kind === 'agent' || name === 'next' ? 'set' : 'picked'} ${it}`;
  }
  return `${A} did that`;
}
/** the word of a record from before this one → whose that was, as far as it says */
const oldWord = (said) => (/^(?:ended:)?(?:user|owner|human)\b/.test(said) ? 'the user' : /^team\b/.test(said) ? 'one of its team' : /^agent\b/.test(said) ? 'an agent' : /^start\b/.test(said) ? 'the form of a start' : said === 'place' ? 'whoever led the team then, or the user' : '');

/** what moved, in short: «draft -> send», of a list what came and what went («+ files.example.com»); none where a thing was given or taken whole */
const wordOf = (v) => (v === true ? 'yes' : v === false ? 'no' : v && typeof v === 'object' ? 'a list' : String(v)), rowOf = (x) => (x && typeof x === 'object' ? String(x.host || x.program || x.cls || (x.any ? 'any run' : 'a row')) : String(x));
function changeOf(set, belt = (t) => t, env = {}) {
  const a = set.from, b = set.to; if (TEAM_HEADS.includes(partsOf(set.k).head)) { const t = partsOf(set.k).head === 'right' ? '' : teamChange(set, env); if (t !== null) return t ? belt(t, 120) : ''; } if (partsOf(set.k).head === 'mode') return !b || !b.mode ? '' : a && a.mode ? `${belt(a.mode, 60)} -> ${belt(b.mode, 60)}` : belt(b.mode, 60); if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return '';
  const rows = (f, x, y) => { const less = (l, m) => l.filter((r) => !m.some((q) => JSON.stringify(q) === JSON.stringify(r))).map(rowOf), came = less(y, x), went = less(x, y), said = [...came.filter((w) => !went.includes(w)).map((w) => `+ ${belt(w, 60)}`), ...went.filter((w) => !came.includes(w)).map((w) => `- ${belt(w, 60)}`)]; return said.length ? said.slice(0, 8).join(', ') : `${f} changed`; };
  return Object.keys({ ...a, ...b }).filter((f) => JSON.stringify(a[f]) !== JSON.stringify(b[f])).slice(0, 4).map((f) => { if (Array.isArray(a[f]) || Array.isArray(b[f])) return rows(f, a[f] || [], b[f] || []); const x = wordOf(a[f] === undefined ? 'nothing' : a[f]), y = wordOf(b[f] === undefined ? 'nothing' : b[f]); return x === y ? `${f} changed` : `${belt(x, 60)} -> ${belt(y, 60)}`; }).join(', ');
}
/** ONE STEP AS ITS SENTENCE → { say, change?, reason? }. `day(ms)`: a date alone, `began`: when the record began for what the line is about · `about(k)`: is that step about one whose rights whoever asks may see (else who, when and whom is all it is told) */
function sentenceOf(step, env) {
  const { line, set, none } = step, belt = env.belt || ((t) => t); if (step.head) return { say: step.head }; if (!line) return { say: (NONE[none] || NONE.line).replace('{who}', env.subject === 'you' ? 'you are not' : `${env.subject || 'it'} is not`) };
  const w = line.by.kind === 'unknown' ? oldWord(String(line.by.said || '')) : '', checked = w ? `The older record says: ${w}${line.at > 0 ? `, ${env.day(line.at)}` : ''} (not checked then)` : '';
  if (line.old) return { say: `it stood already when this record began${env.began ? ` (${env.day(env.began)})` : ''}. ${checked || `Who decided it is not known${line.at > 0 ? `; it has the time ${env.day(line.at)}` : ''}`}`, whole: true };
  if (line.found) return { say: checked ? `changed by an older VibeSpace that ran in between. ${checked}` : `found so on ${env.day(line.at)}: it was changed before that, and no line says by whom`, whole: true };
  const rule = line.by.kind === 'hub' ? (['saved', 'ran'].includes(line.how) ? '' : `: ${RULES[line.by.id] || 'a rule of its own'}`) : line.by.kind === 'agent' && (line.by.job || line.by.key) ? (line.by.job ? ' (by a background job of its)' : ' (with an automation key)') : line.by.kind === 'unknown' && line.via ? ` (it came by ${belt(line.via, 60)})` : '', mine = !env.about || env.about(set.k), change = mine ? changeOf(set, belt, env) : '';
  return { say: `${didOf(line, set, { ...env, named: !!step.named, again: !!step.again })}${rule}`, ...(change ? { change } : {}), ...(line.why && mine && env.tells(line) ? { reason: belt(line.why, 200) } : {}) };
}
/** AN ANSWER ON A CARD, for good: who, for which tool and which program */
function answerOf(x, env) { const to = x.set.to || {}, tool = belted(env, to.tool || 'a tool', 80), programs = (Array.isArray(to.programs) ? to.programs : []).map((p) => `"${belted(env, p, 40)}"`).join(', '); return `${actorOf(x.line.by, env.call)}   ${to.said === 'folder' ? 'its commands and edits in that folder' : `${tool}${programs ? ` ${programs}` : ''}`}`; }
const belted = (env, t, max) => (env.belt ? env.belt(String(t), max) : String(t));

/** the whole answer as lines: what it is about, then each road, one step a line, its time and what moved in columns of their own */
function textOf({ title, roads, answers = [], when }) {
  const rows = [], put = (depth, x) => rows.push({ say: `${'  '.repeat(depth + 1)}${x.say}`, at: x.whole || !x.at ? '' : when(x.at), change: x.change || '', reason: x.why || '', depth });
  for (const r of roads) for (const s of r) put(s.depth, s);
  if (answers.length) { rows.push({ say: '  answered on its cards, for good (whether the program still has it stands in its own settings file):', at: '', change: '', reason: '' }); for (const a of answers) put(1, a); }
  const wide = Math.min(64, Math.max(0, ...rows.filter((r) => r.at).map((r) => r.say.length))), out = [title];
  for (const r of rows) { out.push((r.at ? `${r.say.padEnd(wide)}  ${r.at}${r.change ? `   ${r.change}` : ''}` : r.say).trimEnd()); if (r.reason) out.push(`${'  '.repeat(r.depth + 2)}"${r.reason}"`); }
  return out.join('\n');
}

module.exports = { NONE, whomOf, actorOf, theGroup, didOf, sentenceOf, answerOf, changeOf, oldWord, textOf };
