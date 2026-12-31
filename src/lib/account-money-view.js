// THE FIGURES OF THE PAGE, drawn (row B-6631): over the cards one short strip — how many subscriptions can serve, the last seven days, what its keys were billed of them, the days as bars, today — and in each row its seven days in bars and
// two sums, under two words that stand once in each program's head («7 days», «today»), with the program's own sums where there is room. FIGURES AND ICONS: what each of them means is its tooltip. A row's sums are all of its account, a program's the
// sum of its rows. WHAT WENT THROUGH A POOL (the ledger knows it) is at the head of its «…»: on its line it read as the sum of its members, and it never is. With one machine chosen
// each of them is what was used there: the ledger keeps the machine of every row. The money and its words are src/lib/account-money.js's, who can serve src/lib/account-lines.js's.
// Asked once when the tab comes on show with no figures here, and when a person opens it or presses a refresh, at most once a minute; never by a clock, and not in a page that nobody sees: one that draws
// itself again shows what it has, with the time it was counted.
import { t } from './i18n.js';
import { escHtml, fetchJson } from './utils.js';
import { billingRow } from './agent-meta.js';
import { UI_ICONS } from './icons.js';
import { canServe } from './account-lines.js';
import { addRows, dayGone, dayWords, daysOf, figure, ledgerKeys, money, moneyFacts, moneyOf, readMoney, rowFigures, splitOf, sumSplit } from './account-money.js';

const KEEP_MS = 60e3;
const accountsOf = (app) => ((app._accounts || {}).accounts) || [];
/** the accounts of the list that are this computer's own sign-ins, by the ledger's two keys */
const ownOf = (app) => ({ claudeIs: (app._usageGlobal || {}).accountId || null, codexIs: (app._usageCodexGlobal || {}).accountId || null });

/** Asks the ledger, unless the figures are young or this is the page drawing itself again (`byItself`: only where none are here); a ledger that was still loading is asked again once its time has come, newest usage
 *  that was still on its way once a minute. `press`:
 *  a person's refresh */
export function askMoney(app, { byItself = false, press = false, alive = () => true, draw = () => { }, now = Date.now(), ask = fetchJson, hidden = () => document.hidden === true } = {}) {
  const m = app._acctMoney || (app._acctMoney = { at: 0, st: null, busy: null }), old = now - m.at >= KEEP_MS, due = m.st && ((m.st.loading && now >= m.st.loading.nextTryAt) || (m.st.reading && old));
  if (m.busy || (!press && !due && m.st && (m.st.whole || m.st.failed || m.st.cut || m.st.loading) && (byItself || (!m.st.failed && !m.st.cut && !old)))) return m.busy;
  if (!press && hidden()) return null;
  const had = m.st; m.at = now;
  // (figures that are here stay until better ones are: a round that fails, or that is cut short of a whole one, leaves them and is said)
  const kept = (st) => (st.clock ? !st.whole && had && had.whole : had && had.clock), take = (st) => { m.st = kept(st) ? { ...had, failed: st.failed || st.cut, loading: st.loading, reading: false } : { ...st, got: { ...st.got } }; };
  m.busy = readMoney({ ask, at: now, alive, step: (st) => { if (!kept(st)) take(st); draw(); } })
    .then((st) => { if (st) take(st); }, (e) => { take({ at: now, clock: null, got: {}, whole: false, reading: false, cut: null, loading: null, failed: String((e && e.message) || e) }); }).then(() => { m.busy = null; draw(); });
  return m.busy;
}

/** …and with each count of the money, by one machine or by all (`machine`: null = all, '' = the one VibeSpace runs on): the days of fourteen days, and what each program used of each account in seven days and today.
 *  An answer that lacks one of them leaves its bars, or its figure, out */
const machineKey = (machine) => (machine === null ? 'all' : machine || 'local');
export function askDays(app, { machine = null, alive = () => true, draw = () => { }, ask = fetchJson } = {}) {
  const st = (app._acctMoney || {}).st, all = app._acctDays || (app._acctDays = {}), k = machineKey(machine), d = all[k] || {}; if (!st || !st.clock || !st.got.before || !st.got.today || d.of === st.at || d.busy === st.at) return;
  all[k] = { ...d, busy: st.at };
  const of = (from, cross) => ask(`/api/usage-stats?from=${from}&to=${st.got.today.to}&pivot=${cross}${machine === null ? '' : `&host=${encodeURIComponent(k)}`}&early=1`).catch(() => null);
  Promise.all([of(st.got.before.from, 'day:account'), of(st.got.week.from, 'backend:account'), of(st.got.today.from, 'backend:account')]).then(([days, week, today]) => { if (!alive()) return; all[k] = { of: st.at, days: daysOf(days, st.clock.today.day), week: splitOf(week), today: splitOf(today) }; draw(); });
}

