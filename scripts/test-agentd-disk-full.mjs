#!/usr/bin/env node
// test-agentd-disk-full — A PAIRED MACHINE WHOSE DISK TAKES NO BYTE (row B-a89e, 主开发 r19088). The device agent wrote the record of a program's
// end in place and in no try, inside the handler of that end: on a full disk the end of any one conversation ended the agent, and every link and
// terminal of its machine with it; the agent that came back found the record cut to nothing and started the ended program again.
//  §1 THE RECORD'S WRITER ALONE (src/agentd/session-record.js) over a stand-in disk: what is refused is kept, counts, and is tried again.
//  §2 THE AGENT's BUILT bundle (esbuild, as test-agentd-debts): daemons of their own roots and HOME, a link on each socket, the programs sh and cat,
//     never an agent program. No disk is filled and nothing is mounted: the KERNEL refuses every byte that one agent writes to a file (EFBIG, a
//     file-size limit of 0 laid on that very process by prlimit and taken off again; a full disk says ENOSPC at the same place).
//     ① a program ends there · ② a conversation starts there, asked for again and again as the chat does · ③ an update of the agent arrives there ·
//     ④ records that say nothing: the end mark in the output is read first, then «not known», and nothing is started ·
//     ⑤ (r19130) a disk whose sync takes its time (it waits for a file of the scene): the loop goes on, no program begins without its record, what comes
//     early, a stop, an asker that goes, an agent that leaves meanwhile · ⑥ the net: an error nobody caught, a promise nobody heard (planted at the
//     scene's word) · ⑦ a disk that refuses at the SYNC (a network home over its quota).
//     RED: the release's writes in a second bundle (①②④), its update (③), each law of ⑤ cut, no net (⑥), a refused sync passed over (⑦).
//  §3 «not known» on its way to the person: the attach says the mark the chat reads. The page's words for a disk that is full.
// Run: node scripts/test-agentd-disk-full.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, endDaemonsAndWait, anchored } from './scratch.mjs';
import { idOf, endIds } from './lib/ends-by-identity.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIG = require(path.join(REPO, 'src/agentd-signature.js'));
const { Mux, PROTO_VERSION } = require(path.join(REPO, 'src/agentd/mux.js'));
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof name !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n      ' + JSON.stringify(extra).slice(0, 1500) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 10000, step = 25) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return v; await sleep(step); } };
const PRLIMIT = (() => { try { execFileSync('prlimit', ['--version'], { stdio: 'ignore', timeout: 5000 }); return true; } catch { return false; } })();
const T = scratchDir('agentd-disk-full');

const kids = [], started = [];
const endAll = () => { for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } } try { endIds(started, 'SIGKILL'); } catch { } try { endDaemonsAndWait(T); } catch { } };
process.on('exit', endAll);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => { endAll(); process.exit(128 + os.constants.signals[sig]); });

