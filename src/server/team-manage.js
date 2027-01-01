'use strict';
/**
 * WHO MAY DO WHAT TO WHOM IN A TEAM, GIVEN AND TAKEN BACK (row B-5418; the owner's word on teams, 主开发 r18278, lane bl-design). ORCH: who may is asked of PURE src/team-rights.js, the one row is written by
 * PURE src/team-record.js, and this says who is meant and what came of it. src/server/team-acts.js hands it the words of an agent (`give` and `take` with `manage:<right>,…`), src/server/team-press.js the person's form.
 *
 *   WHOEVER LEADS GIVES EACH RIGHT, over the whole team, over whom that member opens itself, or by name. Another member gives on what it was given with «may be passed on», over those it may pass it on over, and no more. Nobody is asked.
 *   GIVING ADDS AND TAKING TAKES: a second `give` over another name leaves the first one standing. All that one command names is done, or nothing of it. «May be passed on» is one word for all of a right, so a second one that says
 *     otherwise over somebody else is refused (`pass_differs`): nothing goes on that nobody said may go on.
 *   WHAT HUNG ON A RIGHT GOES WITH IT, and the answer names whom that touches (`fell`). The rows of the others are taken off the record by that same write (src/team-rights.js pruned): given again, the right gives back that one alone.
 *   A MEMBER TAKES BACK WHAT IT GAVE; by the right to `give` over that member, what any member gave it. What was given from the lead's place only whoever leads takes back, and the person.
 *   THE PERSON SAVES WHAT ONE HAS FROM THE LEAD'S PLACE AS A WHOLE, over the one the page read (src/list-stamp.js); what a member gave is beside it, each with a press that takes it back.
 */
const TR = require('../team-record.js');
const RIGHTS = require('../team-rights.js');
const LAB = require('../team-labels.js');
const STAMP = require('../list-stamp.js');
const { sameConversation } = require('../task-membership.js');
const TRAIL = require('./trail.js'), TT = require('../trail-team.js');   // the book of decisions: by which right that was given, or taken back

const WORD = /^manage(?::|$)/i;
/** is what `give` or `take` names a right to manage, and no thing to use */
const isManage = (what) => typeof what === 'string' && WORD.test(what.trim());
/** the three verbs that one right lets one do */
const SAME = Object.freeze({ stop: 'end', resume: 'end', archive: 'end' });
const ACT = 'who may do what in a team';
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
/** the label whose place a right was given from, as it is called → its name | null: it was given by a conversation, or from the lead's place */
const labelOf = (S, by) => (LAB.isPlace(by) ? (S.places.find((p) => p.place === by) || {}).name || 'a label that is gone' : null);
const free = (act) => TR.TO_NOBODY.includes(act);

/**
 * @param {object} o
 * @param {(caller: object) => object} o.where            who asks, in which team (src/server/team-acts.js); for the person `me` is null
 * @param {(w: object, word: string) => object} o.memberOf which member a word means
 * @param {(key: string) => string} o.called              a member's name in a sentence
 * @param {boolean} [o.person]                             it is the person's own page that asks
 */
