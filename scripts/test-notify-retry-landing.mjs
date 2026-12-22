#!/usr/bin/env node
// test-notify-retry-landing — THE CONTROL BY PLACEMENT of record 3631's cure (主开发 r10614 / r10615), moved WHOLE out of
// test-notify-retry by 主开发 r10713: with it that suite read 10064 / 10202 ms QUIET (run a580f2e30-20261209130800-both), over the
// fast bound. The cure stays there (the rigs' manual clock never runs past the park's write in flight; S31's waits on facts); the
// control that proves it stands here, over the same rigs (scripts/lib/notify-retry-rigs.mjs, imported by both files — nothing copied).
// A planted writer holds the park's NEXT write in flight past the stamp's own bound (three seconds off the loop since r15177), then serves: the OLD form (the manual
// clock leaping, S31's 8 ms sleeps) reads the two reds of 2026-12-09; the CURED form reads what a fast disk reads.
// WHAT IT WAITS FOR (主开发 r15718): its placed stalls alone (HOLD_MS each, waited out by the scenes that wait on the landing: the stall is the
// thing judged) — never a bound of the product: a stamp behind a stall is answered at once. Its two censuses read every suite of scripts/
// ONCE, and take the comments out of a text only where a word they look for stands in it (`SUITES`, `codeOf`).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir } from './scratch.mjs';
import { rig, ownerRig, NOTIFY, OK_R4, eng, base, parkLanding, parkSettled, heldParkWriter, HOLD_MS, landingStats, SPELL_OPENS, SPELL_ENDS, spellWatch, spellLanding, spellStats } from './lib/notify-retry-rigs.mjs';
import { unformedTail } from './lib/park-landing.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AR = require(path.join(REPO, 'src/agent-routes.js'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0, seq = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : '')); } };

