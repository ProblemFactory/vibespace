// WHAT ONE OF A TEAM MAY USE, ON THE TEAM'S OWN PAGE (row B-5418; 主开发 r18278 after the owner's picture, lane bl-design): behind a press on that member, each thing with by whom it has it and one press beside it, what is kept
// from it, and whether it may share. The hub says all of it (GET /api/teams/:id/uses, src/server/team-gives.js) and does what is pressed (POST …/uses); ./team-window.js draws the rows and hands the presses here.
//   THE PRESS BESIDE A THING takes away what is the team's: a share is cut, and what the member has by a Task Group is kept from this one alone. What the person gave it by its own name is taken where it was given, so that press
//   opens the conversation's Properties. Where the member may use the thing all the same, that is said, and so is who else has it no more by that press: whoever had it from this one.
// Read again when the lists of who may use what change, or the team does, while a member stands open.
import { escHtml, fetchJson, showToast, getStateSync } from './utils.js';
import { t, resolveLang } from './i18n.js';
import { teamNo, lostWords } from './team-words.js';
import { GROUP_DOOR_KIND, KIND_NAME } from '../may-use-model.js';

const LATER_MS = 300;
const list = (l) => (Array.isArray(l) ? l : []);
/** a thing as the person knows it: its kind, its name, and what of it where one name stands for two */
export function thingWords({ what, name }) {
  const s = String(what || ''), i = s.indexOf(':'), door = s.slice(0, i), id = s.slice(i + 1), kind = KIND_NAME[GROUP_DOOR_KIND[door]];
  const part = door === 'exit' ? (id.endsWith(':run') ? t('commands') : t('network')) : door === 'channel-api' ? t('its raw API') : '', n = part ? t('{name} ({part})', { name: name || id, part }) : name || id;
  return kind ? t('{kind}: {name}', { kind: t(kind), name: n }) : n;
}
/** by whom it has that; `lead`: the key of whoever leads */
export function byWords(from, lead) {
  const word = (s) => (s.by === 'user' ? t('granted by you') : s.by === 'lead' ? t('as the lead') : s.by === 'group' ? t('inherited from “{group}”', { group: s.name || s.id }) : s.by === 'everyone' ? t('available to every conversation') : s.key && s.key === lead ? t('granted by the lead') : t('shared by “{name}”', { name: s.name || s.key || '' }));
  return list(from).map(word).join(resolveLang() === 'en' ? ', ' : '、');
}
/** the press that takes it away: 'cut' the shares (or the lead's place) · 'keep' it from this one · 'props': it is taken where it was given · null: there is none */
export function cutOf(x, { leads = false } = {}) {
  const by = new Set(list(x.from).map((s) => s.by)); if (x.own || !by.size) return null; if (x.rule) return by.has('user') ? 'props' : null;   // (a rule gives many chats at once: no one thing that is taken from one member)
  if (leads && by.has('lead')) return 'cut';   // (what the person gave it by its name besides stands, the answer says so, and its press is there next)
  if (by.has('user') || by.has('everyone')) return 'props'; if (by.has('group')) return leads ? 'props' : 'keep'; return 'cut';
}
const CUT = { cut: () => t('Take back'), keep: () => t('Block for this member'), props: () => t('Change…') };

/**
 * The part of one team's page. `drawn()`: something here is to be drawn anew; `props(key)`: that conversation's Properties, at what it may use; `press`: a button as that page draws it.
 * → { button(m), html(m), has(key): is it open, show(key, on): opened or closed without a press, act(name, el), heard(), only(keys), drop() }
 */
