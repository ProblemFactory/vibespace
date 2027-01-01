// ONE CHANGELOG ENTRY AS DOM (moved out of app.js by row B-44c1: VibeSpace's own Update dialog and a plugin's draw their notes by this one function),
// and a long list of them by months: whoever updates from far behind has hundreds.
import { t } from './i18n.js';
import { monthAlone, monthName } from './page-time.js';
import { numberOf } from '../changelog-style.js';
/** A VERSION OF VIBESPACE AS A PERSON READS IT: «v2027.1.2 · January, version 2» (row B-5418). Its last part counts the releases of a month and is no day: 2027.1.2 was read as the one of January 2nd. Said wherever a page
 *  shows our number to a person, by this one function; the numbers from before 2027 stand bare. In a command, a commit, a tag and a package the number stands alone. PURE */
export function versionSaid(v) { const r = numberOf(v); return `v${v}${r && !r.old ? ` · ${t('{month}, version {n}', { month: monthAlone(r.month), n: r.nth })}` : ''}`; }
/** The first line of an entry: its version and the day it went out. `own`: an entry of VibeSpace itself (a plugin counts as it likes, its number stands as it is) */
export function entryTitle(e, own = false) {
  const date = (/^\S+\s+—\s+(\d{4}-\d{2}-\d{2})$/.exec(String(e.head || '').trim()) || [])[1];
  return `${own ? versionSaid(e.version) : `${/^\d/.test(e.version) ? 'v' : ''}${e.version}`}${date ? ` — ${date}` : ''}`;
}
/** One changelog entry `{version, head, body, lang}` (GET /api/changelog-diff; a plugin's notes, src/plugin-news.js)
 *  as DOM: `v<version> — <date>`, then per line of the body a heading
 *  (`### Section`, the section word already in the file's language), a list
 *  item (`- bullet`) or a paragraph (anything else: an old-format entry, an
 *  intro). textContent throughout; `lang` on the box so CJK text gets its own
 *  font. An entry without a version (the titles of commits) has no head line. `own`: entryTitle. */
export function changelogEntryEl(e, own = false) {
  const el = (tag, cls) => { const x = document.createElement(tag); if (cls) x.className = cls; return x; };
  const plain = (s) => s.replace(/\*\*(.+?)\*\*/g, '$1');
  const box = el('div', 'ucl-entry');
  if (e.lang) box.lang = e.lang;
  if (e.version) {
    const ver = el('div', 'ucl-ver');
    ver.textContent = entryTitle(e, own);
    box.append(ver);
  }
  let ul = null;
  for (const raw of String(e.body || '').split('\n')) {
    const line = raw.trim();
    if (!line) { ul = null; continue; }
    let m;
    if ((m = /^#{3,6}\s+(.+)$/.exec(line))) { const h = el('h4', 'ucl-sec'); h.textContent = plain(m[1]); box.append(h); ul = null; continue; }
    if ((m = /^[-*]\s+(.+)$/.exec(line))) {
      if (!ul) { ul = el('ul', 'ucl-items'); box.append(ul); }
      const li = el('li'); li.textContent = plain(m[1]); ul.append(li);
      continue;
    }
    const para = el('p', 'ucl-para'); para.textContent = plain(line); box.append(para); ul = null;
  }
  return box;
}

const dayOf = (e) => (/^\S+\s+—\s+(\d{4})-(\d{2})-\d{2}$/.exec(String((e && e.head) || '').trim()) || null);
/** A list of entries (newest first) by the months of their days → [{ year, month, open, entries }]. The newest month of the list and
 *  the calendar's one before it are `open`; an entry without a day stands with the one above it. PURE */
export function changelogMonths(entries) {
  const out = []; let top = null;
  for (const e of entries || []) {
    const d = dayOf(e), last = out[out.length - 1], year = d ? +d[1] : last ? last.year : null, month = d ? +d[2] : last ? last.month : null;
    if (!top && d) top = year * 12 + month;
    if (last && last.year === year && last.month === month) { last.entries.push(e); continue; }
    out.push({ year, month, open: year === null || top - (year * 12 + month) <= 1, entries: [e] });
  }
  return out;
}
/** …as DOM, into `box` (VibeSpace's own entries): what is open one below the other as ever, each older month one row that opens (its entries are made then) */
export function appendChangelog(box, entries) {
  for (const m of changelogMonths(entries)) {
    if (m.open) { for (const e of m.entries) box.append(changelogEntryEl(e, true)); continue; }
    const row = document.createElement('button'), list = document.createElement('div'), month = monthName(m.year, m.month), n = m.entries.length;
    row.type = 'button'; row.className = 'ucl-month'; list.className = 'ucl-month-list'; list.hidden = true; row.setAttribute('aria-expanded', 'false');
    row.textContent = n === 1 ? t('{month} · 1 version', { month }) : t('{month} · {n} versions', { month, n });
    row.onclick = () => { if (!list.childElementCount) for (const e of m.entries) list.append(changelogEntryEl(e, true)); list.hidden = !list.hidden; row.setAttribute('aria-expanded', String(!list.hidden)); };
    box.append(row, list);
  }
}
