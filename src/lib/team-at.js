// WHOM A MESSAGE GOES TO, FROM THE ONE BOX OF A TEAM (the owner, 2026-12-31: «这at也没有所有人啊… 用户难以选择»): nobody named, the lead takes it; `@` and a name, that one gets it and answers here; «Everybody», each of them. PURE at the head: who is meant by the words that stand in the box. Below it the list at `@`, and the line under the box that says who gets it before it is sent.
import { el } from './channel-chrome.js';
import { insertMention, mentionQuery } from './channel-groups-view.js';
import { imeOwnsKey } from './chat-enter-keys.js';
import { t } from './i18n.js';
import { showToast } from './utils.js';

/** `people`: [{ key, name, lead, off: it does not run, so a word to everybody passes it by, starts: named by itself it is started and gets it, together?: { name, keys } the one with whoever it opened for itself, held: its lead put it on hold }], `all`: the word for everybody
 *  → { to: [keys, the lead first], everybody, named: [keys] whoever of them is named by itself, off: [keys] whoever is meant and gets nothing now, held: [keys] …because it is on hold } ; nobody named: { to: [] }
 *  A HOLD IS ENDED BY THE PERSON'S WORD TO THAT ONE ALONE (r19835): what goes to everybody, or to somebody with its helpers, passes over whoever is held */
