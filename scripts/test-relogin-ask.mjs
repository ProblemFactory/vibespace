#!/usr/bin/env node
// test-relogin-ask.mjs — A NEW SIGN-IN ON AN ACCOUNT's ROW: WHAT IS KNOWN IS USED, AND A QUESTION CAN BE ANSWERED (2.369.468).
//
// A person signed in again on an account's row; the row asked «is the new sign-in the same account?», named neither side and drew no press that could be seen: «我也没法回复这个问题啊». And it need not have been asked: the
// hub knew the address and the organisation of both.
//   §1 the store (src/accounts.js, the real one): what is proved of the row's own sign-in completes a BEFORE that names an address alone, and the row asks where nothing is, or where it was proved of another
//      sign-in; over the real ⟳ route (src/usage-routes.js), its two vendor calls answered in this process: a sign-in that nobody judged, a lent one, a folded row (the table itself, and its red copies:
//      test-account-identity)
//   §2 the question names both sides, and the reason it is asked; the words, side by side, for each thing that can be known, on the row and in For you (src/relogin-words.js)
//   §3 what was answered stays on the row for a day, and is taken back: both answers, each refusal by its name, a restart between, never another sign-in than the one that was answered about
//   §4 «For you» (src/server/relogin-ask.js over the real tray store): one item a question, closed wherever it is answered, never filed twice, never over a list or a tray that is unread
//   §5 the page's one door of a press (src/lib/relogin-ask.js, bundled): a press counts on what has stood, and a row that bears what the person gave it goes with the person's word alone
// Every address and id is made up; no browser, no network. The row drawn, its presses and its widths, and For you drawn: test-signin-again-chrome §7 and §8.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { AccountManager } = require('../src/accounts.js');
require('./lib/accounts-landed.cjs').waitEverySave(AccountManager);
const W = require('../src/relogin-words.js'), ASK = require('../src/server/relogin-ask.js'), FA = require('../src/foryou-actions.js'), { UserTodoManager } = require('../src/user-todos.js');
const { ok, report } = checker();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-relask-'));
process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });

const A = 'one@example.invalid', B = 'two@example.invalid', H = 3600e3, EXP = Date.now() + 29 * 86400e3;
let n = 0;
const signIn = (dir, email, { org = 'org-1', name = 'First Company', cfg = true, person = 'p-' + email } = {}) => {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'at-' + (++n), refreshToken: 'rt-' + n, expiresAt: Date.now() + H, refreshTokenExpiresAt: EXP + n, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' } }));
  if (cfg) fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email, accountUuid: person, ...(org ? { organizationUuid: org, organizationName: name } : {}) } }));
};
const said = (dir, attempt) => fs.writeFileSync(path.join(dir, '.vibespace-login-status.json'), JSON.stringify({ version: 1, state: 'success', attempt, updatedAt: Date.now() }));
let worlds = 0;
/** a store with one row, signed in as `was`; `loose`: its sign-in was renewed since by something the store did not see, so nothing ties the folder's config to it (how a BEFORE names an address alone); `known`
 *  false: signed in before 2.369.468, so nothing is proved of it */
const UW = require('../src/usage-cache-write.js'), quiet = (f) => { const l = console.log, e = console.warn; console.log = console.warn = () => { }; try { return f(); } finally { console.log = l; console.warn = e; } };
const world = ({ was = A, org, name, loose = true, known = true, person, called = 'Work' } = {}) => {
  const dir = path.join(tmp, 'w' + (++worlds)), am = new AccountManager({ dataDir: dir }), id = am.createSubscription({ name: called }).id;
  signIn(am.subDir(id), was, { org, name, person }); am.finalizeSubscription(id); if (!known) UW.writeSidecar(path.join(dir, 'usage-cache'), '.signin-' + id, []); if (loose) signIn(am.subDir(id), was, { org, name, person });
  am._machineLogin = { signIn: { loggedIn: false, email: null } };   // (never this computer's own)
  const w = { am, id, dir, row: () => w.am.list().accounts.find((x) => x.id === id), config: () => { try { return JSON.parse(fs.readFileSync(path.join(am.subDir(id), '.claude.json'), 'utf8')).oauthAccount.organizationUuid; } catch { return null; } },
    lands(b, email, as) { signIn(w.am.subDir(id), email, as); said(w.am.subDir(id), b.attempt); return quiet(() => w.am.reloginResolve(id)).outcome; },
    again(email, { before = () => { }, ...as } = {}) { before(); return w.lands(w.am.reloginBegin(id), email, as); },
    restart() { w.am = new AccountManager({ dataDir: dir }); w.am._machineLogin = { signIn: { loggedIn: false, email: null } }; return w; } };
  return w;
};
const said1 = (q) => { const x = W.askWords(q); return x.key.replace(/\{(\w+)\}/g, (_, y) => x.params[y]); };
/** THE REAL ⟳ (src/usage-routes.js) over a world: the vendor's two answers given in this process, by the token that was sent; the program that would draw a panel is not there. → { asks: the tokens sent } */
const vendor = {}; const https = require('node:https'), real = https.request, sent = [];
https.request = (url, opts, cb) => { const t = String((opts.headers || {}).authorization || '').replace('Bearer ', ''), u = String(url); sent.push(t);
  return { on() { return this; }, destroy() { }, end() { setImmediate(() => { const on = {}, w = vendor[t] || {}, at = (h) => new Date(Date.now() + h * H).toISOString(); cb({ statusCode: 200, headers: {}, on: (e, f) => { on[e] = f; } });
    on.data(JSON.stringify(u.endsWith('/roles') ? { organization_uuid: w.org, organization_name: w.name } : { five_hour: { utilization: 10, resets_at: at(1) }, seven_day: { utilization: 20, resets_at: at(70) } })); on.end(); }); } }; };
