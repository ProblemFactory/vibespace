// WHAT ONE OF A TEAM MAY DO TO THE OTHERS, ON THE TEAM'S OWN PAGE (row B-5418; 主开发 r18278 after the owner's picture, lane bl-design): the lines in its panel, and the form behind «Change its rights…».
// The hub says how it stands (GET /api/teams/:id, `rights` of each member: src/server/team-manage.js rowsFor) and is asked to save it (POST …/rights): ALL that this member has from the lead's place, over the stamp of
// what was read. What another member gave it stands beside, each with a press that takes it back (DELETE …/rights): it hangs on that member and is no row of this form.
//   A LIST WITH NOBODY TICKED gives nothing, and the form says so where it stands.
//   CHANGED ELSEWHERE MEANWHILE, nothing is saved: what the person changed here stays as it was ticked, with what stands now beside it, and every other line is drawn as it stands. Whoever came, left or leads since is on the lists as it is now.
import { createModalShell, escHtml, fetchJson, showToast } from './utils.js';
import { lateFocus, startNow } from './late-focus.js';
import { t, tc, resolveLang } from './i18n.js';
import { teamNo } from './team-words.js';
import { OWN, ACTS, TO_NOBODY } from './team-model.js';
import { row, table } from './team-bits.js';

const list = (l) => (Array.isArray(l) ? l : []), free = (act) => TO_NOBODY.includes(act), and = (l) => l.join(resolveLang() === 'en' ? ', ' : '、');
/** each right: its name, and what has to be said beside it */
const RIGHT = {
  open: [() => t('Open new members'), () => t('its folder and its agent are chosen as it is opened')],
  end: [() => t('Stop, resume and archive')],
  set: [() => t('Change the model, the effort and the mode')],
  give: [() => t('Give and take rights to use things'), () => t('Everybody may let the others use what it has. With this one it may also take that back from somebody, keep a thing from them, and take away what another member let them do')],
  context: [() => t('Choose what they are told automatically'), () => t('all of the team’s material, some rows of it, or nothing')],
  words: [() => t('Rewrite the name and the line you read about them')],
  counts: [() => t('See how much they write to each other'), () => t('only how many messages, no words of them')],
  report: [() => t('Speak to you first'), () => t('without it, it can still answer you')],
  ask: [() => t('Put questions to you'), () => t('without it, what it asks goes to whoever leads')],
};
export const rightName = (act) => (Object.hasOwn(RIGHT, act) ? RIGHT[act][0]() : act);
/** over whom a row says it is, in words */
const reach = (over, nameOf) => (over === 'team' ? t('the whole team') : and(list(over).map((k) => (k === OWN ? t('those it opens') : nameOf(k)))));

/** WHAT ONE MAY DO TO THE OTHERS → [{ name, over: whom, in words ('': a right that is over nobody), pass: it may pass it on, by: the member that gave it | null: it has it from the lead's place }] */
export function rightsList(m, nameOf) {
  const r = m.rights || {}, one = (x, by) => ({ name: rightName(x.act), over: free(x.act) ? '' : reach(x.over, nameOf), pass: !!x.pass, by });
  return [...list(r.rows).map((x) => one(x, null)), ...list(r.by).map((x) => one(x, x.label || nameOf(x.by)))];   // (`label`: it was given from the place of whoever is in charge of that one)
}
/** WHAT ONE MAY DO TO THE OTHERS, for its panel: a line for whom, and behind it what it may do there, whose a right is where another member gave it, and whether it may be passed on; that it is nothing is said too. What it may do toward the person is a line of its own.
 *  (As chips that began with the act, «… · the whole team», three of three read them under «Whom it may direct» as what others may do to this one; and with whom before the act, that head left two of two to find out what the right half is) */