export function meantBy(text, people, all) {
  const s = String(text || ''), names = people.flatMap((p) => [{ name: p.name, keys: [p.key] }, ...(p.together ? [p.together] : [])]).sort((a, b) => b.name.length - a.name.length), got = new Set(), named = new Set(); let everybody = false;
  for (let i = s.indexOf('@'); i >= 0; i = s.indexOf('@', i + 1)) {
    if (i && !/[\s([{,，、。:：；;]/.test(s[i - 1])) continue; const rest = s.slice(i + 1);   // (an address is no name)
    if (rest.startsWith(all)) { everybody = true; continue; } const p = names.find((x) => rest.startsWith(x.name)); if (p) { named.add(p.keys[0]); for (const k of p.keys) got.add(k); }   // (the helpers that come along with one are not named: whoever of them is stopped stays so)
  }
  const who = people.filter((p) => everybody || got.has(p.key)).sort((a, b) => !!b.lead - !!a.lead), by = (p) => named.has(p.key), gets = (p) => (by(p) || !p.held) && (!p.off || (p.starts && by(p))), keys = (f) => who.filter(f).map((p) => p.key);
  return { to: keys(gets), everybody, named: keys((p) => by(p) && gets(p)), off: keys((p) => !gets(p) && (by(p) || !p.held)), held: keys((p) => p.held && !by(p)) };
}
/** the rows of the list for what was typed behind the `@`: everybody first, then the lead, then the others as they stand; typed letters keep whoever has them, at the beginning of the name first */
export function rowsFor(query, people, all) {
  const q = String(query || '').toLowerCase(), has = (n) => n.toLowerCase().includes(q), rows = [{ all: true, name: all, n: people.length }, ...[...people.filter((p) => p.lead), ...people.filter((p) => !p.lead)].flatMap((p) => (p.together ? [p, { ...p.together, some: true }] : [p]))]; if (!q) return rows;
  const mine = rows.filter((r) => has(r.name)), first = mine.filter((r) => r.name.toLowerCase().startsWith(q)); return [...first, ...mine.filter((r) => !first.includes(r))];
}

/**
 * The list and the line at the box `input` (a ChatInput) of a chat in its team's window. `people()`: as above, each with `for` and `does` (words) and `dot` · `self()`: whom this box writes to with nobody named (its key) · `send({ text, attachments, to, named, off, back })`: it goes to somebody else than this chat; `back()`: it did not, and stands in the box again
 */
export function reachOf(input, { people, self, send, signal }) {
  const ta = input._textarea, wrap = ta.closest('.chat-input-wrap'), pop = el('div', 'said-at'), line = el('div', 'said-reach'), rows = el('div', 'said-at-rows'), more = el('div', 'said-at-more'); pop.hidden = true; pop.setAttribute('role', 'listbox'); pop.append(rows, more); line.setAttribute('role', 'status'); wrap.appendChild(pop);
  const quoted = el('div', 'said-quoted'); quoted.hidden = true; input.element.append(line); wrap.before(quoted);
  const all = () => t('Everybody'); let q = null, list = [], sel = 0, quote = null, moved = null;
  const close = () => { if (!pop.hidden) { pop.hidden = true; ta.removeAttribute('aria-expanded'); } q = null; };
  const rest = () => { const n = rows.children.length, below = [...rows.children].filter((r) => r.offsetTop + r.offsetHeight > rows.scrollTop + rows.clientHeight + 4).length; more.textContent = n && below ? t('{n} more below', { n: below }) : ''; };
  const lit = (i, see) => { sel = i; [...rows.children].forEach((r, k) => { r.classList.toggle('on', k === i); r.setAttribute('aria-selected', String(k === i)); }); const e = rows.children[i]; if (see && e) { if (e.offsetTop < rows.scrollTop) rows.scrollTop = e.offsetTop; else if (e.offsetTop + e.offsetHeight > rows.scrollTop + rows.clientHeight) rows.scrollTop = e.offsetTop + e.offsetHeight - rows.clientHeight; } rest(); };
  function draw() {
    rows.replaceChildren(...list.map((r, i) => {
      const b = el('div', 'said-at-row'), d = el('span', 'team-dot'); b.setAttribute('role', 'option'); if (r.all || r.some) d.classList.add('is-all'); else d.dataset.does = r.dot || 'off'; b.append(d, el('b', '', r.all ? t('{all} · {n} of them', { all: r.name, n: r.n }) : r.name)); if (r.lead) b.appendChild(el('span', 'session-card-badge badge-team-lead', t('Lead'))); if (!r.all && !r.some) b.append(el('span', 'said-at-for', r.for || ''), el('span', 'said-at-does', r.does || ''));
      b.onpointermove = (e) => { const was = moved; moved = { x: e.clientX, y: e.clientY }; if (was && (was.x !== moved.x || was.y !== moved.y) && sel !== i) lit(i); }; b.onpointerdown = (e) => { e.preventDefault(); pick(i); }; return b;   // (one row is lit, by whatever touched the list last; a list that comes up under a still pointer is touched by nobody)
    })); lit(sel, true);
  }
  function pick(i) { const r = list[i]; if (!r || !q) return; const next = insertMention(ta.value, q, r.name); ta.value = next.text; ta.setSelectionRange(next.caret, next.caret); close(); ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); }
  function look() { q = mentionQuery(ta.value, ta.selectionStart); const next = q ? rowsFor(q.query, people(), all()) : []; if (!q || !next.length || document.activeElement !== ta) close(); else { const was = pop.hidden ? null : JSON.stringify(list.map((r) => r.name)); list = next; if (was !== JSON.stringify(list.map((r) => r.name))) sel = 0; if (pop.hidden) moved = null; pop.hidden = false; ta.setAttribute('aria-expanded', 'true'); draw(); } say(); }
  const nameOf = (k) => people().find((p) => p.key === k)?.name || '';
  /** the line under the box: who gets it */
  function say() {
    const m = meantBy(ta.value, people(), all()), to = m.to.length ? m.to : m.everybody || m.off.length ? [] : [self()], names = (l) => l.map(nameOf).join(t(', ')), off = names(m.off), one = to.length === 1 ? nameOf(to[0]) : '';
    const words = !to.length ? t('Nobody gets it now') : m.everybody || to.length > 3 ? t('{n} of them get it', { n: to.length }) : to.length > 1 ? t('{names} get it', { names: to.map(nameOf).join(t(', ')) }) : m.to.length ? t('{name} gets it and answers here', { name: one }) : t('{name} takes it. Write @ to reach somebody else, or everybody.', { name: one });
    const its = (f) => names(to.filter((k) => people().some((p) => p.key === k && f(p)))), starts = its((p) => p.off && p.starts), ends = its((p) => p.held), said = [words, starts ? t('Starts with it: {names}', { names: starts }) : '', ends ? t('Ends the hold of {names}', { names: ends }) : '', m.held.length ? t('On hold, does not get it: {names}', { names: names(m.held) }) : '', off ? t('not {names}: stopped or over', { names: off }) : ''].filter(Boolean).join(' · '); if (line.textContent !== said) line.textContent = said; line.classList.toggle('is-wide', to.length > 1);
  }
  function quotes(x) { quote = x; quoted.hidden = !x; quoted.replaceChildren(); if (!x) return; const b = document.createElement('button'); b.type = 'button'; b.textContent = '✕'; b.setAttribute('aria-label', t('Remove')); b.onclick = () => quotes(null); quoted.append(el('span', 'said-quoted-who', x.head), el('span', 'said-quoted-text', x.text.replace(/\s+/g, ' ').slice(0, 200)), b); }
  // (before the box's own keys: Enter picks here, and sends there)
  wrap.addEventListener('keydown', (e) => {
    if (pop.hidden || e.target !== ta || !list.length || imeOwnsKey(e)) return; const go = { ArrowDown: () => lit((sel + 1) % list.length, true), ArrowUp: () => lit((sel - 1 + list.length) % list.length, true), Enter: () => pick(sel), Tab: () => pick(sel), Escape: close }[e.key]; if (!go) return; e.preventDefault(); e.stopPropagation(); go();
  }, { capture: true, signal });
  for (const w of ['input', 'click', 'keyup', 'focus']) ta.addEventListener(w, (e) => { if (w !== 'keyup' || /^(Arrow|Home|End|Backspace|Delete)/.test(e.key)) if (!(w === 'keyup' && !pop.hidden && /^Arrow(Up|Down)/.test(e.key))) look(); }, { signal }); ta.addEventListener('blur', () => setTimeout(close, 120), { signal }); rows.addEventListener('scroll', rest, { signal, passive: true });
  input._reach = { route({ text, attachments }) { const m = meantBy(text, people(), all()), other = m.to.length ? m.to.length > 1 || m.to[0] !== self() : m.everybody; const none = [...m.off, ...m.held]; if (none.length && !m.to.length) { showToast(t('It was not sent: {names} cannot be reached from here', { names: none.map(nameOf).join(t(', ')) }), { type: 'warn' }); return 'kept'; } if (!other && !quote) return false; if (m.everybody && !m.to.length) return false; const words = quote ? `${quote.head}\n${quote.text.slice(0, 600)}`.split('\n').map((l) => `> ${l}`).join('\n') + `\n\n${text}` : text; const q0 = quote; send({ text: words, attachments, ...(m.to.length ? { to: m.to, named: m.named } : { to: [self()], named: [self()] }), off: m.off, back: () => { input.giveBack(text, attachments); if (q0 && !quote) quotes(q0); } }); quotes(null); queueMicrotask(say); return true; } };
  say(); signal.addEventListener('abort', () => { input._reach = null; pop.remove(); line.remove(); quoted.remove(); });
  return { say, quotes, name(key) { const n = nameOf(key); if (n && !meantBy(ta.value, people(), all()).to.includes(key)) { ta.value = `@${n} ${ta.value}`; ta.dispatchEvent(new Event('input', { bubbles: true })); close(); } ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } };
}