process.on('exit', () => { https.request = real; });
const tokenOf = (dir) => JSON.parse(fs.readFileSync(path.join(dir, '.credentials.json'), 'utf8')).claudeAiOauth.accessToken;
const refresh = async (w) => { const routes = {}, data = path.join(w.dir, 'u'), n0 = sent.length;
  const app = { get() { }, post(p, ...h) { routes[p] = h[h.length - 1]; }, put() { }, delete() { }, use() { }, locals: {} }, l = console.log, e = console.warn; console.log = console.warn = () => { };
  try {
    require('../src/usage-routes.js').setupUsage({ app, accounts: w.am, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (x) => fs.mkdirSync(x, { recursive: true }), USAGE_CACHE_FILE: path.join(data, 'usage-cache.json'), USAGE_CACHE_DIR: path.join(data, 'usage-cache'),
      CODEX_SESSIONS_DIR: path.join(w.dir, 'cx'), META_DIR: path.join(data, 'session-meta'), AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(data, 'session-buffers'), probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: path.join(w.dir, 'no-such-program') });
    const body = await new Promise((done, no) => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { done({ ...b, code2: this.code }); return this; } }; Promise.resolve(routes['/api/usage/refresh']({ headers: {}, body: { account: w.id } }, res)).catch(no); });
    let file = {}; try { file = JSON.parse(fs.readFileSync(path.join(data, 'usage-cache', w.id + '.json'), 'utf8')); } catch { }
    return { ok: body.success === true, sent: sent.slice(n0), names: [file.orgEmail || null, file.orgUuid || null] };
  } finally { console.log = l; console.warn = e; } };

console.log('§1 what is proved of the row\'s own sign-in');
{ const none = world({ known: false }).again(A), w = world(), same = w.again(A), r = w.row();
  ok(none === 'ask' && same === 'same' && r.loggedIn !== false && !r.reloginAsk && w.am.readSubCreds(w.id).loggedIn, 'the person\'s case: the folder names the address alone (renewed since inside a conversation), and the row\'s own sign-in is known by its address and its organisation, both the new sign-in\'s ⇒ kept in its row, nothing asked (one signed in before this version, of which nothing is proved, asks: the release)', { none, same });
  const w9 = world(), f9 = path.join(w9.dir, 'usage-cache', '.signin-' + w9.id); UW.readSidecar(f9, { fresh: true });   // (memory brought to what the disk has)
  ok(fs.existsSync(f9) && w9.restart().again(A) === 'same', '…after a restart of the hub too: what was proved is on the disk, with the sign-in it was proved of');
  const cases = {
    'the new sign-in is in another organisation': () => world().again(A, { org: 'org-2' }),
    'the row\'s own folder names another organisation than was proved': () => { const x = world(); signIn(x.am.subDir(x.id), A, { org: 'org-9' }); return x.again(A); },
    'the folder names no organisation, and nothing is proved': () => world({ org: null }).again(A),
    'the address typed on the row is another one': () => { const x = world(); x.am.setEmail(x.id, B); return x.again(A); },
    'the folder\'s config names another person under the address, in the same organisation': () => { const x = world({ person: 'person-1' }); return x.again(A, { person: 'person-2' }); },
    'the hub does not know the sign-in the row had (its tie is gone)': () => { const x = world(); x.am.get(x.id).loginTie = { rte: 1 }; return x.again(A); } };
  const got = Object.fromEntries(Object.entries(cases).map(([k, f]) => [k, f()]));
  ok(Object.values(got).every((v) => v === 'ask'), `${Object.keys(got).length} cases in which it may not decide: each asks, none is kept or split`, got);
  ok(world().again(B, { org: 'org-1' }) === 'split', 'it changes nothing where the folder decides: another address is another account, a new row');
  const late = world(); const b = late.am.reloginBegin(late.id); late.am._reloginBefore.get(late.id).at = 0;
  ok(late.lands(b, A) === 'ask' && late.row().reloginAsk.lost === true && late.row().reloginAsk.was.address === A, 'what the row was at the press is lost (past its time) ⇒ asked, and the question still names who the row\'s own sign-in is');
  const tok = world({ called: 'Third' }), t = tok.am.subDir(tok.id); fs.writeFileSync(path.join(t, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: ['made', 'up'].join('-'), emailAddress: A, expiresAt: EXP } }));
  ok(tok.again(A) === 'ask', 'the folder held a long-lived token and no sign-in ⇒ asked'); }
