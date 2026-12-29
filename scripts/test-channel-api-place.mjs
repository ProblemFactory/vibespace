#!/usr/bin/env node
// test-channel-api-place — WHERE A STORAGE'S DOWNLOAD LANDS (row B-b9e9, 主开发 r16388, lane bl-storage): `vibespace-channels api mount:<id>
// rclone copy VS:x <place>` is written on this machine by the hub's own child, and it ran as a READ whatever the place was.
//   ① THE PLACE, by the real judge (src/server/channel-download-place.js) over real folders and the hub's real file pool: the conversation's
//      own folder, the temp folder and ~/Downloads are a read's; any other place, a store, a link that leads out or nowhere, a folder that
//      holds a home, and a place that cannot be looked at are not; its --backup-dir is a second place, judged by the same rule
//   ② THE DOOR, by the real orchestrator over a stand-in storage: elsewhere is refused under Read, a card under «ask each», and runs as
//      before under auto and full trust; the tier is asked again after the look; everything that is no download is judged as before
//   ③ THE FLAGS by which a command that reads writes a file of this machine: refused by name, by the pure list; a copy from the storage that
//      is a change by its words says which words
//   ④ THE WIRING: the hub hands the judge its own pool and data, and the real route the conversation's folder by its own record
//   ⑤ (row B-e14b, 主开发 r18309, lane bl-fleet) THE LEVEL OF NOW, asked where a storage's command waits for nothing any longer: made lower during either wait of the storage's own run, nothing starts and it is judged anew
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
const CARD = require(path.join(ROOT, 'src/channel-api-card.js')), T = require(path.join(ROOT, 'src/channel-touch.js')), PLACE = require(path.join(ROOT, 'src/server/channel-download-place.js')), ORCH = require(path.join(ROOT, 'src/server/channel-api.js'));
const text = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const MUT = mutantCopies('channel-api-place', ROOT);
const placeCopy = (a, b, tag) => MUT.load('src/server/channel-download-place.js', anchored(text('src/server/channel-download-place.js'), a, b, tag), tag);
const orchCopy = (a, b, tag) => MUT.load('src/server/channel-api.js', anchored(text('src/server/channel-api.js'), a, b, tag), tag);

// ── the machine: a home with its stores and its Downloads, a project in it, another project, VibeSpace's data, a temp folder ──
const base = fs.realpathSync(scratchDir('channel-api-place'));
const at = (...p) => path.join(base, ...p);
const WT = 'home/proj/.claude/worktrees/w1';   // the product's own New Session option: a checkout of its own
const WTH = 'home/.claude/worktrees/h1';       // one of a project that is the home itself
for (const d of [WT, `${WT}/sub`, `${WT}/.claude`, WTH, 'home/proj/.claude/worktrees/w2', 'home/proj/.claude/agents', 'home/.ssh', 'home/.config', 'home/Downloads', 'home/proj/.git/hooks', 'home/proj/sub', 'home/other', 'hub/data', 'tmp', 'elsewhere']) fs.mkdirSync(at(d), { recursive: true });
fs.writeFileSync(at('home/proj/file.txt'), 'x');
fs.symlinkSync(at('home/proj'), at('home/way'));                      // the project by another name in the home: a conversation can be started there
fs.symlinkSync(at('elsewhere'), at('home/proj/out'));                 // a link that leads out of the project
fs.symlinkSync(at('nowhere/yet'), at('home/proj/dead'));              // a link that leads nowhere
fs.symlinkSync(at('home/proj'), at('elsewhere/way-in'));              // another way to the project
fs.symlinkSync(at('home/proj'), at(WT, 'up')); fs.symlinkSync(at('home/proj/.claude'), at(WT, 'set'));   // two links in that checkout that lead out of it
fs.writeFileSync(at('home/Downloads/x.pdf'), 'x');
fs.symlinkSync(at('home/Downloads/x.pdf'), at('elsewhere/x.pdf'));    // a name elsewhere that is a link into ~/Downloads
fs.mkdirSync(at('elsewhere/a\u202Eb')); fs.symlinkSync(at('elsewhere/a\u202Eb'), at('home/proj/odd'));   // a plain name whose real place holds a direction mark
const HOME = at('home'), PROJ = at('home/proj'), OTHER = at('home/other'), OUT = at('elsewhere'), TMP = at('tmp'), DATA = at('hub/data'), WAY = at('home/way/.claude/worktrees/w1');
const pool = new SafeFs({ poolSize: 2 });
await Promise.all([pool.call('realpath', { path: base }), pool.call('realpath', { path: base })]);   // both workers up: their start is no look's time (a look past its bound ends its worker, and the pool then refuses that path for a while)
const looks = [];
let flying = 0, most = 0;
const counted = { call: async (op, payload, o) => { looks.push({ ...o, at: payload.path || payload.paths[0] }); most = Math.max(most, ++flying); try { return await pool.call(op, payload, o); } finally { flying--; } } };
const judgeOf = (Mod, o = {}) => Mod.create({ safeFs: () => counted, dataDir: DATA, homedir: () => HOME, tmpdir: () => TMP, blocked: () => false, lookMs: 15000, judgeMs: 60000, ...o }).judge;   // the bounds: a loaded machine is not a storage that does not answer

