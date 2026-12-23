#!/usr/bin/env node
// THE DRIVER DAEMON OF A LEASE OR A MEDIATED SESSION (row B-a2fc, design B, 主开发 r11495): ⑪ of test-browser-orphans, moved VERBATIM into a quick
// suite of its own (主开发 r16284, lane bl-design: the two together read 9085 ms alone, over the nine seconds a quick row may take). The shape, the
// verdict and the three states (PURE); the real keeper over a planted table, an ending seam, an identity seam and a fake clock; each with its red
// copy. No child, no browser. The same scene over the real census and real stand-ins stays in the heavy twin test-browser-orphans-keeper.
import './scratch.mjs';
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const landedU5b = () => { try { require('../src/store-writer.js').storeWriter().flushSync(); } catch { } };   // lane lg-store-writes U5b: browser-profiles.json is the store writer's — a read or a fixture write of the FILE lands what the writer owes first (the release's order)
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const O = require('../src/browser-orphans.js');
const K = require('../src/server/browser-keeper.js');
const F = require('../src/browser-facts.js');
let pass = 0, fail = 0;
const ok = (c, msg, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 400) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME (test-browser-orphans says the rule whole)
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-orphan-leases-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* none */ } });
const MIN = 60000, H = 60 * MIN, NOW = 1_800_000_000_000;
const AB = '/opt/x/agent-browser-linux-x64';
const dmn = (pid, st, ago, env = {}) => ({ pid, ppid: 1, starttime: st, startedAt: NOW - ago, argv: [AB], env: { AGENT_BROWSER_DAEMON: '1', ...env } });
const SRCDIR = path.join(REPO, 'src');
const absReq = (src, dir, map = {}) => editAnchor(src, /require\((['"])(\.\.?\/[^'"]+)\1\)/g, (m, q, rel) => 'require(' + JSON.stringify(map[rel] || path.resolve(dir, rel)) + ')', "the text handed to absReq()");
function keeperCopy(name, patches = [], orphans = null) {
  let ks = fs.readFileSync(path.join(SRCDIR, 'server/browser-keeper.js'), 'utf8');
  for (const [a, b] of patches) { if (!ks.includes(a)) return null; ks = editAnchor(ks, a, b, "src/server/browser-keeper.js"); }
  const f = path.join(ROOT, `keeper-${name}.js`); fs.writeFileSync(f, absReq(ks, path.join(SRCDIR, 'server'), orphans ? { '../browser-orphans.js': orphans } : {}));
  return require(f);
}

// ═══ ⑪ row B-a2fc, DESIGN B (主开发 r11495, lane lg-vault-file): A DRIVER DAEMON THAT RUNS WITH THIS KEEPER'S OWN PLAIN FILE, IN A SESSION OF A
// PROFILE'S NAMESPACE THAT IS NOT THE PROFILE'S OWN SESSION, IS THE HUB'S TO END WHEN THAT PROFILE HAS NO LIVING BROWSER (C1–C13) ═══
console.log('— ⑪ row B-a2fc (design B): a lease\'s or a mediated session\'s driver daemon, judged by its profile\'s browser');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const Js = JSON.stringify;
  const ME = { pid: process.pid, starttime: F.procStart(process.pid) };   // a browser that LIVES: this suite's own process (read, never signalled)
  const GONE_PID = 4194399;   // above the kernel's own bound for a process number (2^22): no process is it
  // ── PURE: the shape (C2, C3), the verdict's order (C5), the three states (C6) ──
  const PL = ['/k/browser-env/machine.json', '/real/k/browser-env/machine.json'];
  const shp = (env, chrome = []) => O.leaseShape({ env: { AGENT_BROWSER_DAEMON: '1', ...env }, chrome }, PL);
  const LE = { AGENT_BROWSER_CONFIG: PL[0], AGENT_BROWSER_NAMESPACE: 'vs-bp-000000c1', AGENT_BROWSER_SESSION: 'vs-bk-000000d1' };
  ok(Js(shp(LE)) === Js({ profileId: 'bp-000000c1', namespace: 'vs-bp-000000c1', session: 'vs-bk-000000d1' })
    && Js(shp({ ...LE, AGENT_BROWSER_CONFIG: PL[1], AGENT_BROWSER_NAMESPACE: 'vs-bp-000000c1-bk-000000d1' })) === Js({ profileId: 'bp-000000c1', namespace: 'vs-bp-000000c1-bk-000000d1', session: 'vs-bk-000000d1' })
    && shp({ ...LE, AGENT_BROWSER_SESSION: 'vs-bp-000000c1' }) === null && shp({ ...LE, AGENT_BROWSER_SESSION: '' }) === null
    && shp({ ...LE, AGENT_BROWSER_CONFIG: '/k/browser-env/machine-bp-000000c1.json' }) === null && shp({ ...LE, AGENT_BROWSER_CONFIG: '/other/browser-env/machine.json' }) === null
    && shp({ ...LE, AGENT_BROWSER_NAMESPACE: 'vs-bk-000000d1' }) === null && shp(LE, [{ pid: 7, starttime: 70 }]) === null,
    '⑪ C2 + C3 (pure): owned only with EXACTLY the keeper\'s plain file, a profile\'s namespace (or one with a browser handle) and a session that DIFFERS from it — a profile\'s own session, a marked file, another folder, an ephemeral\'s namespace, a daemon with a Chrome child: never');
  const V = (o) => O.leaseBVerdict(o).act;
  const I = { pid: 9201, starttime: 1201 };
  ok(V({ busy: true }) === 'skip' && V({ remote: true, ident: I }) === 'keep' && V({ live: true }) === 'keep' && V({ live: true, ident: I, tableStart: null }) === 'keep'
    && V({ live: true, ident: I, tableStart: 1201 }) === 'keep' && V({ live: true, ident: I, tableStart: undefined }) === 'ask' && V({ live: true, ident: I, tableStart: 9999 }) === 'ask'
    && V({ live: true, ident: I, tableStart: undefined, identity: 'same' }) === 'keep' && V({ live: true, ident: I, tableStart: undefined, identity: 'unknown' }) === 'keep'
    && V({ live: true, ident: I, tableStart: undefined, identity: 'gone' }) === 'candidate' && V({}) === 'candidate' && V({ ident: I, tableStart: 1201 }) === 'ask' && V({ ident: I, identity: 'same' }) === 'keep',
    '⑪ C5 (pure): busy ⇒ not judged; another machine ⇒ kept; a live record with no identity or an unread start ⇒ kept; its identity in the table, same start ⇒ kept; else the identity module is read: same or unknown ⇒ kept, gone ⇒ a candidate; no record ⇒ a candidate');
  ok(O.identityState('same') === 'same' && O.identityState('gone') === 'gone' && O.identityState('pid-recycled') === 'gone' && ['unknown', 'unknown-identity', 'zombie', undefined].every((x) => O.identityState(x) === 'unknown'),
    '⑪ C6 (pure): the three states — same; gone (or its number reused); unknown (a failed read, an identity that cannot be compared, a zombie) — never «gone» on a doubt');
  // ── THE KEEPER: a planted table, the ending seam, the identity seam, a fake clock (records STOPPED where the boot or the tick would read real ones) ──
  const prof = (n, label) => ({ id: `bp-000000c${n}`, label, dir: path.join(ROOT, 'prof-c' + n), createdAt: NOW - 9 * H });
  const stopped = (n, extra = {}) => ({ profileId: `bp-000000c${n}`, ns: `vs-bp-000000c${n}`, pid: GONE_PID, starttime: 4242, state: 'stopped', stoppedBy: 'idle', endedAt: NOW - H, hostId: null, external: false, ...extra });
  const scene = async (tag, { Kmod = K, endAs = () => 'ended', judge = null, browsers = {}, rowsOf, pre = null, runtime = null, keys = [], profiles = [], leases = [] } = {}) => {
    const dataDir = path.join(ROOT, 'data-a2fcb-' + tag), cfg = path.join(dataDir, 'browser-env'); fs.mkdirSync(cfg, { recursive: true });
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases, browsers,   // r11885 T3: + a scene's own leases (an ephemeral's: the boot retires one no lease carries)
      profiles: [prof(1, 'Ada work'), prof(2, 'Ben shop'), prof(3, 'Cy desk'), prof(4, 'Di lab'), prof(5, 'Ed home'), ...profiles] }));   // r11885 T3: + a scene's own profiles (an ephemeral's)
    const plain = path.join(cfg, 'machine.json');
    let rows = rowsOf(plain), clock = NOW;
    const ended = [], lines = [];
    const log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
    const keeper = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(keys), install: false, log, now: () => clock,
      daemonTable: async () => rows, judgeIdentity: judge, socketDirBase: path.join(ROOT, 's'), ...(runtime ? { runtime } : {}),   // r11816: a start's leg hands its runtime's stand-in; every socket folder the suite's own
      endIdentity: async (pid, st, o) => { ended.push(`${pid}:${st}`); const r = endAs(`${pid}:${st}`, o); if (r !== 'survived' && r !== 'held') rows = rows.filter((x) => !(x.pid === pid && x.starttime === st)); return r; } });   // r11816 S4: the seam takes the end's ask (its first signal «sent», the ask before the second)
    if (pre) await pre(keeper);
    await keeper.boot();
    return { keeper, ended, lines, set rows(v) { rows = v; }, get rows() { return rows; }, tick: async (ms = 2 * MIN) => { clock += ms; await keeper.tick(); } };
  };
  const lease = (pid, st, n, extra = {}, plain) => dmn(pid, st, 2 * H, { AGENT_BROWSER_CONFIG: plain, AGENT_BROWSER_NAMESPACE: `vs-bp-000000c${n}`, AGENT_BROWSER_SESSION: `vs-bk-000000d${pid % 10}`, ...extra });
  // C10 + C5 + C2 + C3 + C8: THE MEASURED PILE planted at a start
  const pile = (plain) => [
    lease(9311, 3311, 2, {}, plain),                                                                           // c2: a stopped record with no identity ⇒ ended at the second census
    lease(9312, 3312, 9, {}, plain),                                                                           // c9: no record, no profile ⇒ ended at the second census
    lease(9313, 3313, 2, { AGENT_BROWSER_NAMESPACE: 'vs-bp-000000c2-bk-000000d3' }, plain),                    // c2's MEDIATED namespace ⇒ ended
    lease(9314, 3314, 2, { AGENT_BROWSER_SESSION: 'vs-bp-000000c2' }, plain),                                  // C2: a profile's OWN session (session = namespace) ⇒ reported, never signalled
    lease(9315, 3315, 2, {}, plain), { pid: 9316, ppid: 9315, starttime: 3316, argv: ['/opt/chrome/chrome'] }, // C3: a Chrome child ⇒ neither signalled
    lease(9317, 3317, 4, {}, plain),                                                                           // c4: a paired machine's record ⇒ kept
  ];
  const BR = { 'bp-000000c2': stopped(2), 'bp-000000c4': stopped(4, { hostId: 'pc-2', stoppedBy: 'user' }) };   // c4: a paired machine's (never asked: not an idle stop)
  const s1 = await scene('pile', { browsers: BR, rowsOf: pile });
  const atBoot = s1.ended.slice();
  await s1.tick();
  ok(atBoot.length === 0 && Js(s1.ended.slice().sort()) === Js(['9311:3311', '9312:3312', '9313:3313']),
    '⑪ C10 + C5 + C7: the measured pile planted at a start is KEPT at the boot\'s census (its first sighting) and ENDED at the next — a stopped record with no identity, no record at all, a mediated namespace of that profile', { atBoot, ended: s1.ended });
  ok(!s1.ended.some((x) => /^931[4567]:/.test(x)), '⑪ C2 + C3: a profile\'s OWN session (session = namespace, its Chrome gone), a daemon with a Chrome child, a paired machine\'s record: never signalled', s1.ended);
  // THE HELD LAW ON DESIGN B's ROAD (its restack on the law's follow, 主开发 r11524 / r11585): a lease daemon in the namespace of a HELD
  // profile is REPORTED through two censuses — never counted, never ended. Formed: the record read held at the start, the daemon in the
  // table. TWO WALLS stand before it (r11711's placing): the ask, and C5's own read (a record this hub did not prove — every held one,
  // ownRec — is «not this hub's to judge»): its RED takes away BOTH. Where the record IS this hub's own (a folder's KEPT HOLDER, a
  // RELEASED number) the ask stands ALONE: the second scene, its red the ask alone taken out
  const KHL = keeperCopy('lease-held-not-asked', [["    { const hh = heldFor({ profileId: lease.profileId, spare: true }); if (hh) { leaseCount.delete(id);", "    { const hh = null; if (hh) { leaseCount.delete(id);"], ["    if (heldNowL()) { out.reported.push({ pid: d.pid, why: 'set aside: its profile became held' }); return 0; }   // r11604 F1: asked again after the identity read\n", ''], ["remote: !!rec && (!isLocalRec(rec) || !ownRec(rec))", "remote: !!rec && !isLocalRec(rec)"]]);
  const KHLk = keeperCopy('lease-kept-not-asked', [["    { const hh = heldFor({ profileId: lease.profileId, spare: true }); if (hh) { leaseCount.delete(id);", "    { const hh = null; if (hh) { leaseCount.delete(id);"], ["    if (heldNowL()) { out.reported.push({ pid: d.pid, why: 'set aside: its profile became held' }); return 0; }   // r11604 F1: asked again after the identity read\n", '']]);
  const heldScene = async (Kmod, tag) => {
    const s = await scene(tag, { Kmod, browsers: { 'bp-000000c2': { ...stopped(2), held: { why: 'a suite\'s hold', whose: 'unproven', other: null, at: NOW - H, state: 'ready' } } }, rowsOf: (plain) => [lease(9401, 3401, 2, {}, plain)] });
    const r = { held0: !!s.keeper.heldFor({ profileId: 'bp-000000c2' }), seen: s.rows.some((x) => x.pid === 9401) };
    await s.tick(); await s.tick();
    r.ended = s.ended.slice();
    try { s.keeper.shutdown(); } catch { }
    return r;
  };
  const sH = await heldScene(K, 'held-lease'), sHr = KHL ? await heldScene(KHL, 'held-lease-red') : null;
  ok(sH.held0 && sH.seen && sH.ended.length === 0, '⑪ + the held law: a lease daemon in a HELD profile\'s namespace (the record read held, the daemon in the table) is reported through two censuses — never ended', sH);
  ok(!!sHr && sHr.held0 && sHr.seen && sHr.ended.includes('9401:3401'), '⑪ RED CONTROL (the lease road with no ask of the judge AND C5 not reading ownRec — both walls taken away): the daemon in a held profile\'s namespace is ended at the second census', sHr);
  // r11753 (c): C5 ALONE — the ask taken away, C5 standing: a held record's lease daemon is STILL kept (a record this hub did not prove is
  // never its to judge). Its red is (a)'s: both walls taken away
  const sC5 = KHLk ? await heldScene(KHLk, 'held-lease-c5-alone') : null;
  ok(!!sC5 && sC5.held0 && sC5.seen && sC5.ended.length === 0, '⑪ C5 ALONE (the ask taken away, C5 standing): a HELD record\'s lease daemon is still kept through two censuses — not this hub\'s to judge (its red: both walls taken away, above)', sC5);
  const keptScene = async (Kmod, tag) => {
    const s = await scene(tag, { Kmod, browsers: { 'bp-000000c2': stopped(2) }, rowsOf: (plain) => [lease(9402, 3402, 2, {}, plain)],
      pre: (k) => { k._lockKept().set('bp-000000c2', { pid: 9499, start: 3499, at: NOW, why: 'a suite\'s kept holder of its folder', whose: 'unproven', other: null, dir: null }); } });   // the keeper's own seam (the door that keeps one is test-hub-mark's)
    const r = { kept0: !!(s.keeper.heldFor({ profileId: 'bp-000000c2' }) || {}).kept, own: !(s.keeper._reg().browsers['bp-000000c2'] || {}).held, seen: s.rows.some((x) => x.pid === 9402) };
    await s.tick(); await s.tick();
    r.ended = s.ended.slice();
    try { s.keeper.shutdown(); } catch { }
    return r;
  };
  const sK = await keptScene(K, 'kept-lease'), sKr = KHLk ? await keptScene(KHLk, 'kept-lease-red') : null;
  ok(sK.kept0 && sK.own && sK.seen && sK.ended.length === 0, '⑪ + the held law, THE ASK ALONE: a lease daemon of a profile whose folder\'s holder is KEPT (the record its own, not held — no other wall) is reported through two censuses — never ended', sK);
  ok(!!sKr && sKr.kept0 && sKr.own && sKr.seen && sKr.ended.includes('9402:3402'), '⑪ RED CONTROL (the ask alone taken out): that lease daemon is ended at the second census', sKr);
  const lns = s1.lines.filter((l) => /the driver daemon pid 931[123] /.test(l));
  ok(lns.length === 3 && lns.every((l) => /of bp-000000c[29] \(namespace vs-bp-000000c[29](-bk-000000d3)? , ?session vs-bk-000000d[123]\)/.test(l.replace(', session', ' , session')) && !/Ben shop|Ada work|\//.test(l.replace(/namespace [^ ,]+/, '').replace(/session [^ )]+/, ''))),
    '⑪ C8: one journal line an end — the profile\'s id, the namespace, the session; never a label, never a path', lns);
  s1.keeper.shutdown();
  // C8: a survivor is LEFT — said once, not signalled again in this life of the hub; a daemon whose own start is unread: never signalled
  const s2 = await scene('left', { browsers: BR, rowsOf: (plain) => [lease(9321, 3321, 2, {}, plain), { ...lease(9322, 0, 2, {}, plain), starttime: null }], endAs: () => 'survived' });
  await s2.tick(); await s2.tick(); await s2.tick();
  const leftLines = s2.lines.filter((l) => /pid 9321 .*left, not signalled again/.test(l));
  ok(s2.ended.filter((x) => x === '9321:3321').length === 1 && leftLines.length === 1 && !s2.ended.some((x) => /^9322:/.test(x)),
    '⑪ C8: a daemon that does not end is LEFT, said once, not signalled again; one whose own start cannot be read is reported, never signalled', { ended: s2.ended, leftLines });
  s2.keeper.shutdown();
  // C6 + C5's exception: a stopped record's identity read again by the identity module (the seam answers what the module would)
  const withId = { 'bp-000000c2': stopped(2, { browser: { pid: 9399, starttime: 3399, dir: path.join(ROOT, 'prof-c2') } }) };
  const c6 = {};
  for (const ans of ['same', 'unknown', 'gone']) {
    const s = await scene('c6-' + ans, { browsers: withId, rowsOf: (plain) => [lease(9331, 3331, 2, {}, plain)], judge: () => ({ verdict: ans }) });
    await s.tick(); await s.tick(); c6[ans] = s.ended.slice(); s.keeper.shutdown();
  }
  ok(c6.same.length === 0 && c6.unknown.length === 0 && Js(c6.gone) === Js(['9331:3331']),
    '⑪ C6: its browser\'s row absent from the table while the identity module reads «same» — kept; reads «unknown» — kept (its count reset); reads gone — ended at the second census', c6);
  // C7: an UNREAD table between two censuses judges nothing and advances no count
  const s7 = await scene('unread', { browsers: BR, rowsOf: (plain) => [lease(9341, 3341, 2, {}, plain)] });
  const keep7 = s7.rows; const un = []; un.unread = true; s7.rows = un; await s7.tick();
  const afterUnread = s7.ended.length; s7.rows = keep7; await s7.tick();
  ok(afterUnread === 0 && Js(s7.ended) === Js(['9341:3341']), '⑪ C7: kept at the first census, NOTHING at an unread table between, ended at the next census that reads', { afterUnread, ended: s7.ended });
  s7.keeper.shutdown();
  // C4 + C11: the CURRENT identity, on both roads — the driver road's browser field, the attach road's own number and start
  const cur = await scene('current', { browsers: { 'bp-000000c3': stopped(3, { launch: 'attach', pid: 9351, starttime: 3351 }), 'bp-000000c5': stopped(5, { browser: { pid: 9352, starttime: 3352 } }) },
    rowsOf: (plain) => [lease(9361, 3361, 3, {}, plain), lease(9362, 3362, 5, {}, plain)], judge: (id) => ({ verdict: id && (id.pid === 9451 || id.pid === 9452) ? 'same' : 'gone' }) });
  const reg = cur.keeper._reg();
  reg.browsers['bp-000000c3'].pid = 9451; reg.browsers['bp-000000c5'].browser = { pid: 9452, starttime: 4452 };   // replaced in place: a new LIVING process on each road
  await cur.tick(); await cur.tick();
  ok(cur.ended.length === 0, '⑪ C4 + C11: a browser replaced in place is judged by the record\'s CURRENT identity — the attach road\'s own number, the driver road\'s browser field — and its lease daemons are kept across two censuses', cur.ended);
  cur.keeper.shutdown();
  // C13: AN UNPROVEN BROWSER IS NOT A GONE ONE ON THE RECORD — the keeper's own reap of a record's leftover browser (the boot runs it for a
  // record whose daemon is gone) meets a recorded browser whose number LIVES but is not provably the recorded one: today it clears the
  // identity; now the record keeps it, unproven, and the identity module's later read (the seam: «same», the browser lives) keeps its
  // leases. SAFE BY CONSTRUCTION: the recorded start is not that process's own, so the reap can never take its branch that signals.
  const c13 = (Kmod) => scene('c13-' + Math.random().toString(36).slice(2, 7), { Kmod, judge: () => ({ verdict: 'same' }),
    browsers: { 'bp-000000c1': stopped(1, { browser: { pid: ME.pid, starttime: Number(ME.starttime) + 1, dir: path.join(ROOT, 'no-such-folder-c1') } }) },
    rowsOf: (plain) => [lease(9371, 3371, 1, {}, plain)], pre: async (k) => { k.browserOf('bp-000000c1'); await k._reapOrphan('bp-000000c1', 'the leg'); } });
  if (ME.starttime != null) {
    const s13 = await c13(K); await s13.tick();
    const rec13 = s13.keeper._reg().browsers['bp-000000c1'] || {}, was = rec13.browserWas || null;
    ok(s13.ended.length === 0 && !rec13.browser && !!was && was.pid === ME.pid && was.verdict === 'unproven', '⑪ C13: a recorded browser whose number lives but is not provably the recorded one — the reap keeps its last identity with its verdict (unproven) instead of clearing it, and its lease daemon is kept across the start\'s census and the next', { ended: s13.ended, was });
    s13.keeper.shutdown();
  } else console.log('  · ⑪ C13 not formed here: no /proc to read this process\'s start');
  // ── 主开发 r11816 (design B's follow): THE MUST AND THE SMALLS ──
  // M1 — C13 AT A START: THE KEPT IDENTITY RIDES EVERY NEW RECORD. A stopped record whose last identity was kept «unproven» and whose browser
  // LIVES (this suite's own process, read by the REAL identity module — never signalled); a start of that profile builds its new record,
  // passes the folder's lock read (nobody holds the folder) and FAILS at its launch (the runtime's stand-in: nothing launched, no process
  // asked); its lease daemon (a table row, ended only through the suite's seam) is kept across the two censuses after it. FORMED: the
  // start built its new record (its reason on it, failed, its launch asked once), the daemon in the table at both censuses. RED: today's
  // two lines (the carry at both starts) taken away — ended at the second census
  const m1Scene = async (Kmod, tag) => {
    const launches = [];
    const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
    const runtime = Object.assign(Object.create(rt0), {
      info: async () => ({ ok: true, active: false, pid: null, raw: { code: 0 } }),
      launch: async (ns) => { launches.push(ns); return { ok: false, code: 1, stdout: '', stderr: 'a stand-in launch', error: 'a stand-in launch' }; } });
    const s = await scene(tag, { Kmod, runtime, browsers: { 'bp-000000c1': stopped(1, { browserWas: { pid: ME.pid, starttime: ME.starttime, verdict: 'unproven', at: NOW - H } }) },
      rowsOf: (plain) => [lease(9471, 3471, 1, {}, plain)] });
    const r = { before: ((s.keeper._reg().browsers['bp-000000c1'] || {}).browserWas || {}).pid === ME.pid };
    try { await s.keeper.start('bp-000000c1', { why: 'a suite start' }); r.code = 'started'; } catch (e) { r.code = (e && e.code) || 'thrown'; }
    const rec = s.keeper._reg().browsers['bp-000000c1'] || {};
    Object.assign(r, { launches: launches.length, state: rec.state, startedBy: rec.startedBy, was: rec.browserWas || null });
    r.seen1 = s.rows.some((x) => x.pid === 9471); await s.tick(); r.seen2 = s.rows.some((x) => x.pid === 9471); await s.tick();
    r.ended = s.ended.slice(); s.keeper.shutdown(); return r;
  };
  if (ME.starttime != null) {
    const KM1 = keeperCopy('kept-identity-not-carried', [['      carryKept(prev, rec);   // 主开发 r11816 M1: the kept identity rides the new record (C13)\n', ''], ['      carryKept(prevRec, rec);   // 主开发 r11816 M1: the kept identity rides the new record (C13)\n', '']]);
    const m1 = await m1Scene(K, 'm1'), m1r = KM1 ? await m1Scene(KM1, 'm1-red') : null;
    const formed = (x) => !!x && x.before && x.code !== 'started' && x.launches === 1 && x.state === 'failed' && x.startedBy === 'a suite start' && x.seen1;
    ok(formed(m1) && m1.seen2 && m1.ended.length === 0 && !!m1.was && m1.was.pid === ME.pid, '⑪ r11816 M1 (C13 at a start): a stopped record whose kept «unproven» identity LIVES — a start that fails at its launch builds a new record that carries that identity, and its lease daemon is kept across the two censuses after it', m1);
    ok(formed(m1r) && !m1r.was && m1r.ended.includes('9471:3471'), '⑪ RED CONTROL (r11816 M1: today\'s two lines — the carry at both starts — taken away): the failed start\'s new record knows no browser, and the lease daemon of a browser that LIVES is ended at the second census', m1r);
  } else console.log('  · ⑪ r11816 M1 not formed here: no /proc to read this process\'s start');
  {
    const ks1 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const sites = (ks1.match(/^\s+reg\.browsers\[profileId\] = rec;$/gm) || []).length, carries = (ks1.match(/^\s+carryKept\((prev|prevRec), rec\);/gm) || []).length;
    ok(sites === 2 && carries === 2, '⑪ r11816 M1: each place a start builds a new record (the named start, driven above; the ephemeral start) carries the kept identity', { sites, carries });
  }
  // S1 — THE JOURNAL NEVER CARRIES A PATH: a lease daemon whose session variable is a path over two lines is ended with «session ?»; the
  // hub's own session shapes are printed
  const orphansAt = (name, from, to) => { const t0 = editAnchor(fs.readFileSync(path.join(SRCDIR, 'browser-orphans.js'), 'utf8'), from, to, 'src/browser-orphans.js'); const f = path.join(ROOT, `orphans-a2fcf-${name}.js`); fs.writeFileSync(f, /require\((['"])\.\.?\//.test(t0) ? absReq(t0, SRCDIR) : t0); return f; };
  const sjScene = async (Kmod, tag) => {
    const sj = await scene(tag, { Kmod, browsers: BR, rowsOf: (plain) => [lease(9481, 3481, 2, { AGENT_BROWSER_SESSION: '/srv/a-folder/x\nline two' }, plain), lease(9482, 3482, 2, { AGENT_BROWSER_SESSION: 'vs-hu-0000000a' }, plain)] });
    await sj.tick(); sj.keeper.shutdown();
    return { ended: sj.ended.slice(), l1: sj.lines.find((l) => /the driver daemon pid 9481 /.test(l)) || '', l2: sj.lines.find((l) => /the driver daemon pid 9482 /.test(l)) || '' };
  };
  const KS1 = keeperCopy('session-unchecked', [], orphansAt('session-unchecked', "  const s = typeof session === 'string' && LEASE_SESSION_RE.test(session) ? session : '?';", "  const s = session || '?';"));
  const j1 = await sjScene(K, 's1-session'), j1r = await sjScene(KS1, 's1-session-red');
  ok(j1.ended.includes('9481:3481') && /session \?\)/.test(j1.l1) && !/\/srv|line two/.test(j1.l1) && /session vs-hu-0000000a\)/.test(j1.l2), '⑪ r11816 S1: the journal prints a lease daemon\'s session only in the hub\'s own shapes — a path over two lines reads «?»', j1);
  ok(j1r.ended.includes('9481:3481') && /\/srv\/a-folder/.test(j1r.l1), '⑪ RED CONTROL (r11816 S1: the session printed unchecked, as at the tip): the path reaches the journal', j1r);
  // ── 主开发 r11885 (the follow's SHORT round): T1 to T3 ──
  // T2 + T3: a start that fails at its launch (the runtime's stand-in) over a stopped record; its lease daemon kept across the next two
  // censuses. T2 — carryKept's FIRST branch: the previous record's browser field, and the attach road's own number and start, set after
  // the boot (its reap never reads them), carried as «carried»; numbers no process can hold (above the kernel's bound), read through the
  // identity seam («same» for them): nothing real is named, nothing can be signalled. T3 — the EPHEMERAL start driven once: a stopped
  // ephemeral record whose kept «unproven» identity LIVES (this suite's own process, the REAL identity module, never signalled).
  // RED for both: today's two lines (the carry at both starts) taken away — ended
  const startScene = async (Kmod, tag, { profileId, prevRec, rowPid, row, mid = null, judge = null, eph = null }) => {
    const launches = [];
    const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
    const runtime = Object.assign(Object.create(rt0), {
      info: async () => ({ ok: true, active: false, pid: null, raw: { code: 0 } }),
      launch: async (ns) => { launches.push(ns); return { ok: false, code: 1, stdout: '', stderr: 'a stand-in launch', error: 'a stand-in launch' }; } });
    const s = await scene(tag, { Kmod, runtime, judge, keys: eph ? [eph.key] : [], profiles: eph ? [eph.profile] : [], leases: eph ? [eph.lease] : [], browsers: { [profileId]: prevRec }, rowsOf: (plain) => [row(plain)] });
    if (mid) mid(s.keeper._reg().browsers[profileId]);   // after the boot, before the start
    const r = { startsBefore: (s.keeper._reg().browsers[profileId] || {}).starts || 0 };
    try {
      if (eph) await s.keeper.ensureEphemeral({ browserKey: eph.key, sessionId: 'sess-' + tag, envPairs: eph.pairs, sessionName: tag });
      else await s.keeper.start(profileId, { why: 'a suite start' });
      r.code = 'started';
    } catch (e) { r.code = (e && e.code) || 'thrown'; }
    const rec = s.keeper._reg().browsers[profileId] || {};
    Object.assign(r, { launches: launches.length, state: rec.state, startedBy: rec.startedBy || null, starts: rec.starts || 0, was: rec.browserWas || null });
    r.seen1 = s.rows.some((x) => x.pid === rowPid); await s.tick(); r.seen2 = s.rows.some((x) => x.pid === rowPid); await s.tick();
    r.ended = s.ended.slice(); s.keeper.shutdown(); return r;
  };
  const KC = keeperCopy('kept-identity-not-carried-t', [['      carryKept(prev, rec);   // 主开发 r11816 M1: the kept identity rides the new record (C13)\n', ''], ['      carryKept(prevRec, rec);   // 主开发 r11816 M1: the kept identity rides the new record (C13)\n', '']]);
  const NEVER = (i) => ({ verdict: i && (i.pid === 4194391 || i.pid === 4194392) ? 'same' : 'gone' });   // the seam: «same» only for the two numbers no process can hold
  const t2Field = { profileId: 'bp-000000c1', prevRec: stopped(1), rowPid: 9551, row: (plain) => lease(9551, 3551, 1, {}, plain), judge: NEVER, mid: (rec) => { rec.browser = { pid: 4194391, starttime: 4391 }; } };
  const t2Attach = { profileId: 'bp-000000c1', prevRec: stopped(1), rowPid: 9552, row: (plain) => lease(9552, 3552, 1, {}, plain), judge: NEVER, mid: (rec) => { rec.launch = 'attach'; rec.pid = 4194392; rec.starttime = 4392; } };
  const t2f = await startScene(K, 't2-field', t2Field), t2a = await startScene(K, 't2-attach', t2Attach);
  const t2fr = KC ? await startScene(KC, 't2-field-red', t2Field) : null, t2ar = KC ? await startScene(KC, 't2-attach-red', t2Attach) : null;
  const formedN = (x) => !!x && x.code !== 'started' && x.launches === 1 && x.state === 'failed' && x.startedBy === 'a suite start' && x.seen1;
  ok(formedN(t2f) && t2f.seen2 && t2f.ended.length === 0 && !!t2f.was && t2f.was.pid === 4194391 && t2f.was.verdict === 'carried'
    && formedN(t2a) && t2a.seen2 && t2a.ended.length === 0 && !!t2a.was && t2a.was.pid === 4194392 && t2a.was.verdict === 'carried',
    '⑪ r11885 T2 (carryKept\'s first branch): a previous record\'s browser field, and the attach road\'s own number and start, ride the failed start\'s new record as «carried» — its lease daemon kept across the two censuses after it', { t2f, t2a });
  ok(formedN(t2fr) && !t2fr.was && t2fr.ended.includes('9551:3551') && formedN(t2ar) && !t2ar.was && t2ar.ended.includes('9552:3552'),
    '⑪ RED CONTROL (r11885 T2: the carry at both starts taken away): the new record knows no browser and the lease daemon is ended', { t2fr, t2ar });
  if (ME.starttime != null) {
    const BP = require('../src/browser-profiles.js');
    const KEY = 'bk-000000e9', pairs = BP.browserEnvFor({ browserKey: KEY, variant: BP.VARIANTS.N, idleMs: 600000 });
    const t3 = { profileId: 'bp-000000c9', rowPid: 9591, row: (plain) => lease(9591, 3591, 9, {}, plain),
      prevRec: { ...stopped(9), ephemeral: true, envPairs: pairs, starts: 1, browserWas: { pid: ME.pid, starttime: ME.starttime, verdict: 'unproven', at: NOW - H } },
      eph: { key: KEY, pairs, profile: { id: 'bp-000000c9', label: 'Its own e9', ephemeral: true, owner: { kind: 'conversation', id: KEY }, dir: null, createdAt: NOW - H },
        lease: { profileId: 'bp-000000c9', browserKey: KEY, sessionId: 'sess-t3-eph', targetId: null, since: NOW - H, input: 'agent', viewers: 0, carrierLostAt: null, alias: 'ephemeral' } } };   // its conversation's own lease: the boot keeps a carried ephemeral
    const e3 = await startScene(K, 't3-eph', t3), e3r = KC ? await startScene(KC, 't3-eph-red', t3) : null;
    const formedE = (x) => !!x && x.startsBefore === 1 && x.code !== 'started' && x.launches === 1 && x.state === 'failed' && x.starts === 2 && x.seen1;   // the PLANTED record stood the boot (its one start) and the start built ITS new record
    ok(formedE(e3) && e3.seen2 && e3.ended.length === 0 && !!e3.was && e3.was.pid === ME.pid, '⑪ r11885 T3 (the ephemeral start driven): a stopped ephemeral record whose kept «unproven» identity LIVES — its start fails at its launch, the new record carries that identity, and the lease daemon is kept across the two censuses after it', e3);
    ok(formedE(e3r) && !e3r.was && e3r.ended.includes('9591:3591'), '⑪ RED CONTROL (r11885 T3: the carry at both starts taken away): the ephemeral start\'s new record knows no browser, and the lease daemon of a browser that LIVES is ended at the second census', e3r);
  } else console.log('  · ⑪ r11885 T3 not formed here: no /proc to read this process\'s start');
  // T1 — K1 AS BUILT: an EXTERNAL profile's record (it attaches to the person's own Chrome) is never local — its lease daemon is kept at
  // every census while the record stands, stopped too, its reason «not this hub's to judge», never a candidate. RED: the order r11816
  // S6(b) described (a record that is not live judged before the remote clause) — ended at the second census
  const extScene = async (Kmod, tag) => {
    const s = await scene(tag, { Kmod, browsers: { 'bp-000000c3': stopped(3, { external: true }) }, rowsOf: (plain) => [lease(9531, 3531, 3, {}, plain)] });
    const r = { formed: s.rows.some((x) => x.pid === 9531) && !!(s.keeper._reg().browsers['bp-000000c3'] || {}).external && (s.keeper._reg().browsers['bp-000000c3'] || {}).state === 'stopped' };
    const why = (c) => ((c && c.kept) || []).filter((x) => x.pid === 9531).map((x) => x.why).join(' | ');
    const c2 = await s.keeper.orphanCensus('a suite', NOW + 5 * MIN, { force: true }); r.kept2 = why(c2);
    const c3 = await s.keeper.orphanCensus('a suite', NOW + 10 * MIN, { force: true }); r.kept3 = why(c3);
    r.ended = s.ended.slice(); s.keeper.shutdown(); return r;
  };
  const KX = keeperCopy('external-not-live-first', [], orphansAt('external-not-live-first', "  if (remote) return { act: 'keep',", "  if (remote && live) return { act: 'keep',"));
  const x1 = await extScene(K, 't1-external'), x1r = await extScene(KX, 't1-external-red');
  ok(x1.formed && /not this hub's to judge/.test(x1.kept2) && /not this hub's to judge/.test(x1.kept3) && !/candidate/.test(x1.kept2 + x1.kept3) && x1.ended.length === 0,
    '⑪ r11885 T1 (K1 as built): a STOPPED external record\'s lease daemon is kept at every census, «not this hub\'s to judge», never a candidate, never ended', x1);
  ok(x1r.formed && x1r.ended.includes('9531:3531'), '⑪ RED CONTROL (r11885 T1: a record that is not live judged before the remote clause, as r11816 S6(b) read C5): the stopped external record\'s lease daemon is ended at the second census', x1r);
  // S2 — C7 AS RULED: (a) a candidate whose REASON changes between two censuses starts again at one; (b) a census the daemon does not reach
  // the lease judgement at (a Chrome child in the table for that census: C3) resets its count
  const s2a = async (Kmod, tag) => {
    const asked = [];
    const s = await scene(tag, { Kmod, browsers: { 'bp-000000c2': stopped(2, { browser: { pid: 9499, starttime: 3499 } }) }, rowsOf: (plain) => [lease(9491, 3491, 2, {}, plain)], judge: (i) => { asked.push(i && i.pid); return { verdict: 'gone' }; } });
    const r = { formed: asked[0] === 9499 && s.rows.some((x) => x.pid === 9491) };   // the boot's census: a candidate by its recorded identity (count one)
    const rec = s.keeper._reg().browsers['bp-000000c2']; delete rec.browser; delete rec.browserWas;   // its identity goes: the next census's reason differs
    await s.tick(); r.after1 = s.ended.slice(); await s.tick(); r.ended = s.ended.slice(); s.keeper.shutdown(); return r;
  };
  const s2b = async (Kmod, tag) => {
    const s = await scene(tag, { Kmod, browsers: BR, rowsOf: (plain) => [lease(9492, 3492, 2, {}, plain)] });
    const base = s.rows; s.rows = [...base, { pid: 9493, ppid: 9492, starttime: 3493, argv: ['/opt/chrome/chrome'] }];
    await s.tick(); const r = { atChild: s.ended.slice(), formed: base.some((x) => x.pid === 9492) };
    s.rows = base; await s.tick(); r.after1 = s.ended.slice(); await s.tick(); r.ended = s.ended.slice(); s.keeper.shutdown(); return r;
  };
  const a2 = await s2a(K, 's2a'), b2 = await s2b(K, 's2b');
  ok(a2.formed && a2.after1.length === 0 && a2.ended.includes('9491:3491'), '⑪ r11816 S2 (a): a candidate whose reason changes between two censuses (gone by its recorded identity, then no living browser) starts again at one — ended at the second census of its new reason', a2);
  ok(b2.formed && b2.atChild.length === 0 && b2.after1.length === 0 && b2.ended.includes('9492:3492'), '⑪ r11816 S2 (b): a census the daemon does not reach the lease judgement at (a Chrome child for that census) resets its count — ended two censuses after it', b2);
  const S2A = keeperCopy('reason-not-read', [['    const c0 = leaseCount.get(id), n = (c0 && c0.why === v.why ? c0.n : 0) + 1;', '    const c0 = leaseCount.get(id), n = (c0 ? c0.n : 0) + 1;']]);
  const S2B = keeperCopy('count-kept-unjudged', [['if (!leaseJudged.has(k)) leaseCount.delete(k);', 'if (!present.has(k)) leaseCount.delete(k);']]);   // stale-pins: kept — the red's planted form is the line this follow replaced
  const a2r = S2A ? await s2a(S2A, 's2a-red') : null, b2r = S2B ? await s2b(S2B, 's2b-red') : null;
  ok(!!a2r && a2r.formed && a2r.after1.includes('9491:3491'), '⑪ RED CONTROL (r11816 S2 (a): the count carried across a changed reason, as at the tip): ended at the census its reason changed', a2r);
  ok(!!b2r && b2r.formed && b2r.atChild.length === 0 && b2r.after1.includes('9492:3492'), '⑪ RED CONTROL (r11816 S2 (b): a count kept while its daemon is present, as at the tip): ended at the first census after the one it did not reach', b2r);
  // S4 — THE ASK BEFORE THE SECOND SIGNAL: the seam «sends» the first signal, then the profile starts (busy) or shows a living browser it did
  // not show at the judgement — the ask answers «not now»: no plain end line, the daemon reported; a control where nothing changes ends
  const s4 = async (Kmod, tag, mid) => {
    let k = null; const asks = [];
    const s = await scene(tag, { Kmod, browsers: BR, rowsOf: (plain) => [lease(9501, 3501, 2, {}, plain)],
      endAs: (id, o) => { if (mid) mid(k); const a = !!(o && typeof o.heldNow === 'function' && o.heldNow()); asks.push(a); return a ? 'held' : 'ended'; } });
    k = s.keeper; await s.tick();
    const r = { asks, signalled: s.ended.slice(), endLine: s.lines.some((l) => /the driver daemon pid 9501 .* — ended$/.test(l.replace(/ \(seen by [^)]*\)$/, ''))), stands: s.rows.some((x) => x.pid === 9501) };
    k._starting().delete('bp-000000c2'); s.keeper.shutdown(); return r;
  };
  const busy = (k) => { k._starting().set('bp-000000c2', Promise.resolve(null)); };
  const fresh = (k) => { k._reg().browsers['bp-000000c2'] = { ...stopped(2), state: 'ready', pid: 9502, starttime: 3502, browser: { pid: 9503, starttime: 3503 } }; };   // a NEW identity (no process is it: only compared)
  const S4R = keeperCopy('second-ask-held-only', [['    const result = await end(d.pid, d.starttime, { heldNow: notNowL });', '    const result = await end(d.pid, d.starttime, { heldNow: heldNowL });']]);
  const s4b = await s4(K, 's4-busy', busy), s4f = await s4(K, 's4-fresh', fresh), s4c = await s4(K, 's4-none', null);
  const s4br = S4R ? await s4(S4R, 's4-busy-red', busy) : null, s4fr = S4R ? await s4(S4R, 's4-fresh-red', fresh) : null;
  const askedOnce = (x) => !!x && Js(x.signalled) === Js(['9501:3501']) && x.asks.length === 1;   // formed: the end began (its first signal «sent») and asked once
  ok(askedOnce(s4b) && s4b.asks[0] === true && !s4b.endLine && s4b.stands && askedOnce(s4f) && s4f.asks[0] === true && !s4f.endLine && askedOnce(s4c) && s4c.asks[0] === false && s4c.endLine,
    '⑪ r11816 S4: the ask before the second signal answers «not now» when the profile is being started, or shows a living browser it did not show at the judgement — not signalled further, no end line; with nothing changed it ends', { s4b, s4f, s4c });
  ok(askedOnce(s4br) && s4br.asks[0] === false && s4br.endLine && askedOnce(s4fr) && s4fr.asks[0] === false && s4fr.endLine, '⑪ RED CONTROL (r11816 S4: the held ask alone, as at the tip): a start begun, or a living browser shown, inside the grace — the second signal goes on and the end is journaled', { s4br, s4fr });
  // S5 — WHAT THE JOURNAL SAYS IS TRUE: a ladder that answered «gone» or «unproven» signalled nothing — NOT SIGNALLED, never the plain end line
  const s5 = async (Kmod, tag) => {
    const s = await scene(tag, { Kmod, browsers: BR, rowsOf: (plain) => [lease(9511, 3511, 2, {}, plain), lease(9512, 3512, 2, {}, plain)], endAs: (id) => (id === '9511:3511' ? 'gone' : 'unproven') });
    await s.tick(); s.keeper.shutdown();
    const of = (pid) => s.lines.find((l) => new RegExp(`the driver daemon pid ${pid} `).test(l)) || '';
    return { asked: s.ended.slice().sort(), g: of(9511), u: of(9512) };
  };
  const s5r0 = await s5(K, 's5');
  ok(Js(s5r0.asked) === Js(['9511:3511', '9512:3512']) && /NOT SIGNALLED: its number was gone when its end came/.test(s5r0.g) && /NOT SIGNALLED: its number was no longer that process/.test(s5r0.u) && !/ — (gone|unproven) \(seen by/.test(s5r0.g + s5r0.u),
    '⑪ r11816 S5: an end whose ladder answered «gone» or «unproven» is journaled NOT SIGNALLED, never by the plain end line', s5r0);
  const S5R = keeperCopy('plain-line-unsignalled', [["    if (result === 'gone' || result === 'unproven') {", '    if (false) {']]);
  const s5r1 = S5R ? await s5(S5R, 's5-red') : null;
  ok(!!s5r1 && Js(s5r1.asked) === Js(['9511:3511', '9512:3512']) && / — gone \(seen by/.test(s5r1.g) && !/NOT SIGNALLED/.test(s5r1.g + s5r1.u), '⑪ RED CONTROL (r11816 S5: as at the tip): a ladder that signalled nothing reads as a plain end', s5r1);
  // S3 — THE THIRD MEDIATED CALL: the current-tab read of a MEDIATED lease (the vault fill's road) names its namespace and session — the
  // plain file the session's other calls name (read from what the runtime is handed); RED: the tip's form (no namespace) names another file
  const s3 = async (Kmod, tag) => {
    const dataDir = path.join(ROOT, 'data-a2fcb-' + tag); fs.mkdirSync(path.join(dataDir, 'browser-env'), { recursive: true });
    const BK = 'bk-000000d7', GURL = 'ws://127.0.0.1:9/m/' + 'a'.repeat(32) + '/devtools/browser';
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases: [{ profileId: 'bp-000000c7', browserKey: BK, at: NOW }], profiles: [{ ...prof(7, 'Gil desk'), sharing: 'instance' }],
      browsers: { 'bp-000000c7': { profileId: 'bp-000000c7', ns: 'vs-bp-000000c7', pid: 9700, starttime: 1700, state: 'ready', hostId: null, external: false, cdpUrl: 'ws://127.0.0.1:9/devtools/browser/x' } } }));
    const calls = [];
    const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
    const runtime = Object.assign(Object.create(rt0), { exec: async (ns, argv, opts) => { calls.push({ ns, argv, opts }); return { ok: true, json: { data: { tabs: [{ targetId: 'A1'.repeat(16), active: true }] } } }; } });
    const k = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set([BK]), install: false, log: { log() { }, warn() { }, error() { } },
      runtime, mediator: { available: () => true, urlFor: () => GURL }, daemonTable: async () => [], endIdentity: async () => 'ended', socketDirBase: path.join(ROOT, 's') });
    const ans = await k.currentTabOf({ profileId: 'bp-000000c7', browserKey: BK });
    const c = calls.find((x) => Array.isArray(x.argv) && x.argv.join(' ') === 'tab list --json') || null;
    const ex = (c && c.opts && c.opts.extraEnv) || {};
    k.shutdown();
    return { ok: !!ans && ans.ok === true, read: !!c, ns: c ? c.ns : null, session: c && c.opts ? c.opts.session || null : null, cdp: ex.AGENT_BROWSER_CDP === GURL, file: path.basename(ex.AGENT_BROWSER_CONFIG || '') };
  };
  const S3R = keeperCopy('current-tab-no-namespace', [["      o = { extraEnv: env, session: env.AGENT_BROWSER_SESSION || B.sessionNameFor(bk) }; ns = env.AGENT_BROWSER_NAMESPACE || M.mediatedNamespace(p.id, bk);", '      o = { extraEnv: env }; ns = null;']]);   // stale-pins: kept — the red's planted form is the line this follow replaced
  const t3 = await s3(K, 's3'), t3r = S3R ? await s3(S3R, 's3-red') : null;
  ok(t3.ok && t3.read && t3.cdp && t3.ns === 'vs-bp-000000c7-bk-000000d7' && t3.session === 'vs-bk-000000d7' && t3.file === 'machine.json', '⑪ r11816 S3: the current-tab read of a mediated lease names its namespace and session — the plain file its other calls name', t3);
  ok(!!t3r && t3r.ok && t3r.read && t3r.cdp && t3r.file !== 'machine.json', '⑪ RED CONTROL (r11816 S3: the tip\'s form, no namespace): that read names another file', t3r);
  // C9 ON THE REAL TIMER: armed after a start with no live browser and one owned daemon; stopped once it has ended
  const timerScene = async (Kmod) => {
    const dataDir = path.join(ROOT, 'data-a2fcb-timer-' + Math.random().toString(36).slice(2, 7)), cfg = path.join(dataDir, 'browser-env'); fs.mkdirSync(cfg, { recursive: true });
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases: [], browsers: BR, profiles: [prof(2, 'Ben shop'), prof(4, 'Di lab')] }));
    let rows = [lease(9381, 3381, 2, {}, path.join(cfg, 'machine.json'))]; const ended = [];
    const k = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } },
      tickMs: 40, orphanScanMs: 60, daemonTable: async () => rows, endIdentity: async (pid, st) => { ended.push(`${pid}:${st}`); rows = rows.filter((x) => x.pid !== pid); return 'ended'; } });
    await k.boot();
    const armed = k._tickArmed();
    const t0 = Date.now(), bound = armed ? 3000 : 400; while (Date.now() - t0 < bound && (k._tickArmed() || !ended.length)) await new Promise((r) => setTimeout(r, 30));   // a timer never armed: a short look proves it
    const out = { armed, ended: ended.slice(), stoppedAfter: !k._tickArmed() };
    k.shutdown(); return out;
  };
  const tm = await timerScene(K);
  // r11497: NOT READ IS NEVER EMPTY FOR THE WATCH — one owned daemon seen once, then a census whose table is unread, then a read one
  const unreadTimer = async (Kmod) => {
    const dataDir = path.join(ROOT, 'data-a2fcb-utimer-' + Math.random().toString(36).slice(2, 7)), cfg = path.join(dataDir, 'browser-env'); fs.mkdirSync(cfg, { recursive: true });
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases: [], browsers: BR, profiles: [prof(2, 'Ben shop'), prof(4, 'Di lab')] }));
    let rows = [lease(9391, 3391, 2, {}, path.join(cfg, 'machine.json'))], calls = 0; const ended = [];
    const k = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } },
      tickMs: 40, orphanScanMs: 60, daemonTable: async () => { calls++; if (calls === 2) { const u = []; u.unread = true; return u; } return rows; },
      endIdentity: async (pid, st) => { ended.push(`${pid}:${st}`); rows = rows.filter((x) => x.pid !== pid); return 'ended'; } });
    await k.boot();
    const t0 = Date.now(); while (Date.now() - t0 < 3000 && (k._tickArmed() || !ended.length) && !(calls >= 2 && !k._tickArmed())) await new Promise((r) => setTimeout(r, 30));
    const out = { calls, ended: ended.slice(), stoppedAfter: !k._tickArmed() };
    k.shutdown(); return out;
  };
  const ut = await unreadTimer(K);
  ok(ut.calls >= 3 && Js(ut.ended) === Js(['9391:3391']) && ut.stoppedAfter === true, '⑪ C9 + C7 (r11497, the real timer): the timer stays armed across a census whose table is UNREAD (the watch keeps its count) and the daemon is ended at the next census that reads', ut);
  ok(tm.armed === true && Js(tm.ended) === Js(['9381:3381']) && tm.stoppedAfter === true, '⑪ C9 (the real timer, a small tick): armed after a start with no live browser and one owned daemon; that daemon ended at its second census; the timer stopped once it had ended', tm);
  // C1: NOTHING A LEASE OR A MEDIATED SESSION IS HANDED CHANGES — the plain file on the keeper's call and on /resolve, whatever the browser's identity
  {
    const dataDir = path.join(ROOT, 'data-a2fcb-c1'); fs.mkdirSync(path.join(dataDir, 'browser-env'), { recursive: true });
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases: [], profiles: [prof(1, 'Ada work')],
      browsers: { 'bp-000000c1': { profileId: 'bp-000000c1', ns: 'vs-bp-000000c1', pid: 9200, starttime: 1200, state: 'ready', hostId: null, external: false, browser: { pid: 9201, starttime: 1201 } } } }));
    const kc = K.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } }, daemonTable: async () => [], endIdentity: async () => 'ended' });
    kc.browserOf('bp-000000c1');   // loads the registry (no boot)
    const pairs = (ns, s) => [`AGENT_BROWSER_NAMESPACE=${ns}`, `AGENT_BROWSER_SESSION=${s}`];
    const files = () => [kc.configForCall('vs-bp-000000c1', 'vs-bk-000000d1', {}), kc.configForCall('vs-bp-000000c1-bk-000000d1', 'vs-bk-000000d1', {}),
      kc.configFileFor({ ephemeral: false, pairs: pairs('vs-bp-000000c1', 'vs-bk-000000d1') }), kc.configFileFor({ ephemeral: false, pairs: pairs('vs-bp-000000c1-bk-000000d1', 'vs-bk-000000d1') })];
    const before = files(); kc._reg().browsers['bp-000000c1'].browser = { pid: 9301, starttime: 1301 }; const after = files();
    const ksrc0 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    ok(before.every((f) => path.basename(f || '') === 'machine.json') && Js(after) === Js(before) && /const attachOpts = [\s\S]{0,900}?const file = machineConfigFile\('machine'\);/.test(ksrc0),
      '⑪ C1: a lease call and a mediated call name the PLAIN file on the keeper\'s road and on /resolve, the same before and after the browser\'s identity changes; the attach road\'s options name it too', { before, after });
    // r11495's should: the two mediated calls that named no namespace now name theirs — with none, the call names the ephemeral\'s file
    const medNs = 'vs-bp-000000c1-bk-000000d1', medEnv = { AGENT_BROWSER_SESSION: 'vs-bk-000000d1', AGENT_BROWSER_NAMESPACE: medNs };
    const twoCalls = [ksrc0.includes("x = await rt.exec(me.AGENT_BROWSER_NAMESPACE || M.mediatedNamespace(p.id, bk), [...(r.pinTab ? ['--pin-tab'] : []), 'open', url]"), ksrc0.includes("rt.exec(M.mediatedNamespace(p.id, browserKey), [...(pinTab ? ['--pin-tab'] : []), 'tab', 'new']")].filter(Boolean).length;
    ok(path.basename(kc.configForCall(medNs, 'vs-bk-000000d1', medEnv) || '') === 'machine.json' && path.basename(kc.configForCall(null, 'vs-bk-000000d1', medEnv) || '') !== 'machine.json' && twoCalls === 2,
      '⑪ the round\'s should: the resume\'s open and the tab rebind of a MEDIATED session name its namespace and session — the plain file its other calls name (with no namespace, the ephemeral\'s file)', { twoCalls });
    kc.shutdown();
  }
  // THE REDS, each a copy with one piece taken out
  const MK = mutantCopies('orphans-a2fcb', REPO);
  try {
    const osrc = fs.readFileSync(path.join(REPO, 'src/browser-orphans.js'), 'utf8');
    const OS = MK.load('src/browser-orphans.js', anchored(osrc, "  if (!m || !session || session === namespace) return null;", "  if (!m || !session) return null;", 'own-session-owned'), 'own-session-owned');
    ok(OS.leaseShape({ env: { ...LE, AGENT_BROWSER_SESSION: 'vs-bp-000000c1' }, chrome: [] }, PL) !== null, 'RED (C2: the session-differs test taken out): a profile\'s OWN session daemon is owned — the C2 legs above would be red');
    const OC = MK.load('src/browser-orphans.js', anchored(osrc, "  if (!d || !d.env || (Array.isArray(d.chrome) && d.chrome.length)) return null;", "  if (!d || !d.env) return null;", 'chrome-child-owned'), 'chrome-child-owned');
    ok(OC.leaseShape({ env: LE, chrome: [{ pid: 7, starttime: 70 }] }, PL) !== null, 'RED (C3: the Chrome-child test taken out): a daemon with its own Chrome is owned — the C3 leg above would be red');
    const OT = MK.load('src/browser-orphans.js', anchored(osrc, "  return 'unknown';\n}", "  return 'gone';\n}", 'two-state'), 'two-state');
    ok(OT.leaseBVerdict({ live: true, ident: I, tableStart: undefined, identity: OT.identityState('unknown') }).act === 'candidate', 'RED (C6: the two-state read, «unknown» read as gone): a living browser\'s daemon becomes a candidate — the C6 legs above would be red');
    const OL = MK.load('src/browser-orphans.js', anchored(osrc, "  if (live && !has) return { act: 'keep', why: \"its profile's live browser has no recorded identity\", watch: false };\n", '', 'live-no-identity'), 'live-no-identity');
    ok(OL.leaseBVerdict({ live: true }).act === 'candidate', 'RED (C5: the live record with no recorded identity no longer kept): it becomes a candidate — the C5 order leg above would be red');
    const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const ONE = MK.load('src/server/browser-keeper.js', anchored(ksrc, '    if (n < 2) { leaseCount.set(id, { n, why: v.why });', '    if (n < 1) { leaseCount.set(id, { n, why: v.why });', 'one-census'), 'one-census');
    const r1 = await scene('red-one', { Kmod: ONE, browsers: BR, rowsOf: pile }); r1.keeper.shutdown();
    ok(r1.ended.includes('9311:3311'), 'RED (C7: one census enough): the pile is ended at the boot\'s census, its first sighting — the C10 leg above would be red', r1.ended);
    const AGAIN = MK.load('src/server/browser-keeper.js', anchored(ksrc, '    if (result === \'survived\') { leaseLeft.add(id);', '    if (result === \'survived\') {', 'left-again'), 'left-again');
    const r2 = await scene('red-again', { Kmod: AGAIN, browsers: BR, rowsOf: (plain) => [lease(9321, 3321, 2, {}, plain)], endAs: () => 'survived' }); await r2.tick(); await r2.tick(); await r2.tick(); r2.keeper.shutdown();
    ok(r2.ended.filter((x) => x === '9321:3321').length > 1, 'RED (C8: the «left» mark taken out): a survivor is signalled again — the C8 leg above would be red', r2.ended);
    const NOATT = MK.load('src/server/browser-keeper.js', anchored(ksrc, '(rec.launch ' + "=== 'attach' ? ok({ pid: rec.pid, starttime: rec.starttime }) : null) || ", '', 'attach-identity-out'), 'attach-identity-out');
    const r3 = await scene('red-attach', { Kmod: NOATT, browsers: { 'bp-000000c3': stopped(3, { launch: 'attach', pid: 9451, starttime: 3351 }) }, rowsOf: (plain) => [lease(9361, 3361, 3, {}, plain)], judge: () => ({ verdict: 'same' }) });
    await r3.tick(); r3.keeper.shutdown();
    ok(r3.ended.includes('9361:3361'), 'RED (C4: the attach road\'s own identity not read): its lease daemon is ended while its browser lives — the C4 leg above would be red', r3.ended);
    if (ME.starttime != null) {
      const CLR = MK.load('src/server/browser-keeper.js', anchored(ksrc, "    if (b && Number.isInteger(b.pid) && b.starttime != null) rec.browserWas = { pid: b.pid, starttime: b.starttime, verdict: String(verdict || 'unproven'), at: now() };\n", '', 'identity-cleared'), 'identity-cleared');
      const r4 = await c13(CLR); await r4.tick(); r4.keeper.shutdown();
      ok(r4.ended.includes('9371:3371'), 'RED (C13: the identity cleared as today): the lease daemon of a browser that LIVES is ended at the second census — the C13 leg above would be red', r4.ended);
    }
    const NOWATCH = MK.load('src/server/browser-keeper.js', anchored(ksrc, '      if (!rows.unread) orphanPending = pending + leaseWatch;', '      if (!rows.unread) orphanPending = pending;', 'no-watch'), 'no-watch');   // stale-pins: kept — the red's planted form is the line this unit replaced
    const r5 = await timerScene(NOWATCH);
    ok(r5.armed === false && r5.ended.length === 0, 'RED (C9: the added count taken out): the timer is not armed after a start with no live browser, and the owned daemon is never judged a second time — the C9 leg above would be red', r5);
    const TIP = MK.load('src/server/browser-keeper.js', anchored(ksrc, '      if (!rows.unread) orphanPending = pending + leaseWatch;', '      orphanPending = pending + leaseWatch;', 'unread-lowers-watch'), 'unread-lowers-watch');   // stale-pins: kept — the red's planted form is the line r11497 cured
    const ru = await unreadTimer(TIP);
    ok(ru.calls === 2 && ru.ended.length === 0, 'RED (r11497, the tip as it was: an unread table lowers the watch): the timer stops at the unread census and the daemon is never judged again — the leg above would be red', ru);
    const MARKED = MK.load('src/server/browser-keeper.js', anchored(anchored(ksrc, "      if (session && session !== ns) return machineConfigFile('machine');", "      if (session && session !== ns) { const r0 = recordFor(profileOfLease(ns)); return machineConfigFile('machine', r0 && r0.browser ? 'x' + r0.browser.pid : null); }", 'file-by-identity'),
      "  function configForCall(ns, session, ex) {", "  const profileOfLease = (ns) => String(ns || '').slice(3).split('-bk-')[0];\n  function configForCall(ns, session, ex) {", 'file-by-identity'), 'file-by-identity');
    const dataDir = path.join(ROOT, 'data-a2fcb-c1'); const km = MARKED.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } }, daemonTable: async () => [], endIdentity: async () => 'ended' });
    km.browserOf('bp-000000c1'); const m1 = km.configForCall('vs-bp-000000c1', 'vs-bk-000000d1', {}); km._reg().browsers['bp-000000c1'].browser = { pid: 9501, starttime: 1501 }; const m2 = km.configForCall('vs-bp-000000c1', 'vs-bk-000000d1', {}); km.shutdown();
    ok(m1 !== m2, 'RED (C1: the lease file named by its browser\'s identity): the file a running session is handed changes when its browser changes — the C1 leg above would be red', { m1, m2 });
  } finally { try { fs.rmSync(MK.dir, { recursive: true, force: true }); } catch { } }
}

console.log(`\n${fail ? '✗' : '✓'} test-browser-orphans-leases: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
