#!/usr/bin/env node
// A dead OAuth refresh token hides behind a HEALTHY-looking mount (2.368.6,
// owner's real OneDrive incident): the fuse dir cache keeps `ls` working while
// every file download fails "unauthenticated: Unauthenticated" — so the UI
// showed a fine mount whose every file open was EIO, the health sweep never
// probed the backend (_revocable said "my own Drive can't expire"), and even
// the probe's denied-regex had no phrasing for it. This suite pins the whole
// detection chain: OAuth-backed mounts get the backend probe (on a slow
// clock), the auth-death phrasings classify as denied, the health message
// names the fix, and the client's Re-authorize button matches it.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';   // FIRST (B-ba47): handed a home outside every temp root, this script runs on a temp home of its own before any of its code
import { verdictOf, gateOf } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
const P = MountManager.prototype;

// ── 1. which mounts count as OAuth-backed ──
{
  const is = (m) => P._oauthBacked.call({}, m);
  ok('onedrive is OAuth-backed', verdictOf(is({ type: 'onedrive' })));
  ok('drive is OAuth-backed', verdictOf(is({ type: 'drive' })));
  ok('generic cloud is OAuth-backed', verdictOf(is({ type: 'cloud' })));
  ok('legacy rclone record with an OAuth backend counts', verdictOf(is({ type: 'rclone', rcloneType: 'dropbox' })));
  ok('s3 is NOT (no token to die)', !is({ type: 's3' }) && !is({ type: 'rclone', rcloneType: 's3' }));
}

// ── 2. the incident shape: healthy mountpoint, dead token ──
const mk = (probeResults, readResults = []) => {
  const calls = [], readCalls = [];
  const self = {
    _revocable: P._revocable,
    _oauthBacked: P._oauthBacked,
    _accessErrorMsg: P._accessErrorMsg,
    _errors: new Map(),
    _probeBackendAccess: async (m) => { calls.push(m.id); return probeResults.shift() ?? 'ok'; },
    _probeBackendRead: async (m) => { readCalls.push(m.id); return readResults.shift() ?? 'ok'; },
    _probeMountpoint: async () => 'ok',
  };
  return { self, calls, readCalls, run: (m, health = 'ok') => P._accessErrorFor.call(self, m, '/mp', health) };
};
const OD = { id: 'od1', type: 'onedrive', origin: 'rclone-conf' };
{
  const { self, calls, run } = mk(['denied']);
  const msg = await run(OD, 'ok');
  ok('HEALTHY mountpoint + dead token ⇒ backend probe runs and surfaces the error', calls.length === 1 && verdictOf(/sign-in has expired|re-authorize/i.test(msg || '')));
  ok('the message names the FIX, not just the symptom', verdictOf(/re-authorize/i.test(msg || '')));
  self._errors.set('od1', msg);
  const again = await run(OD, 'ok');
  ok('while the auth error shows, every sweep re-probes (recovery must clear fast)', calls.length === 2);
  ok('…and a recovered token CLEARS the error', again === null);
}
{
  const { calls, run } = mk(['ok', 'ok']);
  await run(OD, 'ok');
  await run(OD, 'ok');
  ok('healthy + no error ⇒ the provider is probed ONCE, not on every 60s sweep (slow clock)', calls.length === 1);
}
{
  const { calls, run } = mk(['ok']);
  const r = await run({ id: 's31', type: 's3' }, 'ok');
  ok('a healthy non-OAuth mount never gets the backend probe', calls.length === 0 && r === null);
}
{
  const { calls, run } = mk(['denied']);
  const msg = await run(OD, 'error');
  ok('a failing mountpoint probes immediately regardless of the clock', calls.length === 1 && verdictOf(/re-authorize/i.test(msg || '')));
}

