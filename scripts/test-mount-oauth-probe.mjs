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
import { anchored, scratchDir } from './scratch.mjs';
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
    _state: { mounts: [{ id: OD.id }] }, isMounted: () => false, _connectHeld: proto._connectHeld, _killedStanding: proto._killedStanding, pathOf: () => '/mp', _notify: () => { }, _save: () => { }, _mountInner: async () => true };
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
  const NOURG = require(MC4.write('src/mounts.js', anchored(read('src/mounts.js'), "if (access === 'ok' && (urgent || now - lastRead >= MountManager.FRESH.readMs)) {", "if (access === 'ok' && (now - lastRead >= MountManager.FRESH.readMs)) {", 'the urgent read'), 'no-urgent-read')).MountManager;
  const UR = await urgentScene(NOURG.prototype);
  ok(`RED (a copy whose read condition drops «urgent»): ${JSON.stringify(UR)} — the words cleared with no download proven, and the leg above sees it`, UR.reads === 1 && UR.cleared && !(UR.said && UR.reads === 2 && UR.cleared));
}

// ── 2e. 主开发 r10405 (the ten lines of r10379): A PROVIDER's RATE REFUSAL IS «limited», NEVER A SIGN-IN. The phrasings as rclone
// prints them (v1.69.3, read the same at v1.76.1), each provider's word from its own published page (Google Drive sends its rate as 403; the others 429 / 503 / 509).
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
  const NORATE = require(MC5.write('src/mounts.js', anchored(read('src/mounts.js'), "if (RATE_REFUSAL.test(said)) return 'limited';   // r10405: a provider's RATE refusal", "if (false) return 'limited';   // r10405: a provider's RATE refusal", 'the rate word first'), 'no-rate')).MountManager;
  const NR = await accessSays(NORATE.prototype, RATE_SAYS[0]);
  ok(`RED (a copy without the rate word first): Drive's 403 rate refusal reads «${NR}» — the sign-in words, and the leg above sees it`, NR === 'denied');
  const UNB = require(MC5.write('src/mounts.js', anchored(read('src/mounts.js'), "const ACCESS_DENIED = new RegExp(String.raw`${STATUS_AT('40[13]')}|", "const ACCESS_DENIED = new RegExp(String.raw`401|403|", 'the numbers as a status only'), 'unbounded')).MountManager;   // stale-pins: kept (the copy restores the unbounded numbers, as the RED)
  const UI = await accessSays(UNB.prototype, ID_SAYS);
  ok(`RED (a copy with the bare numbers unbounded): an id's «403» reads «${UI}»`, UI === 'denied');
  const NOHOLD = require(MC5.write('src/mounts.js', anchored(read('src/mounts.js'), '      const held = limitedAt != null && now - limitedAt < MountManager.FRESH.accessMs;\n', '      const held = false;\n', 'the hold'), 'no-hold')).MountManager;
  const NH = await limitedScene(NOHOLD.prototype);
  ok(`RED (a copy without the hold): the urgent road checks at every sweep while the provider refuses (${NH.calls} checks)`, NH.calls > L.calls);
}

// ── 2e'. 主开发 r15207 (the program's move to v1.76.1): ITS SHARED-CLIENT NOTICE. A Google Drive storage signed in through the program's own
// shared client says it before anything else, at every start of a command (lib/oauthutil SharedClientIDWarning, read at the tag; the words
// below are the vendor's, the time and the remote as the program writes them). It says «rate limited» and is no rate refusal, no denial and
// no cause: the checks read past it, and where a person reads a cause it is left out. NOT RUN HERE: the program itself
{
  const NOTE = "2026/12/22 06:00:00 NOTICE: VS: This remote uses rclone's shared Google Drive client_id, which will be heavily rate limited from 1st April 2027. Create your own client_id to avoid interruption: https://rclone.org/drive/#making-your-own-client-id";
  const after = (x) => `${NOTE}\n2026/12/22 06:00:01 CRITICAL: Failed to lsf with 2 errors: last error was: ${x}`;
  const alone = [await accessSays(P, NOTE), await readSays(P, NOTE)], den = [await accessSays(P, after(DENIED_SAYS[0])), await readSays(P, after(DENIED_SAYS[0]))], lim = [await accessSays(P, after(RATE_SAYS[0])), await readSays(P, after(RATE_SAYS[0]))];
  ok(`the shared-client notice alone is no verdict, before a denial it is «denied», before a rate refusal «limited» (access / read): ${[alone, den, lim].map((v) => v.join(' / ')).join(' · ')}`,
    alone.every((v) => v === 'unknown') && den.every((v) => v === 'denied') && lim.every((v) => v === 'limited'));

  // THE WORDS A PERSON READS: a start that died (the daemon's last lines), and the shared drives' list that failed (its first 300 characters)
  const CAUSE = "CRITICAL: Failed to create file system for \"VS:\": drive: failed when making oauth client: failed to refresh the sign-in";
  const died = async (proto, lines) => { const errors = new Map(); await proto._startSettled.call({ tailMountLog: (id, n) => lines.slice(-n), _errors: errors, _authRefused: proto._authRefused, unblockPath: () => { }, _notify: () => { } }, { id: 'gd' }, '/mp', 'died'); return errors.get('gd'); };
  const RUNS = "      execFile(this.rcloneBin(), ['backend', 'drives', 'VS:'], { env, timeout: 30000, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {\n";
  const HANDED = "      ((says, then) => then(new Error('exit 1'), '', says))(this.saysHere, (err, stdout, stderr) => {\n";   // the program's answer handed in, so no program is started
  const MC6 = mutantCopies('mount-oauth-note', REPO);
  const listed = (proto, says) => proto.listSharedDrives.call({ saysHere: says }, { token: '{"access_token":"x"}', clientId: 'none.example.test' }).then(() => 'a list', (e) => e.message);
  const HERE = require(MC6.write('src/mounts.js', anchored(read('src/mounts.js'), RUNS, HANDED, 'the shared drives\' run'), 'handed')).MountManager.prototype;
  const D1 = await died(P, [NOTE, CAUSE]), D2 = await died(P, [NOTE, 'one line', CAUSE]), D3 = await died(P, [NOTE]), S1 = await listed(HERE, `${NOTE}\n${CAUSE}\n`), S2 = await listed(HERE, `${NOTE}\n`);
  ok('a start that died says its cause, never the notice before it; the two last lines as before', D1 === CAUSE && D2 === `one line ${CAUSE}`, JSON.stringify([D1, D2]));
  ok('the shared drives\' list that failed says its cause, whole', S1 === CAUSE, S1);
  ok('…and with nothing but the notice said, the notice stays: never an empty cause', D3 === NOTE && S2 === NOTE.slice(0, 300), JSON.stringify([D3, S2]));
  const KEPT = require(MC6.write('src/mounts.js', anchored(anchored(read('src/mounts.js'), RUNS, HANDED, 'the shared drives\' run'), 'const rest = lines.filter((l) => !SHARED_CLIENT_LINE.test(l));', 'const rest = lines;', 'the notice left out'), 'note-kept')).MountManager.prototype;
  const K1 = await died(KEPT, [NOTE, CAUSE]), K2 = await listed(KEPT, `${NOTE}\n${CAUSE}\n`);
  ok('RED (a copy that keeps the notice): the start\'s words open with it, and the list\'s 300 characters end before the cause does', K1.startsWith(NOTE) && K2.startsWith(NOTE) && !K2.includes(CAUSE), JSON.stringify([K1, K2]));
}

