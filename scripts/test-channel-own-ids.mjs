#!/usr/bin/env node
// THE ACCOUNT'S OWN IDS, KEPT (lane hub-loop-stalls, 2026-12-22; gate row `test-channel-own-ids`).
// Every message a channel window draws, and every message a conversation's thread index is built from (up to 5,000 in one turn), asks
// its adapter two things: who the account is (`isSelf`) and which organization is its own (`external`). Lark and Slack answered both
// from the sign-in, so each ask opened the account's whole sealed sign-in on the hub's one thread: about ten thousand opens for one
// page of a long chat, again whenever its thread index had left the 32 kept ones. `tokensFor(rec).ownIds(pick)` keeps the two PLAIN
// ids by the sealed text they were read from and the vault's epoch.
//   ① LOCKED, FIRST: a locked vault answers no kept id, opens nothing, and refuses by its name exactly as the release does.
//   ② ONE OPEN for a page of a 5,000-message chat and for forty chats after it, twice over; the rows equal the release's.
//      CONTROLS: the token store hands no `ownIds` (both adapters read the sign-in: a few opens at every page, for a page's messages are viewed
//      with the two ids asked once, B-54e3) — red; and each message asks for itself, as the release did: two opens a message — red.
//   ③ WHEN THEY GO: a renewal, another sign-in, a lock (then an unlock), a disconnect, an account removed and added again. CONTROLS: the sealed text not compared (another
//      sign-in is answered with the ids of the one before) — red; the lock not asked (a kept id answers while locked) — red.
//   ④ THE VAULT's «last used» of the channels' key moves when a sign-in itself is opened, never when a page is drawn.
//   ⑤ WHAT IS HANDED: the two ids, plain and bounded, whatever a pick answers; an instance with no vault; which adapters ask.
// Opens are COUNTED (the cipher's own door, node:crypto, each told by the sealed text it opens), never timed: the longest single
// page is printed beside the count, no bound.
// In process: the real engine, the real Lark and Slack modules, a made-up vault, made-up messages; no vendor is asked (a fetch throws).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
const IS = require(path.join(REPO, 'src/server/integration-store.js'));
const SB = require(path.join(REPO, 'src/secret-box.js'));
const { makeRecord } = require(path.join(REPO, 'src/channel-record.js'));
const { ok, report } = checker();
const ROOT = scratchDir('channel-own-ids');
const quiet = { log() {}, warn() {}, error() {} };

// ── the opens, counted at the cipher's own door (every sealed value of the hub is opened through it): each by its nonce, which is the
//    head of the sealed text — so an open of a SIGN-IN is told from an open of the vault's own entry or of an app's own value ──
let nonces = [];
const realDecipher = crypto.createDecipheriv;
crypto.createDecipheriv = function createDecipheriv(alg, key, iv, ...o) { nonces.push(Buffer.from(iv).toString('base64')); return realDecipher.call(this, alg, key, iv, ...o); };
/** `fn()` and what it cost: { value, opens, ms } — opens of any account's sign-in; ms is printed, never judged */
const counted = (eng, fn) => {
  const held = new Set(eng.adapterRecords().adapters.map((r) => String((r.auth || {}).tokenEnc || '').split('.')[0]).filter(Boolean));
  nonces = [];
  const t = process.hrtime.bigint(), value = fn(), ms = Number(process.hrtime.bigint() - t) / 1e6;
  return { value, opens: nonces.filter((x) => held.has(x)).length, ms };
};
/** …the same over an ask that is awaited: a page's log is read off the loop */
const countedAsync = async (eng, fn) => {
  const held = new Set(eng.adapterRecords().adapters.map((r) => String((r.auth || {}).tokenEnc || '').split('.')[0]).filter(Boolean));
  nonces = [];
  const t = process.hrtime.bigint(), value = await fn(), ms = Number(process.hrtime.bigint() - t) / 1e6;
  return { value, opens: nonces.filter((x) => held.has(x)).length, ms };
};

