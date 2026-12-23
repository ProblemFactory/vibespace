#!/usr/bin/env node
// test-channel-api-place — WHERE A STORAGE'S DOWNLOAD LANDS (row B-b9e9, 主开发 r16388, lane bl-storage): `vibespace-channels api mount:<id>
// rclone copy VS:x <place>` is written on this machine by the hub's own child, and it ran as a READ whatever the place was.
//   ① THE PLACE, by the real judge (src/server/channel-download-place.js) over real folders and the hub's real file pool: the conversation's
//      own folder, the temp folder and ~/Downloads are a read's; any other place, a store, a link that leads out or nowhere, a folder that
//      holds a home, and a place that cannot be looked at are not
//   ② THE DOOR, by the real orchestrator over a stand-in storage: elsewhere is refused under Read, a card under «ask each», and runs as
//      before under auto and full trust; the tier is asked again after the look; everything that is no download is judged as before
//   ③ THE WIRING: the hub hands the judge its own pool and data, and the conversation's folder by its own record
//   Each rule with a red copy: ② the release's own road among them (the place never asked)
import { landingWriter, scratchDir, anchored } from './scratch.mjs';   // §113: the first import after node's own
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const { SafeFs } = require(path.join(ROOT, 'src/safe-fs.js'));
const F = require(path.join(ROOT, 'src/channel-api.js')), ACL = require(path.join(ROOT, 'src/channel-acl.js'));
const CARD = require(path.join(ROOT, 'src/channel-api-card.js')), PLACE = require(path.join(ROOT, 'src/server/channel-download-place.js')), ORCH = require(path.join(ROOT, 'src/server/channel-api.js'));
const text = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const MUT = mutantCopies('channel-api-place', ROOT);
const placeCopy = (a, b, tag) => MUT.load('src/server/channel-download-place.js', anchored(text('src/server/channel-download-place.js'), a, b, tag), tag);
const orchCopy = (a, b, tag) => MUT.load('src/server/channel-api.js', anchored(text('src/server/channel-api.js'), a, b, tag), tag);

// ── the machine: a home with its stores and its Downloads, a project in it, another project, VibeSpace's data, a temp folder ──
const base = fs.realpathSync(scratchDir('channel-api-place'));
const at = (...p) => path.join(base, ...p);
for (const d of ['home/.ssh', 'home/.config', 'home/Downloads', 'home/proj/.git/hooks', 'home/proj/sub', 'home/other', 'hub/data', 'tmp', 'elsewhere']) fs.mkdirSync(at(d), { recursive: true });
fs.writeFileSync(at('home/proj/file.txt'), 'x');
fs.symlinkSync(at('elsewhere'), at('home/proj/out'));                 // a link that leads out of the project
fs.symlinkSync(at('nowhere/yet'), at('home/proj/dead'));              // a link that leads nowhere
fs.symlinkSync(at('home/proj'), at('elsewhere/way-in'));              // another way to the project
fs.writeFileSync(at('home/Downloads/x.pdf'), 'x');
fs.symlinkSync(at('home/Downloads/x.pdf'), at('elsewhere/x.pdf'));    // a name elsewhere that is a link into ~/Downloads
const HOME = at('home'), PROJ = at('home/proj'), OTHER = at('home/other'), OUT = at('elsewhere'), TMP = at('tmp'), DATA = at('hub/data');
const pool = new SafeFs({ poolSize: 2 });
await Promise.all([pool.call('realpath', { path: base }), pool.call('realpath', { path: base })]);   // both workers up: their start is no look's time (a look past its bound ends its worker, and the pool then refuses that path for a while)
const looks = [];
let flying = 0, most = 0;
const counted = { call: async (op, payload, o) => { looks.push(o); most = Math.max(most, ++flying); try { return await pool.call(op, payload, o); } finally { flying--; } } };
const judgeOf = (Mod, o = {}) => Mod.create({ safeFs: () => counted, dataDir: DATA, homedir: () => HOME, tmpdir: () => TMP, blocked: () => false, lookMs: 15000, judgeMs: 60000, ...o }).judge;   // the bounds: a loaded machine is not a storage that does not answer

