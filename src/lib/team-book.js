// WHO CHANGED WHAT IN A TEAM, DAY BY DAY (row B-5418; the owner's picture of 2026-12-31 has it as a door of the settings): a line an act, who did it, what, to whom, from what to what, and why where that was said. Out of the book of decisions, which the hub reads (src/server/team-changes.js over PURE ../team-changes.js); nothing is written for it.
//   THE SAME LINES STAND AT THREE PLACES: behind a fold of the settings of the whole team, and from the panel of a member and of a label of that one alone. A name leads to whoever it is, and a label to its panel, where that one is still here; one that is gone has the name it had.
//   WHAT ONE DID MANY TIMES OVER IS ONE LINE, and a press shows each: whoever leads and opens twelve members wrote twelve lines, and what the person set that day stood below all of them.
// THE HUB: GET /api/teams/:id/book?label=&member=&acts=&before=&tz= → { n: { an act: how many }, days: [{ day, lines: [{ n, at, by: 'you' | 'hub' | 'unknown' | a key, name?, act, on: { kind: 'team' | 'label' | 'one', id, name }, k?, from?, to?, fromName?, toName?, lid?, lidName?, pick?, over?, overName?, overs?, list?, folder?, why? }] }], more? }, the newest first, 200 at most; `knows` has `book`.
import { createPopover, escHtml, fetchJson } from './utils.js';
import { t, tc } from './i18n.js';
import { clockOf, dateOf, dayAndTime, num, pageZone } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { daysOf } from '../zone-days.js';
import { dayWord, endAt } from './team-bits.js';
import { convHtml, tagHtml } from './team-cast.js';
import { rightName } from './team-managing.js';
import { ONE, ownWords } from './team-own-values.js';
import { givenWords } from './team-pay-box.js';
import { noonOf } from './team-tasks-model.js';
import { thingWords } from './team-uses.js';
import { agentsOf, bareWords, modelsOf, RARE, valueWords, VALUE_NAME } from './team-values.js';
import { placeOf } from './team-labels-model.js';
import { rowWords } from './team-limits.js';
import { teamNo, uiName } from './team-words.js';

const MANY = 3, NAMES = 4;   // the same act by the same one more often than that, one after the other, is one line · so many of them by name in it
/** of what kind an act is: by these the list can be cut, and a kind that has none is not offered */
export const KINDS = Object.freeze({ rules: ['set', 'limit', 'give', 'take', 'pay', 'unpay', 'nopay', 'asteam', 'unnopay', 'not', 'unnot', 'hold', 'unhold', 'folder', 'settings', 'fell'], ones: ['open', 'takein', 'end', 'out', 'lead'], labels: ['label', 'rename', 'relabel', 'away', 'unaway', 'move'] });
const KIND = { all: () => t('All'), rules: () => tc('team', 'Rules and permissions'), ones: () => tc('team', 'Members'), labels: () => tc('team', 'Labels') };

