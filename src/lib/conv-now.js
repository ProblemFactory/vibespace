// WHAT EACH CONVERSATION DOES NOW, ON THE PAGE: one store, one set of words, one sign for each, for every place that says it (the list, a team's fold, its page and chart, its talk, the task bar, the board). The verdict is PURE (../conv-now.js).
// The hub tells what it reads out of the ends of the conversations that run here (`conv-now`, whole at first and then what moved), while a place that shows them is open; without it the list's own facts give the plainer word.
import { t, tc } from './i18n.js';
import { escHtml } from './utils.js';
import { clockOf, stampAt } from './page-time.js';
import { busy, doesOf, notReached, remarkOf, waits } from '../conv-now.js';
export { busy, doesOf, notReached, remarkOf, waits };

const MIN = 60e3, TICK_MS = 20e3, NAME_MIN = 44, svg = (d) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
/** the states: the word, the sign. The same in all places; the narrow ones keep the sign and say the word at the pointer */
const NOW = {
  writes: [() => tc('does', 'Writing'), svg('<path d="M3 13l.7-2.8 7-7 2.1 2.1-7 7L3 13zM9.4 4.5l2.1 2.1"/>')], thinks: [() => tc('does', 'Thinking'), svg('<circle cx="3.5" cy="8" r=".9" fill="currentColor"/><circle cx="8" cy="8" r=".9" fill="currentColor"/><circle cx="12.5" cy="8" r=".9" fill="currentColor"/>')],
  runs: [() => tc('does', 'Running a command'), svg('<path d="M3 4.5L6.5 8 3 11.5M8.5 12H13"/>')], works: [() => tc('does', 'Working'), svg('<circle cx="8" cy="8" r="2"/><path d="M8 2v2M8 12v2M2 8h2M12 8h2M3.8 3.8l1.4 1.4M10.8 10.8l1.4 1.4M12.2 3.8l-1.4 1.4M5.2 10.8l-1.4 1.4"/>')],
  helpers: [() => tc('does', 'Waiting for its helpers'), svg('<circle cx="8" cy="4" r="1.8"/><circle cx="3.8" cy="12" r="1.6"/><circle cx="12.2" cy="12" r="1.6"/><path d="M8 5.8v2.4M3.8 10.4V8.2h8.4v2.2"/>')], on: null,
  you: [() => tc('does', 'Waits for you'), svg('<path d="M8 2.2a3.8 3.8 0 0 0-3.8 3.8c0 3.6-1.4 4.6-1.4 4.6h10.4s-1.4-1-1.4-4.6A3.8 3.8 0 0 0 8 2.2zM6.8 13a1.3 1.3 0 0 0 2.4 0"/>')], queue: [() => tc('does', 'On hold'), svg('<path d="M4.5 2.5h7M4.5 13.5h7M5.2 2.5c0 3 5.6 3.4 5.6 5.5s-5.6 2.5-5.6 5.5M10.8 2.5c0 3-5.6 3.4-5.6 5.5s5.6 2.5 5.6 5.5"/>')],
  lead: [() => tc('does', 'Waits for its lead'), svg('<circle cx="8" cy="5" r="2.4"/><path d="M3.4 13.4c.4-2.8 2.2-4.2 4.6-4.2s4.2 1.4 4.6 4.2"/>')],
  rests: [() => tc('does', 'At rest'), svg('<path d="M12.8 9.6A5.4 5.4 0 0 1 6.4 3.2a5.4 5.4 0 1 0 6.4 6.4z"/>')], stopped: [() => tc('does', 'Stopped'), svg('<rect x="4" y="4" width="8" height="8" rx="1.2"/>')],
  terminal: [() => tc('does', 'Open in a terminal'), svg('<rect x="2" y="3" width="12" height="10" rx="1.6"/><path d="M4.8 6.4L6.6 8l-1.8 1.6M8.2 10h2.6"/>')], away: [() => tc('does', 'Not connected'), svg('<path d="M2.5 6.5a8 8 0 0 1 11 0M4.7 9a5 5 0 0 1 6.6 0M8 12.2h.01M3 13L13 3"/>')],
}; NOW.on = NOW.works;
const SIGN = { stuck: [() => tc('remark', 'It says it is stuck'), svg('<path d="M8 2.2l6 10.6H2L8 2.2zM8 6.4v3M8 11.2h.01"/>')], asks: [() => tc('remark', 'It says it needs an answer'), svg('<circle cx="8" cy="8" r="5.8"/><path d="M6.4 6.4a1.6 1.6 0 1 1 2.3 1.5c-.5.3-.7.6-.7 1.1M8 11.2h.01"/>')], look: [() => tc('remark', 'It says there is something to look at'), svg('<path d="M1.6 8S4 3.8 8 3.8 14.4 8 14.4 8 12 12.2 8 12.2 1.6 8 1.6 8z"/><circle cx="8" cy="8" r="1.7"/>')], done: [() => tc('remark', 'It says it is done'), svg('<path d="M3 8.6l3.2 3.2L13 5"/>')] };