// ── the scene ──
const PW = 'correct horse battery staple';
const L = 'lark-1', S = 'slack-1', BIG = 5000, CHATS = 40, CHAT_MSGS = 100, SLACK_MSGS = 200;
const ME = 'ou_owner_a', ORG = 'org_home', SLACK_ME = 'U0OWNER', SLACK_ORG = 'T0HOME';
const clk = { t: Date.UTC(2026, 10, 2, 9, 0, 0) };
let seq = 0;
const larkSignIn = (o = {}) => ({ access_token: `made-up-access-${++seq}`, refresh_token: `made-up-refresh-${seq}`, expiresAt: clk.t + 3600e3, refreshExpiresAt: clk.t + 7 * 86400e3, openId: ME, tenantKey: ORG, name: 'Owner', ...o });
const slackSignIn = () => ({ access_token: `made-up-slack-${++seq}`, user: SLACK_ME, team: SLACK_ORG, userId: `${SLACK_ORG}/${SLACK_ME}`, scopes: ['channels:history'], name: 'Owner' });

/** a conversation's messages: one in five the owner's, one in three (of the others) from another organization, one in nine a reply */
function messagesOf(adapterId, convId, n) {
  const lark = adapterId === L, out = [], from = clk.t - 9 * 86400e3;
  for (let i = 0; i < n; i++) {
    const mine = i % 5 === 0, abroad = !mine && i % 3 === 0, id = mine ? (lark ? ME : SLACK_ME) : `${lark ? 'ou_p' : 'U0P'}${i % 11}`;
    out.push(makeRecord({ adapterId, convId, vendorId: `${convId}-m${i}`, at: from + i * 1000, text: `message ${i}`, author: { id, name: mine ? 'Owner' : `Person ${i % 11}` },
      ...(i % 9 === 8 ? { replyTo: `${convId}-m${i - 4}` } : {}), raw: lark ? { tenant_key: abroad ? 'org_away' : ORG, msg_type: 'text' } : { team: abroad ? 'T0AWAY' : SLACK_ORG } }));
  }
  return out;
}
/** ONE hub: its own folder and vault, two accounts signed in, their conversations stored; built LOCKED unless told. `handed` holds what
 *  the engine handed each adapter it made (the token store) and the adapter itself */
async function hub(engine, tag, { big = BIG, chats = CHATS, vault = true } = {}) {
  const dir = path.join(ROOT, tag);
  fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
  const ints = IS.create({ dataDir: dir, env: {}, log: quiet, broadcast: () => {} });
  const box = SB.secretBox(path.join(dir, '.channels-key'), { hasCiphertext: () => false });
  const account = (id, kind, label, token) => ({ id, kind, label, enabled: true, credentialKey: 'custom', credential: { appId: 'made-up-app', appSecretEnc: box.enc('made-up-app-value') },
    auth: { tokenEnc: box.enc(JSON.stringify(token)), expiresAt: clk.t + 7 * 86400e3, scopes: ['im:message'], user: 'Owner' }, lastPass: null, consecutiveFailures: 0, push: { enabled: false }, options: {} });
  fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [account(L, 'lark', 'Lark work', larkSignIn()), account(S, 'slack', 'Slack work', slackSignIn())] }));
  let v = null;
  if (vault) {
    v = VE.create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, now: () => clk.t });
    const set = await v.setup(PW, {});
    if (!set.ok) throw new Error(`harness: the made-up vault was not set up (${set.code || 'no code'})`);
    v.lock('door');
  }
  const eng = engine.create({ dataDir: dir, env: {}, integrations: ints, now: () => clk.t, fetch: async () => { throw new Error('no vendor in this suite'); }, log: quiet, broadcast: () => {}, serverSetting: () => undefined, liveSessions: () => [] });
  if (eng.pausedState()) throw new Error('harness: the made-up list of conversations is not read yet');
  const handed = new Map(), create = eng.registry.create;
  eng.registry.create = (kind, rec, deps) => { const adapter = create(kind, rec, deps); handed.set(rec.id, { tokens: deps.tokens, adapter }); return adapter; };
  const convs = [[L, 'oc_big', big], [S, 'C0ROOM', SLACK_MSGS], ...Array.from({ length: chats }, (_, i) => [L, `oc_${i}`, CHAT_MSGS])];
  for (const [a, c, n] of convs) await eng.store.appendRecords(a, c, messagesOf(a, c, n));   // the append answers once it stands on the disk (record 4764)
  await eng.store.index.update(() => { for (const [a, c] of convs) Object.assign(eng.store.index.entry(a, c), { title: `Chat ${c}`, kind: 'group', lastAt: clk.t - 5 * 86400e3, unread: 0, readAt: clk.t, convCaps: { read: 'yes', sendAs: [], why: null, at: clk.t } }); });
  const h = { dir, v, eng, handed, account,
    rec: (id) => eng.adapterRecords().adapters.find((r) => r.id === id),
    live: async (id) => { await eng.revisionsPassOf(id); },   // the engine makes the account's adapter (nothing fresh in the scene: no message is asked for again)
    page: (a, c) => countedAsync(eng, () => eng.messagesAsync(a, c, { limit: 50 })),
    unlock: async () => { const r = await v.unlock(PW, {}); if (!r.ok) throw new Error(`harness: the made-up vault did not open (${r.code || 'no code'})`); },
    seal: (id, token) => { const r = h.rec(id); r.auth = { ...r.auth, tokenEnc: eng.secrets.seal(JSON.stringify(token)) }; } };
  await h.live(L); await h.live(S);
  return h;
}
const mine = (rows) => (rows || []).filter((r) => r.author && r.author.isSelf).length;
const abroad = (rows) => (rows || []).filter((r) => r.author && r.author.external).length;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const waiters = (h) => { const s = h.v.blockedSummary(); return { count: s.count, refusals: s.refusals, actors: s.actors.map((a) => [a.actor, a.verbs]) }; };
const refusal = async (h, id) => { try { await h.handed.get(id).adapter.apiBearer(); return 'answered'; } catch (e) { return `${e.code}: ${e.message}`; } };