const gone = (v) => v === null || v === undefined, whole = () => `<span class="tb-all">${escHtml(t('the whole team'))}</span>`;
/** a conversation as it stands everywhere here, and that it leads, for it is often called as its team is (three of three who looked once took the lead's line for the team's); one that is not in the team any more by the name that the hub has of it, and no press */
const oneHtml = (c, key, name) => { const m = c.who(key); return convHtml(m || { key, name: name || t('a conversation that is gone') }, { act: m ? 'p-conv' : '', lead: !!m && m.lead }); };
/** a label by the name that it had then, and the way to its panel where it is still here */
const labelHtml = (c, id, name) => tagHtml({ id: id || '', name: name || (c.of(id) || {}).name || t('a label that is gone') }, { act: c.of(id) ? 'p-label' : '' });
const whoHtml = (c, x) => (x.by === 'you' ? `<span class="tw-who1">${UI_ICONS.person}<b>${escHtml(t('You'))}</b></span>` : x.by === 'hub' ? '<span class="tw-who1"><b>VibeSpace</b></span>' : x.by === 'unknown' ? `<span class="tw-who1"><b>${escHtml(t('Unknown source'))}</b></span>` : oneHtml(c, x.by, x.name));
const onHtml = (c, o) => (o.kind === 'team' ? whole() : o.kind === 'label' ? labelHtml(c, o.id, o.name) : oneHtml(c, o.id, o.name));
const strong = (words) => `<b class="tb-v">${escHtml(words)}</b>`, thing = (words) => `<span class="tb-k">${escHtml(words)}</span>`, small = (words) => `<span class="tw-dim">${escHtml(words)}</span>`;
/** a value in words, of everybody in a layer or of one alone. What one is told is a list, of which the book has how many they are */
const worth = (c, x, v) => { const on = x.on, one = on.kind === 'one'; if (gone(v)) return ''; if (x.k === 'told') return valueWords(c, 'told', v && v.off ? 'off' : v); if (one && ['mode', 'model', 'effort'].includes(x.k)) return ownWords(c, c.who(on.id) || { key: on.id, backend: String(on.id).split(':')[0] }, x.k, v); return Object.hasOwn(VALUE_NAME, x.k) ? valueWords(c, x.k, v) : typeof v === 'object' ? '' : String(v); };
const valueName = (k) => (k === 'model' ? tc('team', 'Model') : Object.hasOwn(VALUE_NAME, k) ? VALUE_NAME[k]() : String(k || ''));
/** over whom a right is */
const overHtml = (c, x) => (x.over === 'team' ? whole() : x.over === 'own' ? escHtml(t('those it opens')) : x.over ? (x.overs || [{ key: x.over.key, name: x.overName }]).map((o) => (o === 'own' ? escHtml(t('those it opens')) : oneHtml(c, o.key, o.name))).join('') : '');
/** …and what was kept from somebody: a thing by its kind, everything, or what others let it use */
const keptWords = (k) => (k === 'all' ? t('everything that others can use') : k === 'shares' ? t('everything others share with it') : thingWords({ what: String(k || '').replace('|', ':') }));
/** what it was before: three of three asked for it at each line */
const before = (html) => `<span class="tw-dim tb-was">${escHtml(t('(previously: {it})', { it: '\u0000' })).replace('\u0000', () => html)}</span>`;
/** …of a value that nobody had set there, in the words of the choice that brings that back: three of three read «not set» here, and found «by default» and «no limit» at the setting */
const unsetWords = (c, x) => { const { kind, id } = x.on, as = (l) => (l ? t('The same as “{name}”', { name: l.name }) : t('The same as the whole team')), l = kind === 'label' ? c.of(id) : null, m = kind === 'one' ? c.who(id) : null; return kind === 'team' ? (Object.hasOwn(VALUE_NAME, x.k) ? `${bareWords(c, x.k)} · ${tc('team', 'by default')}` : tc('team', 'not set')) : l ? as(l.up && c.of(l.up)) : m && !m.lead && x.k !== 'told' ? as(m.lid && c.of(m.lid)) : tc('team', 'not set'); };
/** one of several things that ended with another */
const fellWords = (y) => `${y.what === 'right' ? rightName(y.k) : y.what === 'team-value' ? valueName(y.k) : y.what === 'label-lead' ? tc('team', 'In charge') : y.what === 'hold' ? tc('team', 'paused') : y.what === 'not' ? t('blocked resources') : y.what === 'label' ? tc('team', 'Label') : tc('team', 'label it was under')}${y.name ? ` (${y.name})` : ''}`;

