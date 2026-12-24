#!/usr/bin/env node
// test-channel-api-folder — A STORAGE'S COMMAND IN A CONVERSATION WHOSE MODE PROMISES ITS FOLDER, where the program asked nobody (主开发 r17002 / r17035, lane bl-storage)
//   ① THE ONE READER of a command's paths (src/channel-api.js `rclonePaths`): past which flags it reads, each held to the kept copy of the program's own list; a flag it does not know stops it
//   ② WHAT A COMMAND CHANGES ON THIS MACHINE (`rcloneChangesHere`): each place by name, or that it is not told
//   ③ THE DOOR, by the real route over the real orchestrator and the hub's real look at a place, a stand-in storage behind them: in all four grants, for each program's modes; the mode and the grant asked again after the look
//   ④ CODEX: a person's yes in the program itself, for the call it was shown and no other; a mode picked while a turn runs, by the hub's reader and by the real chat wrapper over a stand-in Codex
//   Each beside a copy of the product without that step (RED). No storage program and no agent program is started.
// Run: node scripts/test-channel-api-folder.mjs
import { scratchDir, landingWriter, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { FLAG_SHAPES, READ_AT } from './lib/rclone-settings.mjs';
import { shapesOfHelp } from './lib/rclone-help.mjs';
import { makeStart, person, until } from './lib/codex-jump-legs.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const MUT = mutantCopies('channel-api-folder', REPO), LISTS = 'src/channel-api.js';
const F = require(path.join(REPO, LISTS)), copy = (f, a, b, tag) => MUT.load(f, anchored(text(f), a, b, tag), tag);

console.log('① the one reader of a command\'s paths');
{
  const NONE = F.RCLONE_TAKES_NONE, ONE = F.RCLONE_TAKES_ONE, WANT = { paths: ['VS:b/x', './x'], stop: null };
  const kept = (M) => [...M.RCLONE_TAKES_NONE.filter((f) => !FLAG_SHAPES.none.includes(f.slice(2))), ...M.RCLONE_TAKES_ONE.filter((f) => !FLAG_SHAPES.one.includes(f.slice(2)))];
  ok(READ_AT === F.RCLONE_VERSION && NONE.length + ONE.length < 80 && NONE.length > 15 && ONE.length > 30 && same(kept(F), []) && !FLAG_SHAPES.none.some((f) => FLAG_SHAPES.one.includes(f)), 'the list is short and closed, and each of its flags takes the next word or not as the program\'s own list says, read at the pinned version', { off: kept(F), n: [NONE.length, ONE.length] });
  const letters = [...'PqvnucI'].filter((l) => !FLAG_SHAPES.none.includes(FLAG_SHAPES.short[l]) || !NONE.includes(`--${FLAG_SHAPES.short[l]}`) || !F.RCLONE_SHORT_NONE.test(`-${l}`));
  ok(same(letters, []) && FLAG_SHAPES.short.f === 'filter' && ONE.includes('--filter') && [...'abdefghijklmoprstwxyzMLRTFO'].every((l) => !F.RCLONE_SHORT_NONE.test(`-${l}`)), 'its short forms are those flags\' own letters, and no other letter passes', letters);
  // each flag, in every way it is written, before the paths, between them and behind them: the paths are the same two
  const ways = (f, v) => (v === null ? [[f], [`${f}=true`]] : [[f, v], [`${f}=${v}`]]), spots = (w) => [['copy', ...w, 'VS:b/x', './x'], ['copy', 'VS:b/x', ...w, './x'], ['copy', 'VS:b/x', './x', ...w]];
  const wrong = (M) => [...M.RCLONE_TAKES_NONE.map((f) => [f, null]), ...M.RCLONE_TAKES_ONE.map((f) => [f, '-4'])].filter(([f, v]) => !ways(f, v).every((w) => spots(w).every((a) => same(M.rclonePaths(a), WANT)))).map(([f]) => f);
  ok(same(wrong(F), []), 'past each of them, joined or with its value as the next word (one that begins with a dash too), the paths are the same two wherever it stands', wrong(F));
  ok([['-P'], ['-Pv'], ['-vv'], ['-f', '- *.tmp'], ['-f=- *.tmp'], ['-f- *.tmp']].every((w) => spots(w).every((a) => same(F.rclonePaths(a), WANT))), 'the short forms too, a cluster of switches and a filter written tight');
  const stops = { '--no-such': ['--no-such'], '--suffix': ['--suffix', '.old'], '--local-encoding': ['--local-encoding=None'], '-l': ['-l'], '-Pl': ['-Pl'], '-M': ['-M'], '--': ['--'], '--inplace': ['--inplace'], '--Progress': ['--Progress'] };
  const at = Object.entries(stops).filter(([f, w]) => !spots(w).every((a) => F.rclonePaths(a).stop === f));
  ok(same(at, []) && same(F.rclonePaths(['copy', '--no-such', 'VS:b/x', './x']).paths, []) && same(F.rclonePaths(['copy', 'VS:b/x', '--no-such', './x']).paths, ['VS:b/x']) && F.rclonePaths(['copy', 'VS:b/x', './x', '--transfers']).stop === '--transfers', 'a flag that is not in the list stops the reading, wherever it stands, and so does one whose value is missing; the paths before it are told', at);
  const moved = copy(LISTS, "const RCLONE_TAKES_NONE = Object.freeze(('progress ", "const RCLONE_TAKES_NONE = Object.freeze(('transfers progress ", 'shape-wrong'), says = (M) => M.rclonePaths(['copy', '--transfers', '4', 'VS:b/x', './x']).paths;
  ok(same(says(F), ['VS:b/x', './x']) && same(says(moved), ['4', 'VS:b/x', './x']) && same(kept(moved), ['--transfers']), 'RED (a flag with the wrong shape, in a copy): its value is read as the first path, so another place would be judged than the one that is written; the kept list names it', says(moved));
  // the class goes by the same reader
  const cls = (M, ...a) => { const c = M.rcloneClassOf(a[0], a, 'VS'); return [c.cls, c.sensitive, c.lands].filter(Boolean).join(' '); };
  ok(cls(F, 'copy', '--progress', '--transfers', '4', 'VS:b/x', './x') === 'read ./x' && cls(F, 'moveto', '-v', 'VS:b/x', 'VS:b/y') === 'write' && cls(F, 'copy', '--no-such', 'VS:b/x', './x') === 'write' && cls(F, 'move', '--no-such', 'VS:b/x', 'VS:b/y') === 'write leaves' && cls(F, 'copy', 'VS:b/x', './x', '--no-such', '4') === 'read ./x', 'a download with such flags first is one, and a rename on the storage a plain change; a flag that is not read before the paths leaves the class as it was, and one behind them moves none of the two');
  // the real program's help, as the row on it reads it (scripts/test-channel-api-rclone.mjs ⑪c)
  const HELP = 'Usage:\n  rclone copy --words like these\n\nFlags:\n      --create-empty-src-dirs   Create --empty dirs\n  -h, --help                    help for copy\n\nFlags for anything (flag group Copy):\n      --transfers int           Number (default 4)\n  -v, --verbose count           Print lots more stuff\n  -f, --filter stringArray      Add a rule\n';
  ok(same(shapesOfHelp(HELP), { 'create-empty-src-dirs': { takes: false, short: null }, help: { takes: false, short: 'h' }, transfers: { takes: true, short: null }, verbose: { takes: false, short: 'v' }, filter: { takes: true, short: 'f' } }) && same(shapesOfHelp('--x int  y'), {}), 'the program\'s own help is read as its shapes: a value\'s kind stands behind one space, a count takes none', shapesOfHelp(HELP));
}

console.log('② what a command changes on this machine');
{
  const at = (M, ...a) => { const r = M.rcloneChangesHere(a, 'VS'); return r.places ? `${r.here} ${r.places.map((p) => `${p.path}${p.file ? ' (by name)' : ''}`).join(', ')}`.trim() : `${r.here} ?`; };
  const ROWS = [
    // what a command does to this machine, each place it changes; «(by name)» = the very name, a link's own too
    [['lsf', 'VS:b'], 'nothing'], [['copy', './x', 'VS:b/x'], 'nothing'], [['delete', 'VS:b/x', '--min-age', '30d'], 'nothing'], [['copy', 'VS:a', 'VS:b', '--backup-dir', 'VS:old'], 'nothing'], [['cat', 'VS:b/x', '--no-such'], 'nothing'],
    [['copy', 'VS:b/x', './x'], 'writes ./x'], [['copy', '-P', 'VS:b/x', './x'], 'writes ./x'], [['copyto', 'VS:b/x', '/srv/x'], 'writes /srv/x (by name)'], [['mkdir', './d'], 'writes ./d'], [['touch', './f'], 'writes ./f (by name)'], [['purge', './d'], 'writes ./d (by name)'],
    [['move', './x', 'VS:b/x'], 'writes ./x (by name)'], [['move', '/a', '/b'], 'writes /a (by name), /b'], [['moveto', '/a', '/b'], 'writes /a (by name), /b (by name)'], [['sync', 'VS:d', './d', '--backup-dir=./old', '--backup-dir', './old2'], 'writes ./d, ./old, ./old2'],
    [['copyurl', 'https://example.com/x', './x'], 'writes ./x (by name)'], [['copyurl', 'https://example.com/x', './d', '--auto-filename'], 'writes ./d (by name)'], [['copy', './x', 'VS:b', '--combined', './r.txt', '--error=/e.txt', '--match', '-'], 'writes ./r.txt (by name), /e.txt (by name)'],
    [['copy', 'VS:b/x', './a:b'], 'writes ./a:b'], [['copy', 'VS:b/x', 'd/a:b'], 'writes d/a:b'], [['copy', 'VS:b/x', '~/x'], 'writes ~/x'], [['dedupe', 'newest', './d'], 'writes ./d'],
    // what is not told
    [['copy', './x', 'VS:b', '--no-such'], 'unread ?'], [['copy', '--no-such', './x', 'VS:b'], 'unread ?'], [['sync', './d', 'VS:d', '--suffix', '.old'], 'unread ?'], [['copy', 'VS:b/x', 'OTHER:x'], 'unread ?'], [['copy', 'VS:b/x', ':local:/x'], 'unread ?'], [['copy', 'VS:b/x', '..:x'], 'unread ?'], [['copy', 'VS:b/x', 'vs:x'], 'unread ?'],
    [['copy', 'VS:b/x'], 'unread ?'], [['backend', 'restore', 'VS:b'], 'unread ?'], [['archive', 'extract', 'VS:a.zip', 'VS:d'], 'unread ?'], [['bisync', 'VS:a', 'VS:b'], 'writes ?'], [['copy', './x', 'VS:b', '--backup-dir', ':local:/x'], 'writes ?'], [['copy', ':cache:VS:b/x', 'VS:b/y'], 'writes ?'], [['hashsum', 'MD5', 'VS:b', '--output-file', './x'], 'writes ?'],
  ];
  const wrong = (M) => ROWS.filter(([a, w]) => at(M, ...a) !== w).map(([a]) => `${a.join(' ')}: ${at(M, ...a)}`);
  ok(ROWS.length === 36 && same(wrong(F), []), 'each place of this machine a command changes, by its paths, its --backup-dir and the file of a report; what its words do not say is said to be untold', wrong(F));
  const first = copy(LISTS, 'if (stop && !RCLONE_READ.includes(cmd)) return', 'if (false) return', 'behind-unread');
  ok(at(first, 'copy', './x', 'VS:b', '--no-such') === 'nothing', 'RED (an unknown flag behind the paths passed over, in a copy): a command that may write a file by it is said to change nothing here', wrong(first));
  const one = copy(LISTS, '    changes(b, false, says);\n', '', 'backup-untold');
  // a storage whose files may be this machine's own: what a command changes on it is not told; a read of it is one, and a download from it lands where it says
  const on = (M, kind) => [['purge', 'VS:/srv/x'], ['copy', './x', 'VS:/srv/x'], ['copy', 'VS:/srv/x', './x'], ['lsf', 'VS:']].map((a) => M.rcloneChangesHere(a, 'VS', { kind }).here).join(), HERE = 'unread,unread,writes,nothing', AWAY = 'nothing,nothing,writes,nothing';
  const kinds = ['alias', 'archive', 'cache', 'chunker', 'combine', 'compress', 'crypt', 'hasher', 'local', 'union'], blind = copy(LISTS, ' && !RCLONE_MAY_STAND_HERE.includes(kind)) continue;', ') continue;', 'kind-unread');
  const mm = { _state: { mounts: [{ id: 'a', type: 'rclone', rcloneType: 'local' }, { id: 'b', type: 's3' }] }, _directOk: () => true, _directPace: () => ({ names: [], oneAtATime: false }) }, told = require(path.join(REPO, 'src/mounts.js')).MountManager.prototype.directStorages.call(mm).map((d) => d.backend);
  ok(same([...F.RCLONE_MAY_STAND_HERE].sort(), kinds) && kinds.every((k) => on(F, k) === HERE) && ['s3', 'webdav', null].every((k) => on(F, k) === AWAY) && on(blind, 'local') === AWAY && same(told, ['local', null]), 'a storage that is a folder of this machine, or stands on another remote, is told as such by the storages\' own list; RED (its kind not read, in a copy): a folder of this machine is emptied as if it were elsewhere', { here: kinds.filter((k) => on(F, k) !== HERE), told });
  ok(at(one, 'sync', 'VS:d', './d', '--backup-dir', '/old') === 'writes ./d', 'RED (its --backup-dir not told, in a copy): the files it replaces go to a place nobody looks at', at(one, 'sync', 'VS:d', './d', '--backup-dir', '/old'));
}

// ── one conversation, one storage, everything between them the product's own ──
const load = (f) => require(path.join(REPO, f)), ROUTES = 'src/agent-routes.js', DOOR = 'src/server/channel-api.js', REACH = 'src/mode-reach.js', CXR = 'src/server/stdout/codex-events.js', WRAPPER = 'data/bin/codex-chat-wrapper.js';
const ORCH = load(DOOR), PLACE = load('src/server/channel-download-place.js'), ACL = load('src/channel-acl.js'), { SafeFs } = load('src/safe-fs.js');
const base = fs.realpathSync(scratchDir('channel-api-folder')), at = (...p) => path.join(base, ...p);
for (const d of ['home/proj/.git', 'home/proj/sub', 'home/other', 'home/Downloads', 'hub/data', 'tmp', 'elsewhere']) fs.mkdirSync(at(d), { recursive: true });
const HOME = at('home'), PROJ = at('home/proj'), OTHER = at('home/other'), OUT = at('elsewhere'), TMP = at('tmp'), DATA = at('hub/data');
fs.symlinkSync(OUT, path.join(PROJ, 'out')); fs.symlinkSync(at('home/proj/sub'), at('home/cur'));   // a link that leads out of the project, and one beside it that leads in
const pool = new SafeFs({ poolSize: 2 }); await Promise.all([pool.call('realpath', { path: base }), pool.call('realpath', { path: base })]);
const CONV = 'c0ffee00-0000-4000-8000-00000000f001', AGENT = { kind: 'agent', id: CONV, name: 'Agent A', groups: [] }, quiet = { log() { }, info() { }, warn() { }, error() { } };
const conv = (o) => ({ claudeSessionId: CONV, backendSessionId: CONV, name: 'Agent A', mode: 'chat', cwd: PROJ, agentToken: 'vsst_folder', clients: new Map(), createdAt: 1, ...o });
/** `free` false = the hub has no file worker for the look · `during` = what happens while it looks · `late` = what happens between the answer and the start · `backend` = the storage's own kind */
async function world({ Orch = ORCH, AR = load(ROUTES), as, grant = 'write-auto', free = true, during = null, late = null, backend = null }) {
  const e = { rows: [] }, ran = [], routes = {}, me = conv(as), put = (m) => (p, ...h) => { routes[`${m} ${p}`] = h[h.length - 1]; };
  Object.assign(e, { apiAccounts: () => [], apiGrants: () => e.rows, apiTierFor: (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows), apiCredential: () => null, setApiGrants: async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; } });
  const mounts = { directStorages: () => [{ mountId: 's1', name: 'Bucket', type: 's3', backend, paced: [], oneAtATime: false }], directRemote: () => 'VS:bucket', directPaceOf: () => ({ flags: [] }), directReadyOf: () => null, unreadWords: () => null,
    runDirect: async (id, argv, o) => { if (late) late(w); const no = o.mayStart ? o.mayStart() : null; if (no) return { ok: false, started: false, ...no }; ran.push(argv.join(' ')); return { ok: true, started: true, exitCode: 0, stdout: 'done', stderr: '', bytes: 4, ms: 1 }; } };
  const judge = PLACE.create({ safeFs: () => (free ? pool : null), dataDir: DATA, homedir: () => HOME, tmpdir: () => TMP, blocked: () => false, lookMs: 15000, judgeMs: 60000 }).judge, w = { ran, me };
  const api = Orch.create({ dataDir: fs.mkdtempSync(at('d-')), engine: e, getMounts: () => mounts, downloadPlace: async (a) => { const r = await judge(a); if (during) await during(w); return r; }, fetchFn: async () => { throw new Error('no vendor on this road'); }, writer: landingWriter(), log: quiet });
  AR.setupAgentRoutes({ app: { get: put('GET'), post: put('POST'), put: put('PUT'), patch: put('PATCH'), delete: put('DELETE'), use() { }, locals: {} }, activeSessions: new Map([['w-1', me]]), tasks: { groupsForSession: () => [], grantGroupsOf: () => ({ inherited: [] }), _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null },
    sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { } }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, sessionStatusKey: (s) => `${s.backend}:${s.claudeSessionId}`, serverSetting: () => undefined, integrationEnabled: () => true, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null, getChannels: () => ({ listFor: () => ({}), rawApi: api }) });
  w.grant = (tier) => api.setTiers('mount:s1', [{ principal: AGENT, tier }], { by: 'user' }); w.cards = () => (api.ownerView().proposals || []).filter((p) => p.status === 'pending'); w.allow = (card) => api.approve(card.id, { digest: card.digest });
  w.call = (rclone, cwd = PROJ) => new Promise((resolve, reject) => { let status = 200; const res = { writableFinished: true, on() { return res; }, setHeader() { return res; }, status(x) { status = x; return res; }, json(o) { resolve({ status, code: (o && o.code) || 'ran', error: (o && o.error) || '' }); return res; } };
    Promise.resolve(routes['POST /api/agent/channels/api']({ headers: { authorization: 'Bearer vsst_folder' }, query: {}, body: { cred: 'mount:s1', rclone, cwd } }, res)).catch(reject); });
  await w.grant(grant); return w;
}
const AUTO = { backend: 'claude', _permissionMode: 'auto' }, ALL = { backend: 'claude', _permissionMode: 'bypassPermissions' }, AWAY = ['copy', 'VS:bucket/r.pdf', `${OUT}/r.pdf`], IN = ['copy', 'VS:bucket/r.pdf', './r.pdf'], KEPT = 'mode_keeps_folder';

