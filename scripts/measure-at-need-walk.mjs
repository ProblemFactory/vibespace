#!/usr/bin/env node
// E7 STEP FOUR UNIT C (lane bl-chat-a, 主开发 r11659 (a): «the floor's figure is yours from the walk's measured time on the kit, sixteen
// ids at the keys bound») — A MEASURING SCRIPT: it PRINTS A TABLE and judges nothing. No ci.mjs row and no tier (test-architecture §43
// counts scripts/test-*.mjs; this is a measure-*.mjs like the others beside it). THE AT-NEED PLACING's ONE WALK, timed: the door's
// placeNamed (src/server/card-lines.js, the POST door's one call through askAtNeed) over a written transcript — its keysAt read-back in
// the transcript pool's REAL fold worker (src/adapters/codex.js transcriptFoldsAsync) over every line past the resident's stamp — for
// SIXTEEN ids (the door's cap: eight typed messages and their eight replies), and beside it the turn's-end placing at its keys bound
// (KEYS_MAX: 256 cards asked in one walk), over a resident past its stamp of 1, 8, 32 and 64 MiB. A file's FIRST walk (the worker builds
// its line index) is said apart from the warm ones (five, each on a fresh conversation over the same file: median and max). The floor
// (AT_NEED_FLOOR_MS) is printed beside the table. VS_NO_REAL_CLI=1; HOME and every file in its own scratch folder under os.tmpdir(),
// removed at exit; it reads only the files it makes. Run it ALONE on an idle machine: its times are that machine's, said in the header.
// Run: node scripts/measure-at-need-walk.mjs [--sizes=1,8,32,64] [--runs=5]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, dflt) => { const a = process.argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : dflt; };
const SIZES = String(arg('sizes', '1,8,32,64')).split(',').map(Number).filter((n) => n > 0);
const RUNS = Math.max(1, Number(arg('runs', '5')) || 5);
process.env.VS_NO_REAL_CLI = '1';
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-measure-at-need-'));
process.env.HOME = HOME;   // before any module of the tree is read: the transcript's path is under this HOME
const bye = () => { try { fs.rmSync(HOME, { recursive: true, force: true }); } catch { } };
process.on('exit', bye);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { bye(); process.exit(130); });