// ── the copies ──
const M = mutantCopies('channel-own-ids', REPO);
const SRC = engineSource(REPO), FILE = 'src/server/channels-engine.js';
const noKept = anchored(SRC, '      read,\n      ownIds,\n', '      read,\n', 'the release\'s road: the token store hands no kept ids');
const release = M.load(FILE, noKept, 'release');
const each = M.load(FILE, anchored(noKept, 'function viewOf(rec, r, field = null, own = null) {', 'function viewOf(rec, r, field = null, own = null) { own = null;', 'each message asks for itself'), 'each');
const noSealed = M.load(FILE, anchored(SRC, 'ids.sealed !== sealed || ids.vault', 'ids.vault', 'the sealed text is not compared'), 'no-sealed');
const noLock = M.load(FILE, anchored(anchored(SRC, ' || ids.epoch !== epoch)) ids = null;', ')) ids = null;', 'the vault\'s epoch is not compared'),
  "if (!sealed || (v && v.state() === 'locked')) {", 'if (!sealed) {', 'the lock is not asked'), 'no-lock');

console.log('① a locked vault, first');
const W = await hub(ENG, 'cure'), X = await hub(release, 'release', { chats: 3 });
{
  const a = await W.page(L, 'oc_0'), b = await X.page(L, 'oc_0'), sa = await W.page(S, 'C0ROOM'), sb = await X.page(S, 'C0ROOM');
  ok(a.value.length === 50 && a.opens + sa.opens === 0 && mine(a.value) + mine(sa.value) === 0 && abroad(a.value) + abroad(sa.value) === 0, 'LOCKED: a Lark page and a Slack page are drawn, nothing is opened, no message is said to be the owner\'s own', { rows: a.value.length, opens: a.opens + sa.opens });
  ok(same(a.value, b.value) && same(sa.value, sb.value), 'LOCKED: both pages equal the release\'s, row for row');
  const w = waiters(W), x = waiters(X);
  ok(same(w, x) && ['Lark work', 'Slack work'].every((n) => w.actors.some(([who]) => who === n)), `LOCKED: the vault names both accounts among those it stopped, each as often as at the release (${w.refusals} refusals)`, { cure: w, release: x });
  const rw = [await refusal(W, L), await refusal(W, S)], rx = [await refusal(X, L), await refusal(X, S)];
  ok(same(rw, rx) && rw.every((r) => r.startsWith('vault-locked: ')), 'LOCKED: the bearer is refused by its name, `vault-locked`, in the release\'s own words', { cure: rw, release: rx });
  let asked = 0;
  const own = W.handed.get(L).tokens.ownIds(() => { asked++; return { id: ME, tenant: ORG }; });
  ok(own === null && asked === 0 && W.handed.get(L).tokens.read().why === 'vault-locked' && X.handed.get(L).tokens.ownIds === undefined, 'LOCKED: the kept ids answer null and hand no sign-in to the pick; the release\'s token store has no such door');
}