console.log("§1 the record's writer alone, over a disk that takes nothing");
// the writer as it stood: a mark that was written once is only synced at the next try
fs.writeFileSync(path.join(T, 'rests.cjs'), anchored(fs.readFileSync(path.join(REPO, 'src/agentd/session-record.js'), 'utf8'), 'const p = placeOf(sid, mark), h = await fs.promises.open(paths(sid).out, p.flags);', "const was = (putMark.was ||= new WeakSet()), p = was.has(mark) ? { flags: 'a', buf: Buffer.alloc(0) } : placeOf(sid, mark), h = await fs.promises.open(paths(sid).out, p.flags); was.add(mark);", 'a try that looks anew').replace(/require\('\.\/(durable-file|attach-roads)\.js'\)/g, (_, n) => `require(${JSON.stringify(path.join(REPO, 'src/agentd', n + '.js'))})`));
{
  const { sessionRecords, AGAIN_MS, AT_ONCE } = require(path.join(REPO, 'src/agentd/session-record.js'));
  const dir = path.join(T, 'alone'); fs.mkdirSync(dir); const of = (x) => ({ meta: path.join(dir, `${x}.json`), out: path.join(dir, `${x}.out`) }), said = [], timers = [];
  let full = false, gate = null, opens = 0, markOff = false, quota = false; const no = () => { if (full) throw Object.assign(new Error('no space left'), { code: 'ENOSPC' }); };
  // `quota`: true: each sync refuses · 'once': one does, and says «yes» from then on · 'drops': so, and the bytes it was asked for are gone (a network home). `ops`: what reached an output
  const ops = [], over = (f, size) => { if (!quota) return; const how = quota; if (how !== true) quota = false; if (/\.out$/.test(String(f))) ops.push('refused'); if (how === 'drops') fs.truncateSync(f, size); throw Object.assign(new Error('over quota'), { code: 'EDQUOT' }); };
  const hand = (h, f, size) => ({ write: async (b, ...a) => { const isOut = /\.out$/.test(String(f)); if (isOut && full === 'piece') await h.write(b, 0, 9); if (isOut && markOff) throw Object.assign(new Error('no'), { code: 'EDQUOT' }); no(); if (isOut) ops.push('write'); return h.write(b, ...a); },
    sync: async () => { if (gate) await gate; over(f, size); if (/\.out$/.test(String(f))) ops.push('sync'); return h.sync(); }, close: () => h.close() });
  const disk = Object.create(fs, Object.getOwnPropertyDescriptors({ writeSync: (...a) => { no(); return fs.writeSync(...a); }, appendFileSync: (f, text) => { no(); fs.appendFileSync(f, text); },
    promises: { ...fs.promises, open: async (f, ...a) => { opens++; const h = await fs.promises.open(f, ...a); return hand(h, f, (await h.stat()).size); } }, fsyncSync: (fd) => { over(null, 0); return fs.fsyncSync(fd); } }));
  let clock = 0; const R = sessionRecords({ fs: disk, paths: of, log: (m) => said.push(m), later: (fn, ms) => { timers.push({ fn, ms }); return { unref() { } }; }, now: () => clock });
  const file = (x) => { try { return fs.readFileSync(of(x).meta, 'utf8'); } catch (e) { return e.code; } }, out = (x) => fs.readFileSync(of(x).out, 'utf8'), MARK = { type: '_remote_exit', code: 7 };
  const again = async () => { const n = timers.length; timers.at(-1).fn(); await until(() => timers.length > n || !R.owed); };
  R.write('a', { childPid: 5 }); const first = [R.read('a').state, file('a')]; await until(() => !R.owed); first.push(R.read('a').state, file('a'));
  full = 'piece'; fs.writeFileSync(of('a').out, 'half'); R.end('a', MARK, { childPid: 5, exited: 7 }); const soon = R.owedMark('a'); await until(() => timers.length === 1);
  const held = [R.read('a').state, R.read('a').rec.exited, R.marked('a'), R.owedMark('a'), file('a'), R.owed];
  full = true; for (let k = 0; k < 5; k++) await again(); const ms = timers.map((t) => t.ms); full = false; await again();
  ok(JSON.stringify(first) === JSON.stringify(['held', 'ENOENT', 'read', '{"childPid":5}']), 'a record counts from the moment it is given; it is written behind, never on the loop of the one who gives it', first);
  ok(soon === null && JSON.stringify(held) === JSON.stringify(['held', 7, MARK, MARK, '{"childPid":5}', 1]), 'a disk that is full: nothing throws; the end is kept, it counts, whoever reads the output can be told it, and the record on the disk stays as it was, whole', { soon, held });
  ok(JSON.stringify(ms) === JSON.stringify([...AGAIN_MS, AGAIN_MS.at(-1), AGAIN_MS.at(-1)]) && R.owed === 0 && file('a') === '{"childPid":5,"exited":7}' && R.read('a').state === 'read' && JSON.stringify(R.marked('a')) === JSON.stringify(MARK), 'tried again, longer apart each time, until it lands: record and end mark both', { ms, owed: R.owed, rec: file('a') });
  ok(out('a') === `half\n{"type":\n${JSON.stringify(MARK)}\n`, 'the mark stands on a line of its own, behind a line the program left open and behind the piece of itself that the disk took', out('a'));
  ok(said.length === 2 && /its end mark and its record could not be written \(ENOSPC\)/.test(said[0]) && /is written/.test(said[1]), 'said once as it begins and once as it is over', said);
  full = true; const threw = await R.must('b', { starting: true }).then(() => null, (e) => e.code); full = false;
  ok(threw === 'ENOSPC' && file('b') === 'ENOENT' && R.read('b').state === 'none' && R.owed === 0 && !fs.readdirSync(dir).some((n) => /tmp/.test(n)), 'a start that asks for its record\'s room is told «no»: nothing is kept, nothing lies there', { threw, file: file('b') });
  fs.writeFileSync(of('c').meta, ''); fs.writeFileSync(of('d').meta, '{"childPid":1'); fs.writeFileSync(of('d').out, 'x\n{"type":"_remote_exit"}\n');
  ok(R.read('c').state === 'unread' && R.read('c').code === 'empty' && R.read('d').state === 'unread' && R.read('nobody').state === 'none' && R.marked('c') === null && R.marked('d') === null, 'a record cut to nothing, or in the middle, is «not read», never «none»; a last line that says no code is no end mark', [R.read('c'), R.read('d')]);
  { const n = timers.length; full = true; R.write('e', { childPid: 6 }); await until(() => timers.length > n); const left = R.flush(); full = false; const then = R.flush();
    ok(left === 1 && then === 0 && file('e') === '{"childPid":6}', 'an agent that leaves offers once more, in place, what the disk refused', { left, then, file: file('e') }); }
  { fs.writeFileSync(of('m').meta, '{"childPid":9}'); const n = timers.length; markOff = true; R.end('m', MARK, { childPid: 9, exited: 7 }); await until(() => timers.length > n); const alone = file('m'); markOff = false; await again();
    ok(alone === '{"childPid":9}' && file('m') === '{"childPid":9,"exited":7}' && out('m') === `${JSON.stringify(MARK)}\n`, 'a record never says «ended» before the output does: the next agent would write no mark, and who reads it would wait for good', { alone, then: file('m') }); }
  // a network home answers the write from memory and says «no room» at the sync
  { const n = timers.length; quota = true; const no2 = await R.must('q', { starting: true }).then(() => null, (e) => e.code), lies = fs.readdirSync(dir).filter((x) => /^q\./.test(x)); fs.writeFileSync(of('w').meta, '{"childPid":4}');
    R.end('w', MARK, { childPid: 4, exited: 7 }); await until(() => timers.length > n); const mean = [R.read('w').state, file('w'), R.marked('w'), R.owedMark('w')]; await again(); await again(); quota = false; await again();
    ok(no2 === 'EDQUOT' && lies.length === 0 && JSON.stringify(mean) === JSON.stringify(['held', '{"childPid":4}', MARK, null]) && file('w') === '{"childPid":4,"exited":7}' && out('w') === `${JSON.stringify(MARK)}\n`, 'a disk that refuses at the SYNC: the start is told «no» and nothing lies there; an end stays kept until the sync takes it; its mark lies in the output, so nobody is told it from memory as well', { no2, lies, mean, then: file('w'), out: out('w') }); }
  // A REFUSED SYNC IS TOLD ONCE: the next one says «yes», whether the bytes lie there or not. RED: the second try rests on what the first wrote
  { const REST = require(path.join(T, 'rests.cjs')); const once = async (make, how, sid) => {
      const tm = []; let R2 = null; ops.length = 0; fs.writeFileSync(of(sid).meta, '{"childPid":4}'); fs.writeFileSync(of(sid).out, 'words\n'); R2 = make({ fs: disk, paths: of, later: (fn) => { tm.push(fn); return { unref() { } }; }, now: () => clock }); quota = how; R2.end(sid, MARK, { exited: 7 }); await until(() => tm.length === 1);
      const o = { told: R2.owedMark(sid) !== null, first: [file(sid), out(sid) === 'words\n' ? 'gone' : 'lies'] }; tm[0](); await until(() => !R2.owed); return { ...o, rec: file(sid), out: out(sid), ops: ops.join(' ') }; };
    const M1 = `words\n${JSON.stringify(MARK)}\n`, d1 = await once(sessionRecords, 'drops', 'n1'), d0 = await once(REST.sessionRecords, 'drops', 'n0'), k1 = await once(sessionRecords, 'once', 'n2');
    ok(JSON.stringify(d1) === JSON.stringify({ told: true, first: ['{"childPid":4}', 'gone'], rec: '{"exited":7}', out: M1, ops: 'write refused write sync' }), 'a sync that refuses once and drops the bytes, then answers well: the end is told from memory meanwhile, the mark is written again, once, and the record only behind it', d1);
    ok(d0.rec === '{"exited":7}' && d0.out === 'words\n', 'RED (the second try rests on the first): the record says «ended» beside an output that does not', d0);
    ok(JSON.stringify(k1) === JSON.stringify({ told: false, first: ['{"childPid":4}', 'lies'], rec: '{"exited":7}', out: M1, ops: 'write refused write sync' }), 'one that refuses and leaves the bytes: the second try writes them again in their place before it syncs; the mark lies there once, and its reader has it from there', k1); }
  { fs.writeFileSync(of('l').meta, '{"childPid":4}'); const n = timers.length; quota = true; R.end('l', MARK, { exited: 7 }); await until(() => timers.length > n); const left = [R.flush(), file('l')]; quota = false; const then = R.flush();
    ok(JSON.stringify(left) === JSON.stringify([1, '{"childPid":4}']) && then === 0 && file('l') === '{"exited":7}' && out('l') === `${JSON.stringify(MARK)}\n`, 'an agent that leaves: a mark whose sync is refused holds its record back; with room both go, the mark once', { left, then, rec: file('l'), out: out('l') }); }
  { fs.mkdirSync(of('z').meta); fs.mkdirSync(of('z').out); let threw = null; try { R.marked('z'); } catch (e) { threw = e.code; }
    ok(R.read('z').state === 'unread' && R.read('z').errno === true && R.read('c').errno === undefined && threw === 'EISDIR', 'a read that fails is an error of the moment, told apart from a file that says nothing', [R.read('z'), threw]); }
  // a sync that takes its time (its gate in the leg's hand)
  let open; gate = new Promise((res) => { open = res; }); opens = 0; const landed = []; for (const x of ['f', 'g', 'h']) R.must(x, { x }).then(() => landed.push(x));
  R.write('i', { n: 1 }); R.write('i', { n: 2 }); R.end('j', MARK, { exited: 7 }); clock = 5000; await until(() => opens === AT_ONCE); let turns = 0; for (; turns < 50; turns++) await new Promise((res) => setImmediate(res));
  const mean = { landed: [...landed], opens, i: R.read('i').rec.n, told: R.owedMark('j') }; R.write('y', { childPid: 8 }); R.flush(); const leaves = [file('y'), file('i')]; R.write('k', { n: 1 }); R.drop('k'); open(); gate = null; await until(() => !R.owed && landed.length === 3); await until(() => !fs.readdirSync(dir).some((n) => /^k\./.test(n)));
  ok(JSON.stringify(leaves) === JSON.stringify(['{"childPid":8}', 'ENOENT']), 'an agent that leaves right behind a start writes the program\'s number in place; for a disk that is late it does not wait', leaves);
  ok(JSON.stringify(mean) === JSON.stringify({ landed: [], opens: AT_ONCE, i: 2, told: MARK }) && landed.length === 3 && file('i') === '{"n":2}' && !fs.existsSync(of('k').meta), 'a disk that takes its time: the loop turns on, so many writes are out at once and no more, the newest state of each lands last; an end it has not taken within a second is told meanwhile; what is dropped leaves nothing', { mean, landed, i: file('i'), lies: fs.readdirSync(dir) });
}
const CAN = process.platform === 'linux' && PRLIMIT; if (!CAN) console.log('– §2 SKIPPED BY NAME: no prlimit on this machine — the kernel\'s refusal needs a file-size limit laid on a running process');

