// THE TALK IN A CHAT'S WINDOW (the owner, 2026-12-31: «focus在需求对话本身而不用看具体的执行过程»): in the place of the chat's own list, above its own box, stands what was said: the person's words, the answers, what an agent says to them by itself (../to-user.js), the questions to the person, and what is handed to them, a picture as itself. What was told unasked is one
// quiet line with their number and none of their words (of five people who read a sample three took the words in it for news), what was done is a small sign at the answer, and the chat's own list («the whole process») is one press away. Whose words: of one conversation, or of a whole team (./team-said.js holds them; PURE ../talk-said.js says which lines there are).
import { el, btn, icon, fileIcon } from './channel-chrome.js';
import { showContextMenu, showImageOverlay, showToast } from './utils.js';
import { clockOf, dateOf } from './page-time.js';
import { inboxModel } from './user-todos-actions.js';
import { t, tc } from './i18n.js';
import { linesOf, firstLine, isFor, nowOf, onItsWay, owedIn, requestOf, withSends } from '../talk-said.js';
import { helperAskHead } from '../helper-ask.js';
import { rowWords, wrapperWords } from './notice-words.js';
import { requestPre } from './chat-renderers.js';
import { besideWords, whoFacts, whoLine } from './who-asks-view.js';
import { rowOf } from '../who-asks.js';
import { needsOf, recordsOf } from '../foryou-actions.js';
import { notLookedWords } from './reader-words.js';
import { CHAT_PICTURES_MAX, mdImageUrl, pictureEnding } from './md-images.js';
import { busy, nowWords, wordOf } from './conv-now.js';

const AT_END = 48, TICK_MS = 1000, MANY_CUT = 160, NARROW = 560;
/** so long, as a person says it */
export function longOf(ms) { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? t('{n} sec', { n: s }) : s < 3600 ? t('{n} min', { n: Math.round(s / 60) }) : t('{h} h {m} min', { h: Math.floor(s / 3600), m: Math.round((s % 3600) / 60) }); }
/** what stands over all that was done for an answer: how many steps, and how long it took */
export const doneWords = (turn) => { const ms = (turn.ended || turn.until || turn.seen || 0) - turn.at; return [t('Everything done for this answer'), turn.steps ? t('{n} steps', { n: turn.steps }) : '', ms >= 1000 ? longOf(ms) : ''].filter(Boolean).join(' · '); };
/** what one of them does now, in words */
export const doesWords = (n) => wordOf(n && n.does, n);
const dayOf = (at) => new Date(at).toDateString();
/** why something of somebody's is not here (src/server/private-rooms.js `unread`) */
const UNREAD = { 'not-looked': notLookedWords, machine: () => t('The machine it runs on does not answer now.'), 'no-file': () => t('The record of its chat is not there any more.'), unreadable: () => t('Its chat could not be read just now.') };

/**
 * `view`: the chat it stands in · `store`: the team's words · `who`: the one it is of, null: everybody's · `lead`: whose words need no name for whom they went to · `nameOf(key)` · `whole(turn)`: the press on what was done · `stop(key)`: that one's turn is stopped · `sidOf(key)`: the running chat of that one, which hears the answer to its card · `iconOf(key)`: the icon of its program, before its name · `doesOf(key)`: what it does now as the whole page says it (sidebar `_nowOf`); without it, what its talk tells
 * → { el, draw(), end(): to the newest, toAsk(id): to the question of that name (none: the first card of a program that waits) → is it here? }
 */