console.log('② one open for everything a window draws');
await W.unlock(); await X.unlock();
let openedAt = null;
{
  openedAt = clk.t;
  const a = await W.page(L, 'oc_big'), b = await X.page(L, 'oc_big');
  ok(a.opens === 1, `a page of a ${BIG}-message chat, its thread index built from every one: ONE open of the sign-in (the longest single page ${a.ms.toFixed(0)} ms here; the release's road ${b.ms.toFixed(0)} ms)`, { opens: a.opens });
  const Y = await hub(each, 'each', { chats: 0 }); await Y.unlock();
  const y = await Y.page(L, 'oc_big'), ys = await Y.page(S, 'C0ROOM'), b2 = await X.page(L, 'oc_big');
  ok(b.opens > 1 && b2.opens > 1 && y.opens >= 2 * BIG && ys.opens >= 2 * SLACK_MSGS && same(y.value, a.value), `CONTROLS: with no kept ids ${b.opens} opens for the same page, then ${b2.opens} each time again; asked by each message, ${y.opens} (Slack's page: ${ys.opens}) — red`, { opens: b.opens, again: b2.opens, each: y.opens, slack: ys.opens });
  ok(same(a.value, b.value) && mine(a.value) === 10 && abroad(a.value) > 0, `the page equals the release's, row for row (${mine(a.value)} of 50 the owner's own, ${abroad(a.value)} from another organization)`, { mine: mine(a.value), abroad: abroad(a.value) });
  clk.t += 60e3;
  let n = 0, longest = 0;
  for (let round = 0; round < 2; round++) for (let i = 0; i < CHATS; i++) { const p = await W.page(L, `oc_${i}`); n += p.opens; longest = Math.max(longest, p.ms); if (mine(p.value) !== 10) n += 1e6; }
  const again = await W.page(L, 'oc_big');
  ok(n + again.opens === 0, `${CHATS} chats of ${CHAT_MSGS} messages, twice over (more than the kept thread indexes), then the first page again: no open (the longest ${longest.toFixed(0)} ms, the first page again ${again.ms.toFixed(0)} ms)`, { opens: n + again.opens });
  const sa = await W.page(S, 'C0ROOM'), sb = await X.page(S, 'C0ROOM');
  ok(sa.opens === 1 && sb.opens > 1 && (await W.page(S, 'C0ROOM')).opens === 0, `Slack the same: one open, then none (with no kept ids: ${sb.opens})`, { cure: sa.opens, release: sb.opens });
  ok(same(sa.value, sb.value) && mine(sa.value) === 10, 'Slack\'s page equals the release\'s, row for row', { mine: mine(sa.value) });
  const list = counted(W.eng, () => W.eng.digest());
  ok(list.opens === 0, 'the channels\' list: no open', { opens: list.opens });
}

console.log('④ the vault\'s «last used»');
{
  // the Lark sign-in was opened at `openedAt`; Slack's a minute later: the store's key is one, its «last used» the later of the two
  const at = () => W.v.lastUse('channels').at, slackAt = at();
  ok(slackAt === openedAt + 60e3, 'it stands at the last open of a sign-in', { lastUsed: slackAt, opened: openedAt + 60e3 });
  clk.t += 60e3;
  await W.page(L, 'oc_big'); await W.page(S, 'C0ROOM'); await X.page(L, 'oc_0');
  ok(at() === slackAt && X.v.lastUse('channels').at === clk.t, 'pages drawn a minute later leave it where it stood (the release\'s road moves it with every page)', { cure: at(), release: X.v.lastUse('channels').at });
  W.handed.get(L).tokens.read();
  ok(at() === clk.t, 'the sign-in itself read (what a fetch, a send and a renewal do): it moves', { lastUsed: at() });
}