/** days as bars: the last one is today, `pale` of them stand before the seven that are summed up; a day without use is a thin line, so a row always shows its seven */
const barsHtml = (values, days, top, pale = 0) => values.map((v, i) => `<i${i < pale || !(v > 0) ? ` class="${[i < pale ? 'is-before' : '', v > 0 ? '' : 'is-nil'].filter(Boolean).join(' ')}"` : ''} style="height:${v > 0 ? Math.max(12, Math.round((v / top) * 100)) : 0}%" title="${escHtml(dayWords(days[i], v))}"></i>`).join('');
/** what a person reads of the money: the facts, and what is said where there are none */
function moneyNow(app, now) {
  const st = (app._acctMoney || {}).st, all = accountsOf(app); if (!st) return { f: null, said: (app._acctMoney || {}).busy ? t('Reading what was used…') : '' };
  return { st, f: moneyFacts(st, { now, own: ownOf(app), keys: [...new Map(all.filter((a) => a && a.type !== 'subscription' && !a.pooled).map((a) => [a.id, a])).values()] }),
    said: st.loading ? t('The records of what was used are still being loaded. The figures come by themselves.') : st.failed ? t('What was used could not be read: {why}', { why: st.failed }) : '' };
}
const OPENS = 'data-opens type="button" tabindex="-1"';   // (each sum is a press of its own for a finger, which else lands on the nearest one; for the keys the arrow is the one stop)
const fig = (cls, title, inside, press = '') => { const tag = press ? 'button' : 'span'; return `<${tag} class="fig ${cls}"${press ? ' ' + press + ` aria-label="${escHtml(title)}"` : ''} title="${escHtml(title)}">${inside}</${tag}>`; };
/** an estimate, said by its sign */
const about = (usd) => (/^\$(?!0$)/.test(usd || '') ? '≈' + usd : usd || '');
/** THE STRIP over the cards, '' where there is nothing to tell. `lines`: the facts of the subscriptions on this page · `crown`, `key`: the icons of a subscription and of a key · `asks`: how many lines the first figure leads to, `out` of them those that cannot serve now: then it is a press that goes to them, one after the other (`data-need`).
 *  «≈» before the seven days: an estimate at list prices, no bill (the sign that an estimate has in the rings); what the keys were billed is exact, and stands in brackets behind the sum that it is a part of */
