#!/usr/bin/env node
// test-spend-clock — row B-4276 (lane bl-accounts, 主开发 r19388): THE SPENDING ROWS OF A MACHINE WHOSE CLOCK IS OFF. The machine dates them, this hub dates who
// used which account: a row is moved to the hub's time before it is asked who paid, and what is written then stays. The machine's own time stays the row's
// identity: a row that comes twice, with two leads, is one row. Three roads bring them: the agent's push, the walk that is asked for, the scanner over SSH.
// The clock of the process is the suite's: it stands, or goes on by what an answer takes, so every time here is exact. FAST, in process; the scanner runs once a machine. Run: node scripts/test-spend-clock.mjs
import { anchored, scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { endAndRemove } from './lib/folder-end.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), HOUR = 3600e3, MIN = 60e3;
const root = scratchDir('spend-clock'), M = mutantCopies('spend-clock', REPO), realNow = Date.now, NOW = Date.UTC(2026, 11, 10, 12); let clock = NOW; Date.now = () => clock;
const QM = require('../src/quota-model.js'), AC = require('../src/agentd/answer-caps.js'), { UsageHistory, ackOf } = require('../src/usage-history.js'), { HostManager } = require('../src/hosts.js'), { DeviceManager } = require('../src/agentd/client.js');

const ONE = 'sub-aaaa', TWO = 'sub-bbbb', SID = 'aaaaaaaa-1111-2222-3333-444444444444', SCANNER = path.join(REPO, 'data/bin/vibespace-usage-scan');
let made = 0; const dirOf = (what) => { const d = path.join(root, `${what}-${++made}`); fs.mkdirSync(d, { recursive: true }); return d; };
/** a hub's ledger; its conversation used account ONE from `t1` on and TWO from `t2` on, by the hub's clock → {uh, rows: what lies on the disk, the file with it} */
function ledger(t1, t2, UH = UsageHistory) {
  const dir = dirOf('hub'), uh = new UH({ dataDir: dir, homeDir: path.join(dir, 'home'), resolveAccount: (id) => ({ [ONE]: { type: 'subscription', name: 'One' }, [TWO]: { type: 'subscription', name: 'Two' } })[id] || null });
  uh.ledgerWindowMs = uh.ledgerHotMaxBytes = 1e15;
  uh.recordAttribution({ sid: SID, acct: ONE, pool: null, ts: t1 }); uh.recordAttribution({ sid: SID, acct: TWO, pool: null, ts: t2 });
  const at = path.join(dir, 'usage-history'), rows = () => fs.readdirSync(at).filter((f) => f.startsWith('events-')).sort().flatMap((f) => fs.readFileSync(path.join(at, f), 'utf8').split('\n').filter(Boolean).map((l) => ({ file: f, ...JSON.parse(l) })));
  return { uh, rows };
}
/** requests made at these times (by the hub's clock), as a machine whose clock is `off` writes them */
const spent = (times, off, from = 0) => times.map((t, i) => J({ rid: `req_${from + i}`, mid: `msg_${from + i}`, ts: t + off, sid: SID, model: 'claude-fable-5', i: 100, o: 20, cr: 0, cw5: 0, cw1: 0 }));
const paid = (rows) => rows.map((r) => (r.acct === ONE ? 'one' : r.acct === TWO ? 'two' : r.atype)), FAST = 2 * HOUR, SLOW = -2 * HOUR;

// ── ① who paid, and when ──
const T = Date.UTC(2026, 10, 12, 12), TRUE = [T + 30 * MIN, T + 90 * MIN]; clock = T + 2 * HOUR;
const switched = async (off, lead, UH) => { const l = ledger(T, T + HOUR, UH); await l.uh.ingestRemoteEvents('host-m', 'M', spent(TRUE, off).join('\n'), lead === null ? {} : { lead }); return l.rows(); };
const right = await switched(0, 0), fast = await switched(FAST, FAST), slow = await switched(SLOW, SLOW), fast0 = await switched(FAST, null), slow0 = await switched(SLOW, null);
ok([right, fast, slow].every((l) => same(paid(l), ['one', 'two']) && same(l.map((r) => r.ts), TRUE)), 'the account was changed between two requests: each is on the one that paid for it, at the hub\'s time, with a clock two hours fast, two hours slow, and one that is right', { right: paid(right), fast: paid(fast), slow: paid(slow) });
ok(same(paid(fast0), ['two', 'two']) && same(paid(slow0), ['host', 'host']), 'a machine that does not say its time: as ever (two hours fast: both on the later account; two hours slow: on neither)', { fast0: paid(fast0), slow0: paid(slow0) });
const days = await switched(3 * 24 * HOUR, 3 * 24 * HOUR);
ok(fast.every((r, i) => r.mts === TRUE[i] + FAST) && slow.every((r, i) => r.mts === TRUE[i] + SLOW) && right.every((r) => !('mts' in r)) && same(paid(days), ['one', 'two']) && days.every((r, i) => r.ts === TRUE[i] && r.mts === TRUE[i] + 3 * 24 * HOUR), 'a row that was moved says so: `ts` is the hub\'s time and `mts` the machine\'s own, three days apart too; one that was not carries no second time', { fast: fast[0], days: days[0], right: right[0] });

/** a machine that stood still for nine hours while it slept, paired now: its word is nine hours old, its rows were dated right but for the last one */
const UH_SRC = read('src/usage-history.js'), WORD = clock - 9 * HOUR, OLD = [WORD - 40 * 24 * HOUR, WORD - 25 * HOUR, WORD - 23 * HOUR, WORD - MIN], stood = async (UH) => { const l = ledger(1, 2, UH); await l.uh.ingestRemoteEvents('host-m', 'M', spent(OLD, 0).join('\n'), { lead: -9 * HOUR }); return l.rows().sort((a, b) => (a.mts || a.ts) - (b.mts || b.ts)).map((r) => [r.ts - (r.mts || r.ts), 'mts' in r]); };
const st = await stood(), stRed = await stood(M.load('src/usage-history.js', anchored(UH_SRC, 'by = own < Date.now() + lead - 86400e3 ? 0 : lead', 'by = lead', 'months moved by the lead of today'), 'months-moved').UsageHistory);
ok(same(st, [[0, false], [0, false], [9 * HOUR, true], [9 * HOUR, true]]) && stRed.every((x) => same(x, [9 * HOUR, true])), 'a row from more than a day before the machine\'s own now is left as it is, for what its clock is off by now proves nothing of it (RED CONTROL: months of right rows are moved by the lead of today)', { st, stRed });

// ── ② one row stays one row ──
const byMoved = M.load('src/usage-history.js', anchored(UH_SRC, 'const shard = this._shardFor(own);', 'const shard = this._shardFor(ts);', 'the month by the moved time'), 'month-by-moved').UsageHistory;
/** one request in the first hour of December by that machine's clock, brought once for each of `leads` → rows on the disk, their files, what each time was answered */
const again = async (leads, UH) => { const l = ledger(1, 2, UH), own = Date.UTC(2026, 11, 1, 1), line = J({ rid: 'req_x', mid: 'msg_x', ts: own, sid: SID, model: 'claude-fable-5', i: 1, o: 1 }), said = []; for (const lead of leads) { const r = await l.uh.ingestRemoteEvents('host-m', 'M', line, { lead }); said.push(`${r.appended}+${r.duplicates}`); } const rows = l.rows(); return { n: rows.length, files: [...new Set(rows.map((r) => r.file))], said, month: new Date(rows[0].ts).getUTCMonth() + 1 }; };
clock = Date.UTC(2026, 11, 1, 2);
const a1 = await again([FAST, 59 * MIN, FAST + 1234, SLOW]), a2 = await again([0, FAST]), a3 = await again([FAST, 0]), aRed = await again([FAST, 59 * MIN], byMoved);
ok(same(a1, { n: 1, files: ['events-2026-12.ndjson'], said: ['1+0', '0+1', '0+1', '0+1'], month: 11 }), 'the same row four times, each time with another lead, across the end of a month: written once, in the month of the machine\'s own time', a1);
ok(a2.n === 1 && a3.n === 1 && same(a2.said, ['1+0', '0+1']) && same(a3.said, ['1+0', '0+1']), 'one that an older VibeSpace had written unmoved comes again and is moved, or the other way round: one row', { a2, a3 });
ok(aRed.n === 2 && aRed.files.length === 2, 'RED CONTROL (the month chosen by the moved time): the row stands twice, in two months\' files', aRed);
// …also where a file is read in halves for its size, each by its rows' time: two copies that were moved by two leads fall into one half
const DEDUP = require('../src/usage-ledger-dedup.js'), DSRC = read('src/usage-ledger-dedup.js'), inHalves = (L) => { const f = path.join(dirOf('halves'), 'events-2026-12.ndjson'), row = (i, more) => J({ rid: `h:m:r${i}`, mid: `m${i}`, ts: NOW + i * 1000, ...more }); fs.writeFileSync(f, [1, 2, 3, 4, 5, 6, 7, 8].map((i) => row(i, i === 2 ? { mts: NOW + 2000 } : {})).concat(row(2, { ts: NOW + 7500, mts: NOW + 2000 })).join('\n') + '\n'); L.runNow(L.dedupSteps(f, { maxIds: 5, archiveDir: path.dirname(f) })); return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).length; };
const half = inHalves(DEDUP), halfRed = inHalves(M.load('src/usage-ledger-dedup.js', anchored(DSRC, 'm = head.indexOf(OWN_KEY)', 'm = -1', 'the halves by the moved time'), 'halves-by-moved'));
ok(half === 8 && halfRed === 9, 'a file that is cleaned of its copies in halves is cut by the rows\' own time: one of two copies stays (RED CONTROL, by the moved time: both do)', { half, halfRed });
clock = NOW;

