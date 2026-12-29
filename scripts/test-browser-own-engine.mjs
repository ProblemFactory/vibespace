#!/usr/bin/env node
// A CONVERSATION's OWN BROWSER AND ITS ENGINE (row B-e523, 主开发 r18545 / r18548, lane card-door-in-chat). The temporary browser of a conversation is made with
// the engine that is the default that day. Where that engine's plugin is off, or its program is gone, no command starts it any more, and the notice sent the person to
// «Change build…», which such a browser does not have. Now its row has the way out: one press, the version ladder asked, what an older engine cannot open kept until
// the person gives it up. SLOW (children): the REAL keeper, the REAL kept store and the REAL spawn composer (src/server/browser-env.js) over the stand-in driver
// (scripts/fixtures/fake-agent-browser.mjs, a node child a call); the engine table is a stand-in of this file (no plugin loader, no browser, no network).
//   ① IT CANNOT START: refused by name with the door that is there, one notice, its row says why and names the engine as its plugin did; RED: the words of a named
//     profile, for a browser that has no such door
//   ② THE PRESS by what its folder holds: nothing · sign-ins the engine can open · sign-ins of a newer one (nothing goes without a word; emptied it starts there) ·
//     a folder whose writer is not known · a folder that does not answer. RED each: the ladder not asked, a folder emptied that need not be
//   ③ WHAT IT REFUSES: emptying a browser that runs, a named profile, another engine that is off too, the engine it has already; a command that comes while the folder is being emptied waits for the end of it. RED: it does not
//   ③b a press that waits comes before the last move; that a browser starts empty stays news, whichever engine it starts on. RED each
//   ④ the notice is over with it: moved, its plugin on again, or its conversation gone; one filed before this row named a door that is not there: told again, once
//   ⑤ THE DEFAULT IS ANOTHER ONE NOW: one that keeps nothing goes there at its next start, and its agent hears it once; one that may hold sign-ins stays till a person presses; pressed while it runs it
//     goes at its next start, never restarted; the ladder is asked again there, for a press that waited and for one that no start followed yet; its kept folder counts, also at a start without it; an engine that does not start gives it back, one that ran
//     once does not; what a person picked stays; one that stays asks the engine nothing. RED each
//   ⑥ WHAT RUNS IS NAMED by the browser's own word, till then by what its program was measured with
//   ⑦ EVERY OLDER ONE BY ONE PRESS: those the engine can open go, one that runs at its next start; the others stay, by name and with the reason; what a person picked is not among them. The press does what its
//     question counted: one that can go only since stays, one that cannot any more is named. RED each: the verdict not asked, the count made anew, a move one way that the question had not named
//   ⑧ ITS RECORD GOES AND ITS FOLDER STAYS (its conversation ended and was resumed, its agent let it go, the hub started anew): its engine, a pick, a press that waits, what its agent has not heard come back with
//     it; where nothing was noted its folder is asked, not the default of the day: the engine of the very version has it, else Chrome where that is the default, else a person says it, by one of two presses on its row. RED each
//   ⑧b THE LANGUAGE OF THIS SERVER'S EXIT stands in its file for whichever program the browser will be (row B-1c15): one that comes back on the Chrome that was noted, and one that a person moves there, show the clock and the
//     language; an engine is started without the two switches. RED: the file goes by the default of the day
//   ⑨ AN ENGINE THAT FAILS: whatever it failed by, its row says so and has the press that the refusal names; one with no way back is tried twice, then not at every command; the engine before it is asked again
//     each time, and is never let at a folder that a newer one wrote; an engine that gives no answer holds a start up for seconds; one failed start is one, however many commands waited for it; a cause that is not
//     the engine's is not laid to it; a browser that another command started meanwhile is not moved. RED each
//   ⑩ AN OLDER BROWSER IS NEVER LET AT A FOLDER THAT A NEWER ONE WROTE, at every start: an engine that went back to an earlier version, the automatic Chrome, a saved profile; refused by name, the way out on its
//     row; a conversation's browser that is kept as a saved profile stays on its engine. RED each
// Run: node scripts/test-browser-own-engine.mjs
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { setImmediate, setTimeout as nap } from 'node:timers/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { socketPlaces } from './lib/keeper-record-ends.mjs';
import { mutantCopies, keeperWithInstalls, copiesCensus } from './mutant-copy.mjs';
import { writeFakeAgentBrowser, startedIn } from './fixtures/fake-agent-browser.mjs';
import { heldEnds, armEnds } from './lib/held-ends.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const J = JSON.stringify;
const K = require('../src/server/browser-keeper.js'), KS = require('../src/server/browser-kept.js'), BE = require('../src/server/browser-env.js'), F = require('../src/browser-facts.js');
const ENG = require('../src/browser-engines.js'), BB = require('../src/browser-builds.js'), B = require('../src/browser-profiles.js');
const LIMITS = require('../src/keeper-limits.js');

