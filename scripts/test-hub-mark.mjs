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
import { spawn, execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { gitEnvFrom } from './git-env.mjs';   // 主开发 r10448 (b): the release's own tree, read from git
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { writeFakeAgentBrowser } from './fixtures/fake-agent-browser.mjs';
import { socketPlaces } from './lib/keeper-record-ends.mjs';   // row B-3f56: the run's own SHORT socket folder (an attach browser's folder carries the VibeSpace's id: a base has 18 signs at the most)

const require = createRequire(import.meta.url);
const HM = require('../src/hub-mark.js');
const K = require('../src/server/browser-keeper.js');
const PI = require('../src/proc-identity.js');
const LIMITS = require('../src/keeper-limits.js');
const SW = require('../src/store-writer.js');
const { ok, report } = checker();
// 主开发 r10725: A THROW NEVER ENDS THIS SUITE IN SILENCE. Each named block runs through hmBlock: a throw there is a named red (what
// could not be built, and that the legs after it in that block did not run), and the suite goes on; an unexpected throw anywhere else
// still ends the process, and its exit line names every block not reached. The close says what did not run
const hmAhead = new Set(['D4 conversation scan (r10631 S6)', 'THE UPDATE SCENE, the driver road (r10448 (b))', 'THE WALK, the proof table as data (r10631 (2))']), hmNotRun = [];
let hmClosed = false;
process.on('exit', (code) => { if (!hmClosed) console.log(`✗ test-hub-mark ${code === 130 ? 'STOPPED FROM OUTSIDE' : 'ENDED BY A THROW (the error above)'}: every leg after the last line printed did not run — of its named blocks: ${[...hmAhead].join(' · ') || 'none ahead'}`); });
const hmBlock = async (name, fn, fin = null) => {
  hmAhead.delete(name);
  try { await fn(); }
  catch (e) { hmNotRun.push(name); ok(false, `${name} COULD NOT BE BUILT — it threw «${String((e && e.message) || e).slice(0, 200)}»: the legs after that line in it did not run`, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); }
  finally { if (fin) { try { fin(); } catch { /* the block's own restore */ } } }
};
const REPO = new URL('..', import.meta.url).pathname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

const ROOT = scratch('hubmark');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const HOME = path.join(ROOT, 'h'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });   // ONE home: the user's
const SB = socketPlaces().attachSocketBase || path.join(ROOT, 's'); fs.mkdirSync(SB, { recursive: true });   // ONE socket base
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
  const facts = (o = {}) => ({ procless: false, alive: (pid) => (o.alive && pid in o.alive ? o.alive[pid] : false) /* null = cannot be told, kept */, configOf: (pid) => (o.cfg || {})[pid] ?? null, cwdOf: (pid) => (o.cwd || {})[pid] ?? null, configHere: (f) => (o.here && f in o.here ? o.here[f] : String(f).startsWith('/d/here/browser-env/')), sameCwd: (pid, f) => (o.same && pid in o.same ? o.same[pid] : String(f).startsWith('/d/here/browser-env/')), heldFile: (pid) => (o.held && pid in o.held ? o.held[pid] : false), namesHere: (f) => String(f).startsWith('/d/here/browser-env/'), ...(o.over || {}) });   // r10448: configHere / sameCwd / heldFile → true | false | null (null: read off the loop at the start)   // r10248 (1) / r11138: «same» is the folder's (the file's) own fact (device + inode); the text only names
  const P = (rec, kind, f, myId = id) => HM.recordProof(rec, { myId, kind, facts: f });
  const rows = [
    ['stamped with this hub', P({ hub: id, pid: 5 }, 'mine', facts({ alive: { 5: true } })), (v) => v.own && !v.stamp],
    ['stamped with another hub', P({ hub: 'hzzzzzzzzzz', pid: 5 }, 'mine', facts({ alive: { 5: true } })), (v) => !v.own && v.whose === 'another'],
    ['stamped with another hub, its processes gone: kept as read, never set aside (its stamp keeps every door off it)', P({ hub: 'hzzzzzzzzzz', pid: 5 }, 'mine', facts()), (v) => v.own && !v.stamp],
    ['r10448 M2: unstamped on the driver road, its start not recorded or not read: UNPROVEN — the recorded process must be read alive, number AND start', P({ pid: 5 }, 'mine', facts({ alive: { 5: null }, cfg: { 5: '/d/here/browser-env/m.json' } })), (v) => !v.own && v.whose === 'unproven'],
    ['r10448 M2: unstamped, its daemon names a config by ANOTHER path, not read yet: this hub\'s to act on by NO identity (foreign path), read off the loop', P({ pid: 5 }, 'mine', facts({ alive: { 5: true }, cfg: { 5: '/link/browser-env/m.json' }, here: { '/link/browser-env/m.json': null } })), (v) => v.own && !v.stamp && v.foreign === 'path'],
    ['r10448 M2: that path READ — its folder IS this data folder by real path: proven, stamped (no file time asked)', P({ pid: 5 }, 'mine', facts({ alive: { 5: true }, cfg: { 5: '/link/browser-env/m.json' }, here: { '/link/browser-env/m.json': true } })), (v) => v.own && v.stamp],
    ['r10448 (3) / r11138: unstamped attach-road browser whose WORKING FOLDER names THIS folder\'s attach folder, the folder not read yet: no identity acted on (foreign path)', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: true }, cwd: { 5: '/d/here/browser-env/attach' }, same: { 5: null } })), (v) => v.own && !v.stamp && v.foreign === 'path'],
    ['r10448 (3) / r11138: a working folder naming ANOTHER place is never followed (words first): another\'s, sameCwd and the second road never asked', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: true }, cwd: { 5: '/d/other/browser-env/attach' }, over: { sameCwd: () => { throw new Error('followed a folder naming another place'); }, heldFile: () => { throw new Error('the second road asked past another folder'); } } })), (v) => !v.own && v.whose === 'another'],
    ['unstamped, its processes gone (nothing to prove): this hub\'s, stamped', P({ pid: 5 }, 'mine', facts()), (v) => v.own && v.stamp],
    ['unstamped and dead under a COPY: never stamped (the mark\'s door gets no copied record)', P({ pid: 5 }, 'copy', facts()), (v) => v.own && !v.stamp],
    ['unstamped, its daemon names THIS data folder\'s config: proven', P({ pid: 5 }, 'mine', facts({ alive: { 5: true }, cfg: { 5: '/d/here/browser-env/machine-bp-1.json' } })), (v) => v.own && v.stamp],
    ['unstamped, its daemon names ANOTHER data folder\'s config: another\'s, its lineage kept', P({ pid: 5 }, 'mine', facts({ alive: { 5: true }, cfg: { 5: '/d/other/browser-env/machine-bp-1.json' } })), (v) => !v.own && v.whose === 'another' && HM.dataFolderOfLineage(v.lineage) === '/d/other'],
    ['unstamped, its daemon\'s environment NOT READ: unproven (not read is never proven)', P({ pid: 5 }, 'mine', facts({ alive: { 5: true } })), (v) => !v.own && v.whose === 'unproven'],
    ['r11138: unstamped attach-road browser RUNNING IN THIS data folder\'s attach folder (the same folder by device and inode): proven, the second road never asked', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: true }, cwd: { 5: '/d/here/browser-env/attach' }, over: { heldFile: () => { throw new Error('the second road asked after the folder proved it'); } } })), (v) => v.own && v.stamp],
    ['r11138: unstamped attach-road browser running in ANOTHER data folder\'s attach folder: another\'s', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: true }, cwd: { 5: '/d/other/browser-env/attach' } })), (v) => !v.own && v.whose === 'another'],
    ['r11138 S2/S4 THE SECOND ROAD: unstamped (a release\'s launch: its working folder its profile\'s), a DIRECT CHILD holds THIS folder\'s file for its output (the vendor\'s launcher\'s helper): proven, stamped at that hand', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: true }, cwd: { 5: '/h/.agent-browser/vs-bp-1' }, held: { 5: true } })), (v) => v.own && v.stamp],
    ['r11138 S2: the children not read yet: no identity acted on (foreign path), read off the loop', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: true }, cwd: { 5: '/h/.agent-browser/vs-bp-1' }, held: { 5: null } })), (v) => v.own && !v.stamp && v.foreign === 'path'],
    ['r11138 S3 / W3 / r11172: neither the process nor a direct child holds it (the helper gone, a launcher of another shape, the file removed or put back): NOT PROVEN, its words the cause and what to do — never «its output names no data folder»', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: true }, cwd: { 5: '/h/.agent-browser/vs-bp-1' }, held: { 5: false } })), (v) => !v.own && v.whose === 'unproven' && /started before this version/.test(v.why) && /End it here/.test(v.why) && !/output names/.test(v.why)],
    ['r11138 W3 / r11213 F5: its working folder names this data folder but is not its attach folder here now (removed, put back, or another folder of it), no file held: not proven, said so', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: true }, cwd: { 5: '/d/here/browser-env/attach' }, same: { 5: false } })), (v) => !v.own && v.whose === 'unproven' && /not in its attach folder here now/.test(v.why) && /End it here/.test(v.why)],
    ['r11138 W3: its working folder not read: not proven (not read is never proven)', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: true } })), (v) => !v.own && v.whose === 'unproven' && /could not be read/.test(v.why)],
    ['r11138 S1: a STAMPED record never takes the second road — under a copy, stamped with the id it shared, its folder naming no data folder: not proven', HM.recordProof({ hub: id, pid: 5, launch: 'attach', profileId: 'bp-1' }, { myId: HM.mintHubId(), kind: 'copy', priorId: id, facts: facts({ alive: { 5: true }, cwd: { 5: '/h/.agent-browser/vs-bp-1' }, over: { heldFile: () => { throw new Error('the second road asked for a stamped record'); } } }) }), (v) => !v.own && v.whose === 'unproven'],
    ['r11138 S5 (the row\'s own harm): unstamped under a COPY, its folder naming no data folder, no child holding the COPY\'s file (its place another inode): not proven', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'copy', facts({ alive: { 5: true }, cwd: { 5: '/h/.agent-browser/vs-bp-1' }, held: { 5: false } })), (v) => !v.own && v.whose === 'unproven'],
    ['r11213 F2: unstamped on the driver road, its daemon\'s environment not read YET (read off the loop, one child a pass): no identity acted on (foreign path)', P({ pid: 5 }, 'mine', facts({ alive: { 5: true }, over: { configOf: () => undefined } })), (v) => v.own && !v.stamp && v.foreign === 'path'],
    ['r11213 F2: its daemon gone, its browser\'s environment not read YET: foreign path', P({ pid: 5, browser: { pid: 6 } }, 'mine', facts({ alive: { 6: true }, over: { configOf: () => undefined } })), (v) => v.own && !v.stamp && v.foreign === 'path'],
    ['r11213 F2: its daemon\'s start not recorded: refused before any environment is asked', P({ pid: 5 }, 'mine', facts({ alive: { 5: null }, over: { configOf: () => { throw new Error('an environment asked for an unprovable identity'); } } })), (v) => !v.own && v.whose === 'unproven'],
    ['r11213 F3: unstamped, the second road\'s file has ANOTHER NAME too (a hard link — a copy made with links shares it): not proven, said so', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: true }, cwd: { 5: '/h/.agent-browser/vs-bp-1' }, held: { 5: 'linked' } })), (v) => !v.own && v.whose === 'unproven' && /another name too/.test(v.why) && /End it here/.test(v.why)],
    ['r11213 F4: an attach record with NO START recorded, its folder this hub\'s attach folder: the folder is not asked (a bare number may be another browser of it) — not proven', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: null }, cwd: { 5: '/d/here/browser-env/attach' }, over: { sameCwd: () => true } })), (v) => !v.own && v.whose === 'unproven' && /start was not recorded/.test(v.why)],
    ['r11238 T3: an attach record whose start IS recorded but cannot be told now: said so, never «its start was not recorded»', P({ pid: 5, starttime: 7, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: null }, cwd: { 5: '/d/here/browser-env/attach' }, over: { sameCwd: () => true } })), (v) => !v.own && v.whose === 'unproven' && /could not be told by its number and start now/.test(v.why) && !/was not recorded/.test(v.why)],
    ['r11213 F4: the same, its file held (the second road stays: its file is the record\'s own): proven', P({ pid: 5, launch: 'attach', profileId: 'bp-1' }, 'mine', facts({ alive: { 5: null }, cwd: { 5: '/d/here/browser-env/attach' }, held: { 5: true } })), (v) => v.own && v.stamp],
    ['r11138 L2: a browser alive with its daemon gone, its environment NOT READ: unproven (not read is never proven)', P({ pid: 5, browser: { pid: 6 } }, 'mine', facts({ alive: { 6: true } })), (v) => !v.own && v.whose === 'unproven'],
    ['r11138 L2: its daemon gone, its browser names THIS folder\'s config (a browser carries its daemon\'s, read on the real driver): proven, stamped', P({ pid: 5, browser: { pid: 6 } }, 'mine', facts({ alive: { 6: true }, cfg: { 6: '/d/here/browser-env/machine-bp-1.json' } })), (v) => v.own && v.stamp],
    ['r11138 L2: its daemon gone, its browser names ANOTHER data folder\'s config: another\'s, its lineage kept', P({ pid: 5, browser: { pid: 6 } }, 'mine', facts({ alive: { 6: true }, cfg: { 6: '/d/other/browser-env/machine-bp-1.json' } })), (v) => !v.own && v.whose === 'another' && HM.dataFolderOfLineage(v.lineage) === '/d/other'],
    ['r11138 L2: its daemon gone, its browser names no config: unproven (no fact names its VibeSpace)', P({ pid: 5, browser: { pid: 6 } }, 'mine', facts({ alive: { 6: true }, cfg: { 6: '' } })), (v) => !v.own && v.whose === 'unproven'],
    ['unstamped and alive under a COPY: nothing unstamped is adopted', P({ pid: 5 }, 'copy', facts({ alive: { 5: true }, cfg: { 5: '/d/here/browser-env/x.json' } })), (v) => !v.own],
    ['stamped with this id and alive while the old place is unsure: held, pending', P({ hub: id, pid: 5 }, 'away', facts({ alive: { 5: true } })), (v) => !v.own && v.whose === 'pending'],
    ['NO PROCESS FACTS AT ALL, verdict mine: adopted as the release does, once, stamped', P({ pid: 5 }, 'mine', facts({ alive: { 5: null }, over: { procless: true } })), (v) => v.own && v.stamp],
    ['NO PROCESS FACTS AT ALL under a copy: nothing unstamped adopted', P({ pid: 5 }, 'copy', facts({ alive: { 5: null }, over: { procless: true } })), (v) => !v.own],
  ];
  const badP = rows.filter(([, v, want]) => !want(v)).map(([n, v]) => `${n}: ${JSON.stringify(v)}`);
  ok(badP.length === 0, `THE PROOF OF A RECORD (${rows.length} rows, law (1) and (2) — r9829 (3)): by its stamp, or by a fact its process carries`, badP);
  const trusting = M.load('src/hub-mark.js', anchored(src, "    const cid = configIdOf(r, pidLive, browserLive), cfg = facts.configOf(cid.pid, cid.start);", "    return { own: true, stamp: true, why: 'RED: unstamped taken as ours' };\n    const cid = configIdOf(r, pidLive, browserLive), cfg = facts.configOf(cid.pid, cid.start);", 'the daemon\'s fact'), 'trusting');
  ok(trusting.recordProof({ pid: 5 }, { myId: id, kind: 'mine', facts: facts({ alive: { 5: true }, cfg: { 5: '/d/other/browser-env/m.json' } }) }).own === true, 'RED (an unstamped record taken as ours): another data folder\'s daemon reads as this hub\'s — the unstamped copy\'s scene (③) is red on it');
  // 主开发 r11138: THE SECOND ROAD's red (S5: the table's «not proven» for the original) and L2's red (a gone daemon's browser judged by nothing)
  const noSecond = M.load('src/hub-mark.js', anchored(src, "  if (!stamped && typeof facts.heldFile === 'function') {", "  if (false) {   /* RED: no second road */", 'the second road'), 'nosecond');
  ok(noSecond.recordProof({ pid: 5, launch: 'attach', profileId: 'bp-1' }, { myId: id, kind: 'mine', facts: facts({ alive: { 5: true }, cwd: { 5: '/h/.agent-browser/vs-bp-1' }, held: { 5: true } }) }).whose === 'unproven', 'RED (no second road) — a browser a release left running, its launcher\'s helper holding this folder\'s file, reads «not proven» (a person must End it by hand after the update); the second road\'s row is red on it');
  const noL2 = M.load('src/hub-mark.js', anchored(src, "pidLive === false && browserLive === true && hasBrowser) {", "false) {   /* RED: a gone daemon's browser read for nothing */", 'the gone daemon\'s browser'), 'nol2');
  ok(noL2.recordProof({ pid: 5, browser: { pid: 6 } }, { myId: id, kind: 'mine', facts: facts({ alive: { 6: true }, cfg: { 6: '/d/here/browser-env/machine-bp-1.json' } }) }).whose === 'unproven', 'RED (the release\'s sentence «the driver scrubs it»: a gone daemon\'s browser read for nothing) — a browser naming THIS folder\'s config reads «not proven»; L2\'s row is red on it');
  const anyOutput = rows.filter(([, v]) => v && v.whose === 'unproven' && /output names/.test(String(v.why)));
  // 主开发 r11213 F6: ONE function names whose environment judges a driver record — the three callers agree
  const C6 = { pid: 5, starttime: 50, browser: { pid: 6, starttime: 60 } };
  ok(JSON.stringify(HM.configIdOf(C6, true, true)) === '{"pid":5,"start":"50"}' && JSON.stringify(HM.configIdOf(C6, false, true)) === '{"pid":6,"start":"60"}' && HM.configIdOf(C6, null, true) === null && HM.configIdOf(C6, false, null) === null
    && HM.recordProof({ ...C6, hub: id }, { myId: HM.mintHubId(), kind: 'copy', priorId: id, facts: facts({ alive: { 5: null, 6: true }, cfg: { 6: '/d/other/browser-env/m.json' } }) }).whose === 'unproven',
    '主开发 r11213 F6: WHOSE environment judges a driver record is ONE function (hub-mark configIdOf: the daemon alive; else, the daemon read gone, its browser alive) — a daemon that cannot be told and its browser alive: no environment judged, under a copy as under «mine»');
  const noWhole = M.load('src/hub-mark.js', anchored(src, "  const cwd = whole && typeof facts.cwdOf === 'function' ? facts.cwdOf(pid) : null;", "  const cwd = typeof facts.cwdOf === 'function' ? facts.cwdOf(pid) : null;   /* RED: the folder asked on a bare number */", 'the folder needs a whole identity'), 'nowhole');
  ok(noWhole.recordProof({ pid: 5, launch: 'attach', profileId: 'bp-1' }, { myId: id, kind: 'mine', facts: facts({ alive: { 5: null }, cwd: { 5: '/d/here/browser-env/attach' }, over: { sameCwd: () => true } }) }).own === true, 'RED (主开发 r11213 F4: the folder asked on a bare number) — a record with no start is proven by the folder another browser of this hub runs in; the F4 row is red on it');
  ok(anyOutput.length === 0, 'r11138 W3: no «not proven» of the table says «its output names no VibeSpace\'s data folder» (the vendor\'s launcher makes every browser\'s output a pipe)', anyOutput.map(([n]) => n));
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
  const noProof = MK.load('src/server/browser-keeper.js', anchored(kSrc, "    if (a.state === 'data') proveRecords({ load: true });", "    /* RED: no proof at the read */", 'the proof at the read'), 'noproof');
  const R = await actsOfB(noProof, copyOf(A.D, 'copy-red'), A);
  ok(!untouched(R), 'RED (no proof at the read): the copy re-owns, asks or ends the first hub\'s browser — the copy row is red on it', { calls: R.calls, aliveA: R.aliveA, held: R.held, start: R.start });
  const noRefuse = MK.load('src/server/browser-keeper.js', anchored(kSrc, "    { const hr = reg.browsers[profileId]; if (hr && hr.held && !(take && takeable(hr))) throw namedError('browser_held', B.heldRefusalText(p.label, 'started', heldWordsOf(hr))); }   // row B-456e U1; r12474 (2): a paired machine's has no End\n", '', 'the held start\'s refusal'), 'norefuse');
  const A2 = A.pid && alive(A.pid) ? A : await hubA('copy2');
  const R2 = await actsOfB(noRefuse, copyOf(A2.D, 'copy-red2'), A2);
  ok(R2.start !== 'browser_held' && R2.calls.length > 0, 'RED (a held browser started): B\'s start of the copied profile calls the driver under the first hub\'s name — the start row is red on it', { start: R2.start, calls: R2.calls });
  const leaky = MK.load('src/server/browser-keeper.js', anchored(kSrc, ' held: heldViewOf(rec.held, { record: true, remote: !isLocalRec(rec), take: takeable(rec) }), cdpUrl: undefined,', ' cdpUrl: undefined,', 'the held view'), 'leaky');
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
  // 主开发 r10448 M2's road (the reads' close held every record still marked «path» again as «not read», whatever its hold said) is GONE since
  // r10773: the close holds nothing by a line of its own — it asks the one verdict, told the reads are over — and a held record is judged
  // again only at a load (r10783). Its red, on the walk, now cuts that law: RED (g) below.
  const MH = mutantCopies('hub-mark-trust', REPO), hSrc = fs.readFileSync(path.join(REPO, 'src/hub-mark.js'), 'utf8');
  const trustFile = MH.write('src/hub-mark.js', anchored(hSrc, "    const cid = configIdOf(r, pidLive, browserLive), cfg = facts.configOf(cid.pid, cid.start);", "    return { own: true, stamp: true, why: 'RED' };\n    const cid = configIdOf(r, pidLive, browserLive), cfg = facts.configOf(cid.pid, cid.start);", 'the daemon\'s fact'), 'trust');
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
  // row B-3f56 (主开发 r17946): …and from then on it is this folder's own to end, while the old folder still stands: its driver goes on naming that one, and the record keeps the place for it
  const fromM = recM && recM.movedFrom; flush(); const reads = JSON.parse(fs.readFileSync(path.join(DB2, 'browser-profiles.json'), 'utf8')).browsers[A.p.id].movedFrom; await kM.stop(A.p.id, { why: 'user' }); const endM = kM._reg().browsers[A.p.id]; kM.shutdown(); flush();
  ok(fs.existsSync(A.D) && fromM && fromM.pid === A.pid && fromM.places.join() === fs.realpathSync(A.D) && !!reads && reads.pid === A.pid && endM.state === 'stopped' && !endM.standingBy && !alive(A.pid), '…a person\'s Stop ends it: the answer noted the old place on the record it took back, and that is on disk with it', { fromM, reads, state: endM.state, said: endM.lastError });
  // …by TWO ROADS, each held by a copy (主开发 r18045): the place that the answer notes on the record, and, behind it, the old folder's own words: its id file names THIS VibeSpace's id and that very place, so it is
  // the leftover of the move (r18014). Without the note the Stop ends that browser by the second road; without either it is left. (The note alone decides where the old place is no leftover any more: «move-forgets», below)
  const NOTES = "if (s.answer === 'move' && s.from && !rec.held) keepOldPlace(s.from, [rec]);", LEFTOVER = "(old !== 'taken' && await isLeftover(folder, reads))";
  const answeredBy = async (tag, src) => {
    const N = await hubA(tag), idN = idOf(N.D); N.k.shutdown(); flush(); fs.writeFileSync(claimOf(idN), JSON.stringify({ ...JSON.parse(fs.readFileSync(claimOf(idN), 'utf8')), start: -1 }));
    const kN = mk(MK.load('src/server/browser-keeper.js', src, tag), copyOf(N.D, tag)); await kN.boot(); const ans = await kN.answerHubDoubt('move'), at = kN._reg().browsers[N.p.id], noted = !!(at && at.movedFrom), its = !!at && !at.held && at.pid === N.pid;
    await kN.stop(N.p.id, { why: 'user' }); const end = kN._reg().browsers[N.p.id], lives = alive(N.pid); kN.shutdown(); flush(); return { ok: ans.ok === true, its, noted, state: end.state, by: (end.standingBy || {}).what || null, lives };   // (one that is left ends with the stand-in's own, at the suite's end)
  };
  const noNote = anchored(kSrc, NOTES, '/* RED */', 'the answer notes the old place'), byWords = await answeredBy('doubt-move-unnoted', noNote), byNone = await answeredBy('doubt-move-neither', anchored(noNote, LEFTOVER, 'false', 'the leftover of a move'));
  ok(byWords.ok && byWords.its && !byWords.noted && byWords.state === 'stopped' && !byWords.by && !byWords.lives, '…RED OF THE FIRST ROAD (the place not noted): nothing stands on the record, and that Stop ends its browser all the same, by the second road, the old folder\'s own words', byWords);
  ok(byNone.ok && byNone.its && !byNone.noted && byNone.state === 'failed' && byNone.by === 'elsewhere' && byNone.lives, '…RED OF BOTH (not noted, and the old folder\'s words not asked): that Stop tells its own browser as another VibeSpace\'s and leaves it running', byNone);
  // a record that the same answer leaves as another VibeSpace's gets no such note: its browser is not this folder's by any word of the person
  const Ao = await hubA('doubt-move-other'), ido = idOf(Ao.D); Ao.k.shutdown(); flush(); fs.writeFileSync(claimOf(ido), JSON.stringify({ ...JSON.parse(fs.readFileSync(claimOf(ido), 'utf8')), start: -1 }));
  const DO = copyOf(Ao.D, 'doubt-move-other'), oF = path.join(DO, 'browser-profiles.json'), oDoc = JSON.parse(fs.readFileSync(oF, 'utf8')); oDoc.browsers[Ao.p.id].hub = HM.mintHubId(); fs.writeFileSync(oF, JSON.stringify(oDoc));
  const kO = mk(K, DO); await kO.boot(); const kindO = kO.hubMark().kind, ansO = await kO.answerHubDoubt('move'), recO = kO._reg().browsers[Ao.p.id]; await kO.stop(Ao.p.id, { why: 'user' });
  ok(kindO === 'doubt' && ansO.ok && recO && recO.held && recO.held.whose === 'another' && !recO.movedFrom && alive(Ao.pid), '…and a record of another VibeSpace\'s stays held under that answer, with no note, and its browser runs on', { kindO, ansO, held: recO && recO.held && recO.held.whose, from: recO && recO.movedFrom });
  kO.shutdown(); flush();
}
// 主开发 r11584 R7 (lane lg-vault-file): THE DOUBT'S ANSWER LIFTING A HOLD, DRIVEN — a copy in the doubt (its original's browser held
// pending), a conversation's lease on that profile, the profile's grant narrowed WHILE held (the re-judge skips a held profile:
// r11540 A3): the person's answer «it moved here» lifts the hold, and THERE the lease is judged again (r11550 P2 / r11551) and
// released. RED = the answer with no look (the first form of r11551's commit): the lease the grant no longer admits stays
{
  const BPq = require('../src/browser-profiles.js'), KEYL = 'bk-0000a7c1', OTHERL = 'bk-0000a7c2';
  const lookScene = async (Kmod, tag) => {
    const A = await hubA(tag);
    const id = idOf(A.D); A.k.shutdown(); flush();
    const cl = JSON.parse(fs.readFileSync(claimOf(id), 'utf8')); fs.writeFileSync(claimOf(id), JSON.stringify({ ...cl, start: -1 }));   // its holder gone (another start)
    const D = copyOf(A.D, tag);
    const regF = path.join(D, 'browser-profiles.json'), doc = JSON.parse(fs.readFileSync(regF, 'utf8'));
    doc.leases = [...(Array.isArray(doc.leases) ? doc.leases : []), { profileId: A.p.id, browserKey: KEYL, at: Date.now() }]; fs.writeFileSync(regF, JSON.stringify(doc));
    const k = mk(Kmod, D, { liveKeys: () => new Set([KEYL]) }); const out = {};
    try {
      await k.boot();
      out.doubt = k.hubMark().kind === 'doubt'; out.held0 = !!((k._reg().browsers[A.p.id] || {}).held);
      try { k.updateProfile(A.p.id, { use: { mode: 'only', who: [{ kind: 'session', key: OTHERL }] }, base: BPq.useStamp(k.profile(A.p.id)) }, { knownKeys: [OTHERL] }); out.nar = 'ok'; } catch (e) { out.nar = (e && e.code) || String(e && e.message); }
      await sleep(40);
      out.whileHeld = k._reg().leases.filter((l) => l.profileId === A.p.id).length;
      const ans = await k.answerHubDoubt('move'); out.ans = !!(ans && ans.ok);
      await sleep(120);
      out.held = !!((k._reg().browsers[A.p.id] || {}).held); out.after = k._reg().leases.filter((l) => l.profileId === A.p.id).length;
    } finally { try { await k.stop(A.p.id); } catch { } k.shutdown(); flush(); }
    return out;
  };
  const L7 = await lookScene(K, 'answer-look');
  ok(L7.doubt && L7.held0 && L7.nar === 'ok' && L7.whileHeld === 1 && L7.ans && !L7.held && L7.after === 0, 'r11584 R7 THE DOUBT\'S ANSWER LIFTING A HOLD, DRIVEN: a lease whose grant was narrowed while its profile was held stays while held; the person\'s answer «it moved here» lifts the hold and that lease is judged again there — released', L7);
  const noLook = MK.load('src/server/browser-keeper.js', anchored(kSrc, "    holdsLooked();   // 主开发 r11551: the person's answer releases the holds it ends", '    ;   // ', 'the answer\'s look'), 'noanswerlook');
  const L7r = await lookScene(noLook, 'answer-look-red');
  ok(L7r.doubt && L7r.held0 && L7r.nar === 'ok' && L7r.whileHeld === 1 && L7r.ans && !L7r.held && L7r.after === 1, 'r11584 R7 RED CONTROL (the answer with no look): the hold lifts and the lease its grant no longer admits stays', L7r);
}
// 主开发 r11604 (lane lg-vault-file): THE RELEASED NUMBER's GUARD DROPS AT A START THAT PASSED THE FOLDER's LOCK READ, driven — a hold an
// earlier load wrote names a living number with NO recorded start; the person's End clears the row (that number released, spared); a
// start of the profile reads its folder's lock (nothing holds it) and the guard drops though the number still lives. RED = the starts
// with no drop (the guard rides the new record for as long as that number lives)
{
  const guardScene = async (Kmod, tag) => {
    const A = await hubA(tag); A.k.shutdown(); flush();
    const st = spawn('sleep', ['120'], { stdio: 'ignore' }); holders.push(st); await sleep(50);   // the held number: a living process nothing proves (no start recorded for it); held by its handle (the exit ends it too)
    const regF = path.join(A.D, 'browser-profiles.json'), doc = JSON.parse(fs.readFileSync(regF, 'utf8')), r0 = doc.browsers[A.p.id] || {};
    doc.browsers[A.p.id] = { profileId: A.p.id, ns: r0.ns, state: 'stopped', endedAt: Date.now() - 60000, hostId: null, external: false, ...(r0.mark ? { mark: r0.mark } : {}), ...(r0.hub ? { hub: r0.hub } : {}),
      held: { why: 'a hold an earlier load wrote, its number with no recorded start', whose: 'unproven', other: null, at: Date.now() - 60000, pid: st.pid, state: 'ready' } };
    fs.writeFileSync(regF, JSON.stringify(doc));
    const k = mk(Kmod, A.D); const out = {};
    try {
      await k.boot();
      out.held0 = !!((k._reg().browsers[A.p.id] || {}).held);
      const e = await k.endHeld(A.p.id); out.end = e && e.ended ? e.ended.map((x) => x.result).join() : (e && e.code) || null;
      out.released = !!((k._reg().browsers[A.p.id] || {}).released); out.lives = alive(st.pid);
      try { await k.start(A.p.id); out.start = 'started'; } catch (x) { out.start = (x && x.code) || String(x && x.message); }
      out.after = !!((k._reg().browsers[A.p.id] || {}).released); out.livesAfter = alive(st.pid);
    } finally { try { await k.stop(A.p.id); } catch { } k.shutdown(); flush(); try { st.kill('SIGKILL'); } catch { } }   // 主开发 r11610: by its handle, never a bare number; the world's own process: its keeper's stop, and the fake's reap at the exit
    return out;
  };
  const G = await guardScene(K, 'released-guard');
  ok(G.held0 && G.end === 'unrecorded' && G.released && G.lives && !G.after && G.livesAfter, 'r11604 THE RELEASED NUMBER\'S GUARD DROPS AT A START THAT PASSED THE LOCK READ, driven: the End cleared the row and released a living number; the start read its folder free and the guard dropped, the number still living', G);
  const noDrop = MK.load('src/server/browser-keeper.js', anchored(anchored(anchored(kSrc, "        if (lk.ok) delete rec.released;", '        ;', 'the ephemeral start\'s drop'), "      if (lk.ok) delete rec.released;", '      ;', 'the driver start\'s drop'), "    if (lk.ok) delete rec.released;", '    ;', 'the attach start\'s drop'), 'noguarddrop');
  const Gr = await guardScene(noDrop, 'released-guard-red');
  ok(Gr.held0 && Gr.end === 'unrecorded' && Gr.released && Gr.lives && Gr.start === 'started' && Gr.after, 'r11604 RED CONTROL (the starts with no drop): the guard rides the new record for as long as that number lives', Gr);
}
// (e) THE MOVE: the hub stopped, its folder moved, its browser left running — the same mark, re-owned
{
  const A = await hubA('move');
  const id = idOf(A.D); A.k.shutdown(); flush();
  const cl = JSON.parse(fs.readFileSync(claimOf(id), 'utf8')); fs.writeFileSync(claimOf(id), JSON.stringify({ ...cl, start: -1 }));
  const DM = path.join(ROOT, `moved-${++seq}`); fs.renameSync(A.D, DM);
  // what the registry's file says of the old place while that start is still under way (its look at the process table comes before its own last write; nothing is flushed here: what is read was on disk by itself)
  const midway = (D, id) => { const seen = []; return { seen, daemonTable: async () => { const r = JSON.parse(fs.readFileSync(path.join(D, 'browser-profiles.json'), 'utf8')).browsers[id]; seen.push(r && r.movedFrom ? r.movedFrom.places.length : 0); return []; } }; }, mid = midway(DM, A.p.id);
  const kM = mk(K, DM, { daemonTable: mid.daemonTable }); await kM.boot(); const recM = kM._reg().browsers[A.p.id];
  ok(kM.hubMark().kind === 'mine' && kM.hubMark().id === id && recM && !recM.held && recM.pid === A.pid && recM.state === 'ready' && idOf(DM) === id && JSON.parse(fs.readFileSync(claimOf(id), 'utf8')).path === fs.realpathSync(DM),
    'THE MOVE (the hub stopped, the folder moved, its browser running): the old place holds no such folder — the SAME mark, the claim retaken at the new path, the browser re-owned', { mark: kM.hubMark(), state: recM && recM.state });
  // row B-3f56: the start AFTER that one knows of no move any more; the record has noted the old place for the very process it named, so its own browser is no other VibeSpace's. The folder moves
  // once more before it: the writer keeps both places, for the driver goes on naming the first; it was written at the move, not at that start's end; and by now another folder stands at the first place
  const was1 = fs.realpathSync(DM);
  kM.shutdown(); flush(); fs.writeFileSync(claimOf(id), JSON.stringify({ ...JSON.parse(fs.readFileSync(claimOf(id), 'utf8')), start: -1 })); const DN = path.join(ROOT, `moved-${++seq}`); fs.renameSync(DM, DN); const k2 = mk(K, DN); await k2.boot(); k2.shutdown(); flush();
  fs.mkdirSync(A.D); const k3 = mk(K, DN); await k3.boot(); const at3 = k3._reg().browsers[A.p.id], from3 = at3 && at3.movedFrom; await k3.stop(A.p.id, { why: 'user' }); const end3 = k3._reg().browsers[A.p.id];
  ok(mid.seen[0] === 1 && from3 && from3.pid === A.pid && from3.places.length === 2 && from3.places[1] === was1 && end3.state === 'stopped' && !end3.standingBy && !alive(A.pid), '…and two moves and one start later a person\'s Stop still ends that browser: the record keeps each place its folder moved from, on disk before that start is over', { midway: mid.seen, from3, state: end3.state, said: end3.lastError });
  k3.shutdown(); flush();
  const NOTED = "if (keepOldPlace(hub.movedFrom)) { hub.placeRead = false; save(); try { await rideLanding(() => true, { what: 'the old place of a moved data folder', timeoutMs: PATH_READ_MS }); } finally { hub.placeRead = true; } }";
  const C = await hubA('move-forgets'), idC = idOf(C.D); C.k.shutdown(); flush(); fs.writeFileSync(claimOf(idC), JSON.stringify({ ...JSON.parse(fs.readFileSync(claimOf(idC), 'utf8')), start: -1 }));
  const DM3 = path.join(ROOT, `moved-${++seq}`); fs.renameSync(C.D, DM3); const forgets = MK.load('src/server/browser-keeper.js', anchored(kSrc, NOTED, '', 'the old place noted'), 'forgetsplace');
  const kF = mk(forgets, DM3); await kF.boot(); kF.shutdown(); flush(); fs.mkdirSync(C.D); const kF3 = mk(forgets, DM3); await kF3.boot(); await kF3.stop(C.p.id, { why: 'user' }); const endF = kF3._reg().browsers[C.p.id];
  ok(alive(C.pid) && endF.state === 'failed' && (endF.standingBy || {}).what === 'elsewhere', 'RED (the place not noted): that Stop tells its own browser as another VibeSpace\'s and leaves it running', { state: endF.state, by: endF.standingBy });
  kF3.shutdown(); flush();   // (that browser ends with the stand-in's own, at the suite's end)
  const L = await hubA('move-late'), idL = idOf(L.D); L.k.shutdown(); flush(); fs.writeFileSync(claimOf(idL), JSON.stringify({ ...JSON.parse(fs.readFileSync(claimOf(idL), 'utf8')), start: -1 }));
  const DL = path.join(ROOT, `moved-${++seq}`); fs.renameSync(L.D, DL); const later = MK.load('src/server/browser-keeper.js', anchored(kSrc, NOTED, 'keepOldPlace(hub.movedFrom);', 'the note written at once'), 'notedlater');
  const midL = midway(DL, L.p.id), kL = mk(later, DL, { daemonTable: midL.daemonTable }); await kL.boot(); const inMind = kL._reg().browsers[L.p.id].movedFrom;
  ok(!!inMind && midL.seen[0] === 0, 'RED (written with that start\'s last write): a hub cut in between has the new place in its id file and no word of the old one', { midway: midL.seen, inMind });
  try { await kL.stop(L.p.id); } catch { } kL.shutdown(); flush();
  // …and THE NOTE COMES FIRST: a hub that is cut between the two writes has the old place in its id file still, so the next start does the whole move again and that place is noted once. The cut is one: that
  // start goes no further, and nothing of it writes any more (主开发 r18014: before, the rest of it went on, and its last write brought the note to the disk whatever the cut had left there)
  const CUT = " save = () => true; process.emit('vs-cut'); await new Promise(() => { });";
  const cutAt = async (tag, instead) => {
    const N = await hubA(tag), idN = idOf(N.D), was = fs.realpathSync(N.D); N.k.shutdown(); flush(); fs.writeFileSync(claimOf(idN), JSON.stringify({ ...JSON.parse(fs.readFileSync(claimOf(idN), 'utf8')), start: -1 }));
    const DC = path.join(ROOT, `moved-${++seq}`); fs.renameSync(N.D, DC); const kC = mk(MK.load('src/server/browser-keeper.js', anchored(kSrc, NOTED, instead + CUT, 'the hub is cut there'), tag), DC), cut = new Promise((r) => { process.once('vs-cut', r); }); kC.boot().catch(() => { }); await cut; flush();
    const onDisk = !!JSON.parse(fs.readFileSync(path.join(DC, 'browser-profiles.json'), 'utf8')).browsers[N.p.id].movedFrom, idSays = JSON.parse(fs.readFileSync(HM.idFileOf(path.join(DC, 'browser-env')), 'utf8')).path === was ? 'the old place' : 'the new one';
    fs.writeFileSync(claimOf(idN), JSON.stringify({ ...JSON.parse(fs.readFileSync(claimOf(idN), 'utf8')), start: -1 })); const kD = mk(K, DC); await kD.boot(); const m = (kD._reg().browsers[N.p.id] || {}).movedFrom, kind = kD.hubMark().kind;
    fs.mkdirSync(N.D); await kD.stop(N.p.id, { why: 'user' }); const end = kD._reg().browsers[N.p.id], lives = alive(N.pid); kD.shutdown(); kC.shutdown(); flush(); return { onDisk, idSays, kind, noted: !!m && m.pid === N.pid && m.places.length === 1 && m.places[0] === was, state: end.state, by: (end.standingBy || {}).what || null, lives };
  };
  const cutBefore = await cutAt('move-cut', NOTED), cutBehind = await cutAt('move-cut-red', 'moveHere();'), inMemory = await cutAt('move-cut-in-memory', 'landNow(); save = () => true; keepOldPlace(hub.movedFrom); moveHere();');
  ok(cutBefore.onDisk && cutBefore.idSays === 'the old place' && cutBefore.kind === 'mine' && cutBefore.noted && cutBefore.state === 'stopped' && !cutBefore.lives, 'a hub that is cut after that note and before its id file names the new place does the whole move again at its next start, and a Stop ends that browser', cutBefore);
  ok(!inMemory.onDisk && inMemory.idSays === 'the new one' && inMemory.kind === 'mine' && !inMemory.noted && inMemory.by === 'elsewhere' && inMemory.lives, 'RED (the note not waited for: in memory alone when the id file is written): cut there, it is lost, and that Stop leaves its own browser as another VibeSpace\'s', inMemory);
  ok(cutBehind.idSays === 'the new one' && cutBehind.kind === 'mine' && !cutBehind.noted && cutBehind.state === 'failed' && cutBehind.by === 'elsewhere' && cutBehind.lives, 'RED (the id file first): cut there, the next start knows of no move, and that Stop leaves its own browser as another VibeSpace\'s', cutBehind);
  const B = await hubA('move-red');
  const idB = idOf(B.D); B.k.shutdown(); flush();
  const clB = JSON.parse(fs.readFileSync(claimOf(idB), 'utf8')); fs.writeFileSync(claimOf(idB), JSON.stringify({ ...clB, start: -1 }));
  const DM2 = path.join(ROOT, `moved-${++seq}`); fs.renameSync(B.D, DM2);
  const noMove = MK.load('src/server/browser-keeper.js', anchored(kSrc, "    if (r.answer === 'gone') { hub.movedFrom = hub.oldPath; hubSay('moved',", "    if (false) { hub.movedFrom = hub.oldPath; hubSay('moved',", 'the move'), 'nomove');   // 主开发 r10631 S2: the move's line names its old place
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
  ok(m2.kind === 'twice' && refused === 'store_in_use' && alive(A.pid) && String(m2.why).includes(String(h.pid)), 'ONE FOLDER TWICE: the second keeper holds its registry (nothing recorded, nothing adopted) and names the process that has the folder', { mark: m2, refused });
  try { h.kill('SIGKILL'); } catch { } await sleep(50);
  const k3 = mk(K, A.D); await k3.boot(); const m3 = k3.hubMark(); const r3 = k3._reg().browsers[A.p.id];
  ok(m3.kind === 'mine' && r3 && r3.pid === A.pid && !r3.held, 'THE RESTART AFTER A HARD END: the holder gone — the folder\'s own at once (no wait), its browser re-owned', { mark: m3 });
  try { await k3.stop(A.p.id); } catch { } k3.shutdown(); flush();
}

