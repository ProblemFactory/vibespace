// scripts/lib/signin-refused-world.mjs — THE ONE WORLD of test-pool-signed-in-again, test-pool-signin-refused and test-pool-signin-landing (row B-8764, lane bl-fleet): a pool of made-up accounts of
// one harness over the REAL AccountManager and the REAL pool engine, and conversations that hold an account as a Codex process does, heard through the REAL reader of Codex's
// records (src/server/stdout/codex-events.js). The sign-ins are made up, nothing is started, nothing is asked of a network; the page that restarts a conversation is the suite's.
// ON IMPORT, for the whole process: every journal line and event is kept (`said`, `events`), a line that begins with two spaces is the suite's own and printed; Date.now runs
// ahead by what a scene adds (`later`).
import { landAtOnce } from './ledger-asked.mjs';   // a start books no turn ahead: the guards of these suites were asked once already (B-574d)
import { scratchDir } from '../scratch.mjs';
import { diskAnswered, untilFact } from './disk-answers.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
export const require = createRequire(import.meta.url);
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const ROOT = scratchDir('refused-codex');
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex');   // never a real one
export const ENG = 'src/server/usage-pool-engine.js', ACC = 'src/accounts.js', CX = 'src/server/stdout/codex-events.js';
export const engText = read(ENG), accText = read(ACC);
export const { AccountManager } = require(path.join(REPO, ACC)), ENGINE = require(path.join(REPO, ENG)), CODEX = require(path.join(REPO, CX));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js')), UA = require(path.join(REPO, 'src/server/usage-attribution.js')), BEAT = require(path.join(REPO, 'src/server/pool-links-beat.js'));
export const KP = require(path.join(REPO, 'src/known-picture.js'));
export const { harnessOf, list: listHarnesses } = require(path.join(REPO, 'src/harnesses/index.js'));
export const M = mutantCopies('refused-codex', REPO);

export const said = [], events = [];
const own = { log: console.log, warn: console.warn, error: console.error };
for (const n of ['log', 'warn', 'error']) console[n] = (...a) => { if (String(a[0]).startsWith('  ')) return own.log(...a); said.push(a.map((x) => (x instanceof Error ? x.stack : typeof x === 'string' ? x : JSON.stringify(x))).join(' ')); };
global.__vsEvent = (kind, o) => { events.push(JSON.stringify([kind, o])); };
export const tick = () => new Promise((r) => setTimeout(r, 2));   // the next run of the loop: run-reads asks a path once a run
landAtOnce();   // …and the scenes run on a clock of their own: a turn that waits for the spend ledger's write alone is asked again behind it, in the same call
let ahead = 0; const clock = Date.now; Date.now = () => clock() + ahead;
export const later = (ms) => { ahead += ms; return tick(); }, now = () => { ahead = 0; };

// ── one sign-in of each harness: `n` tells it from the next; the date in it moves with every write and is no part of it ──
export const words = [];
export const wordOf = (tag, n) => { const w = ['made-up', tag, 'word', n].join('-'); if (!words.includes(w)) words.push(w); return w; };
const FILE = { claude: (am, id) => path.join(am.subDir(id), '.credentials.json'), codex: (am, id) => path.join(am.codexSubDir(id), 'auth.json') };
const TEXT = {
  claude: (tag, n) => ({ claudeAiOauth: { accessToken: n ? wordOf(tag, n) : '', refreshToken: n ? wordOf(tag + '-r', n) : '', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } }),
  codex: (tag, n) => ({ auth_mode: 'chatgpt', tokens: { ...(n ? { access_token: wordOf(tag, n) } : {}), refresh_token: wordOf(tag + '-r', n) }, last_refresh: new Date(Date.now()).toISOString() }),
};
/** a usage reading: well inside its plan · `pays`: it bills paid use now · `spent`: its week is used up · `credits`: …and paid use is allowed behind it */
const reading = (how) => { const S = Math.floor(Date.now() / 1000); return { fetchedAt: Date.now() - 60e3, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: S + 7200 }, sevenDay: { utilization: how === 'spent' || how === 'credits' ? 0.99 : 0.4, resetsAt: S + 4 * 86400 }, scopedWeekly: [], ...(how === 'pays' ? { overage: { inUse: true, asOf: Date.now() - 60e3, status: 'allowed' } } : how === 'credits' ? { overage: { inUse: false, status: 'allowed' } } : {}) }; };
/** the record a Codex turn ends with, as data/bin/codex-chat-wrapper.js writes it */
export const ended = (enumWord, error = 'a made-up refusal', more = {}) => ({ type: 'event_msg', timestamp: new Date(Date.now()).toISOString(), payload: { type: 'task_failed', turn_id: 'turn-1', error, codexErrorInfo: enumWord, resetsAt: null, rateLimits: null, ...more } });
export const served = () => ({ type: 'event_msg', timestamp: new Date(Date.now()).toISOString(), payload: { type: 'task_complete', turn_id: 'turn-1', last_agent_message: '' } });