/** a limit of the whole team in words: how many, how far one goes by itself, or a program's row against how it was */
const limitWords = (c, x, v, other = null) => (x.k === 'most' ? num(v) : x.k === 'alone' ? (v === 'ask' ? t('Every step asks me first') : t('At most as far as the lead')) : rowWords(v, other, modelsOf(c, String(x.k).slice(6))));
/** WHAT STOOD THERE BEFORE A LINE, in words, as its setting would say it; '' where the line itself says it (a right that was given, one that was put in) */
export function wasWords(c, x) {
  const from = x.from, none = gone(from);
  switch (x.act) {
    case 'set': return none ? unsetWords(c, x) : worth(c, x, from);
    case 'limit': return String(x.k).startsWith('agent:') ? limitWords(c, x, from, x.to) : none ? tc('team', 'not set') : limitWords(c, x, from);
    case 'pay': return !none ? paidWords(from) : x.on.kind === 'team' ? tc('team', 'not allowed') : tc('team', 'no separate amount');
    case 'unpay': case 'nopay': case 'asteam': return none ? '' : paidWords(from);
    case 'lead': return none ? tc('team', 'nobody') : x.fromName || '';
    case 'move': return none ? tc('team', 'no label') : x.fromName || '';
    case 'relabel': return none ? tc('team', 'top level') : x.fromName || '';
    case 'rename': return from || '';
    default: return '';
  }
}
const P = (k) => `\u0001${k}\u0001`, W = { who: P('who'), whom: P('whom'), to: P('to'), from: P('from'), label: P('label'), up: P('up'), what: P('what'), over: P('over') };
/** how one's right to spend by use stood: an amount and its end, or that it might spend nothing */
const paidWords = (v) => (v.none ? tc('team', 'blocked') : givenWords(v));
/** an amount of its own that ended as one went */
const paidEnds = (x) => (x.paid && !x.paid.none ? small(t('its separate amount ended too: {it}', { it: givenWords(x.paid) })) : '');
/** EACH ACT OF THE HUB AS A SENTENCE, whose names and values are laid into its words: a row of words side by side («gave a right · Anna · stop, archive · over · Bosun») was put together wrongly or not at all by three of three. ONE WHOSE OWN AMOUNT ENDS SPENDS THE WHOLE TEAM'S FROM THEN ON (`asteam`), or nothing where there is none (`unpay`), and one that is kept from nothing any more may have nothing it could spend (`unnopay`): the hub says which («审查», 2027-01-01: «You stopped letting Cook spend by use», and it went on with the team's). → [the sentence, what stands behind it] */
export const SAID = {
  open: (c, x) => [t('{who} created the member {whom}', W), `${x.lid ? labelHtml(c, x.lid, x.lidName) : ''}${x.pick ? small(Object.entries(x.pick).map(([k, v]) => worth(c, { ...x, k }, v)).filter(Boolean).join(' · ')) : ''}`],
  takein: () => [t('{who} added {whom} to the team', W)], end: (c, x) => [t('{who} archived {whom}', W), paidEnds(x)], out: (c, x) => [t('{who} removed {whom} from the team', W), paidEnds(x)],
  lead: (c, x) => { const was = before(x.from ? oneHtml(c, x.from, x.fromName) : escHtml(tc('team', 'nobody'))); return x.on.kind === 'label' ? [gone(x.to) ? t('{who} set nobody in charge of {whom}', W) : t('{who} put {to} in charge of {whom}', W), was] : gone(x.to) ? [t('{who} removed {from} as the lead', W)] : [t('{who} made {to} the lead', W), was]; },
  label: (c, x) => [x.up ? t('{who} created the label {whom} under {up}', W) : t('{who} created the label {whom}', W)], rename: (c, x) => [t('{who} renamed a label to {whom}', W), before(escHtml(x.from || ''))],
  relabel: (c, x) => (gone(x.to) ? [t('{who} moved the label {whom} to the top level', W), before(labelHtml(c, x.from, x.fromName))] : [t('{who} moved the label {whom} under {to}', W), before(x.from ? labelHtml(c, x.from, x.fromName) : escHtml(tc('team', 'top level')))]), away: () => [t('{who} removed the label {whom}', W)], unaway: () => [t('{who} restored the label {whom}', W)],
  move: (c, x) => [gone(x.to) ? t('{who} removed {whom} from {from}', W) : gone(x.from) ? t('{who} moved {whom} to {to}', W) : t('{who} moved {whom} from {from} to {to}', W), gone(x.from) ? before(escHtml(tc('team', 'no label'))) : ''],
  set: (c, x) => [gone(x.to) ? t('{who} cleared {what} for {whom}', W) : t('{who} set {what} for {whom} to {to}', W), before(escHtml(wasWords(c, x)))],
  give: (c, x) => [x.over ? t('{who} gave {whom} a permission over {over}: {what}', W) : t('{who} gave {whom} a permission: {what}', W), x.pass ? small(t('can pass it on')) : ''], take: (c, x) => [x.over ? t('{who} removed a permission of {whom} over {over}: {what}', W) : t('{who} removed a permission of {whom}: {what}', W)],
  pay: (c, x) => [t('{who} allowed pay per use for {whom}: {to}', W), before(escHtml(wasWords(c, x)))], unpay: (c, x) => [t('{who} turned off the pay-per-use amount of {whom}', W), x.from && !x.from.none ? before(escHtml(givenWords(x.from))) : ''], nopay: (c, x) => [t('{who} blocked pay per use for {whom}', W), x.from && !x.from.none ? before(escHtml(givenWords(x.from))) : ''], asteam: (c, x) => [t('{who} switched {whom} to the team amount', W), !x.from ? '' : before(escHtml(paidWords(x.from)))], unnopay: () => [t('{who} unblocked pay per use for {whom}', W)],
  not: () => [t('{who} blocked a resource for {whom}: {what}', W)], unnot: () => [t('{who} unblocked a resource for {whom}: {what}', W)], hold: () => [t('{who} paused {whom}', W)], unhold: () => [t('{who} resumed {whom}', W)],
  // (each of the three by the name of its control, so that whoever goes there finds it, and as what it was)
  limit: (c, x) => (String(x.k).startsWith('agent:') ? [t('{who} set the limits of {what} to {to}', W), before(escHtml(wasWords(c, x)))] : [t('{who} set “{what}” to {to}', W), before(escHtml(wasWords(c, x)))]),
  folder: (c, x) => [gone(x.to) ? t('{who} removed the permission to work in {what}', W) : t('{who} allowed work in {what}', W)], settings: (c, x) => [gone(x.to) && !gone(x.from) ? t('{who} removed the permission to use the settings in {what}', W) : t('{who} allowed the settings in {what}', W), small(uiName(x.k))],
  fell: (c, x) => [t('Ended with it: {what}', W), (x.list || []).length > 2 * NAMES ? small(t('and {n} more', { n: num(x.list.length - 2 * NAMES) })) : ''],
};
/** …with everything in its place → html */
export function saidHtml(c, x) {
  const says = Object.hasOwn(SAID, x.act) ? SAID[x.act](c, x) : [`${W.who} ${x.act} ${W.whom}`], moved = ['move', 'relabel'].includes(x.act), end = (v, n) => (gone(v) && !String(x.k).startsWith('agent:') ? '' : moved ? labelHtml(c, v, n) : x.act === 'lead' ? oneHtml(c, v, n) : x.act === 'pay' ? strong(givenWords(v)) : x.act === 'limit' ? strong(limitWords(c, x, v, x.from)) : strong(worth(c, x, v)));
  const its = { who: () => whoHtml(c, x), whom: () => (x.act === 'rename' ? labelHtml(c, x.on.id, x.to || x.on.name) : onHtml(c, x.on)), to: () => end(x.to, x.toName), from: () => end(x.from, x.fromName), up: () => labelHtml(c, x.up, x.upName), over: () => overHtml(c, x), what: () => (x.act === 'set' ? thing(valueName(x.k)) : ['give', 'take'].includes(x.act) ? strong(rightName(x.k)) : ['not', 'unnot'].includes(x.act) ? strong(keptWords(x.k)) : x.act === 'limit' ? thing(x.k === 'most' ? t('At most how many members') : x.k === 'alone' ? t('How far a member may go without asking you') : uiName(String(x.k).slice(6))) : x.act === 'folder' ? thing(x.to || x.from || '') : x.act === 'settings' ? thing(x.folder || '') : x.act === 'fell' ? strong((x.list || []).slice(0, 2 * NAMES).map(fellWords).join(t(', '))) : '') };
  return `<span class="tb-s">${escHtml(says[0]).replace(/\u0001(\w+)\u0001/g, (_, k) => its[k]())}</span>${says[1] || ''}`;
}
const MONEY = ['pay', 'unpay', 'nopay', 'asteam', 'unnopay'], CAME = ['open', 'takein', 'end', 'out'];
/** THE WAY FROM A LINE TO WHERE THAT IS SET (主开发 r20187: three of three who read that something had been changed wrongly looked for a way on. It is changed there, by hand, and the line says what stood there before) → { at: 'team' | a conversation's key | a label in its place, sel: that place in the settings or in its panel, fold?: behind which fold of the settings, limit?: which of the limits, menu?: it is in the menu that the place opens } | null.
 *  NONE for what is not here any more: a member that went, a label that was removed, a folder that is not allowed now, a program that this page does not offer, what ended with something else; nor for a pause, which no place of this page sets */