const K = SIG.generateKeyPair({ crypto }), KROW = { keyId: K.keyId, publicKey: K.publicKey };
const AGENT = path.join(REPO, 'src/agentd/agentd.js'), agentSrc = fs.readFileSync(AGENT, 'utf8'), recordSrc = fs.readFileSync(path.join(REPO, 'src/agentd/session-record.js'), 'utf8');
const doorSrc = fs.readFileSync(path.join(REPO, 'src/agentd/durable-file.js'), 'utf8');
const bundleOf = async (name, agent = null, record = null, door = null) => {
  const outfile = path.join(T, name + '.js');
  await require('esbuild').build({ entryPoints: [AGENT], bundle: true, platform: 'node', external: ['node-pty', 'xlsx'], preserveSymlinks: true, outfile, logLevel: 'error', plugins: [{ name: 'red', setup(b) {
    if (agent !== null) b.onLoad({ filter: /[\\/]src[\\/]agentd[\\/]agentd\.js$/ }, () => ({ contents: agent, loader: 'js' }));
    if (record !== null) b.onLoad({ filter: /[\\/]src[\\/]agentd[\\/]session-record\.js$/ }, () => ({ contents: record, loader: 'js' }));
    if (door !== null) b.onLoad({ filter: /[\\/]src[\\/]agentd[\\/]durable-file\.js$/ }, () => ({ contents: door, loader: 'js' }));
  } }] });
  return fs.readFileSync(outfile, 'utf8').replace(/\b(const|var|let) RELEASE_KEYS = \[[^\]]*\];/, (_, kw) => `${kw} RELEASE_KEYS = [];`);
};
// the release's writes, planted back: the record in place, a refusal thrown where it stands; no room asked for; a record that cannot be read is none
let AS_IT_WAS = anchored(recordSrc, '    must: (sid, rec) => turn(() => writeDurableBeside(recordOf(sid, rec))),\n    write: (sid, rec) => owe(sid, { rec }),\n    end: (sid, mark, rec) => owe(sid, { mark, rec }),\n',
  "    must: async () => { },\n    write: (sid, rec) => { fs.writeFileSync(paths(sid).meta, JSON.stringify(rec)); },\n    end(sid, mark, rec) { try { fs.appendFileSync(paths(sid).out, placeOf(sid, mark).buf); } catch { } fs.writeFileSync(paths(sid).meta, JSON.stringify(rec)); },\n", "the writer's three doors");
AS_IT_WAS = anchored(AS_IT_WAS, "{ state: 'unread', rec: null, code: text ? 'torn' : 'empty' }", "{ state: 'none', rec: null }", 'a record that says nothing');
const UPDATE_WAS = anchored(anchored(agentSrc, 'catch (e) { mux.credit(1, buf.length); cut(e); return; }', 'finally { }', "the update's bytes"), "fd = fs.openSync(tmp, 'w', 0o700); } catch (e) { cut(e); }", "fd = fs.openSync(tmp, 'w', 0o700); } finally { }", "the update's file");
// a disk at the scene's word, by files in <root>: `sync-waits` holds every sync while it lies there (`sync-stands`: one stands there now), `sync-refuses` refuses it, `number-waits` holds that of a
// program's number alone; beside the loop as the door does it, or on it, as a write in place would
const AT_WORD = anchored(doorSrc, '    try { await h.sync(); synced = true;', `    const lies = (n) => nodeFs.existsSync(process.env.VIBESPACE_AGENTD_ROOT + '/' + n);
    if (lies('sync-waits')) nodeFs.writeFileSync(process.env.VIBESPACE_AGENTD_ROOT + '/sync-stands', '1'); while (lies('sync-waits') || (lies('number-waits') && buf.includes('childPid'))) await new Promise((r) => setTimeout(r, 10));
    try { if (lies('sync-refuses')) throw Object.assign(new Error('over quota'), { code: 'EDQUOT' }); await h.sync(); synced = true;`, "the door's sync beside the loop");