export function rightRows(m, nameOf, more = []) {
  const by = new Map(), you = [], says = (l) => l.map((x) => `<span class="team-w-may">${escHtml(x)}</span>`).join(''), whom = tc('team', 'What it may do to the others');
  for (const x of rightsList(m, nameOf)) { const l = x.over ? by.get(x.over) || by.set(x.over, []).get(x.over) : you; l.push([x.name, x.by ? t('from “{name}”', { name: x.by }) : '', x.pass ? t('may pass it on') : ''].filter(Boolean).join(' · ')); }
  const all = [...more.map(([k, w]) => [k, [w]]), ...by]; return (all.length ? `<h4>${escHtml(whom)}</h4>${table(all.map(([k, l]) => row(k, says(l))))}` : table([row(whom, escHtml(tc('team', 'nothing')))])) + table(you.length ? [row(tc('team', 'Toward you'), says(you))] : []);
}
/** may it open, direct or end others by a right of its own? `acts`: one of these */
export const managesSome = (m, acts = ['open', 'end', 'set']) => [...list((m.rights || {}).rows), ...list((m.rights || {}).by)].some((x) => acts.includes(x.act));
/** may it speak to the person first */
export const speaksFirst = (m) => [...list((m.rights || {}).rows), ...list((m.rights || {}).by)].some((x) => x.act === 'report');

/** ONE PRESS AFTER THE OTHER: a Save that comes while something is being taken back waits for its answer, and so the other way round. None is swallowed, and one that fails holds up nobody */
export const inTurn = () => { let last = Promise.resolve(); return (act) => { const r = last.then(act); last = r.catch(() => { }); return r; }; };
/** …and SAVE PRESSED TWICE is one save; what was ticked between the two goes with the second, once the first is done. Where that one was refused nothing more is sent: the person looks at what stands first */
export const savePress = (turn, saves, dirty) => { let on = null; const save = (...a) => (on ? on.then((ok) => (ok && dirty() ? save(...a) : ok)) : (on = turn(() => saves(...a)).finally(() => { on = null; }))); return save; };

/** the form of what stands: { act: { k: '' | 'has' | 'own' | 'pick' | 'team', ids, own, pass } }. `here`: the keys of whom it can be over; `own`: whom that member opens itself, by itself or beside names */
export function formOfRights(rows, here) {
  const by = new Map(list(rows).map((r) => [r.act, r]));
  return Object.fromEntries(ACTS.map((act) => {
    const r = by.get(act), names = r && Array.isArray(r.over) ? r.over : [], ids = here.filter((k) => names.includes(k)), own = names.includes(OWN); if (!r) return [act, { k: '', ids: [], own: false, pass: false }];
    return [act, { k: free(act) ? 'has' : r.over === 'team' ? 'team' : own && !ids.length ? 'own' : 'pick', ids, own, pass: !!r.pass }];
  }));
}
/** …and what it asks the hub to keep. A list with nobody in it is no right */
const rowOf = (act, v) => { const over = v.k === 'team' ? 'team' : v.k === 'own' ? [OWN] : v.k === 'pick' ? [...(v.own ? [OWN] : []), ...v.ids] : []; return !v.k || (v.k === 'pick' && !over.length) ? [] : [{ act, ...(free(act) ? {} : { over }), pass: v.pass }]; };
export const rightsFrom = (form) => ACTS.flatMap((act) => rowOf(act, form[act]));
/**
 * THE FORM ON WHAT STANDS NOW. `mine`: as the person left it; `was`: as it was drawn from the hub; `now`: what stands there → { form, beside: { act: the row that stands, or null } }: a line the person changed stays as it is, less whoever is on no
 * list any more, and `beside` it goes what stands where that is another; every line it did not touch is what stands
 */
export function formAgain(mine, was, now, here) {
  const one = (act, v) => JSON.stringify(rowOf(act, v)), beside = {};
  const form = Object.fromEntries(ACTS.map((act) => { if (one(act, mine[act]) === one(act, was[act])) return [act, { ...now[act] }]; const v = { ...mine[act], ids: here.filter((k) => mine[act].ids.includes(k)) }; if (one(act, v) !== one(act, now[act])) beside[act] = rowOf(act, now[act])[0] || null; return [act, v]; }));
  return { form, beside };
}

