#!/usr/bin/env node
// test-relogin-ask.mjs — A NEW SIGN-IN ON AN ACCOUNT's ROW: WHAT IS KNOWN IS USED, AND A QUESTION CAN BE ANSWERED (2.369.468).
//
// A person signed in again on an account's row; the row asked «is the new sign-in the same account?», named neither side and drew no press that could be seen: «我也没法回复这个问题啊». And it need not have been asked: the
// row's own usage reading, hours older than the sign-in, named the address and the organisation of both.
//   §1 the store (src/accounts.js, the real one): the row's own reading completes a BEFORE that names an address alone — and where it may not, the row asks as before: another organisation, a reading not older
//      than the press, another sign-in here that could have lent it, a typed address that differs, a long-lived token, a folded row (the table itself, and its red copies: test-account-identity)
//   §2 the question names both sides; the words, side by side, for each thing that can be known (src/relogin-words.js)
//   §3 what was answered stays on the row for a day, and is taken back: both answers, each refusal by its name, a restart between
//   §4 «For you» (src/server/relogin-ask.js over the real tray store): one item a question, closed wherever it is answered, never filed twice, never over a list or a tray that is unread
// Every address and id is made up; no browser, no network. The row drawn, its presses and its widths: test-signin-again-chrome §7.
import './scratch.mjs';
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
const signIn = (dir, email, { org = 'org-1', name = 'First Company', cfg = true } = {}) => {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'at-' + (++n), refreshToken: 'rt-' + n, expiresAt: Date.now() + H, refreshTokenExpiresAt: EXP + n, scopes: ['user:inference'], subscriptionType: 'max' } }));
  if (cfg) fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email, accountUuid: 'p-' + email, ...(org ? { organizationUuid: org, organizationName: name } : {}) } }));
};
const said = (dir, attempt) => fs.writeFileSync(path.join(dir, '.vibespace-login-status.json'), JSON.stringify({ version: 1, state: 'success', attempt, updatedAt: Date.now() }));
let worlds = 0;
/** a store with one row, signed in as `was`; `loose`: its sign-in was renewed since by something the store did not see, so nothing ties the folder's config to it (how a BEFORE names an address alone) */
const world = ({ was = A, org, name, loose = true, machine = { loggedIn: false, email: null }, called = 'Work' } = {}) => {
  const dir = path.join(tmp, 'w' + (++worlds)), am = new AccountManager({ dataDir: dir }), id = am.createSubscription({ name: called }).id;
  signIn(am.subDir(id), was, { org, name }); am.finalizeSubscription(id); if (loose) signIn(am.subDir(id), was, { org, name });
  am._machineLogin = { signIn: machine };   // (never this computer's own)
  return { am, id, dir, row: () => am.list().accounts.find((x) => x.id === id), again(email, { reading = null, before = () => { }, ...as } = {}) { before(); const b = am.reloginBegin(id, { reading }); signIn(am.subDir(id), email, as); said(am.subDir(id), b.attempt); return am.reloginResolve(id).outcome; } };
};
const read = (o = {}) => ({ email: A, orgId: 'org-1', org: 'First Company', at: Date.now() - 3 * H, ...o });

