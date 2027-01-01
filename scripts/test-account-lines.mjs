#!/usr/bin/env node
// lane bl-design (row B-6631, 主开发 r19518, the owner: far more about usage on Manage agents): WHAT EACH SUBSCRIPTION CAN DO NOW, in-process.
//   ① A LIMIT IS WHAT WAS READ, and when: never 0 % for one that nobody read; a reset that has come is drawn as reset; one that has not begun stands at nothing and says so; the part that ran here since is added
//     only where it adds something; a model's own limit and a group of models have their names
//   ② THE FULLEST LIMIT, of whatever kind, and WHO CAN SERVE is the pool's verdict without the limits of one family of models alone: the account goes on with the others. One that is full is held by the
//     LAST limit to start over; Google's is full where each of its groups is. A reading in doubt is said so, another account's is none. RED: the copies that look at five hours alone, that name the
//     first limit to come back, that let one model's limit stop the account, that show another account's week
//   ③ OF EACH: no pool and no key among them; this computer's own sign-ins and those of the other machines, each once; the members of a pool, those whose sign-in is over among them
//   ④ WHAT THE CARDS SAY OF IT: «3/6» beside a program and beside a pool, a mark for each member (red: it cannot serve, so the red ones are as many as the figure leaves out), nothing at all while the
//     accounts could not be read. A name is never markup. RED: the copy that counts one nobody read as one that cannot, the copy that counts while the list is held
//   ⑤ A COMING INSTANT in words: today the time alone, within six days with its weekday, else with its date
// Run: node scripts/test-account-lines.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { installPageDom } from './lib/page-dom.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify;
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), at = (rel) => import(pathToFileURL(path.join(REPO, rel)).href), M = mutantCopies('account-lines', REPO);
const LINES = 'src/lib/account-lines.js', VIEW = 'src/lib/account-lines-view.js', src = read(LINES);
const L = await at(LINES), V = await at(VIEW), PT = await at('src/lib/page-time.js'), { estDisplayPair: pair } = await at('src/lib/utils.js'), CARDS = 'src/lib/program-cards.js', cardsSrc = read(CARDS), C = await at(CARDS);
const copy = async (rel, text, tag) => import(pathToFileURL(M.write(rel, text, tag)).href);

const now = Date.UTC(2026, 11, 29, 20, 0), H = 3600e3, D = 24 * H, sec = (ms) => Math.floor((now + ms) / 1000);
const win = (pct, inMs, more = {}) => ({ utilization: pct / 100, ...(inMs === null ? {} : { resetsAt: sec(inMs) }), ...more });
const usage = (five, seven, caps = [], more = {}) => ({ fetchedAt: now - 60e3, ...(five ? { fiveHour: five } : {}), ...(seven ? { sevenDay: seven } : {}), scopedWeekly: caps.map(([name, pct, inMs]) => ({ name, ...win(pct, inMs) })), ...more });
const google = (...groups) => ({ fetchedAt: now - 60e3, limits: groups.map(([name, five, seven]) => ({ limitId: name, name, windows: [{ kind: '5h', usedPct: five[0], resetsAt: sec(five[1]) }, { kind: 'weekly', usedPct: seven[0], resetsAt: sec(seven[1]) }] })) });
const limits = (u, est = null, o = {}) => L.limitsRead(u, est, now, { pair, ...o }), brief = (ls) => ls.map((l) => `${l.kind}${l.name ? `(${l.name})` : ''}${l.group ? `[${l.group}]` : ''} ${l.pct}${l.est === null ? '' : `~${l.est}`}`);