// ── ③ how far a clock is off: never more than is proven ──
const off_ = (ts, asked, came, behind = 0) => { const c = QM.clockOff(ts, { asked, came, behind }); return [c.lead, c.behind]; }, none = (l) => l.every((x) => same(x, [0, 0]));
ok(same(off_(NOW + FAST, NOW, NOW + 5000), [FAST - 5000, 0]) && same(off_(NOW + SLOW, NOW, NOW + 5000), [SLOW, SLOW]) && same(off_(NOW + SLOW + 5000, NOW, NOW + 5000), [SLOW + 5000, SLOW + 5000]) && same(off_(NOW - 2000, NOW, NOW), [0, -2000]) && none([off_(NOW + 2000, NOW, NOW), off_(NOW + 30e3, NOW, NOW + 60e3), off_(0, NOW, NOW), off_(undefined, NOW, NOW)]), 'a time that was asked for: ahead by what it is past its coming, behind by what it is before the asking; within two seconds, between the two, or not said: nothing');
const strict = M.load('src/quota-model.js', anchored(read('src/quota-model.js'), 'behind + CLOCK_DRIFT_MS ? 0', 'behind + CLOCK_SLACK_MS ? 0', 'a drift ends a proof'), 'drift-ends').clockOff;
ok(same(off_(NOW + SLOW + 2100, null, NOW, SLOW), [SLOW + 2100, SLOW + 2100]) && none([off_(NOW + SLOW + 61e3, null, NOW, SLOW)]) && strict(NOW + SLOW + 2100, { came: NOW, behind: SLOW }).lead === 0, 'a clock two hours slow that gains two seconds: the new word is the new proof, within a minute of the old one (RED CONTROL: all of the proof is thrown away for it)');
ok(same(off_(NOW + FAST, null, NOW), [FAST, 0]) && none([off_(NOW - HOUR, null, NOW), off_(NOW - HOUR, null, NOW, 0)]) && same(off_(NOW + SLOW - 700, null, NOW, SLOW), [SLOW, SLOW]) && same(off_(NOW + SLOW + 60e3, NOW, NOW + 60e3, SLOW), [SLOW, SLOW]) && none([off_(NOW - 900, null, NOW, SLOW), off_(NOW - HOUR, null, NOW, SLOW), off_(NOW, NOW - 20e3, NOW + 20e3, SLOW)]) && same(off_(undefined, null, NOW, SLOW), [0, SLOW]), 'one that came by itself: ahead by itself, and behind only by what an asked one proved before; that is kept over a long walk, and let go at the first word that shows the clock set since');