/** what is said of it beside its state (remarkOf's signs), for a place that names them all */
export const REMARKS = Object.freeze(Object.keys(SIGN)), remarkWord = (sign) => SIGN[sign][0]();
/** the word of a state. Of one that is held back by a limit, and not by its team, it says so: «on hold» alone left open what it waits for (`n.limit`, doesOf's) */
export const wordOf = (does, n = null) => (does === 'queue' && n && n.limit ? tc('does', 'Waits for its limit to reset') : NOW[does] ? NOW[does][0]() : ''), signOf = (does) => (NOW[does] ? NOW[does][1] : '');
/** …on a card of the list, whose width is for the name: two of them in fewer letters, whole at the pointer */
const SHORT = { helpers: () => tc('does', 'Waiting for helpers'), queue: () => tc('does', 'Held') };
/** how long, from a minute on: «3 min», «2 h 5 min», «4 d» */
export function sinceWords(ms) { const m = Math.floor(ms / MIN); return !(m >= 1) ? '' : m < 60 ? t('{n} min', { n: m }) : m < 48 * 60 ? (m % 60 && m < 600 ? t('{h} h {m} min', { h: Math.floor(m / 60), m: m % 60 }) : t('{n} h', { n: Math.floor(m / 60) })) : t('{n} d', { n: Math.floor(m / 1440) }); }
/** WHAT A ROW FOLDS AS ITS NAME LACKS ROOM: 0 nothing (the name is whole), 1 the words of its agent, 2 how long as well, 3 the word of the state too (its sign stays). The word goes before a long name: what one does is told wherever
 * there is room beside the name's beginning, and a name may end in «…». `whole`, `shown`: the name's width and what of it is seen with nothing folded; `words`, `long`: how wide that is which may go. More room never shows less */
export function foldRung({ whole, shown, words = 0, long = 0 }) { return whole <= shown ? 0 : whole <= shown + words ? 1 : shown + words + long >= Math.min(whole, NAME_MIN) ? 2 : 3; }
/** an hour of today by its clock, any other with its day */
const hourOf = (at, clock = Date.now()) => (new Date(at).toDateString() === new Date(clock).toDateString() ? clockOf(at) : stampAt(at, { now: clock }));
/** HOW LONG IT IS SO, in words that cannot be read as «so long ago», and of one that is stopped the other way round (three readers who never saw the screen guessed at a bare «3 min») */
const forHow = (n, clock) => { const long = sinceWords(clock - n.at); return !long ? '' : n.does === 'stopped' ? tc('does', '{time} ago', { time: long }) : tc('does', 'for {time}', { time: long }); };
/** …the whole of it, in words: «Running a command · for 3 min». `word`: another one for the state · `brief`: of one at work or at rest the word alone (in a list «running a command · for 3 min» beside what somebody has done for hours was read as how long that took); of who waits, is held or is stopped it says since when */
export function nowWords(n, clock = Date.now(), word = wordOf(n.does, n), brief = false) { if (brief && (busy(n.does) || n.does === 'rests') && !(n.until && n.until > clock)) return word; return [word, n.until && n.until > clock ? tc('does', n.latest ? 'goes on at {time} at the latest' : 'goes on at {time}', { time: hourOf(n.until, clock) }) : n.at && n.does !== 'away' && n.does !== 'terminal' ? forHow(n, clock) : ''].filter(Boolean).join(' · '); }

