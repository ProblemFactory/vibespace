#!/usr/bin/env node
// lane bl-design (row B-6631): A POOL IS TAKEN APART UNDER CONVERSATIONS THAT RUN ON IT, AND THEY GO ON, as the question before that press says. Each of them reads its sign-in through a link of the pool's at every turn, and the press took that link away: it lost its
// sign-in in the middle of its work. In one process: the real accounts store, the real create with a stub pty, the real route and the real end of a conversation (lib/key-world.mjs). No agent program is started.
//   ① THE PRESS: the links of what runs stay, those of what does not go, and the pool's own; a chat, a terminal, a Codex conversation (its program has one link for the whole pool). RED: the links go with the pool
//   ② UNTIL IT ENDS: the end of a conversation takes its link along, the last one the pool's own; a start of the hub takes what an end left, never while the accounts are not read
//   ③ AN ACCOUNT OF IT IS REMOVED MEANWHILE: a folder that such a link still reads is kept, and said to be
//   ④ «REMOVE» ON AN ACCOUNT SAYS WHAT IT DOES: what runs on it directly loses the sign-in, and the question names it; nothing runs there: nothing is said of it
// Run: node scripts/test-pool-taken-apart.mjs
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { installPageDom } from './lib/page-dom.mjs';
import { keyWorld, serve, signIn, require, REPO } from './lib/key-world.mjs';
// scope-census: installs document

process.env.CODEX_HOME = path.join(scratchDir('pool-apart-codex'), 'shared');   // (a new Codex account's folder is seeded from the shared home: never a person's)
const { ok, report } = checker(), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), M = mutantCopies('pool-taken-apart', REPO);
const there = (p) => { try { fs.lstatSync(p); return true; } catch { return false; } };
/** what a running program finds at the path it was started on, as Claude Code looks at each turn */
const signedIn = (dir) => { try { return !!JSON.parse(fs.readFileSync(path.join(dir, '.credentials.json'), 'utf8')).claudeAiOauth; } catch (e) { return e.code || 'unreadable'; } };
/** a world with a pool of two, one conversation of each kind on it, one that has ended, and the hub's own list of what runs */
const world = async (tag, Mods = {}) => {
  const W = await keyWorld(tag, { Mods }), a = W.sub('Work'), b = W.sub('Side'), alone = W.sub('Direct'), pool = W.am.createPool({ name: 'Main', members: [a, b] }).id, live = new Map();
  const begin = async (id, data) => { const x = await W.start(data); live.set(id, { ...x.session, _accountId: x.session._accountId }); return { id, key: path.basename(x.env.CLAUDE_SECURESTORAGE_CONFIG_DIR), dir: x.env.CLAUDE_SECURESTORAGE_CONFIG_DIR }; };
  const chat = await begin('s-chat', { accountId: pool }), term = await begin('s-term', { accountId: pool, mode: 'terminal' }), over = await begin('s-over', { accountId: pool }), direct = await begin('s-direct', { accountId: alone });
  // the hub knows a conversation by its own key, which names its link
  const on = new Map([[chat.key, live.get('s-chat')], [term.key, live.get('s-term')], ['s-direct', live.get('s-direct')]]);
  return { W, am: W.am, a, b, alone, pool, chat, term, over, direct, on };
};
const w = await world('apart'), { am } = w, routes = (x) => (app) => require(path.join(REPO, 'src/server/account-usage-routes.js')).create({ app, rootDir: x.W.DATA, HOST: '127.0.0.1', CLAUDE_CMD: 'claude-must-not-run', NODE_CMD: process.execPath, activeSessions: x.on, auth: { requireAuth: (q, r, n) => n() }, engine: { clearSealedOrders() { }, turnsNow: () => null }, serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => '', getAccounts: () => x.am, getHosts: () => ({ list: () => [] }), getMounts: () => null, getTelemetry: () => null, getUsageHistory: () => null, getLoginExpiryWatch: () => null });

