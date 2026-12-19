#!/usr/bin/env node
// test-channel-allmail-walk — B-5ab4 unit 3, C2 + C4c (lane lg-providers, 主开发 r9316 / r9356): THE ALL-MAIL WALK LANDS COLD.
// A PERSON's press on a mail account («Fetch all earlier mail», the owner's own) lists every earlier thread of the mailbox, names
// each ONCE (its FIRST message: so the older mail's list is ordered by when each thread BEGAN, r9356 fork 2) and lands the named ones
// in the account's cold archive — up to 2 048 a landing, collected across listing pages (fork 1); the record's check and the walk's
// cursor are written only after the landing's manifest is durable. FAST, in-process: the REAL channels engine over a STAND-IN mail
// adapter (its two reads: a page of the mailbox's thread ids, a thread's name) and the REAL cold store in this suite's own folder; the
// Gmail adapter's own two reads over a stubbed fetch. No real account, no vendor call, no network. The engine's next look is injected
// (`walkLater`): the suite advances the engine's clock by each look's wait and awaits it, so a walk of many minutes runs at once.
// THE LEGS, each with its RED (a copy of the product with ONE named edit, written outside the tree):
//   ⓪ Gmail's two reads: the whole mailbox by its own query (ids only, the vendor's next page); a refused page token typed; a thread
//     named from its FIRST message, never cached; its first message gone: the thread read, its EARLIEST remaining date (r9356 fork 2)
//   ① who presses: the owner only; an account whose mailbox identity is not known is refused by name and nothing starts (r9356 (4))
//   ② nothing starts by itself: a hub where nobody pressed stays dark — the cold store not started, no archive folder (r9356 (4))
//   ③ the walk: every earlier thread named once, the hot ones never; landings of up to 2 048 across pages; the check, the cursor, the
//     archive's bytes on the record (equal to the segments on disk); each thread under its first message's date
//   ④ a second walk adds nothing
//   ⑤ a stop at each of the FOUR points (before the segment is durable; the segment, not its manifest; the manifest, not the record;
//     after the record): a new process goes on — every thread exactly once, none lost
//   ⑥ a torn segment is listed again
//   ⑦ the share's ceiling; a person first (the live work goes ahead, a person's own pass is served inside the walk's minute)
//   ⑧ the manifest's byte bound: named, and the walk ENDS there by name, nothing dropped
//   ⑨ an account's removal keeps its archive — the files stay, the sentence says so with its size (r9356 (5))
//   ⑩ the card's words (C4c): the rate from held numbers and no total, «ordered by when each thread began», each state by name
//   ⑪–⑰ the follow (主开发 r9469): the account's own Mailbox setting, a batch never twice, the ends by name, the last page, a person
//     first inside a step, a Stop lands what is held, the vendor's refusals
//   ⑱ the second follow (主开发 r9523): after an END there is no next page — the done card names what it fetched (the setting it listed
//     under, kept on the record) and how a new fetch takes more; an end that offers its press names what that press fetches NOW
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const FACT_MS = 20000;
const harness = (what) => ok(false, `the suite waited ${FACT_MS} ms for ${what} — it never came (a harness line, never a leg's verdict)`);
const turns = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((z) => setImmediate(z)); };

