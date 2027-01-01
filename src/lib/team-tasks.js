// WHAT THE TEAM IS AT: its tasks, by where each of them lies (row B-5418; the owner's word of 2026-12-29: the task is the main line; of 2026-12-31 19:37 PT: what is on a screen is named at the first look). One part of the team's window (./team-window.js).
//   ONE HEAD A PLACE, IN WORDS, with how many lie there: what waits for the person first, then what nobody has any more, what stands still, what is in work, what the team checks by itself (three who looked once read «waits for somebody» and did not know whether that was them), what is not begun, what was put off; and below these what passed the check, day by day.
//   A TASK THAT WAS DONE WAITS FOR THE CHECK OR PASSED IT, and the heads have these two words: «done» at both left three who looked once to ask which of them is finished.
//   WHAT THE TEAM CHECKS BY ITSELF IS FOLDED as the page opens, as the days are and what was put off: it is no work of the person's, and where its lines stood open three who looked once saw 26 things that hang, asked whether they had to step in, and did not see that other heads come below them.
//   A LINE SAYS IT AS A PERSON WOULD: the task in its own words, then who has it, as the conversation that it is, then since when. What the head above says already no line says again. Every name has the word of what it is to it behind it, in one form («X is at it», «X asks you», «X made it»), and two names in one line have each theirs («X made it», «waits for Y to check it»: «Y is to check it» was taken for a button). No number of a task stands in the list: that is for the agents, and stands on the task's own page.
//   A TASK MAY LIE IN A LABEL WITH NOBODY AT IT: whoever is in charge there gives it out. Then the label stands in the place of a name, as the tag that it is (./team-cast.js tagHtml).
//   A PRESS ON A LINE opens its page at the right: where it lies now, what can be done with it, what came of it, and how it went. It is drawn part by part: how long it lies there is said anew every minute, and written whole it folded what was unfolded, and took the selection and the hand away. The page of a question that was answered shuts by itself.
// What lies where is ./team-tasks-model.js's; the hub is asked by ./team-tasks-feed.js.
import { enterSubmits } from './chat-enter-keys.js';
import { createPopover, escHtml, showConfirmDialog, showContextMenu, showInputDialog, showToast } from './utils.js';
import { t, tc } from './i18n.js';
import { clockOf, num, pageZone, stampAt } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { dayOf, ends, lifeOf, plainName, sectionsOf } from './team-tasks-model.js';
import { askedHtml, convHtml, fillNow, nextWords, nowSlot, tagHtml } from './team-cast.js';
import { givesOut, lidIn, placeOf } from './team-labels-model.js';
import { about, cutTips, dayWord, endAt, isLong, long, named, onward, patch, pressOn, row, tip, whileWords } from './team-bits.js';

const SOON_MS = 250, MOST = 8, DAYS = 3, FIND = 12;   // so many lines under one head, and so many days, before the others are a press; more members than `FIND` have a field that looks for a name
const HEAD = { you: () => tc('task', 'Wait for you'), left: () => tc('task', 'Nobody has them any more'), stopped: () => tc('task', 'Whoever has them is stopped'), work: () => tc('task', 'In work'), waits: () => tc('task', 'Wait for the team’s own check'), none: () => tc('task', 'Not begun'), later: () => tc('task', 'Put off') };
/** what happened in the life of a task */
const DID = { made: () => tc('task', 'put down'), given: () => tc('task', 'given to'), begun: () => tc('task', 'began'), on: () => tc('task', 'went on'), back: () => tc('task', 'sent back'), joined: () => tc('task', 'joined'), off: () => tc('task', 'off it'), handed: () => tc('task', 'handed in'), left: () => tc('task', 'left'), came: () => tc('task', 'is back, and has it again'), later: () => tc('task', 'put it off'), free: () => tc('task', 'nobody has it'), taken: () => tc('task', 'passed it'), dropped: () => tc('task', 'ended it: not wanted') };
/** …in which of these a task lay and waited; in the others somebody was at it (how long alone was read as «so long ago»); of what was over within a minute nothing is said */
const WAITED = ['made', 'given', 'handed', 'left', 'later', 'free'];
const many = (n) => (n === 1 ? t('1 task') : t('{n} tasks', { n: num(n) }));
/** the person, in the place of a name */
const youHtml = () => `<span class="tk-you">${escHtml(tc('task', 'you'))}</span>`;

