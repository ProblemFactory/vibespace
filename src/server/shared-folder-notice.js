'use strict';
/**
 * A SHARED FOLDER THAT A MACHINE DOES NOT LET IN IS SAID (row B-907c, 主开发 r17076, lane bl-ci).
 *
 * A paired machine whose Hub automation lets VibeSpace do nothing there by itself gets no copy of a Task Group's folder: its conversations
 * are told of files that are not there, and only the journal said why. ONE lasting For-you notice a machine and group (its one caller:
 * src/server/task-groups-wiring.js ctxSync, the copy's 60 s timer), found by its own key and never by its words, so a restart finds it again.
 * ITS END IS THIS FILE'S: a copy that got through, another answer of that machine, or no conversation of the group there for FOLDER_ROUNDS
 * rounds of the timer in a row (one is taken up again within a minute, and at a start they come back one by one). A person who closed it, or
 * cleared its content (whatever its status), is not told twice of one episode. Only the list's own Never is told here (its caller judges it). A machine that ASKS first has the asker's own standing notice for it (src/hub-act-policy.js, consequence
 * `folder`): never two notices of one cause.
 */
const FOLDER_INBOX = 'machines', FOLDER_KEY = 'shared-folder:', FOLDER_ENDED = 'system', FOLDER_ROUNDS = 3, OPEN_CAP = 500;   // OPEN_CAP: B-a824's law 1, one a machine and group: never refused by the limit of twenty meant for an agent that loops
const i18nKey = (k) => k;   // the extraction marker scripts/i18n-extract.mjs reads
const FOLDER_TEXT = i18nKey('The shared folder of {group} does not reach {machine}');
const FOLDER_WHY = i18nKey('{machine} lets VibeSpace do nothing there by itself, so the files of this Task Group are not copied there: a conversation of the group on that machine finds none, or an old copy.');
const FOLDER_HOW = i18nKey('To let them through, set its Hub automation to Always allow (open this notice: Machines → {machine} → Who can use it).');
const FOLDER_END = i18nKey('This notice goes by itself once the folder gets through, or once no conversation of the group is left on that machine.');
function wordsOf({ machine, group }) {
  const clean = (s, or) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || or;
  const p = { machine: clean(machine, 'a machine'), group: clean(group, 'a Task Group') }, fill = (k) => k.replace(/\{(\w+)\}/g, (m, n) => (n in p ? p[n] : m)), lines = [FOLDER_WHY, FOLDER_HOW, FOLDER_END];
  return { text: fill(FOLDER_TEXT), detail: lines.map(fill).join('\n'), i18n: { text: { key: FOLDER_TEXT, params: p }, detail: lines.map((key) => ({ key, params: p })) } };
}
/** → { refused(key, names), over(key), round(liveKeys) }: `key` = `<machine id>:<group id>`; `round` = one pass of the timer with the keys it met. */
function create({ getUserTodos = () => null, log = console } = {}) {
  const missing = new Map(); let failSaid = null;   // key → the rounds in a row that met no conversation of it; the last cause of a filing that failed, said once
  const store = () => { try { const todos = getUserTodos(); return todos && typeof todos.itemsWithKeyPrefix === 'function' && !(typeof todos.isHeldUnread === 'function' && todos.isHeldUnread()) ? todos : null; } catch { return null; } };   // none yet, or held unread: nothing is filed or ended against it
  const itemsOf = (todos, prefix) => todos.itemsWithKeyPrefix(prefix).filter((i) => i.sessionKey === FOLDER_INBOX);   // one its person cleared off the list too: it was said
  const endedOf = (i) => i.status !== 'open' && (i.resolvedBy === FOLDER_ENDED || i.endedBy === FOLDER_ENDED);
  const tried = (fn) => { try { fn(); failSaid = null; } catch (e) { const why = (e && (e.code || e.name)) || 'no cause named'; if (failSaid !== why) { failSaid = why; log.warn?.(`[ctx-sync] the notice of a shared folder that is not let in was not written: ${why}`); } } };
  const end = (todos, i) => tried(() => { if (i.status === 'open') todos.setStatus(i.id, 'done', FOLDER_ENDED); else if (!endedOf(i)) todos.markEnded(i.id, FOLDER_ENDED); });
  return {
    refused(key, names) {
      const todos = store(); if (!todos) return;
      missing.delete(key);
      const w = wordsOf(names), was = itemsOf(todos, FOLDER_KEY + key).filter((i) => i.itemKey === FOLDER_KEY + key).sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0))[0] || null;
      if (was && !endedOf(was) && (was.status !== 'open' || was.clearedAt || was.text === w.text)) return;   // said: it stands, or its person closed or cleared it and the episode goes on
      tried(() => todos.add(FOLDER_INBOX, { origin: 'machines', kind: 'notice', urgency: 'normal', by: 'agent', sessionName: 'Machines', openCap: OPEN_CAP, itemKey: FOLDER_KEY + key, text: w.text, detail: w.detail, i18n: w.i18n }));
    },
    over(key) { const todos = store(); if (todos) for (const i of itemsOf(todos, FOLDER_KEY + key)) if (i.itemKey === FOLDER_KEY + key) end(todos, i); },
    round(liveKeys) {
      const todos = store(); if (!todos) return;
      for (const i of itemsOf(todos, FOLDER_KEY)) {
        const key = i.itemKey.slice(FOLDER_KEY.length);
        if (endedOf(i) || liveKeys.has(key)) { missing.delete(key); continue; }
        const n = (missing.get(key) || 0) + 1;
        if (n < FOLDER_ROUNDS) missing.set(key, n); else { missing.delete(key); end(todos, i); }
      }
    },
  };
}

module.exports = { create, wordsOf, FOLDER_INBOX, FOLDER_KEY, FOLDER_ROUNDS };