const ON_LOOP = anchored(AT_WORD, "while (lies('sync-waits') || (lies('number-waits') && buf.includes('childPid'))) await new Promise((r) => setTimeout(r, 10));", "const Z = new Int32Array(new SharedArrayBuffer(4)); for (let k = 0; k < 3000 && lies('sync-waits'); k++) Atomics.wait(Z, 0, 0, 10);", 'the wait on the loop');
const SOON = anchored(anchored(recordSrc, 'LATE_MS = 1000;', 'LATE_MS = 60000;', 'how long ago it was given'), 'AGAIN_MS = Object.freeze([1000, 5000, 15000, 30000]);', 'AGAIN_MS = Object.freeze([200]);', 'when it is tried again');
// four laws cut in one copy, each read by its own fact: a refused sync passed over, a stop for the first of those who wait alone, who asked not looked at, no exit hook
const CUT_RECORD = anchored(SOON, 'log, strict: true };', 'log, strict: false };', "the record's strict sync");
const CUT = anchored(anchored(anchored(agentSrc, 'try { pipeSessions.leave(); } catch { }', '', 'the exit hook'), '() => !mux._dead && !(w && w.gone())', '() => true', 'who asked is still there'), "if (before.ended) throw new Error('ended before it began: nothing was started'); ", '', 'a stop for all who wait');
const UNRECORDED = anchored(agentSrc, 'await this._rec.must(sid, {', 'this._rec.must(sid, {', 'the record awaited'), LOST_EARLY = anchored(agentSrc, '      if (pipeSessions.early(mux, chan, buf)) return;\n', '', 'what comes before the open');
// a throw and a promise nobody hears, at the scene's word
const PLANTED = anchored(agentSrc, "      if (msg.op === 'ping-info') {", "      if (msg.op === 'plant-throw') { setImmediate(() => { throw Object.assign(new Error('words of a person\\nnotes/plan.md:12:5'), { code: 'EPLANTED' }); }); return; }\n      if (msg.op === 'plant-reject') { Promise.reject(Object.assign(new Error('words of a person'), { code: 'EUNHEARD' })); return; }\n      if (msg.op === 'ping-info') {", 'a place for the plants');
const NO_NET = anchored(anchored(PLANTED, "process.on('uncaughtException', ", "(() => { })('uncaughtException', ", 'the net under a throw'), "process.on('unhandledRejection', ", "(() => { })('unhandledRejection', ", 'the net under a promise');
const t0 = Date.now(), [bsrc, wasSrc, updSrc, wordSrc, cutSrc, loopSrc, unrecSrc, earlySrc, netSrc, noNetSrc] = await Promise.all([bundleOf('agent'), bundleOf('agent-was', null, AS_IT_WAS), bundleOf('agent-update-was', UPDATE_WAS), bundleOf('agent-at-word', null, SOON, AT_WORD), bundleOf('agent-cut', CUT, CUT_RECORD, AT_WORD),
  bundleOf('agent-on-loop', null, null, ON_LOOP), bundleOf('agent-unrecorded', UNRECORDED, null, AT_WORD), bundleOf('agent-early-lost', LOST_EARLY, null, AT_WORD), bundleOf('agent-net', PLANTED), bundleOf('agent-no-net', NO_NET)]);
const took = [`the bundles ${Date.now() - t0}`];
const realVersion = (/\bVERSION\s*:\s*"(\d+\.\d+\.\d+)"/.exec(bsrc) || [])[1];
const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });   // never the person's HOME
const tok = (p) => [p, '_'].join('') + crypto.randomBytes(12).toString('hex');   // built at run time (no token-shaped literal)
const install = (name, src) => {
  const root = path.join(T, name), inst = path.join(root, realVersion), state = path.join(root, 'state');
  fs.mkdirSync(inst, { recursive: true }); fs.writeFileSync(path.join(inst, 'agentd.js'), src); fs.symlinkSync(inst, path.join(root, 'current'));
  fs.mkdirSync(state, { recursive: true, mode: 0o700 });
  const token = tok('vsht'); fs.writeFileSync(path.join(state, 'token'), token, { mode: 0o600 });
  fs.writeFileSync(path.join(state, 'trusted-keys.json'), SIG.trustText([KROW], { from: 'test', at: 'x' }), { mode: 0o600 });
  return { name, root, state, token, runs: path.join(root, 'runs.txt') };
};
const start = (d) => {
  const c = spawn(process.execPath, [path.join(d.root, 'current', 'agentd.js')], { detached: true, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: d.root, VIBESPACE_DEVICE_ROOT: d.root } });
  c.unref(); kids.push(c); d.child = c; d.err = ''; d.exited = null;
  c.stderr.on('data', (b) => { if (d.err.length < 8192) d.err += b; });
  c.once('close', (code, sig) => { d.exited = { code, sig }; });
};
/** the disk of that one agent takes no byte / takes them again (its soft limit alone; what it starts meanwhile inherits it) */
const disk = (d, full) => execFileSync('prlimit', ['--pid', String(d.child.pid), full ? '--fsize=0:' : '--fsize=unlimited:'], { timeout: 5000 });
const link = async (d) => {
  let s = null;   // (behind an agent that ended, its socket's name may still lie there: asked again until somebody answers)
  for (const end = Date.now() + 15000; !s && Date.now() < end;) {
    let p = null; try { p = fs.readFileSync(path.join(d.state, 'socket-path'), 'utf8').trim(); } catch { }
    const c = p && fs.existsSync(p) ? net.connect(p) : null; if (c && await new Promise((r) => { c.once('connect', () => r(true)); c.once('error', () => r(false)); })) s = c; else await sleep(40);
  }
  if (!s) return null;
  const inbox = [], out = new Map(); let waiters = [], dead = false; s.on('error', () => { });
  const mux = new Mux(s, { onControl: (m) => { inbox.push(m); waiters = waiters.filter((w) => !w(m)); }, onData: (c, b) => { out.set(c, (out.get(c) || '') + b.toString('utf8')); mux.credit(c, b.length); }, onDead: () => { dead = true; } });
  const wait = (pred, ms = 10000) => new Promise((res) => {
    const hit = inbox.find(pred); if (hit) { inbox.splice(inbox.indexOf(hit), 1); res(hit); return; }
    const t = setTimeout(() => res({ op: 'TIMEOUT' }), ms);
    waiters.push((m) => { if (!pred(m)) return false; clearTimeout(t); inbox.splice(inbox.indexOf(m), 1); res(m); return true; });
  });
  mux.control({ op: 'hello', protoVersion: PROTO_VERSION, hostToken: d.token });
  const ack = await wait((m) => m.op === 'hello-ack'); if (ack.op !== 'hello-ack') return null;
  let chan = 100;
  return { mux, out, get dead() { return dead; }, ping: () => mux.ping(5000),
    open: async (sid, cmd, args) => { const c = ++chan; mux.control({ op: 'open-pipe-session', chan: c, sid, cmd, args, cwd: T, env: {}, offset: 0 }); const r = await wait((m) => m.chan === c && /^(pipe-session-open|session-error)$/.test(m.op)); if (r.pid > 0) started.push(idOf(r.pid)); return { c, r }; },
    last: () => chan, bytes: (c, text) => mux.data(c, Buffer.from(text)), send: (m) => mux.control(m), wait };
};
/** a program that writes its own pid into `runs` as it starts (its own limit lifted first), then waits for one line, says half a line and ends with 7 */
const COUNTS = 'ulimit -S -f unlimited; echo $$ >> "$1"; read x; printf half; exit 7', prog = (d) => ['sh', ['-c', COUNTS, 'sh', d.runs]];
const runs = (d) => { try { return fs.readFileSync(d.runs, 'utf8').trim().split('\n').filter(Boolean).map(Number); } catch { return []; } };
const alive = (pid) => { try { process.kill(pid, 0); return !/^State:\s*Z/m.test(fs.readFileSync(`/proc/${pid}/status`, 'utf8')); } catch { return false; } };
const at = (d, name) => path.join(d.state, 'sessions', name), text = (d, name) => { try { return fs.readFileSync(at(d, name), 'utf8'); } catch (e) { return `(${e.code})`; } };
const rec = (d, sid) => { try { return JSON.parse(text(d, `${sid}.json`)); } catch { return null; } };
const states = (d) => (d.exited ? 'ended' : 'runs'), mine = (d) => { for (const p of runs(d)) started.push(idOf(p)); return runs(d).length; };

