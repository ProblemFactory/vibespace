// WHAT OF THE FILES ANSWERS IN THE PERSON'S PLACE, ON AN AUTOMATION KEY (row B-36ef, 主开发 r18726, lane bl-tests-chrome). A key can be bound to a mode that asks first; the files of a folder, of the home and of an administrator
// may answer before anybody is asked (src/unasked.js says what counts, src/server/asks-said.js reads it for a key). Drawn twice, by file and by rule:
//   asksOnRow     the key's row in the Vault window: what a file ALLOWS, two lines at the most
//   asksOnPage    the key's own page (Edit…), beside its permission modes: that, what MAY answer, what was not looked at, and how many narrow rules there are
//   itselfLines   what a program says of its own asking: it has no way to ask in a chat, or it asks by its own setting alone
// The hub reads the files when a person looks: a folder may stand on a share that takes its time, so the list is drawn without it and the lines come behind. Until they are here the page says that they are read, and a look that
// did not come back says that it did not. What is said is of the folders as they stand SAVED, never of a pick in the form. Every line is text (el's textContent): it holds words out of files that anybody may have written.
import { t } from './i18n.js';
import { fetchJson } from './utils.js';
import { noticeWords } from './notice-words.js';

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; };
const words = (line) => noticeWords({ i18n: line }, t);
/** a look is asked once for as long as this, however often the list is drawn anew; a key whose limits were saved meanwhile is asked anew (`stamp`) */
const FRESH_MS = 20 * 1000, ROW_LINES = 2, KEYS_KEPT = 200;
const seen = new Map();   // key id → { stamp, at, got: the last answer, wait }
/** ONE KEY AT A TIME: the hub looks at them one after another anyway, and a browser holds six connections to a host, so a list of keys over a slow share would keep every other request of the page waiting. The key whose own page is opened goes first */
const queue = []; let asking = false;
async function ask() {
  if (asking) return; asking = true;
  while (queue.length) { const s = queue.shift(), r = await fetchJson(`/api/automation/keys/${encodeURIComponent(s.id)}/asks/read`, { method: 'POST' }); s.got = r && r.ok && Array.isArray(r.rows) ? r.rows : { failed: true }; s.at = Date.now(); s.done(s.got); }
  asking = false;
}
function look(key, first) {
  const had = seen.get(key.id), i = had ? queue.indexOf(had) : -1; if (first && i > 0) queue.unshift(...queue.splice(i, 1));
  if (had && had.stamp === key.stamp && (had.at === null || Date.now() - had.at < FRESH_MS)) return had;
  if (i >= 0) queue.splice(queue.indexOf(had), 1);   // (its limits were saved since: asked anew)
  const s = { id: key.id, stamp: key.stamp, at: null, got: had && had.stamp === key.stamp ? had.got : null, wait: null, done: null };   // (`at` null: it has not been answered yet)
  s.wait = new Promise((r) => { s.done = r; }); if (first) queue.unshift(s); else queue.push(s); ask();
  seen.delete(key.id); seen.set(key.id, s); for (const id of seen.keys()) { if (seen.size <= KEYS_KEPT) break; seen.delete(id); }   // (the oldest go)
  return s;
}
/** a box that draws what is known now, and again when the answer is here. `meanwhile`: the line that stands till then, on the key's own page */
function box(key, cls, draw, meanwhile = null) {
  const node = el('div', cls), s = look(key, !!meanwhile), put = (got) => { const lines = got ? draw(got) : meanwhile ? [meanwhile()] : []; node.replaceChildren(...lines); node.style.display = lines.length ? '' : 'none'; };
  put(s.got); s.wait.then(put); return node;
}
const line = (cls, text, title) => { const n = el('div', cls, text); if (title) n.title = title; return n; };

export function asksOnRow(key) {
  return box(key, 'vw-ak-asks', (rows) => {
    if (rows.failed) return [];   // (its page says so)
    const all = [...new Set(rows.flatMap((r) => [...r.allows, ...(r.inTerminals ? r.anyway : [])]).map(words))], rest = all.length - ROW_LINES;
    return [...all.slice(0, ROW_LINES).map((x) => line('vw-ak-asks-allows', x)), ...(rest > 0 ? [line('vw-ak-asks-more', t('{n} more under Edit…', { n: rest }), all.slice(ROW_LINES).join('\n'))] : [])];
  });
}

export function asksOnPage(key) {
  return box(key, 'vw-ak-asks vw-ak-asks-page', (rows) => {
    if (rows.failed) return [line('vw-ak-asks-not', t('What the files in its folders allow could not be read.'))];
    const of = (f) => [...new Set(rows.flatMap((r) => r[f] || []).map(words))], allows = of('allows'), anyway = of('anyway'), both = rows.some((r) => r.inTerminals), may = of('may'), idle = of('idle'), answers = rows.some((r) => r.may.some((l) => l.params && l.params.on === 'PermissionRequest')), not = of('not'), narrow = rows.reduce((n, r) => n + r.narrow, 0), left = Math.max(0, ...rows.map((r) => r.left));
    if (!allows.length && !anyway.length && !may.length && !idle.length && !not.length && !narrow && !left) return rows.length ? [line('vw-ak-hint', t('No file in the folders saved for this key lets a conversation go on without asking you. A folder inside them may bring files of its own.'))] : [];
    return [
      el('div', 'vw-ak-asks-head', t('What the files in the folders saved for this key change about that')),
      ...allows.map((x) => line('vw-ak-asks-allows', x)), ...(anyway.length ? [line('vw-ak-asks-not', both ? t('In its chats you are asked all the same about what these files allow, in its terminals you are not:') : t('In its chats you are asked all the same about what these files allow:')), ...anyway.map((x) => line(both ? 'vw-ak-asks-allows' : 'vw-ak-asks-not', x))] : []), ...may.map((x) => line('vw-ak-asks-may', x)), ...idle.map((x) => line('vw-ak-asks-not', x)), ...not.map((x) => line('vw-ak-asks-not', x)),
      ...(left ? [line('vw-ak-asks-not', left === 1 ? t('Not looked at: 1 more of its folders.') : t('Not looked at: {n} more of its folders.', { n: left }))] : []),
      ...(narrow ? [line('vw-ak-hint', narrow === 1 ? t('1 rule there allows a single command or tool.') : t('{n} rules there allow a single command or tool each.', { n: narrow }))] : []),
      line('vw-ak-hint', t('A folder inside them may bring files of its own: each start says what it found.')),
      ...(answers ? [line('vw-ak-hint vw-ak-asks-hook', t('The tick below does not hold back a hook that answers permission questions itself: it still answers in your place.'))] : []),   // (measured, 主开发 r18826 (a))
    ];
  }, () => line('vw-ak-hint', t('Reading what the files in its folders allow…')));
}

/** `ch`: the choices the hub offers (its `itself`: a program's own words) · `limits`: the key's. Said for each program that this key may open */
export function itselfLines(ch, limits) {
  const may = (limits && Array.isArray(limits.agents) && limits.agents) || null;
  return ((ch && ch.itself) || []).filter((x) => !may || may.includes(x.agent)).map((x) => { const n = line('vw-ak-hint vw-ak-itself'); for (const l of x.lines) n.append(el('div', '', words(l))); n.dataset.agent = x.agent; return n; });
}
