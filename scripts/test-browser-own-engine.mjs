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
//   ④ the notice is over with it: moved, its plugin on again, or its conversation gone; one filed before this row named a door that is not there: told again, once
//   ⑤ THE DEFAULT IS ANOTHER ONE NOW: one that keeps nothing goes there at its next start, and its agent hears it once; one that may hold sign-ins stays till a person presses; pressed while it runs it
//     goes at its next start, never restarted; the ladder is asked again there, for a press that waited and for one that no start followed yet; its kept folder counts, also at a start without it; an engine that does not start gives it back, one that ran
//     once does not; what a person picked stays; one that stays asks the engine nothing. RED each
//   ⑥ WHAT RUNS IS NAMED by the browser's own word, till then by what its program was measured with
//   ⑦ EVERY OLDER ONE BY ONE PRESS: those the engine can open go, one that runs at its next start; the others stay, by name and with the reason; what a person picked is not among them. RED: the verdict not asked
// Run: node scripts/test-browser-own-engine.mjs
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { setImmediate } from 'node:timers/promises';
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
const { endKnown } = heldEnds((name, r) => ok(false, name, r));
const keepers = [];
armEnds(() => { for (const k of keepers) { try { k.shutdown(); } catch { /* ended already */ } } for (const id of startedIn(STATE)) endKnown(id, 'a stand-in browser'); try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* the run's own folder */ } });
const quiet = { log() { }, warn() { }, error() { } };
const thrown = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const env = { PATH: `${path.join(ROOT, 'bin')}:${path.dirname(process.execPath)}:/usr/bin:/bin`, HOME, FAKE_AB_STATE: STATE };

// ── the engine table: one plugin, «Fixture Kernel»; `off` = its plugin is turned off, `gone` = its program is not there ──
const EID = 'fixture.kernel', NAME = 'Fixture Kernel', KERNEL = path.join(ROOT, 'kernel', 'chrome');
fs.mkdirSync(path.dirname(KERNEL), { recursive: true }); fs.writeFileSync(KERNEL, '#!/bin/sh\nexit 0\n', { mode: 0o755 });
const table = { off: false, mute: false, gone: false, coming: false, version: 'Chromium 154.0.8012.20', asked: 0 };
const engines = {
  rows: () => (table.off ? [] : [{ id: EID, label: NAME, family: 'manifest', version: '1.0.0' }]),
  probe: async (id) => (table.asked++, table.off || id !== EID ? ENG.missingOf({ id }) : (() => { const r = ENG.engineAnswerVerdict('probe', { status: 200, body: { installed: !table.gone, executable: !table.gone, binaryPath: KERNEL, version: table.gone ? null : table.version, protocol: 1, kinds: [], features: [] } }, { id: EID, label: NAME }); return r.ok ? { ok: true, fact: { ...r.fact, label: NAME, source: 'download' } } : r; })()),
  launchOptions: async (id, input) => (table.mute ? { ok: false, code: 'browser_engine_unanswered', error: 'the engine did not answer' } : ENG.engineAnswerVerdict('launchOptions', { status: 200, body: { executablePath: input.binaryPath, args: ['--fixture-kernel'], env: {} } }, { id, label: NAME })),
  statesEnvironment: () => true, statesTabWatch: () => false, held: () => null,
};

let n = 0;
/** one hub's keeper and its kept store over a data folder of their own; `KM` a patched keeper */
function world(tag, KM = K, more = {}) {
  const dataDir = path.join(ROOT, `${tag}-${++n}`); fs.mkdirSync(dataDir, { recursive: true });
  const w = { dataDir, todos: [], done: [], told: [], live: new Set(), fleet: { browserEngine: { plugin: EID, default: true } } };
  const kept = KS.create({ dataDir, keeper: () => w.k, liveKeys: () => w.live, log: quiet, sweepEveryMs: 0 });
  w.k = KM.create({ ...socketPlaces(), dataDir, homeDir: HOME, env: () => env, serverSetting: () => undefined, liveKeys: () => w.live, broadcast: (m) => { if (m.type === 'browser-profiles-updated') w.told.push(m); }, runtime: F.createBrowserRuntime({ env }), facts: F.createBrowserFacts({ env }), limits: { ...LIMITS, CONCURRENT_CAP: 60 }, log: quiet, tickMs: 3600e3, install: false, kept,
    engines: () => engines, engineDistribution: () => ({ kernelFact: () => ({ state: table.coming ? 'downloading' : table.gone ? 'absent' : 'installed', installedAt: table.landed || 1, measuredVersion: null }) }), fleetFacts: () => w.fleet,
    userTodos: { add: (src, it) => { w.todos.push(it); return { id: 'todo-' + w.todos.length }; }, get: (id) => ({ id, status: w.done.includes(id) ? 'done' : 'open' }), setStatus: (id, st) => { if (st === 'done') w.done.push(id); } }, ...more });
  w.kept = kept; w.be = BE.create({ dataDir, homeDir: HOME, log: quiet, socketDirBase: path.join(ROOT, 's' + n) });
  keepers.push(w.k); return w;
}
/** a conversation whose own browser was made on the engine, ran once and stopped. `wrote`: what the engine left in its folder («Last Version»; null = no stamp), `folder: false` = its browser keeps none */
async function conversation(w, name, { wrote = '154.0.8012.20', folder = true } = {}) {
  const key = 'bk-' + (0xe5230000 + (++n)).toString(16); w.live.add(key);
  const spawn = folder ? await w.be.envFor({ browserKey: key, cwd: HOME }) : { pairs: B.browserEnvFor({ browserKey: key, variant: B.VARIANTS.N, idleMs: 600000 }), variant: 'N' };
  const c = { key, name, dir: w.kept.dirOf(key), command: () => w.k.ensureEphemeral({ browserKey: key, sessionId: 'sess-' + key, envPairs: spawn.pairs, sessionName: name, variant: spawn.variant }), row: () => w.k.ephemeralFor(key), record: () => w.k.profile(w.k.ephemeralFor(key).profileId) };
  await c.command(); c.id = c.row().profileId; if (wrote) w.k.noteRunning(c.id, 'Chrome/' + wrote);   // (the dialog watch hands that in: it asks each browser as its socket opens)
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
  ok(J(row.cannot) === J({ name: NAME, why: 'off' }), 'its row says why, with the engine\'s own name, though the table has no such engine now', row.cannot);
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
  ok(gone === null && J(over) === J([false, true, null, 1]) && a.runs() === 'Chrome' && a.row().state === 'ready', 'emptied: what it kept is gone, it runs Chrome at the next command, and its notice is over', { gone, over, runs: a.runs() });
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

console.log('④ THE NOTICE IS OVER WITH IT');
{
  const w = world('over'), c = await conversation(w, 'Write the letter'); table.off = true; await thrown(c.command); const said = [w.todos.length, w.done.length]; table.off = false;
  const on = c.row().cannot; await c.command();
  ok(J(said) === J([1, 0]) && on === null && w.done.length === 1 && c.row().cannot === null && c.runs() === 'the engine', 'its plugin is on again: its row says nothing more, it starts there as ever, the notice is done', { said, on, done: w.done.length, cannot: c.row().cannot });
  await w.k.stop(c.id, { why: 'turn-idle' }); table.off = true; await thrown(c.command); delete c.record().buildMissing.noticeId; await thrown(c.command); const again = w.todos.length; await thrown(c.command); const once = w.todos.length;
  const marked = c.record().buildMissing.noticeId; w.k.detach({ browserKey: c.key, by: 'user' }); const left = await w.k.retireEphemeral(c.id); table.off = false;
  ok(again === 3 && once === 3 && left.removed === true && w.done.includes(marked), 'one filed before this row has no mark to end it by, and named a door that is not there: told again, once; its conversation is gone: the notice too', { again, once, left, done: w.done });
}

const ENGINE = 'plugin:' + EID, onEngine = { browserEngine: { plugin: EID, default: true } }, onChrome = { browserEngine: { plugin: EID, default: false } };
/** a conversation of the days when Chrome was the default; now the engine is */
async function older(w, name, how = {}) { w.fleet = onChrome; const c = await conversation(w, name, { wrote: '153.0.7990.11', ...how }); w.fleet = onEngine; return c; }
const toEngine = (w, c, more = {}) => thrown(() => w.k.setOwnEngine({ profileId: c.id, engine: ENGINE, ...more })), stop = (w, c) => w.k.stop(c.id, { why: 'turn-idle' });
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
  ok(back === null && j.runs() === 'Chrome' && j.row().next === null && w.k.takeEngineNote(j.id) === null, 'there and back before it started: it runs what it ran, and its agent hears nothing', { back, runs: j.runs(), next: j.row().next });
  // one that stays asks the engine nothing at its start
  await stop(w, h); const asked0 = table.asked; await bare(w, h); ok(table.asked === asked0, 'one that stays asks the engine nothing at its start: an engine that does not answer holds nobody up', { asked: table.asked - asked0 });
  // a person's own pick
  const f = await conversation(w, 'Check the bank', { folder: false }); table.off = true; await thrown(f.command); await press(w, f); table.off = false; await f.command(); await stop(w, f); await f.command();
  ok(f.runs() === 'Chrome' && f.row().next === null, 'moved to Chrome by a press while the engine was the default: it stays there, though the engine is back', { runs: f.runs(), next: f.row().next });
  // RED each
  const wa = world('moves-anyway', builder('moves-anyway', 'if ((await ownFoldersOf(p, dir)).written) {', 'if (false) {')), ra = await older(wa, 'Book the flights'); await ra.command();
  const wp = world('pick-undone', builder('pick-undone', "if (want === (p.engineOf || engineValue(p.browser)) || BB.sameChoice(", 'if (BB.sameChoice(')), rp = await conversation(wp, 'Check the bank', { folder: false }); table.off = true; await thrown(rp.command); await press(wp, rp); table.off = false; await rp.command(); await stop(wp, rp); await rp.command();
  const wb = world('not-given-back', builder('not-given-back', 'if (w.failed) { if (w.stuck) return; }', 'if (false) { }')), rb = await older(wb, 'Compare prices'); await toEngine(wb, rb); fs.writeFileSync(FAILS, '1'); await thrown(rb.command); fs.rmSync(FAILS); await rb.command();
  const wd = world('not-asked-again', builder('not-asked-again', 'if (goes(v, ask.confirmed)) { moveOwn(', 'if (v) { moveOwn(')), rd = await older(wd, 'Read the invoices'); await rd.command(); await toEngine(wd, rd); await stop(wd, rd); table.version = 'Chromium 150.0.7871.186'; await rd.command();
  const wg = world('press-not-asked-again', builder('press-not-asked-again', 'if (goes(verdict, w.confirmed)) return; if (', 'return; if (')); table.version = 'Chromium 154.0.8012.20'; const rg = await older(wg, 'Plan the trip'); await toEngine(wg, rg); table.version = 'Chromium 150.0.7871.186'; await rg.command(); table.version = 'Chromium 154.0.8012.20';
  const wh = world('kept-folder-not-seen', builder('kept-folder-not-seen', '[...new Set([dir, kept].filter(Boolean).map(String))]', '[dir].filter(Boolean)')), rh = await older(wh, 'Read the contract', { wrote: '155.0.8100.4' }); await bare(wh, rh);
  const reds = [ra, rp, rb, rd, rg, rh].map((x) => x.runs());
  ok(reds.every((x) => x === 'the engine'), 'RED each: moved over its sign-ins without a press; a person\'s pick undone; one that did not start not given back; an older engine let at the folder, by a press that waited, by one that no start followed, at a start without its folder', reds);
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
  await turned(true); const none = w.k.list().defaultEngine; await turned(false); const told0 = w.told.length; await tell(); await tell(); const same = w.told.length - told0; await turned(true); await tell(); await turned(false); await tell(); const moved = w.told.length - told0;
  ok(J(none) === J({ value: ENGINE, name: null }) && same === 0 && moved === 2, 'a default that is off here has no name to show; its plugin turned off and on is told to the pages, another change of the plugins is not', { none, same, moved });
}

console.log('⑦ EVERY OLDER ONE BY ONE PRESS');
{
  const older5 = async (w) => {
    const out = { flights: await older(w, 'Book the flights'), form: await older(w, 'Fill in the form'), newer: await older(w, 'Read the invoices', { wrote: '155.0.8100.4' }), gone: await older(w, 'Check the bank'), nothing: await older(w, 'Look something up', { folder: false }) };
    await out.form.command(); fs.rmSync(path.join(out.gone.dir, 'Last Version')); fs.mkdirSync(path.join(out.gone.dir, 'Last Version')); return out;   // one runs; one's folder cannot be read
  };
  const w = world('all'), c = await older5(w), mine = await conversation(w, 'My own pick', { wrote: '153.0.7990.11' }); await press(w, mine);
  const at0 = fake.launches().length, plan = await w.k.ownEngines(), other = await thrown(() => w.k.ownEngines({ act: true, engine: 'default' })), before = Object.values(c).map((x) => x.record().browser || null);
  const told0 = w.told.length, did = await w.k.ownEngines({ act: true, engine: ENGINE }), told = w.told.length - told0, rows = Object.fromEntries(Object.entries(c).map(([k, x]) => [k, x.row().next && x.row().next.is]));
  fs.rmdirSync(path.join(c.gone.dir, 'Last Version')); fs.writeFileSync(path.join(c.gone.dir, 'Last Version'), '153.0.7990.11'); const names = (xs) => xs.map((x) => x.label.replace('(ephemeral) ', '')).sort(), again = await w.k.ownEngines();
  ok(J(names(plan.go)) === J(['Book the flights', 'Fill in the form']) && J(plan.stay.map((x) => [x.label.replace('(ephemeral) ', ''), x.why, x.version || null]).sort()) === J([['Check the bank', 'unread', null], ['Read the invoices', 'older', '154']]) && plan.name === NAME && plan.oneWay === true && before.every((x) => x === null), 'the question: who goes and, by name, who stays and why; nothing is changed by asking; one that keeps nothing goes by itself, and a person\'s own pick is not among them', { plan, before });
  ok(!!other && other.code === 'default_engine_moved' && J([did.go.length, did.stay.length]) === J([2, 2]) && J(rows) === J({ flights: 'asked', form: 'asked', newer: 'older', gone: 'stays', nothing: 'moves' }) && c.flights.record().browser.id === EID && !c.form.record().browser && fake.launches().length === at0, 'the press: one that stands still goes, one that runs goes at its next start, the others are as they were; asked about another default than there is now: refused', { other: other && other.code, did, rows });
  ok(told === 1 && J(names(again.go)) === J(['Check the bank']) && c.flights.signIn(), 'the pages are told once for all of them; the one whose folder answers again can go now', { told, again });
  const wr = world('all-anyway', builder('all-anyway', 'if (!v || !goes(v)) { stay.push(', 'if (!v) { stay.push(')), r = await older(wr, 'Read the invoices', { wrote: '155.0.8100.4' }); await wr.k.ownEngines({ act: true, engine: ENGINE });
  ok(r.record().browser && r.record().browser.id === EID, 'RED: the verdict not asked: one whose sign-ins the engine cannot open goes with the others', r.record().browser);
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 26, label: 'B-e523 ' })) ok(r.pass, r.name, r.detail);
report();