export function headHtml(app, lines, { now = Date.now(), machine = null, crown = '', key = '', name = '', away = false, asks = 0, out = 0 } = {}) {
  const { st, f, said } = moneyNow(app, now), n = lines.length, by = (s) => lines.filter((l) => l.state === s).length, full = by('full'), gone = by('signin'), none = by('unread'), ok = lines.filter(canServe).length, blind = lines.filter((l) => l.state === 'unread' && canServe(l)).length, d = (app._acctDays || {})[machineKey(machine)], parts = [], where = name ? `${name} · ` : '';
  const ran = lines.filter((l) => l.state === 'signin' && l.code === 'lapsed').length;   // (a subscription that has run out is no sign-in that is over)
  if (n) parts.push(fig(asks ? 'is-subs is-press' : 'is-subs', where + [blind ? t('{ok} of {n} subscriptions can serve now, {none} of them not read yet', { ok, n, none: blind }) : t('{ok} of {n} subscriptions can serve now', { ok, n }), full ? t('{n} used up', { n: full }) : '', gone - ran ? t('{n} to sign in', { n: gone - ran }) : '', ran ? t('{n} not active', { n: ran }) : '', none - blind ? t('{n} of doubtful usage', { n: none - blind }) : '', !asks ? '' : !out ? t('a press shows the next of these lines ({n})', { n: asks }) : asks > out ? t('a press goes from one to the next: the {n} that cannot, then the {m} that wait for you', { n: out, m: asks - out }) : t('a press goes from one to the next of the {n} that cannot', { n: out })].filter(Boolean).join(' · '), `${crown}<b>${ok}</b><small>/${n}</small>`, asks ? 'data-need type="button"' : ''));
  const sum = machine === null ? null : d && d.week ? { week: figure(sumSplit(d.week, Object.values(d.week).flatMap((c) => Object.keys(c)).filter((k, i, x) => x.indexOf(k) === i)), st.got.week), today: figure(sumSplit(d.today, Object.values(d.today || {}).flatMap((c) => Object.keys(c)).filter((k, i, x) => x.indexOf(k) === i)), st.got.today) } : { week: '', today: '' };
  if (f && !f.empty && (!sum || (sum.week && !(away && sum.week === '$0')))) {   // (nothing is known of a machine that does not answer and of which nothing was counted: no «$0»)
    const est = t('an estimate at list prices, not a bill'), when = f.notes.slice(f.lacks).join(' ');
    parts.push(fig('is-week', where + [f.day ? t('7 days until {day}', { day: f.day }) : t('Last 7 days'), sum ? '' : f.week.than, est, when].filter(Boolean).join(' · '), `<i>${escHtml(t('7 days'))}</i><b>${escHtml(about(sum ? sum.week : f.week.usd))}</b>`, OPENS));
    // WHAT KEYS WERE BILLED in the same seven days, a part of the sum before it, right behind it and with the icon that a key has in the rows. THE COIN is another thing: what an account spends past its plan, in its own row, for its vendor's month
    const ids = accountsOf(app).filter((a) => a && a.type !== 'subscription' && !a.pooled).map((a) => a.id), keys = machine === null ? f.billed : d && d.week ? ((k) => (k.requests ? { cost: k.cost, n: ids.filter((id) => sumSplit(d.week, [id]).requests).length } : null))(sumSplit(d.week, [...new Set(ids)])) : null;
    if (keys && keys.cost > 0) parts.push(fig('is-paid', where + t('of it {n} keys, paid by use: {usd}', { n: keys.n, usd: money(keys.cost) }), `<i>(</i>${key}<b>${escHtml(money(keys.cost))}</b><i>)</i>`, OPENS));
    if (d && d.days) parts.push(`<span class="acct-days is-big">${barsHtml(d.days.all, d.days.days, Math.max(1, ...d.days.all), 7)}</span>`);
    parts.push(fig('is-today', where + [sum ? '' : f.today.than, est].filter(Boolean).join(' · '), `<i>${escHtml(f.day || t('Today'))}</i><b>${escHtml(sum ? sum.today : f.today.usd)}</b>`, OPENS));
  }
  const lacks = [said, ...(f ? f.notes.slice(0, f.lacks) : [])].filter(Boolean).join(' '); if (lacks) parts.push(fig('is-lack', lacks, UI_ICONS.alert));
  const heard = parts.filter((p) => /^<(span|button) class="fig/.test(p)).map((p) => (/fig is-(week|today)/.test(p) ? p.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : p.match(/ title="([^"]*)"/)[1].split(' · ')[name ? 1 : 0])).join('; ');   // (what a reader hears of the strip: its figures, then where the press goes)
  return parts.length ? `<div class="figs acct-money-all">${parts.join('')}<button type="button" class="figs-door" title="${escHtml(t('All usage…'))}" aria-label="${heard}; ${escHtml(t('All usage…'))}">${UI_ICONS.chevronRight}</button></div>` : '';   // (the whole strip opens the Usage window but for its first figure; the arrow is the same press for the keys)
}

const put = (el, html) => { if (el && el.__html !== html) { el.__html = html; el.innerHTML = html; } }, name = (el, words) => { if (el && el.title !== words) { el.title = words; if (el.getAttribute('role') === 'img' || el.tagName === 'BUTTON') el.setAttribute('aria-label', words); } };
/** draws the strip, the figures of each row and each program's own. `rows` = the rows of the cards, `cards` = the programs' cards, `machine` as above.
 *  A ROW'S TWO FIGURES stand under the two words of their card's head: seven days, then today (or the date of that day, once it is over) */