export function wayOf(c, x) {
  const { kind, id } = x.on, k = String(x.k || ''), is = (v) => JSON.stringify(String(v)), money = MONEY.includes(x.act);
  if (kind === 'team') {
    const at = 'team', folder = x.act === 'folder' ? x.to || x.from : x.act === 'settings' ? x.folder : '', stands = x.act === 'folder' ? c.folders.includes(folder) : x.act === 'settings' && c.seen.some((y) => y.folder === folder && y.agent === k);
    return money ? { at, sel: '[data-act="pay"]' } : x.act === 'lead' ? { at, sel: '[data-f="lead-row"]' } : x.act === 'set' && Object.hasOwn(VALUE_NAME, k) ? { at, sel: `li[data-k=${is(k)}]`, ...(RARE.includes(k) ? { fold: 'rest' } : {}) } : x.act === 'limit' ? (k.startsWith('agent:') && !agentsOf(c).includes(k.slice(6)) ? null : { at, fold: 'rest', limit: k.replace(/^agent:/, '') }) : stands ? { at, fold: 'rest', sel: `li[data-key=${is(`${folder}|${x.act === 'settings' ? k : ''}`)}]` } : null;
  }
  const l = kind === 'label' && c.of(id), m = kind === 'one' && c.who(id); if (!l && !m) return null; const at = l ? placeOf(l.id) : m.key, press = (act, more = {}) => ({ at, sel: `[data-act="${act}"]`, ...more }), menu = press('p-more', { menu: true });
  if (l) return x.act === 'set' ? { at, sel: `li[data-k=${is(k)}]` } : x.act === 'lead' && l.here.length ? press('p-charge') : x.act === 'relabel' && l.up && c.of(l.up) ? press('p-up') : menu;
  if (CAME.includes(x.act)) return m.lead ? null : menu; if (m.away) return null; if (money) return press('p-pay'); if (['not', 'unnot'].includes(x.act)) return press('p-uses'); if (m.lead) return null;
  return x.act === 'move' ? press('p-move') : ['give', 'take'].includes(x.act) ? { at: 'team', fold: 'who', sel: `.team-w-one[data-key=${is(m.key)}]` } : x.act !== 'set' ? null : k === 'told' ? menu : ONE.includes(k) ? { at, sel: `li[data-k=${is(k)}]` } : null;
}
/** the lines of a day as they stand: what one did over and over, one after the other, together → [[line, …], …] */
export function runsOf(lines) { const out = [], of = (x) => `${x.by}|${x.act}|${x.k || ''}|${x.on.kind}|${x.why || ''}`; for (const x of lines) { const last = out[out.length - 1]; if (last && of(last[0]) === of(x)) last.push(x); else out.push([x]); } return out.flatMap((l) => (l.length > MANY ? [l] : l.map((x) => [x]))); }