console.log('① a limit is what was read');
ok(J(limits(null)) === '[]' && J(limits({})) === '[]' && J(brief(limits(usage(null, win(40, D))))) === J(['7d 40']), 'one that nobody read is not there, never 0 %', limits(usage(null, win(40, D))));
{
  const [five] = limits(usage(win(97, -2 * H, { }), null));
  ok(five.pct === 0 && five.over === true && five.resetAt === null, 'its reset has come and nothing was read since: drawn as reset, with no time to come', five);
  const fresh = limits(usage(win(0, 5 * H, { state: 'empty' }), win(12, D)))[0]; ok(fresh.kind === '5h' && fresh.pct === 0 && fresh.idle === true && fresh.resetAt === null, 'one that has not begun: wholly unused, and no time at which it starts over', fresh);
  const aged = limits(usage(win(10, H), win(20, D), [], { fetchedAt: now - 5 * H, lanesReadAt: { 'plan:5h': now - 60e3 } })); ok(aged[0].readAt === now - 60e3 && aged[1].readAt === now - 5 * H, 'each is dated by when it was read itself', aged.map((l) => now - l.readAt));
  ok(J(brief(limits(usage(win(20, H), win(40, D)), { fiveHour: { utilization: 0.31 }, sevenDay: { utilization: 0.39 } }))) === J(['5h 20~31', '7d 40']), 'what ran here since is added where it adds something');
  ok(J(brief(limits(usage(null, win(40, D), [['Opus', 71, D]])))) === J(['7d 40', 'cap(Opus) 71']) && L.limitWords(limits(usage(null, null, [['Opus', 71, D]]))[0]) === 'Opus', 'a model\'s own limit has the model\'s name');
  ok(J(brief(limits(google(['Gemini', [10, H], [20, D]], ['Claude and GPT', [90, H], [30, D]]), null, { home: true }))) === J(['5h[Gemini] 10', '7d[Gemini] 20', '5h[Claude and GPT] 90', '7d[Claude and GPT] 30']), 'a group of models has the group\'s name');
}