// 主开发 r10615 — THE CONTROL BY PLACEMENT for the waits above: the park's next write held in flight past the stamp's own budget by a
// planted writer (HOLD_MS) forms the stall a loaded disk made, on any machine. The OLD form (the manual clock leaping, S31's 8 ms
// sleeps) reads it as the two reds did — the ladder's attempts put back (shifted), S31's entry taken by the turn end's hand-over; the
// CURED form (the waits on the landing) reads what a fast disk reads.
{
  const MISS = async () => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 });
  const ladder = async (cured) => {
    const name = `held-ladder-${cured ? 'cured' : 'old'}`, dir = path.join(scratchDir('ntr'), name), H = heldParkWriter(path.join(dir, 'msg-retry.json'));
    const R = rig(name, { dataDir: dir, writer: H.W });
    await NOTIFY(R); await parkLanding(R.deliver, path.join(dir, 'msg-retry.json'), H.W);
    const t0 = R.now(), ats = [];
    R.setAnswer(async () => { ats.push(+((R.now() - t0) / 60000).toFixed(2)); return MISS(); });
    H.stall();   // the first attempt's claim stamp: held in flight past its budget
    await R.advance(4 * 60 * 1000, { landings: cured });
    return { ats, held: H.st.held, attempts: R.events.filter((e) => e.ev === 'attempt').map((e) => (e.extra && e.extra.why) || '').join(',') };
  };
  const lo = await ladder(false), lc = await ladder(true), want = JSON.stringify([0.5, 1.5, 3.5]);
  ok(lo.held === 1 && lc.held === 1 && JSON.stringify(lo.ats) !== want && JSON.stringify(lc.ats) === want,
    `r10615 CONTROL (the ladder): one park write held ${HOLD_MS} ms past the stamp's budget — the OLD manual clock reads the attempts at ${JSON.stringify(lo.ats)} (put back: ${lo.attempts || 'none said'}), the CURED one at ${JSON.stringify(lc.ats)} as a fast disk does`, { lo, lc });
  const s31 = async (cured) => {
    const name = `held-s31-${cured ? 'cured' : 'old'}`, dir = path.join(base, `${name}-${++seq}`), H = heldParkWriter(path.join(dir, 'msg-retry.json'));
    const R = ownerRig(name, { dataDir: dir, writer: H.W });
    await R.notify('finished'); await parkLanding(R.deliver, R.parkFile, H.W);
    const id = R.parkId();
    R.answerAll(OK_R4);
    await R.deliver.deliverToConversation(R.cid, 'a direct one', { kind: 'notification', spendReason: 'peer-message' });
    AR.drainNotifsUnderCap(R.jm, R.deliver, R.cid, AR.INLINE_CAP, () => { });
    await R.advance(5000, { landings: cured });
    await R.turnEnd();
    R.session._isStreaming = true;
    H.stall();   // the park's own timer's stamp at the floor's end: held in flight past its budget
    await R.advance(25_000, { landings: cured }); if (cured) await parkSettled(R.deliver, R.parkFile, H.W); else await sleep(8);
    await R.turnEnd(); if (cured) await parkSettled(R.deliver, R.parkFile, H.W); else await sleep(8);
    return { engine: eng(R, id), held: H.st.held, ledger: R.ledger.map((x) => x.reason) };
  };
  const so = await s31(false), sc = await s31(true);
  ok(so.held === 1 && sc.held === 1 && so.engine.posts === 0 && sc.engine.posts === 1 && sc.engine.charges === 1 && JSON.stringify(sc.ledger) === JSON.stringify(['peer-message', 'job-notification']),
    `r10615 CONTROL (S31): one park write held ${HOLD_MS} ms past the stamp's budget — the OLD 8 ms sleeps read the park's own post ${so.engine.posts}, its ledger ${JSON.stringify(so.ledger)} (the turn end's hand-over took it); the CURED waits read post ${sc.engine.posts}, charge ${sc.engine.charges}, ledger ${JSON.stringify(sc.ledger)} — the table's`, { so, sc });
  // 主开发 r10947 (b) — THE NARROWER FORM's OWN RED: the same ladder, its settle's landing in the narrower form (waited ONLY while the
  // deliverer says a stamp spell stands open) reads as the cured one; a copy of the watcher BLIND to the spell (its opening phrase moved, as
  // a moved word of the deliverer would leave it) lets the clock leap past the put-back again — red
  const ladderN = async (blind) => {
    const name = `held-ladder-narrow${blind ? '-blind' : ''}`, dir = path.join(scratchDir('ntr'), name), parkFile = path.join(dir, 'msg-retry.json'), H = heldParkWriter(parkFile);
    const R = rig(name, { dataDir: dir, writer: H.W });
    await NOTIFY(R); await parkLanding(R.deliver, parkFile, H.W);
    const open = spellWatch(R.logs, blind ? { opens: 'a phrase the deliverer never says' } : {});
    const t0 = R.now(), ats = [];
    R.setAnswer(async () => { ats.push(+((R.now() - t0) / 60000).toFixed(2)); return MISS(); });
    H.stall();
    await R.advance(4 * 60 * 1000, { landings: () => spellLanding(R.deliver, parkFile, H.W, open, { what: `the ladder${blind ? ', blind' : ''}` }) });
    return { ats, held: H.st.held };
  };
  const ln = await ladderN(false), lb = await ladderN(true);
  ok(ln.held === 1 && lb.held === 1 && JSON.stringify(ln.ats) === want && JSON.stringify(lb.ats) !== want,
    `r10947 (b) THE LAW's RED: the narrower landing (only while a stamp spell stands open) reads the ladder at ${JSON.stringify(ln.ats)} as a fast disk does; a copy BLIND to the spell (its opening phrase moved) reads ${JSON.stringify(lb.ats)} — the clock leapt past the put-back`, { ln, lb });
}

// 主开发 r11072 — A HOLD THE LEG PLACED is the scene, not a landing missed: while `placed` says the leg holds the park, an open spell is
// never waited (the deliverer's landing word is not asked) and never NOT FORMED; lifted, the same spell is waited and lands. CONTROL by
// placement over a planted deliverer (a helper blind to `placed` asks the landing during the hold: this leg reads it)
{
  let holding = true, spell = true, asked = 0;
  const d = { whenRetryOnDisk: async () => { asked++; spell = false; return true; } }, W = { pending: () => true };
  const r1 = await spellLanding(d, '/nonexistent/msg-retry.json', W, () => spell, { what: 'a placed hold', placed: () => holding }), a1 = asked;
  holding = false;
  const r2 = await spellLanding(d, '/nonexistent/msg-retry.json', W, () => spell, { what: 'the hold lifted', placed: () => holding });
  ok(r1 === 'held' && a1 === 0 && r2 === 'landed' && asked === 1 && !spell,
    `r11072: an open spell under the leg's OWN hold reads «${r1}» (the landing asked ${a1} times); the hold lifted, the same spell reads «${r2}» (asked ${asked})`, { r1, a1, r2, asked });
}

