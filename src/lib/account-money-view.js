// THE STRIP OVER THE CARDS, AND WHAT A KEY WAS BILLED, drawn (row B-6631; r19869, the person's word: no dollar stands at a subscription). The strip: how many subscriptions can serve now (a press goes to those that cannot), and the door to the Usage window, where
// every sum stands that is made at list prices. In the row of a key that is paid by use, where the others have their rings: what it was billed in seven days and today, each with its word under it. With one machine chosen it is what was used there: the ledger keeps the
// machine of every row. The money is src/lib/account-money.js's, who can serve src/lib/account-lines.js's.
// Asked once when the tab comes on show with no figures here, and when a person opens it or presses a refresh, at most once a minute; never by a clock, and not in a page that nobody sees: one that draws itself again shows what it has.
import { t } from './i18n.js';
import { escHtml, fetchJson } from './utils.js';
import { UI_ICONS } from './icons.js';
import { canServe } from './account-lines.js';
import { figure, lackOf, moneyOf, readMoney, rowFigures, spansOf, spansUrl, splitOf, sumSplit } from './account-money.js';

const KEEP_MS = 60e3;
const accountsOf = (app) => ((app._accounts || {}).accounts) || [];

/** Asks the ledger, unless the figures are young or this is the page drawing itself again (`byItself`: only where none are here); a ledger that was still loading is asked again once its time has come, newest usage
 *  that was still on its way once a minute. `press`:
 *  a person's refresh */
export function askMoney(app, { byItself = false, press = false, alive = () => true, draw = () => { }, now = Date.now(), ask = fetchJson, hidden = () => document.hidden === true } = {}) {
  const m = app._acctMoney || (app._acctMoney = { at: 0, st: null, busy: null }), old = now - m.at >= KEEP_MS, due = m.st && ((m.st.loading && now >= m.st.loading.nextTryAt) || (m.st.reading && old));
  if (m.busy || (!press && !due && m.st && (m.st.whole || m.st.failed || m.st.cut || m.st.loading) && (byItself || (!m.st.failed && !m.st.cut && !old)))) return m.busy;
  if (!press && hidden()) return null;
  const had = m.st; m.at = now;
  // (figures that are here stay until better ones are: a round that fails, or that is cut short of a whole one, leaves them)
  const kept = (st) => (st.clock ? !st.whole && had && had.whole : had && had.clock), take = (st) => { m.st = kept(st) ? { ...had, failed: st.failed || st.cut, loading: st.loading, reading: false } : { ...st, got: { ...st.got } }; };
  m.busy = readMoney({ ask, at: now, alive, step: (st) => { if (!kept(st)) take(st); draw(); } })
    .then((st) => { if (st) take(st); }, (e) => { take({ at: now, clock: null, got: {}, whole: false, reading: false, cut: null, loading: null, failed: String((e && e.message) || e) }); }).then(() => { m.busy = null; draw(); });
  return m.busy;
}

/** …and with each count of the money the same two spans by what each program used of each key, of one machine or of all (`machine`: null = all, '' = the one VibeSpace runs on). An answer that lacks it leaves its figures out */
const machineKey = (machine) => (machine === null ? 'all' : machine || 'local');
export function askSplit(app, { machine = null, alive = () => true, draw = () => { }, ask = fetchJson } = {}) {
  const st = (app._acctMoney || {}).st, all = app._acctSplit || (app._acctSplit = {}), k = machineKey(machine), d = all[k] || {}; if (!st || !st.clock || d.of === st.at || d.busy === st.at) return;
  all[k] = { ...d, busy: st.at };
  const url = spansUrl({ host: machine === null ? null : k, split: true }), take = (a) => { const two = spansOf(a); all[k] = { of: st.at, ...(two || {}), week: two && splitOf(two.got.week), today: two && splitOf(two.got.today) }; draw(); };
  ask(url + '&early=1').catch(() => null).then(async (a) => { if (!alive()) return; take(a); if (!a || !lackOf(a)) return; const b = await ask(url).catch(() => null); if (alive() && spansOf(b)) take(b); });   // (what the hub holds first; where that left something out, once more and whole, as the figures of all machines are asked)
}