console.log('§1 the row\'s own reading');
{ const none = world().again(A), w = world(), same = w.again(A, { reading: read() }), r = w.row();
  ok(none === 'ask' && same === 'same' && r.loggedIn !== false && !r.reloginAsk && w.am.readSubCreds(w.id).loggedIn, 'the person\'s case: the folder names the address alone, the row\'s reading of three hours ago the address and the organisation, both the new sign-in\'s ⇒ kept in its row, nothing asked (without the reading it asks: the release)', { none, same });
  const cases = {
    'the new sign-in is in another organisation than the reading': () => world().again(A, { reading: read(), org: 'org-2' }),
    'the reading names another organisation than the row\'s own folder': () => world({ org: 'org-9' }).again(A, { reading: read() }),
    'the reading names another address': () => world().again(A, { reading: read({ email: B }) }),
    'the reading names no organisation': () => world().again(A, { reading: read({ orgId: null }) }),
    'the reading is not older than the press': () => world().again(A, { reading: read({ at: Date.now() + H }) }),
    'the address typed on the row is another one': () => { const x = world(); x.am.setEmail(x.id, B); return x.again(A, { reading: read() }); },
    'the folder names no organisation, and the machine\'s own login stands under this address': () => world({ org: null, machine: { loggedIn: true, email: A } }).again(A, { reading: read() }),
    'the folder names no organisation, and who the machine\'s own login is is not known': () => { const x = world({ org: null }); x.am._machineLogin = undefined; return x.again(A, { reading: read() }); },
    'the folder names no organisation, and another row stands under this address': () => { const x = world({ org: null }); x.am.setEmail(x.am.createSubscription({ name: 'Second' }).id, A); return x.again(A, { reading: read() }); },
    'the folder names no organisation, and the row was folded from two': () => { const x = world({ org: null }); x.am.get(x.id).mergedAt = Date.now() - H; return x.again(A, { reading: read() }); } };
  const got = Object.fromEntries(Object.entries(cases).map(([k, f]) => [k, f()]));
  ok(Object.values(got).every((v) => v === 'ask'), `${Object.keys(got).length} cases in which the reading may not decide: each asks, none is kept or split`, got);
  const alone = world({ org: null }).again(A, { reading: read() }), other = world().again(B, { reading: read({ email: B, orgId: 'org-1' }) });
  ok(alone === 'same' && other === 'split', 'the folder names no organisation and nobody else here could have said it ⇒ kept; a reading that agrees with the NEW sign-in against the row\'s own folder changes nothing: another address is another account, a new row', { alone, other });
  const late = world(); const b = late.am.reloginBegin(late.id, { reading: read() }); late.am._reloginBefore.get(late.id).at = 0; signIn(late.am.subDir(late.id), A); said(late.am.subDir(late.id), b.attempt);
  ok(late.am.reloginResolve(late.id).outcome === 'ask', 'what the row was at the press is lost (past its time) ⇒ its reading does not stand in for it: asked');
  const tok = world({ called: 'Third' }), t = tok.am.subDir(tok.id); fs.writeFileSync(path.join(t, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: ['made', 'up'].join('-'), emailAddress: A, expiresAt: EXP } }));
  ok(tok.again(A, { reading: read() }) === 'ask', 'the folder held a long-lived token and no sign-in: its readings are the token\'s ⇒ asked'); }

console.log('§2 the question names both sides');
{ const w = world(); w.again(A, { org: 'org-2', name: 'Second Company' }); const q = w.row().reloginAsk;
  ok(JSON.stringify([q.was, q.now]) === JSON.stringify([{ address: A, org: 'First Company' }, { address: A, org: 'Second Company' }]) && !JSON.stringify(w.am.list()).includes('org-') && !fs.readFileSync(path.join(w.dir, 'accounts.json'), 'utf8').includes('org-'), 'the row\'s question holds the two addresses and the two organisations\' names; no id of an organisation or a person in the list or in the store\'s file', q);
  const side = (address, org = null) => ({ address, org }), k = (q2) => W.askWords(q2), text = (q2) => { const x = k(q2); return x.key.replace(/\{(\w+)\}/g, (_, y) => x.params[y]); };
  const all = [[{ was: side(A), now: side(B) }, [A, B]], [{ was: side(A, 'One'), now: side(B, 'Two') }, [A, B]], [{ was: side(A, 'One'), now: side(A, 'Two') }, [A, 'One', 'Two']], [{ was: side(A, 'One'), now: side(A, 'One') }, [A, 'One', 'not known']], [{ was: side(A), now: side(A) }, [A, 'not known']], [{ was: side(null), now: side(B) }, [B, 'not known']], [{ was: side(A), now: side(null) }, [A, 'names no address']]];
  ok(all.every(([q2, has]) => has.every((x) => text(q2).includes(x))) && !text(all[1][0]).includes('One'), 'each thing that can be known is said, the organisations only where the two addresses are one', all.map(([q2]) => text(q2)));
  ok(W.askWords({ at: 1 }).key === 'Is the new sign-in the same account as this row?' && W.askWords({ at: 1, lost: true }).key.startsWith('This sign-in could not be compared'), 'a question asked before this version names no side: it is said as it was');
  const row = FA.ROW_OF['relogin-ask'];
  ok(JSON.stringify(row.buttons.map((b2) => [b2.answer, b2.label, b2.title])) === JSON.stringify(W.ANSWERS.map((p) => [p.answer, p.label, p.title])), 'the tray\'s two buttons are the row\'s two answers, word for word'); }