console.log('① the press');
{
  const S = await serve(routes(w)), links = am.poolLinksDir(w.pool), own = path.join(w.W.DATA, 'subs', w.pool); ok(w.chat.dir === path.join(links, w.chat.key) && signedIn(w.chat.dir) === true && signedIn(w.term.dir) === true && there(own), 'a chat and a terminal read their sign-in through a link of their own in the pool\'s folder', [w.chat.dir, signedIn(w.chat.dir)]);
  const r = await S.call('DELETE', `/api/accounts/${w.pool}`); await S.close();
  ok(r.status === 200 && !am.get(w.pool) && signedIn(w.chat.dir) === true && signedIn(w.term.dir) === true, 'the pool is gone, and both still find the sign-in where their program looks', [r.body, signedIn(w.chat.dir), signedIn(w.term.dir)]);
  ok(!there(w.over.dir) && !there(own) && fs.readdirSync(links).length === 2, 'what had ended leaves no link behind, nor does the pool its own', fs.readdirSync(links));
  const Was = M.load('src/accounts.js', anchored(read('src/accounts.js'), "    const live = new Set(running.map(String)), dir = this.poolLinksDir(id);", '    const live = new Set(), dir = this.poolLinksDir(id);', 'the links go with the pool'), 'links-go'), x = await world('apart-red', { accounts: Was }), S2 = await serve(routes(x)); await S2.call('DELETE', `/api/accounts/${x.pool}`); await S2.close();
  ok(signedIn(x.chat.dir) === 'ENOENT' && signedIn(x.term.dir) === 'ENOENT', 'RED (as it was): in the middle of its work each of them finds no sign-in any more', [signedIn(x.chat.dir), signedIn(x.term.dir)]);
  // Codex: one link for the whole pool, which is its program's home
  const cx = am.createCodexSubscription({ name: 'GPT' }).id, home = am.codexSubDir(cx); fs.writeFileSync(path.join(home, 'auth.json'), J({ auth_mode: 'chatgpt', tokens: { access_token: ['made', 'up'].join('-') } })); const cp = am.createPool({ name: 'GPTs', members: [cx], backend: 'codex' }).id, link = path.join(w.W.DATA, 'codex-subs', cp);
  am.remove(cp, { runningOn: () => ['s-gpt'] }); ok(!am.get(cp) && there(path.join(link, 'auth.json')), 'a Codex conversation keeps the pool\'s one link, which is its program\'s home', fs.readdirSync(path.dirname(link))); w.codex = { pool: cp, link };
}

console.log('② until it ends');
{
  const took = [], takes = (f) => { took.push(f); try { fs.unlinkSync(f); } catch { } };
  ok(am.leftGonePool(w.pool, w.chat.key, [w.term.key], takes) === true && !there(w.chat.dir) && signedIn(w.term.dir) === true, 'the first one ends: its link goes, the other\'s stays', took);
  am.leftGonePool(w.codex.pool, 's-gpt', ['s-other'], takes); const stays = there(w.codex.link); am.leftGonePool(w.codex.pool, 's-gpt', [], takes); ok(stays && !there(w.codex.link), 'the pool\'s one link stays while another conversation runs on it, and goes with the last');
  const pool2 = am.createPool({ name: 'Stands', members: [w.a] }).id; ok(am.leftGonePool(pool2, 's-x', [], takes) === false && am.leftGonePool(w.a, 's-x', [], takes) === false && am.leftGonePool('../x', 's', [], takes) === false, 'a pool that stands is not touched by it, nor what is no pool');
  // …and at a start of the hub: what an end did not take
  const dead = path.join(am.poolLinksDir(w.pool), 'cw-gone'), left = path.join(w.W.DATA, 'codex-subs', 'pool-00ff00ff00ff'); fs.symlinkSync(am.subDir(w.a), dead); fs.symlinkSync(am.subDir(w.a), left);
  const heldWas = am.held.bind(am); am.held = () => ({ code: 'EIO' }); am.sweepSessionPoolLinks(new Set([w.term.key]), { on: new Set() }); const kept = there(left); am.held = heldWas;
  am.sweepSessionPoolLinks(new Set([w.term.key]), { on: new Set(['pool-00ff00ff00ff']) }); const runs = there(left); am.sweepSessionPoolLinks(new Set([w.term.key]), { on: new Set() });
  ok(kept && runs && !there(left) && !there(dead) && signedIn(w.term.dir) === true && there(path.join(w.W.DATA, 'subs', pool2)), 'a start takes what nothing runs on, keeps what runs and every pool that stands, and takes nothing while the accounts cannot be read', { kept, runs, left: there(left), dead: there(dead) });
}