/** ① a program ends while the disk takes no byte */
const endThere = async (d) => {
  start(d); const o = {}, L = await link(d); if (!L) return { up: false };
  const other = await L.open('other', 'cat', []), one = await L.open('one', ...prog(d));
  await until(() => runs(d).length === 1); L.bytes(other.c, 'hello\n'); await until(() => /hello/.test(L.out.get(other.c) || ''));
  disk(d, true); L.bytes(one.c, 'go\n'); await until(() => !alive(runs(d)[0]));
  for (let k = 0; k < 100 && !d.exited && !(o.asked && o.asked.exited !== undefined); k++) { o.asked = await Promise.race([L.open('one', ...prog(d)).then((x) => ({ op: x.r.op, existing: x.r.existing, exited: x.r.exited })), until(() => d.exited).then(() => ({ op: 'the agent ended' }))]); await sleep(10); }
  o.agent = states(d); o.ping = d.exited ? false : await L.ping(); o.other = alive(other.r.pid);
  if (!d.exited) await until(() => /_remote_exit/.test(L.out.get(one.c) || ''), 3000); o.heard = String(L.out.get(one.c) || '').split('\n').filter(Boolean);
  const L2 = d.exited ? (start(d), await link(d)) : (disk(d, false), L); if (!L2) return { ...o, back: false };
  if (o.agent === 'runs') await until(() => (rec(d, 'one') || {}).exited === 7); o.record = (rec(d, 'one') || {}).exited ?? null; o.out = text(d, 'one.out');
  const again = await L2.open('one', ...prog(d)), oth = await L2.open('other', 'cat', []); await until(() => runs(d).length > 1, o.agent === 'runs' ? 300 : 10000);
  o.again = { existing: again.r.existing, exited: again.r.exited ?? null }; o.runs = mine(d); o.same = oth.r.existing && oth.r.pid === other.r.pid;
  return o;
};
/** ② a conversation starts while the disk takes no byte, asked for three times as the chat asks, and once more when there is room */
const startThere = async (d, { red = false } = {}) => {
  start(d); const o = { tries: [] }, L = await link(d); if (!L) return { up: false };
  disk(d, true); for (let k = 0; k < 3; k++) { const n = runs(d).length, x = await L.open('two', ...prog(d)); o.tries.push([x.r.op, x.r.code || null].join(' ')); o.says = x.r.error; await until(() => runs(d).length > n, red ? 10000 : 300); }
  o.whileFull = mine(d); o.lies = fs.readdirSync(path.join(d.state, 'sessions')).filter((n) => /json/.test(n)).length;
  disk(d, false); const x = await L.open('two', ...prog(d)); await until(() => runs(d).length > o.whileFull); o.then = { op: x.r.op, existing: x.r.existing }; o.runs = mine(d); o.agent = states(d);
  return o;
};
/** ③ an update's bytes arrive while the disk takes none */
const updateThere = async (d) => {
  start(d); const o = {}, L = await link(d); if (!L) return { up: false };
  disk(d, true); L.send({ op: 'upgrade', version: '99.0.0', size: 4096 }); L.bytes(1, 'x'.repeat(4096));
  const said = await Promise.race([L.wait((m) => m.op === 'upgrade-failed'), until(() => d.exited).then(() => ({ op: 'the agent ended' }))]);
  o.said = said.op; o.code = said.code || null; o.why = /^EFBIG/.test(String(said.error || '')); o.agent = states(d); o.ping = d.exited ? false : await L.ping(); o.left = fs.existsSync(path.join(d.root, '99.0.0', 'agentd.js.tmp'));
  return o;
};
/** ④ what a disk that was full, or an agent that went before it had room, left behind */
const leftThere = async (d, { red = false } = {}) => {
  const dir = path.join(d.state, 'sessions'); fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); const mark = (code) => JSON.stringify({ type: '_remote_exit', code }) + '\n';
  const gone = spawn('true', []); await new Promise((res) => gone.once('close', res));
  fs.writeFileSync(at(d, 'cut.json'), ''); fs.writeFileSync(at(d, 'cut.out'), `words\n${mark(5)}`);              // its end is told in its output alone
  fs.writeFileSync(at(d, 'dark.json'), ''); fs.writeFileSync(at(d, 'dark.out'), 'words\n');                       // nothing tells it
  fs.writeFileSync(at(d, 'late.json'), JSON.stringify({ childPid: gone.pid, startTime: 'l1' })); fs.writeFileSync(at(d, 'late.out'), mark(9));   // the mark landed, the record did not
  fs.writeFileSync(at(d, 'half.json'), JSON.stringify({ starting: true, cmd: ['sh'] }));                          // a start of which nobody said more
  fs.mkdirSync(at(d, 'now.json'));                                                                                // one that cannot be read at this moment
  start(d); const o = {}, L = await link(d); if (!L) return { up: false };
  const said = (x) => (x.r.op === 'session-error' ? x.r.code || (/could not be read just now/.test(x.r.error) ? 'try again' : x.r.error) : `exited ${x.r.exited}`);
  for (const k of ['cut', 'late', 'dark', 'half', 'now']) o[k] = said(await L.open(k, ...prog(d)));
  await until(() => runs(d).length, red ? 10000 : 300); o.runs = mine(d); o.marks = text(d, 'late.out').split('_remote_exit').length - 1; if (!red) await until(() => (rec(d, 'cut') || {}).exited !== undefined, 10000); o.kept = (rec(d, 'cut') || {}).exited ?? null;
  L.send({ op: 'attach-pipe-session', chan: 7, sid: 'dark', offset: 0 }); o.back = said({ r: await L.wait((m) => m.chan === 7) });
  // the same refusal through the hub's own client, as a paired machine's conversation goes
  const { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js')), dir2 = path.join(d.root, 'hub'); fs.mkdirSync(dir2);
  const dm = new DeviceManager({ dataDir: dir2, bundlePath: path.join(d.root, 'current', 'agentd.js'), version: realVersion, log: () => { }, transport: { kind: 'stream', hostToken: d.token, getStream: () => net.connect({ path: fs.readFileSync(path.join(d.state, 'socket-path'), 'utf8').trim() }) } });
  o.byClient = await Promise.race([dm.openPipeSession({ sid: 'dark', cmd: 'sh', args: ['-c', COUNTS, 'sh', d.runs] }).then((h) => h.ready).then(() => 'opened', (e) => e.code || String(e.message)), sleep(8000).then(() => 'no answer')]);
  L.send({ op: 'kill-pipe-session', id: 'k1', sid: 'dark' }); o.stop = (await L.wait((m) => m.op === 'kill-result')).why; o.dark = text(d, 'dark.out');
  return o;
};