// A SIGN-IN THAT NOBODY JUDGED, READ ONCE, IS NOT THE ROW: the page was closed after the sign-in, the hub restarted; the real ⟳ reads the stranger's figures and names; the second press
for (const [what, email, name] of [['another person\'s', B, `${B}'s Organization`], ['the same address in another organisation\'s', A, `${A}'s Organization`]]) {
  const w = world({ loose: false }), first = w.am.reloginBegin(w.id); signIn(w.am.subDir(w.id), email, { org: 'org-2', name }); said(w.am.subDir(w.id), first.attempt); vendor[tokenOf(w.am.subDir(w.id))] = { org: 'org-2', name };
  w.restart(); const r = await refresh(w), end = w.again(email, { org: 'org-2', name }), q = w.row().reloginAsk;
  ok(r.ok && r.names.join() === [email, 'org-2'].join() && end === 'ask' && !!q && q.was.address === A && q.was.org === 'First Company' && q.now.address === email, `${what} sign-in that an earlier press left in the folder, and a ⟳ that read it into the row's file ⇒ the second press asks, and names the row's own sign-in, not that one`, { r, end, q }); }
{ const t = world({ loose: false }), first = t.am.reloginBegin(t.id); signIn(t.am.subDir(t.id), B, { org: 'org-2' }); said(t.am.subDir(t.id), first.attempt); t.am._reloginBefore.get(t.id).at -= 31 * 60e3; const same = t.again(B, { org: 'org-2' });
  const c = world({ loose: false }); signIn(c.am.subDir(c.id), B, { org: 'org-2' }); const inside = c.again(B, { org: 'org-2' });
  ok(same === 'ask' && inside === 'ask', '…without a restart, the first press half an hour old; and a /login inside one of the row\'s conversations: asked', { same, inside }); }
// WHOSE SIGN-IN WAS SENT: the vendor's word is kept for that very sign-in, never for the row that was pressed
{ const w = world({ org: null, loose: false }); vendor[tokenOf(w.am.subDir(w.id))] = { org: 'org-2', name: 'A Team' }; const r = await refresh(w); signIn(w.am.subDir(w.id), A, { org: null });
  const other = w.again(A, { org: 'org-1', name: 'First Company' }), q = w.row().reloginAsk;
  ok(r.ok && r.names.join() === ',org-2' && other === 'ask' && [q.was.org, q.now.org].join() === 'A Team,First Company', 'its config names no organisation; a ⟳ that sent the row\'s own sign-in was told one (a Team\'s, with no address): a sign-in of another organisation ⇒ asked, both named', { r, other, q });
  const x = world({ org: null, loose: false }); vendor[tokenOf(x.am.subDir(x.id))] = { org: 'org-2', name: 'A Team' }; await refresh(x); signIn(x.am.subDir(x.id), A, { org: null }); ok(x.again(A, { org: 'org-2', name: 'A Team' }) === 'same', '…and the same organisation again ⇒ kept, nothing asked');
  const home = path.join(tmp, 'lender'), was = process.env.HOME; fs.mkdirSync(path.join(home, '.claude'), { recursive: true }); signIn(path.join(home, '.claude'), A, { cfg: false }); fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: A, accountUuid: 'p-1', organizationUuid: 'org-1', organizationName: `${A}'s Organization` } })); vendor[tokenOf(path.join(home, '.claude'))] = { org: 'org-1', name: `${A}'s Organization` };
  const l = world({ org: null, loose: false }), f = path.join(l.am.subDir(l.id), '.credentials.json'), c = JSON.parse(fs.readFileSync(f, 'utf8')); c.claudeAiOauth.expiresAt = Date.now() - H; fs.writeFileSync(f, JSON.stringify(c)); process.env.HOME = home; let lent = null; try { await quiet(() => l.am.machineLoginNow()); lent = await refresh(l); } finally { process.env.HOME = was; }
  l.am._machineLogin = { signIn: { loggedIn: false, email: null } };   // …and the machine is signed out since
  ok(lent.ok && lent.sent.length > 0 && lent.sent.every((t) => vendor[t] && vendor[t].org === 'org-1') && lent.names[1] === 'org-1' && l.again(A, { org: 'org-1' }) === 'ask', 'the machine\'s own login lent its sign-in to the row\'s ⟳ and is signed out since: the names it left in the row\'s file are not the row\'s ⇒ asked', lent);
  const m = world({ known: false }), from = m.am.createSubscription({ name: 'Second' }).id; signIn(m.am.subDir(from), A, { org: null }); m.am.finalizeSubscription(from); quiet(() => m.am.mergeSubscription(from, m.id, { preferFromCreds: true }));
  ok(m.again(A) === 'ask', 'two rows folded into one, whose sign-in names no organisation ⇒ asked'); }
{ const w = world({ loose: false }), one = require('../src/relogin-known.js'), dir = w.dir, rte = w.am.get(w.id).loginTie.rte, k = one.provedOf(dir, w.id, rte), t = tokenOf(w.am.subDir(w.id)), named = w.am.vendorNames(w.id, t);
  const stranger = w.am.vendorNames(w.id, 'at-other'); signIn(w.am.subDir(w.id), B); const untied = w.am.vendorNames(w.id, tokenOf(w.am.subDir(w.id)));
  ok(!!k && k.email === A && k.orgId === 'org-1' && k.at <= Date.now() && one.provedOf(dir, w.id, rte + 1) === null && typeof named === 'function' && stranger === null && untied === null && !fs.readFileSync(path.join(w.dir, 'accounts.json'), 'utf8').includes('org-1'), 'what is proved is kept with its sign-in\'s mark and its own time, beside the readings and never in the accounts\' file; a token that is not the row\'s own, or a sign-in that nothing ties to the row, is not taken for it', { k, stranger, untied }); }