console.log('② the fullest limit, and the pool\'s verdict');
const line = (Mod, u, o = {}) => Mod.accountLine({ id: 'a', name: 'A', backend: 'claude', type: 'subscription', loggedIn: true, ...(o.a || {}) }, { u, now, pair, ...o });
{
  const seven = line(L, usage(win(30, H), win(62, D), [['Opus', 40, D]])), cap = line(L, usage(win(30, H), win(62, D), [['Opus', 81, D]])), five = line(L, usage(win(70, H), win(62, D)));
  ok(seven.limit.kind === '7d' && cap.limit.name === 'Opus' && five.limit.kind === '5h' && [seven, cap, five].every((l) => l.state === 'serves'), 'the fullest one, of whatever kind', [seven.limit, cap.limit, five.limit]);
  const risen = line(L, usage(win(20, H), win(62, D)), { est: { fiveHour: { utilization: 0.9 } } }); ok(risen.limit.kind === '5h' && L.stands(risen.limit) === 90 && L.figureWords(risen.limit, now) === '≈90%' && L.figureWords(five.limit, now) === '70%', 'where it was used here since: chosen and written by where it stands by now, as «about»', [risen.limit, L.figureWords(risen.limit, now)]);
  const both = usage(win(100, H), win(100, 3 * D)), out = line(L, both), slack = line(L, usage(win(100, H), win(97, 3 * D)));
  ok(out.state === 'full' && out.limit.kind === '7d' && Math.abs(out.limit.resetAt - (now + 3 * D)) < 2000 && slack.limit.kind === '5h' && Math.abs(slack.limit.resetAt - (now + H)) < 2000, 'full in both: held by the last of them to start over; one that is not over the pool\'s bar holds nothing', [out, slack]);
  const states = [[win(30, H), win(62, D)], [win(100, H), win(10, D)], [win(96, H), win(10, D)], [win(95, H), win(10, D)], [win(10, H), win(98, D)], [win(100, -H), win(10, D)]].map(([a, b]) => line(L, usage(a, b)).state);
  ok(J(states) === J(['serves', 'full', 'full', 'serves', 'full', 'serves']), 'full by the pool\'s own bars: five hours over 95 %, seven days over 97 %, and not once the reset has come', states);
  // one family of models used up: the account goes on, and the model is named; a limit whose family nobody knows counts for all
  const opus = usage(win(10, H), win(40, D), [['Opus', 100, 3 * D]]), gone = line(L, opus), strange = line(L, usage(win(10, H), win(40, D), [['Codename seven', 100, 3 * D]]));
  ok(gone.state === 'serves' && gone.limit.name === 'Opus' && gone.room.kind === '7d' && gone.all.find((l) => l.name === 'Opus').spent && strange.state === 'full', 'one model\'s limit is used up: the other models run on; a limit whose model nobody knows stops the account', [gone.state, gone.limit, strange.state]);
  const g = (a, b) => line(L, google(['Gemini', a, [20, D]], ['Claude and GPT', b, [30, 2 * D]]), { home: true, a: { backend: 'antigravity' } }), one = g([100, 2 * H], [40, H]), shut = g([100, 2 * H], [100, H]);
  ok(one.state === 'serves' && one.room.group === 'Claude and GPT' && shut.state === 'full' && shut.limit.group === 'Claude and GPT' && Math.abs(shut.limit.resetAt - (now + H)) < 2000, 'Google: one full group is not the account; both are, and it is back with the first of them', { one, shut });
  const never = line(L, null), away = line(L, usage(win(1, H), win(2, D)), { a: { loggedIn: false } }), token = line(L, usage(win(1, H), win(2, D)), { a: { loggedIn: false, oat: true, loginState: { state: 'oat-only' } } });
  ok(never.state === 'unread' && never.limit === null && away.state === 'signin' && away.code === 'signed-out' && token.state === 'serves', 'never read, signed out, and one that serves by its long-lived token', { never, away, token });
  ok(line(L, null, { a: { loggedIn: null }, signedIn: true }).state === 'unread', 'a sign-in that is not read yet is nobody\'s sign-out');
  const idle = line(L, usage(win(0, null, { state: 'empty' }), win(0, null, { state: 'empty' }))); ok(idle.state === 'serves' && idle.limit.pct === 0 && idle.limit.idle === true, 'read, and nothing has begun: not «not read»', idle);
  const begun = google(['Gemini', [100, 2 * H], [20, D]], ['Claude and GPT', [0, 0], [0, 0]]); for (const w of begun.limits[1].windows) { w.state = 'empty'; delete w.resetsAt; } const half = line(L, begun, { home: true, a: { backend: 'antigravity' } });
  ok(half.state === 'serves' && half.room.group === 'Claude and GPT', 'Google: a group that nobody has begun is one that can serve', half);
  // a reading in doubt
  const gone5 = line(L, { ...usage(win(30, H), win(62, D)), heldFiveHour: { u: 0.9 } }, { held: () => null }); ok(gone5.doubt === null, 'a held figure whose window is over, as the page\'s own rule has it, is no doubt', gone5.doubt);
  const twin = { ...both, windowUnknown: { by: 'same-instant', otherNames: ['B'] } }, theirs = line(L, twin), part = line(L, { ...usage(win(30, H), win(62, D)), heldFiveHour: { u: 0.9 } });
  const outTwin = line(L, twin, { a: { loggedIn: false } });
  ok(theirs.state === 'unread' && theirs.limit === null && theirs.doubt === 'whole' && !L.canServe(theirs) && outTwin.state === 'signin' && part.doubt === 'part' && L.canServe(part), 'a week that is another account\'s is no reading of this one, and nobody counts on it; a figure held in doubt is said', [theirs, part.doubt]);
  const old = line(L, usage(win(30, H), win(62, D), [], { fetchedAt: now - 5 * H })); ok(L.figureWords(old.all[0], now) === '≈30%' && L.figureWords(old.all[1], now) === '62%', 'five hours read five hours ago may have moved, seven days have not: the first is written «≈»', old.all.map((l) => L.figureWords(l, now)));
  const Five = await copy(LINES, anchored(src, "  put('7d', u.sevenDay, est && est.sevenDay, { hard: hardAt('weekly'), readAt: read('plan:7d', u.fetchedAt) });\n", '', 'five hours alone'), 'five-only');
  ok(line(Five, usage(win(30, H), win(62, D))).limit.kind === '5h', 'RED (five hours alone): seven days at 62 % go unsaid');
  const First = await copy(LINES, anchored(src, '(l.resetAt || 0) > (a.resetAt || 0) ? l : a', '(l.resetAt || 0) < (a.resetAt || 0) ? l : a', 'the first to come back'), 'first-back');
  ok(line(First, both).limit.kind === '5h', 'RED (the first limit to come back): the line names one after which nothing starts');
  const Each = await copy(LINES, anchored(src, 'usage: plain, serve:', 'usage: u, serve:', 'each limit stops the account'), 'each-limit'); ok(line(Each, opus).state === 'full', 'RED (one model\'s limit stops the account): it reads as full while its other models run');
  const Twin = await copy(LINES, anchored(src, 'u = whole ? null : read;', 'u = read;', 'another account\'s week'), 'twin-week'); ok(line(Twin, twin).state === 'full', 'RED (another account\'s week): it is shown as this one\'s');
}

