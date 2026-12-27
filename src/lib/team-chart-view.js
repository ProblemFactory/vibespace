// THE CHART OF A TEAM, ON ITS OWN PAGE (row B-5418; 主开发 r18278 / r18279 after the owner's picture, lane bl-design): the first tab of ./team-window.js. Who deals with whom, how much, and who manages whom; the same as a table;
// and beside either, behind a press on a card or a line, what there is to say of it and to do with it.
// THE HUB LAYS IT OUT (GET /api/teams/:id/chart, src/server/team-chart.js), so every page shows one picture. Here it is drawn as it was given: the cards keep their size, and what is wider than the window is moved to, by hand.
//   ASKED FOR ONLY WHILE SOMEBODY LOOKS: at the tab's opening, and when a group of the page's list or the team itself moved meanwhile.
//   A NEW PICTURE IS GONE TO, NOT JUMPED TO, and what stood in the middle of the window stays there. On the way the lines are straight; at rest each goes round the cards that are in its way.
import { escHtml, fetchJson } from './utils.js';
import { t, tc, resolveLang } from './i18n.js';
import { ago, num } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { teamNo } from './team-words.js';
import { rightName, rightsList } from './team-managing.js';
import { W, H } from '../team-chart.js';
import { sameConversation } from '../task-membership.js';

const HEARD_MS = 700, MOVE_MS = 420, LEAST = 0.8;   // a burst of messages is one look; how long a new picture is gone to; no card is drawn smaller than this
const SVG = 'http://www.w3.org/2000/svg';
let made = 0;

/**
 * `teamId`; `facts()`: the team as GET /api/teams/:id gave it; `nameOf(key)`; `stateOf(member)` → { does, words }; `whereOf(key)`: its agent and its folder, in words; `actsOf(member)`: the presses of that one, drawn; `uses`: the
 * page's ./team-uses.js; `press`, `put`: a button as that page draws it, and how it writes what moved
 * → { el, shown(on), follow(), heard(), act(name, el), drop() }
 */