export function drawMoney(box, app, { now = Date.now(), rows = [], cards = [], lines = [], machine = null, crown = '', key: keyIcon = '', at: place = '', away = false, asks = 0, out = 0 } = {}) {
  const html = headHtml(app, lines, { now, machine, crown, key: keyIcon, name: place, away, asks, out }); box.hidden = !html; put(box, html);
  const st = (app._acctMoney || {}).st, d = (app._acctDays || {})[machineKey(machine)] || {}, byId = new Map(accountsOf(app).map((a) => [a.id, a])), own = ownOf(app);
  /** whose keys of the ledger a row is */
  const keysOf = (row) => { const m = row.dataset.machine, k = row.closest('.prog-card')?.dataset.program, its = billingRow(k).globalUsageKey || '__global__'; return m === undefined ? ledgerKeys(row.dataset.id || row.dataset.provider, machine === null || machine === '' ? own : {}) : m ? [m] : { __global__: own.claudeIs, __global_codex__: own.codexIs }[its] ? [] : [its]; };
  const used = (row) => {
    if (row.__facts && row.__facts.own && (!row.__facts.own.in || row.__facts.own.same)) return null;   // (nobody signed in there · the figures stand on the row of the account that it is)
    const id = row.dataset.id || row.dataset.provider, key = row.closest('.prog-card')?.dataset.program || null; if (!st || !st.got.today || (key && !billingRow(key).usage)) return null;
    if (row.dataset.pooled) return machine ? null : moneyOf(st.got, id, { pooled: true });
    if (machine === null && row.dataset.machine === undefined) {   // …and what ran on it as the sign-in of another machine, where the ledger can tell the programs of that machine apart
      const m = moneyOf(st.got, id, own), there = ((row.__facts && row.__facts.ownOn) || []).filter(Boolean); return m && there.length && d.week && d.today ? { week: addRows([m.week, sumSplit(d.week, there, key)]), today: addRows([m.today, sumSplit(d.today, there, key)]) } : m;
    }
    const ks = [...keysOf(row), ...((row.__facts && row.__facts.ownOn) || []).filter((x) => x && (machine === null || x === machine))]; return ks.length && d.week && d.today ? { week: sumSplit(d.week, ks, key), today: sumSplit(d.today, ks, key) } : null;
  };
  const its = rows.map((row) => ({ row, own: !(row.__facts && row.__facts.own && (!row.__facts.own.in || row.__facts.own.same)), m: used(row), card: row.closest('.prog-card') })), tops = new Map();   // the bars of all accounts of one card share one scale
  for (const x of its) { const by = (d.days || {}).by || {}, got = !x.own || x.row.dataset.pooled || (x.row.dataset.machine && its.filter((y) => y.row.dataset.machine === x.row.dataset.machine && y.m && y.m.week.requests).length > 1) ? [] : keysOf(x.row).map((k) => by[k]).filter(Boolean); x.days = got.length ? got.reduce((s, y) => s.map((n, i) => n + y[i + 7]), new Array(7).fill(0)) : null; if (x.days) tops.set(x.card, Math.max(tops.get(x.card) || 0, ...x.days)); }   // (two programs of one machine's own sign-ins share a key of the ledger: their days cannot be told apart)
  for (const { row, m, card, days } of its) {
    const at = row.querySelector('.acct-money-cell'), bars = row.querySelector('.acct-days'); if (!at) continue;
    const v = m && m.week.requests ? rowFigures(m, st, now) : null, pool = !!row.dataset.pooled; row.__money = !v ? '' : pool ? t('through this pool: {usd}', { usd: v.title }) : v.title;   // (a row that used nothing has no figure)
    const who = row.querySelector('.acct-key-name'); if (who) { who.__words ??= who.title; name(who, [who.__words, row.__money, row.__soon].filter(Boolean).join(' · ')); }   // (a folded line draws no sum: its name tells it, under a pointer)
    if (pool) continue;   // (its sums are at the head of its «…»: on its line they looked like those of its members, and never added up)
    // ui-words: a class of the figure, no words
    put(at, v ? `<b>${escHtml(v.week)}</b><span${m.today.requests ? '' : ' class="is-none"'}>${escHtml(v.today)}</span>` : '');
    name(at, v ? v.title : '');
    const top = tops.get(card) || 0; put(bars, v && days && top > 0 ? barsHtml(days, d.days.days.slice(7), top) : '');   // (a row with a figure has its bars)
  }
  const byUse = (its_) => its_.every((x) => x.row.matches('.acct-provider-row') || ((x.row.__facts || {}).a || {}).type === 'api' || ((x.row.__facts || {}).a || {}).key);   // (keys alone: what they were billed, no estimate)
  for (const card of cards) {
    const at = card.querySelector('.prog-money'), mine = its.filter((x) => x.card === card && !x.row.dataset.pooled && x.m), v = mine.length ? rowFigures({ week: addRows(mine.map((x) => x.m.week)), today: addRows(mine.map((x) => x.m.today)) }, st, now) : null;
    const some = v && mine.some((x) => x.m.week.requests); put(at, some ? `<span class="is-week"><i>${escHtml(t('7 days'))}</i><b>${escHtml(byUse(mine) ? v.week : about(v.week))}</b></span><span><i>${escHtml(dayGone(st, now) || t('Today'))}</i><b>${escHtml(v.today)}</b></span>` : ''); name(at, some ? v.title : '');   // (nothing used: no figure, as in a row, and no word over an empty column)
    for (const x of card.querySelectorAll('[data-shared-on]')) { const row = ((d.week || {})[x.dataset.sharedOn] || {})[x.dataset.sharedOf], w = row ? figure(row, st.got.week) : ''; x.dataset.usd = w; name(x, [x.dataset.words, w ? t('7 days {usd}', { usd: w }) : ''].filter(Boolean).join(' · ')); }   // (a key that several programs share: what each of them spent)
  }
}