console.log('③ of each');
const acc = (id, o = {}) => ({ id, name: id, backend: 'claude', type: 'subscription', loggedIn: true, ...o });
const U = { late: usage(win(100, 4 * H), win(20, D)), soon: usage(win(100, H), win(20, D)), tight: usage(win(83, H), win(20, D)), wide: usage(win(3, H), win(20, 5 * D)), never: null, out: null };
const POOL = { id: 'p', name: 'Main', type: 'subscription', pooled: true, memberOptions: ['tight', 'wide', 'soon'], members: ['tight', 'wide', 'soon', 'out'], current: 'wide' };
const accounts = [POOL, acc('never'), acc('out', { loggedIn: false }), acc('wide'), acc('late'), acc('tight'), acc('soon'), { id: 'k', name: 'a key', type: 'api', backend: 'claude' }], none = () => false;
const app = (o = {}) => ({ _accounts: { accounts }, _accountUsage: Object.fromEntries(Object.entries(U).filter(([, u]) => u)), _usageEstimates: {}, sidebar: { _webuiSessions: [] }, ...o });
{
  const ls = V.linesOf(app(), now, none), own = (o) => V.linesOf(app({ _accounts: { accounts: [acc('wide')] }, ...o }), now, none).map((l) => l.id), OWN = { _usageGlobal: { loggedIn: true }, _rateLimit: U.tight, _usageCodexGlobal: { loggedIn: true }, _codexAccountUsage: { __global_codex__: U.wide } };
  ok(J(ls.map((l) => [l.id, l.state])) === J([['never', 'unread'], ['out', 'signin'], ['wide', 'serves'], ['late', 'full'], ['tight', 'serves'], ['soon', 'full']]), 'each subscription once, with its state; no pool and no key', ls.map((l) => [l.id, l.state]));
  ok(J(own(OWN)) === J(['__global__', '__codex_global__', 'wide']) && V.linesOf(app(OWN), now, none)[0].room.pct === 83, 'this computer\'s own sign-ins are subscriptions too, by their own readings', own(OWN));
  ok(J(own({ _usageGlobal: { loggedIn: true, accountId: 'wide' }, _rateLimit: U.tight, _usageCodexGlobal: { loggedIn: false } })) === J(['wide']), 'not where the same one stands in the list, and none that is signed out');
  const there = { _machineOwn: [{ host: 'h-1', name: 'one', backend: 'claude' }, { host: 'h-1', name: 'one', backend: 'codex' }], _hostOwnUsage: { 'h-1': { ...U.tight, codex: U.wide } } }, far = V.linesOf(app({ _accounts: { accounts: [] }, ...there }), now, none);
  ok(J(far.map((l) => [l.id, l.room.pct])) === J([['h-1:claude', 83], ['h-1:codex', 20]]), 'and those of another machine, each program\'s by its own reading there', far);
  const g = V.linesOf(app({ _accounts: { accounts: [acc('g', { backend: 'antigravity' })] }, _homeAccountUsage: { g: google(['Gemini', [55, H], [20, D]]) } }), now, none)[0]; ok(g.limit.group === 'Gemini' && g.limit.pct === 55, 'an account of Google by its groups', g);
  ok(J(L.memberIdsOf(POOL, accounts)) === J(['tight', 'wide', 'soon', 'out']) && J(L.memberIdsOf({ ...POOL, members: null, memberOptions: [] }, accounts)) === J(['never', 'out', 'wide', 'late', 'tight', 'soon']), 'the members of a pool: those that can be placed now and those the person put there; «all» are all of that program', L.memberIdsOf(POOL, accounts));
}