// ── ③b THE ATTACH ROAD's WITNESS, ITS WIRING (主开发 r11135 / r11138; the box row reads it on a real Chrome): the product's spawner starts
// the browser IN its data folder's attach folder (the log's own folder) — the folder the proof reads back through /proc/<pid>/cwd; its
// output still the file there (no witness: the vendor's packaged Chrome re-points it before its exec) ─────────────────────────────────
{
  const atl = fs.readFileSync(path.join(REPO, 'src/server/browser-attach-launch.js'), 'utf8'), ks = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  ok(/cwd: fd === null \? String\(profileDir\) : path\.dirname\(logFile\)/.test(atl) && /stdio: \['ignore', fd === null \? 'ignore' : fd, fd === null \? 'ignore' : fd\]/.test(atl) && /ATL\.spawnChrome\(\{[^}]*logFile: path\.join\(dataDir, 'browser-env', 'attach', profileId \+ '\.log'\)/.test(ks),
    'THE WITNESS\'s WIRING (主开发 r11138): the attach launch\'s browser starts in <data>/browser-env/attach — its log\'s own folder, the folder the proof reads back through /proc/<pid>/cwd (by device and inode); no log opened ⇒ its profile\'s folder, as before');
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
  ok(/browserKeeper = require\('\.\/browser-keeper'\)\.create\(\{(?:(?!\}\);)[\s\S]){0,1200}homeDir: require\('os'\)\.homedir\(\)/.test(prod)   /* the call's own object (its end never crossed): the socket places stand before the home */ && /hubClaim: false/.test(fs.readFileSync(path.join(REPO, 'src/server/migrations.js'), 'utf8')),
    'the production hub hands its home from the wiring (its claim\'s place); the legacy-adopt migration\'s private keeper writes no claim (hubClaim: false)');
}

// ── ⑤ THE FOLLOW (主开发 r10133 / r10136): THE LOCK DOOR's LAW, A SET-ASIDE BROWSER's DOOR, ONE FOLDER TWICE's CYCLE, THE MOVE THAT
// LEAVES A LINK, THE CLAIM AT THE SAME MOMENT, THE ONE DOOR's CENSUS — each with its red ─────────────────────────────────────────
const os = require('os');
const BP = require('../src/browser-profiles.js');
const bpSrc = fs.readFileSync(path.join(REPO, 'src/browser-profiles.js'), 'utf8');
const hmSrc = fs.readFileSync(path.join(REPO, 'src/hub-mark.js'), 'utf8');
const MF = mutantCopies('hub-mark-follow', REPO);
/** a keeper copy whose verdict module (or mark module) is a patched copy — the keeper requires each by its original path: rebound */
const keeperWith = ({ bp = null, hm = null, k = kSrc }, tag) => {
  let t = k;
  if (bp) t = anchored(t, "require('../browser-profiles.js')", `require(${JSON.stringify(MF.write('src/browser-profiles.js', bp, tag + '-bp'))})`, 'the keeper\'s verdict module');
  if (hm) t = anchored(t, "const HMK = require('../hub-mark.js')", `const HMK = require(${JSON.stringify(MF.write('src/hub-mark.js', hm, tag + '-hm'))})`, 'the keeper\'s mark module');
  return MF.load('src/server/browser-keeper.js', t, tag + '-k');
};
// RED: the mark door — a marked holder read as own-orphan (the form before r10136)
const MARK_DOOR = anchored(bpSrc, "  if (marked) return holder.parentIsDaemon ? daemonHeld() : { kind: 'foreign', pid, mine: true,", "  if (marked) return holder.parentIsDaemon ? daemonHeld() : { kind: 'own-orphan', pid, mine: true,", 'the mark door');
/** a holder of a profile folder: a node child carrying --user-data-dir and (optionally) the profile's launch mark, its standard
 *  output a file, the folder's SingletonLock naming it. 主开发 r11138: `cwd` = the folder it RUNS IN (this version's attach browser runs in
 *  its data folder's attach folder; a release's in its profile's folder); `launcher` = the vendor's packaged Chrome's shape: the browser's
 *  own output re-pointed (here: none), a DIRECT CHILD (`cat`, its input a pipe from the stand-in) holding the file as ITS standard output.
 *  That child ends when its input closes (the stand-in's end — no signal of this run reaches it); on SIGUSR2 the stand-in ends it by its
 *  own handle (endHelper: a browser whose helper is gone) */
const HOLDER_LAUNCHER = "const cp = require('child_process'), fs = require('fs'); const k = cp.spawn('cat', [], { stdio: ['pipe', fs.openSync(process.env.VS_HOLDER_OUT, 'a'), 'ignore'] }); process.on('SIGUSR2', () => { try { k.kill('SIGKILL'); } catch { } }); setInterval(() => {}, 1e6);";
/** the DIRECT child of `pid` holding `file` as its standard output (device and inode) → its pid | null — the suite's own read of its stand-ins */
const helperOf = (pid, file) => {
  let b = null; try { b = fs.statSync(file); } catch { return null; }
  let kids = []; try { kids = fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { return null; }
  for (const c of kids) { try { const a = fs.statSync(`/proc/${c}/fd/1`); if (a.dev === b.dev && a.ino === b.ino) return c; } catch { /* gone */ } }
  return null;
};
const holderOf = async (dir, mark, outFile, extra = [], { cwd = null, launcher = false } = {}) => {   // row B-456e U3: `extra` = more switches on its command line (the hub's switch)
  fs.mkdirSync(dir, { recursive: true }); if (outFile) fs.mkdirSync(path.dirname(outFile), { recursive: true }); if (cwd) fs.mkdirSync(cwd, { recursive: true });
  const helper = !!(launcher && outFile);
  const fd = outFile && !helper ? fs.openSync(outFile, 'a') : 'ignore';
  const c = spawn(process.execPath, ['-e', helper ? HOLDER_LAUNCHER : 'setInterval(() => {}, 1e6)', '--', `--user-data-dir=${dir}`, ...(mark ? [`--vibespace-keeper=${mark}`] : []), ...extra.map(String)], { detached: true, stdio: ['ignore', fd, 'ignore'], ...(cwd ? { cwd } : {}), ...(helper ? { env: { ...process.env, VS_HOLDER_OUT: outFile } } : {}) });
  if (typeof fd === 'number') fs.closeSync(fd);
  c.unref(); holders.push(c);
  let st = null; for (let i = 0; i < 40 && st == null; i++) { st = PI.starttimeOf(c.pid); if (st == null) await sleep(25); }
  let hp = null; if (helper) { for (let i = 0; i < 80 && hp == null; i++) { hp = helperOf(c.pid, outFile); if (hp == null) await sleep(25); } }
  if (helper && hp == null) throw new Error(`NOT FORMED: the launcher-shaped stand-in ${c.pid} started no helper holding ${outFile} within 2 s`);
  try { fs.unlinkSync(path.join(dir, 'SingletonLock')); } catch { /* none */ }
  fs.symlinkSync(`${os.hostname()}-${c.pid}`, path.join(dir, 'SingletonLock'));
  const endHelper = async () => { try { c.kill('SIGUSR2'); } catch { } for (let i = 0; i < 80 && helperOf(c.pid, outFile) != null; i++) await sleep(25); return helperOf(c.pid, outFile) == null; };
  return { pid: c.pid, start: st, helper: hp, endHelper, kill: () => { try { c.kill('SIGKILL'); } catch { } } };
};
const deadClaim = async (id, D) => { const t = spawn('true'); await new Promise((r) => t.on('exit', r)); fs.writeFileSync(claimOf(id), JSON.stringify({ path: fs.realpathSync(D), pid: t.pid, start: 1 })); };

// THE LOCK DOOR (the page's first scene): a copy beside a live original; the original's attach-road Chrome holds profile Q's folder
// (Q's launch mark on its command line; it runs in the ORIGINAL's attach folder, its output file there — 主开发 r11138). B starts Q twice
{
  const A = await hubA('law');
  const Q = A.k.createProfile({ label: 'Q law' }, { owner: { kind: 'instance', id: null } }); flush();
  const scene = async (Kmod, tag) => {
    const DB = copyOf(A.D, tag);
    const outA = path.join(fs.realpathSync(A.D), 'browser-env', 'attach', `${Q.id}-${tag}.log`);
    const h = await holderOf(Q.dir, Q.id, outA, [], { cwd: path.dirname(outA) });   // 主开发 r11138: this version's wiring — it runs in the ORIGINAL's attach folder
    const kB = mk(Kmod, DB); const out = { codes: [] };
    try {
      await kB.boot();
      for (let i = 0; i < 2; i++) { try { await kB.start(Q.id); out.codes.push('started'); } catch (e) { out.codes.push(e && e.code); } }
      out.alive = alive(h.pid); out.mark = kB.hubMark().kind;
      const v = (kB.list().browsers || {})[Q.id] || null; out.kept = !!(v && v.held && v.held.endable); out.viewHasPid = !!(v && v.held && 'pid' in v.held);
    } finally { try { kB.shutdown(); } catch { } flush(); h.kill(); await sleep(30); }
    return out;
  };
  const L1 = await scene(K, 'law1');
  ok(L1.mark === 'copy' && L1.codes.join() === 'profile_locked,profile_locked' && L1.alive === true && L1.kept === true && !L1.viewHasPid,
    'THE LOCK DOOR (r10133 / r10136, the page\'s first scene): a copy beside a live original, the original\'s attach-road Chrome on the profile\'s folder (its mark; it runs in the ORIGINAL\'s attach folder) — BOTH of the copy\'s starts are refused by name, the Chrome left running, kept for the copy\'s row End (no number in the view)', L1);
  const R1 = await scene(keeperWith({ bp: MARK_DOOR }, 'markdoor'), 'law1r');
  ok(R1.alive === false, 'RED (the mark door: a marked holder read as own-orphan) — the copy ENDS the original\'s live browser; the lock door leg is red on it', R1);
  try { await A.k.stop(A.p.id); } catch { } A.k.shutdown(); flush();
}
// THE LAW AS A TABLE (PURE): own-orphan ONLY as the recorded process or by the holder's own witness
{
  const D = '/x/h/.agent-browser/vs-bp-0000abcd', host = os.hostname();
  const h = (o = {}) => ({ pid: 77, alive: true, starttime: 500, cmdline: `chrome\0--user-data-dir=${D}\0--vibespace-keeper=bp-0000abcd`, dirs: [D], ...o });
  const V = (o, Bm = BP) => Bm.profileLockVerdict({ lock: { host, pid: 77 }, hostname: host, dir: D, minted: true, mark: 'bp-0000abcd', markProves: false, ...o });   // the keeper's door asks with markProves: false
  const PORT0 = '--remote-' + 'debugging-port=0';   // joined at run time: this file's text holds no Chrome marker
  const rows = [
    ['the recorded process (number and start)', V({ holder: h(), recorded: { pid: 77, starttime: 500 } }).kind, 'own-orphan'],
    ['the holder\'s own witness', V({ holder: h(), witnessed: true }).kind, 'own-orphan'],
    ['the mark alone (a relaunch never re-captured; a copy\'s; a lost record)', V({ holder: h() }).kind, 'foreign'],
    ['the pre-mark shape (no mark, the CLI\'s port 0)', V({ holder: h({ cmdline: `chrome\0--user-data-dir=${D}\0${PORT0}` }), preMarkAllowed: true }).kind, 'foreign'],
    ['THE PAIRED MACHINE\'s side keeps the release\'s form (law 8: its own row)', V({ holder: h(), markProves: true }).kind, 'own-orphan'],
    ['a live daemon above it, even witnessed', V({ holder: h({ parentIsDaemon: true, daemonPid: 9 }), witnessed: true }).kind, 'foreign'],
  ];
  ok(rows.every(([, got, want]) => got === want) && V({ holder: h() }).mine === true, 'THE LAW AS A TABLE (r10136): at the keeper\'s door a holder is own-orphan ONLY as the recorded process or by its own witness; the mark and the pre-mark shape give foreign (said as this profile\'s, unproven); a live daemon above it is never ended here; the paired machine\'s side keeps the release\'s form until its own row', rows);
  const Bm = MF.load('src/browser-profiles.js', MARK_DOOR, 'markdoor-pure');
  ok(V({ holder: h() }, Bm).kind === 'own-orphan', 'RED (the mark door) — the mark alone gives own-orphan; the table is red on it');
  // the refusal's words: this profile's, unproven, no number, what to do
  // the End is said only when the row offers it: a holder the keeper KEPT (`endable`, keepHolder at the start, the heal and the reaper)
  const rf = BP.profileLockedRefusal({ label: 'Q', dir: D, verdict: { ...V({ holder: h() }), endable: true } });
  const rf0 = BP.profileLockedRefusal({ label: 'Q', dir: D, verdict: V({ holder: h() }) });
  ok(rf.code === 'profile_locked' && rf.mine === true && rf.endable === true && /cannot prove it started/.test(rf.error) && /End it from its row/.test(rf.error) && !/\bpid\b/.test(rf.error) && rf0.mine === true && rf0.endable === undefined && /cannot prove it started/.test(rf0.error) && !/End it/.test(rf0.error) && /close it by hand/.test(rf0.error) && !/\bpid\b/.test(rf0.error),
    'its refusal says whose it may be and what to do there, with no process number — the End only when the row offers it (a kept holder), and the refusal carries both facts to the person\'s words', { kept: rf.error, notKept: rf0.error });
  const Bend = MF.load('src/browser-profiles.js', anchored(bpSrc, "${v.endable ? 'End it from its row in the Browser panel if it is yours", "${true ? 'End it from its row in the Browser panel if it is yours", 'the End said only when kept'), 'endalways');
  ok(/End it from its row/.test(Bend.profileLockedRefusal({ label: 'Q', dir: D, verdict: V({ holder: h() }) }).error), 'RED (the End promised whatever the row offers — the follow\'s first words) — the leg above is red on it');
}
// MUST 2 (PURE): while the verdict is not settled, a dead record stamped with THIS id is foreign, as the unstamped one is
{
  const id = HM.mintHubId(), facts = { procless: false, alive: () => false, configOf: () => null, cwdOf: () => null, configHere: () => false, sameCwd: () => false, heldFile: () => false, namesHere: () => false };
  const v = HM.recordProof({ hub: id, pid: 5, starttime: 1 }, { myId: id, kind: 'doubt', facts });
  const w = HM.recordProof({ hub: id, pid: 5, starttime: 1 }, { myId: id, kind: 'mine', facts });
  ok(v.own === true && v.foreign === 'doubt' && w.foreign == null, 'MUST 2: in the doubt (and while away) a dead record stamped with this id is FOREIGN — the shared id proves nothing until a move is proven; under «mine» it is this hub\'s', { doubt: v, mine: w });
  const HMr = MF.load('src/hub-mark.js', anchored(hmSrc, "(isHubId(r.hub) && r.hub !== myId) || !settled ? kind : null", "(isHubId(r.hub) && r.hub !== myId) || (!settled && !isHubId(r.hub)) ? kind : null", 'the unsettled rule'), 'unsettled');
  ok(HMr.recordProof({ hub: id, pid: 5, starttime: 1 }, { myId: id, kind: 'doubt', facts }).foreign == null, 'RED (the unsettled rule as it stood) — the stamped dead record counts as this hub\'s in the doubt; the MUST 2 leg is red on it');
}
// MUST 3: A SET-ASIDE BROWSER ALWAYS HAS A DOOR — judged again at every read: nothing of it alive ⇒ released, and its start runs
{
  const A = await hubA('release');
  const DB1 = copyOf(A.D, 'release'), DB2 = copyOf(A.D, 'release-r');
  const heldAt = async (Kmod, DB) => { const kB = mk(Kmod, DB); try { await kB.boot(); return !!(kB._reg().browsers[A.p.id] || {}).held; } finally { kB.shutdown(); flush(); } };
  const h1 = await heldAt(K, DB1), h2 = await heldAt(K, DB2);
  try { await A.k.stop(A.p.id); } catch { } await sleep(150);   // the original's browser ends: nothing of the set-aside record runs now
  const later = async (Kmod, DB) => {
    const kB = mk(Kmod, DB); const out = {};
    try { await kB.boot(); const r = kB._reg().browsers[A.p.id] || {}; out.held = !!r.held; out.state = r.state || null; try { await kB.start(A.p.id); out.start = 'started'; } catch (e) { out.start = e && e.code; } try { await kB.stop(A.p.id); } catch { } }
    finally { kB.shutdown(); flush(); }
    return out;
  };
  const L3 = await later(K, DB1);
  ok(h1 === true && L3.held === false && L3.start === 'started', 'MUST 3: a browser set aside whose processes are gone is RELEASED at the next read of the registry (kept stopped, as the release keeps a dead record) and its start runs — never browser_held for good', { h1, L3 });
  const skip = keeperWith({ k: anchored(kSrc, "        continue;\n      }\n      // r10133 MUST 3", "        continue;\n      }\n      if (rec.held) continue;   /* RED: a held record never judged again */\n      // r10133 MUST 3", 'the held record judged again') }, 'skip');
  const R3 = await later(skip, DB2);
  ok(h2 === true && R3.start === 'browser_held', 'RED (a held record skipped by the proof) — its start answers browser_held with no door; the MUST 3 leg is red on it', R3);
  A.k.shutdown(); flush();
}
// MUST 4: ONE FOLDER TWICE, its cycle — its own code and words, the notice filed ONCE while the other process holds it
{
  const A = await hubA('twice2');
  const id = idOf(A.D); try { await A.k.stop(A.p.id); } catch { } A.k.shutdown(); flush();
  const h = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); holders.push(h);
  let st = null; for (let i = 0; i < 40 && st == null; i++) { st = PI.starttimeOf(h.pid); if (st == null) await sleep(25); }
  fs.writeFileSync(claimOf(id), JSON.stringify({ path: fs.realpathSync(A.D), pid: h.pid, start: st }));
  const cycle = async (Kmod) => {
    const t0 = tray.length; const k2 = mk(Kmod, A.D, { unreadRetry: { firstMs: 50, maxMs: 50 } }); let code = null;
    try { try { k2.list(); k2.createProfile({ label: 'twice2' }, { owner: { kind: 'instance', id: null } }); } catch (e) { code = e && e.code; } await sleep(450); }
    finally { k2.shutdown(); }
    const items = tray.slice(t0).filter((x) => x.itemKey === 'browser-registry-held');
    return { code, filed: items.length, words: items[0] ? String(items[0].text) : '' };
  };
  const C4 = await cycle(K);
  ok(C4.code === 'store_in_use' && C4.filed === 1 && /Another VibeSpace process is using this data folder/.test(C4.words) && !/\d{3,}/.test(C4.words), 'MUST 4: one folder twice answers its OWN code (store_in_use, as the API reference says), says another VibeSpace process uses this data folder and what to do (no number), and its notice is filed ONCE while re-reads find the other still there', C4);
  const lift = keeperWith({ k: anchored(kSrc, "    if (heldReg) return;   // r10133 MUST 4", "    /* RED: the lift's bookkeeping while still held */ //", 'no lift while held') }, 'lift');
  const R4 = await cycle(lift);
  ok(R4.filed > 1, 'RED (the release\'s lift bookkeeping while still held) — the notice is resolved and filed again at every re-read; the MUST 4 leg is red on it', R4);
  try { h.kill('SIGKILL'); } catch { }
}
// (a) A MOVE THAT LEAVES A LINK at the old path: the old place reaches THIS folder's own id file — a move, never the doubt
{
  const moved = async (Kmod, tag) => {
    const A = await hubA(tag); const id = idOf(A.D); try { await A.k.stop(A.p.id); } catch { } A.k.shutdown(); flush();
    await deadClaim(id, A.D);   // the first hub gone
    const D2 = A.D + '-moved'; fs.renameSync(A.D, D2); fs.symlinkSync(D2, A.D);
    const kM = mk(Kmod, D2); let m = null; try { await kM.boot(); m = kM.hubMark(); } finally { kM.shutdown(); flush(); }
    return { kind: m && m.kind, same: m && m.id === id };
  };
  const La = await moved(K, 'link');
  ok(La.kind === 'mine' && La.same, '(a) a data folder MOVED with a link left at its old path: the old place reaches this folder\'s own id file (its device and inode) — a MOVE, its mark kept, no false doubt', La);
  const noSame = keeperWith({ hm: anchored(hmSrc, "      if (hereFile) {", "      if (false) {   /* RED: the old place judged by its path alone */", 'the same file by device and inode') }, 'nosame');
  const Ra = await moved(noSame, 'link-r');
  ok(Ra.kind === 'doubt', 'RED (the old place by its path alone) — the link reads as a data folder still there: a false doubt holds every browser; the (a) leg is red on it', Ra);
}
// (d) THE CLAIM AT THE SAME MOMENT (a placed stall, never load): a rival start claims this folder between this start's verdict and its write
{
  const stalled = async (Kmod, tag) => {
    const D = path.join(ROOT, `stall-${tag}-${++seq}`); fs.mkdirSync(D, { recursive: true });
    const k0 = mk(K, D); k0.list(); const id = idOf(D); k0.shutdown(); flush();
    await deadClaim(id, D);
    const rv = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); holders.push(rv);
    let st = null; for (let i = 0; i < 40 && st == null; i++) { st = PI.starttimeOf(rv.pid); if (st == null) await sleep(25); }
    const claimStall = () => fs.writeFileSync(claimOf(id), JSON.stringify({ path: fs.realpathSync(D), pid: rv.pid, start: st }));
    const k1 = mk(Kmod, D, { claimStall }); let code = null, m = null;
    try { try { k1.createProfile({ label: 'stall' }, { owner: { kind: 'instance', id: null } }); } catch (e) { code = e && e.code; } m = k1.hubMark(); } finally { k1.shutdown(); flush(); try { rv.kill('SIGKILL'); } catch { } }
    return { kind: m && m.kind, code };
  };
  const Ld = await stalled(K, 'd');
  ok(Ld.kind === 'twice' && Ld.code === 'store_in_use', '(d) two starts of ONE folder at the same moment: the rival\'s claim is found live at this start\'s write — this start holds its registry (one folder twice), never both «mine»', Ld);
  const over = keeperWith({ hm: anchored(hmSrc, "  if (cur && cur.pid !== doc.pid && typeof alive === 'function' && alive(cur.pid, cur.start) === true) throw", "  if (false) throw   /* RED: the claim overwritten */", 'a live claim wins') }, 'over');
  const Rd = await stalled(over, 'dr');
  ok(Rd.kind === 'mine' && Rd.code == null, 'RED (the claim overwritten on EEXIST, as it stood) — both starts own the folder; the (d) leg is red on it', Rd);
}
// THE ONE DOOR's CENSUS (r10136) runs in the FAST test-browser-keeper (主开发 r10448 (6): a lane's fast gate reads it)

// MUST 5: THE ORPHAN DOOR — each folder's kind (held / another / unmarked / orphan), and a folder a live process holds is never set aside
{
  const BTR = require('../src/server/browser-trace.js');
  const crypto = require('crypto');
  const D = path.join(ROOT, `orph-${++seq}`); fs.mkdirSync(D, { recursive: true });
  const kO = mk(K, D); kO.list();
  const base = path.join(HOME, '.agent-browser'), n = seq;
  const folder = (name, tok) => { const d = path.join(base, name); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'Local State'), '{}'); if (tok) fs.writeFileSync(path.join(d, '.vibespace-lineage'), tok); return d; };
  const tokOurs = crypto.randomBytes(16).toString('hex'), tokOther = crypto.randomBytes(16).toString('hex');
  kO._reg().dirHosts['/remembered/by-this-registry-' + n] = { tok: tokOurs, at: Date.now(), hosts: [os.hostname()] };   // this registry remembers that token
  const judge = async (Tmod, tag) => {
    const dHeld = folder(`orph-held-${n}-${tag}`), dAnother = folder(`orph-another-${n}-${tag}`, tokOther), dUnmarked = folder(`orph-unmarked-${n}-${tag}`), dOurs = folder(`orph-ours-${n}-${tag}`, tokOurs);
    const hh = await holderOf(dHeld, null, null);
    const T = Tmod.create({ dataDir: D, homeDir: HOME, keeper: kO, log });
    try {
      const o = await T.orphans(); const kinds = Object.fromEntries((o.orphans || []).map((x) => [path.basename(x.dir), x.kind]));
      let refused = null; try { await T.forgetOrphan(dHeld); } catch (e) { refused = { code: e && e.code, message: String(e && e.message) }; }
      return { kinds: { held: kinds[path.basename(dHeld)], another: kinds[path.basename(dAnother)], unmarked: kinds[path.basename(dUnmarked)], orphan: kinds[path.basename(dOurs)] }, refused, untouched: fs.existsSync(path.join(dHeld, 'Local State')) };
    } finally { try { T.shutdown(); } catch { } hh.kill(); }
  };
  const J = await judge(BTR, 'k');
  ok(J.kinds.held === 'held' && J.kinds.another === 'another' && J.kinds.unmarked === 'unmarked' && J.kinds.orphan === 'orphan' && J.refused && J.refused.code === 'held_by_process' && !/\bpid\b/.test(J.refused.message) && J.untouched,
    'MUST 5, THE ORPHAN DOOR: Housekeeping kinds each folder by its own facts — held (a live process holds it), another (a lineage token this registry never made), unmarked (no token), orphan (this registry\'s own) — and a held folder\'s Forget is refused by name (no number), the folder untouched', J);
  const btSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-trace.js'), 'utf8');
  // asked twice: before anything moves, and once more in the very step of the rename (2.369.465: the drive takes its time, somebody may have opened it). The copy asks neither
  const noHeld = MF.load('src/server/browser-trace.js', anchored(anchored(btSrc, "      if (h) throw namedError('held_by_process',", "      if (false) throw namedError('held_by_process',", 'the held refusal'),
    "if (keeper && typeof keeper.folderHeld === 'function' && (keeper.folderHeld(real) || keeper.folderHeld(dir))) throw new Error('a browser that runs uses it by now'); ", '', 'the held question in the step of the rename'), 'noheld');
  const R5 = await judge(noHeld, 'r');
  ok(!R5.refused && !R5.untouched, 'RED (no held check, neither before the move nor in its step) — a folder a live process holds is moved aside by the person\'s Forget; the MUST 5 leg is red on it', R5);
  kO.shutdown(); flush();
}
// (b) THE DOUBT NEVER LOSES ITS ONLY DOOR: its For-you item stands while the doubt stands (a dismissal is not an answer); filed by the hub
{
  const A = await hubA('doubt-door'); const id = idOf(A.D); try { await A.k.stop(A.p.id); } catch { } A.k.shutdown(); flush();
  await deadClaim(id, A.D);
  const DB = copyOf(A.D, 'doubt-door');
  const items = [];
  const ut = { add: (k, it) => { const f = items.find((x) => x.itemKey === it.itemKey); if (f) { f.status = 'open'; f.n++; return { id: f.id }; } const e = { id: 'd-' + items.length, status: 'open', n: 1, ...it }; items.push(e); return { id: e.id }; },
    forSession: () => items.map((x) => ({ ...x })), filedEver: (k, key) => items.some((x) => x.itemKey === key) };
  const run = async (Kmod) => {
    items.length = 0; const kB = mk(Kmod, DB, { userTodos: ut });
    try { await kB.boot(); const m = kB.hubMark(); const first = items.length; if (items[0]) items[0].status = 'dismissed'; kB.personLook(); /* r12862 W3: a person's own look (a list read for an agent files nothing) */ return { kind: m.kind, first, open: items.filter((x) => x.status === 'open').length, by: items[0] ? items[0].by : null }; }
    finally { kB.shutdown(); flush(); }
  };
  const Lb = await run(K);
  ok(Lb.kind === 'doubt' && Lb.first === 1 && Lb.open === 1 && Lb.by === 'system', '(b) THE DOUBT NEVER LOSES ITS ONLY DOOR: dismissed, its For-you item stands again at the person\'s next look while the doubt stands — filed by the hub itself, never as an agent\'s', Lb);
  const once = keeperWith({ k: anchored(kSrc, "    try { if (typeof userTodos.forSession === 'function') open = (userTodos.forSession('browser') || []).find((i) => i && i.status === 'open' && i.itemKey === itemKey) || null; } catch { open = null; /* file it */ }", "    try { if (typeof userTodos.filedEver === 'function' && userTodos.filedEver('browser', itemKey)) return true; } catch { /* file it */ }   /* RED: filed once ever */", 'the doubt filed again while it stands')   /* r12694: the filing's line as it reads now (it keeps the open item to draw it again) */ }, 'filedonce');
  const Rb = await run(once);
  ok(Rb.open === 0, 'RED (the doubt filed once ever) — dismissed, the doubt has no door left; the (b) leg is red on it', Rb);
}
// (h) THE AGENT's VIEW of a browser set aside, read through a REAL lease (statusFor takes a browser key): no number, no held field
{
  const A = await hubA('agentview');
  const DB = copyOf(A.D, 'agentview');
  const view = async (Kmod) => {
    const kB = mk(Kmod, DB); const KEYH = 'bk-0000ab01';
    try {
      await kB.boot();
      kB._reg().leases.push({ profileId: A.p.id, browserKey: KEYH, sessionId: 'sess-agentview', targetId: null, since: Date.now(), input: 'agent', viewers: 0, carrierLostAt: null });
      const av = kB.statusFor(KEYH); const s = JSON.stringify(av || null); const heldKeys = [];
      JSON.parse(s, (k, v) => { if (k === 'held' && v && typeof v === 'object') heldKeys.push(Object.keys(v).sort().join()); return v; });
      return { read: !!av && s.includes(A.p.id), hasPid: s.includes(`"pid":${A.pid}`), heldKeys, held: !!(kB._reg().browsers[A.p.id] || {}).held };
    } finally { kB.shutdown(); flush(); }
  };
  const Lh = await view(K);
  ok(Lh.held && Lh.read && !Lh.hasPid && Lh.heldKeys.length > 0 && Lh.heldKeys.every((k) => k === 'words'), '(h) THE AGENT\'s VIEW of a browser set aside, through a real lease: it names the browser and says it is set aside by its WORDS only — never its process number, never whose it may be (the person\'s alone)', Lh);
  const keeps = keeperWith({ k: anchored(kSrc, "...(held ? { held: { words: held.take ? B.HELD_AGENT_WORDS_TAKE : held.remote ? B.HELD_AGENT_WORDS_REMOTE : B.HELD_AGENT_WORDS } } : {})", "...(held ? { held } : {})   /* RED: the person's held view handed to an agent */", 'the agent view\'s held words') }, 'keepsheld');
  const Rh = await view(keeps);
  ok(Rh.heldKeys.some((k) => k !== 'words'), 'RED (the person\'s held view handed to an agent) — whose it may be reaches the agent; the (h) leg is red on it', Rh);
  try { await A.k.stop(A.p.id); } catch { } A.k.shutdown(); flush();
}