// ── 2a. 主开发 r10334 (the owner's word: the hub's own pressure down): THE TWO CLOCKS — MountManager.FRESH: the access check every
// 30 min, the read check every 60 min while they answer (both every sweep while an access or read error shows, the legs above). On a
// clock of the scene's own (the manager's _nowMs seam): +29 min neither; +31 the access only; +60 neither; +62 both. RED (a copy with
// the release's one 10-minute clock for both): the timeline moves
const timeline = async (proto) => {
  const calls = [], readCalls = [];
  let t = Date.UTC(2026, 11, 8, 12, 0, 0);
  const self = { _revocable: proto._revocable, _oauthBacked: proto._oauthBacked, _accessErrorMsg: proto._accessErrorMsg, _errors: new Map(), _nowMs: () => t,
    _probeBackendAccess: async (m) => { calls.push(m.id); return 'ok'; }, _probeBackendRead: async (m) => { readCalls.push(m.id); return 'ok'; }, _probeMountpoint: async () => 'ok' };
  const marks = [];
  for (const step of [0, 29, 2, 29, 2]) { t += step * 60e3; await proto._accessErrorFor.call(self, OD, '/mp', 'ok'); marks.push(`${calls.length}/${readCalls.length}`); }
  return marks.join(' ');
};
{
  ok('the two clocks are named constants: the access check 30 min, the read check 60 min', MountManager.FRESH.accessMs === 30 * 60e3 && MountManager.FRESH.readMs === 60 * 60e3);
  const T = await timeline(P);
  ok(`the clocks' timeline (access/read probes at 0, +29, +31, +60, +62 min): ${T} — the access check every 30 min, the read check every 60`, T === '1/1 1/1 2/1 2/1 3/2');
  const MC2 = mutantCopies('mount-oauth-clocks', REPO);
  const OLD = require(MC2.write('src/mounts.js', anchored(read('src/mounts.js'), 'static FRESH = Object.freeze({ accessMs: 30 * 60e3, readMs: 60 * 60e3 });', 'static FRESH = Object.freeze({ accessMs: 10 * 60e3, readMs: 10 * 60e3 });', 'the two clocks'), 'ten-min')).MountManager;
  const R = await timeline(OLD.prototype);
  ok(`RED (a copy with the release's one 10-minute clock for both): ${R} — the leg above sees it`, R !== T);
}