console.log('① the place, over real folders and the real file pool');
const CASES = [
  // [name, target, the run's folder, the conversation's own folder, a read?, a copyto?, its --backup-dir]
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
  ['a checkout under .claude/worktrees', './a.pdf', at(WT), at(WT), true],   // stale-pins: kept — this row's own name
  ['a conversation of a folder in such a checkout', './a.pdf', at(WT, 'sub'), at(WT, 'sub'), true],
  ['a checkout of the home itself', '.bashrc', at(WTH), at(WTH), true],
  ['a checkout reached through a link', './a.pdf', WAY, WAY, true],
  ['such a checkout, its file named by that way', `${WAY}/a.pdf`, WAY, WAY, true],
  ['its settings folder, reached so', '.claude/settings.json', WAY, WAY, false],
  ['its project, reached so', '../../../a.pdf', WAY, WAY, false],
  ['the checkout beside it', '../w2/a.pdf', at(WT), at(WT), false],
  ['the project it was made from', at('home/proj/a.pdf'), at(WT), at(WT), false],
  ['a checkout, from its project', at(WT, 'a.pdf'), PROJ, PROJ, false],
  ['the settings folder inside a checkout', '.claude/settings.json', at(WT), at(WT), false],
  ['a checkout inside a checkout', '.claude/worktrees/w9/a.pdf', at(WT), at(WT), false],
  ['a checkout\'s .git', '.git', at(WT), at(WT), false],
  ['a link out of a checkout, to its project', 'up/a.pdf', at(WT), at(WT), false],
  ['a link out of a checkout, to its project\'s settings', 'set/settings.json', at(WT), at(WT), false],
  ['a settings folder that is no checkout', './a.md', at('home/proj/.claude/agents'), at('home/proj/.claude/agents'), false],
  ['the folder that holds the checkouts', './a.pdf', at('home/proj/.claude/worktrees'), at('home/proj/.claude/worktrees'), false],
  ['the temp folder, from such a checkout', at('tmp/a.pdf'), at(WT), at(WT), true],
  ['its replaced files kept inside', './reports', PROJ, PROJ, true, false, ['./old', at('tmp/old')]],
  ['its replaced files moved beside the project', './reports', PROJ, PROJ, false, false, ['../old']],
  ['its replaced files moved over the home', './reports', PROJ, PROJ, false, false, ['..']],
  ['seventy parts that are not there', Array(70).fill('n').join('/'), PROJ, PROJ, false],
];
const readsOf = async (judge) => { const out = {}; for (const [name, target, cwd, folder, , file, backups] of CASES) out[name] = await judge({ target, cwd, folder, file: file === true, backups }); return out; };
const WANT = Object.fromEntries(CASES.map((c) => [c[0], c[4]]));
const wrong = (got) => Object.keys(WANT).filter((k) => got[k].ok !== WANT[k]);
{
  const got = await readsOf(judgeOf(PLACE)), bad = wrong(got);
  ok(CASES.length === 50 && bad.length === 0, 'a download is a read under the conversation\'s own folder, the temp folder and ~/Downloads, by the place it really lands in; every other place is a change', bad.map((k) => `${k}: ${JSON.stringify(got[k])}`));
  ok(got['a file beside'].path === at('home/proj/report.pdf') && got['by another way into the project'].path === at('home/proj/a.pdf') && got['a name spelled ~ (rclone does not read it as the home)'].path === at('home/proj/~/x'), 'the place is the real one, links followed, and a ~ stays a name', [got['a file beside'], got['by another way into the project']]);
  const out = got['through a link that leads out'].why, held = got['over the whole home'].why, dead = got['a link that leads nowhere'].why;
  ok(out.includes(`«out/a.pdf» would land at ${OUT}/a.pdf; `) && out.includes(`own folder (${PROJ})`) && out.includes(`the temp folder (${TMP})`) && out.includes('~/Downloads') && /which holds a whole home folder/.test(held) && held.includes('name the file (copyto … ./report.pdf)') && /could not be told now/.test(dead), 'the reason says where the file would have landed and where a read may put one', { out, held, dead });   // stale-pins: kept — the product puts these words together from two pieces
  const beside = got['its replaced files moved beside the project'], wt = got['a settings folder that is no checkout'].why;
  ok(beside.path === at('home/proj/reports') && beside.lands === `${PROJ}/reports; the files it replaces go to ${HOME}/old` && beside.why.startsWith(`the --backup-dir «../old» (the files it replaces go there) would land at ${HOME}/old; `) && !beside.why.includes('«./reports»'), 'a --backup-dir that is no read\'s place makes the download a change: the words name it alone, the card names both places', beside);
  ok(wt.includes(`own folder (${at('home/proj/.claude/agents')}) lies in a settings, key or .git folder, so a download is a read only under the temp folder (${TMP}) or ~/Downloads: name one of those`) && !/only under this conversation's own folder/.test(wt), 'in a conversation whose folder is a settings folder the refusal does not call that folder allowed: it says why it is not and names the two that are', wt);   // stale-pins: kept — the product puts these words together when it runs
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
  const BUSY = /was not looked at in full: VibeSpace's file workers were all busy, or not up yet\. That is no word about the place: try again in a moment; /;
  const neverOf = (Mod) => judgeOf(Mod, { safeFs: () => ({ call: noIdle }), judgeMs: 250 })(ask), never = await neverOf(PLACE);
  ok(polite.ok === true && polite.most === 1 && polite.idle === true && never.ok === false && BUSY.test(never.why) && !/leads nowhere/.test(never.why), 'the looks go one at a time and only to an idle worker (none waits behind a person\'s long copy); with none idle they are asked again, and past the bound the words say that the workers were busy, to try again, and nothing of the place', { polite, never });
  ok(pushy.ok === true && pushy.idle === false, 'RED (a look that may queue behind a busy worker, in a copy): its own bound would end that worker and what it was doing', pushy);
  const noDownloads = { blocked: (p) => p === at('home/Downloads') }, shutHome = await judgeOf(PLACE, noDownloads)(ask);
  ok([late, none, shut].every((r) => r.ok === false) && [late, shut].every((r) => /could not be told now/.test(r.why) && !BUSY.test(r.why)) && BUSY.test(none.why) && shutLooks === 0, 'a folder that does not answer, a hub with no file pool, a storage known to be down: not known, so not a read; the last is never asked', { late, none, shut, shutLooks });
  // THE ORDER: the project settles it, and neither the temp folder nor ~/Downloads is asked (one that hangs would cost its whole bound)
  const askedOf = async (Mod) => { looks.length = 0; const r = await judgeOf(Mod)(ask); return { ok: r.ok, n: looks.length, others: looks.filter((o) => [TMP, at('home/Downloads')].includes(o.at)).length }; };
  const order = await askedOf(PLACE), eager = await askedOf(placeCopy('.filter((p) => !reads(p, []));', '.filter(() => true);', 'eager'));
  ok(shutHome.ok === true && order.ok === true && order.n > 0 && order.others === 0, 'a download into the project never asks the temp folder or ~/Downloads, so one that does not answer takes nothing from it', { shutHome, order });
  ok(eager.ok === true && eager.others === 2, 'RED (all of them asked each time, in a copy): the two are looked at for a download that needs neither', eager);
  // the home or VibeSpace's data that cannot be told: what they hold cannot be kept out, so no place is a read's
  const lostOf = async (Mod) => { const r = []; for (const o of [{ homedir: () => at('home/proj/dead') }, { dataDir: at('home/proj/dead') }]) r.push(await judgeOf(Mod, o)(ask)); return r.map((x) => x.ok); };
  const lost = await lostOf(PLACE), lax = await lostOf(placeCopy('found(p) && !!rHome && (!dataDir || !!rData);', 'found(p);', 'lost-home'));
  ok(lost.every((x) => x === false), 'a home, or a data folder of VibeSpace\'s, that cannot be told: not known, so not a read', lost);
  ok(lax.every((x) => x === true), 'RED (those two not asked for, in a copy): the download passes with nothing known of what must be kept out', lax);
  const mute = await neverOf(placeCopy('      if (performance.now() >= st.until) st.busy = true;\n', '', 'busy-unsaid'));
  ok(mute.ok === false && !BUSY.test(mute.why) && /leads nowhere/.test(mute.why), 'RED (a busy pool not told apart, in a copy): the agent reads that the place itself is at fault', mute);
  // the place itself is told and what it is held against is not: never said to lie elsewhere (in this order of looks a download to the temp folder would be; 8395e7391 looked in another order and said «could not be told now» there)
  const halfOf = (Mod) => { let full = false; return (target) => judgeOf(Mod, { safeFs: () => (full ? null : { call: async (op, p, o) => { try { return await counted.call(op, p, o); } finally { full = p.path === DATA; } } }) })({ ...ask, target }); };
  const half = await halfOf(PLACE)(at('tmp/a.pdf')), settled = await halfOf(PLACE)('.git/a'), halfR = await halfOf(placeCopy(' else unseen.push(name);', '', 'half-unsaid'))(at('tmp/a.pdf'));
  ok([never, none, half].every((r) => r.busy === true) && [late, shut, settled].every((r) => r.ok === false && r.busy === false), '«busy» is said of a judgement only where nothing but the missing worker speaks against the place', { never: never.busy, none: none.busy, half: half.busy, late: late.busy, shut: shut.busy, settled });
  ok(half.ok === false && BUSY.test(half.why) && !/would land at/.test(half.why) && half.lands === `${TMP}/a.pdf`, 'no worker for the last looks alone: the words say so and to try again, not that the temp folder\'s own file lies elsewhere', half);   // stale-pins: kept — the product puts these words together when it runs
  ok(halfR.ok === false && halfR.why.startsWith(`«${TMP}/a.pdf» would land at ${TMP}/a.pdf; `), 'RED (what was not seen not kept, in a copy): the refusal names the temp folder as allowed and refuses a file in it', halfR.why);
  const away = await judgeOf(PLACE, noDownloads)({ ...ask, target: at('elsewhere/a.pdf') }), git = await judgeOf(PLACE, noDownloads)({ ...ask, target: '.git/a' }), homeless = await judgeOf(PLACE, { homedir: () => at('home/proj/dead') })(ask);
  ok(away.why.startsWith(`«${OUT}/a.pdf» would land at ${OUT}/a.pdf, and ~/Downloads could not be looked at now, so it is not known whether a read may write there; `) && git.ok === false && git.why.startsWith(`«.git/a» would land at ${PROJ}/.git/a; `) && homeless.why.startsWith(`«./a.pdf» would land at ${PROJ}/a.pdf, and the home folder could not be looked at now`), 'a ~/Downloads or a home that does not answer is named as what is not known; a .git folder is refused whatever that would have said', { away: away.why, git: git.why, homeless: homeless.why });
  const both = await judgeOf(placeCopy('const shut = !!rFolder &&', 'const shut = false &&', 'closed-words'))({ target: './a.md', cwd: at('home/proj/.claude/agents'), folder: at('home/proj/.claude/agents') });
  ok(both.ok === false && both.why.includes(`only under this conversation's own folder (${at('home/proj/.claude/agents')})`), 'RED (that folder not told apart, in a copy): the refusal names as allowed the very folder it refuses', both.why);   // stale-pins: kept — the product puts these words together when it runs

  const red = async (a, b, tag, keys, name, o) => { const g = await readsOf(judgeOf(placeCopy(a, b, tag), o)); ok(keys.every((k) => g[k].ok === true), `RED (${name}, in a copy): ${keys.join('; ')} would pass as a read`, keys.map((k) => g[k])); };
  await red('rFolder = await realOf(folder, st)', 'rFolder = await realOf(cwd, st)', 'calls-folder', ['the run\'s folder is not the conversation\'s', 'no folder on the hub\'s record'], 'the folder the call names taken for the conversation\'s');
  await red('real = await realOf(lexical, st);', 'real = lexical;', 'spelling', ['through a link that leads out', 'a link that leads nowhere'], 'the words judged, not the real place');
  await red('      if (!links || links[0] !== false) return null;\n', '', 'dead-link', ['a link that leads nowhere', 'under a link that leads nowhere'], 'a link that leads nowhere read as «no such name»');
  await red('const holds = (p) => [home, rHome, dataDir, rData].some((d) => d && under(d, p.real));', 'const holds = () => false;', 'holds', ['over the whole home', 'a folder that holds VibeSpace\'s data'], 'a folder that holds a store not judged');
  await red(', ...(p.beside && p.beside !== p.real ? [{ file: p.asked, paths: [p.beside] }] : [])]', ']', 'link-replaced', ['a copyto to a name elsewhere that is a link into ~/Downloads'], 'only the link\'s end judged, though rclone puts the file in the link\'s own place');
  await red(', ...backups.map((b) => ({ path: b, file: false }))]', ']', 'one-place', ['its replaced files moved beside the project', 'its replaced files moved over the home'], 'its --backup-dir not judged');
  await red('rest.length <= MISSING_MAX', 'true', 'unbounded', ['seventy parts that are not there'], 'the parts not counted');
  await red('=> BV.writePathVerdict(candidates,', '=> ((c, o) => (c.every((x) => o.allow.concat(o.sessionRoot || []).some((d) => under(x.paths[x.paths.length - 1], d))) ? null : {}))(candidates,', 'no-stores', ['the project\'s .git', 'a key folder made inside the project', 'a settings file of the home', 'a settings folder of the home'], 'the three places without the stores');
}

// a checkout of its own: the rule itself (src/browser-verbs.js), in copies read by the same judge
{
  const ruleOf = async (a, b, tag) => readsOf(judgeOf(placeCopy("require('../browser-verbs.js')", `require(${JSON.stringify(MUT.write('src/browser-verbs.js', anchored(text('src/browser-verbs.js'), a, b, tag), tag))})`, `rule-${tag}`)));
  const SKIP = "&& !(mine && i < way && c === '.claude' && w[i + 1] === 'worktrees')", old = await ruleOf(SKIP, '', 'way-closed'), wide = await ruleOf('mine && i < way && c', 'mine && c', 'inner-open'), all = await ruleOf(SKIP, '&& !mine', 'all-open');
  const own = ['a checkout under .claude/worktrees', 'a conversation of a folder in such a checkout', 'a checkout of the home itself', 'a checkout reached through a link', 'such a checkout, its file named by that way'];   // stale-pins: kept — this row's own name
  ok(JSON.stringify(wrong(old)) === JSON.stringify(own), 'RED (the way to a checkout taken for a settings folder, the release\'s rule, in a copy): no conversation of one can download into its own folder, and nothing else changes', wrong(old));
  ok(JSON.stringify(wrong(wide)) === JSON.stringify(['a checkout inside a checkout']), 'RED (that not bounded by the checkout\'s own name, in a copy): another checkout inside it is open too', wrong(wide));
  ok(['the settings folder inside a checkout', 'a checkout inside a checkout', 'a checkout\'s .git'].every((k) => all[k].ok === true), 'RED (no store read under the own folder, in a copy): its settings and its .git are open', wrong(all));
  const spelled = await readsOf(judgeOf(placeCopy(', sessionSpelled: folder, sessionCheckout', ', sessionCheckout', 'one-spelling')));
  ok(JSON.stringify(wrong(spelled)) === JSON.stringify(['such a checkout, its file named by that way']), 'RED (the folder known by its real path alone, in a copy): a conversation started through a link cannot write into its own checkout by the name it knows it by', wrong(spelled));
  const homeR = await ruleOf(' && !(mine && under(checkout, `${h}/.claude/worktrees`))', '', 'home-closed');
  ok(JSON.stringify(wrong(homeR)) === JSON.stringify(['a checkout of the home itself']), 'RED (a home\'s own checkout not told from its settings, in a copy): that one stays closed', wrong(homeR));
}

console.log('② the door: the class by the place, on every tier');
const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] };
const quiet = { log() {}, info() {}, warn() {}, error() {} };
/** a world: the real orchestrator over ONE stand-in storage that records what it was asked to run (and asks the tier again, as the real one) */
async function world(Orch, { place = judgeOf(PLACE), dataDir = fs.mkdtempSync(at('d-')), writer = landingWriter(), storage = null, now = Date.now } = {}) {
  const e = { rows: [] }, ran = [], waiting = [], own = storage && storage(ran);   // `own`: the storage's own run instead of the stand-in (⑤)
  Object.assign(e, { apiAccounts: () => [], apiGrants: () => e.rows, apiTierFor: (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows), apiCredential: () => null,
    setApiGrants: async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; } });
  const mounts = { directStorages: () => [{ mountId: 's1', name: 'Bucket', type: 's3', paced: [], oneAtATime: false }], directRemote: () => 'VS:bucket', directPaceOf: () => ({ flags: [] }), directReadyOf: () => null, unreadWords: () => null,
    runDirect: async (id, argv, o) => { const no = o.mayStart ? o.mayStart() : null; if (no) return { ok: false, started: false, ...no }; ran.push({ argv: argv.join(' '), cwd: o.cwd }); for (const w of waiting.splice(0)) w(true); return { ok: true, started: true, exitCode: 0, stdout: 'done', stderr: '', bytes: 4, ms: 1 }; } };
  const api = Orch.create({ dataDir, engine: e, getMounts: () => own || mounts, downloadPlace: place, fetchFn: async () => { throw new Error('no vendor on this road'); }, writer, now, log: quiet });
  if (own) { const set = e.setApiGrants; e.setApiGrants = async (...a) => { const r = await set(...a); setImmediate(() => api.directAccessChanged()); return r; }; }   // as src/server/channels-wiring.js hears each change of the access, a turn later
  return { api, engine: e, ran, dataDir, grant: (tier, more = {}) => api.setTiers('mount:s1', tier ? [{ principal: A, tier, ...more }] : [], { by: 'user' }), cards: () => (api.ownerView().proposals || []),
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
  const askBare = await world(orchCopy('proposal: proposalView(state.proposals[id]), touch: { ...touch, proposalId: id } };', 'proposal: proposalView(state.proposals[id]), touch };', 'row-bare')); await askBare.grant('write-ask');   // stale-pins: kept — what the red copy puts back, never read in the product
  const rowOf = (r) => T.normalizeTouch({ ...r.touch, id: 't', at: 1 }).proposalId, bareR = await call(askBare, AWAY);
  ok(!!d.askAway.proposal && rowOf(d.askAway) === d.askAway.proposal.id && rowOf(d.askIn) === null, 'the command that waits names its card on its row in the chat, where the card is drawn; one that ran names none', { waits: rowOf(d.askAway), ran: rowOf(d.askIn) });
  ok(!!bareR.proposal && rowOf(bareR) === null, 'RED (the row without it, in a copy): a card waits and the chat has only a line for it', { card: bareR.proposal && bareR.proposal.id, row: rowOf(bareR) });
  ok(d.askIn.ok === true && d.askAway.code === 'api_pending' && d.askRan === 2 && d.cards === 1 && d.askAway.error.includes('this download is a change: '), 'under «ask each» the project\'s download runs without a card and the other waits for one', { in: d.askIn.code || 'ran', away: d.askAway.code || 'ran', cards: d.cards });
  ok(!!d.approved && d.approved.ok === true && d.started === true && d.last.argv === AWAY.join(' ') && d.last.cwd === PROJ, 'the approved card runs the very command, in the folder it was asked from', { approved: d.approved && d.approved.code, last: d.last });
  ok(d['write-auto'] === true && d['write-all'] === true, 'under auto and under full trust it runs as before', { auto: d['write-auto'], all: d['write-all'] });

  // a copyto's name is a file's: a link that stands there is replaced in its own place, and the door says so to the judge
  const LINK = ['copyto', 'VS:bucket/x.pdf', at('elsewhere/x.pdf')], OLD = (v) => ['copy', 'VS:bucket/reports', './reports', '--backup-dir', v];
  const readOf = async (Orch, args) => { const w0 = await world(Orch); await w0.grant('read'); const r = await call(w0, args); return { code: r.code || 'ran', ran: w0.ran.length, error: r.error }; };
  const link = await readOf(ORCH, LINK), linkR = await readOf(orchCopy(", file: v.cmd === 'copyto',", ', file: false,', 'copyto-unsaid'), LINK);
  ok(link.code === 'api_tier_read' && link.ran === 0, 'under Read a copyto onto a link that stands elsewhere and points into ~/Downloads is refused: the file would stand in the link\'s own place', link);
  ok(linkR.code === 'ran', 'RED (the door does not say that the name is a file\'s, in a copy): it runs as a read', linkR);
  const inside = await readOf(ORCH, OLD('./old')), aside = await readOf(ORCH, OLD('../old')), asideR = await readOf(orchCopy(', backups: v.backups })', ', backups: [] })', 'backup-unasked'), OLD('../old'));
  const wb = await world(ORCH); await wb.grant('write-ask'); await call(wb, OLD('../old')); const cb = wb.cards().map((p) => CARD.cardModel(p).tech[2]);
  ok(inside.code === 'ran' && aside.code === 'api_tier_read' && aside.ran === 0 && aside.error.includes(`would land at ${HOME}/old; `) && cb.length === 1 && cb[0] === `lands at ${PROJ}/reports; the files it replaces go to ${HOME}/old`, 'its --backup-dir inside the project runs under Read; beside the project it is refused by its real path, and the card names both places', { inside: inside.code, aside, card: cb });
  ok(asideR.code === 'ran', 'RED (its --backup-dir not handed to the judge, in a copy): under Read the replaced files are moved out of the project', asideR);

  // no worker free is no word about the place: nobody is asked about it, and the same call a moment later runs as the read it is
  const busyOf = async (Orch) => {
    const out = {};
    for (const tier of ['read', 'write-ask', 'write-auto', 'write-all']) {
      let none = true; const w6 = await world(Orch, { place: (a) => judgeOf(PLACE, none ? { safeFs: () => null } : {})(a) });
      await w6.grant(tier); const a = await call(w6, IN); none = false; const b = await call(w6, IN);
      out[tier] = `${a.code || 'ran'} ${b.code || 'ran'} ${w6.cards().length}`; if (tier === 'write-ask') out.says = a.error;
    }
    return out;
  };
  const busyD = await busyOf(ORCH), busyR = await busyOf(orchCopy("if (unlooked && (!vd.ok || vd.action === 'propose')) {", 'if (false) {', 'busy-card'));
  ok(busyD.read === 'place_busy ran 0' && busyD['write-ask'] === 'place_busy ran 0' && busyD['write-auto'] === 'ran ran 0' && busyD['write-all'] === 'ran ran 0' && /try again in a moment; .* — nothing ran$/.test(busyD.says), 'with no file worker free the call is refused to be tried again and leaves no card, and the second try runs; where a change runs without asking it runs at once', busyD);
  ok(busyR['write-ask'] === 'api_pending ran 1', 'RED (the busy word not read, in a copy): the second try runs and a card for the same download stays behind', busyR);
  ok(/place_busy: 503/.test(text('src/agent-routes.js')), 'the route answers it as a 503, a refusal to be tried again');

  // the budget is asked before the look
  const spentOf = async (Orch) => { const w1 = await world(Orch); await w1.grant('read', { perDay: 1 }); const a = await call(w1, IN); looks.length = 0; const b = await call(w1, IN); return { first: a.code || 'ran', second: b.code || 'ran', looks: looks.length }; };
  const spent = await spentOf(ORCH), spentR = await spentOf(orchCopy('if (!spent.ok) {', 'if (false) {', 'budget-late'));
  ok(spent.first === 'ran' && spent.second === 'api_budget' && spent.looks === 0, 'a conversation that has spent its day is refused before any look', spent);
  ok(spentR.second === 'api_budget' && spentR.looks > 0, 'RED (the budget asked only after the look, in a copy): the refused call costs the file workers its looks', spentR);

  // the log's line is a change's by the PLACE: kept, and owed by name while the storage of the log does not write
  const DA = require(path.join(ROOT, 'src/device-audit.js')), journal = DA.journal;
  const lineOf = async (Orch) => {
    const W = landingWriter(), keeps = []; let down = false;
    const no = (f) => down && /\.ndjson$/.test(f);
    const writer = { ...W, dirty(f, o = {}) { if (!no(f)) return W.dirty(f, o); const b = o.produce ? o.produce() : null; if (typeof b !== 'symbol' && o.onWritten) o.onWritten(false, Object.assign(new Error('made up'), { code: 'EIO' })); }, durable: (f, x) => (no(f) ? Promise.resolve(false) : W.durable(f, x)) };
    DA.journal = (o) => { const j = journal(o); return { ...j, append: (t, x = {}) => { keeps.push(x.keep === true); return j.append(t, x); } }; };
    try { const w2 = await world(Orch, { writer }); await w2.grant('write-auto'); keeps.length = 0; down = true; const away = await call(w2, AWAY), home = await call(w2, IN); down = false; return { ran: w2.ran.length, keeps: keeps.join(' '), away: away.logOwed || null, home: home.logOwed || null }; } finally { DA.journal = journal; }
  };
  const kept = await lineOf(ORCH), keptR = await lineOf(MUT.load('src/server/channel-api.js', anchored(anchored(text('src/server/channel-api.js'), "cls === 'write' && ran ? { keep: true }", "v.cls === 'write' && ran ? { keep: true }", 'kept'), "const owed = cls === 'write' && ran", "const owed = v.cls === 'write' && ran", 'owed'), 'line-by-form'));   // stale-pins: kept — what the red copy puts back, never read in the product
  ok(kept.ran === 2 && kept.keeps === 'true false' && kept.away === 'api_log_owed' && kept.home === null, 'under auto the line of a download elsewhere is kept as a change\'s, and said owed while it is not on disk; the project\'s download is a read\'s line', kept);
  ok(keptR.keeps === 'false false' && keptR.away === null, 'RED (the line by the command\'s form, in a copy): a file written anywhere leaves a line that may be lost with nothing said', keptR);

  // the card shows the REAL place: one that holds a direction mark is refused by name, though the command's own words are plain
  const oddOf = async (Orch) => { const w3 = await world(Orch); await w3.grant('write-ask'); const r = await call(w3, ['copy', 'VS:bucket/r.pdf', 'odd/in']); return { code: r.code, cards: w3.cards().length }; };
  const odd = await oddOf(ORCH), oddR = await oddOf(orchCopy('[...input.rclone, ...Object.values(req.headers)].some(', '[...input.rclone, cwd].some(', 'hidden-place'));   // stale-pins: kept — what the red copy puts back, never read in the product
  ok(odd.code === 'hidden_chars' && odd.cards === 0, 'a place whose real path shows differently than it is draws no card', odd);
  ok(oddR.code === 'api_pending' && oddR.cards === 1, 'RED (only the command and its folder read, in a copy): the card shows the changed text', oddR);

  // the place stands under the digest: a record whose place was altered runs nothing
  const recordOf = (dir) => path.join(dir, 'channels', 'api-proposals.json');
  const wd = await world(ORCH); await wd.grant('write-ask'); await call(wd, AWAY);
  const cardD = wd.cards()[0], record = fs.readFileSync(recordOf(wd.dataDir), 'utf8');
  const pressOf = async (txt, card = cardD) => { const dir = fs.mkdtempSync(at('d-')); fs.mkdirSync(path.dirname(recordOf(dir)), { recursive: true }); fs.writeFileSync(recordOf(dir), txt); const w4 = await world(ORCH, { dataDir: dir }); await w4.grant('write-ask'); const next = w4.runs(), r = await w4.api.approve(card.id, { digest: card.digest }); const started = r.ok === true ? await next : false; return { code: r.code || 'ok', started, ran: w4.ran.length }; };
  const word = JSON.stringify(`${OUT}/report.pdf`), altered = record.replace(`"x-rclone-lands":${word}`, `"x-rclone-lands":${JSON.stringify(`${PROJ}/report.pdf`)}`);
  const bent = await pressOf(altered), same = await pressOf(record);
  // …and its second half: only the folder the replaced files go to altered
  const wo = await world(ORCH); await wo.grant('write-ask'); await call(wo, OLD('../old'));
  const cardO = wo.cards()[0], recordO = fs.readFileSync(recordOf(wo.dataDir), 'utf8'), landsO = (d) => `"x-rclone-lands":${JSON.stringify(`${PROJ}/reports; the files it replaces go to ${d}/old`)}`, alteredO = recordO.replace(landsO(HOME), landsO(PROJ));
  const bentO = await pressOf(alteredO, cardO), sameO = await pressOf(recordO, cardO);
  ok(altered !== record && bent.code === 'api_frozen_mismatch' && bent.ran === 0 && same.code === 'ok' && same.started === true, 'the card\'s place is part of what is approved: altered in the record, Approve runs nothing (CONTROL: the same record unaltered runs)', { bent, same });
  ok(alteredO !== recordO && bentO.code === 'api_frozen_mismatch' && bentO.ran === 0 && sameO.code === 'ok' && sameO.started === true, 'the same where only the folder of the replaced files is altered', { bentO, sameO });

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
  const openR = orchCopy('look = look || { ok: false };', 'look = look || { ok: true };', 'unknown-reads'), o1 = await world(openR, { place: null });
  await o1.grant('read');
  ok((await call(o1, IN)).ok === true, 'RED (no answer taken for a yes, in a copy): with no judge every download runs as a read', o1.ran);
  const staleR = orchCopy("      tr = tierNow(ctx, cred);\n      if (tr.tier === 'none') { const no = noTier(ctx);", "      if (tr.tier === 'none') { const no = noTier(ctx);", 'tier-once'), s1 = await during(staleR, (w2) => w2.grant(null)), s = await call(s1, AWAY);
  ok(s.code === 'api_pending' && s1.cards().length === 1, 'RED (the tier not asked again after the look, in a copy): a conversation whose access was taken away files a card', { s: s.code, cards: s1.cards().length });
  const lateR = orchCopy('if (input.signal && input.signal.aborted) { line(req, ', 'if (false) { line(req, ', 'caller-left'), ac2 = new AbortController(), t1 = await during(lateR, () => ac2.abort()), t = await call(t1, AWAY, { signal: ac2.signal });
  ok(t.code === 'api_pending' && t1.cards().length === 1, 'RED (a caller who left not read, in a copy): a card is filed for nobody', { t: t.code, cards: t1.cards().length });
}

