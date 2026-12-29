// WHO HAS A THING THROUGH A TEAM, ON THE PAGE OF THAT THING (row B-5418; 主开发 r18278, lane bl-design). Whoever leads a team may have it, and two members may share it. Neither is a line of the list that the page saves (written
// back from there it would be the person's own word for one conversation), so they stand under that list by themselves, each with the press that takes it back: GET / DELETE /api/teams/places (src/server/team-gives.js `places`,
// `cutPlace`), and who else has it no more by that is said. Where no team has the thing nothing is drawn; what could not be read is said. Read again when a list of who may use what changes, and when a team that stands here does (another leads, a member goes), for as long as the page stands.
import { fetchJson, showToast, getStateSync } from './utils.js';
import { t } from './i18n.js';
import { teamNo, lostWords } from './team-words.js';
import { stampAt } from './page-time.js';   // the ONE formatter of a time a person reads
import { reachWord } from './automation-reach.js';
import { touches } from '../task-delta.js';

const LATER_MS = 300, URL = '/api/teams/places';
const el = (tag, cls, text = '') => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
const say = (n, text) => { if (n.textContent !== text) n.textContent = text; };
/** what the page's own Save does to them: it leaves them · the page has no Save of one list · its «Nobody» is nobody */
const HINT = {
  save: () => t('They are not on the list above, and saving it leaves them as they are.'),
  each: () => t('They are not on the list above.'),
  nobody: () => t('They are not on the list above. Saving «Nobody» takes this from them too; any other list leaves them as they are.'),
};

/** one of them in words: who it is, and by what */
export function placeWords(p) {
  const holds = p.holds === false ? t('it gives nothing now') : p.holds === null ? t('whether it counts cannot be told now') : '', of = (...words) => words.filter(Boolean).join(' · ');
  if (p.lead) return { who: t('Whoever leads “{team}”', { team: p.title }), by: of(p.alone ? t('for the lead alone') : t('may let the members use it'), p.reach && reachWord(p.reach), holds !== t('it gives nothing now') && Number.isFinite(p.until) && t('until {time}', { time: stampAt(p.until, { now: Date.now(), words: true }) }), holds) };
  return { who: t('“{name}” of “{team}”', { name: p.toName, team: p.title }), by: of(t('shared by “{name}”', { name: p.fromName }), holds) };
}

/**
 * `things`: [{ door, resource, part? }], or what says them now (`part`: what of it that is, where the page shows more than one). `live()`: does that page still stand. `on()`: it was read
 * (a line of that page that says «nobody» is told by it).
 * → { node, again(), any(): is anybody there — null while nobody can say, end(): the page is closed: whoever opened it calls this where it closes, and what listens and what waits goes with it at once }
 */
export function teamPlaces(things, { live = () => true, hint = 'save', on = null } = {}) {
  const node = el('section', 'team-places'), list = el('ul', 'team-w-things'), says = el('div', 'team-w-says'), word = el('span', ''), retry = el('button', 'agent-btn', t('Try again')), drawn = new Map();
  let rows = null, of = '', turn = 0, timer = null, over = false; const stands = () => !over && live();
  node.hidden = true; says.hidden = true; says.setAttribute('role', 'status'); retry.type = 'button'; retry.onclick = () => read(); says.append(word, retry);
  node.append(el('div', 'team-places-head', t('Who has it through a team')), list, says, el('p', 'team-w-hint', HINT[hint]()));

  function draw(no) {
    const now = new Set((rows || []).map((r) => r.key)); for (const [key, d] of drawn) if (!now.has(key)) { d.li.remove(); drawn.delete(key); }
    (rows || []).forEach((r, i) => {
      let d = drawn.get(r.key);
      if (!d) { d = { li: el('li', ''), who: el('span', 'team-w-thing'), by: el('span', 'team-w-by') }; const back = el('button', 'agent-btn', t('Take back')); back.type = 'button'; back.onclick = () => cut(r); d.li.append(d.who, d.by, back); drawn.set(r.key, d); }
      const w = placeWords(r); say(d.who, w.who); say(d.by, r.part ? `${r.part} · ${w.by}` : w.by);
      if (list.children[i] !== d.li) list.insertBefore(d.li, list.children[i] || null);   // a line that stands where it stood is not moved: its press keeps the keyboard
    });
    say(word, no ? `${rows ? t('It could not be read again just now: this is how it stood before.') : t('Who has it through a team cannot be told right now.')} ` : ''); says.hidden = !no; node.hidden = !no && !(rows && rows.length);
  }
  async function read() {
    if (over) return;
    const asked = (typeof things === 'function' ? things() : things).filter((x) => x && x.resource), subject = JSON.stringify(asked), mine = ++turn; if (subject !== of) { of = subject; rows = null; draw(false); }
    const got = await Promise.all(asked.map((x) => fetchJson(`${URL}?door=${encodeURIComponent(x.door)}&resource=${encodeURIComponent(x.resource)}`))); if (mine !== turn || !stands()) return;
    const read1 = got.every((r) => r && r.ok && Array.isArray(r.places)); if (read1) rows = got.flatMap((r, i) => r.places.map((p) => ({ ...p, ...asked[i], key: JSON.stringify([asked[i].door, asked[i].resource, p.place]) }))); draw(!read1); if (on) on();
  }
  const busy = new Set();
  async function cut({ key, door, resource, place }) {
    if (busy.has(key)) return; busy.add(key);
    try { const r = await fetchJson(URL, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ door, resource, place }) }); if (!r || !r.ok) showToast(teamNo(r), { type: 'error' }); else { const says = lostWords(r.lost, !!r.unsure, r.stays); if (says) showToast(says, { type: 'info', duration: 9000 }); } } finally { busy.delete(key); }
    await read();
  }
  const sync = stands() ? getStateSync() : null, ws = (sync && sync.ws) || null, ends = () => { try { sync.off('grants', '*', heard); } catch { /* none */ } if (ws) ws.offGlobal(ofTeams); }, heard = () => { if (!stands()) { ends(); return; } if (!timer) timer = setTimeout(() => { timer = null; if (stands()) read(); }, LATER_MS); };
  if (sync) { try { sync.init('grants'); sync.on('grants', '*', heard); } catch { /* no mirror: a press and the next opening read it */ } }
  const ofTeams = (msg) => { if (msg.type !== 'tasks-updated') return; if (!stands()) ends(); else if ((rows || []).some((r) => touches(msg, r.team))) heard(); };
  if (ws) ws.onGlobal(ofTeams);
  if (stands()) read();   // (a page that was closed while it was being made hears nothing)
  return { node, again: read, any: () => (rows ? rows.length > 0 : null), end: () => { over = true; clearTimeout(timer); timer = null; ends(); } };
}