export function saidIn(view, { app, store, who = null, lead, nameOf, whole, stop, sidOf = () => null, doesOf = () => null, iconOf = null, signal }) {
  const root = el('div', 'chat-said'), list = el('div', 'chat-said-list'), foot = el('div', 'chat-said-now'), down = btn('', () => end(), 'chat-said-down'); list.tabIndex = -1; list.setAttribute('role', 'log'); foot.setAttribute('role', 'status'); down.appendChild(icon('chevronDown', 14)); down.setAttribute('aria-label', t('Scroll to bottom')); down.hidden = true; const last = el('div', 'chat-said-foot'); last.appendChild(foot); const gap = el('div', 'chat-said-gap'), gapSays = el('span'), gapPress = btn(t('Try again'), () => { const g = missing(); if (g) { gapPress.disabled = true; Promise.resolve(store.again(g.keys)).finally(() => { gapPress.disabled = false; if (!signal.aborted) draw(); }); } }); gap.setAttribute('role', 'note'); gap.append(gapSays, gapPress); gap.hidden = true; root.append(gap, list, down, last);
  const drawn = new Map(), open = new Set(), cards = view._needsCards; let pinned = true, timer = null;
  /** the words of the person, or the conversation's own, as its chat draws them */
  function markdownOf(text, typed) {
    return view._renderers.renderMarkdown(text, typed ? { typed: true } : { vsLinks: true });
  }
  const atEnd = () => list.scrollHeight - list.scrollTop - list.clientHeight <= AT_END; const end = () => { pinned = true; list.scrollTop = list.scrollHeight; down.hidden = true; };
  list.addEventListener('scroll', () => { pinned = atEnd(); if (pinned) down.hidden = true; if (list.scrollTop < 200) for (const k of keys()) store.above(k); reach(); }, { passive: true });
  list.addEventListener('click', (e) => { if (e.target.tagName === 'IMG' && e.target.classList.contains('chat-img')) showImageOverlay(e.target.src); });
  const keys = () => (who ? [who] : store.all()), own = who || lead;   // `own`: the one whose chat this window holds

  // ── what the conversation asks the person: the items of For you, and what a program stands still for (an approval, its own question), each at its hour, answered where it stands ──
  function asks() { const { open = [], resolved = [] } = inboxModel(app)?.todos || {}, ks = keys(), all = [...needsOf(open, ks).map((e) => ({ ...e, open: true })), ...recordsOf(resolved, ks).map((e) => ({ ...e, resolved: true }))]; return [...all.map((e) => ({ id: e.item.id, at: Number(e.item.createdAt) || 0, open: !!e.open, e })), ...ks.flatMap((k) => (store.now(k)?.asks || []).map((c) => ({ id: `${k}:${c.id}`, at: c.at, open: true, c: { ...c, who: k } })))]; }

  // ── one line of the talk ──
  const head = (key, at, cls = '') => { const h = el('div', `chat-said-who${cls}`); if (key) h.append(...named(key)); h.appendChild(el('span', 'chat-said-at', clockOf(at))); return h; }, named = (key) => [...(iconOf ? [iconOf(key)] : []), el('b', '', nameOf(key))];
  const body = (text, typed) => { const b = el('div', 'chat-text chat-said-words'); b.innerHTML = markdownOf(text, typed); return b; };   // (the chat's own markdown: sanitized there)
  /** a fold of words, one line of it in sight */
  const fold = (id, cls, words, inside) => { const b = el('button', `chat-said-fold ${cls}`), box = el('div', 'chat-said-in'); b.type = 'button'; b.append(...words); const set = (is) => { b.setAttribute('aria-expanded', String(is)); box.hidden = !is; if (is && !box.firstChild) box.append(...inside()); }; b.onclick = () => { const is = !open.has(id); if (is) open.add(id); else open.delete(id); set(is); }; set(open.has(id)); return [b, box]; };
  /** what these words are about, over them: its first line, and all of it at a press */
  const quote = (id, text) => { const q = el('button', 'chat-said-quote'), set = () => { const is = open.has(id); q.setAttribute('aria-expanded', String(is)); q.textContent = is ? text : firstLine(text, 90); }; q.type = 'button'; q.onclick = () => { if (open.has(id)) open.delete(id); else open.add(id); set(); }; set(); return q; };
  const pictures = (line, key) => { const row = el('div', 'chat-said-pics'); for (let n = 0; n < (line.pictures || 0); n++) { const i = document.createElement('img'); i.className = 'chat-img'; i.alt = ''; i.loading = 'lazy'; i.src = store.pictureOf(key, line, n); i.onerror = () => i.replaceWith(el('span', 'chat-said-none', t('This picture cannot be shown any more'))); row.appendChild(i); } return row; };
  /** what was done for it: small, and the press that shows all of it, where its steps and its time stand */
  const done = (turn) => { const b = btn('', () => whole(turn), 'chat-said-done'); b.textContent = t('What it did'); b.title = t('Show everything that was done for it'); return b; };
  const hands = (turn) => { const all = turn.hands || [], seen = all.filter((f) => pictureEnding(f.path)).slice(0, CHAT_PICTURES_MAX), box = el('div'); if (seen.length) box.appendChild(shown(seen)); if (all.length > seen.length) box.appendChild(files(all.filter((f) => !seen.includes(f)))); return box; };
  /** …a picture as itself. One that cannot be read is the file that it is */
  const shown = (l) => { const row = el('div', 'chat-said-pics'); for (const f of l) { const i = document.createElement('img'); i.className = 'chat-img'; i.alt = i.title = f.name || ''; i.loading = 'lazy'; i.onerror = () => i.replaceWith(files([f])); i.src = mdImageUrl(f.path, f.host || ''); row.appendChild(i); } return row; };
  const files = (l) => { const row = el('div', 'chat-said-hands'); for (const f of l) { const b = btn('', () => view._openArtifact?.(f, { pressed: true }), 'chat-said-file'); b.append(fileIcon(f.name || '', 16), el('span', '', f.name || f.title || '')); b.title = f.path || ''; row.appendChild(b); } return row; };
  /** to whom a word of the person's went: said at each of them in the talk with the team, the lead too; in the talk with one alone where others had it as well */
  const toWords = (to) => (to && to.length && !(who && to.length < 2) ? (to.length > 2 ? t('to {n} of them', { n: to.length }) : t('to {names}', { names: to.map(nameOf).join(t(', ')) })) : '');

  /** THE CARD OF A PROGRAM THAT STANDS STILL: the chat's own card, its presses and its form (./chat-renderers.js), sent to the chat it is of; what else its step holds is a press away */
  function cardOf(c, at, e) {
    const sid = sidOf(c.who), r = c.who === own && view._renderers ? view._renderers : Object.assign(Object.create(view._renderers), { sessionId: sid, _onPermissionResolve: () => {}, _getSessionCtx: null, _getPermissionPromptCount: null }), what = el('div', 'chat-helper-ask-what'), mount = el('div', 'chat-helper-ask-mount'), all = btn('', () => whole({ who: c.who, id: c.card, idx: c.idx, steps: 0 }), 'chat-said-done'), p = { ...c.permission };
    all.textContent = t('The whole of it'); all.title = t('Show everything that was done for it'); e.classList.add('chat-said-needs'); const over = head(c.who, at); over.querySelector('b')?.after(el('span', 'chat-said-asks', besideWords(t, rowOf(p)))); e.append(over); const whose = whoLine(t, whoFacts(app, sid), { bare: true }); if (whose) e.appendChild(whose); if (c.kind === 'helper') e.appendChild(el('div', 'chat-said-helper', helperAskHead(c.label || '', t)));
    // ALL THAT IT WOULD DO stands above its presses: in the chat the card of the step has it, and here there is none
    if (p.kind !== 'user_input') { const words = requestOf(c.patch ? { ...p, input: { ...p.input, patch: c.patch } } : p); what.append(el('span', 'chat-helper-ask-tool', p.toolName || ''), ...(words ? [requestPre(words, 'chat-helper-ask-cmd')] : [])); e.appendChild(what); } e.appendChild(mount); r.renderPermissionOverlay(e, { permission: p }, { mount, who: false }); if (c.card) e.appendChild(all); return e;
  }
  /** an answer that never came to the chat it was for: its card asks again, and why is said where the chat itself is not the one that says it */
  const off = app.ws.onGlobal((m) => { if (m.type !== 'error' || !/^permission-/.test(m.code || '')) return; for (const [id, e] of drawn) if (e._ask && e._ask.c && e._ask.c.id === String(m.requestId) && sidOf(e._ask.c.who) === m.sessionId) { drawn.delete(id); if (e._ask.c.who !== own) showToast(m.message || m.error, { type: 'error' }); draw(); } }); signal.addEventListener('abort', () => off?.());

  /** WHAT BECAME OF A WORD that no turn has read: it waits, or it did not arrive, and there the press leads to its card in the chat, where it can be sent again (src/queue-chips.js) */
  const STATE = { queued: () => t('Queued'), handed: () => t('Handed to the turn'), kept: () => t('Unread when stopped — goes with your next message'), removed: () => t('Removed from the queue — it will not run'), undelivered: () => t('Not delivered'), unconfirmed: () => t('Not confirmed') };
  const stateOf = (x) => { const s = STATE[x.line.state]; if (!s) return null; if (['queued', 'handed', 'kept'].includes(x.line.state)) return el('span', 'chat-said-state', s()); const b = btn(s(), () => whole(x.turn), 'chat-said-state is-lost'); return b; };
  /** words that a page of older ones brings cut: that they are, and the press that leads to all of them */
  const cutAt = (words, turn) => (words && words.cut ? btn(t('Show all'), () => whole(turn), 'chat-said-all') : null);
  /** WHY IT ENDED, in the program's own words, where the turn failed or ran into a limit: what stands above it is as far as it came. A turn that runs still may yet go on */
  const whyWords = (turn) => (turn.failed && turn.until !== null ? rowWords(turn.failed, t) || turn.failed.text : ''), why = (turn) => { const w = whyWords(turn); return w ? el('div', 'chat-said-failed', w) : null; };
  const add = (e, ...l) => { for (const x of l) if (x) e.appendChild(x); };

  /** IS IT KNOWN WHAT BECAME of a message to several at that one? «It has not seen it» is said only where its part is here and goes back to before the message */
  const unknown = (key, x) => { const p = store.now(key); return !x.items.some((u) => u.who === key) && (!p || !!p.unread || goesBackTo(p) > x.at); }, goesBackTo = (p) => (p.more ? p.next || (p.turns[0] || { at: -Infinity }).at : -Infinity);

  const LINE = {
    typed(x) {
      const l = x.line, e = el('div', 'chat-said-me'), b = el('div', 'chat-said-mine'), to = toWords(x.to || (x.turn.who ? [x.turn.who] : null)); if (l.quote) b.appendChild(quote(`k:${x.id}`, l.quote)); if (l.pictures) b.appendChild(pictures(l, x.turn.who)); if (l.text) b.appendChild(body(l.text, true)); else if (l.sent) b.appendChild(el('span', 'chat-said-none', t('Image'))); add(b, cutAt(l, x.turn));
      const h = head(null, x.at); if (to) h.prepend(el('span', 'chat-said-to', to)); if (x.of && x.of.off && x.of.off.length) h.prepend(el('span', 'chat-said-to', t('not to {names}', { names: x.of.off.map(nameOf).join(t(', ')) }))); add(h, stateOf(x)); e.append(h, b); return e;
    },
    answer(x) {
      const u = x.turn, e = el('div', 'chat-said-ans'); if (x.said) { e.append(head(u.who, x.at), body(x.said.text)); e.classList.add('is-mid'); return e; } e.append(head(u.who, x.at)); if (u.said) { const b = body(u.said.text); if (u.said.writes) b.classList.add('is-writing'); e.appendChild(b); add(e, cutAt(u.said, u), why(u)); } else e.appendChild(why(u) || el('div', 'chat-said-none', u.stopped ? t('Stopped before it answered') : t('It ended without a word')));
      if (u.stopped && u.said) e.appendChild(el('div', 'chat-said-none', t('Stopped here'))); if (u.hands && u.hands.length) e.appendChild(hands(u)); if (u.steps || u.until) e.appendChild(done(u)); return e;
    },
    answers(x) {
      const e = el('div', 'chat-said-ans chat-said-many'), has = x.items.filter((u) => u.said && !u.said.writes), n = has.length, waits = x.of.to.filter((k) => !has.some((u) => u.who === k) && !unknown(k, x)).length; e.appendChild(el('div', 'chat-said-count', [t('{n} answers', { n }), waits ? t('{n} not yet', { n: waits }) : ''].filter(Boolean).join(' · ')));
      for (const key of x.of.to) { const u = x.items.find((y) => y.who === key), r = el('div', 'chat-said-one'); if (!u && !store.now(key)) queueMicrotask(() => store.want?.(key)); if (!u || !u.said) { r.append(...named(key), el('span', 'chat-said-none', !u || u.apart ? (unknown(key, x) ? (store.now(key)?.unread ? t('Cannot be read now') : t('Its answer is not loaded here yet')) : t('Has not seen it yet')) : whyWords(u) ? whyWords(u) : u.until !== null ? t('Had nothing to say') : doesWords(doesOf(key) || store.now(key)?.now))); r.classList.add('is-out'); e.appendChild(r); continue; }
        const long = u.said.text.length > MANY_CUT || u.said.text.includes('\n'), id = `${x.id}:${key}`; r.append(...named(key)); if (!long) r.append(body(u.said.text)); else { const [b, box] = fold(id, 'chat-said-long', [el('span', 'chat-said-cut', firstLine(u.said.text, MANY_CUT))], () => [body(u.said.text), cutAt(u.said, u), done(u)].filter(Boolean)), one = el('div', 'chat-said-col'); one.append(b, box); r.appendChild(one); } add(r, why(u)); r.appendChild(el('span', 'chat-said-at', clockOf(u.said.at))); e.appendChild(r); }
      return e;
    },
    ask(x) {
      const e = el('div', 'chat-said-ask'); if (x.ask.c) return cardOf(x.ask.c, x.at, e); const c = cards._create({ ...x.ask.e, fold: false }); e._card = c; e.appendChild(c);
      const by = who ? null : keys().find((k) => k !== lead && needsOf([x.ask.e.item], [k]).concat(recordsOf([x.ask.e.item], [k])).length); e.prepend(head(by || own, x.at)); e.appendChild(btn(t('Open it in For you'), () => c.querySelector('.ut-view')?.click(), 'chat-said-all')); return e;   // (who of them asks, and when, as at every line. Its answers and «Reply» stand on it; the rest a question has is a press away, where all of them are)
    },
    /** a question of its program's that whoever leads the team answered: no word of the person's, and they have not seen it */
    led(x) { const e = el('div', 'chat-said-led'); if (!who) e.appendChild(el('b', '', nameOf(x.turn.who))); e.append(el('span', '', t('asked “{question}”, and “{name}” answered: {answer}', { question: x.line.quote, name: x.line.lead, answer: x.line.text })), el('span', 'chat-said-at', clockOf(x.at))); return e; },
    told(x) {
      const e = el('div', 'chat-said-told'), ended = whyWords(x.items[x.items.length - 1].turn), n = el('b', '', t('Progress')), c = el('span', 'chat-said-n', t('{n} of them', { n: x.items.length }));
      e.append(...fold(x.id, '', [icon('chevronRight', 12), n, c, ...(ended ? [el('span', 'chat-said-cut chat-said-failed', firstLine(ended))] : [])], () => x.items.map((i) => { const one = el('div', 'chat-said-item'); const w = body(i.text); if (!who && i.turn.who !== lead) w.prepend(el('b', 'chat-said-by', nameOf(i.turn.who))); if (i.turn.hands && i.turn.hands.length) w.appendChild(hands(i.turn)); add(w, why(i.turn)); one.append(el('span', 'chat-said-at', clockOf(i.at)), w); return one; }))); return e;
    },
  };
  const sigOf = (x) => (x.k === 'led' ? `${x.at} ${x.line.text.length} ${x.line.lead}` : x.k === 'typed' ? `${x.at} ${x.line.text.length} ${x.line.pictures || 0} ${(x.to || []).length} ${x.line.state || ''} ${x.line.cut ? 1 : ''}` : x.k === 'answer' ? JSON.stringify([x.said || x.turn.said, x.turn.until, x.turn.until ? x.turn.steps : 0, (x.turn.hands || []).length, x.turn.stopped, x.turn.failed]) : x.k === 'answers' ? JSON.stringify([x.items.map((u) => [u.who, u.said, u.until, u.failed]), x.of.to.map((k) => [(store.now(k) || {}).now?.does, unknown(k, x), (store.now(k) || {}).unread])]) : x.k === 'told' ? `${x.items.length} ${x.at} ${x.items[x.items.length - 1].text.length} ${x.items.map((i) => whyWords(i.turn).length).join()}` : x.ask.c ? x.ask.c.kind : JSON.stringify([x.ask.open, x.ask.e.item.status, x.ask.e.item.resolvedAt]));   // (…the card of a program that waits stays as it is, with what is typed in it, until the program goes on)

  function lines() { const parts = keys().map((k) => [k, store.now(k)]).filter(([, p]) => p), owes = new Map(parts.flatMap(([, p]) => [...owedIn(p.turns)])), paid = new Set(owes.values()), turns = parts.flatMap(([k, p]) => (who || k === lead ? p.turns : p.turns.filter((u) => u.mine || u.report || u.asked || isFor(u) || paid.has(u)))); const all = who ? turns : withSends(turns, store.sends()); if (who) withSends(store.all().flatMap((k) => (store.now(k) || { turns: [] }).turns), store.sends());   // (of a word that went to several the talk with one of them says so)
     return linesOf(all, asks(), { owes, one: !!who, ...(who ? {} : { posts: store.now(lead)?.posts, sent: onItsWay(all, store.sends(), Date.now()) }) }); }   // (everybody's: what a member says last in a turn nobody of the person's began is for the lead, and stands in that one's own row; what it reports to the person, or marks for them, is for them)
  function draw() {
    if (signal.aborted) return; owed = false; const was = pinned, held = was ? null : [...list.children].find((e) => e._id && e.offsetTop + e.offsetHeight > list.offsetTop + list.scrollTop), off = held ? held.offsetTop - list.scrollTop : 0, xs = lines(), els = []; let day = null;   // (`held`: the line that a reader further up has at the top stays where it is, whatever is laid in above it)
    for (const x of xs) {
      const d = dayOf(x.at); if (d !== day) { const id = `d:${d}`; let e = drawn.get(id); if (!e) { e = el('div', 'chat-said-day', dateOf(x.at, { words: true })); drawn.set(id, e); } e._at = x.at; els.push(e); day = d; }
      const sig = sigOf(x); let e = drawn.get(x.id); if (!e || e._sig !== sig) { if (e && x.k === 'ask' && e._card) cards._patch(e._card, { ...x.ask.e, fold: false }); else { e = LINE[x.k](x); e.dataset.line = x.k; } e._sig = sig; e._ask = x.ask || (x.line && x.line.ask ? { id: x.line.ask } : null); drawn.set(x.id, e); } e._id = x.id; e._at = x.at; els.push(e);
    }
    const keep = new Set(els); for (const [id, e] of drawn) if (!keep.has(e)) drawn.delete(id);
    if (!els.length) els.push(empty()); let at = list.firstChild; for (const e of els) { if (e === at) at = at.nextSibling; else list.insertBefore(e, at); } while (at) { const n = at.nextSibling; at.remove(); at = n; }
    if (was) end(); else { const e = held && (held.isConnected ? held : drawn.get(held._id)); if (e) list.scrollTop = e.offsetTop - off; if (!atEnd()) down.hidden = false; } reach(); says(); now();
  }
  const empty = () => { const p = store.now(who || lead); return el('div', 'empty-hint', missing() ? '' : p ? (who ? t('You and {name} have not talked yet.', { name: nameOf(who) }) : t('Say the first word: {name} takes it.', { name: nameOf(lead) })) : t('Loading…')); };
  /** WHAT IS IN SIGHT IS WHOLE. The parts begin at different hours: of one that works all day a page goes back a few hours, of one that is asked now and then some weeks. Where a part begins later than the lines in sight, and the screen above them, its older ones are asked for, so that nobody's words are missing in the middle */
  const from = () => { if (list.clientHeight === 0) return undefined; const all = [...list.children].filter((e) => e._at), e = all.find((x) => x.offsetTop - list.offsetTop + x.offsetHeight > list.scrollTop - list.clientHeight) || all[0]; return e ? e._at : null; };
  const behind = (k, at) => { const p = store.now(k); return !!p && at !== undefined && (at === null ? k === (who || lead) && goesBackTo(p) > -Infinity : goesBackTo(p) > at); };   // (no line at all: that nothing was said yet is true once its beginning is here)
  function reach() { const at = from(); for (const k of keys()) if (behind(k, at)) store.above(k, { press: false }); if (!who && at !== undefined && !(list.scrollTop >= 200)) store.before?.(); }
  /** …and what is missing all the same is said, with whose it is, why, and the press that asks for it again → { keys, words, tip } | null */
  function missing() {
    if (store.failed()) return { keys: [], words: t('What was said here could not be read just now.'), tip: '' }; const at = from(), why = (k) => { const u = store.now(k)?.unread; return u ? (UNREAD[u] || UNREAD.unreadable)() : ''; }, of = keys().filter((k) => (who ? why(k) : why(k) && store.now(k).unread !== 'no-file') || (behind(k, at) && store.filled(k) && !store.reading(k))); if (!of.length) return null;
    return { keys: of, words: who && why(who) ? why(who) : t('Not all read: {names}', { names: of.map(nameOf).join(t(', ')) }), tip: who ? '' : of.map((k) => why(k) && `${nameOf(k)}: ${why(k)}`).filter(Boolean).join('\n'), last: of.every((k) => store.now(k)?.unread === 'no-file') };
  }
  function says() { const g = missing(); gap.hidden = !g; if (!g) return; if (gapSays.textContent !== g.words) gapSays.textContent = g.words; gap.title = g.tip; gapPress.hidden = !!g.last; }
  /** WHAT GOES ON NOW, one line that lives: the one this talk is of, and whoever of the others has a word of the person's to answer */
  function now() {
    const first = who || lead, on = keys().filter((k) => k !== first && (answering(k) || (store.now(k)?.asks || []).length)), rows = [first, ...on].map((k) => { const p = store.now(k); if (!p) return null; const n = nowOf({ turns: p.turns }, { works: p.works, asks: k === first ? asks() : [] }); const told = doesOf(k), s = told && told.does !== 'you' && p.works && (p.asks || []).length ? { does: 'you', at: p.asks[p.asks.length - 1].at } : told; return { k, n: s ? { ...n, does: s.does, at: s.at, since: s.at, until: s.until, latest: s.latest } : p.works && p.now ? { ...n, does: p.now.does, at: p.now.at } : n, works: p.works, on: s ? busy(s.does) : p.works }; }).filter(Boolean), clock = Date.now(), pick = rows.length > 1 && !rows[0].on && rows[0].n.does === 'rests' ? rows.slice(1) : rows;
    if (halt.parentNode !== last) last.appendChild(halt); atWork = rows.filter((r) => r.works).map((r) => r.k); halt.hidden = !atWork.length; { const say = atWork.length > 1 ? t('Stop one of them…') : t('Stop'); if (halt.textContent !== say) halt.textContent = say; } const some = list.clientWidth && list.clientWidth < NARROW ? 1 : 3, rest = pick.slice(some), busyMore = rest.filter((r) => r.on && r.n.does !== 'you').length, waitMore = rest.filter((r) => r.n.does === 'you').length; foot.replaceChildren(...pick.slice(0, some).map(({ k, n, on: runs }) => { const s = el('span', 'chat-said-does'), d = el('span', 'team-dot'); d.dataset.does = n.does === 'you' ? 'waits' : runs ? 'works' : 'rests'; d.setAttribute('aria-hidden', 'true'); const since = n.until ? 0 : runs ? n.at || n.since : n.since; s.append(d, el('span', '', `${pick.length > 1 || !who ? `${nameOf(k)} · ` : ''}${n.until ? nowWords(n) : doesWords(n)}`)); if (since) s.appendChild(el('span', 'chat-said-at', runs ? longOf(clock - since) : t('from {time} on', { time: clockOf(since) }))); return s; }), ...(rest.length ? [el('span', 'chat-said-at', [waitMore ? t('{n} wait for you', { n: waitMore }) : '', busyMore ? tc('team', '{n} more at work', { n: busyMore }) : ''].filter(Boolean).join(' · '))] : []));   // (on a phone one of them, and how many more: two lines of it, with the two rows below the box, took a third of the screen)
  }
  /** THE PRESS THAT STOPS: the one that works; of several it asks which, for the line beside it names them all */
  let atWork = []; const halt = btn(t('Stop'), () => { if (atWork.length < 2) return void atWork.forEach(stop); const q = halt.getBoundingClientRect(); showContextMenu(q.left, q.top, [...atWork.map((k) => ({ label: t('Stop {name}', { name: nameOf(k) }), action: () => stop(k) })), { label: t('Stop all of them'), action: () => atWork.forEach(stop) }]); }, 'chat-said-stop'); halt.hidden = true;
  const answering = (k) => { const p = store.now(k), u = p && p.turns[p.turns.length - 1]; return !!(p && p.works && u && u.mine); };
  if (who && !store.now(who)) store.want?.(who);   // (whoever is opened is read before the others)
  /** ONE DRAWING A FRAME, of a talk that is before the person, and for a change of somebody who is in it: a dozen members at work tell some seventy changes a second. What was not drawn meanwhile is drawn as it is shown */
  let due = false, owed = false; const soon = (key = null) => { if ((who && key && key !== who) || signal.aborted || !root.isConnected) return; if (view._offShow || root.clientHeight === 0) { owed = true; return; } if (due) return; due = true; (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : queueMicrotask)(() => { due = false; if (root.isConnected) draw(); }); };
  store.on(soon, signal); inboxModel(app)?.on?.('todos', () => soon(), { signal }); timer = setInterval(() => { if (root.isConnected && !document.hidden && root.clientHeight) now(); }, TICK_MS); signal.addEventListener('abort', () => clearInterval(timer));
  if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => { if (pinned) end(); }); ro.observe(list); signal.addEventListener('abort', () => ro.disconnect()); }
  /** to a question that stands here, whole in sight, and marked for a moment */
  function toAsk(id = null) {
    draw(); const all = [...list.children].filter((x) => x._ask && (id === null ? x._ask.c : x._ask.id === id || (x._ask.c && x._ask.c.id === id))), e = all.find((x) => x._ask.c && x._ask.c.who === own) || all[0]; if (!e) return false; list.scrollTop = e.offsetTop - list.offsetTop - Math.max(8, (list.clientHeight - e.offsetHeight) / 2); pinned = atEnd(); e.classList.add('chat-ask-flash'); setTimeout(() => e.classList.remove('chat-ask-flash'), 1800); return true;
  }
  return { el: root, draw, end, toAsk, list, shown: () => { if (owed) draw(); } };
}