console.log('④ what the cards say of it');
{
  const dom = installPageDom();
  /** the card of one program with these rows, brought up to date as each poll does */
  const card = (Mod, a) => { const root = dom.document.createElement('div'); dom.document.body.append(root); const list = a._accounts.accounts; root.innerHTML = `<div class="prog-card" data-program="claude"><div class="prog-head"><span class="prog-can"></span></div><div class="acct-list">${list.map((x) => Mod.rowHtml({ id: x.id, icon: '', name: x.name, ...(x.pooled ? { cls: 'acct-pool-row', data: ' data-pooled="1"', after: Mod.poolCanHtml(), cell: Mod.poolUsesSlot() } : {}) })).join('')}</div></div>`;
    Mod.drawProgramFacts(a, { unread: none, held: () => null, now, root }); return { all: root.querySelector('.prog-can').textContent, tip: root.querySelector('.prog-can').title, pool: root.querySelector('.acct-pool-can')?.textContent, poolTip: root.querySelector('.acct-pool-can')?.title, now: root.querySelectorAll('.pool-now').map((x) => [x.textContent, x.dataset.go || '', x.title]), html: root.innerHTML }; };
  const got = card(C, app());
  ok(got.all === '3/6\u00a0usable' && got.tip === '3 of 6 subscriptions can serve now' && got.pool === '2/4\u00a0usable' && got.poolTip === '2 of its 4 accounts can serve now', 'how many can serve, beside the program and beside its pool: one that was never read counts as one that can (nothing speaks against it), one that is full or signed out does not', [got.all, got.tip, got.pool, got.poolTip]);
  ok(J(got.now) === J([['in use: wide', 'wide', 'wide · new conversations start here']]), 'a pool\'s line names the one that it uses now, and a press leads to its row: no mark stands for the others (how many can serve is said beside its name, each member\'s limits in its own row)', got.now);
  const evil = card(C, app({ _accounts: { accounts: [{ ...POOL, name: '<b>p', current: 'wide' }, acc('wide', { name: '<img src=x onerror=1>' })] } })); ok(!/<img|<b>p/.test(evil.html) && evil.html.includes('&lt;img'), 'a name is never markup', evil.html.slice(0, 300));
  const held = card(C, app({ _accounts: { accounts, held: { code: 'torn bytes' } } })), soon = card(C, app({ _accounts: { accounts: [], answered: false }, _usageGlobal: { loggedIn: true } }));
  ok(held.all === '' && held.now.length === 0 && soon.all === '', 'the list of accounts could not be read, or is not here yet: nothing is counted', [held.all, soon.all]);
  const Never = await copy(CARDS, anchored(cardsSrc, "ok = its.filter(canServe).length;\n    say(can, n ?", "ok = its.filter((l) => l.state === 'serves').length;\n    say(can, n ?", 'never read is «cannot»'), 'never-cannot'); ok(card(Never, app()).all === '2/6\u00a0usable', 'RED (never read counted as «cannot»): a new account reads as one that does not work');
  const Blind = await copy(CARDS, anchored(cardsSrc, 'const list = app._accounts || {}, blind = list.held ||', 'const list = app._accounts || {}, blind = false && list.held ||', 'counted while it is held'), 'counts-blind'); ok(card(Blind, app({ _accounts: { accounts, held: { code: 'torn bytes' } } })).all === '3/6\u00a0usable', 'RED (counted while the list is held): it says how many can serve of a list that nobody could read');
  // WHAT A FOLDED LINE SAYS BESIDE ITS SMALL RINGS (fresh readers, 01-01: bare times, and a hundred in two colours, told nobody what was used up), and what stands once over a card's rings and its keys
  const ring = (w, cls, { name = '', fig = '', at = 0, eta = '' } = {}) => `<span class="acct-donut-col${cls}" data-w="${w}"><span class="acct-donut-fig" title="tip ${w}"><span class="acct-donut-top">${name ? `<b class="acct-donut-name">${name}</b>` : ''}<b class="acct-donut-pct">${fig}</b></span>${eta ? `<span class="acct-donut-eta" data-at="${at}">${eta}</span>` : ''}</span></span>`, group = (g) => `<span class="acct-ring-group">${g}</span>`;
  const CELLS = { whole: ring('5h', ' is-out', { at: now + H, eta: '1h' }) + ring('7d', ' is-out', { at: now + 22 * H, eta: '22h' }) + ring('cap', ' is-spent', { name: 'Fable', at: now + 40 * H, eta: '40h' }), model: ring('5h', '') + ring('7d', ' is-high', { at: now + H, eta: '1h' }) + ring('cap', ' is-spent', { name: 'Fable' }), google: ring('5h', ' is-spent') + ring('7d', '') + group('Gemini') + ring('5h', '') + ring('7d', '') + group('Claude / GPT'), fine: ring('5h', '') + ring('7d', ' is-high', { at: now + H, eta: '1h' }), pays: ring('7d', ' is-out', { at: now + 22 * H, eta: '22h' }) };
  const folded = (Mod) => { const root = dom.document.createElement('div'); dom.document.body.append(root); root.innerHTML = `<div class="prog-card" data-program="claude"><div class="prog-head"><span class="prog-can"></span></div><div class="acct-list">${Mod.rosterHtml(Object.keys(CELLS).map((id) => ({ a: { id, type: 'subscription', name: id }, html: Mod.rowHtml({ id, icon: '', name: id, cell: CELLS[id], words: id === 'pays' ? '<span class="credits-chip" data-credits="inUse"></span>' : id === 'model' ? '<span class="acct-reset-chip">1 reset</span><button class="acct-reset-use"></button>' : '' }) })).concat({ a: { id: 'key', type: 'api', name: 'key' }, html: Mod.rowHtml({ id: 'key', icon: '', name: 'key' }) }))}</div></div>`;
    Mod.drawProgramFacts({ _accounts: { accounts: [] } }, { unread: none, held: () => null, now, root }); return { says: Object.fromEntries(Object.keys(CELLS).map((id) => [id, root.querySelectorAll(`.acct-key-row[data-id="${id}"] .acct-back`).map((x) => x.textContent).join('|')])), signs: Object.fromEntries(['pays', 'model'].map((id) => [id, root.querySelectorAll(`.acct-key-row[data-id="${id}"] .acct-flag`).map((x) => x.textContent).join('|')])), over: root.querySelectorAll('.acct-over').map((x) => `${x.parentElement.className}: ${x.querySelector('b').textContent} | ${x.querySelectorAll('.acct-over-figs, .acct-cols > i').map((i) => i.textContent).join(' ')}`) }; };
  const fold = folded(C);
  ok(J(fold.says) === J({ whole: '22h to reset', model: 'Fable used up', google: 'Gemini used up', fine: '', pays: '' }), 'a folded line: the time its whole account waits for, with what it is the time of; of one model alone its name and «used up», and no time; nothing where nothing is used up, nor where it goes on paid by use', fold.says);
  ok(J(fold.signs) === J({ pays: 'paying', model: 'Reset early, 1 left' }) && J(fold.over) === J(['acct-group is-subs: Subscriptions | used · until it starts over used 5h 7d Model', 'acct-group is-keys: Paid by use | spent']), 'the stored reset says what a press does, and how many are left; what a group of rows is stands once over it, over the subscriptions what their figures are as well', fold);
  const Bare = await copy(CARDS, anchored(cardsSrc, "const [a, z] = t('{left} to reset', { left: '\\u0001' }).split('\\u0001');", "const [a, z] = ['', ''];", 'a bare time'), 'back-bare'), Time = await copy(CARDS, anchored(cardsSrc, "(signs.some((x) => x.f === 'coin') ? '' : backHtml(row))", 'backHtml(row)', 'a time beside what is paid'), 'back-paying'); ok(folded(Bare).says.whole === '22h' && folded(Time).says.pays === '22h to reset', 'RED twice: a time alone, which was read as the life of a sign-in; and one beside an account that goes on', [folded(Bare).says, folded(Time).says]);
  // A POOL BEHIND AN ACCOUNT'S NAME IS ITS NAME, in its colour: its sign alone was read as a heart. Which account it is on is the tooltip, and a word in the pool's own line
  const inPool = (current) => C.poolMarksHtml({ id: 'wide' }, [{ ...POOL, name: 'Day <b>', current }], accounts, new Map([[POOL.id, 'var(--blue)']])); ok(/><span>Day &lt;b&gt;<\/span><\/button>/.test(inPool('wide')) && !/<svg/.test(inPool('wide')) && /--hue:var\(--blue\)/.test(inPool('wide')) && /start here/.test(inPool('wide')) && !/start here/.test(inPool('tight')), 'a pool behind an account\'s name is its name', [inPool('wide'), inPool('tight')]);
  const headOf = (Mod) => { const box = dom.document.createElement('div'); box.innerHTML = Mod.rowHtml({ id: 'wide', name: 'Wide', after: inPool('wide') }); const row = box.querySelector('.acct-key-row'); row.__facts = { a: { id: 'wide' } }; return (Mod.rowHeadHtml(row, now).match(/Day &lt;b&gt;/g) || []).length; }, Twice = await copy(CARDS, anchored(cardsSrc, '${x.innerHTML}</span>`)', '${x.innerHTML}${esc(x.textContent)}</span>`)', 'the name again beside itself'), 'pool-twice'); ok(headOf(C) === 1 && headOf(Twice) === 2, 'and it stands once in the head of the account\'s «…». RED CONTROL (its sign and its name, and the sign is the name now): twice', [headOf(C), headOf(Twice)]);
  dom.restore();
}