export function usesOf(teamId, { drawn, props, press, leadOf }) {
  const url = `/api/teams/${encodeURIComponent(teamId)}/uses`, open = new Map(); let timer = null, closed = false;
  async function read(key) {
    const st = open.get(key); if (!st) return; const turn = ++st.turn, r = await fetchJson(`${url}?member=${encodeURIComponent(key)}`); if (closed || open.get(key) !== st || turn !== st.turn) return;
    if (r && r.ok) { st.data = r; st.no = null; } else st.no = teamNo(r); drawn();
  }
  const heard = () => { if (closed || timer || !open.size) return; timer = setTimeout(() => { timer = null; for (const key of open.keys()) read(key); }, LATER_MS); };
  const sync = getStateSync(), onGrant = () => heard(); if (sync) { try { sync.init('grants'); sync.on('grants', '*', onGrant); } catch { /* no mirror: a press and the next opening read it */ } }

  const button = (m) => `<button type="button" class="agent-btn" data-act="uses" aria-expanded="${open.has(m.key)}">${escHtml(t('What it may use'))}</button>`;
  function html(m) {
    const st = open.get(m.key); if (!st) return ''; const d = st.data, box = (inner) => `<div class="team-w-use" data-of="${escHtml(m.key)}">${inner}</div>`;
    if (!d) return box(`<div class="team-w-by" role="status">${escHtml(st.no || t('Reading what it may use…'))}</div>${st.no ? press('use-again', t('Try again')) : ''}`);
    const row = (what, words, by, act, button1) => `<li data-key="${escHtml(`${m.key} ${what}`)}" data-what="${escHtml(what)}"><span class="team-w-thing">${escHtml(words)}</span><span class="team-w-by">${escHtml(by)}</span>${act ? press(`use-${act}`, button1) : ''}</li>`;
    const things = list(d.things).map((x) => { const act = cutOf(x, { leads: m.lead }); return row(x.what, thingWords(x), x.own ? t('stored by this conversation') : `${byWords(x.from, leadOf())}${x.alone ? ` · ${t('can’t be shared with others')}` : ''}`, act, act && CUT[act]()); });
    const kept = list(d.kept).map((k) => (k.all ? row('', t('All resources of the team'), t('one record can’t be read'), null) : row(k.what, thingWords(k), k.key ? t('blocked by “{name}”', { name: k.by }) : t('blocked by the lead or you'), 'let', t('Unblock'))));
    const dark = list(d.unknown).map((u) => (u.code === 'vault_locked' ? t('the vault is locked') : t(KIND_NAME[GROUP_DOOR_KIND[u.door]] || u.door)));
    return box(`${st.no ? `<div class="team-w-says" role="status">${escHtml(t('Couldn’t refresh. Showing the last known state.'))} ${press('use-again', t('Try again'))}</div>` : ''}${things.length ? `<ul class="team-w-things">${things.join('')}</ul>` : `<div class="team-w-by">${escHtml(t('No resources granted yet.'))}</div>`}${d.more ? `<div class="team-w-by">${escHtml(t('and {n} more', { n: d.more }))}</div>` : ''}`
      + `${kept.length ? `<div class="team-w-by">${escHtml(t('Blocked for this member:'))}</div><ul class="team-w-things">${kept.join('')}</ul>` : ''}${dark.length ? `<div class="team-w-says" role="note">${escHtml(t('Some of this can’t be read right now: {what}', { what: dark.join(resolveLang() === 'en' ? ', ' : '、') }))}</div>` : ''}`
      + `${m.lead ? '' : `<label class="team-w-share"><input type="checkbox" data-act="use-shares"${d.shares === false ? '' : ' checked'}><span>${escHtml(t('Can share its resources with the team'))}</span></label>`}`);
  }

  const ACTS = { cut: 'cut', keep: 'keep', let: 'let' };
  const show = (key, on) => { if (!on) open.delete(key); else if (!open.has(key)) { open.set(key, { data: null, no: null, turn: 0, busy: false }); read(key); } };
  async function act(name, el) {
    if (name === 'uses') { const key = el.closest('[data-key]').dataset.key; show(key, !open.has(key)); return drawn(); }
    const key = el.closest('.team-w-use').dataset.of, st = open.get(key), what = el.closest('[data-what]')?.dataset.what; if (!st) return undefined;
    if (name === 'use-again') return read(key); if (name === 'use-props') return props(key); if (st.busy) return drawn(true); st.busy = true;
    const body = name === 'use-shares' ? { member: key, act: el.checked ? 'shares' : 'shares_nothing' } : { member: key, act: ACTS[name.slice(4)], what };
    try {
      const r = await fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (closed) return undefined;
      if (!r || !r.ok) showToast(teamNo(r), { type: 'error' });
      else { const says = [body.act !== 'let' && list(r.still).length ? t('It can still use “{thing}”: {by}', { thing: r.thing || what, by: byWords(r.still, leadOf()) }) : '', r.raw ? t('It can use the raw API of that account, which also gives access to this chat.') : '', lostWords(list(r.lost).map((x) => x.name), !!r.unsure, list(r.stays).map((x) => x.name))].filter(Boolean); if (says.length) showToast(says.join(' · '), { type: 'info', duration: 9000 }); }
    } finally { st.busy = false; }
    drawn(true); return read(key);
  }
  /** the members there are now: what stood open for one that is gone goes with it */
  const only = (keys) => { for (const key of open.keys()) if (!keys.includes(key)) open.delete(key); };
  /** …the names of the things, for one line (./team-panel.js); null: not read yet */
  const words = (key) => { const d = open.get(key)?.data; return d ? list(d.things).map(thingWords) : null; };
  return { button, html, words, has: (key) => open.has(key), show, act, heard, only, drop() { closed = true; clearTimeout(timer); try { sync?.off('grants', '*', onGrant); } catch { /* none */ } } };
}