console.log('③ when the kept ids go');
{
  // a RENEWAL through the token store's own writer; the sign-in before it named no organization (an older consent)
  for (const h of [W, X]) h.seal(L, larkSignIn({ tenantKey: null }));
  const before = await W.page(L, 'oc_1'), beforeX = await X.page(L, 'oc_1');
  ok(before.opens === 1 && abroad(before.value) === 0 && mine(before.value) === 10 && same(before.value, beforeX.value), 'a sign-in that names no organization: read once, nobody is said to be from another one', { opens: before.opens, abroad: abroad(before.value) });
  for (const h of [W, X]) { const r = await h.handed.get(L).tokens.write(larkSignIn(), { expiresAt: clk.t + 3600e3, scopes: ['im:message'] }); if (!r.written) throw new Error('harness: the renewal was not stored'); }
  const after = await W.page(L, 'oc_1'), afterX = await X.page(L, 'oc_1');
  ok(after.opens === 1 && abroad(after.value) > 0 && same(after.value, afterX.value) && (await W.page(L, 'oc_1')).opens === 0, 'A RENEWAL: the new sealed text is read once, its organization known on the very next page', { opens: after.opens, abroad: abroad(after.value) });
  // ANOTHER SIGN-IN: another person's ids
  for (const h of [W, X]) h.seal(L, larkSignIn({ openId: 'ou_p1' }));
  const other = await W.page(L, 'oc_2'), otherX = await X.page(L, 'oc_2');
  const selves = (rows) => [...new Set(rows.filter((r) => r.author.isSelf).map((r) => r.author.id))];
  ok(other.opens === 1 && same(selves(other.value), ['ou_p1']) && same(other.value, otherX.value), 'ANOTHER SIGN-IN: the new one\'s ids at once, never the ones before', { opens: other.opens, selves: selves(other.value) });
  // A LOCK, with the ids kept; then an unlock
  for (const h of [W, X]) h.v.lock('door');
  const held = await W.page(L, 'oc_2'), heldX = await X.page(L, 'oc_2'), stopped = waiters(W);
  ok(held.opens === 0 && mine(held.value) === 0 && W.handed.get(L).tokens.ownIds(() => ({ id: 'x' })) === null && same(held.value, heldX.value) && same(stopped, waiters(X)) && stopped.actors.some(([who]) => who === 'Lark work'), 'LOCKED again with the ids kept: they do not answer, nothing is opened, the vault names who it stopped, the page equals the release\'s', { opens: held.opens, mine: mine(held.value), stopped });
  for (const h of [W, X]) await h.unlock();
  const open = await W.page(L, 'oc_2');
  ok(open.opens === 1 && same(open.value, other.value) && (await W.page(L, 'oc_2')).opens === 0, 'UNLOCKED: read again once, then kept', { opens: open.opens });
  // A DISCONNECT, by the engine's own door
  const old = W.handed.get(L).tokens;
  for (const h of [W, X]) { await h.eng.disconnect(L); await h.live(L); }
  const gone = await W.page(L, 'oc_2'), goneX = await X.page(L, 'oc_2');
  ok(gone.opens === 0 && old.ownIds(() => ({ id: 'x' })) === null && W.handed.get(L).tokens.ownIds(() => ({ id: 'x' })) === null && mine(gone.value) === 0 && same(gone.value, goneX.value), 'DISCONNECTED: no id is left, in the token store it was read through or in the new one', { opens: gone.opens, mine: mine(gone.value) });
  const slack = await W.page(S, 'C0ROOM');
  ok(mine(slack.value) === 10, 'the other account\'s own ids stand (each account keeps its own)');

  // the controls
  const A = await hub(noSealed, 'no-sealed', { big: 60, chats: 1 });
  await A.unlock(); await A.page(L, 'oc_big');
  A.seal(L, larkSignIn({ openId: 'ou_p1' }));
  ok(same(selves((await A.page(L, 'oc_0')).value), [ME]), 'CONTROL: the sealed text not compared — another sign-in is answered with the ids of the one before: red');
  const B = await hub(noLock, 'no-lock', { big: 60, chats: 1 });
  await B.unlock(); await B.page(L, 'oc_big'); B.v.lock('door');
  const was = waiters(B).refusals, leak = await B.page(L, 'oc_0');
  ok(mine(leak.value) === 10 && waiters(B).refusals === was, 'CONTROL: the lock not asked — the kept ids answer while the vault is locked, and it names nobody: red', { mine: mine(leak.value), refusals: waiters(B).refusals - was });
  A.eng.stop(); B.eng.stop();
}