/** THE STRIP. `lines`: the facts of the subscriptions on this page · `asks`: how many lines its words lead to, `out` of them those that cannot serve now: then they are a press that goes to them, one after the other (`data-need`) · `name`: the machine that is chosen */
export function stripHtml(lines, { name = '', asks = 0, out = 0 } = {}) {
  const n = lines.length, by = (s) => lines.filter((l) => l.state === s).length, full = by('full'), gone = by('signin'), none = by('unread'), ok = lines.filter(canServe).length, blind = lines.filter((l) => l.state === 'unread' && canServe(l)).length;
  const ran = lines.filter((l) => l.state === 'signin' && l.code === 'lapsed').length;   // (a subscription that has run out is no sign-in that is over)
  const tip = [name, blind ? t('{ok} of {n} subscriptions can serve now, {none} of them not read yet', { ok, n, none: blind }) : t('{ok} of {n} subscriptions can serve now', { ok, n }), full ? t('{n} used up', { n: full }) : '', gone - ran ? t('{n} to sign in', { n: gone - ran }) : '', ran ? t('{n} not active', { n: ran }) : '', none - blind ? t('{n} of doubtful usage', { n: none - blind }) : '', !asks ? '' : !out ? t('a press shows the next of these lines ({n})', { n: asks }) : asks > out ? t('a press goes from one to the next: the {n} that cannot, then the {m} that wait for you', { n: out, m: asks - out }) : t('a press goes from one to the next of the {n} that cannot', { n: out })].filter(Boolean).join(' · ');
  const bold = (w) => escHtml(w).replace('\u0001', `<b>${ok}</b>`), said = `<span class="is-long">${bold(t('{ok} of {n} subscriptions can be used', { ok: '\u0001', n }))}</span><span class="is-short" aria-hidden="true">${bold(t('{ok}/{n} usable', { ok: '\u0001', n }).replace(/ /g, '\u00a0'))}</span>`, tag = asks ? 'button' : 'span';   // (one of the two is drawn: by what there is room for, public/style.css)
  // ui-words: an attribute of the button, no words
  return `<div class="figs">${n ? `<${tag} class="fig"${asks ? ' data-need type="button"' : ''} title="${escHtml(tip)}" aria-label="${escHtml(tip)}">${said}</${tag}>` : ''}<button type="button" class="figs-door" title="${escHtml(t('All usage…'))}">${escHtml(t('Usage'))}${UI_ICONS.chevronRight}</button></div>`;
}

const put = (el, html) => { if (el && el.__html !== html) { el.__html = html; el.innerHTML = html; } }, name = (el, words) => { if (el && el.title !== words) { el.title = words; if (el.getAttribute('role') === 'img' || el.tagName === 'BUTTON') el.setAttribute('aria-label', words); } };
/** HOW LONG ITS SENTENCE IS ON ONE LINE WITH «Usage» BESIDE IT, measured once a sentence and a face, when it is on show: where the two have no room the sentence says the same as a card's head does, «13/17 usable» (public/style.css --both) */
function measureStrip(box) {
  const f = box && box.querySelector('.fig'), figs = f && f.parentElement, door = figs && figs.querySelector('.figs-door'); if (!door || !f.getClientRects || !f.getClientRects().length) return; const cs = getComputedStyle(f), face = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if (figs.__face === face) return;   // (in its parts: with figures of one width the whole `font` reads empty)
  const was = f.style.cssText; figs.style.setProperty('--both', '0px'); f.style.cssText = `${was};flex:none;max-width:none;white-space:nowrap`; const says = f.offsetWidth; f.style.cssText = was; if (!says) return; figs.__face = face;
  figs.style.setProperty('--both', `${says + door.offsetWidth + 13}px`);
}
/** draws the strip and the figures of each key. `rows` = the rows of the cards, `machine` as above */
export function drawMoney(box, app, { now = Date.now(), rows = [], lines = [], machine = null, at: place = '', asks = 0, out = 0 } = {}) {
  put(box, stripHtml(lines, { name: place, asks, out })); measureStrip(box);
  const st = (app._acctMoney || {}).st, d = (app._acctSplit || {})[machineKey(machine)] || {}, byId = new Map(accountsOf(app).map((a) => [a.id, a]));
  /** the key that a row is, or null: a subscription, a pool, a computer's own sign-in */
  const keyOf = (row) => { const a = byId.get(row.dataset.id); return row.dataset.provider || (row.dataset.machine === undefined && a && a.type === 'api' && !a.pooled ? a.id : null); };
  for (const row of rows) {
    const at = row.querySelector('.acct-paid'), id = keyOf(row); if (!at) continue;
    const m = !id || !st || !st.clock ? null : machine === null ? moneyOf(st.got, id) : d.week && d.today ? { week: sumSplit(d.week, id), today: sumSplit(d.today, id) } : null, v = m && rowFigures(m, machine === null ? st : { ...st, clock: d.clock || st.clock, got: d.got || st.got }, now); row.__money = v ? v.title : '';
    const who = row.querySelector('.acct-key-name'); if (who) { who.__words ??= who.title; name(who, [who.__words, row.__money, row.__soon].filter(Boolean).join(' · ')); }   // (a folded line has room for one of the two: its name tells both, under a pointer)
    put(at, v ? `<span><b>${escHtml(v.week)}</b><i>${escHtml(t('7 days'))}</i></span>${v.today ? `<span><b>${escHtml(v.today)}</b><i>${escHtml(v.day || t('Today'))}</i></span>` : ''}` : ''); name(at, row.__money);
    for (const x of row.querySelectorAll('[data-shared-on]')) { const r = ((d.week || {})[x.dataset.sharedOn] || {})[x.dataset.sharedOf], w = r && st ? figure(r, d.got.week) : ''; x.dataset.usd = w; name(x, [x.dataset.words, w ? t('7 days {usd}', { usd: w }) : ''].filter(Boolean).join(' · ')); }   // (a key that several programs share: what each of them spent)
  }
}