console.log('§3 what was answered, and taken back');
{ const w = world({ called: A }), am = w.am, held = () => fs.existsSync(path.join(am.subDir(w.id), '.vibespace-relogin-held', '.credentials.json')), inRow = () => { am._lookAgain(w.id); return am.readSubCreds(w.id).loggedIn; };
  w.again(B, { org: 'org-2', before: () => fs.rmSync(path.join(am.subDir(w.id), '.claude.json')) }); const q = w.row().reloginAsk;
  ok(!!q && held() && !inRow(), 'the row asks, its sign-in set aside', q);
  const s = am.reloginAnswer(w.id, 'same').outcome, d = w.row().reloginDone;
  ok(s === 'same' && inRow() && !held() && !w.row().reloginAsk && d.answer === 'same' && d.now.address === B && !d.into, '«the same account»: the sign-in in the row, and the row says so', d);
  const live = am.reloginTakeBack(w.id, { liveAccountIds: () => new Set([w.id]) });
  ok(live.outcome === 'refused' && live.code === 'relogin_back_live' && inRow() && !!w.row().reloginDone, 'taken back while a conversation runs on that account ⇒ refused by its name, nothing moved', live);
  const back = am.reloginTakeBack(w.id, { liveAccountIds: new Set() }), q2 = w.row().reloginAsk;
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
  const codes = [...fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8').matchAll(/no\('(relogin_back_\w+)'/g)].map((m) => m[1]);
  ok(codes.length === 4 && codes.every((c) => typeof W.BACK_REFUSALS[c] === 'string'), 'each refusal of the store has its words on the page', codes); }

console.log('§4 For you');
{ const w = world({ called: 'Work Max' }), todos = new UserTodoManager({ dataDir: path.join(tmp, 'todos'), onChange() { }, expirySweepMs: 0 }), said2 = [], tray = ASK.create({ todos: () => todos, log: (l) => said2.push(l) });
  const items = (s = null) => todos.idsWhere((i) => i.sessionKey === ASK.INBOX_KEY && (!s || i.status === s)).map((id) => todos.get(id)), hear = () => tray.heard(w.am.list());
  hear(); const before = items().length; w.again(A, { org: 'org-2', name: 'Second Company' }); hear(); hear(); const [it] = items('open');
  ok(before === 0 && items().length === 1 && it.action.type === 'relogin-ask' && it.action.accountId === w.id && it.kind === 'action' && it.text.includes('Work Max') && it.text.includes(A) && it.i18n.text.params.now === A, 'the row asks ⇒ one item, that names the row and the address; told twice, still one', it);
  w.am.reloginAnswer(w.id, 'same'); hear();
  ok(items('open').length === 0 && items()[0].resolvedBy === 'answered' && !!FA.ROW_OF['relogin-ask'].endWords.answered, 'answered on the row ⇒ the item is closed, and says how', items()[0].resolvedBy);
  w.am.reloginTakeBack(w.id); hear(); const open2 = items('open');
  ok(open2.length === 1 && items().length === 1 && open2[0].id === it.id, 'taken back ⇒ asked in For you again, the same item', open2.length);
  todos.setStatus(open2[0].id, 'dismissed', 'user'); hear(); ASK.create({ todos: () => todos }).heard(w.am.list());
  ok(items('open').length === 0, 'an item the person hid stays hidden, after a restart too: the row goes on asking', items().map((i) => i.status));
  const w2 = world(); w2.again(A, { org: 'org-2' }); tray.heard({ accounts: [], held: { code: 'x' } }); const kept = items().length;
  tray.heard(w2.am.list()); const now2 = items('open').length; tray.heard({ accounts: [], held: { code: 'x' } }); const held2 = items('open').length; w2.am.remove(w2.id); tray.heard(w2.am.list());
  ok(kept === 1 && now2 === 1 && held2 === 1 && items('open').length === 0 && items().find((i) => i.action.accountId === w2.id).resolvedBy === 'over', 'a list that could not be read closes nothing; a row that is gone closes its item, not as an answer', { kept, now2, held2 });
  let waiting = null; const w3 = world(); w3.again(A, { org: 'org-2' }); const shut = { unread: true, isHeldUnread() { return this.unread; }, whenRead(f) { waiting = f; }, idsWhere: (x) => todos.idsWhere(x), get: (x) => todos.get(x), add: (...x) => todos.add(...x), setStatus: (...x) => todos.setStatus(...x) };
  const t3 = ASK.create({ todos: () => shut }); t3.heard(w3.am.list()); const early = items('open').length; shut.unread = false; waiting(); ok(early === 0 && items('open').some((i) => i.action.accountId === w3.id), 'a tray that is not read yet is told once it is', { early });
  ok(said2.length === 0, 'nothing failed on the way', said2); }
report('test-relogin-ask');
process.exit(process.exitCode || 0);
