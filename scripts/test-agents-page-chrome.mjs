#!/usr/bin/env node
// row B-6631 — MANAGE AGENTS ON A REAL HUB, PRESSED AS A PERSON PRESSES IT: the contents of the sample that the owner accepted (2026-12-30), laid into a scratch hub's own stores; three computers of one kind, stand-in programs. What each press did
// is read in the hub's own files, and what the page then says must be that. (Every one of the page's 104 functions was walked so once; these are the main ones, and those that were wrong then.)
//   ① the page: every account once, the sums of the ledger, the two whose limits come back soonest; from the narrowest side panel to the window nothing is cut off at the side, and more room never shows fewer accounts; a phone too
//   ② a note, written in its line; ten letters a second while the hub draws the page anew: none is lost, nor a word that is being composed   ③ the default: an account at one press; a key paid by use only after the question that says so   ④ a pool begins empty and is of no use; «Put it into…» puts one in; one is taken out; it is taken apart
//   ⑤ a sign-in: a closed card leaves nothing, a finished one is an account   ⑥ a long-lived token: of a wrong form it is refused in the form; an account that has one can be used on the other computers
//   ⑦ an install that failed is begun anew, with three computers on show   ⑧ a stored reset, used: the line follows at once   ⑨ a subscription that ran out, asked again   ⑩ who runs on an account now: a press names them, a name leads to the chat
//   ⑪ an account is removed after a question, a key too   ⑬ WHERE NEW CONVERSATIONS GO ON A KEY PAID BY USE: one that exists stays where it was, a wake moves none, the bar offers that key last and says what it costs, New Session on another computer has that computer's
//   models   ⑭ a pool is taken apart under a conversation: it keeps its sign-in   ⑮ by the keys: the small window of a program   ⑫ no address beyond this computer was asked, the page made no error, nothing runs on
// No agent program is started (scripts/lib/agents-page-world.mjs, under VS_NO_REAL_CLI). Run: node scripts/test-agents-page-chrome.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ONBOARDED_SOURCE } from './scratch.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { checker } from './lib/check.mjs';
import { stand } from './lib/agents-page-world.mjs';