// ── 2f. 主开发 r10551 (the rate refusal unit's short round, its two musts): THE ROW's VERDICT IS ONE PURE TABLE, WALKED WHOLE; THE
// PREDICATE READS THE PROVIDER's WORDS, NEVER A NAME A PERSON GAVE. REDS: this tip's two faults (a throttle at a mountpoint that cannot be
// listed left silent; the names read).
{
  const FV = MountManager.freshVerdict, ANS = ['skipped', 'ok', 'denied', 'limited', 'unknown'], SHOWS = ['none', 'signin', 'downloads', 'busy'], SAID = new Set(['signin', 'downloads', 'busy']);
  const rowsOf = () => { const rows = []; for (const lists of [true, false]) for (const shows of SHOWS) for (const access of ANS) for (const rd of (access === 'ok' ? ANS : ['skipped'])) for (const episode of [false, 'access', 'read']) rows.push({ lists, shows, access, read: rd, episode }); return rows; };
  const broken = (fv) => {
    const out = [];
    for (const x of rowsOf()) {
      const v = fv(x), limited = x.access === 'limited' || (x.access === 'ok' && x.read === 'limited'), at = `${JSON.stringify(x)} → ${JSON.stringify(v)}`;
      if (limited && v.words === 'signin' && x.shows !== 'signin') out.push(`«limited» brought the sign-in words: ${at}`);
      if (!x.lists && !SAID.has(v.words)) out.push(`a mountpoint that cannot be listed got silence (its waiting jobs told it is back): ${at}`);
      if (x.access === 'denied' && v.words !== 'signin') out.push(`«denied» without the sign-in words: ${at}`);
      if (limited && !(v.restart === 'both' && v.episode === (x.episode ? 'keep' : 'open'))) out.push(`«limited» left a check due before the access clock: ${at}`);
      const same = (k) => JSON.stringify(fv({ ...x, [k]: 'unknown' })) === JSON.stringify(fv({ ...x, [k]: 'skipped' }));
      if (!same('access') || (x.access === 'ok' && !same('read'))) out.push(`an «unknown» answer changed what shows: ${at}`);
      // r10601 (4): an episode closes where the check that holds it answers fine — the access check's at an access that answers (the read
      // not refusing: a storage with no file at its root never has a read that answers); the read's never without a read that answers
      if (x.episode === 'access' && x.access === 'ok' && x.read !== 'limited' && v.episode !== 'close') out.push(`an episode the access check holds stayed open at an access that answered fine: ${at}`);
      if (x.episode === 'read' && x.access === 'ok' && (x.read === 'skipped' || x.read === 'unknown') && v.episode !== 'keep') out.push(`an episode the read holds closed with no read that answered: ${at}`);
    }
    return out;
  };
  const ROWS = rowsOf().length, B = broken(FV);
  ok(`THE TABLE WALKED WHOLE: ${ROWS} rows (lists × shows × access × read × an episode: none, held by the access check, held by the read), each against the six laws — «limited» never brings the sign-in words; a mountpoint that cannot be listed never gets silence; «denied» always gives them; «limited» restarts both clocks; «unknown» changes nothing that shows; an episode closes where the check that holds it answers fine — ${B.length} broken`, ROWS === 216 && B.length === 0, B.slice(0, 3));
  const MC6 = mutantCopies('mount-oauth-table', REPO);
  const SILENT = require(MC6.write('src/mounts.js', anchored(read('src/mounts.js'), "  const words = stands !== 'none' ? (lists ? 'keep' : stands) : !lists ? 'busy' : 'clear';", "  const words = stands !== 'none' ? (lists ? 'keep' : stands) : !lists ? (limited ? 'keep' : 'busy') : 'clear';", 'the busy words at a mountpoint that cannot be listed'), 'silent')).MountManager;   // stale-pins: kept (the copy restores this tip's silence, as the RED)
  const BS = broken(SILENT.freshVerdict);
  ok(`RED (a copy that leaves a throttle at an unlistable mountpoint silent, this tip's fault): the walk names it — ${BS.length} rows, e.g. ${String(BS[0]).slice(0, 120)}`, BS.length > 0 && BS.every((b) => /silence/.test(b)));

  // THE MANAGER CALLS IT: a throttle at a mountpoint that cannot be listed says the busy words — at the first check, while the episode
  // holds, at the next check — never the sign-in words, never nothing (a string: the waiting jobs are not told it is back)
  const m1 = async (proto) => {
    let t = Date.UTC(2026, 11, 9, 2, 0, 0); const calls = [];
    const self = { _revocable: proto._revocable, _oauthBacked: proto._oauthBacked, _accessErrorMsg: proto._accessErrorMsg, _errors: new Map(), _nowMs: () => t,
      _probeBackendAccess: async () => { calls.push(1); return 'limited'; }, _probeBackendRead: async () => 'ok', _probeMountpoint: async () => 'error' };
    const said = [], w0 = console.warn; console.warn = () => { };
    try { for (const step of [0, 1, 30]) { t += step * 60e3; const v = await proto._accessErrorFor.call(self, OD, '/mp', 'error'); said.push(v); if (typeof v === 'string') self._errors.set(OD.id, v); } } finally { console.warn = w0; }
    return { said, calls: calls.length };
  };
  const M1 = await m1(P), M1R = await m1(SILENT.prototype);
  ok(`a throttle at a mountpoint that cannot be listed: the busy words at the first check, while the episode holds, and at the next (checks ${M1.calls}) — never the sign-in words, never nothing: ${M1.said.map((x) => String(x).slice(0, 40)).join(' · ')}`,
    M1.said.every((x) => typeof x === 'string' && /couldn.t be listed/.test(x) && !/re-authorize/.test(x)) && M1.calls === 2);
  ok(`RED (the silent copy): the first check leaves the row silent (${String(M1R.said[0])}) — its waiting jobs would be told it is back`, M1R.said[0] === undefined || M1R.said[0] === null);

  // THE PREDICATE ON BUILT OUTPUTS: each provider's refusal and each real denial, the storage's path and the read target built from EVERY
  // word and number of both rules — the verdict is the refusal's own, whatever the name
  const probeSelfR = (remote, answers) => { const q = [...answers]; return { _rcloneFor: () => ({ env: {}, remote }), _rcloneFlagsReady: async () => { },
    _rcloneSupportsAcceptEncodingFlag: () => false, _adoptProbed: () => { }, _state: { mounts: [] }, _rcloneProbeRun: async () => q.shift() }; };
  const WORDS_OF_RULES = ['userRateLimitExceeded', 'rateLimitExceeded', 'dailyLimitExceeded', 'sharingRateLimitExceeded', 'activityLimitReached', 'throttledRequest', 'TooManyRequests', 'too_many_requests', 'too_many_write_operations', 'rate_limit_exceeded', 'Rate Limit Exceeded', 'Too Many Requests', '429', '401', '403',
    'Unauthorized', 'unauthenticated', 'invalid_grant', 'InvalidAuthenticationToken', 'AccessDenied', 'Access Denied', 'expired', 'Forbidden', 'SignatureDoesNotMatch', 'InvalidAccessKeyId', 'no longer valid'];
  const NAMES = WORDS_OF_RULES.flatMap((w) => [w, `Project ${w}`, `Error ${w}`, `(${w})`, `${w} Unauthorized`, `Re: Error ${w} notice`, `Re: (${w})`]);   // r10601 (2): the last two hold a colon
  const PHRASES = [...RATE_SAYS.map((x) => [x, 'limited']), ...DENIED_SAYS.map((x) => [x, 'denied']), ['error listing: connection reset by peer', 'unknown']];
  const stamp = '2026/12/09 05:00:00';
  const accessBuilt = (proto, name, phrase) => proto._probeBackendAccess.call(probeSelfR(`VS:${name}`, [refused(`${stamp} ERROR : ${name}: error listing: ${phrase}\n${stamp} CRITICAL: Failed to create file system for "VS:${name}": failed to get root: ${phrase}\n`)]), { id: 'gd', type: 'drive' });
  const readBuilt = (proto, name, phrase) => proto._probeBackendRead.call(probeSelfR(`VS:${name}`, [{ started: true, code: 0, stdout: `${name}.pdf\n`, stderr: '' }, refused(`${stamp} ERROR : ${name}.pdf: Failed to open: ${phrase}\n${stamp} Failed to cat with 1 errors: last error was: ${phrase}\n`)]), { id: 'gd', type: 'drive' });
  const builtWalk = async (proto) => {
    const wrong = []; let n = 0;
    for (const [phrase, own] of PHRASES) for (const name of NAMES) {
      n += 2;
      const a = await accessBuilt(proto, name, phrase), r = await readBuilt(proto, name, phrase);
      if (a !== own) wrong.push(`access «${name}» / «${phrase.slice(0, 40)}»: ${a} (its own: ${own})`);
      if (r !== own) wrong.push(`read «${name}.pdf» / «${phrase.slice(0, 40)}»: ${r} (its own: ${own})`);
    }
    return { n, wrong };
  };
  const BW = await builtWalk(P);
  ok(`THE PREDICATE ON BUILT OUTPUTS: ${PHRASES.length} phrasings × ${NAMES.length} names (every word and number of both rules, in a path and a file name; two forms holding a colon) × both checks = ${BW.n} outputs — the verdict is the refusal's own, whatever the name (${BW.wrong.length} wrong)`, BW.n > 5000 && BW.wrong.length === 0, BW.wrong.slice(0, 3));
  const READS_NAMES = require(MC6.write('src/mounts.js', anchored(anchored(read('src/mounts.js'), "function providerWords(out, names = [], objects = []) {\n  let t = String(out || '');", "function providerWords(out, names = [], objects = []) {\n  return String(out || '');\n  let t = String(out || '');", 'the names cut'), "|Rate Limit Exceeded|Too Many Requests|${STATUS_AT('429')}`", "|Rate Limit Exceeded|Too Many Requests|\\b429\\b`", 'the number as a status'), 'reads-names')).MountManager;   // stale-pins: kept (the copy restores this tip's predicate, as the RED)
  const BWR = await builtWalk(READS_NAMES.prototype);
  const deadRead = BWR.wrong.filter((x) => /its own: denied/.test(x) && /: limited/.test(x));
  ok(`RED (a copy with this tip's predicate: the whole output judged, a bare 429): a DEAD sign-in reads «limited» for a name like «Project 429» (${deadRead.length} outputs, e.g. ${String(deadRead[0]).slice(0, 110)})`, deadRead.length > 0);
  // r10601 (2): the object a check opened cut as an exact copy where a log line names it — RED: a copy without it (b3ebc3d68's cut, which
  // ends at the first «: »): a first file «Re: (429).pdf» leaves «(429)» in the judged text, and a dead download reads «limited»
  const NO_OBJECT = require(MC6.write('src/mounts.js', anchored(read('src/mounts.js'), "  for (const o of objects) if (o) t = t.replace(", "  for (const o of []) if (o) t = t.replace(", 'the object cut'), 'no-object-cut')).MountManager;
  const BWO = await builtWalk(NO_OBJECT.prototype);
  const colonRead = BWO.wrong.filter((x) => /^read «Re: /.test(x));
  ok(`RED (a copy without the object cut): a name holding a colon and a status number decides the verdict — ${BWO.wrong.length} outputs, ${colonRead.length} of them the read check's (e.g. ${String(colonRead[0]).slice(0, 110)})`, colonRead.length > 0 && BWO.wrong.every((x) => /«Re: /.test(x)));

  // A PERSON's CONNECT INSIDE AN EPISODE CHECKS AT ONCE (its red: the episode not forgotten)
  const connectInEpisode = async (proto) => {
    let t = Date.UTC(2026, 11, 9, 3, 0, 0); const calls = [];
    const self = { _revocable: proto._revocable, _oauthBacked: proto._oauthBacked, _accessErrorMsg: proto._accessErrorMsg, _freshAfresh: proto._freshAfresh, _errors: new Map(), _nowMs: () => t,
      _probeBackendAccess: async () => { calls.push(1); return calls.length === 1 ? 'limited' : 'ok'; }, _probeBackendRead: async () => 'ok', _probeMountpoint: async () => 'ok',
      _state: { mounts: [{ id: OD.id }] }, isMounted: () => false, _connectHeld: proto._connectHeld, _killedStanding: proto._killedStanding, pathOf: () => '/mp', _notify: () => { }, _save: () => { }, _mountInner: async () => true };
    const w0 = console.warn; console.warn = () => { };
    try {
      await proto._accessErrorFor.call(self, OD, '/mp', 'ok');   // «limited»: the episode opens
      t += 60e3; await proto.mount.call(self, OD.id);   // the person's Connect, a minute into it
      t += 60e3; await proto._accessErrorFor.call(self, OD, '/mp', 'ok');   // the first sweep after it
    } finally { console.warn = w0; }
    return calls.length;
  };
  const CE = await connectInEpisode(P);
  const KEEPS = require(MC6.write('src/mounts.js', anchored(read('src/mounts.js'), ' this._oauthLimited?.delete(id); }\n', ' }\n', 'the connect forgets the episode'), 'keeps-episode')).MountManager;
  const CER = await connectInEpisode(KEEPS.prototype);
  ok(`a person's Connect inside an episode checks at once (${CE} checks: the «limited» one and the one after the press); RED (a copy whose connect keeps the episode): ${CER}`, CE === 2 && CER === 1);

  // ONE JOURNAL LINE AN EPISODE when only downloads are throttled (the access answering, the read refused by the rate) — over two hours
  const onlyReads = async () => {
    let t = Date.UTC(2026, 11, 9, 4, 0, 0); const warns = [];
    const self = { _revocable: P._revocable, _oauthBacked: P._oauthBacked, _accessErrorMsg: P._accessErrorMsg, _errors: new Map(), _nowMs: () => t,
      _probeBackendAccess: async () => 'ok', _probeBackendRead: async () => 'limited', _probeMountpoint: async () => 'ok' };
    const w0 = console.warn; console.warn = (...a) => warns.push(a.join(' '));
    try { for (const step of [0, 30, 30, 30, 30]) { t += step * 60e3; await P._accessErrorFor.call(self, OD, '/mp', 'ok'); } } finally { console.warn = w0; }
    return warns.length;
  };
  const OR = await onlyReads();
  ok(`downloads alone throttled for two hours (the access answering, every read refused by the rate): ONE journal line for the episode (${OR})`, OR === 1);

  // THE MAPS FORGET A REMOVED STORAGE — r10601 (1): AFTER THE TWO REFUSALS (a refused removal keeps its clocks and its episode); THE
  // REVOCABLE ROAD HOLDS TOO (a throttle leads to fewer asks)
  const removing = async (proto, rec) => {
    const self = { _oauthProbeAt: new Map([['od9', 1]]), _oauthReadAt: new Map([['od9', 1]]), _oauthLimited: new Map([['od9', 1]]), _oauthLimitedRead: new Set(['od9']), _freshAfresh: proto._freshAfresh,
      _get: () => rec, _kindOf: () => rec.kind || 'storage', _childrenOf: () => rec.children || [], pathOf: () => { throw new Error('stop here'); } };
    await proto.remove.call(self, 'od9').catch(() => { });
    return ['_oauthProbeAt', '_oauthReadAt', '_oauthLimited', '_oauthLimitedRead'].filter((k) => self[k].has('od9')).length;
  };
  const RM = [await removing(P, { id: 'od9' }), await removing(P, { id: 'od9', origin: 'my-storage' }), await removing(P, { id: 'od9', kind: 'credential', children: [{ id: 'c1' }] })];
  ok(`a removed storage: its two clocks, its episode and the episode's holder are forgotten; a REFUSED removal (a storage the deployment provisions, a credential with mount points under it) keeps all four (kept: ${RM.join(' · ')})`, RM.join() === '0,4,4');
  const FORGETS_FIRST = require(MC6.write('src/mounts.js', anchored(read('src/mounts.js'), "  async remove(id) {\n    const m = this._get(id);\n", "  async remove(id) {\n    this._freshAfresh(id);\n    const m = this._get(id);\n", 'the forget after the refusals'), 'forgets-first')).MountManager;   // stale-pins: kept (the copy restores b3ebc3d68's forget first, as the RED)
  const RMR = [await removing(FORGETS_FIRST.prototype, { id: 'od9', origin: 'my-storage' }), await removing(FORGETS_FIRST.prototype, { id: 'od9', kind: 'credential', children: [{ id: 'c1' }] })];
  ok(`RED (a copy that forgets first, b3ebc3d68's order): the refused removals forget them (kept: ${RMR.join(' · ')}) — the next sweep would ask at once, mid-throttle`, RMR.join() === '0,0');
  const rev = async () => {
    let t = Date.UTC(2026, 11, 9, 5, 0, 0); const calls = [];
    const self = { _revocable: () => true, _accessErrorMsg: P._accessErrorMsg, _freshHeld: P._freshHeld, _freshLimited: P._freshLimited, _errors: new Map(), _nowMs: () => t, _oauthBacked: P._oauthBacked,
      _probeBackendAccess: async () => { calls.push(1); return 'limited'; } };
    const w0 = console.warn; console.warn = () => { };
    try { for (const step of [0, 1, 1]) { t += step * 60e3; await P._accessErrorFor.call(self, { id: 'imp1', origin: 'imported', type: 's3' }, '/mp', 'ok'); } } finally { console.warn = w0; }
    return calls.length;
  };
  const RV = await rev();
  ok(`an imported (revocable) storage refused by the rate: its checks hold too — 1 ask over three sweeps (${RV}), where every sweep asked before`, RV === 1);

  // r10601 (3): THE REVOCABLE ROAD AT A MOUNTPOINT THAT CANNOT BE LISTED says what the table says there — the busy words, at the refusal
  // and while the episode holds, never nothing (its waiting jobs are not told it is back). RED: b3ebc3d68's road (nothing)
  const revUnlisted = async (proto) => {
    let t = Date.UTC(2026, 11, 9, 6, 0, 0); const calls = [];
    const self = { _revocable: () => true, _accessErrorMsg: proto._accessErrorMsg, _freshHeld: proto._freshHeld, _freshLimited: proto._freshLimited, _errors: new Map(), _nowMs: () => t, _oauthBacked: proto._oauthBacked,
      _probeBackendAccess: async () => { calls.push(1); return 'limited'; } };
    const said = [], w0 = console.warn; console.warn = () => { };
    try { for (const step of [0, 1, 30]) { t += step * 60e3; const v = await proto._accessErrorFor.call(self, { id: 'imp2', origin: 'imported', type: 's3' }, '/mp', 'error'); said.push(v); if (typeof v === 'string') self._errors.set('imp2', v); } } finally { console.warn = w0; }
    return { said, calls: calls.length };
  };
  const RU = await revUnlisted(P);
  ok(`an imported share refused by the rate at a mountpoint that cannot be listed: the busy words at the refusal, while the episode holds, and at the next (asks ${RU.calls}): ${RU.said.map((x) => String(x).slice(0, 40)).join(' · ')}`,
    RU.calls === 2 && RU.said.every((x) => typeof x === 'string' && /couldn.t be listed/.test(x)));
  const REV_SILENT = require(MC6.write('src/mounts.js', anchored(read('src/mounts.js'), "      const unlisted = () => (health === 'error' ? this._errors?.get(m.id) || LIST_FAILED : undefined);", "      const unlisted = () => undefined;", 'the revocable road unlisted'), 'rev-silent')).MountManager;
  const RUR = await revUnlisted(REV_SILENT.prototype);
  ok(`RED (b3ebc3d68's revocable road): the refusal leaves the row silent (${String(RUR.said[0])}) — its waiting jobs would be told it is back`, RUR.said.every((x) => x === undefined));

  // r10601 (4): A STORAGE WITH NO FILE AT ITS ROOT (its read check never answers): an episode the access check's refusal opened closes at an
  // access that answers fine, so a later throttle gets its own journal line. RED: b3ebc3d68's table (an episode closed only by a read that
  // answers): one line, the episode open for good
  const noRootFile = async (proto) => {
    let t = Date.UTC(2026, 11, 9, 7, 0, 0); const warns = [], acc = ['limited', 'ok', 'ok', 'limited', 'ok'];
    const self = { _revocable: proto._revocable, _oauthBacked: proto._oauthBacked, _accessErrorMsg: proto._accessErrorMsg, _errors: new Map(), _nowMs: () => t,
      _probeBackendAccess: async () => acc.shift() || 'ok', _probeBackendRead: async () => 'unknown', _probeMountpoint: async () => 'ok' };
    const w0 = console.warn; console.warn = (...a) => warns.push(a.join(' '));
    try { for (const step of [0, 30, 30, 30, 30]) { t += step * 60e3; await proto._accessErrorFor.call(self, OD, '/mp', 'ok'); } } finally { console.warn = w0; }
    return { lines: warns.length, open: !!self._oauthLimited?.has(OD.id) };
  };
  const NF = await noRootFile(P);
  const EP_READ_ONLY = require(MC6.write('src/mounts.js', anchored(read('src/mounts.js'), "  const ep = a === 'denied' || r === 'ok' || r === 'denied' || (episode && a === 'ok' && by === 'access') ? 'close'", "  const ep = a === 'denied' || r === 'ok' || r === 'denied' ? 'close'", 'the access-held episode closes'), 'ep-read-only')).MountManager;   // stale-pins: kept (the copy restores b3ebc3d68's episode rule, as the RED)
  const NFR = await noRootFile(EP_READ_ONLY.prototype), BE = broken(EP_READ_ONLY.freshVerdict);
  ok(`a storage with no file at its root, throttled twice over two hours (the access refused, answering, answering, refused, answering; every read «unknown»): ${NF.lines} journal lines, the episode ${NF.open ? 'open' : 'closed'} at the end`, NF.lines === 2 && !NF.open);
  ok(`RED (b3ebc3d68's table): ${NFR.lines} line, the episode ${NFR.open ? 'open' : 'closed'} for good — and the walk names it (${BE.length} rows, e.g. ${String(BE[0]).slice(0, 100)})`, NFR.lines === 1 && NFR.open && BE.length > 0 && BE.every((b) => /stayed open/.test(b)));

  // 主开发 r10955 — THE HUNG-LISTING ROAD's HOLD WHILE AN EPISODE HOLDS (r10551; the owner's decision of 2026-12-09, «A»): inside the
  // thirty minutes after the provider's rate refusal a listing that hangs asks the provider nothing (the road's fresh ask held: «skipped»),
  // the wedge chain does not advance and nothing is disconnected; past the thirty minutes the same hang is asked about and counts again:
  // strike one, then the wedge's teardown. A REAL MountManager in a scratch dir over the REAL liveness road (_probeLiveness →
  // _livenessApply); the listing, the daemon's door and the provider are stand-ins (no rclone, no socket), the teardown's own acts counted.
  // RED: the direct ask put back (the road asking the provider itself, as before r10551): asked inside the episode, the chain counts, the
  // mount is disconnected inside the thirty minutes
  const hungInEpisode = async (MMx, tag) => {
    const { scratch } = await import('./scratch.mjs');
    const dataDir = scratch(`mount-oauth-hold-${tag}`);
    fs.rmSync(dataDir, { recursive: true, force: true }); fs.mkdirSync(dataDir, { recursive: true });
    const T0 = Date.UTC(2026, 11, 9, 9, 0, 0), n = { asks: 0, unmounts: 0, kills: 0, parks: 0 }, seen = [];
    let t = T0;
    const mm = new MMx({ dataDir, broadcast: () => {} });
    mm._clockNow = () => t; mm.isMounted = () => true; mm._daemonPids = async () => []; mm._kindOf = () => 'mount';
    mm._probeMountpoint = async (mp, ms, verb) => verb === 'attr' ? { health: 'ok', ms: 4 } : { health: 'hung', ms };   // the root answers, the listing hangs
    mm._rcStacks = async () => ({ ok: false, error: 'no control socket: a stand-in', ms: 0 });   // no door, no pacer: never the daemon's own «limited»
    mm._probeBackendAccess = async () => { n.asks++; return 'ok'; };   // the provider, when asked, answers
    mm._wedgeStrikeOne = async () => true; mm._wedgeEvidence = async () => null;
    mm.unmount = async () => { n.unmounts++; }; mm._killMountDaemon = async () => { n.kills++; return []; }; mm._park = () => { n.parks++; };
    const rec = { id: OD.id, name: 'OneDrive', type: 'onedrive', desired: 'mounted', customPath: path.join(dataDir, 'mnt', 'od') };
    mm._state.mounts.push(rec);
    const w0 = console.warn; console.warn = () => { };
    try {
      mm._freshLimited(rec, T0);   // the episode opens: a fresh check refused by the provider's rate (r10405)
      for (const min of [1, 5, 10, 20, 29, 31, 32]) {
        t = T0 + min * 60e3;
        const asks0 = n.asks, down0 = n.unmounts + n.kills, v = await mm._probeLiveness(rec, mm.pathOf(rec));
        seen.push({ min, asked: n.asks - asks0, verdict: v.verdict, wedged: mm._liveness?.get(rec.id)?.state?.wedged ?? 0, teardown: !!v.teardown, down: n.unmounts + n.kills - down0 });
      }
    } finally { console.warn = w0; fs.rmSync(dataDir, { recursive: true, force: true }); }
    const inside = seen.filter((s) => s.min < 30), after = seen.filter((s) => s.min > 30);
    return { seen, inside, after, n, said: seen.map((s) => `${s.min} min: ${s.verdict}${s.asked ? ' (asked)' : ''} wedged ${s.wedged}${s.down ? ' DISCONNECTED' : ''}`).join(' · ') };
  };
  const HE = await hungInEpisode(MountManager, 'held');
  ok(`a listing that hangs while an episode holds: the provider never asked, the wedge count stays 0, nothing disconnected, for the thirty minutes — ${HE.said}`,
    HE.inside.length === 5 && HE.inside.every((s) => s.asked === 0 && s.verdict === 'slow' && s.wedged === 0 && !s.teardown && s.down === 0));
  ok(`…and past the thirty minutes the same hang counts again: asked, strike one, then the wedge's teardown (the mount disconnected and parked: ${HE.n.unmounts} unmount, ${HE.n.kills} kill, ${HE.n.parks} park)`,
    HE.after.length === 2 && HE.after.every((s) => s.asked === 1) && HE.after[0].verdict === 'slow' && HE.after[0].wedged === 1 && !HE.after[0].teardown
      && HE.after[1].verdict === 'wedged' && HE.after[1].teardown && HE.after[1].down === 2 && HE.n.unmounts === 1 && HE.n.kills === 1 && HE.n.parks === 1);
  const DIRECT = require(MC6.write('src/mounts.js', anchored(read('src/mounts.js'), '        const said = await this._freshAsk(m);', '        const said = await this._probeBackendAccess(m);', 'the hung-listing road asks the provider itself'), 'direct-ask')).MountManager;   // stale-pins: kept (the copy puts back the road's direct ask, as the RED)
  const HD = await hungInEpisode(DIRECT, 'direct');
  ok(`RED (the direct ask put back): inside the thirty minutes the provider asked ${HD.inside.filter((s) => s.asked).length} times, the chain counted and the mount was disconnected — ${HD.said}`,
    HD.inside.some((s) => s.asked > 0) && HD.inside.some((s) => s.wedged > 0) && HD.inside.some((s) => s.teardown && s.down > 0));
}

