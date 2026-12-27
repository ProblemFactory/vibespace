// WHAT ONE OF A TEAM MAY DO TO THE OTHERS, ON THE TEAM'S OWN PAGE (row B-5418; 主开发 r18278 after the owner's picture, lane bl-design): the chips under a member, and the form behind «Change its rights…».
// The hub says how it stands (GET /api/teams/:id, `rights` of each member: src/server/team-manage.js rowsFor) and is asked to save it (POST …/rights): ALL that this member has from the lead's place, over the stamp of
// what was read. What another member gave it stands beside, each with a press that takes it back (DELETE …/rights): it hangs on that member and is no row of this form.
//   A LIST WITH NOBODY TICKED gives nothing, and the form says so where it stands. Whoever left the team since is in no list here, and its name goes with the next save.
import { createModalShell, escHtml, fetchJson, showToast } from './utils.js';
import { t, resolveLang } from './i18n.js';
import { teamNo } from './team-words.js';
import { OWN, TO_GIVE, TO_NOBODY } from './team-model.js';

const list = (l) => (Array.isArray(l) ? l : []), free = (act) => TO_NOBODY.includes(act), and = (l) => l.join(resolveLang() === 'en' ? ', ' : '、');
/** each right: its name, and what has to be said beside it */
const RIGHT = {
  open: [() => t('Open new members'), () => t('its folder and its agent are chosen as it is opened')],
  end: [() => t('Stop, resume and archive')],
  set: [() => t('Change the model, the effort and the mode')],
  give: [() => t('Give and take rights to use things'), () => t('only what it has itself')],
  words: [() => t('Rewrite the name and the line you read about them')],
  counts: [() => t('See how much they write to each other'), () => t('only how many messages, no words of them')],
  report: [() => t('Speak to you first'), () => t('without it, it can still answer you')],
};
export const rightName = (act) => (Object.hasOwn(RIGHT, act) ? RIGHT[act][0]() : act);
/** over whom a row says it is, in words */
const reach = (over, nameOf) => (over === 'team' ? t('the whole team') : and(list(over).map((k) => (k === OWN ? t('those it opens') : nameOf(k)))));

/** THE CHIPS of one member: a right each, with whom it is over; one that another member gave says by whom; none is said too */
export function rightChips(m, nameOf) {
  const r = m.rights || {}, chip = (words, tip = '') => `<span class="team-w-chip"${tip ? ` title="${escHtml(tip)}"` : ''}>${escHtml(words)}</span>`, one = (act, over) => (free(act) || !over ? rightName(act) : `${rightName(act)} · ${over}`);
  const all = [...list(r.rows).map((x) => chip(one(x.act, reach(x.over, nameOf)), x.pass ? t('It may pass this on') : '')), ...list(r.by).map((x) => chip(one(x.act, reach(x.over, nameOf)), t('from “{name}”', { name: nameOf(x.by) })))];
  return `<div class="team-w-chips">${all.join('') || `<span class="team-w-none">${escHtml(t('Manages nobody'))}</span>`}</div>`;
}
/** may it speak to the person first */
export const speaksFirst = (m) => [...list((m.rights || {}).rows), ...list((m.rights || {}).by)].some((x) => x.act === 'report');

/** the form of what stands: { act: { k: '' | 'has' | 'own' | 'pick' | 'team', ids, own, pass } }. `here`: the keys of whom it can be over; `own` beside names is kept where it stood */
export function formOfRights(rows, here) {
  const by = new Map(list(rows).map((r) => [r.act, r]));
  return Object.fromEntries(TO_GIVE.map((act) => {
    const r = by.get(act), names = r && Array.isArray(r.over) ? r.over : [], ids = names.filter((k) => here.includes(k)), own = names.includes(OWN); if (!r) return [act, { k: '', ids: [], own: false, pass: false }];
    return [act, { k: free(act) ? 'has' : r.over === 'team' ? 'team' : own && !ids.length ? 'own' : 'pick', ids, own: own && ids.length > 0, pass: !!r.pass }];
  }));
}
/** …and what it asks the hub to keep. A list with nobody in it is no right */
export const rightsFrom = (form) => TO_GIVE.flatMap((act) => { const v = form[act], over = v.k === 'team' ? 'team' : v.k === 'own' ? [OWN] : v.k === 'pick' ? [...(v.own ? [OWN] : []), ...v.ids] : []; return !v.k || (v.k === 'pick' && !over.length) ? [] : [{ act, ...(free(act) ? {} : { over }), pass: v.pass }]; });

const NO = {
  list_changed: () => t('What it may do was changed elsewhere since: it is shown as it stands now, and yours was not saved'),
  nothing_to_take: () => t('It does not have that any more'),
  list_full: () => t('This team has as many rights given as its record can hold. Take one back first.'),
  on_lead: () => t('It leads the team by now, and may do all of it'),
};
const refused = (r) => showToast(r && Object.hasOwn(NO, r.code) ? NO[r.code]() : teamNo(r), { type: 'error' });
/** what went with it from others is said once */
const said = (r) => { if (list(r.fell).length) showToast(t('Who had it through this member has it no more: {names}', { names: and(r.fell) }), { type: 'info', duration: 9000 }); };

/**
 * THE FORM. `member`: as GET /api/teams/:id gave it; `others`: whom it can be over ([{ key, name }]); `nameOf(key)`; `moved()`: something was changed, the page reads the team again
 */
