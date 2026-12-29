#!/usr/bin/env node
// test-app-launch-once-ends — WHAT AN APP WINDOW'S EXIT AND ITS CHILDREN'S START SAY: three groups of test-app-launch-once's legs, moved word for word (lane bl-ci, 主开发
// r18795: that suite read 13.1 s of a quick test's ten). The REAL keeper over a FAKE display and FAKE apps; one world with the other: scripts/lib/launch-once-world.mjs.
//   ⑦ lane exit-close-cadence (B-8778): an app whose session keeps a member that outlives SIGTERM (the stand-in for the
//      `dbus-launch --autolaunch` babysitter GLib starts when the env names no session bus: it dies 3.0 s after a SIGTERM)
//      ⇒ the exited record (windowsAtExit 0) is COMMITTED — the broadcast every client closes its window on — within
//      EXIT_CENSUS_MS of the exit while that member still runs; the teardown then reaps it (SIGKILL after STOP_GRACE_MS, the
//      keeper's clock moved) and commits again, clean. RED CONTROL: the pre-lane order (an in-memory copy of desktop-serve
//      committing only after the teardown) holds the verdict behind the member until the grace runs out.
//   ⑨ lane lg-store-writes: a launch's record LANDS before its parts spawn; one the writer has not landed is refused by name, nothing spawned; a Stop pressed
//      while it lands starts nothing. RED CONTROLS: the wait cut, the state check cut (copies).
//   ⑫ B-34bc (主开发 r2362 / r2375 / r2425): a hub env that names NO locale ⇒ the application, its display server and a helper
//      (a real child started from ctx.x11Env, the window manager's and the portal bus's road) start with a UTF-8 character type (LC_CTYPE only,
//      display.appStartEnv); a person's own locale (here a non-UTF-8 LANG) is never replaced. RED CONTROL: bringUp without its
//      start environment (a copy) ⇒ all three start in the C locale.
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';   // mutant-copy imports scratch.mjs already: no new side effect
import { verdictOf, gateOf } from './lib/check.mjs';
import { idOf, endIds } from './lib/ends-by-identity.mjs';
import { require, repo, D, DS, M, pass, fail, ok, sleep, until, T0, root, script, HELPER, FAKE_DISPLAY, kids, counted, fakeDisplay, BACKENDS, ROWS, moveOn, now, log, env, keeper, leg } from './lib/launch-once-world.mjs';