/** ⑤ a conversation starts on a disk whose sync takes its time: another's bytes, a line that comes early, and what the program finds as it begins */
const slowThere = async (d, { stands = false, red = false, unrecorded = false } = {}) => {   // `red`: its first half alone · `stands`: a red whose loop stands while the sync is shut: the other's echo cannot come, however long
  const gate = path.join(d.root, 'sync-waits'), shut = () => fs.writeFileSync(gate, '1'), open = () => fs.rmSync(gate);
  start(d); const o = {}, L = await link(d); if (!L) return { up: false };
  const other = await L.open('other', 'cat', []); await until(() => (rec(d, 'other') || {}).childPid); shut();
  const FINDS = 'ulimit -S -f unlimited; if [ -s "$2" ]; then echo $$ >> "$1"; else echo $$ >> "$1"; echo bare >> "$1.bare"; fi; read x; exit 7';
  let answered = false; const p = L.open('two', 'sh', ['-c', FINDS, 'sh', d.runs, at(d, 'two.json')]).then((x) => { answered = true; return x; });
  L.bytes(L.last(), 'early\n'); await until(() => fs.existsSync(path.join(d.root, 'sync-stands'))); L.bytes(other.c, 'hello\n');   // the disk's sync is known to stand
  o.meanwhile = !!(await until(() => /hello/.test(L.out.get(other.c) || ''), stands ? 1500 : 10000)); if (stands) { open(); await p; return o; }
  await until(() => runs(d).length, unrecorded ? 10000 : 300); o.begun = mine(d); o.waits = !answered; open(); const two = await p; o.op = two.r.op;
  await until(() => /_remote_exit/.test(L.out.get(two.c) || ''), red ? 1200 : 10000); o.ended = /"code":7/.test(L.out.get(two.c) || ''); o.runs = mine(d); o.bare = fs.existsSync(`${d.runs}.bare`); if (red) return o;
  // a stop while its start waits
  await until(() => !d.exited && (rec(d, 'two') || {}).exited === 7, 3000); shut(); const M = await link(d), q = L.open('three', ...prog(d)); await L.ping(); const q2 = M.open('three', ...prog(d)); await M.ping(); L.send({ op: 'kill-pipe-session', id: 'k3', sid: 'three' }); o.stop = (await L.wait((m) => m.op === 'kill-result')).ok; open(); o.three = [(await q).r.op, (await q2).r.op].join(); await until(() => runs(d).length > o.runs, /open/.test(o.three) ? 10000 : 300); o.after = mine(d); o.lies = fs.existsSync(at(d, 'three.json'));
  return o;
};
/** who asked goes while the start waits: its channel closed (its attach left) */
const goneThere = async (d, { red = false } = {}) => {
  const gate = path.join(d.root, 'sync-waits'), stands = path.join(d.root, 'sync-stands'), o = {}, L = await link(d), n = runs(d).length; if (!L) return { up: false }; fs.rmSync(stands, { force: true }); fs.writeFileSync(gate, '1');
  const p = L.open('gone', ...prog(d)); await until(() => fs.existsSync(stands)); L.mux.closeChan(L.last()); await L.ping(); fs.rmSync(gate); o.op = red ? null : (await p).r.op;   // (the copy's start answers nobody: its channel is closed)
  await until(() => runs(d).length > n, red ? 10000 : 300); o.runs = mine(d) - n; await L.ping(); o.lies = fs.existsSync(at(d, 'gone.json')); return o;
};
/** ⑦ a home whose sync refuses (over quota): a start, and the end of a program that ran before */
const quotaThere = async (d, { red = false } = {}) => {
  const no = path.join(d.root, 'sync-refuses'), o = {}, L = await link(d), n = runs(d).length, ONE = 'q-one'; if (!L) return { up: false };
  const one = await L.open(ONE, ...prog(d)); await until(() => runs(d).length > n && (rec(d, ONE) || {}).childPid); fs.writeFileSync(no, '1');
  const x = await L.open('q-two', ...prog(d)); o.start = [x.r.op, x.r.code || null].join(' '); await until(() => runs(d).length > n + 1, red ? 10000 : 300); o.runs = mine(d) - n;
  L.bytes(one.c, 'go\n'); await until(() => /_remote_exit/.test(L.out.get(one.c) || '')); if (red) await until(() => (rec(d, ONE) || {}).exited === 7); await L.ping(); o.disk = (rec(d, ONE) || {}).exited ?? null; const again = await L.open(ONE, ...prog(d)); o.knows = again.r.exited ?? null;
  fs.rmSync(no); await until(() => (rec(d, ONE) || {}).exited === 7); o.then = (rec(d, ONE) || {}).exited ?? null; return o;
};
/** the agent leaves right behind a start, its program's number not on the disk yet */
const leavesThere = async (d) => {
  const o = {}, L = await link(d), n = runs(d).length; if (!L) return { up: false }; fs.writeFileSync(path.join(d.root, 'number-waits'), '1'); const x = await L.open('last', ...prog(d)); await until(() => runs(d).length > n); mine(d); o.before = (rec(d, 'last') || {}).childPid ?? null;
  d.child.kill('SIGTERM'); await until(() => d.exited); o.number = (rec(d, 'last') || {}).childPid === x.r.pid; return o;
};
/** the four of them on one agent, one behind the other (`red`: the copy with the four laws cut) */
const atWord = async (d, { red = false } = {}) => ({ slow: await slowThere(d), gone: await goneThere(d, { red }), quota: await quotaThere(d, { red }), leaves: await leavesThere(d) });
/** ⑥ an error nobody caught, a promise nobody heard */
const netThere = async (d) => {
  start(d); const o = {}, L = await link(d); if (!L) return { up: false }; const logOf = () => { try { return fs.readFileSync(path.join(d.state, 'agentd.log'), 'utf8'); } catch { return ''; } };
  L.send({ op: 'plant-reject' }); await L.ping();   // (it may be answered in the very turn of the plant: the next one is not)
  o.goesOn = (await Promise.race([L.ping(), until(() => d.exited).then(() => false)])) === true && !d.exited; o.unheard = (/a promise nobody heard, this agent goes on: (\S+ at \S+?):\d/.exec(logOf()) || [])[1] || null;
  if (d.exited) return o; L.send({ op: 'plant-throw' }); await until(() => d.exited); const LAST = /an error nobody caught ends this agent: (\S+ at \S+?):\d/;
  o.code = d.exited && d.exited.code; o.last = (LAST.exec(logOf()) || [])[1] || null; o.err = (LAST.exec(d.err) || [])[1] || null; o.words = /words of a person|plan\.md/.test(logOf() + d.err); return o;
};

