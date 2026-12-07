#!/usr/bin/env node
// 主开发 r9826 / r9829 (row B-456e U1, lane bl-vault) — TWO HUBS OF ONE USER, ONE MACHINE: THE HUB's OWN MARK (src/hub-mark.js), A STORED
// ID MADE TRUE BY A CLAIM, and THE PROOF OF EVERY RECORD AT THE REGISTRY's READ (src/server/browser-keeper.js judgeHub / proveRecords).
// FAST, in-process: the REAL keeper over the shared stand-in driver (scripts/fixtures/fake-agent-browser.mjs — its daemons are this run's
// own `sleep`s, each carrying the launching call's environment, so a daemon's AGENT_BROWSER_CONFIG names the data folder that launched
// it, as the real driver's does). Every call the stand-in answers is logged with the config it was handed: a call of hub B is told
// from a call of hub A by the data folder its config lies in.
//   ① PURE: the id's shape; THE VERDICT (new / mine / twice / copy / away) and THE PROOF of a record (stamped, unstamped by its
//      process's fact, a copy, the old place unsure, no process facts) — each table with its red (a copy of the module)
//   ② THE OLD PLACE, read once off the loop: gone (a move) / holds (the doubt) / unread / its bound — the bound's red
//   ③ THE SCENES, each a table of acts with its own red (a copy of the keeper or of the module, one part removed, the rest standing):
//      distinct ids · a copy taken while the first runs (stamped) · the same copy UNSTAMPED (release-shaped) · a copy started while
//      the original is stopped (THE DOUBT; both answers) · THE MOVE · one data folder started twice (and the restart after a hard end)
//      acts: B's boot (reconcile, adoption, census), B's start of the copied profile, B's Stop of it, B's view of it, the agent's view
//   ④ THE KEEPER's CREATES that hand no home (r9829 (1)): counted over the tree — none; a new one is red
// The lock check's identity and mark doors need a real holder (the heavy twin's / the box row's); the attach road and a
// conversation's own browser on the real driver: the box row (its file and fences in the unit's line).
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { writeFakeAgentBrowser } from './fixtures/fake-agent-browser.mjs';

const require = createRequire(import.meta.url);
const HM = require('../src/hub-mark.js');
const K = require('../src/server/browser-keeper.js');
const PI = require('../src/proc-identity.js');
const LIMITS = require('../src/keeper-limits.js');
const SW = require('../src/store-writer.js');
const { ok, report } = checker();
const REPO = new URL('..', import.meta.url).pathname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

const ROOT = scratch('hubmark');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const HOME = path.join(ROOT, 'h'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });   // ONE home: the user's
const SB = path.join(ROOT, 's'); fs.mkdirSync(SB, { recursive: true });                                    // ONE socket base
const AB = path.join(ROOT, 'ab'); const fake = writeFakeAgentBrowser(path.join(ROOT, 'bin'), AB);
const PATH_ENV = `${path.join(ROOT, 'bin')}:${path.dirname(process.execPath)}:${process.env.PATH || '/usr/bin:/bin'}`;
const holders = [];   // the claim holders this run spawns (ended at the end, by their handle)
process.on('exit', () => { fake.reap(); for (const c of holders) { try { c.kill('SIGKILL'); } catch { } } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });

// ── ① PURE ──────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const ids = new Set(Array.from({ length: 50 }, () => HM.mintHubId()));
  ok(ids.size === 50 && [...ids].every((x) => HM.isHubId(x) && !/^b[pk]-|^hu-/.test(x)) && !HM.isHubId('bp-0000abcd') && !HM.isHubId('hu-0000abcd'), 'the id: «h» + 10 base32 (50 bits) — no profile id, browser key or human key has its shape', [...ids].slice(0, 3));
  const here = '/d/here', other = '/d/other', id = 'habcdefghij';
  const V = (o) => HM.hubVerdict({ here, ...o }).kind;
  const table = [
    ['the first start (no id yet)', { idDoc: null }, 'new'],
    ['its own claim, its holder gone (a restart)', { idDoc: { id, path: here }, claim: { path: here, pid: 9 }, holder: false }, 'mine'],
    ['its own claim, this very process', { idDoc: { id, path: here }, claim: { path: here, pid: 9 }, holder: true, self: true }, 'mine'],
    ['its own claim, its holder cannot be told (no process facts) — never a refusal', { idDoc: { id, path: here }, claim: { path: here, pid: 9 }, holder: null }, 'mine'],
    ['ONE FOLDER TWICE: its holder ALIVE at this path', { idDoc: { id, path: here }, claim: { path: here, pid: 9 }, holder: true }, 'twice'],
    ['A COPY BESIDE A LIVE HUB: the holder ALIVE at another path', { idDoc: { id, path: other }, claim: { path: other, pid: 9 }, holder: true }, 'copy'],
    ['AWAY: the holder gone at another path', { idDoc: { id, path: other }, claim: { path: other, pid: 9 }, holder: false }, 'away'],
    ['AWAY: no claim, the id file names another path', { idDoc: { id, path: other }, claim: null }, 'away'],
    ['no home handed: the id file names this path', { idDoc: { id, path: here }, claim: false }, 'mine'],
  ];
  const bad = table.filter(([, o, want]) => V(o) !== want).map(([n, o, w]) => `${n}: ${V(o)} ≠ ${w}`);
  ok(bad.length === 0, `THE VERDICT (${table.length} rows): new, mine, twice, copy, away — each from its inputs`, bad);
  const M = mutantCopies('hub-mark-pure', REPO), src = fs.readFileSync(path.join(REPO, 'src/hub-mark.js'), 'utf8');
  const noClaim = M.load('src/hub-mark.js', anchored(src, "    if (holder === true) return { kind: 'copy',", "    if (false) return { kind: 'copy',", 'the live holder elsewhere'), 'noclaim');
  ok(noClaim.hubVerdict({ here, idDoc: { id, path: other }, claim: { path: other, pid: 9 }, holder: true }).kind !== 'copy', 'RED (an id with no claim\'s holder read): a copy beside a live hub is not told apart — the copy row is red on it');
  const pathOnly = M.load('src/hub-mark.js', anchored(src, "  if (idDoc.path !== here) return { kind: 'away',", "  if (idDoc.path !== here) return { kind: 'copy',", 'the path alone'), 'pathonly');
  ok(pathOnly.hubVerdict({ here, idDoc: { id, path: other }, claim: null }).kind === 'copy', 'RED (a mark of the path alone): a moved folder reads as a copy — the move\'s scene (③) is red on it');
  const noTwice = M.load('src/hub-mark.js', anchored(src, "    if (holder === true && !self) return { kind: 'twice',", "    if (false) return { kind: 'twice',", 'one folder twice'), 'notwice');
  ok(noTwice.hubVerdict({ here, idDoc: { id, path: here }, claim: { path: here, pid: 9 }, holder: true }).kind === 'mine', 'RED (no twice): a second start of one folder reads as its own — the twice row is red on it');
  // THE PROOF of one record
  const facts = (o = {}) => ({ procless: false, alive: (pid) => (o.alive && pid in o.alive ? o.alive[pid] : false) /* null = cannot be told, kept */, configOf: (pid) => (o.cfg || {})[pid] ?? null, outputOf: (pid) => (o.out || {})[pid] ?? null, ownConfig: (f) => String(f).startsWith('/d/here/browser-env/'), ownOutput: (f) => String(f).startsWith('/d/here/browser-env/'), ...(o.over || {}) });
  const P = (rec, kind, f, myId = id) => HM.recordProof(rec, { myId, kind, facts: f });
  const rows = [
    ['stamped with this hub', P({ hub: id, pid: 5 }, 'mine', facts({ alive: { 5: true } })), (v) => v.own && !v.stamp],
    ['stamped with another hub', P({ hub: 'hzzzzzzzzzz', pid: 5 }, 'mine', facts({ alive: { 5: true } })), (v) => !v.own && v.whose === 'another'],
    ['stamped with another hub, its processes gone: kept as read, never set aside (its stamp keeps every door off it)', P({ hub: 'hzzzzzzzzzz', pid: 5 }, 'mine', facts()), (v) => v.own && !v.stamp],
    ['unstamped, no start recorded (its identity unreadable): its daemon\'s own fact decides', P({ pid: 5 }, 'mine', facts({ alive: { 5: null }, cfg: { 5: '/d/here/browser-env/m.json' } })), (v) => v.own && v.stamp],
    ['unstamped, its processes gone (nothing to prove): this hub\'s, stamped', P({ pid: 5 }, 'mine', facts()), (v) => v.own && v.stamp],
    ['unstamped and dead under a COPY: never stamped (the mark\'s door gets no copied record)', P({ pid: 5 }, 'copy', facts()), (v) => v.own && !v.stamp],
    ['unstamped, its daemon names THIS data folder\'s config: proven', P({ pid: 5 }, 'mine', facts({ alive: { 5: true }, cfg: { 5: '/d/here/browser-env/machine-bp-1.json' } })), (v) => v.own && v.stamp],
    ['unstamped, its daemon names ANOTHER data folder\'s config: another\'s, its lineage kept', P({ pid: 5 }, 'mine', facts({ alive: { 5: true }, cfg: { 5: '/d/other/browser-env/machine-bp-1.json' } })), (v) => !v.own && v.whose === 'another' && HM.dataFolderOfLineage(v.lineage) === '/d/other'],
    ['unstamped, its daemon\'s environment NOT READ: unproven (not read is never proven)', P({ pid: 5 }, 'mine', facts({ alive: { 5: true } })), (v) => !v.own && v.whose === 'unproven'],
    ['unstamped attach-road Chrome writing into THIS data folder: proven', P({ pid: 5, launch: 'attach' }, 'mine', facts({ alive: { 5: true }, out: { 5: '/d/here/browser-env/attach/bp-1.log' } })), (v) => v.own && v.stamp],
    ['unstamped attach-road Chrome writing elsewhere: another\'s', P({ pid: 5, launch: 'attach' }, 'mine', facts({ alive: { 5: true }, out: { 5: '/d/other/browser-env/attach/bp-1.log' } })), (v) => !v.own && v.whose === 'another'],
    ['a Chrome alive with its daemon gone: no fact names its VibeSpace — unproven', P({ pid: 5, browser: { pid: 6 } }, 'mine', facts({ alive: { 6: true } })), (v) => !v.own && v.whose === 'unproven'],
    ['unstamped and alive under a COPY: nothing unstamped is adopted', P({ pid: 5 }, 'copy', facts({ alive: { 5: true }, cfg: { 5: '/d/here/browser-env/x.json' } })), (v) => !v.own],
    ['stamped with this id and alive while the old place is unsure: held, pending', P({ hub: id, pid: 5 }, 'away', facts({ alive: { 5: true } })), (v) => !v.own && v.whose === 'pending'],
    ['NO PROCESS FACTS AT ALL, verdict mine: adopted as the release does, once, stamped', P({ pid: 5 }, 'mine', facts({ alive: { 5: null }, over: { procless: true } })), (v) => v.own && v.stamp],
    ['NO PROCESS FACTS AT ALL under a copy: nothing unstamped adopted', P({ pid: 5 }, 'copy', facts({ alive: { 5: null }, over: { procless: true } })), (v) => !v.own],
  ];
  const badP = rows.filter(([, v, want]) => !want(v)).map(([n, v]) => `${n}: ${JSON.stringify(v)}`);
  ok(badP.length === 0, `THE PROOF OF A RECORD (${rows.length} rows, law (1) and (2) — r9829 (3)): by its stamp, or by a fact its process carries`, badP);
  const trusting = M.load('src/hub-mark.js', anchored(src, "    const cfg = facts.configOf(r.pid);\n", "    return { own: true, stamp: true, why: 'RED: unstamped taken as ours' };\n    const cfg = facts.configOf(r.pid);\n", 'the daemon\'s fact'), 'trusting');
  ok(trusting.recordProof({ pid: 5 }, { myId: id, kind: 'mine', facts: facts({ alive: { 5: true }, cfg: { 5: '/d/other/browser-env/m.json' } }) }).own === true, 'RED (an unstamped record taken as ours): another data folder\'s daemon reads as this hub\'s — the unstamped copy\'s scene (③) is red on it');
  const r0 = { pid: 5, starttime: 9, browser: { pid: 6 }, cdpUrl: 'ws://x', endAtBoot: { why: 'w' }, envPairs: ['A=B'], state: 'ready', profileId: 'bp-1' };
  HM.holdRecord(r0, { why: 'w', whose: 'another', other: '/d/other', at: 1 });
  ok(r0.state === 'stopped' && r0.pid === undefined && r0.browser === undefined && r0.cdpUrl === undefined && r0.endAtBoot === undefined && r0.envPairs === undefined && r0.held.pid === 5 && r0.held.state === 'ready' && r0.held.other === '/d/other',
    'A RECORD SET ASIDE: its process identity, endpoint, end-at-boot mark and pairs move to `held` (no door reads them), and it reads stopped', r0);
}