const whyHtml = (x) => (x.why ? `<p class="tb-why">${escHtml(t('Why: {why}', { why: x.why }))}</p>` : '');
/** the press that leads there, with what stood there before, and before when: from a line of last week that is not what stood before the value of now («审查», 2027-01-02) (`ways`: those of this drawing, by their number) */
const wayHtml = (c, x, ways) => { const o = wayOf(c, x), before1 = o && wasWords(c, x), w = o && { ...o, was: before1 ? t('Before {when}: {it}', { when: dayAndTime(x.at), it: before1 }) : '' }; return w ? `<button type="button" class="tb-to" data-to="${ways.push(w) - 1}">${escHtml(t('Go to setting'))}</button>` : ''; };
const lineHtml = (c, x, ways, in1 = false) => `<li class="tb-l${in1 ? ' in' : ''}"><time>${escHtml(clockOf(x.at))}</time><div class="tb-r"><div class="tb-w"><div class="tb-h">${saidHtml(c, x)}</div>${whyHtml(x)}</div>${wayHtml(c, x, ways)}</div></li>`;
/** …and together: the newest of them, and behind it a press with how many more there are and the first of them by name */
function runHtml(c, l, ways, open) {
  const x = l[0], rest = l.slice(1), names = [...new Set(rest.map((y) => y.on.name).filter((n) => n && n !== x.on.name))], more = names.length - NAMES;
  return `<li class="tb-l many"><time>${escHtml(clockOf(x.at))}</time><div class="tb-r"><div class="tb-w"><div class="tb-h">${saidHtml(c, x)}<button type="button" class="tb-run" data-run="${escHtml(String(x.n))}" aria-expanded="${open}">${escHtml(tc('team', '{n} more like this', { n: num(rest.length) }))}${names.length ? small(`${names.slice(0, NAMES).join(t(', '))}${more > 0 ? ` ${t('and {n} more', { n: num(more) })}` : ''}`) : ''}${open ? UI_ICONS.chevronDown : UI_ICONS.chevronRight}</button></div>${whyHtml(x)}</div>${wayHtml(c, x, ways)}</div></li>${open ? rest.map((y) => lineHtml(c, { ...y, why: '' }, ways, true)).join('') : ''}`;
}
/** two answers, one behind the other: a day that stands in both is one */
export const joined = (a, b) => { const out = a.map((d) => ({ ...d })), last = out[out.length - 1]; for (const d of b) if (last && last.day === d.day) last.lines = [...last.lines, ...d.lines]; else out.push(d); return out; };