console.log('③ an account of it is removed meanwhile');
{
  const on = path.basename(fs.readlinkSync(w.term.dir)), r = am.remove(on, { chooseDefault: () => null }); ok(!!r.keptFolder && signedIn(w.term.dir) === true && am.keptSignIns().some((k) => k.id === on), 'the terminal still reads that folder through its link: it is kept, and said to be, till the terminal has ended', r);
  fs.unlinkSync(w.term.dir); const again = am.retryKeptWipe(on, {}); ok(again.cleared === true && !there(am.subDir(on)), '…then it can go', again);
}

console.log('④ what «Remove» on an account says');
{
  const dom = installPageDom(), { installManageAgents } = await import(pathToFileURL(path.join(REPO, 'src/lib/manage-agents.js')).href); class App { } installManageAgents(App, {});
  const asks = async (a, live) => { const page = Object.assign(new App(), { _accounts: { accounts: [a], defaultAccountId: null }, sidebar: { _webuiSessions: live } }), p = page._removeRow(a, () => { }); await new Promise((r) => setTimeout(r, 20)); const box = document.body.querySelectorAll('.confirm-dialog, .modal-overlay, .dialog-overlay, [role="dialog"]').at(-1), said = box.textContent; box.querySelectorAll('button').find((b) => /Cancel/.test(b.textContent)).click(); await p; return said; };
  const A = { id: 'sub-1', name: 'Direct', type: 'subscription', backend: 'claude', loggedIn: true }, P = { id: 'pool-1', name: 'Main', type: 'pooled', pooled: true, backend: 'claude', members: ['sub-1', 'sub-2'] }, s = (name, accountId) => ({ id: name, name, accountId });
  const none = await asks(A, [s('Other', 'sub-2')]), one = await asks(A, [s('Tax papers', 'sub-1')]), two = await asks(A, [s('Tax papers', 'sub-1'), s('Garden', 'sub-1')]), token = await asks({ ...A, loggedIn: false, oat: true }, [s('Tax papers', 'sub-1')]), pool = await asks(P, [s('Tax papers', 'pool-1')]);
  ok(!/keep working|run on it now|runs on it now/.test(none) && /One conversation runs on it now \(Tax papers\): it loses this sign-in/.test(one) && /2 conversations run on it now \(Tax papers, Garden\): they lose this sign-in/.test(two) && !/loses this sign-in/.test(token), 'of a subscription: which conversations lose their sign-in, by name; nothing where none runs, or where they run on a long-lived token', [none, one, two, token]);
  ok(/Conversations that run on the pool keep working/.test(pool), 'of a pool: that they go on, which is so now', pool);
  // (row B-333c) a program that keeps an account's conversations in the account's own folder: what becomes of them is in the question, with their number where the hub knows it
  const G = { id: 'agy-1', name: 'Studio', type: 'subscription', backend: 'antigravity', loggedIn: true }, was = globalThis.fetch, asked = [], told = async (a, n, live = []) => { globalThis.fetch = async (u) => { asked.push(String(u)); return { ok: true, status: 200, json: async () => ({ n }) }; }; try { return await asks(a, live); } finally { globalThis.fetch = was; } };
  const three = await told(G, 3), single = await told(G, 1), nought = await told(G, 0), unread = await told(G, null), runs = await told(G, 3, [s('Icons', 'agy-1')]), before = asked.length, claude = await told(A, 3, [s('Tax papers', 'sub-1')]);
  ok(/Afterwards its 3 conversations can only be read here, not continued, and they are gone from Antigravity[^.]*\. To keep one going, move it to another account first: “Switch billing…” in the conversation's menu\./.test(three) && /its one conversation can only be read/.test(single) && !/can only be read/.test(nought) && /its conversations can only be read/.test(unread) && !/null|undefined/.test(unread) && asked.every((u) => u.endsWith('/api/accounts/agy-1/conversations')), 'of an Antigravity account: how many conversations it has no more, and that they can still be read here; without a number where none is known, and nothing where there is none', [three, single, nought, unread, asked]);
  ok(/“Switch billing…” in the conversation's menu\.One conversation runs on it now \(Icons\) and stops\./.test(runs) && !/start it again/.test(runs), 'one that runs is one of them: it is moved before, for no other account goes on with it then', runs);
  ok(asked.length === before && !/can only be read|move it to another/.test(claude) && /start it again on another account/.test(claude), 'of a program that keeps them elsewhere nothing is asked and nothing said', [asked, claude]);
  // pressed again while the count is on its way: one question, and behind it the next press asks again
  const boxes = () => document.body.querySelectorAll('button').filter((b) => /^Cancel$/.test(b.textContent)), page2 = Object.assign(new App(), { _accounts: { accounts: [G], defaultAccountId: null }, sidebar: { _webuiSessions: [] } }), asks2 = []; let twice, again; globalThis.fetch = () => new Promise((r) => { asks2.push(() => r({ ok: true, status: 200, json: async () => ({ n: 3 }) })); });
  const press = () => { page2._removeRow(G, () => { }); }, come = async () => { for (const f of asks2.splice(0)) f(); await new Promise((r) => setTimeout(r, 30)); const n = boxes().length; for (const b of boxes()) b.click(); await new Promise((r) => setTimeout(r, 30)); return n; }, were = boxes().length;
  try { press(); press(); twice = await come() - were; press(); again = await come() - were; } finally { globalThis.fetch = was; }
  ok(twice === 1 && again === 1, 'pressed twice while the count is on its way: one question; pressed again behind it, it comes again', { twice, again, were });
  // …and the hub's own answer to it: by the count of the list itself, where a program keeps them with the account; null where that cannot be read
  const S = await serve(routes(w)), store = require(path.join(REPO, 'src/harnesses')).get('antigravity').store, real = store.countOf, its = w.am._state.accounts.find((x) => x.id === w.alone) || {}, be = its.backend, doorOf = async (id) => { const r = await S.call('GET', `/api/accounts/${id}/conversations`); return [r.status, r.body && r.body.n]; }, seen = [];
  const claude1 = await doorOf(w.alone); let counted, torn, unfolded; its.backend = 'antigravity'; try { unfolded = await doorOf(w.alone); store.countOf = async (id, o) => { seen.push([id, o.dataDir]); return 14; }; counted = await doorOf(w.alone); store.countOf = async () => { throw new Error('the disk'); }; torn = await doorOf(w.alone); } finally { store.countOf = real; its.backend = be; } const none1 = await doorOf('sub-nobody'); await S.close();
  ok(J([claude1, unfolded, counted, torn, none1[0]]) === J([[200, 0], [200, 0], [200, 14], [200, null], 404]) && J(seen) === J([[w.alone, path.join(w.W.DATA, 'data')]]), 'the hub answers by the count of the list: 0 for a program that keeps them elsewhere and for an account that has none, null where it cannot be read', { claude1, unfolded, counted, torn, none1, seen });
  await new Promise((r) => setTimeout(r, 80)); dom.restore();
}
report();