console.log('③ the flags by which a command that reads writes a file of this machine');
{
  const RC = { id: 'mount:s1', rclone: { name: 'VS', remote: 'VS:bucket' } };
  const SUMS = ['VS:bucket/a', './a'], OF = { check: ['VS:bucket', './a'], checksum: ['MD5', './sums', 'VS:bucket'], cryptcheck: ['VS:bucket', './a'], copy: SUMS, copyto: SUMS, hashsum: ['MD5', 'VS:bucket'], md5sum: ['VS:bucket'], sha1sum: ['VS:bucket'], tree: ['VS:bucket'] };
  const saysOf = (Mod) => (cmd, ...more) => { const v = Mod.validateRclone(RC, [cmd, ...OF[cmd], ...more]); return v.ok ? v.cls : `${v.code} ${v.flag}`; };
  const REPORTS = ['--combined', '--dest-after', '--differ', '--error', '--match', '--missing-on-dst', '--missing-on-src'];
  // [the command, the flag as it is written, the flag the refusal names]: --dest-after is a copy's, the other reports a check's and a copy's; the result's file is a listing's
  const ROWS = [...['copy', 'copyto'].flatMap((c) => REPORTS.map((f) => [c, f])), ...['check', 'checksum', 'cryptcheck'].flatMap((c) => REPORTS.filter((f) => f !== '--dest-after').map((f) => [c, f])), ['hashsum', '--output-file'], ['md5sum', '--output-file'], ['sha1sum', '--output-file'], ['tree', '--output'], ['tree', '-o']];
  const wrongOf = (Mod) => { const says = saysOf(Mod); return ROWS.flatMap(([cmd, f]) => [[f, './x.txt'], [`${f}=./x.txt`], [f]].map((w) => [cmd, w, says(cmd, ...w)])).filter(([, w, got]) => got !== `api_rclone_refused ${w[0].split('=')[0]}`).map(([cmd, w, got]) => `${cmd} ${w.join(' ')}: ${got}`); };
  const bad = wrongOf(F), says = saysOf(F);
  ok(ROWS.length === 37 && JSON.stringify([...F.RCLONE_REPORT_FLAGS].sort()) === JSON.stringify(REPORTS) && bad.length === 0, 'each is refused by name on the commands that take it, joined and as the next word: they would create or empty the file they name', bad);
  ok(/written joined \(--exclude=-old\)$/.test(F.validateRclone(RC, ['tree', 'VS:bucket', '--exclude', '-old']).error) && says('tree', '--exclude=-old') === 'read', 'a filter\'s value that begins like it is refused with the way to write it, and taken so');
  ok(['-o./x', '-ao', '-ashort', '-Do=x'].every((w) => says('tree', w, './x') === 'api_rclone_refused -o') && says('tree', '-a', '-D') === 'read' && says('tree', '-f', '- *.old') === 'read' && says('tree', '-fo') === 'read', 'tree\'s short form in every way it is written, at the end of a cluster of switches too; its other switches, and a filter that begins with o, pass', ['-o./x', '-ao', '-ashort', '-Do=x', '-fo'].map((w) => says('tree', w, './x')));
  ok(REPORTS.every((f) => says('copy', f, '-') === 'read' && says('copy', `${f}=-`) === 'read') && says('hashsum', '--output-file', '-') === 'api_rclone_refused --output-file' && says('tree', '--output=-') === 'api_rclone_refused --output', '«-» is stdout for a report and is taken; for the two of a result it is a file of that name, and refused', REPORTS.map((f) => says('copy', f, '-')));
  const up = F.validateRclone(RC, ['copy', './a', 'VS:bucket/a', '--combined', './x.txt']), why = F.validateRclone(RC, ['hashsum', 'MD5', 'VS:bucket', '--output-file', 'x']).error, whyR = F.validateRclone(RC, ['check', 'VS:bucket', './a', '--combined', 'x']).error, docs = F.rcloneDocs(RC);
  ok(up.ok === true && up.cls === 'write' && /leave the flag out, and the result comes back on stdout \(up to 4 MiB; for more, ask for one narrower path at a time\)$/.test(why) && F.RESPONSE_MAX === 4 * 1024 * 1024 && /write - for its value and the report comes back on stdout \(up to 4 MiB\), or leave the flag out$/.test(whyR) && Object.keys(docs.flagsRefused).filter((k) => /--output-file|--combined/.test(k)).length === 2, 'a command that is a change keeps them (a person let it run); the refusal says what to do instead, and the docs list both kinds', { up: up.cls || up.error, why, whyR });
  ok(['--cpuprofile', '--memprofile', '--cache-dir', '--temp-dir'].every((f) => says('copy', f, './x') === `api_rclone_refused ${f}` && F.validateRclone(RC, ['copy', './a', 'VS:bucket/a', `${f}=./x`]).flag === f && typeof docs.flagsRefused[f] === 'string'), 'the four that name a place for rclone\'s own files are refused on every command');
  const back = (...more) => { const v = F.validateRclone(RC, ['copy', 'VS:bucket/a', './a', ...more]); return v.ok ? `${v.cls} ${JSON.stringify(v.backups)}` : v.code; };
  ok(back() === 'read []' && back('--backup-dir', '../old') === 'read ["../old"]' && back('--backup-dir=./o', '--backup-dir', '../old', '--backup-dir=./o') === 'read ["./o","../old"]' && back('--backup-dir', 'VS:bucket/old') === 'write []' && back('--backup-dir=:local:/x') === 'write []', 'every --backup-dir is handed on for the hub to judge, joined and as the next word; one that holds a colon makes the command a change, as a destination that does', [back('--backup-dir', '../old'), back('--backup-dir=:local:/x')]);
  ok(docs.limits.some((x) => /judged by where it lands, not by what is in it/.test(x) && /folder inside the target that is already a link is followed/.test(x)) && / rclone copyto VS:bucket\/report\.pdf \.\/report\.pdf$/.test(docs.examples[1]), 'the docs verb says the two limits, and its example for ONE file is a copyto');
  const pureCopy = (a, b, tag) => MUT.load('src/channel-api.js', anchored(text('src/channel-api.js'), a, b, tag), tag);
  const loose = wrongOf(pureCopy("  if (cls === 'read') for (let i = 1;", "  if (false) for (let i = 1;", 'file-flags'));
  ok(loose.length === ROWS.length * 3 && loose.every((x) => / read$/.test(x)), 'RED (the list not asked, in a copy): every one of them passes as a read', loose.slice(0, 3));
  const shortR = saysOf(pureCopy("cmd === 'tree' && RCLONE_TREE_OUT.test(a)", 'false', 'tree-short')), dashR = saysOf(pureCopy(": a.slice(name.length + 1)) === '-' ? null", ": a.slice(name.length + 1)) === null ? null", 'dash')), ownR = saysOf(pureCopy("  '--cpuprofile': RCLONE_OWN_FILES, '--memprofile': RCLONE_OWN_FILES, '--cache-dir': RCLONE_OWN_FILES, '--temp-dir': RCLONE_OWN_FILES,", '', 'own-files'));
  ok(['-o', '-o./x', '-ao'].every((w) => shortR('tree', w, './x') === 'read') && REPORTS.every((f) => dashR('copy', f, '-') === `api_rclone_refused ${f}`) && ['--cpuprofile', '--cache-dir'].every((f) => ownR('copy', f, './x') === 'read'), 'RED (three copies: tree\'s short form not read; «-» no word for stdout; the four flags let through): each of the three checks above turns', { short: shortR('tree', '-ao', './x'), dash: dashR('copy', '--error', '-'), own: ownR('copy', '--cache-dir', './x') });
  // a copy FROM the storage that is a change by its words: the answer says which words, before anybody is asked for a wider access
  const formOf = (Mod) => (...args) => { const c = Mod.rcloneClassOf('copy', ['copy', ...args], 'VS'); return `${c.cls} ${/flags after/.test(c.form) ? 'order' : /^its destination/.test(c.form) ? 'colon' : /^its --backup-dir/.test(c.form) ? 'backup' : 'none'}`; }, form = formOf(F);
  const FORMS = [[['VS:a', './a'], 'read none'], [['VS:a', './a', '--backup-dir', 'VS:old'], 'write backup'], [['VS:a', './a:b'], 'write colon'], [['--no-such', 'VS:a', './a'], 'write order'], [['--no-such', '4', 'VS:a', './a'], 'write order'], [['VS:a', '--no-such', './a'], 'write order'],
    [['-P', 'VS:a', './a'], 'read none'], [['--transfers', '4', 'VS:a', './a'], 'read none'], [['VS:a', '-P', './a'], 'read none'], [['--backup-dir', './old', 'VS:a', './a'], 'read none'], [['--progress', 'VS:a', 'a.txt'], 'read none'], [['--no-such', './a', 'VS:a'], 'write none'],
    [['./a', 'VS:a'], 'write none'], [['-P', './a', 'VS:a'], 'write none'], [['-P', './a', 'VS:b', '--transfers', '4'], 'write none'], [['--progress', 'a.txt', 'VS:b', '--transfers', '4'], 'write none'], [['--backup-dir', 'VS:old', './a', 'VS:b'], 'write none'], [['VS:a', 'VS:b'], 'write none'], [['./a', 'VS:a', '--backup-dir', 'VS:old'], 'write none'], [['VS:a'], 'write none']];
  const off = FORMS.filter(([w, want]) => form(...w) !== want).map(([w]) => `${w.join(' ')}: ${form(...w)}`);
  ok(off.length === 0, 'a flag before the paths that is not read there, a colon in the destination, a colon in the --backup-dir: each named; a copy into the storage, or within it, in any order of its words, is a change by what it does and says nothing', off);
  const saysForm = async (Orch) => { const w5 = await world(Orch); await w5.grant('read'); const r = await call(w5, ['copy', '--no-such', 'VS:bucket/r.pdf', './r.pdf']); return { code: r.code, told: / — this copy is a change by its words: write the paths right after the command and the flags after them/.test(r.error || '') }; };
  const toldF = await saysForm(ORCH), muteF = await saysForm(orchCopy("landsSay = v.form ?", 'landsSay = false ?', 'form-unsaid'));
  ok(toldF.code === 'api_tier_read' && toldF.told === true, 'under Read the refusal carries those words to the agent', toldF);
  ok(muteF.code === 'api_tier_read' && muteF.told === false, 'RED (the words not carried, in a copy): the agent reads only that its access is too narrow', muteF);
  const colonR = pureCopy("  if (copies && backups.some((b) => b.includes(':'))) return { cls: 'write', sensitive: null, form: copyForm(args, remoteName) };\n", '', 'backup-colon').rcloneClassOf('copy', ['copy', 'VS:a', './a', '--backup-dir', 'VS:old'], 'VS');
  ok(colonR.cls === 'read', 'RED (a colon in the --backup-dir not read, in a copy): it goes to the judge as a folder of this machine, which it is not', colonR);
}