// ── ② THE OLD PLACE ─────────────────────────────────────────────────────────────────────────────────────────────────
{
  const keep = setInterval(() => { }, 1000);   // the bound's own timer is unref'd (as the product's): this leg holds the run open while it waits
  const O = path.join(ROOT, 'old'), id = 'habcdefghij';
  const gone = await HM.oldPlace(path.join(ROOT, 'nowhere'), id);
  fs.mkdirSync(path.join(O, 'browser-env'), { recursive: true });
  fs.writeFileSync(path.join(O, 'browser-env', HM.ID_FILE), JSON.stringify({ id, path: O }));
  const holds = await HM.oldPlace(O, id);
  const otherId = await HM.oldPlace(O, 'hzzzzzzzzzz');
  const D2 = path.join(ROOT, 'old2'); fs.mkdirSync(path.join(D2, 'browser-env', HM.ID_FILE), { recursive: true });   // a folder where the file should be
  const odd = await HM.oldPlace(D2, id);
  const late = await HM.oldPlace(O, id, { boundMs: 150, fsp: { stat: () => new Promise(() => { }), readFile: () => new Promise(() => { }) } });
  ok(gone.answer === 'gone' && holds.answer === 'holds' && otherId.answer === 'gone' && odd.answer === 'unread' && late.answer === 'unread' && /did not answer/.test(late.why),
    'THE OLD PLACE, read once off the loop: no folder there (a move) · it still names this id (the doubt) · another id (a move) · not a small file (unread) · a place that never answers (unread at its bound)', { gone, holds, otherId, odd, late });
  const M = mutantCopies('hub-mark-old', REPO), src = fs.readFileSync(path.join(REPO, 'src/hub-mark.js'), 'utf8');
  const unbound = M.load('src/hub-mark.js', anchored(src, '  try { return await Promise.race([read, late]); }', '  try { return await read; }', 'the bound'), 'unbound');
  const r = await Promise.race([unbound.oldPlace(O, id, { boundMs: 150, fsp: { stat: () => new Promise(() => { }), readFile: () => new Promise(() => { }) } }), sleep(1500).then(() => 'hung')]);
  ok(r === 'hung', 'RED (no bound): a dead mount holds the boot\'s read for as long as it stays silent — the bounded row is red on it');
  clearInterval(keep);
}