console.log('⑤ a coming instant');
{
  const noon = (d) => new Date(2026, 5, 10 + d, 12, 0).getTime(), n = noon(0), wd = (ms) => new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(ms)), say = (ms) => PT.dayAndTime(ms, { now: n });
  ok(say(n + 2 * H) === PT.stampAt(n + 2 * H, { words: true, now: n }) && !say(n + 2 * H).includes(wd(n)), 'today: the time alone', say(n + 2 * H));
  ok(say(noon(2)).endsWith(PT.clockOf(noon(2))) && say(noon(2)).length > PT.clockOf(noon(2)).length && say(noon(2)) !== say(noon(3)), 'within six days: its weekday and the time', [say(noon(2)), say(noon(3))]);
  const morrow = (ms, now = n) => PT.dayAndTime(ms, { now, tomorrow: (x) => `tomorrow ${x}` }), at = (d, h, m) => new Date(2026, 5, 10 + d, h, m).getTime();
  ok(morrow(at(1, 0, 5)) === `tomorrow ${PT.clockOf(at(1, 0, 5))}` && morrow(at(1, 23, 50), at(0, 0, 10)) === `tomorrow ${PT.clockOf(at(1, 23, 50))}` && morrow(at(0, 23, 50)) === PT.clockOf(at(0, 23, 50)) && morrow(at(2, 0, 5), at(0, 23, 50)) === say(at(2, 0, 5)) && say(noon(1)).includes(wd(noon(1))), 'the day after today in the word that the caller has for it, by the calendar: from the first minute to the last; the day behind it has its weekday; who hands no word gets the weekday', [morrow(at(1, 0, 5)), morrow(at(0, 23, 50)), morrow(at(2, 0, 5), at(0, 23, 50))]);
  ok(say(noon(9)) === PT.stampAt(noon(9), { words: true, now: n }) && say(noon(-2)) === PT.stampAt(noon(-2), { words: true, now: n }) && say(null) === '', 'further, or behind us: its date', [say(noon(9)), say(noon(-2))]);
}
report();
