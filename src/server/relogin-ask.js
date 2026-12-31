'use strict';
/**
 * ORCH — A HELD SIGN-IN's QUESTION IN «FOR YOU» (2.369.468). An account's row asks «is the new sign-in the same account?» (src/accounts.js `reloginAsk`) and nothing runs on it until the answer; a person who
 * signed in on another device, or closed Manage agents, never saw it. ONE item a row, with the question's two answers as its presses (src/foryou-actions.js `relogin-ask`), filed when the row begins to
 * ask and closed by itself once it asks no more, wherever that was answered: the accounts list is the one record, and this module only follows it (`heard`, at every change of the list and at the start).
 * It says the row's NAME as it is: a row renamed since has its words again in the same item (another row may bear the old name by then).
 * An item the person hid stays hidden: a question is filed once (`askedAt`), its row goes on asking. One that is opened again (an older page's ↺, a script) although its question is over is closed again at the
 * next change of the list, and an answer that finds nothing waiting is such a change: it asked, and its own buttons could not end it.
 */
const { trayWords } = require('../relogin-words.js');
const INBOX_KEY = 'webui:relogin-ask', TYPE = 'relogin-ask';
const fill = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => String(p[k] == null ? '' : p[k]));

function create({ todos = () => null, log = (l) => console.warn(l) } = {}) {
  const T = () => { try { return todos() || null; } catch { return null; } };
  let mine = [], asks = [], answered = new Set(), done = '', waits = false;   // the questions the list holds, the rows that say what was answered; what the tray was last brought to; `mine`: the items this module has filed or found
  const sigOf = (l) => JSON.stringify(l.map((a) => [a.id, a.name, a.at]));
  function bring() {
    const t = T(); if (!t) return;
    if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) { if (!waits && typeof t.whenRead === 'function') { waits = true; t.whenRead(() => { waits = false; bring(); }, 'the accounts’ questions about a new sign-in'); } return; }
    const filed = () => t.idsWhere((i) => i.sessionKey === INBOX_KEY && !!i.action && i.action.type === TYPE), items = filed().map((id) => t.get(id)).filter(Boolean);   // closed ones too: a question the person hid is not filed again
    let whole = true;
    for (const i of items) if (i.status === 'open' && !asks.some((a) => a.id === i.action.accountId && String(a.at) === i.action.askedAt)) {
      try { t.setStatus(i.id, 'done', answered.has(i.action.accountId) ? 'answered' : 'over'); } catch (e) { whole = false; log(`[relogin] a For-you item about a new sign-in was not closed (${(e && e.code) || 'error'})`); }
    }
    for (const a of asks) {
      const w = trayWords(a.ask, a.name), text = fill(w.key, w.params);
      if (items.some((i) => i.action.accountId === a.id && i.action.askedAt === String(a.at) && (i.status !== 'open' || i.text === text))) continue;   // filed: hidden by the person, or it says what it is to say
      try {
        t.add(INBOX_KEY, { origin: 'login', kind: 'action', urgency: 'normal', by: 'agent', sessionName: 'Manage Agents', text, i18n: { text: { key: w.key, params: w.params } },
          action: { type: 'relogin-ask', accountId: a.id, askedAt: String(a.at) }, itemKey: `relogin-ask:${a.id}`, openCap: Math.max(20, asks.length) });
      } catch (e) { whole = false; log(`[relogin] the question about a new sign-in was not filed in For you (${(e && e.code) || 'error'}); its row asks it`); }
    }
    mine = filed(); if (whole) done = sigOf(asks);
  }
  /** the accounts list as it is now (every change, and the start) */
  function heard(list) {
    if (!list || !Array.isArray(list.accounts) || list.held) return;   // an unread list answers nothing: neither «asked» nor «answered»
    asks = list.accounts.filter((a) => a && a.reloginAsk).map((a) => ({ id: a.id, name: String(a.name || a.id).slice(0, 60), at: Number(a.reloginAsk.at) || 0, ask: a.reloginAsk }));
    answered = new Set(list.accounts.filter((a) => a && a.reloginDone).map((a) => a.id));
    const t = T(), again = !!t && mine.some((id) => { const i = t.get(id); return !!i && i.status === 'open' && !!i.action && !asks.some((a) => a.id === i.action.accountId && String(a.at) === i.action.askedAt); });
    if (sigOf(asks) !== done || again) bring();
  }
  return { heard };
}
module.exports = { create, INBOX_KEY, TYPE };