const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const fake = require(path.join(REPO, 'src/channels/fake.js'));
const CF = require(path.join(REPO, 'src/channel-cold-format.js'));
const CW = require(path.join(REPO, 'src/cold-walk.js'));
const CC = require(path.join(REPO, 'src/channel-caps.js'));
const { safeSeg } = require(path.join(REPO, 'src/channel-store.js'));
const { makeRecord, makeConversation } = require(path.join(REPO, 'src/channel-record.js'));
const gmail = require(path.join(REPO, 'src/channels/gmail.js'));
const ROOT = scratch('chan-allmail-walk');
fs.rmSync(ROOT, { recursive: true, force: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const MUTE = mutantCopies('chan-allmail-walk', REPO);
const ENGINE_SRC = engineSource(REPO);
const GB = 1024 * 1024 * 1024;
const quiet = { log() {}, warn() {}, error() {}, info() {} };
const T0 = Date.UTC(2026, 10, 1);
const ACCT = 'mw';
// ⏱ EACH LEG's COST: a leg header (a circled number) closes the leg before it with its milliseconds — printed, never judged
{ const log0 = console.log; let at = Date.now(), leg = 'the start'; console.log = (...a) => { const s = String(a[0] == null ? '' : a[0]); if (/^[①-⑳⓪]/.test(s)) { log0(`  ⏱ ${leg}: ${Date.now() - at} ms`); at = Date.now(); leg = s.slice(0, 1); } log0(...a); }; }

/** a thread id in the vendor's own minted shape (16 hex, as Gmail's) — made up, never a real mailbox's */
const tid = (i) => (0x18c4a00000000000n + BigInt(i)).toString(16);
/** THE STAND-IN MAILBOX: `n` threads, newest first (the listing's order), each BEGAN an hour before the next newer one; the first `hot`
 *  are the account's live list (born hot by the pass); pages of `page` ids, the vendor's next page token an offset */
function mailWorld({ n = 260, hot = 3, page = 100 } = {}) {
  // labels: one thread in two the inbox's, one in four «Work», one in four «Personal» (the account's own Mailbox setting chooses)
  const threads = Array.from({ length: n }, (_, i) => ({ id: tid(i), title: `Made-up thread ${i}`, from: i % 2 ? 'userW' : 'userN', began: T0 - 86400e3 - i * 3600e3, labels: i % 2 === 0 ? ['INBOX'] : i % 4 === 1 ? ['Work'] : ['Personal'] }));
  return { threads, byId: new Map(threads.map((t) => [t.id, t])), hot, page, pages: [], queries: [], named: [], spent: [], refuse: new Set(), gone: new Set(), failNext: [], nameFail: null, gate: null, atGate: 0, listed: 0, authState: null, onName: null };
}
function mailMod(world) {
  return {
    kind: 'mfk',
    caps: { ...fake.fakePoll.caps, receive: 'poll', olderHistory: 'none', walk: 'all-mail', budget: { unit: 'quota-unit', default: 3000, settingKey: null, metered: true } },
    create(record, deps) {
      const meter = (u) => { world.spent.push({ at: world.clock ? world.clock() : 0, units: u }); if (deps.meter) deps.meter(u); };
      return {
        auth: { async state() { return world.authState || { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
        async listConversations() { if (world.gate) { world.atGate++; await world.gate; } if (deps.meter) deps.meter(10); world.listed++; return { conversations: world.threads.slice(0, world.hot).map((t) => makeConversation({ id: t.id, vendorId: t.id, title: t.title, kind: 'group', participants: t.from, lastAt: t.began + 60e3 })), cursor: null, complete: true }; },
        async convCaps() { if (deps.meter) deps.meter(1); return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
        // a live thread's first read: ONE message (its anchor) — the live work then owes nothing, as on a hub that has read its list
        async history(id, { anchor = null } = {}) {
          if (world.gate) { world.atGate++; await world.gate; }
          if (deps.meter) deps.meter(1);
          const t = world.byId.get(id);
          if (!t || anchor) return { records: [], anchor, reachedAnchor: true, complete: true };
          const m = makeRecord({ adapterId: record.id, convId: id, vendorId: `${id}-m1`, at: t.began + 60e3, author: { id: 'userw', name: 'userW', isSelf: false, isBot: false }, text: `${t.title}, its newest message (made up)`, mentions: [], attachments: [], replyTo: null, threadKey: id, raw: {} });
          return { records: [m], anchor: `${id}-m1`, reachedAnchor: true, complete: true };
        },
        // the all-mail walk's two reads (src/channels/gmail.js allMailPage / nameThread), metered in the vendor's own units
        // THE ACCOUNT's OWN MAILBOX SETTING, as Gmail's allMailPage reads it (r9469): the record's options AS THEY STAND (inbox by default,
        // all, these labels); a token given for another query is never handed on (`restarted`: its own first page)
        async allMailPage({ cursor = null, limit = 100, listedBy = null } = {}) {
          const o = record.options || {}, scope = o.scope || 'inbox';
          const want = scope === 'all' ? null : scope === 'labels' ? String(o.labels || '').split(',').map((x) => x.trim()).filter(Boolean) : ['INBOX'];
          const q = want ? `labels:${want.join(',')}` : 'all';
          const restarted = !!(cursor && listedBy != null && String(listedBy) !== q);
          const tok = restarted ? null : cursor;
          meter(10); world.pages.push(tok); world.queries.push(q);
          const f = world.failNext.shift();
          if (f) { const e = new CH.ChannelError(f.code, f.words || 'refused', { retryable: true, detail: f.detail || {} }); if (f.retryAfterSec) e.retryAfterSec = f.retryAfterSec; throw e; }
          if (tok && world.refuse.has(tok)) { world.refuse.delete(tok); throw new CH.ChannelError('vendor-error', 'Invalid pageToken', { retryable: false, detail: { status: 400, cursorRefused: true } }); }
          const list = want ? world.threads.filter((t) => t.labels.some((l) => want.includes(l))) : world.threads;
          const at = tok ? Number(String(tok).slice(4)) : 0, size = Math.min(world.page, Number(limit) || 100);
          return { ids: list.slice(at, at + size).map((t) => t.id), next: at + size < list.length ? `tok-${at + size}` : null, query: q, restarted, as: { scope, labels: String(o.labels || ''), query: String(o.query || '') } };
        },
        async nameThread(id) {
          meter(20); world.named.push(id);
          if (world.onName) world.onName(id, world.named.length);
          const f = world.nameFail && world.nameFail(id, world.named.length);
          if (f) throw f;
          if (world.gone.has(id)) throw new CH.ChannelError('not-found', 'that thread is gone');
          const t = world.byId.get(id);
          return { id, title: t.title, participants: t.from, lastAt: t.began };
        },
      };
    },
  };
}
const row = (id, kind, extra = {}) => ({ id, kind, label: id, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: false, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null, ...extra });
const OWN = { email: 'userl@example.invalid' };
const mailRow = (id, extra = {}) => row(id, 'mfk', { identity: { ...OWN }, linkedAt: T0 - 400 * 86400e3, options: { scope: 'all' }, ...extra });
const coldDir = (dir, acct = ACCT) => path.join(dir, 'channels', safeSeg(acct), 'cold');
/** every archive folder under a data folder (none on a dark hub) */
const coldFolders = (dir) => { const base = path.join(dir, 'channels'); try { return fs.readdirSync(base, { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(base, e.name, 'cold'))).map((e) => e.name); } catch { return []; } };
const sha1 = (b) => crypto.createHash('sha1').update(b).digest('hex');
/** THE ARCHIVE AS THE DISK HOLDS IT: the manifest, every segment it names read whole (a torn one skipped and named), the ids landed */
function archiveOnDisk(dir, acct = ACCT) {
  const folder = coldDir(dir, acct);
  let man = null;
  try { man = JSON.parse(fs.readFileSync(path.join(folder, 'manifest.json'), 'utf8')); } catch { return { man: null, ids: [], lines: [], bytes: 0, files: fs.existsSync(folder) ? fs.readdirSync(folder).sort() : [], torn: [] }; }
  const ids = [], lines = [], torn = [];
  let bytes = 0;
  for (const s of man.segs || []) {
    const f = path.join(folder, `seg-${String(s.seg).padStart(6, '0')}.vsc`);
    let b;
    try { b = fs.readFileSync(f); } catch { torn.push(s.seg); continue; }
    bytes += b.length;
    const p = CF.parse(new Uint8Array(b), {}, { sum: sha1 });
    for (const l of p.threads) { ids.push(l.id); lines.push(l); }
  }
  return { man, ids, lines, bytes, files: fs.readdirSync(folder).sort(), torn };
}
const sameSet = (a, b) => a.length === b.length && new Set(a).size === a.length && b.every((x) => new Set(a).has(x));
const engines = [];
/** A world: the stand-in mailbox, the REAL engine (or a patched copy) over its own data folder, settings `SS`, the injected looks. */
async function mkWorld({ world = null, dataDir = null, rows = null, mod = ENG, SS = null, start = false, pass = true, before = null } = {}) {
  const wd = world || mailWorld();
  const registry = CH.createChannelRegistry(); registry.register(mailMod(wd));
  const dir = dataDir || path.join(ROOT, `w${engines.length + 1}`);
  if (!dataDir) { fs.mkdirSync(path.join(dir, 'channels'), { recursive: true }); fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: rows || [mailRow(ACCT)] })); }
  if (before) before(dir);
  const ss = SS || { 'channels.retention': 'keep', 'channels.walkBudgetSharePct': 50 };
  const clk = { t: T0 };
  const looks = [];
  wd.clock = () => clk.t;
  const eng = mod.create({ dataDir: dir, registry, env: {}, now: () => clk.t, broadcast: () => {}, serverSetting: (k) => ss[k], liveSessions: () => [],
    deliver: { async deliverToConversation() { return { ok: true, lane: 'message' }; }, stashFor() {} }, log: quiet, censusTimer: () => ({ cancel() {} }),
    walkLater: (id, wait, run) => looks.push({ id, wait, run }), diskRead: () => ({ free: 100 * GB, total: 1000 * GB }) });
  engines.push(eng);
  if (pass) for (let i = 0; i < 5; i++) { await eng.pass(ACCT, { force: true }); const live = eng.store.index.live(); if (wd.threads.slice(0, wd.hot).every((t) => live[`${ACCT}/${t.id}`] && live[`${ACCT}/${t.id}`].anchor)) break; }   // as the step-3A suite: the live list read whole first
  if (start) eng.start();
  const recOf = (id) => eng.adapterRecords().adapters.find((r) => r.id === id);
  const rec = () => recOf(ACCT);
  const walk = (id = ACCT) => { const r = recOf(id); return r && r.coldWalk ? CW.viewOf(CW.readColdWalk(r.coldWalk)) : null; };
  return { eng, world: wd, SS: ss, clk, looks, dir, rec, recOf, walk, row: (id = ACCT) => (eng.digest().adapters || []).find((a) => a.id === id) };
}
const mkCut = () => { const c = { hit: false }; c.promise = new Promise((z) => { c.fire = () => { c.hit = true; z(); }; }); return c; };
/** Run the looks: each advances the clock by its wait and is awaited (a stop point `cut` ends the drive: its step never returns);
 *  `until` ends it early; ends when the walk is off and no look is owed. */
async function drive(W, { max = 2500, until = null, cut = null, expectEnd = true } = {}) {
  let n = 0;
  for (; n < max; n++) {
    if (until && until()) break;
    const t0 = Date.now();
    while (!W.looks.length && !(cut && cut.hit) && W.walk() && W.walk().on && Date.now() - t0 < FACT_MS) await new Promise((r) => setImmediate(r));
    if (cut && cut.hit) break;
    if (!W.looks.length) { if (W.walk() && W.walk().on) harness('the walk\'s next look'); break; }
    const l = W.looks.shift();
    W.clk.t += l.wait;
    if (cut) await Promise.race([l.run(), cut.promise]); else await l.run();
    if (cut && cut.hit) break;
  }
  if (n >= max && expectEnd) ok(false, `the suite drove ${max} looks and the walk did not end — a harness line; the walk: ${JSON.stringify(W.walk())}`);
  return n;
}
const engineCopy = (edits, tag) => { let e = ENGINE_SRC; for (const [a, b, what] of edits) e = anchored(e, a, b, what); return MUTE.load('src/server/channels-engine.js', e, `cw-${tag}`); };

try {
// ── ⓪ GMAIL's OWN TWO READS ────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⓪ Gmail\'s two reads: the threads THE ACCOUNT\'s OWN MAILBOX SETTING covers, ids only; a thread named from its FIRST message, never cached');
{
  const jsonRes = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
  const hdr = (name, value) => ({ name, value });
  const gm = (mod, options = {}) => {
    const calls = [];
    const fetchFn = async (url) => {
      const u = new URL(String(url));
      if (u.hostname === 'oauth2.googleapis.com') return jsonRes({ access_token: 'ya', expires_in: 3600 });
      const p = u.pathname.replace(/^\/gmail\/v1\/users\/me/, '');
      calls.push({ p, q: u.searchParams.get('q'), token: u.searchParams.get('pageToken'), max: u.searchParams.get('maxResults') });
      if (p === '/threads') {
        if (u.searchParams.get('pageToken') === 'stale') return jsonRes({ error: { code: 400, message: 'Invalid pageToken' } }, 400);
        return jsonRes({ threads: [{ id: tid(1), snippet: 'made-up', historyId: '7' }, { id: tid(2), snippet: 'made-up', historyId: '7' }], nextPageToken: 'p2' });
      }
      let m;
      if ((m = /^\/messages\/([^/]+)$/.exec(p))) {
        if (m[1] === tid(2)) return jsonRes({ error: { code: 404, message: 'Requested entity was not found.' } }, 404);
        return jsonRes({ id: m[1], threadId: m[1], internalDate: String(T0 - 9e6), labelIds: ['INBOX'], payload: { headers: [hdr('Subject', 'Made-up first subject'), hdr('From', 'userW <userw@example.invalid>')] } });
      }
      if ((m = /^\/threads\/([^/]+)$/.exec(p))) {
        return jsonRes({ id: m[1], historyId: '7', messages: [
          { id: tid(901), threadId: m[1], internalDate: String(T0 - 5e6), labelIds: ['INBOX'], payload: { headers: [hdr('Subject', 'Re: made-up kept'), hdr('From', 'userN <usern@example.invalid>')] } },
          { id: tid(902), threadId: m[1], internalDate: String(T0 - 1e6), labelIds: ['INBOX'], payload: { headers: [hdr('From', 'userW <userw@example.invalid>')] } },
          { id: tid(903), threadId: m[1], internalDate: String(T0 - 2e5), labelIds: ['DRAFT'], payload: { headers: [] } }] });
      }
      return jsonRes({ error: { code: 404, message: `unrouted ${p}` } }, 404);
    };
    let st = {};
    const tok = { token: { access_token: 'ya', expiresAt: T0 + 3600e3, refresh_token: 'r', scopes: [mod.SCOPE], email: OWN.email } };
    const a = mod.create({ id: 'gmail-cw', options }, { now: () => T0, fetch: fetchFn, named: () => false, state: { read: () => st, write: async (x) => { st = { ...st, ...x }; } },
      tokens: { read: () => ({ token: tok.token, why: null }), async write(t) { tok.token = t; }, async clear() {} }, resolveIntegration: () => ({ values: { clientId: 'c', clientSecret: 's' }, why: null }), log: { warn() {}, log() {} } });
    return { a, calls };
  };
  const run = async (mod) => {
    const { a, calls } = gm(mod);
    const page = await a.allMailPage({});
    // the account's own Mailbox setting (r9469): «These labels: Work», then «All mail»; a token given for another query is never handed on
    const W2 = gm(mod, { scope: 'labels', labels: 'Work' }), work = await W2.a.allMailPage({}), moved = await W2.a.allMailPage({ cursor: 'p2', listedBy: 'label:INBOX' });
    const W3 = gm(mod, { scope: 'all' }), all = await W3.a.allMailPage({});
    const scopes = { inbox: calls[0] && calls[0].q, work: W2.calls[0] && W2.calls[0].q, all: W3.calls[0] && W3.calls[0].q, workQuery: work.query, movedToken: W2.calls[1] && W2.calls[1].token, movedRestarted: moved.restarted, workAs: work.as, allAs: all.as };
    let stale = null; try { await a.allMailPage({ cursor: 'stale' }); } catch (e) { stale = { code: e.code, refused: !!(e.detail && e.detail.cursorRefused) }; }
    const n0 = calls.length;
    const first = await a.nameThread(tid(1)), again = await a.nameThread(tid(1));
    const reads1 = calls.slice(n0).filter((c) => c.p === `/messages/${tid(1)}`).length;
    const gone = await a.nameThread(tid(2));
    return { page, stale, first, again, reads1, gone, list: calls[0], caps: mod.caps, scopes, all };
  };
  const g = await run(gmail);
  ok(g.caps.walk === 'all-mail' && g.caps.walkWhy === undefined, 'the mail adapter declares its walk by its capability row (`walk: all-mail`) — U2\'s «not here yet» is gone', { walk: g.caps.walk, walkWhy: g.caps.walkWhy });
  ok(g.list && g.list.p === '/threads' && g.list.q === 'label:INBOX' && g.list.max === '100' && JSON.stringify(g.page) === JSON.stringify({ ids: [tid(1), tid(2)], next: 'p2', query: 'label:INBOX', restarted: false, as: { scope: 'inbox', labels: '', query: '' } }),
    'a page: THE ACCOUNT\'s OWN MAILBOX SETTING\'s query — an account at its default lists its inbox (r9469: the walk fetches what the setting covers, no more), at most 100, ids only, the vendor\'s next page token, the query it was given for and the setting it was listed under (r9523)', { list: g.list, page: g.page });
  ok(JSON.stringify(g.scopes.workAs) === JSON.stringify({ scope: 'labels', labels: 'Work', query: '' }) && g.scopes.allAs && g.scopes.allAs.scope === 'all',
    'a page names the setting it was listed under, in its own three fields (主开发 r9523: an ended walk names what it fetched)', g.scopes);
  ok(g.scopes.work === 'label:Work' && g.scopes.workQuery === 'label:Work' && g.scopes.all === 'in:anywhere -in:spam -in:trash' && g.scopes.movedToken === null && g.scopes.movedRestarted === true,
    '«These labels: Work» lists that label; «All mail» the whole mailbox but spam and trash; a page token given for ANOTHER query (the setting changed) is never handed on — its own first page, said `restarted`', g.scopes);
  ok(!!(g.stale && g.stale.code === 'vendor-error' && g.stale.refused), 'a kept page token the vendor no longer honours is typed in its own word (cursorRefused) — the walk lists from the top again', g.stale);
  ok(g.first.title === 'Made-up first subject' && g.first.participants === 'userW' && g.first.lastAt === T0 - 9e6 && g.reads1 === 2,
    'a thread named from its FIRST message (subject, who began it, its date) — and asked again the second time: the walk\'s name is never cached (a whole mailbox would fill the cache)', { first: g.first, reads: g.reads1 });
  ok(g.gone.title === 'Re: made-up kept' && g.gone.participants === 'userN, userW' && g.gone.lastAt === T0 - 5e6,
    'its first message gone (404): the thread read names it under its EARLIEST remaining message\'s date — not its latest, never its draft (r9356 fork 2: when it began)', g.gone);
  const GSRC = fs.readFileSync(path.join(REPO, 'src/channels/gmail.js'), 'utf8');
  const wide = await run(MUTE.load('src/channels/gmail.js', anchored(GSRC, '      const q = query();\n      const restarted', "      const q = queryOf({ scope: 'all' });\n      const restarted", 'the walk listing the whole mailbox whatever the setting'), 'cw-gmail-wide'));
  ok(wide.scopes.work === 'in:anywhere -in:spam -in:trash', `RED (a copy whose walk lists the whole mailbox whatever the account's setting — the round's must, as lined): a «These labels: Work» account lists «${wide.scopes.work}» — mail the person left out lands; the leg above would go red`, wide.scopes);
  const red = await run(MUTE.load('src/channels/gmail.js', anchored(GSRC, 'const lastAt = keep ? lastMailAt(msgs) : firstMailAt(msgs);', 'const lastAt = lastMailAt(msgs);', 'the walk\'s thread read under its latest date'), 'cw-gmail-latest'));
  ok(red.gone.lastAt === T0 - 1e6, `RED (a copy whose thread read dates the walk's thread by its LATEST message): ${red.gone.lastAt === T0 - 1e6 ? 'its latest message' : red.gone.lastAt} — the older mail's list would not be ordered by when each thread began`, red.gone);
}

// ── ① WHO PRESSES ──────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('① the press: the owner\'s only; an account whose mailbox identity is not known is refused by name, nothing starts');
const pressScene = async (mod = ENG) => {
  const W = await mkWorld({ mod, rows: [mailRow(ACCT), mailRow('mu', { identity: undefined })] });
  const hub = await W.eng.walkStart(ACCT, 'account', { by: 'hub' }), none = await W.eng.walkStart(ACCT, 'account', {});
  const darkAfterHub = !W.rec().coldWalk && !W.eng.store.cold.stats().started && coldFolders(W.dir).length === 0;
  const unk = await W.eng.walkStart('mu', 'account', { by: 'owner' });
  const darkAfterUnk = !W.recOf('mu').coldWalk && !W.eng.store.cold.stats().started && coldFolders(W.dir).length === 0;
  return { W, hub, none, darkAfterHub, unk, darkAfterUnk };
};
{
  const { W, hub, none, darkAfterHub, unk, darkAfterUnk } = await pressScene();
  ok(hub.ok === false && hub.code === 'forbidden' && none.ok === false && none.code === 'forbidden' && darkAfterHub && W.looks.length === 0, 'a start that is not the owner\'s press (by: hub, by: nobody): refused by name — no record, the cold store not started, no archive folder, no look', { hub: hub.code, none: none.code });
  ok(unk.ok === false && unk.code === 'owner-unknown' && /mailbox identity is not known/.test(unk.error) && darkAfterUnk && W.looks.length === 0, 'r9356 (4): an account whose mailbox identity is NOT KNOWN — refused by name («sign in to it again»), no record, the cold store not started, nothing on disk', unk);
  const conv = await W.eng.walkStart(ACCT, { convId: tid(0) }, { by: 'owner' });
  W.SS['channels.retention'] = 'bounds';
  const bounded = await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  W.SS['channels.retention'] = 'keep';
  ok(conv.code === 'not-supported' && bounded.code === 'history-bounded' && !W.rec().coldWalk && !W.eng.store.cold.stats().started, 'a mail thread has no walk of its own (the account\'s press has it); a hub keeping history BOUNDED refuses by name — nothing started', { conv: conv.code, bounded: bounded.code });
  const s = await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  const again = await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  ok(s.ok && s.said === 'started' && W.rec().coldWalk.on === true && W.rec().coldWalk.by === 'owner' && W.eng.store.cold.stats().started === true && W.looks.length === 1 && again.said === 'already' && W.looks.length === 1,
    'the OWNER\'s press: the record of that act on the account (on, by the owner), the cold store started for it, ONE look owed; a second press while on changes nothing', { said: s.said, again: again.said, looks: W.looks.length });
  const stop = await W.eng.walkStop(ACCT, 'account', { by: 'owner' });
  ok(stop.ok && stop.said === 'stopped' && W.walk().on === false && W.walk().phase === 'stopped', 'the owner\'s Stop: the walk off, its record kept (a later press goes on from where it stopped)', W.walk());
}
{
  const red = engineCopy([["    if (!doors.ownerOf(rec)) return { ok: false, code: 'owner-unknown',", "    if (false) return { ok: false, code: 'owner-unknown',", 'a press with no owner check']], 'no-owner');
  const { unk, darkAfterUnk } = await pressScene(red);
  ok(unk.ok === true && !darkAfterUnk, `RED (a copy whose press reads no owner): the owner-unknown account's press ${unk.ok ? 'is accepted and starts the cold store' : 'is refused'} — the leg above would go red`, unk);
}

// ── ② NOTHING STARTS BY ITSELF ─────────────────────────────────────────────────────────────────────────────────────────────
console.log('② nothing starts by itself: at a start (after an update), for an account nobody pressed, for a record no person wrote — the hub stays dark');
const darkScene = async (mod = ENG) => {
  const rows = [mailRow(ACCT), mailRow('m2'), mailRow('mu', { identity: undefined }),
    mailRow('mh', { coldWalk: { v: 1, on: true, by: null, at: T0, phase: 'running', counts: {} } }),   // on, but no person's press wrote it
    mailRow('mf', { coldWalk: { v: 9, on: true, by: 'owner', phase: 'running' } })];   // a shape this release does not read
  const W = await mkWorld({ mod, rows, start: true, pass: false });
  await turns(40);
  const cold = W.looks.filter((l) => String(l.id).startsWith('cold:')).length;
  const out = { started: W.eng.store.cold.stats().started, folders: coldFolders(W.dir), coldLooks: cold, records: rows.map((r) => JSON.stringify(W.recOf(r.id).coldWalk || null) === JSON.stringify(r.coldWalk || null) && !W.recOf(r.id).archive).every(Boolean) };
  W.eng.stop();
  return out;
};
{
  const d = await darkScene();
  ok(d.started === false && d.folders.length === 0 && d.coldLooks === 0 && d.records, 'a hub where nobody pressed — five mail accounts, one with no identity, one marked on by no person, one of another shape — after a START: the cold store NOT started, no archive folder, no walk owed, every record as it was', d);
  const red = engineCopy([['    if (!adapterRecords().adapters.some((r) => isAllMail(r) && (coldArchived(r) || coldWalkOn(r)))) return false;', '    if (!adapterRecords().adapters.some((r) => isAllMail(r))) return false;', 'a start for any mail account']], 'start-any');
  const r = await darkScene(red);
  ok(r.started === true, `RED (a copy that starts the cold store for any mail account): started ${r.started} at a start nobody pressed — the leg above would go red`, r);
  // the round's should (lens three): a walk the owner STOPPED, with an archive — at a start the store may start for the archive, no walk goes on
  const stoppedScene = async (mod = ENG) => {
    const rows = [mailRow(ACCT, { coldWalk: { v: 1, on: false, by: 'owner', at: T0, phase: 'stopped', cursor: 'tok-100', counts: { landed: 7 } }, archive: { next: 1, bytes: 900 } })];
    const W = await mkWorld({ mod, rows, start: true, pass: false });
    await turns(40);
    const out = { coldLooks: W.looks.filter((l) => String(l.id).startsWith('cold:')).length, phase: W.walk().phase };
    W.eng.stop();
    return out;
  };
  const st = await stoppedScene();
  ok(st.coldLooks === 0 && st.phase === 'stopped', 'a walk the owner STOPPED (its archive on the record): after a start no walk goes on — no look owed, still «stopped»', st);
  const sr = await stoppedScene(engineCopy([["  const coldWalkOn = (rec) => { const w = coldWalkOf(rec); return !!(w && !w.foreign && w.on === true && w.by === 'owner'); };", "  const coldWalkOn = (rec) => { const w = coldWalkOf(rec); return !!(w && !w.foreign && w.by === 'owner'); };", 'a resume that reads no «on»']], 'resume-stopped'));
  ok(sr.coldLooks > 0, `RED (a copy whose resume reads no «on»): ${sr.coldLooks} look(s) owed for a stopped walk at a start — the leg above would go red`, sr);
}

// ── ③ THE WALK ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('③ the walk: every earlier thread named ONCE, the hot ones never; landings of up to 2 048 across pages; the record after the manifest');
let walked = null;
{
  const world = mailWorld({ n: 2150, hot: 3 });
  const W = await mkWorld({ world });
  const hot = world.threads.slice(0, 3).map((t) => t.id);
  ok(hot.every((id) => W.eng.store.index.has(`${ACCT}/${id}`)), 'FIXTURE: the pass bore the account\'s 3 live threads hot');
  const s = await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  let atFirst = null;
  await drive(W, { until: () => { const r = W.rec(); if (!atFirst && r.archive && r.archive.next === 1) atFirst = { cursor: r.coldWalk.cursor, landed: r.coldWalk.counts.landed }; return false; } });
  const w = W.walk(), r = W.rec(), d = archiveOnDisk(W.dir);
  const want = world.threads.slice(3).map((t) => t.id);
  ok(s.ok && w.phase === 'done' && w.on === false && world.named.length === 2147 && new Set(world.named).size === 2147 && !world.named.some((id) => hot.includes(id)),
    `every earlier thread NAMED ONCE — ${world.named.length} naming reads for 2 147 threads; the 3 hot ones never named (skipped before any read); the walk DONE`, { walk: w, named: world.named.length, pages: world.pages.length });
  ok(!!d.man && sameSet(d.ids, want) && d.man.segs.length === 2 && d.man.segs[0].rows === 1997 && d.man.segs[1].rows === 150,
    `two landings, collected across listing pages: ${d.man ? d.man.segs.map((x) => x.rows).join(' + ') : 'none'} — the first at the page boundary before 2 048 would pass (20 pages less the 3 hot), the rest at the listing's end; every thread once`, d.man && d.man.segs);
  ok(!!(atFirst && atFirst.cursor === 'tok-2000' && atFirst.landed === 1997), 'THE CURSOR after the first landing: the next page\'s token (tok-2000) — written WITH the landing\'s count, once its manifest is durable', atFirst);
  ok(r.archive.next === 2 && r.archive.bytes === d.bytes && w.counts.landed === 2147 && w.counts.landings === 2 && w.counts.skipped === 3 && w.counts.listed === 2150 && r.coldWalk.cursor === null,
    `THE RECORD: the check 2 (the doors' «an archive exists»), the archive's bytes ${r.archive.bytes} = the segments on disk ${d.bytes} (the format's own size equation, summed at each landing); the counts; no cursor once done`, { archive: r.archive, counts: w.counts });
  ok(d.lines.every((l) => l.lastAt === world.byId.get(l.id).began && l.title === world.byId.get(l.id).title), 'r9356 fork 2: each archived thread stands under the date its FIRST message has — the older mail\'s list is ordered by when each thread began');
  ok(world.pages.length === 22 && world.pages[0] === null && world.pages[21] === 'tok-2100', `22 listing pages, from the first; the vendor's tokens handed back in order`, world.pages.length);
  walked = W;
}

// ── ④ A SECOND WALK ADDS NOTHING ───────────────────────────────────────────────────────────────────────────────────────────
console.log('④ a second walk adds nothing: every listed thread is hot or in the archive — no naming read, no landing');
{
  const W = walked, named0 = W.world.named.length, d0 = archiveOnDisk(W.dir);
  const s = await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  await drive(W);
  const d = archiveOnDisk(W.dir);
  ok(s.said === 'started' && W.walk().phase === 'done' && W.world.named.length === named0 && !!d.man && !!d0.man && d.man.segs.length === d0.man.segs.length && W.rec().archive.next === 2 && W.walk().counts.skipped === 2150 && W.walk().counts.landings === 0,
    `a press after DONE is a new walk from the first page: it lists all 2 150, names ${W.world.named.length - named0}, lands nothing — the archive and its check as they were`, { named: W.world.named.length - named0, segs: d.man && d.man.segs.length, walk: W.walk() });
}
const noArchiveSkip = () => engineCopy([['          if (store.index.has(`${rec.id}/${id}`) || live || coldPendingOf(rec.id).has(id)', '          if (store.index.has(`${rec.id}/${id}`) || false || coldPendingOf(rec.id).has(id)', 'a skip that never reads the archive']], `no-skip-${engines.length}`);
{
  const world = mailWorld({ n: 260 });
  const R = await mkWorld({ world, mod: noArchiveSkip() });
  await R.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(R);
  await R.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(R);
  const d = archiveOnDisk(R.dir);
  ok(world.named.length === 514 && d.ids.length === 514 && new Set(d.ids).size === 257, `RED (a copy whose skip never reads the archive): the second walk names ${world.named.length - 257} again and the archive holds ${d.ids.length} lines for 257 threads — the leg above would go red`, { named: world.named.length, lines: d.ids.length });
}

// ── ⑤ A STOP AT EACH OF THE FOUR POINTS ────────────────────────────────────────────────────────────────────────────────────
console.log('⑤ a stop at each of the four points: a new process goes on — every thread exactly once, none lost');
/** the first process walks until its stop point (its step never returns: the process is gone), then a NEW engine over the same
 *  folder starts (the boot's resume: a walk a person turned on goes on) and walks to its end */
const killScene = async (point, mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const A = await mkWorld({ world, mod });
  const cut = mkCut();
  const cold = A.eng.store.cold, real = cold.land;
  const man = path.join(coldDir(A.dir), 'manifest.json');
  let until = null;
  if (point === 'segment') cold.land = () => { cut.fire(); return new Promise(() => {}); };   // (1) before the segment is durable
  if (point === 'manifest') cold.land = async (a, t) => { const before = fs.existsSync(man) ? fs.readFileSync(man) : null; await real(a, t); if (before) fs.writeFileSync(man, before); else fs.rmSync(man, { force: true }); cut.fire(); return new Promise(() => {}); };   // (2) the segment durable, its manifest not
  if (point === 'record') cold.land = async (a, t) => { await real(a, t); cut.fire(); return new Promise(() => {}); };   // (3) the manifest durable, the record not
  if (point === 'after') { world.nameFail = (id, k) => (k === 120 && !world.failed ? ((world.failed = true), new CH.ChannelError('transport', 'the request was dropped')) : null); until = () => !!(A.rec().archive && A.rec().archive.next === 1); }   // (4) a pause's landing, its record durable — then the stop
  await A.eng.walkStart(ACCT, 'account', { by: 'owner' });
  await drive(A, { cut, until });
  const namedA = world.named.length, recA = JSON.parse(JSON.stringify(A.rec()));
  A.eng.stop();
  const B = await mkWorld({ world, dataDir: A.dir, pass: false, start: true, mod });
  await drive(B);
  const d = archiveOnDisk(B.dir);
  const want = world.threads.slice(3).map((t) => t.id);
  const out = { stopped: cut.hit || !!until, namedA, namedB: world.named.length - namedA, segs: d.man ? d.man.segs.map((x) => `${x.seg}:${x.rows}`) : null, burned: d.man ? d.man.burned : null, files: d.files, ids: d.ids.length, unique: new Set(d.ids).size, whole: sameSet(d.ids, want), lost: want.filter((id) => !d.ids.includes(id)).length, check: B.rec().archive || null, checkA: recA.archive || null, phase: B.walk().phase };
  B.eng.stop();
  return out;
};
{
  const k1 = await killScene('segment');
  ok(k1.stopped && k1.whole && k1.phase === 'done' && k1.checkA === null && k1.namedB === 257 && JSON.stringify(k1.segs) === JSON.stringify(['0:257']) && k1.check.next === 1,
    '(1) BEFORE THE SEGMENT IS DURABLE: nothing on disk, the record unmoved — the new process lists from where the record stands and names the 257 again (the reads the stop cost), lands each ONCE', k1);
  const k2 = await killScene('manifest');
  ok(k2.stopped && k2.whole && k2.phase === 'done' && k2.checkA === null && k2.files.includes('seg-000000.vsc') && JSON.stringify(k2.segs) === JSON.stringify(['1:257']) && Array.isArray(k2.burned) && k2.burned.includes(0) && k2.check.next === 2,
    '(2) THE SEGMENT DURABLE, ITS MANIFEST NOT: a stray no manifest names — never read; its number BURNED by the next landing (1); every thread once', k2);
  const k3 = await killScene('record');
  ok(k3.stopped && k3.whole && k3.phase === 'done' && k3.checkA === null && k3.namedB === 0 && JSON.stringify(k3.segs) === JSON.stringify(['0:257']) && k3.check && k3.check.next === 1,
    '(3) THE MANIFEST DURABLE, THE RECORD NOT: the record\'s cursor unmoved, so the pages are LISTED again — every id is live in the archive: none named again, none landed twice; the record\'s check raised to the segment it met (the archive shown)', k3);
  const k4 = await killScene('after');
  ok(k4.stopped && k4.whole && k4.phase === 'done' && k4.checkA && k4.checkA.next === 1 && k4.namedA + k4.namedB === 257 + 1 && (k4.segs || []).length === 2 && k4.check.next === 2,
    `(4) AFTER THE RECORD: a pause landed what it held (${(k4.segs || [])[0]}) and wrote its check and cursor; the new process goes on from that page — nothing named twice but the one read the vendor dropped`, k4);
  const r3 = await killScene('record', noArchiveSkip());
  ok(r3.ids === 514 && r3.unique === 257, `RED (a copy whose skip never reads the archive), the stop at (3): ${r3.ids} lines for ${r3.unique} threads — landed TWICE; the leg would go red`, { ids: r3.ids, unique: r3.unique });
  const early = engineCopy([['        m.page = null; m.nextToken = nextTok;\n', "        m.page = null; m.nextToken = nextTok;\n        if (nextTok) await coldWalkSave(rec, (r) => { if (r.coldWalk) r.coldWalk = { ...r.coldWalk, cursor: nextTok }; });\n", 'the cursor written at a page\'s end, before its threads land']], 'cursor-early');
  const r1 = await killScene('segment', early);
  ok(r1.lost > 0, `RED (a copy that writes the cursor at a page's end, before its threads landed), the stop at (1): ${r1.lost} threads LOST for good — the leg would go red`, { lost: r1.lost });
}

// ── ⑥ A TORN SEGMENT IS LISTED AGAIN ───────────────────────────────────────────────────────────────────────────────────────
console.log('⑥ a torn segment is listed again: found torn while the walk runs, the walk lists from the first page ONCE — its threads come back');
const tornScene = async (mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const W = await mkWorld({ world, mod });
  // a pause lands what is held (a read the vendor dropped at the 120th naming read): segment 0, 119 threads, the cursor on page 2
  world.nameFail = (id, k) => (k === 120 && !world.failed ? ((world.failed = true), new CH.ChannelError('transport', 'the request was dropped')) : null);
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  await drive(W, { until: () => !!(W.rec().archive && W.rec().archive.next === 1) });
  await W.eng.store.cold.settled(ACCT);
  fs.rmSync(path.join(coldDir(W.dir), 'seg-000000.vsc'));   // its file gone, its folder standing: torn when a read meets it
  const scan = await W.eng.store.cold.scanSteps(ACCT, 'made-up', { n: 100 });
  { const t0 = Date.now(); while (!((W.eng.store.cold.verdictOf(ACCT) || {}).torn || []).length && Date.now() - t0 < FACT_MS) await turns(4); }   // the manifest says it (markTorn)
  const named0 = world.named.length;
  await drive(W);
  const live = world.threads.slice(3).filter((t) => { const p = W.eng.store.cold.probe(ACCT, t.id); return p && p.live; }).length;
  const out = { torn: scan && scan.torn, again: world.named.length - named0, live, phase: W.walk().phase, relist: W.rec().coldWalk.relistFor || null };
  W.eng.stop();
  return out;
};
{
  const t = await tornScene();
  ok(t.torn === 1 && t.live === 257 && t.again === 257 && t.phase === 'done' && t.relist === 'whole:0', `a segment found TORN by a read while the walk runs (${t.torn}): the walk lists from the first page ONCE for that answer — every thread without a live copy named and landed again: ${t.live} of 257 live`, t);
  const r = await tornScene(engineCopy([['    if (owed && w.relistFor !== owed) {', '    if (false && owed && w.relistFor !== owed) {', 'a walk that never lists again']], 'no-relist'));
  ok(r.live < 257 && r.phase === 'done', `RED (a copy that never lists again): the walk goes on from its cursor and ends with ${r.live} of 257 live — the torn segment's threads never come back; the leg would go red`, r);
}

// ── ⑦ THE SHARE's CEILING; A PERSON FIRST ──────────────────────────────────────────────────────────────────────────────────
console.log('⑦ the share\'s ceiling, and a person first: the walk spends at most its share of the minute; the live work goes ahead');
const shareScene = async (mod = ENG) => {
  const world = mailWorld({ n: 2150 });
  const W = await mkWorld({ world, mod, SS: { 'channels.retention': 'keep', 'channels.walkBudgetSharePct': 10 } });   // 10 % of 3 000 = 300 units a minute
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  const t0 = W.clk.t;
  await drive(W, { until: () => (W.walk().phase === 'hold' && W.walk().why === 'share') || W.clk.t - t0 >= 59e3 });
  const spent = world.spent.filter((x) => x.at < t0 + 60e3).reduce((n, x) => n + x.units, 0);
  const why = W.walk().why;
  const l0 = world.listed;
  const own = await W.eng.pass(ACCT, { force: true });
  const out = { spent, why, served: world.listed > l0 && !!own, wait: W.looks[0] && W.looks[0].wait };
  W.eng.stop();
  return out;
};
{
  const s = await shareScene();
  ok(s.why === 'share' && s.spent >= 300 && s.spent <= 300 + 10 * 20 + 10, `THE SHARE's CEILING: inside one minute the walk spends ${s.spent} units of its 300 (10 % of 3 000; at most one step of ten naming reads and a page past the line), then HOLDS «waiting for the vendor's budget»`, s);
  ok(s.served, 'a PERSON\'s own pass inside that minute is served (the drain judges a forced pass, not the walk\'s share — the copy with no share serves it too, printed below)', s);
  const r = await shareScene(engineCopy([["    if (sh) return { why: 'share', ms: sh.retryAfterSec * 1000 };", "    if (false) return { why: 'share', ms: sh.retryAfterSec * 1000 };", 'a walk with no share']], 'no-share'));
  ok(r.spent > 1000, `RED (a copy with no share): ${r.spent} units in the minute — the leg would go red; the person's pass in that copy: ${r.served ? 'served' : 'NOT served'} (printed, the round's should: the forced pass is the drain's to judge)`, r);
}
const liveScene = async (mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const W = await mkWorld({ world, mod });
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  let open; world.gate = new Promise((z) => { open = z; });
  const p = W.eng.pass(ACCT, { force: true });
  { const t0 = Date.now(); while (!world.atGate && Date.now() - t0 < FACT_MS) await new Promise((z) => setTimeout(z, 2)); if (!world.atGate) harness('the pass to reach the vendor'); }
  const c0 = world.pages.length + world.named.length;
  const l = W.looks.shift(); W.clk.t += l.wait; await l.run();
  const during = { calls: world.pages.length + world.named.length - c0, why: W.walk().why };
  world.gate = null; open(); await p;
  const l2 = W.looks.shift(); W.clk.t += l2.wait; await l2.run();
  const after = { calls: world.pages.length + world.named.length - c0, phase: W.walk().phase };
  W.eng.stop();
  return { during, after };
};
{
  const v = await liveScene();
  ok(v.during.calls === 0 && v.during.why === 'live' && v.after.calls > 0 && v.after.phase === 'running', 'A PERSON FIRST: while the account\'s pass runs the walk HOLDS «the live sync first» and asks the vendor nothing; once it ended, the next look reads', v);
  const r = await liveScene(engineCopy([["    if (walkLiveOwed(rec, e)) return { why: 'live', ms: WALK_HOLD_MS };", "    if (false) return { why: 'live', ms: WALK_HOLD_MS };", 'a walk that does not wait for the live work']], 'no-live'));
  ok(r.during.calls > 0, `RED (a copy that does not wait for the live work): ${r.during.calls} calls while the pass ran — the leg would go red`, r);
}

// ── ⑧ THE MANIFEST's BOUND ─────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑧ the manifest\'s byte bound: one entry a landing, so at most SEGS_MAX landings — the walk ENDS there by name, nothing dropped');
{
  const widest = JSON.stringify({ seg: CF.MAX_SEG, rows: CF.MAX_ROWS, bytes: CF.HEAD_BYTES + 24 * CF.MAX_ROWS + 8 + CF.MAX_ROWS * (CF.MAX_ENTRY + CF.MAX_LINE) }).length + 1;
  ok(CW.MANIFEST_BYTES_MAX === 1048576 && CW.SEGS_MAX === 16384 && widest <= CW.ENTRY_BYTES && CW.SEGS_MAX * CW.ENTRY_BYTES <= CW.MANIFEST_BYTES_MAX,
    `THE BOUND NAMED: a manifest of at most ${CW.MANIFEST_BYTES_MAX} bytes of entries, ${CW.ENTRY_BYTES} bytes an entry at most (the widest as JSON writes it: ${widest}) — ${CW.SEGS_MAX} landings, up to ${(CW.SEGS_MAX * CW.BATCH_MAX).toLocaleString('en-US')} threads`, { widest });
  const boundScene = async (mod = ENG) => {
    const world = mailWorld({ n: 30 });
    const W = await mkWorld({ world, mod, rows: [mailRow(ACCT, { archive: { next: CW.SEGS_MAX, bytes: 7 } })], before: (dir) => fs.mkdirSync(coldDir(dir), { recursive: true }) });
    await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W);
    const out = { phase: W.walk().phase, why: W.walk().why, next: W.rec().archive.next, segs: fs.readdirSync(coldDir(W.dir)).filter((n) => /^seg-/.test(n)), words: CC.walkLines(W.row()).lines.map((l) => l.text) };
    W.eng.stop();
    return out;
  };
  const b = await boundScene();
  ok(b.phase === 'ended' && b.why === 'manifest-full' && b.next === CW.SEGS_MAX && b.segs.length === 0 && /^Fetching earlier mail ended: the archive holds at most 16,384 landings and is full — nothing was dropped — 0 threads kept$/.test(b.words[0]),
    'at the bound the walk ENDS by name, nothing landed past it, the record as it stood; the card says the bound and that nothing was dropped', b);
  const r = await boundScene(engineCopy([["    if (!ColdWalk.manifestRoom(next)) return { ok: false, code: 'manifest-full' };", "    if (false) return { ok: false, code: 'manifest-full' };", 'a landing past the bound']], 'no-bound'));
  ok(r.next > CW.SEGS_MAX && r.segs.length === 1, `RED (a copy with no bound): the walk landed segment ${r.next - 1} — past the manifest's bound; the leg would go red`, r);
}

// ── ⑨ THE REMOVAL KEEPS THE ARCHIVE ────────────────────────────────────────────────────────────────────────────────────────
console.log('⑨ an account\'s removal keeps its archive of older mail: the files stay, and the removal\'s sentence says so with its size');
{
  const world = mailWorld({ n: 40 });
  const W = await mkWorld({ world });
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W);
  const view = W.row();
  const words = CC.archiveKeptText(view);
  const snap = () => fs.readdirSync(coldDir(W.dir)).sort().map((n) => `${n}:${sha1(fs.readFileSync(path.join(coldDir(W.dir), n)))}`).join(' ');
  const before = snap();
  const rm = await W.eng.remove(ACCT);
  await turns(20);
  const after = snap();
  ok(view.walk.archiveBytes > 0 && /^Its archive of older mail \(\d+ KB\) stays on this server — a removal never deletes it, and nothing shows it again, even if this mailbox is added back\.$/.test(words),
    `THE SENTENCE: «${words}» — its size read from the record (the bytes summed at each landing), and TRUE today (r9469 (f)): nothing shows it again, even after the same mailbox is added back (the adoption is not built)`, { bytes: view.walk.archiveBytes });
  ok(!!(rm && rm.ok !== false) && !W.rec() && before.length > 0 && after === before, 'the account REMOVED: its archive\'s files stay, byte for byte (the kind\'s rule: nothing of it is deleted by a removal or a Stop)', { rm: rm && (rm.ok === false ? rm.code : 'ok') });
  ok(CC.archiveKeptText({ walk: { kind: 'all-mail', archiveBytes: 0 } }) === '' && CC.archiveKeptText({ walk: { kind: 'older-pager', archiveBytes: 5e6 } }) === '' && /\(2\.5 GB\)/.test(CC.archiveKeptText({ walk: { kind: 'all-mail', archiveBytes: 2.5 * GB } })),
    'an account with no archive says nothing more; a size is said in KB, MB or GB with a no-break space');
  // B-5ab4 (主开发 r13975 (A), r13977 K3): THE CONFIRM SAYS WHAT IS TRUE FOR THIS ARCHIVE, from ITS OWN facts — a kind whose row takes
  // back, the archive read and served, its manifest's owner mark known, no fuller earlier archive of the same mailbox: «…shown again»;
  // any fact not so (each alone) keeps the release's words
  const TRUE = { read: true, served: true, markKnown: true, fuller: false };
  const K = (walk) => CC.archiveKeptText({ walk: { kind: 'all-mail', archiveBytes: 5e6, takeBack: true, ownerKnown: true, archiveTruth: TRUE, ...walk } });
  const back = K({}), REL = /nothing shows it again, even if this mailbox is added back\.$/;
  const each = { notScope: K({ takeBack: false }), unread: K({ archiveTruth: { ...TRUE, read: false, served: false } }), held: K({ archiveTruth: { ...TRUE, served: false } }),
    markUnknown: K({ archiveTruth: { ...TRUE, markKnown: false } }), fuller: K({ archiveTruth: { ...TRUE, fuller: true } }), fullerNotKnown: K({ archiveTruth: { ...TRUE, fuller: null } }), recordOnly: K({ archiveTruth: undefined }) };
  ok(/^Its archive of older mail \(5 MB\) stays on this server — a removal never deletes it, and if this same mailbox is added back, it is shown again\.$/.test(back) && Object.values(each).every((x) => REL.test(x)),
    `the confirm by THIS archive's own facts: all of them so — «${back}»; a kind not in scope, an archive not read, held, its owner mark not known, a fuller earlier archive of it (or that not yet known), or the record's facts alone: the release's words`, each);
  // THE CARD (主开发 r13975 (iv) (ii), r13977 K4 K5): the FETCH line first (the panel hangs the button on the first line), then the
  // take-back's line, the one clause for another earlier archive left held, and the clause for a listing not read in time
  const card = (walk) => CC.walkLines({ walkKind: 'all-mail', walkBounded: false, walk: { kind: 'all-mail', share: { pct: 25, unitsPerMin: 750, of: 3000 }, perDay: 53731, ownerKnown: true, ...walk } }).lines.map((l) => l.text);
  const tb = card({ on: false, phase: null, counts: null, takenBack: { bytes: 5e6, heldOthers: [{ bytes: 2048 }] }, takeBackUnread: true });
  ok(/^Fetch all earlier mail/.test(tb[0]) && tb[1] === 'The archive of older mail this mailbox left at an earlier link (5 MB) is shown again.' && tb[2] === 'Another archive of this mailbox from an earlier link (2 KB) stays stored and is not shown.' && tb[3] === 'An earlier archive of this mailbox may stand on this server; it was not read now.',
    `the card: the fetch line FIRST (its button stays on it), then «${tb.slice(1, 4).join(' / ')}»`, tb);
  const tbOn = card({ on: true, phase: 'running', counts: { landed: 3, unnamed: 0 }, takenBack: { bytes: 5e6, heldOthers: [] } });
  ok(!tbOn.some((l) => /left at an earlier link/.test(l)), 'once a walk of the new link runs, its own lines carry the archive: the take-back\'s line is not said again', tbOn);
  // THE TRAIN FORM (B-3774 (b) on the train moved the confirm's words into channel-caps accountRemoveWords, the confirm's ONE writer):
  // the archive's sentence is joined there, last, through the dictionary's join — the dialog itself calls it unchanged
  const DLG = fs.readFileSync(path.join(REPO, 'src/lib/channel-account-dialogs.js'), 'utf8');
  const all = CC.accountRemoveWords(view);
  ok(DLG.includes('message: accountRemoveWords(a, { t: tr, provider }),') && all.endsWith(words) && all.length > words.length && CC.accountRemoveWords({}) === CC.accountRemoveWords({ walk: { kind: 'all-mail', archiveBytes: 0 } }),
    'the removal\'s confirm says the account\'s own words and then that sentence (through the dictionary\'s join); an account with no archive, its words alone', { all });
  const CAPS_REL = 'src/channel-caps.js';
  const capsCopy = MUTE.load(CAPS_REL, anchored(fs.readFileSync(path.join(REPO, CAPS_REL), 'utf8'), "  return kept ? t('{first} {then}', { first: words, then: kept }) : words;", '  return words;', 'the confirm says only its own words'), 'cw-caps-own');
  ok(!capsCopy.accountRemoveWords(view).endsWith(words), 'RED (a confirm that says only its own words): the archive is never named — the leg would go red');
}

// ── ⑩ THE CARD's WORDS (C4c) ───────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑩ the card\'s words: the rate from held numbers and no total; «ordered by when each thread began»; each state by name');
{
  const base = { walkKind: 'all-mail', walkBounded: false };
  const live = walked.row();
  const perDay = Math.floor((1500 * 1440) / 20.1);
  ok(live.walkKind === 'all-mail' && live.walk.kind === 'all-mail' && live.walk.share.unitsPerMin === 1500 && live.walk.share.of === 3000 && live.walk.perDay === perDay && live.walk.ownerKnown === true && live.walk.archived === true,
    `the account row's view: the share in the vendor's units (1 500 of 3 000 a minute at 50 %), the RATE ${perDay} threads a day (a thread's 20.1 units: one naming read and its share of a page) — numbers the hub holds, no total`, live.walk);
  const W = (walk, extra = {}) => CC.walkLines({ ...base, walk: { kind: 'all-mail', share: { pct: 25, unitsPerMin: 750, of: 3000 }, perDay: 53731, ownerKnown: true, ...walk }, ...extra });
  const never = W({ on: false, phase: null, counts: null });
  const on = W({ on: true, phase: 'running', counts: { landed: 4096, unnamed: 0 } });
  const share = W({ on: true, phase: 'hold', why: 'share', counts: { landed: 10, unnamed: 2 } });
  const disk = W({ on: true, phase: 'hold', why: 'disk', facts: { free: 1 * GB, floor: 5 * GB }, counts: { landed: 0 } });
  const busy = W({ on: true, phase: 'hold', why: 'archive-busy', counts: { landed: 0 } });
  const stopped = W({ on: false, phase: 'stopped', counts: { landed: 7 } });
  const done = W({ on: false, phase: 'done', counts: { landed: 2147 } });
  const held = W({ on: false, phase: 'ended', why: 'held', counts: { landed: 0 } });
  const unknown = W({ on: false, phase: null, counts: null, ownerKnown: false });
  const foreign = W({ foreign: true });
  const bounded = W({ on: false, phase: null, counts: null }, { walkBounded: true });
  const rate = 'about 53,731 threads a day, at the 750 vendor units a minute this account gives the background';
  const order = "The older mail's list is ordered by when each thread began; a thread's messages are fetched when you open it. It goes on in the background, also after a restart, until you stop it; nothing is deleted.";
  const covers = (what) => `It fetches what this account's Mailbox setting covers: ${what}. To fetch more, widen that setting in this account's settings; a change applies from the next page, and nothing already kept is removed.`;
  ok(never.verb === 'start' && never.lines[0].text === `Fetch all earlier mail: every earlier thread's title, people and date is read in the background, so new mail always comes first — ${rate}` && never.lines[1].text === covers('Inbox') && never.lines[2].text === order,
    'NEVER PRESSED: what the press does, its RATE at this share (no total, no made-up estimate), WHICH MAIL (the account\'s own Mailbox setting, how to fetch more, what a change does — r9469), «ordered by when each thread began» (r9356 fork 2) and that it goes on until stopped, also after a restart (r9469 (e)) — the switch', never.lines.map((l) => l.text));
  ok(CC.coversText({ scope: 'all' }) === 'All mail (not spam or trash)' && CC.coversText({ scope: 'labels', labels: 'Work, Receipts' }) === 'These labels: Work, Receipts' && CC.coversText({ scope: 'query', query: 'from:userw' }) === 'A search query: from:userw' && CC.coversText({}) === 'Inbox' && CC.coversText(null) === 'Inbox',
    'the setting in its OWN words, for each of its four choices (the adapter\'s option labels)');
  const labelsCard = CC.walkLines({ ...base, options: { scope: 'labels', labels: 'Work' }, walk: { kind: 'all-mail', share: { pct: 25, unitsPerMin: 750, of: 3000 }, perDay: 53731, ownerKnown: true, on: false, phase: null, counts: null } });
  ok(labelsCard.lines[1].text === covers('These labels: Work'), 'an account set to «These labels: Work» says so before the press', labelsCard.lines[1].text);
  ok(on.verb === 'stop' && on.lines[0].text === `Fetching earlier mail — 4,096 threads kept · ${rate}` && on.lines.some((l) => l.text === order), 'ON: the threads kept, the rate, the order line — and the Stop', on.lines.map((l) => l.text));
  ok(share.lines[0].text === `Fetching earlier mail is paused — 10 threads kept · ${rate} — waiting for the vendor's budget` && share.lines[1].text === '2 threads could not be read so far' && share.lines[1].warn === true,
    'PAUSED by its why; the threads that could not be read SO FAR (r9469 (b): no promise of the next press — a press after a Stop goes on from where it stopped)', share.lines.map((l) => l.text));
  const doneUnread = W({ on: false, phase: 'done', counts: { landed: 9, unnamed: 2 } }), stoppedUnread = W({ on: false, phase: 'stopped', counts: { landed: 9, unnamed: 2 } });
  ok(doneUnread.lines[1].text === '2 threads could not be read — a new fetch lists them again' && stoppedUnread.lines[1].text === '2 threads could not be read so far',
    'after an END a new fetch lists them again (true: a new walk lists from the first page); after a Stop, «so far» (the next press goes on)', [doneUnread.lines[1].text, stoppedUnread.lines[1].text]);
  const unknownEnd = W({ on: false, phase: 'ended', why: 'owner-unknown', counts: { landed: 0 }, ownerKnown: false }), knownEnd = W({ on: false, phase: 'ended', why: 'owner-unknown', counts: { landed: 0 }, ownerKnown: true });
  const idEnd = W({ on: false, phase: 'ended', why: 'account-id', counts: { landed: 0 } });
  ok(unknownEnd.verb === null && knownEnd.verb === 'start' && idEnd.verb === null && /^Fetching earlier mail ended: this account's id is too long for the archive — nothing of it can be kept — 0 threads kept$/.test(idEnd.lines[0].text),
    'an end for the identity unknown gets its press back once the identity is known (r9469 (b)); an account id the archive cannot carry is an END by name, no press', { unknown: unknownEnd.verb, known: knownEnd.verb, id: idEnd.lines[0].text });
  ok(/the disk is nearly full — 1024 MB free, under the floor of 5120 MB$/.test(disk.lines[0].text) && /the archive of older mail is busy — it is tried again$/.test(busy.lines[0].text), 'the disk floor with both numbers; the archive busy', [disk.lines[0].text, busy.lines[0].text]);
  ok(stopped.verb === 'start' && stopped.lines[0].text === 'Fetching earlier mail stopped — 7 threads kept · a new press goes on from where it stopped' && done.lines[0].text === 'All earlier mail is listed — 2,147 threads kept' && done.verb === 'start',
    'STOPPED (a press goes on from where it stopped); DONE', [stopped.lines[0].text, done.lines[0].text]);
  ok(held.verb === null && held.lines[0].text === "Fetching earlier mail ended: another mailbox's archive is in this account's folder — nothing of it is shown — 0 threads kept" && held.lines[0].warn === true,
    'ENDED by its name: another mailbox\'s archive — no press offered (nothing of it may be touched)', held.lines[0].text);
  ok(unknown.verb === null && unknown.lines[0].text === "This account's mailbox identity is not known, so its earlier mail cannot be kept — sign in to it again." && foreign.verb === null && /of a kind this version does not read/.test(foreign.lines[0].text) && bounded.verb === null && /Keeping is bounded on this hub/.test(bounded.lines[0].text),
    'no switch where nothing may start: the identity not known (r9356 (4)), a record of another shape, a hub keeping history bounded — each says why', [unknown.lines[0].text, foreign.lines[0].text, bounded.lines[0].text]);
  const all = [never, on, share, disk, busy, stopped, done, held, unknown, foreign, bounded].flatMap((x) => x.lines.map((l) => l.text));
  ok(!all.some((x) => /%/.test(x)), 'no line words a percentage (r6571: the share in the vendor\'s units)', all.filter((x) => /%/.test(x)));
  ok(CC.walkMenuOf({ kind: 'all-mail', walk: null }, tid(5)) === null, 'a mail thread\'s own menu offers no walk (the account\'s card has it)');
  const PANEL = fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf8');
  ok(/a\.walkKind === 'all-mail' \? t\('Fetch all earlier mail'\) : t\('Fetch all earlier messages'\)/.test(PANEL), 'the card\'s switch reads «Fetch all earlier mail» on a mail account');
}
// ── ⑪ THE ACCOUNT's OWN MAILBOX SETTING (主开发 r9469, the round's must) ──────────────────────────────────────────────────────
console.log('⑪ the walk fetches what the account\'s own Mailbox setting covers, no more — as it stands at each page; a narrowing removes nothing');
const scopeScene = async (mod = ENG) => {
  const world = mailWorld({ n: 600 });
  const work = world.threads.filter((t) => t.labels.includes('Work')).map((t) => t.id);
  // (1) «These labels: Work» — a walk over that setting alone
  const W0 = await mkWorld({ world: mailWorld({ n: 600 }), mod, rows: [mailRow(ACCT, { options: { scope: 'labels', labels: 'Work' } })] });
  await W0.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W0);
  const d1 = archiveOnDisk(W0.dir), named1 = W0.world.named.slice();
  W0.eng.stop();
  // (2) WIDENED to All mail in the MIDDLE of one walk (the setting's own road: the record's options written in place, as setOptions
  // writes them): the next page lists from the new setting's own first page; what is held lands; nothing kept is removed
  const W = await mkWorld({ world, mod, rows: [mailRow(ACCT, { options: { scope: 'labels', labels: 'Work' } })] });
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  await drive(W, { until: () => world.pages.length >= 1 && world.named.length >= 20 });
  const beforeChange = world.named.slice();
  await W.eng.store.adapters.update(() => { W.rec().options = { scope: 'all' }; });
  await drive(W);
  const d2 = archiveOnDisk(W.dir);
  // NARROWED back: a new walk names nothing new outside the setting, and removes nothing
  await W.eng.store.adapters.update(() => { W.rec().options = { scope: 'labels', labels: 'Work' }; });
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W);
  const d3 = archiveOnDisk(W.dir);
  const out = {
    onlyWork: d1.ids.length > 0 && d1.ids.every((id) => work.includes(id)) && named1.every((id) => work.includes(id)) && beforeChange.every((id) => work.includes(id)),
    workLanded: work.filter((id) => !world.threads.slice(0, 3).some((t) => t.id === id)).every((id) => d1.ids.includes(id)),
    widenedAll: world.threads.slice(3).every((t) => d2.ids.includes(t.id)), widenedOnce: new Set(d2.ids).size === d2.ids.length,
    narrowKept: d3.ids.length === d2.ids.length, queries: [...new Set(world.queries)],
  };
  W.eng.stop();
  return out;
};
{
  const sc = await scopeScene();
  ok(sc.onlyWork && sc.workLanded, 'an account set to «These labels: Work»: ONLY its Work threads are listed, named and landed — a thread outside the setting never (r9469: no reach past what the person set)', sc);
  ok(sc.widenedAll && sc.widenedOnce && sc.queries.includes('all'), 'the setting WIDENED to All mail while a walk ran: the next page lists from the new setting\'s own first page — every earlier thread lands, each once', sc);
  ok(sc.narrowKept, 'NARROWED back to Work: a new walk lands nothing new outside it and REMOVES nothing already kept (r9469: a narrowing removes nothing, said on the card)', sc);
  const r = await scopeScene(engineCopy([['e.adapter.allMailPage({ cursor: tok, limit: ColdWalk.PAGE_MAX, listedBy })', 'e.adapter.allMailPage({ cursor: tok, limit: ColdWalk.PAGE_MAX })', 'a page asked with no query of its token']], 'no-listed-by'));
  ok(!r.widenedAll, `RED (a copy that hands the old setting's page token to the new one): after the widening, earlier threads never come (${r.widenedAll ? 'all landed' : 'some missing'}) — the leg above would go red`, r);
}