const ROOT = scratch('own-engine'), HOME = path.join(ROOT, 'home'), STATE = path.join(ROOT, 'ab-state'), BUILDS = path.join(HOME, BB.BUILDS_REL);
for (const v of ['153.0.7990.11', '146.0.7680.153']) { fs.mkdirSync(path.join(BUILDS, 'chrome-' + v), { recursive: true }); fs.writeFileSync(path.join(BUILDS, 'chrome-' + v, 'chrome'), '#!/bin/sh\nexit 0\n', { mode: 0o755 }); }
const fake = writeFakeAgentBrowser(path.join(ROOT, 'bin'), STATE);
const { endKnown, endOwn } = heldEnds((name, r) => ok(false, name, r));
const keepers = [], kids = [];   // `kids`: each process of the suite's own, by its number and its start
armEnds(() => { for (const id of kids) endKnown(id, 'a stand-in of the suite'); for (const k of keepers) { try { k.shutdown(); } catch { /* ended already */ } } for (const id of startedIn(STATE)) endKnown(id, 'a stand-in browser'); try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* the run's own folder */ } });
const quiet = { log() { }, warn() { }, error() { } };
const thrown = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const env = { PATH: `${path.join(ROOT, 'bin')}:${path.dirname(process.execPath)}:/usr/bin:/bin`, HOME, FAKE_AB_STATE: STATE };

// ── the engine table: one plugin, «Fixture Kernel»; `off` = its plugin is turned off, `gone` = its program is not there ──
const EID = 'fixture.kernel', NAME = 'Fixture Kernel', KERNEL = path.join(ROOT, 'kernel', 'chrome');
fs.mkdirSync(path.dirname(KERNEL), { recursive: true }); fs.writeFileSync(KERNEL, '#!/bin/sh\nexit 0\n', { mode: 0o755 });
const OTHER = 'other.kernel', OTHER_NAME = 'Other Kernel';   // a second plugin with an engine, where a leg turns it on
const table = { off: false, other: false, mute: false, silent: false, unread: false, hang: null, gone: false, coming: false, restarts: false, version: 'Chromium 154.0.8012.20', asked: 0 };
const engines = {
  rows: () => [...(table.off ? [] : [{ id: EID, label: NAME, family: 'manifest', version: '1.0.0' }]), ...(table.other ? [{ id: OTHER, label: OTHER_NAME, family: 'manifest', version: '1.0.0' }] : [])],
  probe: async (id) => (table.asked++, await table.hang, table.restarts ? ENG.restartsOf({ id }) : table.silent ? ENG.unansweredOf({ id }) : table.unread ? { ok: false, code: 'plugin_registry_unread', error: 'the list of plugins did not read' } : !engines.rows().some((x) => x.id === id) ? ENG.missingOf({ id }) : (() => { const r = ENG.engineAnswerVerdict('probe', { status: 200, body: { installed: !table.gone, executable: !table.gone, binaryPath: KERNEL, version: table.gone ? null : table.version, protocol: 1, kinds: [], features: [] } }, { id: EID, label: NAME }); return r.ok ? { ok: true, fact: { ...r.fact, label: NAME, source: 'download' } } : r; })()),
  launchOptions: async (id, input) => (table.mute ? { ok: false, code: 'browser_engine_unanswered', error: 'the engine did not answer' } : ENG.engineAnswerVerdict('launchOptions', { status: 200, body: { executablePath: input.binaryPath, args: ['--fixture-kernel'], env: {} } }, { id, label: NAME })),
  statesEnvironment: () => true, statesTabWatch: () => false, held: () => null,
};

let n = 0;
/** one hub's keeper and its kept store over a data folder of their own; `KM` a patched keeper */
function world(tag, KM = K, { over = null, store = KS, writer = null, ...more } = {}) {   // `over`: a hub that has ended; this one is the next over its folder, with its conversations. `store`: a patched kept store; `writer`: its writer
  const dataDir = over ? over.dataDir : path.join(ROOT, `${tag}-${++n}`); fs.mkdirSync(dataDir, { recursive: true }); n++;
  const w = { dataDir, todos: [], done: [], told: [], said: [], ahead: 0, live: over ? over.live : new Set(), fleet: { browserEngine: { plugin: EID, default: true } } };
  const kept = store.create({ dataDir, keeper: () => w.k, liveKeys: () => w.live, log: quiet, sweepEveryMs: 0, ...(writer ? { writer } : {}) });
  w.k = KM.create({ ...socketPlaces(), dataDir, homeDir: HOME, env: () => env, serverSetting: () => undefined, liveKeys: () => w.live, broadcast: (m) => { if (m.type === 'browser-profiles-updated') w.told.push(m); }, runtime: F.createBrowserRuntime({ env }), facts: F.createBrowserFacts({ env }), limits: { ...LIMITS, CONCURRENT_CAP: 60 }, now: () => Date.now() + w.ahead, log: { ...quiet, log: (line) => { w.said.push(String(line)); }, warn: (line) => { w.said.push(String(line)); } }, tickMs: 3600e3, install: false, kept,
    engines: () => engines, engineDistribution: () => ({ kernelFact: () => ({ state: table.coming ? 'downloading' : table.gone ? 'absent' : 'installed', installedAt: table.landed || 1, measuredVersion: null }) }), fleetFacts: () => w.fleet,
    userTodos: { add: (src, it) => { w.todos.push(it); return { id: 'todo-' + w.todos.length }; }, get: (id) => ({ id, status: w.done.includes(id) ? 'done' : 'open' }), setStatus: (id, st) => { if (st === 'done') w.done.push(id); } }, ...more });
  w.kept = kept; w.be = BE.create({ dataDir, homeDir: HOME, log: quiet, socketDirBase: path.join(ROOT, 's' + n) });
  keepers.push(w.k); return w;
}
/** a conversation whose own browser was made on the engine, ran once and stopped. `wrote`: what the engine left in its folder («Last Version»; null = no stamp), `folder: false` = its browser keeps none */
async function conversation(w, name, { wrote = '154.0.8012.20', folder = true } = {}) {
  const key = 'bk-' + (0xe5230000 + (++n)).toString(16); w.live.add(key);
  const spawn = folder ? await w.be.envFor({ browserKey: key, cwd: HOME }) : { pairs: B.browserEnvFor({ browserKey: key, variant: B.VARIANTS.N, idleMs: 600000 }), variant: 'N' };
  const c = { w, key, name, dir: w.kept.dirOf(key), command: () => c.w.k.ensureEphemeral({ browserKey: key, sessionId: 'sess-' + key, envPairs: spawn.pairs, sessionName: name, variant: spawn.variant }), row: () => c.w.k.ephemeralFor(key), record: () => c.w.k.profile(c.row().profileId), get id() { return c.row().profileId; } };
  await c.command(); if (wrote) w.k.noteRunning(c.id, 'Chrome/' + wrote);   // (the dialog watch hands that in: it asks each browser as its socket opens)
  await w.k.stop(c.id, { why: 'turn-idle' });
  if (folder) { fs.mkdirSync(path.join(c.dir, 'Default'), { recursive: true }); fs.writeFileSync(path.join(c.dir, 'Default', 'Cookies'), 'a sign-in'); if (wrote) fs.writeFileSync(path.join(c.dir, 'Last Version'), wrote); }
  c.signIn = () => fs.existsSync(path.join(c.dir, 'Default', 'Cookies'));
  c.runs = () => { const l = fake.launches().filter((x) => x.ns === 'vs-' + key).at(-1); return !l ? null : l.config && l.config.executablePath ? 'the engine' : l.exe ? 'the engine' : 'Chrome'; };
  return c;
}
const M = mutantCopies('own-engine', REPO), KEEPER = 'src/server/browser-keeper.js', BUILDER = 'src/server/browser-builds-keeper.js';

console.log('① IT CANNOT START');
{
  const w = world('off'), c = await conversation(w, 'Book the flights');
  const before = c.runs(); table.off = true;
  const e = await thrown(c.command), again = await thrown(c.command), row = c.row(), it = w.todos[0] || {};
  ok(before === 'the engine' && !!e && e.code === 'browser_engine_missing' && e.message.includes('«Use Chrome…» on its row in the Agent browser panel') && !e.message.includes('Change build') && !!again, 'its engine\'s plugin is off: refused by that name, and the way out it names is the press that is there', { before, said: e && e.message });
  ok(J(row.cannot) === J({ name: NAME, why: 'off', to: { engine: 'default', name: 'Chrome' } }), 'its row says why, with the engine\'s own name, though the table has no such engine now, and what its press offers', row.cannot);
  ok(w.todos.length === 1 && it.text === `The temporary browser of "Book the flights" cannot start: ${NAME} is off on this computer` && it.detail.includes('«Temporary browser · Book the flights»') && it.detail.includes('«Use Chrome…»') && !/Change build/.test(it.detail) && it.i18n.text.key === BB.OWN_NOTICE_WORDS.off && J(it.i18n.detail[0].params) === J({ task: 'Book the flights', plugin: NAME }), 'ONE notice for both starts: the conversation by its name, the engine by its own, the press by its words', it);
  table.off = false; const w2 = world('gone'), c2 = await conversation(w2, 'Read the news'); table.gone = true;
  const e2 = await thrown(c2.command), gone = c2.row().cannot; table.coming = true; const coming = c2.row().cannot; table.coming = false; table.gone = false; const still = c2.row().cannot; table.landed = Date.now() + 5; const landed = c2.row().cannot; table.landed = null;
  ok(!!e2 && e2.code === 'browser_engine_kernel_missing' && e2.message.includes('«Use Chrome…»') && J([gone.why, coming.why, still.why, landed]) === J(['gone', 'coming', 'gone', null]) && w2.todos[0].i18n.text.key === BB.OWN_NOTICE_WORDS.gone, 'its program is gone from this computer: the same; one that is on its way here is said to be coming, and one that has come since is not said to be missing', { code: e2 && e2.code, gone, coming, still, landed });
  // RED: the words of before
  const old = M.load(KEEPER, anchored(anchored(read(KEEPER), 'isEph(p) ? BB.ownMissingNotice({ label: p.label, name: engineNameFor(p, c), code: v.code }) : BB.missingNotice(', 'BB.missingNotice(', 'the notice'), "    if (!v.ok && isEph(p)) v.error = ENG.ownRefusalText(v.error);   // row B-e523: the door that such a browser has\n", '', 'the refusal'), 'old-words');
  const wr = world('old-words', old), cr = await conversation(wr, 'Book the flights'); table.off = true; const er = await thrown(cr.command); table.off = false;
  ok(!!er && er.message.includes('Change build…') && !er.message.includes('Use Chrome') && /Change build…/.test(wr.todos[0].detail), 'RED: the words of a named profile send to «Change build…», which no such row has', { said: er && er.message, detail: wr.todos[0] && wr.todos[0].detail });
}

console.log('② THE PRESS, BY WHAT ITS FOLDER HOLDS');
const press = (w, c, more = {}) => thrown(() => w.k.setOwnEngine({ profileId: c.id, engine: 'default', ...more })), ask = (w, c, engine = 'default') => w.k.ownEngineView(c.id, engine);
{
  const w = world('press');
  // a newer engine wrote there: Chrome here is 153, the engine was 154
  const a = await conversation(w, 'Read the invoices'); table.off = true; await thrown(a.command);
  const v = await ask(w, a), refused = await press(w, a), kept = [a.signIn(), !!a.record().browser, a.row().cannot !== null];
  ok(J([v.is, v.wrote, v.major, v.to.name, v.to.version, v.from.name]) === J(['older', 154, 153, 'Chrome', '153.0.7990.11', NAME]), 'what the question is made of: the newest Chrome here is older than what last wrote there', v);
  ok(!!refused && refused.code === 'own_engine_older' && J(kept) === J([true, true, true]), 'an older engine without a word for it: refused by name; the sign-ins, the engine and the row stand as they stood', { code: refused && refused.code, kept });
  const gone = await press(w, a, { empty: true }), over = [a.signIn(), a.record().browser === undefined, a.row().cannot, w.done.length];
  await a.command();
  ok(gone === null && J(over) === J([false, true, null, 1]) && a.runs() === 'Chrome' && a.row().state === 'ready' && a.record().dir === a.dir && (w.kept.brief(a.key) || {}).kind !== 'not-kept', 'emptied: what it kept is gone, it runs Chrome at the next command, its folder is there again and keeps what comes now, and its notice is over', { gone, over, runs: a.runs(), dir: a.record().dir, kept: w.kept.brief(a.key) });
  // the engine was older than Chrome here: everything stays
  table.off = false; table.version = 'Chromium 150.0.7871.186';
  const b = await conversation(w, 'Compare prices', { wrote: '150.0.7871.186' }); table.off = true; await thrown(b.command);
  const vb = await ask(w, b), eb = await press(w, b, { empty: true }), stays = b.signIn(); await b.command();
  ok(vb.is === 'keeps' && vb.oneWay === true && eb === null && stays && b.signIn() && b.runs() === 'Chrome', 'an engine that is newer opens what is there: sign-ins stay, also where the press asked to empty them', { is: vb.is, stays, runs: b.runs() });
  // its folder says nobody's version
  table.off = false; const u = await conversation(w, 'Check the bank', { wrote: null }); table.off = true; await thrown(u.command);
  const vu = await ask(w, u), eu = await press(w, u), held = u.record().browser !== undefined, yes = await press(w, u, { confirmed: true });
  ok(vu.is === 'unknown' && !!eu && eu.code === 'downgrade_unknown' && eu.needsConfirm === true && held && yes === null && u.signIn() && u.record().browser === undefined, 'nobody knows which version wrote there: a word is asked, and with it nothing is removed', { is: vu.is, code: eu && eu.code });
  // it keeps no folder
  table.off = false; const f = await conversation(w, 'Look something up', { folder: false }); table.off = true; await thrown(f.command);
  const vf = await ask(w, f), ef = await press(w, f); await f.command();
  ok(vf.is === 'free' && ef === null && f.runs() === 'Chrome', 'one that keeps no folder has nothing to lose', { is: vf.is });
  // a folder that gives no answer
  table.off = false; const s = await conversation(w, 'A slow disk'); fs.rmSync(path.join(s.dir, 'Last Version')); fs.mkdirSync(path.join(s.dir, 'Last Version')); table.off = true; await thrown(s.command);
  const es = await press(w, s, { empty: true, confirmed: true });
  ok(!!es && es.code === 'kept_unconfirmed' && s.signIn() && s.record().browser !== undefined, 'a folder that cannot be read: nothing is known, so nothing is changed, whatever the press allows', { code: es && es.code });
  table.off = false; table.version = 'Chromium 154.0.8012.20';
  // RED each
  const red = (tag, from, to) => keeperWithInstalls(M, REPO, { [BUILDER]: anchored(read(BUILDER), from, to, 'the press RED ' + tag) }, tag);
  const wl = world('no-ladder', red('no-ladder', "    if (verdict.is === 'older' && !wipe) throw", '    if (false) throw')), cl = await conversation(wl, 'Read the invoices'); table.off = true; await thrown(cl.command); const el = await press(wl, cl); table.off = false;
  const we = world('empties', red('empties', "empty === true && (verdict.is === 'older' || verdict.is === 'unknown')", 'empty === true')), ce = await conversation(we, 'Compare prices', { wrote: '150.0.7871.186' }); table.off = true; await thrown(ce.command); await press(we, ce, { empty: true }); table.off = false;
  const wn = world('no-folder', red('no-folder', 'if (wipe && onKeptDir(p)) await', 'if (false) await')), cn = await conversation(wn, 'Read the invoices'); await press(wn, cn, { empty: true }); await cn.command();
  ok(cn.runs() === 'Chrome' && (wn.kept.brief(cn.key) || {}).kind === 'not-kept', 'RED: no folder is made again: what comes now is not kept', wn.kept.brief(cn.key));
  // …a record that names its folder by a link to it (a spawn hands the driver such a link where its settings cannot name a folder)
  const linked = async (x) => { const o = await conversation(x, 'Read the notes'), link = path.join(ROOT, 'link-' + o.key); fs.symlinkSync(o.dir, link); o.record().dir = link; const e = await press(x, o, { empty: true }); return [e, o.signIn(), fs.existsSync(o.dir)]; };
  const ln = await linked(w), lb = await linked(world('by-its-name', red('by-its-name', 'if (wipe && onKeptDir(p)) await', 'if (wipe && p.dir === keptDirFor(p.owner.id)) await')));
  ok(J(ln) === J([null, false, true]) && J(lb) === J([null, false, false]), 'its record names the folder by a link to it: emptied, the folder is made again all the same. RED: only where the record has its very name', { ln, lb });
  ok(el === null && cl.signIn() && cl.record().browser === undefined, 'RED: the ladder not asked: an older Chrome is let at sign-ins that it cannot open', { said: el });
  ok(!ce.signIn(), 'RED: emptied because the press said so: sign-ins are gone that the engine could open');
}

console.log('③ WHAT IT REFUSES');
{
  const w = world('refuses'), c = await conversation(w, 'Fix the page'); await c.command();
  const running = await press(w, c, { empty: true }); await w.k.stop(c.id, { why: 'turn-idle' });
  const named = w.k.createProfile({ label: 'Work', browser: { kind: 'default' } }), en = await thrown(() => w.k.setOwnEngine({ profileId: named.id, engine: 'default' })), eo = await thrown(() => w.k.ownEngineView(c.id, 'plugin:other.engine')), eb = await thrown(() => w.k.ownEngineView(c.id, 'the newest')), same = await thrown(() => w.k.setOwnEngine({ profileId: c.id, engine: 'plugin:' + EID }));
  ok(J([running, en, eo, eb, same].map((e) => e && e.code)) === J(['own_engine_running', 'not-found', 'browser_engine_missing', 'browser_choice_invalid', 'build_noop']) && c.signIn(), 'one that runs, a named profile (it has Change build…), an engine that is not here, a word that is no engine, the engine it has already: each by its name', [running, en, eo, eb, same].map((e) => e && e.code));
  // a command comes while the press removes what it kept: it waits, and finds an empty folder and the engine it was moved to
  const during = async (x, one) => { let late = null; const forget = x.kept.forget; x.kept.forget = async (...a) => { late = thrown(one.command); await new Promise((r) => setTimeout(r, 150)); return forget(...a); }; const said = await press(x, one, { empty: true }); x.kept.forget = forget; return { said: said && said.code, late: await late, starts: fake.launches().filter((l) => l.ns === 'vs-' + one.key).length, runs: one.runs() }; };
  const n1 = fake.launches().filter((l) => l.ns === 'vs-' + c.key).length, d1 = await during(w, c);
  const wt = world('no-turn', keeperWithInstalls(M, REPO, { [BUILDER]: anchored(read(BUILDER), 'if (before) await before; return act();', 'return act();', 'the press RED no-turn') }, 'no-turn')), ct = await conversation(wt, 'Fix the page'), dt = await during(wt, ct);
  ok(d1.said === null && d1.late === null && d1.starts === n1 + 1 && d1.runs === 'Chrome' && !c.signIn(), 'a command that comes while its folder is being emptied waits for the end of it: it starts once, on the engine it was moved to', d1);
  ok(dt.runs === 'the engine' && dt.starts === 2, 'RED: the command does not wait: the old engine is started over a folder that is being emptied', dt);
}

console.log('③b A PRESS THAT WAITS COMES FIRST');
{
  // moved and not started yet; its folder is another's by then; emptied for Chrome, and its command comes in the middle of that
  const crossed = async (x) => { x.fleet = { browserEngine: { plugin: EID, default: false } }; const c = await conversation(x, 'Fix the page', { wrote: '153.0.7990.11' }); await x.k.setOwnEngine({ profileId: c.id, engine: 'plugin:' + EID }); fs.writeFileSync(path.join(c.dir, 'Last Version'), '156.0.1.2'); let late = null; const forget = x.kept.forget; x.kept.forget = async (...a) => { late = thrown(c.command); await new Promise((r) => setTimeout(r, 150)); return forget(...a); }; const said = await press(x, c, { empty: true }); x.kept.forget = forget; const e = await late; return { said, late: e && e.code, runs: c.runs(), signIn: c.signIn() }; };
  const cr = await crossed(world('crossed')), rr = await crossed(world('press-behind', keeperWithInstalls(M, REPO, { [BUILDER]: anchored(read(BUILDER), '    if (ask) {   // a press that waits comes first', '    if (ask && !w) {   // a press that waits comes first', 'the press RED behind') }, 'press-behind')));
  ok(J(cr) === J({ said: null, late: null, runs: 'Chrome', signIn: false }) && rr.runs === 'the engine', 'a press that empties comes behind a move that no start followed, and a command in the middle of it: that command starts what was pressed. RED: the move before it goes first', { cr, rr });
  // emptied, and the engine does not start: the one before it has it again, and its agent still hears that its sign-ins are gone
  const w = world('empty-is-news'), c = await conversation(w, 'Book the flights'), FAIL = path.join(STATE, 'fail-plain'); await press(w, c, { empty: true }); fs.writeFileSync(FAIL, '1'); const fell = await thrown(c.command); fs.rmSync(FAIL); await c.command(); const heard = w.k.takeEngineNote(c.id);
  ok(!!fell && c.runs() === 'the engine' && heard === `your browser starts empty now, on ${NAME} 154: its sign-ins and tabs were removed by the person`, 'emptied for an engine that does not start: the one before it has the browser again, and its agent hears that it starts empty', { fell: fell && fell.code, runs: c.runs(), heard });
}

console.log('④ THE NOTICE IS OVER WITH IT');
{
  const w = world('over'), c = await conversation(w, 'Write the letter'); table.off = true; await thrown(c.command); const said = [w.todos.length, w.done.length]; table.off = false;
  const on = c.row().cannot; await c.command();
  ok(J(said) === J([1, 0]) && on === null && w.done.length === 1 && c.row().cannot === null && c.runs() === 'the engine', 'its plugin is on again: its row says nothing more, it starts there as ever, the notice is done', { said, on, done: w.done.length, cannot: c.row().cannot });
  await w.k.stop(c.id, { why: 'turn-idle' }); table.off = true; await thrown(c.command); delete c.record().buildMissing.noticeId; await thrown(c.command); const again = w.todos.length; await thrown(c.command); const once = w.todos.length;
  const marked = c.record().buildMissing.noticeId; w.k.detach({ browserKey: c.key, by: 'user' }); const left = await w.k.retireEphemeral(c.id); table.off = false; for (const t0 = Date.now(); !w.done.includes(marked) && Date.now() - t0 < 10000;) await nap(10);   // (it is over once the record's removal is on the disk)
  ok(again === 3 && once === 3 && left.removed === true && w.done.includes(marked), 'one filed before this row has no mark to end it by, and named a door that is not there: told again, once; its conversation is gone: the notice too', { again, once, left, done: w.done });
}

const ENGINE = 'plugin:' + EID, onEngine = { browserEngine: { plugin: EID, default: true } }, onChrome = { browserEngine: { plugin: EID, default: false } };
/** a conversation of the days when Chrome was the default; now the engine is */
async function older(w, name, how = {}) { w.fleet = onChrome; const c = await conversation(w, name, { wrote: '153.0.7990.11', ...how }); w.fleet = onEngine; return c; }
const toEngine = (w, c, more = {}) => thrown(() => w.k.setOwnEngine({ profileId: c.id, engine: ENGINE, ...more })), stop = (w, c) => w.k.stop(c.id, { why: 'turn-idle' });
/** its conversation ends and is resumed: nobody carries its key for a while, so its record goes */
const resumed = async (w, c) => { const id = c.id; w.live.delete(c.key); await w.k.reconcile({ graceMs: 0 }).retired; const gone = c.row() === null && !!w.kept.has(c.key); w.live.add(c.key); return { id, gone }; };
const AWAY = BUILDS + '-away', PATHED = path.join(ROOT, 'bin', 'google-chrome');   // no build is installed; the Chrome on the PATH, where a leg lays one
const FAILS = path.join(STATE, 'fail-plain'), builder = (tag, from, to) => keeperWithInstalls(M, REPO, { [BUILDER]: anchored(read(BUILDER), from, to, 'the move RED ' + tag) }, tag);

console.log('⑤ THE DEFAULT IS ANOTHER ONE NOW');
{
  const w = world('moves'), a = await older(w, 'Look something up', { folder: false }), was = a.row().next;
  await a.command(); const heard = [w.k.takeEngineNote(a.id), w.k.takeEngineNote(a.id)];
  ok(J(was) === J({ is: 'moves', engine: ENGINE, name: NAME, version: null }) && a.runs() === 'the engine' && a.row().next === null, 'it keeps nothing: its row says so before, its next start runs the default, and then there is nothing to say', { was, runs: a.runs(), next: a.row().next });
  ok(heard[0] === `your browser runs ${NAME} 154 from now on, no longer Chrome 153` && heard[1] === null, 'its agent hears it once, in one sentence', heard);
  const b = await older(w, 'Book the flights'); await b.command(); const stays = [b.runs(), b.row().next && b.row().next.is, w.k.takeEngineNote(b.id)];
  await stop(w, b); const pressed = await toEngine(w, b), asked = b.row().next; await b.command();
  ok(J(stays) === J(['Chrome', 'stays', null]) && pressed === null && asked.is === 'asked' && asked.name === NAME && b.runs() === 'the engine' && b.signIn() && b.row().next === null, 'its folder was used, so it may hold sign-ins: it stays, start after start; a person\'s press moves it, and they stay', { stays, asked, runs: b.runs() });
  // pressed while it runs
  const c = await older(w, 'Fill in the form'); await c.command(); const n0 = fake.launches().length, live = await toEngine(w, c), said = c.row().next.is, same = [fake.launches().length - n0, c.runs(), c.row().state];
  await stop(w, c); await c.command();
  ok(live === null && said === 'asked' && J(same) === J([0, 'Chrome', 'ready']) && c.runs() === 'the engine', 'pressed while it runs: nothing is restarted, the row says when, and its next start runs there', { said, same, runs: c.runs() });
  // …and by then the engine is an older one
  const d = await older(w, 'Read the invoices'); await d.command(); await toEngine(w, d); await stop(w, d); table.version = 'Chromium 150.0.7871.186'; await d.command(); const no = d.row().next; table.version = 'Chromium 154.0.8012.20';
  ok(d.runs() === 'Chrome' && d.signIn() && J([no.is, no.version]) === J(['older', '150']), 'the ladder is asked again at that start: an engine that has become an older one is not let at them', { runs: d.runs(), no });
  // the press that waits is taken back by one for the engine it has
  const k = await older(w, 'Find the receipt'); await k.command(); await toEngine(w, k); const taken = await press(w, k), left = k.row().next.is, noop = await press(w, k); await stop(w, k); await k.command();
  ok(taken === null && left === 'stays' && noop.code === 'build_noop' && k.runs() === 'Chrome', 'a press that waits is taken back by one for the engine it has', { taken, left, runs: k.runs() });
  // …it waits on where the engine cannot be asked just now, and nobody says that it comes
  const l = await older(w, 'Water the plants'); await l.command(); await toEngine(w, l); await stop(w, l); table.off = true; const quietly = l.row().next; await l.command(); const meanwhile = l.runs(); table.off = false; await stop(w, l); await l.command();
  ok(quietly === null && meanwhile === 'Chrome' && l.runs() === 'the engine', '…it waits on while the engine is off, and its row does not say that it comes', { quietly, meanwhile, runs: l.runs() });
  // a daemon that ended by itself since the last look at it: this start is looked at too
  const m = await older(w, 'Call the plumber'); await m.command(); await toEngine(w, m); endKnown(startedIn(STATE).at(-1), 'a stand-in browser that idled out'); await new Promise((r) => setTimeout(r, 150)); await m.command();
  ok(m.runs() === 'the engine', 'one that idled out since anybody looked: this start takes the press too', { runs: m.runs() });
  // the engine does not start
  const e = await older(w, 'Compare prices'); await toEngine(w, e); fs.writeFileSync(FAILS, '1'); const fell = await thrown(e.command); fs.rmSync(FAILS); await e.command();
  ok(!!fell && e.runs() === 'Chrome' && e.signIn() && J([e.row().next.is, e.row().next.name]) === J(['back', NAME]) && w.k.takeEngineNote(e.id) === null, 'it does not start there: the next command has the engine before it again, and the row says so', { fell: fell && fell.code, runs: e.runs(), next: e.row().next });
  // …nor is a move undone by a start that failed for another reason, and one whose engine gives no answer is
  const o = await older(w, 'Learn the song', { wrote: null }); const ou = await toEngine(w, o), oc = await toEngine(w, o, { confirmed: true }); table.mute = true; const om = await thrown(o.command); table.mute = false; await o.command();
  ok(ou.code === 'downgrade_unknown' && oc === null && om.code === 'browser_engine_unanswered' && o.runs() === 'Chrome' && o.row().next.is === 'back', 'an engine that gives no answer at the start gives it back too, also where nobody knows which version wrote there', { ou: ou.code, om: om && om.code, runs: o.runs(), next: o.row().next });
  // …nor by one that met its plugin while it was updated: its program is away for some seconds and comes again by itself (主开发 r18977)
  const away = async (x) => { const p = await older(x, 'Order the paint'), n0 = x.todos.length; await toEngine(x, p); table.restarts = true; const pe = await thrown(p.command); table.restarts = false; const cannot = p.row().cannot; await p.command(); return { code: pe && pe.code, said: pe && pe.message, cannot, notices: x.todos.length - n0, runs: p.runs(), signIn: p.signIn(), next: p.row().next }; };
  const p1 = await away(w), p2 = await away(world('restarts-is-missing', M.load(KEEPER, anchored(read(KEEPER), "    if (engine && engine.code === ENG.RESTARTS) throw namedError(engine.code, `\"${p.label}\" does not start now — ${engine.error}`, { engine: c.id });\n", "    if (engine && engine.code === ENG.RESTARTS) engine = ENG.missingOf({ id: c.id });\n", 'it is missing'), 'restarts-is-missing')));
  ok(p1.code === 'engine_plugin_restarting' && /try again in some seconds/.test(p1.said) && p1.cannot === null && p1.notices === 0 && p1.runs === 'the engine' && p1.signIn && p1.next === null, 'the engine\'s plugin starts again just now: refused by that name, nothing is filed, and the next command runs there', p1);
  ok(p2.code === 'browser_engine_missing' && p2.runs === 'Chrome' && p2.next && p2.next.is === 'back', 'RED (it is said to be missing): the move is put back, and the row says it did not start here', p2);
  // Chrome is asked for while the start on the engine is on its way: the engine has written there by then, and Chrome is older
  const q = await older(w, 'Pack the bags'); await toEngine(w, q); const HOLD = path.join(STATE, 'hold-open-vs-' + q.key); fs.writeFileSync(HOLD, '1'); const going = thrown(q.command); await new Promise((r) => setTimeout(r, 400)); const qp = await press(w, q), qn = q.row().next; fs.rmSync(HOLD); await going; w.k.noteRunning(q.id, 'Chrome/154.0.8012.20'); await stop(w, q); await q.command();
  ok(qp === null && qn.is === 'asked' && qn.name === 'Chrome' && q.runs() === 'the engine' && J(q.row().next) === J({ is: 'older', engine: 'default', name: 'Chrome', version: '153' }), 'asked back while the engine starts: it waits; by its next start Chrome is too old for the folder, and the row says that, not that it failed', { qp, qn, runs: q.runs(), next: q.row().next });
  // …nor is it let at them where no start followed the press at once, and the engine is an older one by then
  const g = await older(w, 'Plan the trip'); await toEngine(w, g); table.version = 'Chromium 150.0.7871.186'; await g.command(); const late = g.row().next; table.version = 'Chromium 154.0.8012.20';
  ok(g.runs() === 'Chrome' && g.signIn() && late.is === 'older' && w.k.takeEngineNote(g.id) === null, '…also where no start followed the press at once', { runs: g.runs(), late });
  // its kept folder, at a start that goes without it
  const bare = (x, c) => x.k.ensureEphemeral({ browserKey: c.key, sessionId: 'sess-' + c.key, envPairs: B.browserEnvFor({ browserKey: c.key, variant: B.VARIANTS.N, idleMs: 600000 }), sessionName: c.name, variant: 'N' });
  const h = await older(w, 'Read the contract', { wrote: '155.0.8100.4' }); await bare(w, h); const hs = [h.runs(), h.record().dir, h.row().next && h.row().next.is]; await stop(w, h); const hp = await toEngine(w, h);
  ok(J(hs) === J(['Chrome', null, 'older']) && !!hp && hp.code === 'own_engine_older' && h.signIn(), 'its kept folder counts, also where this start goes without it: it is not moved, and the press says what it says', { hs, hp: hp && hp.code });
  // it ran there once: a later start that fails gives nothing back
  const i = await older(w, 'Order the paper'); await toEngine(w, i); await i.command(); await stop(w, i); fs.writeFileSync(FAILS, '1'); const lost = await thrown(i.command); fs.rmSync(FAILS); await i.command();
  ok(!!lost && i.runs() === 'the engine' && i.row().next === null, 'it ran there: a later start that fails gives nothing back', { lost: lost && lost.code, runs: i.runs(), next: i.row().next });
  // there and back before any start: nothing happened
  const j = await older(w, 'Sort the mail'); await toEngine(w, j); const back = await press(w, j); await j.command();
  ok(back === null && j.runs() === 'Chrome' && J(j.row().next) === J({ is: 'picked', engine: ENGINE, name: NAME, version: null, own: 'Chrome' }) && w.k.takeEngineNote(j.id) === null, 'there and back before it started: it runs what it ran, by the person\'s pick now, and its agent hears nothing', { back, runs: j.runs(), next: j.row().next });
  // one that stays asks the engine nothing at its start
  await stop(w, h); const asked0 = table.asked; await bare(w, h); ok(table.asked === asked0, 'one that stays asks the engine nothing at its start: an engine that does not answer holds nobody up', { asked: table.asked - asked0 });
  // a person's own pick
  const f = await conversation(w, 'Check the bank', { folder: false }); table.off = true; await thrown(f.command); await press(w, f); table.off = false; await f.command(); await stop(w, f); await f.command();
  const fn = f.row().next, onOther = { browserEngine: { plugin: OTHER, default: true } }, third = async (x, c) => { await stop(x, c); await setImmediate(); table.other = true; x.fleet = onOther; await c.command(); const next = c.row().next; table.other = false; x.fleet = onEngine; await setImmediate(); return next; }, f3 = await third(w, f);
  ok(f.runs() === 'Chrome' && J(fn) === J({ is: 'picked', engine: ENGINE, name: NAME, version: null, own: 'Chrome' }) && J(f3) === J({ is: 'picked', engine: 'plugin:' + OTHER, name: OTHER_NAME, version: null, own: 'Chrome' }), 'moved to Chrome by a press while the engine was the default: it stays there, though the engine is back and though it keeps nothing, and under a third engine that is the default later; its row says whose choice that is', { runs: f.runs(), fn, f3 });
  // the command that finds a browser gone counts from the last one it served
  const quietFor = async (x) => { const c = await conversation(x, 'Watch the parcel'); await c.command(); x.ahead += 10 * 60e3; await c.command(); endKnown(startedIn(STATE).at(-1), 'a stand-in browser that ended'); await new Promise((r) => setTimeout(r, 150)); x.ahead += 4 * 60e3; await c.command(); return x.said.map((l) => (/found gone within (\d+) s/.exec(l) || [])[1]).filter(Boolean).map(Number); }, near = (xs, s) => xs.length === 1 && xs[0] >= s && xs[0] < s + 30;
  const gone = await quietFor(world('gone-by-itself')), wq = await quietFor(world('counted-too-early', M.load(KEEPER, anchored(read(KEEPER), "markEphemeralGone(r, 'a start', { unstamped: true })", "markEphemeralGone(r, 'a start')", 'the stamp'), 'counted-too-early')));
  ok(near(gone, 240) && near(wq, 840), 'one that ended by itself, found by the next command: counted from the last command it served. RED: from the one before that', { gone, wq });
  // RED each
  const wa = world('moves-anyway', builder('moves-anyway', 'if ((await ownFoldersOf(p, dir)).written) {', 'if (false) {')), ra = await older(wa, 'Book the flights'); await ra.command();
  const wp = world('pick-undone', builder('pick-undone', 'if (p.enginePicked || want === ', 'if (want === ')), rp = await conversation(wp, 'Check the bank', { folder: false }); table.off = true; await thrown(rp.command); await press(wp, rp); table.off = false; await rp.command(); await third(wp, rp);
  const wb = world('not-given-back', builder('not-given-back', '    if (w) {\n', '    if (w && !w.failed) {\n')), rb = await older(wb, 'Compare prices'); await toEngine(wb, rb); fs.writeFileSync(FAILS, '1'); await thrown(rb.command); fs.rmSync(FAILS); await rb.command();
  const wd = world('not-asked-again', builder('not-asked-again', 'if (a && goes(a.verdict, ask.confirmed)) { moveOwn(', 'if (a) { moveOwn(')), rd = await older(wd, 'Read the invoices'); await rd.command(); await toEngine(wd, rd); await stop(wd, rd); table.version = 'Chromium 150.0.7871.186'; const nd = await thrown(rd.command);
  const wg = world('press-not-asked-again', builder('press-not-asked-again', 'if (goes(verdict, w.confirmed)) return; if (', 'return; if (')); table.version = 'Chromium 154.0.8012.20'; const rg = await older(wg, 'Plan the trip'); await toEngine(wg, rg); table.version = 'Chromium 150.0.7871.186'; const ng = await thrown(rg.command); table.version = 'Chromium 154.0.8012.20';
  const wh = world('kept-folder-not-seen', builder('kept-folder-not-seen', '[...new Set([dir, kept].filter(Boolean).map(String))]', '[dir].filter(Boolean)')), rh = await older(wh, 'Read the contract', { wrote: '155.0.8100.4' }), nh = await thrown(() => bare(wh, rh));
  // (an older engine that a move lets at the folder is stopped by the look before every start, ⑩: the conversation has no browser then, where the real ones run on)
  const reds = [ra, rp, rb].map((x) => x.runs()), stopped = [[rd, nd], [rg, ng], [rh, nh]].map(([x, e]) => (e ? e.code : x.runs()));
  ok(reds.every((x) => x === 'the engine') && stopped.every((x) => x === 'the engine' || x === 'browser_engine_older') && stopped[0] === 'browser_engine_older', 'RED each: moved over its sign-ins without a press; a person\'s pick undone; one that did not start not given back; an older engine let at the folder, by a press that waited, by one that no start followed, at a start without its folder', { reds, stopped });
}

console.log('⑥ WHAT RUNS IS NAMED');
{
  const w = world('named'), c = await conversation(w, 'Fix the page', { wrote: null }); await c.command(); const seen = () => [c.row().engine, w.k.list().browsers[c.id].engine];
  const measured = seen(), odd = w.k.noteRunning(c.id, 'Another thing, no version'), own = w.k.noteRunning(c.id, 'HeadlessChrome/154.0.8012.99'), twice = w.k.noteRunning(c.id, 'HeadlessChrome/154.0.8012.99'), after = seen();
  await stop(w, c); const stopped = c.row().engine, late = w.k.noteRunning(c.id, 'Chrome/1.2.3.4'), named = w.k.createProfile({ label: 'Work', browser: { kind: 'default' } }); await w.k.start(named.id, { why: 'test' });
  ok(measured.every((x) => J(x) === J({ name: NAME, version: '154.0.8012.20' })) && odd === false && own === true && twice === false && after.every((x) => J(x) === J({ name: NAME, version: '154.0.8012.99' })), 'until it has answered, the version its program was measured with; then its own word, once; a word with no version says nothing', { measured, odd, own, after });
  ok(J(stopped) === J({ name: NAME, version: '154.0.8012.99' }) && late === false && J(w.k.list().defaultEngine) === J({ value: ENGINE, name: NAME }) && w.k.list().browsers[named.id].engine.name === 'Chrome', 'stopped: what it ran last; the default by its name, for the hover; a saved profile has its engine too', { stopped, late, def: w.k.list().defaultEngine });
  // (the table is read once for all that asks in one go: each of these turns of the plugin is a moment of its own, as the loader's are)
  const turned = async (off) => { await setImmediate(); table.off = off; }, tell = async () => { await setImmediate(); w.k.noteEngines(); };
  await turned(true); const none = w.k.list().defaultEngine; await turned(false); const told0 = w.told.length, since = () => w.told.length - told0; await tell(); const first = since(); await tell(); const same = since(); await turned(true); await tell(); await turned(false); await tell(); const moved = since();
  ok(J(none) === J({ value: ENGINE, name: null }) && J([first, same, moved]) === J([1, 1, 3]), 'a default that is off here has no name to show; the first word of a plugin with an engine behind a hub\'s start is told to the pages, as it turned off and on; another change of the plugins is not', { none, first, same, moved });
}

console.log('⑦ EVERY OLDER ONE BY ONE PRESS');
{
  const older5 = async (w) => {
    const out = { flights: await older(w, 'Book the flights'), form: await older(w, 'Fill in the form'), newer: await older(w, 'Read the invoices', { wrote: '155.0.8100.4' }), gone: await older(w, 'Check the bank'), nothing: await older(w, 'Look something up', { folder: false }) };
    await out.form.command(); fs.rmSync(path.join(out.gone.dir, 'Last Version')); fs.mkdirSync(path.join(out.gone.dir, 'Last Version')); return out;   // one runs; one's folder cannot be read
  };
  const w = world('all'), c = await older5(w), mine = await conversation(w, 'My own pick', { wrote: '153.0.7990.11' }); await press(w, mine); await mine.command(); await stop(w, mine); const picked = mine.row().next.is;
  const plan = await w.k.ownEngines(), other = await thrown(() => w.k.ownEngines({ act: true, engine: 'default' })), before = Object.values(c).map((x) => x.record().browser || null);
  // between the question and the press: one that stays can go now, one that was to go cannot any more, one is not there any more
  const ids = plan.go.map((x) => x.profileId), slow = await older(w, 'Water the plants'), left = await older(w, 'Pack the bags'), asked = [...ids, slow.id, left.id]; await resumed(w, left); fs.rmSync(path.join(slow.dir, 'Last Version')); fs.mkdirSync(path.join(slow.dir, 'Last Version'));
  fs.rmdirSync(path.join(c.gone.dir, 'Last Version')); fs.writeFileSync(path.join(c.gone.dir, 'Last Version'), '153.0.7990.11'); const at1 = fake.launches().length;
  const silent = await w.k.ownEngines({ act: true, engine: ENGINE, ids: asked }), told0 = w.told.length, did = await w.k.ownEngines({ act: true, engine: ENGINE, ids: asked, oneWay: true }), told = w.told.length - told0, rows = Object.fromEntries(Object.entries(c).map(([k, x]) => [k, x.row().next && x.row().next.is]));
  const names = (xs) => xs.map((x) => x.label.replace('(ephemeral) ', '')).sort(), whys = (r) => r.stay.map((x) => [names([x])[0], x.why]).sort(), again = await w.k.ownEngines();
  ok(picked === 'picked' && J(names(plan.go)) === J(['Book the flights', 'Fill in the form']) && J(plan.stay.map((x) => [x.label.replace('(ephemeral) ', ''), x.why, x.version || null]).sort()) === J([['Check the bank', 'unread', null], ['Read the invoices', 'older', '154']]) && plan.name === NAME && plan.oneWay === true && before.every((x) => x === null), 'the question: who goes and, by name, who stays and why; nothing is changed by asking; one that keeps nothing goes by itself, and a person\'s own pick is not among them', { plan, before });
  ok(!!other && other.code === 'default_engine_moved' && J(names(did.go)) === J(['Book the flights', 'Fill in the form']) && J(whys(did)) === J([['', 'gone'], ['Water the plants', 'unread']]) && J(rows) === J({ flights: 'asked', form: 'asked', newer: 'older', gone: 'stays', nothing: 'moves' }) && c.flights.record().browser.id === EID && !c.form.record().browser && fake.launches().length === at1, 'the press: one that stands still goes, one that runs goes at its next start, the others are as they were, also the one that could go by now; one that was counted and cannot any more is named with the reason; asked about another default than there is now: refused', { other: other && other.code, did, rows });
  ok(silent.go.length === 0 && J(whys(silent)) === J([['', 'gone'], ['Book the flights', 'oneway'], ['Fill in the form', 'oneway'], ['Water the plants', 'unread']]), 'one that would go one way by now, where the question had not said so, stays and is named', silent);
  ok(told === 1 && J(names(again.go)) === J(['Check the bank']) && c.flights.signIn(), 'the pages are told once for all of them; the one whose folder answers again is in the next question', { told, again });
  const wr = world('all-anyway', builder('all-anyway', 'if (!v || !goes(v)) { stay.push(', 'if (!v) { stay.push(')), r = await older(wr, 'Read the invoices', { wrote: '155.0.8100.4' }); await wr.k.ownEngines({ act: true, engine: ENGINE, ids: [r.id], oneWay: true });
  ok(r.record().browser && r.record().browser.id === EID, 'RED: the verdict not asked: one whose sign-ins the engine cannot open goes with the others', r.record().browser);
  const wc = world('counted-anew', builder('counted-anew', '(act ? counted.has(p.id) : isOlder(ownNextOf(p)))', 'isOlder(ownNextOf(p))')), ra = await older(wc, 'Book the flights'), rb = await older(wc, 'Check the bank'); await wc.k.ownEngines({ act: true, engine: ENGINE, ids: [ra.id], oneWay: true });
  const wo = world('one-way-unsaid', builder('one-way-unsaid', 'if (act && v.oneWay === true && saidOneWay !== true) {', 'if (false) {')), ro = await older(wo, 'Book the flights'); await wo.k.ownEngines({ act: true, engine: ENGINE, ids: [ro.id] });
  ok(!!rb.record().browser && !!ro.record().browser, 'RED each: counted anew at the press, one goes that the question had not named; one goes one way, which the question had not said', [rb.record().browser, ro.record().browser]);
}

console.log('⑧ ITS RECORD GOES AND ITS FOLDER STAYS');
/** nothing is noted of its engine, as in every list written before that was */
const unnoted = (w, c, wrote) => { w.kept._load().entries[c.key].engine = null; if (wrote) fs.writeFileSync(path.join(c.dir, 'Last Version'), wrote); };
const early = async (x, name, wrote, how) => { const o = await older(x, name); await resumed(x, o); unnoted(x, o, wrote); x.fleet = how; return o; };   // ended before anything was noted; `how`: the default as it comes back
const stands = (c) => ({ runs: c.runs(), next: c.row().next && [c.row().next.is, c.row().next.name], signIn: c.signIn(), heard: c.w.k.takeEngineNote(c.id) });
{
  const w = world('resumed'), a = await older(w, 'Book the flights'), ra = await resumed(w, a); await a.command(); const oa = stands(a);
  ok(ra.gone && a.id !== ra.id && J(oa) === J({ runs: 'Chrome', next: ['stays', NAME], signIn: true, heard: null }), 'ended and resumed, and the default is another one meanwhile: a new record over its sign-ins, on the engine that it had; it stays till a person presses', { ra, oa });
  const b = await older(w, 'Read the invoices'); await b.command(); const ib = b.id; w.k.detach({ browserKey: b.key, by: 'agent' }); await b.command(); const ob = stands(b);
  ok(b.id !== ib && J(ob) === J({ runs: 'Chrome', next: ['stays', NAME], signIn: true, heard: null }), 'its agent lets its browser go and asks for one again: no agent moves an engine that way', { ob });
  const c = await conversation(w, 'Check the bank', { wrote: '153.0.7990.11' }); await press(w, c); const rc = await resumed(w, c); await c.command(); const oc = stands(c);
  ok(rc.gone && J(oc) === J({ runs: 'Chrome', next: ['picked', NAME], signIn: true, heard: `your browser runs Chrome from now on, no longer ${NAME} 153` }), 'what a person picked holds, and what its agent has not heard yet is said at the next command', { rc, oc });
  const d = await older(w, 'Fill in the form'); await d.command(); await toEngine(w, d); const rd = await resumed(w, d); await d.command(); const od = stands(d);
  ok(rd.gone && J(od) === J({ runs: 'the engine', next: null, signIn: true, heard: `your browser runs ${NAME} 154 from now on, no longer Chrome 153` }), 'a press that waited for its next start is taken by it', { rd, od });
  const e = await older(w, 'Compare prices'); await toEngine(w, e); const re = await resumed(w, e); fs.writeFileSync(FAILS, '1'); const fell = await thrown(e.command); fs.rmSync(FAILS); await e.command(); const oe = stands(e);
  ok(re.gone && !!fell && J(oe) === J({ runs: 'Chrome', next: ['back', NAME], signIn: true, heard: null }), 'a move that no start had followed: where the engine does not start, the one before it is still known', { re, fell: fell && fell.code, oe });
  // the note does not reach the disk: the record stays, pass after pass, until it has
  const unwritten = async (tag, store = KS) => { const disk = { full: false }, real = require('../src/store-writer.js').storeWriter(), x = world(tag, K, { store, writer: new Proxy(real, { get: (t, k) => (k === 'durable' && disk.full ? async () => false : t[k]) }) }), f = await older(x, 'Fix the page'), pass = async () => { await x.k.reconcile({ graceMs: 0 }).retired; return f.row() !== null; }; x.live.delete(f.key); disk.full = true; const id = f.id, told = (what) => x.said.filter((l) => l.includes(id) && l.includes(what)).length, held = [await pass(), await pass()]; disk.full = false; const out = [...held, await pass()]; f.told = [told('stopping it and removing the record'), told('its record waits')]; return Object.assign(out, { told: f.told }); };
  const f = await unwritten('unwritten'), fr = await unwritten('believed', M.load('src/server/browser-kept.js', anchored(read('src/server/browser-kept.js'), 'return whenWritten({ timeoutMs: NOTE_ENGINE_MS });', "return JSON.stringify(e.engine || null) === JSON.stringify(engine) ? true : whenWritten({ timeoutMs: NOTE_ENGINE_MS });", 'the note RED'), 'believed'));
  ok(J(f) === J([true, true, false]) && J(f.told) === J([1, 1]) && J(fr) === J([true, false, false]), 'its engine could not be written beside its folder: the record stays, and goes once it is on the disk; the journal says once that it waits, and why. RED: gone at the second pass, though nothing was written', { f, told: f.told, fr });
  // a press in the middle of that
  const late = async (x) => { const c = await older(x, 'Water the plants'), note = x.kept.noteEngine; let said; x.kept.noteEngine = async (...a) => { const r = await note(...a); if (said === undefined) said = await toEngine(x, c); return r; }; await resumed(x, c); x.kept.noteEngine = note; await c.command(); return [said, c.runs(), c.signIn()]; };
  const lp = await late(w), lr = await late(world('noted-once', M.load(KEEPER, anchored(read(KEEPER), 'if (JSON.stringify(facts()) === JSON.stringify(f)) return true;', 'return true;', 'the note RED once'), 'noted-once')));
  ok(J(lp) === J([null, 'the engine', true]) && lr[1] === 'Chrome', 'a press while its record goes is noted too. RED: noted once, it is lost', { lp, lr });
  // the hub ends: once with its conversations running on, once with the computer
  const g = await older(w, 'Plan the trip'); await g.command(); await toEngine(w, g); await stop(w, g); const h = await older(w, 'Sort the mail'), hp = await toEngine(w, h), ends = async (x) => { x.k.shutdown(); x.kept.shutdown(); await new Promise((r) => setTimeout(r, 250)); }; await ends(w);
  const w2 = world('resumed-2', K, { over: w }); g.w = h.w = w2; await w2.k.boot(); const ig = [g.row() && g.row().next.is, h.row() && h.row().next.is]; await g.command(); const og = stands(g);
  ok(hp === null && J(ig) === J(['asked', 'asked']) && og.runs === 'the engine' && og.signIn && og.heard !== null, 'the next hub over the same folder: the presses that wait wait on, and are taken', { ig, og });
  await stop(w2, g); await ends(w2); const carried = [...w2.live]; w2.live.clear(); const w3 = world('resumed-3', K, { over: w2 }); g.w = h.w = w3; await w3.k.boot(); await w3.k.reconcile({ graceMs: 0 }).retired; const none = [g.row(), h.row()]; carried.forEach((k) => w3.live.add(k)); await h.command(); w3.fleet = onChrome; await g.command();
  ok(J(none) === J([null, null]) && h.runs() === 'the engine' && g.runs() === 'the engine' && J([g.row().next.is, g.row().next.name]) === J(['stays', 'Chrome']), 'the computer started anew: no conversation runs, so every record goes; each comes back as it was, under whatever default there is now', { none, h: stands(h), g: stands(g) });
}
{
  // nothing was noted: the folder is asked
  const w = world('unnoted'), back = async (name, wrote, how = older) => { const c = await how(w, name); await resumed(w, c); unnoted(w, c, wrote); const said = await thrown(c.command); return { c, said }; };
  const a = await back('Book the flights'), oa = stands(a.c);
  const b = await early(w, 'Read the invoices', '149.0.1.2', onChrome), bs = await thrown(b.command), ob = stands(b), c = await back('Check the bank', '154.0.8012.20', conversation), oc = stands(c.c); w.fleet = onEngine;
  ok(J([oa.runs, oa.next]) === J(['Chrome', ['stays', NAME]]) && bs === null && J([ob.runs, ob.next]) === J(['Chrome', null]) && J([oc.runs, oc.next]) === J(['the engine', ['stays', 'Chrome']]) && [oa, ob, oc].every((x) => x.signIn && x.heard === null), 'its folder says which version wrote there: the engine of that version has it, else Chrome where that is the default, for it goes up by itself; never the default of the day over what an engine left', { oa, ob, oc });
  // none of that version, and the default is an engine that is newer: a person says it, on its row
  const kernel = { engine: ENGINE, name: NAME }, chrome = { engine: 'default', name: 'Chrome' }, begun = (c) => fake.launches().filter((x) => x.ns === 'vs-' + c.key).length, q = await back('Order the books', '149.0.1.2'), qr = q.c.row().cannot, qv = await w.k.ownEngineView(q.c.id, ENGINE), q1 = await back('Send the parcel', '149.0.1.2'), once = [begun(q.c), begun(q1.c)];   // (its first browser, before it ended)
  ok(!!q.said && q.said.code === 'own_engine_asked' && q.said.message.includes(`«Use ${NAME}…» or «Use Chrome…»`) && J(qr) === J({ name: NAME, why: 'asked', wrote: 149, to: kernel, also: chrome }) && J(once) === J([1, 1]) && q.c.signIn() && J([qv.is, qv.oneWay, qv.from.name, qv.wrote]) === J(['keeps', true, 'Chromium', 149]), 'a newer default, and Chrome is newer too: nothing is started, by name, and its row has both presses; the question of each says that it goes one way', { said: q.said && q.said.message, qr, qv, once });
  const qk = await toEngine(w, q.c); await q.c.command(); const ok0 = stands(q.c), qc = await press(w, q1.c); await q1.c.command(); const ok1 = stands(q1.c);
  ok(qk === null && J(ok0) === J({ runs: 'the engine', next: null, signIn: true, heard: `your browser runs ${NAME} 154 from now on, no longer Chromium 149` }) && qc === null && J(ok1) === J({ runs: 'Chrome', next: ['picked', NAME], signIn: true, heard: 'your browser runs Chrome from now on, no longer Chromium 149' }), 'either press takes it there, also the one for the engine that it stands on already, and its sign-ins stay; its agent hears what it runs now', { qk, ok0, qc, ok1 });
  // the press that was taken does not come up: nothing was before it, so nothing is let at the folder in its place
  const first = async (x) => { const o = await early(x, 'Renew the pass', '149.0.1.2', onEngine); await thrown(o.command); await press(x, o); fs.writeFileSync(FAILS, '1'); await thrown(o.command); fs.rmSync(FAILS); const cannot = o.row().cannot; await o.command(); return [o.runs(), cannot && cannot.why, cannot && cannot.to && cannot.to.engine]; };
  const f1 = await first(w), f1r = await first(world('something-before', builder('something-before', 'if (!first && !BB.sameChoice(to, was.browser)) p.engineWas = ', 'if (!BB.sameChoice(to, was.browser)) p.engineWas = ')));
  ok(J(f1) === J(['Chrome', 'failed', ENGINE]) && f1r[0] === 'the engine', 'the engine that the person took does not come up: its row says so and has the other press; no other engine is put there. RED: the default is, with no press', { f1, f1r });
  // no build of Chrome is installed, so its version is not known (a computer with its system's own Chrome, a container)
  const system = async (x, how, wrote = '153.0.7990.11') => { const o = await early(x, 'Look at the map', wrote, how), at = fake.launches().length; fs.writeFileSync(PATHED, '#!/bin/sh\nexit 1\n', { mode: 0o755 }); fs.renameSync(BUILDS, AWAY); let said, row; try { said = await thrown(o.command); row = o.row(); } finally { fs.renameSync(AWAY, BUILDS); fs.rmSync(PATHED); x.fleet = onEngine; }   // (…and the Chrome on the PATH does not say its version)
    return { o, code: said && said.code, runs: fake.launches().length > at ? o.runs() : null, to: row && row.cannot && [row.cannot.to, row.cannot.also], signIn: o.signIn() }; };
  const s1 = await system(w, onEngine), s2 = await system(w, onChrome), wu = world('merely-newer', builder('merely-newer', 'const has = BB.ownEngineOfFolder({ wrote, engines, want }),', "const has = (engines.find((e) => Number.isInteger(e.major) && e.major > wrote) || { value: 'default' }).value,")), s3 = await system(wu, onEngine), s4 = await system(wu, onChrome);
  ok(J([s1.code, s1.runs, s1.to, s1.signIn]) === J(['own_engine_asked', null, [kernel, chrome], true]) && J([s2.code, s2.runs, s2.signIn]) === J([null, 'Chrome', true]), 'nobody knows the version of the Chrome here, and an engine is newer than what wrote there: under a default that is that engine a person is asked; under Chrome it is Chrome, as at every start before', { s1, s2 });
  ok(s3.runs === 'the engine' && s4.runs === 'the engine', 'RED: the engine that is merely newer has the folder by itself, one way, also where the default is Chrome', { s3, s4 });
  // an engine of the owner's whose version nobody has measured, and a Chrome that is too old
  const said0 = table.version; table.version = null; const u = await back('Plan the garden', '156.0.1.2'), ur = u.c.row().cannot, uv = await w.k.ownEngineView(u.c.id, ENGINE), no = await toEngine(w, u.c), yes = await toEngine(w, u.c, { confirmed: true }); await u.c.command(); table.version = said0;
  ok(!!u.said && u.said.code === 'own_engine_asked' && !/every engine/.test(u.said.message) && J([ur.to, ur.also]) === J([kernel, { ...chrome, empty: true }]) && uv.is === 'unknown' && !!no && no.code === 'downgrade_unknown' && yes === null && u.c.runs() === 'the engine' && u.c.signIn(), 'the version of the default engine is not known: it is not said to be older; a person may take it with a word for that, or start empty on Chrome', { said: u.said && u.said.message, ur, uv, no: no && no.code, yes: yes && yes.code, runs: u.c.runs() });
  // the engine that wrote there cannot run just now (its program is on its way here), and the Chrome here is older
  const away = async (x) => { const o = await early(x, 'Fix the roof', '154.0.8012.20', onChrome); table.gone = true; const said = await thrown(o.command), row = o.row().cannot, no = await toEngine(x, o); table.gone = false; await thrown(o.command); x.fleet = onEngine; return { code: said && said.code, to: row && [row.to, row.also], no: no && no.code, runs: o.runs(), signIn: o.signIn() }; };
  const a1 = await away(w), a2 = await away(world('missing-is-older', builder('missing-is-older', '      engines.push({ value, major: v.ok && Number.isInteger(v.major) ? v.major : null });', '      if (v.ok) engines.push({ value, major: v.major });')));
  ok(J(a1) === J({ code: 'own_engine_asked', to: [kernel, { ...chrome, empty: true }], no: 'browser_engine_kernel_missing', runs: 'the engine', signIn: true }) && a2.code === 'own_engine_older', 'the engine whose version nobody can read just now is not said to be older: its row offers it beside the empty start; once it is here it has its folder by itself. RED: every engine is said to be older, and the one press removes the sign-ins', { a1, a2 });
  // its folder says no version, and the default engine is off; then it is on again
  const z = await early(w, 'Learn the poem', null, onEngine); fs.rmSync(path.join(z.dir, 'Last Version')); await setImmediate(); table.off = true; const z1 = await thrown(z.command); table.off = false; await setImmediate(); const z2 = await thrown(z.command), zr = z.row().cannot;
  ok(!!z1 && z1.code === 'browser_engine_missing' && z1.message.includes('«Use Chrome…»') && !z1.message.includes(EID + '…') && !!z2 && z2.code === 'own_engine_asked' && /which version last wrote/.test(z2.message) && J(zr) === J({ name: NAME, why: 'asked', wrote: null, to: kernel, also: chrome }) && z.signIn(), 'nobody knows what wrote there: the default engine is asked whether it can run before its press is offered, and then a person says which engine it is', { z1: z1 && z1.message, z2: z2 && z2.message, zr });
  // which plugins are on cannot be read just now
  const e = await older(w, 'Call the school'); await resumed(w, e); unnoted(w, e, '149.0.1.2'); table.unread = true; const eu = await thrown(e.command), er = e.row().cannot; table.unread = false;
  ok(!!eu && eu.code === 'plugin_registry_unread' && !eu.message.includes('«') && er === null, 'the list of plugins does not read: refused by that name, and no button is named, for its row has none', { said: eu && eu.message, er });
  const d = await back('Compare prices', '156.0.1.2'), cannot = d.c.row().cannot, n0 = fake.launches().length, again = await thrown(d.c.command), empty = await thrown(() => w.k.setOwnEngine({ profileId: d.c.id, engine: ENGINE, empty: true })); await d.c.command();
  ok(!!d.said && d.said.code === 'own_engine_older' && d.said.message.includes(`«Start empty on ${NAME}…»`) && J(cannot) === J({ name: NAME, why: 'older', to: { engine: ENGINE, name: NAME, empty: true } }) && again.code === 'own_engine_older' && empty === null && fake.launches().length === n0 + 1 && !d.c.signIn() && d.c.runs() === 'the engine', 'every engine here is older than what wrote there: nothing is started, by name, and its row has the press that the refusal names', { said: d.said && d.said.message, cannot, empty });
  const f = await older(w, 'A slow disk'); await resumed(w, f); unnoted(w, f); fs.rmSync(path.join(f.dir, 'Last Version')); fs.mkdirSync(path.join(f.dir, 'Last Version')); const mute = await thrown(f.command); fs.rmdirSync(path.join(f.dir, 'Last Version')); fs.writeFileSync(path.join(f.dir, 'Last Version'), '153.0.7990.11'); await f.command();
  ok(!!mute && mute.code === 'kept_unconfirmed' && f.runs() === 'Chrome' && f.signIn(), 'a folder that gives no answer: no engine is let at it unasked; it starts once the folder answers', { mute: mute && mute.code, runs: f.runs() });
  // …and one whose folder takes no note either goes without it, as such a start always did: that opens nothing
  const o = await older(w, 'Learn the song'); await resumed(w, o); unnoted(w, o); fs.rmSync(path.join(o.dir, 'Last Version')); fs.mkdirSync(path.join(o.dir, 'Last Version')); const gate = w.kept.startGate; w.kept.startGate = async () => ({ kept: false, code: 'kept_note_unwritten' }); const og = await thrown(o.command); w.kept.startGate = gate;
  ok(og === null && o.record().dir === null && o.row().state === 'ready' && o.signIn(), 'a folder that answers to nothing: its browser starts without it, and the folder is left as it is', { og: og && [og.code, og.message], dir: o.record() && o.record().dir });
  const g = await older(w, 'Water the plants'); await resumed(w, g); unnoted(w, g, '149.0.1.2'); table.silent = true; const silent = await thrown(g.command), why = g.row().cannot; const way = await press(w, g); await g.command(); table.silent = false;
  const i = await older(w, 'Pack the bags'); await resumed(w, i); unnoted(w, i, '149.0.1.2'); await setImmediate(); table.off = true; const ie = await thrown(i.command), gone = [ie && ie.code, ie && ie.message.includes('Change build'), !!ie && ie.message.includes('«Use Chrome…»'), i.row().cannot && i.row().cannot.why]; table.off = false; await setImmediate();
  ok(!!silent && silent.code === 'browser_engine_unanswered' && silent.message.includes('«Use Chrome…»') && !silent.message.includes('Change build') && !!why && why.why === 'silent' && way === null && g.runs() === 'Chrome' && g.signIn() && gone.join() === 'browser_engine_missing,false,true,off', 'the default engine gives no answer where that would decide, or its plugin is off: refused by name, and the press that is named is there and helps', { gone, silent: silent && silent.message, why, way, runs: g.runs() });
  // its folder is a saved profile's by now
  const saved = async (x) => { const o = await early(x, 'Keep the list', '149.0.1.2', onEngine); x.k.adoptDirectory({ label: 'Saved', dir: o.dir }); const e = await thrown(o.command); return [e && e.code, o.row() && o.row().cannot && o.row().cannot.why]; };
  const v1 = await saved(w), v2 = await saved(world('asks-of-a-profile', M.load(KEEPER, anchored(read(KEEPER), ' || (onKeptDir(p) && folderTakenBy(bk))) break;', ') break;', 'the record RED a profile'), 'asks-of-a-profile')));
  ok(J(v1) === J(['resume_adopted', null]) && J(v2) === J(['own_engine_asked', 'asked']), 'its folder became a saved profile\'s: refused by that name, and its row offers no engine for it. RED: the person is asked which engine opens a folder that is no longer this one\'s', { v1, v2 });
  // a computer with no other engine than Chrome, the default: nothing to choose, so nothing is asked, also where the folder does not answer
  const plain = async (x) => { const c = await older(x, 'Sort the mail'); await resumed(x, c); unnoted(x, c); fs.rmSync(path.join(c.dir, 'Last Version')); fs.mkdirSync(path.join(c.dir, 'Last Version')); x.fleet = onChrome; await setImmediate(); table.off = true; const e = await thrown(c.command); table.off = false; x.fleet = onEngine; await setImmediate(); return e && e.code; };
  const p0 = await plain(w), p1 = await plain(world('asks-anyway', builder('asks-anyway', "if (ctx.defaultEngineNow().value === 'default' && !ctx.engineIds().length) {", 'if (false) {')));
  ok(p0 === null && p1 === 'kept_unconfirmed', 'no other engine than Chrome on this computer: a start goes as it always went. RED: it is asked all the same, and a slow folder refuses a start that has nothing to choose', { p0, p1 });
  // RED each: the new record on the default of the day; what was noted not given back
  const keeperRed = (tag, from, to) => M.load(KEEPER, anchored(read(KEEPER), from, to, 'the record RED ' + tag), tag);
  const wd = world('default-of-the-day', keeperRed('default-of-the-day', ' if (B.isBrowserKey(bk)) np.engineUnsure = true;', '')), rd = await older(wd, 'Book the flights'); await resumed(wd, rd); unnoted(wd, rd); await rd.command();
  const wb = world('not-given-back-2', keeperRed('not-given-back-2', 'if (!ownKeptBack(np)) {', 'if (true) {')), rp = await conversation(wb, 'Check the bank', { wrote: '153.0.7990.11' }); await press(wb, rp); await resumed(wb, rp); await rp.command(); const rw = await older(wb, 'Fill in the form'); await rw.command(); await toEngine(wb, rw); await resumed(wb, rw); await rw.command();
  ok(rd.runs() === 'the engine' && rd.signIn(), 'RED: the default of the day over a folder that Chrome wrote', stands(rd));
  ok(rp.row().next.is === 'stays' && rw.runs() === 'Chrome', 'RED: what was noted is not given back: a person\'s pick and a press that waited are lost', [stands(rp), stands(rw)]);
}

console.log('⑧b THE LANGUAGE OF THIS SERVER\'S EXIT, WHICHEVER PROGRAM THE BROWSER WILL BE');
{
  // (row B-1c15, 主开发 r18976) a conversation's file is written as the conversation starts; the browser that starts from it may be another program's by then
  const LANG = ['--lang=ja-JP', '--accept-lang=ja-JP'], abroad = (w) => w.k.serverExit.keep({ timezone: 'Asia/Tokyo', country: 'JP' });
  const composed = (tag, KM) => { const w = world(tag, KM); w.be = BE.create({ dataDir: w.dataDir, homeDir: HOME, log: quiet, socketDirBase: path.join(ROOT, 's' + (++n)), spawnEnvArgs: (key, o) => w.k.spawnEnvArgs(key, o) }); return w; }, again = (w, c) => w.be.envFor({ browserKey: c.key, cwd: HOME });
  const shows = (c) => { const l = fake.launches().filter((x) => x.ns === 'vs-' + c.key).at(-1) || {}, a = (l.config || {}).args; return { runs: c.runs(), tz: l.tz || null, lang: (Array.isArray(a) ? a.map(String) : String(a || '').split(/[,\n]/).map((x) => x.trim())).filter((x) => /^--(accept-)?lang=/.test(x)) }; };
  const back = async (tag, KM) => { const w = composed(tag, KM); abroad(w); const c = await older(w, 'Book the flights'), r = await resumed(w, c); await again(w, c); await c.command(); return { gone: r.gone, ...shows(c) }; };
  const moved = async (tag, KM) => { const w = composed(tag, KM); abroad(w); const c = await conversation(w, 'Check the bank', { wrote: '153.0.7990.11' }), first = shows(c); await press(w, c); await c.command(); return { first, then: shows(c) }; };
  const BYDAY = M.load(KEEPER, anchored(read(KEEPER), 'if (view && view.languageOut !== true) return [];', "if (runs ? view : ((p.id ? p.browser : policyChoice()) || {}).kind === 'plugin') return [];", 'the file RED'), 'file-by-the-day');
  const a = await back('abroad'), ar = await back('abroad-red', BYDAY), tokyo = { runs: 'Chrome', tz: 'Asia/Tokyo', lang: LANG };
  ok(J(a) === J({ gone: true, ...tokyo }) && J(ar) === J({ gone: true, ...tokyo, lang: [] }), 'the default is a plugin\'s engine, its record went with its conversation, and its browser stays on the Chrome that was noted: this server\'s clock and its language, both. RED: the file goes by the default of the day, and that Chrome shows the clock alone', { a, ar });
  const b = await moved('moved-abroad'), brr = await moved('moved-abroad-red', BYDAY);
  ok(J(b) === J({ first: { runs: 'the engine', tz: null, lang: [] }, then: tokyo }) && J(brr.then) === J({ ...tokyo, lang: [] }), 'one that a person moves to Chrome while its conversation goes on: the engine was started without the two switches, though its file has them, and the Chrome has both. RED: the clock alone', { b, brr });
  // an engine that runs from a file that named no language goes on with it: its view would change under its page
  const w = composed('from-before'), c = await conversation(w, 'Read the news'); await c.command(); abroad(w); const runs = w.k.spawnEnvArgs(c.key).length; await stop(w, c); const ended = w.k.spawnEnvArgs(c.key).length;
  ok(c.runs() === 'the engine' && J([runs, ended]) === J([0, 2]), 'an engine that runs from a file of before keeps that file\'s words until it has ended', { runs, ended });
}

console.log('⑨ AN ENGINE THAT FAILS');
{
  const w = world('fails'), stamp = (c, v) => fs.writeFileSync(path.join(c.dir, 'Last Version'), v), chromeTo = { engine: 'default', name: 'Chrome' };
  const failing = async (fn) => { fs.writeFileSync(FAILS, '1'); try { return await thrown(fn); } finally { fs.rmSync(FAILS); } };
  const a = await conversation(w, 'Book the flights'); table.silent = true; const said = await thrown(a.command), mute = a.row(), bill = w.todos.length; table.silent = false; await a.command();
  ok(!!said && said.code === 'browser_engine_unanswered' && said.message.includes('«Use Chrome…» on its row') && J(mute.cannot) === J({ name: NAME, why: 'silent', to: chromeTo }) && mute.next === null && bill === 0 && a.row().cannot === null, 'the default engine gives no answer: the press that the refusal names is on its row; no notice is filed, and a browser that is ready ends it', { said: said && said.message, cannot: mute.cannot, bill });
  await stop(w, a); const down = await failing(a.command), fell = a.row().cannot; await a.command();
  ok(!!down && down.code === 'launch_failed' && J(fell) === J({ name: NAME, why: 'failed', to: chromeTo }) && a.row().cannot === null, 'one first made on an engine that does not come up: said on its row, with the press', { down: down && down.code, fell });
  // moved, it wrote in the folder and did not come up: there is no way back
  const none = async (x) => { const c = await older(x, 'Compare prices'); await toEngine(x, c); const out = [await failing(c.command)]; stamp(c, '154.0.8012.20'); out.push(await failing(c.command)); const asked = table.asked; out.push(await failing(c.command)); return { c, codes: out.map((e) => e && e.code), last: out[2], row: c.row(), starts: table.asked - asked }; };
  const b = await none(w), before = b.c.runs(); w.ahead += 6 * 60e3; await b.c.command();
  ok(J(b.codes) === J(['launch_failed', 'launch_failed', 'own_engine_failed']) && b.last.message.includes('«Use Chrome…»') && J(b.row.cannot) === J({ name: NAME, why: 'failed', to: chromeTo }) && before === 'Chrome' && b.c.runs() === 'the engine' && b.c.row().cannot === null && b.c.signIn(), 'an engine that wrote there and does not come up, with Chrome too old by then: tried twice, then not at every command, by name; its row has the press; some minutes later it is tried again', { codes: b.codes, said: b.last && b.last.message, cannot: b.row.cannot, runs: b.c.runs() });
  // …no Chrome is installed here, so nobody knows its version: the folder's own stamp is the proof
  // (`carried`: a browser that was stopped at the update, whose record says no version; `wrote: false`: the engine that failed wrote nothing)
  const nobody = async (x, { carried = false, wrote = true } = {}) => { const c = await older(x, 'Plan the trip'); if (carried) delete c.record().lastChromiumMajor; await toEngine(x, c); await failing(c.command); if (wrote) stamp(c, '154.0.8012.20'); fs.writeFileSync(PATHED, '#!/bin/sh\nexit 1\n', { mode: 0o755 }); fs.renameSync(BUILDS, AWAY); try { await c.command(); } finally { fs.renameSync(AWAY, BUILDS); fs.rmSync(PATHED); } return c.runs(); };   // (…and the Chrome on the PATH does not say its version)
  const kept = [await nobody(w), await nobody(w, { carried: true }), await nobody(w, { wrote: false }), await nobody(w, { carried: true, wrote: false })];
  ok(J(kept) === J(['the engine', 'the engine', 'Chrome', 'Chrome']), 'no build of Chrome is installed, so its version is not known: it is not let at a folder that the newer engine has written in since the move, also where the record had no version of its own; where that one wrote nothing it has it again', { kept });
  // Chrome was the way out, and does not come up; the plugin is on again
  const out = async (x) => { table.version = 'Chromium 150.0.7871.186'; const c = await conversation(x, 'Call the plumber', { wrote: '150.0.7871.186' }); table.off = true; await thrown(c.command); const way = await press(x, c), first = await failing(c.command), still = await failing(c.command); table.off = false; await setImmediate(); const last = await thrown(c.command); table.version = 'Chromium 154.0.8012.20'; return { way, first: first && first.code, still: still && still.code, last: last && last.code, runs: c.runs(), next: c.row().next && [c.row().next.is, c.row().next.name, c.row().next.engine], counted: (await x.k.ownEngines()).go.length + (await x.k.ownEngines()).stay.length }; };
  const c = await out(world('no-chrome'));
  ok(J(c) === J({ way: null, first: 'launch_failed', still: 'launch_failed', last: null, runs: 'the engine', next: ['back', 'Chrome', 'default'], counted: 0 }), 'moved to Chrome while its plugin was off, and Chrome does not come up here: the engine before it is asked at each start, and it has it again once its plugin is on; the button of its row is for the engine that the row names, and the press for all the older ones does not count it', c);
  // an engine that never answers holds up nobody for long
  const held = async (x, ms) => { const o = await older(x, 'Look something up', { folder: false }); let go = null; table.hang = new Promise((r) => { go = r; }); const at = Date.now(), run = o.command().then(() => o.runs(), (e) => e.code), first = await Promise.race([run, new Promise((r) => setTimeout(() => r('waits on'), ms))]); table.hang = null; go(null); await run; return { first, s: Math.round((Date.now() - at) / 1000) }; };
  const h = await held(w, 40000);
  ok(h.first === 'Chrome', 'the default is an engine that never answers: a browser that keeps nothing starts as it is, some seconds later', h);
  // two commands at once wait for one start, which fails: one failure
  const joined = async (x) => { const o = await conversation(x, 'Feed the fish'); fs.writeFileSync(FAILS, '1'); const said = await Promise.all([thrown(o.command), thrown(o.command)]); fs.rmSync(FAILS); return [...said.map((e) => e && e.code), o.record().engineFailed.n]; };
  const j2 = await joined(w), jr = await joined(world('each-command', builder('each-command', ' || failures.has(e)) return;', ') return;')));
  ok(J(j2) === J(['launch_failed', 'launch_failed', 1]) && jr[2] === 2, 'one failed start counts once, however many commands waited for it. RED: once for each command', { j2, jr });
  // a start that fails by what is not the engine's
  const foreign = async (x, text) => { const o = await older(x, 'Mend the bike'); await toEngine(x, o); x.says = text; const e = await thrown(o.command); x.says = null; const cannot = o.row().cannot; await o.command(); return [e && e.code, cannot && cannot.why, o.runs()]; };
  const says = (tag, KM = K) => { const rt = F.createBrowserRuntime({ env }), x = world(tag, KM, { runtime: { ...rt, launch: async (...a) => (x.says ? { ok: false, stdout: '', stderr: x.says, error: x.says } : rt.launch(...a)) } }); return x; };
  const fw = says('foreign'), fo = [await foreign(fw, 'Socket path too long: /a/long/path'), await foreign(fw, 'invalid config file /somewhere/config.json: invalid type: sequence, expected a string at line 2 column 10'), await foreign(fw, 'the browser did not come up')], fr = await foreign(says('no-cause', M.load(KEEPER, anchored(read(KEEPER), ', ...(fatal ? { reason: fatal.reason } : {}) });', ' });', 'the cause RED'), 'no-cause')), 'Socket path too long: /a/long/path');
  ok(J(fo) === J([['launch_failed', null, 'the engine'], ['launch_failed', null, 'the engine'], ['launch_failed', 'failed', 'Chrome']]) && J(fr) === J(['launch_failed', 'failed', 'Chrome']), 'a start that failed by VibeSpace\'s own settings or by its temp path: no mark on the engine, and the move stands; by the browser itself: marked, and the engine before it has it again. RED: the cause not handed on, the move is undone', { fo, fr });
  // a press waits, its engine takes longer than a start waits: one command goes on without it; the next one, in turn behind it, finds the engine's answer and the browser running
  const beside = async (x) => { const o = await older(x, 'Paint the fence'); await o.command(); await toEngine(x, o); await stop(x, o); let go = null; table.hang = new Promise((r) => { go = r; }); const both = [o.command(), o.command()]; await new Promise((r) => setTimeout(r, 7500)); table.hang = null; go(null); await Promise.all(both); const p = o.record(), nx = o.row().next; return { runs: o.runs(), on: p.browser ? 'the engine' : 'Chrome', next: nx && nx.is, heard: x.k.takeEngineNote(o.id) }; };
  const bs = await beside(w), br = await beside(world('not-looked-again', builder('not-looked-again', '      if (!standsStill(p)) return;   // …and so where another command, which waited no longer, has started it meanwhile\n', '')));
  ok(J(bs) === J({ runs: 'Chrome', on: 'Chrome', next: 'asked', heard: null }) && br.on === 'the engine' && br.runs === 'Chrome', 'a browser that another command has started meanwhile is not moved: the press waits on for its next start. RED: it is written to run the engine while Chrome runs', { bs, br });
  // RED each
  const wm = world('no-mark', builder('no-mark', "    p.engineFailed = { what, code: String(code)", "    if (false) p.engineFailed = { what, code: String(code)")), rm = await conversation(wm, 'Book the flights'); table.silent = true; await thrown(rm.command); table.silent = false; const unmarked = rm.row().cannot;
  const we = world('without-end', builder('without-end', 'const left = BB.ownRetryLeft(p.engineFailed, now());', 'const left = 0;')), re = await none(we);
  const wn = world('stamp-not-read', builder('stamp-not-read', "(b.verdict.is === 'older' || newerThere)", "(b.verdict.is === 'older')")), rn = await nobody(wn), wc = world('record-only', builder('record-only', '!(Number.isInteger(w.wrote) && stamp <= w.wrote)', 'Number.isInteger(p.lastChromiumMajor) && stamp > p.lastChromiumMajor')), rc = await nobody(wc, { carried: true });
  const wo = world('before-not-asked', builder('before-not-asked', '      let older = null;\n', '      let older = null; if (w.failed) return;\n')), ro = await out(wo);
  const wh = world('no-bound', builder('no-bound', 'await (soon ? engineSoon(to.id) : engineFactOf(to.id))', 'await engineFactOf(to.id)')), rh = await held(wh, 9000);
  ok(unmarked === null && re.codes[2] === 'launch_failed' && rn === 'Chrome' && rc === 'Chrome' && ro.runs !== 'the engine' && rh.first === 'waits on', 'RED each: no mark, so no press on its row; the same engine tried at every command; an older Chrome let at the folder, and where the record alone is asked for the version; the engine before it never asked; a start that waits as long as the engine does', { unmarked, codes: re.codes, rn, rc, ro, rh });
}

console.log('⑩ AN OLDER BROWSER IS NEVER LET AT A FOLDER THAT A NEWER ONE WROTE');
{
  const starts = () => fake.launches().length, stamp = (dir, v) => { fs.mkdirSync(path.join(dir, 'Default'), { recursive: true }); fs.writeFileSync(path.join(dir, 'Last Version'), v); }, at150 = async (fn) => { table.version = 'Chromium 150.0.7871.186'; try { return await fn(); } finally { table.version = 'Chromium 154.0.8012.20'; } };
  /** the engine's own program goes back to an earlier version, and nobody moved anything */
  const back = async (x, wrote) => { const c = await conversation(x, 'Book the flights', { wrote }), n0 = starts(), e = await at150(() => thrown(c.command)); return { c, code: e && e.code, said: e && e.message, started: starts() - n0, cannot: c.row().cannot }; };
  const w = world('older'), a = await back(w, '154.0.8012.20'), signs = a.c.signIn(); await a.c.command();
  ok(a.code === 'browser_engine_older' && a.started === 0 && a.said.includes(`«Start empty on ${NAME}…»`) && J(a.cannot) === J({ name: NAME, why: 'older', to: { engine: ENGINE, name: NAME, empty: true } }) && signs && a.c.runs() === 'the engine' && a.c.row().cannot === null, 'its engine went back to an earlier version: the start is refused by name and nothing runs, its row has the press; the engine is new enough again: it starts, with its sign-ins', { code: a.code, said: a.said, cannot: a.cannot });
  const b = await back(w, '152.0.1.2'), way = await press(w, b.c); await at150(() => b.c.command());
  ok(b.code === 'browser_engine_older' && b.said.includes('«Use Chrome…»') && J(b.cannot) === J({ name: NAME, why: 'older', to: { engine: 'default', name: 'Chrome' } }) && way === null && b.c.runs() === 'Chrome' && b.c.signIn(), 'Chrome here is new enough: that is the way out, and nothing is lost', { said: b.said, cannot: b.cannot, way });
  w.fleet = onChrome; const c = await conversation(w, 'Read the invoices', { wrote: '153.0.7990.11' }); stamp(c.dir, '154.0.8012.20'); w.fleet = onEngine; w.k.list(); const ce = await thrown(c.command), cc = c.row().cannot, cw = await toEngine(w, c); await c.command();
  ok(ce && ce.code === 'browser_engine_older' && cc.why === 'older' && cc.to.engine === ENGINE && !cc.to.empty && cw === null && c.runs() === 'the engine' && c.signIn(), 'and the other way round: Chrome is the older one, the default engine can open it', { said: ce && ce.message, cc, cw });
  // …and that engine is starting again in this very second (its plugin is updated): it is no way out yet, and none is offered that would empty the folder; the next command has the press that keeps it (主开发 r19169)
  const soon = async (x) => { x.fleet = onChrome; const s = await conversation(x, 'Call the garage', { wrote: '153.0.7990.11' }); stamp(s.dir, '154.0.8012.20'); x.fleet = onEngine; x.k.list(); table.restarts = true; const e = await thrown(s.command), cannot = s.row().cannot; table.restarts = false; const e2 = await thrown(s.command); return { code: e && e.code, said: e && e.message, cannot, then: [e2 && e2.code, s.row().cannot && s.row().cannot.to.engine, !!(s.row().cannot && s.row().cannot.to.empty)], signIn: s.signIn() }; };
  const s1 = await soon(w), s2 = await soon(world('empties-meanwhile', M.load(KEEPER, anchored(read(KEEPER), 'if (soon && soon.code === ENG.RESTARTS) throw Object.assign(', 'if (false) throw Object.assign(', 'no way out for now'), 'empties-meanwhile')));
  ok(s1.code === 'engine_plugin_restarting' && /older/.test(s1.said) && /try again in some seconds/.test(s1.said) && !s1.said.includes('Start empty') && s1.cannot === null && J(s1.then) === J(['browser_engine_older', ENGINE, false]) && s1.signIn, 'the engine that can open it is starting again just now: refused by that name, and nothing on its row empties the folder; the next command names the engine', s1);
  ok(s2.said.includes('«Start empty on Chrome…»') && s2.cannot && s2.cannot.to.empty === true, 'RED (the restart not looked at): its row offers to start empty', s2);
  // its plugin was off at the refusal before: that mark does not hide this one
  const m = await conversation(w, 'Check the bank'); table.off = true; await thrown(m.command); const off = m.row().cannot.why; await setImmediate(); table.off = false; const me = await at150(() => thrown(m.command));
  ok(off === 'off' && me && me.code === 'browser_engine_older' && m.row().cannot && m.row().cannot.why === 'older', 'its plugin was off, and is on again with an older engine: its row says what holds now', { off, said: me && me.code, cannot: m.row().cannot });
  // no build is installed, and the Chrome of this computer is too old: the press that the refusal names is one that works
  w.fleet = onChrome; const q = await conversation(w, 'Water the plants', { wrote: '153.0.7990.11' }); stamp(q.dir, '156.0.1.2'); fs.writeFileSync(PATHED, '#!/bin/sh\necho "Google Chrome 151.0.1.2"\n', { mode: 0o755 }); fs.renameSync(BUILDS, AWAY);
  const qe = await thrown(q.command), qc = q.row().cannot, qv = await ask(w, q), qp = await press(w, q, { empty: true }), qr = await thrown(q.command); fs.renameSync(AWAY, BUILDS); fs.rmSync(PATHED); w.fleet = onEngine;
  ok(qe && qe.code === 'browser_engine_older' && qc.to.engine === 'default' && qc.to.empty === true && qv.is === 'older' && qv.major === 151 && qp === null && qr === null && !q.signIn(), 'the press is judged by the very program that the start would run: it starts empty', { said: qe && qe.message, qc, is: qv.is, qp: qp && qp.code, qr: qr && qr.code });
  // a saved profile, on an engine and on the automatic Chrome
  const saved = async (x, choice, wrote, label = 'Work') => { const p = x.k.createProfile({ label, browser: choice }, choice.kind === 'plugin' ? { engine: await x.k.engineFactOf(EID) } : {}), rec = x.k.profile(p.id), n0 = starts(); stamp(rec.dir, wrote); const go = () => thrown(() => x.k.start(p.id, { why: 'test' })); return { rec, go, n0 }; };
  const s = await saved(w, { kind: 'plugin', id: EID }, '154.0.8012.20'), se = await at150(s.go), again = await at150(s.go), mark = s.rec.buildMissing && s.rec.buildMissing.code, sn = starts() - s.n0, filed = w.todos.filter((t) => t.text.includes('older than the one that last opened it')); const over0 = w.done.length, fine = await s.go();
  ok(se && se.code === 'browser_engine_older' && again && sn === 0 && se.message.includes('Change build…') && mark === 'browser_engine_older' && filed.length === 1 && filed[0].text === '"Work" cannot start: the browser it runs is older than the one that last opened it' && filed[0].detail.includes('version 154 or newer') && fine === null && !s.rec.buildMissing && w.done.length === over0 + 1, 'a saved profile: refused at every start, told once, with Change build… as the way out; new enough again: it starts, its row says nothing more, and the notice is over', { said: se && se.message, mark, filed, fine: fine && fine.message });
  await w.k.stop(s.rec.id, { why: 'user' }); const wd = world('older-saved'), d = await saved(wd, { kind: 'default' }, '154.0.8012.20'), de = await d.go(), de2 = await d.go(), dn = starts() - d.n0; stamp(d.rec.dir, '153.0.7990.11'); const dg = await d.go();
  ok(de && de.code === 'browser_engine_older' && de2 && dn === 0 && wd.todos.length === 1 && dg === null && !d.rec.buildMissing, 'the automatic Chrome too: the newest build here is asked by its folder\'s name', { said: de && de.message, todos: wd.todos.length, dg: dg && dg.message });
  // its folder was emptied by hand: what the record remembers of it is over
  await wd.k.stop(d.rec.id, { why: 'user' }); d.rec.lastChromiumMajor = 160; for (const x of ['Last Version', 'Default']) fs.rmSync(path.join(d.rec.dir, x), { recursive: true, force: true }); const bare1 = await d.go(); await wd.k.stop(d.rec.id, { why: 'user' }); stamp(d.rec.dir, '153.0.7990.11'); const bare2 = await d.go();
  ok(bare1 === null && bare2 === null, 'a folder that was emptied by hand has nothing to lose, at this start and at the next', { bare1: bare1 && bare1.message, bare2: bare2 && bare2.message });
  // no build is installed: the Chrome on the PATH says its version itself, and is asked again before a second refusal
  const ASKED = path.join(ROOT, 'asked'); fs.writeFileSync(PATHED, `#!/bin/sh\necho x >> '${ASKED}'\necho "Google Chrome 152.0.1.2"\n`, { mode: 0o755 }); fs.renameSync(BUILDS, AWAY);
  const wp = world('older-path'), p = await saved(wp, { kind: 'default' }, '154.0.8012.20'), pe = await p.go(), pe2 = (wp.ahead += 1e3, await p.go()); fs.renameSync(AWAY, BUILDS); fs.rmSync(PATHED); const times = fs.existsSync(ASKED) ? fs.readFileSync(ASKED, 'utf8').trim().split('\n').length : 0;
  ok(pe && pe.code === 'browser_engine_older' && pe.message.includes('Chromium 152') && pe2 && times === 2, 'no build is installed: the Chrome that would be started is asked for its version, and no word that was kept refuses the next start', { said: pe && pe.message, times });
  // kept as a saved profile: the engine goes along with the folder
  const keep = async (x) => { x.fleet = onEngine; const k = await conversation(x, 'Plan the trip'), v = x.k.adoptScratch({ label: 'Trips', scratchDir: k.dir, createdBy: k.key }); await v.landing; const rec = x.k.profile(v.id), e = await thrown(() => x.k.start(v.id, { why: 'test' })); return { browser: rec.browser || null, major: rec.lastChromiumMajor, e: e && e.code }; };
  const k = await keep(w);
  ok(J(k) === J({ browser: { kind: 'plugin', id: EID }, major: 154, e: null }), 'a conversation\'s browser that is kept as a saved profile stays on the engine that wrote its folder', k);
  // …and one whose folder its agent registers where it lies (主开发 r18977). RED: it is Chrome's, and an older Chrome is refused at its first start
  const lies = async (x) => { x.fleet = onEngine; const c = await conversation(x, 'Plan the garden'), v = x.k.adoptDirectory({ label: 'Garden', dir: c.dir, createdBy: c.key }).profile, rec = x.k.profile(v.id), e = await thrown(() => x.k.start(v.id, { why: 'test' })); return { browser: rec.browser || null, major: rec.lastChromiumMajor || null, e: e && e.code }; };
  const lie1 = await lies(w), lie2 = await lies(world('left-behind', M.load(KEEPER, anchored(read(KEEPER), '{ ...handedOn(was), engineFrom: was }', 'handedOn(was)', 'the engine stays behind'), 'left-behind')));
  ok(J(lie1) === J({ browser: { kind: 'plugin', id: EID }, major: 154, e: null }) && lie2.browser === null && lie2.e === 'browser_engine_older', 'a folder that its agent registers as a profile where it lies stays on that engine too', { lie1, lie2 });
  // …and one that is registered when its conversation's record has gone: what was noted beside the folder says it (主开发 r19169). Another folder is told nothing
  const late = async (x) => { x.fleet = onEngine; const c = await conversation(x, 'Draw the map'); const { gone } = await resumed(x, c), other = path.join(ROOT, 'elsewhere-' + path.basename(x.dataDir)); fs.mkdirSync(other, { recursive: true }); const o = x.k.adoptDirectory({ label: 'Elsewhere', dir: other, createdBy: c.key }).profile, v = x.k.adoptDirectory({ label: 'Map', dir: c.dir }).profile, rec = x.k.profile(v.id), e = await thrown(() => x.k.start(v.id, { why: 'test' })); return { gone, browser: rec.browser || null, major: rec.lastChromiumMajor || null, e: e && e.code, other: x.k.profile(o.id).browser || null }; };
  const late1 = await late(w), late2 = await late(world('note-not-read', M.load(KEEPER, anchored(read(KEEPER), '{ engineKey: legacy ? null : keptKeyOf(dir) }', '{}', 'the note is not read'), 'note-not-read')));
  ok(J(late1) === J({ gone: true, browser: { kind: 'plugin', id: EID }, major: 154, e: null, other: null }) && late2.gone && late2.browser === null && late2.e === 'browser_engine_older', '…also where that conversation\'s record has gone: the engine that was noted beside its folder. RED (not read): it is Chrome\'s, and refused', { late1, late2 });
  const f = await older(w, 'Pack the bags'); await toEngine(w, f); fs.writeFileSync(FAILS, '1'); await thrown(f.command); fs.rmSync(FAILS); const fv = w.k.adoptScratch({ label: 'Bags', scratchDir: f.dir, createdBy: f.key }); await fv.landing;
  ok(!w.k.profile(fv.id).browser, '…and not on one that it was moved to and that never came up', w.k.profile(fv.id).browser);
  // nothing was noted, Chrome is the default and no other engine is on: no person is asked there, and the ladder at the start holds
  const only = async (x) => { const o = await early(x, 'Tune the piano', '154.0.8012.20', onChrome), n0 = starts(); await setImmediate(); table.off = true; const e = await thrown(o.command), to = o.row().cannot; table.off = false; await setImmediate(); x.fleet = onEngine; return { code: e && e.code, started: starts() - n0, to: to && to.to, signIn: o.signIn() }; };
  const o1 = await only(w);
  ok(J(o1) === J({ code: 'browser_engine_older', started: 0, to: { engine: 'default', name: 'Chrome', empty: true }, signIn: true }), 'Chrome is the default, the engine that wrote there is off, and nothing was noted: an older Chrome is not let at its folder', o1);
  // the person's own driver settings name the Chrome: that one is judged, at the first start of a new record too
  const CONF = path.join(HOME, '.agent-browser', 'config.json'), OWN155 = path.join(ROOT, 'own', 'chrome'); fs.mkdirSync(path.dirname(OWN155), { recursive: true }); fs.writeFileSync(OWN155, '#!/bin/sh\necho "Google Chrome 155.0.8100.4"\n', { mode: 0o755 });
  const mine = async (x) => { fs.writeFileSync(CONF, J({ executablePath: OWN155 })); try { const o = await early(x, 'Call the plumber', '155.0.8100.4', onChrome), n0 = starts(), e = await thrown(o.command); x.fleet = onEngine; return { code: e && e.code, started: starts() - n0, signIn: o.signIn() }; } finally { fs.rmSync(CONF); } };
  const m1 = await mine(w), m2 = await mine(world('config-not-read', M.load(KEEPER, anchored(read(KEEPER), 'automaticOf(by ? pairsConfigFacts(by).exe : (userConfigRead().user || {}).executablePath)', 'automaticOf(undefined)', 'the ladder RED config-not-read'), 'config-not-read')));
  ok(J(m1) === J({ code: null, started: 1, signIn: true }) && m2.code === 'own_engine_older' && m2.started === 0, 'the Chrome that the person\'s driver settings name wrote there, and it has its folder again. RED: the newest build here is judged in its place, and the start is refused', { m1, m2 });
  // RED each: not asked
  const kr = (tag, from, to) => M.load(KEEPER, anchored(read(KEEPER), from, to, 'the ladder RED ' + tag), tag);
  const r1 = await back(world('engine-not-asked', kr('engine-not-asked', '    await noOlder(p, c, { major: v.major, engine });\n', '')), '154.0.8012.20'), wr2 = world('chrome-not-asked', kr('chrome-not-asked', '      if (!ec) await noOlder(p, null,', '      if (false) await noOlder(p, null,')); wr2.fleet = onChrome; const r2 = await conversation(wr2, 'Read the invoices', { wrote: '153.0.7990.11' }); stamp(r2.dir, '154.0.8012.20'); const r2e = await thrown(r2.command);
  const r3 = await saved(world('saved-not-asked', kr('saved-not-asked', '      if (asked) await noOlder(p, stockChoice, { exe: () =>', '      if (false) await noOlder(p, stockChoice, { exe: () =>')), { kind: 'default' }, '154.0.8012.20'), r3e = await r3.go(), r4 = await keep(world('kept-on-chrome', kr('kept-on-chrome', '    ownEngineOnto(rec, ', '    if (false) ownEngineOnto(rec, ')));
  ok(r1.code === null && r1.started === 1 && r2e === null && r3e === null && r4.browser === null && r4.e === 'browser_engine_older', 'RED each: an older engine, an older Chrome let at the folder of a conversation; an older Chrome at a saved profile\'s; one that is kept goes on Chrome, and is refused at its first start', { r1: r1.code, r2: r2e && r2e.code, r3: r3e && r3e.code, r4 });
  // ── AND WHAT IS SAID OF IT ENDS WITH IT ──
  const openOf = (x) => x.todos.filter((_, i) => !x.done.includes('todo-' + (i + 1))).length, AUTO = { kind: 'default' }, ON_ENGINE = { kind: 'plugin', id: EID }, change = (x, s, choice) => thrown(() => x.k.setBrowserChoice({ profileId: s.rec.id, choice })), endIt = (x, s) => x.k.stop(s.rec.id, { why: 'user' });
  const clear = (s) => { for (const x of ['Last Version', 'Default']) fs.rmSync(path.join(s.rec.dir, x), { recursive: true, force: true }); };
  /** refused, then: the press that the notice names | its folder emptied by hand | the profile deleted | its plugin turned off → [notices open at the refusal, open behind it, a mark?, did it start] */
  const byPress = async (x) => { const s = await saved(x, AUTO, '154.0.8012.20', 'By a press'); await s.go(); const at = openOf(x), e = await change(x, s, ON_ENGINE), out = [at, openOf(x), !!s.rec.buildMissing, e, await s.go()]; await endIt(x, s); return out; };
  const byHand = async (x) => { const s = await saved(x, AUTO, '154.0.8012.20', 'By hand'); await s.go(); const at = openOf(x); clear(s); const e = await s.go(), out = [at, openOf(x), !!s.rec.buildMissing, e]; await endIt(x, s); return out; };
  /** …the profile deleted while the registry's write is refused (a folder stands at its temp's name): the notice as long as a kill would bring the profile back, and behind the landing */
  const deleted = async (x) => {
    const s = await saved(x, AUTO, '154.0.8012.20', 'Deleted'); await s.go(); const at = openOf(x), key = path.resolve(x.k.storeFile), W = require('../src/store-writer.js').storeWriter(), tmps = [`${key}.tmp-${process.pid}-w`, `${key}.tmp-${process.pid}`]; await W.durable(key); for (const t of tmps) fs.mkdirSync(t, { recursive: true });
    const L = await x.k.removeProfile(s.rec.id, { replyMs: 200 }).landing, owed = [L.landed, openOf(x)]; for (const t of tmps) fs.rmSync(t, { recursive: true, force: true }); await W.durable(key); await setImmediate(); return [at, ...owed, openOf(x)];
  };
  const otherwise = async (x) => { const s = await saved(x, ON_ENGINE, '154.0.8012.20', 'Otherwise'); await at150(s.go); const at = openOf(x), n0 = x.todos.length; await setImmediate(); table.off = true; const e = await s.go(); table.off = false; await setImmediate(); return [at, openOf(x), e && e.code, s.rec.buildMissing && s.rec.buildMissing.code, x.todos.length - n0]; };
  /** it runs on the engine, and the change to an older Chrome is refused: the engine runs again */
  const andBack = async (x) => { const s = await saved(x, ON_ENGINE, '154.0.8012.20', 'And back'); await s.go(); const n0 = x.todos.length, e = await change(x, s, AUTO), r = x.k._reg().browsers[s.rec.id], out = [e && e.code, e && e.restored, x.todos.length - n0, !!s.rec.buildMissing, (s.rec.browser || {}).id || null, r && r.state]; await endIt(x, s); return out; };
  const we = world('it-ends'), ends = { byPress: await byPress(we), byHand: await byHand(we), deleted: await deleted(we), andBack: await andBack(we) }, eo = await otherwise(world('otherwise'));
  ok(J(ends) === J({ byPress: [1, 0, false, null, null], byHand: [1, 0, false, null], deleted: [1, false, 1, 0], andBack: ['browser_engine_older', true, 0, false, EID, 'ready'] }) && J(eo) === J([1, 1, 'browser_engine_missing', 'browser_engine_missing', 1]), 'its notice is over with its mark: by Change build…, which it names, by a folder that was emptied by hand, and with the profile, once its removal is on the disk; a change that is refused, with the engine of before running again, files none; one that cannot start for another reason by now says that one', { ends, eo });
  const x1 = await byPress(world('press-leaves-it', builder('press-leaves-it', "else p.browser = { ...x }; missingOver(p, by); }", "else p.browser = { ...x }; delete p.buildMissing; }"))), x2 = await byHand(world('hand-leaves-it', kr('hand-leaves-it', "    if (!o) { if (p.buildMissing && p.buildMissing.code === 'browser_engine_older')", "    if (wrote === null) return;\n    if (!o) { if (p.buildMissing && p.buildMissing.code === 'browser_engine_older')")));
  const x3 = await deleted(world('delete-leaves-it', kr('delete-leaves-it', "    missingOver(p, isEph(p) ? 'its-conversation-is-gone' : 'its-profile-is-gone');", "    if (isEph(p)) missingOver(p, 'its-conversation-is-gone');"))), x6 = await deleted(world('over-at-the-press', kr('over-at-the-press', '    const goneRec = reg.profiles.find((x) => x.id === id) || null;\n', "    missingOver(p, 'its-profile-is-gone'); const goneRec = reg.profiles.find((x) => x.id === id) || null;\n"))), x4 = await andBack(world('filed-at-a-change', kr('filed-at-a-change', 'if (!switching.has(p.id) && profile(p.id) === p && ', 'if ('))), x5 = await otherwise(world('one-reason', kr('one-reason', ' && p.buildMissing.code === v.code;', ';')));
  ok(x1[1] === 1 && x2[1] === 1 && x2[2] === true && x3[3] === 1 && x6[2] === 0 && x4[2] === 1 && x5[3] === 'browser_engine_older', 'RED each: the notice stays behind the press, behind the emptied folder with its mark, behind the deleted profile, or is over at the press, while a kill still brings the profile back; a change that is refused files one; the first reason stays', { x1, x2, x3, x4, x5, x6 });

  // ── A CHANGE WHOSE NEW BROWSER OPENED THE FOLDER AND FAILED: the one before may not open it any more, so the new one stays chosen ──
  const plain = F.createBrowserRuntime({ env }), BKEY = 'bk-e523fffe', holds = (x, s) => { x.live.add(BKEY); return x.k.attach({ profileId: s.rec.id, browserKey: BKEY, sessionId: 'sess-' + BKEY, by: 'user' }); };   // (a conversation holds it: only then is a lost browser looked after between the commands)
  const dying = (tag, KM = K) => { const x = world(tag, KM, { runtime: { ...plain, launch: async (...a) => { const p = x.dies ? x.k.profile(x.dies) : null; if (!p || !p.browser) return plain.launch(...a); stamp(p.dir, '154.0.8012.20'); return { ok: false, stdout: '', stderr: 'the browser did not come up', error: 'the browser did not come up' }; } } }); return x; };
  const noBack = async (x) => {
    const s = await saved(x, AUTO, '153.0.7990.11', 'No way back'), heard = []; await s.go(); x.live.add(BKEY); await x.k.attach({ profileId: s.rec.id, browserKey: BKEY, sessionId: 'sess-' + BKEY, by: 'user' }); x.k.onRelaunch((ev) => heard.push([ev.outcome, ev.wrote || null]));
    x.dies = s.rec.id; const e = await change(x, s, ON_ENGINE); x.dies = null; const r = x.k._reg().browsers[s.rec.id], said = String((r && r.lastError) || ''), next = await s.go(), out = { code: e && e.code, restored: e && e.restored, stays: (e && e.stays) || false, wrote: (e && e.wrote) || null, on: s.rec.browser ? 'the engine' : 'Chrome', said: said.includes('stays chosen'), filed: x.todos.length, heard, next: next && next.code }; await endIt(x, s); return out;
  };
  // the browser it has closed, and its Chrome is older than the folder by now (155): another is picked, which fails before it opens anything (`gone`: its program is not there), or is too old as well
  const wasOlder = async (x, choice, how = {}) => {
    const s = await saved(x, AUTO, '153.0.7990.11', 'Was older'), heard = []; await s.go(); x.live.add(BKEY); await x.k.attach({ profileId: s.rec.id, browserKey: BKEY, sessionId: 'sess-' + BKEY, by: 'user' }); x.k.onRelaunch((ev) => heard.push([ev.outcome, ev.wrote || null])); const id = s.rec.id;
    stamp(s.rec.dir, '155.0.8100.4'); Object.assign(x.k._reg().browsers[id], { browser: null, browserLost: { pid: 1, at: Date.now() } }); await s.go(); const at = openOf(x);
    const CHOSEN = path.join(STATE, 'fail-cloak'); if (how.fails) fs.writeFileSync(CHOSEN, '1'); const e = await thrown(() => x.k.setBrowserChoice({ profileId: id, choice, confirmed: true })); fs.rmSync(CHOSEN, { force: true });   // (a launch that names its program fails, and no other)
    const m = s.rec.buildMissing, out = { at, code: e && e.code, stays: (e && e.stays) || false, none: (e && e.none) || false, wrote: (e && e.wrote) || null, on: BB.buildWords(BB.choiceView(s.rec.browser)), heard, open: openOf(x), mark: m && m.code }; try { await endIt(x, s); } catch { /* it does not run */ } return out;
  };
  const FILE151b = path.join(ROOT, 'own151b', 'chrome'), FILE156 = path.join(ROOT, 'own156', 'chrome'); for (const [f, v] of [[FILE151b, '151.0.1.2'], [FILE156, '156.0.1.2']]) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `#!/bin/sh\necho "Google Chrome ${v}"\n`, { mode: 0o755 }); }
  const bothOld = await wasOlder(world('both-old'), { kind: 'path', path: FILE151b }), untouched = await wasOlder(world('untouched'), { kind: 'path', path: FILE156 }, { fails: true });
  ok(J([bothOld.at, bothOld.code, bothOld.stays, bothOld.none, bothOld.wrote, bothOld.heard, bothOld.open, bothOld.mark]) === J([1, 'browser_engine_older', false, true, 155, [['none-opens', 155]], 1, 'browser_engine_older']) && J([untouched.at, untouched.code, untouched.stays, untouched.none, untouched.wrote, untouched.heard]) === J([1, 'launch_failed', true, false, 155, [['down-stays', 155]]]), 'its Chrome was too old before the change: another that is too old as well is refused, nobody is told that anything starts, and its row and its notice say why again; one that is new enough and fails stays chosen', { bothOld, untouched });
  // the one before was an ENGINE that is too old by now: its refusal comes before a record of its own, and what stands there is the stopped one
  const engineBefore = async (x) => { const s = await saved(x, ON_ENGINE, '150.0.7871.186', 'An engine before'); return at150(async () => {
    const e1 = await s.go(); await holds(x, s); const e2 = await change(x, s, AUTO), r = () => x.k._reg().browsers[s.rec.id]; stamp(s.rec.dir, '153.0.7990.11'); r().browserLost = { pid: null, at: Date.now() }; r().browser = null; await x.k.tick(); for (let i = 0; i < 200 && r().state === 'ready'; i++) await nap(20); await nap(200);
    const said = String(r().lastError || ''); return { e: [e1 && e1.code, e2 && e2.code], state: r().state, on: s.rec.browser ? 'the engine' : 'Chrome', stays: said.includes('stays chosen'), restarted: said.includes('restarted on the new one') }; }); };
  const eb0 = await engineBefore(world('engine-before')), eb1 = await engineBefore(world('engine-before-silent', builder('engine-before-silent', 'rec.lastError = stays; else says(stays);', 'rec.lastError = stays;')));
  ok(J(eb0) === J({ e: [null, null], state: 'stopped', on: 'Chrome', stays: true, restarted: false }) && eb1.stays === false && eb1.restarted === true, 'the new browser closed at once and the engine before it may not open the folder any more: the row says that the new one stays chosen. RED: it says that it restarted, while nothing runs', { eb0, eb1 });
  const nb = await noBack(dying('no-way-back')), nr = await noBack(dying('put-back-anyhow', builder('put-back-anyhow', "if (!older || older.code !== 'browser_engine_older') { says(left.message); return left; }", 'return left;')));
  ok(J(nb) === J({ code: 'launch_failed', restored: false, stays: true, wrote: 154, on: 'the engine', said: true, filed: 0, heard: [['down-stays', 154]], next: null }) && nr.on === 'Chrome' && nr.next === 'browser_engine_older', 'the new browser opened the folder and did not come up: it stays chosen, its press and the conversations on it hear that, and the next command starts it. RED: the older one is put back, and each command after it is refused', { nb, nr });

  // ── BEHIND A LAUNCHER (a snap, a script): its file stays, the browser behind it changes ──
  const BEHIND = path.join(ROOT, 'behind'), becomes = (v) => fs.writeFileSync(BEHIND, v);
  // (between two asks a second goes by: a word that was said in the very millisecond of the next ask is a fresh one, and stands)
  const launcher = async (x) => {
    fs.writeFileSync(PATHED, `#!/bin/sh\necho "Google Chrome $(cat '${BEHIND}')"\n`, { mode: 0o755 }); fs.renameSync(BUILDS, AWAY); becomes('152.0.1.2');
    try {
      const s = await saved(x, AUTO, '152.0.1.2', 'A launcher'), go = async () => { const e = await s.go(); if (!e) await endIt(x, s); return e && e.code; }, out = [await go()];
      becomes('154.0.8012.20'); stamp(s.rec.dir, '154.0.8012.20'); out.push(await go());          // it brought itself up to date, and wrote there
      becomes('152.0.1.2'); x.ahead += 11 * 60e3; out.push(await go());                            // it went back, some minutes ago
      becomes(''); x.ahead += 1e3; out.push(await go()); x.ahead += 11 * 60e3; out.push(await go());               // it says nothing: its last word holds for ten minutes
      becomes('152.0.1.2'); x.ahead += 60e3; out.push(await go()); becomes('154.0.8012.20'); x.ahead -= 3600e3; out.push(await go());   // the clock is set back an hour behind a word: that word is none
      const c = await conversation(x, 'Read the news'); becomes('152.0.1.2'); x.ahead += 11 * 60e3; table.off = true;   // (its word of before is over: a browser that went back is seen ten minutes later at the latest)
      const v1 = await ask(x, c); becomes('154.0.8012.20'); x.ahead += 1e3; const v2 = await ask(x, c); table.off = false; await setImmediate();
      return { out, press: [v1.is, v1.major, v2.is === 'older', v2.major] };
    } finally { table.off = false; fs.renameSync(AWAY, BUILDS); fs.rmSync(PATHED); }
  };
  const OLDER = 'browser_engine_older', l0 = await launcher(world('launcher')), l1 = await launcher(world('a-kept-word', kr('a-kept-word', '    if (version && wrote !== null && majorIn(version) < wrote) version = await versionOfProgram(exe, { since });\n', ''))), l2 = await launcher(world('kept-for-good', kr('kept-for-good', 'const from = now() - PROGRAM_KEPT_MS,', 'const from = 0,')));
  ok(J(l0) === J({ out: [null, null, OLDER, OLDER, null, OLDER, null], press: ['older', 152, false, 154] }) && l1.out[1] === OLDER && l1.press[2] === true && l2.out[2] === null, 'a Chrome behind a launcher that came up to date is let at the folder it wrote, and the press on a conversation\'s row sees it too; one that went back is seen some minutes later; one that says nothing just now is taken at its word of the last ten minutes. RED each: refused by a word that was kept; a word kept for good lets the older one in', { l0, l1, l2 });

  // ── BEFORE THE DRIVER OPENS A CLOSED BROWSER AGAIN ──
  const heals = async (x) => {
    const s = await saved(x, AUTO, '153.0.7990.11', 'Heals'), r = () => x.k._reg().browsers[s.rec.id], asked = () => fake.calls().filter((c) => c.verb === 'get cdp-url').length; await s.go(); stamp(s.rec.dir, '154.0.8012.20');
    Object.assign(r(), { browser: null, browserLost: { pid: 1, at: Date.now() } }); const a0 = asked(); await s.go(); const first = r().closed && r().closed.code, t0 = x.told.length; x.ahead += 31e3; await s.go(); const out = { closed: first, asked: asked() - a0, told: x.told.length - t0, gated: Number.isFinite((r().closed || {}).retryAt) }; await endIt(x, s); return out;
  };
  const h0 = await heals(world('heals')), h1 = await heals(world('heal-not-asked', kr('heal-not-asked', 'const o = await olderAgain(p);', 'const o = null;'))), h2 = await heals(world('heal-always-told', kr('heal-always-told', 'if (setClosed(rec, o, { retry: true })) commit(); return null;', 'setClosed(rec, o, { retry: true }); commit(); return null;')));
  ok(J(h0) === J({ closed: OLDER, asked: 0, told: 0, gated: true }) && h1.asked > 0 && h1.closed !== OLDER && h2.told > 0, 'its browser closed, and the Chrome here is older than its folder by now: the driver is not asked to open it again, said once. RED each: asked, so it opens; told at every look', { h0, h1, h2 });

  // …for an ask for its address either; and its Stop sends it no close, for which the driver would open one first
  const shut = async (x) => {
    const s = await saved(x, AUTO, '153.0.7990.11', 'Shut'), id = s.rec.id, r = () => x.k._reg().browsers[id], n = (verb) => fake.calls().filter((c) => c.verb === verb).length; await s.go(); stamp(s.rec.dir, '154.0.8012.20');
    Object.assign(r(), { browser: null, browserLost: { pid: 1, at: Date.now() }, cdpUrl: null }); const a0 = n('get cdp-url'), o = await x.k.leaseCliOpts(id, BKEY).catch((e) => e.code || 'thrown'), out = { opts: o, asked: n('get cdp-url') - a0, closed: r().closed && r().closed.code }, c0 = n('close --all'); await endIt(x, s); return { ...out, closes: n('close --all') - c0, state: r() && r().state };
  };
  const u0 = await shut(world('shut')), u1 = await shut(world('address-not-asked', kr('address-not-asked', "      if (older) { if (setClosed(rec, older, { retry: true })) commit(); return null; }\n    }\n", '    }\n'))), u2 = await shut(world('closed-anyhow', kr('closed-anyhow', 'const none = !isEph(p) && !rec.browser &&', 'const none = false && !rec.browser &&')));
  ok(J(u0) === J({ opts: null, asked: 0, closed: OLDER, closes: 0, state: 'stopped' }) && u1.asked > 0 && u2.closes > 0, 'its closed browser is not opened again to say its address, nor to be closed: a Stop, or Change build…, ends the driver alone. RED each: asked for its address behind a look that nobody heeds; a close is sent, for which a driver opens a browser first', { u0, u1, u2 });

  // …and no close means that nobody tells its driver to take down the display server that it had started (a machine without a display): the Stop ends that one behind the driver
  const screen = async (tag, KM = K) => {
    const rows = [], x = world(tag, KM, { daemonTable: async () => rows.filter((q) => F.pidAlive(q.pid)) }), s = await saved(x, AUTO, '153.0.7990.11', 'A screen'), r = () => x.k._reg().browsers[s.rec.id]; await s.go();
    const kid = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1e9)'], { stdio: 'ignore' }); kids.push({ pid: kid.pid, starttime: F.procStart(kid.pid) }); const ended = new Promise((res) => kid.on('exit', (code, sig) => res(sig)));
    try { rows.push({ pid: kid.pid, ppid: r().pid, starttime: F.procStart(kid.pid), argv: Object.entries({ Xvfb: ':99' }).flat() /* its name in the process table that the keeper is handed: a node that sleeps */ }); Object.assign(r(), { browser: null, browserLost: { pid: 1, at: Date.now() }, cdpUrl: null }); await endIt(x, s); return { state: r().state, screen: await Promise.race([ended, nap(2000, 'stands')]) }; }
    finally { await endOwn(kid, 'the stand-in display server'); }
  };
  const d0 = await screen('screen'), d1 = await screen('screen-left', kr('screen-left', "if (none && rec.launch !== 'attach') {", 'if (false) {'));
  ok(J(d0) === J({ state: 'stopped', screen: 'SIGTERM' }) && d1.state === 'stopped' && d1.screen === 'stands', 'the display server that the driver of a closed browser had started is ended with it. RED: it is left behind', { d0, d1 });

  // …and a Stop pressed while the heal has asked that driver for a browser waits for the answer: ended in that moment, the driver leaves the browser it was opening behind
  const asking = async (tag, KM = K) => {
    let open; const x = world(tag, KM, { runtime: { ...plain, cdpUrl: async (...a) => { if (x.gate) { x.out = (x.out || 0) + 1; await x.gate; } return plain.cdpUrl(...a); } } }), s = await saved(x, AUTO, '153.0.7990.11', 'Asking'), r = () => x.k._reg().browsers[s.rec.id]; await s.go(); await holds(x, s);
    Object.assign(r(), { browser: null, browserLost: { pid: 1, at: Date.now() }, cdpUrl: null }); const driver = r().pid; x.gate = new Promise((res) => { open = res; });
    const going = x.k.tick(); for (let i = 0; i < 300 && !x.out; i++) await nap(20);
    const stopping = thrown(() => endIt(x, s)); for (let i = 0; i < 60 && F.pidAlive(driver); i++) await nap(20); const waits = F.pidAlive(driver); x.gate = null; open(); await going; const e = await stopping; return { asked: x.out, waits, state: r().state, driver: F.pidAlive(driver), e: e && e.code };
  };
  const q0 = await asking('asking'), q1 = await asking('asking-not-waited', kr('asking-not-waited', 'if (h && healing.get(profileId) === h) {', 'if (false) {'));
  ok(J(q0) === J({ asked: 1, waits: true, state: 'stopped', driver: false, e: null }) && q1.asked === 1 && q1.waits === false, 'a Stop in the middle of a heal\'s ask ends its driver behind the answer. RED: the driver is ended while it opens a browser', { q0, q1 });

  // ── AN ENGINE WHOSE PROGRAM A PERSON NAMES, behind a launcher: its version is kept by the file's stamp, so it is asked once more before it is told no ──
  const named = (tag, KM = K) => {
    const word = { kept: '152.0.1.2', says: '152.0.1.2', asked: 0 };
    const x = world(tag, KM, { engines: () => ({ ...engines, probe: async (id) => { const r = await engines.probe(id); return r.ok ? { ok: true, fact: { ...r.fact, source: 'user', binaryStamp: '1:2' } } : r; } }),
      engineDistribution: () => ({ kernelFact: () => ({ state: 'installed', installedAt: 1, measuredVersion: word.kept }), measure: async (id, o = {}) => { if (o.force) { word.asked++; word.kept = word.says; } return { ok: true, version: word.kept }; } }) });
    return Object.assign(x, { word, old: () => { word.kept = word.says = '152.0.1.2'; }, fresh: () => { word.kept = '152.0.1.2'; word.says = '154.0.8012.20'; } });   // `fresh`: it brought itself up to date, and the word that is kept is the one of before
  };
  const program = async (x) => {
    const s = await saved(x, ON_ENGINE, '154.0.8012.20', 'A program of mine'), e1 = await s.go(), a1 = x.word.asked; x.fresh(); const e2 = await s.go(), ran = ((x.k._reg().browsers[s.rec.id] || {}).browserChoice || {}).version || null; if (!e2) await endIt(x, s);
    const t = await saved(x, AUTO, '154.0.8012.20', 'Another'); x.old(); const p1 = await change(x, t, ON_ENGINE); x.fresh(); const p2 = await change(x, t, ON_ENGINE);
    x.fleet = onChrome; const c = await conversation(x, 'Plan a visit', { wrote: '153.0.7990.11' }); stamp(c.dir, '154.0.8012.20'); x.old(); const v1 = await x.k.ownEngineView(c.id, ENGINE); x.fresh(); const v2 = await x.k.ownEngineView(c.id, ENGINE);
    // …and as the way out of a refusal: Chrome is older than that folder too, this engine is the default, and the row offers it, not an emptied folder
    x.fleet = onEngine; x.fresh(); const w = await thrown(c.command);
    return { way: [w && w.code, (c.row().cannot || {}).to], start: [e1 && e1.code, a1, e2 && e2.code, ran], change: [p1 && p1.code, p2 && p2.code], press: [v1.is, v2.is === 'older', v2.to.version] };
  };
  const g0 = await program(named('named')), g1 = await program(named('named-kept-word', kr('named-kept-word', 'if (o && own) { const m =', 'if (false) { const m =')));
  ok(J(g0) === J({ way: [OLDER, { engine: ENGINE, name: NAME }], start: [OLDER, 1, null, '154.0.8012.20'], change: ['downgrade_refused', null], press: ['older', false, '154.0.8012.20'] }) && g1.start[2] === OLDER && g1.start[1] === 0, 'an engine\'s program that a person names, behind a launcher that came up to date: it is let at the folder at a start, at Change build… and at the press on a conversation\'s row, and it is the way out that a refusal names; one that is older is refused, after it was asked once more. RED: the word that was kept refuses', { g0, g1 });

  // ── ON A DISPLAY OF ITS OWN (the attach road): the Chrome on the PATH ──
  const BIN2 = path.join(ROOT, 'bin2'); fs.mkdirSync(BIN2, { recursive: true }); fs.writeFileSync(path.join(BIN2, 'agent-browser'), `#!/bin/sh\nFAKE_AB_VERSION=0.38.2 exec '${path.join(ROOT, 'bin', 'agent-browser')}' "$@"\n`, { mode: 0o755 });
  const envA = { ...env, PATH: `${BIN2}:${env.PATH}` }, withDisplay = (tag, KM = K) => { const x = world(tag, KM, { env: () => envA, runtime: F.createBrowserRuntime({ env: envA }), facts: F.createBrowserFacts({ env: envA }), displaySessions: { facts: async () => ({ bins: { xpra: '/usr/bin/xpra', xauth: '/usr/bin/xauth' } }), launchDisplay: async () => { x.shown++; return { state: 'failed', lastError: 'a stand-in' }; } } }); x.shown = 0; return x; };
  const onDisplay = async (x) => { fs.writeFileSync(PATHED, '#!/bin/sh\necho "Google Chrome 152.0.1.2"\n', { mode: 0o755 }); try { const s = await saved(x, AUTO, '154.0.8012.20', 'A display'), e = await s.go(), at = x.shown; stamp(s.rec.dir, '152.0.1.2'); const e2 = await s.go(), out = [e && e.code, at, e2 && e2.code, x.shown]; await endIt(x, s); return out; } finally { fs.rmSync(PATHED); } };
  const a0 = await onDisplay(withDisplay('display')), a1 = await onDisplay(withDisplay('display-not-asked', kr('display-not-asked', "      if (road.launch === 'attach') { if (asked) await noOlder(p, stockChoice, { exe: attachExe, fail: failed }); const a =", "      if (road.launch === 'attach') { const a =")));
  ok(J(a0) === J([OLDER, 0, null, 1]) && a1[1] === 1, 'a Chrome that VibeSpace starts on a display of its own is asked before that display is; one that is new enough gets it. RED: the display is started for it first', { a0, a1 });

  // ── a build and a file that a person chose; a browser of another computer ──
  const wc = world('chosen'), FILE151 = path.join(ROOT, 'own151', 'chrome'); fs.mkdirSync(path.dirname(FILE151), { recursive: true }); fs.writeFileSync(FILE151, '#!/bin/sh\necho "Google Chrome 151.0.1.2"\n', { mode: 0o755 });
  const cb = await saved(wc, { kind: 'build', version: '146.0.7680.153' }, '153.0.7990.11', 'A build'), cf = await saved(wc, { kind: 'path', path: FILE151 }, '153.0.7990.11', 'A file'), said = [await cb.go(), await cf.go()].map((e) => [e && e.code, /is Chromium (\d+)/.exec((e && e.message) || '')?.[1] || null]), none1 = starts() - cb.n0;
  const far = await saved(wc, AUTO, '154.0.8012.20', 'Far away'); far.rec.host = 'other-box'; const fe = await far.go();
  ok(J(said) === J([[OLDER, '146'], [OLDER, '151']]) && none1 === 0 && !!fe && fe.code !== OLDER && !far.rec.buildMissing, 'a chosen build and a chosen file are asked like any other; a profile that a paired computer starts is not asked here', { said, none1, far: fe && fe.code });

  // ── kept as a saved profile, on the engine that came up at the second try ──
  const secondTry = async (x) => { const o = await older(x, 'Sort the photos'); await toEngine(x, o); fs.writeFileSync(FAILS, '1'); await thrown(o.command); fs.rmSync(FAILS); stamp(o.dir, '154.0.8012.20'); await o.command(); const runs = o.runs(); await stop(x, o); const v = x.k.adoptScratch({ label: 'Photos', scratchDir: o.dir, createdBy: o.key }); await v.landing; return [runs, (x.k.profile(v.id).browser || {}).id || null]; };
  const t0 = await secondTry(w), t1 = await secondTry(world('first-try-counts', kr('first-try-counts', 'f = was && !was.engineUnsure ? ownEngineFactsOf(was) : ks', 'f = was && !was.engineUnsure ? BB.ownEngineKept(was) : ks')));
  ok(J(t0) === J(['the engine', EID]) && t1[1] === null, '…and on the one that it was moved to and that came up at the second try. RED: the first try counts, and it is kept on the Chrome that is too old', { t0, t1 });
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 66, label: 'B-e523 ' })) ok(r.pass, r.name, r.detail);
report();