// ── 2g. 主开发 r15278: GOOGLE REFUSED THE CLIENT, NOT THE SIGN-IN. «deleted_client» (rclone adds «maybe token expired?») was told as an expired
// sign-in, and its button asked the same client again; «invalid_client» matched no word, the row stayed green. Both get ONE sentence of
// their own that names the way out; no Re-authorize button, no reconnect by itself. RED: a copy without the rule
{
  const SAYS = require(path.join(REPO, 'src/mount-error-words.js')).WORDS.google_client_refused;
  const OWN = "if you're using your own client id/secret, make sure they're properly set up following the docs", AGAIN = 'maybe token expired? - try refreshing with "rclone config reconnect VS:"';
  const said = (word, hint, name = '') => `2026/12/22 05:00:00 CRITICAL: Failed to create file system for "VS:${name}": couldn't find root directory ID: Get "…": couldn't fetch token: ${word}: ${hint}\n`;
  const DELETED = said('deleted_client', AGAIN), INVALID = said('invalid_client', OWN), OTHERS = said('unauthorized_client', OWN), DEAD = said('invalid_grant', AGAIN);
  const GD = { id: 'gd1', type: 'drive' }, RAW = { id: 'gd2', type: 'rclone', rcloneType: 'drive' };
  const calm = async (fn) => { const w0 = console.warn, lines = []; console.warn = (...a) => lines.push(a.join(' ')); try { return { v: await fn(), lines }; } finally { console.warn = w0; } };
  // the real check over a stand-in for the program's run: null = it answered; each sweep's words are the row's, as the sweep keeps them
  const sweeps = async (proto, m, outs, remote = 'VS:') => {
    const q = [...outs], rows = [];
    const self = { _revocable: () => false, _oauthBacked: () => true, _accessErrorMsg: proto._accessErrorMsg, _probeBackendAccess: proto._probeBackendAccess, _errors: new Map(), _nowMs: () => Date.UTC(2026, 11, 22, 5, 0, 0),
      _rcloneFor: () => ({ env: {}, remote }), _rcloneFlagsReady: async () => { }, _adoptProbed: () => { }, _state: { mounts: [] }, _probeBackendRead: async () => 'ok', _probeMountpoint: async () => 'ok',
      _rcloneProbeRun: async () => { const o = q.shift(); return o === null ? { started: true, code: 0, stdout: 'a.txt\n', stderr: '' } : refused(o); } };
    const r = await calm(async () => { for (const _o of outs) { self._oauthProbeAt?.clear(); const w = await proto._accessErrorFor.call(self, m, '/mp', 'ok'); if (typeof w === 'string') self._errors.set(m.id, w); else if (w === null) self._errors.delete(m.id); rows.push(self._errors.get(m.id) || ''); } });
    return { rows, lines: r.lines };
  };
  const signin = (x) => /sign-in has expired/.test(x) && /re-authorize/.test(x);
  const A = await sweeps(P, GD, [DELETED, DELETED, null]), B = await sweeps(P, GD, [INVALID]), R = await sweeps(P, RAW, [DELETED]);
  ok(`a client Google no longer takes: «deleted_client» and «invalid_client» give the row its own sentence, a raw record over the same backend too; one journal line while it lasts (${A.lines.length}); gone when the client works again — ${A.rows[0]}`,
    A.rows[0] === SAYS && A.rows[1] === SAYS && A.rows[2] === '' && B.rows[0] === SAYS && R.rows[0] === SAYS && A.lines.length === 1 && A.lines[0].includes('deleted_client') && !/re-authorize/i.test(SAYS));
  const C = await sweeps(P, GD, [DEAD, DELETED, DEAD]), O = await sweeps(P, GD, [OTHERS]), V = await sweeps(P, { id: 'od2', type: 'onedrive' }, [INVALID]);
  ok('a dead sign-in keeps its words, and a refusal of another kind is worded when it comes (sign-in, client, sign-in); a sign-in made with another client (unauthorized_client) is still cured by Re-authorize; another vendor\'s row never names Google',
    signin(C.rows[0]) && C.rows[1] === SAYS && signin(C.rows[2]) && signin(O.rows[0]) && V.rows[0] === '', JSON.stringify([C.rows, O.rows, V.rows]));
  const N = await sweeps(P, GD, [said('invalid_grant', AGAIN, 'invalid_client')], 'VS:invalid_client');
  ok('a folder named «invalid_client» is no refusal of the client: the sign-in words', signin(N.rows[0]), N.rows[0]);

  // A START that ends on it: the row says the sentence under its code, never the program's «maybe token expired?»; another failure stays the program's own words
  const start = async (proto, tail) => {
    const self = { _errors: new Map(), _state: { mounts: [] }, tailMountLog: () => [tail], _startingT: { hungMs: 1, ceilingMs: 1 }, _sayCoded: proto._sayCoded, _authRefused: proto._authRefused, unblockPath: () => { }, _notify: () => { } };
    const r = await calm(() => proto._startSettled.call(self, GD, '/mp', 'died'));
    return { up: r.v, row: self._errors.get(GD.id), code: proto._errorCodeOf.call(self, GD.id).errorCode || '' };
  };
  const S1 = await start(P, DELETED), S2 = await start(P, 'CRITICAL: Failed to create file system: connection refused');
  ok(`a start that ends on it says the same sentence under its code (${S1.code}); another failure stays the program's own words`, S1.up === false && S1.row === SAYS && S1.code === 'google_client_refused' && /connection refused/.test(S2.row) && S2.code === '');

  // NOBODY TRIES IT AGAIN BY ITSELF, as with a dead sign-in: neither the sweep's reconnect nor a parked storage's try
  const tried = async (proto, words) => { let n = 0; await proto._maybeAutoRemount.call({ _errors: new Map([[GD.id, words]]), pathOf: () => '/mp', pathBlocked: () => false, _remountHeld: () => { n++; return true; } }, GD); return n; };
  const stops = (proto, words) => proto._authRefused.call({ _errors: new Map([[GD.id, words]]) }, GD);
  ok('it waits for the person: no reconnect by itself, a parked storage\'s tries end on it; a storage that failed on its line is tried again', await tried(P, SAYS) === 0 && stops(P, SAYS) === true && await tried(P, 'connection refused') === 1 && stops(P, 'connection refused') === false);

  // THE PAGE: its Re-authorize button's own rule, read from the page, lets the sentence by
  const rule = /_isDriveBacked\(m\) && \/([^\n]+?)\/i\.test\(m\.error\)/.exec(read('src/lib/sidebar-mounts.js'));
  ok('the row draws no Re-authorize button on it (its rule read from the page), and still draws it on a dead sign-in', !!rule && !new RegExp(rule[1], 'i').test(SAYS) && new RegExp(rule[1], 'i').test(C.rows[0]));

  const MCG = mutantCopies('mount-oauth-client', REPO), src = read('src/mounts.js');
  const NORULE = require(MCG.write('src/mounts.js', anchored(src, 'if (!w || !googleClient(x, m)) {', 'if (w || !w) {', 'the client rule'), 'no-client-rule')).MountManager;
  const RA = await sweeps(NORULE.prototype, GD, [DELETED]), RB = await sweeps(NORULE.prototype, GD, [INVALID]), RS = await start(NORULE.prototype, DELETED);
  ok('RED (a copy without the rule): «deleted_client» reads as an expired sign-in, «invalid_client» leaves the row silent, a start shows the program\'s own hint', signin(RA.rows[0]) && RB.rows[0] === '' && /maybe token expired/.test(RS.row));
  const NOWAIT = require(MCG.write('src/mounts.js', anchored(src, '    if (err === MW.WORDS.google_client_refused) return;', '    if (false) return;', 'the wait for the person'), 'no-client-wait')).MountManager;
  const tw = await tried(NOWAIT.prototype, SAYS);
  ok(`RED (a copy whose sweep does not wait): the storage is tried again by itself (${tw})`, tw === 1);

  // 2h. 主开发 r16005 / r16059: A START THAT DID NOT COME UP, its own log naming the refused sign-in. Asked for its root, rclone ENDS on that refusal (row
  // 3819's R1) and the row showed its raw line, with a hint nobody here can follow. With a root folder id named (a storage's «Extra options»)
  // rclone waits for ever behind that refusal, no port and no mount (box row 3819): the row said «made no progress … will retry» and it was tried
  // again and again. The real manager's settling over a real log file; the program's end is a stand-in
  const WORDS = require(path.join(REPO, 'src/mount-error-words.js')).WORDS, OVER = WORDS.start_sign_in_over, HUNG = require(path.join(REPO, 'src/mount-error-words.js')).wordsFor('start_hung', { s: 60 });
  const logs = scratchDir('mount-start-over'), MARK = MountManager.LOG_MARK, OD = { id: 'od9', type: 'onedrive' };
  const LAST = '2026/12/22 17:00:19 ERROR : OneDrive root \'\': Could not get first deltaLink: Get "…": couldn\'t fetch token: invalid_grant: maybe token expired? - try refreshing with "rclone config reconnect VS:"\n';   // row 3819's own line
  // For you as the hub wires it (src/server/mounts-plugins-wiring.js): the real producer over the real store. A case begins with nothing open of its storage, unless it goes on
  // from the one before (`on`); each is a manager of its own, so without the memory of what an earlier one said: a hub started anew
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js')), MFY = require(path.join(REPO, 'src/server/mount-for-you.js'));
  const todos = new UserTodoManager({ dataDir: scratchDir('mount-start-for-you'), onChange: () => { }, expirySweepMs: 0 }), fy = MFY.create({ getUserTodos: () => todos });
  const ended = async (proto, m, r, log, { on = false } = {}) => {
    fs.writeFileSync(path.join(logs, `${m.id}.log`), log);
    if (!on) fy.removed(m);
    const n = { kills: 0, said: 0 };
    const self = { _logDir: logs, _errors: new Map(), _state: { mounts: [OD] }, _startingT: { hungMs: 60e3, ceilingMs: 15 * 60e3 }, tailMountLog: proto.tailMountLog, _connOf: proto._connOf, _get: (id) => (id === OD.id ? OD : null), _sayCoded: proto._sayCoded, unblockPath: () => { }, _notify: () => { }, _killMountDaemon: async () => { n.kills++; }, _noteReconnectBackoff: () => { },
      _saidKilled: proto._saidKilled, _authRefused: proto._authRefused, onKilled: (x) => { n.said++; fy.killed(x); }, onAnswered: (x) => { fy.answered(x); } };
    const up = (await calm(() => proto._startSettled.call(self, m, '/mp', r))).v;
    const c = proto._errorCodeOf.call(self, m.id); return { up, row: self._errors.get(m.id), code: c.errorCode || '', under: (c.errorParams && c.errorParams.said) || '', ...n, left: todos.forSession([MFY.ITEM_KEY]).filter((i) => i.facts && i.facts.mountId === m.id).map((i) => i.text) };
  };
  const at = (text) => `${MARK} 2026-12-22T17:00:00Z ===\n${text}`;
  const H1 = await ended(P, OD, 'hung', at(LAST)), H2 = await ended(P, OD, 'ceiling', at(LAST + '2026/12/22 17:00:20 NOTICE: vfs cache: cleaned\n')), H3 = await ended(P, OD, 'hung', at('2026/12/22 17:00:19 ERROR : OneDrive root \'\': Could not get first deltaLink: unauthenticated: Unauthenticated\n'));
  ok(`a start the hub ended, its log naming the refused sign-in: the row says so under its code (${H1.code}), at both bounds, the program ended, and For you holds no notice that it reconnects by itself (r16266) — ${H1.row}`,
    [H1, H2, H3].every((h) => h.up === false && h.row === OVER && h.code === 'start_sign_in_over' && h.kills === 1 && h.said === 0 && h.left.length === 0), JSON.stringify([H1, H2, H3]));
  const HINT = ' - try refreshing with "rclone config reconnect VS:"', ENDS = '2026/12/22 17:00:13 CRITICAL: Failed to create file system for "VS:": failed to get root: Get "https://graph.microsoft.com/v1.0/drives/standin0000000001/root": couldn\'t fetch token: invalid_grant: maybe token expired?' + HINT + '\n';   // row 3819's own line, R1
  const D1 = await ended(P, OD, 'died', at(ENDS)), D2 = await ended(P, { id: 'gd9', type: 'drive' }, 'died', at('2026/12/22 17:00:12 NOTICE: a line of another kind\n' + DEAD));
  ok(`a start that ENDED BY ITSELF on that refusal says the same under the same code, nothing left to end (${D1.code}) — ${D1.row}`, [D1, D2].every((d) => d.up === false && d.row === OVER && d.code === 'start_sign_in_over' && d.kills === 0 && d.said === 0), JSON.stringify([D1, D2]));
  const TOLD = "couldn't fetch token: invalid_grant: maybe token expired?", SHOWN = `2026/12/22 17:00:13 CRITICAL: «name»: failed to get root: Get "https://graph.microsoft.com/…": ${TOLD}`;
  ok(`under it, for all of them, the program's own line with the names in it cut and without the hint nobody here can follow — ${D1.under}`, D1.under === SHOWN && H1.under === `2026/12/22 17:00:19 ERROR : «name»: Could not get first deltaLink: Get "…": ${TOLD}` && H2.under === H1.under
    && D2.under === `2026/12/22 05:00:00 CRITICAL: «name»: couldn't find root directory ID: Get "…": ${TOLD}` && H3.under === "2026/12/22 17:00:19 ERROR : «name»: Could not get first deltaLink: unauthenticated: Unauthenticated", JSON.stringify([D1, D2, H1, H2, H3].map((x) => x.under)));
  // r16266 (a): a folder's name, a drive's id and a secret's shape never ride under the row; the refusal's own words stay (the masker alone would take them for a value)
  const KEY = 'k7'.repeat(12), PLACE = 'Holiday plans', LOUD = `2026/12/22 17:00:13 CRITICAL: Failed to create file system for "VS:${PLACE}": failed to get root: Get "https://graph.microsoft.com/v1.0/drives/standin0000000001/root?access_token=${KEY}": Bearer ${KEY}: ${TOLD}${HINT}\n`;
  const L1 = await ended(P, OD, 'died', at(LOUD)), hidden = [PLACE, 'standin0000000001', KEY];
  ok(`a folder's name, a drive's id, a secret's shape are cut from it, the refusal's own words kept — ${L1.under}`, L1.row === OVER && L1.under.endsWith(TOLD) && L1.under.includes('https://graph.microsoft.com/…') && !hidden.some((x) => L1.under.includes(x)) && hidden.every((x) => LOUD.includes(x)));
  const OTHER = '2026/12/22 17:00:14 CRITICAL: Fatal error: failed to mount FUSE fs: fusermount: exit status 1', E1 = await ended(P, OD, 'died', at(`${ENDS}2026/12/22 17:00:14 NOTICE: one more line\n${OTHER}\n`)), E2 = await ended(P, { id: 'wd9', type: 'webdav' }, 'died', at(ENDS));
  ok('a start that ended on something else says that, whatever its log held before, and a storage with no sign-in page keeps the program\'s own words, nothing drawn under either', E1.row.endsWith(OTHER) && E1.code === '' && E1.under === '' && E2.row === ENDS.trim() && E2.code === '' && E2.under === '', JSON.stringify([E1, E2]));
  const E3 = await ended(P, OD, 'died', at(`${ENDS}${OTHER}\n`));   // r16266 (c), at this end too: the refusal, and in the line after it the failure it ended on
  ok('…also where the refusal stands in the line right before', E3.row === `${ENDS.trim()} ${OTHER}` && E3.code === '' && E3.under === '', JSON.stringify(E3));
  const K = [await ended(P, OD, 'hung', at('2026/12/22 17:00:19 NOTICE: still reading the cache\n')), await ended(P, OD, 'hung', `${LAST}${at('2026/12/22 17:01:19 NOTICE: started again\n')}`), await ended(P, { id: 'wd9', type: 'webdav' }, 'hung', at(LAST)),
    await ended(P, OD, 'hung', at('2026/12/22 17:00:19 ERROR : couldn\'t fetch token: invalid_grant: a file: Failed to copy: connection reset\n')), await ended(P, OD, 'hung', at('2026/12/22 17:00:19 ERROR : OneDrive root \'\': Get "…": couldn\'t fetch token: connection refused\n'))];
  ok('anything else keeps the words it had: a log that names no refusal, a refusal of an EARLIER start, a storage with no sign-in page, a file so named, a token that could not be fetched for the network\'s sake', K.every((k) => k.row === HUNG && k.code === 'start_hung' && k.under === ''), JSON.stringify(K.map((k) => k.row)));
  const SAYS_BACK = / — it reconnects by itself$/;
  ok(`…and For you says of each that it reconnects by itself, as before: it is tried again (the control) — ${K[0].left[0]}`, K.every((k) => k.said === 1 && k.left.length === 1 && SAYS_BACK.test(k.left[0])) && await tried(P, K[0].row) === 1, JSON.stringify(K.map((k) => k.left)));
  // r16266 (c): the refusal, then another failure in the same start: the program had gone on past it. A line of its housekeeping (H2), or the refusal said again, changes nothing
  const PAST = '2026/12/22 17:00:41 ERROR : OneDrive root \'\': Failed to read the folder: 429 Too Many Requests\n', C1 = await ended(P, OD, 'hung', at(LAST + PAST)), C2 = await ended(P, OD, 'ceiling', at(LAST + PAST + LAST));
  ok('a start whose later line names another failure had gone on past the refusal: the old words, tried again; refused once more after that, the sign-in\'s', C1.row === HUNG && C1.under === '' && C1.said === 1 && C2.row === OVER && C2.said === 0, JSON.stringify([C1, C2]));
  // r16266 (b): the sentence names a button, so only a storage whose row draws it says so: ONE test, asked by the page and by the hub
  const RP = { id: 'rp9', type: 'rclone', rcloneType: 'premiumizeme' }, RDR = { id: 'rd9', type: 'rclone', rcloneType: 'drive' }, CH = { id: 'ch9', parentId: 'od9' };
  const B1 = await ended(P, RP, 'hung', at(LAST)), B2 = await ended(P, RP, 'died', at(ENDS)), B3 = await ended(P, RDR, 'hung', at(LAST)), B4 = await ended(P, CH, 'died', at(ENDS));
  ok('a custom record that signs in through a page but whose row has no Re-authorize keeps its old words at both ends; one over Drive, and a folder under a connected storage, say the sentence', P._oauthBacked.call({}, RP) === true && B1.row === HUNG && B1.said === 1 && B2.row === ENDS.trim() && B2.code === '' && B3.row === OVER && B4.row === OVER, JSON.stringify([B1, B2, B3, B4]));
  ok('…one test for the button and for the sentence', /_isDriveBacked\(m\) \{ return MW\.offersReauth\(this\._providerRow\(m\?\.type\)\.driveReauth, m\); \}/.test(read('src/lib/sidebar-mounts.js')) && /const offersReauth = \(x, m\) => MW\.offersReauth\(rowFor\(x, m\)\.client\?\.driveReauth, m\.parentId \? x\._connOf\(m\) : m\);/.test(src));
  // r16266, THE MUST: a notice that an earlier plain stop left open is closed by the start that is judged so, whoever filed it (a hub started anew does not remember)
  const STILL = at('2026/12/22 17:00:19 NOTICE: still reading the cache\n');
  const earlier = async (proto, m, r, log) => { const a = await ended(proto, m, 'hung', STILL), b = await ended(proto, m, r, log, { on: true }); return { before: a.left.length, after: b.left.length, code: b.code }; };
  const NB = [await earlier(P, OD, 'hung', at(LAST)), await earlier(P, OD, 'died', at(ENDS)), await earlier(P, GD, 'died', at(DELETED)), await earlier(P, OD, 'died', at(`${ENDS}${OTHER}\n`)), await earlier(P, RP, 'died', at(ENDS))];
  const NK = [await earlier(P, OD, 'hung', STILL), await earlier(P, OD, 'died', at(`${OTHER}\n`))];   // both are started again by the sweep
  ok('the notice an earlier plain stop left open is closed by a later start that nobody repeats by itself: over for its sign-in at both ends, for its client, or with its raw words on the row; a second plain stop, and an end the sweep tries again, leave the one', NB.every((x) => x.before === 1 && x.after === 0) && NB.map((x) => x.code).join() === 'start_sign_in_over,start_sign_in_over,google_client_refused,,' && NK.every((x) => x.before === 1 && x.after === 1) && NK.map((x) => x.code).join() === 'start_hung,', JSON.stringify([NB, NK]));
  ok('it waits for the person: no reconnect by itself, a parked storage\'s tries end on it, and the row draws its Re-authorize button (the page\'s own rule)', await tried(P, OVER) === 0 && stops(P, OVER) === true && !!rule && new RegExp(rule[1], 'i').test(OVER) && await tried(P, HUNG) === 1);
  // THE PAGE's own fold, run from its text over a stand-in of the elements it makes; that the row draws it right under the sentence, and in a browser: test-mount-park-chrome ⑥d
  const page = read('src/lib/sidebar-mounts.js'), cut = page.slice(page.indexOf('export function detailsFold('), page.indexOf('\n}\n', page.indexOf('export function detailsFold(')) + 2).replace('export ', '');
  const el = (tag) => ({ tag, className: '', textContent: '', kids: [], append(...k) { this.kids.push(...k); } });
  const fold = new Function('document', 'tr', `${cut}; return detailsFold;`)({ createElement: el }, (s) => s)(D1.under);
  ok('the page folds that line under the sentence, as the machines\' failure lines are (one door for both), and draws nothing where none came', fold.tag === 'details' && fold.className === 'mounts-errline-details' && fold.kids.map((k) => `${k.tag}:${k.textContent}`).join('|') === `summary:Details|pre:${D1.under}`
    && /row\.appendChild\(err\);\n[^\n]*\n\s*const said = m\.errorParams && m\.errorParams\.said,[^\n]*\n\s*if \(said\) \{ const fold = detailsFold\(said\);[^\n]*row\.appendChild\(fold\); \}/.test(page) && (page.match(/detailsFold\(/g) || []).length === 3);
  const NOWHY = require(MCG.write('src/mounts.js', anchored(src, 'const over = said && offersReauth(this, m) ?', 'const over = false ?', 'why it did not come up'), 'no-start-why')).MountManager;
  const RW = await ended(NOWHY.prototype, OD, 'hung', at(LAST)), RD = await ended(NOWHY.prototype, OD, 'died', at(ENDS));
  ok(`RED (a copy that does not read why): the row says only that it made no progress, and it is tried again (${RW.row}); one that ended shows the raw line with its hint`, RW.row === HUNG && await tried(NOWHY.prototype, RW.row) === 1 && RD.row.includes(HINT) && RD.code === '');
  const OLDSAY = require(MCG.write('src/mounts.js', anchored(src, 'if (this._authRefused(m)) { this._killedSaid?.delete(id);', 'if (false) { this._killedSaid?.delete(id);', 'who starts it again'), 'old-notice')).MountManager;
  const RN = await ended(OLDSAY.prototype, OD, 'hung', at(LAST)), RL = await earlier(OLDSAY.prototype, OD, 'died', at(ENDS));
  ok(`RED (a copy without the guard): the row says to sign in again and For you says the opposite — ${RN.left[0]}; an earlier one stays open beside it (${RL.after})`, RN.row === OVER && RN.left.length === 1 && SAYS_BACK.test(RN.left[0]) && RL.before === 1 && RL.after === 1 && RL.code === 'start_sign_in_over');
  const ANYWHERE = require(MCG.write('src/mounts.js', anchored(src, 'if (at < 0 || said.slice(at + 1).some(', 'if (at < 0 || [].some(', 'the later line'), 'old-refusal')).MountManager;
  const RA2 = await ended(ANYWHERE.prototype, OD, 'hung', at(LAST + PAST));
  ok(`RED (a copy that does not read the later lines): a refusal the program had gone on past asks for a new sign-in — ${RA2.row}`, RA2.row === OVER);
  todos.stop();
}

// ── 2i. 主开发 r16295: THE RUNNING MOUNT's SENTENCE names the way out its row HAS. A custom record over a backend with a sign-in, but for Drive, draws no
// Re-authorize; its sentence told to press it. Its sign-in is the token among its settings, so it says that. RED: a copy without the question
{
  const MWW = require(path.join(REPO, 'src/mount-error-words.js')), SAYS = MWW.WORDS.oauth_dead_token, BUTTON = MWW.WORDS.oauth_dead;
  const CELL = require(path.join(REPO, 'src/mount-providers/index.js')).clientRows().find((r) => r.id === 'rclone').driveReauth;
  const RAW = { id: 'px1', type: 'rclone', rcloneType: 'premiumizeme' }, RAWDRIVE = { id: 'px2', type: 'rclone', rcloneType: 'drive' };
  // the sweep's own check, its answers handed in, the row's words kept between sweeps
  const rows = async (proto, m, answers) => {
    const q = [...answers], out = { rows: [], asked: 0, stops: [] };
    const self = { _revocable: proto._revocable, _oauthBacked: proto._oauthBacked, _accessErrorMsg: proto._accessErrorMsg, _errors: new Map(), _probeBackendAccess: async () => { out.asked++; return q.shift(); }, _probeBackendRead: async () => 'ok', _probeMountpoint: async () => 'ok' };
    for (const _a of answers) { const w = await proto._accessErrorFor.call(self, m, '/mp', 'ok'); if (typeof w === 'string') self._errors.set(m.id, w); else if (w === null) self._errors.delete(m.id); out.rows.push(self._errors.get(m.id) || ''); out.stops.push(proto._authRefused.call(self, m)); }
    return out;
  };
  const A = await rows(P, RAW, ['denied', 'denied', 'ok']), D = await rows(P, RAWDRIVE, ['denied']), O = await rows(P, { id: 'od8', type: 'onedrive' }, ['denied']);
  ok(`a custom record whose row has no Re-authorize says where its sign-in is — ${A.rows[0]}`, A.rows[0] === SAYS && !/re-authorize/i.test(SAYS) && MWW.offersReauth(CELL, RAW) === false);
  ok('…asked at every sweep while it shows, nobody reconnects it by itself, gone when an answer comes', A.asked === 3 && A.rows[1] === SAYS && A.rows[2] === '' && A.stops.join() === 'true,true,false', JSON.stringify(A));
  ok('…one over Drive, and a OneDrive storage, keep the button\'s sentence', D.rows[0] === BUTTON && O.rows[0] === BUTTON && MWW.offersReauth(CELL, RAWDRIVE) === true, JSON.stringify([D.rows, O.rows]));
  const MCB = mutantCopies('mount-oauth-nobutton', REPO);
  const SAME = require(MCB.write('src/mounts.js', anchored(read('src/mounts.js'), 'if (this._oauthBacked(m) && !offersReauth(this, m)) return MW.WORDS.oauth_dead_token;', 'if (false) return MW.WORDS.oauth_dead_token;', 'whether the row has the button'), 'one-sentence')).MountManager;
  const RB = await rows(SAME.prototype, RAW, ['denied']);
  ok(`RED (a copy without the question): it names a button that is not on the row — ${RB.rows[0]}`, RB.rows[0] === BUTTON);
  const SLOW = require(MCB.write('src/mounts.js', anchored(read('src/mounts.js'), ' || err === MW.WORDS.oauth_dead_token ? ', ' ? ', 'the sentence read as a sign-in\'s'), 'not-a-signin')).MountManager;
  const RS = await rows(SLOW.prototype, RAW, ['denied', 'ok']);
  ok(`RED (a copy that does not know the sentence as a sign-in's): the next sweep asks nothing and the row falls silent though nothing is cured (${RS.asked} asked)`, RS.rows[0] === SAYS && RS.asked === 1 && RS.rows[1] === '');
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
  ok('rclone pin is v1.76.1 (1.65.2 fails migrated consumer OneDrive downloads, 1.69.3 and later do not; behind a proxy that rewrites a signed header 1.69.3 serves no temporary keys, 1.76.1 does with its own switch: B-b8a3)', MM.RCLONE_PIN === 'v1.76.1');
  const src = read('src/mounts.js');
  ok('boot self-heal exists and only touches OUR data/bin install (PATH rclone is the user\'s)', verdictOf(/async maybeUpgradePinnedRclone\(\) \{\n    const local = path\.join\(this\.dataDir, 'bin', 'rclone'\), there = await this\._lookProg\(\);[^]{0,400}\n    if \(there === null\) return;\n    if \(!there\) \{/.test(src)));
  // 2.368.9: the binary is untracked from git (a 60MB arch-specific blob in a
  // public repo, growing history on every pin bump; and a boot self-heal that
  // writes a TRACKED file is the dirty-tree-blocks-git-pull class). The update
  // pull therefore DELETES the copy old releases committed — boot must
  // reinstall when a mount needs rclone and the PATH has none.
  ok('the binary is gitignored (never tracked again)', gateOf(/^data\/bin\/rclone$/m.test(read('.gitignore'))) && verdictOf(/^data\/bin\/rclone-dl\.zip$/m.test(read('.gitignore'))));
  ok('a missing binary is reinstalled at boot when mounts need it (B-323e: asked of the starter; only a NO installs)', verdictOf(/if \(needsRclone\) this\.rcloneAvailable\(\)\.then\(\(has\) => \{[\s\S]{0,400}if \(has !== false\) return;[\s\S]{0,300}installRclone\(\)/.test(src)));
  ok('…and restore() wires it', verdictOf(/async restore\(\)\s*{\s*\n\s*this\.maybeUpgradePinnedRclone\(\)/.test(src)));
  ok('the read probe classifies the OAuth-death phrasings too', verdictOf(/const READ_DENIED = new RegExp\(String\.raw`[^`]*Unauthorized\|unauthenticated\|invalid_grant\|InvalidAuthenticationToken/.test(src) && /_probeBackendRead[\s\S]{0,1800}READ_DENIED\.test\(said\)/.test(src)));   // r10551: the denied words read the provider's words only
}

// ── 3. phrasing pins across the chain ──
{
  const src = read('src/mounts.js');
  ok("probe classifies rclone's OAuth-death phrasings as denied (unauthenticated / invalid_grant / InvalidAuthenticationToken)",
    verdictOf(/const ACCESS_DENIED = new RegExp\(String\.raw`[^`]*Unauthorized\|unauthenticated\|invalid_grant\|InvalidAuthenticationToken/.test(src)));   // r10551: one rule, the provider's words only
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
    // r16266: a storage that is itself mounted, two folders under it: the one whose row waits for the sign-in starts with it, the one that works is left alone
    const ownId = mm.add({ type: 'drive', name: 'dr-own', token: tok('own') }), waitsId = mm.addChild(ownId, { name: 'dr-own-waits', driveFolder: 'A' }), wellId = mm.addChild(ownId, { name: 'dr-own-well', driveFolder: 'B' });
    for (const id of [ownId, waitsId, wellId]) mm._get(id).desired = 'mounted';
    mm._errors.set(waitsId, require(path.join(REPO, 'src/mount-error-words.js')).WORDS.start_sign_in_over); bounces.length = 0;
    await mm.applyDriveToken(waitsId, tok('own2'));
    ok('a new sign-in given on a folder\'s row goes to its storage, and starts both again; a folder beside it that works is not touched', mm._dec(mm._get(ownId).tokenEnc) === tok('own2') && bounces.join() === [ownId, waitsId].flatMap((id) => ['unmount:' + id, 'mount:' + id]).join(), bounces.join());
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