/**
 * `feed`: ./team-tasks-feed.js; `cast()`: who is in the team now | null; `list()`: ./team-tasks-model.js standing, as it is now | null; `conv(key)`: the panel of a conversation; `chat(m)`: its window; `resume(m)`; `menu(e)`: the right button on a name; `picked()`: a page was opened or shut; `signal`
 * → { el, page, draw(), pick(id | null), open(): the task whose page stands open, of(key): all that one has, act(name, el) }
 */
export function tasksView({ app, feed, cast, list, conv, chat, resume, menu = () => false, picked = () => { }, signal = null }) {
  const el = document.createElement('div'), page = document.createElement('aside'); el.className = 'tk'; page.className = 'tw-panel tk-page'; page.tabIndex = -1; page.hidden = true;
  el.innerHTML = `<div class="tw-bar"><label class="tw-find tk-find">${UI_ICONS.search}<span class="tk-whose"></span><input type="text" autocomplete="off" spellcheck="false" placeholder="${escHtml(t('Find a task'))}" aria-label="${escHtml(t('Find a task'))}"><button type="button" class="tw-x" data-act="t-clear" hidden${tip(t('Clear'))}>${UI_ICONS.close}</button></label><button type="button" class="agent-btn tk-plus" data-act="t-new">${UI_ICONS.plus}${escHtml(tc('team', 'New task'))}</button></div><div class="tk-list"></div>`;
  const box = el.querySelector('.tk-list'), word = el.querySelector('.tk-find input'), whose = el.querySelector('.tk-whose'), clears = el.querySelector('[data-act="t-clear"]'); box.tabIndex = -1; cutTips(el);
  const st = { sel: null, one: null, kept: null, q: '', who: null, hits: null, shut: new Set(['waits', 'later']), whole: new Set(), full: new Set(), dayOn: new Set(), days: new Map(), allDays: false, adding: false, text: false, seen: 0 }; let asked = 0, timer = null, made = null;
  const by = (c, w, opts) => (!w ? '' : w.you || w.key === 'you' ? youHtml() : convHtml({ ...w, ...(c.who(w.key) || {}) }, { ...(c.who(w.key) ? opts : { act: '' }), lead: !!(c.who(w.key) || {}).lead }));   // (one that is gone has a name and no panel. Whoever leads has the word for it: it is called like the team, and three of three asked who that is)
  /** nobody has it, and who sees to that: three of three did not know whether they were to */
  const noneYet = (c, x) => { const m = givesOut(c, x.lid ? c.of(x.lid) : null); return !m ? tc('task', 'nobody has it yet') : m.lead ? tc('task', 'nobody has it yet, the lead gives it out') : tc('task', 'nobody has it yet, whoever is in charge gives it out'); };
  // ── the list ──
  /** whoever has it, the first and how many more, and behind the name the word of what that one is to it (of one that the person checks the line below says it, and of one that is stopped how long it has been). OF ONE IN WORK IT IS WHAT THAT ONE DOES NOW, the same word from the same place as under «Members» (./team-cast.js nowSlot): the head says «in work» already, and that a task is in work while whoever has it rests is what one is to see here at a glance (主开发 r20047) */
  const IS = { work: () => tc('task', 'is at it'), you: () => tc('task', 'asks you'), left: () => tc('task', 'had it and is gone'), waits: () => tc('task', 'made it'), none: () => tc('task', 'is to do it'), later: () => tc('task', 'is to do it'), done: () => tc('task', 'did it') };
  const small = (words) => (words ? `<span class="tk-is">${escHtml(words)}</span>` : '');
  /** the label in which one lies that nobody has */
  const lies = (c, x, opts) => { const l = x.lid && !x.by.length && c.of(x.lid); return l ? tagHtml(l, opts) : ''; };
  function whoHas(c, x) { const l = x.state === 'left' ? [x.left].filter(Boolean) : x.by; return `<span class="tk-who">${l.length ? `${by(c, l[0])}${l.length > 1 ? small(t('and {n} more', { n: num(l.length - 1) })) : ''}${x.state === 'work' && c.who(l[0].key) ? nowSlot(c.who(l[0].key)) : small(x.judge ? '' : IS[x.state]?.())}` : ends(x) ? '' : `${lies(c, x)}<span class="tw-dim">${escHtml(noneYet(c, x))}</span>`}</span>`; }
  /** what one that waits for the person asks, as the press that leads there (three of three who looked once did not find where one answers). One that nobody but the person checks says so there, with the press that opens its page: beside a question that had one it was the line of which three of three did not know what to do. `page`: it stands open already */
  const asksHtml = (x, page = false) => (x.judge ? (page ? '' : `<button type="button" class="tk-asks" data-act="t-look" data-id="${escHtml(x.id)}"><span>${escHtml(tc('task', 'It is done, and nobody but you checks it'))}</span><b>${escHtml(tc('task', 'Look at it'))}</b></button>`) : x.asks && x.asks.length && x.asks[0].text && !x.free ? `<button type="button" class="tk-asks" data-act="t-answer" data-id="${escHtml(x.id)}">${askedHtml(x.asks[0].text)}</button>` : '');
  /** one that came back from the check says so, and how often: «in work» alone looked as if it had never been handed in */
  const backs = (x) => (x.back && !ends(x) ? small(x.back === 1 ? tc('task', 'sent back once') : tc('task', 'sent back {n} times', { n: num(x.back) })) : '');
  /** how long, and of what; of one that waits, who is to look */
  const since = (c, x) => `<span class="tk-at">${x.state === 'waits' && x.waits ? ((words) => `<span class="tk-who">${small(words[0].trim())}${by(c, x.waits)}${small((words[1] || '').trim())}</span>`)(tc('task', 'waits for {who} to check it', { who: '\u0000' }).split('\u0000')) : ''}<span>${escHtml(({ you: () => t('waited {long}', { long: about(x.since) }), left: () => t('lies {long}', { long: about(x.since) }), stopped: () => t('stands still {long}', { long: about(x.since) }), work: () => t('begun {long} ago', { long: about(x.since) }), waits: () => t('for {long}', { long: about(x.since) }), none: () => t('put down {long} ago', { long: about(x.since) }), later: () => (x.till ? t('till {when}', { when: x.till }) : '') }[x.state] || (() => clockOf(x.since)))())}</span>${backs(x)}</span>`;
  const line = (c, x, k) => ({ k, tag: 'div', cls: `tk-row${x.state === 'waits' ? ' two' : ''}${st.sel === x.id ? ' sel' : ''}${ends(x) ? ' gone' : ''}`, set: { 'data-act': 't-pick', 'data-id': x.id }, html: `<button type="button" class="tk-nm" data-act="t-pick" data-id="${escHtml(x.id)}">${escHtml(plainName(x))}</button>${asksHtml(x)}${whoHas(c, x)}${since(c, x)}<span class="tw-go1" aria-hidden="true">${UI_ICONS.chevronRight}</span>` });
  const head = (k, words, n, on) => ({ k: `head ${k}`, tag: 'div', cls: `tk-head${on ? ' open' : ''}`, set: { 'data-is': k }, html: `<button type="button" data-act="t-head" data-id="${escHtml(k)}" aria-expanded="${on}">${on ? UI_ICONS.chevronDown : UI_ICONS.chevronRight}<b>${escHtml(words)}</b><span>${escHtml(many(n))}</span></button>` });
  const more1 = (k, act, words, id = '') => ({ k, tag: 'div', cls: 'tk-rest', html: `<button type="button" class="tl-fold" data-act="${act}" data-id="${escHtml(id)}">${escHtml(words)}${UI_ICONS.chevronDown}</button>` });
  const few = (c, k, l, pre = '') => { const all = st.whole.has(k) || l.length <= MOST + 2 ? l : l.slice(0, MOST); return [...all.map((x) => line(c, x, `${pre}${x.id}`)), ...(l.length > all.length ? [more1(`rest ${k}`, 't-whole', t('Show the other {n} tasks', { n: num(l.length - all.length) }), k)] : [])]; };
  function lines(c, d) {
    const seeks = !!(st.who || st.q), open = !seeks ? d.tasks : st.who && !lidIn(st.who) ? d.tasks.filter((x) => x.by.some((w) => w.key === st.who)) : d.tasks.filter((x) => st.hits && st.hits.tasks.includes(x.id)), out = [], today = dayOf(Date.now(), pageZone());
    for (const s of sectionsOf({ tasks: open })) { const on = seeks || !st.shut.has(s.is); out.push(head(s.is, HEAD[s.is](), s.tasks.length, on)); if (on) out.push(...few(c, s.is, s.tasks)); }
    const days = seeks ? ((st.hits && st.hits.days) || []).map((x) => ({ day: x.day, n: x.tasks.length, tasks: x.tasks })) : d.days.map((x) => ({ ...x, tasks: (st.days.get(x.day) || {}).tasks || null })), shown = st.allDays || days.length <= DAYS + 1 ? days : days.slice(0, DAYS);
    for (const x of shown) { const k = `day ${x.day}`, on = st.dayOn.has(x.day); out.push(head(k, t('Passed the check: {day}', { day: dayWord(x.day, today) }), x.n, on)); if (on && x.tasks) out.push(...few(c, k, x.tasks, 'gone ')); }
    if (shown.length < days.length) out.push(more1('more days', 't-days', t('{n} earlier days', { n: num(days.length - shown.length) })));
    return out.length ? out : [{ k: 'none', tag: 'p', cls: 'empty-hint', html: escHtml(seeks ? t('Nothing found') : t('No tasks yet. Tell the lead what you want done, or put one down here.')) }];
  }

  // ── the page of one task ──
  const known = () => [...[...st.days.values()].flatMap((x) => x.tasks), ...(st.hits ? st.hits.days.flatMap((x) => x.tasks) : [])];
  const chosen = () => { const d = list(); return !st.sel || !d ? null : d.tasks.find((x) => x.id === st.sel) || (st.one && st.one.task) || known().find((x) => x.id === st.sel) || st.kept; };
  const go = (act, words, cls = '') => `<button type="button" class="agent-btn${cls}" data-act="${act}">${escHtml(words)}</button>`, at = (ms) => (dayOf(ms, pageZone()) === dayOf(Date.now(), pageZone()) ? clockOf(ms) : stampAt(ms)), saidAs = (words, k) => `tk-said${isLong(words) ? ' long' : ''}${st.full.has(k) ? ' all' : ''}`, said = (words, k) => `<p class="${saidAs(words, k)}" data-k="${escHtml(k)}">${escHtml(words)}</p>`;   // (`full`: what was long and is unfolded)
  const lifeHtml = (c, o) => `${lifeOf(o.life).map((s) => `<li><time>${escHtml(at(s.at))}</time><span>${s.did === 'given' ? `${small(DID.given())}${by(c, s.who)}` : `${by(c, s.did === 'back' ? s.from : s.did === 'free' ? null : s.who)}${small(DID[s.did]())}`}</span><i>${s.to !== null && s.to - s.at >= 6e4 ? escHtml(WAITED.includes(s.did) ? t('waited {long}', { long: whileWords(s.to - s.at) }) : t('took {long}', { long: whileWords(s.to - s.at) })) : ''}</i>${s.till ? `<p class="tk-said">${escHtml(t('till {when}', { when: s.till }))}</p>` : ''}${s.word ? said(s.word, `${s.did} ${s.at}`) : ''}</li>`).join('')}`;
  /** where it lies now, in one line: whoever has it, and the word of what that is */
  function nowHtml(c, x) {
    const who = (x.state === 'left' ? [x.left].filter(Boolean) : x.by).map((w) => by(c, w)).join(''), s = (words) => `<span>${escHtml(words)}</span>`, while1 = long(x.since);
    if (x.state === 'waits' || x.judge) return `${who}${s(tc('task', 'handed it in'))}${x.judge ? s(tc('task', 'and nobody but you checks it, for {long}', { long: while1 })) : x.waits ? `${by(c, x.waits)}${s(tc('task', 'is to check it, for {long}', { long: while1 }))}` : ''}`;
    if (ends(x)) return `${s(`${x.state === 'dropped' ? tc('task', 'Not wanted any more') : tc('task', 'Passed the check')} · ${at(x.since)}`)}${who}`;
    if (x.state === 'none' || x.state === 'later') return `${s(x.state === 'later' ? `${tc('task', 'Put off')}${x.till ? ` ${t('till {when}', { when: x.till })}` : ''}` : tc('task', 'Not begun'))}${who ? `${who}${s(tc('task', 'is to do it'))}` : `${lies(c, x)}${s(noneYet(c, x))}`}`;
    return `${who}${x.state === 'work' && x.by[0] && c.who(x.by[0].key) ? nowSlot(c.who(x.by[0].key)) : ''}${s({ you: () => t('has waited for you for {long}', { long: while1 }), left: () => t('had it and is gone, for {long}', { long: while1 }), stopped: () => t('has been stopped for {long}', { long: while1 }), work: () => t('has been at it for {long}', { long: while1 }) }[x.state]())}`;   // (of what the time is stands in the sentence: «stopped · 2 h» was read as stopped for that long, and as begun then)
  }
  /** its page, a part each (./team-bits.js patch) */
  function pageParts(c, x, o) {
    const part = (k, tag, cls, html, set = {}) => ({ k, tag, cls, html, set }), word1 = (k, words) => part(k, 'p', saidAs(words, k), escHtml(words), { 'data-k': k }), h4 = (k, words) => part(k, 'h4', '', escHtml(words)), came = o && o.result, m = x.by[0] && c.who(x.by[0].key), asks = x.asks && x.asks.length;
    // (one that an agent is to check is no work of the person's: the presses are there, and none of them stands out)
    const acts = x.judge || x.state === 'waits' ? go('t-take', t('Accept it…'), x.judge ? ' primary' : '') + go('t-back', t('Send it back…')) : asks ? go('t-answer', tc('team', 'Answer'), ' primary') : x.state === 'left' || x.state === 'none' ? go('t-give', t('Give it to…'), ' primary') : x.state === 'later' ? go('t-again', tc('task', 'Go on with it'), ' primary') : x.state === 'stopped' && m ? go('t-resume', t('Resume'), ' primary') + go('t-give', t('Give it to…')) : ends(x) ? '' : m ? go('t-chat', tc('team', 'Open the conversation'), ' primary') : '';
    return [
      part('head', 'div', 'tw-p-head', `<h3>${escHtml(plainName(x))}</h3><button type="button" class="tw-x" data-act="t-shut"${tip(t('Close'))}>${UI_ICONS.close}</button>`),
      ...(asksHtml(x, true) ? [part('asks', 'div', 'tk-asked', asksHtml(x, true))] : []), part('now', 'div', 'tk-now', `${nowHtml(c, x)}${backs(x)}`),
      part('press', 'div', 'tw-p-press', `${acts}${ends(x) || x.free ? '' : `<button type="button" class="tw-x tw-dots" data-act="t-more"${named(t('More'))}>${UI_ICONS.more}</button>`}`),
      ...(x.state === 'stopped' && m && nextWords(c, m) ? [part('next', 'p', 'tk-next', escHtml(nextWords(c, m)))] : []),
      ...(came ? [h4('came', ends(x) ? tc('task', 'What came of it') : x.judge || x.state === 'waits' ? tc('task', 'What was handed in') : tc('task', 'What was handed in before')), word1('came words', came)] : []), ...(o && o.said && o.said.text ? [word1('said', o.said.text)] : []),
      ...(o && o.life && o.life.length ? [h4('went', tc('task', 'How it went')), part('life', 'ol', 'tk-life', lifeHtml(c, o))] : []),
      ...(x.free ? [] : [part('rows', 'ul', 'tl-vs', `${o && o.text ? `${onward('t-text', tc('task', 'The whole task'), '', st.text)}${st.text ? `<li class="tk-text">${escHtml(o.text)}</li>` : ''}` : ''}${row(tc('task', 'Its number'), escHtml(x.id))}`)])];
  }

  function draw() {
    const d = list(), c = cast(); if (!d || !c) return patch(box, [{ k: 'wait', tag: 'p', cls: 'empty-hint', html: escHtml(feed.no() || t('Loading…')) }]); if (st.seen !== feed.at()) again(d);
    patch(box, [...(st.adding ? [newLine(c)] : []), ...lines(c, d)]); fillNow(c, box); clears.hidden = !(st.q || st.who); const over = !!st.sel && st.sel.startsWith('ask ') && !d.tasks.some((x) => x.id === st.sel); if (over) shuts();   // (a question that was answered is nowhere any more, and its page said still that it waits)
    const x = chosen(); st.kept = x; page.hidden = !x; if (x) { const had = page.contains(document.activeElement); patch(page, pageParts(c, x, st.one)); fillNow(c, page); if (had && !page.contains(document.activeElement)) page.focus({ preventScroll: true }); } else patch(page, []); if (over) picked({ itself: true }); return undefined;
  }
  /** the hub's list was read anew: so is what was looked up beside it, as far as it changed */
  async function again(d) {
    st.seen = feed.at(); const jobs = [], had = st.sel; if (had && !had.startsWith('ask ')) jobs.push(feed.one(had).then((r) => { if (r && st.sel === had) st.one = r; }));
    for (const [day, r] of [...st.days]) if (r.tasks.length !== (d.days.find((x) => x.day === day) || { n: 0 }).n) { if (st.dayOn.has(day)) jobs.push(feed.day(day).then((x) => { if (x) st.days.set(day, x); })); else st.days.delete(day); }
    if (st.hits) { const mine = asked; jobs.push(found().then((r) => { if (r && mine === asked && st.hits) st.hits = r; })); } if (jobs.length) { await Promise.all(jobs); draw(); }
  }
  /** no page stands open any more; the hand that was in it goes to the line it came from */
  function shuts() { const was = st.sel, had = page.contains(document.activeElement); st.sel = null; st.one = null; st.kept = null; if (had) ([...box.querySelectorAll('.tk-nm')].find((b) => b.dataset.id === was) || box).focus({ preventScroll: true }); }
  const found = () => feed.find({ q: st.q, ...(lidIn(st.who) ? { label: lidIn(st.who) } : { who: st.who || '' }) });
  async function seek() { const mine = ++asked; if (!st.q && !st.who) { st.hits = null; return draw(); } const r = await found(); if (mine !== asked) return undefined; st.hits = r || { tasks: [], days: [] }; for (const x of st.hits.days) st.dayOn.add(x.day); return draw(); }
  const clear = () => { asked++; st.q = ''; st.who = null; st.hits = null; word.value = ''; whose.innerHTML = ''; };
  word.addEventListener('input', () => { st.who = null; whose.innerHTML = ''; st.q = word.value.trim(); clearTimeout(timer); timer = setTimeout(seek, SOON_MS); });
  /** all that one has, or all that lie in a label (`key`: its place): it stands in the box of the search as what it is, and to empty the box is the way back */
  function of(key) { const c = cast(), l = c && lidIn(key) && c.of(lidIn(key)), m = c && !l && c.who(key); if (!m && !l) return undefined; clear(); st.sel = null; st.who = l ? key : m.key; whose.innerHTML = l ? tagHtml(l, { act: '' }) : convHtml(m, { act: '' }); box.scrollTop = 0; picked(); return seek(); }
  async function pick(id) { if (!id || st.sel === id) { shuts(); draw(); return picked(); } st.sel = id; st.one = null; st.kept = null; st.text = false; st.full.clear(); draw(); page.scrollTop = 0; picked(); page.focus({ preventScroll: true }); if (id.startsWith('ask ')) return undefined; const r = await feed.one(id); if (st.sel === id) { st.one = r; draw(); } return undefined; }
  async function day(id) { if (st.dayOn.has(id)) { st.dayOn.delete(id); return draw(); } st.dayOn.add(id); draw(); if (!st.days.has(id) && !st.who && !st.q) { const r = await feed.day(id); if (r) st.days.set(id, r); else st.dayOn.delete(id); draw(); } return undefined; }

  // ── what is done with one ──
  /** WHOM IT GOES TO: everybody of the team with what each does now, and a field that finds a name where they are many; over them the labels, of which whoever is in charge gives it out (`labels` false: none). `then(m, l)`: one of both */
  function choose(btn, x, then, { lead = true, labels = true } = {}) {
    const pop = createPopover(btn, 'tw-pick tk-give'), c = cast(); if (pop._closedByAnchor || !c) return; const all = c.members.filter((m) => !m.away && (lead || !m.lead) && !x.by.some((w) => w.key === m.key));
    const its = labels ? c.labels.filter((l) => l.id !== x.lid || x.by.length) : [], like = (y, q) => y.name.toLowerCase().includes(q.toLowerCase()), tagged = (q) => its.filter((l) => like(l, q)).map((l) => { const m = givesOut(c, l); return `<li><button type="button" data-lid="${escHtml(l.id)}">${tagHtml(l, { act: '' })}<span class="tw-dim">${escHtml(m ? tc('task', '{name} gives it out', { name: m.name }) : tc('task', 'lies there till somebody takes it'))}</span></button></li>`; }).join('');
    const rows = (q) => tagged(q) + all.filter((m) => like(m, q)).map((m) => `<li><button type="button" data-key="${escHtml(m.key)}">${convHtml(m, { act: '', lead: m.lead })}${nowSlot(m)}${m.for && m.for !== m.name ? `<span class="tk-for">${escHtml(m.for)}</span>` : ''}</button></li>`).join('') || (tagged(q) ? '' : `<li class="empty-hint">${escHtml(all.length ? t('Nothing found') : t('No members yet'))}</li>`);
    pop.innerHTML = `${all.length > FIND ? `<label class="tw-find">${UI_ICONS.search}<input type="text" autocomplete="off" spellcheck="false" placeholder="${escHtml(t('Find by name'))}" aria-label="${escHtml(t('Find by name'))}"></label>` : ''}<ul>${rows('')}</ul>`; const ul = pop.querySelector('ul'), find = pop.querySelector('input'); fillNow(c, pop);
    find?.addEventListener('input', () => { ul.innerHTML = rows(find.value.trim()); fillNow(c, pop); }); pop.addEventListener('click', (e) => { const b = e.target.closest('button[data-key], button[data-lid]'); if (!b) return; e.stopPropagation(); const l = b.dataset.lid ? c.of(b.dataset.lid) : null, m = l ? null : c.who(b.dataset.key); pop.remove(); if (m || l) then(m, l); }); endAt(btn, pop); (find || ul.querySelector('button'))?.focus({ preventScroll: true });
  }
  /** …and where the hub could not tell that one of it, that is said: it would wait for somebody who knows of nothing */
  const givenSays = (r, m, words) => (r.told && r.told.untold ? showToast(t('{words}, but it could not be told. Write to it yourself.', { words }), { type: 'warn' }) : showToast(words));
  const liesSays = (r, l) => (r.told && r.told.untold ? showToast(t('It lies in “{label}” now, but nobody there could be told. Write to them yourself.', { label: l.name }), { type: 'warn' }) : showToast(t('It lies in “{label}” now', { label: l.name })));
  const give = (btn, x, beside = false) => choose(btn, x, async (m, l) => { const r = await feed.act(x.id, l ? { label: l.id } : beside ? { add: m.key } : { to: m.key }); if (r && l) liesSays(r, l); else if (r) givenSays(r, m, beside ? t('{name} is at it too', { name: m.name }) : t('Given to {name}', { name: m.name })); }, { labels: !beside });
  const says = async (x, asks1, k) => { const v = await asks1; if (v !== null && v !== undefined && await feed.act(x.id, { [k]: v.trim() })) showToast(k === 'take' ? tc('task', 'Accepted') : tc('task', 'Sent back')); };
  const takes = (btn, x) => says(x, showInputDialog({ title: t('Accept it'), label: t('What came of it, in one line'), confirmText: t('Accept'), multiline: true, from: btn }), 'take'), sendsBack = (btn, x) => says(x, showInputDialog({ title: t('Send it back'), label: t('What is still to be done'), confirmText: t('Send back'), multiline: true, from: btn }), 'back');
  async function puts(btn, x) { const v = await showInputDialog({ title: t('Put it off'), label: t('Till when or till what, as a note: it does not come back by itself (may stay empty)'), confirmText: t('Put off'), from: btn }); if (v !== null && v !== undefined) await feed.act(x.id, { later: v.trim() }); }
  function more(btn, x, where = null) {
    const r = btn.getBoundingClientRect(), it = (label, action) => ({ label, action }), judged = x.judge || x.state === 'waits';
    const items = [...(judged ? [it(t('Accept it…'), () => takes(btn, x)), it(t('Send it back…'), () => sendsBack(btn, x))] : []), ...(x.state === 'later' ? [it(tc('task', 'Go on with it'), () => feed.act(x.id, { again: true }))] : []), it(t('Give it to…'), () => give(btn, x)), ...(x.by.length && !judged ? [it(t('Add one more…'), () => give(btn, x, true))] : []), ...(x.by.length > 1 ? x.by.map((w) => it(t('Take {name} off it', { name: w.name }), () => feed.act(x.id, { off: w.key }))) : []), ...(judged || x.state === 'later' ? [] : [it(t('Put it off…'), () => puts(btn, x))]), { separator: true }, it(t('Not wanted any more…'), async () => { if (await showConfirmDialog({ title: t('Not wanted any more'), message: [plainName(x), t('Whoever is at it is told to stop with it.')], confirmText: t('End it') })) feed.act(x.id, { drop: true }); })];
    return where ? showContextMenu(where.x, where.y, items) : endAt(btn, showContextMenu(r.left, r.bottom + 4, items));
  }
  /** the person puts one down: its words, and for whom. Whoever leads gives it out where nobody is named */
  function newLine(c) {
    if (!made) {
      made = document.createElement('form'); made.className = 'tk-new'; made.innerHTML = `<textarea rows="2" placeholder="${escHtml(t('What is to be done'))}" aria-label="${escHtml(t('What is to be done'))}"></textarea><div><span class="tw-dim">${escHtml(t('For whom'))}</span><button type="button" class="tl-val tk-to"></button><span class="tw-dim tk-hint"></span><button type="button" class="agent-btn" data-act="t-new">${escHtml(t('Cancel'))}</button><button type="submit" class="agent-btn primary">${escHtml(t('Add'))}</button></div>`; const ta = made.querySelector('textarea'), to = made.querySelector('.tk-to');
      to.addEventListener('click', () => choose(to, { by: [] }, (m, l) => { made._to = l ? placeOf(l.id) : m.lead ? null : m.key; drawTo(cast()); ta.focus(); })); ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && enterSubmits(e)) { e.preventDefault(); made.requestSubmit(); } });
      let on = false; made.addEventListener('submit', async (e) => { e.preventDefault(); const text = ta.value.trim(); if (!text) return ta.focus(); if (on) return undefined; on = true; const c1 = cast(), l = c1 && lidIn(made._to) ? c1.of(lidIn(made._to)) : null, m = made._to && c1 && !l ? c1.who(made._to) : null, r = await feed.makes(text, m ? m.key : null, l && l.id); on = false; if (!r) return undefined; ta.value = ''; made._to = null; st.adding = false; draw(); return l ? liesSays(r, l) : m ? givenSays(r, m, t('Given to {name}', { name: m.name })) : showToast(c1 && c1.lead ? (r.told && r.told.untold ? t('Put down, but {name} could not be told. Write to it yourself.', { name: c1.lead.name }) : t('Put down. {name} gives it out', { name: c1.lead.name })) : t('Put down. Nobody leads this team, so give it to somebody yourself')); });
    }
    drawTo(c); return { k: 'new', node: made };
  }
  function drawTo(c) { const l = c && lidIn(made._to) ? c.of(lidIn(made._to)) : null, m = c && !l && (made._to ? c.who(made._to) : c.lead), to = made.querySelector('.tk-to'), html = `${l ? tagHtml(l, { act: '' }) : m ? convHtml(m, { act: '', lead: m.lead }) : escHtml(tc('task', 'nobody yet'))}${UI_ICONS.chevronDown}`; if (to._html !== html) { to._html = html; to.innerHTML = html; } made.querySelector('.tk-hint').textContent = m && m.lead ? tc('task', 'gives it to whoever fits') : ''; }

  function act(name, b) {
    const id = b.dataset.id, x = chosen(), flip = (set, k) => { if (set.has(k)) set.delete(k); else set.add(k); return draw(); };
    switch (name) {
      case 't-pick': return pick(id); case 't-look': return st.sel === id ? undefined : pick(id); case 't-shut': return pick(null);
      case 't-answer': { const d = list(), y = (id && d && d.tasks.find((z) => z.id === id)) || x, k = y && (y.asks && y.asks.length ? y.asks[0].key : (y.by[0] || {}).key), c = cast(), w = k && c && c.who(k); return w && w.s ? app.sidebar._toWhatWaits(w.s) : undefined; }   // (of the one whose line was pressed, its page open or not)
      case 't-head': return id.startsWith('day ') ? day(id.slice(4)) : flip(st.shut, id); case 't-whole': st.whole.add(id); return draw(); case 't-days': st.allDays = true; return draw(); case 't-clear': clear(); return draw(); case 't-text': st.text = !st.text; return draw();
      case 't-new': st.adding = !st.adding; if (st.adding) clear(); draw(); if (st.adding) { box.scrollTop = 0; made.querySelector('textarea').focus({ preventScroll: true }); } return undefined;
      default: if (!x) return undefined;
    }
    const m = () => { const c = cast(); return c && x.by[0] ? c.who(x.by[0].key) : null; };
    switch (name) { case 't-give': return give(b, x); case 't-more': return more(b, x); case 't-take': return takes(b, x); case 't-back': return sendsBack(b, x); case 't-again': return feed.act(x.id, { again: true }); case 't-resume': return m() ? resume(m()) : undefined; case 't-chat': return m() ? chat(m()) : undefined; default: return undefined; }
  }
  for (const on of [el, page]) {
    on.addEventListener('click', (e) => { const all = e.target.closest('.tk-said.long'), k = all && all.dataset.k; if (all && !String(getSelection())) { st.full[st.full.has(k) ? 'delete' : 'add'](k); return draw(); } const b = pressOn(e, '[data-act]'); if (!b) return undefined; const a = b.dataset.act; if (a === 'p-conv') { e.stopPropagation(); return conv(b.dataset.key); } if (a === 'p-label') { e.stopPropagation(); return conv(placeOf(b.dataset.lid)); } if (!a.startsWith('t-')) return undefined; e.stopPropagation(); return act(a, b); });
    on.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('[data-popover]')) return; if (st.adding && made && made.contains(e.target)) { e.stopPropagation(); act('t-new', made); } else if (st.sel) { e.stopPropagation(); pick(null); } else if (st.q || st.who) { e.stopPropagation(); clear(); draw(); } });
    on.addEventListener('contextmenu', (e) => { if (e.target.closest('.tw-conv, .tw-tag') && menu(e)) return; const r = e.target.closest('.tk-row[data-id]'), d = list(), x = r && d && d.tasks.find((y) => y.id === r.dataset.id); if (!x || x.free) return; e.preventDefault(); e.stopPropagation(); more(r, x, { x: e.clientX, y: e.clientY }); });
  }
  feed.on(draw, signal); return { el, page, draw, pick, of, open: () => st.sel, act };
}