// ── ⑫ A BATCH NEVER LANDS TWICE (r9469 (a)) ───────────────────────────────────────────────────────────────────────────────
console.log('⑫ a batch never lands twice: «the segment landed, its manifest is owed» — that batch counted once, never landed again');
const owedScene = async (mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const W = await mkWorld({ world, mod });
  const cold = W.eng.store.cold, real = cold.land; let once = true;
  cold.land = async (a, t) => { const r = await real(a, t); if (once) { once = false; throw Object.assign(new Error('the segment landed but the manifest that names it is not on disk yet'), { code: 'cold-manifest-unwritten' }); } return r; };
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W);
  const d = archiveOnDisk(W.dir);
  const out = { lines: d.ids.length, unique: new Set(d.ids).size, landed: W.walk().counts.landed, bytesRec: W.rec().archive && W.rec().archive.bytes, bytesDisk: d.bytes, next: W.rec().archive && W.rec().archive.next, phase: W.walk().phase };
  W.eng.stop();
  return out;
};
{
  const o = await owedScene();
  ok(o.lines === 257 && o.unique === 257 && o.landed === 257 && o.bytesRec === o.bytesDisk && o.next >= 1 && o.phase === 'done', `a manifest refusal after a durable segment, in a LIVING process: ${o.lines} lines for ${o.unique} threads, «${o.landed} kept», the record's bytes ${o.bytesRec} = the disk's ${o.bytesDisk} — the batch counted once, never landed again`, o);
  const r = await owedScene(engineCopy([["      if (code === 'cold-manifest-unwritten') {", '      if (false) {', 'a walk that lands the held batch again']], 'owed-twice'));
  ok(r.lines > r.unique, `RED (a copy that lands the held batch again, as lined): ${r.lines} lines for ${r.unique} threads, «${r.landed} kept» — the leg above would go red`, r);
}