// ── the talk as a part of a chat's window ──
/** WHAT A TALK SHOWS, WHAT WAS SAID OR ALL THAT WAS DONE, IS OF THAT TALK ALONE (the owner, 2027-01-02: switched in one team, it changed in another). This device keeps those that show all of it, [room, conversation id], the last switched at the end; every other one shows what was said. By its room, which stays where the chat is cleared. So many at most, the oldest is forgotten
 *  first, and so is one whose conversation is deleted. Where the browser keeps nothing this page alone knows it (`own`) */
const SHOWN = 'vibespace.talkShown', SHOWN_MOST = 200; let own = null;
const rowsIn = (words) => { try { const l = JSON.parse(words); return Array.isArray(l) ? l.filter((x) => Array.isArray(x) && typeof x[0] === 'string') : []; } catch { return []; } }, shown = () => { if (own) return own; try { return rowsIn(localStorage.getItem(SHOWN)); } catch { return []; } };
const keep = (l) => { const last = l.slice(-SHOWN_MOST); try { localStorage.setItem(SHOWN, JSON.stringify(last)); own = null; } catch { own = last; } };
export const talkShows = (room) => (shown().some(([r]) => r === room) ? 'all' : 'said');
export function forgetTalks(ids) { const l = shown(), rest = l.filter(([, c]) => !(ids || []).includes(c)); if (rest.length < l.length) keep(rest); }
/** …AND WHAT THIS DEVICE HAD CHOSEN FOR ALL OF THEM AT ONCE, as it did until 2027-01-02: the talks that stand on the screen as the page comes up (`stood`: the layout laid them, and nobody pressed yet) take it over, once, and it is gone */
const SHOWS = 'vibespace.talkShows', STOOD_MS = 60e3; let once = null; try { once = localStorage.getItem(SHOWS); } catch { /* nothing is kept here */ }
const drop = () => { try { localStorage.removeItem(SHOWS); } catch { /* nor is it taken away */ } }; if (once !== null) setTimeout(() => { once = null; drop(); }, STOOD_MS).unref?.();
const ACT_ANSWERED = new Set(['goal-unchanged', 'goal-not-there', 'review-not-started', 'pick-not-told', 'acp-ask-wrong', 'acp-ask-empty', 'acp-ask-late', 'acp-no-pictures', 'line-torn', 'frame-lost']);   // (`says.code` of a row: src/codex-message-manager.js wrapperSays, src/acp-message-manager.js)
const heard = new Set(); export const onTalkShows = (fn, signal) => { heard.add(fn); signal.addEventListener('abort', () => heard.delete(fn)); };
const hear = (room, what) => { for (const fn of [...heard]) fn(room, what); };
export function showTalk(room, what, cid = '') { keep([...shown().filter(([r]) => r !== room), ...(what === 'all' ? [[room, cid]] : [])]); hear(room, what); }
if (typeof window !== 'undefined') window.addEventListener?.('storage', (e) => { if (e.key !== SHOWN) return; const [was, is] = [e.oldValue, e.newValue].map((x) => new Set(rowsIn(x).map(([r]) => r))); for (const r of new Set([...was, ...is])) if (was.has(r) !== is.has(r)) hear(r, is.has(r) ? 'all' : 'said'); });   // (the same talk in another window of this browser)

