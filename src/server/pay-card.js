'use strict';
/**
 * THE MONEY FOR AN ACCOUNT BILLED BY USE IS USED UP, OR ITS TIME IS OVER, OR IT CANNOT BE COUNTED, BEFORE THE USER — ORCH: one item a right in For you (src/server/team-pay.js has them), with who was stopped by it. Renewed in place as another one is stopped, closed by itself once more was given, or it was taken back.
 *   · THREE PRESSES: more (the same box in which it was given, with nothing chosen beforehand), that is all (the team's is taken back; one of it spends nothing any more), and where it went. Until one of them is pressed nothing changes, and no time decides for the user.
 *   · A USER WHO CLOSED IT IS NOT TOLD THE SAME AGAIN: it comes back only where somebody is stopped whom that item did not name.
 */
const { english } = require('../urgent-model.js'), { eachOf, eachField } = require('../foryou-actions.js'), PAY = require('../team-pay.js');
const i18nKey = (s) => s;   // the marker the i18n check reads

const TYPE = 'team-pay-over', NAMED = 8;
const idOf = (T, r) => `${T}|${r.to}|${r.from}`;

/** THE ITEM's words. `r` = a right as src/server/team-pay.js shows it · `names`: who was stopped · `who`: whose it is, null: the whole team's */
function wordsOf(r, { names = [], who = null, team = '' } = {}) {
  const list = names.slice(0, NAMED).join(', ') + (names.length > NAMED ? ` +${names.length - NAMED}` : ''), on = who ? { name: who } : { team }, much = typeof r.most === 'number' ? PAY.dollars(r.most) : '';
  const text = r.is === 'unpriced' ? (who ? { key: i18nKey('{name} uses a model of which nobody here knows the price'), params: on } : { key: i18nKey('The team {team} uses a model of which nobody here knows the price'), params: on }) : r.is === 'uncounted' ? (who ? { key: i18nKey('What {name} spends by use cannot be counted now'), params: on } : { key: i18nKey('What the team {team} spends by use cannot be counted now'), params: on }) : r.is === 'used' ? (who ? { key: i18nKey('{name} has used up the {sum} for the account billed by use'), params: { ...on, sum: much } } : { key: i18nKey('The team {team} has used up the {sum} for accounts billed by use'), params: { ...on, sum: much } })
    : who ? { key: i18nKey('The time for which {name} may spend by use is over'), params: on } : { key: i18nKey('The time for which the team {team} may spend by use is over'), params: on };
  return { text, detail: [r.is === 'unpriced' ? { key: i18nKey('Who uses it: {names}'), params: { names: list } } : names.length ? { key: i18nKey('Stopped, with what it was at as it stands: {names}'), params: { names: list } } : { key: i18nKey('Nobody was at work at that moment.') },
    r.is === 'unpriced' ? { key: i18nKey('You gave an amount, and what such a model costs cannot be counted into it. Nothing begins there by itself on that account until you set no limit, or it is on another model and you say once more how much. A message of yours still goes, and is paid.') } : r.is === 'uncounted' ? { key: i18nKey('You gave an amount, and for ten minutes nobody could read what was spent. Nothing begins there by itself on that account until it can be read again, or you set no limit. A message of yours still goes, and is paid.') } : { key: i18nKey('Nothing begins there by itself on that account until you give more. Until you press something here it stays so. A message of yours still goes, and is paid.') }] };
}

/**
 * @param {object} o
 * @param {() => object|null} o.tasks       the Task Group store · `pays()`: src/server/team-pay.js · `userTodos()`: For you
 * @param {(key: string) => string} o.nameOf   a member as the user knows it
 */
function create({ tasks, pays, userTodos, nameOf = (k) => k, now = () => Date.now(), log = () => { } }) {
  const of = (u, T) => u.idsWhere((it) => !!it && !!it.action && it.action.type === TYPE && it.action.team === T).map((id) => u.get(id)).filter(Boolean);
  let waits = false; const later = (u) => { if (!u.isHeldUnread?.()) return false; if (!waits && u.whenRead) { waits = true; u.whenRead(() => { waits = false; look(); }, 'whose money for an account billed by use is over'); } return true; };
  function draw(T) {
    const u = userTodos(), P = pays(), tk = tasks(); if (!u || !P || !tk || tk.isHeldUnread() || later(u)) return; const group = tk.get(T), led = group && tk.ledOf(T), its = of(u, T);
    try {
      const over = led ? P.shown(T).map((r) => (r.is === 'open' && r.uncounted ? { ...r, is: 'uncounted', cut: r.uncounted } : r.is === 'open' && r.unpriced ? { ...r, is: 'unpriced', cut: r.unpriced } : r)).filter((r) => !r.ended && !r.old && ['used', 'over', 'uncounted', 'unpriced'].includes(r.is)) : [], ids = new Set(over.map((r) => idOf(T, r)));
      for (const it of its) if (it.status === 'open' && !ids.has(it.action.pay)) { const r = led && P.shown(T).find((x) => idOf(T, x) === it.action.pay); if (r && r.is === 'unknown') continue;   // (not counted yet, as a hub begins: it stands)
        u.resolveAnswered([it.id], !r || r.ended ? 'over' : ['uncounted', 'unpriced'].includes(it.action.is) ? 'goes' : 'given'); }
      for (const r of over) {
        const id = idOf(T, r), mine = its.filter((it) => it.action.pay === id), open = mine.find((it) => it.status === 'open'), last = open || mine.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0] || null, list = r.cut.map((key) => ({ id: key, key, name: String(nameOf(key) || key).slice(0, 80) }));
        const knew = new Set(eachOf('m', last && last.action).map((m) => m.id)); if (!open && last && last.action.is === r.is && last.action.most === String(r.most) && last.action.till === String(r.till) && list.slice(0, NAMED).every((m) => knew.has(m.id))) continue;
        const own = r.to === PAY.TEAM ? null : String(nameOf(r.to) || r.to).slice(0, 80), w = wordsOf(r, { names: list.map((m) => m.name), who: own, team: group.title || '' }), to = r.to === PAY.TEAM ? led.lead || (group.sessions || [])[0] : r.to; if (!to) continue;
        u.add(open ? open.sessionKey : to, { origin: 'server', by: 'agent', kind: 'action', sessionName: nameOf(to) || group.title || null, itemKey: open && open.itemKey ? open.itemKey : `${TYPE}:${id}|${now().toString(36)}`, text: english(w.text), detail: w.detail.map(english).join('\n'), i18n: w,
          action: { type: TYPE, team: T, pay: id, to: r.to, is: r.is, most: String(r.most), till: String(r.till), ...Object.fromEntries(list.slice(0, NAMED).map((m, i) => [`m${i + 1}`, eachField(m)])) } });
      }
    } catch (e) { log(`${T}: that its money for an account billed by use is over could not be shown in For you (${(e && (e.code || e.name)) || 'an error'})`); }
  }
  /** every team once: a start of the hub */
  function look() { const tk = tasks(), u = userTodos(); if (!tk || !u || tk.isHeldUnread() || later(u)) return; for (const T of new Set([...tk.teams(), ...u.idsWhere((it) => it.status === 'open' && !!it.action && it.action.type === TYPE).map((id) => u.get(id).action.team)])) draw(T); }
  return { draw, look };
}
module.exports = { create, wordsOf, TYPE };