// ── ⑬ AN END THAT NEVER CLEARS; A THREAD THE VENDOR KEEPS REFUSING (r9469 (b), the round's should) ─────────────────────────────
console.log('⑬ a refusal that never clears is an END by name; a thread the vendor keeps refusing is counted after 3 tries, never a stall');
{
  const world = mailWorld({ n: 40 });
  const W = await mkWorld({ world });
  W.eng.store.cold.land = async () => { throw Object.assign(new Error('this account\'s id is too long for a segment\'s head'), { code: 'cold-account-id' }); };
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W);
  const words = CC.walkLines(W.row()).lines[0].text;
  ok(W.walk().phase === 'ended' && W.walk().why === 'account-id' && /this account's id is too long for the archive/.test(words) && CC.walkLines(W.row()).verb === null, 'an account id the segment\'s head cannot carry: the walk ENDS «account-id», said by name, no press — never «tried again» for ever', { walk: W.walk(), words });
  W.eng.stop();
}
const stuckScene = async (mod = ENG, expectEnd = true) => {
  const world = mailWorld({ n: 60 });
  const bad = world.threads[10].id;
  world.nameFail = (id) => (id === bad ? new CH.ChannelError('vendor-error', 'the vendor answered 500') : null);
  const W = await mkWorld({ world, mod });
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W, { max: expectEnd ? 2500 : 80, expectEnd });
  const out = { phase: W.walk().phase, unnamed: W.walk().counts.unnamed, tries: world.named.filter((x) => x === bad).length };
  W.eng.stop();
  return out;
};
{
  const k = await stuckScene();
  ok(k.phase === 'done' && k.unnamed === 1 && k.tries === 3, `a thread the vendor keeps refusing (500): asked ${k.tries} times, then counted «could not be read» — the walk DONE, never stalled on it`, k);
  const r = await stuckScene(engineCopy([['              if (k < 3) {', '              if (true) {', 'a thread asked for ever']], 'stuck'), false);
  ok(r.phase !== 'done' && r.tries > 3, `RED (a copy that asks such a thread for ever): asked ${r.tries} times in 80 looks, the walk «${r.phase}» — the leg above would go red`, r);
}