const NO = {
  list_changed: () => t('This was changed somewhere else meanwhile, so nothing was saved. What you changed here is kept, with what stands now beside it. Look at it, then press Save again.'),
  over_leads: (r, nameOf) => t('Nothing was saved yet: “{name}” leads the team by now, and nobody acts on the lead. The lists are without it now.', { name: nameOf(r.who) }),
  over_gone: (r, nameOf) => t('Nothing was saved yet: “{name}” is not in this team any more. The lists are without it now.', { name: nameOf(r.who) }),
  nothing_to_take: () => t('It does not have that any more'),
  member_away: () => t('It is archived, so nothing is given to it. Bring it back first.'),
  list_full: () => t('This team has as many rights given as its record can hold. Take one back first.'),
  on_lead: () => t('It leads the team by now, and may do all of it. Nothing was saved.'),
};
const refused = (r, nameOf) => showToast(r && Object.hasOwn(NO, r.code) ? NO[r.code](r, nameOf) : teamNo(r), { type: 'error' });
/** what went with it from others is said once */
const said = (r) => {
  if (list(r.fell).length) showToast(t('Who had it through this member has it no more: {names}', { names: and(r.fell) }), { type: 'info', duration: 9000 });
  if (list(r.less).length) showToast(t('Who had it through this member has it over fewer now: {names}', { names: and(r.less) }), { type: 'info', duration: 9000 });
};

/**
 * THE FORM. `member`: as GET /api/teams/:id gave it; `others`: whom it can be over ([{ key, name }]); `nameOf(key)`; `moved()`: something was changed, the page reads the team again
 */