/**
 * THE LIST, drawn into `el`. `cast()`: who is in the team now; `of`: { lid } | { key } | {}: of one label, of one member, of all; `go(act, el)`: a press on a name or a label; `to(way)`: to where a line is set (wayOf); `placed()`: it was drawn, and may be of another height
 * → { read(): asks for it from the top, stale() }
 */
export function bookPart(el, { teamId, cast, of = {}, go = () => { }, to = () => { }, placed = () => { }, ask = fetchJson }) {
  let kind = 'all', days = null, n = {}, more = null, no = null, turn1 = 0, busy = false, deep = false, ways = []; const open = new Set(); el.classList.add('tb');
  const url = (before) => `/api/teams/${encodeURIComponent(teamId)}/book?${new URLSearchParams({ tz: pageZone() || '', ...(of.lid ? { label: of.lid } : {}), ...(of.key ? { member: of.key } : {}), ...(kind === 'all' ? {} : { acts: KINDS[kind].join(',') }), ...(before ? { before: String(before) } : {}) })}`;
  function draw() {
    const c = cast(); if (!c || !el.isConnected) return; const Z = daysOf(pageZone() || 'UTC'), today = Z.at(Date.now()).day, yester = Z.dayPlus(today, -1), has = Object.keys(KINDS).filter((k) => KINDS[k].some((a) => n[a] > 0) || k === kind); ways = [];
    const html = `${has.length > 1 ? `<div class="ns-seg tb-kinds" role="group">${['all', ...has].map((k) => `<button type="button" data-kind="${k}" class="${k === kind ? 'on' : ''}" aria-pressed="${k === kind}">${escHtml(KIND[k]())}</button>`).join('')}</div>` : ''}${no ? `<p class="empty-hint" role="status">${escHtml(no)} <button type="button" class="agent-btn" data-again>${escHtml(t('Try again'))}</button></p>` : !days ? `<p class="empty-hint" role="status">${escHtml(t('Loading…'))}</p>` : days.length ? days.map((d) => `<h4>${[today, yester].includes(d.day) ? escHtml(dayWord(d.day, today)) + small(dateOf(noonOf(d.day, pageZone()), { words: true })) : escHtml(dateOf(noonOf(d.day, pageZone()), { words: true }))}</h4><ol class="tb-book">${runsOf(d.lines).map((l) => (l.length > 1 ? runHtml(c, l, ways, open.has(String(l[0].n))) : lineHtml(c, l[0], ways))).join('')}</ol>`).join('') : `<p class="empty-hint">${escHtml(t('No changes yet'))}</p>`}${of.key && days && !no ? `<p class="tw-note">${escHtml(t('Settings of its label and of the whole team are in their own change history.'))}</p>` : ''}${more && !no ? `<button type="button" class="agent-btn tb-more" data-more${busy ? ' disabled' : ''}>${escHtml(tc('team', 'Show earlier changes'))}</button>` : ''}`;
    if (el._html !== html) { el._html = html; el.innerHTML = html; } placed();
  }
  async function read(before = null) { const mine = ++turn1; deep = !!before; if (before) busy = true; else if (no) { no = null; days = null; } draw(); const r = await ask(url(before)); if (mine !== turn1) return; busy = false; if (!r || !r.ok) no = teamNo(r); else { no = null; days = before ? joined(days || [], r.days) : r.days; if (!before) n = r.n || {}; more = r.more || null; } draw(); }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return; if (b.dataset.act) { e.stopPropagation(); return void go(b.dataset.act, b); } e.stopPropagation(); if (b.dataset.to !== undefined) return void (ways[b.dataset.to] && to(ways[b.dataset.to]));
    // (another kind: what stood there stands until the answer comes, and the place keeps its height. Cut shorter, the page under it jumped to its top)
    if (b.dataset.kind) { if (b.dataset.kind === kind) return; kind = b.dataset.kind; more = null; el.style.minHeight = `${el.offsetHeight}px`; return void read(); } if (b.dataset.run) { const k = b.dataset.run; open[open.has(k) ? 'delete' : 'add'](k); return draw(); } if (b.dataset.again !== undefined) return void read(); if (b.dataset.more !== undefined && !busy) read(more);
  });
  return { read: () => { el.style.minHeight = ''; return read(); }, /** the team changed: what is new stands at the top. Not where earlier ones were asked for, for they would go from under the eye */ stale() { if (days && !deep && !busy) read(); } };
}
/** …of one alone, in a box at its line in the panel */
export function bookBox(btn, { teamId, cast, of, name, go, to }) {
  const pop = createPopover(btn, 'tw-pick tl-box tb-box'); if (pop._closedByAnchor) return; pop.setAttribute('role', 'dialog'); pop.innerHTML = `<div class="tl-scope"><b>${escHtml(t('Change history'))}</b><span>${escHtml(name)}</span></div><div></div>`; pop.setAttribute('aria-label', t('Change history'));
  bookPart(pop.lastElementChild, { teamId, cast, of, placed: () => { if (pop.isConnected && btn.isConnected) endAt(btn, pop); }, go: (act, b) => { pop.remove(); go(act, b); }, to: (w) => { pop.remove(); to(w); } }).read();
}