console.log('① the place, over real folders and the real file pool');
const CASES = [
  // [name, target, the run's folder, the conversation's own folder, a read?, a copyto?]
  ['a file beside', './report.pdf', PROJ, PROJ, true],
  ['the folder itself', '.', PROJ, PROJ, true],
  ['a folder that is not there yet', 'sub/new/deep.txt', PROJ, PROJ, true],
  ['up, and still inside', '../r.pdf', at('home/proj/sub'), PROJ, true],
  ['a name spelled ~ (rclone does not read it as the home)', '~/x', PROJ, PROJ, true],
  ['the temp folder', at('tmp/a.pdf'), PROJ, PROJ, true],
  ['~/Downloads', at('home/Downloads/a.pdf'), PROJ, PROJ, true],
  ['by another way into the project', './a.pdf', at('elsewhere/way-in'), PROJ, true],
  ['a folder of a conversation started in the home', 'notes/a.txt', HOME, HOME, true],
  ['from the root, elsewhere', at('elsewhere/a.pdf'), PROJ, PROJ, false],
  ['another project', '../other/a.pdf', PROJ, PROJ, false],
  ['the home beside the project', '../a.pdf', PROJ, PROJ, false],
  ['through a link that leads out', 'out/a.pdf', PROJ, PROJ, false],
  ['a link that leads nowhere', 'dead', PROJ, PROJ, false],
  ['under a link that leads nowhere', 'dead/a.pdf', PROJ, PROJ, false],
  ['a file in the way', 'file.txt/a.pdf', PROJ, PROJ, false],
  ['the run\'s folder is not the conversation\'s', './a.pdf', OTHER, PROJ, false],
  ['no folder on the hub\'s record', './a.pdf', PROJ, null, false],
  ['the temp folder, with none on record', at('tmp/a.pdf'), PROJ, null, true],
  ['the project\'s .git', '.git/hooks/post-merge', PROJ, PROJ, false],
  ['a key folder made inside the project', 'sub/.ssh/id', PROJ, PROJ, false],
  ['a settings file of the home', '.bashrc', HOME, HOME, false],
  ['a settings folder of the home', '.config/a', HOME, HOME, false],
  ['over the whole home', '.', HOME, HOME, false],
  ['VibeSpace\'s own data', at('hub/data/a.json'), PROJ, at('hub'), false],
  ['a folder that holds VibeSpace\'s data', '..', at('hub/data'), at('hub'), false],
  ['a copyto to a name elsewhere that is a link into ~/Downloads', at('elsewhere/x.pdf'), PROJ, PROJ, false, true],
  ['a copyto beside', './report.pdf', PROJ, PROJ, true, true],
  ['seventy parts that are not there', Array(70).fill('n').join('/'), PROJ, PROJ, false],
];
const readsOf = async (judge) => { const out = {}; for (const [name, target, cwd, folder, , file] of CASES) out[name] = await judge({ target, cwd, folder, file: file === true }); return out; };
const WANT = Object.fromEntries(CASES.map((c) => [c[0], c[4]]));
const wrong = (got) => Object.keys(WANT).filter((k) => got[k].ok !== WANT[k]);
{
  const got = await readsOf(judgeOf(PLACE)), bad = wrong(got);
  ok(CASES.length === 29 && bad.length === 0, 'a download is a read under the conversation\'s own folder, the temp folder and ~/Downloads, by the place it really lands in; every other place is a change', bad.map((k) => `${k}: ${JSON.stringify(got[k])}`));
  ok(got['a file beside'].path === at('home/proj/report.pdf') && got['by another way into the project'].path === at('home/proj/a.pdf') && got['a name spelled ~ (rclone does not read it as the home)'].path === at('home/proj/~/x'), 'the place is the real one, links followed, and a ~ stays a name', [got['a file beside'], got['by another way into the project']]);
  const out = got['through a link that leads out'].why, held = got['over the whole home'].why, dead = got['a link that leads nowhere'].why;
  ok(out.includes(`«out/a.pdf» would land at ${OUT}/a.pdf; `) && out.includes(`own folder (${PROJ})`) && out.includes(`the temp folder (${TMP})`) && out.includes('~/Downloads') && /which holds a whole home folder/.test(held) && held.includes('name the file (copyto … ./report.pdf)') && /could not be told now/.test(dead), 'the reason says where the file would have landed and where a read may put one', { out, held, dead });
  ok(got['no folder on the hub\'s record'].why.includes('own folder (not known here)'), 'with no folder on record the reason says so', got['no folder on the hub\'s record'].why);

  // a place that cannot be looked at is never a read — and one on a storage known not to answer is not even asked
  const hangs = { call: (op, { path: p, paths }) => (String(p || paths[0]).startsWith(PROJ) ? Promise.reject(Object.assign(new Error('Storage not responding'), { status: 503, safeFsTimeout: true })) : pool.call(op, p ? { path: p } : { paths })) };
  const ask = { target: './a.pdf', cwd: PROJ, folder: PROJ };
  const late = await judgeOf(PLACE, { safeFs: () => hangs })(ask), none = await judgeOf(PLACE, { safeFs: () => null })(ask);
  looks.length = 0;
  const shut = await judgeOf(PLACE, { blocked: (p) => p.startsWith(base) })(ask), shutLooks = looks.length;
  // never in a person's way: one look at a time, on an idle worker only, asked again while none is idle, and not for ever
  const noIdle = () => Promise.reject(Object.assign(new Error('every worker is busy'), { code: 'no-idle-worker' }));
  const politeOf = async (Mod) => { looks.length = 0; most = 0; let busy = 2; const r = await judgeOf(Mod, { safeFs: () => ({ call: (op, p, o) => (busy-- > 0 ? noIdle() : counted.call(op, p, o)) }) })(ask); return { ok: r.ok, most, idle: looks.length > 0 && looks.every((o) => o.idleOnly === true) }; };
  const polite = await politeOf(PLACE), pushy = await politeOf(placeCopy('{ timeoutMs: lookMs, idleOnly: true }', '{ timeoutMs: lookMs }', 'queues'));
  const never = await judgeOf(PLACE, { safeFs: () => ({ call: noIdle }), judgeMs: 250 })(ask);
  ok(polite.ok === true && polite.most === 1 && polite.idle === true && never.ok === false && /could not be told now/.test(never.why), 'the looks go one at a time and only to an idle worker (a person\'s long copy is never ended by one); with none idle they are asked again, and past the bound it is not known', { polite, never });
  ok(pushy.ok === true && pushy.idle === false, 'RED (a look that may queue behind a busy worker, in a copy): its own bound would end that worker and what it was doing', pushy);
  const shutHome = await judgeOf(PLACE, { blocked: (p) => p === at('home/Downloads') })(ask);
  ok([late, none, shut].every((r) => r.ok === false && /could not be told now/.test(r.why)) && shutLooks === 0, 'a folder that does not answer, a hub with no file pool, a storage known to be down: not known, so not a read; the last is never asked', { late, none, shut, shutLooks });
  ok(shutHome.ok === true, 'a ~/Downloads that does not answer takes nothing from a download into the project', shutHome);

  const red = async (a, b, tag, keys, name, o) => { const g = await readsOf(judgeOf(placeCopy(a, b, tag), o)); ok(keys.every((k) => g[k].ok === true), `RED (${name}, in a copy): ${keys.join('; ')} would pass as a read`, keys.map((k) => g[k])); };
  await red('rFolder = await realOf(folder, until);', 'rFolder = await realOf(cwd, until);', 'calls-folder', ['the run\'s folder is not the conversation\'s', 'no folder on the hub\'s record'], 'the folder the call names taken for the conversation\'s');
  await red('real = await realOf(lexical, until);', 'real = lexical;', 'spelling', ['through a link that leads out', 'a link that leads nowhere'], 'the words judged, not the real place');
  await red('      if (!links || links[0] !== false) return null;\n', '', 'dead-link', ['a link that leads nowhere', 'under a link that leads nowhere'], 'a link that leads nowhere read as «no such name»');
  await red('if ([home, rHome, dataDir, rData].some((d) => d && under(d, real)))', 'if (false)', 'holds', ['over the whole home', 'a folder that holds VibeSpace\'s data'], 'a folder that holds a store not judged');
  await red(', ...(beside && beside !== real ? [{ file: asked, paths: [beside] }] : [])]', ']', 'link-replaced', ['a copyto to a name elsewhere that is a link into ~/Downloads'], 'only the link\'s end judged, though rclone puts the file in the link\'s own place');
  await red('rest.length <= MISSING_MAX', 'true', 'unbounded', ['seventy parts that are not there'], 'the parts not counted');
  await red('const no = BV.writePathVerdict(', 'const no = ((c, o) => (o.allow.concat(o.sessionRoot || []).some((d) => under(real, d)) ? null : {}))(', 'no-stores', ['the project\'s .git', 'a key folder made inside the project', 'a settings file of the home', 'a settings folder of the home'], 'the three places without the stores');
}