// 主开发 r10947 (a) — THE WORDS ARE PINNED: the two phrases the narrower landing reads stand ONCE in scripts/lib/park-landing.mjs; the
// deliverer's own source holds each — a moved word is red BY NAME here, never a quiet pass. CONTROL: a planted source with its opening phrase
// moved is named
{
  const CDS = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const missing = (src) => [['the spell opens', SPELL_OPENS], ['the spell ends', SPELL_ENDS]].filter(([, w]) => !src.includes(w)).map(([n, w]) => `${n} («${w}»)`);
  const m0 = missing(CDS), mPlant = missing(CDS.split(SPELL_OPENS).join('is not posted: its stamp is not on disk'));
  ok(m0.length === 0 && mPlant.length === 1 && /the spell opens/.test(mPlant[0]),
    `r10947 (a): the two phrases the narrower landing reads stand in src/server/conversation-deliver.js — ${m0.length ? `MOVED: ${m0.join(', ')}` : '«' + SPELL_OPENS + '» and «' + SPELL_ENDS + '», both there'}; CONTROL (a planted source, its opening phrase moved): named ${mPlant.join(', ')}`, m0);
}

// the two censuses' one reading: every suite's text once; `codeOf` = a text with its block and whole-line comments out (its code holds a word only
// if the text does, so a census asks the text first — 1,900 texts, 120 MB, and scratch.mjs behind most of them, were stripped anew for each suite)
const SUITES = fs.readdirSync(path.join(REPO, 'scripts')).filter((f) => /^test-.*\.mjs$/.test(f)).map((f) => ({ f, t: fs.readFileSync(path.join(REPO, 'scripts', f), 'utf8') }));
const codeOf = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/^\s*\/\/.*$/, '')).join('\n');