console.log('§2 the question names both sides');
{ const w = world(); w.again(A, { org: 'org-2', name: 'Second Company' }); const q = w.row().reloginAsk;
  ok(JSON.stringify([q.was, q.now]) === JSON.stringify([{ address: A, org: 'First Company' }, { address: A, org: 'Second Company' }]) && !JSON.stringify(w.am.list()).includes('org-') && !fs.readFileSync(path.join(w.dir, 'accounts.json'), 'utf8').includes('org-'), 'the row\'s question holds the two addresses and the two organisations\' names; no id of an organisation or a person in the list or in the store\'s file', q);
  const side = (address, org = null) => ({ address, org }), tray = (q2) => { const x = W.trayWords(q2, 'Work Max'); return x.key.replace(/\{(\w+)\}/g, (_, y) => x.params[y]); };
  // each: what is known · what both the row and the tray say of it · what neither may say
  const all = [
    [{ was: side(A), now: side(B) }, [A, B]], [{ was: side(A, 'One'), now: side(B, 'Two') }, [A, B], ['One', 'Two']],
    [{ was: side(A, 'One'), now: side(A, 'Two') }, [A, 'One', 'Two'], ['not known', 'may be']],
    [{ was: side(A, 'One'), now: side(A, 'One') }, [A, 'One', 'could not make sure'], ['not known', 'two organizations']],
    [{ was: side(A), now: side(A, 'Two') }, [A, 'Two', 'not known']], [{ was: side(A), now: side(A) }, [A]],
    [{ was: side(null), now: side(B) }, [B, 'not known']], [{ was: side(A), now: side(null) }, [A, 'names no address']],
    [{ typed: 'typed@example.invalid', was: side(B, 'Two'), now: side(B, 'Two') }, ['typed@example.invalid', B], ['not known', 'Both']],
    [{ typed: 'typed@example.invalid', was: side(A), now: side(B) }, ['typed@example.invalid', A, B], ['not known']],
    [{ typed: 'typed@example.invalid', was: side(A, 'One'), now: side(A, 'Two') }, ['typed@example.invalid', A, 'One', 'Two'], ['not known']]];
  const off = all.flatMap(([q2, has, not = []], at) => [['row', said1(q2)], ['tray', tray(q2)]].flatMap(([where, x]) => [...has.filter((y) => !x.includes(y)).map((y) => `${at} ${where} does not say «${y}»: ${x}`), ...not.filter((y) => x.includes(y)).map((y) => `${at} ${where} says «${y}»: ${x}`), ...(where === 'tray' && !x.includes('Work Max') ? [`${at} the tray names no row`] : [])]));
  ok(off.length === 0, `each thing that can be known (${all.length}) is said on the row and in For you alike: both sides, the organisations where the two addresses are one, the reason it is asked — and nothing that is known is called «not known»`, off);
  // THE REASON IS THE ROW's OWN WORD: its folder and the new sign-in are one account, both known; the release's and the first round's words hid the word, and said «its organization is not known»
  for (const how of ['typed', 'named']) { const x = world({ was: B, org: 'org-2', name: 'Second Company', loose: false, called: how === 'named' ? A : 'Work' }); if (how === 'typed') x.am.setEmail(x.id, A); const end = x.again(B, { org: 'org-2', name: 'Second Company' }), q3 = x.row().reloginAsk;
    ok(end === 'ask' && !!q3 && q3.typed === A && q3.was.address === B && said1(q3) === `This row says ${A}, but its last sign-in and the new one are both ${B}. The same account?`, `the row is ${how} «${A}», its sign-ins are another address's ⇒ the question says THAT, and nothing false`, q3 && said1(q3)); }
  ok(W.askWords({ at: 1 }).key === 'Is the new sign-in the same account as this row?' && W.askWords({ at: 1, lost: true }).key.startsWith('This sign-in could not be compared'), 'a question asked before this version names no side: it is said as it was');
  const row = FA.ROW_OF['relogin-ask'];
  ok(JSON.stringify(row.buttons.map((b2) => [b2.answer, b2.label, b2.title])) === JSON.stringify(W.ANSWERS.map((p) => [p.answer, p.label, p.title])), 'the tray\'s two buttons are the row\'s two answers, word for word'); }