console.log('② the door: the class by the place, on every tier');
const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] };
const quiet = { log() {}, info() {}, warn() {}, error() {} };
/** a world: the real orchestrator over ONE stand-in storage that records what it was asked to run (and asks the tier again, as the real one) */
async function world(Orch, { place = judgeOf(PLACE) } = {}) {
  const e = { rows: [] }, ran = [], waiting = [];
  Object.assign(e, { apiAccounts: () => [], apiGrants: () => e.rows, apiTierFor: (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows), apiCredential: () => null,
    setApiGrants: async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; } });
  const mounts = { directStorages: () => [{ mountId: 's1', name: 'Bucket', type: 's3', paced: [], oneAtATime: false }], directRemote: () => 'VS:bucket', directPaceOf: () => ({ flags: [] }), directReadyOf: () => null, unreadWords: () => null,
    runDirect: async (id, argv, o) => { const no = o.mayStart ? o.mayStart() : null; if (no) return { ok: false, started: false, ...no }; ran.push({ argv: argv.join(' '), cwd: o.cwd }); for (const w of waiting.splice(0)) w(true); return { ok: true, started: true, exitCode: 0, stdout: 'done', stderr: '', bytes: 4, ms: 1 }; } };
  const dataDir = fs.mkdtempSync(at('d-'));
  const api = Orch.create({ dataDir, engine: e, getMounts: () => mounts, downloadPlace: place, fetchFn: async () => { throw new Error('no vendor on this road'); }, writer: landingWriter(), log: quiet });
  return { api, ran, grant: (tier) => api.setTiers('mount:s1', tier ? [{ principal: A, tier }] : [], { by: 'user' }), cards: () => (api.ownerView().proposals || []),
    runs: () => new Promise((res) => { waiting.push(res); setTimeout(() => res(false), 10000); }) };   // the next start, or false after ten seconds (the timer holds the process: a press that starts nothing is a red by name)
}
const call = (w, args, o = {}) => w.api.call(A, { cred: 'mount:s1', rclone: args, cwd: PROJ, folder: PROJ, ...o });
const IN = ['copy', 'VS:bucket/report.pdf', './report.pdf'], AWAY = ['copy', 'VS:bucket/report.pdf', at('elsewhere/report.pdf')], AWAY_TO = ['copyto', 'VS:bucket/report.pdf', '../other/r.pdf'];
const doorOf = async (Orch, o) => {
  const r = {}, w = await world(Orch, o);
  await w.grant('read');
  r.readIn = await call(w, IN); r.readAway = await call(w, AWAY); r.readTo = await call(w, AWAY_TO); r.readRan = w.ran.length;
  await w.grant('write-ask');
  r.askIn = await call(w, IN); r.askAway = await call(w, AWAY); r.askRan = w.ran.length; r.cards = w.cards().filter((p) => p.status === 'pending').length;
  const card = w.cards().find((p) => p.status === 'pending'); r.tech = card ? CARD.cardModel(card).tech : null;
  if (card) { const next = w.runs(); r.approved = await w.api.approve(card.id, { digest: card.digest }); r.started = await next; r.last = w.ran[w.ran.length - 1]; }
  for (const tier of ['write-auto', 'write-all']) { await w.grant(tier); const n = w.ran.length, x = await call(w, AWAY); r[tier] = x.ok === true && w.ran.length === n + 1; }
  return r;
};
{
  const d = await doorOf(ORCH);
  ok(d.readIn.ok === true && d.readAway.code === 'api_tier_read' && d.readTo.code === 'api_tier_read' && d.readRan === 1, 'under Read a download into the project runs; one to another place (copy, copyto) is refused and nothing runs', { in: d.readIn.code || 'ran', away: d.readAway.code || 'ran', to: d.readTo.code || 'ran', ran: d.readRan });
  ok(d.readAway.error.includes('this download is a change: ') && d.readAway.error.includes(`would land at ${OUT}/report.pdf`) && /a write needs the user to widen it/.test(d.readAway.error), 'the refusal says why a download is a change there, and what the user can do', d.readAway.error);
  ok(Array.isArray(d.tech) && d.tech.length === 3 && d.tech[2] === `lands at ${OUT}/report.pdf`, 'the card\'s technical lines say where the file would land', d.tech);
  ok(d.askIn.ok === true && d.askAway.code === 'api_pending' && d.askRan === 2 && d.cards === 1 && d.askAway.error.includes('this download is a change: '), 'under «ask each» the project\'s download runs without a card and the other waits for one', { in: d.askIn.code || 'ran', away: d.askAway.code || 'ran', cards: d.cards });
  ok(!!d.approved && d.approved.ok === true && d.started === true && d.last.argv === AWAY.join(' ') && d.last.cwd === PROJ, 'the approved card runs the very command, in the folder it was asked from', { approved: d.approved && d.approved.code, last: d.last });
  ok(d['write-auto'] === true && d['write-all'] === true, 'under auto and under full trust it runs as before', { auto: d['write-auto'], all: d['write-all'] });

  // what is no download is judged as before, and costs no look
  const w = await world(ORCH);
  await w.grant('read'); looks.length = 0;
  const list = await call(w, ['lsf', 'VS:bucket']), up = await call(w, ['copy', './file.txt', 'VS:bucket/file.txt']), colon = await call(w, ['copy', 'VS:bucket/a', './a:b']);
  ok(list.ok === true && up.code === 'api_tier_read' && colon.code === 'api_tier_read' && !/this download is a change/.test(up.error + colon.error) && looks.length === 0, 'a listing runs and an upload is refused as before, with no look at any folder', { list: list.code || 'ran', up: up.code, colon: colon.code, looks: looks.length });
  const lands = (args) => { const v = F.validateRclone({ id: 'mount:s1', rclone: { name: 'VS', remote: 'VS:bucket' } }, args); return v.ok ? v.lands : v.code; };
  ok(lands(IN) === './report.pdf' && lands(['copyto', 'VS:bucket/a', '/x']) === '/x' && [['lsf', 'VS:bucket'], ['copy', './a', 'VS:bucket/a'], ['copy', 'VS:bucket/a', 'VS:bucket/b'], ['move', 'VS:bucket/a', './a']].every((a) => lands(a) === null), 'the pure lists hand on a download\'s destination and no other command\'s', { in: lands(IN), list: lands(['lsf', 'VS:bucket']) });

  // no judge, or one that throws: not known, so not a read
  const bare = await world(ORCH, { place: null }), broken = await world(ORCH, { place: async () => { throw new Error('made up'); } });
  await bare.grant('read'); await broken.grant('read');
  const b1 = await call(bare, IN), b2 = await call(broken, IN);
  ok(b1.code === 'api_tier_read' && b2.code === 'api_tier_read' && bare.ran.length + broken.ran.length === 0 && /could not be judged now/.test(b1.error), 'with no answer about the place nothing runs as a read', { b1: b1.code || 'ran', b2: b2.code || 'ran' });

  // the look is an await: what the person takes away meanwhile is taken away, and a caller who left files no card
  const during = async (Orch, act) => { const w2 = await world(Orch, { place: async () => { await act(w2); return { ok: false, why: 'made up' }; } }); await w2.grant('write-ask'); return w2; };
  const gone = await during(ORCH, (w2) => w2.grant(null)), g = await call(gone, AWAY);
  const ac = new AbortController(), left = await during(ORCH, () => ac.abort()), l = await call(left, AWAY, { signal: ac.signal });
  ok(g.code === 'api_not_granted' && gone.cards().length === 0 && l.code === 'caller-gone' && left.cards().length === 0, 'the access taken away, or the call ended, while the place is judged: refused by name and no card', { g: g.code, l: l.code, cards: [gone.cards().length, left.cards().length] });

  const never = await doorOf(orchCopy("    if (typeof v.lands === 'string') {\n", '    if (false) {\n', 'never-asked'));
  ok(never.readAway.ok === true && never.readTo.ok === true && never.readRan === 3 && never.askAway.ok === true && never.cards === 0, 'RED (the place never asked, the release\'s own road, in a copy): under Read the file is written anywhere, and «ask each» asks nobody', { away: never.readAway.code || 'ran', ran: never.readRan, cards: never.cards });
  const openR = orchCopy('if (!at || at.ok !== true) {', 'if (at && at.ok === false) {', 'unknown-reads'), o1 = await world(openR, { place: null });
  await o1.grant('read');
  ok((await call(o1, IN)).ok === true, 'RED (no answer taken for a yes, in a copy): with no judge every download runs as a read', o1.ran);
  const staleR = orchCopy("      tr = tierNow(ctx, cred);\n      if (tr.tier === 'none') { const no = noTier(ctx);", "      if (tr.tier === 'none') { const no = noTier(ctx);", 'tier-once'), s1 = await during(staleR, (w2) => w2.grant(null)), s = await call(s1, AWAY);
  ok(s.code === 'api_pending' && s1.cards().length === 1, 'RED (the tier not asked again after the look, in a copy): a conversation whose access was taken away files a card', { s: s.code, cards: s1.cards().length });
  const lateR = orchCopy('if (input.signal && input.signal.aborted) { line(req, ', 'if (false) { line(req, ', 'caller-left'), ac2 = new AbortController(), t1 = await during(lateR, () => ac2.abort()), t = await call(t1, AWAY, { signal: ac2.signal });
  ok(t.code === 'api_pending' && t1.cards().length === 1, 'RED (a caller who left not read, in a copy): a card is filed for nobody', { t: t.code, cards: t1.cards().length });
}

console.log('③ the wiring');
{
  const once = (rel, s) => text(rel).split(s).length === 2;
  ok(once('src/server/channels-wiring.js', "const downloads = require('./channel-download-place.js').create({ dataDir, safeFs: () => (app.locals && app.locals.safeFs) || null });") && once('src/server/channels-wiring.js', 'downloadPlace: downloads.judge,'), 'the hub hands the door a judge over its own file pool and its own data folder');
  ok(once('src/agent-routes.js', "folder: s && typeof s.cwd === 'string' ? s.cwd : null") && !/folder: [^,]*b\.(?:cwd|folder)/.test(text('src/agent-routes.js')), 'the conversation\'s folder is the hub\'s own record, never a word of the call');
}
pool.close();
report();