// ── ③ THE SCENES ────────────────────────────────────────────────────────────────────────────────────────────────────
const settings = { 'browser.idleTimeoutMs': 3600e3 };
const lines = [];
const log = { log: (...a) => lines.push(a.join(' ')), warn: (...a) => lines.push('WARN ' + a.join(' ')), error: (...a) => lines.push('ERROR ' + a.join(' ')) };
const tray = [];
const mk = (Kmod, D, extra = {}) => Kmod.create({ dataDir: D, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB }), socketDirBase: SB,
  broadcast: () => { }, serverSetting: (k) => settings[k], serverNotice: () => true, getTelemetry: () => ({ record: () => { } }), liveKeys: () => new Set(),
  limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log, now: () => Date.now(), tickMs: 3600e3, install: false,
  daemonTable: async () => [],   // the census reads THIS run's own rows only — never the machine's whole process table
  userTodos: { add: (k, item) => { tray.push({ k, ...item }); return { id: 'it-' + tray.length }; }, filedEver: (k, key) => tray.some((x) => x.itemKey === key) }, ...extra });
const flush = () => { try { SW.storeWriter().flushSync(); } catch { } };
let seq = 0;
/** hub A: its own data folder, ONE live named browser on the driver road (the stand-in's daemon carries A's config) */
async function hubA(tag) {
  const D = path.join(ROOT, `a-${tag}-${++seq}`); fs.mkdirSync(D, { recursive: true });
  const k = mk(K, D); await k._facts.probeVersion();
  const p = k.createProfile({ label: `A ${tag}` }, { owner: { kind: 'instance', id: null } });
  await k.start(p.id);
  const rec = k._reg().browsers[p.id];
  flush();
  return { D, k, p, pid: rec && rec.pid, hub: rec && rec.hub };
}
const copyOf = (D, tag) => { const C = path.join(ROOT, `b-${tag}-${++seq}`); fs.cpSync(D, C, { recursive: true }); return C; };
const claimOf = (id) => path.join(HOME, HM.CLAIM_REL, `${id}.json`);
const idOf = (D) => JSON.parse(fs.readFileSync(path.join(D, 'browser-env', HM.ID_FILE), 'utf8')).id;
/** B's calls naming A's profile, told by the config they were handed (B's data folder) */
const callsOfB = (DB, ns, c0) => fake.calls().slice(c0).filter((c) => c.ns === ns && String(c.cfg || '').startsWith(DB + path.sep));
/** the acts of hub B over a copied profile, each observed: → {boot, start, stop, view, agentView, calls, aliveA} */
async function actsOfB(Kmod, DB, A) {
  const ns = `vs-${A.p.id}`, c0 = fake.calls().length, ends = [];
  // the census sees A's daemon as the machine shows it (its own environment: A's config), and every end B would make is recorded, not made
  const rowA = () => (alive(A.pid) ? [{ pid: A.pid, ppid: 1, starttime: PI.starttimeOf(A.pid), startedAt: 0, argv: ['agent-browser'], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: path.join(fs.realpathSync(A.D), 'browser-env', `machine-${A.p.id}.json`) } }] : []);
  const kB = mk(Kmod, DB, { daemonTable: async () => rowA(), endIdentity: async (pid, st) => { ends.push(pid); return 'unproven'; } }); const out = { mark: null };
  try {
    await kB.boot();
    out.mark = kB.hubMark();
    const recB = kB._reg().browsers[A.p.id] || null;
    out.held = recB && recB.held ? { whose: recB.held.whose, other: recB.held.other || null } : null;
    out.bootState = recB ? recB.state : null;
    out.bootPid = recB ? recB.pid ?? null : null;
    try { await kB.orphanCensus('tick', Date.now(), { force: true }); } catch { }
    try { await kB.start(A.p.id); out.start = 'started'; } catch (e) { out.start = e && e.code ? e.code : String(e); }
    try { await kB.stop(A.p.id); out.stop = 'returned'; } catch (e) { out.stop = e && e.code ? e.code : String(e); }
    const v = kB.list().browsers[A.p.id] || null;
    out.viewHasPid = !!v && (v.pid != null || (v.held && ('pid' in v.held || 'browser' in v.held)));
    out.viewHeld = v && v.held ? v.held.whose : null;
    let av = null; try { av = kB.statusFor ? kB.statusFor(A.p.id) : null; } catch { av = null; }
    out.agentHasPid = JSON.stringify(av || {}).includes(`"pid":${A.pid}`);
    out.calls = callsOfB(DB, ns, c0).map((c) => c.verb);
    out.aliveA = alive(A.pid);
    out.ends = ends.filter((x) => x === A.pid).length;
    out.recB = kB._reg().browsers[A.p.id] || null;
    return out;
  } finally { try { kB.shutdown(); } catch { } flush(); }
}
const untouched = (o) => o.aliveA && o.ends === 0 && o.calls.length === 0 && !!o.held && o.start === 'browser_held' && !o.viewHasPid && !o.agentHasPid;