// ── ④ the push: the agent's own law makes the frames, the hub's own handler takes them ──
const HAND = /\nhosts\.onUsageEvents = (\([^)]*\) => \{[\s\S]*?\n\});/.exec(read('server.js')), tick = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); }, until = async (is) => { for (let i = 0; i < 15000 && !is(); i++) await new Promise((r) => setTimeout(r, 2)); };
/** a link to a machine whose clock is `off()`; what the hub asks takes 40 s to come home. `says` false: an older agent */
const linkOf = (caps, { off = () => 0, says = true, DM = DeviceManager } = {}) => {
  const D = new DM({ dataDir: dirOf('link'), bundlePath: path.join(root, 'none.js'), version: '1.0.0', transport: { kind: 'stream', hostToken: () => 'x', getStream: () => null } }); D.connect = async () => ({ info: { capabilities: caps } });
  D._request = async (m) => { if (m.op !== 'usage-events-watch') return {}; const ts = clock + off(); clock += 40e3; return { op: 'usage-events-watching', ...(says ? { ts } : {}) }; }; return D;
};
/** a machine that pushes: `push(at, late)` = its requests of these times, `late` = how long its word was on the way → {paid, exact} of these rows */
async function linked({ off = 0, says = true, DM = DeviceManager }) {
  clock = NOW; const m = { off }, l = ledger(NOW - 2 * HOUR, NOW - 30 * MIN), acks = [], D = linkOf(['usage-events'], { off: () => m.off, says, DM }), st = { seq: 0, pendingCursors: new Map() }; let n = 0;
  const take = new Function('hosts', 'usageHistory', 'usageIdentityGroups', 'usageEstimator', 'kickPoolEval', 'usageAckOf', `return ${HAND[1]}`)({ get: () => ({ name: 'M' }) }, l.uh, () => [], { invalidate() { } }, () => { }, ackOf);
  D.ackUsageEvents = (q) => acks.push(q); D.watchDiscovery = async () => { }; D.watchSessionEvents = async () => { };
  HostManager.prototype._armDirtyPush.call({ onUsageEvents: take, invalidateDiscovery() { }, onDeviceDirty() { }, onSessionEvents() { } }, 'host-m', D); await tick();
  m.push = async (at, late = 0) => {
    const had = l.rows().length, sent = [], asked = acks.length; AC.usagePushWalked(st, spent(at, m.off, n).concat(J({ __cursors__: {} })).join('\n') + '\n', (o) => { sent.push(o); return true; }, () => { }, { now: () => clock + m.off - late }); n += at.length;
    for (const o of sent) { const f = JSON.parse(J(o)); if (!says) delete f.ts; D._onUsageEvents(f, D._clockLead(f.ts)); }   // (the two words of the client's own line for such a frame)
    await until(() => acks.length > asked); const rows = l.rows().slice(had); return { paid: paid(rows), exact: same(rows.map((r) => r.ts), at), acked: acks.length - asked, said: sent.every((o) => o.ts === clock + m.off - late) };
  };
  m.since = () => { l.uh._loadEvents(); return [...l.uh._events(NOW - 10 * MIN, clock)].length; };
  return m;
}
const AT = [NOW - HOUR, NOW - MIN], L0 = await linked({}), LF = await linked({ off: FAST }), LS = await linked({ off: SLOW }), LO = await linked({ off: FAST, says: false }), p0 = await L0.push(AT), pf = await LF.push(AT), ps = await LS.push(AT), po = await LO.push(AT);
ok([p0, pf, ps].every((x) => same(x, { paid: ['one', 'two'], exact: true, acked: 1, said: true })) && read('src/agentd/client.js').includes("if (m.op === 'usage-events') { this._onUsageEvents?.(m, this._clockLead(m.ts)); return; }"), 'the push: the agent says its time beside the rows, and each is on the account that paid for it, two hours fast, two hours slow, or right', { p0, pf, ps });
ok(LF.since() === 1 && LS.since() === 1 && LO.since() === 0 && same(po.paid, ['two', 'two']) && po.acked === 1, '…so what was spent since a reading ten minutes ago counts at once, where an older agent\'s row counts only when its time has come', { pf: LF.since(), ps: LS.since(), po: [LO.since(), po.paid] });
const CLIENT = read('src/agentd/client.js'), LATE = [NOW - 100 * MIN, NOW - 61 * MIN], QMC = M.write('src/quota-model.js', anchored(read('src/quota-model.js'), 'asked ? Math.min(kept, t - asked) : kept', 'Math.min(kept, t - (asked || came))', 'every late word is a slow clock'), 'late-is-slow');
const clientOver = (model, tag) => M.load('src/agentd/client.js', anchored(CLIENT, "require('../quota-model.js')", `require(${J(model)})`, tag), tag).DeviceManager;
const lateBy = async (DM) => (await linked({ DM })).push(LATE, HOUR), late = await lateBy(), lateRed = await lateBy(clientOver(QMC, 'late-is-slow-client'));
ok(same(late.paid, ['one', 'one']) && late.exact && same(lateRed.paid, ['one', 'two']), 'a push that was an hour on its way, from a clock that is right: nothing is moved (RED CONTROL, every old word taken for a slow clock: a row goes to the account that was chosen after it)', { late, lateRed });
/** a clock that was behind by `lag` when it was asked, and is set right since; `word` = a push comes at once then, or the first that comes is an hour late → is each row left as it is? */
const setRight = async (lag, word, DM) => { const m = await linked({ off: -lag, DM }); m.off = 0; const l = word ? [await m.push([NOW - 110 * MIN])] : []; l.push(await m.push(LATE, HOUR)); return l.map((x) => x.exact); };
const outlived = clientOver(M.write('src/quota-model.js', anchored(read('src/quota-model.js'), 't - came > behind + CLOCK_DRIFT_MS ? 0 : behind', 'behind', 'a proof outlived'), 'proof-outlived'), 'proof-outlived-client'), unkept = M.load('src/agentd/client.js', anchored(CLIENT, 'this._clockBehind = c.behind; return c.lead;', 'if (asked) this._clockBehind = c.behind; return c.lead;', 'a word not kept'), 'word-not-kept').DeviceManager;
const s1 = await setRight(2 * HOUR, false), s2 = await setRight(20 * MIN, true), r1 = await setRight(2 * HOUR, false, outlived), r2 = await setRight(20 * MIN, true, unkept);
ok(same(s1, [true]) && same(s2, [true, true]) && same(r1, [false]) && same(r2, [true, false]), 'a clock that was slow and is set right since: the first word that shows it ends the proof, also where that word itself comes an hour late, and nothing is moved after it (RED CONTROLS: the proof outlives such a word; the link does not keep what the word showed)', { s1, s2, r1, r2 });