function create({ where, memberOf, called, person = false, now = () => Date.now(), log = () => { } }) {
  const nameNow = (key) => called(key).replace(/^"([^]*)"$/, '$1'), names = (keys) => keys.map((k) => called(k)).join(', ');
  const list = () => TR.ACTS.join(', ');
  /** `manage:open,stop` → { ok, acts }; `manage` alone names none (`all`) */
  function actsOf(what) {
    const text = String(what || '').trim(), said = text.replace(WORD, '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean), acts = [...new Set(said.map((s) => (Object.hasOwn(SAME, s) ? SAME[s] : s)))];
    const odd = acts.find((a) => !TR.ACTS.includes(a)); if (!acts.length && !/^manage$/i.test(text)) return no('what_missing', `say which right: manage:${list()}, several with commas between them; manage alone is all of them`); return odd === undefined ? { ok: true, acts, all: !acts.length } : no('no_such_right', `there is no right "${odd.slice(0, 40)}": manage:${list()} are there, and end is stop, resume and archive`);
  }
  /** `--over`: the whole team, or names and ids with commas between them, `own` among them → { ok, over } */
  function overOf(w, text) {
    const said = String(text).split(',').map((s) => s.trim()).filter(Boolean); if (!said.length) return no('over_missing', 'say over whom: --over team, --over own (whom that member opens itself), or names with commas between them');
    if (said.some((s) => s.toLowerCase() === 'team')) return said.length === 1 ? { ok: true, over: 'team' } : no('bad_args', '--over team is everybody already: name nobody beside it');
    const over = []; for (const s of said) { if (s.toLowerCase() === TR.OWN) { over.push(TR.OWN); continue; } const m = memberOf(w, s); if (!m.ok) return m; over.push(m.key); }
    return { ok: true, over };
  }
  /** what `key` may do now of these acts, by whatever road → [{ act, over?: [names], all?, pass: true | [names] | false }]. `given`: they were given just now, so one that reaches nobody yet is said as well */
  function hasNow(S, w, key, acts, given = false) {
    const others = w.here.filter((k) => k !== key && k !== S.lead).length;
    return acts.flatMap((act) => { const h = S.has(key, act) || (given ? { over: [], pass: [] } : null); if (!h) return []; if (free(act)) return [{ act, pass: h.pass }]; const over = h.over.filter((k) => k !== key), pass = h.pass.filter((k) => k !== key); return [{ act, over: over.map(nameNow), ...(over.length && over.length === others ? { all: true } : {}), pass: pass.length === over.length ? !!pass.length : pass.length ? pass.map(nameNow) : false }]; });
  }
  const standingNow = (w) => { const team = w.tk.ledOf(w.T); return RIGHTS.standing(team, w.here); };
  /** …and what hangs on what: the same, and while nobody leads as if somebody did, for what was taken is gone for whoever has it once somebody leads */
  const hangs = (w, team = w.tk.ledOf(w.T)) => RIGHTS.standing(team, w.here, { place: true });
  /** WHO IS ARCHIVED AND STILL RUNS has had its rights taken with the press, and is given nothing new: null | a refusal by name */
  const away = (w, key) => (w.tk.archivedNow(key) ? no('member_away', `${called(key)} is archived and runs only to its end, so it is given no right: the user brings it back first`) : null);
  /** whom a taking touched beside `key`, by two readings of `hangs` → { fell: who has one of the rights no more at all, less: who has it over fewer, or over others } */
  const fellOf = (was, is, w, key) => {
    const how = (k) => Math.max(0, ...TR.ACTS.map((act) => { const a = was.has(k, act), b = is.has(k, act); return !a ? 0 : !b ? 2 : a.over.some((x) => !b.over.includes(x)) ? 1 : 0; })), of = (n) => w.here.filter((k) => k !== key && k !== is.lead && how(k) === n).map(nameNow), fell = of(2), less = of(1);
    return { ...(fell.length ? { fell } : {}), ...(less.length ? { less } : {}) };
  };
  const full = () => no('list_full', 'the team\'s record holds as many rights as it can: nothing was given. Take back what nobody needs any more');
  /** `under`: the rights it is done by, for the book of decisions (the person leans on none) */
  const write = (w, fn, under = []) => TRAIL.saying({ under }, () => w.tk.writeLed(w.T, ACT, fn));
  const mayBy = (w, act, o) => TT.usedFor(w.team, w.here, w.T, w.me, act, o);

  const give = ({ member, what, over = null, pass = false } = {}, caller) => {
    const w = where(caller); if (!w.ok) return w; const m = memberOf(w, member); if (!m.ok) return m; const a = actsOf(what); if (!a.ok) return a;
    if (a.all) return no('what_missing', `say which right: manage:${list()}, several with commas between them`); const off = away(w, m.key); if (off) return off;
    if (over === null && a.acts.some((act) => !free(act))) return no('over_missing', `say over whom ${nameNow(m.key)} may do that: --over team, --over own (whom it opens itself), or names with commas between them`);
    const o = over === null ? { ok: true, over: [] } : overOf(w, over); if (!o.ok) return o;
    let bound = false; const rows = []; for (const act of a.acts) {
      const v = RIGHTS.mayPass(w.team, w.here, { act, by: w.me, to: m.key, over: o.over, person });
      if (!v.ok) return { ...no(v.code, `manage:${act}: ${v.why}${v.beyond ? ` ${names(v.beyond)}: ask its lead` : ''}`), ...(v.ask ? { ask: v.ask } : {}) };
      rows.push({ to: m.key, act, over: v.over, pass, by: v.by }); bound = bound || !!v.bound;
    }
    // «may be passed on» is said of the row: it would come to hold over somebody it was not said of
    for (const row of rows) { const had = TR.passClash(w.raw.led, row); if (had) { const whom = had.over === 'team' ? 'the whole team' : had.over.map((k) => (k === TR.OWN ? 'whom it opens itself' : called(k))).join(', '); return no('pass_differs', `${called(m.key)} ${had.by === null ? 'has' : 'was given'} manage:${row.act} over ${whom} and may${had.pass ? '' : ' not'} pass that on: ${had.pass ? 'say --pass here too, or take that back first (take … --pass)' : 'name those here too, or give this without --pass'}`); } }
    if (!TR.manageRoom(w.raw.led, rows)) return full(); const wrote = write(w, (led) => rows.reduce((l, row) => TR.withManage(l, row, now()), led), [...new Set(rows.flatMap((r) => mayBy(w, r.act, { passes: true })))]), S = standingNow(w);
    if (wrote) log(`${w.T}: ${w.me || 'the person'} gave ${m.key} ${rows.map((r) => r.act).join(', ')}`);
    return { ok: true, manage: true, member: m.key, name: nameNow(m.key), may: hasNow(S, w, m.key, a.acts, true), ...(!bound && rows.some((r) => Array.isArray(r.over) && r.over.includes(TR.OWN)) ? { own: true } : {}), ...(wrote ? {} : { already: true }) };
  };

  const take = ({ member, what, over = null, pass = false, by = undefined } = {}, caller) => {
    const w = where(caller); if (!w.ok) return w; const m = memberOf(w, member); if (!m.ok) return m; const a = actsOf(what); if (!a.ok) return a;
    if (over !== null && pass) return no('bad_args', '--over takes a right back over some, and --pass that it may be passed on: one at a time');
    const v = RIGHTS.mayTake(w.team, w.here, { by: w.me, from: m.key, person }); if (!v.ok) return v;
    const o = over === null ? { ok: true, over: 'team' } : overOf(w, over); if (!o.ok) return o; const from = o.over === 'team' ? null : o.over;
    const mine = (k) => v.mine(k) && (by === undefined || (by === null ? k === null : k !== null && sameConversation(k, by))), was = hangs(w, w.team), all = was.rowsOf(m.key).filter((r) => a.all || a.acts.includes(r.act)), its = all.filter((r) => mine(r.by) && (!pass || r.pass));
    /** why there is nothing to take of `list`, the rows of what was asked for */
    const none = (list, word) => { const theirs = list.filter((r) => !v.mine(r.by)), who = [...new Set(theirs.map((r) => (r.by === null ? 'its lead' : LAB.isPlace(r.by) ? `whoever leads "${labelOf(was, r.by)}"` : called(r.by))))]; return no('nothing_to_take', theirs.length ? `${called(m.key)} has ${word} from ${who.join(' and ')}: one takes back what it gave itself, and whoever leads anything` : pass && list.length ? `${called(m.key)} passes ${word} on to nobody already` : `${called(m.key)} has no such right${word === 'that' ? '' : ` (${word})`}: there is nothing to take`, { ask: w.team.lead }); };
    if (!its.length) return none(all, 'that');
    // ALL THAT ONE COMMAND NAMES, OR NOTHING OF IT: a right it has not from there, and a name that right is not over, are said, and all stays
    const of = (act) => its.filter((r) => r.act === act), lacks = a.acts.find((act) => !of(act).length); if (lacks !== undefined) return none(all.filter((r) => r.act === lacks), `manage:${lacks}`);
    let touched = [...new Set(its.map((r) => r.act))];
    if (from) {
      const is = (k, x) => k === x || (k !== TR.OWN && x !== TR.OWN && sameConversation(k, x)), over = (act) => from.filter((k) => of(act).some((r) => Array.isArray(r.over) && r.over.some((x) => is(k, x)))), word = (l) => l.map((k) => (k === TR.OWN ? 'whom it opens itself' : called(k))).join(', ');
      const idle = a.acts.find(free); if (idle !== undefined) return no('bad_args', `manage:${idle} is over nobody: take it back without --over`);
      const whole = its.find((r) => r.over === 'team'); if (whole) return no('over_whole', `${called(m.key)} was given manage:${whole.act} over the whole team: take it back whole, and give it over whom it shall have it`);
      if (a.all) touched = touched.filter((act) => over(act).length); const odd = a.all ? from.filter((k) => !touched.some((act) => over(act).includes(k))) : from.filter((k) => a.acts.some((act) => !over(act).includes(k)));
      if (odd.length) return no('nothing_to_take', `${called(m.key)} was not given ${a.all || a.acts.length === 1 ? 'that' : 'all of that'} over ${word(odd)}: there is nothing to take`, { ask: w.team.lead });
    }
    // (one takes back what it gave by having given it, what was given from the place of a label as the one that leads there or above it, anybody else's by the right to give over that member)
    const acts = touched, mineBy = (r) => acts.includes(r.act) && r.by !== null && !!w.me, own = its.filter((r) => mineBy(r) && sameConversation(r.by, w.me)), S0 = RIGHTS.standing(w.team, w.here), led = S0.places.find((p) => p.lead && p.lead === S0.at(w.me)), placed1 = led && its.some((r) => mineBy(r) && LAB.isPlace(r.by)) ? [TT.labelLeadKey(w.T, led.id, w.me)] : [];
    write(w, (led) => acts.reduce((l, act) => TR.withoutManage(l, { to: m.key, act, mine, from, pass }, now()), led), [...new Set([...mayBy(w, 'give', { on: m.key }), ...placed1, ...own.flatMap((r) => TT.keysOf(w.T, { ...r, to: m.key }))])]); log(`${w.T}: ${w.me || 'the person'} took back from ${m.key} ${acts.join(', ')}${pass ? ' (to pass on)' : from ? ' (over some)' : ''}`);
    const S = standingNow(w), still = hasNow(S, w, m.key, acts).filter((x) => !pass || x.pass), touched2 = fellOf(was, hangs(w), w, m.key);
    return { ok: true, manage: true, member: m.key, name: nameNow(m.key), took: acts, ...(pass ? { pass: true } : {}), ...(from ? { over: from.map((k) => (k === TR.OWN ? TR.OWN : nameNow(k))) } : {}), still, ...touched2 };
  };

  // ── THE PERSON'S FORM ──
  const placed = (S, key) => S.rowsOf(key).filter((r) => r.by === null).map(({ act, over, pass }) => ({ act, over, pass })), stampOf = (rows) => STAMP.stampOf(TR.rightsFacts(rows));
  /** WHAT ONE MEMBER MAY DO, AS THE PAGE DRAWS IT: from the lead's place (`rows`, with their `stamp`), and what members gave it, each with whom that reaches now. As it is STORED, also while nobody leads and it gives nothing: a page that did not show it would save over it unseen */
  const rowsFor = (S, key) => { const rows = placed(S, key); return { rows, stamp: stampOf(rows), by: S.rowsOf(key).filter((r) => r.by !== null).map((r) => ({ act: r.act, by: S.at(r.by), ...(LAB.isPlace(r.by) ? { label: labelOf(S, r.by) } : {}), over: r.now.length ? r.now : r.over, pass: r.pass })) }; };
  /** what one has from the lead's place, saved whole over what the page read. A No that has to do with who is in the team now says whom a right can be over (`others`), and what stands with its stamp, so the form that hears it is put right and the next press saves */
  function save({ member, rights, base } = {}, caller) {
    const w = where(caller); if (!w.ok) return w; const m = memberOf(w, member); if (!m.ok) return m; const S = RIGHTS.standing(w.team, w.here), me = S.at(m.key), others = w.here.filter((k) => k !== S.lead && k !== me);
    if (S.lead && me === S.lead) return no('on_lead', 'that conversation leads the team and may do all of it: there is nothing to give');
    if (!Array.isArray(rights) || rights.length > TR.ACTS.length || !rights.every((r) => r && typeof r === 'object' && typeof r.act === 'string' && (r.pass === undefined || typeof r.pass === 'boolean') && (r.over === undefined || r.over === 'team' || (Array.isArray(r.over) && r.over.length <= 200 && r.over.every((k) => typeof k === 'string' && k)))) || new Set(rights.map((r) => r.act)).size !== rights.length) return no('bad_args', 'rights is a list of { act, over, pass }, each act once');
    const off = rights.flatMap((r) => (Array.isArray(r.over) ? r.over : [])).find((k) => k !== TR.OWN && (!S.at(k) || S.at(k) === S.lead)); if (off !== undefined) return S.at(off) ? no('over_leads', 'nobody acts on whoever leads the team', { who: off, ...rowsFor(S, m.key), others }) : no('over_gone', 'one of those is not in this team', { who: off, ...rowsFor(S, m.key), others });
    const gone = rights.length ? away(w, m.key) : null; if (gone) return gone;
    const rows = []; for (const r of rights) { const v = RIGHTS.mayPass(w.team, w.here, { act: r.act, to: m.key, over: r.over || [], person: true }); if (!v.ok) return v; rows.push({ act: r.act, over: v.over, pass: r.pass === true }); }
    const had = placed(S, m.key), stands = stampOf(had), asks = stampOf(rows), said = (more) => ({ ok: true, member: m.key, ...more, ...rowsFor(standingNow(w), m.key) }); if (asks === stands) return said({ already: true });   // (the second press of one, or its answer was lost)
    const v = STAMP.baseVerdict({ base, now: stands, gives: () => { const is = new Set(stands.split('\n')); return asks.split('\n').filter((l) => l && !is.has(l)); } }); if (!v.ok) return no(v.code, STAMP.WORDS[v.code], { ...rowsFor(S, m.key), others });
    if (!TR.manageRoom(TR.withRights(w.raw.led, m.key, []), rows.map((r) => ({ ...r, to: m.key, by: null })))) return full();   // (the rows that go make room)
    write(w, (led) => TR.withRights(led, m.key, rows, now())); const others2 = fellOf(hangs(w, w.team), hangs(w), w, m.key); log(`${w.T}: the person set what ${m.key} may do`); return said(others2);
  }

  return { give, take, save, rowsFor };
}

module.exports = { create, isManage, SAME };