const require = createRequire(import.meta.url);
const SS = require(path.join(REPO, 'src/session-store.js'));
const CL = require(path.join(REPO, 'src/server/card-lines.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const WORKER = CX.transcriptFoldsAsync, INPROC = async (fp, backend, q, sent) => CX.transcriptFolds(fp, backend, q, sent);   // the fold op in this process (the worker's own function), the walk's own time without the worker's hop
CL.wire({ serverSetting: (k) => (k === 'history.rangeCards' ? true : undefined) });   // the road open (the floor's own reading is the door's)

const CWD = path.join(HOME, 'work');
fs.mkdirSync(CWD, { recursive: true });
const T0 = Date.UTC(2026, 11, 13, 6);
const ts = (n) => new Date(T0 + n * 1000).toISOString();
const uuidOf = (tag, i) => `c1a00000-0000-4000-${tag}-${String(i).padStart(12, '0')}`;
const PH = 'c1a00000-0000-4000-8000-000000000001';   // the live stream's assistant record (its own uuid is not the card's key)
const FILLER = 'x'.repeat(900);

/** one conversation's file: 1 MiB of older records, then the resident (`mib` MiB past the stamp) of turns — a typed prompt and its reply
 *  each; the newest `live` turns are the ones the hub holds with no line (fed below as the live stream feeds them) */
function writeFile(sid, mib, live) {
  const fp = SS.knownPathOf(sid, CWD);
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  const fd = fs.openSync(fp, 'w');
  let bytes = 0, n = 0, stampByte = null;
  const put = (rec) => { const line = JSON.stringify(rec) + '\n'; fs.writeSync(fd, line); bytes += Buffer.byteLength(line); };
  const turn = (i) => {
    put({ type: 'user', uuid: uuidOf('8001', i), timestamp: ts(2 * i), message: { role: 'user', content: `turn ${i}: ${FILLER.slice(0, 200)}` } });
    put({ type: 'assistant', uuid: uuidOf('8002', i), timestamp: ts(2 * i + 1), message: { id: `msg_m${i}`, role: 'assistant', content: [{ type: 'text', text: `reply ${i}: ${FILLER}` }] } });
  };
  while (bytes < 1024 * 1024) turn(n++);
  stampByte = bytes;
  const end = bytes + mib * 1024 * 1024;
  while (bytes < end) turn(n++);
  for (let k = 0; k < live; k++) turn(n++);
  fs.closeSync(fd);
  const st = fs.statSync(fp);
  return { fp, st, stampByte, turns: n, liveFrom: n - live };
}

/** a fresh conversation over that file: its normalizer fed the newest `live` turns as the live stream feeds them (a typed message with
 *  its stamp, the reply) — every card with no line; → the session the door hands placeNamed */
function hubOf(sid, file, live) {
  const mm = createMessageManager('claude', sid, { threadId: sid });
  for (let k = 0; k < live; k++) {
    const i = file.liveFrom + k;
    mm.processLive({ type: 'user', message: { role: 'user', content: `turn ${i}: ${FILLER.slice(0, 200)}` }, msgId: `w-${i}`, timestamp: ts(2 * i), _fromWebui: true });
    mm.processLive({ type: 'frame_stamp', msg_id: `w-${i}`, cli_uuid: uuidOf('8001', i) });
    mm.processLive({ type: 'assistant', uuid: PH, message: { id: `msg_m${i}`, role: 'assistant', content: [{ type: 'text', text: `reply ${i}: ${FILLER}` }] } });
  }
  return { mm, session: { _normalizer: mm, backend: 'claude', backendSessionId: sid, cwd: CWD, clients: new Map(), _normEpoch: 1, _residentStart: { ino: file.st.ino, dev: file.st.dev, byte: file.stampByte } } };
}

const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '—');
console.log(`# the at-need placing's walk — ${os.cpus()[0] ? os.cpus()[0].model : 'a cpu'} ×${os.cpus().length}, node ${process.version}, load ${os.loadavg().map((x) => x.toFixed(2)).join(' ')}, ${new Date().toISOString()}`);
console.log(`# the floor AT_NEED_FLOOR_MS = ${CL.AT_NEED_FLOOR_MS} ms; runs ${RUNS} a cell (each a fresh conversation over the same file)`);
console.log('| past the stamp | file | door: 16 ids, FIRST walk (index built) | door: 16 ids, warm median / max | placed | the same walk in this process, median / max | placed | turn\'s end: 256 keys, warm median / max | placed |');
console.log('|---|---|---|---|---|---|---|---|---|');
let k = 0;
for (const mib of SIZES) {
  const sid = uuidOf('a000', ++k), file = writeFile(sid, mib, 128);
  const door = [], end = [], inproc = [];
  let first = null, placedDoor = null, placedEnd = null, placedIn = null;
  for (let r = 0; r <= RUNS; r++) {
    const { mm, session } = hubOf(sid, file, 8);
    const ids = mm.messages.map((m) => m.id).slice(-16);
    const t = performance.now();
    const ans = await CL.placeNamed(session, ids);
    const ms = performance.now() - t;
    if (r === 0) first = ms; else door.push(ms);
    placedDoor = `${Object.keys((ans && ans.lines) || {}).length}/${ids.length}${ans && ans.said ? ` (${ans.said})` : ''}`;
  }
  CX.transcriptFoldsAsync = INPROC;
  try {
    for (let r = 0; r < RUNS; r++) {
      const { mm, session } = hubOf(sid, file, 8);
      const ids = mm.messages.map((m) => m.id).slice(-16);
      const t = performance.now();
      const ans = await CL.placeNamed(session, ids);
      inproc.push(performance.now() - t);
      placedIn = `${Object.keys((ans && ans.lines) || {}).length}/${ids.length}${ans && ans.said ? ` (${ans.said})` : ''}`;
    }
  } finally { CX.transcriptFoldsAsync = WORKER; }
  await CL.place(hubOf(sid, file, 128).session, { background: true });   // the turn's end is a background look (B-54e3 unit 4): the look lane's own worker builds its index of this file here, unmeasured
  for (let r = 0; r < RUNS; r++) {
    const { mm, session } = hubOf(sid, file, 128);
    const t = performance.now();
    const ans = await CL.place(session, { background: true });
    end.push(performance.now() - t);
    placedEnd = `${(ans && ans.placed) || 0}/${mm.messages.length}${ans && ans.said ? ` (${ans.said})` : ''}`;
  }
  console.log(`| ${mib} MiB | ${(file.st.size / 1048576).toFixed(1)} MiB, ${file.turns} turns | ${f1(first)} ms | ${f1(med(door))} / ${f1(Math.max(...door))} ms | ${placedDoor} | ${f1(med(inproc))} / ${f1(Math.max(...inproc))} ms | ${placedIn} | ${f1(med(end))} / ${f1(Math.max(...end))} ms | ${placedEnd} |`);
  try { fs.rmSync(file.fp, { force: true }); } catch { }
}
console.log('# how read: performance.now() round each await of the door\'s call (placeNamed) and of the turn\'s-end placing (place), in this process;');
console.log('# the walk itself runs in the transcript pool\'s fold worker (its first ask of a file builds the line index there); «in this process»: the');
console.log('# worker\'s own function (transcriptFolds) called here, as test-card-lines does — the walk without the worker\'s hop.');
process.exit(0);