// ── 2d. 主开发 r10379 (A2's required follow): A CONNECT CHECKS AT ONCE, AND A SHOWING ERROR IS PROVEN AWAY — a press is attended,
// never counted against a timer: the connect road (MountManager.mount — the REAL one, its connect stubbed) starts both clocks afresh
// for that storage, so the first sweep after it checks, inside the 30 min window. RED (a copy whose mount() keeps the clocks): the
// sweep after the connect checks nothing. And the URGENT read: while «downloads are rejected» shows, the read check runs at EVERY
// sweep, inside its 60 min clock, and only a proven download clears the words; RED (a copy whose read condition drops «urgent»): the
// words clear with no download proven.
const connectScene = async (proto, via) => {
  const calls = [], readCalls = [];
  let t = Date.UTC(2026, 11, 8, 12, 0, 0);
  const self = { _revocable: proto._revocable, _oauthBacked: proto._oauthBacked, _accessErrorMsg: proto._accessErrorMsg, _freshAfresh: proto._freshAfresh, _errors: new Map(), _nowMs: () => t,
    _probeBackendAccess: async (m) => { calls.push(m.id); return 'ok'; }, _probeBackendRead: async (m) => { readCalls.push(m.id); return 'ok'; }, _probeMountpoint: async () => 'ok',
    _state: { mounts: [{ id: OD.id }] }, _notify: () => { }, _save: () => { }, _mountInner: async () => true };
  const marks = [];
  const sweep = async () => { await proto._accessErrorFor.call(self, OD, '/mp', 'ok'); marks.push(`${calls.length}/${readCalls.length}`); };
  await sweep(); t += 5 * 60e3; await sweep();
  await proto.mount.call(self, OD.id, ...(via ? [{ via }] : []));   // the person's Reconnect (no via), or an automatic connect, 6 min into the window
  t += 60e3; await sweep();
  return marks.join(' ');
};
const urgentScene = async (proto) => {
  const readCalls = [];
  const self = { _revocable: proto._revocable, _oauthBacked: proto._oauthBacked, _accessErrorMsg: proto._accessErrorMsg, _errors: new Map(), _nowMs: () => Date.UTC(2026, 11, 8, 12, 0, 0),
    _probeBackendAccess: async () => 'ok', _probeBackendRead: async () => (readCalls.push(1), readCalls.length === 1 ? 'denied' : 'ok'), _probeMountpoint: async () => 'ok' };
  const said = await proto._accessErrorFor.call(self, OD, '/mp', 'ok');
  self._errors.set(OD.id, said);
  const after = await proto._accessErrorFor.call(self, OD, '/mp', 'ok');   // the next sweep, inside the read clock
  return { said: /downloads are rejected/i.test(said || ''), reads: readCalls.length, cleared: after === null };
};
{
  const C = await connectScene(P);
  ok(`a connect starts both clocks afresh: access/read probes at 0, +5 min, then after a Reconnect at +6 min — ${C}`, C === '1/1 1/1 2/2');
  const MC4 = mutantCopies('mount-oauth-connect', REPO);
  const KEEP = require(MC4.write('src/mounts.js', anchored(read('src/mounts.js'), "    if (via === 'person') this._freshAfresh(id);\n", '', 'the connect road starts the clocks afresh'), 'keeps-clocks')).MountManager;
  const CR = await connectScene(KEEP.prototype);
  ok(`RED (a copy whose mount() keeps the clocks): ${CR} — the leg above sees it`, CR !== C);
  // r10407: AN AUTOMATIC CONNECT KEEPS THE CLOCKS — the sweep's reconnect, a parked mount's own try (and the boot's restore, via 'auto')
  const CA = await connectScene(P, 'auto'), CT = await connectScene(P, 'parkTry');
  ok(`an automatic connect inside the window keeps the clocks: the sweep after it checks nothing — auto ${CA}, a park's try ${CT}`, CA === '1/1 1/1 1/1' && CT === '1/1 1/1 1/1');
  const EVERY = require(MC4.write('src/mounts.js', anchored(read('src/mounts.js'), "    if (via === 'person') this._freshAfresh(id);\n", '    this._freshAfresh(id);\n', 'only a press restarts the clocks'), 'every-connect')).MountManager;   // stale-pins: kept (the copy restores d07ef13d6's every-connect line, as the RED)
  const CAR = await connectScene(EVERY.prototype, 'auto');
  ok(`RED (a copy where every connect restarts the clocks): an automatic connect is followed by both checks at once (${CAR}) — the leg above sees it`, CAR === '1/1 1/1 2/2');
  const U = await urgentScene(P);
  ok(`while «downloads are rejected» shows, the next sweep reads again inside its clock and a proven download clears it — ${JSON.stringify(U)}`, U.said && U.reads === 2 && U.cleared);
  const NOURG = require(MC4.write('src/mounts.js', anchored(read('src/mounts.js'), "if (acc === 'ok' && (urgent || now - lastRead >= MountManager.FRESH.readMs)) {", "if (acc === 'ok' && (now - lastRead >= MountManager.FRESH.readMs)) {", 'the urgent read'), 'no-urgent-read')).MountManager;
  const UR = await urgentScene(NOURG.prototype);
  ok(`RED (a copy whose read condition drops «urgent»): ${JSON.stringify(UR)} — the words cleared with no download proven, and the leg above sees it`, UR.reads === 1 && UR.cleared && !(UR.said && UR.reads === 2 && UR.cleared));
}

// ── 2e. 主开发 r10405 (the ten lines of r10379): A PROVIDER's RATE REFUSAL IS «limited», NEVER A SIGN-IN. The phrasings as rclone v1.69.3
// prints them, each provider's word from its own published page (Google Drive sends its rate as 403; the others 429 / 503 / 509).
const probeSelf = (answers) => { const q = [...answers]; return { _rcloneFor: () => ({ env: {}, remote: 'VS:' }), _rcloneFlagsReady: async () => { },
  _rcloneSupportsAcceptEncodingFlag: () => false, _adoptProbed: () => { }, _state: { mounts: [] }, _rcloneProbeRun: async () => q.shift() }; };
const refused = (stderr) => ({ started: true, code: 1, stdout: '', stderr });
const accessSays = (proto, stderr) => proto._probeBackendAccess.call(probeSelf([refused(stderr)]), { id: 'gd', type: 'drive' });
const readSays = (proto, stderr) => proto._probeBackendRead.call(probeSelf([{ started: true, code: 0, stdout: 'a.txt\n', stderr: '' }, refused(stderr)]), { id: 'gd', type: 'drive' });
const RATE_SAYS = ['googleapi: Error 403: User Rate Limit Exceeded, userRateLimitExceeded', 'googleapi: Error 403: Rate Limit Exceeded, rateLimitExceeded',
  'googleapi: Error 403: Daily Limit Exceeded, dailyLimitExceeded', 'googleapi: Error 403: Rate Limit Exceeded, sharingRateLimitExceeded',
  'activityLimitReached: throttledRequest: The app or user has been throttled.', 'TooManyRequests: Please retry again later.',
  'too_many_requests/...', 'Error "rate_limit_exceeded" (429): Request rate limit exceeded, please try again later', 'oauth2: cannot fetch token: 429 Too Many Requests'];