export async function askRights({ teamId, member, name, others, nameOf, moved }) {
  const url = `/api/teams/${encodeURIComponent(teamId)}/rights`, call = (method, body) => fetchJson(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), names = new Map(others.map((o) => [o.key, o.name])), called = (k) => names.get(k) || nameOf(k);
  let r = member.rights || {}, whom = others, beside = {};   // `whom`: over whom a right can be now; `beside`: what stands at the hub where the person's pick is another
  const here = () => whom.map((o) => o.key); let read = formOfRights(r.rows, here()), form = formOfRights(r.rows, here());   // `read`: the form as it was drawn from the hub
  const dirty = () => JSON.stringify(rightsFrom(form)) !== JSON.stringify(rightsFrom(read));
  // not the subject: others — whom a right can be over, the team's other members as they are now (asked again for the same member it is raised as it stands)
  const { body, close, raised, ready } = createModalShell({ id: 'team-rights', key: `${teamId} ${member.key}`, title: t('What “{name}” may do in this team', { name }), minWidth: 'min(620px, 94vw)', escapeToClose: true, unsaved: { isDirty: dirty, save: () => save() }, kind: 'form' });
  if (raised) return; if (!(await ready)) return; body.classList.add('team-r');

  /** a No that says how it stands now, or whom a right can be over now */
  function again(a, since) { if (Array.isArray(a.others)) whom = a.others.map((key) => ({ key, name: called(key) })); if (Array.isArray(a.rows)) r = a; const now = formOfRights(r.rows, here()); ({ form, beside } = formAgain(form, read, now, here())); read = now; draw(since); }
  const standing = (row) => t('Now: {value}', { value: !row ? t('No') : [free(row.act) ? t('Yes') : reach(row.over, called), row.pass ? t('may pass it on') : ''].filter(Boolean).join(' · ') });
  const rowHtml = (act) => {
    const v = form[act], hint = RIGHT[act][1], choices = free(act) ? [['', t('No')], ['has', t('Yes')]] : [['', t('No')], ['own', t('Those it opens')], ['pick', t('By name')], ['team', t('The whole team')]];
    const seg = choices.map(([k, words]) => `<button type="button" class="${v.k === k ? 'on' : ''}" data-k="${k}" aria-pressed="${v.k === k}">${escHtml(words)}</button>`).join('');
    const tick = (attr, on, words, more = '') => `<label class="team-r-tick"><input type="checkbox" ${attr}${on ? ' checked' : ''}><span>${escHtml(words)}${more ? ` <span class="ns-lab-hint">${escHtml(more)}</span>` : ''}</span></label>`, picks = v.k !== 'pick' ? '' : `${tick('data-own', v.own, t('Those it opens'))}${whom.map((o) => tick(`data-id="${escHtml(o.key)}"`, v.ids.includes(o.key), o.name)).join('')}`;
    const none = v.k === 'pick' && !v.ids.length && !v.own ? `<span class="team-r-none">${escHtml(whom.length ? t('Nobody is ticked, so it is not given.') : t('There is nobody else in this team yet, so it is not given.'))}</span>` : '';
    return `<div class="team-r-what">${escHtml(rightName(act))}${hint ? ` <span class="ns-lab-hint">${escHtml(hint())}</span>` : ''}</div><span class="ns-seg" role="group" aria-label="${escHtml(rightName(act))}">${seg}</span>${v.k ? `<div class="team-r-sub">${picks}${none}${tick('data-pass', v.pass, t('It may pass this on'), v.k === 'team' ? t('given on for the whole team, it holds over this one too') : '')}</div>` : ''}${Object.hasOwn(beside, act) ? `<div class="team-r-now">${escHtml(standing(beside[act]))}</div>` : ''}`;
  };
  const byHtml = () => (list(r.by).length ? `<div class="team-r-by"><span>${escHtml(t('From other members'))}</span>${r.by.map((x, i) => `<div><span>${escHtml(`${rightName(x.act)}${free(x.act) ? '' : ` · ${reach(x.over, called)}`}`)}</span><span class="team-w-by">${escHtml(t('from “{name}”', { name: called(x.by) }))}</span><button type="button" class="agent-btn" data-cut="${i}">${escHtml(t('Take back'))}</button></div>`).join('')}</div>` : '');
  function draw(since) {
    const held = body.contains(document.activeElement);
    body.innerHTML = `${ACTS.map((act) => `<div class="team-r-row" data-act="${act}">${rowHtml(act)}</div>`).join('')}${byHtml()}<p class="team-w-hint">${escHtml(t('Nobody acts on the lead. What you take back here goes from everybody who has it through this member.'))}</p><div class="dialog-buttons"><button type="button" class="agent-btn" data-shut>${escHtml(t('Cancel'))}</button><button type="button" class="btn-create" data-save>${escHtml(t('Save'))}</button></div>`; if (held) lateFocus({ focus: () => body.querySelector('[data-save]').focus({ preventScroll: true }) }, { win: { content: body }, since });
  }
  /** one right drawn anew; the hand stays on what it held there */
  const redraw = (row, find) => { row.innerHTML = rowHtml(row.dataset.act); (row.querySelector(find) || row.querySelector('button.on'))?.focus(); };
  const turn = inTurn();
  const press = savePress(turn, saves, dirty), save = () => press(startNow());
  async function saves(since) {
    const sent = structuredClone(form), a = await call('POST', { member: member.key, rights: rightsFrom(sent), base: r.stamp }); if (a && a.ok) { said(a); read = sent; r = { ...r, rows: a.rows, stamp: a.stamp }; beside = {}; moved(); if (dirty()) draw(since); return true; } refused(a, called); if (a && Array.isArray(a.others)) again(a, since); moved(); return false;
  }
  const cut = (x) => { if (!x || x.goes) return; x.goes = true; turn(() => cuts(x)).finally(() => { x.goes = false; }); };
  async function cuts(x) {
    const a = await call('DELETE', { member: member.key, act: x.act, by: x.by }); if (a && a.ok) said(a); else refused(a, called); if ((a && a.ok) || (a && a.code === 'nothing_to_take')) { r = { ...r, by: list(r.by).filter((y) => y.act !== x.act || y.by !== x.by) }; const at = body.querySelector('.team-r-by'); if (at) at.outerHTML = byHtml(); } moved();
  }
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const row = b.closest('[data-act]');
    if (row && b.dataset.k !== undefined) { const v = form[row.dataset.act]; if (v.k === b.dataset.k) return; if (b.dataset.k === 'pick' && v.k === 'own') v.own = true; v.k = b.dataset.k; if (!v.k) v.pass = false; redraw(row, `[data-k="${v.k}"]`); } else if (b.dataset.cut !== undefined) cut(r.by[Number(b.dataset.cut)]); else if (b.matches('[data-shut]')) close(); else if (b.matches('[data-save]')) save().then((done) => { if (done && !dirty()) close(); });
  });
  body.addEventListener('change', (e) => {
    const x = e.target, row = x.closest('[data-act]'); if (!row) return; const v = form[row.dataset.act];
    if (x.matches('[data-pass]')) { v.pass = x.checked; return; } if (x.matches('[data-own]')) { v.own = x.checked; redraw(row, '[data-own]'); return; }
    if (x.dataset.id === undefined) return; v.ids = here().filter((k) => (k === x.dataset.id ? x.checked : v.ids.includes(k))); redraw(row, `[data-id="${CSS.escape(x.dataset.id)}"]`);
  });
  draw();
}