/** THE STATE IN `chip`, by its sign and its words; `press`: where one goes that waits for the person; `brief`: nowWords' */
export function paintNow(chip, n, { press = null, short = false, brief = false } = {}) {
  const [whole, ...more] = nowWords(n, Date.now(), wordOf(n.does, n), brief).split(' · '), word = short && SHORT[n.does] ? SHORT[n.does]() : whole, html = `<span class="chip-icon now-sign">${signOf(n.does)}</span><span class="chip-text">${escHtml(word)}</span>${more.length ? `<span class="now-long">${escHtml(more.join(' · '))}</span>` : ''}`;
  chip.classList.add('sess-state-chip', 'now-chip'); chip.dataset.does = n.does; chip.classList.toggle('is-busy', busy(n.does)); if (chip._now !== html) { chip._now = html; chip.innerHTML = html; } chip.dataset.tip = n.does === 'queue' && !n.limit ? nowWords(n, Date.now(), tc('does', 'Its team has it on hold')) : nowWords(n); chip.style.display = '';
  chip.onclick = press ? (e) => { e.stopPropagation(); press(); } : null; chip.classList.toggle('is-press', !!press); if (press) { chip.setAttribute('role', 'button'); chip.tabIndex = 0; chip.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); press(); } }; } else { chip.removeAttribute('role'); chip.removeAttribute('tabindex'); chip.onkeydown = null; } return chip;
}
/** …and what its agent says of itself, or what the person marked it as, beside it: a sign of its own, its words at the pointer */
const MARKED = { stuck: () => tc('remark', 'You marked it as stuck'), asks: () => tc('remark', 'You marked it as waiting for an answer'), look: () => tc('remark', 'You marked it as something to look at'), done: () => tc('remark', 'You marked it as done') };
export function paintRemark(el, r) { const own = r && r.sign && SIGN[r.sign], s = own && r.by === 'user' ? [MARKED[r.sign], own[1]] : own; el.hidden = !s; el.className = 'now-remark'; el.dataset.sign = s ? r.sign : ''; el.innerHTML = s ? s[1] + (r.sign === 'stuck' || r.sign === 'asks' ? `<span class="now-said">${escHtml(s[0]())}</span>` : '') : ''; const tip = s ? [s[0](), r.words, r.at ? hourOf(r.at) : ''].filter(Boolean).join(' · ') : ''; el.dataset.tip = tip; el.setAttribute('aria-label', tip); el.setAttribute('role', 'img'); return el; }

const stores = new WeakMap();
/** → { hub(key): what the hub read of it, or null · on(fn, signal): told at each change, and each while, for the times go on; asked of the hub while somebody listens } */
export function convNow(app) {
  const had = stores.get(app); if (had) return had; const heard = new Set(); let states = new Map(), timer = null;
  const watch = (on) => app.ws?.send({ type: 'conv-now-watch', on }), tell = () => { for (const fn of [...heard]) fn(); };
  app.ws?.onGlobal?.((m) => { if (m.type !== 'conv-now') return; if (m.whole) states = new Map(); for (const [k, v] of Object.entries(m.states || {})) if (v) states.set(k, v); else states.delete(k); tell(); });
  app.ws?.onStateChange?.((up) => { if (up && heard.size) watch(true); });   // (the hub's note of this page went with the socket)
  const it = { hub: (key) => states.get(key) || null, on(fn, signal) { const first = !heard.size; heard.add(fn); if (first) { watch(true); timer = setInterval(tell, TICK_MS); } signal?.addEventListener('abort', () => { if (heard.delete(fn) && !heard.size) { clearInterval(timer); states = new Map(); watch(false); } }); } };
  stores.set(app, it); return it;
}