const DENIED_SAYS = ['googleapi: Error 401: Invalid Credentials, authError', 'googleapi: Error 403: The user does not have sufficient permissions for this file., insufficientFilePermissions',
  'accessDenied: The caller does not have permission to perform the action.', "couldn't fetch token: invalid_grant: maybe token expired? - try refreshing with \"rclone config reconnect VS:\""];
const ID_SAYS = 'directory not found: item 01ABC4031XYZ';   // its only «403» inside an id
const limitedScene = async (proto) => {
  let t = Date.UTC(2026, 11, 9, 0, 0, 0); const calls = []; const warns = [];
  const self = { _revocable: proto._revocable, _oauthBacked: proto._oauthBacked, _accessErrorMsg: proto._accessErrorMsg, _freshLimited: proto._freshLimited, _errors: new Map([[OD.id, 'its sign-in has expired — re-authorize it']]), _nowMs: () => t,
    _probeBackendAccess: async (m) => { calls.push(m.id); return 'limited'; }, _probeBackendRead: async () => 'ok', _probeMountpoint: async () => 'ok' };
  const w0 = console.warn; console.warn = (...a) => warns.push(a.join(' '));
  const said = [];
  try { for (const step of [0, 1, 29, 1]) { t += step * 60e3; said.push(await proto._accessErrorFor.call(self, OD, '/mp', 'ok')); } } finally { console.warn = w0; }
  return { calls: calls.length, said, kept: self._errors.get(OD.id), warns: warns.length };
};
{
  const R = await Promise.all(RATE_SAYS.map((x) => accessSays(P, x)));
  ok(`the access check reads each provider's rate refusal as «limited» (${RATE_SAYS.length}): ${R.join(' ')}`, R.every((v) => v === 'limited'));
  const D = await Promise.all(DENIED_SAYS.map((x) => accessSays(P, x)));
  ok(`…and a real refusal still as «denied» (Drive's 401 authError and 403 insufficientFilePermissions, Graph's 403 accessDenied, a refused refresh): ${D.join(' ')}`, D.every((v) => v === 'denied'));
  const I = await accessSays(P, ID_SAYS);
  ok(`…and a «403» inside an id is no refusal: ${I}`, I === 'unknown');
  const RR = await readSays(P, RATE_SAYS[0]), RD = await readSays(P, DENIED_SAYS[0]);
  ok(`the read check the same: a rate refusal «limited», a real one «denied» — ${RR} / ${RD}`, RR === 'limited' && RD === 'denied');
  const L = await limitedScene(P);
  ok(`a sign-in error SHOWING and the check answers «limited»: the words stay, no urgent road — the next check waits the access clock (checks at 0, +1, +30, +31 min: ${L.calls}), ONE journal line for the episode (${L.warns}) — ${JSON.stringify(L.said)}`,
    L.calls === 2 && L.said.every((x) => x === undefined) && /re-authorize/.test(L.kept || '') && L.warns === 1);
  const firstAcc = async (word) => P._accessErrorFor.call({ _revocable: P._revocable, _oauthBacked: P._oauthBacked, _accessErrorMsg: P._accessErrorMsg, _freshLimited: P._freshLimited, _errors: new Map(), _nowMs: () => Date.UTC(2026, 11, 9, 1, 0, 0),   // past the access clock: the first check runs
    _probeBackendAccess: async () => { firstCalls.push(word); return word; }, _probeBackendRead: async () => 'ok', _probeMountpoint: async () => 'ok' }, OD, '/mp', 'ok');
  const firstCalls = [];
  const FL = await firstAcc('limited'), FU = await firstAcc('unknown');
  ok(`a person's FIRST Connect whose first check answers «limited» shows what an unknown answer shows (${FL} / ${FU}: no banner, the row as its mountpoint answers) — never the sign-in words; both checks ran (${firstCalls.join(' ')})`, FL === FU && FL === null && firstCalls.join() === 'limited,unknown');
  const MC5 = mutantCopies('mount-oauth-rate', REPO);
  const NORATE = require(MC5.write('src/mounts.js', anchored(read('src/mounts.js'), "if (RATE_REFUSAL.test(s)) return 'limited';   // r10405: a provider's RATE refusal", "if (false) return 'limited';   // r10405: a provider's RATE refusal", 'the rate word first'), 'no-rate')).MountManager;
  const NR = await accessSays(NORATE.prototype, RATE_SAYS[0]);
  ok(`RED (a copy without the rate word first): Drive's 403 rate refusal reads «${NR}» — the sign-in words, and the leg above sees it`, NR === 'denied');
  const UNB = require(MC5.write('src/mounts.js', anchored(read('src/mounts.js'), "if (/\\b401\\b|\\b403\\b|Unauthorized|unauthenticated|invalid_grant|InvalidAuthenticationToken|AccessDenied|Access Denied|expired", "if (/401|403|Unauthorized|unauthenticated|invalid_grant|InvalidAuthenticationToken|AccessDenied|Access Denied|expired", 'the bounded numbers'), 'unbounded')).MountManager;   // stale-pins: kept (the copy restores the unbounded numbers, as the RED)
  const UI = await accessSays(UNB.prototype, ID_SAYS);
  ok(`RED (a copy with the bare numbers unbounded): an id's «403» reads «${UI}»`, UI === 'denied');
  const NOHOLD = require(MC5.write('src/mounts.js', anchored(read('src/mounts.js'), '      if (limitedAt != null && now - limitedAt < MountManager.FRESH.accessMs) return undefined;\n', '', 'the hold'), 'no-hold')).MountManager;
  const NH = await limitedScene(NOHOLD.prototype);
  ok(`RED (a copy without the hold): the urgent road checks at every sweep while the provider refuses (${NH.calls} checks)`, NH.calls > L.calls);
}