/** the REAL chat wrapper over a stand-in attach that says what the real one says: no room, until <dir>/room lies there; or «not known» → what it did, with nobody pressing anything */
const wrapperOver = async (name, says) => {
  const d = path.join(T, name); fs.mkdirSync(d); const words = '[agentd-attach] session error: the disk of this machine is full (ENOSPC): nothing was started';
  const CHILD = says === 'mark' ? `printf x >> "$WD/tries"; echo '{"type":"_remote_mayrun","pid":null,"why":"unread"}'; exit 6`
    : `printf x >> "$WD/tries"; if [ ! -f "$WD/room" ]; then echo "${words}" >&2; exit 6; fi; echo '[agentd-attach] attached sid=x pid=1 existing=false offset=0' >&2; cat >> "$WD/in"`;
  const env = { ...process.env, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_REMOTE_SID: 'full-1', WD: d }; for (const k of Object.keys(env)) if (/^ACP_WEBUI_|^CLAUDE_CODE_/.test(k)) delete env[k];
  const w = spawn(process.execPath, [path.join(REPO, 'data/bin/chat-wrapper.js'), path.join(d, 's.buf'), path.join(d, 's.json'), 'sh', '-c', CHILD], { env, stdio: ['pipe', 'pipe', 'ignore'] }); kids.push(w);
  let said = '', over = false; w.stdout.on('data', (b) => { said += b; }); w.once('close', () => { over = true; }); w.stdin.on('error', () => { }); const of = (f) => { try { return fs.readFileSync(path.join(d, f), 'utf8'); } catch { return ''; } };
  w.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'typed at once' }] }, webui_msg_id: 'm-1' }) + '\n');
  // (what it said is read from a pipe: waited for by the words, or by the pipe's end. A file's word, or its exit, may be here first; and it may hear the end of its child before the child's last line, which it says with the next try then)
  if (says === 'mark') { await until(() => over, 10000); return { ended: w.exitCode !== null, tries: of('tries').length, state: /"state":"may-run"/.test(said) }; }
  const word = () => /"_remote_state"[^\n]*the disk of this machine is full/.test(said); await until(() => of('tries').length >= 2 && word(), 10000); const o = { word: word(), tries: of('tries').length, early: of('in') };
  fs.writeFileSync(path.join(d, 'room'), '1'); await until(() => /typed at once/.test(of('in')), 15000); o.came = of('in').split('typed at once').length - 1; o.lives = w.exitCode === null; w.kill('SIGKILL'); return o;
};
const roadIs = Promise.all([wrapperOver('wrapper-room', 'room'), wrapperOver('wrapper-mark', 'mark')]).catch((e) => [{ threw: String(e && e.stack).slice(0, 300) }, {}]);

console.log("§2 the agent's own bundle, on a disk that takes nothing, or takes its time");
const J = JSON.stringify, scene = (fn, name, src) => { const t = Date.now(); return fn(install(name, src)).catch((e) => ({ threw: String(e && e.stack).slice(0, 300) })).finally(() => took.push(`${name} ${Date.now() - t}`)); };
const [W, X, tl, tu, te, n1, n0, e1, e0, s1, s0, u1, u0, l1, l0] = !CAN ? [] : await Promise.all([scene(atWord, 'at-word', wordSrc), scene((d) => atWord(d, { red: true }), 'cut', cutSrc), scene((d) => slowThere(d, { stands: true }), 'slow-on-loop', loopSrc), scene((d) => slowThere(d, { red: true, unrecorded: true }), 'slow-unrecorded', unrecSrc), scene((d) => slowThere(d, { red: true }), 'slow-early-lost', earlySrc), scene(netThere, 'net', netSrc), scene(netThere, 'net-none', noNetSrc),
  scene(endThere, 'end', bsrc), scene(endThere, 'end-was', wasSrc), scene(startThere, 'start', bsrc), scene((d) => startThere(d, { red: true }), 'start-was', wasSrc), scene(updateThere, 'update', bsrc), scene(updateThere, 'update-was', updSrc), scene(leftThere, 'left', bsrc), scene((d) => leftThere(d, { red: true }), 'left-was', wasSrc)]);