// ── ⑤ the walk that is asked for, over the agent, and takes 45 s; and the same rows by both roads ──
/** `asked` = the link's push was asked for before; `skew` = what its clock has gained since the last one; `laid` = the agent's own walk fails, so the scanner is laid over its link */
async function harvested({ off, says = true, skew = 0, asked = false, laid = false, l = null }) {
  clock = NOW; const book = l || ledger(NOW - 2 * HOUR, NOW - 30 * MIN), hm = new HostManager({ dataDir: dirOf('hm') }); hm.setDialToken('m1', 'x'.repeat(64)); const id = hm.findByDeviceId('m1').id, D = linkOf(['usage-scan', 'usage-scan-hub-cursor', 'usage-events'], { off: () => off });
  D._streamOp = async (q, { onData }) => { clock += 45e3; onData(Buffer.from(spent(AT, off).concat(J({ __cursors__: {}, ...(q.hubCursor ? { __cursorsFrom__: 'hub' } : {}), ...(says ? { __clock__: clock + off + skew } : {}) })).join('\n') + '\n')); return { code: 0 }; };
  if (laid) Object.assign(D, { usageScan: async () => { throw new Error('made up: lacks usage-scan'); }, runCmd: async () => ({ stdout: '/home/u\n' }), fsWrite: async () => ({}), runStream: async (_node, _args, { onData }) => { onData(Buffer.from(spent(AT, off).join('\n') + '\n')); return { code: 0 }; } });
  if (asked) await D.watchUsageEvents(() => { }); hm.deviceBounded = async () => D; const r = await hm.harvestUsage(id, { force: true, scannerPath: SCANNER, ledger: book.uh }), rows = book.rows(); return { l: book, r, paid: paid(rows), drift: rows.map((x, i) => x.ts - AT[i]) };
}
const hf = await harvested({ off: FAST }), hs = await harvested({ off: SLOW }), hk = await harvested({ off: SLOW, asked: true }), ho = await harvested({ off: FAST, says: false }), hTwice = await harvested({ off: FAST, skew: -3333, l: hf.l });
ok([hf, hs, hk].every((x) => same(x.paid, ['one', 'two'])) && same(hf.drift, [0, 0]) && same(hs.drift, [-45e3, -45e3]) && same(hk.drift, [0, 0]) && same(ho.paid, ['two', 'two']), 'a harvest over the agent: moved by the time that its walk says; a slow clock\'s by as much as the walk leaves proven, and by all of it where an earlier answer had proved more; an older agent\'s as ever', { hf: [hf.paid, hf.drift], hs: [hs.paid, hs.drift], hk: [hk.paid, hk.drift], ho: ho.paid });
const laid = await harvested({ off: SLOW, asked: true, laid: true }), laid0 = await harvested({ off: SLOW, laid: true });
ok(same(laid.paid, ['one', 'two']) && same(laid.drift, [0, 0]) && same(laid0.drift, [SLOW, SLOW]), '…and the scanner that is laid over the agent\'s link says no time: its rows are moved by what the link has proven, or are as ever', { laid, laid0: laid0.drift });
ok(hTwice.r.appended === 0 && hTwice.r.duplicates === 2 && hTwice.l.rows().length === 2, '…and asked again with another lead it adds nothing', hTwice.r);