// ── ⑭ THE LAST PAGE IS NOT LISTED AGAIN (r9469 (c)) ────────────────────────────────────────────────────────────────────────
console.log('⑭ the last page is not listed again: a landing refused after the listing\'s end lands at the next look — the first page never again');
const endScene = async (mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const W = await mkWorld({ world, mod });
  const cold = W.eng.store.cold, real = cold.land; let once = true;
  cold.land = async (a, t) => { if (once) { once = false; throw Object.assign(new Error('landed segments wait for their merge'), { code: 'cold-merge-behind' }); } return real(a, t); };
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W);
  const out = { pages: world.pages.length, firstPages: world.pages.filter((x) => x === null).length, phase: W.walk().phase, lines: archiveOnDisk(W.dir).ids.length };
  W.eng.stop();
  return out;
};
{
  const e = await endScene();
  ok(e.phase === 'done' && e.pages === 3 && e.firstPages === 1 && e.lines === 257, `a landing refused (a merge behind) after the listing's END: the next look lands what is held and the walk is DONE — ${e.pages} pages listed in all, the first page once`, e);
  const r = await endScene(engineCopy([['        if (!nextTok) m.ended = true;   // r9469 (c)\n', '', 'a walk that forgets the listing ended']], 'no-ended'));
  ok(r.firstPages > 1, `RED (a copy that forgets the listing's end): the first page listed ${r.firstPages} times — the whole listing again; the leg above would go red`, r);
}

