// ONE CHANGELOG ENTRY AS DOM (moved out of app.js by row B-44c1: VibeSpace's own Update dialog and a plugin's draw their notes by this one function).
/** One changelog entry `{version, head, body, lang}` (GET /api/changelog-diff; a plugin's notes, src/plugin-news.js)
 *  as DOM: `v<version> — <date>`, then per line of the body a heading
 *  (`### Section`, the section word already in the file's language), a list
 *  item (`- bullet`) or a paragraph (anything else: an old-format entry, an
 *  intro). textContent throughout; `lang` on the box so CJK text gets its own
 *  font. An entry without a version (the titles of commits) has no head line. */
export function changelogEntryEl(e) {
  const el = (tag, cls) => { const x = document.createElement(tag); if (cls) x.className = cls; return x; };
  const plain = (s) => s.replace(/\*\*(.+?)\*\*/g, '$1');
  const box = el('div', 'ucl-entry');
  if (e.lang) box.lang = e.lang;
  if (e.version) {
    const ver = el('div', 'ucl-ver');
    const date = (/^\S+\s+—\s+(\d{4}-\d{2}-\d{2})$/.exec(String(e.head || '').trim()) || [])[1];
    ver.textContent = `${/^\d/.test(e.version) ? 'v' : ''}${e.version}${date ? ` — ${date}` : ''}`;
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