// ── ⑥ a machine reached by SSH alone: its shell says the time before the walk, which takes 45 s ──
const bin = dirOf('bin'), far = dirOf('far'), farBin = dirOf('far-bin'), PATH0 = process.env.PATH, proj = path.join(far, '.claude/projects/-srv-app'); fs.mkdirSync(proj, { recursive: true });
fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\nfor l; do :; done\nHOME='${far}' CODEX_HOME='${far}/.codex' PATH='${farBin}':"$PATH" exec sh -c "$l"\n`, { mode: 0o755 });   // (what a machine's shell would run, run here in its home)
/** `date` = what that machine's program of this name does. Its `node` waits till the hub has heard the time; then the 45 s go by, then it walks */
async function overSsh(off, date) {
  const there = path.join(farBin, 'walk-begins'), go = path.join(farBin, 'walk-goes'); for (const f of [there, go]) fs.rmSync(f, { force: true }); fs.rmSync(path.join(far, '.vibespace'), { recursive: true, force: true });
  fs.writeFileSync(path.join(farBin, 'date'), `#!/bin/sh\n${date}\n`, { mode: 0o755 }); fs.writeFileSync(path.join(farBin, 'node'), `#!/bin/sh\n: > '${there}'\ni=0; while [ ! -e '${go}' ] && [ $i -lt 6000 ]; do i=$((i+1)); sleep 0.01; done\nexec '${process.execPath}' "$@"\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(proj, `${SID}.jsonl`), AT.map((t, i) => J({ type: 'assistant', requestId: `req_${i}`, timestamp: new Date(t + off).toISOString(), cwd: '/srv/app', sessionId: SID, message: { id: `msg_${i}`, model: 'claude-fable-5', usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 0 } } }) + '\n').join(''));
  clock = NOW; const hm = new HostManager({ dataDir: dirOf('ssh') }), id = hm.add({ name: 'far', user: 'u', host: 'far.invalid' }), l = ledger(NOW - 2 * HOUR, NOW - 30 * MIN);
  process.env.PATH = `${bin}:${PATH0}`; try { const p = hm.harvestUsage(id, { force: true, scannerPath: SCANNER, ledger: l.uh }).catch((e) => ({ appended: String(e && e.message) })); await until(() => fs.existsSync(there)); await tick(); clock += 45e3; fs.writeFileSync(go, ''); const r = await p; return { n: r.appended, paid: paid(l.rows()), exact: same(l.rows().map((x) => x.ts), AT) }; } finally { process.env.PATH = PATH0; }
}
const sf = await overSsh(FAST, `echo ${(NOW + FAST) / 1000}`), ss = await overSsh(SLOW, `echo ${(NOW + SLOW) / 1000}`), sn = await overSsh(FAST, 'exit 1');
ok([sf, ss].every((x) => same(x, { n: 2, paid: ['one', 'two'], exact: true })) && same(sn, { n: 2, paid: ['two', 'two'], exact: false }), 'over SSH, with no agent: its time comes in the same answer as the rows, before the walk, and they are moved by it; a shell that cannot say it leaves them as ever, and no row is lost', { sf, ss, sn });

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 9, label: 'mutant-copy: ' })) ok(r.pass, r.name, r.detail);
Date.now = realNow; endAndRemove(root);
report('test-spend-clock');