// (a) DISTINCT IDS: B made from its own folder touches nothing of A's
{
  const A = await hubA('distinct');
  const D = path.join(ROOT, `b-distinct-${++seq}`); fs.mkdirSync(D, { recursive: true });
  const c0 = fake.calls().length, kB = mk(K, D); await kB.boot(); try { await kB.orphanCensus('tick', Date.now(), { force: true }); } catch { } kB.shutdown(); flush();
  ok(alive(A.pid) && fake.calls().slice(c0).filter((c) => c.ns === `vs-${A.p.id}`).length === 0 && idOf(D) !== idOf(A.D), 'DISTINCT IDS: a second hub of one user, one home, one base — its boot and census touch nothing of the first\'s (its own mark, no call under the first\'s names)');
  try { await A.k.stop(A.p.id); } catch { } A.k.shutdown(); flush();
}
// (b) A COPY TAKEN WHILE THE FIRST RUNS (its records stamped)
const kSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
const MK = mutantCopies('hub-mark-keeper', REPO);
{
  const A = await hubA('copy');
  const DB = copyOf(A.D, 'copy');
  const B = await actsOfB(K, DB, A);
  ok(A.hub && HM.isHubId(A.hub) && B.mark && B.mark.kind === 'copy' && B.mark.id !== A.hub && B.held && B.held.whose === 'another' && untouched(B),
    'A COPY BESIDE A LIVE HUB (stamped): B takes its own mark; at its boot the copied record is SET ASIDE (another VibeSpace\'s) — B\'s boot, census, start (refused by name), Stop and views touch nothing of A\'s browser: no call under its name, its daemon alive, no process number in any view', B);
  const noProof = MK.load('src/server/browser-keeper.js', anchored(kSrc, "    if (a.state === 'data') proveRecords();", "    /* RED: no proof at the read */", 'the proof at the read'), 'noproof');
  const R = await actsOfB(noProof, copyOf(A.D, 'copy-red'), A);
  ok(!untouched(R), 'RED (no proof at the read): the copy re-owns, asks or ends the first hub\'s browser — the copy row is red on it', { calls: R.calls, aliveA: R.aliveA, held: R.held, start: R.start });
  const noRefuse = MK.load('src/server/browser-keeper.js', anchored(kSrc, "    { const hr = reg.browsers[profileId]; if (hr && hr.held) throw namedError('browser_held', B.heldRefusalText(p.label)); }   // row B-456e U1\n", '', 'the held start\'s refusal'), 'norefuse');
  const A2 = A.pid && alive(A.pid) ? A : await hubA('copy2');
  const R2 = await actsOfB(noRefuse, copyOf(A2.D, 'copy-red2'), A2);
  ok(R2.start !== 'browser_held' && R2.calls.length > 0, 'RED (a held browser started): B\'s start of the copied profile calls the driver under the first hub\'s name — the start row is red on it', { start: R2.start, calls: R2.calls });
  const leaky = MK.load('src/server/browser-keeper.js', anchored(kSrc, '    return { ...rec, held: heldViewOf(rec.held), cdpUrl: undefined,', '    return { ...rec, cdpUrl: undefined,', 'the held view'), 'leaky');
  const A3 = A2.pid && alive(A2.pid) ? A2 : await hubA('copy3');
  const R3 = await actsOfB(leaky, copyOf(A3.D, 'copy-red3'), A3);
  ok(R3.viewHasPid === true, 'RED (a view of the whole held field): the person\'s view carries the first hub\'s process numbers — the view row is red on it');
  for (const x of [A, A2, A3]) { try { await x.k.stop(x.p.id); } catch { } try { x.k.shutdown(); } catch { } } flush();
}
// (c) THE SAME COPY, UNSTAMPED (a release-shaped registry: no id file, no stamp) — proven by the fact the process carries
{
  const A = await hubA('unstamped');
  const DB = copyOf(A.D, 'unstamped');
  fs.rmSync(path.join(DB, 'browser-env', HM.ID_FILE), { force: true });
  const regF = path.join(DB, 'browser-profiles.json'); const doc = JSON.parse(fs.readFileSync(regF, 'utf8'));
  for (const r of Object.values(doc.browsers || {})) delete r.hub;
  fs.writeFileSync(regF, JSON.stringify(doc));
  const B = await actsOfB(K, DB, A);
  ok(B.mark && B.mark.kind === 'mine' && B.held && B.held.whose === 'another' && [A.D, fs.realpathSync(A.D)].includes(B.held.other) && untouched(B),
    'A COPY WITH NO STAMP (release-shaped): its record is proven by the process — A\'s daemon names A\'s data folder\'s config, so it is ANOTHER VibeSpace\'s (its folder named), set aside; nothing of A\'s touched', B);
  const MH = mutantCopies('hub-mark-trust', REPO), hSrc = fs.readFileSync(path.join(REPO, 'src/hub-mark.js'), 'utf8');
  const trustFile = MH.write('src/hub-mark.js', anchored(hSrc, "    const cfg = facts.configOf(r.pid);\n", "    return { own: true, stamp: true, why: 'RED' };\n    const cfg = facts.configOf(r.pid);\n", 'the daemon\'s fact'), 'trust');
  const trustK = MK.load('src/server/browser-keeper.js', anchored(kSrc, "const HMK = require('../hub-mark.js')", `const HMK = require(${JSON.stringify(trustFile)})`, 'the keeper asks the one mark'), 'trust');
  const DB2 = copyOf(A.D, 'unstamped-red'); fs.rmSync(path.join(DB2, 'browser-env', HM.ID_FILE), { force: true }); fs.writeFileSync(path.join(DB2, 'browser-profiles.json'), JSON.stringify(doc));
  const R = await actsOfB(trustK, DB2, A);
  ok(!untouched(R), 'RED (an unstamped record taken as ours): the release-shaped copy re-owns the first hub\'s browser — the unstamped row is red on it', { calls: R.calls, aliveA: R.aliveA, held: R.held });
  try { await A.k.stop(A.p.id); } catch { } A.k.shutdown(); flush();
}
// (d) THE DOUBT: a copy started while the original is STOPPED (its browser still running) — nothing touched; the person answers
{
  const A = await hubA('doubt');
  const id = idOf(A.D); A.k.shutdown(); flush();
  const cl = JSON.parse(fs.readFileSync(claimOf(id), 'utf8')); fs.writeFileSync(claimOf(id), JSON.stringify({ ...cl, start: -1 }));   // its holder gone (another start: not this process)
  const DB = copyOf(A.D, 'doubt'); const t0 = tray.length;
  const B = await actsOfB(K, DB, A);
  const item = tray.slice(t0).find((x) => x.action && x.action.type === 'browser-hub-doubt');
  ok(B.mark && B.mark.kind === 'doubt' && B.held && B.held.whose === 'pending' && B.aliveA && B.calls.length === 0 && B.start === 'browser_held' && !!item && item.urgency === 'high' && String(item.text).includes(fs.realpathSync(A.D)),
    'THE DOUBT (a copy started while the original is stopped, its browser running): nothing of it is adopted, signalled or asked; ONE For-you item (high) names the other folder and carries the two answers', { mark: B.mark, held: B.held, calls: B.calls, item: item ? { text: item.text, action: item.action } : null });
  // «It is a copy»: its own mark; the held stays the other's
  const kC = mk(K, DB); await kC.boot(); const ansC = await kC.answerHubDoubt('copy'); const recC = kC._reg().browsers[A.p.id];
  ok(ansC.ok && kC.hubMark().id !== id && recC && recC.held && recC.held.whose === 'another' && alive(A.pid), '«IT IS A COPY»: this folder takes its own mark; the held browser stays the other VibeSpace\'s, untouched', { ansC, held: recC && recC.held && recC.held.whose });
  kC.shutdown(); flush();
  // the doubt's RED on a first hub of its own (its copy would adopt and then stop that hub's browser: never the one the answers judge)
  const Ar = await hubA('doubt-red');
  const idr = idOf(Ar.D); Ar.k.shutdown(); flush();
  const clr = JSON.parse(fs.readFileSync(claimOf(idr), 'utf8')); fs.writeFileSync(claimOf(idr), JSON.stringify({ ...clr, start: -1 }));
  const adoptsDoubt = MK.load('src/server/browser-keeper.js', anchored(kSrc, "    else if (r.answer === 'holds') { hub.kind = 'doubt';", "    else if (r.answer === 'holds') { moveHere(); } else if (false) { hub.kind = 'doubt';", 'the doubt'), 'adoptsdoubt');
  const R = await actsOfB(adoptsDoubt, copyOf(Ar.D, 'doubt-red'), Ar);
  ok(!untouched(R), 'RED (the doubt read as a move): the copy adopts the stopped original\'s running browser — the doubt row is red on it', { calls: R.calls, held: R.held });
  // «It moved here» (on a second copy): the held browser is proven and adopted — the person's word
  const DB2 = copyOf(A.D, 'doubt-move'); const c0 = fake.calls().length;
  const kM = mk(K, DB2); await kM.boot(); const ansM = await kM.answerHubDoubt('move'); const recM = kM._reg().browsers[A.p.id];
  ok(ansM.ok && kM.hubMark().kind === 'mine' && kM.hubMark().id === id && recM && !recM.held && recM.pid === A.pid && recM.state === 'ready',
    '«IT MOVED HERE»: the held browser is proven again and adopted by its identity (the person\'s word, never a guess)', { ansM, state: recM && recM.state, pid: recM && recM.pid, calls: fake.calls().slice(c0).map((c) => c.verb) });
  try { await kM.stop(A.p.id); } catch { } kM.shutdown(); flush();
}
// (e) THE MOVE: the hub stopped, its folder moved, its browser left running — the same mark, re-owned
{
  const A = await hubA('move');
  const id = idOf(A.D); A.k.shutdown(); flush();
  const cl = JSON.parse(fs.readFileSync(claimOf(id), 'utf8')); fs.writeFileSync(claimOf(id), JSON.stringify({ ...cl, start: -1 }));
  const DM = path.join(ROOT, `moved-${++seq}`); fs.renameSync(A.D, DM);
  const kM = mk(K, DM); await kM.boot(); const recM = kM._reg().browsers[A.p.id];
  ok(kM.hubMark().kind === 'mine' && kM.hubMark().id === id && recM && !recM.held && recM.pid === A.pid && recM.state === 'ready' && idOf(DM) === id && JSON.parse(fs.readFileSync(claimOf(id), 'utf8')).path === fs.realpathSync(DM),
    'THE MOVE (the hub stopped, the folder moved, its browser running): the old place holds no such folder — the SAME mark, the claim retaken at the new path, the browser re-owned', { mark: kM.hubMark(), state: recM && recM.state });
  try { await kM.stop(A.p.id); } catch { } kM.shutdown(); flush();
  const B = await hubA('move-red');
  const idB = idOf(B.D); B.k.shutdown(); flush();
  const clB = JSON.parse(fs.readFileSync(claimOf(idB), 'utf8')); fs.writeFileSync(claimOf(idB), JSON.stringify({ ...clB, start: -1 }));
  const DM2 = path.join(ROOT, `moved-${++seq}`); fs.renameSync(B.D, DM2);
  const noMove = MK.load('src/server/browser-keeper.js', anchored(kSrc, "    if (r.answer === 'gone') { hubSay('moved',", "    if (false) { hubSay('moved',", 'the move'), 'nomove');
  const kR = noMove.create ? mk(noMove, DM2) : null; if (kR) await kR.boot(); const recR = kR ? kR._reg().browsers[B.p.id] : null;
  ok(!(recR && !recR.held && recR.state === 'ready'), 'RED (a move never proven): the moved hub leaves its own running browser set aside — the move row is red on it', { held: recR && recR.held && recR.held.whose });
  if (kR) { try { await kR.endHeld(B.p.id); } catch { } kR.shutdown(); } flush();
}
// (f) ONE DATA FOLDER STARTED TWICE: the claim's holder ALIVE at this very path — the second keeper holds its registry by name; after a
// hard end of the holder, the next start is the folder's own at once (no wait)
{
  const A = await hubA('twice');
  const id = idOf(A.D); A.k.shutdown(); flush();
  const h = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); holders.push(h);
  let st = null; for (let i = 0; i < 40 && st == null; i++) { st = PI.starttimeOf(h.pid); if (st == null) await sleep(25); }
  fs.writeFileSync(claimOf(id), JSON.stringify({ path: fs.realpathSync(A.D), pid: h.pid, start: st }));
  const k2 = mk(K, A.D); let refused = null;
  try { k2.list(); k2.createProfile({ label: 'twice' }, { owner: { kind: 'instance', id: null } }); } catch (e) { refused = e && e.code; }
  const m2 = k2.hubMark(); k2.shutdown();
  ok(m2.kind === 'twice' && refused === 'store_unread' && alive(A.pid) && String(m2.why).includes(String(h.pid)), 'ONE FOLDER TWICE: the second keeper holds its registry (nothing recorded, nothing adopted) and names the process that has the folder', { mark: m2, refused });
  try { h.kill('SIGKILL'); } catch { } await sleep(50);
  const k3 = mk(K, A.D); await k3.boot(); const m3 = k3.hubMark(); const r3 = k3._reg().browsers[A.p.id];
  ok(m3.kind === 'mine' && r3 && r3.pid === A.pid && !r3.held, 'THE RESTART AFTER A HARD END: the holder gone — the folder\'s own at once (no wait), its browser re-owned', { mark: m3 });
  try { await k3.stop(A.p.id); } catch { } k3.shutdown(); flush();
}