if (CAN) {
const none = {}, { slow: t1 = none, gone: gn = none, quota: q1 = none, leaves: lv = none } = W, { slow: ts = none, gone: gn0 = none, quota: q0 = none, leaves: lv0 = none } = X; if (W.threw || X.threw) ok(false, 'the four scenes at the disk\'s word went through', { W: W.threw, X: X.threw });
ok(J(e1.asked) === J({ op: 'pipe-session-open', existing: true, exited: 7 }) && J(e1.heard) === J(['half', J({ type: '_remote_exit', code: 7 })]) && e1.agent === 'runs' && e1.ping === true && e1.other && e1.same, '① a program ends: the agent goes on, its other conversation with it; it knows the end though the disk does not, and the chat hears it at once, behind the last word', e1);
ok(e1.record === 7 && e1.out === `half\n${J({ type: '_remote_exit', code: 7 })}\n` && J(e1.again) === J({ existing: true, exited: 7 }) && e1.runs === 1, '① …and once there is room the record and the end mark lie there, the mark on a line of its own; the program ran once', e1);
ok(e0.agent === 'ended' && e0.runs === 2, 'RED ① (the release\'s writes): the whole agent ends with it, and the one that comes back starts the ended program again', e0);
ok(s1.tries && s1.tries.every((x) => x === 'session-error no-room') && /the disk of this machine is full \(EFBIG\): nothing was started/.test(s1.says) && s1.whileFull === 0 && s1.lies === 0 && J(s1.then) === J({ op: 'pipe-session-open', existing: false }) && s1.runs === 1 && s1.agent === 'runs', '② a start is refused by name as often as it is asked, no program runs and nothing lies there; with room it starts, once', s1);
ok(s0.whileFull === 3 && s0.runs === 4, 'RED ②: every try starts one more program in the same conversation', s0);
ok(J(u1) === J({ said: 'upgrade-failed', code: 'disk-refused', why: true, agent: 'runs', ping: true, left: false }), '③ an update that finds no room is over: said with its cause, its piece taken away, the agent goes on', u1);
ok(u0.agent === 'ended', 'RED ③ (its bytes written in no try): the agent ends', u0);
ok(l1.cut === 'exited 5' && l1.kept === 5 && l1.late === 'exited 9' && l1.marks === 1, '④ a record that says nothing, or runs on: the end mark in the output tells the end and its code, and no second mark is written', l1);
ok(l1.dark === 'words\n' && l1.back === 'record-unread' && l1.half === 'record-unread' && l1.byClient === 'record-unread' && l1.now === 'try again' && l1.runs === 0 && l1.stop === 'unread', '④ no mark either: «not known» by name, to a start, to a way back, to a stop and through the hub\'s own client; one that cannot be read at this moment is tried again; nothing is started', l1);
ok(l0.runs > 0, 'RED ④ (a record that cannot be read taken for none): a program is started beside one that may run', l0);
ok(t1.meanwhile === true && t1.waits === true && t1.begun === 0 && t1.op === 'pipe-session-open' && t1.runs === 1 && t1.bare === false, '⑤ a disk whose sync takes its time: another conversation goes on meanwhile, and the program begins only once its record lies there', t1);
ok(tl.meanwhile === false, 'RED ⑤ (the sync on the loop, as a write in place): the other conversation stands until it is over', tl);
ok(tu.begun === 1 && tu.bare === true, 'RED ⑤ (its record not awaited): the program runs with none', tu);
ok(t1.ended === true && te.ended === false, '⑤ a line that came before the start was answered reaches the program; RED: it is gone', { t1, te });
ok(t1.stop === true && t1.three === 'session-error,session-error' && t1.after === t1.runs && t1.lies === false, '⑤ a stop while the start waits is for all who wait for it, the link that came back too: no program begins, no record is left', t1);
ok(ts.after === ts.runs + 1, 'RED ⑤ (the stop for the first alone): the second one starts what a person ended', ts);
ok(gn.op === 'session-error' && gn.runs === 0 && gn.lies === false && gn0.runs === 1, '⑤ who asked has gone while the start waited: no program begins for nobody, no record is left; RED (not asked): one does', { gn, gn0 });
ok(lv.before === null && lv.number === true && lv0.number === false, '⑤ an agent that leaves right behind a start writes its program\'s number as it goes; RED (no exit hook): the next agent would not know it', { lv, lv0 });
ok(J(q1) === J({ start: 'session-error no-room', runs: 1, disk: null, knows: 7, then: 7 }), '⑦ a disk that refuses at the sync: no program begins, an end stays known and lands once the sync takes it', q1);
ok(q0.start === 'pipe-session-open ' && q0.runs === 2 && q0.disk === 7, 'RED ⑦ (a refused sync said and passed over): the program begins, and the end counts as written', q0);
ok(J(n1) === J({ goesOn: true, unheard: 'EUNHEARD at agentd.js', code: 1, last: 'EPLANTED at agentd.js', err: 'EPLANTED at agentd.js', words: false }), '⑥ the net: a promise nobody heard is said and the agent goes on; an error nobody caught ends it, with one last line by code and place in its log and on stderr, no word of the error\'s own', n1);
ok(n0.goesOn === false && n0.unheard === null, 'RED ⑥ (no net): the promise ends the agent, and its log holds no line of it', n0);
}

console.log('§3 on its way to the person');
{
  const src = fs.readFileSync(path.join(REPO, 'src/agentd/attach-cli.js'), 'utf8'), a = src.indexOf("      if (msg.op === 'session-error' && msg.code === 'record-unread')"), line = src.slice(a, src.indexOf('\n', a));
  const say = (msg) => { const out = []; new Function('msg', 'log', 'process', line)(msg, () => { }, { stdout: { write: (t, cb) => { out.push(t); cb(); } }, exit: (c) => out.push(c) }); return out; };
  const got = say({ op: 'session-error', code: 'record-unread', error: 'x' }); let mark = null; try { mark = JSON.parse(got[0]); } catch { }
  const br = fs.readFileSync(path.join(REPO, 'src/dial-session-bridge.js'), 'utf8'), b0 = br.indexOf("            mux.control({ op: 'session-error', chan, error: e.message, ...("), bl = br.slice(b0, br.indexOf('\n', b0)), on = (e) => { const o = []; new Function('mux', 'chan', 'e', bl)({ control: (m) => o.push(m) }, 3, e); return o[0].code || null; };
  ok(b0 > 0 && on({ message: 'x', code: 'record-unread' }) === 'record-unread' && on({ message: 'x', code: 'no-room' }) === 'no-room' && on({ message: 'x', code: 'EPIPE' }) === null, 'the hub\'s bridge says those two words on to the attach', bl);
  ok(a > 0 && J(mark) === J({ type: '_remote_mayrun', pid: null, why: 'unread' }) && got[1] === 6 && say({ op: 'session-error', code: 'no-room', error: 'x' }).length === 0, '«not known» reaches the chat as the mark it knows («may still run there»: Resume begins anew by a press); a disk that is full is tried again', got);
  const [room, mk] = await roadIs;
  ok(room.word === true && room.tries >= 2 && room.early === '' && room.came === 1 && room.lives === true, 'a start with no room is tried on by the chat itself: its state says the disk\'s word, and once there is room it goes on with nobody pressing, the message typed meanwhile given once', room);
  ok(mk.ended === true && mk.tries === 1 && mk.state === true, '…and «not known» is not tried again: the chat ends in the state «may still run there»', mk);
  for (const f of ['data/bin/chat-wrapper.js', 'data/bin/codex-chat-wrapper.js']) ok(/msg\.type === '_remote_mayrun'/.test(fs.readFileSync(path.join(REPO, f), 'utf8')), `${path.basename(f)} reads that mark`);
  const bar = fs.readFileSync(path.join(REPO, 'src/lib/chat-status-bar.js'), 'utf8'), re = /const NO_ROOM = \/([^/]+)\/, NO_DISK = \/([^/]+)\/;/.exec(bar), says = (code) => new Function('NO_ROOM', 'e', `return (${/const refused = \(e\) => (Object\.assign\(new Error\(.*\), \{ code: 'no-room' \}\));/.exec(agentSrc)[1]}).message`)(['ENOSPC', 'EDQUOT', 'EFBIG'], { code });
  ok(!!re && new RegExp(re[1]).test(says('EDQUOT')) && !new RegExp(re[2]).test(says('EDQUOT')) && new RegExp(re[2]).test(says('EROFS')) && !new RegExp(re[1]).test(says('EROFS')), 'the page has words of its own for each of the agent\'s two sentences: its disk is full, its disk refuses', { full: says('EDQUOT'), other: says('EROFS') });
}
console.log(`  · ms: ${took.join(' · ')}`);
console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
process.exit(fail ? 1 : 0);