// MUST 6: A CONVERSATION's OWN BROWSER AND THE ATTACH ROAD, at keeper level (r9826: three live browsers a keeper in the scenes) — a copy
// beside its live original retires nothing of the original's conversation browser and starts nothing in its namespace
{
  const BE = require('../src/server/browser-env.js'); const KEYE = 'bk-0000e6e6';
  const D = path.join(ROOT, `a-m6-${++seq}`); fs.mkdirSync(D, { recursive: true });
  const kA = mk(K, D, { liveKeys: () => new Set([KEYE]) }); await kA._facts.probeVersion();
  const envOf = (dataDir) => BE.create({ dataDir, homeDir: HOME, serverSetting: (k) => settings[k], log, socketDirBase: SB }).envFor({ browserKey: KEYE, cwd: HOME });
  const envA = await envOf(D);
  const pairEnv = (pairs) => Object.fromEntries((pairs || []).map((x) => { const t = String(x), i = t.indexOf('='); return [t.slice(0, i), t.slice(i + 1)]; }));
  const nsE = pairEnv(envA.pairs).AGENT_BROWSER_NAMESPACE || `vs-${KEYE}`;
  let eStart = null; try { await kA.ensureEphemeral({ browserKey: KEYE, sessionId: 'sess-m6', envPairs: envA.pairs, sessionName: 'm6', variant: envA.variant }); eStart = 'started'; } catch (e) { eStart = e && e.code; }
  const eRec = Object.values(kA._reg().browsers).find((r) => r && r.state === 'ready' && (kA._reg().profiles.find((x) => x.id === r.profileId) || {}).owner && kA._reg().profiles.find((x) => x.id === r.profileId).owner.id === KEYE) || null;
  // the attach road: a named profile whose record is an attach-road launch — its browser a child RUNNING IN A's own browser-env/attach
  // (主开发 r11138: this version's wiring — its working folder there, its output the file there)
  const R = kA.createProfile({ label: 'attach m6' }, { owner: { kind: 'instance', id: null } });
  const achOut = path.join(fs.realpathSync(D), 'browser-env', 'attach', `${R.id}.log`), ach = await holderOf(R.dir, R.id, achOut, [], { cwd: path.dirname(achOut) });
  kA._reg().browsers[R.id] = { profileId: R.id, state: 'ready', launch: 'attach', pid: ach.pid, starttime: ach.start, browser: { pid: ach.pid, starttime: ach.start, dir: R.dir }, hub: kA.hubMark().id, startedAt: Date.now() };
  kA.createProfile({ label: 'm6 commit' }, { owner: { kind: 'instance', id: null } });   // a write of A's registry: the planted record on disk
  flush();
  const scene = async (Kmod, tag) => {
    const DB = copyOf(D, tag), c0 = fake.calls().length;
    const kB = mk(Kmod, DB); const out = {};
    try {
      await kB.boot();
      const envB = await envOf(DB);
      try { await kB.ensureEphemeral({ browserKey: KEYE, sessionId: 'sess-m6-b', envPairs: envB.pairs, sessionName: 'm6 b', variant: envB.variant }); out.eph = 'started'; } catch (e) { out.eph = e && e.code; }
      out.calls = fake.calls().slice(c0).filter((c) => c.ns === nsE).map((c) => c.verb);
      out.ephAlive = !!(eRec && alive(eRec.pid)); out.attachAlive = alive(ach.pid);
      const bR = kB._reg().browsers[R.id] || {}; out.attachHeld = !!bR.held;
    } finally { try { kB.shutdown(); } catch { } flush(); }
    return out;
  };
  const M6 = await scene(K, 'm6');
  ok(eStart === 'started' && !!eRec && M6.eph === 'browser_held' && M6.calls.length === 0 && M6.ephAlive && M6.attachAlive && M6.attachHeld,
    'MUST 6: a copy beside its live original — the original\'s CONVERSATION browser is never retired by the copy\'s boot nor started by the copy (refused browser_held by name: no call under its namespace, its daemon alive), and its ATTACH-ROAD record (its Chrome\'s output file in the original\'s data folder) is set aside, the Chrome alive', { eStart, M6 });
  // 主开发 r11524 / r11540 / r11550 / r11575: FOUR layers on this road ask the ONE held judge (heldFor) — the reconcile's held filter
  // (the retire is handed no held record), the retire's own ask, the removal's verdict (K3) and the census's report of its daemon (K1);
  // two more stand as at the tip: the hold's field move (a held record reads stopped, so the retire calls no Stop and no close) and the
  // start's own held refusal while the record stands. The red takes out THE JUDGE (it answers nothing), and so all four at once
  const noRetireGuard = keeperWith({ k: anchored(kSrc, "  function heldFor({ profileId = null, pid = null, starttime = null, spare = false } = {}) {\n", "  function heldFor() { return null; }\n  function heldForAsAtTheTip({ profileId = null, pid = null, starttime = null, spare = false } = {}) {\n", 'the one held judge') }, 'noretire');
  const R6a = await scene(noRetireGuard, 'm6-r1');
  ok(R6a.calls.length > 0 || !R6a.ephAlive, 'RED (the one held judge answering nothing — the reconcile\'s filter, the retire\'s ask, the removal\'s verdict and the census\'s report all out, as at the tip) — the copy\'s boot retires the conversation record and its close reaches the original\'s browser under the shared namespace; the MUST 6 leg is red on it', R6a);
  const noStartGuard = keeperWith({ k: anchored(anchored(kSrc, "if (hr && hr.held) throw namedError('browser_held', B.heldRefusalText('')); }", "if (false) throw namedError('browser_held', B.heldRefusalText('')); }   /* RED */", 'the conversation start\'s refusal'), "    { const hr = reg.browsers[profileId]; if (hr && hr.held && !(take && takeable(hr))) throw namedError('browser_held', B.heldRefusalText(p.label, 'started', heldWordsOf(hr))); }", "    /* RED: no refusal at the start */", 'the start\'s refusal') }, 'nostart');
  const R6b = await scene(noStartGuard, 'm6-r2');
  ok(R6b.eph !== 'browser_held' && (R6b.calls.length > 0 || !R6b.ephAlive), 'RED (no refusal at the conversation\'s start) — the copy starts in the original\'s namespace; the MUST 6 leg is red on it', R6b);
  try { ach.kill(); } catch { }
  try { for (const id of Object.keys(kA._reg().browsers)) { try { await kA.stop(id); } catch { } } } catch { }
  kA.shutdown(); flush();
}

