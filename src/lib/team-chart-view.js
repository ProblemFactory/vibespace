// THE CHART OF A TEAM, IN ITS WINDOW (row B-5418; 主开发 r18278 / r18279 after the owner's picture, lane bl-design): one of the four parts of ./team-window.js. Who deals with whom, how much, and who manages whom; the same as a table;
// and beside either, behind a press on a card or a line, what there is to say of it and to do with it.
// THE HUB LAYS IT OUT (GET /api/teams/:id/chart, src/server/team-chart.js), once for windows that are wide and once for those that are narrow (PURE formOf), so all pages of one form show one picture. Here it is drawn as it was given.
//   WHAT IS DRAWN (the owner's law of 2026-12-31): talk is orange, the thicker the more is said; who manages whom a green arrow, beside the talk where both are; whoever may manage the whole team has a word for it on its card and no arrows. A name
//   stands whole. AT THE POINTER, or behind a press, a card keeps its lines and its partners, and all else steps back. Who is stopped is not on it: a word says how many, and opens their list.
//   THE FIRST LOOK SHOWS THE WHOLE TEAM (主开发 r19010; PURE firstLook), and so does each picture and each size of the window after it, until a hand moves the picture or makes it larger (Ctrl or ⌘ with the wheel, two fingers on a touchpad; what
//   the browser itself makes larger, as a phone does, nothing here hears of). From then on its size and its place stand (`moved`), and a press brings the first look back. While something is told of beside the picture nothing changes its size either.
//   A LABEL AND A CONVERSATION ARE NEVER DRAWN ALIKE (the owner, 2026-12-31 19:27 PT). Whoever is under a label is not on the picture by itself: the label is a box there, with its tag, who is under it in words and who is in charge of it, and one that stands below another stands in that one's frame (src/team-frames.js lays them out). What they wrote counts for the box.
//   WHOEVER HAS NO LINE stands in a row below the others, under the words for why (`quiet`).
//   AN EVENING THAT IS OVER (./team-chart-days.js, `?day=`) is the same picture as it stood then: who was there, under which label, and the messages of the seven days up to it, by the names that the hub gives. Nothing can be done with anybody on it, and nothing moves it any more; yet it is asked for each time, and nothing of it is kept here: a conversation that is called otherwise since, or whose record was cleared, would keep its old name as long as the window is open («审查», 2027-01-01).
//   UNDER A NAME STANDS WHAT THAT ONE DOES, or, by the press beside the picture, its part of what the team used (`share`). Of an evening that is over neither is known.
//   ASKED FOR ONLY WHILE SOMEBODY LOOKS (PURE `asker`): at the tab's opening, when a group of the page's list or the team itself moved meanwhile, and as long as the hub says that the picture goes on (`more`). What came while the window was
//   out of sight is asked for when it is seen again; one question at a time.
//   A NEW PICTURE IS GONE TO, NOT JUMPED TO: `pos` says where the picture's zero stands on the screen, and it stays there (PURE inView), so whoever did not move does not. On the way the lines are straight; at rest each goes round the
//   cards that are in its way.
//   WHAT IS TOLD OF ONE stands BESIDE the picture, never over it, and what was pressed is moved to where it is seen. It is written part by part: what changed in one of them takes no button from under the hand in another.
import { escHtml, fetchJson } from './utils.js';
import { t, tc, resolveLang } from './i18n.js';
import { ago, num } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { teamNo } from './team-words.js';
import { managesSome, rightName, rightsList } from './team-managing.js';
import { convHtml, membersWords, tagHtml, underWords } from './team-cast.js';
import { daysRow, dayShort, firstOf } from './team-chart-days.js';
import { partWords } from '../team-use.js';
import { inView, spotOf, firstLook, formOf, few, asker, nameOn, loudest, loud, leaves, beside, drawnAs } from '../team-chart.js';
import { sameConversation } from '../task-membership.js';
import { wheelWhileIn } from './drag-feed.js'; // the wheel is listened for only while the pointer is in the pane

const HEARD_MS = 700, MOVE_MS = 420, MOST = 2, WHEEL = 0.0015, ASIDE = 8, SMALLEST = 0.8;   // a burst of messages is one look; how long a new picture is gone to; as large as a hand may make it, how much a turn of the wheel does; how far beside the talk an arrow goes; and how small the letters of a card become where its name is too long for it
const SVG = 'http://www.w3.org/2000/svg', PARTS = ['head', 'says', 'tells', 'acts', 'uses'];
let made = 0;
/** how thick and how strong a line of talk is: `v` of the most that is said in this team, 0 to 1 */
const thick = (v) => Math.round((0.9 + 4.1 * v) * 100) / 100, strong = (v) => Math.round((0.4 + 0.6 * v) * 100) / 100;

/**
 * `teamId`; `facts()`: the team as GET /api/teams/:id gave it; `nameOf(key)`; `stateOf(member)` → { does, words }; `whereOf(key)`: its agent and its folder, in words; `actsOf(member)`: the presses of that one, drawn; `saysOf(member)`: what
 * that page says under its line, drawn; `labelOf(id)`: a label as that page has it (./team-cast.js) | null; `openLabel(id)`: its panel under «Members»; `isNow(was, is)`: is that conversation the one that was called `was` before it had an id of its own; `note()`: what it says of the whole team (nobody leads it, its lead is stopped), drawn; `uses`: the page's ./team-uses.js; `press`, `put`: a button as that page draws it, and how it writes what moved
 * → { el, shown(on), follow(), heard(), anew(): what stands beside is written again whatever it held, act(name, el), drop() }
 */