// ── ⑮ A PERSON's READ NEVER WAITS BEHIND A STEP's NAMING READS (r9469 (d)) ───────────────────────────────────────────────────
console.log('⑮ a person first, inside a step: the live work is looked at between two naming reads');
const midScene = async (mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const W = await mkWorld({ world, mod });
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  let p = null, open = null, at = null;
  world.onName = (id, k) => { if (k === 3 && !p) { world.gate = new Promise((z) => { open = z; }); at = k; p = W.eng.pass(ACCT, { force: true }); } };
  // the first look lists, the second names — the person's pass begins at its third naming read
  for (let i = 0; i < 2; i++) { const l = W.looks.shift(); W.clk.t += l.wait; await l.run(); }
  const inStep = world.named.length, why = W.walk().why;
  world.gate = null; if (open) open(); if (p) await p;
  W.eng.stop();
  return { inStep, why, at };
};
{
  const m = await midScene();
  ok(m.at === 3 && m.inStep === 3 && m.why === 'live', `a person's pass that begins at the step's third naming read: the step ENDS there (${m.inStep} named, not 10) and the walk holds «the live sync first»`, m);
  const r = await midScene(engineCopy([["          if (asked > 0 && walkLiveOwed(rec, e)) return coldWalkHoldAndSay(rec, 'live', WALK_HOLD_MS);\n", '', 'a step that never looks between names']], 'no-mid-live'));
  ok(r.inStep === 10, `RED (a copy that looks only between steps): ${r.inStep} named while the person's pass waited — the leg above would go red`, r);
}