// ── 2b. the 2.368.8 refinement: listing fine ≠ reads fine ──
// The REAL incident passed `lsf` — token refresh, listings and uploads all
// worked while every download 401'd (pinned rclone 1.65.2 vs Microsoft's
// migrated consumer OneDrive). A list-only probe called this mount healthy.
{
  const { self, readCalls, run } = mk(['ok'], ['denied']);
  const msg = await run(OD, 'ok');
  ok('lsf-passing mount still gets a 1-byte READ probe', readCalls.length === 1);
  ok('download-denied while listing works ⇒ its own message (reconnect, NOT re-authorize)', gateOf(/downloads are rejected/i.test(msg || '')) && !/re-authorize/i.test(msg || ''));
  self._errors.set('od1', msg);
  const r2 = await run(OD, 'ok'); // read probe now returns 'ok' (default)
  ok('…and a recovered download clears it', r2 === null);
}
{
  const { readCalls, run } = mk(['ok'], ['ok']);
  const r = await run(OD, 'ok');
  ok('downloads fine ⇒ no error', r === null && readCalls.length === 1);
}

// ── 2c. the pin + self-heal (a pin bump must REACH existing installs) ──
{
  const { MountManager: MM } = require(path.join(REPO, 'src/mounts.js'));
  ok('rclone pin is v1.69.3 (1.65.2 fails migrated consumer OneDrive downloads; 1.69.x fixes it AND stays in the Cloudflare-STS-safe 1.63–1.69 range)', MM.RCLONE_PIN === 'v1.69.3');
  const src = read('src/mounts.js');
  ok('boot self-heal exists and only touches OUR data/bin install (PATH rclone is the user\'s)', verdictOf(/maybeUpgradePinnedRclone\(\)\s*{[\s\S]{0,200}if \(!fs\.existsSync\(local\)\)/.test(src)));
  // 2.368.9: the binary is untracked from git (a 60MB arch-specific blob in a
  // public repo, growing history on every pin bump; and a boot self-heal that
  // writes a TRACKED file is the dirty-tree-blocks-git-pull class). The update
  // pull therefore DELETES the copy old releases committed — boot must
  // reinstall when a mount needs rclone and the PATH has none.
  ok('the binary is gitignored (never tracked again)', gateOf(/^data\/bin\/rclone$/m.test(read('.gitignore'))) && verdictOf(/^data\/bin\/rclone-dl\.zip$/m.test(read('.gitignore'))));
  ok('a missing binary is reinstalled at boot when mounts need it (B-323e: asked of the starter; only a NO installs)', verdictOf(/if \(needsRclone\) this\.rcloneAvailable\(\)\.then\(\(has\) => \{[\s\S]{0,400}if \(has !== false\) return;[\s\S]{0,300}installRclone\(\)/.test(src)));
  ok('…and restore() wires it', verdictOf(/async restore\(\)\s*{\s*\n\s*this\.maybeUpgradePinnedRclone\(\)/.test(src)));
  ok('the read probe classifies the OAuth-death phrasings too', verdictOf(/_probeBackendRead[\s\S]{0,1600}\\b401\\b\|\\b403\\b\|Unauthorized\|unauthenticated\|invalid_grant/.test(src)));   // r10405: the bare numbers bounded
}

// ── 3. phrasing pins across the chain ──
{
  const src = read('src/mounts.js');
  ok("probe classifies rclone's OAuth-death phrasings as denied (unauthenticated / invalid_grant / InvalidAuthenticationToken)",
    verdictOf(/\\b401\\b\|\\b403\\b\|Unauthorized\|unauthenticated\|invalid_grant\|InvalidAuthenticationToken/.test(src)));   // r10405: the bare numbers bounded
  // 2.368.7 (same incident, second half): an EIO-wedged daemon SURVIVES
  // `fusermount -uz`, so the re-auth bounce stacked a fresh daemon on top of
  // the dead-token one and changed nothing (4 leaked daemons found on the
  // box). unmount() must not resolve until the daemon is GONE, and mount()
  // must never spawn onto a path a stale daemon still serves.
  ok('unmount() verifies the daemon died before resolving (kills survivors)',
    verdictOf(/ensureDaemonGone[\s\S]{0,400}_daemonAlive\(mp, \{ witness: false \}\)[\s\S]{0,200}_killMountDaemon\(mp\)/.test(src)));   // B-e783: the teardown road never waits on «can't tell»
  ok('…and every fuse unmount path goes through it (3 call sites: fusermount3/fusermount/umount -l)', (src.match(/ensureDaemonGone\(/g) || []).length >= 3);
  ok('mount() kills a stale daemon before spawning (never stack)',
    verdictOf(/stale daemon still on[\s\S]{0,200}_killMountDaemon\(mp\)/.test(src)));
  const sb = read('src/lib/sidebar-mounts.js');
  ok('the client Re-authorize button matches the new health message', verdictOf(/invalid_grant\|token expired\|couldn.t fetch token\|unauthenticated\|re-authorize/.test(sb)));
  // lane dc-mount-client: eligibility is the row's declared client.driveReauth cell, read by _isDriveBacked
  ok('…and OneDrive rows are eligible for it', gateOf(/\bdriveReauth: true\b/.test(read('src/mount-providers/onedrive.js'))) && verdictOf(/_isDriveBacked\(m\)\s*{[^}]*\.driveReauth\b/.test(sb)));
}

// ── 4. D2 (design-integrations-per-account §6): switching a Drive record's
// OAuth client IS a re-authorization — the new client lands on the record
// TOGETHER with the token minted under it (never a new client beside the old
// token: that was the silent edit, `invalid_client` at the next refresh), and
// the children bounce onto the new pair. A real MountManager in a scratch dir;
// mount/unmount stubbed (no rclone). ──
{
  const { scratch } = await import('./scratch.mjs');
  const dataDir = scratch('mount-client-switch');
  fs.rmSync(dataDir, { recursive: true, force: true }); fs.mkdirSync(dataDir, { recursive: true });
  try {
    const mm = new MountManager({ dataDir, broadcast: () => {} });
    const bounces = [];
    mm.isMounted = (m) => m.desired === 'mounted';
    mm.unmount = async (id) => { bounces.push('unmount:' + id); };
    mm.mount = async (id) => { bounces.push('mount:' + id); };
    const tok = (s) => JSON.stringify({ access_token: 'AT_' + s, refresh_token: 'RT_' + s, expiry: '2027-01-01T00:00:00Z' });
    const credId = mm.add({ type: 'drive', name: 'team-drive', token: tok('old'), clientPreset: 'acme' });
    await mm.convert(credId, 'credential'); // the login-only record its mount points resolve through
    const childId = mm.addChild(credId, { name: 'team-drive-docs', driveFolder: 'Docs' });
    mm._get(childId).desired = 'mounted';
    const rec = () => mm._get(credId);
    bounces.length = 0;
    await mm.applyDriveToken(credId, tok('lab'), { clientPreset: 'lab' });
    ok('D2 server: the switch writes the NEW preset and the token minted under it, together',
      rec().clientPreset === 'lab' && mm._dec(rec().tokenEnc) === tok('lab') && !rec().clientId);
    ok('D2 server: …and the children bounce onto the new pair (unmount + mount)',
      gateOf(bounces.includes('unmount:' + childId)) && verdictOf(bounces.includes('mount:' + childId)));
    await mm.applyDriveToken(credId, tok('custom'), { clientId: 'cid-2.apps.example.test', clientSecret: 'sec-2' });
    ok('D2 server: a switch to a custom client stores the id + the sealed secret and drops the preset (custom wins at resolve — a leftover preset would be dead weight)',
      rec().clientId === 'cid-2.apps.example.test' && mm._dec(rec().clientSecretEnc) === 'sec-2' && rec().clientPreset === null && mm._dec(rec().tokenEnc) === tok('custom'));
    ok('D2 server: …and the stored secret is sealed, never plain on the record', !JSON.stringify(rec()).includes('sec-2'));
    await mm.applyDriveToken(credId, tok('back'), { clientPreset: 'acme' });
    ok('D2 server: back to a preset CLEARS the custom id + secret (a leftover custom id would still win at resolve: the preset token under the custom client = invalid_client)',
      rec().clientPreset === 'acme' && !rec().clientId && !rec().clientSecretEnc);
    await mm.applyDriveToken(credId, tok('plain'));
    ok('D2 server: a plain re-authorize (no client) leaves the client alone', rec().clientPreset === 'acme' && mm._dec(rec().tokenEnc) === tok('plain'));
    let e1 = null; try { await mm.applyDriveToken(credId, tok('x'), { clientId: 'cid-3' }); } catch (e) { e1 = e; }
    ok('D2 server: a custom client without its secret is refused by name, the record untouched',
      gateOf(/secret/i.test(e1?.message || '')) && rec().clientPreset === 'acme' && mm._dec(rec().tokenEnc) === tok('plain'));
    const odId = mm.add({ type: 'onedrive', name: 'od', token: tok('od') });
    let e2 = null; try { await mm.applyDriveToken(odId, tok('od2'), { clientPreset: 'acme' }); } catch (e) { e2 = e; }
    ok('D2 server: a client switch on a non-Drive record is refused by name (the storage switch is Drive + Gmail; Gmail lands through its PATCH)',
      gateOf(/Google Drive/.test(e2?.message || '')) && mm._dec(mm._get(odId).tokenEnc) === tok('od'));
    // Gmail: the switch finishes through PATCH {clientPreset, token} — the
    // existing update() writes both in one save and restarts the sync
    const gmId = mm.add({ type: 'gmail', name: 'inbox', token: tok('gm'), clientPreset: 'acme' });
    mm._get(gmId).desired = 'mounted'; bounces.length = 0;
    await mm.update(gmId, { clientPreset: 'lab', token: tok('gm-lab') });
    ok('D2 server: a Gmail switch lands the preset + its token in ONE update, and the sync restarts',
      mm._get(gmId).clientPreset === 'lab' && mm._dec(mm._get(gmId).tokenEnc) === tok('gm-lab') && verdictOf(bounces.includes('mount:' + gmId)));
    const wiring = read('src/server/mounts-plugins-wiring.js');
    ok('D2 server: the drive-token route hands the body\'s `client` through', verdictOf(/applyDriveToken\(req\.params\.id, req\.body\?\.token, req\.body\?\.client\)/.test(wiring)));
    // integrations r1 (verifier finding 1): D2 held ONLY in the storage Edit
    // dialog — any other caller (a script, an older bundle, a plugin) could
    // PATCH {clientPreset} and re-point a record beside the token minted
    // under the old client. The server refuses it by name now; the client
    // lands WITH its token (drive-token {token, client} / Gmail PATCH
    // {clientPreset, token}).
    const drId = mm.add({ type: 'drive', name: 'dr-d2', token: tok('org1'), clientPreset: 'org1' });
    let e3 = null; try { await mm.update(drId, { clientPreset: 'org2' }); } catch (e) { e3 = e; }
    ok('D2 server: a bare PATCH {clientPreset} on a Drive record holding a token is REFUSED by name (client-change-needs-reauth), the record untouched',
      e3?.code === 'client-change-needs-reauth' && gateOf(/Re-authorize/.test(e3?.message || '')) && mm._get(drId).clientPreset === 'org1' && mm._dec(mm._get(drId).tokenEnc) === tok('org1'), e3 ? `${e3.code}: ${e3.message}` : 'no refusal');
    let e4 = null; try { await mm.update(drId, { clientId: 'cid-9.apps.example.test', clientSecret: 'sec-9' }); } catch (e) { e4 = e; }
    ok('D2 server: …and so is a bare switch to a custom client id (the custom id wins at resolve)',
      e4?.code === 'client-change-needs-reauth' && !mm._get(drId).clientId && !mm._get(drId).clientSecretEnc, e4 ? e4.code : 'no refusal');
    let e5 = null; try { await mm.update(drId, { clientPreset: 'org1', driveFolder: 'Docs' }); } catch (e) { e5 = e; }
    ok('D2 server: an UNCHANGED client beside other edits saves (no false refusal)', !e5 && mm._get(drId).driveFolder === 'Docs', e5?.message);
    let e5b = null; try { await mm.update(drId, { clientSecret: 'rotated-secret' }); } catch (e) { e5b = e; }
    ok('D2 server: a rotated secret alone is not a client switch (the secret is not the identity)', !e5b, e5b?.message);
    let e6 = null; try { await mm.update(drId, { clientPreset: 'org2', token: tok('org2-pasted') }); } catch (e) { e6 = e; }
    ok('D2 server: a client switch that carries its own token lands together (the user bringing their own)',
      !e6 && mm._get(drId).clientPreset === 'org2' && mm._dec(mm._get(drId).tokenEnc) === tok('org2-pasted'), e6?.message);
    let e7 = null; try { await mm.update(gmId, { clientPreset: 'acme' }); } catch (e) { e7 = e; }
    ok('D2 server: a bare Gmail PATCH {clientPreset} beside its token is refused by name too',
      e7?.code === 'client-change-needs-reauth' && mm._get(gmId).clientPreset === 'lab', e7 ? e7.code : 'no refusal');
    ok('D2 server: the PATCH route answers the refusal 409 with its code (never a 200 over a split record)',
      gateOf(/app\.patch\('\/api\/mounts\/:id'[\s\S]{0,400}e\.code === 'client-change-needs-reauth' \? 409/.test(wiring)) && verdictOf(/code: e\.code/.test(wiring.slice(wiring.indexOf("app.patch('/api/mounts/:id'"), wiring.indexOf("app.patch('/api/mounts/:id'") + 500))));
    // integrations r1 (verifier finding 2): drive-token {client:{}} was read
    // as "built-in" and wiped the record's preset beside a token minted
    // elsewhere — the client must NAME itself
    await mm.applyDriveToken(drId, tok('org2b'), { clientPreset: 'org2' });
    for (const [label, client] of [['{}', {}], ['{clientSecret} alone', { clientSecret: 'x' }], ['a bare string', 'org1']]) {
      let e8 = null; try { await mm.applyDriveToken(drId, tok('stray'), client); } catch (e) { e8 = e; }
      ok(`D2 server: drive-token with client ${label} is refused by name, the record's client and token untouched`,
        gateOf(/must name a preset/.test(e8?.message || '')) && mm._get(drId).clientPreset === 'org2' && mm._dec(mm._get(drId).tokenEnc) === tok('org2b'), e8?.message || `clientPreset now ${mm._get(drId).clientPreset}`);
    }
    await mm.applyDriveToken(drId, tok('builtin'), { clientPreset: '' });
    ok('D2 server: …while {clientPreset: ""} is the explicit built-in choice', mm._get(drId).clientPreset === null && !mm._get(drId).clientId && mm._dec(mm._get(drId).tokenEnc) === tok('builtin'));
  } finally { fs.rmSync(dataDir, { recursive: true, force: true }); }
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