console.log('④ the wiring, and the real route');
{
  const once = (rel, s) => text(rel).split(s).length === 2;
  ok(once('src/server/channels-wiring.js', "const downloads = require('./channel-download-place.js').create({ dataDir, safeFs: () => (app.locals && app.locals.safeFs) || null });") && once('src/server/channels-wiring.js', 'downloadPlace: downloads.judge,'), 'the hub hands the door a judge over its own file pool and its own data folder');
  // one call through the real route, its body naming a folder other than the record's (as the run's folder, and as the conversation's own)
  const routeOf = async (rel, more = {}) => {
    const w = await world(ORCH), routes = {}, put = (m) => (p, h) => { routes[`${m} ${p}`] = h; };
    await w.grant('read');
    require(rel).setupAgentRoutes({ app: { get: put('GET'), post: put('POST'), put() {}, delete() {}, use() {} }, activeSessions: new Map([['w-1', { agentToken: 'vsst_place', claudeSessionId: A.id, name: A.name, cwd: PROJ, mode: 'chat', backend: 'claude', ...more }]]),
      tasks: { groupsForSession: () => [], grantGroupsOf: () => ({ inherited: [] }), _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null }, sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {},
      sessionStatusKey: (s) => `claude:${s.claudeSessionId}`, serverSetting: () => undefined, integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null, getChannels: () => ({ listFor: () => ({}), rawApi: w.api }) });
    const post = (body) => new Promise((resolve, reject) => { let status = 200; const res = { writableFinished: true, on() { return res; }, setHeader() { return res; }, status(x) { status = x; return res; }, json(o) { resolve({ status, code: (o && o.code) || 'ran', error: o && o.error }); return res; } }; Promise.resolve(routes['POST /api/agent/channels/api']({ headers: { authorization: 'Bearer vsst_place' }, query: {}, body }, res)).catch(reject); });
    const own = await post({ cred: 'mount:s1', rclone: IN, cwd: PROJ }), other = await post({ cred: 'mount:s1', rclone: IN, cwd: OTHER, folder: OTHER });
    const tree = await post({ cred: 'mount:s1', rclone: IN, cwd: at(WT) });
    return { own, other, tree, ran: w.ran.map((x) => x.cwd) };
  };
  const real = await routeOf(path.join(ROOT, 'src/agent-routes.js'));
  ok(real.own.status === 200 && real.other.status === 403 && real.other.code === 'api_tier_read' && real.other.error.includes(`would land at ${OTHER}/report.pdf`) && real.other.error.includes(`own folder (${PROJ})`) && real.ran.join() === PROJ, 'the conversation\'s folder is the hub\'s own record: a call that names another folder for itself is judged against the record\'s, and refused', real);
  // the program works in a checkout made for it: the conversation's folder is that one, by the program's own start record, and only where the person picked it
  const OPTION = { _worktree: true, _worktreePath: at(WT, 'sub') }, tree = await routeOf(path.join(ROOT, 'src/agent-routes.js'), OPTION), beside = await routeOf(path.join(ROOT, 'src/agent-routes.js'), { _worktreePath: at(WT) }), else_ = await routeOf(path.join(ROOT, 'src/agent-routes.js'), { _worktree: true, _worktreePath: OTHER });
  ok(tree.tree.code === 'ran' && tree.own.code === 'api_tier_read' && tree.own.error.includes(`own folder (${at(WT)})`) && [real, beside, else_].every((r) => r.tree.code === 'api_tier_read' && r.own.code === 'ran'), 'a conversation started with the worktree option downloads into its checkout, not beside it; with no such start record, or one that names another kind of folder, its folder is the one it was started in', { tree, beside, else_ });
  const treeR = await routeOf(MUT.write('src/agent-routes.js', anchored(text('src/agent-routes.js'), 'folder: ownFolderOf(s)', 'folder: s.cwd', 'started-in'), 'started-in'), OPTION);
  ok(treeR.tree.code === 'api_tier_read', 'RED (the folder it was started in, in a copy): the checkout it works in is refused', treeR.tree);
  const told = await routeOf(MUT.write('src/agent-routes.js', anchored(text('src/agent-routes.js'), 'folder: ownFolderOf(s)', "folder: typeof b.folder === 'string' ? b.folder : s.cwd", 'folder-told'), 'folder-told'));
  ok(told.other.code === 'ran', 'RED (the folder taken from the call, in a copy): the call that names its own folder writes there', told);
}
console.log('⑤ the level of NOW, asked where nothing is waited for any longer before the start (row B-e14b)');
{
  // the storage's OWN run (src/mounts.js runDirect) over a stand-in child. Its two waits, and the child's end, are held by hand: `signed` = the program's help, by which a storage is signed; `folder` = the look at the run's folder
  const { MountManager } = require(path.join(ROOT, 'src/mounts.js')), { EventEmitter } = require('events'), { PassThrough } = require('stream');
  const UP = ['copy', './file.txt', 'VS:bucket/file.txt'], LIST = ['lsf', 'VS:bucket'], WIPE = ['delete', 'VS:bucket/a'];
  const gate = (held) => { let hit, go = () => {}; const met = new Promise((z) => { hit = z; }), open = held ? new Promise((z) => { go = z; }) : Promise.resolve(); return { met, go, pass: () => { hit(); return open; } }; };
  const storageOf = (MM, g) => (ran) => Object.assign(Object.create(MM.prototype), { _state: { mounts: [{ id: 's1', type: 's3', name: 'Bucket' }] }, _liveness: new Map(), dataDir: fs.mkdtempSync(at('m-')), _getSetting: () => undefined, _rcloneHasFlag: () => false, _rcloneAEFlag: false, rcloneBin: () => 'rclone', _connOf: (x) => x, _dec: (x) => x, unreadWords: () => null,
    _rcloneFor: () => ({ env: {}, remote: 'VS:bucket' }), _rcloneFlagsReady: () => g.signed.pass(), _cwdAsk: () => g.folder.pass().then(() => null),
    runDirect(id, argv, o) { return MM.prototype.runDirect.call(this, id, argv, { ...o, spawnImpl: (_bin, words) => { ran.push(words.join(' ')); const c = Object.assign(new EventEmitter(), { stdout: new PassThrough(), stderr: new PassThrough() }); g.end.pass().then(() => { c.stdout.end('done'); c.stderr.end(); setImmediate(() => { c.emit('exit', 0, null); c.emit('close', 0, null); }); }); return c; } }); } });
  const sceneOf = async ({ Orch = ORCH, MM = MountManager, held = 'folder', tier = 'write-auto', more, now } = {}) => { const g = Object.fromEntries(['signed', 'folder', 'end'].map((k) => [k, gate(k === held)])), w = await world(Orch, { storage: storageOf(MM, g), now }); await w.grant(tier, more); return { g: g[held], w }; };
  /** an agent's own command, and what the person does while it stands at that wait → its answer, how many started, the cards, the log's lines in their order */
  const heard = async () => { for (let i = 0; i < 3; i++) await new Promise((z) => setImmediate(z)); };   // the hub's own turn, in which a change of the access reaches what runs
  const turned = async (act, { args = UP, input = {}, ...o } = {}) => { const { g, w } = await sceneOf(o), p = call(w, args, input); let there = false; await Promise.race([g.met.then(() => { there = true; }), p]); await act(w); await heard(); g.go(); const r = await p;
    return { code: !there ? 'no such wait' : r.ended ? `ended:${r.ended}` : r.code || 'ran', asked: (w.cards()[0] || {}).at, started: w.ran.length, cards: w.cards().filter((x) => x.status === 'pending').length, error: r.error || '', log: w.api.auditTail('mount:s1').map((l) => `${l.verdict} ${l.code || l.tier || '-'}${l.trust ? ' trust' : ''}`).join() }; };
  const said = (r) => `${r.code} ${r.started} ${r.cards}`, to = (tier, more) => (w) => w.grant(tier, more), LOWERED = 'the access your user gives you on this storage was lowered while this command waited to start, so nothing of it ran. Judged anew: ';
  const asked = "typeof opts.stands === 'function' && !opts.stands(tier) ? { code: JUDGE_AGAIN } : ", oldDoor = orchCopy(asked, '', 'level-not-asked');   // what stood before: «no access at all» and the mode alone
  for (const held of ['signed', 'folder']) {
    const at_ = held === 'signed' ? 'the program\'s help is read' : 'the run\'s folder is looked at';
    const legs = async (o) => [await turned(to('read'), { held, ...o }), await turned(to('write-ask'), { held, ...o }), await turned(to('write-auto'), { held, tier: 'write-all', args: WIPE, ...o }), await turned(to(null), { held, ...o })], got = await legs(), was = await legs({ Orch: oldDoor });
    ok(got.map(said).join() === 'api_tier_read 0 0,api_pending 0 1,api_pending 0 1,api_not_granted 0 0', `a level made lower while ${at_}: nothing starts. A change under Read is refused, under «ask each» it waits for a card, a delete that Full trust let in waits for one; with the access gone it is refused as ever`, got.map(said));
    ok(was.map(said).join() === 'ran 1 0,ran 1 0,ran 1 0,api_not_granted 0 0', `RED (only «no access at all» asked there, in a copy: the release): while ${at_} all three are let go, and run`, was.map(said));
    if (held === 'signed') continue;
    ok(got.every((r) => r.error.startsWith(LOWERED)) && got[0].error.startsWith(`${LOWERED}your tier on this credential is Read (read)`) && got[1].error.startsWith(`${LOWERED}this command waits for the user's approval (a change under Read + write, ask each`), 'the agent reads that its user\'s word was lowered meanwhile and that nothing of it ran, and then the level of now and what to do', got.map((r) => r.error));
    ok(got[0].log === 'lowered read,refused api_tier_read' && got[1].log === 'lowered write-ask,proposed -', 'the person finds two lines in the storage\'s log: the lowering, and behind it the command, refused or waiting for a card; none says that it ran', got.map((r) => r.log));
    const mute = await turned(to('read'), { Orch: orchCopy('return unread ? a : loweredSays(a);', 'return a;', 'lowered-unsaid') });
    ok(said(mute) === said(got[0]) && !mute.error.includes('lowered while'), 'RED (its words left out, in a copy): refused as one that was never let in', mute.error);
  }
  const early = MUT.load('src/mounts.js', ((t) => { const line = t.split('\n').find((l) => l.startsWith("    if (typeof mayStart === 'function') {")), look = "    { const CW = require('./server/cwd-wait.js'); let w = null; try { w = await (this._cwdAsk"; return anchored(anchored(t, `${line}\n`, '', 'early'), look, `${line}\n${look}`, 'early'); })(text('src/mounts.js')), 'asked-early').MountManager;   // stale-pins: kept — the line is found by its beginning, and moved
  const late = [await turned(to('read'), { MM: early }), await turned(to('read'), { MM: early, held: 'signed' })].map(said);
  ok(late.join() === 'ran 1 0,api_tier_read 0 0', 'RED (asked before the last wait and not behind it, in a copy): what is lowered during the look at the folder is not heard', late);
  // the place in the day's budget goes back with it: one call is judged twice, and counted once
  const once = await turned(to('write-ask', { perDay: 1 }), { more: { perDay: 1 } }), twice = await turned(to('write-ask', { perDay: 1 }), { more: { perDay: 1 }, Orch: orchCopy('unstamp(ctx, cred, stamped);\n      const t = ', 'const t = ', 'counted-twice') });
  ok(said(once) === 'api_pending 0 1' && said(twice) === 'api_budget 0 0', 'with one call a day it still gets its card; RED (its place not given back, in a copy): it is told that its day is spent', [once, twice].map(said));
  // only a lowering is called one: with a Task Group that cannot be read just now the level is less for the time being, and nobody lowered anything
  const dim = (w) => { const was = w.engine.apiTierFor; w.engine.apiTierFor = (...a) => ({ ...was(...a), tier: 'read', waits: 'write-auto', unknown: true }); };
  const dark = await turned(dim), darkR = await turned(dim, { Orch: orchCopy('return unread ? a : loweredSays(a);', 'return loweredSays(a);', 'unread-as-lowered') });
  ok(said(dark) === 'api_tier_read 0 0' && dark.error.startsWith('your tier on this credential is Read (read)') && darkR.error.startsWith(LOWERED), 'a level that is less only because a Task Group cannot be read just now: nothing starts, and no word of a lowering; RED (not told apart, in a copy): the agent is told that its user lowered it', [dark, darkR].map((r) => r.error));
  // taken away and given back narrower, all in one wait: the hub stops it at the first, and it is judged by what stands now
  const again = async (w) => { await w.grant(null); await heard(); await w.grant('write-ask'); }, back = await turned(again), backR = await turned(again, { Orch: orchCopy("r.code === 'access-ended' && tierNow(ctx, cred).tier !== 'none'", 'false', 'stop-as-answer') });
  ok(said(back) === 'api_pending 0 1' && back.error.startsWith(LOWERED) && said(backR) === 'access-ended 0 0', 'the access taken away and given back narrower in one wait: nothing starts, and it gets its card; RED (the stop taken for the answer, in a copy): it is told of a stop, and of no level', [back, backR].map((r) => `${said(r)} ${r.error}`));
  // the call that ended meanwhile files nothing, and a card says when its command was asked for, not when it was judged anew
  const quits = (o) => { const ac = new AbortController(); return turned(async (w) => { ac.abort(); await w.grant('write-ask'); }, { input: { signal: ac.signal }, ...o }); }, stop = "    if (signal && signal.aborted) return { ok: false, started: false, code: stopWord(signal), error: 'the run was stopped while its folder was judged — nothing ran' };\n";
  const left = await quits(), leftR = await quits({ MM: MUT.load('src/mounts.js', anchored(text('src/mounts.js'), stop, '', 'stop-unread'), 'stop-unread').MountManager });
  ok(said(left) === 'caller-gone 0 0' && said(leftR) === 'api_pending 0 1', 'a call that ended in the wait in which its level went down files no card; RED (its stop not read there, in a copy): a card is filed for nobody', [left, leftR].map(said));
  const asOf = (Orch) => { let t = 1e12; return turned(async (w) => { t += 5000; await w.grant('write-ask'); }, { Orch, now: () => t }); }, came = await asOf(), cameR = await asOf(orchCopy('a = await call(ctx, input, cameAt);', 'a = await call(ctx, input);', 'dated-anew'));
  ok(came.asked === 1e12 && cameR.asked === 1e12 + 5000, 'its card is dated by when the command came in; RED (dated by the second judgement, in a copy)', [came.asked, cameR.asked]);
  // what lets it run still lets it run
  const same = [await turned(() => {}), await turned(to('read'), { args: LIST }), await turned(to('write-auto'), { tier: 'write-all' }), await turned(to('write-all')), await turned(to('write-all'), { args: LIST, tier: 'read' })];
  ok(same.map(said).join() === Array(5).fill('ran 1 0').join(), 'with nothing changed, one that only reads, one the lower level covers too, and a level made HIGHER meanwhile: each runs, once', same.map(said));
  ok(same[3].log === 'granted write-all,ok exit-0', 'a level made higher gives such a command nothing: its line says that it ran, and no trust', same[3].log);
  // one that runs already goes on: a level is asked for what starts
  const going = await turned(to('read'), { held: 'end' }), endsAt = await turned(to(null), { held: 'end' }), goingR = await turned(to('read'), { held: 'end', Orch: orchCopy("none = t.tier === 'none' && t.unknown !== true", "none = t.tier !== 'write-auto' && t.unknown !== true", 'ends-what-runs') });
  ok(said(going) === 'ran 1 0' && going.error === '' && said(endsAt) === 'ended:access-ended 1 0', 'one that has started when the level goes down runs to its end, and answers; with the access taken away it is ended, as ever', [going, endsAt].map(said));
  ok(said(goingR) === 'ended:access-ended 1 0', 'RED (any lowering taken for «taken away», in a copy): it is ended on its way', said(goingR));
  // a card's command: the person said yes to this one, and its level is not what lets it run
  const pressed = async (act, Orch = ORCH) => { const { g, w } = await sceneOf({ Orch, tier: 'write-ask' }); await call(w, UP); const card = w.cards()[0], fate = () => w.cards().find((x) => x.id === card.id).status; await w.api.approve(card.id, { digest: card.digest }); await g.met; await act(w); await heard(); g.go(); for (const end = Date.now() + 10000; fate() === 'running' && Date.now() < end;) await new Promise((z) => setTimeout(z, 2)); return `${fate()} ${w.ran.length}`; };
  const yes = [await pressed(to('read')), await pressed(to(null))], yesR = await pressed(to('read'), orchCopy('req, { card: pid })', "req, { card: pid, stands: (t) => t !== 'read' })", 'card-by-level'));
  ok(yes.join() === 'ran 1,failed 0', 'a command the person approved runs also where they make the level lower behind that yes, as an Approve under Read does; with the access taken away nothing runs', yes);
  ok(yesR === 'failed 0', 'RED (a card\'s command held to the level, in a copy): the yes is lost', yesR);
}
pool.close();
report();