export function chartOf({ teamId, facts, nameOf, stateOf, whereOf, actsOf, uses, press, put }) {
  const url = `/api/teams/${encodeURIComponent(teamId)}/chart`, head = `team-c-head-${++made}`, and = (l) => l.join(resolveLang() === 'en' ? ', ' : '、');
  const el = document.createElement('div'); el.className = 'team-c';
  el.innerHTML = `<div class="team-c-bar"><div class="ns-seg" role="group">${['chart', 'table'].map((m) => `<button type="button" data-act="c-${m}">${escHtml(m === 'chart' ? tc('team', 'Picture') : tc('team', 'Table'))}</button>`).join('')}</div><span>${escHtml(t('Last 7 days'))}</span><span class="team-c-no" role="status"></span></div>
    <div class="team-c-view"><div class="team-c-scroll"><div class="team-c-size"><div class="team-c-plane"><svg><defs><marker id="${head}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="15" markerHeight="15" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path class="team-c-tip" d="M0 0L10 5L0 10z"/></marker></defs></svg></div></div></div><p class="team-c-empty" hidden></p><div class="team-c-table" hidden></div><aside class="team-c-side" hidden></aside></div>
    <div class="team-c-legend"><span><svg width="38" height="12" aria-hidden="true"><path class="team-c-v managed" d="M0 6H27" stroke-width="2"/><path class="team-c-tip" d="M26 1l11 5-11 5z"/></svg>${escHtml(t('may manage the other'))}</span><span><svg width="30" height="8" aria-hidden="true"><path class="team-c-v" d="M0 4H30" stroke-width="3"/></svg>${escHtml(t('only write to each other'))}</span><span>${escHtml(t('The closer and the thicker, the more they write'))}</span><span class="team-c-dim">${escHtml(t('The lead may manage everybody: only whom it deals with itself is drawn. Press a card or a line for more.'))}</span></div>`;
  const $ = (cls) => el.querySelector(`.team-c-${cls}`), scroll = $('scroll'), size = $('size'), plane = $('plane'), svg = plane.querySelector('svg'), side = $('side'), table = $('table'), empty = $('empty'), says = $('no');
  plane.style.setProperty('--card-w', `${W}px`); plane.style.setProperty('--card-h', `${H}px`);
  let chart = null, no = null, turn = 0, timer = null, on = false, closed = false, mode = 'chart', sel = null, zoom = 1, raf = 0, rests = false, seen = false;   // `on`: the tab is shown; `seen`: the picture is on the screen, with the place it was moved to (what is taken off it forgets that); `sel`: { key } | { a, b }, what the panel tells of; `rests`: every card is at its place
  const cards = new Map(), lines = new Map(), now = new Map();   // key → its card · «a b» → its line · key → where its card is drawn now

  // ── what is known ──
  async function read() {
    clearTimeout(timer); timer = null; const mine = ++turn, r = await fetchJson(url); if (closed || mine !== turn) return;
    if (r && r.ok) { const was = chart; chart = r; no = null; take(was); } else no = teamNo(r); follow();
  }
  const heard = () => { if (on && !timer) timer = setTimeout(read, HEARD_MS); };
  const memberOf = (key) => facts().members.find((m) => sameConversation(m.key, key)) || null;
  const lineOf = (a, b) => chart.lines.find((l) => l.a === a && l.b === b) || null;
  const talkOf = (a, b) => (chart.talk || []).find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)) || { direct: 0, named: 0, handed: 0, group: 0, last: 0 };

  // ── the picture ──
  /** as large as it is, a little smaller where the window shows all of it then */
  function fit() {
    if (!chart || !scroll.clientWidth) return; const b = chart.box; zoom = Math.max(LEAST, Math.min(1, scroll.clientWidth / (b.w || 1), scroll.clientHeight / (b.h || 1)));
    Object.assign(plane.style, { width: `${b.w}px`, height: `${b.h}px`, transform: zoom === 1 ? '' : `scale(${zoom})` }); Object.assign(size.style, { width: `${Math.floor(b.w * zoom)}px`, height: `${Math.floor(b.h * zoom)}px` });
  }
  /** a new one takes the place of `was`: what stood in the middle stays there; the first one that is seen begins at whoever leads */
  function middle(was) {
    if (!scroll.clientWidth) return; const b = chart.box, w = scroll.clientWidth / 2, h = scroll.clientHeight / 2, lead = facts().members.find((m) => m.lead), mid = !was || !seen ? chart.at[lead && lead.key] || { x: b.x + b.w / 2, y: b.y + b.h / 2 } : { x: was.box.x + (scroll.scrollLeft + w) / zoom, y: was.box.y + (scroll.scrollTop + h) / zoom };
    fit(); scroll.scrollLeft = (mid.x - b.x) * zoom - w; scroll.scrollTop = (mid.y - b.y) * zoom - h; seen = true;
  }
  function take(was) {
    const first = !was || !cards.size; scroll.hidden = mode !== 'chart'; middle(was); if (sel && (sel.key ? !chart.at[sel.key] : !lineOf(sel.a, sel.b))) choose(null);
    drawCards(); drawLines(); go(first);
  }
  /** one that is new comes from whoever opened it */
  const from = (key) => { const m = memberOf(key), by = m && m.by && Object.keys(chart.at).find((k) => sameConversation(k, m.by)); return now.get(key) || now.get(by) || chart.at[key]; };
  function go(atOnce) {
    cancelAnimationFrame(raf); const to = Object.entries(chart.at), start = new Map(to.map(([k]) => [k, from(k)])), far = Math.max(0, ...to.map(([k, p]) => Math.hypot(p.x - start.get(k).x, p.y - start.get(k).y))), at = (q) => { now.clear(); for (const [k, p] of to) { const f = start.get(k); now.set(k, { x: f.x + (p.x - f.x) * q, y: f.y + (p.y - f.y) * q }); } rests = q === 1; place(); };
    if (atOnce || far < 1 || !on || matchMedia('(prefers-reduced-motion: reduce)').matches) return at(1);
    const t0 = performance.now(), step = (ms) => { const q = Math.max(0, Math.min(1, (ms - t0) / MOVE_MS)); at(1 - (1 - q) ** 3); if (q < 1) raf = requestAnimationFrame(step); }; at(0); raf = requestAnimationFrame(step); return undefined;
  }
  /** where the way from `p` to `q` leaves the card that stands at `p` */
  const edge = (p, q) => { const dx = q.x - p.x, dy = q.y - p.y, z = Math.min((W / 2 + 4) / Math.abs(dx || 0.01), (H / 2 + 4) / Math.abs(dy || 0.01)); return { x: p.x + dx * z, y: p.y + dy * z }; };
  function place() {
    const o = chart.box; for (const [k, c] of cards) { const p = now.get(k); c.style.left = `${p.x - o.x}px`; c.style.top = `${p.y - o.y}px`; }
    for (const l of chart.lines) { const a = now.get(l.a), b = now.get(l.b), way = rests ? l.way : [], all = [edge(a, way[0] || b), ...way, edge(b, way[way.length - 1] || a)], d = `M${all.map((p) => `${Math.round((p.x - o.x) * 10) / 10} ${Math.round((p.y - o.y) * 10) / 10}`).join('L')}`; for (const p of lines.get(`${l.a} ${l.b}`).children) p.setAttribute('d', d); }
  }
  function drawCards() {
    for (const [k, c] of cards) if (!Object.hasOwn(chart.at, k)) { c.remove(); cards.delete(k); }
    for (const k of Object.keys(chart.at)) {
      let c = cards.get(k); if (!c) { c = document.createElement('button'); c.type = 'button'; c.className = 'team-c-card'; c.dataset.act = 'c-card'; c.dataset.key = k; plane.appendChild(c); cards.set(k, c); }
      const m = memberOf(k) || { key: k }, s = stateOf(m), name = nameOf(k), all = chart.whole.includes(k), line = m.lead ? '' : m.for || '';
      const html = `<span class="team-c-l1"><span class="team-dot" data-does="${s.does || 'off'}" aria-hidden="true"></span><span class="team-c-name">${escHtml(name)}</span>${m.lead ? `<span class="badge-team-lead session-card-badge">${escHtml(t('Lead'))}</span>` : all ? `<span class="team-c-all session-card-badge">${escHtml(t('Manages all'))}</span>` : ''}</span><span class="team-c-l2">${escHtml(line)}</span>`;
      if (c._html !== html) { c._html = html; c.innerHTML = html; } c.classList.toggle('lead', !!m.lead); c.title = [name, s.words, all ? t('It has a right over the whole team') : '', line].filter(Boolean).join('\n'); c.setAttribute('aria-label', [name, s.words, line].filter(Boolean).join(', '));
      c.classList.toggle('on', !!sel && sel.key === k); c.classList.toggle('dim', !!sel && !sel.key && sel.a !== k && sel.b !== k); c.setAttribute('aria-pressed', String(!!sel && sel.key === k));
    }
  }
  function drawLines() {
    const want = new Map(chart.lines.map((l) => [`${l.a} ${l.b}`, l])); for (const [k, g] of lines) if (!want.has(k)) { g.remove(); lines.delete(k); }
    for (const [k, l] of want) {
      let g = lines.get(k); if (!g) { g = document.createElementNS(SVG, 'g'); g.append(document.createElementNS(SVG, 'path'), document.createElementNS(SVG, 'path')); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.dataset.act = 'c-line'; g.dataset.key = k; g.children[1].setAttribute('class', 'team-c-hit'); svg.appendChild(g); lines.set(k, g); }
      const v = g.children[0], own = !!sel && sel.a === l.a && sel.b === l.b; v.setAttribute('class', `team-c-v${l.ab || l.ba ? ' managed' : ''}`); v.setAttribute('stroke-width', String(Math.min(8, 1.4 + l.weight / 8) + (own ? 2 : 0)));
      for (const [at, has] of [['marker-end', l.ab], ['marker-start', l.ba]]) if (has) v.setAttribute(at, `url(#${head})`); else v.removeAttribute(at);
      g.setAttribute('class', `team-c-line${sel && !own && sel.key !== l.a && sel.key !== l.b ? ' dim' : ''}`); g.setAttribute('aria-label', `${nameOf(l.a)}, ${nameOf(l.b)}`); g.setAttribute('aria-pressed', String(own));
    }
  }

  // ── the table ──
  function tableHtml() {
    const rows = chart.talk || [], most = rows.reduce((n, r) => Math.max(n, r.weight), 0) || 1, n = (v) => `<td class="num">${escHtml(num(v))}</td>`;
    const cols = [[t('Who with whom')], [t('Directly or by name'), 'num'], [t('In a group'), 'num'], [t('Tasks handed over'), 'num'], [t('How close')], [t('Last time')]];
    return `${chart.talk && !rows.length ? `<p class="empty-hint">${escHtml(t('Nobody wrote to anybody in the last 7 days.'))}</p>` : rows.length ? `<table><thead><tr>${cols.map(([w, cls]) => `<th scope="col"${cls ? ` class="${cls}"` : ''}>${escHtml(w)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><td>${escHtml(`${nameOf(r.a)} · ${nameOf(r.b)}`)}</td>${n(r.direct + r.named)}${n(r.group)}${n(r.handed)}<td class="team-c-share"><span style="width:${Math.max(5, Math.round((r.weight / most) * 100))}%"></span></td><td class="team-c-ago">${escHtml(ago(r.last))}</td></tr>`).join('')}</tbody></table>` : ''}`
      + `<p class="team-w-hint">${escHtml(t('The lead sees this table too: only how many, no words of them. A direct message, one by name and a task handed over count 3 each; one to a group that names nobody counts 1, shared out among the others in it.'))}</p>`;
  }

  // ── what is told of one, beside the picture ──
  const shut = () => `<button type="button" class="team-c-x" data-act="c-shut" aria-label="${escHtml(t('Close'))}">${UI_ICONS.close}</button>`, part = (words, inner) => `<h4>${escHtml(words)}</h4>${inner}`, rowsHtml = (rows) => `<ul>${rows.map(([a, b]) => `<li><span>${escHtml(a)}</span>${b ? `<span class="team-c-dim">${escHtml(b)}</span>` : ''}</li>`).join('')}</ul>`, plain = (words) => `<p>${escHtml(words)}</p>`;
  function memberHtml(m) {
    const s = stateOf(m), has = rightsList(m, nameOf), by = chart.managed[m.key] || [], where = [...(m.for && !m.lead ? [t('the lead wrote this for you')] : []), ...whereOf(m.key)];
    return `<div data-key="${escHtml(m.key)}"><h3><span class="team-dot" data-does="${s.does || 'off'}" aria-hidden="true"></span><span class="team-c-name">${escHtml(nameOf(m.key))}</span>${m.lead ? `<span class="badge-team-lead session-card-badge">${escHtml(t('Lead'))}</span>` : ''}${shut()}</h3>${m.for ? plain(m.for) : ''}<p class="team-c-dim">${escHtml([s.words, ...where].filter(Boolean).join(' · '))}</p>
      ${part(tc('team', 'What it may do'), m.lead ? plain(t('Everything there is to do in the team. That goes with the lead’s place.')) : has.length ? rowsHtml(has.map((r) => [r.name, [r.over, r.by ? t('from “{name}”', { name: r.by }) : '', r.pass ? t('may pass it on') : ''].filter(Boolean).join(' · ')])) : plain(t('Manages nobody')))}
      ${m.lead ? '' : part(t('Who may manage it'), plain(by.length ? and(by.map(nameOf)) : t('Nobody but you')))}${part(t('What it may use'), uses.html(m))}<div class="team-w-acts">${actsOf(m)}</div></div>`;
  }
  function lineHtml(l) {
    const r = talkOf(l.a, l.b), n = (v) => t('{n} messages', { n: num(v) }), can = (x, y, acts) => (acts.length ? part(t('What “{one}” may do to “{other}”', { one: nameOf(x), other: nameOf(y) }), rowsHtml(acts.map((a) => [rightName(a)]))) : '');
    return `<div data-key="${escHtml(`${l.a} ${l.b}`)}"><h3><span class="team-c-name">${escHtml(`${nameOf(l.a)} · ${nameOf(l.b)}`)}</span>${shut()}</h3>${part(t('Messages of the last 7 days'), chart.talk ? rowsHtml([[t('Directly or by name'), n(r.direct + r.named)], [t('In a group'), n(r.group)], [t('Tasks handed over'), n(r.handed)], [t('Last time'), r.last ? ago(r.last) : t('none')]]) : plain(t('How much they write to each other cannot be read now.')))}
      ${can(l.a, l.b, l.can.ab)}${can(l.b, l.a, l.can.ba)}${l.can.ab.length || l.can.ba.length ? '' : part(t('Who manages whom'), plain(t('Neither manages the other: they only write to each other.')))}</div>`;
  }
  /** at the side where what was pressed is not */
  const across = (x) => { const r = scroll.getBoundingClientRect(), p = x.getBoundingClientRect(); side.classList.toggle('left', p.left + p.width / 2 > r.left + r.width / 2); };
  function choose(next) { if (sel && sel.key) uses.show(sel.key, false); sel = next; if (sel && sel.key) uses.show(sel.key, true); }

  // ── what is drawn ──
  function follow() {
    if (closed || !facts()) return; const pic = mode === 'chart'; for (const b of el.querySelectorAll('.ns-seg button')) { const here = b.dataset.act === `c-${mode}`; b.classList.toggle('on', here); b.setAttribute('aria-pressed', String(here)); }
    put(says, chart && no ? `${escHtml(t('It could not be read again just now: this is how it stood before.'))} ${press('c-again', t('Try again'))}` : chart && !chart.talk ? escHtml(t('How much they write to each other cannot be read now.')) : '');
    const alone = chart && Object.keys(chart.at).length < 2; scroll.hidden = !chart || !pic; table.hidden = !chart || pic; $('legend').hidden = !chart || !pic; empty.hidden = !!chart && !(pic && alone); side.hidden = !chart || !pic || !sel;
    put(empty, !chart ? (no ? `${escHtml(no)} ${press('c-again', t('Try again'))}` : escHtml(t('Loading…'))) : escHtml(facts().lead ? t('No members yet. Say what you want done to the lead: it brings them in, and they grow here by themselves.') : t('No members yet')));
    if (!chart) return; if (!pic) return void put(table, tableHtml()); drawCards(); drawLines();
    const m = sel && sel.key ? memberOf(sel.key) : null, l = sel && !sel.key ? lineOf(sel.a, sel.b) : null; if (sel && !m && !l) { choose(null); return follow(); } if (sel) put(side, m ? memberHtml(m) : lineHtml(l)); else side._html = null;
  }
  function act(name, x) {
    if (name === 'c-again') return read(); if (name === 'c-chart' || name === 'c-table') { mode = name.slice(2); follow(); if (mode === 'table') seen = false; else if (chart) { middle(null); place(); } return undefined; }
    if (name === 'c-shut') { const back = sel && (sel.key ? cards.get(sel.key) : lines.get(`${sel.a} ${sel.b}`)); choose(null); follow(); back?.focus({ preventScroll: true }); return undefined; }
    const key = x.dataset.key, l = name === 'c-line' ? chart.lines.find((r) => `${r.a} ${r.b}` === key) : null, same = !!sel && (l ? sel.a === l.a && sel.b === l.b : sel.key === key); choose(same ? null : l ? { a: l.a, b: l.b } : { key }); across(x); return follow();
  }
  el.addEventListener('keydown', (e) => { const x = e.target.closest('.team-c-line'); if (x && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act('c-line', x); } else if (e.key === 'Escape' && sel) { e.stopPropagation(); act('c-shut'); } });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (on) fit(); }) : null; ro?.observe(scroll);
  return { el, follow, heard, act, shown(yes) { if (on === yes) return; on = yes; if (on) { if (chart) middle(null); read(); } else { clearTimeout(timer); timer = null; seen = false; } }, drop() { closed = true; clearTimeout(timer); cancelAnimationFrame(raf); ro?.disconnect(); } };
}