export async function askRights({ teamId, member, name, others, nameOf, moved }) {
  const url = `/api/teams/${encodeURIComponent(teamId)}/rights`, call = (method, body) => fetchJson(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), keys = others.map((o) => o.key);
  let r = member.rights || {}, form = formOfRights(r.rows, keys), was = JSON.stringify(rightsFrom(form)), busy = false;
  const dirty = () => JSON.stringify(rightsFrom(form)) !== was;
  // not the subject: others — whom a right can be over, the team's other members as they are now (asked again for the same member it is raised as it stands)
  const { body, close, raised, ready } = createModalShell({ id: 'team-rights', key: `${teamId} ${member.key}`, title: t('What “{name}” may do in this team', { name }), minWidth: 'min(620px, 94vw)', escapeToClose: true, unsaved: { isDirty: dirty, save: () => save() }, kind: 'form' });
  if (raised) return; if (!(await ready)) return; body.classList.add('team-r');

  const stands = (next) => { r = next; form = formOfRights(r.rows, keys); was = JSON.stringify(rightsFrom(form)); draw(); };
  const rowHtml = (act) => {
    const v = form[act], beside = RIGHT[act][1], choices = free(act) ? [['', t('No')], ['has', t('Yes')]] : [['', t('No')], ['own', t('Those it opens')], ['pick', t('By name')], ['team', t('The whole team')]];
    const seg = choices.map(([k, words]) => `<button type="button" class="${v.k === k ? 'on' : ''}" data-k="${k}" aria-pressed="${v.k === k}">${escHtml(words)}</button>`).join('');
    const tick = (attr, on, words) => `<label class="team-r-tick"><input type="checkbox" ${attr}${on ? ' checked' : ''}><span>${escHtml(words)}</span></label>`, picks = v.k !== 'pick' ? '' : `${v.own ? tick('data-own', true, t('Those it opens')) : ''}${others.map((o) => tick(`data-id="${escHtml(o.key)}"`, v.ids.includes(o.key), o.name)).join('')}`;
    const none = v.k === 'pick' && !v.ids.length && !v.own ? `<span class="team-r-none">${escHtml(others.length ? t('Nobody is ticked, so it is not given.') : t('There is nobody else in this team yet, so it is not given.'))}</span>` : '';
    return `<div class="team-r-what">${escHtml(rightName(act))}${beside ? ` <span class="ns-lab-hint">${escHtml(beside())}</span>` : ''}</div><span class="ns-seg" role="group" aria-label="${escHtml(rightName(act))}">${seg}</span>${v.k ? `<div class="team-r-sub">${picks}${none}${tick('data-pass', v.pass, t('It may pass this on'))}</div>` : ''}`;
  };
  const byHtml = () => (list(r.by).length ? `<div class="team-r-by"><span>${escHtml(t('From other members'))}</span>${r.by.map((x, i) => `<div><span>${escHtml(`${rightName(x.act)}${free(x.act) ? '' : ` · ${reach(x.over, nameOf)}`}`)}</span><span class="team-w-by">${escHtml(t('from “{name}”', { name: nameOf(x.by) }))}</span><button type="button" class="agent-btn" data-cut="${i}">${escHtml(t('Take back'))}</button></div>`).join('')}</div>` : '');
  function draw() {
    body.innerHTML = `${TO_GIVE.map((act) => `<div class="team-r-row" data-act="${act}">${rowHtml(act)}</div>`).join('')}${byHtml()}<p class="team-w-hint">${escHtml(t('Nobody acts on the lead. What you take back here goes from everybody who has it through this member.'))}</p><div class="dialog-buttons"><button type="button" class="agent-btn" data-shut>${escHtml(t('Cancel'))}</button><button type="button" class="btn-create" data-save>${escHtml(t('Save'))}</button></div>`;
  }
  /** one right drawn anew; the hand stays on what it held there */
  const redraw = (row, find) => { row.innerHTML = rowHtml(row.dataset.act); (row.querySelector(find) || row.querySelector('button.on'))?.focus(); };
  async function save() {
    if (busy) return false; busy = true;
    try { const a = await call('POST', { member: member.key, rights: rightsFrom(form), base: r.stamp }); if (a && a.ok) { said(a); was = JSON.stringify(rightsFrom(form)); moved(); return true; } refused(a); if (a && Array.isArray(a.rows)) stands(a); moved(); return false; } finally { busy = false; }
  }
  async function cut(x) {
    if (busy) return; busy = true;
    try { const a = await call('DELETE', { member: member.key, act: x.act, by: x.by }); if (a && a.ok) said(a); else refused(a); if ((a && a.ok) || (a && a.code === 'nothing_to_take')) { r = { ...r, by: r.by.filter((y) => y !== x) }; const at = body.querySelector('.team-r-by'); if (at) at.outerHTML = byHtml(); } moved(); } finally { busy = false; }
  }
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const row = b.closest('[data-act]');
    if (row && b.dataset.k !== undefined) { const v = form[row.dataset.act]; if (v.k === b.dataset.k) return; v.k = b.dataset.k; if (!v.k) v.pass = false; redraw(row, `[data-k="${v.k}"]`); } else if (b.dataset.cut !== undefined) cut(r.by[Number(b.dataset.cut)]); else if (b.matches('[data-shut]')) close(); else if (b.matches('[data-save]')) save().then((done) => { if (done) close(); });
  });
  body.addEventListener('change', (e) => {
    const x = e.target, row = x.closest('[data-act]'); if (!row) return; const v = form[row.dataset.act];
    if (x.matches('[data-pass]')) { v.pass = x.checked; return; } if (x.matches('[data-own]')) { v.own = x.checked; return; }
    if (x.dataset.id === undefined) return; v.ids = x.checked ? [...v.ids, x.dataset.id] : v.ids.filter((k) => k !== x.dataset.id); redraw(row, `[data-id="${CSS.escape(x.dataset.id)}"]`);
  });
  draw();
}