void ONBOARDED_SOURCE;   // (the harness lays it before each page: test-architecture §47)
armWatchdog({ capMs: 420e3, exit: (c) => process.exit(c) });
const { ok, report, counts } = checker(), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const X = await stand('agents-page'), { ids, api } = X;
const stored = () => JSON.parse(fs.readFileSync(path.join(X.data, 'accounts.json'), 'utf8')), rec = (k) => stored().accounts.find((a) => a.id === (ids[k] || k)) || null, named = (n) => stored().accounts.find((a) => a.name === n) || null, listed = async (k) => (await api('GET', '/api/accounts')).accounts.find((a) => a.id === ids[k]);
const reading = (k) => JSON.parse(fs.readFileSync(path.join(X.data, 'usage-cache', ids[k] + '.json'), 'utf8')), errors = [];
/** the hub's own socket, as a page opens it → { say(message), got: every answer, close() } */
const socket = async () => { const WS = createRequire(import.meta.url)('ws'), ws = new WS(X.W.BASE.replace('http', 'ws') + '/ws'), got = []; ws.on('message', (d) => { try { got.push(JSON.parse(String(d))); } catch { } }); await new Promise((r, no) => { ws.on('open', r); ws.on('error', no); }); return { got, say: (m) => ws.send(J(m)), close: () => ws.close() }; };
/** one part of the walk: what throws in it is its own red, and the next part begins on a clean page */
let A = null; const part = async (title, f) => { console.log(title); try { await f(); } catch (e) { ok(false, `${title.slice(0, 60)} … ended early`, String((e && e.message) || e).slice(0, 600)); } if (A) await A.clear().catch(() => { }); };
try {
  for (const [name, o] of [['登录页重做', { accountId: ids['pool-main'] }], ['论文复现', { accountId: ids['sub-lab'] }], ['训练日志分析', { accountId: ids['sub-night'], hostId: X.gpu.id, cwd: X.gpu.home }]]) { const f = await X.converse({ sessionName: name, ...o }, { say: 'hello' }); if (!f || f.type !== 'created') throw new Error(`the conversation «${name}» did not begin: ${J(f).slice(0, 300)}`); }
  const mine = Object.keys(ids).filter((k) => !/^pv-/.test(k)), keys = Object.keys(ids).filter((k) => /^pv-/.test(k));

  await part('① the page', async () => {
    A = await X.hands(); await A.window(); const n = await A.ev(`(() => { const o = {}; for (const r of ${A.seen('.agents-dialog-body .acct-key-row[data-id]')}) o[r.dataset.id] = (o[r.dataset.id] || 0) + 1; return o; })()`), figs = await A.text(`${A.seen('.figs')}[0]`), soon = await A.ev(`${A.seen('.agents-dialog-body .acct-key-row.usage-acct-soon')}.map((r) => r.dataset.id)`);
    ok(mine.every((k) => n[ids[k]] === 1) && !!await A.ev(`${keys.map((k) => `!!(${A.ROW(k)})`).join(' && ')}`), 'every account, pool and key of the hub stands on the page, once', { missing: mine.filter((k) => n[ids[k]] !== 1) });
    ok(/13\s*\/\s*17/.test(figs) && /≈\$2,359/.test(figs) && /\$25\.28/.test(figs), 'the strip has how many can be used now, and the seven days of the ledger: the plans\' worth and what the keys were billed, never one sum', figs);
    ok(soon.length >= 2 && soon.includes(ids['sub-weekend']) && soon.includes(ids['sub-work']), 'the two accounts whose limits come back soonest wear the thin line', { soon: soon.map((x) => Object.keys(ids).find((k) => ids[k] === x)) });
    const drawn = (Q) => Q.ev(`(() => { const b = ${Q.PAGE}, w = b.getBoundingClientRect(), rows = [...b.querySelectorAll('.acct-key-row[data-id], .acct-key-row[data-provider]')].filter((r) => r.getClientRects().length); return { rows: rows.length, over: /auto|scroll/.test(getComputedStyle(b).overflowX) ? Math.max(0, b.scrollWidth - b.clientWidth - 1) : 0, out: [...b.querySelectorAll('*')].filter((e) => { const x = e.getBoundingClientRect(); return x.width && (x.left < w.left - 4 || x.right > w.left + b.clientWidth + 4); }).length, nameless: rows.filter((r) => { const x = r.querySelector('.acct-key-name'); return !x || x.getBoundingClientRect().width < 12; }).length,
      under: [...b.querySelectorAll('.acct-pool-row')].filter((r) => { const x = r.querySelector('.acct-pool-can')?.getBoundingClientRect(), y = r.querySelector('.pool-mark > i')?.getBoundingClientRect(); return x && y && x.width && y.width && x.right > y.left && x.left < y.right && x.bottom > y.top && x.top < y.bottom; }).length }; })()`), at = [];
    const batch = rec('pool-batch').name; await api('PATCH', `/api/accounts/${ids['pool-batch']}`, { name: 'A pool with a very long name that somebody typed in one go, 60' }); await sleep(600);
    for (const [what, o, m] of [['200', { width: 1200, side: 200 }, 'side'], ['260', { width: 1200, side: 260, theme: 'light' }, 'side'], ['380', { width: 1200, side: 380 }, 'side'], ['500', { width: 1200, side: 500 }, 'side'], ['phone 320', { width: 320, height: 800, phone: true }, 'window'], ['phone 390', { width: 390, height: 844, phone: true, theme: 'light' }, 'window']]) { const Q = await X.hands(o); await Q[m](); at.push([what, await drawn(Q)]); errors.push(...(Q.P.errors || [])); await Q.close(); }
    at.push(['window', await drawn(A)]); await api('PATCH', `/api/accounts/${ids['pool-batch']}`, { name: batch }); ok(at.every(([, x]) => x.over === 0 && x.out === 0 && x.nameless === 0 && x.under === 0 && x.rows === at.at(-1)[1].rows), 'in the side panel at 200, 260, 380 and 500, on a phone of 320 and 390 and in the window: the same accounts, each with its name, and nothing over the side, nor a pool\'s figure under the ring behind it, however long its name is', at);
    await A.P.cdp('Page.bringToFront');
  });

  await part('② a note', async () => {
    const was = rec('key-company').note, words = '找财务要的，月底前用完'; await A.press(A.IN(A.ROW('key-company'), '.acct-note')); await sleep(300); await A.fill(words); await A.key('Enter', { vk: 13 });
    ok(!!was && !!await X.until(() => (rec('key-company').note === words ? 1 : null), 8000) && (await A.text(A.ROW('key-company'))).includes(words), 'written in its line, it is in the hub\'s record and on the page', rec('key-company').note);
    // while it is written the hub has the page drawn anew: an account gets another name, again and again, and a conversation begins
    const cdp = (m, p) => A.P.cdp(m, p), names = async (n, ms) => { for (let i = 0; i < n; i++) { await api('PATCH', `/api/accounts/${ids['sub-new']}`, { name: '新开的 ' + i }); await sleep(ms); } }, first = rec('sub-new').name, text = 'paid by the lab until June then ask Zhou 4821 09';
    await A.press(`(${A.IN(A.ROW('sub-team'), '.acct-note')} || ${A.IN(A.ROW('sub-team'), '.acct-note-door')})`).catch(() => A.menuOf('sub-team', '备注')); await sleep(300); await A.ev('document.activeElement?.select?.()'); await A.ev(`(() => { window.__sec = ${A.PAGE}.querySelector('.agents-machine-sec'); window.__gap = 0; const see = () => { if (!${A.PAGE}.querySelector('.agents-machine-sec .acct-key-row')) window.__gap++; if (window.__sec) requestAnimationFrame(see); }; see(); return 1; })()`);
    const others = (async () => { await sleep(600); X.converse({ sessionName: '另一个', accountId: ids['pool-batch'] }); await names(5, 700); })(); for (const ch of text) { await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, text: ch, unmodifiedText: ch }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: ch }); await sleep(90); } await others; await sleep(2600);
    const anew = await A.ev(`(() => { const s = window.__sec, r = { anew: ${A.PAGE}.querySelector('.agents-machine-sec') !== s, gap: window.__gap, on: document.activeElement?.className || '', words: document.activeElement?.value || '' }; window.__sec = null; return r; })()`); await A.key('Enter', { vk: 13 });
    ok(anew.anew && anew.gap === 0 && /acct-note-field/.test(anew.on) && anew.words === text && !!await X.until(() => (rec('sub-team').note === text ? 1 : null), 8000), 'ten letters a second while the page was drawn anew under them: every letter is there, and at no moment was the page without its rows', { anew, note: rec('sub-team').note });
    await sleep(800); await A.press(A.IN(A.ROW('sub-team'), '.acct-note')); await sleep(300); await A.ev('document.activeElement.select()'); await cdp('Input.imeSetComposition', { text: 'xufei', selectionStart: 5, selectionEnd: 5 }); const mid = names(2, 500); await sleep(1500); const composing = await A.ev('document.activeElement.value'); await cdp('Input.imeSetComposition', { text: 'xufeiwen', selectionStart: 8, selectionEnd: 8 }); await cdp('Input.insertText', { text: '续费问财务' }); await mid; const chosen = await A.ev('document.activeElement.value'); await A.key('Enter', { vk: 13 });
    ok(composing === 'xufei' && chosen === '续费问财务' && !!await X.until(() => (rec('sub-team').note === '续费问财务' ? 1 : null), 8000), 'a word that is being composed stays one word', { composing, chosen, note: rec('sub-team').note }); await api('PATCH', `/api/accounts/${ids['sub-new']}`, { name: first });
  });

  await part('③ the default', async () => {
    const d = () => stored().defaultAccountId; ok(d() === ids['pool-main'], 'new conversations start on the pool'); await A.press(A.IN(A.ROW('sub-spare'), '.acct-def'));
    ok(!!await X.until(() => (d() === ids['sub-spare'] ? 1 : null), 8000), 'one press on an account\'s star, and they start there'); await A.clear();
    await A.press(A.IN(A.ROW('pv-deepseek'), '.acct-def')); const q = await X.until(() => A.asked(), 6000), before = J([stored().defaultAccountId, stored().defaults || null, stored().defaultByUse || null]); await A.clear(); await sleep(400);
    ok(!!q && /DeepSeek/.test(q) && /付费|花钱|计费/.test(q) && d() === ids['sub-spare'], 'a key paid by use asks first and says that each conversation costs; closed, nothing has moved', { q, before });
    await A.press(A.IN(A.ROW('pv-deepseek'), '.acct-def')); await X.until(() => A.asked(), 6000); await A.press(`${A.seen('.dialog button')}.filter((b) => !b.matches('.btn-cancel, .dialog-close') && b.textContent.trim()).at(-1)`);
    ok(!!await X.until(async () => (J(await api('GET', '/api/accounts')).includes(`"${ids['pv-deepseek']}"`) && await A.ev(`!!(${A.IN(A.ROW('pv-deepseek'), '.acct-def')}) && (${A.IN(A.ROW('pv-deepseek'), '.acct-def')}).getAttribute('aria-pressed') === 'true'`) ? 1 : null), 8000) && J(stored()).includes(ids['pv-deepseek']), 'by the person\'s own yes it is the default, on the page and in the hub\'s record'); await A.clear();
    await A.press(A.IN(A.ROW('pool-main'), '.acct-def')); ok(!!await X.until(() => (d() === ids['pool-main'] ? 1 : null), 8000), 'and back on the pool');
  });

  await part('④ a pool', async () => {
    await A.add('claude', '新建账号池'); await A.fill('周末班'); await A.press(A.BTN(/^创建/)); const p = await X.until(() => named('周末班'), 8000); ids['pool-new'] = p.id; await sleep(800); await A.clear(); await sleep(600);
    const refused = await X.converse({ sessionName: '没人的池', accountId: p.id }), empty = (await listed('pool-new')).members; ok(J(empty) === '[]' && !await A.ev(`!!(${A.IN(A.ROW('pool-new'), '.acct-def')}) && (${A.IN(A.ROW('pool-new'), '.acct-def')}).getClientRects().length > 0 && !(${A.IN(A.ROW('pool-new'), '.acct-def')}).disabled`) && refused && refused.type !== 'created', 'it begins with nobody in it: no star, and a conversation on it is refused', { members: empty, refused: J(refused).slice(0, 300) });
    await A.menuOf('sub-lab', '放进'); await A.press(A.ITEM('周末班')); ok(!!await X.until(() => (J(rec('pool-new').members) === J([ids['sub-lab']]) ? 1 : null), 8000) && !!await X.until(() => A.ev(`!!(${A.ROW('sub-lab')}).querySelector('.acct-in-pool[data-of="${p.id}"]')`), 8000), '«Put it into…» puts the account in: in the pool\'s record, and its line wears the pool\'s mark', rec('pool-new').members); await A.clear();
    await A.menuOf('sub-new', '放进'); await A.press(A.ITEM('周末班')); await X.until(() => (rec('pool-new').members.length === 2 ? 1 : null), 8000); await A.clear(); await A.menuOf('sub-lab', '从池'); ok(!!await X.until(() => (J(rec('pool-new').members) === J([ids['sub-new']]) ? 1 : null), 8000), 'a second one goes in the same way, and the first is taken out again', rec('pool-new').members); await A.clear();
    await A.menuOf('pool-new', '解散'); await X.until(() => A.asked(), 6000); await A.press(A.BTN('解散')); ok(!!await X.until(() => (rec('pool-new') ? null : 1), 8000) && !!rec('sub-lab'), 'taken apart, the pool is gone and its accounts stay');
  });

  await part('⑤ a sign-in', async () => {
    X.knobs({ browserHere: false }); const n = stored().accounts.length; await A.add('claude', '使用 Claude 登录'); await A.press(A.BTN(/^使用 Claude 登录/)); const mid = await X.until(() => (stored().accounts.length > n ? 1 : null), 10000); await sleep(800); await A.clear();
    ok(!!mid && !!await X.until(() => (stored().accounts.length === n ? 1 : null), 10000), 'its card is closed before anybody signed in: no line is left behind', stored().accounts.length - n);
    X.knobs({ browserHere: true, signInMs: 1200, next: [{ email: 'fresh.one@example.com' }] }); await A.add('claude', '使用 Claude 登录'); await A.press(A.BTN(/^使用 Claude 登录/)); const a = await X.until(async () => { const x = stored().accounts.find((y) => y.email === 'fresh.one@example.com' || (y.type === 'subscription' && !y.signinPending && !Object.values(ids).includes(y.id) && y.backend !== 'codex' && y.backend !== 'antigravity')); return x && fs.existsSync(path.join(X.data, 'subs', x.id, '.credentials.json')) ? x : null; }, 20000);
    if (a) ids['sub-fresh'] = a.id; ok(!!a && !!await X.until(() => A.ev(`!!(${A.ROW('sub-fresh')})`), 10000), 'signed in, the account is in the hub\'s list with its sign-in, and on the page', stored().accounts.at(-1).name);
  });

  await part('⑥ a long-lived token', async () => {
    const n = stored().accounts.length; await A.add('claude', '长期 token'); await A.fill('sk-ant-made-up'); await A.press(A.BTN(/^保存/)); const no = await A.toast('/这不是长期 token/', 5000); ok(!!no && !!await A.asked() && stored().accounts.length === n, 'one of a wrong form is refused where it was pasted: the form stays, nothing was sent', { no, asked: await A.asked() }); await A.clear();
    const v = (await api('GET', `/api/hosts/${X.gpu.id}/accounts-status`)).verdicts || {}, tok = X.P.accounts.filter((a) => a.oat && ids[a.id]).map((a) => a.id), bad = tok.filter((k) => !(v[ids[k]] || {}).usable); ok(tok.length > 0 && bad.length < tok.length, 'an account that has one can be used on a computer where nobody signed it in', { tok, said: Object.fromEntries(tok.map((k) => [k, v[ids[k]]])) });
  });

  await part('⑦ an install', async () => {
    X.knobs({ installFails: true, installMs: 600 }); const here = async () => { await A.press(`${A.CARD('opencode')}.querySelector('.prog-install')`); await sleep(500); const b = `${A.seen('.prog-pop .prog-pop-row')}.find((r) => r.textContent.includes('工作站'))`; if (await A.ev(`!!(${b})`)) await A.press(`[...(${b}).querySelectorAll('button')].find((x) => /安装/.test(x.title + x.textContent))`); };
    await here(); const gone = await X.until(async () => (/还没找到/.test(await A.text(A.CARD('opencode')) || '') ? 1 : null), 60000); await A.window(); X.knobs({ installFails: false });
    const again = `${A.seen('.prog-card[data-program="opencode"] button')}.find((x) => /重新安装|^安装$/.test(x.textContent.trim()))`; await A.press(again); await sleep(500); const b = `${A.seen('.prog-pop .prog-pop-row')}.find((r) => r.textContent.includes('工作站'))`; if (await A.ev(`!!(${b})`)) await A.press(`[...(${b}).querySelectorAll('button')].find((x) => /安装/.test(x.title + x.textContent))`);
    ok(!!gone && !!await X.until(async () => (/2\.7\.0/.test(await A.text(A.CARD('opencode')) || '') ? 1 : null), 60000) && fs.existsSync(path.join(X.hub.npm, 'bin/opencode')), 'it failed and said so, was begun anew from the same card, and the program is there, with its version', await A.text(A.CARD('opencode')));
  });

  await part('⑧ a stored reset', async () => {
    await A.window(); const u = reading('cxs-two'); fs.writeFileSync(path.join(X.D, 'codex-limits.json'), J({ [ids['cxs-two']]: { five: u.fiveHour.usedPercent, week: u.sevenDay.usedPercent, credits: 1, fiveAt: u.fiveHour.resetsAt, weekAt: u.sevenDay.resetsAt } })); const was = await A.text(A.ROW('cxs-two'));
    await A.press(`${A.ROW('cxs-two')}.querySelector('.acct-flag[data-f=reset]')`); const q = await X.until(() => A.asked(), 8000); await A.press(A.BTN('使用')); const kept = await X.until(() => { const x = reading('cxs-two'); return x.sevenDay.usedPercent === 0 && x.resetCredits.availableCount === 0 ? Date.now() : null; }, 20000), shown = await X.until(async () => (/7d 0%/.test(await A.text(A.ROW('cxs-two')) || '') ? Date.now() : null), 40000);
    ok(/98%/.test(was) && !!q && !!kept && !!shown && shown - kept < 12000 && !(await A.signs('cxs-two')).includes('reset'), 'asked first, then used: the hub\'s reading starts anew, and the line follows within seconds, its sign gone', { was, ms: shown && kept ? shown - kept : null, now: await A.text(A.ROW('cxs-two')) });
  });

  await part('⑨ a subscription that ran out', async () => {
    await X.converse({ sessionName: '停了的订阅', accountId: ids['sub-weekend'] }, { say: 'lapse' }); const lapsed = await X.until(() => ((rec('sub-weekend').serve || {}).state === 'lapsed' ? 1 : null), 15000), sign = await X.until(async () => ((await A.signs('sub-weekend')).includes('serve') ? 1 : null), 45000);
    X.knobs({ panel: { any: 'Current session: 21% used · resets in 3h\nCurrent week (all models): 52% used · resets Jan 5, 9am (UTC)\n' } }); if (sign) await A.press(`${A.ROW('sub-weekend')}.querySelector('.acct-flag[data-f=serve]')`); const t = sign ? await A.toast('/Weekend .*(已应答|仍未应答)/', 20000) : null;
    ok(!!lapsed && !!sign && /已回到/.test(t || '') && !!await X.until(() => (rec('sub-weekend').serve ? null : 1), 8000), 'its sign stands on the line; asked again after it was renewed, it answers, and the hub\'s record has it back', { lapsed, sign, t, serve: rec('sub-weekend').serve || null });
  });

  await part('⑩ who runs on it now', async () => {
    await A.press(A.IN(A.ROW('sub-night'), '.acct-convs')); const m = await A.menu(); await A.press(A.ITEM('训练日志分析')); ok(/训练日志分析/.test(m || '') && !!await X.until(() => A.ev(`${A.seen('.window')}.some((w) => /训练日志分析/.test((w.querySelector('.window-title') || {}).textContent || ''))`), 10000), 'a press on the small sign names the conversation, and its name leads to the chat', m);
  });

  await part('⑪ removed', async () => {
    await A.window(); await A.menuOf('sub-laptop', '移除账号'); const q = await X.until(() => A.asked(), 6000), still = !!rec('sub-laptop'); await A.press(A.BTN('移除')); ok(!!q && still && !!await X.until(() => (rec('sub-laptop') || fs.existsSync(path.join(X.data, 'subs', ids['sub-laptop'])) ? null : 1), 10000) && !!await X.until(() => A.ev(`!(${A.ROW('sub-laptop')})`), 8000), 'an account goes after its question: its record, its folder, its line', q); await A.clear();
    const left = async () => J(await api('GET', '/api/accounts')).includes(ids['pv-openrouter']); await A.press(A.IN(A.ROW('pv-openrouter'), '.acct-menu')); const m = await A.menu(), w = (m || '').split(' | ').find((x) => /移除|删除/.test(x)); await A.press(A.ITEM(w)); const q2 = await X.until(() => A.asked(), 6000), there = await left(); await A.press(`${A.seen('.dialog button')}.filter((b) => /^(移除|删除)/.test(b.textContent.trim())).at(-1)`); ok(!!q2 && there && !!await X.until(async () => (await left() ? null : 1), 10000), 'and so does a third party\'s key', { m, q2 });
  });
  await part('⑬ new conversations on a key paid by use', async () => {
    // one that ran on this computer's own sign-in and one whose account is removed, both ended; then the star stands on a key
    const begin = async (name, o) => { const f = await X.converse({ sessionName: name, mode: 'chat', ...o }, { say: 'hello' }); await sleep(700); const row = await X.until(async () => ((await api('GET', '/api/active')).sessions || []).find((x) => x.id === f.sessionId && x.backendSessionId), 15000); return { sid: f.sessionId, cid: row && row.backendSessionId }; };
    const extra = (await api('POST', '/api/accounts/subscription', { name: '临时的' })).id; X.claudeAs(path.join(X.data, 'subs', extra), 'gone.one@example.com', { until: Date.now() + 24 * 864e5 }); await api('POST', `/api/accounts/subscription/${extra}/finalize`, {});
    const own = await begin('自己的登录', { accountId: 'subscription' }), gone = await begin('账号没了', { accountId: extra }), ws = await socket(), { got } = ws;
    for (const x of [own, gone]) ws.say({ type: 'kill', sessionId: x.sid }); await sleep(2500); await api('DELETE', `/api/accounts/${extra}`); await api('POST', '/api/accounts/default', { id: ids['pv-deepseek'], backend: 'claude' });
    ok(stored().defaultAccountId === undefined && (stored().defaultsByUse || {}).claude === ids['pv-deepseek'], 'the hub keeps such a default in a field of its own: an older hub reads none', [stored().defaultAccountId, stored().defaultsByUse]);
    const asks = async (cid) => { const reqId = 'p' + Math.random().toString(36).slice(2, 7); ws.say({ type: 'resume-pays', reqId, backend: 'claude', resumeId: cid }); const a = await X.until(() => got.find((m) => m.type === 'resume-pays' && m.reqId === reqId), 8000); return a && a.account; }, po = await asks(own.cid), pg = await asks(gone.cid);
    ok(po && po.id === 'subscription' && pg && pg.gone === true, 'the one that ran on this computer\'s own sign-in goes on there; of the other the person is asked', [po, pg]);
    const start = async (o) => { const reqId = 'r' + Math.random().toString(36).slice(2, 7); ws.say({ type: 'create', backend: 'claude', mode: 'chat', cwd: path.join(X.W.home, 'work'), reqId, resume: true, ...o }); return X.until(() => got.find((m) => (m.type === 'created' || m.type === 'error') && m.reqId === reqId), 20000); }, r1 = await start({ resumeId: gone.cid }), r2 = await start({ resumeId: own.cid }), rows = (await api('GET', '/api/active')).sessions || [];
    ok(r1 && r1.code === 'default_by_use' && r2 && r2.type === 'created' && !(rows.find((x) => x.id === r2.sessionId) || {}).accountId, 'and so do their starts: one is refused by the key\'s name, the other runs on that sign-in', [r1 && r1.code, r2 && r2.type]); if (r2 && r2.sessionId) ws.say({ type: 'kill', sessionId: r2.sessionId }); await sleep(300); ws.close();
    // the bar of the one whose account is gone, as the page draws it
    await A.clear(); const bar = await A.ev(`(async () => { const { resumeAccountCheck } = app, v = await app.resumeAccountCheck({ backend: 'claude', backendSessionId: ${J(gone.cid)} }); const sw = (v.doors || []).find((d) => d.kind === 'switch'); return { why: v.why, ids: sw ? sw.to.map((c) => c.id) : [], last: sw ? sw.to.at(-1).name : '' }; })()`);
    ok(bar.why === 'run-gone' && bar.ids[0] !== ids['pv-deepseek'] && bar.ids.indexOf(ids['pv-deepseek']) >= bar.ids.length - keys.length && bar.ids.includes('subscription'), 'the page asks what it runs on now, and the keys stand last', bar);
    // New Session on another computer: that computer's own login, with its models
    await A.ev(`(() => { app.showNewSessionDialog?.() ?? app.showNewDialog?.(); return 1; })()`); await A.P.waitFor(`!!document.getElementById('input-host') && ${A.seen('#dialog-new-session')}.length > 0 && [...document.querySelectorAll('#input-host option')].some((o) => o.value === ${J(X.mini.id)})`, 10000); await A.ev(`(() => { const h = document.getElementById('input-host'); h.value = ${J(X.mini.id)}; h.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
    const menu = await X.until(async () => { const m = await A.ev(`[...document.querySelectorAll('#input-model option')].map((o) => o.value)`); return m.some((x) => /opus|sonnet|fable/.test(x)) ? m : null; }, 12000), there = await X.until(() => A.ev(`document.getElementById('ns-acct-there')?.textContent || ''`), 12000) || '';
    ok(!!menu && !menu.some((x) => /deepseek/.test(x)) && /mini@example\.com/.test(there), 'New Session on another computer runs on that computer\'s own login, and has the models of it, none of the key\'s', { menu: menu || await A.ev(`[...document.querySelectorAll('#input-model option')].map((o) => o.value)`), there, form: await A.ev(`({ acct: document.getElementById('input-account')?.value, host: document.getElementById('input-host')?.value, dflt: app._accounts?.defaultAccountId, asking: app._nsAsking || null, own: (app._hostOwnLogins || {})[${J(X.mini.id)}] || null })`) });
    await A.ev(`(() => { app.hideDialogs?.(); return 1; })()`); await api('POST', '/api/accounts/default', { id: ids['pool-main'], backend: 'claude' });
  });

  await part('⑭ a pool is taken apart under a conversation', async () => {
    const p = (await api('POST', '/api/accounts/pool', { name: '会拆的池', members: [ids['sub-spare']] })).id, f = await X.converse({ sessionName: '在池上跑', accountId: p }, { say: 'hello' }), dir = path.join(X.data, 'pool-links', p), key = await X.until(() => fs.readdirSync(dir)[0], 8000), reads = () => { try { return !!JSON.parse(fs.readFileSync(path.join(dir, key, '.credentials.json'), 'utf8')).claudeAiOauth; } catch (e) { return e.code; } }, before = reads();
    ids['pool-apart'] = p; await A.window(); await A.menuOf('pool-apart', '解散'); const q = await X.until(() => A.asked(), 6000); await A.press(A.BTN('解散')); await X.until(() => (rec('pool-apart') ? null : 1), 8000); await sleep(800); const runs = ((await api('GET', '/api/active')).sessions || []).some((x) => x.id === f.sessionId);
    ok(before === true && /不会断/.test(q || '') && !rec('pool-apart') && runs && reads() === true, 'as the question says, it goes on: its program still finds the sign-in where it was started on it', { before, after: reads(), runs, q });
    const ws = await socket(); ws.say({ type: 'kill', sessionId: f.sessionId }); ok(!!await X.until(() => (reads() === 'ENOENT' ? 1 : null), 15000), 'and once it has ended, its link is gone', reads()); ws.close();
  });

  await part('⑮ by the keys', async () => {
    await A.window(); await A.ev(`(() => { ${A.CARD('claude')}.querySelector('.prog-chip, .prog-many').focus(); return 1; })()`); await A.key('Enter', { vk: 13, text: '\r' }); await sleep(400); const on = () => A.ev(`(() => { const f = document.activeElement, p = f && f.closest('.prog-pop'); return p ? [...p.querySelectorAll('button')].filter((b) => !b.disabled).indexOf(f) : f ? 'outside: ' + f.className : null; })()`), first = await on(); await A.key('Tab', { vk: 9 }); const second = await on(); await A.key('Escape', { vk: 27 }); await sleep(200);
    const back = await A.ev(`(() => ({ pop: document.querySelectorAll('.prog-pop').length, on: document.activeElement?.className || '', page: !!${A.PAGE} }))()`); ok(first === 0 && second === 1 && back.pop === 0 && back.page && /prog-(chip|many)/.test(back.on), 'Enter on a computer\'s chip opens the small window with the focus on its first act; Tab goes on in it; Esc closes it alone, and the focus is on the chip again', { first, second, back });
  });
} catch (e) { ok(false, `the walk ended early: ${String((e && e.stack) || e).slice(0, 900)}`); }

console.log('⑫ afterwards');
if (A) errors.push(...(A.P.errors || [])); ok(errors.length === 0, 'the page made no error', errors.slice(0, 4)); const beyond = X.beyond(); if (counts.fail) console.log(X.W.serverLog.join('').split('\n').filter((l) => !/migrat/.test(l)).slice(-25).map((l) => l.slice(0, 300)).join('\n'));
const copies = J(await Promise.all(['claude', 'codex', 'opencode', 'antigravity'].map((b) => api('GET', '/api/cli-copies?backend=' + b).catch(() => null)))), own = [X.D, X.W.home, X.W.wt], abroad = [...copies.matchAll(/"(\/[^"]+)"/g)].map((m) => m[1]).filter((p) => !own.some((r) => p.startsWith(r))); ok(copies.length > 40 && abroad.length === 0, 'every copy of a program that the hub lists lies in this stand', abroad.length);
const run = await X.end(); ok(run.length === 0, 'nothing that the walk began runs on', run); ok(beyond.length === 0, 'no address beyond this computer was asked', beyond);
report();