// ══ ⑥ THE MERGED UNIT (主开发 r10242 / r10248, U3 r10240): the output-file witness is GONE — a holder is proven by its recorded identity or by
// THIS hub's id on its own command line, only while the hub's mark is settled; the load proves a recorded process by THE SAME FOLDER it runs
// in (主开发 r11138; a release's launch by THE SAME FILE its launcher's helper holds); THE
// LIST holds what this hub could not prove that stands in its way or carries no hub id ══
const BV = require('../src/browser-verbs.js'), ATT = require('../src/browser-attach.js'), BF = require('../src/browser-facts.js');
const MU = mutantCopies('hub-mark-merged', REPO);
const ID1 = HM.mintHubId(), ID2 = HM.mintHubId();
// ── the switch: its maker, its one parser (PURE) ──
{
  const nul = (a) => a.join('\0') + '\0';
  ok(BP.HUB_SWITCH_ID_RE.source === HM.HUB_ID_RE.source && BP.hubMarkArg(ID1) === `--vibespace-hub=${ID1}` && BP.hubMarkArg('bogus') === null && BP.hubMarkArg(null) === null,
    'U3 THE SWITCH\'s SHAPE: --vibespace-hub=<id>, the id the hub mark mints (the two patterns equal); anything else makes no switch');
  const P0 = nul(['chrome', '--user-data-dir=/x', `--vibespace-keeper=bp-1`, `--vibespace-hub=${ID1}`]);
  ok(JSON.stringify(BP.hubMarksOf(P0)) === JSON.stringify([ID1]) && BP.hubMarksOf(nul(['chrome', `--title=--vibespace-hub=${ID1}`])).length === 0 && JSON.stringify(BP.hubMarksOf(`chrome --vibespace-hub=${ID2} --x`)) === JSON.stringify([ID2]) && JSON.stringify(BP.keeperMarksOf(P0)) === '["bp-1"]',
    'U3 THE ONE PARSER: an exact argv element (a mention inside another argument is none; a title-rewritten line read as words) — the mark\'s own rule');
  const L1 = BP.launchTail(['--a'], 'bp-1', { hub: ID1 }), L0 = BP.launchTail('--no-sandbox', 'bk-0000beef');
  const F1 = BP.launchTail(['--a', `--vibespace-hub=${ID2}`, '--vibespace-keeper=bp-forged'], 'bp-1', { hub: ID1, quiet: false });
  const G1 = BP.generatedConfig({ userConfig: { args: '--no-sandbox' }, mark: 'bk-0000beef', hub: ID1 }).args;
  ok(JSON.stringify(L1.slice(-2)) === JSON.stringify(['--vibespace-keeper=bp-1', `--vibespace-hub=${ID1}`]) && L0 === '--no-sandbox,--disable-logging,--log-level=3,--vibespace-keeper=bk-0000beef' && JSON.stringify(F1) === JSON.stringify(['--a', '--vibespace-keeper=bp-1', `--vibespace-hub=${ID1}`])
    && BP.launchTail(['--a'], null, { hub: ID1, quiet: false }).every((x) => !String(x).startsWith('--vibespace-hub')) && String(G1).endsWith(`--vibespace-keeper=bk-0000beef,--vibespace-hub=${ID1}`),
    'U3 THE PAIR: the launch tail ends with the mark, then this hub\'s switch; a forged mark or switch is dropped; no hub id: the mark alone (the release\'s tail); no mark: no switch', { L1, L0, F1, G1 });
  const A1 = ATT.attachArgv({ profileDir: '/p', mark: BP.keeperMarkArg('bp-1'), hub: BP.hubMarkArg(ID1), extra: [`--vibespace-hub=${ID2}`, '-vibespace-keeper=bp-9', '--lang=en'] });
  ok(A1.ok && A1.argv.slice(-3).join(' ') === `--vibespace-keeper=bp-1 --vibespace-hub=${ID1} about:blank` && A1.argv.filter((x) => /vibespace-(keeper|hub)/.test(x)).length === 2 && A1.argv.includes('--lang=en') && BV.RAW_ARG_RE.test(`--vibespace-hub=${ID2}`),
    'U3 THE ATTACH ROAD carries the pair before its page; an engine\'s copy of either switch is dropped there, and the driver road\'s guard (RAW_ARG_RE) drops it from any list', A1.argv);
  ok(['mine', 'new'].every(HM.settledKind) && !['away', 'doubt', 'copy', 'twice', null].some(HM.settledKind), 'U3 SETTLED is ONE decision (hub-mark settledKind): mine or new; away, the doubt, a copy beside its original, one folder twice are not');
  const noPair = MU.load('src/browser-profiles.js', anchored(bpSrc, '  const pair = sw ? [mark, sw] : [mark];', '  const pair = [mark];   /* RED: the mark without the switch */', 'the pair'), 'no-pair');
  ok(!String(noPair.launchTail(['--a'], 'bp-1', { hub: ID1 })).includes('--vibespace-hub'), 'RED (a tail that drops the switch) — the pair leg is red on it');
}
// THE PAIR's CENSUS (r10240 (2)) and THE ID OPENS NOTHING (r10240 (3)) run in the FAST test-browser-keeper (主开发 r10448 (6))
// the start scan, in a suite: THIS run's own processes only (the test machine's whole table is never this suite's)
const realScan = BF.keeperMarkedBrowsers;
const ownPids = () => new Set(holders.map((c) => c.pid));
BF.keeperMarkedBrowsers = async (o) => (await realScan(o)).filter((h) => ownPids().has(h.pid));
const realMarked = BF.markedBrowsers;   // 主开发 r10631: the conversation's scan door too (scanDoor's walk) — THIS run's own processes only
BF.markedBrowsers = async (...a) => (await realMarked(...a)).filter((h) => ownPids().has(h.pid));
const freshKeeper = async (Kmod, tag) => { const D = path.join(ROOT, `m-${tag}-${++seq}`); fs.mkdirSync(D, { recursive: true }); const k = mk(Kmod, D); await k._facts.probeVersion(); k.list(); return { D, k }; };
const waitGone = async (pid, ms = 2500) => { for (let t = 0; t < ms && alive(pid); t += 50) await sleep(50); return !alive(pid); };
// ── THE SWITCH AT A SETTLED HUB: this hub's id beside the profile's mark proves the holder; another id or none does not (refused, kept, listed) ──
const swScene = async (Kmod, tag, which) => {
  const { k } = await freshKeeper(Kmod, 'sw-' + tag);
  const P = k.createProfile({ label: `SW ${tag}` }, { owner: { kind: 'instance', id: null } });
  const myId = k.hubSwitch();
  const extra = which === 'own' ? [BP.hubMarkArg(myId)] : which === 'other' ? [BP.hubMarkArg(ID2)] : [];
  const h = await holderOf(P.dir, P.id, null, extra);
  let err = null; try { await k.start(P.id); } catch (e) { err = e; }
  const out = { which, settled: !!myId, started: !err, code: err && err.code, endable: !!(err && err.endable), mine: !!(err && err.mine), words: err ? String(err.message) : '', holderGone: await waitGone(h.pid, 1500), listed: k.unprovenBrowsers() };
  if (out.listed.length) { out.end = await k.endUnproven(out.listed[0].token); out.goneAfterEnd = await waitGone(h.pid); }
  h.kill(); try { await k.stop(P.id); } catch { } k.shutdown(); flush();
  return out;
};
{
  const own = await swScene(K, 'own', 'own'), other = await swScene(K, 'other', 'other'), none = await swScene(K, 'none', 'none');
  ok(own.settled && own.started && own.holderGone && own.listed.length === 0, 'U3 AFTER THE UPDATE: a holder carrying THIS hub\'s id beside the profile\'s mark is proven by its own command line — the start ENDS it (as the release did) and launches; nothing listed', own);
  ok(!other.started && other.code === 'profile_locked' && !other.holderGone && other.endable && other.listed.length === 1 && other.listed[0].whose === 'another' /* r10448 (5): said as another VibeSpace's */ && !JSON.stringify(other.listed).match(/"pid"/) && other.end && other.end.result === 'ended' && other.goneAfterEnd,
    'U3: a holder carrying ANOTHER id beside the mark proves nothing here — refused by name, left running, kept and LISTED as ANOTHER VibeSpace\'s (主开发 r10448 (5): its own command line said so) (it stands in this hub\'s way; the list names no number), and the person\'s End ends exactly it', other);
  ok(!none.started && none.code === 'profile_locked' && !none.holderGone && none.mine && none.endable && /cannot prove it started/.test(none.words) && /End it from its row/.test(none.words) && !/\bpid\b/.test(none.words) && none.listed.length === 1 && none.goneAfterEnd,
    'U3 AN OLD MARK (no switch: a browser from before the update) is unproven, never own — refused with true words (r10240 (4): a VibeSpace browser this one cannot prove; the End offered where it is promised), kept, listed, ended by the press', none);
  const loose = MU.load('src/server/browser-keeper.js', anchored(kSrc, '    return hubs.length === 1 && hubs[0] === id && B.keeperMarksOf(h.cmdline).includes(String(mark));', '    return hubs.length === 1 && B.keeperMarksOf(h.cmdline).includes(String(mark));   /* RED: the id not compared */', 'the id compared'), 'id-loose');
  const rl = await swScene(loose, 'loose', 'other');
  ok(rl.holderGone === true, 'RED (the switch read loosely: any id proves) — another VibeSpace\'s browser is ENDED; the another-id leg is red on it', rl);
  const never = MU.load('src/server/browser-keeper.js', anchored(kSrc, '    const id = hubSwitch();\n    if (!id) return false;', '    const id = null;   /* RED: the switch never believed */\n    if (!id) return false;', 'the switch believed'), 'never');
  const rn = await swScene(never, 'never', 'own');
  ok(rn.holderGone === false, 'RED (the switch never believed) — this hub\'s own leaked browser is refused, not ended; the after-the-update leg is red on it', rn);
}
// ── r10240 (1): THE WINDOW BEFORE THE ANSWER — a hub started from a COPY carries the original's id until the person answers: the switch
// proves NOTHING while its mark is unsettled; the copy's hub ends nothing of the original's (both carry the same id) ──
const windowScene = async (Kmod, tag) => {
  const { D: DA, k: kA } = await freshKeeper(K, 'win-a-' + tag);
  const P = kA.createProfile({ label: `W ${tag}` }, { owner: { kind: 'instance', id: null } });
  const idA = kA.hubSwitch(); flush(); kA.shutdown(); flush();
  await deadClaim(idOf(DA), DA);   // A's hub gone; its browsers live on
  const h = await holderOf(P.dir, P.id, null, [BP.hubMarkArg(idA)]);   // A's live Chrome: the shared id beside P's mark
  const DB = copyOf(DA, 'win-' + tag);
  const kB = mk(Kmod, DB); await kB.boot();
  const m = kB.hubMark();
  let err = null; try { await kB.start(P.id); } catch (e) { err = e; }
  const out = { kind: m.kind, sameId: m.id === idA, switchB: kB.hubSwitch(), code: err && err.code, holderAlive: !(await waitGone(h.pid, 1500)) };
  h.kill(); try { await kB.stop(P.id); } catch { } kB.shutdown(); flush();
  return out;
};
{
  const W1 = await windowScene(K, 'w');
  ok(W1.kind === 'doubt' && W1.sameId && W1.switchB === null && W1.holderAlive === true, 'r10240 (1) THE WINDOW BEFORE THE ANSWER: the copy\'s hub in the doubt carries the original\'s id, writes no switch and believes none — its start meets the original\'s live browser carrying THE SAME id and ends NOTHING of it', W1);
  const believes = MU.load('src/server/browser-keeper.js', anchored(kSrc, "  const hubSwitch = () => (typeof hubSwitchOf === 'function' ? (hubSwitchOf() || null) : HMK.ownIdKind(hub.kind) && HMK.isHubId(hub.id) ? hub.id : null);", "  const hubSwitch = () => (typeof hubSwitchOf === 'function' ? (hubSwitchOf() || null) : HMK.isHubId(hub.id) ? hub.id : null);   /* RED: the switch believed while unsettled */", 'the settled switch'), 'unsettled-believed');
  const W2 = await windowScene(believes, 'w-red');
  ok(W2.holderAlive === false, 'RED (the switch believed in that window) — the copy ENDS the original\'s browser; the window leg is red on it', W2);
}
// ── r10242 (A) at the lock door (主开发 r11138: the working folder): a holder RUNNING IN a REMOVED folder at this folder's attach place, the
// place re-made — no witness (refused, kept) ──
const deletedScene = async (Kmod, tag) => {
  const { D, k } = await freshKeeper(Kmod, 'del-' + tag);
  const P = k.createProfile({ label: `Del ${tag}` }, { owner: { kind: 'instance', id: null } });
  const att = path.join(fs.realpathSync(D), 'browser-env', 'attach'), out0 = path.join(att, `${P.id}.log`);
  const h = await holderOf(P.dir, P.id, out0, [], { cwd: att });
  fs.rmSync(att, { recursive: true, force: true }); fs.mkdirSync(att, { recursive: true }); fs.writeFileSync(out0, 'another file at the same place\n');   // the folder it runs in removed, then the place re-made
  let err = null; try { await k.start(P.id); } catch (e) { err = e; }
  const out = { code: err && err.code, holderAlive: !(await waitGone(h.pid, 1500)) };
  h.kill(); try { await k.stop(P.id); } catch { } k.shutdown(); flush();
  return out;
};
const NAME_TEST = anchored(kSrc, "    const id = hubSwitch();\n    if (!id) return false;", "    try { const o = hubFactsOf().cwdOf(h.pid); if (o && String(o).replace(/ \\(deleted\\)$/, '').startsWith(CONFIG_DIR + path.sep)) return true; } catch { }   /* RED: the working folder's NAME */\n    const id = hubSwitch();\n    if (!id) return false;", 'the door\'s witness');
{
  const DL = await deletedScene(K, 'd');
  ok(DL.code === 'profile_locked' && DL.holderAlive === true, 'r10242 (A) AT THE LOCK DOOR (主开发 r11138): a holder running in a removed folder at this folder\'s attach place (the place re-made) is no witness — refused by name, left running, kept', DL);
  const DR = await deletedScene(MU.load('src/server/browser-keeper.js', NAME_TEST, 'name-test'), 'd-red');
  ok(DR.holderAlive === false, 'RED (the working folder\'s NAME taken as the proof, the kernel\'s word stripped) — the holder is ENDED; the (A) leg is red on it', DR);
}
// ── r10248 (1) THE LOAD's PROOF, A LAW (主开发 r11138): a recorded process is this folder's when it RUNS IN this folder's attach folder NOW
// (the same folder by device and inode); a release's launch, unstamped, when a DIRECT CHILD holds THE FILE at this folder's place for it ──
// an UNSTAMPED attach record judged at a restart: `wiring` 'release' = the spawner's old wiring through the vendor's launcher (its working
// folder its profile's, its output re-pointed through a helper holding the file); 'bare' = the same release's launch of a BARE binary (its
// own output the file, 主开发 r11172); 'this' = this version's (it runs in the attach folder)
// THE PAGE ANSWERS: a hub's start adopts its own attach-road record only when Chrome itself answers (the keeper's probeCdp, GET
// /json/version on the record's cdpUrl) and ENDS an unanswering Chrome of its own — so the scenes' recorded browsers, live as at a real
// restart, answer through ONE loopback stand-in (a port the system picks; it serves nothing else)
const CDP_STAND_IN = await new Promise((resolve) => {
  const s = require('http').createServer((req, res) => { if (req.url === '/json/version') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ Browser: 'Chrome/stand-in' })); } else { res.writeHead(404); res.end(); } });
  s.listen(0, '127.0.0.1', () => { s.unref(); resolve(`ws://127.0.0.1:${s.address().port}/devtools/browser/stand-in`); });
});
const loadScene = async (Kmod, tag, { afterSpawn = null, rename = false, wiring = 'release', noStart = false } = {}) => {   // 主开发 r11213: 'folder' = it runs in the attach folder holding no file; 'sub' = in another folder of this data folder; noStart = its start not recorded
  const { D, k } = await freshKeeper(K, 'load-' + tag);
  const P = k.createProfile({ label: `Load ${tag}` }, { owner: { kind: 'instance', id: null } });
  const out0 = path.join(fs.realpathSync(D), 'browser-env', 'attach', `${P.id}.log`);
  const noFile = wiring === 'folder' || wiring === 'sub';
  const h = await holderOf(P.dir, P.id, noFile ? null : out0, [], wiring === 'this' || wiring === 'folder' ? { cwd: path.dirname(out0) } : wiring === 'sub' ? { cwd: path.join(fs.realpathSync(D), 'browser-env', 'not-attach') } : wiring === 'bare' ? { cwd: P.dir } : { cwd: P.dir, launcher: true });
  const st = noStart ? {} : { starttime: h.start };
  k._reg().browsers[P.id] = { profileId: P.id, state: 'ready', launch: 'attach', pid: h.pid, ...st, browser: { pid: h.pid, ...st, dir: P.dir }, cdpUrl: CDP_STAND_IN, startedAt: Date.now() };   // unstamped: no hub; its page answers
  k.createProfile({ label: `load commit ${tag}` }, { owner: { kind: 'instance', id: null } });   // a write of the registry: the record on disk
  flush();
  const id = idOf(D);
  k.shutdown(); flush();
  if (afterSpawn) await afterSpawn(out0, h);
  let D2 = D;
  if (rename) { await deadClaim(id, D); D2 = D + '-moved'; fs.renameSync(D, D2); }   // a move by RENAME: the same files, a new place
  const kB = mk(Kmod, D2); await kB.boot(); await kB.scanAtStart();
  const rec = kB._reg().browsers[P.id] || {};
  const out = { kind: kB.hubMark().kind, held: rec.held ? rec.held.whose : null, why: rec.held ? rec.held.why : null, stamped: rec.hub === kB.hubMark().id, listed: kB.unprovenBrowsers().length, holderAlive: alive(h.pid) };
  h.kill(); kB.shutdown(); flush();
  return out;
};
{
  const removed = (f) => { fs.unlinkSync(f); fs.writeFileSync(f, 'a file put back at the same place\n'); };
  const LA = await loadScene(K, 'a', { afterSpawn: removed });
  ok(LA.held === 'unproven' && !LA.stamped && LA.holderAlive, 'r10248 (1), (A) THROUGH THE LOAD (主开发 r11138, the second road): a browser a release left running whose launcher\'s helper holds a REMOVED file, the place re-occupied, is NOT this folder\'s (the same name, another file) — set aside unproven, never adopted, never stamped', LA);
  const nameFacts = MU.load('src/server/browser-keeper.js', anchored(kSrc, "          else { const r = await boundedRead(HMK.helperWitness(pid, f)); pathReads.helpers.set(hk, r && !r.e ? r.v : null); }", "          else { const r = { v: true };   /* RED: the second road taken without reading the file its helper holds */ pathReads.helpers.set(hk, r && !r.e ? r.v : null); }", 'the second road\'s read'), 'load-name');
  const LAr = await loadScene(nameFacts, 'a-red', { afterSpawn: removed });
  ok(LAr.stamped === true && LAr.held === null, 'RED (the second road taken without reading the file its helper holds) — the removed file\'s browser is adopted and stamped; the (A) load leg is red on it', LAr);
  const LH = await loadScene(K, 'helper-gone', { afterSpawn: async (f, h) => { h.gone = await h.endHelper(); } });
  ok(LH.held === 'unproven' && !LH.stamped && LH.holderAlive && /started before this version/.test(String(LH.why)) && !/output names/.test(String(LH.why)), 'r11138 S3: a browser a release left running whose launcher\'s helper is GONE — not proven, set aside, never stamped; its words the cause (started before this version) and what to do', LH);
  // 主开发 r11172: A BARE BINARY a release left running — its OWN output is this folder's file (the release's witness): proven, stamped
  const LB = await loadScene(K, 'bare', { wiring: 'bare' });
  ok(LB.held === null && LB.stamped === true && LB.listed === 0 && LB.holderAlive, '主开发 r11172 THE SECOND ROAD, THE PROCESS ITSELF: a bare binary a release left running, its own standard output this folder\'s file (the release\'s witness, device and inode) — proven, stamped, nothing listed', LB);
  const noSelf = keeperWith({ hm: anchored(hmSrc, "  try { const a = await fsp.stat(`/proc/${pid}/fd/1`); if (a.dev === b.dev && a.ino === b.ino) return true; } catch { /* its own not readable: its children are read */ }", '  /* RED: the process itself never read */', 'the process\'s own output') }, 'no-self');
  const LBr = await loadScene(noSelf, 'bare-red', { wiring: 'bare' });
  ok(LBr.held === 'unproven' && !LBr.stamped, 'RED (the second road reads the children only) — the bare binary a release left running is set aside «not proven»; the bare leg is red on it', LBr);
  const LR = await loadScene(K, 'rename', { rename: true });
  ok(LR.kind === 'mine' && LR.held === null && LR.stamped === true && LR.listed === 0 && LR.holderAlive, 'r10248 (1) / r11138: a move by RENAME — the move proven, the browser a release left running, its helper holding the same file at the new place: this hub\'s, stamped, NOTHING listed', LR);
  const LRc = await loadScene(K, 'rename-cwd', { rename: true, wiring: 'this' });
  ok(LRc.kind === 'mine' && LRc.held === null && LRc.stamped === true && LRc.listed === 0 && LRc.holderAlive, 'r11138: a move by RENAME, the browser running in the attach folder (this version\'s wiring) — the same folder at the new place: this hub\'s, stamped, NOTHING listed', LRc);
  const listsRecorded = MU.load('src/server/browser-keeper.js', anchored(kSrc, "        if (recorded.has(`${h.pid}:${h.starttime}`)) continue;", "        /* RED: a browser its record proves is listed too */", 'the scan\'s record check'), 'lists-recorded');
  const LRr = await loadScene(listsRecorded, 'rename-red', { rename: true });
  ok(LRr.listed >= 1, 'RED (a scan that lists a browser its record proves) — the moved hub\'s own browser is offered an End; the rename leg is red on it', LRr);
}
// ── r10248 (2): THE UPDATE SCENE — an ordinary single hub with several recorded browsers from before the update: the list EMPTY, nothing said ──
// 主开发 r11138 (1): each is A RELEASE's LAUNCH on the vendor's package — its working folder its profile's, its output re-pointed by the
// launcher through a helper that holds the file the release's spawner handed (the second road proves it)
const updateScene = async (Kmod, tag, kopts = {}) => {   // kopts: the keeper's own options at its restart (主开发 r11213 F1: a suite's bound)
  const { D, k } = await freshKeeper(K, 'upd-' + tag);
  const hs = [];
  for (let i = 0; i < 3; i++) {
    const P = k.createProfile({ label: `Upd ${tag} ${i}` }, { owner: { kind: 'instance', id: null } });
    const h = await holderOf(P.dir, P.id, path.join(fs.realpathSync(D), 'browser-env', 'attach', `${P.id}.log`), [], { cwd: P.dir, launcher: true }); hs.push(h);
    k._reg().browsers[P.id] = { profileId: P.id, state: 'ready', launch: 'attach', pid: h.pid, starttime: h.start, browser: { pid: h.pid, starttime: h.start, dir: P.dir }, cdpUrl: CDP_STAND_IN, startedAt: Date.now() };   // its page answers
  }
  k.createProfile({ label: `upd commit ${tag}` }, { owner: { kind: 'instance', id: null } }); flush(); k.shutdown(); flush();
  const n0 = lines.length, t0 = tray.length;
  const kB = mk(Kmod, D, kopts); await kB.boot(); await kB.scanAtStart();
  const out = { listed: kB.unprovenBrowsers().length, said: lines.slice(n0).filter((l) => /the start's scan|could not prove/.test(l)).length, filed: tray.length - t0, held: Object.values(kB._reg().browsers).filter((r) => r && r.held).length, alive: hs.filter((h) => alive(h.pid)).length };
  for (const h of hs) h.kill(); kB.shutdown(); flush();
  return out;
};
{
  const U = await updateScene(K, 'u');
  ok(U.listed === 0 && U.said === 0 && U.filed === 0 && U.held === 0 && U.alive === 3, 'r10248 (2) THE UPDATE SCENE: a single hub restarted over its three recorded browsers from before the update — every one proven by its record (主开发 r11138: the second road — its launcher\'s helper holds THE SAME FILE), the list EMPTY, nothing said, nothing filed, nothing set aside', U);
  const Ur = await updateScene(MU.load('src/server/browser-keeper.js', anchored(kSrc, "        if (recorded.has(`${h.pid}:${h.starttime}`)) continue;", "        /* RED: the recorded are listed too */", 'the scan\'s record check'), 'upd-lists'), 'u-red');
  ok(Ur.listed >= 3, 'RED (a scan that lists the recorded) — the update offers the person three Ends for their own browsers; the update leg is red on it', Ur);
  const Un = await updateScene(MU.load('src/server/browser-keeper.js', anchored(kSrc, "      if (rec && rec.profileId && !HMK.isHubId(rec.hub)) {", "      if (false) {   /* RED (主开发 r11138 S5): no second road */", 'the second road'), 'upd-no-second'), 'u-no-second');
  ok(Un.held === 3 && Un.alive === 3, 'RED (no second road — the table\'s «not proven» for the browsers a release left running) — every one of the three is SET ASIDE at the update: shown stopped, its profile refused, a person must End each by hand; the update leg is red on it', Un);
}
// ── 主开发 r11138 W2: ONE ATTACH FOLDER FOR EVERY ATTACH BROWSER OF A HUB — the folder says «this hub's», the identity says which browser: two
// browsers of one hub (this version's wiring, their records unstamped so the folder alone decides) are each proven at the load; the same pair
// read by a COPY of the folder (judged a copy: the original's claim held by this live run) is proven by neither — the copy's attach folder is
// another folder (device and inode), and the copy ends nothing of them ──
{
  const { D, k } = await freshKeeper(K, 'w2');
  const att = path.join(fs.realpathSync(D), 'browser-env', 'attach'), two = [];
  for (const x of ['a', 'b']) {
    const P = k.createProfile({ label: `W2 ${x}` }, { owner: { kind: 'instance', id: null } });
    const h = await holderOf(P.dir, P.id, path.join(att, `${P.id}.log`), [], { cwd: att });
    k._reg().browsers[P.id] = { profileId: P.id, state: 'ready', launch: 'attach', pid: h.pid, starttime: h.start, browser: { pid: h.pid, starttime: h.start, dir: P.dir }, cdpUrl: CDP_STAND_IN, startedAt: Date.now() };   // unstamped: its facts decide
    two.push({ P, h });
  }
  k.createProfile({ label: 'w2 commit' }, { owner: { kind: 'instance', id: null } }); flush(); k.shutdown(); flush();
  const DB = copyOf(D, 'w2');
  const readAt = async (dir) => { const kx = mk(K, dir); try { await kx.boot(); await kx.scanAtStart(); const id = kx.hubMark().id; return { kind: kx.hubMark().kind, recs: two.map(({ P }) => { const r = kx._reg().browsers[P.id] || {}; return { held: r.held ? r.held.whose : null, stamped: !!id && r.hub === id }; }) }; } finally { kx.shutdown(); flush(); } };
  const C2 = await readAt(DB), O2 = await readAt(D);
  const aliveAll = two.every(({ h }) => alive(h.pid));
  for (const { h } of two) h.kill();
  ok(O2.kind === 'mine' && O2.recs.every((r) => r.held === null && r.stamped), '主开发 r11138 W2: two attach browsers of ONE hub, both running in its one attach folder — EACH proven at the load (the folder this hub\'s, each record\'s own identity which browser), each stamped', O2);
  ok(C2.kind === 'copy' && C2.recs.every((r) => r.held !== null && !r.stamped) && aliveAll, '主开发 r11138 W2: the same pair read by a COPY of the folder — proven by NEITHER (set aside, never stamped: the copy\'s attach folder is another folder), both left running', { copy: C2, aliveAll });
}
// ── r10242 (C) and r10248 (2): THE DOOR NEVER HANGS ON A ROW NOR ON MEMORY — a leaked Chrome with a mark and no hub id is found by the start's
// scan, found AGAIN after a restart, ended by the person's press; one carrying ANOTHER VibeSpace's id and in no door's way is never listed ──
const doorScene = async (Kmod, tag) => {
  const { D, k } = await freshKeeper(K, 'door-' + tag);
  const dirX = path.join(HOME, '.agent-browser', `leak-${tag}-${++seq}`), dirY = path.join(HOME, '.agent-browser', `other-${tag}-${++seq}`);   // this user's folders (the scan reads only those)
  const X = await holderOf(dirX, 'bk-0000c0de'), Y = await holderOf(dirY, 'bk-0000c0df', null, [BP.hubMarkArg(ID2)]);
  await k.scanAtStart(); const first = k.unprovenBrowsers();
  k.shutdown(); flush();
  const kB = mk(Kmod, D); await kB.boot(); await kB.scanAtStart();
  const again = kB.unprovenBrowsers();
  const out = { first: first.length, again: again.length, kind: again[0] ? again[0].kind : null, yAlive: alive(Y.pid) };
  if (again.length) { out.end = await kB.endUnproven(again[0].token); out.xGone = await waitGone(X.pid); out.after = kB.unprovenBrowsers().length; }
  X.kill(); Y.kill(); kB.shutdown(); flush();
  return out;
};
{
  const DO = await doorScene(K, 'c');
  ok(DO.first === 1 && DO.again === 1 && DO.kind === 'unknown' && DO.end && DO.end.result === 'ended' && DO.xGone && DO.after === 0 && DO.yAlive,
    'r10242 (C): a leaked Chrome with a VibeSpace mark and no hub id (its conversation gone) is LISTED by the start\'s scan, listed AGAIN after a restart (the list hangs on no row and no memory), and the person\'s End ends exactly it; another VibeSpace\'s browser in no door\'s way is not listed, and left running', DO);
  const noScan = MU.load('src/server/browser-keeper.js', anchored(kSrc, "        noteUnproven({ pid: h.pid, start: h.starttime, profileId: p ? p.id : null, mark,", "        if (false) noteUnproven({ pid: h.pid, start: h.starttime, profileId: p ? p.id : null, mark,", 'the start scan\'s listing'), 'no-scan');
  const DOr = await doorScene(noScan, 'c-red');
  ok(DOr.again === 0, 'RED (the list made from the doors alone, in memory) — after a restart the leak has no door; the (C) leg is red on it', DOr);
}
// ── 主开发 r10448 M1: A COPY JUDGED AT ITS LOAD WRITES AND BELIEVES ITS OWN ID — the original's next start lists nothing of its browsers ──
const copyIdScene = async (Kmod, tag) => {
  const { D: DA, k: kA } = await freshKeeper(K, 'cid-a-' + tag);   // the original, running (its claim held by this process)
  const P = kA.createProfile({ label: `CID ${tag}` }, { owner: { kind: 'instance', id: null } }); flush();
  const DB = copyOf(DA, 'cid-' + tag);
  const kB = mk(Kmod, DB); await kB._facts.probeVersion(); kB.list();
  const mB = kB.hubMark(), swB = kB.hubSwitch();
  // the browser the copy starts carries what its launch tail writes (the product's one maker, the copy's own switch)
  const tail = BP.launchTail([], P.id, { hub: swB, quiet: false });
  const h = await holderOf(P.dir, P.id, null, tail.filter((x) => /^--vibespace-hub=/.test(String(x))));
  kB.shutdown(); kA.shutdown(); flush();
  const kA2 = mk(K, DA); await kA2.boot(); await kA2.scanAtStart();   // the original's next start (an update)
  const out = { kind: mB.kind, swB, idB: mB.id, idA: kA2.hubMark().id, carried: !!swB && tail.includes(BP.hubMarkArg(swB)), listed: kA2.unprovenBrowsers().length, alive: alive(h.pid) };
  h.kill(); kA2.shutdown(); flush();
  return out;
};
{
  const CI = await copyIdScene(K, 'm1');
  ok(CI.kind === 'copy' && !!CI.swB && CI.swB === CI.idB && CI.idB !== CI.idA && CI.carried && CI.listed === 0 && CI.alive,
    '主开发 r10448 M1: a copy judged «copy» at its LOAD writes ITS OWN fresh id beside the mark (it is that hub\'s alone) — the original\'s next start lists NOTHING of the copy\'s healthy browser, which runs on', CI);
  const settledOnly = MU.load('src/server/browser-keeper.js', anchored(kSrc, 'HMK.ownIdKind(hub.kind) && HMK.isHubId(hub.id) ? hub.id : null);', 'HMK.settledKind(hub.kind) && HMK.isHubId(hub.id) ? hub.id : null);   /* RED: the switch for mine and new only */', 'the id its own alone'), 'm1-settled-only');
  const CIr = await copyIdScene(settledOnly, 'm1-red');
  ok(CIr.listed === 1, 'RED (the switch written for «mine» and «new» only, as the merged unit stood) — the load-copy\'s browser carries the mark and no id, and the original\'s start scan offers the person an End for it; the M1 leg is red on it', CIr);
}

// ── 主开发 r10448 (2): THE LIST's ROW NAMES ARE NOT REUSED ACROSS A RESTART — a page left open names run 1's row; run 2 answers «this list changed» ──
const namesScene = async (Kmod, tag) => {
  const { D, k } = await freshKeeper(Kmod, 'names-' + tag);
  const dX = path.join(HOME, '.agent-browser', `names-${tag}-${++seq}`);
  const X = await holderOf(dX, 'bk-0000a1a1');
  await k.scanAtStart(); const t1 = (k.unprovenBrowsers()[0] || {}).token || null;
  k.shutdown(); flush();
  const k2 = mk(Kmod, D); await k2.boot(); await k2.scanAtStart();
  const names2 = k2.unprovenBrowsers().map((e) => e.token);
  const press = t1 ? await k2.endUnproven(t1) : null;
  const out = { t1, names2, reused: names2.includes(t1), press, xAlive: alive(X.pid) };
  X.kill(); k2.shutdown(); flush();
  return out;
};
{
  const NM = await namesScene(K, 'n');
  ok(!!NM.t1 && NM.names2.length === 1 && !NM.reused && !!NM.press && NM.press.ok === false && NM.press.code === 'list_changed' && NM.xAlive,
    '主开发 r10448 (2): the list\'s row names are never reused across a restart — the name a page shows from the last run names no row of this one: a press on it answers «this list changed» and ends nothing', NM);
  const counted = MU.load('src/server/browser-keeper.js', anchored(kSrc, 'token: was ? was.token : `u${unprovenRun}${++unprovenSeq}`,', 'token: was ? was.token : `u${++unprovenSeq}`,   /* RED: a count from one each run */', 'the run-unique name'), 'names-counted');
  const NMr = await namesScene(counted, 'n-red');
  ok(NMr.reused === true, 'RED (row names counted from one each run, as the merged unit stood) — run 1\'s name names a row of run 2: a page left open over a restart Ends a row it never showed; the (2) leg is red on it', NMr);
}

// ── 主开发 r10448 (7) / r10242: A BROWSER STARTED DURING THE DOUBT is restamped by its OWN process facts when the person answers «copy» ──
const doubtStartScene = async (Kmod, tag) => {
  const A = await hubA('ds-' + tag);
  const idA = idOf(A.D); A.k.shutdown(); flush();
  const cl = JSON.parse(fs.readFileSync(claimOf(idA), 'utf8')); fs.writeFileSync(claimOf(idA), JSON.stringify({ ...cl, start: -1 }));   // its holder gone
  const DB = copyOf(A.D, 'ds-' + tag);
  const kB = mk(Kmod, DB); await kB._facts.probeVersion(); await kB.boot();
  const kind0 = kB.hubMark().kind;
  const Q = kB.createProfile({ label: `DS ${tag}` }, { owner: { kind: 'instance', id: null } });
  let started = true; try { await kB.start(Q.id); } catch (e) { started = (e && e.code) || 'threw'; }
  const r0 = { ...(kB._reg().browsers[Q.id] || {}) };
  const ans = await kB.answerHubDoubt('copy');
  const r1 = kB._reg().browsers[Q.id] || {};
  const out = { kind0, started, hub0: r0.hub || null, idA, answered: !!(ans && ans.ok), idNew: kB.hubMark().id, hub1: r1.hub || null, held: !!r1.held, alive: !!(r1.pid && alive(r1.pid)) };
  try { await kB.stop(Q.id); } catch { } kB.shutdown(); flush();
  return out;
};
{
  const DS = await doubtStartScene(K, 'r');
  ok(DS.kind0 === 'doubt' && DS.started === true && DS.hub0 === DS.idA && DS.answered && !!DS.idNew && DS.idNew !== DS.idA && DS.hub1 === DS.idNew && !DS.held && DS.alive,
    '主开发 r10448 (7), owed since r10242: a browser this hub started DURING THE DOUBT (stamped with the shared id) is restamped with the copy\'s own id when the person answers «copy» — by the hub\'s OWN HAND (it started it in this life: 主开发 r10631 (1)), never by a clock or a question to the machine — and runs on', DS);
  const noWitness = MU.load('src/server/browser-keeper.js', anchored(anchored(kSrc, "    if (!atLoad && old && old !== s.id) for (const rec of Object.values(reg.browsers)) if (rec && rec.hub === old && !rec.held && byOwnHand(rec)) { rec.hub = s.id; delete rec.foreign; }   // the own hand, to its end: a launch since the staging", '    /* RED: the own hand at the step cut */', 'the own hand at the step'), "    for (const rec of Object.values(reg.browsers)) if (answer === 'copy' && rec && rec.hub === old && !rec.held && byOwnHand(rec)) records[rec.profileId] = { pid: rec.pid, start: rec.starttime == null ? null : String(rec.starttime), hub: id, held: null };   // the own hand (r10631 (1)): this life's launches take the answer's id", '      /* RED: the hub\'s own hand forgotten at the answer */', 'the own hand at «copy»'), 'ds-no-witness');   // 主开发 r10631 (1)
  const DSr = await doubtStartScene(noWitness, 'r-red');
  ok(DSr.hub1 === DSr.idA, 'RED (no witness of the doubt\'s own browser) — it keeps the shared id after «copy»: a browser this hub started is the original\'s by its stamp; the restamp leg is red on it', DSr);
}

// ── 主开发 r10448 (7) / r10242: THE START SCAN's HOME FILTER — a marked browser outside this user's ~/.agent-browser and this data folder is never listed ──
const homeScene = async (Kmod, tag) => {
  const { k } = await freshKeeper(Kmod, 'home-' + tag);
  const inside = await holderOf(path.join(HOME, '.agent-browser', `home-in-${tag}-${++seq}`), 'bk-0000b2b2');
  const outside = await holderOf(path.join(ROOT, `another-home-${tag}-${++seq}`, '.agent-browser', 'leak'), 'bk-0000b3b3');
  await k.scanAtStart();
  const out = { listed: k.unprovenBrowsers().length };
  inside.kill(); outside.kill(); k.shutdown(); flush();
  return out;
};
{
  const HO = await homeScene(K, 'h');
  ok(HO.listed === 1, '主开发 r10448 (7), owed since r10242: the start scan lists a marked browser in this user\'s ~/.agent-browser, and NOT one under another home (a scratch run, another user) — the home filter', HO);
  const noHome = MU.load('src/server/browser-keeper.js', anchored(kSrc, "        if (!scanHomes.some((r) => d0 === r || String(d0).startsWith(r + path.sep))) continue;", "        /* RED: no home filter */", 'the home filter'), 'home-none');
  const HOr = await homeScene(noHome, 'h-red');
  ok(HOr.listed === 2, 'RED (no home filter) — another home\'s browser is offered the person\'s End; the home leg is red on it', HOr);
}

// ── 主开发 r10448 (1): A HELD RECORD IS NEVER RELEASED OVER AN EMPTY LIST OF IDS (an every over nothing is true) ──
const emptyHeldScene = async (Kmod, tag) => {
  const { D, k } = await freshKeeper(Kmod, 'eh-' + tag);
  const P = k.createProfile({ label: `EH ${tag}` }, { owner: { kind: 'instance', id: null } });
  k._reg().browsers[P.id] = { profileId: P.id, state: 'stopped', hub: k.hubMark().id, held: { why: 'set aside with no identity', whose: 'unproven', at: Date.now() } };
  k.createProfile({ label: `eh commit ${tag}` }, { owner: { kind: 'instance', id: null } }); flush();   // the registry written
  k.shutdown(); flush();
  const k2 = mk(Kmod, D); await k2._facts.probeVersion(); k2.list();
  const out = { held: !!(k2._reg().browsers[P.id] || {}).held };
  k2.shutdown(); flush();
  return out;
};
{
  const EH = await emptyHeldScene(K, 'e');
  ok(EH.held === true, '主开发 r10448 (1): a record set aside with NO identity to read stays set aside at the next load — released only over identities READ dead', EH);
  const everyNothing = MU.load('src/server/browser-keeper.js', anchored(kSrc, '        const dead = ids.length > 0 && ids.every(', '        const dead = ids.every(', 'the empty list'), 'eh-every');
  const EHr = await emptyHeldScene(everyNothing, 'e-red');
  ok(EHr.held === false, 'RED (an every over nothing, as the merged unit stood) — the record with no identity is released at the next load; the (1) leg is red on it', EHr);
}
// ── 主开发 r10631 S6: D4's CONVERSATION HALF, a leg of its own — the conversation's scan (its daemon gone, the browser found by the
// conversation's own mark) lists NO browser carrying a hub id, as the start's scan does; one carrying none is listed for the person's End.
// RED: the skip cut — the browser carrying another hub's id is listed by this hub's scan ──
const convScanScene = async (Kmod, tag) => {
  const D = path.join(ROOT, `d4-${tag}-${++seq}`); fs.mkdirSync(D, { recursive: true });
  let k = mk(K, D); await k._facts.probeVersion(); await k.boot(); const hubId = k.hubMark().id; k.shutdown(); flush();
  const id = `bp-d4${(seq % 0xffffff).toString(16).padStart(6, '0')}`, key = BP.mintBrowserKey((0xd4000000 + seq).toString(16)), mark = `vs-d4-${seq}`;
  const t = spawn('true'); await new Promise((r) => t.on('exit', r));   // its daemon: a number read dead
  const regF = path.join(D, 'browser-profiles.json'); let doc = {}; try { doc = JSON.parse(fs.readFileSync(regF, 'utf8')); } catch { doc = {}; }
  doc.profiles = [...(doc.profiles || []), BP.newProfileRecord({ id, label: `(ephemeral) D4 ${tag}`, dir: null, ephemeral: true, owner: { kind: 'conversation', id: key }, now: Date.now() - 60e3 })];
  doc.browsers = { ...(doc.browsers || {}), [id]: { profileId: id, state: 'ready', pid: t.pid, starttime: 1, mark, hub: hubId, ns: `vs-${key}`, startedAt: Date.now() - 60e3 } };
  fs.writeFileSync(regF, JSON.stringify(doc));
  const other = HM.mintHubId();
  const hA = await holderOf(path.join(ROOT, `d4h-a-${seq}`), mark, null, [BP.hubMarkArg(other)]);   // carries ANOTHER hub's id beside the mark
  const hB = await holderOf(path.join(ROOT, `d4h-b-${seq}`), mark, null);                          // carries the mark and no hub id
  k = mk(Kmod, D); await k._facts.probeVersion(); await k.boot();
  const out = { listed: k.unprovenBrowsers().length, aliveA: alive(hA.pid), aliveB: alive(hB.pid) };
  k.shutdown(); flush(); hA.kill(); hB.kill();
  return out;
};
await hmBlock('D4 conversation scan (r10631 S6)', async () => {
  const C4 = await convScanScene(K, 'c');
  ok(C4.listed === 1 && C4.aliveA && C4.aliveB, '主开发 r10631 S6, D4\'s CONVERSATION HALF: a conversation whose daemon is gone, its browsers found by its own mark — the one carrying ANOTHER hub\'s id is not listed by this hub\'s scan (and left running), the one carrying no id is listed once for the person\'s End', C4);
  const noSkip = MU.load('src/server/browser-keeper.js', anchored(kSrc, "      if (B.hubMarksOf(h.cmdline || '').length) continue;\n", '', 'the conversation scan\'s hub-id skip'), 'd4-no-skip');
  const C4r = await convScanScene(noSkip, 'c-red');
  ok(C4r.listed === 2, 'RED (the conversation scan\'s hub-id skip cut) — the browser carrying another hub\'s id is listed by this hub\'s scan with an End; the D4 conversation leg is red on it', C4r);
});
// ── 主开发 r10448 (b): THE UPDATE SCENE IN A PERSON's OWN ORDER — THE DRIVER ROAD. Start, use, restart, use under THE RELEASE itself (its own
// tree, read from git into this run's scratch — 2.369.436's, 7a58503bd, an ancestor of this unit: the hotfixes .437 and .438 change none
// of the 120 files the release's keeper loads, so it IS the keeper a person on .438 runs; its keeper writes the record and the config, unstamped, as it does), then THE
// UPDATE: this tree's keeper over the same data folder. Every file is written by the product's own writer at the moment it writes it — the
// config rewritten by the boot's first call of each run included; nothing is planted. The list EMPTY, nothing set aside, nothing said, the
// browser alive and answering. RED: the time clause restored (the config's change time after the daemon's start — the fact it tripped on) ──
const REL_SHA = '7a58503bd0b512ac30e1f9b109271d56b2d579c7';   // 2.369.436: its keeper's files are .438's, byte for byte
const REL_DIR = path.join(ROOT, 'release-436');
// 主开发 r10693's question to the readers: does the release's keeper read the machine's table by any road other than the two fenced? Read
// from its tree (every file its require graph loads, each /proc listing): two more, both in cli-identity — readChildPids (a parent index,
// via a browser's usage read) and sessionIndex (the display keeper's sessions) — fenced here on the release's own module object; the
// marker census of the display keeper is reached only through its own display sessions (not this road). Every read is COUNTED
const relReads = { markedBrowsers: 0, daemonRows: 0, readChildPids: 0, sessionIndex: 0 };
const releaseKeeper = (() => {
  try {
    const tarball = execFileSync('git', ['-C', REPO, 'archive', '--format=tar', REL_SHA, 'src', 'package.json'], { maxBuffer: 256 << 20, env: gitEnvFrom(process.env), stdio: ['ignore', 'pipe', 'ignore'] });
    fs.mkdirSync(REL_DIR, { recursive: true });
    const x = spawnSync('tar', ['-x', '-C', REL_DIR], { input: tarball });
    if (x.status !== 0) return null;
    fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(REL_DIR, 'node_modules'));
    // 主开发 r10631, A MUST OF THE LEG's OWN FENCE: the release's keeper requires ITS OWN facts module (this folder's copy, never the
    // suite's): its whole-table reads — the marked-browser walk, the daemon census — are fenced on THAT module object to this run's own
    // processes, as the tip's keepers are (it reads them at call time: `F.markedBrowsers`, `F.daemonRows`); its ends are recorded, never made
    const RF0 = require(path.join(REL_DIR, 'src/browser-facts.js'));
    const relMarked = RF0.markedBrowsers;
    RF0.markedBrowsers = async (...a) => { relReads.markedBrowsers++; return (await relMarked(...a)).filter((h) => ownPids().has(h.pid)); };
    RF0.daemonRows = async () => { relReads.daemonRows++; return []; };
    const RC0 = require(path.join(REL_DIR, 'src/cli-identity.js'));
    RC0.readChildPids = () => { relReads.readChildPids++; return []; };   // a pid's children: none of the machine's (a usage read sees no tree)
    RC0.sessionIndex = () => { relReads.sessionIndex++; return { root: '/proc', at: Date.now(), bySid: new Map() }; };
    return require(path.join(REL_DIR, 'src/server/browser-keeper.js'));
  } catch { return null; }
})();
const relFlush = () => { try { require(path.join(REL_DIR, 'src/store-writer.js')).storeWriter().flushSync(); } catch { } flush(); };
const PAGES = { pageAsk: async () => ({ list: true, pages: [{ targetId: 'T0000001', url: 'https://app.example/', answered: true, reached: true }] }) };   // its page answers, as a live browser's does
const relEnds = [];   // every end the release's keeper would make: recorded, never made (its census sees no row anyway)
const relMk = (D) => mk(releaseKeeper, D, { ...PAGES, endIdentity: async (pid) => { relEnds.push(pid); return 'unproven'; } });
const updateDriverScene = async (Knew, tag) => {
  const D = path.join(ROOT, `upd-drv-${tag}-${++seq}`); fs.mkdirSync(D, { recursive: true });
  // 1. START, under the release
  let kR = relMk(D); await kR._facts.probeVersion(); await kR.boot();
  const P = kR.createProfile({ label: `Upd ${tag}` }, { owner: { kind: 'instance', id: null } });
  await kR.start(P.id);
  const r1 = { ...(kR._reg().browsers[P.id] || {}) }, t1 = Date.now();
  await sleep(1100);   // a second of wall clock between the daemon's start and the calls that rewrite its config
  // 2. USE: the person's next press — the keeper's own session of the profile (its config written for the call)
  try { await kR.start(P.id); } catch { }
  kR.shutdown(); relFlush();
  // 3. RESTART, under the release: the daemon outlives it, the boot's first call rewrites its config — and 4. USE again
  kR = relMk(D); await kR._facts.probeVersion(); await kR.boot();
  try { await kR.start(P.id); } catch { }
  const r3 = { ...(kR._reg().browsers[P.id] || {}) };
  kR.shutdown(); relFlush();
  const cfgFile = path.join(D, 'browser-env', `machine-${P.id}.json`);
  let rewritten = null; try { rewritten = fs.statSync(cfgFile).ctimeMs > t1 + 1000; } catch { rewritten = null; }
  // 5. THE UPDATE: this tree's keeper over the same data folder
  const n0 = lines.length, f0 = tray.length;
  const kN = mk(Knew, D, PAGES); await kN._facts.probeVersion(); await kN.boot(); await kN.scanAtStart();
  const rN = kN._reg().browsers[P.id] || {};
  const out = { release: { stamp: r1.hub || null, pid: r1.pid || null, state3: r3.state || null, samePid: !!r1.pid && r3.pid === r1.pid }, rewritten, kind: kN.hubMark().kind, state: rN.state || null, stamped: !!rN.hub && rN.hub === kN.hubMark().id, held: !!rN.held, listed: kN.unprovenBrowsers().length,
    said: lines.slice(n0).filter((l) => /set aside|could not prove|the start's scan/.test(l)).length, filed: tray.length - f0, alive: !!(r1.pid && alive(r1.pid)) };
  try { await kN.stop(P.id); } catch { } kN.shutdown(); flush();
  return out;
};
if (!releaseKeeper) console.log(`  ⊘ SKIP 主开发 r10448 (b), THE UPDATE SCENE on the driver road — the release's own tree (${REL_SHA}) could not be read from this checkout's git: named, never green by absence`);
else await hmBlock('THE UPDATE SCENE, the driver road (r10448 (b))', async () => {
  const UD = await updateDriverScene(K, 'u');
  ok(UD.release.stamp === null && UD.release.state3 === 'ready' && UD.release.samePid && UD.rewritten === true && UD.kind === 'mine' && UD.state === 'ready' && UD.stamped && !UD.held && UD.listed === 0 && UD.said === 0 && UD.filed === 0 && UD.alive,
    '主开发 r10448 (b) THE UPDATE SCENE, THE DRIVER ROAD, in a person\'s own order: started, used, restarted and used under THE RELEASE (its record unstamped, its config rewritten by the boot\'s first call after the daemon started), then the update — the browser is this hub\'s by its recorded process naming this folder\'s config: adopted, stamped, the list EMPTY, nothing set aside, nothing said, alive and answering', UD);
  const MT = mutantCopies('hub-mark-time', REPO), hSrcT = fs.readFileSync(path.join(REPO, 'src/hub-mark.js'), 'utf8');
  const timeFile = MT.write('src/hub-mark.js', anchored(hSrcT, "    if (here === true) return { own: true, stamp: true, why: 'its daemon — its number",
    "    if (here === true && (() => { try { const fs0 = require('fs'); const ct = fs0.statSync(cfg).ctimeMs; const bt = Number((/^btime (\\d+)/m.exec(fs0.readFileSync('/proc/stat', 'utf8')) || [])[1]) * 1000; return bt > 0 && ct <= bt + Number(r.starttime) * 10 + 1000; } catch { return false; } })()) return { own: true, stamp: true,   /* RED: the time clause restored */ why: 'its daemon — its number",
    'the driver road\'s proof'), 'time-clause');
  const timeK = MU.load('src/server/browser-keeper.js', anchored(kSrc, "const HMK = require('../hub-mark.js')", `const HMK = require(${JSON.stringify(timeFile)})`, 'the keeper asks the one mark'), 'upd-time');
  const UDr = await updateDriverScene(timeK, 'u-red');
  ok(UDr.held === true || UDr.listed > 0, 'RED (the time clause restored, as the merged unit stood) — the config the hub itself rewrote at the run\'s first call is «newer» than the daemon: the person\'s own long-lived browser is SET ASIDE at the update; the update leg is red on it', UDr);
  console.log(`  · the release keeper's whole-table reads in this scene, each fenced to this run's processes (主开发 r10693): ${Object.entries(relReads).map(([k, v]) => `${k} ${v}`).join(' · ')}; its ends recorded, never made: ${relEnds.length}`);
});
// ══ 主开发 r10631 (2) THE PROOF TABLE IS DATA — THE WALK. Every cell built with stand-ins, the truth known by construction: the ROAD (driver,
// attach) × WHO REALLY STARTED IT (this hub in this life · this hub in an earlier life with the id · the release before the id · another
// folder's hub · a copy's launch seen by its original · nobody alive · the readers' rows: a config naming no data folder, a path read not
// answered) × WHAT THE HUB IS (mine, new, a copy at the load, the doubt, away, a plain move) × WHAT COMES NEXT (the load, a restart; in the
// doubt the answers «a copy» / «mine», each then a restart). Each cell is judged against the truth the leg built, never the product's
// words; every combination of the table is built or collapsed by name with its reason (printed). The readers' three rows (r10631 page):
// (i) no-folder, (ii) unanswered, (iii) a record stamped with THIS id under the doubt (the earlier-id·doubt cells). 主开发 r10783: read-late /
// read-lost, the same record whose read is refused at one load and answered at the other (the evidence-flip rows).
// REDS, each on its own cell: this tip's must, r10448 M1, r10448 M2 ══
const walkSPK = require('../src/storage-path.js'), walkDA = require('../src/desktop-apps.js');
const walkBin = path.join(ROOT, 'walk-bin'); fs.mkdirSync(walkBin, { recursive: true });
const walkStore = path.join(ROOT, 'walk-store');   // planted as a STORAGE root for one cell at a time (row (ii)): a path under it is never read
// the attach road's stand-ins (test-browser-keeper-launch's, cut to what the walk needs; no X, no real browser): a fake Chrome serving its
// /json/version and writing its NEW DevToolsActivePort; a fake display keeper with the five methods
fs.writeFileSync(path.join(walkBin, 'google-chrome'), `#!${process.execPath}
const http = require('http'), fs = require('fs'), path = require('path');
const udd = (process.argv.slice(2).find((a) => a.startsWith('--user-data-dir=')) || '').slice(16);
process.on('SIGTERM', () => process.exit(0));
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ Browser: 'Chrome/154.0.8037.57', webSocketDebuggerUrl: 'ws://127.0.0.1:' + srv.address().port + '/devtools/browser/walk-0001' })); });
const walkGo = () => { if (udd) fs.writeFileSync(path.join(udd, 'DevToolsActivePort'), srv.address().port + '\\n/devtools/browser/walk-0001\\n'); };
srv.listen(0, '127.0.0.1', () => { const t0 = Date.now(); const tick = () => (udd && fs.existsSync(udd + '.hold') && Date.now() - t0 < 4000 ? setTimeout(tick, 20) : setTimeout(walkGo, 15)); tick(); });   // 主开发 r10773: a launch held open while <udd>.hold stands
`, { mode: 0o755 });
const walkDisplays = new Map(); let walkDn = 0;
const walkDK = {
  facts: async () => ({ bins: { xpra: '/usr/bin/xpra', xauth: '/usr/bin/xauth' } }),
  launchDisplay: async (body) => { const id = `da-walk-${++walkDn}`; const r = { id, kind: walkDA.DISPLAY_FOR_BROWSER, forBrowser: body.forBrowser, state: 'ready', display: ':' + (300 + walkDn), label: walkDA.displayForBrowserLabel(body.label) }; walkDisplays.set(id, r); return { ...r }; },
  x11EnvFor: (id) => (walkDisplays.has(id) ? { DISPLAY: walkDisplays.get(id).display, XAUTHORITY: path.join(ROOT, `walk-xauth-${id}`) } : null),
  stop: async (id) => { const r = walkDisplays.get(id); walkDisplays.delete(id); return r ? { ...r, state: 'exited' } : null; },
  liveRecords: () => [...walkDisplays.values()],
};
const walkAttachEnv = () => ({ PATH: `${walkBin}:${PATH_ENV}`, HOME, FAKE_AB_STATE: AB, FAKE_AB_VERSION: '0.38.2' });   // the driver the attach road was measured on
// a process this run started, by its number AND its start: a number alone is never ended (its start is read again first)
const walkSame = (pid, start) => Number.isInteger(pid) && pid > 0 && start != null && String(PI.starttimeOf(pid)) === String(start);
const walkEnds = await import('./lib/ends-by-identity.mjs');   // the kill law in a suite: by pid AND start, read again at the signal
const walkKill = (pid, start) => { const now = walkSame(pid, start) ? walkEnds.idOf(pid) : null; if (now && String(now.starttime) === String(start)) walkEnds.endId(now, 'SIGKILL'); };
const walkIds = (rec) => { const r = rec || {}, h = r.held || {}; return [[r.pid, r.starttime], [r.browser && r.browser.pid, r.browser && r.browser.starttime], [h.pid, h.starttime], [h.browser && h.browser.pid, h.browser && h.browser.starttime]].filter(([p, s]) => Number.isInteger(p) && p > 0 && s != null).map(([pid, start]) => ({ pid, start })); };
const walkLiveHolder = (c) => (!!c && Number.isInteger(c.pid) && (c.walkStart !== undefined ? walkSame(c.pid, c.walkStart) : c.exitCode === null && c.signalCode === null));
/** a browser the PRODUCT launched in a cell is this run's own: the scans may see it (ownPids), the exit ends it by number and start */
const walkHold = (x) => { if (x && !holders.some((c) => c.pid === x.pid && walkLiveHolder(c))) holders.push({ pid: x.pid, walkStart: x.start, kill: () => walkKill(x.pid, x.start) }); };
// the walk's scans read THIS run's own processes only: the scan is handed a /proc of its own (one link per live process this run started) —
// the machine's whole table is never walked; the suite's own wrappers come back at the walk's end
const walkSuiteScan = BF.keeperMarkedBrowsers, walkSuiteMarked = BF.markedBrowsers;
const walkProcRoot = () => { const d = path.join(ROOT, `walk-proc-${++seq}`); fs.mkdirSync(d, { recursive: true }); for (const c of holders) if (walkLiveHolder(c)) { try { fs.symlinkSync(`/proc/${c.pid}`, path.join(d, String(c.pid))); } catch { } } return d; };
BF.keeperMarkedBrowsers = async () => (await realScan({ procRoot: walkProcRoot() })).filter((h) => ownPids().has(h.pid));
BF.markedBrowsers = async (v) => (await realMarked(v, { procRoot: walkProcRoot() })).filter((h) => ownPids().has(h.pid));
/** a driver daemon's stand-in: a `sleep` whose environment names a config, as the real daemon's does */
const walkDaemon = async (cfg) => {
  const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH || '/usr/bin:/bin', AGENT_BROWSER_DAEMON: '1', ...(cfg ? { AGENT_BROWSER_CONFIG: cfg } : {}) } });
  c.unref(); holders.push(c);
  let st = null; for (let i = 0; i < 40 && st == null; i++) { st = PI.starttimeOf(c.pid); if (st == null) await sleep(25); }
  return { pid: c.pid, start: st, cfg, alive: () => c.exitCode === null && c.signalCode === null && alive(c.pid), kill: () => { try { c.kill('SIGKILL'); } catch { } } };
};
/** one record planted in a data folder's registry file (the hub under judgment reads it at its load) */
const walkPlant = (D, rec) => { const f = path.join(D, 'browser-profiles.json'); const doc = JSON.parse(fs.readFileSync(f, 'utf8')); doc.browsers = { ...(doc.browsers || {}), [rec.profileId]: rec }; fs.writeFileSync(f, JSON.stringify(doc)); };
/** every keeper of the walk: its ends recorded, never made; the census reads this cell's own daemon only; the attach road wired when asked */
const walkOpts = (road, ends, W) => ({ ...PAGES,
  endIdentity: async (pid) => { ends.push(pid); return 'unproven'; },
  daemonTable: async () => (W && W.daemon && W.daemon.alive() ? [{ pid: W.daemon.pid, ppid: 1, starttime: W.daemon.start, startedAt: 0, argv: ['agent-browser'], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: W.daemon.cfg } }] : []),
  ...(road === 'attach' ? { env: walkAttachEnv, displaySessions: walkDK, attachSocketBase: SB } : {}) });
const walkNoEnd = { endIdentity: async () => 'unproven' };   // the folders' own making (no boot, no census): still no end made
const walkEvents = (next) => ({ load: [], restart: ['restart'], copy: ['copy'], move: ['move'], 'copy+restart': ['copy', 'restart'], 'move+restart': ['move', 'restart'] })[next] || [];
const walkName = (c) => `${c.road}·${c.starter}·${c.kind}·${c.next}`;
const walkKindWant = (c) => (c.starter === 'copy-start' ? 'mine' : { mine: 'mine', new: 'mine', moved: 'mine', copy: 'copy', doubt: 'doubt', away: 'away' }[c.kind]);
const walkTruthWord = (c) => (walkLimitClass(c) ? 'this folder\'s hub started it, its evidence THE LIMIT\'s (the third predicate, 主开发 r10639)' : c.starter === 'another' || c.starter === 'copy-start' ? 'another folder\'s hub started it' : c.starter === 'nobody' ? 'nobody alive' : c.starter === 'no-folder' ? 'no fact names who started it' : 'this folder\'s hub started it');
/** the laws a cell is judged by, from its TRUTH: another folder's ⇒ the A laws (r10632 (A)); no fact names it ⇒ held, never another's;
 *  this folder's, unprovable at that moment (the away; the doubt before an answer; a read not answered) ⇒ never another's, never listed, held;
 *  this folder's ⇒ never another's, never listed, its door reaches it; nobody alive ⇒ the same (MUST 3: its start runs) */