export function chartOf({ teamId, facts, nameOf: calledBy, labelOf = () => null, openLabel = () => { }, stateOf, whereOf, actsOf, saysOf, isNow = () => false, note, uses, press, put }) {
  const url = `/api/teams/${encodeURIComponent(teamId)}/chart`, head = `team-c-head-${++made}`, and = (l) => l.join(resolveLang() === 'en' ? ', ' : '、');
  const el = document.createElement('div'); el.className = 'team-c';
  el.innerHTML = `<div class="team-c-bar"><div class="ns-seg" role="group">${['chart', 'table'].map((m) => `<button type="button" data-act="c-${m}">${escHtml(m === 'chart' ? tc('team', 'Picture') : tc('team', 'Table'))}</button>`).join('')}</div><div class="ns-seg team-c-sub" role="group" hidden>${['does', 'used'].map((m) => `<button type="button" data-act="c-${m}">${escHtml(m === 'does' ? tc('team', 'State') : tc('team', 'What it used'))}</button>`).join('')}</div><span class="team-c-of" hidden></span><span class="team-c-away"></span><span class="team-c-no" role="status"></span><span class="team-c-first"></span></div>
    <div class="team-c-note" role="note"></div><div class="team-c-view"><div class="team-c-scroll"><div class="team-c-size"><div class="team-c-plane"><p class="team-c-quiet" hidden></p><svg><defs><marker id="${head}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path class="team-c-tip" d="M0 0L10 5L0 10z"/></marker></defs></svg></div></div></div><p class="team-c-empty" hidden></p><div class="team-c-table" hidden></div><aside class="team-c-side" tabindex="-1" hidden></aside></div>
    <div class="team-c-daysat"></div><div class="team-c-legend"><span><span class="team-c-which"></span><span class="team-c-much">${escHtml(tc('team', 'few'))}<svg width="74" height="10" aria-hidden="true">${[0, 0.4, 1].map((v, i) => `<path class="team-c-v" d="M${4 + 25 * i} 5h${16}" stroke-width="${thick(v)}" stroke-opacity="${strong(v)}"/>`).join('')}</svg>${escHtml(tc('team', 'many'))}</span></span><span class="team-c-says-many"><i class="team-c-pile" aria-hidden="true"></i>${escHtml(t('several sheets: several members'))}</span><span class="team-c-says-over"><svg width="38" height="12" aria-hidden="true"><path class="team-c-over" d="M0 6H27"/><path class="team-c-tip" d="M26 1l11 5-11 5z"/></svg>${escHtml(t('may manage whom it points at'))}</span></div>`;
  const $ = (cls) => el.querySelector(`.team-c-${cls}`), scroll = $('scroll'), size = $('size'), plane = $('plane'), svg = plane.querySelector('svg'), side = $('side'), table = $('table'), empty = $('empty'), says = $('no'), top = $('note'), first = $('first'), stops = $('away'), quiet = $('quiet');
  let day = null, below = 'does';   // `day`: the evening that is shown, null: now; `below`: what stands under a name
  let chart = null, no = null, on = false, closed = false, mode = 'chart', sel = null, mine = false, form = null, over = null;   // `on`: the tab is shown; `sel`: { key } | { a, b } | { stopped: true }, what the panel tells of; `form`: of which form a picture is asked for; `over`: the card that the pointer is on; `mine`: what that one may use was opened by its panel
  let pos = null, zoom = 1, drawn = 1, away = false, raf = 0, rests = false, moved = false, whole = true, stood = null; const off = { x: 0, y: 0 }, left = { x: 0, y: 0, w: 0, h: 0 };   // `pos`: where the picture's zero is on the screen, null: nobody has seen it yet; `zoom`: as large as it is to be drawn, `drawn`: as large as it is just now; `off`: the frame's place where the window is larger; `away`: it takes no room on the screen now, and what the browser says then of how far it is moved is no hand's; `rests`: every card is at its place; `moved`: by hand, or for what was pressed, so its size and its place stand; `whole`: the first look has everybody in it; `stood`: the first look as it was drawn last, and in a window of what size; `left`: how far it was moved here, and the window's size then: anything else is a hand's
  const cards = new Map(), lines = new Map(), now = new Map();   // key → its card · «a b» → its line · key → where its card is drawn now

  // ── what is known ──
  /** is it on the screen: its window may be put away, on another desktop, behind another tab of its group, and the browser's own tab hidden */
  const seen = () => !document.hidden && el.getClientRects().length > 0 && (typeof el.checkVisibility === 'function' ? el.checkVisibility({ visibilityProperty: true }) : getComputedStyle(el).visibility !== 'hidden');   // (in an undrawn chat's group the computed one says visible: style.css, data-undrawn)
  const when = asker({ seen, later: (fn) => { const id = setTimeout(fn, HEARD_MS); return () => clearTimeout(id); }, ask: async () => {
    shaped(); const of = day, q = [form === 'tall' ? 'form=tall' : '', of ? `day=${of}` : ''].filter(Boolean).join('&'), r = await fetchJson(q ? `${url}?${q}` : url); if (closed) return false; const came = !!(r && r.ok); if (of !== day) return true;   // (another evening was chosen while this one came: that one is asked for)
    if (came) { if (!row.set(r.days || (of ? row.days() : []))) { day = null; return true; } const was = chart; if (was !== r) { if (!!sel && (was || {}).day !== r.day) choose(null); chart = r; no = null; take(was); } } else { no = teamNo(r); if (of && r && r.code === 'bad_args') { day = null; row.now(); return true; } } follow(); return came && r.more === true;
  } });
  /** the evenings under the picture: one that is chosen is asked for at once, and is there as the promise ends */
  const row = daysRow({ seen, pick: async (d) => { day = d; moved = false; await when.read(); } }); $('daysat').append(row.el);
  /** which form this page is of now: by all the room there is, so that the panel beside the picture changes nothing, and as it is once a hand was on it → is that another one than the picture's */
  const shaped = () => { const v = $('view'); if ((!moved && !sel || !form) && v.offsetWidth && v.offsetHeight) form = formOf({ w: v.offsetWidth, h: v.offsetHeight }, form); return !!chart && !!form && form !== chart.form; };
  const memberOf = (key) => facts().members.find((m) => sameConversation(m.key, key)) || null;
  const lineOf = (a, b) => chart.lines.find((l) => l.a === a && l.b === b) || null;
  /** the box of a label on this picture | null; what one that is drawn is called; and whose words count for it: its own, or those of everybody under that label */
  const boxOf = (k) => (chart && (chart.boxes || []).find((b) => b.id === k)) || null, nameOf = (k) => (boxOf(k) || {}).name || (chart && chart.names && chart.names[k]) || calledBy(k);
  /** who stood under a label: right under it, and with those of the labels below it. Of an evening that is over as the hub has it, else as the page has the label now */
  const hereOf = (id) => (chart.under ? (chart.under[id] || []).map((m) => ({ ...memberOf(m.key), key: m.key, name: m.name || calledBy(m.key) })) : (labelOf(id) || {}).here || []), allOf = (id) => (chart.under ? [...hereOf(id), ...chart.boxes.filter((b) => b.up === id).flatMap((b) => allOf(b.id))] : (labelOf(id) || {}).all || []), whoseOf = (k) => (boxOf(k) ? allOf(k).map((m) => m.key) : [k]);
  const talkOf = (a, b) => { const A = whoseOf(a), B = whoseOf(b), sum = { direct: 0, named: 0, handed: 0, group: 0, last: 0 }; for (const r of chart.talk || []) if ((A.includes(r.a) && B.includes(r.b)) || (A.includes(r.b) && B.includes(r.a))) { for (const k of ['direct', 'named', 'handed', 'group']) sum[k] += r[k] || 0; sum.last = Math.max(sum.last, r.last || 0); } return sum; };

  // ── the picture ──
  const AXES = [['x', 'w', 'clientWidth', 'scrollLeft', 'left', 'width'], ['y', 'h', 'clientHeight', 'scrollTop', 'top', 'height']];
  /** where what is told of stands in the picture: a card, with its partners where there is room for them (PURE spotOf), or the two of a line */
  const spot = () => {
    const at = (l) => l.map((k) => chart.at[k]).filter(Boolean), own = sel && !sel.stopped ? at(sel.key ? [sel.key] : [sel.a, sel.b]) : []; if (!own.length) return null;
    return spotOf(own, sel.key ? at(chart.lines.flatMap((l) => (l.a === sel.key ? [l.b] : l.b === sel.key ? [l.a] : []))) : [], zoom, { x: scroll.clientWidth, y: scroll.clientHeight });
  };
  const looks = (of = scroll) => firstLook(chart.box, { w: of.offsetWidth, h: of.offsetHeight });
  /** the frame in the window. Until a hand was on it, the first look; else as large and where it is. `see`: what is told of is moved to where it is seen; `anew`: it begins as if nobody had seen it. Nothing while the window shows nothing */
  function settle(see = false, anew = false) {
    if (!chart || !scroll.clientWidth || !scroll.clientHeight) return false; const b = chart.box, z = zoom, fresh = pos === null, look = looks(), free = fresh || anew || (!moved && !sel), begins = fresh || anew || (free && look.whole !== whole), sized = (o) => !!o && o.w === scroll.offsetWidth && o.h === scroll.offsetHeight;
    if (free) { zoom = look.zoom; whole = look.whole; } if (fresh) drawn = zoom; scroll.classList.toggle('whole', free && whole);   // (all of it is seen: no bar takes room from it)
    const from = begins ? null : !(free && whole) || sized(left) ? pos : sized(stood) && stood.z === zoom ? stood.pos : null;   // (in a window of another size it is in the middle again; behind a panel that was closed, where it was)
    const lead = facts().members.find((m) => m.lead), mid = whole ? null : chart.at[lead && lead.key] || null, at = see ? spot() : null, next = {};
    for (const [x, w, client, by, edge, span] of AXES) {
      const r = inView({ x: b[x], w: b[w], view: scroll[client], pos: !from || (free && whole && b[w] * zoom > scroll[client]) ? null : from[x], z, to: zoom, ...(mid ? { mid: mid[x] } : {}), see: at && at[x] });   // (where the room around it gives way, on both sides alike)
      off[x] = r.off; next[x] = r.pos; plane.style[edge] = `${r.off}px`; plane.style[span] = `${b[w]}px`; size.style[span] = `${Math.floor(r.off + b[w] * zoom)}px`; scroll[by] = r.scroll;
    }
    if (at && !whole && pos && AXES.some(([x]) => Math.abs(next[x] - pos[x]) > 1)) moved = true; pos = next; if (free) stood = { pos: next, z: zoom, w: scroll.offsetWidth, h: scroll.offsetHeight }; Object.assign(left, { x: scroll.scrollLeft, y: scroll.scrollTop, w: scroll.offsetWidth, h: scroll.offsetHeight }); word(); return true;
  }
  /** the press that brings it back, in the words of what it will show: it closes the panel, so by all the room there is then */
  const word = () => put(first, moved && mode === 'chart' && chart ? press('c-first', looks($('view')).whole ? t('Show the whole team') : facts().members.some((m) => m.lead) ? t('Back to the lead') : t('Back to the middle')) : '');
  /** what a hand moves (what the browser moves because the window took another size is none: that is settled as it is seen) */
  scroll.addEventListener('scroll', () => {
    if (!chart || !pos || away || !scroll.clientWidth || scroll.offsetWidth !== left.w || scroll.offsetHeight !== left.h) return;
    if (!moved && (Math.abs(scroll.scrollLeft - left.x) > 1 || Math.abs(scroll.scrollTop - left.y) > 1)) { moved = true; word(); } for (const [x, , , by] of AXES) pos[x] = off[x] - scroll[by] - chart.box[x] * zoom;
  });
  /** what a hand makes larger or smaller: what is under it stays there. Never smaller than all of it, or than the first look has it */
  wheelWhileIn(scroll, (e, take) => {
    if (!(e.ctrlKey || e.metaKey) || !chart || !pos || !scroll.clientWidth) return; take(); const r = scroll.getBoundingClientRect(), ui = r.width / scroll.offsetWidth || 1, at = { x: (e.clientX - r.left) / ui, y: (e.clientY - r.top) / ui };
    const least = Math.min(looks().zoom, scroll.offsetWidth / chart.box.w, scroll.offsetHeight / chart.box.h), to = Math.max(Math.min(least, zoom), Math.min(MOST, zoom * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? scroll.clientHeight : 1) * WHEEL))); if (to === zoom) return;
    for (const [x] of AXES) pos[x] = at[x] - ((at[x] - pos[x]) / zoom) * to; zoom = to; moved = true; settle(); cancelAnimationFrame(raf); go(null);
  });
  /** the conversation `k` has an id of its own from now on, `n`: the same card, the same lines, and what is told of it stays open */
  function called(k, n) {
    const c = cards.get(k); cards.delete(k); cards.set(n, c); c.dataset.key = n; if (now.has(k)) { now.set(n, now.get(k)); now.delete(k); } const of = (x) => (x === k ? n : x);
    for (const [two, g] of [...lines]) { const as = two.split(' ').map(of).join(' '); if (as !== two) { lines.delete(two); lines.set(as, g); g.dataset.key = as; } }
    if (!sel) return; if (sel.key === k && mine) { uses.show(k, false); uses.show(n, true); } sel = sel.stopped ? sel : sel.key ? { key: of(sel.key) } : { a: of(sel.a), b: of(sel.b) };
    if (side._of) { side._of = side._of.split(' ').map(of).join(' '); side.firstElementChild.dataset.key = side._of; }
  }
  /** where each card is on the screen now, in a picture whose frame is `o`; null: nobody saw one */
  const onScreen = (o) => (!o || !cards.size || pos === null ? null : new Map([...now].map(([k, p]) => [k, { x: pos.x + o.x * zoom + (p.x - o.x) * drawn, y: pos.y + o.y * zoom + (p.y - o.y) * drawn }])));
  /** a new one takes the place of `was`: each card begins where it is on the screen now */
  function take(was) {
    for (const k of [...cards.keys()]) if (!Object.hasOwn(chart.at, k)) { const n = Object.keys(chart.at).find((x) => !cards.has(x) && isNow(k, x)); if (n) called(k, n); }
    const from = onScreen(was && was.box);
    if (sel && (sel.stopped ? !chart.stopped.length : sel.key ? !chart.at[sel.key] && !chart.stopped.includes(sel.key) : !lineOf(sel.a, sel.b))) choose(null); if (over && !chart.at[over]) over = null; scroll.hidden = mode !== 'chart'; settle(); drawCards(); drawLines(); dims(); go(from); if (shaped()) when.heard();   // (its window may have changed its form while the answer came)
  }
  /** `from`: where each card is on the screen now, null: nobody saw one. One that is new comes from whoever opened it */
  function go(from) {
    cancelAnimationFrame(raf); const to = Object.entries(chart.at), b = chart.box, z = drawn, still = !from || !on || !seen() || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const opener = (key) => { const m = memberOf(key); return m && m.by ? Object.keys(chart.at).find((k) => sameConversation(k, m.by)) : null; };
    // on the screen a place `p` is at pos + frame * zoom + (p - frame) * drawn: turned round, that is where a card has to begin to be where it was
    const start = still ? null : new Map(to.map(([k, p]) => { const s = from.get(k) || from.get(opener(k)); return [k, s ? { x: b.x + (s.x - pos.x - b.x * zoom) / z, y: b.y + (s.y - pos.y - b.y * zoom) / z } : p]; }));
    const at = (q) => { drawn = z + (zoom - z) * q; now.clear(); for (const [k, p] of to) { const f = start ? start.get(k) : p; now.set(k, { x: f.x + (p.x - f.x) * q, y: f.y + (p.y - f.y) * q }); } rests = q === 1; place(); };
    if (!start || (z === zoom && Math.max(0, ...to.map(([k, p]) => Math.hypot(p.x - start.get(k).x, p.y - start.get(k).y))) < 1)) return at(1);
    const t0 = performance.now(), step = (ms) => { const q = Math.max(0, Math.min(1, (ms - t0) / MOVE_MS)); at(1 - (1 - q) ** 3); if (q < 1) raf = requestAnimationFrame(step); }; at(0); raf = requestAnimationFrame(step); return undefined;
  }
  function place() {
    const o = chart.box; plane.style.transform = drawn === 1 ? '' : `scale(${drawn})`; for (const [k, c] of cards) { const p = now.get(k); c.style.left = `${p.x - o.x}px`; c.style.top = `${p.y - o.y}px`; }
    const path = (way) => drawnAs(way.map((p) => ({ x: p.x - o.x, y: p.y - o.y })));
    /** from card to card, cut where it leaves the one and comes to the other */
    const cut = (way, a, b) => way.map((p, i) => (i === 0 ? leaves(p, way[1], a) : i === way.length - 1 ? leaves(p, way[i - 1], b) : p));
    for (const l of chart.lines) { const a = { ...chart.at[l.a], ...now.get(l.a) }, b = { ...chart.at[l.b], ...now.get(l.b) }, all = [a, ...(rests ? l.way : []), b], [talk, arrow, hit] = lines.get(`${l.a} ${l.b}`).children, d = path(cut(all, a, b)); talk.setAttribute('d', d); hit.setAttribute('d', d); arrow.setAttribute('d', l.talk ? path(cut(beside(all, ASIDE), a, b)) : d); }
  }
  /** …after the window or what stands beside it took another size, or the picture is on the screen again */
  const refit = (see = false) => { if (on && mode === 'chart' && shaped()) when.heard(); if (!on || mode !== 'chart' || !chart || !settle(see)) return; if (rests || !now.size) { cancelAnimationFrame(raf); go(null); } };
  /** A NAME, AND THE WORDS UNDER IT, STAND WHOLE ALSO IN A FACE THAT IS WIDER than the one the hub reckons by: the letters of that card are a little smaller, SMALLEST at the least. `list`: cards that were written anew; all are measured before any is written */
  function fit(list) {
    for (const c of list) c.style.removeProperty('--fit'); const at = list.map((c) => Math.min(1, ...[...c.querySelectorAll('.team-c-name > span, .team-c-all, .tw-tag > span')].filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth).map((e) => e.clientWidth / (e.scrollWidth + 1))));
    list.forEach((c, i) => { c._fits = c.clientWidth ? c._fit : null; if (at[i] < 1) c.style.setProperty('--fit', String(Math.max(SMALLEST, Math.floor(at[i] * 100) / 100))); });
  }
  /** is it known what each used, and that in words */
  const shares = () => !!chart && !chart.day && !!chart.share, partOf = (v) => t('{n}% of the team', { n: partWords(v || 0) });
  /** what stands in the box of a label: its tag, who is under it in words, and who is in charge. Of one that is a frame round others: those right under it */
  const goneIn = (l) => { const n = l.filter((m) => !memberOf(m.key)).length; return n ? t(', {n} left since', { n: num(n) }) : ''; };   // (who was there then and is no more: what has changed since is what two of three looked for)
  const underOf = (b) => { if (chart.day) { const l = chart.at[b.id].head ? hereOf(b.id) : allOf(b.id); return membersWords(chart.at[b.id].head ? l.length : b.now) + goneIn(l); } if (below === 'used' && shares()) return partOf(b.share); const l = labelOf(b.id); return !l ? membersWords(b.now) : chart.at[b.id].head ? underWords({ here: l.here }) : underWords({ here: l.all }); };   // (what stands below it is drawn in it)
  const boxHtml = (b) => `${tagHtml(b, { act: '' })}<span class="team-c-under1">${escHtml(underOf(b))}</span>${b.lead ? `<span class="team-c-led">${convHtml({ key: b.lead, name: b.leadName || calledBy(b.lead) }, { act: '', lead: 'label' })}</span>` : ''}`;
  function drawCards() {
    { const q = chart.quiet, o = chart.box; quiet.hidden = !q; if (q) { const says1 = t('Hardly any messages'); if (quiet.textContent !== says1) quiet.textContent = says1; Object.assign(quiet.style, { left: `${q.x - o.x}px`, top: `${q.y - o.y}px`, width: `${q.w}px`, height: `${q.head}px` }); } }
    for (const [k, c] of cards) if (!Object.hasOwn(chart.at, k)) { c.remove(); cards.delete(k); }
    for (const k of Object.keys(chart.at)) {
      let c = cards.get(k); if (!c) { c = document.createElement('button'); c.type = 'button'; c.className = 'team-c-card'; c.dataset.act = 'c-card'; c.dataset.key = k; plane.insertBefore(c, svg); cards.set(k, c); }   // (before the lines: a key goes from card to card first)
      const b = boxOf(k), p1 = chart.at[k]; c.classList.toggle('label', !!b); c.classList.toggle('frame', !!b && !!p1.head); c.classList.toggle('many', !!b && (p1.head ? ((labelOf(k) || {}).here || []).length : b.now) > 1);
      if (b) { const html = boxHtml(b), says1 = [`${tc('team', 'Label')} ${b.name}`, underOf(b), b.lead ? t('in charge: {name}', { name: b.leadName || calledBy(b.lead) }) : ''].filter(Boolean); c.style.width = `${p1.w}px`; c.style.height = `${p1.h}px`; if (c._html !== html) { c._html = html; c.innerHTML = html; } c.classList.remove('lead', 'stopped'); c.title = says1.join('\n'); c.setAttribute('aria-label', says1.join(', ')); c.setAttribute('aria-pressed', String(!!sel && sel.key === k)); c._fit = `${p1.w} ${html}`; continue; }
      const m = memberOf(k) || { key: k }, s = chart.day ? { does: '', words: '' } : stateOf(m), name = nameOf(k), sub1 = below === 'used' && shares() ? partOf(chart.share[k]) : chart.day && !memberOf(k) ? tc('team', 'no more in the team') : s.words, asks = s.does === 'you' && below !== 'used', all = chart.whole.includes(k), leads = chart.day ? chart.lead === k : !!m.lead, line = leads || chart.day ? '' : m.for || '', { lines: two, under } = nameOn(name), p = chart.at[k], words = [...(leads ? [[t('Lead'), true]] : []), ...(m.lead && m.runs === false && !chart.day ? [[t('stopped')]] : all ? [[t('Manages all')]] : [])];
      const html = `<span class="team-c-name"><span>${escHtml(two[0])}</span>${two[1] ? `<span class="team-c-cut">${escHtml(name.trim().slice(two[0].length, -two[1].length))}</span><span${under ? ' class="team-c-under"' : ''}>${escHtml(two[1])}</span>` : ''}</span>${words.length ? `<span class="team-c-all">${words.map(([w, lead]) => `<span class="session-card-badge${lead ? ' badge-team-lead' : ''}">${escHtml(w)}</span>`).join('')}</span>` : ''}${sub1 ? `<span class="team-c-sub1${asks ? ' asks' : ''}">${escHtml(sub1)}</span>` : ''}`;
      c.style.width = `${p.w}px`; c.style.height = `${p.h}px`;
      if (c._html !== html) { c._html = html; c.innerHTML = html; } c.classList.toggle('lead', leads); c.classList.toggle('stopped', m.runs === false && !chart.day); c.title = [name, s.words, leads ? t('Lead') : all ? t('It has a right over the whole team') : '', line].filter(Boolean).join('\n'); c.setAttribute('aria-label', [name, leads ? t('Lead') : all ? t('Manages all') : '', s.words, line].filter(Boolean).join(', '));
      c.setAttribute('aria-pressed', String(!!sel && sel.key === k)); c._fit = `${p.w} ${html}`;
    }
    const anew = [...cards.values()].filter((c) => c._fits !== c._fit); if (anew.length) fit(anew);   // (one that was written while nothing was on the screen has no width yet: it is measured once it has)
  }
  /** WHAT STANDS OUT: a card that is told of, or that the pointer is on, with its lines and whom they lead to; a line with its two. All else steps back */
  function dims() {
    const one = sel && !sel.stopped ? sel : over ? { key: over } : null, of = (l) => !near || (one.key ? l.a === one.key || l.b === one.key : l.a === one.a && l.b === one.b), near = one && (!one.key || (chart.at[one.key] && !((chart.quiet || {}).keys || []).includes(one.key))) ? new Set(one.key ? [one.key] : [one.a, one.b]) : null;   // (one that is stopped may be told of: it is not on the picture, and nothing steps back; nor for one that has no line, for then all of it would)
    if (near) for (const l of chart.lines) if (of(l)) near.add(l.a).add(l.b);
    for (const [k, c] of cards) { c.classList.toggle('on', !!sel && sel.key === k); c.classList.toggle('dim', !!near && !near.has(k)); } for (const l of chart.lines) lines.get(`${l.a} ${l.b}`).classList.toggle('dim', !of(l));
  }
  /** a line in words */
  const lineWords = (l) => `${nameOf(l.a)}, ${nameOf(l.b)}: ${and([...(l.talk ? [t('{n} messages in 7 days', { n: num(l.talk) })] : []), ...[l.ab && [l.a, l.b], l.ba && [l.b, l.a]].filter(Boolean).map(([x, y]) => t('“{one}” may manage “{other}”', { one: nameOf(x), other: nameOf(y) }))])}`;
  function drawLines() {
    const want = new Map([...chart.lines].sort((a, b) => a.talk - b.talk).map((l) => [`${l.a} ${l.b}`, l])), most = loudest(chart.lines); for (const [k, g] of lines) if (!want.has(k)) { g.remove(); lines.delete(k); }
    for (const [k, l] of want) {
      let g = lines.get(k); if (!g) { g = document.createElementNS(SVG, 'g'); for (const cls of ['team-c-v', 'team-c-over', 'team-c-hit']) { const p = document.createElementNS(SVG, 'path'); p.setAttribute('class', cls); g.appendChild(p); } g.setAttribute('class', 'team-c-line'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.dataset.act = 'c-line'; g.dataset.key = k; svg.appendChild(g); lines.set(k, g); }
      const [v, arrow] = g.children, own = !!sel && sel.a === l.a && sel.b === l.b, s = l.talk ? loud(l.talk, most) ** 2 : 0; v.style.display = l.talk ? '' : 'none'; v.setAttribute('stroke-width', String(thick(s))); v.setAttribute('stroke-opacity', String(strong(s)));
      arrow.style.display = l.ab || l.ba ? '' : 'none'; for (const [at, has] of [['marker-end', l.ab], ['marker-start', l.ba]]) if (has) arrow.setAttribute(at, `url(#${head})`); else arrow.removeAttribute(at);
      g.classList.toggle('own', own); g.setAttribute('aria-label', lineWords(l)); g.setAttribute('aria-pressed', String(own));
    }
  }

  // ── the table ──
  function tableHtml() {
    const rows = chart.talk || [], most = rows.reduce((n, r) => Math.max(n, r.weight), 0) || 1, n = (v) => `<td class="num">${escHtml(num(v))}</td>`;
    const cols = [[t('Who with whom')], [t('Directly or by name'), 'num'], [t('In a group'), 'num'], [t('Tasks handed over'), 'num'], [t('How close')], [t('Last time')]];
    return `${chart.talk && !rows.length ? `<p class="empty-hint">${escHtml(t('Nobody wrote to anybody in the last 7 days.'))}</p>` : rows.length ? `<table><thead><tr>${cols.map(([w, cls]) => `<th scope="col"${cls ? ` class="${cls}"` : ''}>${escHtml(w)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => { const share = Math.max(5, Math.round((r.weight / most) * 100)); return `<tr><td>${escHtml(`${nameOf(r.a)} · ${nameOf(r.b)}`)}</td>${n(r.direct + r.named)}${n(r.group)}${n(r.handed)}<td class="team-c-share"><span role="img" aria-label="${share}%" style="width:${share}%"></span></td><td class="team-c-ago">${escHtml(ago(r.last))}</td></tr>`; }).join('')}</tbody></table>` : ''}`
      + `<p class="team-w-hint">${escHtml(t('The lead sees this table too: only how many, no words of them. A direct message, one by name and a task handed over count 3 each; one to a group that names nobody counts 1, shared out among the others in it.'))}</p>`;
  }

  // ── what is told of one, beside the picture ──
  const shut = () => `<button type="button" class="team-c-x" data-act="c-shut" aria-label="${escHtml(t('Close'))}">${UI_ICONS.close}</button>`, part = (words, inner) => `<h4>${escHtml(words)}</h4>${inner}`, rowsHtml = (rows) => `<ul>${rows.map(([a, b]) => `<li><span>${escHtml(a)}</span>${b ? `<span class="team-c-dim">${escHtml(b)}</span>` : ''}</li>`).join('')}</ul>`, plain = (words) => `<p>${escHtml(words)}</p>`;
  /** WHAT IS LISTED AND DOES NOT HOLD NOW, under the list: only a chat leads. In a terminal whoever leads opens, directs and ends nobody, and nobody at all opens members or changes what they run in (src/server/team-acts.js `allowed`). `m`: whose list it is; `acts`: what stands in it */
  const typed = (m, acts = []) => { const lead = facts().members.find((x) => x.lead); if (!m || !lead || !lead.runs || !lead.terminal) return ''; return m.lead ? plain(t('While its conversation is in a terminal it opens, directs and ends nobody. That holds again once it is a chat.')) : acts.some((a) => a === 'open' || a === 'set') ? plain(t('While the lead is in a terminal, nobody opens members or changes their model, effort or mode. That holds again once the lead is a chat.')) : ''; }, actsIn = (m) => ['open', 'set'].filter((a) => managesSome(m, [a]));
  function ofMember(m) {
    const s = stateOf(m), has = rightsList(m, nameOf), by = chart.managed[m.key] || [], where = whereOf(m.key);
    return { head: `<h3><span class="team-dot" data-does="${s.does || 'off'}" aria-hidden="true"></span><span class="team-c-name">${escHtml(nameOf(m.key))}</span>${m.lead ? `<span class="badge-team-lead session-card-badge">${escHtml(t('Lead'))}</span>` : ''}${shut()}</h3>${m.for ? plain(m.for) : ''}<p class="team-c-dim">${escHtml([s.words, ...where].filter(Boolean).join(' · '))}</p>`,
      says: saysOf(m), acts: actsOf(m), uses: part(t('What it may use'), uses.html(m)),
      tells: `${part(t('What it may do'), m.lead ? `${plain(t('Everything there is to do in the team. That goes with the lead’s place.'))}${typed(m)}` : has.length ? `${rowsHtml(has.map((r) => [r.name, [r.over, r.by ? t('from “{name}”', { name: r.by }) : '', r.pass ? t('may pass it on') : ''].filter(Boolean).join(' · ')]))}${facts().lead ? typed(m, actsIn(m)) : plain(t('While nobody leads it may do none of this. It holds again once somebody leads.'))}` : plain(t('Manages nobody')))}${m.lead ? '' : part(t('Who may manage it'), plain(by.length ? and(by.map(nameOf)) : t('Nobody but you')))}` };
  }
  function ofLine(l) {
    const r = talkOf(l.a, l.b), can = (x, y, acts) => (acts.length ? part(t('What “{one}” may do to “{other}”', { one: nameOf(x), other: nameOf(y) }), `${rowsHtml(acts.map((a) => [rightName(a)]))}${typed(memberOf(x), acts)}`) : '');
    return { head: `<h3><span class="team-c-name">${escHtml(`${nameOf(l.a)} · ${nameOf(l.b)}`)}</span>${shut()}</h3>`, says: '', acts: '', uses: '',
      tells: `${part(chart.day ? t('Messages to each other from {from} to {day}', { from: dayShort(firstOf(chart.day)), day: dayShort(chart.day) }) : t('Messages of the last 7 days'), chart.talk ? rowsHtml([[t('Directly or by name'), num(r.direct + r.named)], [t('In a group'), num(r.group)], [t('Tasks handed over'), num(r.handed)], [t('Last time'), r.last ? ago(r.last) : t('none')]]) : plain(t('How much they write to each other cannot be read now.')))}${can(l.a, l.b, l.can.ab)}${can(l.b, l.a, l.can.ba)}${l.can.ab.length || l.can.ba.length ? '' : part(t('Who manages whom'), plain(t('They only write to each other')))}` };
  }
  /** a label: who is in charge, who is under it, each a press that tells of that one, and the way to its panel, where it is changed */
  function ofLabel(b) {
    const l = labelOf(b.id), one = (m) => `<li><button type="button" data-act="c-card" data-key="${escHtml(m.key)}">${convHtml(m, { act: '', lead: l.lead && sameConversation(l.lead, m.key) ? 'label' : false })}</button></li>`;
    return { head: `<h3>${tagHtml(b, { act: '' })}${shut()}</h3>${l && l.for ? plain(l.for) : ''}<p class="team-c-dim">${escHtml(underOf(b))}</p>`, says: '', uses: '', acts: press('c-label', t('Open the label')), tells: l && l.here.length ? part(tc('team', 'Who is under it'), `<ul class="team-c-stops">${l.here.map(one).join('')}</ul>`) : '' };
  }
  /** OF AN EVENING THAT IS OVER: with whom it had to do in the seven days up to it, and who was under a label. No press that does anything, for it was then */
  function ofThen(k) {
    const b = boxOf(k), A = whoseOf(k), sum = new Map(); for (const r of chart.talk || []) for (const [x, y] of [[r.a, r.b], [r.b, r.a]]) if (A.includes(x) && !A.includes(y)) sum.set(y, (sum.get(y) || 0) + (r.direct || 0) + (r.named || 0) + (r.handed || 0) + (r.group || 0));
    const rows = [...sum].filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]).slice(0, 8);
    return { head: `<h3>${b ? tagHtml(b, { act: '' }) : `<span class="team-c-name">${escHtml(nameOf(k))}</span>`}${shut()}</h3><p class="team-c-dim">${escHtml(b ? underOf(b) : t('On the evening of {day}', { day: dayShort(chart.day) }))}</p>`, says: '', acts: '', uses: '',
      tells: `${b && hereOf(k).length ? part(tc('team', 'Members that day'), rowsHtml(hereOf(k).map((m) => [m.name, memberOf(m.key) ? '' : tc('team', 'no more in the team')]))) : ''}${part(t('Messages to each other from {from} to {day}', { from: dayShort(firstOf(chart.day)), day: dayShort(chart.day) }), rows.length ? rowsHtml(rows.map(([y, n]) => [nameOf(y), n === 1 ? t('1 message') : t('{n} messages', { n: num(n) })])) : plain(t('none')))}` };
  }
  /** who is stopped: each opens what there is to say of it, and to do with it */
  const ofStopped = () => ({ head: `<h3><span class="team-c-name">${escHtml(t('Stopped members'))}</span>${shut()}</h3>`, says: '', acts: '', uses: '', tells: `<ul class="team-c-stops">${chart.stopped.map((k) => { const m = memberOf(k) || { key: k }; return `<li><button type="button" data-act="c-card" data-key="${escHtml(k)}"><span class="team-c-name">${escHtml(nameOf(k))}</span>${m.for ? `<span class="team-c-dim">${escHtml(m.for)}</span>` : ''}</button></li>`; }).join('')}</ul>` });
  function tell(m, l, b = null) {
    const key = m ? m.key : b ? b.id : l ? `${l.a} ${l.b}` : 'stopped', all = chart.day && !l ? ofThen(key) : m ? ofMember(m) : b ? ofLabel(b) : l ? ofLine(l) : ofStopped(); if (side._of !== key) { side._of = key; side.setAttribute('aria-label', m ? nameOf(m.key) : b ? b.name : l ? lineWords(l) : t('Stopped members')); side.innerHTML = `<div data-key="${escHtml(key)}">${PARTS.map((p) => `<div class="team-c-part" data-p="${p}"></div>`).join('')}</div>`; side.scrollTop = 0; }
    const held = side.contains(document.activeElement); for (const p of PARTS) put(side.querySelector(`[data-p="${p}"]`), p === 'acts' && all.acts ? `<div class="team-w-acts">${all.acts}</div>` : all[p]);
    if (held && !side.contains(document.activeElement)) side.focus({ preventScroll: true });   // (the button that was held is another one now)
  }
  /** what one may use is read while its panel tells of it; where the members' tab has it open already, it stays open there */
  function choose(next) { if (sel && sel.key && mine) uses.show(sel.key, false); sel = next; mine = !!sel && !!sel.key && !(chart && chart.day) && !boxOf(sel.key) && !uses.has(sel.key); if (mine) uses.show(sel.key, true); side._of = null; }

  // ── what is drawn ──
  function follow() {
    if (closed || !facts()) return; when.wakes(); const pic = mode === 'chart'; for (const b of el.querySelectorAll('.ns-seg button')) { const here = [`c-${mode}`, `c-${below}`].includes(b.dataset.act); b.classList.toggle('on', here); b.setAttribute('aria-pressed', String(here)); }
    put(says, chart && no ? `${escHtml(t('It could not be read again just now: this is how it stood before.'))} ${press('c-again', t('Try again'))}` : chart && !chart.talk ? escHtml(t('How much they write to each other cannot be read now.')) : ''); put(top, note());
    $('sub').hidden = !pic || !shares(); put($('which'), escHtml(chart && chart.day ? t('Messages to each other in the selected 7 days') : t('Messages to each other in 7 days'))); put($('of'), chart && chart.day ? `<b>${escHtml(t('The team on the evening of {day}', { day: dayShort(chart.day) }))}</b><span>${escHtml(t('messages to each other from {from} to {day}', { from: dayShort(firstOf(chart.day)), day: dayShort(chart.day) }))}</span>` : escHtml(pic && below === 'used' && shares() ? t('Each member’s share of the team’s subscription use in the last 7 days') : t('Messages of the last 7 days')));
    const alone = chart && !chart.day && few(Object.keys(chart.at).length, !!facts().lead, chart.stopped.length), was = side.hidden; scroll.hidden = !chart || !pic; table.hidden = !chart || pic; $('legend').hidden = !chart || !pic; $('says-over').hidden = !chart || !chart.lines.some((l) => l.ab || l.ba); $('says-many').hidden = !plane.querySelector('.team-c-card.many'); $('of').hidden = pic && !(chart && chart.day) && !(below === 'used' && shares()); put(stops, chart && pic && chart.stopped.length ? press('c-stopped', t('Stopped: {n}', { n: num(chart.stopped.length) })) : ''); empty.hidden = !!chart && (!(pic && alone) || !!sel);   // (what is told of the one that stands there takes its place)
    put(empty, !chart ? (no ? `${escHtml(no)} ${press('c-again', t('Try again'))}` : escHtml(t('Loading…'))) : escHtml(alone === 'lead' ? t('Only the lead is here now. Tell it what you want done: it brings in others, and they come up here by themselves.') : alone === 'stopped' ? t('None of its members runs now.') : t('No members yet')));
    if (!chart) { side.hidden = true; return; } if (!pic) { side.hidden = true; word(); return void put(table, tableHtml()); } drawCards(); drawLines(); dims();
    const m = sel && sel.key ? (chart.day ? (Object.hasOwn(chart.at, sel.key) && !boxOf(sel.key) ? { key: sel.key } : null) : memberOf(sel.key)) : null, b1 = sel && sel.key && !m ? boxOf(sel.key) : null, l = sel && sel.a ? lineOf(sel.a, sel.b) : null, waits = !!sel && !!sel.key && !m && !b1 && side._of === sel.key && (Object.hasOwn(chart.at, sel.key) || chart.stopped.includes(sel.key)); if (sel && !m && !b1 && !l && !waits && !(sel.stopped && chart.stopped.length)) { choose(null); return follow(); }   // (`waits`: the team's list and the chart come one after the other, and only one of them has its new name yet, or knows that it left: what is told of it stands until both have)
    if (on && m && !chart.day && !uses.has(m.key)) { mine = true; uses.show(m.key, true); } side.hidden = !sel; if (waits) return; if (sel) tell(m, l, b1); else { side._of = null; side.innerHTML = ''; } if (was !== side.hidden) refit(!!sel); word();
  }
  function act(name, x) {
    if (name === 'c-label') return sel && boxOf(sel.key) ? openLabel(sel.key) : undefined; if (name === 'c-again') return when.read(); if (name === 'c-chart' || name === 'c-table') { if (mode === name.slice(2)) return undefined; mode = name.slice(2); follow(); refit(!!sel); return undefined; }
    if (name === 'c-does' || name === 'c-used') { below = name.slice(2); return void follow(); }
    if (name === 'c-first') { choose(null); follow(); const from = onScreen(chart.box); moved = false; if (settle(false, true)) go(from); follow(); cards.get((facts().members.find((m) => m.lead) || {}).key)?.focus({ preventScroll: true }); return undefined; }   // (the button goes: the hand is on whoever leads then)
    if (name === 'c-shut') { const back = sel && (sel.key && cards.has(sel.key) ? cards.get(sel.key) : sel.a ? lines.get(`${sel.a} ${sel.b}`) : stops.firstElementChild); choose(null); follow(); back?.focus({ preventScroll: true }); return undefined; }
    if (name === 'c-stopped') { const same = !!sel && !!sel.stopped; choose(same ? null : { stopped: true }); follow(); if (sel) { refit(false); side.focus({ preventScroll: true }); } return undefined; }
    const key = x.dataset.key, l = name === 'c-line' ? chart.lines.find((r) => `${r.a} ${r.b}` === key) : null, same = !!sel && (l ? sel.a === l.a && sel.b === l.b : sel.key === key); choose(same ? null : l ? { a: l.a, b: l.b } : { key }); follow(); if (sel) { refit(true); side.focus({ preventScroll: true }); } return undefined;
  }
  // (a finger has no pointer that rests on a card: there the press does it)
  plane.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const c = e.target.closest('.team-c-card'), k = c ? c.dataset.key : null; if (k !== over && chart) { over = k; dims(); } });
  plane.addEventListener('pointerleave', () => { if (over && chart) { over = null; dims(); } });
  el.addEventListener('keydown', (e) => { const x = e.target.closest('.team-c-line'); if (x && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act('c-line', x); } else if (e.key === 'Escape' && sel && mode === 'chart') { e.stopPropagation(); act('c-shut'); } });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (!scroll.clientWidth) { away = true; return; } refit(); away = false; when.wakes(); }) : null, back = () => when.wakes(); ro?.observe(scroll); document.addEventListener('visibilitychange', back);
  return { el, follow, heard: when.heard, act, anew() { for (const p of side.querySelectorAll('.team-c-part')) p._html = null; },
    shown(yes) { if (on === yes) return; on = yes; if (on) refit(); else if (mine) { uses.show(sel.key, false); mine = false; } when.shown(yes); },   // (left: what the panel opened of what that one may use is no press on the members' tab)
    drop() { closed = true; row.drop(); when.shown(false); cancelAnimationFrame(raf); ro?.disconnect(); document.removeEventListener('visibilitychange', back); } };
}