// ── ⑯ WHAT IS HELD LANDS AT A STOP (r9356 fork 1; the round's should: its leg) ─────────────────────────────────────────────
console.log('⑯ a Stop lands what is held: its segment written, the cursor on the page it stopped in');
const stopScene = async (mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const W = await mkWorld({ world, mod });
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  await drive(W, { until: () => world.named.length >= 120 });
  const held = world.named.length;
  await W.eng.walkStop(ACCT, 'account', { by: 'owner' });
  await drive(W, { max: 3, expectEnd: false });
  const d = archiveOnDisk(W.dir);
  const out = { held, segs: d.man ? d.man.segs.map((x) => x.rows) : [], cursor: W.rec().coldWalk.cursor, phase: W.walk().phase, landed: W.walk().counts.landed };
  W.eng.stop();
  return out;
};
{
  const st = await stopScene();
  ok(st.phase === 'stopped' && st.segs.length === 1 && st.segs[0] === st.held && st.landed === st.held && st.cursor === 'tok-100', `a Stop after ${st.held} named threads: ONE segment of ${st.segs[0]} lands, «${st.landed} kept», the cursor on the page it stopped in (tok-100) — a press goes on from there`, st);
  const r = await stopScene(engineCopy([['      if (m.threads.length && store.cold && store.cold.stats().started) await coldWalkLand(rec);\n', '', 'a Stop that drops what is held']], 'stop-drops'));
  ok(r.segs.length === 0, `RED (a copy whose Stop lands nothing): ${r.segs.length} segments after the Stop — what was named is lost; the leg above would go red`, r);
}