try {
await leg('⑦', async () => {
  console.log('⑦ lane exit-close-cadence — the exit + its census are the verdict: committed at the exit, never behind a session member that outlives SIGTERM');
  const ROW = { id: 'helper', label: 'Helper App', exec: HELPER, args: [], category: 'app' };
  const noApps = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  /** one app exit on `mod` (desktop-serve or its pre-lane copy): the casts (onCommit: state + windowsAtExit + the
   *  keeper's clock + is the TERM-proof member alive at that instant), the record, the member pid */
  const run = async (mod, tag, between) => {
    const casts = [];
    let ds = null, id = null;
    ds = mod.install({ dataDir: path.join(root, `ds-${tag}`), env, display: fakeDisplay, backends: BACKENDS, registryRows: [ROW], log, now, tickMs: 3600e3, apps: noApps,
      hooks: { onCommit: () => { const r = id && ds.get(id); if (r) casts.push({ state: r.state, windowsAtExit: r.windowsAtExit, at: now(), memberAlive: member ? D.pidAlive(member) : null }); } } });
    let member = null;
    for (const f of ['helper-open', 'helper-member']) fs.rmSync(path.join(root, f), { force: true });
    id = (await ds.launch({ appId: 'helper' }, {})).id;
    await until(() => ds.get(id) && ds.get(id).state === 'ready');
    member = Number(await until(() => { try { return fs.readFileSync(path.join(root, 'helper-member'), 'utf8').trim(); } catch { return null; } }));
    fs.writeFileSync(path.join(root, 'helper-open'), '1');
    const rec = await until(() => { const r = ds.get(id); return r && r.state === 'exited' && r.endedAt ? r : null; });
    await between({ ds, id, casts, member, rec });
    moveOn(DS.STOP_GRACE_MS); // the grace runs out on the keeper's clock ⇒ SIGKILL
    const gone = await until(() => !D.pidAlive(member), 5000);
    const last = await until(() => { const c = casts.filter((x) => x.state === 'exited'); return c.length && !casts[casts.length - 1].memberAlive ? c : null; }, 5000);
    ds.shutdown?.();
    return { ds, id, casts, member, rec: ds.get(id), gone, last };
  };
  const a = await run(DS, 'fixed', async ({ casts, rec, member }) => {
    const first = await until(() => casts.find((c) => c.state === 'exited'), 3000);
    console.log(`  the exit at ${rec.endedAt}; the exited commit ${first ? first.at - rec.endedAt : '?'} ms later, member ${member} alive then: ${first && first.memberAlive}`);
    ok(gateOf(first) && first.at - rec.endedAt <= DS.EXIT_CENSUS_MS, `the exited record is committed (broadcast) ${first && first.at - rec.endedAt} ms after the exit — within EXIT_CENSUS_MS (${DS.EXIT_CENSUS_MS}), the census its only wait`, first);
    ok(gateOf(first) && first.memberAlive === true && first.windowsAtExit === 0, 'it carries windowsAtExit 0 and lands while the TERM-proof member still runs (the teardown has not ended)', first);
    ok(gateOf(first) && M.exitCloseVerdict(first, { leased: false }).close === true, 'every client closes its window on it (exitCloseVerdict close)', first && M.exitCloseVerdict(first, { leased: false }));
  });
  ok(gateOf(a.gone) && gateOf(a.last) && a.rec.state === 'exited' && !/survived/.test(a.rec.lastError || ''), 'the teardown still reaps the member (SIGKILL after STOP_GRACE_MS) and commits again — clean, still exited', { gone: !!a.gone, state: a.rec.state, lastError: a.rec.lastError, casts: a.casts.length });

  console.log('⑦ RED CONTROL — the pre-lane order (commit only after the teardown) holds the verdict behind the member');
  const file = path.join(repo, 'src/desktop-serve.js');
  const src = fs.readFileSync(file, 'utf8'), from = '        commit();\n        await teardown(rec, handles);\n        commit();';
  if (src.split(from).length !== 2) throw new Error('⑦ control anchor gone in src/desktop-serve.js');
  const Mod = require('module'), fn = file.replace(/\.js$/, '.pre-lane.js'), m = new Mod(fn, null);
  m.filename = fn; m.paths = Mod._nodeModulePaths(path.dirname(file)); m._compile(src.replace(from, '        await teardown(rec, handles);\n        commit();'), fn);
  const b = await run(m.exports, 'pre', async ({ casts, member }) => {
    await sleep(400);
    ok(!casts.some((c) => c.state === 'exited') && verdictOf(D.pidAlive(member)), 'CONTROL: 400 ms after the exit no exited commit has been sent — the member still holds the teardown', casts);
  });
  const bFirst = b.casts.find((c) => c.state === 'exited');
  ok(gateOf(bFirst) && bFirst.at - b.rec.endedAt >= DS.STOP_GRACE_MS && bFirst.memberAlive === false, `CONTROL: its exited commit came only after the grace ran out (${bFirst && bFirst.at - b.rec.endedAt} ms on the keeper's clock ≥ STOP_GRACE_MS) — the window closed that late`, bFirst);
});
await leg('⑨', async () => {
  console.log('⑨ lane lg-store-writes (主开发 2026-11-20 03:10Z) — on the hub the record file is the store writer\'s: a launch\'s record LANDS before its parts spawn');
  // the next start's marker census looks for the ids the FILE names: a part started for a record the disk never held is an orphan
  // nothing reaps (the release wrote the record at the call, before the spawn). A writer that does not land (a held storage): the
  // launch is refused by name, its record removed, NOTHING spawned. RED (anchored, in a copy): the wait cut — the part spawns.
  const DSRC = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8');
  const LAND_A = "    if (!(await landedBeforeSpawn())) refuseUnlanded(id, 'opening an app');\n";
  ok(DSRC.split(LAND_A).length === 2, 'control setup: the launch\'s wait for its record\'s landing is found once in desktop-serve.js');
  const noApps = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  const run = async (mod, tag, { stopDuringWait = false } = {}) => {
    const named = [];
    let release = null;
    const W = { dirty: (f, o) => { named.push(o && o.name); }, durable: stopDuringWait ? () => new Promise((r) => { release = r; }) : async () => false, flushSync: () => ({ written: [], left: [] }), pending: () => true };
    const { mine, display } = counted();
    const ds = mod.install({ dataDir: path.join(root, `ds-${tag}`), env, display, backends: BACKENDS, registryRows: [ROWS[0]], log, now, tickMs: 3600e3, apps: noApps, writer: W });
    let err = null, id = null, state = null;
    const p = ds.launch({ appId: 'single' }, {}).then((v) => { id = v && v.id; state = v && v.state; }, (e) => { err = e && e.code; });
    if (stopDuringWait) {   // a Stop pressed while the record lands: the record is listed, its launch waits on the writer
      await until(() => release && Object.keys(ds._store().apps).length === 1, 5000);
      const sid = Object.keys(ds._store().apps)[0];
      try { await ds.stop(sid, { why: 'user' }); } catch { /* said below */ }
      release(true);
    }
    await p;
    // a spawn comes from the bring-up after the launch's answer: waited for (bounded), never a bare sleep
    await until(() => mine.length > 0, 1500);
    const out = { err, state, spawned: mine.length, records: Object.keys(ds._store().apps).length, named: [...new Set(named)] };
    if (id) { try { await ds.stop(id, { why: 'user', force: true }); } catch { /* the finally kills the kids */ } }
    ds.shutdown();
    return out;
  };
  const MX = mutantCopies('alo-land', repo).load('src/desktop-serve.js', anchored(DSRC, LAND_A, '    /* MUTANT: the parts spawn before the record lands */\n', 'alo-no-land'), 'alo-no-land');
  // 主开发's read wf_3c7fc92a-819: a Stop pressed WHILE the record lands — the launch never starts the parts of an ended record
  const ENDED_A = "    if (!(await landedBeforeSpawn())) refuseUnlanded(id, 'opening an app');\n    if (!M.isLiveState(rec.state) || stopping.has(id)) return view(rec);";
  ok(DSRC.split(ENDED_A).length === 2, 'control setup: the launch tests its record\'s state after the wait (found once)');
  // B-34bc: bringUp's first await (the window's start environment) asks the same question before anything starts, and so does its
  // second (the picture's file) — the copy cuts them ALL, so this control still says what the launch's own check stops
  const PIC_A = '        const pf = await display.pictureFile({ id, env: base, dataDir });\n        if (gone()) return;\n';
  const START_A = '      const start = await (display.appStartEnv || displayFacts.appStartEnv)(base, { bins: f.bins });\n      if (gone()) return;\n';
  const MS = mutantCopies('alo-ended', repo).load('src/desktop-serve.js', anchored(anchored(anchored(DSRC, ENDED_A, "    if (!(await landedBeforeSpawn())) refuseUnlanded(id, 'opening an app');\n    /* MUTANT: the state is not tested after the wait */", 'alo-no-ended-check'), START_A, '      const start = await (display.appStartEnv || displayFacts.appStartEnv)(base, { bins: f.bins });\n      /* MUTANT: nor after the start environment */\n', 'alo-no-ended-check'), PIC_A, PIC_A.replace('        if (gone()) return;\n', ''), 'alo-no-ended-check'), 'alo-no-ended-check');
  // each keeper its own record file, writer and count: side by side, so what must start nothing is watched for once (row B-7e49)
  const [r, x, sw, swx] = await Promise.all([run(DS, 'land-refused'), run(MX, 'land-cut'), run(DS, 'stop-during-wait', { stopDuringWait: true }), run(MS, 'stop-during-wait-red', { stopDuringWait: true })]);
  ok(r.err === 'desktop_apps_not_on_disk' && r.spawned === 0 && r.records === 0 && verdictOf(r.named.includes('desktop-apps.write')), '⑨ a launch whose record the writer has NOT landed is refused BY NAME — nothing spawned, the record removed (it went to the store writer, never written at the call)', r);
  ok(!x.err && x.spawned >= 1, 'CONTROL (the wait cut, in a copy): the part SPAWNS for a record the disk does not hold — an orphan at a crash (red)', x);
  ok(!sw.err && sw.spawned === 0 && sw.state !== 'starting', '⑨ a Stop pressed while the launch waits for its record to land: NOTHING is spawned for the ended record', sw);
  ok(swx.spawned >= 1, 'CONTROL (the state check cut, in a copy): the parts of an ENDED record are spawned (then reaped) — red', swx);
  // the two other launch roads hold the same line BETWEEN their record's commit and their bring-up (a RemoteApp, a browser's display)
  const roadPinned = (src, fn, label) => {
    const at = src.indexOf(`  async function ${fn}(`); if (at < 0) return false;
    const body = src.slice(at, src.indexOf('\n  async function ', at + 10) > 0 ? src.indexOf('\n  async function ', at + 10) : undefined);
    const line = `    commit(ACT);\n    if (!(await landedBeforeSpawn())) refuseUnlanded(id, '${label}');\n    if (!M.isLiveState(rec.state) || stopping.has(id)) return view(rec);`;
    const i = body.indexOf(line), b = body.indexOf('bringUp(rec, f)');
    return i > 0 && b > i && body.split(line).length === 2;
  };
  ok(gateOf(roadPinned(DSRC, 'launchRemoteApp', 'opening a RemoteApp')) && verdictOf(roadPinned(DSRC, 'launchDisplay', "starting a browser\\'s display")), '⑨ the RemoteApp and the browser display roads each land their record — committed as a person\'s act, urgent (主开发 r5776) —, and test its state, BEFORE their bring-up (pinned)');
  const RA_A = "    if (!(await landedBeforeSpawn())) refuseUnlanded(id, 'opening a RemoteApp');\n", BD_A = "    if (!(await landedBeforeSpawn())) refuseUnlanded(id, 'starting a browser\\'s display');\n";
  ok(!roadPinned(anchored(DSRC, RA_A, '', 'alo-ra-cut'), 'launchRemoteApp', 'opening a RemoteApp') && !roadPinned(anchored(DSRC, BD_A, '', 'alo-bd-cut'), 'launchDisplay', "starting a browser\\'s display"), 'CONTROL (each road\'s line cut, in a copy of the text): its pin goes red');
});
await leg('②b', async () => {
  console.log('②b row B-e5ba — TWO PAGES PRESS THE SAME APP AT THE SAME MOMENT: both wait for the disk before anything is written, and one program is started');
  const SRC = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8'), AGAIN = '    const meanwhile = attachTo(); if (meanwhile) return meanwhile;\n    roomLeft();\n', quiet = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  const W = { dirty() { }, durable: async () => true, flushSync: () => ({ written: [], left: [] }), pending: () => false };
  const both = async (mod, tag, one, two, more = {}) => {
    const { mine, display } = counted(), ds = mod.install({ dataDir: path.join(root, `ds-${tag}`), env, display, backends: BACKENDS, registryRows: [ROWS[0], ROWS[1]], log, now, tickMs: 3600e3, apps: quiet, writer: W, ...more });
    const r = await Promise.all([one, two].map((appId) => ds.launch({ appId, ifRunning: 'attach' }, {}).then((v) => ({ id: v.id, attached: v.attached === true }), (e) => ({ refused: e.code })))), records = Object.keys(ds._store().apps).length;
    await until(() => mine.length >= records, 5000); const started = mine.length;
    for (const id of Object.keys(ds._store().apps)) { try { await ds.stop(id, { why: 'user', force: true }); } catch { /* the finally ends the kids */ } } ds.shutdown();
    return { r, records, started };
  };
  const RED = mutantCopies('alo-both', repo).load('src/desktop-serve.js', anchored(SRC, AGAIN, '', 'alo-judged-once'), 'alo-judged-once'), CAP = { ...require(path.join(repo, 'src/keeper-limits')), CONCURRENT_CAP: 1 };
  const [a, x, c, cx] = await Promise.all([both(DS, 'both', 'single', 'single'), both(RED, 'both-red', 'single', 'single'), both(DS, 'both-cap', 'single', 'gate', { limits: CAP }), both(RED, 'both-cap-red', 'single', 'gate', { limits: CAP })]);
  ok(a.records === 1 && a.started === 1 && a.r.filter((o) => o.attached).length === 1 && a.r[0].id === a.r[1].id, 'one record, one program, and the second page is led to the first one\'s', a);
  ok(x.records === 2, 'RED CONTROL (judged once, before the wait, in a copy): two records of the same app', x);
  ok(c.records === 1 && c.r.filter((o) => o.refused === 'cap').length === 1 && cx.records === 2, 'two different apps pressed so where one more may run: one starts, the other is refused by the ceiling\'s own name (RED: the copy starts both)', { c, cx });
});
await leg('⑫', async () => {
  console.log('⑫ B-34bc — every child of an app window starts with a UTF-8 character type when the hub names no locale; a person\'s own locale is never replaced');
  const LOC = script('locale-app', 'printf \'LC_ALL=%s\\nLC_CTYPE=%s\\nLANG=%s\\n\' "$LC_ALL" "$LC_CTYPE" "$LANG" > "$1"\nexec sleep 600');
  const noApps = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  const DSRC = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8');
  const UTF8 = /\.utf-?8(@|$)/i;
  const pairs = (text, sep) => Object.fromEntries(text.split(sep).filter(Boolean).map((kv) => [kv.slice(0, kv.indexOf('=')), kv.slice(kv.indexOf('=') + 1)]));
  const environOf = (pid) => { try { return pairs(fs.readFileSync(`/proc/${pid}/environ`, 'utf8'), '\0'); } catch { return null; } };
  const three = (e) => e && { LC_ALL: e.LC_ALL || '', LC_CTYPE: e.LC_CTYPE || '', LANG: e.LANG || '' };
  // the HELPERS' road: the window manager and the portal bus start from ctx.x11Env(...) — the leg's own recipe starts a REAL helper
  // child from it (the locale app itself: it writes the three names it was born with to its file at once, then sleeps), so what
  // it started with is read whatever the keeper does with an unrecorded member of the session afterwards
  let helperOut = null;
  const disp = { ...fakeDisplay, RECIPES: Object.freeze({ 'fake-x': async (ctx) => {
    if (helperOut) { const h = await D.spawnDetached(LOC, [helperOut], { env: ctx.x11Env(FAKE_DISPLAY), logFd: ctx.logFd, name: 'fake-helper' }).spawned; kids.push(idOf(h.pid)); }
    return fakeDisplay.RECIPES['fake-x'](ctx);
  } }) };
  /** one launch of the locale app on `mod` under the hub env `envFn` ⇒ what the APPLICATION, the DISPLAY SERVER and the HELPERS' road started with */
  const run = async (mod, tag, envFn) => {
    const out = path.join(root, `locale-${tag}`); fs.rmSync(out, { force: true });
    const ROW = { id: 'locale', label: 'Locale App', exec: LOC, args: [out], category: 'app' };
    const ds = mod.install({ dataDir: path.join(root, `ds-loc-${tag}`), env: envFn, display: disp, backends: BACKENDS, registryRows: [ROW], log, now, tickMs: 3600e3, apps: noApps });
    helperOut = `${out}-helper`; fs.rmSync(helperOut, { force: true });
    try {
      const id = (await ds.launch({ appId: 'locale' }, {})).id;
      const r = await until(() => { const x = ds.get(id); return x && x.state !== 'launching' ? x : null; });
      await until(() => fs.existsSync(out) && fs.readFileSync(out, 'utf8').includes('LANG='));
      const app = fs.existsSync(out) ? three(pairs(fs.readFileSync(out, 'utf8').trim(), '\n')) : null;
      const server = r && r.pids && r.pids.x ? three(environOf(r.pids.x)) : null;
      try { await ds.stop(id, { why: 'user' }); } catch { }
      await until(() => fs.existsSync(helperOut) && fs.readFileSync(helperOut, 'utf8').includes('LANG='));
      const helpers = fs.existsSync(helperOut) ? three(pairs(fs.readFileSync(helperOut, 'utf8').trim(), '\n')) : null;
      return { state: r && r.state, app, server, helpers };
    } finally { ds.shutdown?.(); }
  };
  const bare = await run(DS, 'bare', env);   // this suite's hub env: PATH and HOME, no locale
  ok(bare.state === 'ready' && !!bare.app && gateOf(UTF8.test(bare.app.LC_CTYPE)) && !bare.app.LC_ALL && !bare.app.LANG && !!bare.server && bare.server.LC_CTYPE === bare.app.LC_CTYPE && !!bare.helpers && bare.helpers.LC_CTYPE === bare.app.LC_CTYPE,
    `⑫ a hub env that names no locale ⇒ the APPLICATION, its DISPLAY SERVER and a HELPER (a real child started from ctx.x11Env) all start with LC_CTYPE ${bare.app && bare.app.LC_CTYPE} (a UTF-8 character type), and no other locale name`, bare);
  const cee = await run(DS, 'cee', () => ({ ...env(), LANG: 'C' }));   // B-fbbe (r7934 (c)): «none named» widened to «none, C or POSIX»
  ok(cee.state === 'ready' && !!cee.app && cee.app.LANG === 'C' && gateOf(UTF8.test(cee.app.LC_CTYPE)) && !cee.app.LC_ALL && !!cee.server && cee.server.LC_CTYPE === cee.app.LC_CTYPE,
    `⑫ B-fbbe: a hub env that names LANG=C ⇒ the application and its display server start with LC_CTYPE ${cee.app && cee.app.LC_CTYPE} beside LANG=C (the character type alone)`, cee);
  const own = await run(DS, 'own', () => ({ ...env(), LANG: 'fr_FR.ISO-8859-1' }));
  ok(own.state === 'ready' && !!own.app && own.app.LANG === 'fr_FR.ISO-8859-1' && !own.app.LC_CTYPE && !own.app.LC_ALL && !!own.server && own.server.LANG === 'fr_FR.ISO-8859-1' && !own.server.LC_CTYPE && !!own.helpers && own.helpers.LANG === 'fr_FR.ISO-8859-1' && !own.helpers.LC_CTYPE,
    '⑫ a person\'s OWN locale (LANG=fr_FR.ISO-8859-1, not UTF-8) is never replaced: the app, its display server and the helper start with it, no LC_CTYPE added', own);
  const MX = mutantCopies('alo-locale', repo).load('src/desktop-serve.js', anchored(DSRC, '      base = start.env;\n', '', 'alo-no-locale'), 'alo-no-locale');
  const red = await run(MX, 'red', env);
  ok(red.state === 'ready' && !!red.app && !red.app.LC_CTYPE && !red.app.LC_ALL && !red.app.LANG && !!red.server && !red.server.LC_CTYPE && !!red.helpers && !red.helpers.LC_CTYPE,
    '⑫ RED CONTROL: bringUp without its start environment (a copy of desktop-serve) ⇒ the app, its display server and the helper start with NO locale at all — the C locale', red);
});
} catch (e) {
  ok(false, 'the suite ran to its end', e && e.stack);
} finally {
  try { keeper.shutdown(); } catch {}
  for (const id of keeper.listApps().filter((r) => M.isLiveState(r.state)).map((r) => r.id)) { try { await keeper.stop(id, { why: 'user' }); } catch {} }
  endIds(kids);
  fs.rmSync(root, { recursive: true, force: true });
}

console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass}) in ${((Date.now() - T0) / 1000).toFixed(1)} s`);
process.exit(fail ? 1 : 0);
