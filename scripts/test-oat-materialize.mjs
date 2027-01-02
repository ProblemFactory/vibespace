#!/usr/bin/env node
// THE MATERIALIZED LONG-LIVED TOKEN (lane pool-oat-materialize, design q-035 A, B-b928;
// measured GO on CLI 2.1.296, on 2.1.306 since lane oat-in-file-2-1-306, on 2.1.307 since lane cli-2-1-307-records, on 2.1.308 since lane cli-2-1-308-records,
// on 2.1.312 since lane pool-silent-members, on 2.1.314 since lane oat-in-file-2-1-314, on 2.1.319 since lane cli-2-1-319-records and on 2.1.321 since lane fable-52-cli-321 —
// scripts/fixtures/oat-in-file.json). A pooled session's CLI
// reads its member's credential FILE through a symlink, so a token that lives only in
// accounts.json can never serve it. For a member with NO usable login, accounts.setOat also
// writes the row's oat into <member dir>/.credentials.json in the CLI's measured login shape
// (expiresAt = mint + OAT_TTL, the row's scopes / subscriptionType, NO refreshToken, our
// `vibespaceOat` mark) through account-material's ONE 0600 atomic writer.
//   §1 PURE: the verdict table (keep-login / materialize / written / none / no-scopes /
//      cli-unmeasured), the file's login state (oat-only, dated by the token), the shape
//   §2 THE STORE (real AccountManager, scratch data dir): archive-then-write, keep-login
//      byte-identical, no-scopes, re-mint, idempotence, clear removes ONLY ours, a CLI login
//      on top is never removed, the token's death, the CLI version flipping, a failed write
//   §3 THE POOL: the member is a normal slot (members, rank, no escape), the hot switch is the
//      ordinary re-point (utimes), attribution by slot (the ledger), the slot law unchanged
//   §4 THE SPAWN: the file, not CLAUDE_CODE_OAUTH_TOKEN; without it today's env road
//   §5 THE DOORS: the row / pool fields, the client chip + the pool model, the words in zh / ja
//   §6 oat-file-sync: the hub's CLI version through machine-probes gates it
//   §7 VERIFY R1 (pool-oat-verify REFUTED 4c1be7e0e): F1 the CLI's other keys kept, F2 a failed read
//      refused by name, F3 ours by the mark (a re-mint swaps in place), F4 an undecryptable token moves
//      nothing, F5 an unmeasured CLI keeps a linked member's file and places nothing new, F7 the fresh-stat
//      guard, F8 a symlinked member dir, F9 a build suffix, F10 no usage bearer, F11 the export carries
//      the token once, F12 a merge moves the archives (F13, the sweep never blocks the loop, is the HEAVY twin
//      test-oat-materialize-sweep since B-e601 r2: its fsync-paced sweeps were ~16 s of this suite's 18.4 s alone)
// RED controls: one mutant per invariant (the verdict, the archive, the cleanup, the spawn,
// the slot law, the capability gate) and per verify-r1 finding. The secret's spies + the one-writer
// census (behaviour + structure) live in test-oat-mint §8. In-process, no network, no real CLI.
// The store's file acts are ASYNC (one queue, fs.promises): every act here is awaited (so / nv / co).
import { landedFile } from './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { versionsBefore, RECORD_SHA256 } from './lib/oat-fixture.mjs'; // B-5e52
import { verdictOf, gateOf } from './lib/check.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const ALL_MEASURED = Object.keys(RECORD_SHA256).join(', '); // B-5e52: every build the fixture measured (test-cli-caps pins the fixture to that table) — a new build edits no leg here
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // B-574d unit 1 (a): accounts.json is the store writer's — each save waited for (the suite's thread)
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const LE = require(path.join(REPO, 'src/login-expiry.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
waitEverySave(AccountManager);
const Module = require('node:module');
let pass = 0, fail = 0;
const ok = (c, msg, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 400) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const T0 = Date.now();
const H = 3600e3, DAY = 24 * H;
// token shapes built at runtime, never a literal
const OAT = ['sk', '-ant-oat01-'].join('') + 'MATfake_' + 'q7R2'.repeat(12) + '-zz';
const OAT2 = ['sk', '-ant-oat01-'].join('') + 'MATfake2_' + 'w9K4'.repeat(12) + '-yy';
const SHAPE = { scopes: ['user:inference', 'user:profile', 'user:sessions:claude_code', 'user:mcp_servers'], subscriptionType: 'max', rateLimitTier: 'default_claude_max_20x' };
const login = (now, { dead = false, wiped = false } = {}) => ({ claudeAiOauth: wiped
  ? { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: now - DAY, ...SHAPE }
  : { accessToken: 'acc-' + crypto.randomBytes(4).toString('hex'), refreshToken: 'ref-' + crypto.randomBytes(4).toString('hex'), expiresAt: now + (dead ? -2 * H : H), refreshTokenExpiresAt: now + (dead ? -H : 20 * DAY), ...SHAPE } });
// the store's file acts run on its queue: these await them (setOat / noteCliVersion / clearOat stay synchronous calls)
const so = async (am, id, t) => { const r = am.setOat(id, t); const f = await am.oatFileSettled(id); return { ...r, oatFile: f && f.verdict }; };
const nv = async (am, v) => { const c = am.noteCliVersion(v); await am.oatFileSettled(); return c; };
const co = async (am, id) => { am.clearOat(id); await am.oatFileSettled(); };
// a mutant STORE: accounts.js compiled with text replaced, its account-material / login-expiry swapped for
// mutated copies (scratch files) — null when an anchor is missing. `tmp` exists by the first call (§2).
const mutantStore = ({ acc = [], mat = [], le = [], wait = true } = {}) => {   // wait: its class lands every save before it answers, as the real one (主开发 r6086)
  const patch = (rel, reps) => { let src = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of reps) { if (!src.includes(a)) return null; src = src.replace(a, b); } return src; };
  const accSrc = patch('src/accounts.js', acc), matSrc = patch('src/account-material.js', mat), leSrc = patch('src/login-expiry.js', le);
  if (accSrc == null || matSrc == null || leSrc == null) return null;
  const dir = fs.mkdtempSync(path.join(tmp, 'mut-'));
  const matP = path.join(dir, 'account-material.js'), leP = path.join(dir, 'login-expiry.js');
  fs.writeFileSync(matP, matSrc); fs.writeFileSync(leP, leSrc);
  const src = accSrc.split("require('./account-material.js')").join(`require(${JSON.stringify(matP)})`).split("require('./login-expiry.js')").join(`require(${JSON.stringify(leP)})`);
  const file = path.join(REPO, 'src/accounts.js');
  const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(src, file);
  // (r6038 / r6086) a mutant copy's class is patched by its own call, as the real one is at the top: a scene that opens a SECOND manager over
  // the same folder must find every save of the first on disk (the F4 red control's once-red: the shape not yet landed, the file taken back)
  if (wait) waitEverySave(m.exports.AccountManager);
  return m.exports;
};
const compileWith = (rel, from, to) => {
  const file = path.join(REPO, rel);
  const src = fs.readFileSync(file, 'utf8');
  if (!src.includes(from)) throw new Error(`ANCHOR GONE ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`);
  const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(editAnchor(src, from, to, rel), file); return m.exports;
};

console.log('§1 PURE — the verdict table, the file\'s login state, the shape');
const NOW = T0;
const caps = { ok: true };
const V = (m) => LE.materializeVerdict({ caps, shape: SHAPE, oat: { present: true, validUntil: NOW + 300 * DAY }, fileState: 'present', ...m }, NOW);
const oursFile = LE.oatFileBody(OAT, { expiresAt: NOW + 300 * DAY, shape: SHAPE, mintedAt: NOW - 65 * DAY });
const TABLE = [
  ['no token ⇒ none', { oat: null, fileState: 'absent', file: null }, { verdict: 'none', archive: false, cleanup: false }],
  ['an expired token + our file ⇒ none, cleanup ours', { oat: { present: true, validUntil: NOW - 1 }, file: oursFile, ours: true }, { verdict: 'none', archive: false, cleanup: true }],
  ['a live login (refresh token, 20 d left) ⇒ keep-login', { file: login(NOW) }, { verdict: 'keep-login', archive: false, cleanup: false }],
  ['an expiring login (refresh token, 3 h left) ⇒ keep-login', { file: { claudeAiOauth: { ...login(NOW).claudeAiOauth, refreshTokenExpiresAt: NOW + 3 * H } } }, { verdict: 'keep-login', archive: false, cleanup: false }],
  ['a login with no readable deadline (\'unknown\') ⇒ keep-login (no claim never overwrites)', { file: { claudeAiOauth: { accessToken: 'a', refreshToken: 'r', expiresAt: NOW + H } } }, { verdict: 'keep-login', archive: false, cleanup: false }],
  ['a CLI login on top of our file (mark kept, a refresh token) ⇒ keep-login, never ours', { file: { ...login(NOW), vibespaceOat: { v: 1 } } }, { verdict: 'keep-login', archive: false, cleanup: false }],
  ['a dead login (deadline passed) ⇒ materialize, archive first', { file: login(NOW, { dead: true }) }, { verdict: 'materialize', archive: true, cleanup: false }],
  ['a wiped login (tokens blanked, scopes kept) ⇒ materialize, archive first', { file: login(NOW, { wiped: true }) }, { verdict: 'materialize', archive: true, cleanup: false }],
  ['no file ⇒ materialize, nothing to archive', { fileState: 'absent', file: null }, { verdict: 'materialize', archive: false, cleanup: false }],
  ['an unreadable file ⇒ materialize, archive its bytes first', { fileState: 'unreadable', file: null }, { verdict: 'materialize', archive: true, cleanup: false }],
  ['our file, already exactly this ⇒ written', { file: oursFile, ours: true, current: true }, { verdict: 'written', archive: false, cleanup: false }],
  ['our file, an older token / date ⇒ materialize, no archive (ours is replaced)', { file: oursFile, ours: true, current: false }, { verdict: 'materialize', archive: false, cleanup: false }],
  ['a marked file holding ANOTHER token (not ours) ⇒ materialize, archive first', { file: LE.oatFileBody(OAT2, { expiresAt: NOW + DAY, shape: SHAPE }) }, { verdict: 'materialize', archive: true, cleanup: false }],
  ['this CLI unmeasured ⇒ cli-unmeasured, nothing written', { caps: { ok: false }, file: login(NOW, { dead: true }) }, { verdict: 'cli-unmeasured', archive: false, cleanup: false }],
  // lane pool-silent-members R1 (inc-mvsjhna7): a CLI update never shrinks a pool in silence — our file is HELD on an
  // unmeasured CLI, known or not, linked or not; 90c995a3 took it back here and six members left the pool unnamed
  ['this CLI unmeasured + our file ⇒ cli-unmeasured, HELD (never taken back for a version reason)', { caps: { ok: false, known: true }, file: oursFile, ours: true, current: true }, { verdict: 'cli-unmeasured', archive: false, cleanup: false, held: true }],
  ['the CLI version UNKNOWN (a probe that failed) + our file ⇒ nothing written, nothing taken back (held)', { caps: { ok: false, known: false }, file: oursFile, ours: true, current: true }, { verdict: 'cli-unmeasured', archive: false, cleanup: false, held: true }],
  ['no subscription shape known ⇒ no-scopes, nothing written', { shape: null, fileState: 'absent', file: null }, { verdict: 'no-scopes', archive: false, cleanup: false }],
  ['a live login wins over an unmeasured CLI (keep-login first)', { caps: { ok: false }, file: login(NOW) }, { verdict: 'keep-login', archive: false, cleanup: false }],
  // verify r1 (pool-oat-verify, 4c1be7e0e REFUTED)
  ['F2: a READ that failed (EACCES / EIO / EMFILE …) ⇒ read-failed: nothing archived, nothing written', { fileState: 'read-failed', file: null }, { verdict: 'read-failed', archive: false, cleanup: false }],
  ['F8: the member dir is a symlink ⇒ dir-symlink, nothing written through it', { dirState: 'symlink', fileState: 'absent', file: null }, { verdict: 'dir-symlink', archive: false, cleanup: false }],
  ['F4: a stored token that does not DECRYPT ⇒ none (oat-unreadable): nothing archived, written or removed', { oat: { present: true, validUntil: NOW + 300 * DAY, readable: false }, file: oursFile, ours: true, current: false }, { verdict: 'none', archive: false, cleanup: false, reason: 'oat-unreadable' }],
  ['F3: a STALE ours (an older token of this row) on an UNKNOWN CLI ⇒ replaced in place (the window stops writes, never the swap)', { caps: { ok: false, known: false }, file: oursFile, ours: true, current: false }, { verdict: 'materialize', archive: false, cleanup: false }],
  ['F5: a KNOWN unmeasured CLI + ours + a link names the member ⇒ cli-unmeasured, HELD (the file stays)', { caps: { ok: false, known: true }, file: oursFile, ours: true, current: true, linked: true }, { verdict: 'cli-unmeasured', archive: false, cleanup: false, held: true }],
  ['F5: …a STALE ours there, linked ⇒ replaced in place (the sessions on it keep a valid token)', { caps: { ok: false, known: true }, file: oursFile, ours: true, current: false, linked: true }, { verdict: 'materialize', archive: false, cleanup: false }],
  ['F5: …a stale ours, no link ⇒ cli-unmeasured, HELD (R1: nothing taken back for a version reason)', { caps: { ok: false, known: true }, file: oursFile, ours: true, current: false, linked: false }, { verdict: 'cli-unmeasured', archive: false, cleanup: false, held: true }],
  ['F1: a file holding only the CLI\'s other keys (mcpOAuth, no login) ⇒ materialize, NOTHING archived (merged in place)', { file: { mcpOAuth: { 'srv|1': { accessToken: 'm' } } } }, { verdict: 'materialize', archive: false, cleanup: false }],
];
const runTable = (fn) => TABLE.map(([name, m, want]) => { const got = fn({ caps, shape: SHAPE, oat: { present: true, validUntil: NOW + 300 * DAY }, fileState: 'present', ...m }, NOW); return { name, ok: JSON.stringify(got) === JSON.stringify(want), got, want }; });
for (const r of runTable(LE.materializeVerdict)) ok(verdictOf(r.ok), 'verdict: ' + r.name, r.ok ? undefined : { got: r.got, want: r.want });
{
  const f = LE.loginState(oursFile, NOW);
  ok(f.state === 'oat-only' && f.oatFile === true && f.login === 'none' && f.oatValidUntil === NOW + 300 * DAY && f.msLeft === 300 * DAY && f.refreshExpiresAt === null, 'our file reads oat-only — dated by ITS expiresAt (the token\'s death), login none, oatFile', f);
  ok(gateOf(LE.loginUsable(f)) && LE.loginRank(f) === 1 && verdictOf(LE.loginSwitchTarget(f)), '…usable, a switch target, ranked below an equal healthy login (rank 1)');
  const near = LE.loginState(LE.oatFileBody(OAT, { expiresAt: NOW + 10 * 60e3, shape: SHAPE }), NOW);
  ok(near.state === 'oat-only' && !LE.loginSwitchTarget(near) && LE.loginRank(near) === 2, 'inside its last 30 min it is never MOVED onto (the NEAR rule counts the token)');
  const gone = LE.loginState(LE.oatFileBody(OAT, { expiresAt: NOW - 1, shape: SHAPE }), NOW);
  ok(gone.state === 'expired' && gone.oatExpired === true && !LE.loginUsable(gone), 'after expiresAt it is expired — dead, never a candidate', gone);
  ok(LE.warnStageFor(f) === null && LE.warnStageFor({ ...f, msLeft: 5 * H }) === '24h' && LE.warnStageFor({ ...f, msLeft: 0.5 * H }) === '1h', 'its ladder: no LOW "login ended" rung (there is no login), the token\'s own 24h / 1h rungs');
  ok(LE.warnStageFor({ state: 'oat-only', msLeft: 30 * DAY }) === 'oat-only', '…while a ROW\'s oat-only (dead login + token) keeps its LOW rung (unchanged)');
  const noMark = { claudeAiOauth: { accessToken: OAT, expiresAt: NOW + DAY, ...SHAPE } };
  ok(LE.loginState(noMark, NOW).state === 'unknown' && !LE.loginState(noMark, NOW).oatFile, 'the same shape WITHOUT our mark stays \'unknown\' (every other file reads as before)');
  ok(LE.oatFileOf({ ...login(NOW), vibespaceOat: { v: 1 } }) === null, 'a marked file WITH a refresh token is not ours (a CLI login spreads the mark along)');
  const body = LE.oatFileBody(OAT, { expiresAt: NOW + 9, shape: SHAPE, mintedAt: 7 });
  ok(JSON.stringify(Object.keys(body.claudeAiOauth)) === JSON.stringify(['accessToken', 'expiresAt', 'scopes', 'subscriptionType', 'rateLimitTier']) && !('refreshToken' in body.claudeAiOauth) && body.vibespaceOat.v === 1, 'the body = the measured shape (accessToken, expiresAt, scopes, subscriptionType, rateLimitTier) + our mark — no refreshToken key at all', body.claudeAiOauth && Object.keys(body.claudeAiOauth));
  ok(JSON.stringify(LE.oatShapeOf(login(NOW, { wiped: true }))) === JSON.stringify(SHAPE) && LE.oatShapeOf({ claudeAiOauth: { accessToken: 'a', expiresAt: 1 } }) === null, 'the shape reads off a wiped login\'s residue; a file without scopes / subscriptionType has none');
  // RED: a verdict that forgets the live login overwrites it
  const mut = compileWith('src/login-expiry.js', "loginUsable(loginFileState(f, now))) return { verdict: 'keep-login'", "false) return { verdict: 'keep-login'");
  const red = mut ? runTable(mut.materializeVerdict).filter((r) => !r.ok).map((r) => r.name) : null;
  ok(!!red && verdictOf(red.some((n) => /live login/.test(n))), 'RED control (invariant 4): a verdict without the keep-login rung overwrites a live login — the table catches it', red);
  const mut3 = compileWith('src/login-expiry.js', "return { verdict: 'cli-unmeasured', archive: false, cleanup: false, ...(ours ? { held: true } : {}) };", "return { verdict: 'cli-unmeasured', archive: false, cleanup: ours };");
  const red3 = mut3 ? runTable(mut3.materializeVerdict).filter((r) => !r.ok).map((r) => r.name) : null;
  ok(!!red3 && verdictOf(red3.some((n) => /UNKNOWN/.test(n))), 'RED control (layer 2): a verdict that cleans up on an UNKNOWN CLI would take files back on a failed probe — caught', red3);
  // RED control (R1): the 90c995a3 rule itself — held only while a link names the member, else taken back on a KNOWN version
  const mut360 = compileWith('src/login-expiry.js', "    return { verdict: 'cli-unmeasured', archive: false, cleanup: false, ...(ours ? { held: true } : {}) };\n", "    if (ours && known && m.linked) return { verdict: 'cli-unmeasured', archive: false, cleanup: false, held: true };\n    return { verdict: 'cli-unmeasured', archive: false, cleanup: ours && known };\n");
  const red360 = mut360 ? runTable(mut360.materializeVerdict).filter((r) => !r.ok).map((r) => r.name) : null;
  ok(!!red360 && gateOf(red360.some((n) => /^this CLI unmeasured \+ our file/.test(n))) && verdictOf(red360.some((n) => /^F5: …a stale ours, no link/.test(n))), 'RED control (R1, the 90c995a3 rule): a verdict that takes our file back on a KNOWN unmeasured CLI once no link names the member — the rows catch it', red360);
  const mut2 = compileWith('src/login-expiry.js', "archive: !ours && (m.fileState === 'unreadable' || !!o)", 'archive: false');
  const red2 = mut2 ? runTable(mut2.materializeVerdict).filter((r) => !r.ok).map((r) => r.name) : null;
  ok(!!red2 && verdictOf(red2.some((n) => /dead login/.test(n))), 'RED control (invariant 4): a verdict that never archives would lose a dead login — caught', red2);
  // verify r1: each new rung, removed, turns its row RED
  for (const [what, from, to, re] of [
    ['F2 (a failed read archived like unreadable bytes)', "  if (m.fileState === 'read-failed') return { verdict: 'read-failed', archive: false, cleanup: false };\n", '', /^F2:/],
    ['F8 (a symlinked dir written through)', "  if (m.dirState === 'symlink') return { verdict: 'dir-symlink', archive: false, cleanup: false };\n", '', /^F8:/],
    ['F4 (an undecryptable token treated as present)', "  if (m.oat && m.oat.present && m.oat.readable === false) return { verdict: 'none', archive: false, cleanup: false, reason: 'oat-unreadable' };\n", '', /^F4:/],
    ['F3 (a stale ours left in the unknown window)', '    if (ours && !m.current && shaped && !(known && !m.linked)) return { verdict: \'materialize\', archive: false, cleanup: false };\n', '', /^F3:/],
    ['F5 (a linked member\'s file taken back)', "    return { verdict: 'cli-unmeasured', archive: false, cleanup: false, ...(ours ? { held: true } : {}) };\n", "    return { verdict: 'cli-unmeasured', archive: false, cleanup: ours && known };\n", /^F5: a KNOWN/],
    ['F1 (any file there archived)', "archive: !ours && (m.fileState === 'unreadable' || !!o)", "archive: !ours && m.fileState !== 'absent'", /^F1:/],
  ]) {
    const mu = compileWith('src/login-expiry.js', from, to);
    const r = mu ? runTable(mu.materializeVerdict).filter((x) => !x.ok).map((x) => x.name) : null;
    ok(!!r && verdictOf(r.some((n) => re.test(n))), `RED control (verify r1 ${what}) — its row goes RED`, r);
  }
}

console.log('§2 THE STORE — real AccountManager over a scratch data dir');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oat-mat-'));
const credsOf = (am, id) => path.join(am.subDir(id), '.credentials.json');
const readJ = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const sha = (p) => { try { return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); } catch { return null; } };
const modeOf = (p) => (fs.statSync(p).mode & 0o777).toString(8);
const put = (am, id, o) => fs.writeFileSync(credsOf(am, id), JSON.stringify(o), { mode: 0o600 });
const archives = (am, id) => fs.readdirSync(am.subDir(id)).filter((f) => /^\.credentials\.json\.dead-\d+(-\d+)?$/.test(f));
const am = new AccountManager({ dataDir: path.join(tmp, 'data') });
const dead = am.createSubscription({ name: 'Dead Max' }).id;
const live = am.createSubscription({ name: 'Live Max' }).id;
const wiped = am.createSubscription({ name: 'Wiped Max' }).id;
const never = am.createSubscription({ name: 'Never signed in' }).id;
put(am, dead, login(NOW, { dead: true })); put(am, live, login(NOW)); put(am, wiped, login(NOW, { wiped: true }));
const deadBytes = sha(credsOf(am, dead)), liveBytes = sha(credsOf(am, live));
{
  const r = await so(am, dead, OAT);
  ok(am.oatFileCaps().ok === false && r.oatFile === 'cli-unmeasured' && sha(credsOf(am, dead)) === deadBytes && !archives(am, dead).length, 'no CLI version known ⇒ the capability gate is shut: setOat stores the token, writes NOTHING (cli-unmeasured)', r);
  const c = await nv(am, '2.1.296 (Claude Code)');
  ok(c.ok === true && c.cli === '2.1.296' && c.measured === ALL_MEASURED && c.changed === true, 'the hub\'s CLI = the measured 2.1.296 ⇒ oatInFile true (cli-caps over the committed fixture, which holds 2.1.296, 2.1.306, 2.1.307, 2.1.308, 2.1.312, 2.1.314 and 2.1.319), and the rows re-sync', c);
  const arch = archives(am, dead);
  const f = readJ(credsOf(am, dead));
  const a = am.get(dead);
  ok(arch.length === 1 && sha(path.join(am.subDir(dead), arch[0])) === deadBytes && modeOf(path.join(am.subDir(dead), arch[0])) === '600', 'the DEAD login is archived first — .credentials.json.dead-<ms>, byte-identical, 0600 (never deleted)', arch);
  ok(!!f && f.claudeAiOauth.accessToken === OAT && !('refreshToken' in f.claudeAiOauth) && f.claudeAiOauth.expiresAt === a.oatMintedAt + am.OAT_TTL_MS && JSON.stringify(f.claudeAiOauth.scopes) === JSON.stringify(SHAPE.scopes) && f.claudeAiOauth.subscriptionType === 'max' && f.claudeAiOauth.rateLimitTier === SHAPE.rateLimitTier && gateOf(f.vibespaceOat) && f.vibespaceOat.mintedAt === a.oatMintedAt, '…then the file: the oat, expiresAt = mint + OAT_TTL, the row\'s scopes / subscriptionType / rateLimitTier, NO refreshToken, our mark', f && { ...f, claudeAiOauth: { ...f.claudeAiOauth, accessToken: '…' } });
  ok(modeOf(credsOf(am, dead)) === '600' && modeOf(am.subDir(dead)) === '700' && !fs.readdirSync(am.subDir(dead)).some((n) => n.endsWith('.tmp')), 'file 0600, dir 0700, no tmp left behind (atomic: tmp `wx` + rename)');
  ok(JSON.stringify(a.oatShape) === JSON.stringify(SHAPE), 'the shape now rides on the row (it outlives the archived file it came from)', a.oatShape);
  const r2 = await so(am, live, OAT2);
  ok(r2.oatFile === 'keep-login' && sha(credsOf(am, live)) === liveBytes && !archives(am, live).length, 'a LIVE login is never touched (keep-login): its file byte-identical, nothing archived (decision 2)', r2);
  const r3 = await so(am, wiped, OAT);
  ok(r3.oatFile === 'materialize' && archives(am, wiped).length === 1 && readJ(credsOf(am, wiped))?.claudeAiOauth?.subscriptionType === 'max', 'a WIPED login: archived, then written with the shape its residue kept', r3);
  const r4 = await so(am, never, OAT);
  ok(r4.oatFile === 'no-scopes' && !fs.existsSync(credsOf(am, never)), 'a member that never signed in has no shape ⇒ no-scopes, nothing written (the CLI would read "Not logged in")', r4);
  const m1 = fs.statSync(credsOf(am, dead)).mtimeMs, ino1 = fs.statSync(credsOf(am, dead)).ino;
  const again = await am.syncOatFile(dead);
  ok(again.verdict === 'written' && !again.wrote && fs.statSync(credsOf(am, dead)).mtimeMs === m1 && fs.statSync(credsOf(am, dead)).ino === ino1, 'idempotent: a second sync finds it written and writes nothing', again);
  const r5 = await so(am, dead, OAT2);
  ok(r5.oatFile === 'materialize' && readJ(credsOf(am, dead))?.claudeAiOauth?.accessToken === OAT2 && archives(am, dead).length === 1, 'a RE-MINT replaces OUR file in place (no second archive — ours is not a login)', r5);
}
{
  // cleanup deletes ONLY ours
  await co(am, dead);
  ok(!fs.existsSync(credsOf(am, dead)) && archives(am, dead).length === 1, 'clearOat removes OUR file; the archived dead login stays');
  const r = await so(am, dead, OAT);
  ok(r.oatFile === 'materialize' && readJ(credsOf(am, dead))?.claudeAiOauth?.accessToken === OAT, '…a new mint writes it again (the shape from the row)', r);
  // the person signs this member in on top of our file — the CLI spreads the store, the mark rides along
  const relog = { ...readJ(credsOf(am, dead)), claudeAiOauth: login(NOW).claudeAiOauth };
  put(am, dead, relog);
  const relogBytes = sha(credsOf(am, dead));
  const s = await am.syncOatFile(dead);
  await co(am, dead);
  ok(s.verdict === 'keep-login' && sha(credsOf(am, dead)) === relogBytes, 'a CLI login on top of our file (mark kept + a refresh token) is the authority: kept by the sync AND by clearOat', s);
  ok(am.loginStateOf(dead, Date.now(), { slot: true }).state === 'ok' && !am.loginStateOf(dead, Date.now(), { slot: true }).oatFile, '…and it reads as the login it is');
  // the token's death
  put(am, dead, login(NOW, { dead: true }));
  await so(am, dead, OAT);
  ok(readJ(credsOf(am, dead))?.claudeAiOauth?.accessToken === OAT, '(re-armed: dead login archived, token written)');
  am.get(dead).oatMintedAt = Date.now() - am.OAT_TTL_MS - 1000;
  const e = await am.syncOatFile(dead);
  ok(e.verdict === 'none' && e.removed === true && !fs.existsSync(credsOf(am, dead)), 'the token ENDED ⇒ none ⇒ our file goes (archives stay)', e);
  ok(archives(am, dead).length >= 2, '…every dead login it ever replaced is still on disk', archives(am, dead));
  // RED: a cleanup that ignores ownership deletes the login
  // two layers ask "ours?": the store's verdict and the remover itself, on the bytes it is about to remove (verify r1 F6)
  const OURS_ALL = ['const ours = oatFileOurs(seen.file, id);', 'const ours = !!seen.file;'];
  const NO_ASK = ["if (seen.fileState !== 'present' || !isOurs(seen.file)) throw", "if (seen.fileState !== 'present') throw"];
  const liveAfter = async (M, tag) => {
    const amM = new M.AccountManager({ dataDir: path.join(tmp, 'data-mut-' + tag) });
    const x = amM.createSubscription({ name: 'Mut' }).id;
    put(amM, x, login(NOW)); const b = sha(credsOf(amM, x));
    await nv(amM, '2.1.296'); await so(amM, x, OAT); await co(amM, x);
    return sha(credsOf(amM, x)) === b;
  };
  const mA = mutantStore({ acc: [OURS_ALL] }), mB = mutantStore({ acc: [OURS_ALL], mat: [NO_ASK] });
  if (mA && mB) {
    ok(verdictOf(await liveAfter(mA, 'a')), 'a store whose verdict calls every file ours still leaves a LIVE login byte-identical — the remover asks "ours?" again on the bytes it would remove');
    ok(!(await liveAfter(mB, 'b')), 'RED control (invariant 4): …and with the remover\'s own question gone too, the LIVE login is destroyed — the byte check above catches exactly that');
  } else ok(false, 'RED control anchors present (accounts.js ours / account-material remover)');
}
{
  // the CLI version flips to an unmeasured one ⇒ the store KEEPS its files (lane pool-silent-members R1; 90c995a3 took them back)
  const am2 = new AccountManager({ dataDir: path.join(tmp, 'data2') });
  const m = am2.createSubscription({ name: 'Dead Two' }).id;
  put(am2, m, login(NOW, { dead: true }));
  await nv(am2, '2.1.296');
  await so(am2, m, OAT);
  ok(readJ(credsOf(am2, m))?.claudeAiOauth?.accessToken === OAT, '(2.1.296: written)');
  const c = await nv(am2, '2.1.300 (Claude Code)');
  ok(c.ok === false && gateOf(c.changed) && readJ(credsOf(am2, m))?.claudeAiOauth?.accessToken === OAT && archives(am2, m).length === 1, 'the hub moves to an UNMEASURED 2.1.300 ⇒ our file STAYS (R1: a CLI update never takes it back — the pool names the member unplaceable instead), the archive stays', c);
  const row = am2.list().accounts.find((a) => a.id === m);
  ok(gateOf(row.oatFile) && row.oatFile.state === 'held' && row.oatFile.reason === 'cli-unmeasured' && row.oatFile.cli === '2.1.300' && gateOf(row.loginState) && row.loginState.state === 'oat-only', 'the row says why: held · cli-unmeasured · CLI 2.1.300 (long-lived token only — never «not logged in»)', { door: row.oatFile, ls: row.loginState && row.loginState.state });
  // (the file a CLI update no longer takes back is removed by hand: the leg below is about a WRITE that fails)
  fs.rmSync(credsOf(am2, m), { force: true });
  // a failed write leaves the token working on today's env road
  const open0 = fs.promises.open; // inject the failure at the writer's own O_EXCL open (the owner could chmod a 0500 dir back)
  fs.promises.open = function (p, flags, ...r) { if (flags === 'wx' && String(p).startsWith(am2.subDir(m) + path.sep)) return Promise.reject(Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' })); return open0.call(this, p, flags, ...r); };
  let w = null, sp = null;
  try { await nv(am2, '2.1.296'); w = await am2.syncOatFile(m); sp = am2.resolveForSpawn(m); } finally { fs.promises.open = open0; }
  ok(gateOf(w) && w.verdict === 'write-failed' && gateOf(/^E/.test(w.code || '')) && sp.localEnv.CLAUDE_CODE_OAUTH_TOKEN === OAT && !sp.oatFile, 'a write that fails (EACCES) is said (write-failed) and the token keeps serving on the env road', { w, kind: sp.kind });
  // a fixture that names another version: the gate reads the fixture, not a wish
  const fx = path.join(tmp, 'fx.json');
  fs.writeFileSync(fx, JSON.stringify({ cliVersion: '9.9.9', variants: { 'oat-file': { verdict: 'PASS' }, 'oat-file-401': { verdict: 'PASS' }, 'oat-file-switch': { verdict: 'FAIL' } } }));
  const am3 = new AccountManager({ dataDir: path.join(tmp, 'data3'), oatFixture: fx });
  ok(am3.noteCliVersion('9.9.9').ok === false, 'a fixture whose oat-file-switch FAILED grants nothing for its own version (the three gate variants)');
  const amMac = new AccountManager({ dataDir: path.join(tmp, 'data-mac'), platform: 'darwin' });
  ok(amMac.noteCliVersion('2.1.296').ok === false, 'macOS: never (its CLI keys the keychain by the env string — the measurement is Linux, the pool\'s own platform rule)');
}
{
  // lane oat-in-file-2-1-306: the hub's CLI is 2.1.306 — measured 2026-10-21 with the verdicts 2.1.296 has — so a
  // member with no usable login gets what it gets on 2.1.296; over the base's one-version file it is unmeasured
  const COMMITTED = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/oat-in-file.json'), 'utf8'));
  const on306 = async (tag, oatFixture) => {
    const amV = new AccountManager({ dataDir: path.join(tmp, 'data-306-' + tag), ...(oatFixture ? { oatFixture } : {}) });
    const m = amV.createSubscription({ name: 'Dead 306' }).id;
    put(amV, m, login(NOW, { dead: true }));
    const c = await nv(amV, '2.1.306 (Claude Code)');
    const r = await so(amV, m, OAT);
    return { c, r: r.oatFile, file: readJ(credsOf(amV, m))?.claudeAiOauth?.accessToken === OAT, archived: archives(amV, m).length, door: amV.list().accounts.find((a) => a.id === m).oatFile, spawn: !!amV.resolveForSpawn(m).oatFile };
  };
  const now = await on306('now');
  ok(now.c.ok === true && now.c.cli === '2.1.306' && now.c.measured === ALL_MEASURED && now.r === 'materialize' && gateOf(now.file) && now.archived === 1 && now.door?.state === 'written' && now.door.cli === '2.1.306' && verdictOf(now.spawn), 'the hub\'s CLI = 2.1.306 (measured 2026-10-21) ⇒ oatInFile true: the dead login archived, the token in the member\'s folder, the row says written · CLI 2.1.306, the spawn reads the file — as on 2.1.296', now);
  const one = path.join(tmp, 'fx-2.1.296-only.json'); fs.writeFileSync(one, JSON.stringify(COMMITTED.versions['2.1.296'], null, 1) + '\n');
  const base = await on306('base', one);
  ok(base.c.ok === false && gateOf(base.c.known) && base.c.measured === '2.1.296' && base.r === 'cli-unmeasured' && !base.file && base.archived === 0 && base.door?.state === 'refused' && base.door.reason === 'cli-unmeasured' && !base.spawn, 'RED CONTROL (the base): over the one-version file (2.1.296 only) the same 2.1.306 is an UNMEASURED CLI — nothing archived or written, the row says refused · cli-unmeasured, the spawn stays on the env road', base);
}
{
  // lane cli-2-1-307-records: the hub's claude AUTO-UPDATED to 2.1.307 — measured 2026-10-22 with the verdicts 2.1.306 has — so a
  // member with no usable login gets what it gets on 2.1.306; over the .340 base's two-version file it is unmeasured
  const COMMITTED = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/oat-in-file.json'), 'utf8'));
  const on307 = async (tag, oatFixture) => {
    const amV = new AccountManager({ dataDir: path.join(tmp, 'data-307-' + tag), ...(oatFixture ? { oatFixture } : {}) });
    const m = amV.createSubscription({ name: 'Dead 307' }).id;
    put(amV, m, login(NOW, { dead: true }));
    const c = await nv(amV, '2.1.307 (Claude Code)');
    const r = await so(amV, m, OAT);
    return { c, r: r.oatFile, file: readJ(credsOf(amV, m))?.claudeAiOauth?.accessToken === OAT, archived: archives(amV, m).length, door: amV.list().accounts.find((a) => a.id === m).oatFile, spawn: !!amV.resolveForSpawn(m).oatFile };
  };
  const now = await on307('now');
  ok(now.c.ok === true && now.c.cli === '2.1.307' && now.c.measured === ALL_MEASURED && now.r === 'materialize' && gateOf(now.file) && now.archived === 1 && now.door?.state === 'written' && now.door.cli === '2.1.307' && verdictOf(now.spawn), 'the hub\'s CLI = 2.1.307 (measured 2026-10-22) ⇒ oatInFile true: the dead login archived, the token in the member\'s folder, the row says written · CLI 2.1.307, the spawn reads the file — as on 2.1.306', now);
  const measured307 = COMMITTED.versions['2.1.307'], two = versionsBefore(COMMITTED.versions, '2.1.307'); // B-5e52: the fixture before 2.1.307 was measured
  const twoF = path.join(tmp, 'fx-2.1.296-2.1.306.json'); fs.writeFileSync(twoF, JSON.stringify({ versions: two }, null, 1) + '\n');
  const base = await on307('base', twoF);
  ok(!!measured307 && base.c.ok === false && gateOf(base.c.known) && base.c.measured === '2.1.296, 2.1.306' && base.r === 'cli-unmeasured' && !base.file && base.archived === 0 && base.door?.state === 'refused' && base.door.reason === 'cli-unmeasured' && !base.spawn, 'RED CONTROL (the .340 base): over the two-version file (2.1.296 + 2.1.306) the same 2.1.307 is an UNMEASURED CLI — nothing archived or written, the row says refused · cli-unmeasured, the spawn stays on the env road', base);
}
{
  // lane cli-2-1-308-records: the hub's claude AUTO-UPDATED again, to 2.1.308 — measured 2026-10-22 07:09Z with the verdicts 2.1.307
  // has — so a member with no usable login gets what it gets on 2.1.307; over the .341 base's three-version file it is unmeasured
  const COMMITTED = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/oat-in-file.json'), 'utf8'));
  const on308 = async (tag, oatFixture) => {
    const amV = new AccountManager({ dataDir: path.join(tmp, 'data-308-' + tag), ...(oatFixture ? { oatFixture } : {}) });
    const m = amV.createSubscription({ name: 'Dead 308' }).id;
    put(amV, m, login(NOW, { dead: true }));
    const c = await nv(amV, '2.1.308 (Claude Code)');
    const r = await so(amV, m, OAT);
    return { c, r: r.oatFile, file: readJ(credsOf(amV, m))?.claudeAiOauth?.accessToken === OAT, archived: archives(amV, m).length, door: amV.list().accounts.find((a) => a.id === m).oatFile, spawn: !!amV.resolveForSpawn(m).oatFile };
  };
  const now = await on308('now');
  ok(now.c.ok === true && now.c.cli === '2.1.308' && now.c.measured === ALL_MEASURED && now.r === 'materialize' && gateOf(now.file) && now.archived === 1 && now.door?.state === 'written' && now.door.cli === '2.1.308' && verdictOf(now.spawn), 'the hub\'s CLI = 2.1.308 (measured 2026-10-22) ⇒ oatInFile true: the dead login archived, the token in the member\'s folder, the row says written · CLI 2.1.308, the spawn reads the file — as on 2.1.307', now);
  const measured308 = COMMITTED.versions['2.1.308'], three = versionsBefore(COMMITTED.versions, '2.1.308'); // B-5e52: the fixture before 2.1.308 was measured
  const threeF = path.join(tmp, 'fx-2.1.296-2.1.306-2.1.307.json'); fs.writeFileSync(threeF, JSON.stringify({ versions: three }, null, 1) + '\n');
  const base = await on308('base', threeF);
  ok(!!measured308 && base.c.ok === false && gateOf(base.c.known) && base.c.measured === '2.1.296, 2.1.306, 2.1.307' && base.r === 'cli-unmeasured' && !base.file && base.archived === 0 && base.door?.state === 'refused' && base.door.reason === 'cli-unmeasured' && !base.spawn, 'RED CONTROL (the .341 base): over the three-version file (2.1.296 + 2.1.306 + 2.1.307) the same 2.1.308 is an UNMEASURED CLI — nothing archived or written, the row says refused · cli-unmeasured, the spawn stays on the env road', base);
}
{
  // lane oat-in-file-2-1-314: the hub's claude AUTO-UPDATED to 2.1.314 on 2026-10-30 — measured that day (the loopback rung) with the
  // verdicts 2.1.312 has — so a member with no usable login gets what it gets on 2.1.312; over the .364 base's five-version file it is
  // unmeasured: the materialize road places nothing (inc-mvsjhna7's class — the CLI update that shrinks the pool)
  const COMMITTED = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/oat-in-file.json'), 'utf8'));
  const on314 = async (tag, oatFixture) => {
    const amV = new AccountManager({ dataDir: path.join(tmp, 'data-314-' + tag), ...(oatFixture ? { oatFixture } : {}) });
    const m = amV.createSubscription({ name: 'Dead 314' }).id;
    put(amV, m, login(NOW, { dead: true }));
    const c = await nv(amV, '2.1.314 (Claude Code)');
    const r = await so(amV, m, OAT);
    return { c, r: r.oatFile, file: readJ(credsOf(amV, m))?.claudeAiOauth?.accessToken === OAT, archived: archives(amV, m).length, door: amV.list().accounts.find((a) => a.id === m).oatFile, spawn: !!amV.resolveForSpawn(m).oatFile };
  };
  const now = await on314('now');
  ok(now.c.ok === true && now.c.cli === '2.1.314' && now.c.measured === ALL_MEASURED && now.r === 'materialize' && gateOf(now.file) && now.archived === 1 && now.door?.state === 'written' && now.door.cli === '2.1.314' && verdictOf(now.spawn), 'the hub\'s CLI = 2.1.314 (measured 2026-10-30) ⇒ oatInFile true: the dead login archived, the token in the member\'s folder, the row says written · CLI 2.1.314, the spawn reads the file — as on 2.1.312', now);
  const measured314 = COMMITTED.versions['2.1.314'], five = versionsBefore(COMMITTED.versions, '2.1.314'); // B-5e52: the fixture before 2.1.314 was measured
  const fiveF = path.join(tmp, 'fx-2.1.296-to-2.1.312.json'); fs.writeFileSync(fiveF, JSON.stringify({ versions: five }, null, 1) + '\n');
  const base = await on314('base', fiveF);
  ok(!!measured314 && base.c.ok === false && gateOf(base.c.known) && base.c.measured === '2.1.296, 2.1.306, 2.1.307, 2.1.308, 2.1.312' && base.r === 'cli-unmeasured' && !base.file && base.archived === 0 && base.door?.state === 'refused' && base.door.reason === 'cli-unmeasured' && !base.spawn, 'RED CONTROL (the .364 base, 43d0f8d2d): over the five-version file (2.1.296 – 2.1.312) the same 2.1.314 is an UNMEASURED CLI — nothing archived or written, the row says refused · cli-unmeasured, the spawn stays on the env road', base);
}
{
  // lane cli-2-1-319-records: the hub's claude SELF-UPDATED to 2.1.319 on 2026-11-06 — measured 2026-11-07 (the loopback rung) with the
  // verdicts 2.1.314 has — so a member with no usable login gets what it gets on 2.1.314; over the .383 base's six-version file it is
  // unmeasured: the materialize road places nothing (inc-mvsjhna7's class — the third CLI update that shrank the pool)
  const COMMITTED = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/oat-in-file.json'), 'utf8'));
  const on319 = async (tag, oatFixture) => {
    const amV = new AccountManager({ dataDir: path.join(tmp, 'data-319-' + tag), ...(oatFixture ? { oatFixture } : {}) });
    const m = amV.createSubscription({ name: 'Dead 319' }).id;
    put(amV, m, login(NOW, { dead: true }));
    const c = await nv(amV, '2.1.319 (Claude Code)');
    const r = await so(amV, m, OAT);
    return { c, r: r.oatFile, file: readJ(credsOf(amV, m))?.claudeAiOauth?.accessToken === OAT, archived: archives(amV, m).length, door: amV.list().accounts.find((a) => a.id === m).oatFile, spawn: !!amV.resolveForSpawn(m).oatFile };
  };
  const now = await on319('now');
  ok(now.c.ok === true && now.c.cli === '2.1.319' && now.c.measured === ALL_MEASURED && now.r === 'materialize' && gateOf(now.file) && now.archived === 1 && now.door?.state === 'written' && now.door.cli === '2.1.319' && verdictOf(now.spawn), 'the hub\'s CLI = 2.1.319 (measured 2026-11-07) ⇒ oatInFile true: the dead login archived, the token in the member\'s folder, the row says written · CLI 2.1.319, the spawn reads the file — as on 2.1.314', now);
  const measured319 = COMMITTED.versions['2.1.319'], six = versionsBefore(COMMITTED.versions, '2.1.319'); // B-5e52: the fixture before 2.1.319 was measured
  const sixF = path.join(tmp, 'fx-2.1.296-to-2.1.314.json'); fs.writeFileSync(sixF, JSON.stringify({ versions: six }, null, 1) + '\n');
  const base = await on319('base', sixF);
  ok(!!measured319 && base.c.ok === false && gateOf(base.c.known) && base.c.measured === '2.1.296, 2.1.306, 2.1.307, 2.1.308, 2.1.312, 2.1.314' && base.r === 'cli-unmeasured' && !base.file && base.archived === 0 && base.door?.state === 'refused' && base.door.reason === 'cli-unmeasured' && !base.spawn, 'RED CONTROL (the .383 base, 8b3fdb6ab): over the six-version file (2.1.296 – 2.1.314) the same 2.1.319 is an UNMEASURED CLI — nothing archived or written, the row says refused · cli-unmeasured, the spawn stays on the env road', base);
}
{
  // lane fable-52-cli-321: npm's 2.1.321 (2026-11-09, Fable 5.2 ships with it) measured before the owner installed it that day, with the verdicts 2.1.319 has —
  // so a member with no usable login gets what it gets on 2.1.319; over the .386 base's seven-version file it is unmeasured: the
  // materialize road would place nothing the moment the owner updates (the class the three earlier updates hit)
  const COMMITTED = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/oat-in-file.json'), 'utf8'));
  const on321 = async (tag, oatFixture) => {
    const amV = new AccountManager({ dataDir: path.join(tmp, 'data-321-' + tag), ...(oatFixture ? { oatFixture } : {}) });
    const m = amV.createSubscription({ name: 'Dead 321' }).id;
    put(amV, m, login(NOW, { dead: true }));
    const c = await nv(amV, '2.1.321 (Claude Code)');
    const r = await so(amV, m, OAT);
    return { c, r: r.oatFile, file: readJ(credsOf(amV, m))?.claudeAiOauth?.accessToken === OAT, archived: archives(amV, m).length, door: amV.list().accounts.find((a) => a.id === m).oatFile, spawn: !!amV.resolveForSpawn(m).oatFile };
  };
  const now = await on321('now');
  ok(now.c.ok === true && now.c.cli === '2.1.321' && now.c.measured === ALL_MEASURED && now.r === 'materialize' && gateOf(now.file) && now.archived === 1 && now.door?.state === 'written' && now.door.cli === '2.1.321' && verdictOf(now.spawn), 'the hub\'s CLI = 2.1.321 (measured 2026-11-09) ⇒ oatInFile true: the dead login archived, the token in the member\'s folder, the row says written · CLI 2.1.321, the spawn reads the file — as on 2.1.319', now);
  const measured321 = COMMITTED.versions['2.1.321'], seven = versionsBefore(COMMITTED.versions, '2.1.321'); // B-5e52: the fixture before 2.1.321 was measured
  const sevenF = path.join(tmp, 'fx-2.1.296-to-2.1.319.json'); fs.writeFileSync(sevenF, JSON.stringify({ versions: seven }, null, 1) + '\n');
  const base = await on321('base', sevenF);
  ok(!!measured321 && base.c.ok === false && gateOf(base.c.known) && base.c.measured === '2.1.296, 2.1.306, 2.1.307, 2.1.308, 2.1.312, 2.1.314, 2.1.319' && base.r === 'cli-unmeasured' && !base.file && base.archived === 0 && base.door?.state === 'refused' && base.door.reason === 'cli-unmeasured' && !base.spawn, 'RED CONTROL (the .386 base, f5e087bb5): over the seven-version file (2.1.296 – 2.1.319) the same 2.1.321 is an UNMEASURED CLI — nothing archived or written, the row says refused · cli-unmeasured, the spawn stays on the env road', base);
}
{
  // our token file is not a LOGIN where a login is the question
  const amL = new AccountManager({ dataDir: path.join(tmp, 'data-login') });
  await nv(amL, '2.1.296');
  const t = amL.createSubscription({ name: 'Token row' }).id;
  put(amL, t, login(NOW, { wiped: true })); await so(amL, t, OAT);
  ok(readJ(credsOf(amL, t))?.claudeAiOauth?.accessToken === OAT, '(the row holds our token file)');
  ok(amL.reloginResolve(t).outcome === 'pending', 'a re-login of that row stays PENDING until the CLI writes a real login (our file is not "signed in again")');
  const v = amL.evaluateOnHost(amL.get(t), null);
  ok(gateOf(v.usable) && v.how === 'oat', 'availability says it runs through its long-lived token (how: oat), not a login to ship', v);
  const f = amL.createSubscription({ name: 'Fresh login' }).id;
  put(amL, f, login(NOW));
  const fBytes = sha(credsOf(amL, f));
  amL.mergeSubscription(f, t); await amL.oatFileSettled();
  ok(sha(credsOf(amL, t)) === fBytes, 'merging a REAL login into the token row keeps the login (our file never outranks it)');
}

console.log('§3 THE POOL — a normal slot; the slot law unchanged by one character');
const amP = new AccountManager({ dataDir: path.join(tmp, 'data-pool') });
const A = amP.createSubscription({ name: 'Login A' }).id;
const O = amP.createSubscription({ name: 'Token O' }).id;
put(amP, A, login(NOW)); put(amP, O, login(NOW, { dead: true }));
await so(amP, O, OAT); // gate shut
const P = amP.createPool({ name: 'Pool' }).id;
{
  const esc = amP.poolLoginState(P);
  ok(esc.worstId === O && !!esc.worstOatValidUntil && esc.worstOatFileRefused === 'cli-unmeasured', 'gate shut: the pool still escapes O and says why (worstOatValidUntil + cli-unmeasured)', { worstId: esc.worstId, refused: esc.worstOatFileRefused });
  await nv(amP, '2.1.296');
  const st = amP.loginStateOf(O, Date.now(), { slot: true });
  ok(st.state === 'oat-only' && gateOf(st.oatFile) && verdictOf(LE.loginUsable(st)), 'gate open: O\'s SLOT reads oat-only, usable — the file is the whole answer, as before');
  ok(gateOf(amP.poolMembers(P).some((m) => m.id === O)) && verdictOf(amP.isPoolMember(P, O)), 'O is a candidate member (poolMembers / isPoolMember read the file the CLI reads)');
  const pl = amP.poolLoginState(P);
  ok(!pl.worstOatValidUntil && !pl.worstOatFileRefused, 'the escape is gone (no worstOatValidUntil — the pool row loses 「池用不了它的长期 token」)', pl);
  const slotsBefore = amP.slotTransitions.read?.() || null;
  const link = amP.ensureSessionPoolLink(P, 'sess-9-1791900000000', A, { why: 'spawn' });
  const credsViaLink = path.join(link, '.credentials.json');
  const mtA = fs.statSync(credsViaLink).mtimeMs;
  await new Promise((r) => setTimeout(r, 15));
  amP.ensureSessionPoolLink(P, 'sess-9-1791900000000', O, { why: 'pool-switch' });
  ok(fs.realpathSync(link) === fs.realpathSync(amP.subDir(O)) && readJ(credsViaLink)?.claudeAiOauth?.accessToken === OAT, 'the HOT SWITCH onto O is the ordinary re-point: the link names O\'s dir, the file through it is O\'s token');
  ok(fs.statSync(credsViaLink).mtimeMs > mtA, '…and the target\'s creds mtime moved (repointPoolSymlink\'s utimes — the measured next-turn follow)');
  const rows = fs.readFileSync(landedFile(path.join(amP.dataDir, 'slot-transitions.jsonl')), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const last = rows[rows.length - 1];
  ok(last.sessionId === 'sess-9-1791900000000' && last.from === A && last.to === O && last.why === 'pool-switch', 'attribution by SLOT holds: the ledger records A → O for this conversation (readings key on it)', last);
  void slotsBefore;
  // the slot law: byte-identical to rel267 (d5f352538)
  const src = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8'), mat = fs.readFileSync(path.join(REPO, 'src/account-material.js'), 'utf8');
  const fnText = (s, name) => { const i = s.indexOf('\n  ' + name + '('); if (i < 0) return ''; return s.slice(i + 1, s.indexOf('\n  }\n', i) + 4); };
  const fnTop = (s, name) => { const i = s.indexOf('\nfunction ' + name + '('); if (i < 0) return ''; return s.slice(i + 1, s.indexOf('\n}\n', i) + 2); };
  const h = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
  // (B-360d, lane chrome-157: setPoolTarget + ONE line after the re-point — `this._displaySeedPool(a, subId)`, the pool folder's KEPT
  // display facts set in the switch's own step (never an old identity after a switch); the slot, the link and the ledger unchanged)
  // (B-e381, lane bl-tests-e, 主开发 r4531: ensureSessionPoolLink reads its member by the member's OWN harness — _memberSignIn: the
  // reader, the folder, the file a re-point bumps; for a Claude member the release's values, value for value — the slot (_noteSlot's
  // row), the link and the ledger unchanged; its two writers' Claude scene is the release's byte for byte in test-codex-pool «B-e381»)
  // (B-e381's second unit, 主开发 r4614: ensureSessionPoolLink decides by the POOL's harness — a member of another harness refused by
  // name, a per-session link only where the capability row's planC says its process reads one — and the helper that names the link's
  // target JOINS this table, so the target is pinned as the function is)
  // (B-4373 unit A, 主开发 r6755 / r6758 — the memo's law (1): setPoolTarget + ONE refusal at its head — a MEMBER-BOUND pool (a pool of a harness
  // whose conversation lives in one account's own store) is refused by name before anything is read or written; for every other pool the
  // function is the release's byte for byte below that line — the slot, the link and the ledger unchanged)
  // (the turn-wall unit, 主开发 r8287 L2 / r8297 (1): repointPoolSymlink returns the bump's outcome `{ bumped }`, and ensureSessionPoolLink /
  // setPoolTarget keep a failed one by `_linkBumpNote` — the slot, the link and the ledger unchanged; the stamp reads it)
  // (B-54e3 U1c, 主开发 r15710 / r16656: _noteSlot + TWO lines at its head — `if (poolId) this._links.wrote(…)`, the target as this hub now knows it,
  // kept in the re-point's own step, and the beat's comparison of it with the record asked again; the slot, the link and the ledger's row unchanged — its pin moved from 'ca36442aa682260d')
  // (row B-f8f8, 主开发 r18220, lane hub-loop-stalls: a pool's own move leaves the loop (moveLink), and shares with these two writers WHO MAY CARRY THE LINK: the refusals at the
  // head of ensureSessionPoolLink and of setPoolTarget moved as they were into _sessionLinkTo and _defaultLinkTo, _memberSignIn's refusal has a code beside its words, and _noteSlot
  // takes `landing` and first tells a move of the same link that is out that it is overtaken; what they write — the slot, the link, the ledger's row — is unchanged. Their pins moved from
  // '64f24dfd41c3ee85', 'c481489c8521f5f3', '19070c53aea36534' and 'b175f9d6f74c1c6c'; then _noteSlot + `at`, the instant of the row, which a move off the loop hands in as its rename's: 'a931a06c494accc9')
  const PIN = { ensureSessionPoolLink: '4eaf156b003dcc56', _memberSignIn: '2315f6c2b2fbd875', _noteSlot: '70a57b7dbaaf460a', setPoolTarget: 'a6d2c7f725a1695e', repointPoolSymlink: 'aae3b9b6e9c56e93' };   // B-ae8c (lane bl-accounts, 主开发 r11999): setPoolTarget's journal line names the target by its id — journal words only, its acts untouched — so its pin moved from '51beaf756a12122c'; the turn-wall unit's (r8287 L2) on B-4373 unit A's setPoolTarget: setPoolTarget was '0a8e540709c17fa8' (unit A), 'd5e1be9cf1471633' before it
  const now = { ensureSessionPoolLink: h(fnText(src, 'ensureSessionPoolLink')), _memberSignIn: h(fnText(src, '_memberSignIn')), _noteSlot: h(fnText(src, '_noteSlot')), setPoolTarget: h(fnText(src, 'setPoolTarget')), repointPoolSymlink: h(fnTop(mat, 'repointPoolSymlink')) };
  ok(JSON.stringify(now) === JSON.stringify(PIN), 'THE SLOT LAW (invariant 3): ensureSessionPoolLink / _memberSignIn / _noteSlot / setPoolTarget / repointPoolSymlink are byte-identical to their pins (sha pins)', now);
  const mutated = h(fnText(src.replace("const from = this.poolCurrentFor(poolId, sessKey);", "const from = this.poolCurrentFor(poolId, sessKey) ;"), 'ensureSessionPoolLink'));
  ok(mutated !== PIN.ensureSessionPoolLink, 'RED control: one added character in ensureSessionPoolLink moves its pin');
  const mutatedHelper = h(fnText(src.replace("const dir = this._acctDir(be, member.id);", "const dir = this._acctDir(be, member.id) ;"), '_memberSignIn'));
  ok(mutatedHelper !== PIN._memberSignIn && verdictOf(fnText(src, '_memberSignIn').includes('const dir = this._acctDir(be, member.id);')), 'RED control (B-e381): one added character in _memberSignIn — the helper that names the link\'s target — moves its pin');
  // its death: an expired file leaves the candidate list through the slot reader
  const amD = new AccountManager({ dataDir: path.join(tmp, 'data-death') });
  const D = amD.createSubscription({ name: 'Dying' }).id;
  fs.writeFileSync(credsOf(amD, D), JSON.stringify(LE.oatFileBody(OAT, { expiresAt: Date.now() - 1, shape: SHAPE })), { mode: 0o600 });
  ok(amD.loginStateOf(D, Date.now(), { slot: true }).state === 'expired' && require(path.join(REPO, 'src/login-state.js')).loginState(credsOf(amD, D)).usable === false, 'an expired token file is dead to BOTH pool readers (login-expiry slot state + login-state\'s file verdict)');
}

console.log('§4 THE SPAWN — the file, not CLAUDE_CODE_OAUTH_TOKEN');
{
  const s = amP.resolveForSpawn(O);
  ok(s.oatOnly === true && s.oatFile === true && Object.keys(s.localEnv).join() === 'CLAUDE_SECURESTORAGE_CONFIG_DIR' && s.localEnv.CLAUDE_SECURESTORAGE_CONFIG_DIR === amP.subDir(O), 'an oat-only member WITH our file spawns on its dir — localEnv carries no CLAUDE_CODE_OAUTH_TOKEN (the env road defaults the model to sonnet: oat-env)', Object.keys(s.localEnv));
  ok(gateOf(s.secret) && s.secret.var === 'CLAUDE_CODE_OAUTH_TOKEN' && !s.remoteCreds, '…a REMOTE spawn keeps the secret channel; no creds dir is ever shipped for it');
  const amE = new AccountManager({ dataDir: path.join(tmp, 'data-env') });
  const E = amE.createSubscription({ name: 'Env road' }).id;
  put(amE, E, login(NOW, { dead: true }));
  await so(amE, E, OAT); // no CLI version: no file
  const se = amE.resolveForSpawn(E);
  ok(gateOf(se.oatOnly) && se.localEnv.CLAUDE_CODE_OAUTH_TOKEN === OAT && !se.oatFile, 'a row WITHOUT the file (unmeasured CLI) keeps today\'s env spawn');
  const amX = new AccountManager({ dataDir: path.join(tmp, 'data-x') });
  const X = amX.createSubscription({ name: 'Ended' }).id;
  await nv(amX, '2.1.296');
  fs.writeFileSync(credsOf(amX, X), JSON.stringify(LE.oatFileBody(OAT, { expiresAt: Date.now() - 1, shape: SHAPE })), { mode: 0o600 });
  let err = null; try { amX.resolveForSpawn(X); } catch (e) { err = e.message; }
  ok(verdictOf(/not logged in/.test(err || '')), 'a token file left with no token on the row is not a login — the spawn is refused, never a dir spawn on a dead token', err);
  const mutS = compileWith('src/accounts.js', "localEnv: { [this._credsOf('claude').spawnEnvVar]: this._acctDir('claude', id) }, secret: oatSecret };", "localEnv: { [this._credsOf('claude').spawnEnvVar]: this._acctDir('claude', id), CLAUDE_CODE_OAUTH_TOKEN: oat }, secret: oatSecret };");
  if (mutS) {
    const amS = new mutS.AccountManager({ dataDir: path.join(tmp, 'data-s') });
    const y = amS.createSubscription({ name: 'S' }).id;
    put(amS, y, login(NOW, { dead: true })); await nv(amS, '2.1.296'); await so(amS, y, OAT);
    ok(verdictOf(Object.keys(amS.resolveForSpawn(y).localEnv).includes('CLAUDE_CODE_OAUTH_TOKEN')), 'RED control (spawn): a resolver that also puts the token in env is caught by the localEnv key check above');
  } else ok(false, 'RED control anchor present (spawn)');
  const mutC = compileWith('src/accounts.js', '    const caps = this.oatFileCaps();\n    const linked', '    const caps = { ok: true, known: true };\n    const linked');
  if (mutC) {
    const amC = new mutC.AccountManager({ dataDir: path.join(tmp, 'data-c') });
    const z = amC.createSubscription({ name: 'C' }).id;
    put(amC, z, login(NOW, { dead: true })); await so(amC, z, OAT);
    ok(readJ(credsOf(amC, z))?.claudeAiOauth?.accessToken === OAT, 'RED control (invariant 5): a store that skips the capability gate writes on an UNKNOWN CLI — the first §2 leg (nothing written) catches it');
  } else ok(false, 'RED control anchor present (caps)');
}

let MA5 = null; // the real manage-agents chip module, kept for §8's words
console.log('§5 THE DOORS — the row, the pool row, the client chip and model, the words');
{
  const rowO = amP.list().accounts.find((a) => a.id === O);
  ok(gateOf(rowO.oatFile) && rowO.oatFile.state === 'written' && rowO.oatFile.cli === '2.1.296' && rowO.loginState.oatFile === true, 'the member row carries oatFile {written, cli 2.1.296} (proved by its own slot reading)', rowO.oatFile);
  ok(!JSON.stringify(amP.list()).includes(OAT) && !JSON.stringify(amP.list()).includes(OAT.slice(14, 40)), 'the roster (every GET / broadcast of it) carries no token bytes');
  const rowN = am.list().accounts.find((a) => a.id === never);
  ok(gateOf(rowN.oatFile) && rowN.oatFile.reason === 'no-scopes', 'a refusal is a door with its reason (no-scopes)', rowN.oatFile);
  const M = await import(path.join(REPO, 'src/lib/pool-priority-model.js'));
  ok(M.memberState({ loggedIn: true, loginState: { state: 'oat-only', oatFile: true } }).code !== 'login-expired' && M.memberState({ loggedIn: true, loginState: { state: 'oat-only' } }).code === 'login-expired', 'the Members… dialog: oat-only WITH the file is not "login expired"; without it, unchanged');
  const zh = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, ja = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  // the chip is a NOUN (lane oat-chip-words, 2026-10-15); the sentence it carried leads the hover (K[5]; HELD = K[6])
  const K = ['Long-lived token', 'this Claude Code version is not cleared on this machine yet', 'the subscription type is missing — sign in once, or choose it', 'could not write it to the account folder', 'long-lived token ends in {left}',
    'Written to this account’s folder; CLI {cli} verified. No usable OAuth login here, so pooled sessions run on this long-lived token too (valid until {date}). It never refreshes; only the quota refresh (⟳) needs you to sign in.',
    'Written to this account’s folder, but Claude Code {cli} is not in this VibeSpace’s records yet: running sessions continue, no new ones are placed here. The long-lived token is valid until {date}; only the quota refresh (⟳) needs you to sign in.'];
  ok(zh[K[0]] === '长期 token' && ja[K[0]] === '長期トークン' && zh[K[1]] === zhSays('this Claude Code version is not cleared on this machine yet') && zh[K[2]] === '还差订阅类型：登录一次，或自己选' && gateOf(zh[K[5]].startsWith('已写入此账号目录；CLI {cli} 已验。')) && verdictOf(zh[K[6]].startsWith('已写入这个账号的文件夹，但 Claude Code {cli} 还不在这个 VibeSpace 的记录里')), 'zh says the brief\'s words: chip 长期 token (ja 長期トークン), hover 已写入此账号目录；CLI {cli} 已验 / 这个 Claude Code 版本还没有在本机确认通过 (lane cli-self-measure: never «未测量») / 重新铸造一次以记录订阅类型');
  ok(verdictOf(K.every((k) => zh[k] && ja[k] && zh[k].includes('{cli}') === k.includes('{cli}') && ja[k].includes('{left}') === k.includes('{left}'))), 'every new door word has zh + ja with its placeholders');
  // the chip itself, rendered by the real manage-agents module (esbuild, a fake DOM)
  let MA = null, why = null;
  try {
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const stub = { name: 'stub', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
    const out = await esbuild.build({ entryPoints: [path.join(REPO, 'src/lib/manage-agents.js')], bundle: true, write: false, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stub] });
    const vm = require('node:vm');
    const el = () => new Proxy(function () { }, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'style' || k === 'dataset' || k === 'classList' ? el() : el()), apply: () => el(), construct: () => el(), set: () => true });
    const g = { console, setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask, URL, URLSearchParams, TextEncoder, TextDecoder, Intl, Date, Math, JSON, Promise, Map, Set, WeakMap, WeakSet, Symbol, Proxy, Reflect, Error, TypeError, RangeError, Array, Object, String, Number, Boolean, RegExp, encodeURIComponent, decodeURIComponent, structuredClone, performance, fetch: async () => ({ ok: false, json: async () => ({}) }), localStorage: { getItem: () => null, setItem() { }, removeItem() { } }, sessionStorage: { getItem: () => null, setItem() { }, removeItem() { } }, navigator: { userAgent: 'node', language: 'en', platform: 'Linux', clipboard: {} }, location: { href: 'http://x/', origin: 'http://x', protocol: 'http:', host: 'x', search: '', hash: '', pathname: '/' }, matchMedia: () => ({ matches: false, addEventListener() { }, addListener() { } }), requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame: clearTimeout, getComputedStyle: () => el(), ResizeObserver: function () { return { observe() { }, disconnect() { } }; }, MutationObserver: function () { return { observe() { }, disconnect() { } }; }, IntersectionObserver: function () { return { observe() { }, disconnect() { } }; }, CustomEvent: function () { }, Event: function () { }, HTMLElement: function () { }, Element: function () { }, Node: function () { }, WebSocket: function () { return el(); } };
    g.document = el(); g.window = g; g.self = g; g.globalThis = g; g.addEventListener = () => { }; g.removeEventListener = () => { }; g.dispatchEvent = () => true;
    vm.createContext(g);
    vm.runInContext(out.outputFiles[0].text, g, { timeout: 5000 });
    MA = g.MA; MA5 = MA;
  } catch (e) { why = String(e && e.message || e).slice(0, 200); }
  if (!MA || typeof MA.loginExpiryChipHtml !== 'function') ok(false, 'the real manage-agents chip renders under a fake DOM', why);
  else {
    const ls = am.list().accounts.find((a) => a.id === wiped);
    const chip = MA.loginExpiryChipHtml(ls);
    // lane oat-chip-icon (2026-11-12): a QUIET token's chip is its clock alone — the noun is its screen-reader name
    ok(gateOf(/<\/svg><\/span>$/.test(chip)) && !/>Long-lived token</.test(chip) && gateOf(/aria-label="Long-lived token"/.test(chip)) && gateOf(/title="Written to this account’s folder; CLI 2\.1\.296 verified\. /.test(chip)) && !/written to this account’s folder \(CLI/.test(chip) && gateOf(/data-relogin="sub-/.test(chip)) && !chip.includes(OAT.slice(14, 30)), 'the member row\'s chip (quiet): the clock alone, the noun "Long-lived token" its screen-reader name; its hover leads "Written to this account’s folder; CLI 2.1.296 verified." (the re-login door kept for the quota ⟳)', chip.slice(0, 200));
    const heldChip = MA.loginExpiryChipHtml({ ...ls, oatFile: { state: 'held', reason: 'cli-unmeasured', cli: '2.1.999' } });
    ok(gateOf(/>Long-lived token<\/span>$/.test(heldChip)) && gateOf(/title="Written to this account’s folder, but Claude Code 2\.1\.999 is not in this VibeSpace’s records yet: running sessions continue/.test(heldChip)) && !/verified|not measured/.test(heldChip), 'a HELD file: the same noun "Long-lived token"; the hover names the hub\'s CLI as not in the records yet (lane cli-self-measure: never «not measured»), never "verified"', heldChip.slice(0, 300));
    const poolRow = amP.list().accounts.find((a) => a.id === P);
    ok(MA.loginExpiryChipHtml(poolRow) === '', 'the POOL row whose worst member is the token slot says nothing (the escape sentence is gone; a slot that serves is not a warning)', MA.loginExpiryChipHtml(poolRow));
    const nearPool = { ...poolRow, loginState: { ...poolRow.loginState, state: 'oat-only', oatFile: true, msLeft: 5 * H, worstId: O, worstName: 'Token O' } };
    ok(verdictOf(/Token O: long-lived token ends in/.test(MA.loginExpiryChipHtml(nearPool))), '…until the token\'s last day: "Token O: long-lived token ends in …"');
    const escRow = { id: 'pool-x', name: 'P', type: 'pooled', pooled: true, loginState: { state: 'expired', msLeft: -H, refreshExpiresAt: NOW - H, worstId: 'sub-1', worstName: 'Old', worstOatValidUntil: NOW + 99 * DAY, worstOatFileRefused: 'cli-unmeasured' } };
    ok(verdictOf(/the pool can’t use its long-lived token · this Claude Code version is not cleared on this machine yet/.test(MA.loginExpiryChipHtml(escRow))), 'gate shut: the pool row keeps 「池用不了它的长期 token」 and adds 「这个 Claude Code 版本还没有在本机确认通过」 (en words here)', MA.loginExpiryChipHtml(escRow).slice(0, 300));
    const noSc = { ...escRow, loginState: { ...escRow.loginState, worstOatFileRefused: 'no-scopes' } };
    ok(verdictOf(/the subscription type is missing — sign in once, or choose it/.test(MA.loginExpiryChipHtml(noSc))), '…no shape known: 「还差订阅类型：登录一次，或自己选」 names the two ways (lane oat-add-door: never «mint again» / «re-login» alone)');
  }
}

console.log('§6 oat-file-sync — the spawned claude\'s --version gates it');
{
  const S = require(path.join(REPO, 'src/server/oat-file-sync.js'));
  const amY = new AccountManager({ dataDir: path.join(tmp, 'data-sync') });
  const y = amY.createSubscription({ name: 'Sync' }).id;
  put(amY, y, login(NOW, { dead: true })); await so(amY, y, OAT);
  let ver = '2.1.296 (Claude Code)';
  const logs = [];
  const h = S.start({ accounts: amY, machineProbes: { cliVersion: async () => ver }, claudeCmd: '/nowhere/claude', log: (...a) => logs.push(a.join(' ')), bootDelayMs: 1e9, recheckMs: 1e9 });
  const c1 = await h.tick();
  ok(gateOf(c1.ok) && readJ(credsOf(amY, y))?.claudeAiOauth?.accessToken === OAT && verdictOf(logs.some((l) => /claude CLI 2\.1\.296 — measured/.test(l))), 'a tick learns 2.1.296 through machineProbes.cliVersion and the row materializes (said once in the log, never a token)', logs);
  // a login that dies AFTER the mint: the sweep materializes it
  const yl = amY.createSubscription({ name: 'Later' }).id;
  put(amY, yl, login(NOW)); await so(amY, yl, OAT2);
  ok(gateOf(fs.existsSync(credsOf(amY, yl))) && verdictOf(readJ(credsOf(amY, yl)).claudeAiOauth.refreshToken), '(a live login at mint time: kept)');
  put(amY, yl, login(NOW, { dead: true }));
  await h.tick();
  ok(readJ(credsOf(amY, yl))?.claudeAiOauth?.accessToken === OAT2 && archives(amY, yl).length === 1, 'its login dies later ⇒ the next sweep archives it and writes the token (nobody presses anything)');
  ver = null; // the probe times out on a loaded box
  const c0 = await h.tick();
  ok(gateOf(c0.ok) && amY.oatFileCaps().cli === '2.1.296' && gateOf(fs.existsSync(credsOf(amY, y))) && verdictOf(logs.some((l) => /gave no answer — keeping CLI 2\.1\.296/.test(l))), 'a probe that FAILS keeps the last known version — no file is taken back from running sessions on a hiccup', logs.slice(-1));
  const mutY = compileWith('src/server/oat-file-sync.js', "if (!v) { if (binFacts", "if (false) { if (binFacts"); // (lane cli-self-measure: the silent-version branch first notes the bytes — law B)
  if (mutY) {
    const amR = new AccountManager({ dataDir: path.join(tmp, 'data-sync-red') });
    const q = amR.createSubscription({ name: 'R' }).id;
    put(amR, q, login(NOW, { dead: true })); await so(amR, q, OAT);
    let vv = '2.1.296';
    const hr = mutY.start({ accounts: amR, machineProbes: { cliVersion: async () => vv }, claudeCmd: 'x', log: () => { }, bootDelayMs: 1e9, recheckMs: 1e9 });
    await hr.tick(); const had = fs.existsSync(credsOf(amR, q));
    vv = null; await hr.tick(); hr.stop();
    ok(gateOf(had) && amR.oatFileCaps().cli === null, 'RED control (layer 1): a sync that hands the failed probe on as the version LOSES the measured CLI (spawns fall back to env, the door goes quiet) — the leg above pins the real one');
    ok(verdictOf(fs.existsSync(credsOf(amR, q))), '…and even then nothing is taken back: the store never cleans up for an UNKNOWN version (layer 2, the verdict\'s known rule — its own RED in §1)');
  } else ok(false, 'RED control anchor present (oat-file-sync)');
  ver = '2.1.300';
  const c2 = await h.tick();
  ok(!c2.ok && gateOf(fs.existsSync(credsOf(amY, y))) && readJ(credsOf(amY, y))?.claudeAiOauth?.accessToken === OAT && verdictOf(logs.some((l) => /2\.1\.300 — held — no PASS on record/.test(l))), 'the CLI upgrades to an unmeasured version ⇒ the next tick KEEPS the files and says the version (R1 — 90c995a3 took them back in silence)', logs.slice(-1));
  h.stop();
  ok(!logs.join('\n').includes(OAT.slice(14, 40)), 'nothing it logged carries token bytes');
  const P2 = require(path.join(REPO, 'src/machine-probes.js'));
  ok(typeof P2.cliVersion === 'function' && (await P2.cliVersion(path.join(tmp, 'no-such-claude'))) === null, 'machine-probes.cliVersion: cliFacts\' own which + --version read; a missing binary is null (never a throw)');
}

console.log('§6b R1 (lane pool-silent-members, inc-mvsjhna7) — a CLI update never shrinks a pool in silence');
{
  // THE INCIDENT, replayed on the real sweep + the real For-you store: the hub's claude auto-updated to 2.1.312 while the
  // fixture named only 2.1.296–2.1.308. 90c995a3 took the member's token file back at the next sweep with no line said,
  // and the pool dropped it as «not logged in» (8 of 14 members silent for 17 h). Here: the fixture WITHOUT its 2.1.312
  // record (the base's), a fake 2.1.312 `--version`, one member living on our token file beside one live login.
  const S = require(path.join(REPO, 'src/server/oat-file-sync.js'));
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const APA = require(path.join(REPO, 'src/account-pool-auto.js'));
  const NOTICE = (() => { try { return require(path.join(REPO, 'src/server/cli-unmeasured-notice.js')); } catch { return null; } })(); // the pool engine creates it and ticks it every 60 s
  const FXC = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/oat-in-file.json'), 'utf8'));
  const upTo308 = versionsBefore(FXC.versions, '2.1.312'); // B-5e52: the fixture before 2.1.312 was measured
  const fxBase = path.join(tmp, 'fx-to-2.1.308.json'); fs.writeFileSync(fxBase, JSON.stringify({ versions: upTo308 }));
  const dI = path.join(tmp, 'data-r1-cli'); fs.mkdirSync(dI, { recursive: true });
  const amI = new AccountManager({ dataDir: dI, oatFixture: fxBase });
  const D1 = amI.createSubscription({ name: 'acct-1' }).id; put(amI, D1, login(NOW, { dead: true }));
  const L2 = amI.createSubscription({ name: 'acct-2' }).id; put(amI, L2, login(NOW));
  const PI = amI.createPool({ name: 'All' }).id;
  const todos = new UserTodoManager({ dataDir: dI, onChange: () => { } });
  const ITEMS = () => todos.openItems().filter((i) => i.sessionKey === 'pool:cli-unmeasured');
  const logs = []; let ver = '2.1.308';
  // one tick = the sweep's tick, then the notice's (the engine's 60 s tick); a restart = a fresh pair
  const mkSync = () => {
    const sy = S.start({ accounts: amI, machineProbes: { cliVersion: async () => ver }, claudeCmd: 'x', log: (l) => logs.push(String(l)), bootDelayMs: 1e9, recheckMs: 1e9 });
    const no = NOTICE ? NOTICE.create({ accounts: () => amI, todos: () => todos, log: (l) => logs.push(String(l)) }) : null;
    return { async tick() { await sy.tick(); if (no) no.tick(); }, stop() { sy.stop(); } };
  };
  const h = mkSync();
  amI.setOat(D1, OAT); await amI.oatFileSettled();
  await h.tick();
  ok(readJ(credsOf(amI, D1))?.claudeAiOauth?.accessToken === OAT && verdictOf(amI.poolMembers(PI).some((m) => m.id === D1)), '(2.1.308, measured: acct-1 lives on its token file and is a pool candidate)');
  const said0 = [];
  const log0 = console.log; console.log = (...a) => { said0.push(a.join(' ')); };
  ver = '2.1.312';
  try { await h.tick(); } finally { console.log = log0; }
  ok(readJ(credsOf(amI, D1))?.claudeAiOauth?.accessToken === OAT, 'R1: the hub auto-updates to 2.1.312 (a version the fixture never measured) ⇒ acct-1\'s token file STAYS in its folder (90c995a3: deleted at this sweep, no line said)', { exists: fs.existsSync(credsOf(amI, D1)) });
  const roster = typeof amI.poolRoster === 'function' ? amI.poolRoster(PI) : null;
  const rD = roster && roster.find((r) => r.id === D1);
  ok(!amI.poolMembers(PI).some((m) => m.id === D1) && !!rD && rD.placeable === false && gateOf(rD.why) && rD.why.code === 'cli-unmeasured' && rD.why.cli === '2.1.312' && rD.why.file === true,
    'R1: …the pool places nothing NEW on it, and its ROSTER still lists it — unplaceable WITH its reason (cli-unmeasured · CLI 2.1.312 · the file there)', roster);
  ok(!!rD && typeof APA.unplaceableText === 'function' && APA.unplaceableText(rD.why) === 'long-lived token only, and Claude Code 2.1.312 is not in this VibeSpace\'s records yet — re-login, or a VibeSpace update places it', 'R1: …in words (lane cli-self-measure: never «unmeasured», never «wait for the measurement»): «long-lived token only, and Claude Code 2.1.312 is not in this VibeSpace\'s records yet — re-login, or a VibeSpace update places it»', rD && typeof APA.unplaceableText === 'function' && APA.unplaceableText(rD.why));
  const rowI = amI.list().accounts.find((a) => a.id === D1);
  ok(gateOf(rowI.loginState) && rowI.loginState.state === 'oat-only' && gateOf(rowI.oatFile) && rowI.oatFile.state === 'held' && rowI.oatFile.cli === '2.1.312', 'R1: …the row reads «long-lived token only» (held · cli-unmeasured · CLI 2.1.312), never «not logged in»', { ls: rowI.loginState && rowI.loginState.state, door: rowI.oatFile });
  const it1 = ITEMS();
  ok(it1.length === 1 && it1[0].text === 'Claude Code updated to 2.1.312; 1 account cannot be placed by the pool yet — its login is kept' && gateOf(/Accounts: acct-1\./.test(it1[0].detail)) && it1[0].origin === 'pool' && gateOf(it1[0].i18n) && it1[0].i18n.text.params.v === '2.1.312',
    'R1: …ONE For-you item (no hub check here: no binary hash): «Claude Code updated to 2.1.312; 1 account cannot be placed by the pool yet — its login is kept», naming acct-1 (origin pool, zh/ja params)', it1.map((i) => ({ text: i.text, detail: i.detail, origin: i.origin })));
  ok(gateOf(logs.some((l) => /claude CLI 2\.1\.312 is not measured: 1 pool member\(s\) cannot be placed until it is \(their token files are kept\) — For-you item filed/.test(l))) && !logs.some((l) => l.includes('acct-1')), 'R1: …the journal says the version, the count and that the item was filed — never the item\'s words', logs.slice(-2));
  await h.tick();
  ok(ITEMS().length === 1, 'R1: …a second sweep files nothing more (one item per version)', ITEMS().length);
  const engSrc = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
  ok(verdictOf(/const cliUnmeasuredNotice = require\('\.\/cli-unmeasured-notice\.js'\)\.create\(\{ accounts: \(\) => accounts, todos: \(\) => getUserTodos\(\), file: path\.join\(rootDir, 'data', 'cli-unmeasured-notice\.json'\) \}\);[^\n]*[\s\S]{0,1200}?\nsetInterval\(\(\) => \{ try \{ sweepUsageAnchors\(\); \} catch \{\} try \{ cliUnmeasuredNotice\.tick\(\); \} catch \{\} try \{ cliSelfMeasure\.tick\(\)\.catch\(\(\) => \{\}\); \} catch \{\} \}, 60000\);/.test(engSrc)), 'R1 WIRING: the pool engine creates the notice with the store, the For-you store and its OWN memory file (data/cli-unmeasured-notice.json), and ticks it every 60 s (oat-file-sync itself still requires nothing)');
  ver = '2.1.308'; await h.tick();
  ok(ITEMS().length === 0 && verdictOf(amI.poolMembers(PI).some((m) => m.id === D1)), 'R1: the version is measured again ⇒ the item resolves itself and acct-1 is a candidate again (its file never left)', { open: ITEMS().length });
  const told = todos.idsWhere((i) => i.sessionKey === 'pool:cli-unmeasured');
  ver = '2.1.312'; const h2 = mkSync(); await h2.tick(); h2.stop();
  // (acceptance r2) the AGENT closed it (the CLI was on a measured version), the owner never did: acct-1 held out again
  // on 2.1.312 re-opens THAT item — never silence while a member is held out, never a second filing
  ok(ITEMS().length === 1 && ITEMS()[0].id === told[0] && todos.idsWhere((i) => i.sessionKey === 'pool:cli-unmeasured').length === 1, 'R1: …back on 2.1.312 after a restart, acct-1 held out again ⇒ the SAME item re-opens (the agent closed it, the owner never did) — one item, never a second filing', { open: ITEMS().map((i) => i.id), told });
  h.stop();
  // a take-back for ANOTHER reason (the owner removed the token) is journaled BY NAME
  ver = '2.1.308'; amI.noteCliVersion('2.1.308'); await amI.oatFileSettled();
  const said = []; const log1 = console.log; console.log = (...a) => { said.push(a.join(' ')); };
  try { amI.clearOat(D1); await amI.oatFileSettled(); } finally { console.log = log1; }
  ok(!fs.existsSync(credsOf(amI, D1)) && verdictOf(said.some((l) => new RegExp(`^\\[oat-file\\] took ${D1}'s long-lived-token file back out of its folder — none; the pool cannot place it`).test(l))), 'R1: a take-back for another reason (the token removed) is journaled BY NAME — never a quiet sweep', said);
  ok(!said0.some((l) => /took acct-1/.test(l)), '…and the CLI update itself took nothing back (no take-back line at the 2.1.312 sweep)', said0);
}

console.log('§6c R1 acceptance r2 — the item\'s lifecycle: an unreadable version is no verdict, the owner\'s dismissal is final, the open item is patched in place, the roster read throttled');
{
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const NOTICE = require(path.join(REPO, 'src/server/cli-unmeasured-notice.js'));
  const CC = require(path.join(REPO, 'src/cli-caps.js'));
  const S = require(path.join(REPO, 'src/server/oat-file-sync.js'));
  const KEY = NOTICE.ITEM_KEY;
  // (1) AN UNREADABLE VERSION IS NOT A VERDICT — the REAL store + the REAL sweep + the REAL For-you store: a restart whose
  // first `claude --version` gets no answer (a loaded boot, the binary mid-upgrade: machine-probes' 5 s timeout) leaves the
  // version unknown until the sweep's next 15-min recheck. 9d53db09's 60 s tick closed the item as «done» by the agent
  // and, once the version read again, never filed it again (the just-closed item sat in the snapshot's tail)
  {
    const FXC = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/oat-in-file.json'), 'utf8'));
    const upTo308 = versionsBefore(FXC.versions, '2.1.312'); // B-5e52: the fixture before 2.1.312 was measured
    const fx = path.join(tmp, 'fx-6c.json'); fs.writeFileSync(fx, JSON.stringify({ versions: upTo308 }));
    const dir = path.join(tmp, 'data-6c-unknown'); fs.mkdirSync(dir, { recursive: true });
    const memFile = path.join(dir, 'cli-unmeasured-notice.json');
    const run = async (M) => {
      fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      const am1 = new AccountManager({ dataDir: dir, oatFixture: fx });
      const D = am1.createSubscription({ name: 'acct-1' }).id; put(am1, D, login(NOW, { dead: true }));
      const L = am1.createSubscription({ name: 'acct-2' }).id; put(am1, L, login(NOW));
      am1.createPool({ name: 'All' });
      am1.setOat(D, OAT); await am1.oatFileSettled();
      const logs = [];
      const boot = (am, ver) => {
        const todos = new UserTodoManager({ dataDir: dir, onChange: () => { } });
        const sy = S.start({ accounts: am, machineProbes: { cliVersion: async () => ver() }, claudeCmd: 'x', log: (l) => logs.push(String(l)), bootDelayMs: 1e9, recheckMs: 1e9 });
        const no = M.create({ accounts: () => am, todos: () => todos, file: memFile, log: (l) => logs.push(String(l)) });
        return { todos, async tick() { await sy.tick(); no.tick(); }, stop() { sy.stop(); todos.flush(); } };
      };
      let v1 = '2.1.308'; const b1 = boot(am1, () => v1); await b1.tick(); // measured: acct-1's token file is written
      v1 = '2.1.312'; await b1.tick();                                       // the auto-update: acct-1 held out, the item filed
      const id = (b1.todos.openItems().find((i) => i.sessionKey === KEY) || {}).id || null; b1.stop();
      // the restart: a fresh store (its CLI version unknown until the probe answers) and a probe that does not answer
      const am2 = new AccountManager({ dataDir: dir, oatFixture: fx });
      let v2 = null; const b2 = boot(am2, () => v2);
      await b2.tick(); await b2.tick(); // two 60 s ticks inside the unknown spell
      const snap = (x) => (x ? { status: x.status, by: x.resolvedBy } : null); // the store hands its live record: copied now
      const during = snap(b2.todos.get(id));
      v2 = '2.1.312'; await b2.tick(); // the version reads again: still unmeasured, acct-1 still held out
      const after = snap(b2.todos.get(id)); const open = b2.todos.openItems().filter((i) => i.sessionKey === KEY); b2.stop();
      return { id, during, after, open: open.map((i) => i.id), unreadable: logs.filter((l) => /version unreadable/.test(l)).length };
    };
    const r = await run(NOTICE);
    ok(!!r.id && gateOf(r.during) && r.during.status === 'open' && r.unreadable === 1, 'r2 (1): a restart whose `claude --version` gets no answer (the CLI unknown) leaves the open item EXACTLY as it is — two ticks in the unknown spell, the item still open, and the journal says «version unreadable» ONCE (9d53db09: «done» by the agent at the first tick)', r);
    ok(gateOf(r.after) && r.after.status === 'open' && r.open.length === 1 && r.open[0] === r.id, 'r2 (1): …the version reads again (2.1.312, still unmeasured, acct-1 held out): the SAME item is open — never closed, never a second filing (9d53db09: closed and never re-filed)', r);
    const M0 = compileWith('src/server/cli-unmeasured-notice.js', "const unreadable = !caps.ok && (!caps.known || !caps.cli || caps.cli === 'unparsed');", 'const unreadable = false;');
    const rc = M0 ? await run(M0) : null;
    ok(!!rc && gateOf(rc.during) && rc.during.status === 'done' && rc.during.by === 'agent', 'RED CONTROL (1): the same restart with the unknown-version guard taken out closes the item «done» by the agent — 9d53db09\'s defect, so the guard is what keeps it', rc);
  }
  // (2) THE OWNER'S DISMISSAL IS FINAL; THE OPEN ITEM IS PATCHED; THE ROSTER READ IS THROTTLED — the REAL For-you store on an
  // injected clock and the module's OWN memory file (data/cli-unmeasured-notice.json); the store is a stand-in that counts
  // its roster reads (accounts.cliUnmeasuredNotice reads every pool's members' credential files)
  const w0FactOf = (M) => { const w = world(M); const id = w.mk(M).tick(); return !!id && w.todos.get(id)[M.FACT || 'cliUnmeasured'] === '2.1.312'; };
  const world = (M = NOTICE, { file = true } = {}) => {
    let clock = Date.parse('2026-10-28T12:00:00Z');
    const dir = fs.mkdtempSync(path.join(tmp, 'data-6c-'));
    const memFile = path.join(dir, 'cli-unmeasured-notice.json');
    const todos = new UserTodoManager({ dataDir: dir, onChange: () => { }, now: () => clock, expirySweepMs: 0 });
    const w = { todos, reads: 0, cli: '2.1.312', ok: false, names: ['acct-7', 'acct-8', 'acct-9', 'acct-10', 'acct-11', 'acct-12'], logs: [], memFile };
    const acc = {
      oatFileCaps: () => ({ known: true, ok: w.ok, cli: w.cli }),
      cliUnmeasuredNotice: () => { w.reads++; if (!w.ok && !w.names.length && w.unread) return { cli: w.cli, members: [], unread: w.unread }; return !w.ok && w.names.length ? { cli: w.cli, unread: w.unread || 0, members: w.names.map((n, i) => ({ id: 'm' + i, name: n })), prefix: CC.cliUnmeasuredPrefix(w.cli), item: CC.cliUnmeasuredItem({ cli: w.cli, names: w.names }) } : null; },
    };
    w.mk = (Mod = M, f = file ? memFile : null) => Mod.create({ accounts: () => acc, todos: () => todos, file: f, log: (l) => w.logs.push(String(l)), now: () => clock });
    w.wait = (ms) => { clock += ms; };
    w.othersResolved = (n) => { for (let i = 0; i < n; i++) { clock += 5 * 60e3; const r = todos.add('sess-other-' + i + '-' + clock, { text: 'other item ' + i + ' ' + clock, origin: 'agent', by: 'agent' }); todos.setStatus(r.id, 'done', 'user'); } };
    w.mine = () => todos.idsWhere((i) => i.sessionKey === KEY).map((id) => todos.get(id));
    return w;
  };
  {
    const w = world(); const n1 = w.mk();
    const id = n1.tick();
    ok(!!id && gateOf(w.todos.get(id).text.startsWith('Claude Code updated to 2.1.312; 6 accounts')) && w.reads === 1, 'r2 (2): filed once for 2.1.312 — «6 accounts cannot be placed …»', w.mine().map((i) => i.text));
    const r0 = w.reads; w.wait(60e3); n1.tick(); w.wait(60e3); n1.tick();
    ok(w.reads === r0, 'r2 (2) THROTTLE: inside the 15-min recheck the roster is NOT read again (every pool member\'s credential files, on the main thread)', { reads: w.reads });
    w.names = w.names.slice(0, 4); w.wait(16 * 60e3); n1.tick(); // two members re-logged
    const p = w.todos.get(id);
    ok(p.id === id && p.status === 'open' && p.text === 'Claude Code updated to 2.1.312; 4 accounts cannot be placed by the pool yet — their logins are kept' && p.detail.split('\n')[0] === 'Accounts: acct-7, acct-8, acct-9, acct-10.' && p.i18n.text.params.n === 4 && w.mine().length === 1,
      'r2 (2) PATCH: two members re-logged ⇒ the OPEN item is patched IN PLACE — the same id, «4 accounts», the four names, the zh/ja params — never a second filing (9d53db09: «6 accounts … acct-7 … acct-12» for as long as it stayed open)', { text: p.text, detail: p.detail.split('\n')[0], items: w.mine().length });
    ok(gateOf(w.logs.some((l) => /claude CLI 2\.1\.312 is not measured: the For-you item now counts 4 pool member\(s\) \(was 6\)/.test(l))) && !w.logs.some((l) => /acct-/.test(l)), 'r2 (2) PATCH: …the journal says the new count — never the item\'s words', w.logs);
    w.todos.setStatus(id, 'dismissed', 'user'); // THE OWNER dismisses it
    w.othersResolved(16); w.wait(61 * 60e3); // a busy For-you: 16 other items resolved over 80 min, then an hour more
    const inTail = (w.todos.snapshot().resolved || []).some((x) => x.id === id);
    n1.tick();
    ok(!inTail && w.todos.get(id).status === 'dismissed', 'r2 (2) FINAL: dismissed by the owner, out of the For-you snapshot\'s resolved tail (16 others resolved, > 1 h) — the 15-min recheck leaves it DISMISSED (9d53db09: `add` re-opened it)', { inTail, status: w.todos.get(id).status });
    w.wait(16 * 60e3); w.mk().tick();
    ok(w.todos.get(id).status === 'dismissed', 'r2 (2) FINAL: …after a restart (the memory file): still dismissed', w.todos.get(id).status);
    w.wait(16 * 60e3); w.mk(NOTICE, null).tick();
    ok(w.todos.get(id).status === 'dismissed', 'r2 (2) FINAL: …after a restart with NO memory file (the store\'s FULL ledger is the belt — never its display tail): still dismissed', w.todos.get(id).status);
    const mem = JSON.parse(fs.readFileSync(w.memFile, 'utf8'));
    ok(gateOf(mem.versions) && gateOf(mem.versions['2.1.312']) && mem.versions['2.1.312'].itemId === id && mem.versions['2.1.312'].resolvedBy === 'user' && mem.versions['2.1.312'].count === 4 && mem.versions['2.1.312'].filedAt > 0, 'r2 (2) the module\'s OWN memory: {versions: {"2.1.312": {filedAt, itemId, count: 4, resolvedBy: "user", resolvedAt}}} — written atomically, read at the next boot', mem);
    w.todos._state.items = w.todos._state.items.filter((i) => i.id !== id); // the store's 1000-item ledger pruned it
    w.wait(16 * 60e3); w.mk().tick();
    ok(w.mine().length === 0, 'r2 (2) FINAL: …and once the store\'s ledger has PRUNED the item, its memory alone keeps the owner\'s word — nothing filed again for 2.1.312', w.mine().map((i) => i.status));
    w.cli = '2.1.313'; w.wait(16 * 60e3); const id13 = w.mk().tick();
    ok(!!id13 && verdictOf(w.todos.get(id13).text.startsWith('Claude Code updated to 2.1.313; 4 accounts')), 'r2 (2): …a NEW version is a new key — 2.1.313 files its own item', w.mine().map((i) => i.text));
  }
  {
    // RED CONTROL (2): the same owner's dismissal with the module's memory taken out (the rec never read) — `add` re-opens it
    const Mx = compileWith('src/server/cli-unmeasured-notice.js', 'if (rec && ownerWord(rec.resolvedBy)) return null;', 'if (false) return null;'); // (r3: the owner's word, learned this tick)
    const w = world(Mx || NOTICE); const n1 = w.mk();
    const id = n1.tick(); w.todos.setStatus(id, 'dismissed', 'user'); w.othersResolved(16); w.wait(61 * 60e3); n1.tick();
    ok(!!Mx && w.todos.get(id).status === 'open', 'RED CONTROL (2): with its memory taken out, the dismissed item is RE-OPENED at the recheck — 9d53db09\'s defect, so the memory is what keeps the owner\'s word', Mx && w.todos.get(id).status);
  }
  {
    // (3) nobody left out ⇒ the AGENT resolves it; held out again on the same version ⇒ the SAME item re-opens; measured ⇒ resolved, no roster read
    const w = world(); const n1 = w.mk(); const id = n1.tick();
    const names = w.names; w.names = []; w.wait(16 * 60e3); n1.tick();
    const closed = { ...w.todos.get(id) }; // the store hands its live record: copied now
    w.names = names.slice(0, 2); w.wait(16 * 60e3); n1.tick();
    const back = { ...w.todos.get(id) };
    ok(closed.status === 'done' && closed.resolvedBy === 'agent' && back.status === 'open' && gateOf(back.text.startsWith('Claude Code updated to 2.1.312; 2 accounts')) && w.mine().length === 1, 'r2 (3): nobody left out ⇒ resolved by the agent; two held out again on 2.1.312 ⇒ the SAME item re-opens, patched to «2 accounts» (the agent closed it, the owner never did)', { closed: closed.status + '/' + closed.resolvedBy, back: back.status, text: back.text });
    const r0 = w.reads; w.ok = true; w.wait(60e3); n1.tick(); w.wait(16 * 60e3); n1.tick();
    ok(w.todos.get(id).status === 'done' && w.todos.get(id).resolvedBy === 'agent' && w.reads === r0, 'r2 (3): the version MEASURED ⇒ the item resolves itself, and a measured CLI reads no roster at all', { status: w.todos.get(id).status, reads: w.reads - r0 });
  }
  { // (3b) row B-e5ba: A MEMBER THAT IS NOT KNOWN (its sign-in folder does not answer, or was not read yet since a start) is not one that is no longer left out
    const leg = (M) => {
      const w = world(M), n = w.mk(M), id = n.tick(), names = w.names, said = () => { const x = w.todos.get(id); return `${x.status} ${(/; (\d+) account/.exec(x.text) || [])[1]}`; }, out = [], go = (known, unread, ms) => { w.names = names.slice(0, known); w.unread = unread; w.wait(ms); n.tick(); out.push(said()); };
      go(0, 6, 16 * 60e3); go(2, 4, 60e3); go(3, 0, 60e3); go(0, 0, 16 * 60e3);
      const f = world(M); f.names = names.slice(0, 1); f.unread = 5; const first = f.mk(M).tick(); return { out, first: !!first && f.todos.get(first).text.includes('1 account') };
    };
    const r = leg(NOTICE), M = compileWith('src/server/cli-unmeasured-notice.js', 'if (n && n.unread) {', 'if (false) {'), x = M ? leg(M) : null;
    ok(r.out.join(' · ') === 'open 6 · open 6 · open 3 · done 3' && r.first, '(3b) while one of them is not known the item is neither closed nor made smaller, and the next tick asks again; what is known then is what it says; the known ones file it as ever', r);
    ok(!!x && x.out[0] === 'done 6', 'RED CONTROL (3b): a copy that takes «not known» for «nobody» closes it', x);
  }
  // ── acceptance r3: the owner's word is never lost (r2i12/attack.cjs legs U4 / a / d / e / c + skeptic-notice-reopen.cjs A / B)
  const NF = NOTICE.FACT;
  const prune = (w, id) => { w.todos._state.items = w.todos._state.items.filter((i) => i.id !== id); }; // the store's 1000-item ledger pruned it
  const red = (label, from, to) => { const M = compileWith('src/server/cli-unmeasured-notice.js', from, to); ok(!!M, `RED CONTROL ${label}: the patch hits`); return M; };
  { // (4) U4 — dismissed DURING an unreadable spell, pruned before the version reads again
    const leg = (M) => { const w = world(M); const n = w.mk(M); const id = n.tick(); w.cli = null; w.wait(60e3); n.tick(); w.todos.setStatus(id, 'dismissed', 'user'); w.wait(60e3); n.tick(); prune(w, id); w.cli = '2.1.312'; w.wait(16 * 60e3); n.tick(); return { open: w.mine().filter((i) => i.status === 'open').length, mem: JSON.parse(fs.readFileSync(w.memFile, 'utf8')).versions['2.1.312'].resolvedBy }; };
    const r = leg(NOTICE);
    ok(r.open === 0 && r.mem === 'user', 'r3 (4) U4: the owner dismisses DURING an unreadable spell and the store prunes the item before the version reads again ⇒ nothing is filed again (the word was learned in the spell — learning is free, only the filing waits)', r);
    const M = red('(4)', 'learn(todos, ledger, v); // whatever the version read', 'if (!unreadable) learn(todos, ledger, v); // whatever the version read');
    if (M) { const rr = leg(M); ok(rr.open === 1, 'RED CONTROL (4): with learning skipped in the spell (b552c972) a NEW item is filed for the version the owner dismissed', rr); }
  }
  { // (5) (a) a DAMAGED memory: said once, rebuilt from the ledger (by the item's FACT) before anything is filed
    // r3333 unit 3: torn bytes are HELD while their copy is made (the family's helper), then the damaged road as before — the restart
    // ticks once, waits for that lift (the helper's own list), ticks again
    const SRH5 = require(path.join(REPO, 'src/store-read-hold.js'));
    const lifted5 = async () => { for (let i = 0; i < 150 && SRH5.holds().some((h) => h.file === 'cli-unmeasured-notice.json' && h.held); i++) await new Promise((r) => setTimeout(r, 20)); };
    const leg = async (M, body) => { const w = world(M); const n = w.mk(M); const id = n.tick(); w.todos.setStatus(id, 'dismissed', 'user'); w.wait(60e3); n.tick(); fs.writeFileSync(w.memFile, body(w, id)); w.names = w.names.slice(0, 4); w.wait(16 * 60e3); const l0 = w.logs.length; const n1 = w.mk(M); n1.tick(); await lifted5(); n1.tick(); w.wait(16 * 60e3); w.mk(M).tick(); return { id, st: w.todos.get(id).status, items: w.mine().length, said: w.logs.slice(l0).filter((l) => /memory \S*cli-unmeasured-notice\.json is damaged/.test(l)).length }; };
    const garbage = () => 'garbage {{{ not json';
    const neverHad = (w) => JSON.stringify({ versions: { '2.1.312': { filedAt: 1, itemId: 'ut-neverhad00', count: 6, resolvedBy: null, resolvedAt: null } } });
    const g = await leg(NOTICE, garbage), nh = await leg(NOTICE, neverHad);
    ok(g.st === 'dismissed' && g.items === 1 && g.said === 1, 'r3 (5) a GARBAGE memory file (then two members re-logged): said ONCE in the journal over two restarts, rebuilt from the ledger — the dismissal holds, no second item', g);
    ok(nh.st === 'dismissed' && nh.items === 1, 'r3 (5) a memory naming an item the store never had (resolvedBy null) while the dismissed item is in the ledger, the count 6→4 ⇒ still dismissed, no second item (b552c972: a SECOND item filed beside it)', nh);
    ok(verdictOf(w0FactOf(NOTICE)), 'r3 (5) …the item carries its FACT (`' + NF + '`: the version) — the ledger belt keys on it, never on the words');
    const M = red('(5)', 'const byFact = (todos) => {', 'const byFact = (todos) => new Map(); const byFact0 = (todos) => {');
    if (M) { const rr = await leg(M, neverHad); ok(rr.items === 2, 'RED CONTROL (5): with the ledger belt not keyed on the fact, the never-had memory files a SECOND item for the dismissed version', rr); }
  }
  { // (6) (d) the bound: 21 versions, the first one dismissed, the ledger pruned — the owner's word outlives the agent's
    const leg = (M) => { const w = world(M); const n = w.mk(M); const ids = []; for (let k = 0; k < 21; k++) { w.cli = '2.1.' + (400 + k); w.wait(16 * 60e3); ids.push(n.tick()); if (k === 0) { w.todos.setStatus(ids[0], 'dismissed', 'user'); w.wait(60e3); n.tick(); } } for (const id of ids) if (id && w.todos.get(id) && w.todos.get(id).status !== 'open') prune(w, id); const keys = Object.keys(JSON.parse(fs.readFileSync(w.memFile, 'utf8')).versions); w.cli = '2.1.400'; w.wait(16 * 60e3); const back = n.tick(); return { kept: keys.length, has400: keys.includes('2.1.400'), refiled: back }; };
    const r = leg(NOTICE);
    ok(r.kept === 20 && gateOf(r.has400) && !r.refiled, 'r3 (6) 21 versions (the first dismissed by the owner), the ledger pruned: the memory keeps 20 and the owner\'s word is never the one evicted — back on 2.1.400, nothing filed (b552c972: its own save evicted the record it had just written)', r);
    const M = red('(6)', '(ownerWord(memory.versions[b].resolvedBy) - ownerWord(memory.versions[a].resolvedBy)) || ', '');
    if (M) { const rr = leg(M); ok(!!rr.refiled, 'RED CONTROL (6): evicting by last use alone drops the dismissed version, and back on it a new item is filed', rr); }
  }
  { // (7) (e) the owner CLEARED the item (Clear content…), the memory deleted, a restart — the cleared item keeps its fact
    const leg = (M) => { const w = world(M); const n = w.mk(M); const id = n.tick(); w.todos.clearItems([id], { by: 'owner' }); w.wait(60e3); n.tick(); fs.rmSync(w.memFile, { force: true }); w.wait(16 * 60e3); const r = w.mk(M).tick(); return { refiled: r, items: w.mine().length, fact: w.todos.get(id)[NF] || null, open: w.todos.get(id).status }; };
    const r = leg(NOTICE);
    ok(!r.refiled && r.items === 1 && r.fact === '2.1.312', 'r3 (7) cleared by the owner, the memory deleted, a restart ⇒ nothing filed again: the cleared item keeps its fact (Clear content… drops words, never facts)', r);
    const M = red('(7)', 'if (id) { patch(todos, id, v, null); setRec(', 'if (id) { setRec(');
    if (M) { const rr = leg(M); ok(!!rr.refiled, 'RED CONTROL (7): an item filed without its fact is lost to the belt once cleared (its words are gone) — re-filed', rr); }
  }
  { // (8) the owner's LATER word: a hand reopen / the Mark-all-read Undo — learned, and the open item patched again
    const leg = (M, undo) => { if (typeof undo !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof undo}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); const w = world(M); const n = w.mk(M); const id = n.tick(); w.wait(60e3); if (undo) w.todos.readNotices([id], true, 'user'); else w.todos.setStatus(id, 'dismissed', 'user'); w.wait(30e3); n.tick(); w.wait(5e3); if (undo) w.todos.readNotices([id], false, 'user'); else w.todos.setStatus(id, 'open', 'user'); w.names = w.names.slice(0, 1); w.wait(16 * 60e3); n.tick(); const it = w.todos.get(id); return { st: it.status, text: it.text.replace(/^Claude Code updated to 2\.1\.312; /, '').replace(/ cannot be placed.*$/, '') }; };
    const a = leg(NOTICE, false), b = leg(NOTICE, true);
    ok(a.st === 'open' && a.text === '1 account' && b.st === 'open' && b.text === '1 account', 'r3 (8) the owner REOPENS the dismissed item by hand / presses Mark-all-read\'s Undo, five members re-log ⇒ the open item reads «1 account» (the last transition is learned in both directions — b552c972: frozen at «6 accounts»)', { a, b });
    const M = red('(8)', '      const by = lastWord(it);\n', '      const by = r && ownerWord(r.resolvedBy) ? r.resolvedBy : lastWord(it);\n');
    if (M) { const rr = leg(M, false); ok(rr.text === '6 accounts', 'RED CONTROL (8): an owner\'s word learned ONE way (b552c972) freezes the reopened item at «6 accounts»', rr); }
  }
}

console.log('§7 VERIFY R1 — each finding of pool-oat-verify (4c1be7e0e REFUTED) as a store leg, with its RED control');
{
  const fsp = fs.promises;
  let k7 = 0;
  const mk = (M = { AccountManager }) => new M.AccountManager({ dataDir: path.join(tmp, 'r1-' + (++k7), 'data') });
  const mcpOf = () => ({ 'srv|abc123': { serverName: 'srv', accessToken: 'mcp-acc-' + crypto.randomBytes(3).toString('hex'), refreshToken: 'mcp-ref-' + crypto.randomBytes(3).toString('hex'), expiresAt: NOW + DAY } });
  const cliWrite = (file, obj) => { const t = file + '.cli-' + crypto.randomBytes(3).toString('hex'); fs.writeFileSync(t, JSON.stringify(obj), { mode: 0o600 }); fs.renameSync(t, file); };
  const hook = (obj, k, fn) => { const k0 = obj[k]; obj[k] = function (...a) { return fn.call(this, k0, ...a); }; return () => { obj[k] = k0; }; };
  const allBytes = (root, needle) => { const out = []; (function scan(d) { let n = []; try { n = fs.readdirSync(d); } catch { } for (const f of n) { const p = path.join(d, f); let st; try { st = fs.lstatSync(p); } catch { continue; } if (st.isDirectory()) scan(p); else if (st.isFile()) { try { if (fs.readFileSync(p, 'latin1').includes(needle)) out.push(path.relative(root, p)); } catch { } } } })(root); return out; };

  // ── F1 (BLOCKER): the file is the CLI's bag of top-level keys — ours replaces claudeAiOauth + the mark only ──
  const f1 = async (M) => {
    const am1 = mk(M);
    await nv(am1, '2.1.296');
    const m = am1.createSubscription({ name: 'MCP' }).id;
    put(am1, m, login(NOW, { dead: true }));
    await so(am1, m, OAT);
    const mcp = mcpOf();
    cliWrite(credsOf(am1, m), { ...readJ(credsOf(am1, m)), mcpOAuth: mcp });
    const m0 = fs.statSync(credsOf(am1, m)).mtimeMs;
    const s = await am1.syncOatFiles();
    const after = readJ(credsOf(am1, m));
    const rewritten = (() => { try { return fs.statSync(credsOf(am1, m)).mtimeMs !== m0; } catch { return true; } })();
    // a DEAD login that also holds the CLI's mcpOAuth: archive-then-write keeps the MCP credentials in service
    const d = am1.createSubscription({ name: 'MCP dead' }).id;
    const mcp2 = mcpOf();
    put(am1, d, { ...login(NOW, { dead: true }), mcpOAuth: mcp2 });
    await so(am1, d, OAT2);
    const afterD = readJ(credsOf(am1, d)), archD = archives(am1, d);
    // our token goes (clearOat) — the CLI's key stays in the file
    await co(am1, m);
    return { s, after, mcp, rewritten, afterD, mcp2, archD: archD.map((f) => readJ(path.join(am1.subDir(d), f))), cleared: readJ(credsOf(am1, m)) };
  };
  const r1 = await f1();
  ok(JSON.stringify(r1.after?.mcpOAuth) === JSON.stringify(r1.mcp) && r1.after?.claudeAiOauth?.accessToken === OAT && !r1.rewritten && Object.values(r1.s)[0] === 'written', 'F1 cliKey: an mcpOAuth the CLI wrote into our file survives the sweep — `current` is judged on claudeAiOauth + the mark, the file is not rewritten', { keys: r1.after && Object.keys(r1.after), verdict: r1.s });
  ok(JSON.stringify(r1.afterD?.mcpOAuth) === JSON.stringify(r1.mcp2) && r1.afterD?.claudeAiOauth?.accessToken === OAT2 && r1.archD.length === 1 && !!r1.archD[0]?.claudeAiOauth?.refreshToken, 'F1 cliKeyArchive: over a DEAD login the archive keeps the whole old file and the NEW file keeps its mcpOAuth (in service, not only in the archive)', { keys: r1.afterD && Object.keys(r1.afterD) });
  ok(!!r1.cleared && JSON.stringify(Object.keys(r1.cleared)) === JSON.stringify(['mcpOAuth']), 'F1: clearOat takes back ONLY our two keys — the CLI\'s mcpOAuth stays in the file', r1.cleared && Object.keys(r1.cleared));
  const mF1 = mutantStore({ acc: [['oatFileMerge(seen.fileState === \'present\' ? seen.file : null, body)', 'body'], ['ours && !!body && oatFileCurrent(seen.file, body)', 'ours && !!body && JSON.stringify(seen.file) === JSON.stringify(body)']] });
  const r1m = mF1 ? await f1(mF1) : null;
  ok(!!r1m && !r1m.after?.mcpOAuth && !r1m.afterD?.mcpOAuth, 'RED control (F1): the r1 store (writes the body WHOLE, judges `current` on the whole file) drops mcpOAuth on the next sweep and leaves it only in the archive — both legs above catch it', r1m && { keys: r1m.after && Object.keys(r1m.after) });

  // ── F2: only read-but-unparseable is 'unreadable'; any read errno ⇒ a named refusal, nothing archived or written ──
  const f2 = async (M, { failWrite = false } = {}) => {
    const am2 = mk(M);
    await nv(am2, '2.1.296');
    const m = am2.createSubscription({ name: 'Live' }).id;
    const live = login(NOW); put(am2, m, live);
    await so(am2, m, OAT);
    let hits = 0;
    const un = hook(fsp, 'open', function (o0, p, flags, ...r) {
      if (String(p) === credsOf(am2, m) && (flags || 'r') === 'r' && hits++ === 0) return Promise.reject(Object.assign(new Error('EMFILE: too many open files'), { code: 'EMFILE' }));
      if (failWrite && flags === 'wx' && String(p).startsWith(am2.subDir(m) + path.sep)) return Promise.reject(Object.assign(new Error('EMFILE'), { code: 'EMFILE' }));
      return o0.call(this, p, flags, ...r);
    });
    let s; try { s = await am2.syncOatFile(m); } finally { un(); }
    return { s, live, file: readJ(credsOf(am2, m)), arch: archives(am2, m), row: am2.list().accounts.find((a) => a.id === m) };
  };
  const r2 = await f2(), r2b = await f2(undefined, { failWrite: true });
  ok(r2.s.verdict === 'read-failed' && r2.s.code === 'EMFILE' && r2.file?.claudeAiOauth?.refreshToken === r2.live.claudeAiOauth.refreshToken && !r2.arch.length, 'F2 emfile: one EMFILE reading a LIVE login ⇒ read-failed:EMFILE — the login untouched, nothing archived, nothing written', r2.s);
  ok(gateOf(r2.row.oatFile) && r2.row.oatFile.state === 'refused' && r2.row.oatFile.reason === 'read-failed' && r2.row.oatFile.code === 'EMFILE', 'F2: the row says it (refused · read-failed · EMFILE)', r2.row.oatFile);
  ok(r2b.s.verdict === 'read-failed' && !!r2b.file && !r2b.arch.length, 'F2 emfile2: the read AND the write fail ⇒ the member still has its credential file (no archive ran, so no write could leave it bare)', { s: r2b.s, present: !!r2b.file });
  const mF2 = mutantStore({ mat: [["return e.code === 'ENOENT' ? out('dir', 'absent') : out('dir', 'read-failed', { code: String(e.code || 'error') });", "return e.code === 'ENOENT' ? out('dir', 'absent') : out('dir', 'unreadable');"], ['  if (expect !== undefined) await stillSame(src, expect);\n', '']] });
  const r2m = mF2 ? await f2(mF2, { failWrite: true }) : null;
  ok(!!r2m && !r2m.file && r2m.arch.length === 1, 'RED control (F2): the r1 reader (errno ⇒ unreadable) without the stat guard archives the LIVE login and, the write failing, leaves the member with NO credential file — the legs above catch it', r2m && { s: r2m.s, arch: r2m.arch.length });

  // ── F3: ours is the MARK's (+ this row); a re-mint swaps our token in place, whatever the window ──
  const f3 = async (M) => {
    const dataDir = path.join(tmp, 'r1-' + (++k7), 'data');
    const amA = new (M || { AccountManager }).AccountManager({ dataDir });
    await nv(amA, '2.1.296');
    const m = amA.createSubscription({ name: 'Remint' }).id;
    put(amA, m, login(NOW, { dead: true }));
    await so(amA, m, OAT);
    const amB = new (M || { AccountManager }).AccountManager({ dataDir }); // the hub restarted: the CLI version is UNKNOWN for its first 20 s
    const r = await so(amB, m, OAT2);
    const during = readJ(credsOf(amB, m))?.claudeAiOauth?.accessToken;
    await nv(amB, '2.1.296 (Claude Code)'); // the first good probe
    const oldOnDisk = allBytes(path.dirname(dataDir), OAT);
    // a re-mint whose write fails once (ENOSPC) on a measured CLI: the row says write-failed until the next sweep swaps it
    const amC = mk(M); await nv(amC, '2.1.296');
    const c = amC.createSubscription({ name: 'RemintWF' }).id;
    put(amC, c, login(NOW, { dead: true })); await so(amC, c, OAT);
    const un = hook(fsp, 'open', function (o0, p, flags, ...rr) { if (flags === 'wx' && String(p).startsWith(amC.subDir(c) + path.sep)) return Promise.reject(Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' })); return o0.call(this, p, flags, ...rr); });
    let wf; try { wf = await so(amC, c, OAT2); } finally { un(); }
    const doorWF = amC.list().accounts.find((a) => a.id === c).oatFile;
    await amC.syncOatFiles();
    return { r, during, oldOnDisk, wf, doorWF, oldAfterWF: allBytes(path.dirname(amC.dataDir), OAT), fileWF: readJ(credsOf(amC, c))?.claudeAiOauth?.accessToken };
  };
  const r3 = await f3();
  ok(r3.r.oatFile === 'materialize' && r3.during === OAT2 && r3.oldOnDisk.length === 0, 'F3 remintUnknown: a re-mint in the unknown-CLI window swaps OUR file\'s token in place — the old year-long token is on no disk file (no archive of it, ever)', { verdict: r3.r.oatFile, during: r3.during === OAT2 ? 'new' : r3.during, old: r3.oldOnDisk });
  ok(r3.wf.oatFile === 'write-failed' && r3.doorWF?.state === 'written' && r3.fileWF === OAT2 && r3.oldAfterWF.length === 0, 'F3 remintWriteFail: a re-mint whose write failed is retried by the next sweep (swapped in place, no archive) — the old token on no disk file', { wf: r3.wf.oatFile, door: r3.doorWF, old: r3.oldAfterWF });
  const mF3 = mutantStore({ acc: [['const ours = oatFileOurs(seen.file, id);', 'const ours = oatFileOurs(seen.file, id) && seen.file.claudeAiOauth.accessToken === this.getOat(id);']] });
  const r3m = mF3 ? await f3(mF3) : null;
  ok(!!r3m && r3m.oldOnDisk.length > 0, 'RED control (F3): ours judged by the TOKEN value (r1) leaves the old token on disk (archived as "foreign") — the leg above catches it', r3m && r3m.oldOnDisk);
  {
    // the merge copies no materialized file: ours is re-derived on the survivor (its mark names the survivor)
    const amM = mk(); await nv(amM, '2.1.296');
    const into = amM.createSubscription({ name: 'Into' }).id; put(amM, into, login(NOW, { dead: true }));
    const from = amM.createSubscription({ name: 'From' }).id; put(amM, from, login(NOW, { dead: true }));
    await so(amM, from, OAT);
    amM.mergeSubscription(from, into, { liveAccountIds: new Set() }); await amM.oatFileSettled();
    const f = readJ(credsOf(amM, into));
    ok(f?.claudeAiOauth?.accessToken === OAT && f?.vibespaceOat?.account === into && verdictOf(LE.oatFileOurs(f, into)), 'F3: a merge never copies our file — the survivor\'s is re-derived from the moved token, its mark naming the survivor', f && f.vibespaceOat);
  }

  // ── F4: a token that does not decrypt is oat-unreadable — nothing archived, written or removed; the writer refuses a non-object ──
  const f4 = async (M) => {
    const dataDir = path.join(tmp, 'r1-' + (++k7), 'data');
    const amA = new (M || { AccountManager }).AccountManager({ dataDir });
    await nv(amA, '2.1.296');
    const m = amA.createSubscription({ name: 'Key lost' }).id;
    put(amA, m, login(NOW, { dead: true })); await so(amA, m, OAT);
    const before = fs.readFileSync(credsOf(amA, m), 'utf8'), arch0 = archives(amA, m).length;
    fs.writeFileSync(path.join(dataDir, '.accounts-key'), crypto.randomBytes(32).toString('hex'), { mode: 0o600 }); // a restore without the old key file
    const amB = new (M || { AccountManager }).AccountManager({ dataDir });
    await nv(amB, '2.1.296');
    const v = [];
    for (let i = 1; i <= 5; i++) v.push(Object.values(await amB.syncOatFiles({ now: Date.now() + i * 15 * 60e3 }))[0]);
    return { v, same: fs.readFileSync(credsOf(amB, m), 'utf8') === before, archAdded: archives(amB, m).length - arch0, door: amB.list().accounts.find((a) => a.id === m).oatFile };
  };
  const r4 = await f4();
  ok(gateOf(r4.v.every((x) => x === 'none')) && gateOf(r4.same) && r4.archAdded === 0, 'F4 decrypt: 5 sweeps over a token that no longer decrypts — zero archives, zero writes, the file byte-identical', r4);
  ok(gateOf(r4.door) && r4.door.state === 'refused' && r4.door.reason === 'oat-unreadable', 'F4: the row names it (refused · oat-unreadable — 「长期 token 无法解密——重新铸造」)', r4.door);
  const mF4 = mutantStore({ le: [["  if (m.oat && m.oat.present && m.oat.readable === false) return { verdict: 'none', archive: false, cleanup: false, reason: 'oat-unreadable' };\n", '']] });
  const r4m = mF4 ? await f4(mF4) : null;
  ok(!!r4m && !(r4m.door && r4m.door.reason === 'oat-unreadable'), 'RED control (F4): without the oat-unreadable rung the row never says why (the door leg above goes RED)', r4m && r4m.door);
  // THE RACE KEPT FORMED AT WILL (主开发 r6038 / r6086 — the placement probe's stall, now a leg of the suite). F4's red control runs on a
  // mutant store class. A stand-in writer answers the store writer's own NOT-READY (LATER) to the FIRST manager's off-loop saves while a
  // stall is on (a sign-in's synchronous save passes), so the shape its first sync learned is not on disk when the SECOND manager opens:
  // the class patched as the real one (waitEverySave, above) lands every save before it answers, and the scene reads its file; the old form
  // (an unpatched class) ⇒ the second manager reads no shape, its sweep takes the file back, and the read throws ENOENT — the once-red
  const SWr = require(path.join(REPO, 'src/store-writer.js')), LATER = Symbol.for('vibespace.store-writer.later');
  const stalledWriter = (stall) => { const real = SWr.storeWriter(), last = new Map();
    const w = new Proxy(real, { get(t, k) {
      if (k === 'dirty') return (file, spec) => { const s2 = { ...spec, produce: (o) => (stall.on && !(o && o.sync) ? LATER : spec.produce(o)) }; last.set(file, s2); return t.dirty(file, s2); };
      const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
    stall.release = () => { stall.on = false; for (const [f, s2] of last) real.dirty(f, s2); };
    return w; };
  const f4stall = async (M) => {
    const dataDir = path.join(tmp, 'r1-' + (++k7), 'data'), stall = { on: false };
    const amA = new M.AccountManager({ dataDir, storeWriter: stalledWriter(stall) });
    await nv(amA, '2.1.296');
    const m = amA.createSubscription({ name: 'Key lost' }).id;
    put(amA, m, login(NOW, { dead: true }));
    stall.on = true;   // THE WINDOW: the first manager's off-loop saves from here are held
    await so(amA, m, OAT);
    fs.writeFileSync(path.join(dataDir, '.accounts-key'), crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
    let err = null;
    try { const amB = new M.AccountManager({ dataDir }); await nv(amB, '2.1.296'); for (let i = 1; i <= 5; i++) await amB.syncOatFiles({ now: Date.now() + i * 15 * 60e3 }); fs.readFileSync(credsOf(amB, m), 'utf8'); }
    catch (e) { err = e.code || e.message; } finally { stall.release(); }
    return err;
  };
  const RUNG4 = "  if (m.oat && m.oat.present && m.oat.readable === false) return { verdict: 'none', archive: false, cleanup: false, reason: 'oat-unreadable' };\n";
  const stallNow = mF4 ? await f4stall(mF4) : 'no mutant';
  ok(stallNow === null, 'F4 red control, its first manager\'s save HELD across the second\'s open (a stall in the window, never load): the class patched as the real one lands it first — the file read, no throw', stallNow);
  const mF4old = mutantStore({ le: [[RUNG4, '']], wait: false });
  const stallOld = mF4old ? await f4stall(mF4old) : 'no mutant';
  ok(stallOld === 'ENOENT', 'RED (the old form: a mutant class whose saves nothing waits for): the same stall ⇒ the second manager reads no shape, takes the file back, and the read throws ENOENT — the once-red, formed at will', stallOld);
  {
    const MAT = require(path.join(REPO, 'src/account-material.js'));
    const d = fs.mkdtempSync(path.join(tmp, 'f4w-'));
    const codes = [];
    for (const body of [null, 'null', [], 7]) { try { await MAT.writeCredentialFile(d, body); codes.push('wrote'); } catch (e) { codes.push(e.code); } }
    ok(gateOf(codes.every((c) => c === 'not-an-object')) && !fs.existsSync(path.join(d, '.credentials.json')), 'F4: writeCredentialFile REFUSES a non-object body by name (not-an-object) and writes nothing', codes);
  }

  // ── F5 (ruling): an unmeasured CLI never pulls a linked member's file; the pool stops placing on it ──
  const f5 = async (M) => {
    const am5 = mk(M); await nv(am5, '2.1.296');
    const O1 = am5.createSubscription({ name: 'O1' }).id; put(am5, O1, login(NOW, { dead: true })); await so(am5, O1, OAT);
    const O2 = am5.createSubscription({ name: 'O2' }).id; put(am5, O2, login(NOW, { dead: true })); await so(am5, O2, OAT2);
    const P5 = am5.createPool({ name: 'All-oat pool' }).id;
    const link = am5.ensureSessionPoolLink(P5, 'sess-5-1791900000000', O1, { why: 'spawn' });
    const c = await nv(am5, '2.1.300 (Claude Code)');
    let spawnErr = null; try { am5.resolveForSpawn(P5, 'claude', { sessionKey: 'sess-6-1791900000000' }); } catch (e) { spawnErr = e; }
    const out = { c, linkedCreds: readJ(path.join(link, '.credentials.json'))?.claudeAiOauth?.accessToken === OAT, cands: am5.poolMembers(P5).length, isMember: am5.isPoolMember(P5, O1), spawnErr: spawnErr && { code: spawnErr.code, msg: spawnErr.message }, doorO1: am5.list().accounts.find((a) => a.id === O1).oatFile, o2Kept: fs.existsSync(credsOf(am5, O2)) };
    am5.dropSessionPoolLink(P5, 'sess-5-1791900000000', fs.unlinkSync);
    await am5.syncOatFiles();
    out.afterLast = fs.existsSync(credsOf(am5, O1));
    return out;
  };
  const r5 = await f5();
  ok(r5.c.ok === false && gateOf(r5.c.known) && gateOf(r5.linkedCreds) && verdictOf(r5.o2Kept), 'F5 gateFlip: the hub moves to an unmeasured 2.1.300 — the linked conversation\'s file STAYS (its creds intact through the link); the unlinked member\'s STAYS too (R1: never taken back for a version reason)', r5);
  ok(r5.cands === 0 && r5.isMember === false && gateOf(r5.spawnErr) && r5.spawnErr.code === 'oat-cli-unmeasured' && verdictOf(/conversations already running continue/.test(r5.spawnErr.msg)), 'F5: the pool has 0 candidates for a NEW placement (poolMembers / isPoolMember) and a new conversation is refused by name (oat-cli-unmeasured), never "signed out"', { cands: r5.cands, err: r5.spawnErr });
  ok(gateOf(r5.doorO1) && r5.doorO1.state === 'held' && r5.doorO1.cli === '2.1.300', 'F5: the row says it — held (「此 CLI 版本未测量：现有会话继续，不再新派」)', r5.doorO1);
  ok(r5.afterLast === true, 'F5: the last link gone, the next sweep KEEPS the file (R1 — 90c995a3 took it back here, with no word said)', r5.afterLast);
  const mF5 = mutantStore({ le: [["    return { verdict: 'cli-unmeasured', archive: false, cleanup: false, ...(ours ? { held: true } : {}) };\n", "    return { verdict: 'cli-unmeasured', archive: false, cleanup: ours };\n"]] });
  const r5m = mF5 ? await f5(mF5) : null;
  ok(!!r5m && r5m.linkedCreds === false, 'RED control (F5): without the held rung the flip unlinks the file under the running conversation (r1) — the leg above catches it', r5m && { linkedCreds: r5m.linkedCreds });
  const mF5r1 = mutantStore({ le: [["    return { verdict: 'cli-unmeasured', archive: false, cleanup: false, ...(ours ? { held: true } : {}) };\n", "    if (ours && known && m.linked) return { verdict: 'cli-unmeasured', archive: false, cleanup: false, held: true };\n    return { verdict: 'cli-unmeasured', archive: false, cleanup: ours && known };\n"]] });
  const r5r1 = mF5r1 ? await f5(mF5r1) : null;
  ok(!!r5r1 && r5r1.linkedCreds === true && r5r1.o2Kept === false && r5r1.afterLast === false, 'RED control (R1, the 90c995a3 rule): held only while linked — the unlinked member\'s file goes at the flip and the last link\'s departure takes the other back (the two legs above catch it)', r5r1 && { linkedCreds: r5r1.linkedCreds, o2Kept: r5r1.o2Kept, afterLast: r5r1.afterLast });
  const mF5b = mutantStore({ acc: [['    return !(c.known && !c.ok);\n', '    return true;\n']] });
  const r5b = mF5b ? await f5(mF5b) : null;
  ok(!!r5b && r5b.cands > 0, 'RED control (F5): a candidacy that ignores the gate keeps placing on the held member — the 0-candidates leg catches it', r5b && r5b.cands);

  // ── F7: the archive is guarded by a fresh stat; what moved must be what was judged ──
  const f7 = async (M, where) => {
    const am7 = mk(M);
    const m = am7.createSubscription({ name: 'Race' }).id;
    put(am7, m, login(NOW, { dead: true }));
    await so(am7, m, OAT); // gate shut: nothing yet
    const fresher = login(NOW);
    let landed = false;
    const un = where === 'rename'
      ? hook(fsp, 'rename', function (r0, src, dest, ...rr) { if (!landed && String(src) === credsOf(am7, m) && /\.dead-/.test(String(dest))) { landed = true; cliWrite(credsOf(am7, m), fresher); } return r0.call(this, src, dest, ...rr); })
      : hook(fsp, 'lstat', function (l0, p, ...rr) { if (!landed && String(p) === credsOf(am7, m)) { landed = true; cliWrite(credsOf(am7, m), fresher); } return l0.call(this, p, ...rr); });
    try { await nv(am7, '2.1.296'); } finally { un(); }
    return { landed, kept: readJ(credsOf(am7, m))?.claudeAiOauth?.refreshToken === fresher.claudeAiOauth.refreshToken, fact: am7._oatFileFacts.get(m) };
  };
  const r7a = await f7(undefined, 'lstat'), r7b = await f7(undefined, 'rename');
  ok(gateOf(r7a.landed) && gateOf(r7a.kept) && r7a.fact.code === 'changed', 'F7: a `claude login` landing between the verdict\'s read and the archive is never displaced — the fresh stat refuses (changed), the next sweep reads a live login', r7a);
  ok(gateOf(r7b.landed) && verdictOf(r7b.kept), 'F7: …landing INSIDE the archive rename window too: what moved is checked against what was judged and put straight back (link(2), never over a file)', r7b);
  const mF7 = mutantStore({ mat: [['  if (expect !== undefined) await stillSame(src, expect);\n', ''], ['  if (expect) {\n    const st = await fsp.lstat(dst);', '  if (false) {\n    const st = await fsp.lstat(dst);']] });
  const r7m = mF7 ? await f7(mF7, 'rename') : null;
  ok(!!r7m && gateOf(r7m.landed) && !r7m.kept, 'RED control (F7): the r1 archive (no fresh stat, no check after) displaces the fresh login — the leg above catches it', r7m);

  // ── F8: a member dir that is a symlink is refused (lstat, never followed) ──
  const f8 = async (M) => {
    const am8 = mk(M); await nv(am8, '2.1.296');
    const m = am8.createSubscription({ name: 'SymDir' }).id;
    const real = fs.mkdtempSync(path.join(tmp, 'outside-')); fs.chmodSync(real, 0o755);
    fs.writeFileSync(path.join(real, '.credentials.json'), JSON.stringify(login(NOW, { dead: true })), { mode: 0o600 });
    const b = sha(path.join(real, '.credentials.json'));
    fs.rmSync(am8.subDir(m), { recursive: true, force: true }); fs.symlinkSync(real, am8.subDir(m));
    const r = await so(am8, m, OAT);
    return { r, untouched: sha(path.join(real, '.credentials.json')) === b && !fs.readdirSync(real).some((f) => /dead-/.test(f)), mode: (fs.statSync(real).mode & 0o777).toString(8), door: am8.list().accounts.find((a) => a.id === m).oatFile };
  };
  const r8 = await f8();
  ok(r8.r.oatFile === 'dir-symlink' && gateOf(r8.untouched) && r8.mode === '755' && r8.door?.reason === 'dir-symlink', 'F8: a member dir that is a symlink is refused (dir-symlink) — nothing archived or written through it, its target\'s mode untouched, the row says it', r8);
  const mF8 = mutantStore({ le: [["  if (m.dirState === 'symlink') return { verdict: 'dir-symlink', archive: false, cleanup: false };\n", '']], mat: [["  try { if ((await fsp.lstat(dir)).isSymbolicLink()) throw Object.assign(new Error('the account folder is a symlink'), { code: 'dir-symlink' }); } catch (e) { if (e.code !== 'ENOENT') throw e; }\n", ''], ["  try { if ((await fsp.lstat(dir)).isSymbolicLink()) return out('symlink', 'absent'); }", "  try { await fsp.lstat(dir); }"]] });
  const r8m = mF8 ? await f8(mF8) : null;
  ok(!!r8m && !r8m.untouched, 'RED control (F8): the r1 reader + writer (no lstat) write through the symlink — the leg above catches it', r8m && r8m.r);

  // ── F9: a build suffix is another version; an answer with no version is a KNOWN unmeasured CLI ──
  {
    const am9 = mk();
    const c1 = am9.noteCliVersion('2.1.296-dev.1'), c2 = am9.noteCliVersion('unparsed'), c3 = am9.noteCliVersion('2.1.296 (Claude Code)');
    ok(c1.ok === false && gateOf(c1.known) && c1.cli === '2.1.296-dev.1' && c2.ok === false && gateOf(c2.known) && c2.cli === 'unparsed' && c3.ok === true, 'F9: 2.1.296-dev.1 never opens the gate (an exact measured version only); \'unparsed\' is a known CLI nobody measured', { c1, c2 });
    await am9.oatFileSettled();
  }

  // ── F10: the usage reads never get our long-lived token ──
  const f10 = (M) => {
    const am10 = new (M || { AccountManager }).AccountManager({ dataDir: path.join(tmp, 'r1-' + (++k7), 'data') });
    return am10;
  };
  {
    const am10 = f10(); await nv(am10, '2.1.296');
    const o = am10.createSubscription({ name: 'Oat only' }).id; put(am10, o, login(NOW, { dead: true })); await so(am10, o, OAT);
    const l = am10.createSubscription({ name: 'Login' }).id; const lv = login(NOW); put(am10, l, lv);
    ok(am10.readSubCreds(o).oatFile === true && am10.usageToken(o) === null && am10.usageToken(l) === lv.claudeAiOauth.accessToken, 'F10: usageToken never hands out a materialized oat (inference-only; the ⟳ / identity-group reads refuse an oat-only row as before — no token ⇒ no request) — a live login\'s access token still reads', { oat: am10.usageToken(o) === OAT ? 'OAT' : am10.usageToken(o) });
    const mF10 = mutantStore({ acc: [['    return info.oatFile || !usageBearerOk({ accessToken: info.accessToken, refreshToken: info.refreshable }) ? null : info.accessToken;', '    return info.accessToken || null;']] }); // (acceptance r3: the usage bearer law)
    if (mF10) { const amM = f10(mF10); await nv(amM, '2.1.296'); const x = amM.createSubscription({ name: 'X' }).id; put(amM, x, login(NOW, { dead: true })); await so(amM, x, OAT); ok(amM.usageToken(x) === OAT, 'RED control (F10): the r1 reader hands the oat to the usage call — the leg above catches it'); } else ok(false, 'F10 anchor present');
  }

  // ── F11: the export carries the token ONCE (rec.oat); ours is re-derived on import ──
  const f11 = async (M) => {
    const amE = mk(M); await nv(amE, '2.1.296');
    const m = amE.createSubscription({ name: 'Export' }).id; amE.setEmail(m, 'w@example.com');
    put(amE, m, login(NOW, { dead: true })); await so(amE, m, OAT);
    cliWrite(credsOf(amE, m), { ...readJ(credsOf(amE, m)), mcpOAuth: mcpOf() });
    const bundle = amE.exportBundle();
    const txt = JSON.stringify(bundle);
    const amI = mk(); fs.mkdirSync(amI.dataDir, { recursive: true }); await nv(amI, '2.1.296');
    amI.importBundle(bundle); await amI.oatFileSettled();
    const imp = readJ(credsOf(amI, m));
    return { copies: txt.split(OAT).length - 1, rec: bundle.accounts.find((a) => a.id === m), imp };
  };
  const r11 = await f11();
  ok(r11.copies === 1 && r11.rec.oat === OAT && !String(r11.rec.files['.credentials.json'] || '').includes(OAT) && verdictOf(/mcpOAuth/.test(r11.rec.files['.credentials.json'] || '')), 'F11: the export carries the token ONCE (rec.oat) — our file is left out, the CLI\'s other keys in it travel', { copies: r11.copies, files: Object.keys(r11.rec.files || {}) });
  ok(gateOf(LE.oatFileOurs(r11.imp, r11.rec.id)) && r11.imp.claudeAiOauth.accessToken === OAT && !!r11.imp.mcpOAuth, '…and the import re-derives ours on the target (its mcpOAuth kept)', r11.imp && Object.keys(r11.imp));
  const mF11 = mutantStore({ acc: [["        if (rec.files['.credentials.json'] && a.oatEnc) {", "        if (false) {"]] });
  const r11m = mF11 ? await f11(mF11) : null;
  ok(!!r11m && r11m.copies === 2, 'RED control (F11): the r1 export carries the token twice — the leg above catches it', r11m && r11m.copies);

  // ── F12: a merge MOVES the folded dir's archives into the survivor before the rm ──
  const f12 = async (M) => {
    const amG = mk(M); await nv(amG, '2.1.296');
    const into = amG.createSubscription({ name: 'Older' }).id; put(amG, into, login(NOW));
    const from = amG.createSubscription({ name: 'Newer' }).id; put(amG, from, login(NOW, { dead: true }));
    await so(amG, from, OAT);
    const a0 = archives(amG, from).map((f) => sha(path.join(amG.subDir(from), f)));
    amG.mergeSubscription(from, into, { liveAccountIds: new Set() }); await amG.oatFileSettled();
    return { a0, a1: archives(amG, into).map((f) => sha(path.join(amG.subDir(into), f))), gone: !fs.existsSync(amG.subDir(from)) };
  };
  const r12 = await f12();
  ok(r12.a0.length === 1 && gateOf(r12.gone) && verdictOf(r12.a0.every((h) => r12.a1.includes(h))), 'F12: the merge moves the folded record\'s .dead-* archives (byte-identical) into the survivor before its dir goes', r12);
  const mF12 = mutantStore({ acc: [["      const moved = require('./account-material.js').moveCredentialArchives(fromDir, intoDir);\n", '      const moved = null;\n']] });
  const r12m = mF12 ? await f12(mF12) : null;
  ok(!!r12m && r12m.a1.length === 0, 'RED control (F12): the r1 merge destroys them with the dir — the leg above catches it', r12m);
}

console.log('§8 VERIFY R2 (lane oat-census-closure, pool-oat-verify-r2 REFUTED c9fea70ad) — O1 the key-file law, F2 rename-aside, F3 the merge keeps the survivor\'s keys, the two lows');
{
  let k8 = 0;
  const fsp8 = fs.promises;
  const mk8 = (M = { AccountManager }) => new M.AccountManager({ dataDir: path.join(tmp, 'r2-' + (++k8), 'data') });
  const cliWrite = (file, obj) => { const t = file + '.cli-' + crypto.randomBytes(3).toString('hex'); fs.writeFileSync(t, JSON.stringify(obj), { mode: 0o600 }); fs.renameSync(t, file); };
  const hook = (obj, k, fn) => { const k0 = obj[k]; obj[k] = function (...a) { return fn.call(this, k0, ...a); }; return () => { obj[k] = k0; }; };
  const allArch = (am, id) => fs.readdirSync(am.subDir(id)).filter((f) => /^\.credentials\.json\.dead-/.test(f));
  const where = (am, id, fr) => (readJ(credsOf(am, id))?.claudeAiOauth?.refreshToken === fr.claudeAiOauth.refreshToken ? 'in place' : allArch(am, id).some((f) => readJ(path.join(am.subDir(id), f))?.claudeAiOauth?.refreshToken === fr.claudeAiOauth.refreshToken) ? 'archived' : 'LOST');
  const errOf = (code) => Object.assign(new Error(code + ': injected'), { code });
  const tokenFiles = (root, t) => { const out = []; (function scan(d) { let n = []; try { n = fs.readdirSync(d); } catch { } for (const f of n) { const p = path.join(d, f); let st; try { st = fs.lstatSync(p); } catch { continue; } if (st.isDirectory()) scan(p); else if (st.isFile()) { try { if (fs.readFileSync(p, 'latin1').includes(t.slice(13, 40))) out.push(path.relative(root, p)); } catch { } } } })(root); return out; };
  const APIKEY = ['sk', '-ant-api03-'].join('') + 'MATkey_' + 'x9Y8'.repeat(10), APIKEY2 = ['sk', '-ant-api03-'].join('') + 'MATkey2_' + 'z7W6'.repeat(10);
  const refusal = (fn) => { try { fn(); return 'no refusal'; } catch (e) { return String(e.code || e.message).slice(0, 80); } };

  // ── O1 THE KEY-FILE LAW: a new key only when ABSENT and no ciphertext exists; any other failure a named refusal ──
  const keyRegen = async (M) => { // the verifier's probe: ONE EIO on the key read during a sweep
    const am = mk8(M); await nv(am, '2.1.296');
    const m = am.createSubscription({ name: 'K' }).id; put(am, m, login(NOW, { dead: true })); await so(am, m, OAT);
    const kf = am._keyFile, k0 = fs.readFileSync(kf, 'utf8'), f0 = fs.readFileSync(credsOf(am, m), 'utf8');
    let hit = 0; const un = hook(fs, 'readFileSync', function (r0, q, ...r) { if (String(q) === kf && hit++ === 0) throw errOf('EIO'); return r0.call(this, q, ...r); });
    let during = null; try { await am.syncOatFiles(); during = { fact: am._oatFileFacts.get(m), door: am.list().accounts.find((a) => a.id === m).oatFile }; } finally { un(); }
    const after = []; for (let i = 0; i < 2; i++) after.push((await am.syncOatFiles())[m]);
    return { hit, keySame: fs.readFileSync(kf, 'utf8') === k0, fileSame: fs.readFileSync(credsOf(am, m), 'utf8') === f0, decrypts: am.getOat(m) === OAT, during, after };
  };
  const rk = await keyRegen();
  ok(rk.hit >= 1 && gateOf(rk.keySame) && gateOf(rk.fileSame) && gateOf(rk.decrypts) && verdictOf(rk.after.every((v) => v === 'written')), 'O1 keyRegen (the verifier\'s probe): one EIO reading .accounts-key during a sweep — the key byte-identical, the member\'s file untouched, every token still decrypts, the next sweeps find it written', rk);
  ok(gateOf(rk.during) && rk.during.fact.reason === 'key-unreadable' && rk.during.fact.code === 'EIO' && rk.during.door.state === 'refused' && rk.during.door.reason === 'key-unreadable' && rk.during.door.code === 'EIO', 'O1: that sweep\'s row names the KEY FILE (refused · key-unreadable · EIO) — never "mint it again"', rk.during);
  const mKey = mutantStore({ acc: [["    const r = lawfulKey(this._keyFile, { hasCiphertext: () => this._holdsCiphertext(), ...(how && !how.fresh ? { open: true } : {}) });\n    if (how) how.kept = r.kept === true;\n    if (r.ok && !r.kept) this._keyGone = null;   // the file was read, and it is there: what the sweep's look said of it is over\n    if (!r.ok) throw keyRefusal(r.code === 'key-malformed' ? 'key-unreadable:malformed' : r.code, this._keyFile);\n    return r.key;\n", "    try { return Buffer.from(fs.readFileSync(this._keyFile, 'utf-8').trim(), 'hex'); } catch { const k = crypto.randomBytes(32); fs.writeFileSync(this._keyFile, k.toString('hex'), { mode: 0o600 }); return k; }\n"]] }); // lane key-file-law-stores: _key() routed through lawfulKey — the old bare catch as the mutant
  const rkm = mKey ? await keyRegen(mKey) : null;
  ok(!!rkm && rkm.hit >= 1 && !rkm.keySame && !rkm.decrypts, 'RED control (O1): the old mint-on-any-error _key() — that one EIO REPLACES the key and every stored token is undecryptable from then on (the leg above catches it)', rkm && { keySame: rkm.keySame, decrypts: rkm.decrypts });
  { // a store holding ciphertext whose key file is GONE (a restore without it): refused by name, nothing minted, nothing moved
    const am = mk8(); await nv(am, '2.1.296');
    const m = am.createSubscription({ name: 'Lost key' }).id; put(am, m, login(NOW, { dead: true })); await so(am, m, OAT);
    const api = am.add({ name: 'API', key: APIKEY }).id;
    const kf = am._keyFile, f0 = fs.readFileSync(credsOf(am, m), 'utf8'), acc0 = fs.readFileSync(path.join(am.dataDir, 'accounts.json'), 'utf8');
    fs.unlinkSync(kf);
    const am2 = new AccountManager({ dataDir: am.dataDir }); await nv(am2, '2.1.296');
    const sweeps = []; for (let i = 0; i < 3; i++) sweeps.push((await am2.syncOatFiles())[m]);
    const codes = { setOat: refusal(() => am2.setOat(m, OAT2)), add: refusal(() => am2.add({ name: 'API2', key: APIKEY2 })), spawn: refusal(() => am2.resolveForSpawn(api, 'claude')) };
    const door = am2.list().accounts.find((a) => a.id === m).oatFile;
    ok(!fs.existsSync(kf) && gateOf(sweeps.every((v) => v === 'none')) && fs.readFileSync(credsOf(am2, m), 'utf8') === f0 && fs.readFileSync(path.join(am2.dataDir, 'accounts.json'), 'utf8') === acc0, 'O1 key-missing: ciphertext in the store and no key file — 3 sweeps mint NO key, the member\'s file and accounts.json byte-identical (F4\'s rung: nothing moves)', { keyFile: fs.existsSync(kf), sweeps });
    ok(codes.setOat === 'key-missing' && codes.add === 'key-missing' && codes.spawn === 'key-missing' && gateOf(door) && door.reason === 'key-missing', 'O1: every road refuses by NAME — setOat, a new API key, an API-key spawn (key-missing) — and the row says it', { codes, door });
    let words = ''; try { am2.add({ name: 'API3', key: APIKEY2 }); } catch (e) { words = e.message; }
    ok(gateOf(/restore it from a backup/.test(words)) && !/sk-ant/.test(words), 'O1: the refusal\'s words say restore the key file from a backup (and carry no secret)', words);
  }
  { // accounts.json holding ciphertext this process could NOT load + no key file ⇒ still key-missing (the disk is asked)
    const am = mk8(); fs.mkdirSync(am.dataDir, { recursive: true });
    fs.writeFileSync(path.join(am.dataDir, 'accounts.json'), '{"accounts":[{"id":"acct-1","keyEnc":"00:11:22"', { mode: 0o600 }); // truncated mid-write
    const am2 = new AccountManager({ dataDir: am.dataDir });
    ok(refusal(() => am2.add({ name: 'A', key: APIKEY })) === 'accounts_unread' && !fs.existsSync(am2._keyFile), 'O1: an accounts.json the store could not load still holds what it holds — the store HOLDS it (the B-f276 family, r3043: bytes that do not parse are kept, never «no accounts»), the add is refused by name, and no key is minted over its ciphertext');
  }
  { // a FRESH store: no key, no ciphertext ⇒ minted ONCE (0600, 64 hex), and every later instance reads that one
    const am = mk8(); const kf = am._keyFile; const existed = fs.existsSync(kf);
    const id = am.add({ name: 'First', key: APIKEY }).id;
    const k1 = fs.readFileSync(kf, 'utf8'), mode = fs.statSync(kf).mode & 0o777;
    const am2 = new AccountManager({ dataDir: am.dataDir });
    ok(!existed && gateOf(/^[0-9a-f]{64}$/.test(k1)) && mode === 0o600 && am2.getKey(id) === APIKEY && fs.readFileSync(kf, 'utf8') === k1, 'O1 fresh: no key file and no ciphertext — the first secret mints ONE key (0600, 64 hex, through secret-box\'s link(2)), a second store reads the same one', { existed, mode: mode.toString(8) });
  }
  { // every other failure is key-unreadable:<code> FOR THAT CALL: nothing written, the next call reads again
    const faults = {
      EACCES: (kf) => { fs.chmodSync(kf, 0o000); return () => fs.chmodSync(kf, 0o600); },
      EIO: (kf) => hook(fs, 'readFileSync', function (r0, q, ...r) { if (String(q) === kf) throw errOf('EIO'); return r0.call(this, q, ...r); }),
      EMFILE: (kf) => hook(fs, 'readFileSync', function (r0, q, ...r) { if (String(q) === kf) throw errOf('EMFILE'); return r0.call(this, q, ...r); }),
      truncated: (kf) => { const k = fs.readFileSync(kf, 'utf8'); fs.writeFileSync(kf, k.slice(0, 32)); return () => fs.writeFileSync(kf, k); },
      emptied: (kf) => { const k = fs.readFileSync(kf, 'utf8'); fs.writeFileSync(kf, ''); return () => fs.writeFileSync(kf, k); },
    };
    const rows = {};
    for (const [name, apply] of Object.entries(faults)) {
      const am = mk8(); await nv(am, '2.1.296');
      const m = am.createSubscription({ name }).id; put(am, m, login(NOW, { dead: true })); await so(am, m, OAT);
      const kf = am._keyFile, acc0 = fs.readFileSync(path.join(am.dataDir, 'accounts.json'), 'utf8');
      const undo = apply(kf); const faulted = fs.readFileSync.length >= 0 ? (() => { try { return fs.readFileSync(kf, 'utf8'); } catch { return null; } })() : null;
      let r;
      try { r = { sweep: (await am.syncOatFiles())[m], fact: { ...am._oatFileFacts.get(m) }, setOat: refusal(() => am.setOat(m, OAT2)) }; } finally { undo(); }
      rows[name] = { ...r, keyNotReplaced: (() => { try { return faulted == null || fs.readFileSync(kf, 'utf8') !== faulted || name === 'truncated' || name === 'emptied'; } catch { return false; } })(), accSame: fs.readFileSync(path.join(am.dataDir, 'accounts.json'), 'utf8') === acc0, decryptsAfter: am.getOat(m) === OAT };
    }
    const want = { EACCES: 'EACCES', EIO: 'EIO', EMFILE: 'EMFILE', truncated: 'malformed', emptied: 'malformed' };
    ok(verdictOf(Object.entries(rows).every(([n, x]) => x.sweep === 'none' && x.fact.reason === 'key-unreadable' && x.fact.code === want[n] && x.setOat === 'key-unreadable:' + want[n] && x.accSame && x.decryptsAfter)), 'O1 errnos: EACCES (a real chmod 000) / EIO / EMFILE / a truncated / an emptied key file — each a named key-unreadable:<code> for that call (the sweep moves nothing, setOat refuses, accounts.json untouched) and the secrets decrypt again once the fault is gone', rows);
  }

  // ── F2 RENAME-ASIDE: the swap and the remove move the judged file aside FIRST, check it, then act ──
  const toc = async (M, kind) => {
    const am = mk8(M); await nv(am, '2.1.296');
    const m = am.createSubscription({ name: 'T' }).id; put(am, m, login(NOW, { dead: true })); await so(am, m, OAT);
    const p = credsOf(am, m), strip = kind.startsWith('strip');
    if (strip) { const j = readJ(p); j.mcpOAuth = { s: 1 }; cliWrite(p, j); await am.syncOatFiles(); }
    const fr = strip ? { ...login(NOW), mcpOAuth: { s: 1 } } : login(NOW);
    let landed = false; const land = () => { if (!landed) { landed = true; cliWrite(p, fr); } };
    const at = kind.split(':')[1];
    const un = at === 'before-aside' ? hook(fsp8, 'rename', function (r0, s, d, ...r) { if (String(s) === p && /\.dead-\d+-a/.test(String(d))) land(); return r0.call(this, s, d, ...r); })
      : at === 'before-link' ? hook(fsp8, 'link', function (k0, s, d, ...r) { if (String(d) === p && /\.tmp$/.test(String(s))) land(); return k0.call(this, s, d, ...r); })
      : at === 'before-unlink' ? hook(fsp8, 'unlink', function (u0, q, ...r) { if (/\.dead-\d+-a/.test(String(q))) land(); return u0.call(this, q, ...r); })
      : at === 'old-rename' ? hook(fsp8, 'rename', function (r0, s, d, ...r) { if (String(d) === p && /\.tmp$/.test(String(s))) land(); return r0.call(this, s, d, ...r); }) // the verifier's window on c9fea70ad
      : hook(fsp8, 'unlink', function (u0, q, ...r) { if (String(q) === p) land(); return u0.call(this, q, ...r); });
    try { if (kind.startsWith('remint')) await so(am, m, OAT2); else await co(am, m); } finally { un(); }
    const f = am._oatFileFacts.get(m);
    return { landed, fresh: where(am, m, fr), fact: f && { verdict: f.verdict, code: f.code } };
  };
  const T2 = {};
  for (const k of ['remint:before-aside', 'remint:before-link', 'clear:before-aside', 'clear:before-unlink', 'strip:before-aside', 'strip:before-link']) T2[k] = await toc(undefined, k);
  ok(verdictOf(Object.values(T2).every((x) => x.landed && x.fresh !== 'LOST')), 'F2 toctou (the verifier\'s probe, ported to the new acts): a CLI login landing at every point of a re-mint swap, a clearOat and a strip — before the move aside, before the link into the empty name, before the aside\'s unlink — is never LOST', T2);
  ok(gateOf(['remint:before-aside', 'clear:before-aside', 'strip:before-aside'].every((k) => T2[k].fresh === 'in place' && T2[k].fact.code === 'changed')) && verdictOf(['remint:before-link', 'strip:before-link'].every((k) => T2[k].fresh === 'in place' && T2[k].fact.code === 'changed')), 'F2: a login that is what moved goes straight back (refused · changed); one that took the empty name stays where it landed (refused · changed)', T2);
  const mF2r = mutantStore({ mat: [["    else if (expect !== undefined) {\n      const aside = await moveAside(dest, expect);\n      try { await linkInto(tmp, dest); } catch (e) {   // a login that took the empty name stays; ours goes back or rests archived\n        // r2928: the put-back's three replies — the aside is the file the verdict read (moveAside proved it): when it cannot go back\n        // it becomes what `asideAs` says (OUR long-lived token never rests in an archive), and 'kept' is said true\n        const pb = await putBack(aside, dest);\n        if (pb !== 'back') e.asideSettled = await settleAside(aside, asideAs);\n        if (pb === 'kept') e.restsArchived = true;\n        throw e;\n      }\n      try { await fsp.unlink(aside); } catch { }\n    } else await fsp.rename(tmp, dest);\n", "    else { if (expect !== undefined) await stillSame(dest, expect); await fsp.rename(tmp, dest); }\n"], ['  await fsp.unlink(await moveAside(p, seen.stat)); // F2: rename aside → check → unlink (never the name itself)\n', '  await stillSame(p, seen.stat);\n  await fsp.unlink(p);\n']] });
  const T2m = {};
  if (mF2r) for (const k of ['remint:old-rename', 'clear:old-unlink', 'strip:old-rename']) T2m[k] = await toc(mF2r, k);
  ok(!!mF2r && verdictOf(Object.values(T2m).every((x) => x.landed && x.fresh === 'LOST')), 'RED control (F2): c9fea70ad\'s check-then-rename / check-then-unlink — a login landing after the stat guard is LOST in all three acts (the legs above catch it)', T2m);
  // ── r2697 THE CONTENT GUARD (lane bl-loop-b): a refresh of the SAME SIZE inside ONE FROZEN tick (both writes' times pinned to one whole
  // second) keeps the inode (in place), the time and the size equal; the guard compares the BYTES (a sum kept in memory only): ours is
  // not written, the fresher file stands, said ONCE in the journal by the member's id (B-ae8c: the journal names an account by its row's id); by rename too; the sum never in any text ──
  {
    const PINNED_S = 1800000000;
    const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
    const sameSize = (txt) => txt.replace(/"accessToken":"([^"]+)"/, (_, v) => '"accessToken":"' + [...v].reverse().join('') + '"');   // the same length, other bytes
    // at: 'aside' = the refresh lands right before the move aside (the one rename of a swap / a remove); 'archive' = right before the
    // archive's rename of a dead login (the first token's write); 'reread' = right before the remover's own read again of the file.
    // linkless: link(2) refused EPERM (a filesystem without hard links). twice: a second act on the same row, a refresh again.
    const ARCH = /\.credentials\.json\.dead-\d+(-\d+)?$/;
    const tick = async (M, kind, how, { at = 'aside', linkless = false, linkErr = linkless ? 'EPERM' : null, twice = false, widen = false } = {}) => {
      const am = mk8(M); await nv(am, '2.1.296');
      const name = 'Tick' + kind + how.replace(/[^a-z]/g, '') + at + (linkErr ? 'L' + linkErr : '') + (twice ? 'Tw' : '') + (widen ? 'Wd' : '');
      const m = am.createSubscription({ name }).id; put(am, m, login(NOW, { dead: true }));
      if (at !== 'archive') await so(am, m, OAT);
      const p = credsOf(am, m);
      if (kind === 'strip') { const j = readJ(p); j.mcpOAuth = { s: 1 }; cliWrite(p, j); await am.syncOatFiles(); }
      fs.utimesSync(p, PINNED_S, PINNED_S);   // the act's read sees this time; the refresh keeps it (the frozen tick)
      const before = fs.readFileSync(p, 'utf8'); let fresh = null, landed = 0, armed = false;
      const land = () => {
        if (!armed) return; armed = false; landed++; fresh = sameSize(fs.readFileSync(p, 'utf8'));
        if (how === 'in-place') fs.writeFileSync(p, fresh); else { const t = p + '.cli-' + crypto.randomBytes(3).toString('hex'); fs.writeFileSync(t, fresh, { mode: 0o600 }); fs.renameSync(t, p); }
        if (widen) fs.chmodSync(p, 0o644);   // a vendor file wider than 0600: the copy back takes the source's mode, then 0600 (r2824 (4))
        fs.utimesSync(p, PINNED_S, PINNED_S);
      };
      const uns = [at === 'reread'
        ? hook(fsp8, 'open', function (o0, q, ...r) { if (String(q) === p && /removeCredentialFile/.test(String(new Error().stack))) land(); return o0.call(this, q, ...r); })
        // r2824 (4): the refresh placed right before the READ's stat (the handle's stat, after its bytes were read)
        : at === 'none' ? () => { }
        : at === 'stat' ? hook(fsp8, 'open', function (o0, q, ...r) { return Promise.resolve(o0.call(this, q, ...r)).then((fh) => { if (String(q) === p && armed) { const s0 = fh.stat; fh.stat = function (...a) { land(); return s0.apply(this, a); }; } return fh; }); })
        : hook(fsp8, 'rename', function (r0, s, d, ...r) { if (String(s) === p && (at === 'archive' ? ARCH : /\.dead-\d+-a/).test(String(d))) land(); return r0.call(this, s, d, ...r); })];
      if (linkErr) uns.push(hook(fsp8, 'link', function () { return Promise.reject(errOf(linkErr)); }));
      // every console door is read for the member's line and searched for the sums (a 16-character prefix of each)
      const logs = [], kept = {};
      for (const k of ['log', 'error', 'warn', 'info']) { kept[k] = console[k]; console[k] = (...a) => { logs.push(a.join(' ')); }; }
      let reply = null, reply2 = null; const arch0 = allArch(am, m).length;   // the setup's first token archived the dead login: count only what the act leaves
      try {
        armed = true; reply = kind === 'remint' ? await so(am, m, at === 'archive' ? OAT : OAT2) : (await co(am, m), null);
        if (twice) { armed = true; reply2 = await am.syncOatFile(m).catch((e) => ({ threw: String(e && e.code) })); }
      } finally { for (const u of uns) u(); for (const k of Object.keys(kept)) console[k] = kept[k]; }
      const now = (() => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } })();
      const f = am._oatFileFacts.get(m);
      const texts = [logs.join('\n'), JSON.stringify(reply || null), JSON.stringify(reply2 || null), JSON.stringify(f || null), fs.readFileSync(path.join(am.dataDir, 'accounts.json'), 'utf8')].join('\n');
      return { landed, sameSize: fresh != null && fresh.length === before.length && fresh !== before, freshStands: fresh != null && now === fresh, fact: f && { verdict: f.verdict, code: f.code },
        said: logs.filter((l) => l.includes(m) && /changed or went since it was read/.test(l)).length, arch: allArch(am, m).length - arch0,
        saidArch: logs.filter((l) => l.includes(m) && /could not go back to its name/.test(l)).length, heldAlone: logs.filter((l) => l.includes(m) && /it held our token alone, which is not kept/.test(l)).length, mode: (() => { try { return fs.statSync(p).mode & 0o777; } catch { return null; } })(),
        sumInText: [before, fresh].filter((t) => t != null).some((t) => texts.includes(sha(t).slice(0, 16))) };
    };
    const TK = {};
    for (const k of ['remint', 'clear', 'strip']) TK[k] = await tick(undefined, k, 'in-place');
    ok(verdictOf(Object.values(TK).every((x) => x.landed === 1 && x.sameSize && x.freshStands && x.fact.code === 'changed' && x.said === 1 && !x.sumInText)),
      'r2697: a SAME-SIZE refresh written IN PLACE inside one frozen tick (inode, time and size equal) right before the move aside — a re-mint, a clear, a strip: the bytes differ, ours is NOT written, the fresher file stands, said ONCE by the member\'s id; no content sum (nor its first 16 characters) in any console line, the reply, the facts or accounts.json', TK);
    const CMP = "  if (!(await sameBytes(aside, expect))) throw refused(await putBack(aside, p));\n";
    const mTK = mutantStore({ mat: [[CMP, '']] });
    const TKX = {};
    if (mTK) for (const k of ['remint', 'clear', 'strip']) TKX[k] = await tick(mTK, k, 'in-place');
    ok(!!mTK && Object.values(TKX).length === 3 && verdictOf(Object.values(TKX).every((x) => x.landed === 1 && !x.freshStands)), 'RED control (the content compare cut — the stat guard alone): the same-size in-place refresh is written over, taken out or stripped, in all three acts (red)', TKX);
    const TR = await tick(undefined, 'remint', 'by-rename');
    ok(TR.landed === 1 && gateOf(TR.freshStands) && TR.fact.code === 'changed' && !TR.sumInText, '…and a same-size refresh BY RENAME inside the same frozen tick: refused too (another inode, other bytes), the fresher file stands', TR);
    const mTR = mutantStore({ mat: [[CMP, ''], ['st.ino !== expect.ino || st.mtimeMs', 'st.mtimeMs']] });
    const TRX = mTR ? await tick(mTR, 'remint', 'by-rename') : null;
    ok(!!TRX && TRX.landed === 1 && !TRX.freshStands, 'RED control (the inode AND the content cut): the renamed refresh is written over (red)', TRX);
    // THE ARCHIVE'S ROAD: a dead login refreshed in place at the same size right before it is archived — it goes back, ours is not written
    const TA = await tick(undefined, 'remint', 'in-place', { at: 'archive' });
    ok(TA.landed === 1 && gateOf(TA.sameSize) && gateOf(TA.freshStands) && TA.arch === 0 && TA.fact.code === 'changed' && TA.said === 1 && !TA.sumInText, 'r2697 the archive\'s road: a dead login refreshed IN PLACE at the same size inside the frozen tick right before its archive rename — the bytes differ, it goes back to its name (nothing left archived), ours is NOT written, said once', TA);
    const mTA = mutantStore({ mat: [['st.size !== expect.size || !(await sameBytes(dst, expect))) {', 'st.size !== expect.size) {']] });
    const TAX = mTA ? await tick(mTA, 'remint', 'in-place', { at: 'archive' }) : null;
    ok(!!TAX && TAX.landed === 1 && !TAX.freshStands, 'RED control (the archive\'s content compare cut): the refreshed login is archived and ours written over its name (red)', TAX);
    // THE REMOVER'S READ AGAIN: the refresh lands before the remover reads the file again — the bytes then and now differ: refused
    const TQ = await tick(undefined, 'clear', 'in-place', { at: 'reread' });
    ok(TQ.landed === 1 && gateOf(TQ.freshStands) && TQ.fact.code === 'changed' && TQ.said === 1 && !TQ.sumInText, 'r2697 the remover\'s own read again: a same-size refresh landing right before it (inode, time and size equal) — the bytes read then and now differ, the file is NOT taken out', TQ);
    const mTQ = mutantStore({ mat: [['  if (expect && (!READ_SUMS.get(expect) || READ_SUMS.get(expect) !== READ_SUMS.get(seen.stat))) throw changed();', '']] });
    const TQX = mTQ ? await tick(mTQ, 'clear', 'in-place', { at: 'reread' }) : null;
    ok(!!TQX && TQX.landed === 1 && !TQX.freshStands, 'RED control (the remover\'s content compare cut): the move aside checks against the read AGAIN, so the refreshed file is taken out (red)', TQX);
    // SAID ONCE: two refused acts back to back on one row — one journal line
    const TW = await tick(undefined, 'remint', 'in-place', { twice: true });
    ok(TW.landed === 2 && gateOf(TW.freshStands) && TW.fact.code === 'changed' && TW.said === 1 && !TW.sumInText, 'r2697 said ONCE an episode: two refused acts back to back (a refresh before each move aside) — one journal line by the member\'s name', TW);
    const SAY = "} else if (out.code === 'changed' && this._oatFileFacts.get(id)?.code !== 'changed') console.log(";
    const mSAY1 = mutantStore({ acc: [[SAY, "} else if (out.code === 'changed') console.log("]] });
    const TWX = mSAY1 ? await tick(mSAY1, 'remint', 'in-place', { twice: true }) : null;
    ok(!!TWX && TWX.landed === 2 && TWX.said === 2, 'RED control (the once-an-episode clause cut): the second refusal says it again (red)', TWX);
    const mSAY = mutantStore({ acc: [[SAY, "} else if (false) console.log("]] });
    const TSX = mSAY ? await tick(mSAY, 'remint', 'in-place') : null;
    ok(!!TSX && gateOf(TSX.freshStands) && TSX.said === 0, 'RED control (the journal line cut): the refusal says nothing by the member\'s name (red)', TSX);
    const mSUM = mutantStore({ mat: [[CMP, "  if (!(await sameBytes(aside, expect))) { console.warn('[debug] ' + READ_SUMS.get(expect).slice(0, 16)); throw refused(await putBack(aside, p)); }   // MUTANT: a sum prefix in a warning\n"]] });
    const TUX = mSUM ? await tick(mSUM, 'remint', 'in-place') : null;
    ok(!!TUX && verdictOf(TUX.sumInText), 'RED control (16 characters of the sum planted in a console WARNING): the search of every console door finds it (red)', TUX);
    // NO HARD LINKS (its fresh read's must): the put-back after a refusal is an EXCLUSIVE copy into the empty name — the fresher file at its name
    const TL = await tick(undefined, 'remint', 'in-place', { linkless: true });
    ok(TL.landed === 1 && gateOf(TL.freshStands) && TL.arch === 0 && TL.fact.code === 'changed' && TL.said === 1, 'r2697 a filesystem WITHOUT hard links (link EPERM): the refused act\'s put-back copies the fresher file back into its EMPTY name (never a replace) — it stands at its name, nothing left at a .dead name', TL);
    const mTL = mutantStore({ mat: [["    else if (LINKLESS.includes(e && e.code)) { try { back = await copyInto(aside, p); taken = !back; } catch { } }\n", '']] });
    const TLX = mTL ? await tick(mTL, 'remint', 'in-place', { linkless: true }) : null;
    ok(!!TLX && TLX.landed === 1 && !TLX.freshStands && TLX.arch === 1, 'RED control (the copy back cut — 63901f549\'s put-back): the fresher sign-in rests at a .dead name and its own name is EMPTY (red: the next tick writes ours)', TLX);
    const TLA = await tick(undefined, 'remint', 'in-place', { at: 'archive', linkless: true });
    ok(TLA.landed === 1 && gateOf(TLA.freshStands) && TLA.arch === 0 && TLA.fact.code === 'changed', '…the archive\'s put-back too, with no hard links: the refreshed login is copied back to its name', TLA);
    // r2824 (4): the copy back takes the SOURCE's mode, then 0600 — a vendor file wider than 0600 comes back 0600
    const TM = await tick(undefined, 'remint', 'in-place', { linkless: true, widen: true });
    ok(TM.landed === 1 && gateOf(TM.freshStands) && TM.mode === 0o600, 'r2824: no hard links, the fresher file 0644 — the exclusive copy back is set to 0600 (its second open read-only, for the mode and the sync)', TM);
    const mTM = mutantStore({ mat: [['  try { await fh.chmod(0o600); await fh.sync(); } finally { await fh.close(); }', '  try { await fh.sync(); } finally { await fh.close(); }']] });
    const TMX = mTM ? await tick(mTM, 'remint', 'in-place', { linkless: true, widen: true }) : null;
    ok(!!TMX && gateOf(TMX.freshStands) && TMX.mode === 0o644, 'RED control (the copy\'s mode line cut) ⇒ the copy back keeps the source\'s 0644 (red)', TMX);
    // r2824 (1): A FAILED PUT-BACK IS SAID TRUE — link(2) failing with a code outside the no-hard-link list (EIO): the fresher file rests
    // at its archive name and its own name is EMPTY; said so by the member's name, never «what is there stands»
    const TF = await tick(undefined, 'remint', 'in-place', { linkErr: 'EIO' });
    ok(TF.landed === 1 && !TF.freshStands && TF.arch === 1 && TF.fact.code === 'changed' && TF.saidArch === 1 && TF.said === 0 && !TF.sumInText, 'r2824: a put-back that FAILS (link EIO) — the fresher file rests archived in its folder, its name empty; the journal says THAT by the member\'s name (once), not «what is there stands»', TF);
    const mTF = mutantStore({ mat: [["if (pb === 'kept') e.restsArchived = true; return e; };", 'return e; };']] });   // the refusal helper's own mark (unique: the sync swap's link-in road marks in its own words)
    const TFX = mTF ? await tick(mTF, 'remint', 'in-place', { linkErr: 'EIO' }) : null;
    ok(!!TFX && TFX.saidArch === 0 && TFX.said === 1, 'RED control (the kept put-back not marked) ⇒ the journal says «what is there stands» over an empty name (red)', TFX);
    // r2928 THE LAW on the async roads: a vendor sign-in takes the EMPTY name right before ours goes in (the put-back answers
    // 'taken'); the aside is OUR file as read (the product judged it ours by its mark) — it keeps the CLI's keys alone, our token
    // rests in no archive (the hub writes ours again); the sign-in that landed stays
    const lawScene = async (M, kind) => {
      const am = mk8(M); await nv(am, '2.1.296');
      const m = am.createSubscription({ name: 'Law' + kind }).id; put(am, m, login(NOW, { dead: true })); await so(am, m, OAT);
      const p = credsOf(am, m), tag = 'law-' + kind + '-' + crypto.randomBytes(3).toString('hex');
      { const j = readJ(p); j.mcpOAuth = { s: tag }; cliWrite(p, j); await am.syncOatFiles(); }
      const fr = login(NOW); let landed = false; const arch0 = new Set(allArch(am, m));
      const un = hook(fsp8, 'link', function (k0, s0, d, ...r) { if (!landed && String(d) === p && /\.tmp$/.test(String(s0))) { landed = true; fs.writeFileSync(p, JSON.stringify(fr), { mode: 0o600 }); } return k0.call(this, s0, d, ...r); });
      try { if (kind === 'remint') await so(am, m, OAT2); else await co(am, m); } finally { un(); }
      const fresh = allArch(am, m).filter((f) => !arch0.has(f)).map((f) => fs.readFileSync(path.join(am.subDir(m), f), 'utf8'));
      return { landed, fresh: where(am, m, fr), newArch: fresh.length, oursArchived: fresh.some((t) => t.includes(OAT)), keysKept: fresh.some((t) => t.includes(tag)) };
    };
    for (const kind of ['strip', 'remint']) {
      const L = await lawScene(undefined, kind);
      ok(gateOf(L.landed) && L.fresh === 'in place' && !L.oursArchived && verdictOf(L.keysKept), `r2928 THE LAW (the ${kind} road): a vendor sign-in took the empty name before ours — it stays; the aside (ours as read) keeps the CLI's keys alone, our token rests in no archive`, L);
    }
    const mLS = mutantStore({ mat: [['{ expect: seen.stat, asideAs: JSON.stringify(keep) }', '{ expect: seen.stat }']] });
    const LSX = mLS ? await lawScene(mLS, 'strip') : null;
    ok(!!LSX && gateOf(LSX.landed) && verdictOf(LSX.oursArchived), 'RED control (the strip\'s verdict not handed to the writer: the aside kept whole) ⇒ our token rests in an archive (red)', LSX);
    const mLR = mutantStore({ acc: [['...(!v.archive && ours ? { asideAs } : {})', '...({})']] });
    const LRX = mLR ? await lawScene(mLR, 'remint') : null;
    ok(!!LRX && gateOf(LRX.landed) && verdictOf(LRX.oursArchived), 'RED control (the re-mint\'s verdict not handed to the writer) ⇒ our earlier token rests in an archive (red)', LRX);
    // r3042 (1): ours could not be written (link EIO) and the file read could not go back — it held OUR token alone (no CLI keys), so
    // its aside is REMOVED: the journal says that, never «the CLI's keys rest archived»
    const TA1 = await tick(undefined, 'remint', 'in-place', { at: 'none', linkErr: 'EIO' });
    ok(TA1.saidArch === 1 && TA1.heldAlone === 1 && TA1.arch === 0 && TA1.fact.code === 'EIO', 'r3042 (1): the link-in fails and so does the put-back, the file read held our token alone — it is removed (no archive), and the journal says so by the member\'s name', TA1);
    const mTA1 = mutantStore({ acc: [["e.asideSettled === 'removed' ? 'it held our token alone, which is not kept' : ", '']] });
    const TA1X = mTA1 ? await tick(mTA1, 'remint', 'in-place', { at: 'none', linkErr: 'EIO' }) : null;
    ok(!!TA1X && TA1X.saidArch === 1 && TA1X.heldAlone === 0, 'RED control (the words not picked by what became of it) ⇒ «the CLI\'s keys rest archived» over a removed file (red)', TA1X);
    // r2824 (4): THE STAT AFTER THE BYTES — a same-size refresh placed right before the read's stat (after its bytes) is refused: the
    // pair is a newer stat with the bytes read; the old order (the stat first) takes the refresh as read and writes over it
    const TS = await tick(undefined, 'remint', 'in-place', { at: 'stat' });
    ok(TS.landed === 1 && gateOf(TS.freshStands) && TS.fact.code === 'changed' && TS.said === 1, 'r2824: a refresh placed between the read\'s bytes and its stat — refused, the fresher file stands', TS);
    const mTS = mutantStore({ mat: [['    const buf = await fh.readFile();\n    const st0 = await fh.stat();', '    const st0 = await fh.stat();\n    const buf = await fh.readFile();']] });
    const TSO = mTS ? await tick(mTS, 'remint', 'in-place', { at: 'stat' }) : null;
    ok(!!TSO && TSO.landed === 1 && !TSO.freshStands, 'RED control (the stat taken BEFORE the bytes, 63901f549\'s order) ⇒ the refresh is taken as the read and written over (red)', TSO);
    // …and ours INTO the empty name with no hard links: an exclusive copy, so a sign-in that took the name meanwhile stays
    const emptyName = async (M, { landing = true } = {}) => {
      const am = mk8(M); await nv(am, '2.1.296');
      const m = am.createSubscription({ name: 'EmptyName' }).id; put(am, m, login(NOW, { dead: true })); await so(am, m, OAT);
      const p = credsOf(am, m), fr = login(NOW); let landed = false;
      const land = (s, d) => { if (landing && !landed && String(d) === p && /\.tmp$/.test(String(s))) { landed = true; fs.writeFileSync(p, JSON.stringify(fr), { mode: 0o600 }); } };
      const uns = [hook(fsp8, 'link', function () { return Promise.reject(errOf('EPERM')); }),
        hook(fsp8, 'copyFile', function (c0, s, d, ...r) { land(s, d); return c0.call(this, s, d, ...r); }),
        hook(fsp8, 'rename', function (r0, s, d, ...r) { land(s, d); return r0.call(this, s, d, ...r); })];
      try { await so(am, m, OAT2); } finally { for (const u of uns) u(); }
      const f = am._oatFileFacts.get(m);
      return { landed, fresh: where(am, m, fr), fact: f && { verdict: f.verdict, code: f.code }, ours: JSON.stringify(readJ(p) || null).includes(OAT2),
        mode: (() => { try { return fs.statSync(p).mode & 0o777; } catch { return null; } })(), litter: fs.readdirSync(am.subDir(m)).filter((n) => /\.tmp$/.test(n)).length };
    };
    const EN0 = await emptyName(undefined, { landing: false });
    ok(!EN0.landed && gateOf(EN0.ours) && EN0.fact.verdict !== 'write-failed' && EN0.mode === 0o600 && EN0.litter === 0, 'r2697 no hard links, nothing landing: ours goes into the empty name by an exclusive copy (0600, no temp left)', EN0);
    const EN = await emptyName();
    ok(gateOf(EN.landed) && EN.fresh === 'in place' && EN.fact.code === 'changed', 'r2697 no hard links: a sign-in that took the EMPTY name right before ours goes in stays in place (the exclusive copy refuses: changed)', EN);
    const mEN = mutantStore({ mat: [['    else taken = !(await copyInto(tmp, dest));\n', '    else { await stillSame(dest, null); await fsp.rename(tmp, dest); }\n']] });
    const ENX = mEN ? await emptyName(mEN) : null;
    ok(!!ENX && gateOf(ENX.landed) && ENX.fresh === 'LOST', 'RED control (the check-then-rename fallback before r2697): the sign-in that took the empty name between the check and the rename is LOST (red)', ENX);
    // AN EXPECT WITH NO SUM (a copied stat) is no proof: refused, never a silent fall back to the stat alone
    const noSum = async (MAT, n) => {
      const d = path.join(tmp, 'nosum-' + n); fs.mkdirSync(d, { recursive: true, mode: 0o700 });
      const p = path.join(d, '.credentials.json'); fs.writeFileSync(p, JSON.stringify(login(NOW)), { mode: 0o600 });
      const was = fs.readFileSync(p, 'utf8'); let w = null, r = null;
      const s1 = await MAT.readCredentialFile(d);
      try { await MAT.writeCredentialFile(d, { claudeAiOauth: { accessToken: 'x' } }, { expect: { ...s1.stat } }); w = 'wrote'; } catch (e) { w = String(e && e.code); }
      const kept = fs.readFileSync(p, 'utf8') === was;
      const s2 = await MAT.readCredentialFile(d);
      try { r = String(await MAT.removeCredentialFile(d, { isOurs: () => true, expect: { ...s2.stat } })); } catch (e) { r = String(e && e.code); }
      return { w, kept, r, stays: fs.existsSync(p) };
    };
    const MATn = require(path.join(REPO, 'src/account-material.js'));
    const NS = await noSum(MATn, 'g');
    ok(NS.w === 'changed' && gateOf(NS.kept) && NS.r === 'changed' && verdictOf(NS.stays), 'r2697: an expect that carries no content sum (a copied stat, every field equal) is refused by the swap and by the remover — never a silent fall back to the stat alone', NS);
    const NSW = await noSum(compileWith('src/account-material.js', '  if (!want) return false;', '  if (!want) return true;'), 'w');
    ok(NSW.w === 'wrote', 'RED control (no sum read as «the same»): the swap writes over the file (red)', NSW);
    const NSR = await noSum(compileWith('src/account-material.js', '  if (expect && (!READ_SUMS.get(expect) || READ_SUMS.get(expect) !== READ_SUMS.get(seen.stat))) throw changed();', '  if (expect && READ_SUMS.get(expect) && READ_SUMS.get(expect) !== READ_SUMS.get(seen.stat)) throw changed();'), 'r');
    ok(NSR.r === 'true' && !NSR.stays, 'RED control (the remover skipping a missing sum): the file is taken out (red)', NSR);
  }
  { // what the rename-aside costs: the name is absent between the move aside and the link-in (a reader there sees ENOENT)
    const am = mk8(); await nv(am, '2.1.296');
    const m = am.createSubscription({ name: 'W' }).id; put(am, m, login(NOW, { dead: true })); await so(am, m, OAT);
    const p = credsOf(am, m), gaps = []; let t0 = null;
    const u1 = hook(fsp8, 'rename', function (r0, s, d, ...r) { const pr = r0.call(this, s, d, ...r); if (String(s) === p) pr.then(() => { t0 = process.hrtime.bigint(); }, () => { }); return pr; });
    const u2 = hook(fsp8, 'link', function (k0, s, d, ...r) { const pr = k0.call(this, s, d, ...r); if (String(d) === p && t0 != null) pr.then(() => { gaps.push(Number(process.hrtime.bigint() - t0) / 1e3); t0 = null; }, () => { }); return pr; });
    try { for (let i = 0; i < 100; i++) await so(am, m, i % 2 ? OAT : OAT2); } finally { u1(); u2(); }
    gaps.sort((a, b) => a - b);
    const q = (x) => gaps.length ? Math.round(gaps[Math.min(gaps.length - 1, Math.floor(x * gaps.length))]) : null;
    ok(gaps.length === 100 && readJ(p)?.claudeAiOauth?.accessToken === OAT && allArch(am, m).length === 1, `F2: 100 re-mint swaps through rename-aside — each leaves ours in place and no aside behind (one archive: the dead login); the name is absent ${q(0.5)} µs p50 / ${q(0.99)} µs p99 / ${gaps.length ? Math.round(gaps[gaps.length - 1]) : '?'} µs max per swap`, { n: gaps.length, archives: allArch(am, m) });
  }

  // ── F3 THE MERGE KEEPS THE SURVIVOR'S OTHER KEYS: the folded login over credsRestOf(ours), those keys archived first ──
  const mergeKeys = async (M, { foldedMcp = null } = {}) => {
    const am = mk8(M); await nv(am, '2.1.296');
    const into = am.createSubscription({ name: 'Into' }).id; am.setEmail(into, 's@example.com'); put(am, into, login(NOW, { dead: true })); await so(am, into, OAT);
    const mcp = { 'srv|1': { accessToken: 'mcp-' + crypto.randomBytes(3).toString('hex'), refreshToken: 'mcpr-' + crypto.randomBytes(3).toString('hex') } };
    const j = readJ(credsOf(am, into)); j.mcpOAuth = mcp; j.designOauth = { t: 'd' }; cliWrite(credsOf(am, into), j); await am.syncOatFiles();
    const from = am.createSubscription({ name: 'From' }).id; am.setEmail(from, 's@example.com');
    const lv = { ...login(NOW), ...(foldedMcp ? { mcpOAuth: foldedMcp } : {}) }; put(am, from, lv);
    am.mergeSubscription(from, into, { preferFromCreds: false, liveAccountIds: new Set() }); await am.oatFileSettled();
    const f = readJ(credsOf(am, into));
    const arch = allArch(am, into).map((n) => readJ(path.join(am.subDir(into), n)));
    return { login: f?.claudeAiOauth?.refreshToken === lv.claudeAiOauth.refreshToken, fileMcp: JSON.stringify(f?.mcpOAuth) === JSON.stringify(foldedMcp || mcp), design: f?.designOauth?.t === 'd', restArchived: arch.some((a) => a && JSON.stringify(a.mcpOAuth) === JSON.stringify(mcp) && !a.claudeAiOauth && !a.vibespaceOat), tokenFiles: tokenFiles(path.dirname(am.dataDir), OAT), fact: am._oatFileFacts.get(into)?.verdict };
  };
  const m3 = await mergeKeys(), m3c = await mergeKeys(undefined, { foldedMcp: { 'srv|2': { accessToken: 'other' } } });
  ok(gateOf(m3.login) && gateOf(m3.fileMcp) && gateOf(m3.design) && verdictOf(m3.restArchived), 'F3 merge.cliKeys (the verifier\'s probe): a live login folded onto a member holding OUR file — the new file is the login over the CLI\'s other keys (mcpOAuth + designOauth kept), and those keys were archived first', m3);
  ok(gateOf(m3c.login) && gateOf(m3c.fileMcp) && verdictOf(m3c.restArchived), 'F3: …a folded login that brings its OWN mcpOAuth wins the key, and the survivor\'s is in the archive — never lost', m3c);
  ok(m3.tokenFiles.length === 0 && m3c.tokenFiles.length === 0, 'F3: our token rests in no file afterwards — not the new file, not the archive (the survivor now has a live login; the store keeps the token)', { a: m3.tokenFiles, b: m3c.tokenFiles });
  const mF3 = mutantStore({ mat: [['  const keeps = intoFile != null;', '  const keeps = false;']] }); // the merge's verdict (lane creds-merge-keep-rest): no survivor file kept
  const m3m = mF3 ? await mergeKeys(mF3) : null;
  ok(!!m3m && gateOf(m3m.login) && !m3m.fileMcp && !m3m.restArchived, 'RED control (F3): c9fea70ad\'s whole-file copy — mcpOAuth in no file and no archive (the legs above catch it)', m3m);

  // ── the two lows: a top-level "__proto__" key kept; a symlinked credential FILE named on its row ──
  {
    const txt = '{"__proto__":{"polluted":true},"mcpOAuth":{"a":1},"claudeAiOauth":{"accessToken":"x"},"vibespaceOat":{"v":1}}';
    const r = LE.credsRestOf(JSON.parse(txt));
    const merged = JSON.stringify(LE.oatFileMerge(JSON.parse(txt), { claudeAiOauth: { accessToken: 'y' }, vibespaceOat: { v: 1, account: 'a' } }));
    ok(gateOf(Object.prototype.hasOwnProperty.call(r, '__proto__')) && Object.getPrototypeOf(r) === Object.prototype && JSON.stringify(r) === '{"__proto__":{"polluted":true},"mcpOAuth":{"a":1}}' && gateOf(merged.includes('"__proto__":{"polluted":true}')) && ({}).polluted === undefined, 'low ①: a top-level "__proto__" key (JSON.parse makes it an OWN key) is kept by credsRestOf and the merge — an own data property, never the prototype', { rest: JSON.stringify(r), merged: merged.slice(0, 120) });
  }
  {
    const am = mk8(); await nv(am, '2.1.296');
    const m = am.createSubscription({ name: 'SymFile' }).id;
    const real = fs.mkdtempSync(path.join(tmp, 'symfile-')); const tgt = path.join(real, 'creds.json');
    fs.writeFileSync(tgt, JSON.stringify(login(NOW, { dead: true })), { mode: 0o600 }); const b = sha(tgt);
    fs.symlinkSync(tgt, credsOf(am, m));
    const r = await so(am, m, OAT); const again = (await am.syncOatFiles())[m];
    const door = am.list().accounts.find((a) => a.id === m).oatFile;
    ok(r.oatFile === 'write-failed' && again === 'write-failed' && gateOf(door) && door.code === 'symlink' && sha(tgt) === b && gateOf(fs.lstatSync(credsOf(am, m)).isSymbolicLink()) && !allArch(am, m).length && fs.readdirSync(real).length === 1, 'low ②: a .credentials.json that is itself a symlink is never archived or written through, and its row says so (write-failed · symlink), sweep after sweep', { r: r.oatFile, again, door });
    const d = am.createSubscription({ name: 'Dangling' }).id; const gone = path.join(real, 'never-there.json');
    put(am, d, login(NOW, { dead: true })); await so(am, d, OAT); // the shape is recorded (ours written) …
    fs.unlinkSync(credsOf(am, d)); fs.symlinkSync(gone, credsOf(am, d)); // … then the name becomes a dangling symlink
    const rd = { oatFile: (await am.syncOatFiles())[d] }; const doorD = am.list().accounts.find((a) => a.id === d).oatFile;
    ok(rd.oatFile === 'write-failed' && gateOf(doorD) && doorD.code === 'symlink' && !fs.existsSync(gone) && verdictOf(fs.lstatSync(credsOf(am, d)).isSymbolicLink()), 'low ②: …a DANGLING one too (the link-in\'s EEXIST is asked what is there): write-failed · symlink, no target created', { rd: rd.oatFile, door: doorD });
  }
  if (!MA5) ok(false, 'the real manage-agents chip module (§5) for the words');
  else {
    const row = (reason, code) => ({ id: 'sub-k', name: 'K', loginState: { state: 'oat-only', msLeft: 200 * DAY, refreshExpiresAt: NOW - H, oatValidUntil: NOW + 200 * DAY }, oatFile: { state: 'refused', reason, ...(code ? { code } : {}) } });
    const c1 = MA5.loginExpiryChipHtml(row('key-missing')), c2 = MA5.loginExpiryChipHtml(row('key-unreadable', 'EIO')), c3 = MA5.loginExpiryChipHtml(row('write-failed', 'symlink'));
    ok(gateOf(/the key file is missing — restore it from a backup/.test(c1)) && gateOf(/the key file could not be read \(EIO\) — nothing was replaced/.test(c2)) && verdictOf(/the credential file is a symlink — nothing written/.test(c3)), 'the row\'s chip (the real manage-agents module) says each: the key file is missing — restore it from a backup / could not be read (EIO) — nothing was replaced / the credential file is a symlink', { c1: c1.slice(0, 200), c2: c2.slice(0, 200), c3: c3.slice(0, 200) });
    const zh = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, ja = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
    const K8 = ['the key file is missing — restore it from a backup', 'the key file could not be read ({code}) — nothing was replaced', 'the credential file is a symlink — nothing written'];
    ok(zh[K8[0]] === '密钥文件丢失——恢复备份' && verdictOf(K8.every((k) => zh[k] && ja[k] && zh[k].includes('{code}') === k.includes('{code}') && ja[k].includes('{code}') === k.includes('{code}'))), 'zh says the brief\'s words 「密钥文件丢失——恢复备份」; every new door word has zh + ja with its placeholder');
  }
}

try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
console.log(`\ntest-oat-materialize: ${pass} passed, ${fail} failed · ${Date.now() - T0} ms`);
console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