console.log('③ the door');
{
  const TIERS = ['read', 'write-ask', 'write-auto', 'write-all'], NO = 'api_tier_read', CARD = 'api_pending', READ = Array(4).fill('ran'), PLAIN = [NO, CARD, 'ran', 'ran'], ASKS = [CARD, CARD, CARD, 'ran'];   // what each answers today: a read, a change, a command that always asks unless Full trust
  const ROWS = [
    // nothing on this machine
    [['lsf', 'VS:bucket'], READ, 'same'], [['copy', './a', 'VS:bucket/a'], PLAIN, 'same'], [['copy', `${OUT}/a`, 'VS:bucket/a'], PLAIN, 'same'], [['moveto', '-v', 'VS:bucket/a', 'VS:bucket/b'], PLAIN, 'same'], [['delete', '--min-age', '30d', 'VS:bucket/old'], ASKS, 'same'],
    // the three places, a download and every other change of them
    [IN, READ, 'same'], [['copy', '-P', '--transfers', '4', 'VS:bucket/r.pdf', './r.pdf'], READ, 'same'], [['copyto', 'VS:bucket/r.pdf', `${TMP}/r.pdf`], READ, 'same'], [['copy', 'VS:bucket/r.pdf', at('home/Downloads'), '--backup-dir', './old'], READ, 'same'],
    [['mkdir', './d'], PLAIN, 'same'], [['touch', `${TMP}/f`], PLAIN, 'same'], [['move', './a', 'VS:bucket/a'], PLAIN, 'same'], [['sync', 'VS:bucket/d', './d'], ASKS, 'same'], [['move', 'VS:bucket/a', './a'], ASKS, 'same'], [['purge', './sub'], ASKS, 'same'],
    // elsewhere: each end of a move, the folder of replaced files, the file of a report, a link that leads out, a .git folder
    [AWAY, PLAIN, 'kept'], [['copy', '--progress', 'VS:bucket/r.pdf', OUT], PLAIN, 'kept'], [['copyto', 'VS:bucket/r.pdf', '../other/r.pdf'], PLAIN, 'kept'], [['copy', 'VS:bucket/r.pdf', './out/r.pdf'], PLAIN, 'kept'], [['copy', 'VS:bucket/r.pdf', './.git/hooks'], PLAIN, 'kept'], [['copy', 'VS:bucket/d', './d', '--backup-dir', '../old'], PLAIN, 'kept'],
    [['mkdir', `${OUT}/d`], PLAIN, 'kept'], [['move', `${OUT}/a`, 'VS:bucket/a'], PLAIN, 'kept'], [['copy', './a', 'VS:bucket/a', '--combined', `${OUT}/r.txt`], PLAIN, 'kept'], [['sync', 'VS:bucket/d', `${OUT}/d`], ASKS, 'kept'], [['move', './a', `${OUT}/b`], ASKS, 'kept'], [['move', `${OUT}/a`, './b'], ASKS, 'kept'], [['purge', '../other'], ASKS, 'kept'], [['move', '../cur', './x'], ASKS, 'kept'],
    // its words do not say
    [['copy', '--no-such', 'VS:bucket/r.pdf', './r.pdf'], PLAIN, 'kept'], [['copy', './a', 'VS:bucket/a', '--no-such'], PLAIN, 'kept'], [['copy', 'VS:bucket/a', './a', '--backup-dir=:local:/x'], PLAIN, 'kept'], [['copy', 'VS:bucket/r.pdf', './r.pdf', '--no-such'], READ, 'a change'], [['backend', 'features', 'VS:bucket'], ASKS, 'kept'], [['bisync', 'VS:bucket/a', 'VS:bucket/b'], ASKS, 'kept'],
  ];
  const want = ([, today, what], keeps) => (!keeps || what === 'same' ? today : (what === 'a change' ? PLAIN : today).map((c) => (c === 'ran' ? KEPT : c)));   // a download that carries a flag nobody read is a change there
  /** the whole table for one conversation, a new storage for every eight (a card of many has its bound) → the cells that are not as wanted */
  const wrongOf = async (as, keeps, parts = {}) => { const wrong = []; for (const [t, grant] of TIERS.entries()) for (let i = 0; i < ROWS.length; i += 8) { const w = await world({ ...parts, as, grant }); for (const row of ROWS.slice(i, i + 8)) { const n = w.ran.length, r = await w.call(row[0]), is = want(row, keeps)[t]; if (r.code !== is || (w.ran.length > n) !== (is === 'ran')) wrong.push(`${grant} ${row[0].join(' ')}: ${r.code}, not ${is}`); } } return wrong; };
  const inFolder = await wrongOf(AUTO, true), never = await wrongOf(ALL, false);
  ok(ROWS.length === 35 && same(inFolder, []), 'where the mode\'s promise is its folder and no card would come, a command changes only what is inside the conversation\'s folder, the temp folder and ~/Downloads, in all four grants; where a card comes it comes as before', inFolder);
  ok(same(never, []), 'where the person chose never to be asked every one of them goes as today', never);

  // for each program: the modes that keep to their folder, and those where the program or a person answers
  const WS = { sandbox: 'workspace-write', approval: 'on-request' }, FOLDER = { 'Claude, none named': { backend: 'claude' }, 'Claude, Default': { backend: 'claude', _permissionMode: 'default' }, 'Claude, Accept edits': { backend: 'claude', _permissionMode: 'acceptEdits' }, 'Claude, Auto': AUTO, 'Claude, Don\'t ask': { backend: 'claude', _permissionMode: 'dontAsk' },
    'Codex, Default': { backend: 'codex', _permissionMode: 'default', _modeSaid: WS }, 'Codex, asks on a failure': { backend: 'codex', _permissionMode: 'safe-yolo' }, 'Codex, asks nobody': { backend: 'codex', _permissionMode: 'default', _modeSaid: { ...WS, approval: 'never' } }, 'a Codex terminal': { backend: 'codex', mode: 'terminal', _permissionMode: 'default' },
    'OpenCode, Build': { backend: 'opencode', _permissionMode: 'build' }, 'Antigravity, Auto': { backend: 'antigravity', _permissionMode: 'auto' } };
  const FREE = { 'Claude, our commands not handed over': { ...AUTO, _modeSaid: { oursAsked: true } }, 'Codex, full access': { backend: 'codex', _permissionMode: 'yolo' }, 'Codex, each command asked': { backend: 'codex', _permissionMode: 'default', _modeSaid: { ...WS, approval: 'untrusted' } }, 'Antigravity, Accept edits': { backend: 'antigravity', _permissionMode: 'accept-edits' }, 'OpenCode, no mode told yet': { backend: 'opencode', _permissionMode: null },
    'Codex, back in a run whose mode nobody read': { backend: 'codex', _permissionMode: null, _valuesNotKnown: true }, 'Claude, the same': { backend: 'claude', _permissionMode: null, _valuesNotKnown: true } };
  const each = async (list, args) => { const out = {}; for (const [n, as] of Object.entries(list)) { const w = await world({ as }); out[n] = await w.call(args); } return out; }, codes = (o) => [...new Set(Object.values(o).map((r) => `${r.status} ${r.code}`))].join();
  const no = await each(FOLDER, AWAY), yes = await each(FOLDER, IN), free = await each(FREE, AWAY), untold = await each({ 'Claude, Auto': AUTO }, ['copy', './a', 'VS:bucket/a', '--no-such']);
  ok(codes(no) === `403 ${KEPT}` && codes(yes) === '200 ran' && codes(free) === '200 ran', 'each program\'s modes that keep to a folder are held to it; where the program or a person answers for the command, or no mode is known, nothing is added', { no: codes(no), yes: codes(yes), free: codes(free) });
  const RULE = `Without asking, a storage command changes only what is under this conversation's own folder (${PROJ}), the temp folder (${TMP}) or ~/Downloads, and never in a settings, key or .git folder or VibeSpace's own data: name a place there, and move it on from there with your own tools; your program answers for that itself (it asks its person, or refuses).`;
  const WORDS = (mode, can) => `Nothing ran: this would write outside your conversation's folder: «${OUT}/r.pdf» would land at ${OUT}/r.pdf. ${mode} ${RULE} Or tell the user, who can ${can}; or set this storage to ask each time: then a card asks them. Running it again as it is changes nothing about that.`;
  const CHAT = WORDS('This conversation is in a mode in which nothing outside its folder is changed without asking, and nobody was asked about this.', 'pick another mode in this chat'), TERM = WORDS('This terminal was started in a mode in which nothing outside its folder is changed without asking, and VibeSpace hears neither a mode changed nor a yes given inside a terminal.', 'end this terminal and resume the conversation in another mode');
  const said = Object.entries(no).filter(([n, r]) => r.error !== (/terminal/.test(n) ? TERM : CHAT)).map(([n, r]) => `${n}: ${r.error}`);
  ok(same(said, []), 'the refusal says what would have been written where, what may be written without asking, and the two things its person can do; in a terminal, what VibeSpace does not hear there', said);
  ok(/^Nothing ran: this command carries the flag --no-such, which is not read here, so it cannot be held to your conversation's folder\. /.test(untold['Claude, Auto'].error) && / Write it without that flag: the flags that are read stand under «flagsRead» in what `vibespace-channels api docs <cred>` prints\. Or tell the user, /.test(untold['Claude, Auto'].error), 'one whose words do not say is refused with the way to write it', untold['Claude, Auto'].error);

  const low = await world({ as: AUTO, grant: 'read' }), unread = await low.call(['copy', 'VS:bucket/r.pdf', './r.pdf', '--no-such']);
  ok(unread.code === NO && unread.error.includes(' — in your conversation\'s mode this command is a change: it carries the flag --no-such, which is not read here. Write it without that flag: '), 'a download that carries such a flag is a change in such a mode, and under Read its refusal says which word to leave out before a wider access is asked for', unread.error);
  const mine = []; for (const backend of ['local', 's3']) { const w = await world({ as: AUTO, grant: 'write-all', backend }), r = await w.call(['purge', `VS:${OTHER}`]); mine.push(`${r.code} ${w.ran.length}`); }
  ok(same(mine, [`${KEPT} 0`, 'ran 1']), 'a storage that is a folder of this machine: a command that changes it is refused too, and the same on a storage elsewhere runs', mine);

  // a card's yes counts: it is a person's
  const c = await world({ as: AUTO, grant: 'write-ask' }), asked = await c.call(AWAY), [card] = c.cards(), let_ = card ? await c.allow(card) : {}, went = await until(() => c.ran.length === 1, 8000);
  ok(asked.code === 'api_pending' && let_.ok === true && went && c.ran[0] === AWAY.join(' '), 'where the storage asks each time the card comes, and what its person allowed runs, wherever it writes', { asked: asked.code, allowed: let_.code || let_.ok, ran: c.ran });

  // no file worker free: nothing is known of the place
  const busy = {}; for (const [n, as] of [['folder', AUTO], ['all', ALL]]) for (const grant of ['write-auto', 'write-all']) for (const a of [IN, ['mkdir', './d']]) { const w = await world({ as, grant, free: false }), r = await w.call(a); busy[`${n} ${grant} ${a[0]}`] = `${r.status} ${r.code}${/try again in a moment — nothing ran$/.test(r.error) ? ' again' : ''}`; }
  ok(Object.entries(busy).every(([k, v]) => v === (k.startsWith('folder') ? '503 place_busy again' : '200 ran')), 'with no file worker free it is refused to be tried again, a download as well as any other change; where nothing is held to a folder it runs as before', busy);

  // the look is an await: what the person changes meanwhile counts
  const turn = async (act, parts = {}, args = ['mkdir', `${OUT}/d`]) => { const w = await world({ as: AUTO, during: act, ...parts }), r = await w.call(args); return `${r.code} ${w.ran.length}`; };
  const TO_ALL = (w) => { w.me._permissionMode = 'bypassPermissions'; }, TO_PLAN = (w) => { w.me._permissionMode = 'plan'; }, TO_ASK = (w) => w.grant('write-ask'), turned = [await turn(TO_ALL), await turn(TO_PLAN), await turn(TO_ASK), await turn(TO_PLAN, {}, IN)];
  ok(same(turned, ['ran 1', 'mode_changes_nothing 0', 'api_pending 0', 'mode_changes_nothing 0']), 'the mode and the grant are asked again after the look: a wider mode runs it, one that changes nothing refuses it, a grant that asks makes its card', turned);

  // …and once more where nothing waits any longer: between the answer and the start the run's folder is looked at, and a sign-in can be waited for
  const TO_AUTO = (w) => { w.me._permissionMode = 'auto'; }, lately = async (Orch) => [await turn(null, { Orch, late: TO_PLAN }, IN), await turn(null, { Orch, as: ALL, late: TO_AUTO })], l0 = await lately(ORCH), l1 = await lately(copy(DOOR, "typeof opts.modeAgain === 'function' ? opts.modeAgain() : null", 'null', 'not-at-the-start'));
  ok(same(l0, ['mode_changes_nothing 0', `${KEPT} 0`]) && same(l1, ['ran 1', 'ran 1']), 'a narrower mode picked before the start is heard at the start; RED (not asked there, in a copy): both run', { l0, l1 });

  // RED, each a copy of the door
  const orch = (a, b, tag) => copy(DOOR, a, b, tag), one = async (Orch, args, grant = 'write-all', o = {}) => { const w = await world({ Orch, as: AUTO, grant, ...o }), r = await w.call(args); return `${r.code} ${w.ran.length}`; };
  const r1 = await one(orch('const keeps = (o) => (', 'const keeps = (o) => (true ? null : ', 'not-kept'), AWAY), r2 = [await one(orch("at.here !== 'nothing' && runsUnasked() ?", "at.here !== 'nothing' && !v.sensitive && runsUnasked() ?", 'by-its-name'), ['purge', '../other']), await one(ORCH, ['purge', '../other'])];
  ok(r1 === 'ran 1' && same(r2, ['ran 1', `${KEPT} 0`]), 'RED (the rule left out; the rule for the commands that never ask alone, in copies): the file is written elsewhere; under Full trust another project is deleted with nobody asked', { r1, r2 });
  const r3 = await one(orch('at.places && look && look.ok === true ? null', 'at.places ? null', 'look-unread'), AWAY), r4 = await one(orch('at.places && look && look.ok === true ? null', '!at.places || (look && look.ok === true) ? null', 'untold-goes'), ['backend', 'features', 'VS:bucket']);
  ok(r3 === 'ran 1' && r4 === 'ran 1', 'RED (the look\'s answer not read; what the words do not say let through, in copies): both run', { r3, r4 });
  const r5 = await turn(TO_ALL, { Orch: orch('const no = kept();', "const no = { code: 'mode_keeps_folder', error: 'x' };", 'asked-once') }), r6 = await one(orch('if (no && at.places && look.busy === true) {', 'if (false) {', 'busy-as-outside'), IN, 'write-auto', { free: false });
  const r7 = await turn(TO_PLAN, { Orch: orch('      { const no = changesNothing(); if (no) return no; }\n      tr = tierNow', '      tr = tierNow', 'plan-late'), grant: 'write-ask' }, AWAY);
  ok(r5 === `${KEPT} 0` && r6 === `${KEPT} 0` && r7 === 'api_pending 0', 'RED (the mode not asked again; a busy pool taken for a place outside; a turn to a plan not heard, in copies): a person\'s pick is not followed, the agent reads that its own folder is outside, a plan files a card', { r5, r6, r7 });
}

console.log('④ Codex: a person\'s yes, and a mode picked while a turn runs');
{
  const J1 = (x) => JSON.parse(JSON.stringify(x)), WS = { sandbox: 'workspace-write', approval: 'on-request' }, stub = () => { };
  /** a Codex conversation behind the hub's real reader of its wrapper's records; `disk` = its kept record */
  const codex = async ({ rel = CXR, as = {}, ...parts } = {}) => { const w = await world({ as: { backend: 'codex', _permissionMode: 'default', _modeSaid: { ...WS }, ...as }, ...parts }), s = w.me, disk = { rec: { name: 'x' } }; let data = null;
    Object.assign(s, { sockName: 'cw-folder', buffer: '', forkedFrom: [], _picks: { saved: true } });
    (typeof rel === 'string' ? load(rel) : rel).create({ engine: {}, deliverRef: null, permissionRulesRef: null }).attach(s, 'w-1', { onData(cb) { data = cb; }, onExit: stub, write: stub }, { feedLive: stub, broadcastToSession: stub, broadcastActiveSessions: stub, readSessionMeta: () => disk.rec, writeSessionMeta: (n, m) => { disk.rec = J1(m); return Promise.resolve(true); }, updateSessionTodos: stub });
    w.disk = disk; w.say = (...recs) => { for (const r of recs) data(JSON.stringify(r) + '\n'); }; return w; };
  const ev = (type, o = {}) => ({ type: 'event_msg', payload: { type, ...o } }), RUNS = (id, command, cwd = PROJ) => ev('exec_command_begin', { call_id: id, command, cwd }), ENDS = (id) => ev('exec_command_end', { call_id: id }), SAYS = (rid, decision) => ({ type: 'server_request_resolved', payload: { id: rid, decision, answers: null } });
  const ASK = (rid, id, command, cwd = PROJ, more = {}) => ({ type: 'server_request', payload: { id: rid, method: 'item/commandExecution/requestApproval', params: { threadId: CONV, itemId: id, command, cwd, ...more } } }), sh = (line) => `/bin/zsh -lc '${line}'`, CALL = (...a) => `vibespace-channels api mount:s1 rclone ${a.join(' ')}`;
  /** a command that was shown, said yes to, and runs */
  const YES = (command, cwd = PROJ, id = 'c1') => [RUNS(id, command, cwd), ASK(7, id, command, cwd), SAYS(7, 'accept')], LINE = sh(CALL(...AWAY));
  const SCENES = [
    ['the very command that was shown', YES(LINE), AWAY, PROJ, 'ran'], ['with no shell around it', YES(CALL(...AWAY)), AWAY, PROJ, 'ran'], ['a yes for the whole conversation, to that command', [RUNS('c1', LINE), ASK(7, 'c1', LINE), SAYS(7, 'acceptForSession')], AWAY, PROJ, 'ran'], ['its yes told before its start', [ASK(7, 'c1', LINE), SAYS(7, 'accept'), RUNS('c1', LINE)], AWAY, PROJ, 'ran'],
    ['among other steps, with the tool\'s own words and an output kept aside', YES(sh('cd sub && /opt/bin/vibespace-channels api mount:s1 --why "for the report; see it" rclone copy VS:bucket/r.pdf ' + `${OUT}/r.pdf 2>&1 | tail -n 3`)), AWAY, PROJ, 'ran'],
    ['a path beside the folder, from that folder', YES(sh(CALL('copyto', 'VS:bucket/r.pdf', '../other/r.pdf'))), ['copyto', 'VS:bucket/r.pdf', '../other/r.pdf'], PROJ, 'ran'], ['a path from a folder the line goes to', YES(sh(`cd ${OUT} && ${CALL('copy', 'VS:bucket/r.pdf', './r.pdf')}`)), IN, OUT, 'ran'], ['one whose places its words do not name', YES(sh(CALL('copy', './a', 'VS:bucket/a', '--no-such'))), ['copy', './a', 'VS:bucket/a', '--no-such'], PROJ, 'ran'],
    ['nobody has answered yet', [RUNS('c1', LINE), ASK(7, 'c1', LINE)], AWAY, PROJ, KEPT], ['a no', [RUNS('c1', LINE), ASK(7, 'c1', LINE), SAYS(7, 'decline')], AWAY, PROJ, KEPT], ['nobody was asked', [RUNS('c1', LINE)], AWAY, PROJ, KEPT], ['a yes to an address of the network', [RUNS('c1', LINE), ASK(7, 'c1', LINE, PROJ, { networkApprovalContext: { host: 'example.com' } }), SAYS(7, 'accept')], AWAY, PROJ, KEPT],
    ['the command has ended', [...YES(LINE), ENDS('c1')], AWAY, PROJ, KEPT], ['the turn has ended', [...YES(LINE), ev('task_complete', { turn_id: 't1' })], AWAY, PROJ, KEPT],
    ['another place', YES(LINE), ['copy', 'VS:bucket/r.pdf', `${OUT}/s.pdf`], PROJ, KEPT], ['one word more than was shown', YES(LINE), [...AWAY, '-v'], PROJ, KEPT], ['one word less', YES(sh(`${CALL(...AWAY)} --dry-run`)), AWAY, PROJ, KEPT], ['another storage', YES(LINE.replace('mount:s1', 'mount:s2')), AWAY, PROJ, KEPT],
    ['with a setting of its environment before it', YES(sh(`LC_ALL=C ${CALL(...AWAY)}`)), AWAY, PROJ, 'ran'], ['a path the shell makes at run time', YES(sh(CALL('copyto', 'VS:bucket/r.pdf', '../other/r*.pdf'))), ['copyto', 'VS:bucket/r.pdf', '../other/r*.pdf'], PROJ, KEPT],
    ['its name behind another command', YES(sh(`echo ${CALL(...AWAY)}; ./get.sh`)), AWAY, PROJ, KEPT], ['its name in a comment', YES(sh(`./get.sh # as in; ${CALL(...AWAY)}`)), AWAY, PROJ, KEPT], ['a word glued to where the output goes', YES(sh(`${CALL(...AWAY)} --dry-run>log; ./get.sh`)), AWAY, PROJ, KEPT],
    ['words that stand there as another call\'s values', YES(sh(CALL('copy', 'VS:bucket/a', './a', '--exclude', 'rclone', ...AWAY))), AWAY, PROJ, KEPT], ['a sub-agent\'s command, whose end is not told', [ASK(7, 'c9', LINE, PROJ, { threadId: 'c0ffee00-0000-4000-8000-00000000f009' }), SAYS(7, 'accept')], AWAY, PROJ, KEPT], ['a relative path from another folder than the one shown', YES(sh(CALL('copyto', 'VS:bucket/r.pdf', '../r.pdf'))), ['copyto', 'VS:bucket/r.pdf', '../r.pdf'], path.join(PROJ, 'sub', '..', '..', 'other'), KEPT],
    ['a second command with the same words, which nobody was asked about', [...YES(LINE), RUNS('c2', LINE)], AWAY, PROJ, KEPT],
  ];
  const wrongOf = async (parts = {}, scenes = SCENES) => { const wrong = []; for (const [name, recs, args, cwd, is] of scenes) { const w = await codex(parts); w.say(...recs); const r = await w.call(args, cwd); if (r.code !== is || w.ran.length !== (is === 'ran' ? 1 : 0)) wrong.push(`${name}: ${r.code}`); } return wrong; }, names = (l) => l.map((x) => x.slice(0, x.lastIndexOf(':')));
  const wrong = await wrongOf();
  ok(SCENES.length === 27 && same(wrong, []), 'a call goes behind a person\'s yes only while the command they saw runs, and only as it stood there: the storage, every word, and the folder where a path hangs on it; another call of the same moment is held to the folder as ever', wrong);
  const w1 = await codex(); w1.say(...YES(LINE)); const beside = (await w1.call(['copy', 'VS:bucket/r.pdf', `${OUT}/s.pdf`])).error, w2 = await codex({ as: { _modeSaid: { sandbox: 'read-only', approval: 'on-request' } } }), shut = (await w2.call(AWAY)).code; w2.say(...YES(LINE)); const opened = (await w2.call(AWAY)).code;
  ok(/ A yes your person gave this command counts here where the command shown names this very call, written out: its paths in full, no variable, no step of a script\. /.test(beside), 'a call that the yes beside it does not reach is told what one has to look like', beside);
  ok(shut === 'mode_changes_nothing' && opened === 'ran', 'the same in a read-only sandbox whose agent may ask to leave it: refused, and not behind a yes', { shut, opened });
  const reach = (a, b, tag) => copy(ROUTES, "require('./mode-reach.js')", `require(${JSON.stringify(MUT.write(REACH, anchored(text(REACH), a, b, tag), tag))})`, `${tag}-routes`);
  const route = (a, b, tag) => copy(ROUTES, a, b, tag);
  // each rule left out of a copy: the scene it stands for goes behind the yes, and the first scene still does
  const LEFT_OUT = [['a second command with the same words, which nobody was asked about', reach('shows.length > 0 && shows.every((r) => r.yes &&', 'shows.some((r) => r.yes &&', 'any-yes')], ['another place', route('call.every((a, k) => a === rest[k])', 'true', 'words-unread')], ['another storage', route('w[1] === cred && rest.length', 'rest.length', 'storage-unread')],
    ['words that stand there as another call\'s values', route('rest = w.slice(i);', 'rest = w.slice(-call.length);', 'tail-only')], ['a relative path from another folder than the one shown', reach('cwd === null || c.cwd === cwd', 'true', 'folder-unread')], ['a path the shell makes at run time', reach(' && !made.slice(n).some(Boolean)', '', 'made-later')],
    ['its name behind another command', reach("words.findIndex((w) => !/^[A-Za-z_]\\w*=/.test(w))", "words.findIndex((w) => w.endsWith(tool))", 'anywhere')], ['its name in a comment', reach("  if (line.some((g) => g.words.some((w) => w[0] === '#'))) return calls;\n", '', 'comment-read')], ['a word glued to where the output goes', reach('glued = true;', ';', 'glued-dropped')]];
  const heard = (a, b, tag) => copy(CXR, "require('../../mode-reach.js')", `require(${JSON.stringify(MUT.write(REACH, anchored(text(REACH), a, b, tag), tag))})`, `${tag}-heard`), FIRST = SCENES[0], sceneOf = (n) => SCENES.find((x) => x[0] === n);
  const HEARD = [['the command has ended', heard("  else if (kind === 'exec_command_end') st.runs.delete(String(p.call_id));\n", '', 'never-ends')], ['the turn has ended', heard("if (TURN_EDGES.includes(kind)) s._cmdYes = null;\n  else if", 'if', 'turn-never-ends')],
    ['a yes to an address of the network', heard(' && !p.params.networkApprovalContext', '', 'network-yes')], ['a sub-agent\'s command, whose end is not told', heard(' && (!p.params.threadId || p.params.threadId === (s.backendSessionId || s.claudeSessionId))', '', 'any-thread')]];
  const same2 = async (n, parts) => { const w = await wrongOf(parts, [sceneOf(n), FIRST]); return same(w, [`${n}: ran`]) ? null : `${n}: ${w.join(' · ') || 'still refused'}`; }, held = [];
  for (const [n, AR] of LEFT_OUT) held.push(await same2(n, { AR }));
  for (const [n, rel] of HEARD) held.push(await same2(n, { rel }));
  const deaf = await wrongOf({ rel: copy(CXR, '            reach.noteCommand(session, msg);\n', '', 'yes-unheard') });
  ok(held.length === 13 && same(held.filter(Boolean), []) && same(names(deaf), SCENES.filter((s) => s[4] === 'ran').map((s) => s[0])), 'RED (each of thirteen rules left out of a copy): the call it stands for rides on the yes; the yes not heard: a person is refused behind their own', { held: held.filter(Boolean), deaf });

  // TWO MODES IN ONE TURN: `wrapper_meta` names the pick, `turn_context` what the turn began under
  const NONE = { sandbox: 'read-only', approval: 'never' }, WIDE = { sandbox: 'danger-full-access', approval: 'never' }, words = (m) => ({ approvalPolicy: m.approval, sandbox: m.sandbox }), PICK = (m, mode = 'default') => ({ type: 'wrapper_meta', payload: { threadId: CONV, permissionMode: mode, ...words(m) } }), TURN = (m) => ({ type: 'turn_context', payload: { turn_id: 't', cwd: PROJ, ...(m ? { told: words(m) } : {}) } });
  const seen = async (recs, parts = {}, args = AWAY) => { const w = await codex(parts); w.say(...recs); const r = await w.call(args); return { code: r.code, error: r.error, w }; };
  const MODES = [['a wider pick, the turn running on', [PICK(WS), TURN(WS), PICK(WIDE)], KEPT], ['…the next turn', [PICK(WS), TURN(WS), PICK(WIDE), TURN(WIDE)], 'ran'], ['a turn the program began by itself, before it was told', [PICK(WS), TURN(WS), PICK(WIDE), TURN(WS)], KEPT], ['a narrower pick', [PICK(WIDE), TURN(WIDE), PICK(WS)], KEPT],
    ['a pick of read only', [PICK(WIDE), TURN(WIDE), PICK(NONE, 'read-only')], 'mode_changes_nothing'], ['a read-only turn, a wider pick', [PICK(NONE, 'read-only'), TURN(NONE), PICK(WS)], 'mode_changes_nothing'], ['a wrapper of an older start, which tells no turn', [PICK(WS), TURN(null), PICK(WIDE)], 'ran']];
  const modes = async (parts) => { const bad = []; for (const [name, recs, is] of MODES) { const r = await seen(recs, parts); if (r.code !== is) bad.push(`${name}: ${r.code}`); } return bad; }, m0 = await modes();
  ok(MODES.length === 7 && same(m0, []), 'the narrower of the two answers: a wider pick opens no door to the turn that never heard it, a narrower one counts at once, and a wrapper that tells no turn goes by the pick', m0);
  const a = await seen(MODES[0][1]), b = await seen(MODES[5][1]);
  ok(a.error.includes('This turn began in a mode in which nothing outside its folder is changed without asking, and nobody was asked about this; the mode picked since then counts from the next turn on.') && /who can send the next message, which begins a turn in the mode picked; or set this storage/.test(a.error) && b.error.includes('This turn began in a read-only sandbox, which changes nothing, and this command follows it: the mode picked since then counts from the next turn on.') && /who can send the next message, which begins a turn in the mode picked\. Until then /.test(b.error), 'and its words say that the mode picked counts from the next turn on', { a: a.error, b: b.error });
  ok(same(a.w.disk.rec.modeSaid, { ...WIDE, turn: WS }), 'both are in the conversation\'s record, for a restart of the hub hears neither again', a.w.disk.rec.modeSaid || null);
  const BACK = { as: { _permissionMode: null, _modeSaid: null, _valuesNotKnown: true } }, UNREAD = { type: 'wrapper_meta', payload: { threadId: CONV, permissionMode: '', approvalPolicy: '', sandbox: '' } }, runs = async (parts) => [await seen([UNREAD, TURN(null)], { ...BACK, ...parts }), await seen([UNREAD, TURN(null), PICK(WS)], { ...BACK, ...parts }), await seen([UNREAD, TURN(null), PICK(WIDE), TURN(WIDE)], { ...BACK, ...parts })].map((r) => r.code);
  const b0 = await runs(), b1 = await runs({ AR: reach('modeNotRead(s) && ', 'false && ', 'taken-for-default') });
  ok(same(b0, ['ran', KEPT, 'ran']) && same(b1, [KEPT, KEPT, 'ran']), 'back in a program that ran already, whose mode nobody has read, nothing is added until a person picks one there; RED (a copy): it is held to a default nobody picked', { b0, b1 });
  const n1 = await modes({ AR: reach('return turn && NARROWEST_FIRST', 'return false && NARROWEST_FIRST', 'pick-alone') }), n2 = await modes({ rel: copy(CXR, 'reach.codexHears(session._modeSaid, msg.type, payload)', "(msg.type === 'wrapper_meta' ? reach.codexHears(session._modeSaid, msg.type, payload) : null)", 'turn-unheard') }), late = [MODES[0][0], MODES[2][0], MODES[5][0]];
  ok(same(names(n1), late) && same(names(n2), late), 'RED (the pick alone; the turn\'s own word not heard, in copies): a wider pick opens the door to a turn that runs under the narrower one', { n1, n2 });

  // the real wrapper, over a stand-in Codex: a turn runs; a wider mode is picked; a message waits in the program's own line and begins its turn; then a message of a person's
  const tellsOf = (w) => w.events('task_started').map((p) => { const c = w.recs.find((r) => r && r.type === 'turn_context' && r.payload.turn_id === p.turn_id); return c && c.payload.told ? `${c.payload.told.approvalPolicy} ${c.payload.told.sandbox}` : 'nothing'; });
  const start = makeStart(at('wrap')), once = async (tag, ms, script) => { const w = start(`${tag}-${ms}`, script ? { script } : {}); const up = await w.up(), ran = await w.running(`HOLDMS-${ms}- one`, 'm-1'); w.send({ type: 'set-permission-mode', mode: 'yolo' });
    const heard = await until(() => w.recs.some((r) => r && r.type === 'wrapper_meta' && r.payload.sandbox === 'danger-full-access'), 6000); w.send(person('two', 'm-2')); const two = await until(() => w.events('task_complete').length >= 2, 12000 + ms), queued = w.rpc().filter((r) => r.method === 'thread/queue/add').length === 1; w.send(person('three', 'm-3')); const three = await until(() => w.events('task_complete').length >= 3, 12000);
    const told = tellsOf(w); await w.end(); return { all: up && ran && heard && two && queued && three, queued, told }; };
  const toldOf = async (tag, script) => { let r = null; for (const ms of [1200, 5000, 15000]) { r = await once(tag, ms, script); if (r.all) break; } return r; };   // the scene stands only where the second message met the running turn: on a loaded machine it is played again, with a longer turn
  // …and one that went back into a program that ran already: it tells that program nothing, so it says nothing of the turn either, until a person picks a mode there
  const backIn = async (tag, script) => { const w = start(tag, { env: { CODEX_WEBUI_AS_IT_RUNS: '1' }, ...(script ? { script } : {}) }), up = await w.up(), ran = await w.running('one', 'm-1'), one = await until(() => w.events('task_complete').length >= 1, 12000); w.send({ type: 'set-permission-mode', mode: 'yolo' });
    const heard = await until(() => w.recs.some((r) => r && r.type === 'wrapper_meta' && r.payload.sandbox === 'danger-full-access'), 6000); w.send(person('two', 'm-2')); const two = await until(() => w.events('task_complete').length >= 2, 12000), sent = w.rpc().filter((r) => r.method === 'turn/start').map((r) => r.params.approvalPolicy || 'none'), told = tellsOf(w); await w.end(); return { all: up && ran && one && heard && two, sent, told }; };
  const [real, red, back, backRed] = await Promise.all([toldOf('told'), toldOf('told-red', MUT.write(WRAPPER, anchored(text(WRAPPER), '    turnPolicy = threadPolicy;\n', '    turnPolicy = currentPermission;\n', 'the-pick-told'), 'the-pick-told')), backIn('back'), backIn('back-red', MUT.write(WRAPPER, anchored(text(WRAPPER), '  threadPolicy = asItRuns ? null : currentPermission;   // the same', '  threadPolicy = currentPermission;   // the same', 'told-unsent'), 'told-unsent'))]), D = 'on-request workspace-write', Y = 'never danger-full-access';
  ok(real.all && same(real.told, [D, D, Y]), 'the wrapper says of each turn what it began under: the one that ran, the one the program began from its own line before it was told, and the next one of ours', real);
  ok(back.all && same(back.sent, ['none', 'never']) && same(back.told, ['nothing', Y]) && backRed.all && same(backRed.told, ['on-request workspace-write', Y]), 'back in a program that ran already the wrapper hands its turn no mode and says none of it, until one is picked; RED (a copy): it says a mode that program never heard', { back, backRed });
  ok(red.all && same(red.told, [D, Y, Y]), 'RED (the pick stated in its place, in a copy): the turn that never heard it is said to be wide', red);
}
pool.close();
report();