console.log('⑤ what is handed, and to whom');
{
  const t = W.handed.get(S).tokens;
  W.seal(S, slackSignIn());
  let seen = 0;
  const first = t.ownIds((x) => { seen++; return { id: x.user, tenant: 'T'.repeat(300), access_token: x.access_token, whole: x }; });
  ok(same(first, { id: SLACK_ME, tenant: null }) && same(t.ownIds(() => { seen++; return { id: 'another' }; }), first) && seen === 1, 'a pick is asked once a sealed text; only the two ids come back, whatever it answered, an over-long one as null', { first, seen });
  W.seal(S, slackSignIn());
  ok(same(t.ownIds(() => ({ id: { user: 'U1' }, tenant: 7 })), { id: null, tenant: null }) && same(t.ownIds(() => ({ id: 'late' })), { id: null, tenant: null }), 'an id that is no plain text is null, and stays the answer of that sealed text');
  W.seal(S, slackSignIn());
  const copy = t.ownIds((x) => ({ id: x.user, tenant: x.team }));
  copy.id = 'changed by a caller';
  ok(same(t.ownIds(() => ({})), { id: SLACK_ME, tenant: SLACK_ORG }), 'a caller\'s copy is its own: what it changes is not what is kept');
  W.rec(S).auth.tokenEnc = 'AAAA.BBBB.CCCC';
  let picked = 0;
  const shut = counted(W.eng, () => [1, 2].map(() => t.ownIds(() => { picked++; return { id: 'x' }; })));
  ok(same(shut.value, [{ id: null, tenant: null }, { id: null, tenant: null }]) && picked === 0 && shut.opens === 2, 'a sign-in that cannot be opened: both null, nothing handed to the pick, nothing kept — one try an ask, as at the release', { value: shut.value, tries: shut.opens });
  const N = await hub(ENG, 'no-vault', { big: 60, chats: 1, vault: false });
  const p = await N.page(L, 'oc_big');
  ok(p.opens === 1 && mine(p.value) === 10 && (await N.page(L, 'oc_0')).opens === 0, 'an instance with no vault: one open, then none', { opens: p.opens, mine: mine(p.value) });
  await N.eng.remove(L);
  await N.eng.store.adapters.update((t) => { t.adapters.push(N.account(L, 'lark', 'Lark again', larkSignIn({ openId: 'ou_p1' }))); }); await N.live(L);
  ok(N.handed.get(L).tokens.ownIds((x) => ({ id: x.openId, tenant: x.tenantKey })).id === 'ou_p1', 'an account REMOVED and added again under the same id: the new sign-in\'s own ids, never the removed one\'s');
  const text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const files = fs.readdirSync(path.join(REPO, 'src/channels')).filter((f) => f.endsWith('.js')).sort();
  const askers = files.filter((f) => /\btokens\.ownIds\(/.test(text(`src/channels/${f}`)));
  ok(same(askers, ['lark.js', 'slack.js']), 'CENSUS: the two adapters whose own ids live in the sign-in ask for the kept ones; no other adapter names them', askers);
  N.eng.stop();
}

W.eng.stop(); X.eng.stop();
crypto.createDecipheriv = realDecipher;
report();