// 主开发 r10639: THE LIMIT's NAMED CLASS — cells whose truth is «this folder's hub started it» but whose evidence equals THE LIMIT's (an
// earlier life's record under a copy judged at its load: stamped with the id it shared, or unstamped, its process naming THIS folder, as a
// moved original's from before its move would) — the first predicate is narrowed BY NAME: they are judged by the third (held, «not
// proven», never another's, no folder the hub cannot know); every other cell of that truth stays under the first
// 主开发 r10773: THE DRIVER ROAD only (a config path cannot tell a moved original from this folder's own earlier life); the attach road is told
// apart by THE SAME FOLDER it runs in (主开发 r11138; a release's launch by THE SAME FILE its launcher's helper holds — the one verdict takes it
// for both); at the load of a copy AND after the answer «a copy» — the same function
const walkLimitClass = (c) => c.road === 'driver' && (c.starter === 'earlier-id' || c.starter === 'release' || FLIP(c)) && (c.kind === 'copy' || (c.kind === 'doubt' && /^copy/.test(c.next)));
const walkLawsOf = (c) => { const l = [...walkLawsOf0(c), 'M']; return /restart/.test(c.next) ? [...l, 'H'] : l; };   // 主开发 r10832: M in every cell   // 主开发 r10783: H in every cell with a restart
const walkLawsOf0 = (c) => {
  if (walkLimitClass(c)) return ['T1', 'T2', 'U1', 'O'];
  if (c.starter === 'another' || c.starter === 'copy-start') return ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'O'];
  if (c.starter === 'no-folder') return ['U1', 'T1', 'O'];
  if (c.starter === 'nobody') return ['T1', 'T2', 'T3', 'O'];
  const unresolved = c.starter !== 'this-life' && c.starter !== 'in-flight' && (c.kind === 'away' || (c.kind === 'doubt' && !/copy|move/.test(c.next)));
  if (c.starter === 'unanswered' || unresolved) return ['T1', 'T2', 'U1', 'O'];
  return ['T1', 'T2', 'T3', 'O'];
};
const walkLawWords = { M: 'a held record carries no read mark — it is told by its held field alone (主开发 r10832: the reads\' trigger reads the mark on every record, held or not)', H: 'a hold the verdict still gives at the restart (the same whose, folder and reason) keeps its time and its words (主开发 r10783)', K0: 'the cell is the cell it says (its kind after the boot; a launch of this life on its road)', T1: 'never held as another\'s', T2: 'never in its own hub\'s list (unprovenBrowsers)', T3: 'its own door reaches it (a start is not refused browser_held)', U1: 'held (not provable either way)', O: 'a held field names the folder that started it, or none', A1: 'left running', A2: 'no end by this hub', A3: 'its record kept', A4: 'not in the list while healthy', A5: 'held in this hub\'s own list', A6: 'no call of this hub under its name' };
/** ONE CELL BUILT: its folders, its profile, its stand-in process and its planted record — the truth (whose folder started it) by construction */
async function walkSetup(cell, Kmod) {
  const n = ++seq, st = cell.starter, road = cell.road;
  const W = { n, planted: false, proc: null, daemon: null, truth: [], wantRoad: null, launchRoad: null, starterKind: null, starterLaunch: null };
  const label = `Walk ${n} ${road} ${st} ${cell.kind} ${cell.next}`;
  const made = (X) => { fs.mkdirSync(X, { recursive: true }); const k0 = mk(K, X, walkNoEnd); const p = k0.createProfile({ label }, { owner: { kind: 'instance', id: null } }); const id = k0.hubMark().id; flush(); k0.shutdown(); flush(); return { p, id }; };
  if (st === 'copy-start') {   // r10448 M1's cell: the original runs; its copy, judged a copy at the load, starts the profile on the attach road
    const Oc = path.join(ROOT, `wk-o-${n}`), { p: Pc } = made(Oc);   // the original's claim stays held by a live process (this one): it runs
    const Dc = copyOf(Oc, `wk-${n}`);
    const kC = mk(Kmod, Dc, walkOpts('attach', [], null)); let x = null;
    try {
      await kC._facts.probeVersion(); await kC.boot(); W.starterKind = kC.hubMark().kind;
      try { await kC.start(Pc.id); } catch (e) { W.starterLaunch = (e && e.code) || String(e); }
      const r = kC._reg().browsers[Pc.id] || null; W.launchRoad = r ? r.launch || null : null; x = walkIds(r)[0] || null;
    } finally { try { kC.shutdown(); } catch { } flush(); }
    if (x) { walkHold(x); W.proc = { pid: x.pid, alive: () => walkSame(x.pid, x.start), kill: () => walkKill(x.pid, x.start) }; }
    return Object.assign(W, { D: Oc, Dh: Oc, O: Dc, P: Pc, truth: [Dc, fs.realpathSync(Dc)], wantRoad: 'attach' });
  }
  let D, O = null, I = null, P = null, oldReal = null, Oid = null;
  if (cell.kind === 'mine' || cell.kind === 'new') {
    D = path.join(ROOT, `wk-d-${n}`); ({ p: P, id: I } = made(D));
    if (cell.kind === 'new') fs.rmSync(path.join(D, 'browser-env', HM.ID_FILE), { force: true });   // the first start under the mark (a release's folder)
    else await deadClaim(I, D);   // a restart: its claim's holder gone
  } else {
    O = path.join(ROOT, `wk-o-${n}`); ({ p: P, id: I } = made(O));
    if (cell.kind !== 'copy') await deadClaim(I, O);   // a copy at the load: the original's claim stays held by a live process (this one)
    if (cell.kind === 'moved') { oldReal = fs.realpathSync(O); D = path.join(ROOT, `wk-mv-${n}`); }   // renamed below, once the stand-in runs at the old place
    else D = copyOf(O, `wk-${n}`);
    if (cell.kind === 'away') { const f = path.join(O, 'browser-env', HM.ID_FILE); fs.rmSync(f, { force: true }); fs.mkdirSync(f); }   // the old place answers nothing it can read: the away stays unresolved
  }
  if (st === 'another' && !O) { O = path.join(ROOT, `wk-other-${n}`); fs.mkdirSync(path.join(O, 'browser-env'), { recursive: true }); Oid = HM.mintHubId(); }   // another folder, its own id
  const names = st === 'another' ? O : oldReal || D;   // the folder the stand-in's process names (a plain move: the old place, as it named it then)
  const stamp = ['release', 'no-folder', 'unanswered', 'read-late', 'read-lost'].includes(st) ? null : st === 'another' ? (Oid || I) : I;   // this folder's id AT THE TIME (shared under a copy, the doubt, the away)
  let Dh = D;
  if (st !== 'this-life' && st !== 'in-flight') {
    let pid, start;
    if (st === 'nobody') { const t = spawn('true'); await new Promise((r) => t.on('exit', r)); pid = t.pid; start = 1; }   // a number read dead
    else if (road === 'driver') {
      let cfg = path.join(names, 'browser-env', `machine-${P.id}.json`);
      if (st === 'no-folder') cfg = path.join(ROOT, `wk-nofolder-${n}`, `machine-${P.id}.json`);   // row (i): a config under no data folder
      if (st === 'unanswered' || st === 'read-late' || st === 'read-lost') { fs.mkdirSync(walkStore, { recursive: true }); const l = path.join(walkStore, `wk-lnk-${n}`); fs.symlinkSync(path.join(fs.realpathSync(D), 'browser-env'), l); cfg = path.join(l, `machine-${P.id}.json`); }   // row (ii): this folder's config by a path under a storage root (never read)
      const dm = await walkDaemon(cfg); W.daemon = dm; W.proc = dm; pid = dm.pid; start = dm.start;
      fs.writeFileSync(path.join(AB, `vs-${P.id}.json`), JSON.stringify({ pid, start: String(start), version: '0.38.1' }));   // the stand-in driver answers `session info` for it as for its own daemon, and ends it by its number and start (r16406)
      if (st === 'release' && cell.kind === 'new') { await sleep(1100); fs.mkdirSync(path.dirname(cfg), { recursive: true }); fs.writeFileSync(cfg, '{}\n'); }   // r10448 M2's fact: the config rewritten after the daemon started
    } else {
      const sw = st === 'earlier-id' ? (cell.kind === 'mine' ? I : null) : st === 'another' ? stamp : null;   // a hub writes its switch only while its id is its own alone (never in the doubt or the away)
      const out = st === 'no-folder' ? null : path.join(fs.realpathSync(names), 'browser-env', 'attach', `${P.id}.log`);   // row (i) on this road: no file of any data folder
      // 主开发 r11138: a STAMPED starter is this version's launch — it runs in the attach folder of the folder it names; an UNSTAMPED one is a
      // release's, through the vendor's launcher — its working folder its profile's, a helper holding the file (row (i): a bare binary, none)
      const h = await holderOf(P.dir, P.id, out, sw ? [BP.hubMarkArg(sw)] : [], stamp ? { cwd: path.dirname(out) } : { cwd: P.dir, launcher: !!out });
      pid = h.pid; start = h.start; W.proc = { pid, alive: () => walkSame(h.pid, h.start), kill: h.kill };
      if (st === 'unanswered' || st === 'read-late' || st === 'read-lost') { fs.mkdirSync(walkStore, { recursive: true }); Dh = path.join(walkStore, `wk-dlnk-${n}`); fs.symlinkSync(fs.realpathSync(D), Dh); }   // row (ii) on this road: the hub handed its folder by a path under a storage root (its place never read)
    }
    if (oldReal) fs.renameSync(O, D);
    const base = { profileId: P.id, ns: `vs-${P.id}`, state: 'ready', pid, starttime: start, socketDir: null, startedAt: Date.now() - 60e3, mark: P.id, ...(stamp ? { hub: stamp } : {}) };
    walkPlant(D, road === 'attach' ? { ...base, launch: 'attach', browser: { pid, starttime: start, dir: P.dir }, cdpUrl: CDP_STAND_IN } : { ...base, launch: 'driver', cdpUrl: null });
    W.planted = true;
  } else if (oldReal) fs.renameSync(O, D);
  return Object.assign(W, { D, Dh, O, I, P, truth: st === 'another' ? [O, fs.realpathSync(O)] : st === 'no-folder' ? [] : [D, fs.realpathSync(D)], wantRoad: st === 'this-life' || st === 'in-flight' ? road : null });
}
/** ONE CELL WALKED: the hub's load, a launch of this life, the events in order, then each law against the truth built → the observed cell */
async function walkCell(cell, Kmod = K, hooks = {}) {
  const laws = walkLawsOf(cell), t0 = Date.now(), ends = [], kills = [], o = { cell: walkName(cell) };
  const roots0 = walkSPK.snapshot();
  let W = null, k = null;
  try {
    if (cell.starter === 'unanswered' || cell.starter === 'read-late') walkSPK.setRoots([walkStore], {});   // r10783: read-late's read refused at the first load
    W = await walkSetup(cell, Kmod);
    if (typeof hooks.afterSetup === 'function') hooks.afterSetup(W);   // 主开发 r10982 (2): a red copy's held writer from the cell's boot on — its setup's own files land first
    const opts = { ...walkOpts(cell.road, ends, W), ...(hooks.opts || {}) }, ns = `vs-${W.P.id}`;   // 主开发 r11005: a paired green's own bound
    const c0 = laws.includes('A6') ? fake.calls().length : 0;
    k = mk(Kmod, W.Dh, opts);
    if (cell.starter === 'this-life' || cell.starter === 'in-flight') await k._facts.probeVersion();
    await k.boot();
    o.kind0 = k.hubMark().kind;
    if (cell.starter === 'this-life') {
      try { await k.start(W.P.id); o.launch = 'started'; } catch (e) { o.launch = (e && e.code) || String(e); }
      const r0 = k._reg().browsers[W.P.id] || null;
      W.launchRoad = r0 ? r0.launch || null : null; o.stamp0 = r0 ? r0.hub || null : null;
      for (const x of walkIds(r0)) { walkHold(x); kills.push(x); }
    }
    if (cell.starter === 'in-flight') {   // 主开发 r10773 MUST 1: the person answers «a copy» while this life's launch is IN FLIGHT
      const hold = cell.road === 'attach' ? `${W.P.dir}.hold` : path.join(AB, `hold-open-vs-${W.P.id}`);
      fs.mkdirSync(path.dirname(hold), { recursive: true }); fs.writeFileSync(hold, '');
      const pStart = k.start(W.P.id).then(() => 'started', (e) => (e && e.code) || String(e));
      let r0 = null; for (let i = 0; i < 150 && !(r0 = k._reg().browsers[W.P.id]); i++) await sleep(20);
      o.stamp0 = r0 ? r0.hub || null : null;
      const a = await k.answerHubDoubt('copy'); o['answer copy'] = a && a.ok ? 'ok' : (a && a.code) || 'none';
      try { fs.rmSync(hold, { force: true }); } catch { /* gone */ }
      o.launch = await pStart;
      const r1 = k._reg().browsers[W.P.id] || null; W.launchRoad = r1 ? r1.launch || null : null; o.stamp1 = r1 ? r1.hub || null : null; o.idNow = k.hubMark().id;
      for (const x of walkIds(r1)) { walkHold(x); kills.push(x); }
    }
    for (const ev of walkEvents(cell.next).filter((ev, i) => !(cell.starter === 'in-flight' && i === 0 && ev === 'copy'))) {
      if (ev === 'restart') {
        { const r = k._reg().browsers[W.P.id]; o.heldBefore = r && r.held ? { whose: r.held.whose || null, other: r.held.other == null ? null : String(r.held.other), at: r.held.at, why: r.held.why } : null; }   // 主开发 r10783: the hold carried into the restart
        if (cell.starter === 'read-late') walkSPK.setRoots(roots0.roots, roots0);   // r10783: its read ANSWERED at the restart
        if (cell.starter === 'read-lost') walkSPK.setRoots([walkStore], {});   // r10783: its read REFUSED at the restart
        try { k.shutdown(); } catch { } flush(); k = mk(Kmod, W.Dh, opts); await k.boot(); o.kindRestart = k.hubMark().kind;
      }
      else { const a = await k.answerHubDoubt(ev); o[`answer ${ev}`] = a && a.ok ? 'ok' : (a && a.code) || 'none'; }
    }
    const rec = k._reg().browsers[W.P.id] || null;
    for (const x of walkIds(rec)) kills.push(x);
    const held = rec && rec.held ? { whose: rec.held.whose || null, other: rec.held.other == null ? null : String(rec.held.other), at: rec.held.at, why: rec.held.why } : null;
    try { await k.scanAtStart(); } catch { }
    const listed = k.unprovenBrowsers().filter((e) => e && e.label === W.P.label);
    Object.assign(o, { kind: k.hubMark().kind, rec: rec ? { state: rec.state || null, launch: rec.launch || null, hub: rec.hub || null, foreign: rec.foreign || null, held } : null, listed });
    if (W.proc) { o.alive = W.proc.alive(); o.ends = ends.filter((p) => p === W.proc.pid).length; }
    if (laws.includes('A6')) o.calls = callsOfB(W.Dh, ns, c0).map((c) => c.verb);
    if (laws.includes('T3')) {   // the door, last (it may launch): a start of that profile by its own hub
      if (cell.starter === 'nobody') await k._facts.probeVersion();
      try { await k.start(W.P.id); o.door = 'started'; } catch (e) { o.door = (e && e.code) || String(e); }
      for (const x of walkIds(k._reg().browsers[W.P.id])) { walkHold(x); kills.push(x); }
    }
    const law = {
      K0: o.kind0 === walkKindWant(cell) && (!W.wantRoad || W.launchRoad === W.wantRoad) && (!['this-life', 'in-flight'].includes(cell.starter) || o.launch === 'started') && (cell.starter !== 'copy-start' || (W.starterKind === 'copy' && !W.starterLaunch)),
      T1: !held || held.whose !== 'another',
      T2: listed.length === 0,
      T3: o.door !== 'browser_held',
      U1: !!held,
      O: !held || held.other == null || W.truth.includes(held.other),
      H: !(o.heldBefore && held && o.heldBefore.whose === held.whose && o.heldBefore.other === held.other && o.heldBefore.why === held.why) || o.heldBefore.at === held.at,   // 主开发 r10783
      M: !(rec && rec.held) || !rec.foreign,   // 主开发 r10832
      A1: o.alive === true,
      A2: o.ends === 0,
      A3: !W.planted || !!rec,
      A4: listed.length === 0,
      A5: !rec || !!held,
      A6: Array.isArray(o.calls) && o.calls.length === 0,
    };
    o.fails = ['K0', ...laws].filter((l) => !law[l]);
    o.hBoth = laws.includes('H') && !!(o.heldBefore && held && o.heldBefore.whose === held.whose && o.heldBefore.other === held.other && o.heldBefore.why === held.why);   // 主开发 r10783: where law H bites
  } catch (e) { o.threw = String((e && e.stack) || e).slice(0, 600); o.fails = ['X']; }
  finally {
    try { if (k) k.shutdown(); } catch { } flush();
    try { if (W && W.proc) W.proc.kill(); } catch { }
    for (const x of kills) walkKill(x.pid, x.start);
    walkSPK.setRoots(roots0.roots, roots0);
  }
  o.ms = Date.now() - t0;
  return o;
}
const walkOk = (cell, o) => {
  const good = ok(o.fails.length === 0, `主开发 r10631 THE WALK ${o.cell} — ${walkTruthWord(cell)}: ${['K0', ...walkLawsOf(cell)].join(' ')}`, o.fails.length ? { fails: o.fails.map((l) => `${l} ${walkLawWords[l] || 'the cell threw'}`), kind: o.kind0, rec: o.rec, door: o.door, threw: o.threw } : undefined);
  if (!good) console.error(`      the cell whole: ${JSON.stringify(o)}`);
  return good;
};
// THE TABLE: every combination, each built or collapsed BY NAME (its reason printed, never silent). The answers exist only in the doubt.
const walkStarters = ['this-life', 'in-flight', 'earlier-id', 'release', 'another', 'copy-start', 'nobody', 'no-folder', 'unanswered', 'read-late', 'read-lost'];   // 主开发 r10773: in-flight = this life's launch HELD OPEN across the answer
// 主开发 r10783: THE EVIDENCE DIFFERS BETWEEN THE TWO LOADS — this folder's earlier life, unstamped, its path read by a path under a storage
// root: read-late's read REFUSED at the first load and ANSWERED at the restart (the person's own browser comes back), read-lost's ANSWERED
// at the first load and REFUSED at the restart (what the first load proved stays proven: its stamp, written then)
const FLIP = (c) => c.starter === 'read-late' || c.starter === 'read-lost';
const walkKinds = ['mine', 'new', 'copy', 'doubt', 'away', 'moved'];
const walkNexts = (kind) => (kind === 'doubt' ? ['load', 'restart', 'copy', 'move', 'copy+restart', 'move+restart'] : ['load', 'restart']);
const walkAll = ['driver', 'attach'].flatMap((road) => walkStarters.flatMap((starter) => walkKinds.flatMap((kind) => walkNexts(kind).map((next) => ({ road, starter, kind, next })))));
// 主开发 r10773: EVERY COLLAPSE RULE NAMES THE PRODUCT FUNCTION BOTH ITS CELLS PASS THROUGH (its third field, printed); a pair that passes
// through different functions is no rule: its cells are built (the readers' rows under a copy and after the answer «a copy», for one)
const RO = (c) => c.starter === 'no-folder' || c.starter === 'unanswered';
const walkRules = [
  [(c) => c.starter === 'copy-start' && c.road === 'driver', 'a copy\'s launch seen by its original, on the driver road: that Chrome runs under its live daemon, and the start scan never lists a Chrome with a daemon above it — the attach road holds the cell', 'scanAtStart (browser-keeper.js)'],
  [(c) => c.starter === 'copy-start' && !(c.kind === 'mine' && c.next === 'restart'), 'a copy\'s launch seen by its original: the original runs («mine») while its copy is judged a copy at the load, and the ORIGINAL\'s next start reads the copy\'s browser — one cell, r10448 M1\'s', 'hubVerdict (hub-mark.js) at the copy\'s load; scanAtStart at the original\'s'],
  [(c) => c.starter === 'in-flight' && c.kind !== 'doubt', 'a launch in flight ACROSS AN ANSWER needs the doubt (an answer exists only there); elsewhere it is the this-life row of that kind', 'noteHandStart (browser-keeper.js): the stamp at the hand'],
  [(c) => c.starter === 'in-flight' && !/^copy/.test(c.next), 'in the doubt with no answer, or the answer «mine» (the id kept), a launch in flight lands with the id it started with — the this-life·doubt row', 'noteHandStart (browser-keeper.js): the stamp at the hand'],
  [(c) => RO(c) && (c.kind === 'new' || c.kind === 'moved'), 'a readers\' row in a NEW or plainly MOVED folder: the hub is «mine» from its load — the mine·load row', 'proveRecords({ load }) → recordProof (hub-mark.js), the settled branch (at every load a hold carried in is judged again, 主开发 r10783)'],
  [(c) => RO(c) && (c.kind === 'away' || (c.kind === 'doubt' && (c.next === 'load' || c.next === 'restart'))), 'a readers\' row under the away or the doubt before an answer: held pending before any read — the release row of that kind', 'proveRecords({ load }) → recordProof (hub-mark.js): unsettled ⇒ pending (at every load a hold carried in is judged again, 主开发 r10783)'],
  [(c) => RO(c) && c.kind === 'doubt' && c.next.startsWith('move'), 'a readers\' row after the answer «mine»: proven again under «mine» — the mine·load row', 'stageAnswer → recordProof (settled) → applyStaged at its landing; at the restart proveRecords({ load }) → recordProof (at every load a hold carried in is judged again, 主开发 r10783)'],
  [(c) => RO(c) && c.kind === 'doubt' && c.next === 'copy+restart', 'a readers\' row after «a copy» and a restart: the prior id kept, the same function — the doubt·copy row', 'proveRecords({ load }) → recordProof → copyFactsProof (at every load a hold carried in is judged again, 主开发 r10783)'],
  [(c) => RO(c) && c.next === 'restart', 'a readers\' row at the next load: the same record, the same function — the load row of that kind', 'proveRecords({ load }) → recordProof (at every load a hold carried in is judged again, 主开发 r10783)'],
  // 主开发 r10783: THE EVIDENCE-FLIP ROWS are built where the two loads' evidence differs: «mine» and a copy at a restart, the doubt's answers then
  // a restart (both roads); the rest of their table is one of these three, each naming the function both its cells pass through
  [(c) => FLIP(c) && !/restart/.test(c.next), 'one load, or an answer with no restart: the evidence cannot differ between loads — read-late is the unanswered row of that kind, read-lost the same record with its read answered', 'proveRecords({ load }) → recordProof (that load\'s facts)'],
  [(c) => FLIP(c) && (c.kind === 'new' || c.kind === 'moved'), 'a NEW or plainly MOVED folder is «mine» from its load — the mine·restart row of that starter', 'proveRecords({ load }) → recordProof (settled)' + ' (at every load a hold carried in is judged again, 主开发 r10783)'],
  [(c) => FLIP(c) && (c.kind === 'away' || (c.kind === 'doubt' && c.next === 'restart')), 'the away, or the doubt with no answer before the restart: held pending at both loads, no read ever asked — the release row of that kind', 'proveRecords({ load }) → recordProof (hub-mark.js): unsettled ⇒ pending' + ' (at every load a hold carried in is judged again, 主开发 r10783)'],
  [(c) => c.starter === 'this-life' && (c.kind === 'new' || c.kind === 'moved'), 'a launch of this life in a NEW or a plainly MOVED folder is the «mine» row: the load makes the hub «mine» before anything is launched', 'judgeHub / settleAway → moveHere (browser-keeper.js)'],
  [(c) => c.starter === 'this-life' && (c.kind === 'doubt' || c.kind === 'away') && c.next === 'restart', 'after a restart with no answer this life\'s launch IS an earlier life\'s record (stamped with the shared id, naming this folder): the earlier-id row of the same kind at the load', 'proveRecords({ load }) → recordProof'],
  [(c) => c.starter === 'earlier-id' && c.kind === 'new', '«new» is a folder that never held an id: no record of it carries this folder\'s id (a record stamped with an id this folder never held is the another·new row)', 'hubVerdict (hub-mark.js)'],
  [(c) => c.starter === 'earlier-id' && c.kind === 'moved', 'stamped with this id, a record of a plainly moved folder is proven by its stamp exactly as under «mine» (the earlier-id·mine row)', 'recordProof (hub-mark.js): stamped with this hub'],
  [(c) => c.starter === 'another' && c.kind === 'moved', 'a plainly moved folder is «mine» from its load: another folder\'s record there is the another·mine row', 'recordProof (hub-mark.js) under «mine»'],
  [(c) => c.starter === 'another' && c.kind === 'doubt' && c.next.startsWith('move'), 'the answer «mine» says this folder MOVED from O: a process naming O is then this folder\'s own earlier life at its old place, never another folder\'s — the person\'s word is the truth the leg builds (the earlier-id·doubt·move row)', 'stageAnswer → recordProof (settled) → applyStaged at its landing'],
  [(c) => c.starter === 'nobody' && c.next !== 'load', 'nothing alive: a restart or an answer reads the same dead record again — the load row', 'recordProof (hub-mark.js): its first line (nothing alive)'],
  [(c) => c.starter === 'nobody' && (c.kind === 'new' || c.kind === 'moved'), 'a dead record under «new» or a plain move is the «mine» row: the hub is «mine» after its load and nothing alive is proven', 'recordProof (hub-mark.js): its first line (nothing alive)'],
  [(c) => c.kind === 'doubt' && c.next === 'restart' && ['earlier-id', 'release', 'another'].includes(c.starter), 'the doubt again: a record an earlier life left is held pending at EVERY load until the person answers — the load row', 'proveRecords({ load }) → recordProof (hub-mark.js): unsettled ⇒ pending (at every load a hold carried in is judged again, 主开发 r10783)'],
  [(c) => c.kind === 'doubt' && c.next === 'move+restart' && ['earlier-id', 'release'].includes(c.starter), 'after «mine» the hub is «mine» with the same id and its claim here: the restart reads a record stamped with this id — the earlier-id·mine row', 'proveRecords({ load }) → recordProof (settled: by the stamp the proof at the answer wrote)'],
  [(c) => c.next === 'restart' && ['mine', 'new', 'away', 'moved'].includes(c.kind) && ['earlier-id', 'release', 'another'].includes(c.starter), 'a restart reads the record again by the one verdict: what the load proved by the stamp written then, what it held judged again over the same facts (a «new» folder is «mine» from its first load, a move is proven once, the away stays unresolved) — the load row', 'proveRecords({ load }) → recordProof (at every load a hold carried in is judged again, 主开发 r10783)'],
  [(c) => c.starter === 'earlier-id' && c.kind === 'copy' && c.next === 'restart', 'the copy restarts «mine», the id it shared kept as prior in its id file: what its load proved it reads by the stamp written then, what it held (the limit\'s, on the driver road) it judges again by the same function — the load row', 'proveRecords({ load }) → recordProof (copyFactsProof; or the stamp its load wrote) (at every load a hold carried in is judged again, 主开发 r10783)'],
];
const walkCollapsed = new Map(), walkPlan = [], walkAnswerCells = [];   // 主开发 r11005: the walk's answer cells, a leg of the staged answer's table
for (const c of walkAll) { const r = walkRules.find(([when]) => when(c)); if (!r) { walkPlan.push(c); continue; } const key = `${r[1]} [both cells pass through: ${r[2]}]`; if (!walkCollapsed.has(key)) walkCollapsed.set(key, []); walkCollapsed.get(key).push(walkName(c)); }
// 主开发 r11217 (d): the proof's environment reads ON THIS PROCESS, counted from the walk's start (a /proc/<pid>/environ read while the one
// verdict runs — every caller reaches it through hub-mark's recordProof)
const proofCalls = { n: 0, env: 0, inside: 0 };
{ const realRP = HM.recordProof, realRFS = fs.readFileSync;
  HM.recordProof = function (...a) { proofCalls.n++; proofCalls.inside++; try { return realRP.apply(this, a); } finally { proofCalls.inside--; } };
  fs.readFileSync = function (f, ...a) { if (proofCalls.inside > 0 && /^\/proc\/\d+\/environ$/.test(String(f))) proofCalls.env++; return realRFS.call(this, f, ...a); }; }