// ── ⑰ THE VENDOR's REFUSALS, EACH BY ITS BRANCH (the round's should: its legs) ──────────────────────────────────────────────
console.log('⑰ the vendor\'s refusals: a rate limit\'s wait, an expired sign-in, a refused page token, a walk no longer offered');
const refuseScene = async (plant, mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const W = await mkWorld({ world, mod });
  plant(world);
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  { const l = W.looks.shift(); W.clk.t += l.wait; await l.run(); }   // the first look lists — and meets the planted refusal
  const out = { phase: W.walk().phase, why: W.walk().why, wait: W.looks[0] ? W.looks[0].wait : null, pages: world.pages.slice(), named: world.named.length };
  W.eng.stop();
  return out;
};
{
  const rl = await refuseScene((w) => w.failNext.push({ code: 'rate-limited', words: 'slow down', retryAfterSec: 120 }));
  ok(rl.why === 'backoff' && rl.wait >= 120e3, `a rate limit with a wait of 120 s: the walk holds «the vendor asked to slow down», its next look ${rl.wait} ms away — never sooner`, rl);
  const au = await refuseScene((w) => w.failNext.push({ code: 'auth-expired', words: 'the sign-in expired' }));
  ok(au.why === 'sign-in', 'an expired sign-in: the walk holds «sign in again», no read meanwhile', au);
  const ns = await refuseScene((w) => w.failNext.push({ code: 'not-supported', words: 'gone' }));
  ok(ns.phase === 'ended' && ns.why === 'not-supported', 'a walk the adapter no longer offers: ENDED «not-supported», by name', ns);
  const world = mailWorld({ n: 260 });
  const W = await mkWorld({ world });
  world.refuse.add('tok-100');
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W);
  const firsts = world.pages.filter((x) => x === null).length;
  ok(W.walk().phase === 'done' && firsts === 2 && new Set(world.named).size === world.named.length && archiveOnDisk(W.dir).ids.length === 257, `a page token the vendor refuses: the listing goes again from the first page (listed ${firsts} times), no thread named twice, every thread landed once`, { firsts, named: world.named.length });
  W.eng.stop();
  const rr = await refuseScene((w) => w.failNext.push({ code: 'rate-limited', words: 'slow down', retryAfterSec: 120 }), engineCopy([["      if (code === 'rate-limited') return coldWalkHoldAndSay(rec, 'backoff',", "      if (false) return coldWalkHoldAndSay(rec, 'backoff',", 'a rate limit read as a failure']], 'no-ratelimit'));
  ok(rr.why === 'failed' && rr.wait < 120e3, `RED (a copy that reads a rate limit as a failure): «${rr.why}», its next look ${rr.wait} ms away — sooner than the vendor asked; the leg above would go red`, rr);
}
// ── ⑱ AFTER AN END (主开发 r9523, the short round's must) ───────────────────────────────────────────────────────────────────────
console.log('⑱ after an end there is no next page: the done card names what it fetched and how a new fetch takes more; an end with its press names what that press fetches now');
{
  const CCSRC = fs.readFileSync(path.join(REPO, 'src/channel-caps.js'), 'utf8');
  const ORDER = "The older mail's list is ordered by when each thread began; a thread's messages are fetched when you open it. It goes on in the background, also after a restart, until you stop it; nothing is deleted.";
  const fetchedSame = (what) => `It fetched what this account's Mailbox setting covers: ${what}. To fetch more, widen that setting, then fetch again — a new fetch skips what is kept.`;
  const fetchedThen = (what) => `It fetched what this account's Mailbox setting covered then: ${what}.`;
  const coversNow = (what) => `A new fetch takes what this account's Mailbox setting covers now: ${what}; to fetch more, widen that setting first — what is kept is skipped.`;
  const ALL = 'All mail (not spam or trash)', WORK = 'These labels: Work';
  const texts = (c) => c.lines.map((l) => l.text);
  // every ended state a card can show, over ONE copy of the card's words (the product, or a red copy)
  const endCards = (cc) => {
    const W = (walk, options) => cc.walkLines({ walkKind: 'all-mail', walkBounded: false, options, walk: { kind: 'all-mail', share: { pct: 25, unitsPerMin: 750, of: 3000 }, perDay: 53731, ownerKnown: true, on: false, counts: { landed: 9, unnamed: 2 }, ...walk } });
    const work = { scope: 'labels', labels: 'Work', query: '' };
    return {
      same: W({ phase: 'done', covered: work }, { scope: 'labels', labels: 'Work' }), widened: W({ phase: 'done', covered: work }, { scope: 'all' }),
      noThen: W({ phase: 'done', covered: null }, { scope: 'all' }),
      failed: W({ phase: 'ended', why: 'failed' }, { scope: 'all' }), limit: W({ phase: 'ended', why: 'vendor-limit' }, { scope: 'labels', labels: 'Work' }),
      known: W({ phase: 'ended', why: 'owner-unknown' }, { scope: 'all' }), gone: W({ phase: 'ended', why: 'not-supported' }, { scope: 'all' }),
      held: W({ phase: 'ended', why: 'held' }, { scope: 'all' }), full: W({ phase: 'ended', why: 'manifest-full' }, { scope: 'all' }), idEnd: W({ phase: 'ended', why: 'account-id' }, { scope: 'all' }),
      stopped: W({ phase: 'stopped' }, { scope: 'all' }), on: W({ on: true, phase: 'running' }, { scope: 'all' }),
    };
  };
  const judgeEnd = (k) => ({
    done: k.same.verb === 'start' && texts(k.same).length === 4 && texts(k.same)[2] === fetchedSame(WORK) && texts(k.same)[3] === ORDER,
    widened: texts(k.widened)[2] === fetchedThen(WORK) && texts(k.widened)[3] === coversNow(ALL),
    noThen: texts(k.noThen)[2] === coversNow(ALL) && !texts(k.noThen).some((x) => /^It fetched/.test(x)),
    pressNow: [['failed', ALL], ['limit', WORK], ['known', ALL], ['gone', ALL]].every(([n, what]) => k[n].verb === 'start' && texts(k[n]).length === 3 && texts(k[n])[2] === coversNow(what)),
    noNextPage: ['same', 'widened', 'noThen', 'failed', 'limit', 'known', 'gone', 'held', 'full', 'idEnd'].every((n) => !texts(k[n]).some((x) => /next page/.test(x))),
    noPress: ['held', 'full', 'idEnd'].every((n) => k[n].verb === null && texts(k[n]).length === 2 && texts(k[n])[1] === '2 threads could not be read'),
    stopped: texts(k.stopped).length === 4 && texts(k.stopped)[3] === ORDER && /next page/.test(texts(k.stopped)[2]),
    on: /next page/.test(texts(k.on)[2]) && texts(k.on)[3] === ORDER,
  });
  const k = endCards(CC), j = judgeEnd(k);
  ok(j.done, `DONE under the setting it listed under: «${fetchedSame(WORK)}» — what it fetched, named, and that a new fetch takes more once that setting is widened (no next page after the end); its press offered`, texts(k.same));
  ok(j.widened && j.noThen, 'DONE, the setting WIDENED since: what it fetched THEN, named, and what a new fetch takes NOW; a done walk with no setting on its record names only what a new fetch takes now (never a guess of what it fetched)', { widened: texts(k.widened), noThen: texts(k.noThen) });
  ok(j.pressNow, 'an END THAT OFFERS ITS PRESS (it could not go on, the vendor\'s limit, the identity known again, the walk no longer offered) names what that press fetches NOW — the account\'s setting as it stands', ['failed', 'limit', 'known', 'gone'].map((n) => texts(k[n])));
  ok(j.noNextPage && j.noPress, 'no line after an end says «from the next page»; an end with NO press (another mailbox\'s archive, the manifest full, an id the archive cannot carry) promises no new fetch: «2 threads could not be read», plainly (the short round\'s should)', ['held', 'full', 'idEnd'].map((n) => texts(k[n])));
  ok(j.stopped && j.on, 'a walk that is on, or stopped (a press goes on from where it stopped): «from the next page» stays true, and the stopped card says it goes on until stopped, also after a restart (the short round\'s should)', { stopped: texts(k.stopped), on: texts(k.on) });
  ok(CC.coversText({ scope: 'inbox', query: 'from:userw' }) === 'A search query: from:userw' && CC.coversText({ query: 'from:userw' }) === 'A search query: from:userw' && CC.coversText({ scope: 'inbox', query: 'label:INBOX' }) === 'Inbox',
    'raw record options are told what the walk lists by: a custom query on the default scope IS the query scope (the adapter\'s own scopeOf; the short round\'s should)');
  // THE REDS — a copy of the card's words with ONE named edit each
  const cardCopy = (a, b, what, tag) => judgeEnd(endCards(MUTE.load('src/channel-caps.js', anchored(CCSRC, a, b, what), `cw-caps-${tag}`)));
  const r1 = cardCopy("...unreadLine('again'), ...fetched, order], verb: 'start' };", "...unreadLine('again'), covers, order], verb: 'start' };", 'the done card as lined (the walk\'s covers line)', 'done-lined');
  ok(!r1.done && !r1.noNextPage, `RED (the done card as lined at dd370f771: «a change applies from the next page» after the end): done ${r1.done}, no next page ${r1.noNextPage} — the leg above would go red`, r1);
  const r2 = cardCopy('const then = w.covered ? coversText(w.covered, { t }) : null;', 'const then = what;', 'what it fetched read off the setting as it stands NOW', 'then-now');
  ok(!r2.widened, `RED (a copy that names the setting as it stands NOW as what it fetched): widened ${r2.widened} — it would say it fetched All mail while it listed «These labels: Work»; the leg above would go red`, r2);
  const r3 = cardCopy('...(stays ? [] : [coversNow])], verb:', '], verb:', 'an end with its press naming nothing', 'no-now');
  ok(!r3.pressNow, `RED (a copy whose end offers its press without naming what it fetches): pressNow ${r3.pressNow} — the leg above would go red`, r3);
  const r4 = cardCopy("...unreadLine(stays ? 'plain' : 'again')", "...unreadLine('again')", 'an end with no press promising a new fetch', 'no-press-again');
  ok(!r4.noPress, `RED (a copy whose end with NO press says «a new fetch lists them again»): noPress ${r4.noPress} — the leg above would go red`, r4);
  // THE REAL ENGINE: a walk done under «These labels: Work» keeps that setting on its record; the card says it; widened after the
  // end, the card says what it fetched then and what a new fetch takes now
  const doneScene = async (mod = ENG) => {
    const W = await mkWorld({ world: mailWorld({ n: 60 }), mod, rows: [mailRow(ACCT, { options: { scope: 'labels', labels: 'Work' } })] });   // one page: a done walk is all this leg needs
    await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W);
    const out = { phase: W.walk().phase, covered: W.walk().covered || null, card: texts(CC.walkLines(W.row())) };
    await W.eng.store.adapters.update(() => { W.rec().options = { scope: 'all' }; });
    out.widened = texts(CC.walkLines(W.row()));
    W.eng.stop();
    return out;
  };
  const d = await doneScene();
  ok(d.phase === 'done' && JSON.stringify(d.covered) === JSON.stringify({ scope: 'labels', labels: 'Work', query: '' }) && d.card.includes(fetchedSame(WORK)) && !d.card.some((x) => /next page/.test(x)),
    'THE REAL ENGINE: a walk done under «These labels: Work» keeps that setting on its record (words only — never the cursor\'s query); its card says what it fetched, named, and how a new fetch takes more', d);
  ok(d.widened.includes(fetchedThen(WORK)) && d.widened.includes(coversNow(ALL)), 'the setting widened to All mail after the end: the card says what it fetched THEN and what a new fetch takes NOW', d.widened);
  const rd = await doneScene(engineCopy([['    if (m.covered !== undefined) x = ColdWalk.coveredAt(x, m.covered);', '    if (false) x = ColdWalk.coveredAt(x, m.covered);', 'the setting a page was listed under never kept']], 'no-covered'));
  ok(!rd.card.includes(fetchedSame(WORK)) && !rd.widened.includes(fetchedThen(WORK)), `RED (a copy that never keeps the setting a page was listed under): the done card ${rd.card.includes(fetchedSame(WORK)) ? 'names' : 'cannot name'} what it fetched — the leg above would go red`, rd);
}
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
finally {
  for (const e of engines) { try { e.stop(); } catch { } }
  await Promise.all(engines.map((e) => (e.store && e.store.cold && typeof e.store.cold.stop === 'function' ? e.store.cold.stop().catch(() => {}) : null)));
}
report();