console.log('§3 what was answered, and taken back');
{ const w = world({ called: A }), am = w.am, held = () => fs.existsSync(path.join(am.subDir(w.id), '.vibespace-relogin-held', '.credentials.json')), inRow = () => { am._lookAgain(w.id); return am.readSubCreds(w.id).loggedIn; };
  w.again(B, { org: 'org-2', before: () => fs.rmSync(path.join(am.subDir(w.id), '.claude.json')) }); const q = w.row().reloginAsk;
  ok(!!q && held() && !inRow(), 'the row asks, its sign-in set aside', q);
  const s = am.reloginAnswer(w.id, 'same').outcome, d = w.row().reloginDone;
  ok(s === 'same' && inRow() && !held() && !w.row().reloginAsk && d.answer === 'same' && d.now.address === B && !d.into, '«the same account»: the sign-in in the row, and the row says so', d);
  const asked2 = [], live = am.reloginTakeBack(w.id, { runs: (from) => { asked2.push(from); return true; } });
  ok(live.outcome === 'refused' && live.code === 'relogin_back_live' && asked2.join() === w.id && inRow() && !!w.row().reloginDone, 'taken back while a conversation runs on that account ⇒ refused by its name, nothing moved', live);
  const back = am.reloginTakeBack(w.id, { runs: () => false }), q2 = w.row().reloginAsk;
  ok(back.outcome === 'ask' && held() && !inRow() && !w.row().reloginDone && JSON.stringify([q2.was, q2.now]) === JSON.stringify([q.was, q.now]) && q2.at >= q.at, 'taken back: the same question stands again, its sign-in set aside, the row not used', { back, q2 });
  const old = am.reloginAnswer(w.id, 'same', { at: q.at - 1 });
  ok(old.outcome === 'refused' && old.code === 'relogin_ask_changed' && held() && !!w.row().reloginAsk && typeof W.ANSWER_REFUSALS[old.code] === 'string', 'an answer from a page that still shows an earlier question ⇒ refused by its name: it never decides about a sign-in it did not name', old);
  const count = am.list().accounts.length, split = am.reloginAnswer(w.id, 'another', { at: q2.at }), d2 = w.row().reloginDone, made = split.account.id;
  ok(split.outcome === 'split' && am.list().accounts.length === count + 1 && !inRow() && d2.answer === 'another' && d2.into.id === made && d2.into.name === am.get(made).name, '…then «another account»: a new row holds it, and the row that asked names it', d2);
  const again = new AccountManager({ dataDir: w.dir }), d3 = again.list().accounts.find((x) => x.id === w.id).reloginDone;
  ok(!!d3 && d3.into.id === made && d3.answer === 'another', 'a restart keeps what the row says of it', d3);
  const pool = am.createPool({ name: 'P', members: [made, w.id] }).id, used = am.reloginTakeBack(w.id);
  ok(used.outcome === 'refused' && used.code === 'relogin_back_used' && used.into.id === made && !!am.get(made), 'the row that was made is in a pool by now ⇒ refused by its name: a row in use is never taken away', used);
  am.remove(pool); const back2 = am.reloginTakeBack(w.id);
  ok(back2.outcome === 'ask' && !am.get(made) && am.list().accounts.length === count && held() && w.row().reloginAsk.now.address === B, 'else the row that was made goes, and its sign-in is back beside the question', back2);
  am.reloginAnswer(w.id, 'same'); signIn(am.subDir(w.id), A); const moved = am.reloginTakeBack(w.id);
  ok(moved.code === 'relogin_back_moved' && !held(), 'another sign-in stands there by now ⇒ refused by its name', moved);
  am.get(w.id).reloginDone.at = Date.now() - 25 * H; const over = [w.row().reloginDone, am.reloginTakeBack(w.id).outcome];
  ok(over[0] === undefined && over[1] === 'none', 'after a day the row says nothing more of it, and there is nothing to take back', over);
  const w2 = world(); w2.again(A, { org: 'org-2' }); w2.am.reloginAnswer(w2.id, 'same'); const had = !!w2.row().reloginDone; const next = w2.again(B, { org: 'org-3' });
  ok(had && next === 'split' && !w2.row().reloginDone, 'a newer sign-in ends what was said of the one before it', { had, next });
  const w3 = world(); w3.again(A, { org: 'org-2' }); fs.rmSync(path.join(w3.am.subDir(w3.id), '.vibespace-relogin-held'), { recursive: true }); const gone = w3.am.reloginAnswer(w3.id, 'same').outcome;
  ok(gone === 'gone' && !w3.row().reloginDone && !w3.row().reloginAsk, 'an answer that moved nothing says nothing was done', gone);
  // NEVER ANOTHER SIGN-IN THAN THE ONE ANSWERED ABOUT: a /login inside a conversation puts another person's credentials beside the config of the login before, and one address may stand in two organisations
  const other = (which, put) => { const x = world(); x.again(A, { org: 'org-2', name: 'Second Company' }); const a2 = quiet(() => x.am.reloginAnswer(x.id, which)), at = which === 'same' ? x.id : a2.account.id; put(x.am.subDir(at)); const mine = tokenOf(x.am.subDir(at)), r = x.am.reloginTakeBack(x.id); return [r.code || r.outcome, tokenOf(x.am.subDir(at)) === mine, !!x.row().reloginAsk].join(); };
  const others = Object.fromEntries(['same', 'another'].flatMap((which) => [[`${which}: another person's credentials, the config as it was`, other(which, (d) => signIn(d, B, { cfg: false }))], [`${which}: the same address in a third organisation`, other(which, (d) => signIn(d, A, { org: 'org-3', name: 'Third Company' }))]]));
  ok(Object.values(others).every((v) => v === 'relogin_back_moved,true,false'), 'taken back over a sign-in that is not the one answered about ⇒ refused by its name, that sign-in where it was, nothing asked about it', others);
  const w4 = world(); w4.again(A, { org: 'org-2' }); quiet(() => w4.am.reloginAnswer(w4.id, 'same')); { const f = path.join(w4.am.subDir(w4.id), '.credentials.json'), c = JSON.parse(fs.readFileSync(f, 'utf8')); c.claudeAiOauth.accessToken = 'at-renewed'; c.claudeAiOauth.refreshToken = 'rt-renewed'; fs.writeFileSync(f, JSON.stringify(c)); } w4.restart();
  ok(w4.am.reloginTakeBack(w4.id).outcome === 'ask' && tokenOf(path.join(w4.am.subDir(w4.id), '.vibespace-relogin-held')) === 'at-renewed', '…the one that was, renewed since and after a restart, is taken back: told by its own mark');
  const again4 = quiet(() => w4.am.reloginAnswer(w4.id, 'another')); signIn(w4.am.subDir(w4.id), A); ok(again4.outcome === 'split' && w4.again(A) === 'same', 'taken back and then «another account»: the row is again who it was, and its own account signed in once more is kept without a question');
  // what the person gave the row that was made
  const w5 = world(); w5.again(A, { org: 'org-2' }); { const q5 = !!w5.row().reloginAsk, m5 = q5 ? quiet(() => w5.am.reloginAnswer(w5.id, 'another')).account.id : null;
    if (m5) { w5.am.rename(m5, 'Client X'); w5.am.setNote(m5, 'the client of the spring'); }
    const no5 = w5.am.reloginTakeBack(w5.id), stays = !!w5.am.get(m5) && w5.am.get(m5).name === 'Client X', yes5 = w5.am.reloginTakeBack(w5.id, { drop: m5 });
    ok(q5 && no5.code === 'relogin_back_named' && no5.into.name === 'Client X' && stays && yes5.outcome === 'ask' && yes5.gone === 'Client X' && !w5.am.get(m5), 'the row that was made bears a name and a note of the person\'s ⇒ refused by its name, and it goes with the person\'s word alone', { no5, yes5 }); }
  const pool7 = world(), other7 = pool7.am.createSubscription({ name: 'Second' }).id; signIn(pool7.am.subDir(other7), B); pool7.am.finalizeSubscription(other7); const p7 = quiet(() => pool7.am.createPool({ name: 'P', members: [pool7.id, other7] }).id); quiet(() => { pool7.am.setPoolTarget(p7, pool7.id); pool7.am.resolveForSpawn(p7, 'claude', { sessionKey: 'conv-1' }); });
  ok(JSON.stringify(pool7.am.sessionsOnMember(pool7.id).map((x) => [x.poolId === p7, x.sessKey])) === '[[true,"conv-1"]]' && pool7.am.sessionsOnMember(other7).length === 0, 'which conversations a pool runs on a row is read off their own links (the route asks each: may it go on elsewhere?)', pool7.am.sessionsOnMember(pool7.id));
  { const run = (o = {}) => pool7.am.mayRunOn(pool7.id, { direct: new Set(), live: () => false, ...o }), live = { live: (k) => k === 'conv-1' }, away = { ...live, elsewhere: () => other7 };
    const cold = [run(), run({ direct: new Set([pool7.id]) }), run(live), run(away), run({ notBack: (k) => k === 'conv-1' }), run({ notBack: () => true })];
    quiet(() => pool7.am.updatePool(p7, { hot: true })); const warm = [run(away), run(live)];
    ok(cold.join() === 'false,true,true,true,true,true' && warm.join() === 'false,true', 'may one still run on it: started on it, on it by its pool, or not brought back yet by a start; only a pool that switches by itself AND has somebody else carries it on', { cold, warm }); }
  const codes = [...fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8').matchAll(/no\('(relogin_back_\w+)'/g)].map((m) => m[1]);
  ok(codes.length === 5 && codes.every((c) => typeof W.BACK_REFUSALS[c] === 'string'), 'each refusal of the store has its words on the page', codes); }

console.log('§4 For you');
{ const w = world({ called: 'Work Max' }), todos = new UserTodoManager({ dataDir: path.join(tmp, 'todos'), onChange() { }, expirySweepMs: 0 }), said2 = [], tray = ASK.create({ todos: () => todos, log: (l) => said2.push(l) });
  const items = (s = null) => todos.idsWhere((i) => i.sessionKey === ASK.INBOX_KEY && (!s || i.status === s)).map((id) => todos.get(id)), hear = () => tray.heard(w.am.list());
  hear(); const before = items().length; w.again(A, { org: 'org-2', name: 'Second Company' }); hear(); hear(); const [it] = items('open');
  ok(before === 0 && items().length === 1 && it.action.type === 'relogin-ask' && it.action.accountId === w.id && it.kind === 'action' && it.text.includes('Work Max') && it.text.includes(A) && it.i18n.text.params.now === A, 'the row asks ⇒ one item, that names the row and the address; told twice, still one', it);
  w.am.reloginAnswer(w.id, 'same'); hear();
  ok(items('open').length === 0 && items()[0].resolvedBy === 'answered' && !!FA.ROW_OF['relogin-ask'].endWords.answered, 'answered on the row ⇒ the item is closed, and says how', items()[0].resolvedBy);
  w.am.reloginTakeBack(w.id); hear(); const open2 = items('open');
  ok(open2.length === 1 && items().length === 1 && open2[0].id === it.id, 'taken back ⇒ asked in For you again, the same item', open2.length);
  // A POINTER: beside a yes-or-no question ✓ and ✕ read as its answers; its one closer hides it, says so, and nothing opens it again
  ok(JSON.stringify([FA.closersOf(it, false), FA.closersOf(it, true)]) === '[["hide"],[]]' && FA.hideSaysOf(it).includes('the question stays on the account’s row') && !FA.hideSaysOf({ action: { type: 'open-channel' } }).includes('account') && FA.wrapsWhole(it) && FA.buttonsOf('relogin-ask').every((x) => x.armed) && FA.wayOf(it).opens === 'account' && FA.doorOf(it) === null, 'its item draws no ✓ and no ✕ that could be read as an answer: «Hide», with what stays true; its words stand whole; its door is the account\'s row', FA.closersOf(it, false));
  todos.setStatus(open2[0].id, 'dismissed', 'user'); const how = todos.get(open2[0].id).resolvedBy; hear(); ASK.create({ todos: () => todos }).heard(w.am.list());
  ok(items('open').length === 0, 'an item the person hid stays hidden, after a restart too: the row goes on asking', items().map((i) => i.status));
  ok(how === 'hidden', '…and its record says that nothing was decided', how);
  w.am.reloginAnswer(w.id, 'same'); hear(); todos.setStatus(open2[0].id, 'open', 'user'); const reopened = items('open').length, none = w.am.reloginAnswer(w.id, 'same').outcome; hear();
  ok(reopened === 1 && none === 'none' && items('open').length === 0, 'an item opened again by an older page though its question is over: its answer finds nothing waiting, and the item is closed again', { reopened, none, open: items('open').length });
  const w2 = world(); w2.again(A, { org: 'org-2' }); tray.heard({ accounts: [], held: { code: 'x' } }); const kept = items().length;
  tray.heard(w2.am.list()); const now2 = items('open').length; tray.heard({ accounts: [], held: { code: 'x' } }); const held2 = items('open').length; w2.am.remove(w2.id); tray.heard(w2.am.list());
  ok(kept === 1 && now2 === 1 && held2 === 1 && items('open').length === 0 && items().find((i) => i.action.accountId === w2.id).resolvedBy === 'over', 'a list that could not be read closes nothing; a row that is gone closes its item, not as an answer', { kept, now2, held2 });
  let waiting = null; const w3 = world(); w3.again(A, { org: 'org-2' }); const shut = { unread: true, isHeldUnread() { return this.unread; }, whenRead(f) { waiting = f; }, idsWhere: (x) => todos.idsWhere(x), get: (x) => todos.get(x), add: (...x) => todos.add(...x), setStatus: (...x) => todos.setStatus(...x) };
  const t3 = ASK.create({ todos: () => shut }); t3.heard(w3.am.list()); const early = items('open').length; shut.unread = false; waiting(); ok(early === 0 && items('open').some((i) => i.action.accountId === w3.id), 'a tray that is not read yet is told once it is', { early });
  ok(said2.length === 0, 'nothing failed on the way', said2); }
console.log('§5 the page\'s one door of a press');
{ const vm = require('node:vm'), esbuild = require(path.join(REPO, 'node_modules/esbuild'));
  const page = async (edit = (x) => x) => { const calls = [], toasts = [], asks = [], clock = { now: 1000 }, state = { answer: () => ({ success: true, outcome: 'same' }), yes: true };
    const stub = { name: 'stub', setup(b) { b.onResolve({ filter: /^\.\/(i18n|utils)\.js$/ }, (x) => ({ path: x.path, namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, (x) => ({ contents: x.path.includes('i18n') ? 'export const t = (k, p = {}) => k.replace(/\\{(\\w+)\\}/g, (_, n) => (n in p ? p[n] : `{${n}}`));' : 'export const escHtml = (x) => String(x), fetchJson = (u, o) => H.fetch(u, o), showToast = (x) => H.toast(x), showConfirmDialog = (o) => H.confirm(o);', loader: 'js' })); b.onLoad({ filter: /[\\/]lib[\\/]relogin-ask\.js$/ }, (x) => ({ contents: edit(fs.readFileSync(x.path, 'utf8')), loader: 'js' })); } };
    const out = await esbuild.build({ entryPoints: [path.join(REPO, 'src/lib/relogin-ask.js')], bundle: true, write: false, format: 'iife', globalName: 'M', platform: 'browser', target: 'es2022', logLevel: 'silent', plugins: [stub] });
    const g = { performance: { now: () => clock.now }, H: { fetch: async (u, o) => { calls.push([u.split('/').pop(), JSON.parse(o.body)]); return state.answer(u, JSON.parse(o.body)); }, toast: (x) => toasts.push(x), confirm: async (o) => { asks.push(o.message); return state.yes; } } }; vm.createContext(g); vm.runInContext(out.outputFiles[0].text + ';globalThis.M = M;', g);
    const press = async (a, kind) => { const el = kind === 'back' ? { dataset: { reloginBack: a.id } } : { dataset: { reloginAsk: a.id, reloginAnswer: kind, asked: String(a.reloginAsk.at) } }; const took = g.M.reloginPress({ target: { closest: (x) => (x.includes(kind === 'back' ? 'relogin-back' : 'relogin-answer') ? el : null) } }, a); await new Promise((r) => setTimeout(r, 0)); return took; };
    return { M: g.M, calls, toasts, asks, clock, state, press, draw: (a) => g.M.reloginAskHtml(a) + g.M.reloginDoneHtml(a) }; };
  const side = (address) => ({ address, org: null }), asks1 = { id: 'sub-1', name: 'Work', reloginAsk: { at: 5, was: side(A), now: side(B) } }, done1 = { id: 'sub-1', name: 'Work', reloginDone: { at: 9, answer: 'same', was: side(A), now: side(B) } };
  const walk = async (P) => { P.draw(asks1); P.clock.now += 100; await P.press(asks1, 'same'); const early = P.calls.length; P.clock.now += 700; await P.press(asks1, 'same'); const first = P.calls.length; P.draw(done1); P.clock.now += 150; await P.press(done1, 'back'); const second = P.calls.length; P.draw(done1); P.clock.now += 800; await P.press(done1, 'back'); return [early, first, second, P.calls.length]; };
  const P = await page(), seen = await walk(P), red = await walk(await page((src) => anchored(src, 'const settled = (k) => pressVerdict(', 'const settled = () => true, unused = (k) => pressVerdict(', 'every press counts at once (RED)')));
  ok(JSON.stringify(seen) === '[0,1,1,2]' && P.toasts.filter((x) => x.includes('read it, then press it again')).length === 2, 'a press counts once its block has stood on the page: one 100 ms after the question came is refused and said so; the second half of a double click, which finds «Take it back» where the answer stood, takes nothing back; half a second later it does', { seen, toasts: P.toasts });
  ok(JSON.stringify(red) === '[1,2,3,4]', 'RED CONTROL: without that rule each of them acts', red);
  const N = await page(), made = { id: 'sub-1', name: 'Work', reloginDone: { at: 9, answer: 'another', was: side(A), now: side(B), into: { id: 'sub-2', name: 'Client X' } } }, h = N.draw(made); N.clock.now += 800;
  N.state.answer = (u, body) => (body.drop ? { success: true, outcome: 'ask', gone: 'Client X' } : { success: false, outcome: 'refused', code: 'relogin_back_named', into: { id: 'sub-2', name: 'Client X' } }); N.state.yes = false; await N.press(made, 'back'); const kept = N.calls.length; N.clock.now += 800; N.state.yes = true; await N.press(made, 'back'); await new Promise((r) => setTimeout(r, 5));
  ok(h.includes('the new row “Client X” is removed') && kept === 1 && N.asks.length === 2 && N.asks[0].includes('“Client X”') && N.asks[0].includes('the name, the note') && JSON.stringify(N.calls.slice(1)) === '[["relogin-back",{}],["relogin-back",{"drop":"sub-2"}]]' && N.toasts.some((x) => x.includes('“Client X” is removed')), '«Take it back» says that the row that was made goes; where it bears what the person gave it, the person is asked first, «no» leaves everything, and once done it is said', { kept, calls: N.calls, asks: N.asks, toasts: N.toasts }); }
report('test-relogin-ask');
process.exit(process.exitCode || 0);