// ── ③b THE ATTACH ROAD's WITNESS, ITS WIRING (the box row reads it on a real Chrome): the product's spawner hands the launch its
// data folder's output file as its standard output, and the keeper's file lies in this data folder's browser-env ─────────────────
{
  const atl = fs.readFileSync(path.join(REPO, 'src/server/browser-attach-launch.js'), 'utf8'), ks = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  ok(/stdio: \['ignore', fd === null \? 'ignore' : fd, fd === null \? 'ignore' : fd\]/.test(atl) && /ATL\.spawnChrome\(\{[^}]*logFile: path\.join\(dataDir, 'browser-env', 'attach', profileId \+ '\.log'\)/.test(ks),
    'THE WITNESS\'s WIRING: the attach launch\'s Chrome writes its standard output into <data>/browser-env/attach/<id>.log (the file the proof reads back through /proc/<pid>/fd/1)');
}

// ── ④ THE KEEPER's CREATES THAT HAND NO HOME (r9829 (1)) ─────────────────────────────────────────────────────────────
{
  const REQ = /require\(\s*['"][^'"]*browser-keeper(?:\.js)?['"]\s*\)/;
  const objText = (s, i) => { let d = 0, q = null; for (let j = i; j < s.length; j++) { const c = s[j]; if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; } else if (c === '\'' || c === '"' || c === '`') q = c; else if (c === '{') d++; else if (c === '}') { d--; if (d === 0) return s.slice(i, j + 1); } } return s.slice(i); };
  const scan = (s) => {
    const out = { home: 0, nohome: 0 };
    const names = [...s.matchAll(new RegExp(String.raw`(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*` + REQ.source, 'g'))].map((m) => m[1]);
    const pats = [new RegExp(REQ.source + String.raw`\.create\(\s*\{`, 'g'), ...names.map((n) => new RegExp(String.raw`(?<![\w$.])` + n.replace(/\$/g, '\\$') + String.raw`\.create\(\s*\{`, 'g'))];
    for (const re of pats) for (const m of s.matchAll(re)) { const o = objText(s, s.indexOf('{', m.index + m[0].length - 1)); out[/\bhomeDir\b/.test(o) ? 'home' : 'nohome']++; }
    return out;
  };
  const files = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') walk(q); } else if (/\.(m|c)?js$/.test(e.name)) files.push(q); } };
  walk(path.join(REPO, 'src')); walk(path.join(REPO, 'scripts')); files.push(path.join(REPO, 'server.js'));
  const tot = { home: 0, nohome: 0 }, noHome = [];
  for (const f of files) { let s = ''; try { s = fs.readFileSync(f, 'utf8'); } catch { continue; } if (!s.includes('browser-keeper')) continue; const r = scan(s); tot.home += r.home; tot.nohome += r.nohome; if (r.nohome) noHome.push(`${path.relative(REPO, f)} (${r.nohome})`); }
  console.log(`  · ④ the keeper's creates by a name bound to its module: ${tot.home} hand a home, ${tot.nohome} hand none`);
  ok(tot.home > 50 && tot.nohome === 0, `THE KEEPER's CREATES (r9829 (1)): every one of the ${tot.home} hands its home — a keeper never reads one, and one handed none makes no claim (its reason said once)`, noHome);
  const planted = scan(['const Kp = req', "uire('../src/server/browser-", "keeper.js');\n", 'const k = Kp.cre', 'ate({ dataDir: d, env: () => ({}) });\n'].join(''));   // joined at run time: this file's own text holds no such create
  ok(planted.nohome === 1, 'RED CONTROL: a keeper made with no home is counted — the census row is red on it', planted);
  const prod = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok(/browserKeeper = require\('\.\/browser-keeper'\)\.create\(\{[\s\S]{0,200}homeDir: require\('os'\)\.homedir\(\)/.test(prod) && /hubClaim: false/.test(fs.readFileSync(path.join(REPO, 'src/server/migrations.js'), 'utf8')),
    'the production hub hands its home from the wiring (its claim\'s place); the legacy-adopt migration\'s private keeper writes no claim (hubClaim: false)');
}

fake.reap();
report();