// 主开发 r10825 — THE CLASS's CENSUS: every suite that SETTLES the deliverer's retries (its code calls settleRetries) takes the park's
// landing through the ONE helper, scripts/lib/park-landing.mjs — its own import of it, or of a lib module that imports it — never a copy
// of the law and never without it. One that does not is NAMED (red). CONTROL: a planted settle with no helper is named; one through a rig
// module that imports the helper is not.
{
  const SCRIPTS = path.join(REPO, 'scripts'), HELPER = 'park-landing.mjs';
  const libText = (rel) => { try { return fs.readFileSync(path.join(SCRIPTS, rel), 'utf8'); } catch { return ''; } };
  const importsOf = (t) => [...t.matchAll(/from\s+['"](\.\.?\/[^'"]+)['"]/g)].map((m) => m[1]);
  const viaHelper = (t, here, seen = new Set()) => importsOf(t).some((imp) => { const rel = path.posix.normalize(path.posix.join(path.posix.dirname(here), imp)); if (path.posix.basename(rel) === HELPER) return true; if (seen.has(rel) || !rel.startsWith('lib/')) return false; seen.add(rel); return viaHelper(libText(rel), rel, seen); });
  const settles = (t) => t.includes('settleRetries(') && /\.settleRetries\(/.test(codeOf(t));
  // r11068 T5: THE WHOLE CLASS — a suite that FIRES the deliverer's retry timers on a clock of its own (hands it a retryClock that keeps its
  // timers, and calls their fn) is found too (test-spend-held-lift's form); a retryClock that keeps nothing (`setTimeout: () => ({})`) fires none
  const firesOwnClock = (t) => { if (!t.includes('retryClock') || !t.includes('.fn()')) return false; const c = codeOf(t); return /\bretryClock\b/.test(c) && /\.fn\(\)/.test(c) && !/retryClock:\s*\{[^}]*setTimeout:\s*\(\)\s*=>\s*\(\{\}\)/.test(c); };
  // …and a line that settles BARE (a settle with no landing beside it) is named, unless it says why it stands bare («park-landing: bare — <why>»)
  const LANDS = /\b(spellLanding|sweepLanding|parkLanding|parkSettled)\(/, BARE = 'park-landing: bare —';
  const bareLines = (f, t) => t.split('\n').map((l, i) => ({ l, i })).filter(({ l }) => /\.settleRetries\(/.test(l.replace(/(^|\s)\/\/.*$/, '$1')) && !LANDS.test(l) && !l.includes(BARE)).map(({ i }) => `${f}:${i + 1}`);
  const suites = SUITES.filter((x) => settles(x.t) || firesOwnClock(x.t));
  const named = [...suites.filter((x) => !viaHelper(x.t, x.f)).map((x) => x.f), ...suites.flatMap((x) => bareLines(x.f, x.t))];
  const bare = 'const d = DELIVER.create({});\nawait d.settleRetries(2000);\n', viaRig = "import { rig } from './lib/notify-retry-rigs.mjs';\nawait R.deliver.settleRetries(2000); await spellLanding(R.deliver, f, null, open);\n";   // park-landing: bare — the census's own planted texts
  const ownClock = 'const retryClock = { now: () => now, setTimeout: (fn, ms) => { const t = { at: now + ms, fn }; timers.push(t); return t; } };\nfor (const t of timers) t.fn();\n';   // park-landing: bare — the census's own planted text
  const bareAt = "import { spellLanding } from './lib/park-landing.mjs';\nawait d.settleRetries(2000);\n";   // park-landing: bare — the census's own planted text
  const ctl = { bare: settles(bare) && !viaHelper(bare, 'test-planted.mjs'), viaRig: settles(viaRig) && viaHelper(viaRig, 'test-planted.mjs') && bareLines('p', viaRig).length === 0, ownClock: firesOwnClock(ownClock) && !viaHelper(ownClock, 'test-planted.mjs'), bareAt: viaHelper(bareAt, 'test-planted.mjs') && bareLines('p', bareAt).length === 1 };
  ok(named.length === 0 && suites.length > 0 && ctl.bare && ctl.viaRig && ctl.ownClock && ctl.bareAt,
    `r10825 CENSUS: ${suites.length} suite(s) settle the deliverer's retries (${suites.map((x) => x.f.replace(/\.mjs$/, '')).join(', ')}) — ${named.length ? `NAMED, with no helper: ${named.join(', ')}` : 'every one through the ONE helper, scripts/lib/park-landing.mjs'}; CONTROL: a planted settle with no helper is ${ctl.bare ? 'named' : 'NOT named'}, one through a rig module that imports it is ${ctl.viaRig ? 'not' : 'NAMED'}; r11068 T5: a planted suite firing timers on its own clock is ${ctl.ownClock ? 'found' : 'NOT found'}, a planted bare settle beside the helper's import is ${ctl.bareAt ? 'named' : 'NOT named'}`, named);
}

// 主开发 r15177 — THE SECOND CLASS, BESIDE IT: every suite that MAKES a deliverer (itself, or through a module of scripts/ it imports) and names
// the list's file or the park's reads what a door left on disk — and those doors wait 500 ms (B-574d SET TWO), which a loaded machine crosses.
// It takes the rig's room through the ONE helper, scripts/lib/door-budget.mjs (its own import, or a module's), or says why it needs none
// («door-budget: none — <why>», in its text). One that does neither is NAMED. A census that only spells the paths makes no deliverer.
{
  const SCRIPTS = path.join(REPO, 'scripts'), HELPER = 'lib/door-budget.mjs', NONE = 'door-budget: none —';
  const text = (rel) => { try { return fs.readFileSync(path.join(SCRIPTS, rel), 'utf8'); } catch { return ''; } };
  const importsOf = (t) => [...t.matchAll(/^import\s(?:[^'"\n]*\sfrom\s+)?['"](\.\.?\/[^'"\n]+)['"]/gm)].map((m) => m[1]);
  /** a module of scripts/, read and judged ONCE however many suites import it: what it imports, whether its code makes a deliverer, whether it names a file */
  const MODS = new Map();
  const mod = (rel) => { let m = MODS.get(rel); if (!m) { const tt = text(rel), c = codeOf(tt); m = { imports: importsOf(tt), makes: makes(c), names: names(c) }; MODS.set(rel, m); } return m; };
  /** every module of scripts/ a text imports, the ones those import too → Map(path under scripts/ → what `mod` read) */
  const reach = (imports, here, seen = new Map()) => { for (const imp of imports) { const rel = path.posix.normalize(path.posix.join(path.posix.dirname(here), imp)); if (seen.has(rel) || rel.startsWith('..')) continue; const m = mod(rel); seen.set(rel, m); reach(m.imports, rel, seen); } return seen; };
  const PATHED = 'conversation-deliver.js';
  const makes = (c) => { if (!c.includes(PATHED)) return false; if (/require\([^;\n]{0,120}conversation-deliver\.js/.test(c)) return true;
    return [...c.matchAll(/\b(\w+) = '[^'\n]*conversation-deliver\.js'/g)].some((m) => c.includes(`require(path.join(REPO, ${m[1]}))`)); };
  const names = (c) => c.includes('msg-stash.json') || c.includes('msg-retry.json');
  const verdict = (t, here) => { const mods = reach(importsOf(t), here), rest = [...mods].filter(([rel]) => rel !== HELPER).map(([, m]) => m), viaMakes = rest.some((m) => m.makes), viaNames = rest.some((m) => m.names);
    if ((!viaMakes && !t.includes(PATHED)) || (!viaNames && !names(t))) return null;   // the text holds no such word: nor does its code
    const own = codeOf(t); if ((!viaMakes && !makes(own)) || (!viaNames && !names(own))) return null;
    return mods.has(HELPER) ? 'room' : t.includes(NONE) ? 'none' : 'NAMED'; };
  const rows = SUITES.map(({ f, t }) => ({ f, v: verdict(t, f) })).filter((x) => x.v);
  const of = (v) => rows.filter((x) => x.v === v).map((x) => x.f.replace(/\.mjs$/, ''));
  const load = "const D = require(path.join(REPO, 'src/server/conversation-deliver.js'));\n", loadBy = "const DP = 'src/server/conversation-deliver.js';\nconst D = require(path.join(REPO, DP));\n", reads = "fs.readFileSync(path.join(dir, 'msg-stash.json'));\n";
  const ctl = {
    bare: verdict(load + reads, 'test-planted.mjs'), byConst: verdict(loadBy + reads, 'test-planted.mjs'), viaWorld: verdict("import { mkReal } from './msg-world-planted.mjs';\n" + load + reads, 'test-planted.mjs'),
    own: verdict("import './lib/door-budget.mjs';\n" + load + reads, 'test-planted.mjs'), viaLib: verdict("import { closingLog } from './lib/park-landing.mjs';\n" + load + reads, 'test-planted.mjs'),
    says: verdict('// ' + NONE + ' planted\n' + load + reads, 'test-planted.mjs'), spells: verdict("const ROWS = [['src/server/conversation-deliver.js', 'msg-stash.json']];\n", 'test-planted.mjs'),
  };
  const planted = ctl.bare === 'NAMED' && ctl.byConst === 'NAMED' && ctl.viaWorld === 'NAMED' && ctl.own === 'room' && ctl.viaLib === 'room' && ctl.says === 'none' && ctl.spells === null;
  ok(of('NAMED').length === 0 && of('room').length >= 20 && planted,
    `r15177 CENSUS: ${rows.length} suite(s) make a deliverer and name the list's file or the park's — ${of('NAMED').length ? `NAMED, with no room and no reason: ${of('NAMED').join(', ')}` : `${of('room').length} through scripts/lib/door-budget.mjs, ${of('none').length} saying why not (${of('none').join(', ')})`}; CONTROL: a planted one with neither is ${ctl.bare === 'NAMED' && ctl.byConst === 'NAMED' ? 'named, its path in the call or in a name' : 'NOT named'}; its own import, a module's, or its reason ${ctl.own === 'room' && ctl.viaLib === 'room' && ctl.says === 'none' ? 'answers for it' : 'does NOT answer'}; one that only spells the paths is ${ctl.spells === null ? 'none of them' : 'FOUND'}`, { named: of('NAMED'), ctl });
}

console.log(`\n  · the park landing waits (r10615): ${landingStats.waited} of ${landingStats.asked} fired timers found the park's write at the writer and waited, ${landingStats.ms} ms in all`);
console.log(`  · the narrower landings (r10947): ${spellStats.waited} of ${spellStats.asked} asks found a stamp spell open and waited, ${spellStats.ms} ms in all; ${spellStats.held} met a hold the leg placed`);
console.log(`\n${pass} passed, ${fail} failed${unformedTail()}`);
process.exit(fail ? 1 : 0);