/** What a ChatView does with it. The chat's own list stays what it is, hidden meanwhile as behind another tab. */
export const chatSaid = {
  /** `spec`: what saidIn takes, null: this window shows the chat's own list again, as every chat outside a team */
  talkOf(spec) {
    this._container?.classList.toggle('is-of-team', !!spec);   // (chat.css: there the words that it marked for the person say so)
    this._talkEnd?.abort(); this._talkEnd = null; this._talk?.el.remove(); this._talk = null; this._talkBack?.remove(); this._talkBack = null; this._talkTold = spec?.changed || null; if (!spec) { this._talkShown('all'); return null; }
    const ctl = this._talkEnd = new AbortController(); this.winInfo?._listenerCtl?.signal.addEventListener('abort', () => ctl.abort(), { signal: ctl.signal });
    this._talk = saidIn(this, { ...spec, app: this.app, signal: ctl.signal, whole: (turn) => (spec.elsewhere?.(turn) ? undefined : this.talkWhole(turn)) }); this._messageList.before(this._talk.el);
    const { room, cid = '' } = spec, its = shown().find(([r]) => r === room); this._talkAs = [room, cid]; if (once !== null) { if (once === 'all' && spec.stood && !its) keep([...shown(), [room, cid]]); drop(); } if (its && its[1] !== cid) keep(shown().map((x) => (x[0] === room ? [room, cid] : x)));   // (a chat that was cleared goes on under another id)
    onTalkShows((r, w) => { if (r !== room) return; this._talkBack?.remove(); this._talkBack = null; this._talkShown(w); }, ctl.signal); this._talkShown(talkShows(room)); return this._talk;
  },
  /** a press on the switch: for this talk, wherever it stands */
  talkShow(what) { if (this._talk) showTalk(this._talkAs[0], what, this._talkAs[1]); },
  _talkShown(what) { const on = what === 'said' && !!this._talk; if (this._container.classList.contains('is-said') === on) { if (on) this._talk.draw(); return; } this._container.classList.toggle('is-said', on); this.setHidden('said', on); if (on) { this._talk.draw(); this._talk.end(); } this._talkTold?.(); },
  /** WHAT THE PROGRAM ANSWERS TO AN ACT OF THE PERSON (it refused the goal, an answer to its form did not fit) is a row of the chat's own list and no word of the talk. Where the talk is on show it is said as a message that was refused is: the act was made a moment ago */
  _talkHears(card) {
    const b = card && card.role === 'system' && Array.isArray(card.content) ? card.content[0] : null, s = b && b.says; if (!s || !ACT_ANSWERED.has(s.code) || !this.talkIsSaid() || this._offShow) return;
    showToast(wrapperWords(s, t, tc, this._renderers?.backend) || b.text || '', { type: 'warn' });
  },
  /** is the talk on show, or the chat's own list? */
  talkIsSaid() { return !!this._container?.classList.contains('is-said'); },
  /** THE CHAT'S OWN LIST FOR ONCE, for a press that leads into it (a search, a place in what was done), and over it the press that leads back */
  async _talkAside(words = '') {
    if (!this._talk) return; const bar = this._talkBack || el('div', 'chat-said-back'), top = this._talk.list.scrollTop; if (this.talkIsSaid() || this._talkBack) { bar.replaceChildren(btn(t('Back to the talk'), () => { bar.remove(); this._talkBack = null; this._talkShown('said'); if (this._talk) this._talk.list.scrollTop = top; }, 'mounts-btn-primary'), el('span', '', words)); this._talkBack = bar; this._messageList.before(bar); this._talkShown('all'); }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  },
  /** a press that names a question: where the talk is on show, to its card there, else the chat's own list comes on show for it → did the talk have it? */
  async _talkAsk(id) { if (!this.talkIsSaid()) return false; if (this._talk.toAsk(id)) return true; await this._talkAside(); return false; },
  /** ALL THAT WAS DONE FOR ONE ANSWER: the chat's own list, at the card where that turn begins, and the press that leads back over it */
  async talkWhole(turn) {
    await this._talkAside(doneWords(turn));
    // (a turn read from the file has its line there and no place in the list; a list that let go of one is asked by its time)
    let far = null; const older = () => (far = Number.isInteger(turn.line) ? this.jumpToFileMatch({ id: null, line: turn.line, ts: turn.at, file: '' }) : this._jumpToFileTime(turn.at, null)), land = (e) => { this._messageList.scrollTop = e.offsetTop - 6; e.classList.add('chat-ask-flash'); setTimeout(() => e.classList.remove('chat-ask-flash'), 1800); };
    const there = Number.isInteger(turn.idx) ? await this.jumpToIndex(turn.idx, { id: turn.id, land, older }) : null; if (!there && !far) await older();
  },
};
