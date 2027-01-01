'use strict';
/**
 * WHO WAS PUT OFF, BEFORE THE USER (piece 3 of spending, 2026-12-31) — ORCH: one item a team in For you, for whoever a lead put on hold there: who, until when, why, and «goes on all the same» for each. Renewed in place as somebody is put
 * off or goes on, closed by itself once nobody is. It asks for nothing and interrupts nobody (no urgency): a lead may put a member off without the user, and the user has the last word.
 *   · A USER WHO CLOSED IT IS NOT TOLD THE SAME AGAIN: it comes back only where somebody is put off whom that item did not name.
 *   · The press is the user's own way to end a hold (`POST /api/teams/:id/hold`, src/routes/teams.js); its other one is a message to that member.
 */
const { english } = require('../urgent-model.js'), { eachOf, eachField } = require('../foryou-actions.js');
const i18nKey = (s) => s;   // the marker the i18n check reads

const TYPE = 'team-hold';
const NAMED = 8;

/** THE ITEM's words. `list` = [{ name, until, why }] → { text, detail: [...] } as { key, params } */
function wordsOf(list) {
  const one = list[0], time = (x) => (x.until ? { time: { at: x.until } } : {});
  return { text: list.length > 1 ? { key: i18nKey('Put off for now: {names}'), params: { names: list.slice(0, NAMED).map((x) => x.name).join(', ') + (list.length > NAMED ? ` +${list.length - NAMED}` : '') } }
    : one.until ? { key: i18nKey('Put off until {time}: {name}'), params: { name: one.name, ...time(one) } } : { key: i18nKey('Put off until its lead lifts it: {name}'), params: { name: one.name } },
  detail: [...list.slice(0, NAMED).map((x) => (x.until ? { key: i18nKey('{name}, until {time}: {why}'), params: { name: x.name, why: x.why, ...time(x) } } : { key: i18nKey('{name}, until its lead lifts it: {why}'), params: { name: x.name, why: x.why } })),
    { key: i18nKey('Nothing starts there by itself until then, and what comes for it is kept. You can write to it at any time: that ends it too.') }] };
}

/**
 * @param {object} o
 * @param {() => object|null} o.holds       src/server/member-holds.js
 * @param {() => object|null} o.tasks       the Task Group store
 * @param {() => object|null} o.userTodos   For you
 * @param {(key: string) => string} o.nameOf   a member as the user knows it
 */
function create({ holds, tasks, userTodos, nameOf = (k) => k, now = () => Date.now(), log = () => { } }) {
  const of = (u, T) => u.idsWhere((it) => !!it && !!it.action && it.action.type === TYPE && it.action.team === T).map((id) => u.get(id)).filter(Boolean);
  /** For you is not read yet: every team is looked at once it is */
  let waits = false; const later = (u) => { if (!u.isHeldUnread?.()) return false; if (!waits && u.whenRead) { waits = true; u.whenRead(() => { waits = false; look(); }, 'who is on hold in a team'); } return true; };
  function draw(T) {
    const u = userTodos(), H = holds(), tk = tasks(); if (!u || !H || !tk || later(u)) return;
    // (A MEMBER IS CALLED AS IT WAS where nobody can say its name now: as a hub starts this is drawn before the conversations stand, and a name that only its chat has is theirs)
    const its = of(u, T), open = its.find((it) => it.status === 'open'), called = new Map(eachOf('m', open && open.action).map((m) => [m.id, m.name])), name = (h) => { const n = nameOf(h.key); return (n && n !== h.key ? n : called.get(h.id)) || h.key; };
    const dark = tk.isHeldUnread(), list = (H.shown || H.all)().filter((h) => h.T === T && !(h.until !== null && now() >= h.until)).map((h) => ({ key: h.key, id: h.id, name: String(name(h)).slice(0, 80), until: h.until, why: h.why || '' }));
    try {
      if (!list.length) { if (open && !dark) u.resolveAnswered([open.id], 'over'); return; }
      const last = open || its.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0] || null, knew = new Set(eachOf('m', last && last.action).map((m) => m.id)); if (!open && last && list.slice(0, NAMED).every((m) => knew.has(m.id))) return;
      const w = wordsOf(list), led = tk.ledOf(T), to = (led && led.lead) || list[0].key, group = tk.get(T);
      u.add(open ? open.sessionKey : to, { origin: 'server', by: 'agent', kind: 'action', sessionName: nameOf(to) || (group && group.title) || null, itemKey: open && open.itemKey ? open.itemKey : `${TYPE}:${T}|${now().toString(36)}`, text: english(w.text), detail: w.detail.map(english).join('\n'), i18n: w, action: { type: TYPE, team: T, ...Object.fromEntries(list.slice(0, NAMED).map((m, i) => [`m${i + 1}`, eachField(m)])) } });
    } catch (e) { log(`${T}: who is on hold could not be shown in For you (${(e && (e.code || e.name)) || 'an error'})`); }
  }
  /** every team once: a start of the hub, and what another hand changed */
  function look() { const tk = tasks(), u = userTodos(); if (!tk || !u || later(u)) return; if (tk.isHeldUnread()) { const H = holds(); for (const T of new Set(((H && H.shown && H.shown()) || []).map((h) => h.T))) draw(T); return; }   // (that store cannot be read: whoever is known to be on hold is shown all the same, and no item is closed by it)
    for (const T of new Set([...tk.teams(), ...u.idsWhere((it) => it.status === 'open' && !!it.action && it.action.type === TYPE).map((id) => u.get(id).action.team)])) draw(T); }
  return { draw, look };
}

module.exports = { create, wordsOf, TYPE };