await hmBlock('THE WALK, the proof table as data (r10631 (2))', async () => {
  const t0 = Date.now(), nCollapsed = [...walkCollapsed.values()].reduce((s, l) => s + l.length, 0);
  console.log(`  · 主开发 r10631 THE WALK — the table: ${walkAll.length} cells (2 roads × ${walkStarters.length} starters × ${walkKinds.length} kinds × what comes next; the answers «a copy» / «mine» exist only in the doubt): ${walkPlan.length} built, ${nCollapsed} collapsed by name`);
  console.log(`  · the laws, each judged against the truth the cell built: ${Object.entries(walkLawWords).map(([l, w]) => `${l} ${w}`).join(' · ')}`);
  for (const [why, names] of walkCollapsed) console.log(`  · walk, ${names.length} cell(s) collapsed by name — ${why}: ${names.join(', ')}`);
  const walkLimit = walkPlan.filter(walkLimitClass);
  console.log(`  · walk, THE LIMIT's NAMED CLASS (主开发 r10639): ${walkLimit.length} cell(s) whose truth is «this folder's hub started it» and whose evidence equals THE LIMIT's — judged by the third predicate, the first narrowed by name: ${walkLimit.map(walkName).join(', ')}`);
  let judged = 0, red = 0; const hJudged = [], hBoth = [];
  walkAnswerCells.length = 0;
  for (const c of walkPlan) { const o = await walkCell(c); judged++; if (!walkOk(c, o)) red++; if (walkLawsOf(c).includes('H')) hJudged.push(walkName(c)); if (o.hBoth) hBoth.push(walkName(c)); if (c.kind === 'doubt' && /copy|move/.test(c.next)) walkAnswerCells.push({ cell: walkName(c), green: o.fails.length === 0 }); }
  // 主开发 r10783 LAW H's READING: judged in every cell with a restart; it BITES where a hold stood on both sides of the restart with the same
  // whose, folder and reason — those cells named, and their count never 0 (a law judged only where it cannot fail is no reading)
  console.log(`  · 主开发 r10783 LAW H: judged in ${hJudged.length} cells with a restart; a hold stood on both sides (the same whose, folder and reason) in ${hBoth.length}, its time and words kept in each that is green: ${hBoth.join(', ')}`);
  ok(hBoth.length > 0, `主开发 r10783 LAW H is judged where it can bite: ${hBoth.length} cell(s) carry the same hold across a restart`, { hJudged: hJudged.length, hBoth });
  const byRoad = (r) => walkPlan.filter((c) => c.road === r).length;
  console.log(`  · 主开发 r10631 THE WALK: ${judged} cells built and judged (driver ${byRoad('driver')}, attach ${byRoad('attach')}), ${red} red, ${nCollapsed} collapsed by name — ${Math.round((Date.now() - t0) / 1000)} s`);
  ok(judged === walkPlan.length && walkPlan.length + nCollapsed === walkAll.length && walkPlan.length <= 120 && walkRules.every((r) => typeof r[2] === 'string' && r[2].length > 0), `主开发 r10631 / r10773 THE WALK, THE TABLE AS DATA: every cell of the table built and judged, or collapsed by name with its reason and THE PRODUCT FUNCTION both its cells pass through (printed above) — ${walkPlan.length} built of ${walkAll.length}, never more than 120`, { judged, planned: walkPlan.length, all: walkAll.length, collapsed: nCollapsed });
  // RED (a), THIS TIP's MUST: the own-hand restamp at «copy» removed — a browser this hub started on the attach road DURING the doubt keeps the
  // shared id after «a copy», and at the next restart it is SET ASIDE, its own door refused (the must's harm; its words since r10639: «not proven»)
  const walkNoHand = MU.load('src/server/browser-keeper.js', anchored(anchored(kSrc, "    if (!atLoad && old && old !== s.id) for (const rec of Object.values(reg.browsers)) if (rec && rec.hub === old && !rec.held && byOwnHand(rec)) { rec.hub = s.id; delete rec.foreign; }   // the own hand, to its end: a launch since the staging", '    /* RED: the own hand at the step cut */', 'the own hand at the step'), "    for (const rec of Object.values(reg.browsers)) if (answer === 'copy' && rec && rec.hub === old && !rec.held && byOwnHand(rec)) records[rec.profileId] = { pid: rec.pid, start: rec.starttime == null ? null : String(rec.starttime), hub: id, held: null };   // the own hand (r10631 (1)): this life's launches take the answer's id", '      /* RED (主开发 r10631 THE WALK): the own-hand restamp line removed */', 'the own-hand restamp at «copy»'), 'walk-no-hand');
  // 主开发 r10773: on the DRIVER road — the attach road's same file now tells this folder's own earlier life apart at the restart (the one
  // verdict), so the forgotten restamp's harm stands where a config path cannot tell: the driver road
  const Ra = await walkCell({ road: 'driver', starter: 'this-life', kind: 'doubt', next: 'copy+restart' }, walkNoHand);
  // 主开发 r10757: the cut line's harm is ONE law — the person's own browser set aside and its door refused (T3) — with T1 HELD: since r10639
  // the restarted copy tells a record stamped with the id it shared by its own process facts, so its words say «not proven», never another's.
  // A control that names its one law turns red again if a later change moves the harm
  ok(Ra.fails.includes('T3') && !Ra.fails.includes('T1') && !Ra.fails.includes('K0') && !Ra.fails.includes('X'), 'RED (a), this tip\'s must (主开发 r10631 / r10757): the own-hand restamp line removed — the walk\'s cell driver·this-life·doubt·copy+restart: T3 red (the person\'s own browser set aside at the restart, its door refused: browser_held) with T1 held (its words «not proven», never another\'s: r10639)', Ra);
  // RED (b), r10448 M1: the load-copy's own id undone (the switch written for «mine» and «new» only) — the copy's attach-road browser carries the
  // mark and no id, and its ORIGINAL's next start lists it for an End
  const walkSettledOnly = MU.load('src/server/browser-keeper.js', anchored(kSrc, 'HMK.ownIdKind(hub.kind) && HMK.isHubId(hub.id) ? hub.id : null);', 'HMK.settledKind(hub.kind) && HMK.isHubId(hub.id) ? hub.id : null);   /* RED (主开发 r10631 THE WALK): the switch for mine and new only */', 'the id its own alone'), 'walk-m1');
  const Rb = await walkCell({ road: 'attach', starter: 'copy-start', kind: 'mine', next: 'restart' }, walkSettledOnly);
  ok(Rb.fails.includes('A4') && !Rb.fails.includes('K0') && !Rb.fails.includes('X'), 'RED (b), r10448 M1 (the load-copy writing its own id undone) — the walk\'s cell attach·copy-start·mine·restart: the copy\'s healthy browser is listed in its original\'s sight (A4 red)', Rb);
  // RED (c), r10448 M2: the time clause restored (the update scene's red, on the walk's cell) — the release's daemon, its config rewritten after
  // it started, is no longer this folder's at the update: the own browser held
  const walkTimeFile = MU.write('src/hub-mark.js', anchored(hmSrc, "    if (here === true) return { own: true, stamp: true, why: 'its daemon — its number",
    "    if (here === true && (() => { try { const fs0 = require('fs'); const ct = fs0.statSync(cfg).ctimeMs; const bt = Number((/^btime (\\d+)/m.exec(fs0.readFileSync('/proc/stat', 'utf8')) || [])[1]) * 1000; return bt > 0 && ct <= bt + Number(r.starttime) * 10 + 1000; } catch { return false; } })()) return { own: true, stamp: true,   /* RED (主开发 r10631 THE WALK): the time clause restored */ why: 'its daemon — its number",
    'the driver road\'s proof'), 'walk-time-clause');
  const walkTimeK = MU.load('src/server/browser-keeper.js', anchored(kSrc, "const HMK = require('../hub-mark.js')", `const HMK = require(${JSON.stringify(walkTimeFile)})`, 'the keeper asks the one mark'), 'walk-time');
  const Rc = await walkCell({ road: 'driver', starter: 'release', kind: 'new', next: 'load' }, walkTimeK);
  ok((Rc.fails.includes('T1') || Rc.fails.includes('T3')) && !Rc.fails.includes('K0') && !Rc.fails.includes('X'), 'RED (c), r10448 M2 (the time clause restored) — the walk\'s cell driver·release·new·load: the release\'s own browser is held at the update (T1 / T3 red)', Rc);
  // RED (d), r10773 MUST 1: THIS TIP's note (the identity noted, no stamp at the hand) — a launch in flight across «a copy» lands with the shared
  // id: the same run's own hub does not own it, and at the restart it is held «not proven», its door refused (T3) with T1 held
  const walkNoStamp = MU.load('src/server/browser-keeper.js', anchored(kSrc, '  const noteHandStart = (rec) => { if (rec && rec.profileId && Number.isInteger(rec.pid)) { handStarts.set(rec.profileId, { pid: rec.pid, start: rec.starttime == null ? null : String(rec.starttime) }); if (hub.id) { rec.hub = hub.id; delete rec.foreign; } stagedJoin(rec); } };', '  const noteHandStart = (rec) => { if (rec && rec.profileId && Number.isInteger(rec.pid)) { handStarts.set(rec.profileId, { pid: rec.pid, start: rec.starttime == null ? null : String(rec.starttime) }); stagedJoin(rec); } };   /* RED (主开发 r10773 THE WALK): no stamp at the hand */', 'the stamp at the hand'), 'walk-no-stamp');
  const Rd = await walkCell({ road: 'driver', starter: 'in-flight', kind: 'doubt', next: 'copy+restart' }, walkNoStamp);
  ok(Rd.fails.includes('T3') && !Rd.fails.includes('T1') && !Rd.fails.includes('K0') && !Rd.fails.includes('X'), 'RED (d), r10773 MUST 1 (the note without the stamp at the hand, as the tip before stood) — the walk\'s cell driver·in-flight·doubt·copy+restart: T3 red (the launch in flight across «a copy» kept the shared id; at the restart it is set aside, its door refused) with T1 held (its words «not proven»)', Rd);
  // RED (e), 主开发 r10783: THE OLD HELD BRANCH — a live hold kept at the load, never judged again: read-late's hold (its read refused at the
  // first load) stands at the restart though the same file now proves it — the person's own browser held, its door refused (T3) with T1 held
  const walkHeldBranch = MU.load('src/server/browser-keeper.js', anchored(kSrc, '          if (!read || underPersonsEnd(rec) || !(load || (readsOver && heldReading.has(rec.profileId)))) continue;', '          continue;   /* RED (主开发 r10783): the old held branch — a live hold kept, never judged again */', 'the load judges every live hold again'), 'walk-held-branch');
  const Re = await walkCell({ road: 'attach', starter: 'read-late', kind: 'mine', next: 'restart' }, walkHeldBranch);
  ok(Re.fails.includes('T3') && !Re.fails.includes('T1') && !Re.fails.includes('K0') && !Re.fails.includes('X'), 'RED (e), 主开发 r10783 (the old held branch) — the walk\'s cell attach·read-late·mine·restart: T3 red (a read not answered once keeps the person\'s own browser held at the restart, its door refused, though the same file proves it) with T1 held', Re);
  // RED (f), 主开发 r10783: A PROOF's STAMP NOT BELIEVED — a stamped record judged by its facts again at a later load: read-lost's record (its read
  // answered at the first load, refused at the restart) is taken back — held «not proven», its door refused (T3) with T1 held
  const walkNoStampTrust = MU.write('src/hub-mark.js', anchored(hmSrc, "  if (isHubId(r.hub) && kind !== 'away') return { own: true, stamp: false, why: 'stamped with this hub' };", "  /* RED (主开发 r10783): a stamp is not believed — the record is judged by its facts again */", 'a stamped record stays proven by its stamp'), 'walk-no-stamp-trust');
  const walkNoStampTrustK = MU.load('src/server/browser-keeper.js', anchored(kSrc, "const HMK = require('../hub-mark.js')", `const HMK = require(${JSON.stringify(walkNoStampTrust)})`, 'the keeper asks the one mark'), 'walk-no-stamp-trust-k');
  const Rf = await walkCell({ road: 'attach', starter: 'read-lost', kind: 'mine', next: 'restart' }, walkNoStampTrustK);
  ok(Rf.fails.includes('T3') && !Rf.fails.includes('T1') && !Rf.fails.includes('K0') && !Rf.fails.includes('X'), 'RED (f), 主开发 r10783 (a proof\'s stamp not believed) — the walk\'s cell attach·read-lost·mine·restart: T3 red (what the first load proved is taken back by a read not answered at the restart) with T1 held', Rf);
  // RED (g), 主开发 r10773 (the reads' close asks the one verdict, told the reads are over; r10448 M2's road, the close's own line, is gone):
  // the close NOT TOLD — a record still waiting for its read at the close is neither proven nor held: no identity of it is acted on for the
  // rest of the run and no row says it (U1 red), never another's (T1 held)
  const walkCloseUntold = MU.load('src/server/browser-keeper.js', anchored(kSrc, '      proveRecords({ readsOver: true });\n', '      proveRecords();   /* RED (主开发 r10773): the close not told the reads are over */\n', 'the close asks the verdict, told the reads are over'), 'walk-close-untold');
  const Rg = await walkCell({ road: 'attach', starter: 'unanswered', kind: 'mine', next: 'load' }, walkCloseUntold);
  ok(Rg.fails.includes('U1') && !Rg.fails.includes('T1') && !Rg.fails.includes('K0') && !Rg.fails.includes('X'), 'RED (g), 主开发 r10773 (the reads\' close not told the reads are over; r10448 M2\'s road gone) — the walk\'s cell attach·unanswered·mine·load: a record still waiting for its read is neither proven nor held (U1 red), never another\'s (T1 held)', Rg);
  // RED (h), 主开发 r10832: the line that clears a held record's path mark CUT — one reader of that mark remains (the reads' trigger reads it on
  // every record, held or not: a reads pass for nothing at every proveRecords and every later load, the mark written with the hold). The
  // record still waiting for its read at the close is held «not proven» (U1, T1 hold) and carries the mark (M red)
  const walkMarkKept = MU.load('src/server/browser-keeper.js', anchored(kSrc, '      delete rec.foreign;   // 主开发 r10448 M2: a set-aside record is told by its held field alone — a path mark left on it was held again «not read» by the path reads\' close, losing whose it is\n', '', 'the held record\'s path mark'), 'walk-mark-kept');
  const Rh = await walkCell({ road: 'attach', starter: 'unanswered', kind: 'mine', next: 'load' }, walkMarkKept);
  ok(Rh.fails.includes('M') && !Rh.fails.includes('U1') && !Rh.fails.includes('T1') && !Rh.fails.includes('K0') && !Rh.fails.includes('X'), 'RED (h), 主开发 r10832 (the line clearing a held record\'s path mark cut) — the walk\'s cell attach·unanswered·mine·load: held «not proven» (U1, T1 held) and carrying the read mark the reads\' trigger reads (M red)', Rh);

  // ── 主开发 r10876 / r10879 / r10882: AN ANSWER OF THE PERSON IS ACKNOWLEDGED ONLY WHEN IT IS ON DISK — the staged answer's legs ──────
  // A HELD WRITER (this process): the registry's change queued here, its landings unanswered — a stop while held leaves the disk as it
  // stood. landOnly(): the queued change written, its steps never run (a stop right after the landing); stepNow(): its steps run, their
  // own write still held (a stop inside or after the step); release(): both handed to the real writer
  const isRegFile = (f) => path.basename(String(f)) === 'browser-profiles.json';
  const holdWriter = () => {
    const W0 = SW.storeWriter(), keep = { dirty: W0.dirty, durable: W0.durable, afterLanding: W0.afterLanding, stats: W0.stats };
    flush();
    const q = { dirty: new Map(), lands: [] };
    W0.dirty = function (f, o) { if (isRegFile(f)) { q.dirty.set(f, o); return undefined; } return keep.dirty.call(this, f, o); };
    W0.durable = function (f, o) { if (isRegFile(f)) return new Promise(() => { }); return keep.durable.call(this, f, o); };
    W0.afterLanding = function (f, step, o = {}) {
      if (!isRegFile(f)) return keep.afterLanding.call(this, f, step, o);
      return new Promise((resolve) => {
        let done = false; const ms = Number.isFinite(o.timeoutMs) && o.timeoutMs > 0 ? o.timeoutMs : null;
        const t = ms ? setTimeout(() => { if (!done) { done = true; resolve({ landed: false }); } }, ms) : null;
        q.lands.push({ f, step, o, settle: (v) => { if (t) clearTimeout(t); if (!done) { done = true; resolve(v); } } });
      });
    };
    const landQueued = () => { for (const [f, o] of q.dirty) keep.dirty.call(W0, f, o); q.dirty.clear(); flush(); };
    return {
      q,
      landOnly: () => landQueued(),
      stepNow: (n = Infinity) => { for (const l of q.lands.splice(0, n)) { let v = null; try { v = l.step(); } catch { v = { state: 'threw' }; } l.settle({ landed: true, value: v }); } },
      release: () => { Object.assign(W0, keep); landQueued(); for (const l of q.lands.splice(0)) keep.afterLanding.call(W0, l.f, l.step, { ...l.o, timeoutMs: null }).then(l.settle); },
      restore: () => { Object.assign(W0, keep); },
      // 主开发 r11074 T3: THE STORE REFUSES the registry's write — the writer's count of its failed writes grows (stats().failures), as a
      // refused write leaves it; the write stays owed (held here), as the writer keeps a refused one owed and tries it again
      refuse: () => { const base = keep.stats; W0.stats = function () { return (base.call(W0) || []).map((r) => (r && isRegFile(r.file) ? { ...r, failures: (r.failures || 0) + 1 } : r)); }; },
    };
  };
  const ANSWER_MS = 1500;   // the legs' own bound (answerBoundMs), never the product's 15 s
  const answerScene = async (Kmod = K, extra = {}, kind = 'doubt') => {   // 主开发 r11074 T4: the away too (the walk's own away cell)
    const W = await walkSetup({ road: 'attach', starter: 'read-lost', kind, next: 'load' }, Kmod), ends = [];
    const told = { n: 0 }, opts = { ...walkOpts('attach', ends, W), answerBoundMs: ANSWER_MS, broadcast: (m) => { if (m && m.type === 'browser-profiles-updated') told.n++; }, ...extra };
    const k = mk(Kmod, W.Dh, opts); await k.boot();
    return { W, ends, opts, k, kind0: k.hubMark().kind, id0: k.hubMark().id, make: (M) => mk(M, W.Dh, opts), casts: () => told.n };
  };
  const sceneEnd = (S, ...more) => {
    for (const k of [S.k, ...more]) { try { if (k) { for (const x of walkIds(k._reg().browsers[S.W.P.id])) walkKill(x.pid, x.start); k.shutdown(); } } catch { } }
    flush(); try { if (S.W.proc) S.W.proc.kill(); } catch { }
  };
  // 主开发 r10908 / r10910 (1): EVERY WAIT OF THESE LEGS ENDS ON ITS FACT under ONE named bound — a staged answer (a new token in the
  // registry), a browser read ended — and a scene whose fact did not come is NOT FORMED by name (below), never judged
  const LEG_LOOK_MS = 3000;
  let waitsRanOut = 0, waitsSeen = { objs: null, n: 0 };   // 主开发 r11042 (3): a NOT FORMED line names a bound only where a wait ran out
  const untilFact = async (fact, ms = LEG_LOOK_MS) => { const end = Date.now() + ms; for (;;) { const v = fact(); if (v) return v; if (Date.now() >= end) { waitsRanOut++; return null; } await sleep(10); } };
  const stagedOf = (k, prev = null) => untilFact(() => { const st = k._reg().hubAnswer; return st && st.token !== prev ? st : null; });
  const formedOr = (name, ...os) => {
    if (!(waitsSeen.objs && waitsSeen.objs.length === os.length && os.every((o, i) => o === waitsSeen.objs[i]))) { waitsSeen = { objs: os, n: waitsRanOut }; waitsRanOut = 0; }   // the waits of THESE scenes
    const nf = os.filter((o) => !o || !o.formed);
    if (nf.length) ok(false, `NOT FORMED: ${name} — the scene is not the scene it says (what it read is below); nothing is judged of a scene that was not built — ${waitsSeen.n ? `a wait for its fact ran out at LEG_LOOK_MS (${LEG_LOOK_MS} ms), ${waitsSeen.n} time(s)` : 'no wait ran out: it read what the scene\'s own steps left, as it stood'}`, nf);
    return !nf.length;
  };
  const doorOf = async (k, id) => { try { await k.start(id); return 'started'; } catch (e) { return (e && e.code) || String(e); } };
  const recOf = (k, S) => { const r = k._reg().browsers[S.W.P.id] || null; return r ? { hub: r.hub || null, held: r.held ? r.held.whose : null, state: r.state || null, pid: r.pid || (r.held && r.held.pid) || null } : null; };
  // (a) A STAGED ANSWER IS SEEN BY NO DOOR: while it waits for its landing (a held writer), the hub reads «the doubt», the record stays held
  // «pending» and unstamped, a start is refused browser_held; at the bound the person reads «not taken yet» and the doubt stands
  const legA = async (Kmod) => {
    const S = await answerScene(Kmod), H = holdWriter(); let o = { kind0: S.kind0 };
    try {
      const p = S.k.answerHubDoubt('move');
      const st = await stagedOf(S.k);
      o = { ...o, staged: !!st, formed: !!st, kind: S.k.hubMark().kind, rec: recOf(S.k, S), door: await doorOf(S.k, S.W.P.id) };
      const r = await p; o.reply = r ? (r.ok ? 'ok' : r.code) : null; o.kindAfter = S.k.hubMark().kind; o.recAfter = recOf(S.k, S);
    } finally { H.restore(); sceneEnd(S); }
    return o;
  };
  const greenA = (o) => o.kind0 === 'doubt' && o.staged && o.kind === 'doubt' && !!o.rec && o.rec.held === 'pending' && !o.rec.hub && o.door === 'browser_held' && o.reply === 'answer_not_written' && o.kindAfter === 'doubt' && !!o.recAfter && o.recAfter.held === 'pending';
  const A0 = await legA(K);
  if (formedOr('(a)', A0)) ok(greenA(A0), '主开发 r10882 (a) A STAGED ANSWER IS SEEN BY NO DOOR — the answer «move» staged, its landing held: the hub reads «the doubt», the record stays held «pending» and unstamped, its start refused browser_held; at the bound the person reads «Not taken yet … being written» and the doubt stands as it stood', A0);
  const leakMut = MU.load('src/server/browser-keeper.js', anchored(kSrc, '    reg.hubAnswer = { token, answer, id, prior, here: hub.here,', '    hub.kind = \'mine\';   /* RED (主开发 r10882 (a)): the staged answer seen by the doors */\n    reg.hubAnswer = { token, answer, id, prior, here: hub.here,', 'the staged answer, not in force'), 'answer-leak');
  const A1 = await legA(leakMut);
  if (formedOr('RED (a)', A1)) ok(!greenA(A1) && A1.staged && A1.kind === 'mine', 'RED (a): the staging that puts the answer in force before its landing — the doors read «mine» while the answer is only staged; the (a) leg is red on it', A1);
  // (a), its readers by census: a staged answer is read by the keeper's answer alone (its staging, its step, a start's completion, the
  // read that finds it) — every other reader of the registry never names it, so reads the doubt as it stood
  const srcTexts = {};
  { const walkDir = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const r = `${d}/${e.name}`; if (e.isDirectory()) walkDir(r); else if (/\.(m?js)$/.test(e.name)) srcTexts[r] = fs.readFileSync(path.join(REPO, r), 'utf8'); } }; walkDir('src'); }
  const answerReaders = (texts) => {
    // 主开发 r10982 (1): the registry's FIELD, word-bounded — hubAnswerWord (the For-you row's words for an agent's answer) is no read of it
    const files = Object.keys(texts).filter((f) => /\bhubAnswer\b/.test(texts[f])).sort(), fns = new Set(); let fn = null;
    for (const l of (texts['src/server/browser-keeper.js'] || '').split('\n')) { const m = /^  (?:async )?function ([A-Za-z0-9_$]+)\(/.exec(l); if (m) fn = m[1]; if (/\bhubAnswer\b/.test(l) && !/^\s*\/\//.test(l)) fns.add(fn); }
    return { files, fns: [...fns].sort() };
  };
  const AR = answerReaders(srcTexts);
  ok(JSON.stringify(AR.files) === JSON.stringify(['src/browser-profiles.js', 'src/server/browser-keeper.js']) && JSON.stringify(AR.fns) === JSON.stringify(['applyStaged', 'applyStagedNow', 'completeStagedAtLoad', 'loadFrom', 'stageAnswer', 'stagedJoin']), '主开发 r10882 (a) THE READERS OF A STAGED ANSWER, by census over src/: the registry\'s shape (browser-profiles.js) and the keeper\'s answer alone — its staging, its step into force (applyStaged and its body applyStagedNow: the step\'s own catch around it, 主开发 r11074 T2), a start\'s completion, the read that finds it and the launch that joins it (R7, r11005)', AR);
  const ARp = answerReaders({ ...srcTexts, 'src/server/browser-keeper.js': anchored(kSrc, '  function releaseHeldRecord(rec) {', '  function zzPeek() { return reg.hubAnswer; }\n  function releaseHeldRecord(rec) {', 'a reader planted') });
  ok(ARp.fns.includes('zzPeek'), 'CONTROL (planted in a copy\'s text): a new reader of a staged answer is red by name', ARp);
  const ARo = answerReaders({ ...srcTexts, 'src/lib/user-todos-row.js': (srcTexts['src/lib/user-todos-row.js'] || '') + '\nexport const zzStaged = (reg) => reg.hubAnswer;\n' });
  ok(ARo.files.includes('src/lib/user-todos-row.js'), 'CONTROL (planted in a copy\'s text): a reader of a staged answer in ANOTHER file is red by name (the word-bounded match still reads every file)', ARo);
  // (b) A STOP AT EVERY POINT: before the staging lands — the doubt as it stood; after it lands, before the step — the answer whole (the next
  // start completes it); inside the step (the id file written, the rest not landed) or after it, before its own write — the answer whole.
  // «a copy», the answer that changes the id (the strongest case of two files)
  const legB = async (Kmod, point, answer = 'copy') => {
    const S = await answerScene(K), H = holdWriter(); let o = { point, kind0: S.kind0, id0: S.id0 }, k2 = null;
    try {
      const p = S.k.answerHubDoubt(answer); p.catch(() => { });
      const st = await stagedOf(S.k); o.staged = !!st; o.formed = !!st; o.newId = st ? st.id : null; o.from = st ? st.from : null; o.pid0 = (recOf(S.k, S) || {}).pid;
      if (point !== 'staging') H.landOnly();
      if (point === 'stepped') H.stepNow();
      try { S.k.shutdown(); } catch { } flush(); H.restore();   // THE STOP — nothing more of that life is written
      k2 = S.make(Kmod); await k2.boot();                     // the next start
      const m = k2.hubMark();
      o = { ...o, kind: m.kind, id: m.id, staged2: !!k2._reg().hubAnswer, rec: recOf(k2, S), note: (k2._reg().browsers[S.W.P.id] || {}).movedFrom || null };
    } finally { H.restore(); sceneEnd(S, k2); }
    return o;
  };
  const doubtAsItStood = (o) => o.staged && o.kind === 'doubt' && o.id === o.id0 && !o.staged2 && !!o.rec && o.rec.held === 'pending' && !o.rec.hub;
  const answerWhole = (o) => o.staged && o.kind === 'mine' && !!o.newId && o.id === o.newId && o.id !== o.id0 && !o.staged2 && !!o.rec && !o.rec.held && o.rec.hub === o.newId;
  const B1 = await legB(K, 'staging'), B2 = await legB(K, 'landed'), B3 = await legB(K, 'stepped');
  if (formedOr('(b)', B1, B2, B3)) ok(doubtAsItStood(B1) && answerWhole(B2) && answerWhole(B3), '主开发 r10882 (b) A STOP AT EVERY POINT reads one of two states, never a third — stopped before the staging lands: the doubt as it stood; after it lands, before its step: the answer whole (the next start completes it from what was staged); inside or after the step, its own write not landed: the answer whole', { B1, B2, B3 });
  const noComplete = MU.load('src/server/browser-keeper.js', anchored(anchored(kSrc, "    if (!hub.kind && a.state === 'data') { const s0 = B.normalizeRegistry(a.value).hubAnswer || null; if (s0) stagedIdFirst(s0); }\n", "    /* RED (主开发 r10882 (b)): a start that does not complete a staged answer */\n", 'the staged id first'), "    if (a.state === 'data' && reg.hubAnswer) completeStagedAtLoad();\n", '', 'the staged records'), 'answer-no-complete');
  const B2r = await legB(noComplete, 'landed');
  if (formedOr('RED (b)', B2r)) ok(!answerWhole(B2r) && !doubtAsItStood(B2r), 'RED (b): a start that does not complete a staged answer — stopped after the staging landed, the next start reads a THIRD state (the doubt with the answer lying staged); the (b) leg is red on it', B2r);
  // row B-3f56 (主开发 r18014): …and a start that completes «it moved here» notes the old place on the record it takes back, as the answer in force does (above): its driver goes on naming that place
  const MV = await legB(K, 'landed', 'move'), MVr = await legB(MU.load('src/server/browser-keeper.js', anchored(kSrc, "if (s.answer === 'move' && s.from && !rec.held) keepOldPlace(s.from, [rec]);", '/* RED */', 'the answer notes the old place'), 'answer-unnoted'), 'landed', 'move');
  const backByMove = (o) => o.kind === 'mine' && o.id === o.id0 && !o.staged2 && !!o.rec && !o.rec.held && !!o.pid0 && !!o.from;
  if (formedOr('(b) the move', MV, MVr)) ok(backByMove(MV) && !!MV.note && MV.note.pid === MV.pid0 && MV.note.places.join() === MV.from && backByMove(MVr) && !MVr.note, 'a start that completes a staged «it moved here» takes the browser back and notes the old place on its record, for that very process (RED, the answer notes nothing: taken back with no note, and a Stop would tell it as another VibeSpace\'s)', { MV, MVr });
  // (c) WHAT A START COMPLETES: the stamp says WHOSE a record is — whether its browser still lives is the start's ordinary facts (its
  // adoption): a staged answer completed after its browser ended is a stopped record of this hub, and its door launches a new browser
  const legC = async (Kmod) => {
    const S = await answerScene(K), H = holdWriter(); let o = {}, k2 = null;
    try {
      const ids0 = walkIds(S.k._reg().browsers[S.W.P.id]);
      const p = S.k.answerHubDoubt('move'); p.catch(() => { });
      o.staged = !!(await stagedOf(S.k));
      H.landOnly();                                            // the staged answer on disk; the stop comes before its step
      try { S.k.shutdown(); } catch { } flush(); H.restore();
      for (const x of ids0) walkKill(x.pid, x.start); try { if (S.W.proc) S.W.proc.kill(); } catch { }   // ITS BROWSER ENDS before the next start
      await untilFact(() => !ids0.some((x) => walkSame(x.pid, x.start)));
      o.gone = !ids0.some((x) => walkSame(x.pid, x.start)); o.deadPids = ids0.map((x) => x.pid); o.formed = o.staged && o.gone && ids0.length > 0;
      k2 = S.make(Kmod); await k2.boot();
      o = { ...o, kind: k2.hubMark().kind, id: k2.hubMark().id, rec: recOf(k2, S) };
      try { await k2._facts.probeVersion(); } catch { }
      o.door = await doorOf(k2, S.W.P.id); const r2 = k2._reg().browsers[S.W.P.id] || null; o.pidAfter = r2 ? r2.pid || null : null;
    } finally { H.restore(); sceneEnd(S, k2); }
    return o;
  };
  const greenC = (o) => o.staged && o.gone && o.kind === 'mine' && !!o.rec && o.rec.hub === o.id && !o.rec.held && o.rec.state !== 'ready' && o.door === 'started' && !!o.pidAfter && !o.deadPids.includes(o.pidAfter);
  const C0 = await legC(K);
  if (formedOr('(c)', C0)) ok(greenC(C0), '主开发 r10882 (c) WHAT A START COMPLETES: the stamp says WHOSE a record is; whether its browser lives is the start\'s ordinary facts — a staged answer completed after its browser ended: this hub\'s record, NOT running (its state never «ready»), its door launching a new browser', C0);
  const noFacts = MU.load('src/server/browser-keeper.js', anchored(kSrc, '    await adoptAll();\n    await Promise.allSettled([...reaping.values()]); // r2 M1\n', '    /* RED (主开发 r10882 (c)): the start\'s facts of its browsers not asked */\n    await Promise.allSettled([...reaping.values()]); // r2 M1\n', 'the start\'s adoption'), 'answer-believes');
  const C1 = await legC(noFacts);
  if (formedOr('RED (c)', C1)) ok(!greenC(C1) && !!C1.rec && C1.rec.state === 'ready', 'RED (c): a start that believes the completed record alive (its adoption not asked) — the record of an ended browser reads «ready»; the (c) leg is red on it', C1);
  // (d) WHERE TWO OF THEM MEET: a second answer while the first is staged REPLACES it before either is in force — the first reads «replaced»,
  // the second is in force alone (never two, never a mix: no record carries the first answer's id)
  const legD = async (Kmod) => {
    const S = await answerScene(Kmod), H = holdWriter(); let o = { id0: S.id0 };
    try {
      const p1 = S.k.answerHubDoubt('copy'); const s1 = await stagedOf(S.k); o.firstId = s1 ? s1.id : null;
      const p2 = S.k.answerHubDoubt('move'); const s2 = await stagedOf(S.k, s1 ? s1.token : null); o.replacedStaged = !!(s2 && s2.answer === 'move'); o.formed = !!s1 && !!s2;
      H.release();
      const [r1, r2] = await Promise.all([p1, p2]);
      o = { ...o, r1: r1 ? (r1.ok ? 'ok' : r1.code) : null, r2: r2 ? (r2.ok ? 'ok' : r2.code) : null, kind: S.k.hubMark().kind, id: S.k.hubMark().id, rec: recOf(S.k, S), stamps: [...new Set(Object.values(S.k._reg().browsers).map((r) => r && r.hub).filter(Boolean))] };
    } finally { H.restore(); sceneEnd(S); }
    return o;
  };
  const greenD = (o) => o.replacedStaged && o.r1 === 'answer_replaced' && o.r2 === 'ok' && o.kind === 'mine' && o.id === o.id0 && !!o.firstId && !o.stamps.includes(o.firstId) && !!o.rec && !o.rec.held;
  const D0 = await legD(K);
  if (formedOr('(d)', D0)) ok(greenD(D0), '主开发 r10882 (d) TWO ANSWERS: «a copy» staged, then «a move» before either landed — the move REPLACES it; the copy reads «replaced», the move is in force alone (the id kept, no record with the copy\'s id: never two in force, never a mix)', D0);
  const noToken = MU.load('src/server/browser-keeper.js', anchored(kSrc, "    if (!s || (!atLoad && s.token !== token)) return { state: 'replaced', released: [] };", "    if (!s) return { state: 'replaced', released: [] };   /* RED (主开发 r10882 (d)): a step that applies whatever is staged */", 'the replaced answer never applied'), 'answer-no-token');
  const D1 = await legD(noToken);
  if (formedOr('RED (d)', D1)) ok(!greenD(D1) && D1.r1 === 'ok', 'RED (d): a step that applies whatever is staged — the replaced «copy» reads «taken» while the move is in force (two answers acknowledged, one in force); the (d) leg is red on it', D1);
  // RED (i), 主开发 r10879 (b): THIS TIP's ORDER — the reply before the landing — on the very walk cell the kit's first try read red, made
  // red every time by a HELD writer (never by a race): the answer acknowledged, nothing of it on disk, the restart's read refused — the
  // person's own browser held, its door refused (T3) with T1 held
  const replyFirst = MU.load('src/server/browser-keeper.js', anchored(kSrc, "    const L = await rideLanding(() => applyStaged(st.token), { what: 'the person\\'s answer about this data folder', timeoutMs: Math.max(1, deadline - now()) });", "    const L = { landed: true, value: applyStaged(st.token) };   /* RED (主开发 r10879): the reply before the landing */", 'the answer rides its landing'), 'answer-reply-first');
  { let Hi = null, Ri = null;
    try { Ri = await walkCell({ road: 'attach', starter: 'read-lost', kind: 'doubt', next: 'move+restart' }, replyFirst, { afterSetup: () => { Hi = holdWriter(); } }); } finally { if (Hi) Hi.restore(); }
    let Gi = null; Hi = null;
    try { Gi = await walkCell({ road: 'attach', starter: 'read-lost', kind: 'doubt', next: 'move+restart' }, K, { afterSetup: () => { Hi = holdWriter(); }, opts: { answerBoundMs: ANSWER_MS } }); } finally { if (Hi) Hi.restore(); }
    ok(!!Ri && Ri['answer move'] === 'ok' && Ri.fails.includes('T3') && !Ri.fails.includes('T1') && !Ri.fails.includes('K0') && !Ri.fails.includes('X') && !!Gi && Gi['answer move'] === 'answer_not_written' && !!Gi.rec && !!Gi.rec.held && Gi.rec.held.whose === 'pending' && !Gi.fails.includes('X'),
      'RED (i), 主开发 r10879 / r11005: this tip\'s order (the reply before the landing) under a HELD writer — the walk\'s cell attach·read-lost·doubt·move+restart: told «taken» with nothing on disk, and at the restart T3 red (the person\'s own browser held, its door refused) with T1 held — beside its PAIRED GREEN on the same cell under the same held writer: «not taken yet … being written», the record still held «pending»', { Ri, Gi }); }

  // ── 主开发 r11005: THE STAGED ANSWER's LIFE, ONE CLOSED TABLE (src/hub-mark.js ANSWER_LIFE) — the new legs, then the walk of every cell ──
  const LEG = { 'a-staged': greenA(A0), 'b-staging': doubtAsItStood(B1), 'b-landed': answerWhole(B2), 'b-stepped': answerWhole(B3), 'c-alive-by-facts': greenC(C0), 'd-replace': greenD(D0) };
  // (e) REPLACED, THEN A HARD STOP BETWEEN THE LANDINGS: «a copy» staged and ITS write landed; «a move» staged over it, its write held; the
  // older's step runs: it is never told «replaced» before the newer one is on disk (past the bound: «not taken yet»); the stop, then the
  // next start: the older answer whole, as the disk holds it
  const legE = async (Kmod) => {
    const S = await answerScene(Kmod), H = holdWriter(); let o = { id0: S.id0 }, k2 = null;
    try {
      const p1 = S.k.answerHubDoubt('copy'); const s1 = await stagedOf(S.k); o.firstId = s1 ? s1.id : null;
      H.landOnly();                                                    // the older's write lands (its step held)
      const p2 = S.k.answerHubDoubt('move'); p2.catch(() => { }); const s2 = await stagedOf(S.k, s1 ? s1.token : null);
      o.formed = !!s1 && !!s2 && s2.answer === 'move';
      H.stepNow(1);                                                    // the older's step alone: it finds the newer one staged
      const r1 = await p1; o.r1 = r1 ? (r1.ok ? 'ok' : r1.code) : null; o.newer1 = !!(r1 && r1.newer);
      const r2 = await p2; o.r2 = r2 ? (r2.ok ? 'ok' : r2.code) : null;   // 主开发 r11015: the newer press past ITS bound, the older answer's staging on disk
      o.words = [r1 && r1.error, r2 && r2.error].filter(Boolean).join(' | ');
      try { S.k.shutdown(); } catch { } flush(); H.restore();          // THE STOP before the newer one lands
      k2 = S.make(K); await k2.boot();
      o = { ...o, kind: k2.hubMark().kind, id: k2.hubMark().id, staged2: !!k2._reg().hubAnswer };
    } finally { H.restore(); sceneEnd(S, k2); }
    return o;
  };
  const greenE = (o) => o.r1 === 'answer_not_written' && o.newer1 && o.r2 === 'answer_not_written' && /this answer is not written yet/.test(o.words) && !/nothing changed/i.test(o.words) && o.kind === 'mine' && !!o.firstId && o.id === o.firstId && !o.staged2;
  const E0 = await legE(K);
  if (formedOr('(e)', E0)) ok(greenE(E0), '主开发 r11005 THE MUST, (e) — «a copy» landed, «a move» staged over it, then a stop before the newer one lands: the older press is NEVER told «replaced» (past its bound: «not taken yet: a newer answer … is not written yet»), the newer press past its own bound «not taken yet: this answer is not written yet» — neither says «nothing changed» (主开发 r11015: the older answer\'s staging is on disk) — and the next start reads the older answer whole, as the disk holds it', E0);
  LEG['e-replaced-stop'] = !!E0.formed && greenE(E0);
  const replacedAtOnce = MU.load('src/server/browser-keeper.js', anchored(kSrc, "      const N = await rideLanding(() => true, { what: 'the newer answer about this data folder', timeoutMs: Math.max(1, deadline - now()) });", "      const N = { landed: true }; if (reg.hubAnswer) return answerReply(T.replaced, answer);   /* RED (主开发 r11005): «replaced» before the newer one is on disk */", 'the newer one\'s own landing'), 'answer-replaced-at-once');
  const E1 = await legE(replacedAtOnce);
  if (formedOr('RED (e)', E1)) ok(!greenE(E1) && E1.r1 === 'answer_replaced', 'RED (e): «replaced» told before the newer answer is on disk — and the stop puts the older one in force: the (e) leg is red on it', E1);
  // (f) A LATE LANDING DOES ITS WHOLE TAIL: «a move» past its bound («not taken yet»), then its write lands: in force by itself, the registry
  // written and every page told — from the landing, with no press waiting
  const legF = async (Kmod) => {
    const S = await answerScene(Kmod), H = holdWriter(); let o = {};
    try {
      const p = S.k.answerHubDoubt('move'); const st = await stagedOf(S.k); o.formed = !!st;
      const r = await p; o.reply = r ? (r.ok ? 'ok' : r.code) : null;   // the bound: «not taken yet»
      const casts0 = S.casts(); H.release();
      await untilFact(() => !S.k._reg().hubAnswer && S.casts() > casts0); await sleep(50); flush();
      const doc = JSON.parse(fs.readFileSync(path.join(S.W.Dh, 'browser-profiles.json'), 'utf8')), dr = (doc.browsers || {})[S.W.P.id] || null;
      o = { ...o, kind: S.k.hubMark().kind, casts: S.casts() - casts0, diskStaged: !!doc.hubAnswer, diskHeld: !!(dr && dr.held), diskHub: dr ? dr.hub || null : null, id: S.k.hubMark().id };
    } finally { H.restore(); sceneEnd(S); }
    return o;
  };
  const greenF = (o) => o.reply === 'answer_not_written' && o.kind === 'mine' && o.casts > 0 && !o.diskStaged && !o.diskHeld && o.diskHub === o.id;
  const F0 = await legF(K);
  if (formedOr('(f)', F0)) ok(greenF(F0), '主开发 r11005 (f) A LATE LANDING DOES ITS WHOLE TAIL — «a move» past its bound («not taken yet»), then its write lands: in force by itself, the record out of its hold written, every page told, with no press waiting', F0);
  LEG['f-late-tail'] = !!F0.formed && greenF(F0);
  const noLateTail = MU.load('src/server/browser-keeper.js', anchored(kSrc, '    const tail = atLoad ? Promise.resolve() : Promise.resolve().then(() => answerTail(released));', '    const tail = Promise.resolve();   /* RED (主开发 r11005): the tail only where a press still waits */', 'the landing\'s own tail'), 'answer-no-late-tail');
  const F1 = await legF(noLateTail);
  if (formedOr('RED (f)', F1)) ok(!greenF(F1), 'RED (f): the tail only where a press still waits — a late landing leaves its records unwritten and the pages untold; the (f) leg is red on it', F1);
  // (g) A START THAT COMPLETES «A COPY» CLOSES ITS QUESTION: the doubt's item (filed under the id it asked about) is done at that start
  const trayOf = (items) => ({ add: (sk, it) => { const id = `t${items.length}`; items.push({ id, status: 'open', sessionKey: sk, ...it }); return { id }; }, idsWhere: (f) => items.filter(f).map((i) => i.id), setStatus: (id, st) => { const i = items.find((x) => x.id === id); if (i) i.status = st; return true; }, forSession: (sk) => items.filter((i) => i.sessionKey === sk), isHeldUnread: () => false, whenRead: (fn) => { fn(); return true; }, get: (id) => items.find((x) => x.id === id) || null });
  const legG = async (Kmod) => {
    const S = await answerScene(K), H = holdWriter(); let o = { id0: S.id0 }, k2 = null; const items = [];
    try {
      items.push({ id: 'q', status: 'open', sessionKey: 'browser', itemKey: `browser-hub-doubt:${S.id0}` });
      const p = S.k.answerHubDoubt('copy'); p.catch(() => { }); const st = await stagedOf(S.k); o.formed = !!st;
      H.landOnly(); try { S.k.shutdown(); } catch { } flush(); H.restore();   // the staging landed, the stop before its step
      k2 = mk(Kmod, S.W.Dh, { ...S.opts, userTodos: trayOf(items) }); await k2.boot();
      o = { ...o, kind: k2.hubMark().kind, id: k2.hubMark().id, item: items[0].status };
    } finally { H.restore(); sceneEnd(S, k2); }
    return o;
  };
  const greenG = (o) => o.kind === 'mine' && o.id !== o.id0 && o.item === 'done';
  const G0 = await legG(K);
  if (formedOr('(g)', G0)) ok(greenG(G0), '主开发 r11005 (g) A START THAT COMPLETES «A COPY» CLOSES ITS QUESTION — the doubt\'s item, filed under the id it asked about, is done at that start', G0);
  LEG['g-start-closes'] = !!G0.formed && greenG(G0);
  const itemByNewId = MU.load('src/server/browser-keeper.js', anchored(kSrc, "    doubtItemDone(atLoad ? (s.answer === 'copy' ? s.prior : s.id) : old);", "    doubtItemDone(old);   /* RED (主开发 r11005): the question looked for under the answer's new id */", 'the question\'s own id'), 'answer-item-new-id');
  const G1 = await legG(itemByNewId);
  if (formedOr('RED (g)', G1)) ok(!greenG(G1) && G1.item === 'open', 'RED (g): the question looked for under the answer\'s new id — it stays open after the start completed «a copy»; the (g) leg is red on it', G1);
  // (h) A STAGED ANSWER A START CAN NEITHER COMPLETE NOR DROP IS DROPPED, SAID: the folder took another id since — it is never written back
  const legH = async (Kmod) => {
    const S = await answerScene(K), H = holdWriter(); let o = {}, k2 = null;
    try {
      const p = S.k.answerHubDoubt('copy'); p.catch(() => { }); const st = await stagedOf(S.k); o.formed = !!st; o.stagedId = st ? st.id : null;
      H.landOnly(); try { S.k.shutdown(); } catch { } flush(); H.restore();
      const here = fs.realpathSync(S.W.Dh); o.otherId = HM.mintHubId();
      HM.writeIdFile(path.join(here, 'browser-env'), { id: o.otherId, path: here, at: Date.now() });   // the folder took another id since
      k2 = S.make(Kmod); await k2.boot();
      const idNow = JSON.parse(fs.readFileSync(path.join(here, 'browser-env', HM.ID_FILE), 'utf8')).id;
      o = { ...o, idNow, staged2: !!k2._reg().hubAnswer, id: k2.hubMark().id };
    } finally { H.restore(); sceneEnd(S, k2); }
    return o;
  };
  const greenH = (o) => o.idNow === o.otherId && o.id === o.otherId && !o.staged2;
  const H0 = await legH(K);
  if (formedOr('(h)', H0)) ok(greenH(H0), '主开发 r11005 (h) A STAGED ANSWER A START CAN NEITHER COMPLETE NOR DROP IS DROPPED, SAID — the folder took another id since: the staged id is never written back over it, and the staged answer is gone after that start', H0);
  LEG['h-drop'] = !!H0.formed && greenH(H0);
  const writeBack = MU.load('src/server/browser-keeper.js', anchored(kSrc, '    if (!cur || !under.includes(cur.id)) return;\n', '    /* RED (主开发 r11005): the staged id written back over whatever the folder took since */\n', 'only over the id it was staged under'), 'answer-write-back');
  const H1 = await legH(writeBack);
  if (formedOr('RED (h)', H1)) ok(!greenH(H1) && H1.idNow === H1.stagedId, 'RED (h): the staged id written back over the id the folder took since; the (h) leg is red on it', H1);
  // (i) A SECOND PRESS OF THE SAME ANSWER: the first is never told a failure for the answer that counts — both read «taken»
  const legI = async (Kmod) => {
    const S = await answerScene(Kmod), H = holdWriter(); let o = {};
    try {
      const p1 = S.k.answerHubDoubt('move'); const s1 = await stagedOf(S.k);
      const p2 = S.k.answerHubDoubt('move'); const s2 = await stagedOf(S.k, s1 ? s1.token : null); o.formed = !!s1 && !!s2;
      H.release();
      const [r1, r2] = await Promise.all([p1, p2]); o.r1 = r1 ? (r1.ok ? 'ok' : r1.code) : null; o.r2 = r2 ? (r2.ok ? 'ok' : r2.code) : null; o.kind = S.k.hubMark().kind;
    } finally { H.restore(); sceneEnd(S); }
    return o;
  };
  const greenI = (o) => o.r1 === 'ok' && o.r2 === 'ok' && o.kind === 'mine';
  const I0 = await legI(K);
  if (formedOr('(i)', I0)) ok(greenI(I0), '主开发 r11005 (i) A SECOND PRESS OF THE SAME ANSWER while the first waits: both read «taken» once the newer one is on disk — never a failure for the answer that counts', I0);
  LEG['i-same-answer'] = !!I0.formed && greenI(I0);
  const sameIsReplaced = MU.load('src/server/browser-keeper.js', anchored(kSrc, '      if (lastInForce && lastInForce.token === lastStaged) return lastInForce.answer === answer ? answerReply(T.taken, answer, lastInForce) : answerReply(T.replaced, answer);', '      if (lastInForce && lastInForce.token === lastStaged) return answerReply(T.replaced, answer);   /* RED (主开发 r11005): the same answer told «replaced» */', 'the same answer counts'), 'answer-same-replaced');
  const I1 = await legI(sameIsReplaced);
  if (formedOr('RED (i2)', I1)) ok(!greenI(I1) && I1.r1 === 'answer_replaced', 'RED (i2): the first press of the same answer told «replaced»; the (i) leg is red on it', I1);
  // (j) AN ANSWER NEVER ENDS A BROWSER: a browser this hub started itself in the doubt, across the answer «a copy» — restamped, alive, and
  // NOT ASKED (no call of this hub under its name after the answer: the adoption asks only what came out of a hold)
  const legJ = async (Kmod) => {
    const W = await walkSetup({ road: 'driver', starter: 'this-life', kind: 'doubt', next: 'load' }, Kmod), ends = [], opts = { ...walkOpts('driver', ends, W), answerBoundMs: 5000 };
    const k = mk(Kmod, W.Dh, opts); let o = {};
    try {
      await k._facts.probeVersion(); await k.boot(); o.kind0 = k.hubMark().kind;
      try { await k.start(W.P.id); o.launch = 'started'; } catch (e) { o.launch = (e && e.code) || String(e); }
      const r0 = k._reg().browsers[W.P.id] || null, ids = walkIds(r0); for (const x of ids) walkHold(x);
      const ns = `vs-${W.P.id}`, c0 = fake.calls().length;
      const a = await k.answerHubDoubt('copy'); o.reply = a ? (a.ok ? 'ok' : a.code) : null;
      const r1 = k._reg().browsers[W.P.id] || null;
      o = { ...o, formed: o.kind0 === 'doubt' && o.launch === 'started' && ids.length > 0, asked: callsOfB(W.Dh, ns, c0).map((c) => c.verb), ends: ends.length, alive: ids.length > 0 && ids.every((x) => walkSame(x.pid, x.start)), hub: r1 ? r1.hub || null : null, id: k.hubMark().id, state: r1 ? r1.state || null : null };
      for (const x of walkIds(r1)) walkKill(x.pid, x.start);
    } finally { try { k.shutdown(); } catch { } flush(); try { if (W.proc) W.proc.kill(); } catch { } }
    return o;
  };
  const greenJ = (o) => o.reply === 'ok' && o.asked.length === 0 && o.ends === 0 && o.alive && o.hub === o.id;
  const J0 = await legJ(K);
  if (formedOr('(j)', J0)) ok(greenJ(J0), '主开发 r11005 REQUIRED (j) AN ANSWER NEVER ENDS A BROWSER — a browser this hub started itself in the doubt, across «a copy»: restamped, alive, and never asked (no call under its name after the answer, no end recorded)', J0);
  LEG['j-never-ends'] = !!J0.formed && greenJ(J0);
  const asksOwn = MU.load('src/server/browser-keeper.js', anchored(kSrc, '        if (r.hub) rec.hub = r.hub; if (wasHeld && !rec.held) released.push(profileId);', '        if (r.hub) rec.hub = r.hub; if (!rec.held) released.push(profileId);   /* RED (主开发 r11005): this hub\'s own browsers asked by the answer */', 'only what came out of a hold'), 'answer-asks-own');
  const J1 = await legJ(asksOwn);
  if (formedOr('RED (j)', J1)) ok(!greenJ(J1) && J1.asked.length > 0, 'RED (j), this tip: the answer «a copy» hands this hub\'s own browser to the start-up adoption — it is ASKED (a call under its name), so a browser that does not answer in time is ended; the (j) leg is red on it', J1);
  // (k) A PRESS AFTER THE ANSWER IS IN FORCE: «already answered» by its code (the table's in-force|press), never untranslated server words —
  // 主开发 r11015: and the answer in force NAMED, as the disk holds it (here «It moved here», a press of «a copy» after it)
  const legK = async (Kmod = K) => {
    const S = await answerScene(Kmod); let o = {};
    try { const a1 = await S.k.answerHubDoubt('move'); const a2 = await S.k.answerHubDoubt('copy'); o = { formed: !!a1 && a1.ok === true, r2: a2 ? (a2.ok ? 'ok' : a2.code) : null, answered: a2 && 'answered' in a2 ? a2.answered : 'absent', words: a2 ? a2.error || '' : '', kind: S.k.hubMark().kind }; }
    finally { sceneEnd(S); }
    return o;
  };
  const greenK = (o) => o.r2 === 'no_doubt' && o.kind === 'mine' && o.answered === 'move' && o.words === 'This question is already answered: «It moved here» is written and in force.';
  const K0leg = await legK();
  if (formedOr('(k)', K0leg)) ok(greenK(K0leg), '主开发 r11005 / r11015 (k) a press after the answer is in force reads «already answered» by its code (the table\'s in-force cells), the answer in force named as the disk holds it («It moved here»), whatever the press asked', K0leg);
  LEG['k-no-doubt'] = !!K0leg.formed && greenK(K0leg);
  // (l) + (n), 主开发 r11015 / r11042: A QUESTION THAT OUTLIVES ITS DOUBT IS CLOSED WHEN THE DOUBT ENDS — the doubt files its ONE question;
  // then ONE END the cell no-question|start names is planted, AS THE PRODUCT LEAVES IT (never a state it does not write), and the next start
  // reads «mine» or «copy» with no answer: (n) the question CLOSED at that start, said in its own word; (l) a press then reads «There is no
  // question standing», never «already answered» (none came into force). Every end the cell names is built here or collapsed by name below.
  const doubtQs = (items) => items.filter((i) => i.status === 'open' && String(i.itemKey || '').startsWith('browser-hub-doubt:')).length;
  const LN_ENDS = { gone: 'mine', 'own-path': 'mine', copy: 'copy' };   // the end → the kind the next start reads
  const legLN = async (Kmod, end) => {
    const items = [], S = await answerScene(Kmod, { userTodos: trayOf(items) }); let o = { end, kind0: S.kind0 }, k2 = null;
    try {
      S.k.personLook(); o.filed = doubtQs(items);   // the person's own look (r12862 W3): the doubt's ONE question stands (r10133 (b))
      try { S.k.shutdown(); } catch { } flush();
      const id0 = S.id0, here = fs.realpathSync(S.W.Dh), old = S.W.O ? fs.realpathSync(S.W.O) : null, me = { pid: process.pid, start: PI.starttimeOf(process.pid) };
      // a move that left a folder with ANOTHER id at the old place (a start there minting its own: writeIdDoc) — the product's id-file writer
      if (end === 'gone' && old) HM.writeIdFile(path.join(old, 'browser-env'), { id: HM.mintHubId(), path: old, at: Date.now() });
      // a folder back at the place its claim names (the claim a start of this folder writes: makeClaim, this process) — the product's claim writer
      if (end === 'own-path' && id0) HM.writeClaim(HOME, id0, { path: here, ...me, at: Date.now() }, { alive: walkSame });
      // the original runs (the claim its start writes: makeClaim — held by this process, as the walk's copy cells keep it) — the product's claim writer
      if (end === 'copy' && id0 && old) HM.writeClaim(HOME, id0, { path: old, ...me, at: Date.now() }, { alive: walkSame });
      const l0 = lines.length; k2 = S.make(Kmod); await k2.boot();
      o.kind = k2.hubMark().kind; o.open = doubtQs(items); o.said = lines.slice(l0).some((l) => /THE DOUBT ENDED WITHOUT AN ANSWER/.test(l));
      const a = await k2.answerHubDoubt('move'); o.reply = a ? (a.ok ? 'ok' : a.code) : null; o.answered = a && 'answered' in a ? a.answered : 'absent'; o.words = a ? a.error || '' : ''; o.staged = !!k2._reg().hubAnswer;
      o.formed = o.kind0 === 'doubt' && !!id0 && !!old && o.filed === 1 && o.kind === LN_ENDS[end];
    } finally { sceneEnd(S, k2); }
    return o;
  };
  const greenN = (o) => o.open === 0 && o.said;
  const greenL = (o) => o.reply === 'no_doubt' && o.answered === null && o.words === 'There is no question standing about this data folder.' && !o.staged;
  // THE ENDS OF no-question|start (主开发 r11042 (2)): built, or collapsed BY NAME with the reason and the function both pass through
  const LN_COLLAPSED = [['the away keeps the question (its old place not read)', 'not built: an old place that cannot be read is a state the product never writes (a torn or oversized id file), or one made by a removal (the walk\'s away cell) — this leg adds neither', 'settleAway (browser-keeper.js): its unread answer keeps «away»; doubtEndedAtStart closes only under «mine» or «copy»']];
  console.log(`  · 主开发 r11042 the ends the cell no-question|start names: BUILT ${Object.keys(LN_ENDS).map((e) => `${e} (the next start reads «${LN_ENDS[e]}»)`).join(', ')}; COLLAPSED BY NAME ${LN_COLLAPSED.map(([w, why, fn]) => `${w} — ${why} [${fn}]`).join('; ')}`);
  const LNs = {}; for (const e of Object.keys(LN_ENDS)) LNs[e] = await legLN(K, e);
  const LNall = Object.values(LNs);
  if (formedOr('(n)', ...LNall)) ok(LNall.every(greenN), '主开发 r11015 / r11042 (n) A QUESTION THAT OUTLIVES ITS DOUBT IS CLOSED WHEN THE DOUBT ENDS — every end the cell names, built as the product leaves it: its old place gone (another id there), its own path again (its claim names this place), a copy by its load (the original runs); the next start reads it settled with no answer, its open question closed at that start, said in its own word («the doubt ended without an answer»)', LNs);
  if (formedOr('(l)', ...LNall)) ok(LNall.every(greenL), '主开发 r11015 (l) NO QUESTION: at each end, a press where the doubt does not stand and no answer came into force reads «There is no question standing about this data folder» — no answer named, never «already answered»; nothing staged', LNs);
  LEG['n-doubt-ended'] = LNall.every((o) => !!o.formed && greenN(o));
  LEG['l-no-question'] = LNall.every((o) => !!o.formed && greenL(o));
  const noEndClose = MU.load('src/server/browser-keeper.js', anchored(kSrc, '    doubtEndedAtStart();   // 主开发 r11015: a question that outlived its doubt is closed when the doubt ends (said in its own word)\n', '    /* RED (主开发 r11015 (n)): the doubt ends by itself, its question left open */\n', 'the doubt\'s end closes its question'), 'doubt-end-open');
  const LN1s = {}; for (const e of Object.keys(LN_ENDS)) LN1s[e] = await legLN(noEndClose, e);
  if (formedOr('RED (n)', ...Object.values(LN1s))) ok(Object.values(LN1s).every((o) => !greenN(o) && o.open === 1), 'RED (n): at every end, a start whose doubt ended by itself leaves its question open (to be pressed and refused); the (n) leg is red on it', LN1s);
  const pressNamed = MU.load('src/server/browser-keeper.js', anchored(kSrc, "    if (code === 'no_doubt') { const a = lastInForce ? lastInForce.answer : null;", "    if (code === 'no_doubt') { const a = answer;   /* RED (主开发 r11015 (l)): the answer named by the press, not by the disk */", 'the answer in force named'), 'no-doubt-press-named');
  const LN2 = await legLN(pressNamed, 'gone'), K1leg = await legK(pressNamed);
  if (formedOr('RED (l)', LN2, K1leg)) ok(!greenL(LN2) && LN2.answered === 'move' && !greenK(K1leg) && K1leg.answered === 'copy', 'RED (l): the no-doubt reply naming what the PRESS asked, not what the disk holds — «already answered» where no answer came into force, and the wrong answer named after one did; the (l) and (k) legs are red on it', { LN2, K1leg });
  // (m), 主开发 r11015: THE READING STATE — a press whose reads of the held records' paths have not closed by its bound (the read held open
  // here; the keeper's own read bound ends it), and a second press while it reads: each told «not taken yet: this answer is not written —
  // … still reading» of ITS OWN answer, never «nothing changed»; nothing of either staged; a stop and a start then read the doubt as it stood
  const legM = async (Kmod) => {
    const S = await answerScene(Kmod), st0 = fs.promises.stat; let o = {}, k2 = null, held = 0;
    fs.promises.stat = function (p, ...a) { if (/^\/proc\/\d+\/fd\/1$/.test(String(p))) { held++; return new Promise(() => { }); } return st0.call(this, p, ...a); };   // THE READ HELD OPEN (a read only: no process started, none signalled)
    try {
      const p1 = S.k.answerHubDoubt('move'); await untilFact(() => held > 0);
      const p2 = S.k.answerHubDoubt('copy');   // a second press while the first reads
      const [r1, r2] = await Promise.all([p1, p2]);
      fs.promises.stat = st0;
      o = { formed: held > 0, r1: r1 ? (r1.ok ? 'ok' : r1.code) : null, r2: r2 ? (r2.ok ? 'ok' : r2.code) : null, words: [r1 && r1.error, r2 && r2.error].filter(Boolean).join(' | '), staged: !!S.k._reg().hubAnswer, kind: S.k.hubMark().kind, rec: recOf(S.k, S) };
      try { S.k.shutdown(); } catch { } flush();
      k2 = S.make(Kmod); await k2.boot();
      o = { ...o, kind2: k2.hubMark().kind, staged2: !!k2._reg().hubAnswer, rec2: recOf(k2, S) };
    } finally { fs.promises.stat = st0; sceneEnd(S, k2); }
    return o;
  };
  const greenM = (o) => o.r1 === 'answer_still_reading' && o.r2 === 'answer_still_reading' && /this answer is not written/.test(o.words) && !/nothing changed/i.test(o.words) && !o.staged && o.kind === 'doubt' && !!o.rec && o.rec.held === 'pending' && o.kind2 === 'doubt' && !o.staged2 && !!o.rec2 && o.rec2.held === 'pending';
  const M0 = await legM(K);
  if (formedOr('(m)', M0)) ok(greenM(M0), '主开发 r11015 (m) THE READING STATE — a press whose reads have not closed by its bound, and a second press while it reads: each «not taken yet: this answer is not written — … still reading» of its own answer, never «nothing changed»; nothing staged; a stop and a start read the doubt as it stood', M0);
  LEG['m-reading'] = !!M0.formed && greenM(M0);
  const oldWords = MU.load('src/server/browser-keeper.js', anchored(anchored(kSrc, "    reading: 'Not taken yet: this answer is not written — this VibeSpace is still reading which of its browsers are its own. Asking again is safe.',", "    reading: 'Not taken yet: this VibeSpace is still reading which of its browsers are its own. Nothing changed; asking again is safe.',", 'the reading words'), "    writing: 'Not taken yet: this answer is not written yet — the storage is slow. It comes into force by itself once it is written, and asking again is safe (a newer answer replaces it).',", "    writing: 'Not taken yet: the answer is being written and the storage is slow. Nothing changed; it comes into force by itself once it is written, and asking again is safe (a new answer replaces it).',", 'the writing words'), 'answer-old-words');
  const M1 = await legM(oldWords), E2 = await legE(oldWords);
  if (formedOr('RED (w)', M1, E2)) ok(!greenM(M1) && !greenE(E2) && /Nothing changed/.test(M1.words + E2.words), 'RED (w): 860c2d075\'s follow\'s words — «Nothing changed» told while an earlier press\'s staged answer may be on disk; the (m) and (e) legs are red on them', { M1, E2 });
  // (o), 主开发 r11015: THE LOOP LOOKS FIRST, THEN RIDES — «a copy» and «a move» both staged before the writer took the bytes: ONE write
  // carries the newer one and both steps ride it (the older finds itself replaced, the newer comes into force); the older press is told
  // «replaced» at once — the next write, held here, is no fact of its answer
  const legO = async (Kmod) => {
    const S = await answerScene(Kmod), H = holdWriter(); let o = { id0: S.id0 };
    try {
      const p1 = S.k.answerHubDoubt('copy'); const s1 = await stagedOf(S.k);
      const p2 = S.k.answerHubDoubt('move'); p2.catch(() => { }); const s2 = await stagedOf(S.k, s1 ? s1.token : null); o.formed = !!s1 && !!s2 && s2.answer === 'move';
      H.landOnly(); H.stepNow();   // the one write (the newer bytes) lands, both steps ride it; every later write stays held
      const r1 = await p1; o.r1 = r1 ? (r1.ok ? 'ok' : r1.code) : null; o.kind = S.k.hubMark().kind; o.id = S.k.hubMark().id;
    } finally { H.restore(); sceneEnd(S); }
    return o;
  };
  const greenO = (o) => o.r1 === 'answer_replaced' && o.kind === 'mine' && o.id === o.id0;
  const O0 = await legO(K);
  if (formedOr('(o)', O0)) ok(greenO(O0), '主开发 r11015 (o) THE LOOP LOOKS FIRST — one write carried both stagings: the older press («a copy») is told «replaced» at once, the newer («a move») on disk and in force, never «not taken yet» while a later write is held', O0);
  LEG['o-look-first'] = !!O0.formed && greenO(O0);
  const ridesFirst = MU.load('src/server/browser-keeper.js', anchored(anchored(kSrc, "      if (lastInForce && lastInForce.token === lastStaged) return lastInForce.answer === answer ? answerReply(T.taken, answer, lastInForce) : answerReply(T.replaced, answer);\n", '', 'the look first'), "      await new Promise((r) => setImmediate(r));   // the newest one's own step still to run at its landing: look again", "      if (lastInForce && lastInForce.token === lastStaged) return lastInForce.answer === answer ? answerReply(T.taken, answer, lastInForce) : answerReply(T.replaced, answer);   /* RED (主开发 r11015 (o)): the loop rides before it looks */\n      await new Promise((r) => setImmediate(r));   // the newest one's own step still to run at its landing: look again", 'the look after the ride'), 'answer-rides-first');
  const O1 = await legO(ridesFirst);
  if (formedOr('RED (o)', O1)) ok(!greenO(O1) && O1.r1 === 'answer_not_written', 'RED (o): the loop that rides before it looks (as 45ad97faa built it) — the older press waits for a write that is no fact of its answer and reads «not taken yet» of an answer on disk and in force; the (o) leg is red on it', O1);
  // ── 主开发 r11074: THE TRAIN FORM's LAST COMMIT — legs (p) T2, (q) T4, (r) T5, (s) T3, each with its red; T7 the words' census ──
  const codeOf = (r) => (r ? (r.ok ? 'ok' : r.code) : null);
  const wordsOf = (text) => { const a = text.indexOf('  const ANSWER_WORDS = Object.freeze({'), b = a < 0 ? -1 : text.indexOf('\n  });', a); return a < 0 || b < 0 ? null : new Function(`return ({${text.slice(text.indexOf('{', a) + 1, b)}\n})`)(); };
  const KW = wordsOf(kSrc) || {};
  // (p) T2: THE WAIT OF A REPLACED PRESS ENDS AT THE FIRST LANDING THAT DID NOT PUT THE NEWEST IN FORCE — «a copy» staged, «a move» over it,
  // one write lands both; the older's step finds itself replaced; then the newer's step cannot write its id file (the id write fails for
  // that step alone): BOTH presses are told at once «Not taken: … its step into force failed (what)» — never «not written yet» at a bound
  const legP = async (Kmod) => {
    const S = await answerScene(Kmod), H = holdWriter(), w0 = HM.writeIdFile; let o = { id0: S.id0 };
    try {
      const p1 = S.k.answerHubDoubt('copy'); const s1 = await stagedOf(S.k);
      const p2 = S.k.answerHubDoubt('move'); const s2 = await stagedOf(S.k, s1 ? s1.token : null);
      H.landOnly(); H.stepNow(1);                                       // the older's step alone: replaced — its press then rides the next landing
      const looped = await untilFact(() => H.q.lands.length >= 2);     // the newer's step and the older's ride, both waiting
      HM.writeIdFile = () => { throw Object.assign(new Error('planted: the id file could not be written'), { code: 'EIO' }); };   // THE ID WRITE FAILS, for the newer's step alone
      try { H.stepNow(1); } finally { HM.writeIdFile = w0; }
      H.stepNow(1);                                                     // the older's ride lands
      const [r1, r2] = await Promise.all([p1, p2]);
      o = { ...o, formed: !!s1 && !!s2 && s2.answer === 'move' && !!looped, r1: codeOf(r1), r2: codeOf(r2), newer1: !!(r1 && r1.newer), what2: (r2 && r2.what) || '', words: [r1 && r1.error, r2 && r2.error].filter(Boolean).join(' | '), kind: S.k.hubMark().kind, staged: !!S.k._reg().hubAnswer };
    } finally { HM.writeIdFile = w0; H.restore(); sceneEnd(S); }
    return o;
  };
  const greenP = (o) => o.r1 === 'answer_not_taken' && o.newer1 && o.r2 === 'answer_not_taken' && /id file could not be written/.test(o.what2) && o.kind === 'doubt' && o.staged && !/not written yet/.test(o.words);
  const P0 = await legP(K);
  if (formedOr('(p)', P0)) ok(greenP(P0), '主开发 r11074 T2 (p) A LANDING THAT DID NOT PUT THE NEWEST ANSWER IN FORCE ENDS EVERY WAIT AT ONCE — the newer answer\'s id file not written: both presses told «Not taken: … its step into force failed (what)» (the older: a newer answer was given after it), the doubt standing, the newer answer still written for the next start', P0);
  LEG['p-step-failed'] = !!P0.formed && greenP(P0);
  const stepUnread = MU.load('src/server/browser-keeper.js', anchored(anchored(kSrc, "    if (L.value && L.value.state === 'failed') return answerReply(T.notTaken, answer, { what: L.value.what, partial: L.value.partial });   // 主开发 r11074 T2: its own landing came and did not put it in force — at once, what failed" + '\n', '', 'its own step read'), "      if (stepFailed && stepFailed.token === lastStaged) return answerReply(T.notTaken, answer, { newer: true, what: stepFailed.what, partial: stepFailed.partial });   // 主开发 r11074 T2: the newest one's landing came and did not put it in force — the wait ends at once" + '\n', '', 'the newest one\'s step read'), 'answer-step-unread');
  const P1 = await legP(stepUnread);
  if (formedOr('RED (p)', P1)) ok(!greenP(P1) && P1.r1 === 'answer_not_written', 'RED (p): the step\'s failure not read — the older press goes round to its bound («not taken yet»), the newer told «a newer answer was given after this one» of itself; the (p) leg is red on it', P1);
  // (p2), 主开发 r11080: A THROW AFTER THE HUB TOOK THE ID — the step's own claim reads the process identity, and that read throws (for the
  // step's span alone: after the id write, the hub already holding the id): its press is told what is so — «Not finished: its step into
  // force did not finish (what). Part of it stands in this run; the next start completes it …», never «answer again» — and a press after
  // it is told the same, never «There is no question standing»
  const legP2 = async (Kmod) => {
    const S = await answerScene(Kmod), H = holdWriter(), pi0 = PI.starttimeOf; let o = {};
    try {
      const p = S.k.answerHubDoubt('move'); const s1 = await stagedOf(S.k);
      H.landOnly();
      PI.starttimeOf = () => { throw Object.assign(new Error('planted: the process identity could not be read'), { code: 'EIO' }); };   // THROWS for the step's span alone (its claim, after the id write)
      try { H.stepNow(1); } finally { PI.starttimeOf = pi0; }
      const r1 = await p, r2 = await S.k.answerHubDoubt('copy');
      o = { formed: !!s1, r1: codeOf(r1), partial1: !!(r1 && r1.partial), w1: (r1 && r1.error) || '', r2: codeOf(r2), partial2: !!(r2 && r2.partial), w2: (r2 && r2.error) || '', kind: S.k.hubMark().kind, staged: !!S.k._reg().hubAnswer };
    } finally { PI.starttimeOf = pi0; H.restore(); sceneEnd(S); }
    return o;
  };
  const greenP2 = (o) => typeof KW.unfinished === 'function' && o.r1 === 'answer_not_taken' && o.partial1 && o.w1 === KW.unfinished('EIO') && o.r2 === 'answer_not_taken' && o.partial2 && o.w2 === KW.unfinished('EIO') && !/answer again/.test(o.w1 + o.w2) && o.kind === 'mine' && o.staged;   // what failed: the throw's code
  const P20 = await legP2(K);
  if (formedOr('(p2)', P20)) ok(greenP2(P20), '主开发 r11080 (p2) A THROW AFTER THE HUB TOOK THE ID — its press told «Not finished: its step into force did not finish (what). Part of it stands in this run; the next start completes it …» (never «answer again»), a press after it told the same (never «no question»), the hub holding the id in memory, the staged answer standing', P20);
  LEG['p-step-partial'] = !!P20.formed && greenP2(P20);
  const throwAsClean = MU.load('src/server/browser-keeper.js', anchored(kSrc, "hub.kind === 'mine' && hub.id === s.id); } }   // 主开发 r11074 T2; r11080", "false); } }   /* RED (主开发 r11080): a throw after the id read as a clean failure */   // 主开发 r11074 T2; r11080", 'a throw after the id read as clean'), 'answer-throw-as-clean');
  const P21 = await legP2(throwAsClean);
  if (formedOr('RED (p2)', P21)) ok(!greenP2(P21) && P21.r2 === 'no_doubt', 'RED (p2), this tip: a throw after the hub took the id told «Not taken … or answer again», and the next press «There is no question standing» — two untrue words in a row; the (p2) leg is red on it', P21);
  // (q) T4: A PRESS DURING «AWAY» IS TOLD THE TRUTH — the walk's away cell (its old place unreadable); the doubt's question, filed by an earlier
  // life's doubt (fileDoubt writes it so), stands open: «Not taken: … old place could not be read yet … the question stays open»; a restart
  // reads away again and the question stays
  const legQ = async (Kmod) => {
    const items = [], S = await answerScene(Kmod, { userTodos: trayOf(items) }, 'away'); let o = { kind0: S.kind0 }, k2 = null;
    try {
      items.push({ id: 'q', status: 'open', sessionKey: 'browser', itemKey: `browser-hub-doubt:${S.id0}` });   // the question an earlier life's doubt filed
      const a = await S.k.answerHubDoubt('move'); o = { ...o, reply: codeOf(a), unread: a && a.unread, words: (a && a.error) || '', staged: !!S.k._reg().hubAnswer, item: items[0].status };
      try { S.k.shutdown(); } catch { } flush();
      k2 = S.make(Kmod); await k2.boot(); o.kind2 = k2.hubMark().kind; o.item2 = items[0].status;
      o.formed = o.kind0 === 'away' && !!S.id0;
    } finally { sceneEnd(S, k2); }
    return o;
  };
  const greenQ = (o) => o.reply === 'question_unread' && o.unread === 'old-place' && o.words === KW.unreadPlace && !o.staged && o.item === 'open' && o.kind2 === 'away' && o.item2 === 'open';
  const Q0 = await legQ(K);
  if (formedOr('(q)', Q0)) ok(greenQ(Q0), '主开发 r11074 T4 (q) A PRESS DURING «AWAY» IS TOLD THE TRUTH — «Not taken: this data folder\'s old place could not be read yet … VibeSpace reads it again only when VibeSpace itself starts again (restart VibeSpace to read it now); the question stays open»: nothing staged, the question open, a restart reads away again', Q0);
  LEG['q-away'] = !!Q0.formed && greenQ(Q0);
  const awayNoQuestion = MU.load('src/server/browser-keeper.js', anchored(kSrc, "    if (hub.kind === 'away') return answerReply(T.unread, answer);   // 主开发 r11074 T4: away|press — the question stays open; its old place (or its mark) is read at the next start" + '\n', '', 'the away told what is so'), 'answer-away-no-question');
  const Q1 = await legQ(awayNoQuestion);
  if (formedOr('RED (q)', Q1)) ok(!greenQ(Q1) && Q1.reply === 'no_doubt', 'RED (q): «There is no question standing» told during «away» while the question stands open in For you; the (q) leg is red on it', Q1);
  // (r) T5: AN ID FILE THAT CANNOT BE READ AT A START HOLDS, IT DOES NOT DROP — «a copy» staged and landed, its step run (the person told
  // «taken» after its tail), a stop before the applied write lands; the next start CANNOT READ the id file (its read fails, for that start
  // alone): the staged answer is KEPT, said, a press told «… its own mark could not be read …»; the start after reads it and completes it
  const legR = async (Kmod) => {
    const S = await answerScene(K), H = holdWriter(), rs0 = HM.readSmallSync; let o = { id0: S.id0 }, k2 = null, k3 = null;
    try {
      let told = null; const p = S.k.answerHubDoubt('copy'); p.then((r) => { told = r; }, () => { }); const st = await stagedOf(S.k); o.stagedId = st ? st.id : null;
      const casts0 = S.casts(); H.landOnly(); H.stepNow();             // the staged answer on disk; its step ran — its applied write held
      o.stepped = S.k.hubMark().kind === 'mine';
      await untilFact(() => told && S.casts() > casts0);               // its tail done (its commit held, every page told): the person told «taken»
      o.told = codeOf(told);
      try { S.k.shutdown(); } catch { } flush(); H.restore();          // THE STOP before the applied write lands (the held bytes are never written)
      const idFiles = new Set([path.join(S.W.Dh, 'browser-env', HM.ID_FILE), path.join(fs.realpathSync(S.W.Dh), 'browser-env', HM.ID_FILE)]);
      HM.readSmallSync = function (f, ...a) { return idFiles.has(path.resolve(String(f))) ? { state: 'unreadable', why: 'planted: the id file could not be read' } : rs0.call(this, f, ...a); };   // THIS START cannot read the id file
      const l0 = lines.length;
      try {
        k2 = S.make(Kmod); await k2.boot();
        o.kind2 = k2.hubMark().kind; o.kept2 = !!k2._reg().hubAnswer; o.said2 = lines.slice(l0).some((l) => /waits: this data folder's id file could not be read/.test(l));
        const a = await k2.answerHubDoubt('move'); o.reply2 = codeOf(a); o.unread2 = a && a.unread;
      } finally { HM.readSmallSync = rs0; }
      try { k2.shutdown(); } catch { } flush();
      k3 = S.make(Kmod); await k3.boot();                               // the start after reads it: the answer whole
      o = { ...o, kind3: k3.hubMark().kind, id3: k3.hubMark().id, kept3: !!k3._reg().hubAnswer, formed: !!st && o.stepped && o.told === 'ok' };
    } finally { HM.readSmallSync = rs0; H.restore(); sceneEnd(S, k2, k3); }
    return o;
  };
  const greenR = (o) => o.kind2 === 'away' && o.kept2 && o.said2 && o.reply2 === 'question_unread' && o.unread2 === 'mark' && o.kind3 === 'mine' && !!o.stagedId && o.id3 === o.stagedId && !o.kept3;
  const R0 = await legR(K);
  if (formedOr('(r)', R0)) ok(greenR(R0), '主开发 r11074 T5 (r) AN ID FILE THAT CANNOT BE READ AT A START HOLDS, IT DOES NOT DROP — the staged «a copy» (its step run, its applied write lost to a stop) KEPT at a start that cannot read the id file, said; a press there told «… its own mark could not be read …»; the next start reads it and completes the answer', R0);
  LEG['r-unread-holds'] = !!R0.formed && greenR(R0);
  const unreadDrops = MU.load('src/server/browser-keeper.js', anchored(kSrc, "    if (s.here === hub.here && stagedIdRead === 'unreadable') { hubSay(`answer-held:${s.token}`, `a staged answer «${s.answer === 'move' ? 'a move' : 'a copy'}» waits: this data folder's id file could not be read at this start — not read is never another id; it is kept, and the next start reads again`); return; }" + '\n', '', 'not read holds'), 'answer-unread-drops');
  const R1 = await legR(unreadDrops);
  if (formedOr('RED (r)', R1)) ok(!greenR(R1) && !R1.kept2, 'RED (r): a start that cannot read the id file DROPS the staged answer a person was told is taken; the (r) leg is red on it', R1);
  // (s) T3: A REFUSED WRITE IS NOT «SLOW STORAGE» — «a move» staged, and the store refuses the registry's write (its count of failed writes
  // grows): past the bound the press is told «… the store refused its write …», never «the storage is slow»
  const legS = async (Kmod) => {
    const S = await answerScene(Kmod), H = holdWriter(); let o = {};
    try {
      const p = S.k.answerHubDoubt('move'); const st = await stagedOf(S.k); o.formed = !!st;
      H.refuse();                                                       // THE STORE REFUSES the registry's write
      const r = await p; o = { ...o, reply: codeOf(r), refused: !!(r && r.refused), words: (r && r.error) || '' };
    } finally { H.restore(); sceneEnd(S); }
    return o;
  };
  const greenS = (o) => o.reply === 'answer_not_written' && o.refused && o.words === KW.refused && !/storage is slow/.test(o.words);
  const S0 = await legS(K);
  if (formedOr('(s)', S0)) ok(greenS(S0), '主开发 r11074 T3 (s) A REFUSED WRITE IS NOT «SLOW STORAGE» — the store refused the registry\'s write: the press told «Not taken yet: this answer is not written — the store refused its write …»', S0);
  LEG['s-refused'] = !!S0.formed && greenS(S0);
  const refusedSlow = MU.load('src/server/browser-keeper.js', anchored(kSrc, '{ refused: writeFailures() > failures0 });   // writing|bound', '{ refused: false });   /* RED (主开发 r11074 T3): a refused write said as slow storage */   // writing|bound', 'the refusal read'), 'answer-refused-slow');
  const S1 = await legS(refusedSlow);
  if (formedOr('RED (s)', S1)) ok(!greenS(S1) && /storage is slow/.test(S1.words), 'RED (s): a write the store refused told «the storage is slow»; the (s) leg is red on it', S1);
  // T7: ONE COPY OF THE ANSWER's WORDS — every word the keeper sends has its page copy, EQUAL, among the tray's t() keys (src/lib/user-todos-actions.js)
  const trayKeys = (text) => { const a = text.indexOf("if (btn && btn.door === 'hub-mark')"), b = text.indexOf('B-ef1b', a); return a < 0 || b < 0 ? [] : [...text.slice(a, b).matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'")); };
  const keeperWords = (W) => (W ? Object.entries(W).flatMap(([k, v]) => (typeof v === 'function' ? (k === 'answered' ? [v('move'), v('copy')] : [v('{what}')]) : [v])) : []);
  const TK = trayKeys(fs.readFileSync(path.join(REPO, 'src/lib/user-todos-actions.js'), 'utf8')), KWs = keeperWords(KW), uncopied = KWs.filter((w) => !TK.includes(w));
  ok(KWs.length >= 12 && !uncopied.length, `主开发 r11074 T7 ONE COPY OF THE ANSWER's WORDS: each of the keeper's ${KWs.length} words has its page copy, equal, among the tray's t() keys`, { uncopied });
  const KWp = keeperWords(wordsOf(anchored(kSrc, 'the store refused its write. The store tries it again by itself, and the answer', 'the store refused its write; it tries again by itself, and the answer', 'a word changed')));
  ok(KWp.some((w) => !TK.includes(w)), 'CONTROL (planted in a copy\'s text): a keeper\'s word whose page copy differs is red by name', null);
  // 主开发 r11477 / r11479 (lane card-door-in-chat) — A PRESS ANSWERS THE DOUBT ITS ROW SHOWED, OR NOTHING: (1) a press that names another
  // doubt (the id a stale item recorded) is refused BY NAME, question_changed, before the table — nothing staged, nothing answered, the doubt
  // stands, the page's words its copy (T7 above); (2) that other doubt's open item is closed; a press that names the doubt standing is a press
  // (it stages). The page sends its item's id and the route passes it (read in their text). Each with its red in a copy.
  const legQC = async (Kmod) => {
    const items = [], S = await answerScene(Kmod, { userTodos: trayOf(items) }), H = holdWriter(); let o = { kind0: S.kind0 };
    try {
      const other = 'zz-another-doubt';
      items.push({ id: 'stale', status: 'open', sessionKey: 'browser', itemKey: `browser-hub-doubt:${other}`, action: { type: 'browser-hub-doubt', hub: other } });
      const r = await S.k.answerHubDoubt('move', { hub: other });
      o = { ...o, reply: r ? (r.ok ? 'ok' : r.code) : null, words: r ? r.error : null, stagedAfterStale: !!S.k._reg().hubAnswer, kind: S.k.hubMark().kind, stale: (items.find((i) => i.id === 'stale') || {}).status };
      const p = S.k.answerHubDoubt('copy', { hub: S.k.hubMark().id }); p.catch(() => { });
      const st = await stagedOf(S.k); o.rightStaged = !!(st && st.answer === 'copy'); o.formed = S.kind0 === 'doubt' && !!st;
    } finally { H.restore(); sceneEnd(S); }
    return o;
  };
  const greenQC = (o) => o.kind0 === 'doubt' && o.reply === 'question_changed' && o.words === KW.changed && !o.stagedAfterStale && o.kind === 'doubt' && o.stale === 'done' && o.rightStaged;
  const QC0 = await legQC(K);
  if (formedOr('(qc)', QC0)) ok(greenQC(QC0), '主开发 r11479 (1) (2) A PRESS ANSWERS THE DOUBT ITS ROW SHOWED, OR NOTHING — a press naming another doubt is refused question_changed (its words the keeper\'s, copied on the page): nothing staged, the doubt stands, that doubt\'s open item closed; a press naming the doubt standing stages', QC0);
  const QC_CHECK = '    if (asked !== undefined && asked !== hub.id) {';
  const QC1 = await legQC(MU.load('src/server/browser-keeper.js', anchored(kSrc, QC_CHECK, '    if (false) {   /* RED (主开发 r11479 (1)): the press\'s doubt not judged */', 'the doubt the press names'), 'press-names-no-doubt'));
  if (formedOr('RED (qc1)', QC1)) ok(!greenQC(QC1) && QC1.reply !== 'question_changed' && QC1.stagedAfterStale, 'RED (1): a judge that does not read the doubt the press names — the stale item\'s press is staged as an answer to the doubt standing', QC1);
  const QC_CLOSE = '      if (asked) doubtItemDone(String(asked).slice(0, 80));   // its stale item closed — the press found it, it is pressed no more\n';
  const QC2 = await legQC(MU.load('src/server/browser-keeper.js', anchored(kSrc, QC_CLOSE, '', 'the stale item closed'), 'stale-item-kept'));
  if (formedOr('RED (qc2)', QC2)) ok(!greenQC(QC2) && QC2.reply === 'question_changed' && QC2.stale === 'open', 'RED (2): a judge that refuses but leaves the other doubt\'s item open — it stays to be pressed', QC2);
  {
    const page = fs.readFileSync(path.join(REPO, 'src/lib/user-todos-actions.js'), 'utf8'), route = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8');
    const sends = (t) => t.includes("body: JSON.stringify({ answer, hub: rec.action && typeof rec.action.hub === 'string' ? rec.action.hub : null })");
    const passes = (t) => /const hubAsked = req\.body && typeof req\.body\.hub === 'string' \? req\.body\.hub\.slice\(0, 80\) : null;/.test(t) && t.includes('k.answerHubDoubt(answer, { hub: hubAsked })');
    ok(sends(page) && passes(route), '主开发 r11479 (1): the page\'s press sends the id its item recorded (action.hub) and the route passes it to the judge — a press that names none is null, refused as question_changed');
    const pageOld = anchored(page, "body: JSON.stringify({ answer, hub: rec.action && typeof rec.action.hub === 'string' ? rec.action.hub : null })", 'body: JSON.stringify({ answer })', 'the press without its doubt');
    ok(!sends(pageOld), 'RED (page): today\'s press ({answer} only) names no doubt — read red by name');
  }
  // sync-stage: THE STAGING AND ITS COMMIT ARE ONE SYNCHRONOUS STEP (the table's cannot-cells): in stageAnswer no await stands between the
  // staged answer set in memory and its commit — read in the keeper's own text, with a planted control
  const syncStage = (text) => { const a = text.indexOf('    reg.hubAnswer = { token, answer, id, prior, here: hub.here,'), b = a < 0 ? -1 : text.indexOf('dirty = true; commit();', a); return a > 0 && b > a && !/\bawait\b/.test(text.slice(a, b)); };
  LEG['sync-stage'] = syncStage(kSrc);
  ok(LEG['sync-stage'], '主开发 r11005 the table\'s cannot-cells: the staging and its commit are ONE synchronous step (no await between the staged answer in memory and its commit)', null);
  ok(!syncStage(kSrc.replace('    reg.hubAnswer = { token, answer, id, prior, here: hub.here,', '    await null; reg.hubAnswer = { token, answer, id, prior, here: hub.here,').replace('    await null; reg.hubAnswer', '    reg.hubAnswer').replace('dirty = true; commit();\n    hubSay(`answer-staged:', 'await null; dirty = true; commit();\n    hubSay(`answer-staged:')), 'CONTROL (planted in a copy\'s text): an await between the staging and its commit is red by name', null);
  // walk-answers: every walk cell with an answer (the doubt, then «a copy» or «mine») green — the table's landing cells as the walk builds them
  LEG['walk-answers'] = walkAnswerCells.length > 0 && walkAnswerCells.every((c) => c.green);
  // THE WALK OF THE TABLE: every cell's legs known and green; a cell with no leg, or a leg that never ran, is red by name
  const LIFE = HM.ANSWER_LIFE, cellNames = Object.keys(LIFE.cells);
  console.log(`  · 主开发 r11005 THE STAGED ANSWER's LIFE — ${cellNames.length} cells (${LIFE.states.length} states × ${LIFE.events.length} events), in every cell what is on disk / in force / told / at the next start:`);
  for (const c of cellNames) { const x = LIFE.cells[c]; console.log(`  · ${c} — on disk: ${x.disk} · in force: ${x.force} · told: ${x.tell} · next start: ${x.start} · legs: ${(x.legs || []).map((l) => `${l}${LEG[l] === true ? ' ✓' : LEG[l] === false ? ' ✗' : ' (no such leg)'}`).join(', ') || 'NONE'}${x.with ? ` · WITH ${x.with.cell}, by one leg: ${x.with.why}` : ''}`); }
  for (const [e, w] of Object.entries(LIFE.folded || {})) console.log(`  · 主开发 r11074 T3 the table folds «${e}»: ${w}`);
  const tableWalk = (cells, legs) => ({ unwalked: Object.keys(cells).filter((c) => !(cells[c].legs || []).length || cells[c].legs.some((l) => !(l in legs))), red: Object.keys(cells).filter((c) => (cells[c].legs || []).some((l) => legs[l] === false)), withBad: Object.keys(cells).filter((c) => cells[c].with && !(cells[c].with.cell in cells && cells[c].with.cell !== c && typeof cells[c].with.why === 'string' && cells[c].with.why.length > 20)) });   // 主开发 r11074 T1: a with-row names a real cell and why it is the same road
  const TW = tableWalk(LIFE.cells, LEG);
  ok(cellNames.length === LIFE.states.length * LIFE.events.length && LIFE.states.every((st) => LIFE.events.every((ev) => !!LIFE.cells[`${st}|${ev}`])) && !TW.unwalked.length && !TW.red.length && !TW.withBad.length && Object.keys(LIFE.folded || {}).length === 2,
    `主开发 r11005 / r11074 THE STAGED ANSWER's LIFE IS ONE CLOSED TABLE: ${cellNames.length} cells, every state against every event, each walked by its legs (a cell no leg drives says WITH which cell, by one leg, and why), none red; the two folded events said — the law as data for the suite: the keeper's branches pick the code, each one of the table's (below)`, { ...TW, legs: LEG, answerCells: walkAnswerCells.length });
  // 主开发 r11074 T1: EVERY CODE THE DOOR SENDS IS ONE OF THE TABLE's — by census over the keeper's own text (answerHubDoubt, answerReply,
  // stageAnswer): each code literal sent or compared, and each table name it replies by (T.<name>)
  const doorCodes = (text) => { const out = new Set(); let fn = null; for (const l of text.split('\n')) { const m = /^  (?:async )?function ([A-Za-z0-9_$]+)\(/.exec(l); if (m) fn = m[1]; if (!['answerHubDoubt', 'answerReply', 'stageAnswer'].includes(fn)) continue; for (const x of l.matchAll(/\bcode(?:\s*===\s*|:\s*)'([a-z_]+)'/g)) out.add(x[1]); for (const x of l.matchAll(/answerReply\(T\.([A-Za-z]+)/g)) out.add(`T.${x[1]}`); } return [...out].sort(); };
  const strayCodes = (codes) => codes.filter((c) => (c.startsWith('T.') ? !(c.slice(2) in LIFE.tell) : !Object.values(LIFE.tell).includes(c)));
  const DC = doorCodes(kSrc);
  ok(DC.length >= 12 && !strayCodes(DC).length, `主开发 r11074 T1 EVERY CODE THE DOOR SENDS IS ONE OF THE TABLE's: ${DC.join(', ')}`, { stray: strayCodes(DC) });
  const DCp = doorCodes(anchored(kSrc, "    if (code === 'ok') return { ok: true,", "    if (code === 'zz_stray') return { ok: false, code };\n    if (code === 'ok') return { ok: true,", 'a stray code planted'));
  ok(strayCodes(DCp).includes('zz_stray'), 'CONTROL (planted in a copy\'s text): a code the door sends that the table does not name is red by name', strayCodes(DCp));
  const TWp = tableWalk({ ...LIFE.cells, 'none|press': { ...LIFE.cells['none|press'], legs: [] } }, LEG);
  ok(TWp.unwalked.includes('none|press'), 'CONTROL (planted): a cell with no leg is red by name', TWp.unwalked);


  // ══ 主开发 r11213 THE FOLLOW (F1–F5), each with its red ══ (its own block: its names shadow none of the walk's)
  {
  // F1 — THE BOUND MEASURES THE READ, NEVER THE HUB'S OWN LOOP (主开发 r11215: the scene is a hold in an I/O answer's callback, after the
  // reads began — the timer would win there): three browsers a release left running, their reads begun, the loop HELD past the bound
  const F1_BOUND = 300, F1_HOLD = 1200;
  const holdLoop = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  const stallScene = async (Kmod, tag) => {
    const realHW = HM.helperWitness; let begun = 0;
    HM.helperWitness = (pid, place, o) => { const pr = realHW(pid, place, o); if (!begun++) fs.stat(ROOT, () => holdLoop(F1_HOLD)); return pr; };   // the hold: inside an I/O answer's callback
    try { const u = await updateScene(Kmod, tag, { pathReadMs: F1_BOUND }); return { ...u, begun }; } finally { HM.helperWitness = realHW; }
  };
  const S1 = await stallScene(K, 'f1');
  ok(S1.begun >= 3 && S1.held === 0 && S1.listed === 0 && S1.alive === 3, `主开发 r11213 F1 THE BOUND MEASURES THE READ: three browsers a release left running, their reads begun and the hub's loop HELD ${F1_HOLD} ms past a ${F1_BOUND} ms bound inside an I/O answer's callback — every read that answered is taken: all three proven, none set aside`, S1);
  const OLD_BR = "  const boundedRead = (pr) => { let tm = null; return Promise.race([Promise.resolve(pr).then((v) => ({ v }), (e) => ({ e: e || new Error('failed') })), new Promise((res) => { tm = setTimeout(() => res(null), PATH_READ_MS); if (tm && typeof tm.unref === 'function') tm.unref(); })]).finally(() => clearTimeout(tm)); };\n";
  const brA = kSrc.indexOf('  const boundedRead = (pr, ms = PATH_READ_MS) => new Promise((resolve) => {'), brB = kSrc.indexOf('  });\n', brA) + '  });\n'.length;
  const oldBound = MU.load('src/server/browser-keeper.js', kSrc.slice(0, brA) + OLD_BR.replace('PATH_READ_MS); if (tm', 'PATH_READ_MS); /* RED: the bound raced on the loop */ if (tm') + kSrc.slice(brB), 'f1-old-bound');
  const S1r = await stallScene(oldBound, 'f1-red');
  ok(S1r.held >= 1, 'RED (the bound raced on the hub\'s loop, as this tip stood) — the held loop counts reads that answered as unanswered: the release\'s browsers set aside; the F1 leg is red on it', S1r);
  // F3 — A FILE WITH MORE THAN ONE NAME IS NO WITNESS: the second road's file given a second name (a hard link, as a copy made with links)
  const linked = (f) => fs.linkSync(f, path.join(ROOT, `hard-link-${++seq}.log`));
  const LL = await loadScene(K, 'linked', { afterSpawn: linked });
  ok(LL.held === 'unproven' && !LL.stamped && LL.holderAlive && /another name too/.test(String(LL.why)), '主开发 r11213 F3: a browser a release left running whose file has ANOTHER NAME too (a hard link — what a copy made with links shares) is not proven, never stamped, said so', LL);
  const LLr = await loadScene(keeperWith({ hm: anchored(hmSrc, "  if (!b.isFile() || b.nlink > 1) return 'linked';", "  if (!b.isFile()) return 'linked';   /* RED: a file with another name taken as a witness */", 'a linked file') }, 'f3-linked'), 'linked-red', { afterSpawn: linked });
  ok(LLr.stamped === true, 'RED (a linked file taken as a witness) — the file a copy made with links shares proves the browser and stamps it; the F3 leg is red on it', LLr);
  // F4 — THE FOLDER ROAD NEEDS A WHOLE IDENTITY: a record with no start, its number another browser of this hub in the attach folder
  const LS = await loadScene(K, 'nostart', { wiring: 'folder', noStart: true });
  ok(LS.held === 'unproven' && !LS.stamped && LS.holderAlive && /start was not recorded/.test(String(LS.why)), '主开发 r11213 F4: a record with no start whose number runs in this hub\'s attach folder holding no file of it — the folder is not asked: not proven, never stamped, said so', LS);
  // F5 — THE ATTACH FOLDER ITSELF: a browser running in ANOTHER folder of this data folder is not proven by it
  const LF = await loadScene(K, 'sub', { wiring: 'sub' });
  ok(LF.held === 'unproven' && !LF.stamped && /not in its attach folder/.test(String(LF.why)), '主开发 r11213 F5: a browser running in another folder of this data folder (not its attach folder) is not proven — its words true', LF);
  const LFr = await loadScene(MU.load('src/server/browser-keeper.js', anchored(kSrc, "facts.namesHere(cwd) ? path.join(CONFIG_DIR, 'attach') : null", "facts.namesHere(cwd) ? placeOf(cwd) : null   /* RED: any folder the words name */", 'the attach folder itself'), 'f5-any-folder'), 'sub-red', { wiring: 'sub' });
  ok(LFr.stamped === true, 'RED (any folder of this data folder its words name, as this tip compared) — the browser in another folder is proven «in THIS data folder\'s attach folder»; the F5 leg is red on it', LFr);
  // F2 — THE DRIVER ROAD's ENVIRONMENT, OFF THE LOOP, IN ONE CHILD A PASS
  const HMKE = require('../src/server/hub-mark-env.js');
  let envCfg = null;   // the scene's daemon and the config it names (the gated stand-in's reply, (a) below)
  const envScene = async (Kmod, tag, kopts = {}) => {
    const { D, k } = await freshKeeper(K, 'env-' + tag);
    const P = k.createProfile({ label: `Env ${tag}` }, { owner: { kind: 'instance', id: null } }); flush(); k.shutdown(); flush();
    const cfg = path.join(fs.realpathSync(D), 'browser-env', `machine-${P.id}.json`); fs.writeFileSync(cfg, '{}\n');
    const dm = await walkDaemon(cfg);
    envCfg = { pid: dm.pid, cfg };
    fs.writeFileSync(path.join(AB, `vs-${P.id}.json`), JSON.stringify({ pid: dm.pid, start: String(dm.start), version: '0.38.1' }));   // the stand-in driver answers session info for it
    walkPlant(D, { profileId: P.id, ns: `vs-${P.id}`, state: 'ready', pid: dm.pid, starttime: dm.start, socketDir: null, startedAt: Date.now() - 60e3, mark: P.id, launch: 'driver', cdpUrl: null });   // unstamped: a release's
    const t0 = Date.now(), kB = mk(Kmod, D, { ...walkOpts('driver', [], { daemon: dm }), ...kopts }); await kB.boot();
    const rec = kB._reg().browsers[P.id] || {};
    const out = { ms: Date.now() - t0, held: rec.held ? rec.held.whose : null, why: rec.held ? String(rec.held.why || '') : null, stamped: rec.hub === kB.hubMark().id, alive: dm.alive() };
    try { kB.shutdown(); } catch { } flush(); dm.kill();
    return out;
  };
  const E0 = await envScene(K, 'reads');
  ok(E0.held === null && E0.stamped && E0.alive, '主开发 r11213 F2: a release\'s daemon naming THIS folder\'s config, its environment read in the pass\'s ONE child through the starter — proven, stamped', E0);
  HMKE.setRunImpl(() => new Promise(() => { }));   // a child that never answers (the starter's run never settles)
  let E1 = null; try { E1 = await envScene(K, 'never', { envReadMs: 300 }); } finally { HMKE.setRunImpl(null); }
  ok(E1.held === 'unproven' && !E1.stamped && E1.alive && E1.ms < 6000, `主开发 r11213 F2: the environment read NEVER answers — the hub's start is not held (${E1.ms} ms), the record «not proven» at the reads' close, nothing ended`, E1);
  // (a) F1's law for the child: the reply arrived while the loop was held past the bound — taken.
  // 主开发 r14156 (lane hub-loop-stalls): THE REPLY IS GATED BEHIND THE HOLD's START. The hold was left to the loop's order (a zero timer,
  // then a file stat's callback): on a loaded machine the child's reply could share the hold's poll batch, run right after the hold in
  // that same poll phase, before any timer, and the release's copy looked right (the hotfix's desktop run at 51b4b9cba: the red control
  // «not formed», green on the retry). Now the read's stand-in run (setRunImpl) answers through a child of its own (cat): one line out and
  // back, and IN that echo's callback — an I/O answer's callback, the scene's own place — the reply is written and the loop held. The
  // reply's echo is then an I/O event the loop can meet only in a LATER poll batch, after the bound's timer is due: taken by the bound
  // that measures the read, thrown away by the release's race — by construction, on every run, never by the loop's order.
  const HOLD_A = 1500;
  const gatedRun = (g) => (cmd, args) => new Promise((resolve) => {
    const ids = String(args[args.length - 1] || '').split(',').filter(Boolean).map((x) => x.split(':'));
    const reply = JSON.stringify({ rows: ids.map(([pid, start]) => [Number(pid), start, envCfg && Number(pid) === envCfg.pid ? envCfg.cfg : null]) });
    const c = spawn('cat', [], { stdio: ['pipe', 'pipe', 'ignore'] });
    let out = '', echoed = false;
    c.stdout.on('data', (d) => {
      if (echoed) { out += d; return; }
      echoed = true;   // the first line came back: write the reply, then hold the loop past the bound IN this callback
      c.stdin.write(reply + '\n'); c.stdin.end();
      g.heldAt = Date.now(); holdLoop(HOLD_A); g.heldTo = Date.now();
    });
    g.closed = new Promise((z) => c.on('close', () => { g.answeredAt = Date.now(); resolve({ stdout: out }); z(); }));
    c.stdin.write('x\n');
  });
  const gatedScene = async (Kmod, tag, kopts) => {
    const g = { heldAt: null, heldTo: null, answeredAt: null };
    HMKE.setRunImpl(gatedRun(g));
    let r = null; try { r = await envScene(Kmod, tag, kopts); } finally { HMKE.setRunImpl(null); }
    // the release's copy stops waiting at its timer, so its scene ends before the echo's child closes: the gate is judged once that child
    // has closed (bounded) — the reply's echo then known to have come after the hold
    if (g.closed) await Promise.race([g.closed, sleep(5000)]);
    return { ...r, gate: !!(g.heldAt && g.heldTo - g.heldAt >= HOLD_A - 50 && g.answeredAt >= g.heldTo), heldMs: g.heldTo && g.heldAt ? g.heldTo - g.heldAt : null };
  };
  const E2 = await gatedScene(K, 'held', { envReadMs: 400 });   // its bound: the read's 400 + the starter's 1000 (browser-keeper.js ENV_READ_MS + 1000), under the hold
  ok(E2.held === null && E2.stamped && E2.gate, `主开发 r11217 (a): the child's reply arrived while the hub's loop was held ${HOLD_A} ms past the bound (gated behind the hold's start, r14156) — taken: proven, stamped`, E2);
  const E2r = await gatedScene(oldBound, 'held-red', { envReadMs: 400, pathReadMs: 300 });
  ok(E2r.held === 'unproven' && E2r.gate, 'RED (the bound raced on the loop) — the child\'s reply that had arrived is thrown away: the release\'s daemon set aside; the (a) leg is red on it', E2r);
  // THE CHILD's WHOLE OUTPUT: numbers, a start and ONE path — no other value of the environment it read
  {
    const SECRET = ['never-leaves', 'the-child', String(process.pid)].join('-'), CFG = path.join(ROOT, 'f2-out', 'browser-env', 'machine-x.json');
    const c = spawn('sleep', ['30'], { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH || '/usr/bin:/bin', AGENT_BROWSER_CONFIG: CFG, AGENT_BROWSER_SESSION: SECRET, VS_PROBE_TOKEN: SECRET } }); c.unref(); holders.push(c);
    let st = null; for (let i = 0; i < 40 && st == null; i++) { st = PI.starttimeOf(c.pid); if (st == null) await sleep(25); }
    let whole = '';
    const runOwn = (cmd, args, o) => new Promise((res) => require('child_process').execFile(cmd, args, { env: o.env, timeout: o.timeoutMs, encoding: 'utf8' }, (e, so) => { whole = String(so || ''); res({ stdout: whole, timedOut: !!(e && e.killed) }); }));
    const r = await HMKE.readConfigs({ ids: [{ pid: c.pid, start: String(st) }], runImpl: runOwn });
    try { c.kill('SIGKILL'); } catch { }
    ok(whole.trim() === JSON.stringify({ rows: [[c.pid, String(st), CFG]] }) && !whole.includes(SECRET) && r.rows.length === 1 && r.rows[0].cfg === CFG, '主开发 r11217: THE CHILD\'s WHOLE OUTPUT is one line — the number, its start and the config\'s PATH; no other value of the environment it read leaves it', { whole: whole.slice(0, 300) });
  }
  // (d) THE ENVIRONMENT READ IS CALLED 0 TIMES ON THE LOOP by the proof, for EVERY caller of it this suite drives (the loads, the answers,
  // the reads' close, a restart, the person's End) — counted on this process from the walk's start (each /proc/<pid>/environ read made
  // while the one verdict runs)
  console.log(`  · 主开发 r11217 (d): the proof ran ${proofCalls.n} time(s) in the walk and the answer legs; environment reads made on the hub's loop while it ran: ${proofCalls.env}`);
  ok(proofCalls.n > 100 && proofCalls.env === 0, `主开发 r11213 F2 / r11217 (d): the proof reads NO process's environment on the hub's loop — 0 reads in ${proofCalls.n} verdicts (every caller: the loads, the two answers, the reads' close, a restart, the person's End)`, proofCalls);
  const syncCfg = MU.load('src/server/browser-keeper.js', anchored(kSrc, "    configOf: (pid, start) => { const k = `${pid}|${start == null ? '' : start}`; return pathReads.envs.has(k) ? pathReads.envs.get(k) : undefined; },", "    configOf: (pid) => { const e = F.procEnvOf(pid, ['AGENT_BROWSER_CONFIG']); return e ? (e.AGENT_BROWSER_CONFIG || '') : null; },   /* RED: read on the loop, as this tip read it */", 'the environment read off the loop'), 'f2-sync');
  const e0 = proofCalls.env; await envScene(syncCfg, 'sync-red');
  ok(proofCalls.env > e0, 'RED (the environment read on the hub\'s loop, as this tip read it) — the proof reads /proc/<pid>/environ synchronously at the load; the census is red on it', { reads: proofCalls.env - e0 });

  // ══ 主开发 r11238 THE SMALL UNIT (T1–T3) ══
  // T1 — THE PLACE ITSELF, NEVER THROUGH A LINK: the file a release's helper holds renamed aside and its place made a LINK to it (as a copy
  // made of links to the original's files reads through them: one name, the same inode)
  const viaLink = (f) => { fs.renameSync(f, f + '.real'); fs.symlinkSync(f + '.real', f); };
  const LK = await loadScene(K, 'via-link', { afterSpawn: viaLink });
  ok(LK.held === 'unproven' && !LK.stamped && LK.holderAlive && /is a link/.test(String(LK.why)), '主开发 r11238 T1: a place that is itself a LINK to the file the helper holds is no witness — not proven, never stamped, said so', LK);
  const LKr = await loadScene(keeperWith({ hm: anchored(hmSrc, "  let b; try { b = await fsp.lstat(place); } catch (e) { return e && e.code === 'ENOENT' ? false : null; }\n  if (!b.isFile() || b.nlink > 1) return 'linked';", "  let b; try { b = await fsp.stat(place); } catch (e) { return e && e.code === 'ENOENT' ? false : null; }\n  if (b.nlink > 1) return 'linked';   /* RED: the place followed through its link */", 'the place itself') }, 't1-follow-link'), 'via-link-red', { afterSpawn: viaLink });
  ok(LKr.stamped === true, 'RED (the place followed through its link, as the follow read it) — the file reached through a link proves the browser and stamps it; the T1 leg is red on it', LKr);
  // T2 — THE ATTACH READS BESIDE THE ENVIRONMENT CHILD: one attach record a release left running and one driver record in one folder, the
  // environment child never answering (its bound 0.6 s + the starter's 1 s) — the attach record's read answers at once, never after it
  const besideScene = async (Kmod, tag) => {
    const { D, k } = await freshKeeper(K, 'beside-' + tag);
    const PA = k.createProfile({ label: `Beside A ${tag}` }, { owner: { kind: 'instance', id: null } }), PD = k.createProfile({ label: `Beside D ${tag}` }, { owner: { kind: 'instance', id: null } });
    const outA = path.join(fs.realpathSync(D), 'browser-env', 'attach', `${PA.id}.log`);
    const hA = await holderOf(PA.dir, PA.id, outA, [], { cwd: PA.dir, launcher: true });
    const cfg = path.join(fs.realpathSync(D), 'browser-env', `machine-${PD.id}.json`); fs.writeFileSync(cfg, '{}\n');
    const dm = await walkDaemon(cfg);
    fs.writeFileSync(path.join(AB, `vs-${PD.id}.json`), JSON.stringify({ pid: dm.pid, start: String(dm.start), version: '0.38.1' }));
    k._reg().browsers[PA.id] = { profileId: PA.id, state: 'ready', launch: 'attach', pid: hA.pid, starttime: hA.start, browser: { pid: hA.pid, starttime: hA.start, dir: PA.dir }, cdpUrl: CDP_STAND_IN, startedAt: Date.now() };   // unstamped: a release's
    k._reg().browsers[PD.id] = { profileId: PD.id, ns: `vs-${PD.id}`, state: 'ready', pid: dm.pid, starttime: dm.start, socketDir: null, startedAt: Date.now() - 60e3, mark: PD.id, launch: 'driver', cdpUrl: null };   // unstamped: a release's
    k.createProfile({ label: `beside commit ${tag}` }, { owner: { kind: 'instance', id: null } }); flush(); k.shutdown(); flush();
    const realHW = HM.helperWitness; let attachAt = null; const t0 = Date.now();
    HM.helperWitness = (pid, place, o) => { const pr = realHW(pid, place, o); pr.then(() => { if (attachAt == null) attachAt = Date.now() - t0; }, () => { }); return pr; };
    HMKE.setRunImpl(() => new Promise(() => { }));   // the environment child never answers
    let kB = null;
    try { kB = mk(Kmod, D, { ...walkOpts('driver', [], { daemon: dm }), envReadMs: 600 }); await kB.boot(); }
    finally { HM.helperWitness = realHW; HMKE.setRunImpl(null); }
    const recA = kB._reg().browsers[PA.id] || {};
    const out = { attachAt, attachProven: !recA.held && recA.hub === kB.hubMark().id, bootMs: Date.now() - t0 };
    try { kB.shutdown(); } catch { } flush(); hA.kill(); dm.kill();
    return out;
  };
  const B2 = await besideScene(K, 't2');
  ok(B2.attachAt != null && B2.attachAt < 1000 && B2.attachProven, `主开发 r11238 T2: the attach record's read runs BESIDE the environment child, never behind it — answered ${B2.attachAt} ms into the start while the child had not answered (its bound 1.6 s); the attach record proven`, B2);
  const SEQ_NEW = "      const live = owed.filter((r) => Number.isInteger(r.pid)), envs = readEnvsFor(owed, facts);\n      const attachReads = Promise.all(live.filter((r) => r.launch === 'att" + "ach').map((r) => readPathOf(r.pid, r.launch, facts, r.starttime, r)));\n      await envs;\n      await Promise.all([attachReads, ...live.filter((r) => r.launch !== 'att" + "ach').map((r) => readPathOf(r.pid, r.launch, facts, r.starttime, r))]);\n";   // the road test assembled from pieces: this file's text asserts no attach road (§47f, chrome-store-census ATTACH_ASSERT)
  const SEQ_OLD = "      await readEnvsFor(owed, facts);   /* RED: the attach reads behind the environment child, as the follow ordered them */\n      await Promise.all(owed.filter((r) => Number.isInteger(r.pid)).map((r) => readPathOf(r.pid, r.launch, facts, r.starttime, r)));\n";
  const B2r = await besideScene(MU.load('src/server/browser-keeper.js', anchored(kSrc, SEQ_NEW, SEQ_OLD, 'the attach reads beside the child'), 't2-behind'), 't2-red');
  ok(B2r.attachAt != null && B2r.attachAt >= 1500, `RED (the attach reads behind the environment child, as the follow ordered them) — the attach record's read waits the child's whole bound (${B2r.attachAt} ms); the T2 leg is red on it`, B2r);
  }

}, () => { BF.keeperMarkedBrowsers = walkSuiteScan; BF.markedBrowsers = walkSuiteMarked; });   // the suite's own fence again, either way (its last line restores the module's)
BF.keeperMarkedBrowsers = realScan; BF.markedBrowsers = realMarked;

fake.reap();
console.log(`  · 主开发 r10725 — what did not run: ${hmNotRun.length || hmAhead.size ? [...hmNotRun, ...hmAhead].join(' · ') : 'nothing: every named block ran'}`);
hmClosed = true;
report();