// a pool's move that lands later (`keepers`): the rename of its default link waits in the scene's hand, or is refused
const rename = fs.promises.rename, holds = new Map(), refuses = new Set();
fs.promises.rename = async function (from, to, ...a) { const p = String(to); if (holds.has(p)) await holds.get(p); if (refuses.has(p)) throw Object.assign(new Error('a placed refusal'), { code: 'EIO' }); return rename.call(this, from, to, ...a); };

let worlds = 0, convs = 0;
/** a pool of `tags` (its first the default); `reads`: a member's reading, by its tag; `never`: it goes nowhere that bills; `order`: the person's own order; `settings`: what the person set; `keepers`: the hub's three keepers run, as in a hub (row B-f8f8): a pass decides on what is kept, and a move leaves the loop and lands later; `Am`, `E`, `Cx`: a copy of the store, the engine, the reader */
export async function world(be, { tags = 'AB', reads = {}, never = false, order = null, settings = {}, keepers = false, Am = AccountManager, E = ENGINE, Cx = CODEX } = {}) {
  const root = path.join(ROOT, 'w' + (++worlds)), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache'), sessions = new Map(), notices = [], armed = [];
  fs.mkdirSync(cacheDir, { recursive: true });
  let rowsTold = 0; const W = { failedAt: new Map() };   // `failedAt`: the members on which a conversation was refused by its own limit a moment ago, by its id
  const am = new Am({ dataDir, onChange: () => { rowsTold++; } }), id = {};
  for (const t of tags) { id[t] = (be === 'codex' ? am.createCodexSubscription({ name: 'made-up-' + t }) : am.createSubscription({ name: 'made-up-' + t })).id; fs.writeFileSync(FILE[be](am, id[t]), JSON.stringify(TEXT[be](t, 1)), { mode: 0o600 }); }
  const P = am.createPool({ name: 'made-up-pool', backend: be, members: Object.values(id) }).id, first = id[tags[0]];
  am.setPoolTarget(P, first); am.updatePool(P, { auto: true, ...(order ? { priority: [...order].map((t) => id[t]) } : {}) });
  if (never) am._state.accounts.find((x) => x.id === P).billedLastResort = 'never';
  const reads2 = () => { for (const t of tags) fs.writeFileSync(path.join(cacheDir, id[t] + '.json'), JSON.stringify(reading(reads[t]))); }; reads2();
  const eng = E.create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice: (key, text, o) => { if (!notices.some((n) => n.key === key)) notices.push(   // a key is said once, as server.js says it
      { key, text, journal: (o && o.journal) || '' }); }, serverSetting: (k) => settings[k], getAccounts: () => am, getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    memberAnswerFor: (s, o) => UA.create({ activeSessions: sessions, accounts: am, usageHistory: { recordAttribution() { } } }).memberAnswerFor(s, o),   // as the hub wires it: the account its process holds
    getAutoResume: () => ({ recentFireFailures: (sid) => (W.failedAt.get(sid) || []).map((t) => id[t]), armIfEnabled(...a) { armed.push(a); return true; }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null }), getQuotaProbe: () => null, getSessionMetaStore: () => null,
  });
  if (typeof am.setSignInRefusals === 'function' && eng.signInRefusedAt) am.setSignInRefusals((x) => eng.signInRefusedAt(x));   // as account-usage-routes wires it
  const linksOf = () => BEAT.create({ accounts: am, door: { readlink: (p) => fs.promises.readlink(p), names: (p) => fs.promises.readdir(p), ends: () => 0 }, log() { }, warn() { }, set: () => ({ unref() { } }), clear() { } }), links = keepers ? linksOf() : null;
  await tick();
  const tagOf = (x) => Object.keys(id).find((t) => id[t] === x) || (x == null ? 'nobody' : String(x));
  Object.assign(W, {
    am, eng, P, id, root, sessions, notices, armed, tagOf, fileOf: (t) => FILE[be](am, id[t]), rowsTold: () => rowsTold, freshReads: reads2,
    /** the hub looks at its pools' links every half minute; where a scene's clock jumps, it looks here: the real beat, once (what is older than two minutes is spent on by nobody) */
    looks: async () => { const beat = links || linksOf(); await beat.beat(); if (!keepers) return beat.stop(); for (const x of [...Object.values(id), P]) am.displayRefresh(x); await am.displaySettled(); await eng.usageFolder.refresh(); await tick(); },
    /** the pool's default is held on its way: → what lets it land · refused by the disk: → what takes that back */
    hold: () => { const at = am._poolLinkDir(am.get(P)); let go = null; holds.set(at, new Promise((r) => { go = r; })); return async () => { holds.delete(at); go(); await W.landed(); }; },
    refuse: () => { const at = am._poolLinkDir(am.get(P)); refuses.add(at); return () => refuses.delete(at); },
    landed: async () => { if (typeof am.linkMoving === 'function') await untilFact(() => !am.linkMoving(P), 'the pool\'s default to land'); await tick(); await diskAnswered(); await tick(); },
    /** it stands in its account's line: a hub whose keepers run lets one turn out after another on one account (row B-54e3), and asks the next one when the one before has answered */
    inLine: (T) => said.some((l) => l.includes(`/${T.sid}: waits (picture-next)`)),
    /** …and the one before has answered (`T`), so what the hub knows of the account is read anew and the next one (`next`) has its turn: asked, or by name not */
    lifts: async (T, next) => { const n = said.length; eng.spendGuard.turnSpoke(T.s); await W.looks(); await untilFact(() => next.asked() > 0 || said.slice(n).some((l) => l.includes(`/${next.sid}: a turn began`) || l.includes(`/${next.sid}: not asked`)), 'the account\'s line to let the next one go'); },
    /** what the engine's journal says of this conversation's restarts, for a scene that failed */
    why: (T) => said.filter((l) => l.includes(T.sid) && l.includes('restart')).map((l) => l.replace(/^.*?restart /, '').slice(0, 160)).slice(-3),
    signIn: async (t, n) => { fs.writeFileSync(FILE[be](am, id[t]), JSON.stringify(TEXT[be](t, n)), { mode: 0o600 }); await tick(); },   // n = 0: wiped
    /** every road that asks whether `t` was refused, each in words */
    now: (t = 'A') => { const p = eng.gatherPlan(P, id[t]); return [p.ok ? 'a press moves here' : 'a press: ' + p.why, eng.healthyPoolMembers(P).some((m) => m.id === id[t]) ? 'a pass may choose it' : 'no pass', eng.switchCandidates(P).some((m) => m.id === id[t]) ? 'on the switch\'s list' : 'off the list'].join(', '); },
    refusedRow: (t) => { const r = am.list().accounts.find((x) => x.id === id[t]); return !!(r && r.signInRefused && r.signInRefused.at > 0); },
    def: () => tagOf(am.poolCurrent(P)),
    /** a conversation whose process holds `on` (`bound`: it is bound to that account itself, no pool; `host`: it runs on that machine), open on a page that hears what the hub asks of it: `asked()` = where the restarts it was asked for land; `hears(record)` = its bridge brings that line */
    talk: (on, { busy = false, name = 'Made Up Talk', conv = null, mode = 'chat', bound = false, host = null } = {}) => {
      const sid = `sess-refused-${++convs}`, page = { readyState: 1, sent: [], send(x) { this.sent.push(JSON.parse(x)); } }, wrote = [];
      const s = { backend: be, mode, host, _webuiId: sid, sockName: 'cw-' + sid, _accountId: bound ? id[on] : P, _heldPoolMember: bound ? null : id[on], backendSessionId: conv || 'thread-' + sid, cwd: root, name: `${name} ${convs}`, createdAt: Date.now(), buffer: '', _isStreaming: busy, _turnState: busy ? 'running' : 'idle', clients: new Map([[page, {}]]) };
      let feed = null; const pty = { onData: (cb) => { feed = cb; }, onExit() { }, write(x) { wrote.push(String(x)); } };
      s.pty = pty; sessions.set(sid, s);
      if (be === 'codex') Cx.create({ engine: eng, deliverRef: null, permissionRulesRef: null }).attach(s, sid, pty, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, patchSessionMeta() { }, updateSessionTodos() { } });
      const T = {
        s, sid, wrote, conv: s.backendSessionId, hears: async (...recs) => { for (const r of recs) feed(JSON.stringify(r) + '\n'); await tick(); if (keepers && !holds.size) await W.landed(); },
        asked: () => page.sent.filter((m) => m.type === 'pool-auto-switched').flatMap((m) => m.affected).filter((t) => t.serverId === sid).length,
        /** its page restarts it: the same conversation, another process, on where the pool stands */
        again: async () => { sessions.delete(sid); await tick(); return W.talk(tagOf(am.poolCurrent(P)), { name, conv: s.backendSessionId }); },
      };
      return T;
    },
    saidOf: (what) => notices.filter((n) => n.key.startsWith(`pool-signin-${what}-`)),
  });
  if (keepers) await W.looks();
  return W;
}
export const SERVES = 'a press moves here, a pass may choose it, on the switch\'s list', ASIDE = 'a press: auth-failed, no pass, off the list';

let pass = 0, fail = 0;
export const ck = (n, c, d) => { if (typeof c !== 'boolean') throw new TypeError(`ck() was handed a ${typeof c}: ${n}`); if (c) { pass++; own.log('  ✓ ' + n); } else { fail++; own.log('  ✗ ' + n + (d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 700))); } };
/** the suite's last line, and its end; `silent`: nothing of a sign-in was said anywhere in this run */
export const end = (suite) => { Date.now = clock; own.log(`  ${suite}: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); };
