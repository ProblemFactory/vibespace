#!/usr/bin/env node
// A HUB ACT ON A DEVICE IS NEVER ANONYMOUS (lane device-act-audit, design q-042 §3 D4 + D10, 2026-10-19) — FAST.
//   ① the layer table: every op the client sends and the daemon answers (every action of the action ops) is in exactly
//      one layer; an op without a row is `act` (fail closed) and RED here; CLIENT_ACT_METHODS = the client's act methods
//   ② the summary redaction: a planted token in argv / output / a placed secret / typed keys / a posted text never
//      reaches a line (sizes only)
//   ③ THE ONE SEND POINT through a fake daemon link: one audit line per act op (a write-stream ONE, a stream at its end),
//      none for a read; an act without `by` is refused `act_without_by` and NOTHING is sent; the upgrade = a `code` line
//   ④ the device's own state/acts.log through a REAL local daemon (one line per act, `by` as the hub said it)
//   ⑤ the hub's store: the ring, the filters, a hand-planted secret judged on the way out
//   ⑥ the routes + `vibespace-remote audit`: the owner reads every line; an agent its own only (`human_only` for others')
//   ⑦ the three URGENT For-you items: filed once per event (dedup across a restart), the hub's own daemon never; a new
//      dial address once (IPv4 / IPv6 /64, loopback never, the pre-lane address seeded)
//   ⑦b ROW B-a824 (主开发 r12939) — the Machines alerts through the REAL For-you list (a scratch data folder, the real store writer, the
//      real upgrade watch for a hello): (1) twenty open upgrade notices, then a pairing minted: FILED (RED the release's add: refused
//      by the agent's limit); (2) a second push to one machine: ONE open notice, the newer, in place; its hello below the pushed version
//      settles nothing, at it the notice is settled (RED a copy that files a new item a push); (3) a refusal is never «told» and never
//      seen — filed at the next call; a held list's refusal is filed at the list's read (RED the release's order: seen and «told» first);
//      (4) the release's pile settled once at the load, off the start's turn: of each machine all but the newest, an urgent one never;
//      a second load settles nothing; the newest goes at its machine's hello (RED a copy whose load settles nothing); (5) r12943: the
//      watch's own urgent items (a refused bundle, a first trust) filed past twenty open (RED a copy keeping the agents' limit); every
//      journal line of the two files names a machine by its key, never its name
//      THE FOLLOW (主开发 r12972): (6) the MUST — twenty open items, then a changed host key and a spent pairing word: both FILED (RED copies
//      keeping the agents' limit); (7) the watch's refused bundle the list refused is filed at the next refusal, a held list's at its read (RED: seen at once);
//      (8) the pile by its KEY: two machines of one name keep a notice each (RED grouped by the name); (9) a removed machine's notice goes,
//      through the real hosts.remove (RED a hosts copy without the hook); (10) the stuck item's lines by the key, NOT told when unfiled;
//      the words of a refused alert: not filed by its code, owed to the read only where the read cures it
//   ⑧ the census: every act call in the hub passes `by`; MUTANT hosts.js run-cmd without it ⇒ RED
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// B-a2fc slice C (主开发 r11469 / r11642): the root is minted by scratchDir under /tmp and STAMPED with this run's record; the end is
// armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under that root by its own birth record
// (endDaemonsAndWait), then the root; a leg's own finally still ends its agent first on the ordinary road
const tmp = scratchDir('device-acts');
process.on('exit', () => { try { endDaemonsAndWait(tmp); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
const DA = require('../src/device-acts.js');
const DAU = require('../src/device-audit.js');
const ALERTS = require('../src/server/device-alerts.js');
const { DeviceManager } = require('../src/agentd/client.js');
const { censusActCalls, censusHubNamed, HUB_NAMED } = await import('./device-acts-census.mjs');

let pass = 0, fail = 0;
const ok = (c, m, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (e !== undefined ? '\n    ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// planted secrets are BUILT at run time (split inside the vendor prefix) — a literal token shape in the tree reds the secret scan
const GH = ['gh', 'p_'].join('') + 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8';

console.log('— ① the layer table');
{
  const client = read('src/agentd/client.js'), daemon = read('src/agentd/agentd.js');
  const sentOps = [...new Set([...client.matchAll(/\bop: '([a-z][a-z-]*)'/g)].map((m) => m[1]))];
  const handled = [...new Set([...daemon.matchAll(/msg\.op === '([a-z][a-z-]*)'/g)].map((m) => m[1]))];
  const plain = [...new Set([...sentOps, ...handled])].filter((op) => !DA.ACTION_OPS.includes(op));
  const unlayered = (ops) => ops.filter((op) => !Object.prototype.hasOwnProperty.call(DA.TABLE, op === 'tcp-connect' ? 'tcp-connect' : op));
  ok(sentOps.length >= 40 && handled.length >= 45 && unlayered(plain).length === 0, `${plain.length} ops (client sends ${sentOps.length}, the daemon answers ${handled.length}), each a row`, unlayered(plain));
  ok(DA.TABLE['tcp-connect'] === 'act' && DA.TABLE['tcp-connect:loopback'] === 'read' && DA.layerOf({ op: 'tcp-connect', port: 5900 }) === 'read' && DA.layerOf({ op: 'tcp-connect', port: 22, host: '10.0.0.2' }) === 'act' && DA.layerOf({ op: 'tcp-connect', port: 1, host: '127.0.0.1' }) === 'read', 'tcp-connect: the loopback is a read, another host an act');
  // every action of the action ops
  const MIC_ACTS = ['facts', 'default']; // lane stream-mic-road: the `stream-mic` op's actions (agentd's `msg.action === 'default'`, else facts)
  const fsActs = [...new Set([...daemon.matchAll(/msg\.action === '([a-z-]+)'/g), ...client.matchAll(/action: '([a-z-]+)'/g)].map((m) => m[1]))].filter((a) => !MIC_ACTS.includes(a));
  const dfs = [...(read('src/design-fs.js').split('const ACTIONS = Object.freeze({')[1] || '').split('});')[0].matchAll(/(?:^|[{,])\s*'?([a-z][a-z-]*)'?:/g)].map((m) => m[1]);
  const dsv = require('../src/desktop-serve.js').DESKTOP_SERVE_OPS, bsv = require('../src/browser-serve.js').BROWSER_SERVE_OPS;
  const miss = [...fsActs.map((a) => 'fs-op:' + a), ...dfs.map((a) => 'design-fs:' + a), ...dsv.map((a) => 'desktop-serve:' + a), ...bsv.map((a) => 'browser-serve:' + a), ...MIC_ACTS.map((a) => 'stream-mic:' + a)].filter((k) => !Object.prototype.hasOwnProperty.call(DA.TABLE, k));
  ok(fsActs.length >= 12 && dfs.length >= 4 && dsv.length >= 15 && bsv.length >= 6 && miss.length === 0 && DA.layerOf({ op: 'stream-mic', action: 'facts' }) === 'read' && DA.layerOf({ op: 'stream-mic', action: 'default' }) === 'act' && DA.layerOf({ op: 'stream-mic' }) === 'act', `every action of fs-op (${fsActs.length}), design-fs (${dfs.length}), desktop-serve (${dsv.length}), browser-serve (${bsv.length}), stream-mic (${MIC_ACTS.length}: facts a read, default an act, none named = act) is a row`, miss);
  ok(verdictOf(Object.values(DA.TABLE).every((l) => DA.LAYERS.includes(l))), `every row's layer is one of ${DA.LAYERS.join(' / ')}`);
  const tableSrc = read('src/device-acts.js').split('const TABLE = Object.freeze({')[1].split('\n});')[0];
  const keys = [...tableSrc.matchAll(/'([a-z][a-z:-]*)': '(read|session|act|code)'/g)].map((m) => m[1]);
  const dup = keys.filter((k, i) => keys.indexOf(k) !== i);
  ok(keys.length === Object.keys(DA.TABLE).length && dup.length === 0, `${keys.length} rows, each key once (a duplicate key would silently re-layer an op)`, dup);
  ok(DA.layerOf({ op: 'brand-new-op' }) === 'act' && gateOf(DA.needsBy({ op: 'brand-new-op' })) && DA.layerOf({ op: 'fs-op', action: 'shred' }) === 'act', 'an op (or an action) without a row is an act — fail closed: it needs a by and is audited');
  const mutant = client.replace("op: 'serve-socks', by", "op: 'serve-socks-again', by");
  const mOps = [...new Set([...mutant.matchAll(/\bop: '([a-z][a-z-]*)'/g)].map((m) => m[1]))];
  ok(mutant !== client && unlayered(mOps.filter((o) => !DA.ACTION_OPS.includes(o))).join() === 'serve-socks-again', 'MUTANT: a client op with no row ⇒ RED (named)');
  // CLIENT_ACT_METHODS = the methods whose body can send an act / code op
  const methods = {};
  const re = /^ {2}(?:async )?([a-zA-Z_]\w*)\(([^)]*)\) \{/gm;
  const heads = [...client.matchAll(re)];
  heads.forEach((h, i) => { methods[h[1]] = client.slice(h.index, i + 1 < heads.length ? heads[i + 1].index : client.length); });
  const canAct = (body) => {
    // an act send that names its OWN subject (`by: <x> || 'system:…'` — a re-arm re-pinning in the name of who pinned) is
    // not the caller's to name: only a send whose `by` is the caller's makes the method a census method
    for (const m of body.matchAll(/\{\s*op: '([a-z-]+)'(?:[^}]*?\baction(?:: (?:'([a-z-]+)'|(\w+))|(?=([,\s}]))))?[^}]*\}/g)) {
      const op = m[1];
      if (/\bby: [^,}]*\|\| '(?:system|agent|human|job):/.test(m[0])) continue;
      if (op === 'tcp-connect') return true;
      if (DA.ACTION_OPS.includes(op)) { if (m[2] ? DA.needsBy({ op, action: m[2] }) : (m[3] || m[4]) ? Object.keys(DA.TABLE).some((k) => k.startsWith(op + ':') && ['act', 'code'].includes(DA.TABLE[k])) : false) return true; }
      else if (DA.needsBy({ op })) return true;
    }
    for (const m of body.matchAll(/_fsPortable\(\{ action: '([a-z-]+)'/g)) if (DA.needsBy({ op: 'fs-op', action: m[1] })) return true;
    return false;
  };
  const derived = Object.keys(methods).filter((n) => !n.startsWith('_') && canAct(methods[n])).sort();
  ok(derived.join(' ') === [...DA.CLIENT_ACT_METHODS].sort().join(' '), `CLIENT_ACT_METHODS (${DA.CLIENT_ACT_METHODS.length}) = the client's methods that can send an act / code op`, { derived, listed: [...DA.CLIENT_ACT_METHODS].sort() });
}

console.log('— ② the summary redaction (sizes, never bytes)');
{
  const TOK = GH;
  const SK = 'sk-ant-api03-' + 'x'.repeat(40);
  const lines = [
    DA.lineOf({ at: 1, payload: { op: 'run-cmd', cmd: 'sh', args: ['-c', `curl -H "Authorization: Bearer ${TOK}" https://api.github.com`], env: { GITHUB_TOKEN: TOK } }, by: 'agent:claude:c1', ok: true, outHead: DA.outHeadOf({ stdout: `GITHUB_TOKEN=${TOK}\nANTHROPIC_API_KEY=${SK}\n` }) }),
    DA.lineOf({ at: 1, payload: { op: 'run-cmd', shell: `export TOKEN=${TOK}; echo ${SK}` }, by: 'system:x' }),
    DA.lineOf({ at: 1, payload: { op: 'place-secret', path: '/home/u/.vibespace/bin/.tok-1', data: Buffer.from('vsst_' + TOK).toString('base64') }, by: 'system:spawn' }),
    DA.lineOf({ at: 1, payload: { op: 'fs-op', action: 'write', path: '/home/u/state/dial.json', data64: Buffer.from(JSON.stringify({ token: TOK })).toString('base64') }, by: 'human:abc' }),
    DA.lineOf({ at: 1, payload: { op: 'input-events', events: [{ t: 'text', text: 'hunter2-password' }, { t: 'key', code: 'KeyA' }, { t: 'move', x: 1, y: 2 }] }, by: 'agent:claude:c1' }),
    DA.lineOf({ at: 1, payload: { op: 'peer-post', cid: 'c2', text: `here is the key ${SK}` }, by: 'agent:claude:c1' }),
    DA.lineOf({ at: 1, payload: { op: 'desktop-serve', action: 'app-fetch', params: { url: `https://x.example/a.AppImage?token=${TOK}` } }, by: 'agent:claude:c1' }),
  ];
  const all = JSON.stringify(lines);
  ok(!all.includes(TOK) && !all.includes(SK) && !all.includes('hunter2') && !all.includes(Buffer.from('vsst_' + TOK).toString('base64')), 'a planted token in argv / a shell line / output / a placed secret / a written file / typed keys / a posted text / a URL never reaches a line', all.slice(0, 600));
  ok(gateOf(lines[2].summary.includes('B')) && gateOf(/\d+ B/.test(lines[3].summary)) && gateOf(/3 input event/.test(lines[4].summary)) && verdictOf(/\d+ chars/.test(lines[5].summary)), 'their SIZES are said (bytes, events, characters)', lines.map((l) => l.summary));
  ok(lines[0].summary.length <= DA.SUMMARY_MAX && Buffer.byteLength(lines[0].outHead) <= DA.OUT_HEAD_BYTES + 3 && verdictOf(lines[0].outHead.includes('«redacted»')), `bounded: summary ≤ ${DA.SUMMARY_MAX} chars, output head ≤ ${DA.OUT_HEAD_BYTES} B, redacted`, lines[0]);
  const big = DA.lineOf({ at: 1, payload: { op: 'run-cmd', cmd: 'sh', args: ['-c', 'x'.repeat(10000) + '\u202e\u0000'] }, by: 'system:x', outHead: DA.outHeadOf({ stdout: 'é'.repeat(500) }) });
  ok(big.summary.length <= DA.SUMMARY_MAX && !/[\u202e\u0000]/.test(big.summary) && Buffer.byteLength(big.outHead) <= DA.OUT_HEAD_BYTES + 3 && !big.outHead.includes('�'), 'a huge argv is cut, hidden characters folded, a multi-byte head never cut mid-character');
  ok(gateOf(DA.validBy('human:abc123def456')) && gateOf(DA.validBy('agent:claude:6f1e-22')) && gateOf(DA.validBy('system:usage-harvest')) && !DA.validBy('root') && !DA.validBy('agent:') && !DA.validBy('human:x y') && !DA.validBy(null), 'by: human / agent / job / system + an id (nothing else)');
}

console.log('— ③ THE ONE SEND POINT (a fake daemon link)');
const CAPS = ['program-act', 'run-shell', 'fs-portable', 'fs-write-stream', 'place-secret', 'input-events', 'desktop-serve', 'app-install', 'browser-serve', 'design-fs', 'peer-post', 'pool-orders', 'settings-open', 'window-pin', 'proc-list', 'sysinfo', 'display-facts', 'desktop-grab', 'desktop-input', 'stream-mic', 'settings-merge', 'left-behind-end']; // int315: + lane desktop-handover's two; lane stream-mic-road
function fakeDm() {
  const lines = [], sent = [], logs = [];
  const dm = new DeviceManager({ dataDir: tmp, bundlePath: path.join(tmp, 'no-bundle.js'), version: '0', log: (...a) => logs.push(a.join(' ')), onAct: (l) => lines.push(l) });
  const conn = { nextId: 1, nextChan: 1, pending: new Map(), sessions: new Map(), info: { capabilities: CAPS, platform: 'linux', posixShells: ['sh'], daemonVersion: '0' } };
  const answer = (m, extra) => { const r = conn.pending.get(m.id); if (r) { conn.pending.delete(m.id); r({ id: m.id, ...extra }); } };
  conn.mux = {
    control: (m) => {
      sent.push(m);
      setImmediate(() => {
        if (m.op === 'run-stream') { answer(m, {}); const h = conn.sessions.get(m.chan); const b = Buffer.from(`streamed GITHUB_${'TOK' + 'EN'}=${GH}\n`); h.onData(b); h.onExitMsg({ code: 3, sent: b.length }); return; }
        if (m.op === 'run-cmd') return answer(m, { code: 0, stdout: 'hi\n', stderr: '' });
        if (m.op === 'serve-socks' || m.op === 'serve-folder') return answer(m, { port: 4242 });
        if (m.op === 'fs-op' && m.action === 'write-stream') return answer(m, m.step === 'end' ? { size: 5, sha256: 'x' } : { ok: true });
        if (m.op === 'fs-op' && m.action === 'stat') return answer(m, { stat: { size: 1 } });
        if (m.op === 'place-secret') return answer(m, { path: m.path });
        return answer(m, { ok: true, result: { ok: true } });
      });
    },
    data: () => true, closeChan: () => { },
  };
  dm.connect = async () => conn; dm._conn = conn;
  return { dm, lines, sent, logs, conn };
}
{
  const BY = 'system:test-device-acts';
  const acts = [
    ['runCmd', (dm) => dm.runCmd('sh', ['-c', 'echo hi'], { by: BY }), 'run-cmd'],
    ['runShell', (dm) => dm.runShell('echo hi', { by: BY }), 'run-cmd'],
    ['runStream', (dm) => dm.runStream('sh', ['-c', 'x'], { by: BY }), 'run-stream'],
    ['fsWrite', (dm) => dm.fsWrite('/t/a', Buffer.from('xyz'), { by: BY }), 'fs-op:write'],
    ['fsRename', (dm) => dm.fsRename('/t/a', '/t/b', { by: BY }), 'fs-op:rename'],
    ['fsMkdir', (dm) => dm.fsMkdir('/t/d', { by: BY }), 'fs-op:mkdir'],
    ['fsRm', (dm) => dm.fsRm('/t/d', true, { by: BY }), 'fs-op:rm'],
    ['fsCopy', (dm) => dm.fsCopy('/t/a', '/t/c', { by: BY }), 'fs-op:copy'],
    ['fsMove', (dm) => dm.fsMove('/t/a', '/t/m', { by: BY }), 'fs-op:move'],
    ['fsWriteStream', (dm) => dm.fsWriteStream('/t/s', { source: Readable.from([Buffer.from('hello')]), size: 5, by: BY }), 'fs-op:write-stream'],
    ['placeSecret', (dm) => dm.placeSecret('/t/.tok', Buffer.from('vsst_x'), { by: BY }), 'place-secret'],
    ['inputEvents', (dm) => dm.inputEvents([{ t: 'key', code: 'KeyA' }], { by: BY }), 'input-events'],
    ['tcpForward (a LAN host)', (dm) => dm.tcpForward(22, '10.0.0.2', { by: BY }), 'tcp-connect'],
    ['serveSocks', (dm) => dm.serveSocks({ by: BY }), 'serve-socks'],
    ['serveFolder', (dm) => dm.serveFolder('/t', { by: BY }), 'serve-folder'],
    ['desktopServe app-install', (dm) => dm.desktopServe('app-install', { kind: 'registered', name: 'x' }, { by: BY }), 'desktop-serve:app-install'],
    ['browserServe start', (dm) => dm.browserServe('start', { profileId: 'p1' }, { by: BY }), 'browser-serve:start'],
    ['designFs write-user', (dm) => dm.designFs('write-user', { dir: '/d', text: '{}' }, { by: BY }), 'design-fs:write-user'],
    ['peerPost', (dm) => dm.peerPost({ cid: 'c2', text: 'hello', by: BY }), 'peer-post'],
    ['poolOrders', (dm) => dm.poolOrders({ clearPool: 'p' }, null, { by: BY }), 'pool-orders'],
    ['settingsOpen', (dm) => dm.settingsOpen('accessibility', { by: BY }), 'settings-open'],
    ['windowPin', (dm) => dm.windowPin('w1', true, { by: BY }), 'window-pin'],
    ['desktopGrab', (dm) => dm.desktopGrab('s1', { by: BY }), 'desktop-grab'], // int315: lane desktop-handover's two acts (.313)
    ['desktopInput', (dm) => dm.desktopInput('s1', [{ t: 'kd', c: 'KeyA' }], { by: BY }), 'desktop-input'],
    ['streamMic default', (dm) => dm.streamMic({ action: 'default', to: 'virtual', by: BY }), 'stream-mic:default'], // lane stream-mic-road: 「设为默认麦克风」
    ['programAct', (dm) => dm.programAct('start', { program: 'codex', act: 'update' }, { by: BY }), 'program-act:start'],   // row B-6631: an agent program made new there
    ['settingsMerge', (dm) => dm.settingsMerge({ sid: 's1', cwd: '/t', ownFile: 'x.json', layer: { apiKeyHelper: '' }, by: BY }), 'settings-merge'], // B-e7c0: the person's settings file merged on the device
    ['leftBehindEnd', (dm) => dm.leftBehindEnd({ mark: 'CLAUDE_WEBUI_SESSION_ID=s1', rows: [{ pid: 4242, start: 1, comm: 'node' }], sid: 's1', by: BY }), 'left-behind-end'], // B-69a7 (b)
  ];
  const bad = [];
  for (const [name, fn, op] of acts) {
    const { dm, lines } = fakeDm();
    try { await fn(dm); } catch (e) { bad.push(`${name}: threw ${e.message}`); continue; }
    await sleep(5);
    if (lines.length !== 1 || lines[0].op !== op || lines[0].by !== BY || lines[0].ok !== (op === 'run-stream' ? false : true)) bad.push(`${name}: ${JSON.stringify(lines)}`);
  }
  ok(bad.length === 0 && acts.length === DA.CLIENT_ACT_METHODS.length, `${acts.length} act methods (= CLIENT_ACT_METHODS): each call = ONE audit line with its op, its by and the verdict (a write-stream's three requests = one line)`, bad);
  {
    const { dm, lines } = fakeDm();
    await dm.runStream('sh', ['-c', 'x'], { by: BY });
    ok(lines.length === 1 && lines[0].code === 3 && lines[0].ok === false && verdictOf(/streamed GITHUB_TOKEN=«redacted»/.test(lines[0].outHead)), 'a stream is ONE line at its END: the exit code, the first bytes (redacted)', lines);
  }
  const reads = [
    ['fsStat', (dm) => dm.fsStat('/')], ['sysinfo', (dm) => dm.sysinfo()], ['tcpForward (its loopback)', (dm) => dm.tcpForward(5900)],
    ['desktopServe status', (dm) => dm.desktopServe('status', {})], ['browserServe status', (dm) => dm.browserServe('status', {})], ['designFs read', (dm) => dm.designFs('read', { dir: '/d' })],
    ['streamMic facts', (dm) => dm.streamMic({ prepare: true })], // lane stream-mic-road: its facts (a Mac stages its plug-in) — a read
  ];
  const rbad = [];
  for (const [name, fn] of reads) { const { dm, lines } = fakeDm(); try { await fn(dm); } catch (e) { rbad.push(`${name}: ${e.message}`); } await sleep(2); if (lines.length) rbad.push(`${name}: ${JSON.stringify(lines)}`); }
  ok(rbad.length === 0, `${reads.length} reads: no by needed, no line`, rbad);
  // an act WITHOUT a by: refused in-process, said, NEVER sent
  const nb = [];
  for (const [name, fn] of [['runCmd', (dm) => dm.runCmd('sh', ['-c', 'rm -rf ~'])], ['fsWrite', (dm) => dm.fsWrite('/t/x', 'y')], ['placeSecret', (dm) => dm.placeSecret('/t/k', 'v')], ['tcpForward', (dm) => dm.tcpForward(22, '10.0.0.9')], ['fsWriteStream', (dm) => dm.fsWriteStream('/t/s', { source: Readable.from([Buffer.from('a')]), size: 1 })], ['runStream', (dm) => dm.runStream('sh', ['-c', 'x'])], ['by: "root"', (dm) => dm.runCmd('sh', [], { by: 'root' })]]) {
    const { dm, lines, sent, logs } = fakeDm();
    let code = null; try { await fn(dm); } catch (e) { code = e.code; }
    const sentActs = sent.filter((m) => DA.needsBy(m));
    if (code !== 'act_without_by' || sentActs.length || lines.length !== 1 || lines[0].code !== 'act_without_by' || lines[0].by !== null || !logs.some((l) => /REFUSED/.test(l))) nb.push(`${name}: code ${code} sent ${JSON.stringify(sentActs)} lines ${JSON.stringify(lines)}`);
  }
  ok(nb.length === 0, 'an act without a (valid) by: refused act_without_by in-process, one line + a journal line, NOTHING sent to the device', nb);
  // the upgrade = the code layer's one send
  {
    const { dm, lines, sent } = fakeDm();
    const bundle = path.join(tmp, 'bundle.js'); fs.writeFileSync(bundle, '// a bundle\n');
    dm._bundlePath = bundle;
    const mux = { onControl: () => { }, control: (m) => { sent.push(m); if (m.op === 'upgrade') setImmediate(() => mux.onControl({ op: 'upgrade-done' })); }, data: () => true };
    await dm._upgrade(mux, { from: '2.369.311' });
    ok(sent.length === 1 && sent[0].by === 'system:device-upgrade' && lines.length === 1 && lines[0].layer === 'code' && lines[0].op === 'upgrade' && gateOf(/2\.369\.311 →/.test(lines[0].summary)) && lines[0].ok === true, 'an agent upgrade carries its by (the version-drift rule) and is ONE code line (from → to, the size)', { sent, lines });
  }
}

// B-cef0 U1 — THE THREE-TOUCH's client half: settings-open's `reveal: 'helper'` goes ONLY to an agent that lists `settings-reveal`; an older
// one is asked for the pane alone and the answer says the Finder half was not asked (agent_too_old, its version). RED CONTROL: the same
// call to an agent that lists it sends the field — the gate is what decides. The act's words name the Finder half.
{
  const BY = 'system:test-device-acts';
  const old = fakeDm(); const ro = await old.dm.settingsOpen('screen', { by: BY, reveal: 'helper' }); await sleep(5);
  const neu = fakeDm(); neu.conn.info.capabilities = [...CAPS, 'settings-reveal']; const rn = await neu.dm.settingsOpen('screen', { by: BY, reveal: 'helper' }); await sleep(5);
  const so = old.sent.find((m) => m.op === 'settings-open'), sn = neu.sent.find((m) => m.op === 'settings-open');
  ok(!!so && !Object.prototype.hasOwnProperty.call(so, 'reveal') && !!ro && !!ro.reveal && ro.reveal.code === 'agent_too_old' && ro.reveal.have === '0' && DA.summaryOf(so) === 'Settings → screen',
    'B-cef0 U1: an agent that does not list settings-reveal is NEVER asked for the Finder half — the pane alone, and the answer says so (agent_too_old, its version)', { so, ro });
  ok(!!sn && sn.reveal === 'helper' && !!rn && !rn.reveal && DA.summaryOf(sn) === 'Settings → screen + the screen helper in Finder' && neu.lines.length === 1 && neu.lines[0].op === 'settings-open',
    'B-cef0 U1 RED CONTROL: the agent that lists settings-reveal IS asked (the field sent) — the gate decides; its act line says «+ the screen helper in Finder»', { sn, rn, line: neu.lines[0] });
}
console.log('— ④ the device\'s own state/acts.log (a REAL local daemon)');
{
  const root = path.join(tmp, 'agentd');
  process.env.VIBESPACE_AGENTD_ROOT = root;
  process.env.VIBESPACE_NODE_MODULES = path.join(REPO, 'node_modules');
  const bundle = path.join(tmp, 'agentd.js');
  require('esbuild').buildSync({ entryPoints: [path.join(REPO, 'src/agentd/agentd.js')], bundle: true, platform: 'node', outfile: bundle, logLevel: 'silent', external: ['node-pty'] });
  const lines = [];
  const dm = new DeviceManager({ dataDir: path.join(tmp, 'data'), bundlePath: bundle, version: require('../package.json').version, log: () => { }, onAct: (l) => lines.push(l) });
  fs.mkdirSync(path.join(tmp, 'data'), { recursive: true });
  try {
    dm.installLocal();
    await dm.connect();
    const r = await dm.runCmd('sh', ['-c', 'echo device-acts-ok'], { by: 'system:test-device-acts' });
    await dm.fsStat('/');
    let refused = null; try { await dm.runCmd('sh', ['-c', 'echo never']); } catch (e) { refused = e.code; }
    const log = path.join(root, 'state', 'acts.log');
    let text = '';
    for (let i = 0; i < 100 && !text.includes('run-cmd'); i++) { await sleep(20); try { text = fs.readFileSync(log, 'utf8'); } catch { } }
    const got = text.split('\n').filter(Boolean).map((l) => JSON.parse(l));
    ok(gateOf(String(r.stdout).includes('device-acts-ok')) && refused === 'act_without_by', 'the act ran on the daemon; the one without a by never left the hub');
    ok(got.length === 1 && got[0].op === 'run-cmd' && got[0].by === 'system:test-device-acts' && got[0].layer === 'act' && gateOf(/echo device-acts-ok/.test(got[0].summary)) && !('outHead' in got[0]), 'the DEVICE wrote ONE line in its own state/acts.log: op, layer, by as the hub said it, the summary (the read wrote none)', text);
    ok((fs.statSync(log).mode & 0o777) === 0o600, 'acts.log is 0600');
    ok(lines.length === 2 && lines[0].ok === true && lines[0].code === 0 && lines[1].code === 'act_without_by' && lines[1].by === null, 'and the hub\'s lines: the act (exit 0) + the refusal (named, by nobody)', lines);
    ok(gateOf(/ACTS_LOG_MAX = 2 \* 1024 \* 1024/.test(read('src/agentd/agentd.js'))) && verdictOf(/rename\(ACTS_LOG, ACTS_LOG \+ '\.1'\)/.test(read('src/agentd/agentd.js'))), 'the device\'s log is a ring of two files at 2 MiB (acts.log → acts.log.1)');
    // 主开发 r13014 A2: THE AGENT SAYS WHAT IT LEFT OUT, ON THE ROAD IT REALLY RUNS — a folder holding a pipe copied through this daemon's
    // fs-op door (the act on its pool's WORKER thread): the answer carries the count, and the agent's own journal (state/agentd.log) holds ONE
    // line by its code and that count (no name), written on the main thread; the acts hold no journal call (the inline road never says it
    // twice). Its red (the line inside the act): never written — the worker has neither the journal's file nor its path — named, not built
    {
      const src = path.join(tmp, 'a2-tree'), dest = path.join(tmp, 'a2-copy'), pipe = path.join(src, 'in', 'p'); fs.mkdirSync(path.join(src, 'in'), { recursive: true }); fs.writeFileSync(path.join(src, 'in', 'x'), 'x');
      if (require('node:child_process').spawnSync('mkfifo', [pipe], { stdio: 'ignore' }).status !== 0) console.log('  - SKIP — NOT FORMED: r13014 A2 a pipe inside a folder: mkfifo could not make a pipe here');
      else {
        const ans = await dm.fsCopy(src, dest, { by: 'system:test-device-acts' }), jl = path.join(root, 'state', 'agentd.log'); let said = [];
        for (let i = 0; i < 100 && said.length === 0; i++) { await sleep(20); try { said = fs.readFileSync(jl, 'utf8').split('\n').filter((l) => /\[fs\] ESPECIAL/.test(l)); } catch { } }
        const AG = read('src/agentd/agentd.js');
        ok(ans != null && ans.leftOut === 1 && said.length === 1 && / a copy left out 1 item\(s\) of a kind it does not copy$/.test(said[0]) && !said[0].includes(src) && fs.existsSync(path.join(dest, 'in', 'x')) && (AG.match(/\[fs\] ESPECIAL/g) || []).length === 1,
          `r13014 A2: a folder holding a pipe copied through the daemon's fs-op door (the act on its worker thread) — the answer's count ${ans && ans.leftOut}; the agent's journal «${String(said[0] || 'nothing').replace(/^\S+ /, '')}» (${said.length} line(s), no name); the journal call once in the file, in the fs-op handler`, { ans, said });
      }
    }
  } catch (e) { ok(false, 'the local daemon leg ran', e && e.stack); }
  finally { try { dm.stop(); } catch { } endDaemonsAndWait(root); }
}

console.log('— ⑤ the hub\'s store (data/device-audit.jsonl)');
{
  const dir = path.join(tmp, 'store');
  let bc = [];
  const st = DAU.create({ dataDir: dir, maxBytes: 64 * 1024, onLine: (r) => bc.push(r) });
  for (let i = 0; i < 400; i++) st.append(DA.lineOf({ at: 1000 + i, hostId: i % 2 ? 'h1' : 'h2', payload: { op: 'run-cmd', cmd: 'echo', args: ['x'.repeat(200), String(i)] }, by: i % 3 ? 'system:x' : 'agent:claude:c1', ok: true, ms: 1 }));
  ok(verdictOf(await st.whenWritten()), 'B-48a4: the 400 lines are on disk once the one appender says so (queued for the store writer\'s thread, never written on the main loop)');
  const size = fs.statSync(path.join(dir, DAU.AUDIT_FILE)).size, size1 = fs.statSync(path.join(dir, DAU.AUDIT_FILE + '.1')).size;
  ok(size <= 64 * 1024 && size1 <= 64 * 1024 && bc.length === 400 && verdictOf(bc.every((r) => /^[0-9a-f]{12}$/.test(r.id))), `a ring of two files at the bound (${size} + ${size1} B), every line broadcast with its own id`);
  const t1 = st.tail({ hostId: 'h1', limit: 10 });
  ok(t1.length === 10 && gateOf(t1.every((r) => r.hostId === 'h1')) && t1[0].at > t1[9].at, 'tail: one machine, newest first');
  const t2 = st.tail({ bys: ['agent:claude:c1'], limit: 500 });
  ok(t2.length > 0 && verdictOf(t2.every((r) => r.by === 'agent:claude:c1')), 'tail: by a list of subjects (an agent\'s own)');
  ok(gateOf(st.tail({ kind: 'system', limit: 5 }).every((r) => r.by.startsWith('system:'))) && st.tail({ since: 1395, limit: 50 }).length === 5, 'tail: by kind, since');
  ok(st.tail({ bys: [] }).length === 0 && st.tail({ bys: ['root'] }).length === 0, 'an empty / invalid subject list reads nothing (never everything)');
  fs.appendFileSync(path.join(dir, DAU.AUDIT_FILE), JSON.stringify({ at: 99999, hostId: 'h9', op: 'run-cmd', layer: 'act', by: 'system:x', summary: `cat ${'TOK' + 'EN'}=${GH}`, outHead: `${'PASS' + 'WORD'}=hunter2\u202e` }) + '\n');
  const h9 = st.tail({ hostId: 'h9' });
  ok(h9.length === 1 && !JSON.stringify(h9).includes('ghp_A1b2') && !JSON.stringify(h9).includes('hunter2') && !h9[0].outHead.includes('\u202e'), 'a hand-planted line on disk is judged on the way out (re-redacted, folded)', h9);
  ok(DAU.durationMs('15m') === 900000 && DAU.durationMs('2h') === 7200000 && DAU.durationMs('3d') === 259200000 && DAU.durationMs('90s') === 90000 && DAU.durationMs('soon') === null, 'durations: 90s / 15m / 2h / 3d');
  const a = DAU.byOfReq({ headers: { cookie: ['vs_', 'tok', 'en='].join('') + 'abcdef0123456789' } }), b = DAU.byOfReq({ headers: {} });
  ok(gateOf(/^human:[0-9a-f]{12}$/.test(a)) && !a.includes('abcdef0123') && b === 'human:local' && verdictOf(DA.validBy(a)), 'a cookie request\'s subject = a 12-hex handle of its sign-in (never the cookie); no cookie = human:local');
}

console.log('— ⑥ the routes + vibespace-remote audit');
{
  const express = require('express');
  const { HostManager } = require('../src/hosts.js');
  const dataDir = path.join(tmp, 'rdata'); fs.mkdirSync(dataDir, { recursive: true });
  const hosts = new HostManager({ dataDir });
  hosts.setDialToken('mac1', 'x'.repeat(64));
  const hid = hosts.findByDeviceId('mac1').id;
  const app = express();
  const activeSessions = new Map([['w1', { agentToken: 'vsst_testtoken1', backend: 'claude', claudeSessionId: 'c1', name: 's1' }], ['w2', { agentToken: 'vsst_testtoken2', backend: 'claude', claudeSessionId: 'c2', name: 's2' }]]);
  const bc = [];
  require('../src/server/exit-routes.js').create({ app, rootDir: REPO, AGENT_BIN_DIR: path.join(REPO, 'data/bin'), activeSessions, auth: null, wss: { clients: new Set() }, WS_OPEN: 1, bcastAll: (m) => bc.push(m), integrationEnabled: () => true, unpairDialDevice: () => { }, hosts, getExitProxy: () => null, getMounts: () => null, getPortForwards: () => null });
  const server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const now = Date.now();
  hosts.noteAct(hid, DA.lineOf({ at: now - 5000, payload: { op: 'run-cmd', cmd: 'uname' }, by: 'agent:claude:c1', ok: true, ms: 3 }));
  hosts.noteAct(hid, DA.lineOf({ at: now - 4000, payload: { op: 'place-secret', path: '/x/.tok', data: 'eHh4' }, by: 'agent:claude:c2', ok: true }));
  hosts.noteAct(hid, DA.lineOf({ at: now - 3000, payload: { op: 'fs-op', action: 'write', path: '/x/f', data64: 'eA==' }, by: 'human:abcabcabcabc', ok: true }));
  hosts.noteAct(hid, DA.lineOf({ at: now - 7 * 86400000, payload: { op: 'run-cmd', cmd: 'old' }, by: 'agent:claude:c1', ok: true }));
  ok(bc.filter((m) => m.type === 'device-audit').length === 4 && bc[0].line.machine === 'mac1', 'every stored line is broadcast (the card patches in place), named by the machine');
  const own = await (await fetch(`${base}/api/hosts/${hid}/device-acts`)).json();
  ok(gateOf(Array.isArray(own.acts)) && own.acts.length === 4 && own.machine.id === hid, 'the owner (cookie) reads every line of the machine', own);
  const kindH = await (await fetch(`${base}/api/hosts/${hid}/device-acts?kind=human`)).json();
  ok(kindH.acts.length === 1 && kindH.acts[0].by === 'human:abcabcabcabc', 'filtered by who asked (people)');
  const agentHit = await fetch(`${base}/api/hosts/${hid}/device-acts`, { headers: { Authorization: 'Bearer vsst_testtoken1' } });
  ok(agentHit.status === 403 && (await agentHit.json()).code === 'human_only', 'an agent token on the owner\'s list ⇒ 403 human_only');
  const cli = (args, token = 'vsst_testtoken1') => new Promise((r) => execFile(process.execPath, [path.join(REPO, 'data/bin/vibespace-remote'), ...args], { env: { PATH: process.env.PATH, VIBESPACE_API: base, VIBESPACE_SESSION_TOKEN: token } }, (e, so, se) => r({ code: e ? e.code : 0, out: String(so), err: String(se) })));
  const c1 = await cli(['audit']);
  ok(c1.code === 0 && gateOf(/uname/.test(c1.out)) && gateOf(/old/.test(c1.out)) && !/\.tok/.test(c1.out) && !/\/x\/f/.test(c1.out) && verdictOf(/by agent:claude:c1/.test(c1.out)), 'vibespace-remote audit: THIS conversation\'s own acts only', c1);
  const c2 = await cli(['audit', '--since', '1h', '--machine', 'mac1']);
  ok(c2.code === 0 && gateOf(/uname/.test(c2.out)) && !/old/.test(c2.out), '--since 1h --machine mac1', c2);
  const c3 = await cli(['audit', '--by', 'agent:claude:c2']);
  ok(c3.code === 3 && verdictOf(/only the user reads/.test(c3.err)), 'another conversation\'s acts ⇒ human_only (exit 3), nothing listed', c3);
  const c4 = await cli(['audit', '--by', 'human:abcabcabcabc']);
  ok(c4.code === 3, 'a person\'s acts ⇒ human_only (exit 3)', c4);
  const c5 = await cli(['audit'], 'vsst_testtoken2');
  ok(c5.code === 0 && gateOf(/\.tok/.test(c5.out)) && !/uname/.test(c5.out), 'the other conversation reads ITS own (the placed secret: path + size, never the bytes)', c5);
  const c6 = await cli(['audit', '--machine', 'nope']);
  ok(c6.code === 1 && verdictOf(/no machine/.test(c6.err)), 'an unknown machine is said', c6);
  const c7 = await cli(['audit', '--since', 'soon']);
  ok(c7.code === 1 && verdictOf(/duration/.test(c7.err)), 'a bad --since is said', c7);
  const c8 = await cli([]);
  ok(c8.code === 2 && verdictOf(/vibespace-remote audit/.test(c8.out)), 'no verb ⇒ the usage (exit 2)', c8);
  server.close();
}

console.log('— ⑦ the three URGENT For-you items');
{
  const dir = path.join(tmp, 'alerts'); fs.mkdirSync(dir, { recursive: true });
  const filed = [];
  const userTodos = { add: (k, o) => { filed.push({ k, ...o }); return { id: 'i' + filed.length, text: o.text }; } };
  const alLines = [];
  const al = ALERTS.create({ userTodos, dataDir: dir, log: (l) => alLines.push(String(l)) });
  const p1 = al.file('pairing-minted', { hostKey: 'host-dial-mac', machine: 'Mac', deviceId: 'mac', by: 'human:abcabcabcabc', from: '192.168.1.5', generation: 4 });
  const p2 = al.file('pairing-minted', { hostKey: 'host-dial-mac', machine: 'Mac', deviceId: 'mac', by: 'human:abcabcabcabc', from: '192.168.1.5', generation: 4 });
  const p3 = al.file('pairing-minted', { hostKey: 'host-dial-mac', machine: 'Mac', deviceId: 'mac', by: 'system:graduate', generation: 5 });
  ok(gateOf(p1.filed) && !p2.filed && gateOf(p3.filed) && filed.length === 2 && gateOf(filed.every((f) => f.urgency === 'urgent' && f.origin === 'machines' && f.k === 'machines')) && verdictOf(/made by human:abcabcabcabc from 192\.168\.1\.5/.test(filed[0].text)), 'a pairing minted: ONE urgent item per mint (who, from which address); the same mint again files nothing', filed.map((f) => f.text));
  const al2 = ALERTS.create({ userTodos, dataDir: dir });
  ok(!al2.file('pairing-minted', { hostKey: 'host-dial-mac', machine: 'Mac', deviceId: 'mac', generation: 4 }).filed && filed.length === 2, 'the dedup outlives a hub restart (data/device-alerts.json)');
  const W = await import(path.join(REPO, 'src/server/device-upgrade-watch.js'));
  const uw = (W.default || W).create({ userTodos: { add: () => ({}), get: () => null, setStatus: () => { } }, dataDir: dir, tickMs: 0, alerts: al });
  uw.begun({ hostKey: 'h1', machine: 'Box', from: '2.369.311', to: '2.369.312' }); uw.begun({ hostKey: 'h1', machine: 'Box', from: '2.369.311', to: '2.369.312' });
  uw.begun({ hostKey: 'local', machine: 'hub', from: '2.369.311', to: '2.369.312' });
  const ups = filed.filter((f) => /update/.test(f.text));
  const QUIET = /^\[device-alerts\] upgrade-pushed h1 2\.369\.311 → 2\.369\.312 — an ordinary signed update: no notice \(its activity line keeps it\)$/;
  // device-update unit 3 — THE OWNER's FORM A (主开发 r14914 (5)): the «pushed» notice GOES for an ordinary signed push (decision 8's
  // notice, design q-044, superseded) — a device lands only what its pinned release key signed; each push stays a line of that machine's
  // activity record. A bad signature, a downgrade or an unreadable version stays urgent
  ok(ups.length === 0 && alLines.filter((l) => QUIET.test(l)).length === 2 && verdictOf(!alLines.some((l) => /local|hub/.test(l))),
    'FORM A: an ordinary SIGNED forward push files NOTHING — each attempt one journal line by the machine\'s key; the hub\'s own daemon never', { ups: ups.map((u) => u.text), alLines });
  const bad = al.file('upgrade-pushed', { hostKey: 'h1', machine: 'Box', from: '2.369.311', to: '2.369.312', code: 'bad-signature' });
  ok(gateOf(bad.filed) && gateOf(/refused an agent update with a bad signature/.test(filed[filed.length - 1].text)) && filed[filed.length - 1].urgency === 'urgent' && !filed[filed.length - 1].kind, 'a bad-signature refusal = the same kind, its own words and key (lane device-bundle-signing only sets the code) — and it stays URGENT');
  const down = al.file('upgrade-pushed', { hostKey: 'h1', machine: 'Box', from: '2.369.312', to: '2.369.300' });
  const unk = al.file('upgrade-pushed', { hostKey: 'h1', machine: 'Box', from: 'unknown build', to: '2.369.312' });
  ok(gateOf(down.filed) && gateOf(unk.filed) && verdictOf(filed.slice(-2).every((f) => f.urgency === 'urgent' && !f.kind)), 'decision 8: a DOWNGRADE (2.369.312 → 2.369.300) and an unreadable version stay urgent');
  const NOTICE = [[{}, false], [{ from: '2.369.316', to: '2.369.317' }, true], [{ from: '2.9', to: '2.10' }, true], [{ from: '2.369', to: '2.369.1' }, true], [{ from: '2.369.317', to: '2.369.317' }, false], [{ from: '2.369.317', to: '2.369.316' }, false], [{ from: '2.369.316', to: '2.369.317', code: 'bad-signature' }, false], [{ from: '?', to: '2.369.317' }, false]];
  const badN = NOTICE.filter(([f, want]) => ALERTS.upgradeIsNotice(f) !== want);
  ok(!badN.length, `upgradeIsNotice (${NOTICE.length} rows): signed AND forward, by every dotted number — equal, older, unreadable or coded ⇒ urgent`, badN);
  {
    const MUT = mutantCopies('device-alerts-d8', REPO);
    const src = read('src/server/device-alerts.js');
    const aCode = '  if (f.code) return false;\n', aFwd = 'if (y !== x) return y > x;';
    ok(src.split(aCode).length === 2 && src.split(aFwd).length === 2, 'ANCHORS: the signature check and the forward check');
    const NoCode = MUT.load('src/server/device-alerts.js', editAnchor(src, aCode, '', "src/server/device-alerts.js"), 'no-code');
    const NoFwd = MUT.load('src/server/device-alerts.js', editAnchor(src, aFwd, 'if (y !== x) return true;', "src/server/device-alerts.js"), 'no-forward');
    ok(NoCode.upgradeIsNotice({ from: '2.369.316', to: '2.369.317', code: 'bad-signature' }) === true && NoFwd.upgradeIsNotice({ from: '2.369.317', to: '2.369.316' }) === true,
      'MUTANTS RED: without the signature check a bad signature counts as ordinary (no item); without the forward check a downgrade does — the table above fails on each');
    // FORM A (r14914 (5)): THE THREE URGENT SAFETY ITEMS ARE UNCHANGED — one leg pins that each still files: a signature that does not
    // verify (the watch's own refusal item), an older version pushed (the downgrade), the first trust of a release key
    const three = (AM, tag) => {
      const got = [], ut = { add: (k, o) => { got.push({ k, ...o }); return { id: 'u' + got.length, text: o.text }; }, get: () => null, setStatus: () => { } };
      const d3 = path.join(tmp, 'three-' + tag); fs.mkdirSync(d3, { recursive: true });
      const a3 = AM.create({ userTodos: ut, dataDir: d3 });
      const w3 = (W.default || W).create({ userTodos: ut, dataDir: d3, tickMs: 0, alerts: a3, log: () => { } });
      w3.refused({ hostKey: 'h9', machine: 'Nine', from: '2.369.311', to: '2.369.312', code: 'bad-signature', keyId: '0123456789abcdef' });
      w3.begun({ hostKey: 'h9', machine: 'Nine', from: '2.369.312', to: '2.369.300' });
      w3.trusted({ hostKey: 'h8', machine: 'Eight', from: '2.369.311', to: '2.369.312', keyIds: ['fedcba9876543210'] });
      w3.begun({ hostKey: 'h8', machine: 'Eight', from: '2.369.311', to: '2.369.312' });   // and an ordinary push beside them: nothing
      return got;
    };
    const t3 = three(ALERTS, 'tip');
    ok(t3.length === 3 && gateOf(t3.every((f) => f.urgency === 'urgent' && f.origin === 'machines' && !f.kind)) && gateOf(/^Nine REFUSED an agent update \(2\.369\.311 → 2\.369\.312\)/.test(t3[0].text)) && gateOf(/^Agent update pushed to Nine: 2\.369\.312 → 2\.369\.300$/.test(t3[1].text)) && verdictOf(/^Eight trusted a release key for the first time/.test(t3[2].text)),
      'FORM A: the three URGENT safety items each still file — a signature that does not verify, an older version pushed, the first trust of a release key; the ordinary push beside them files nothing', t3.map((f) => [f.text, f.urgency]));
    const Loud = MUT.load('src/server/device-alerts.js', editAnchor(src, "    if (kind === 'upgrade-pushed' && w.notice) {", '    if (false) {', 'src/server/device-alerts.js'), 'loud-push');
    const AllQuiet = MUT.load('src/server/device-alerts.js', editAnchor(src, "    if (kind === 'upgrade-pushed' && w.notice) {", "    if (kind === 'upgrade-pushed') {", 'src/server/device-alerts.js'), 'all-quiet');
    const tl = three(Loud, 'loud'), tq = three(AllQuiet, 'quiet');
    ok(tl.length === 4 && tq.length === 2 && !tq.some((f) => /2\.369\.300/.test(f.text)),
      `RED: a copy without form A's quiet push files the ordinary one too (${tl.length}); a copy quiet for EVERY push loses the downgrade's urgent item (${tq.length}) — the legs above would go red`, { tl: tl.map((f) => f.text), tq: tq.map((f) => f.text) });
  }
  ok(verdictOf(filed.every((f) => f.i18n && f.i18n.text && f.i18n.text.key && Array.isArray(f.i18n.detail))), 'the words ride as structure (the tray words them in the device\'s language)');
  // the first dial from a new address (hosts.noteDial's known set)
  const { HostManager } = require('../src/hosts.js');
  const hd = path.join(tmp, 'hdial'); fs.mkdirSync(hd, { recursive: true });
  const hosts = new HostManager({ dataDir: hd });
  hosts.setDialToken('mbp', 'y'.repeat(64));
  const seen = []; hosts.onDeviceAlert = (k, f) => seen.push({ k, ...f });
  for (const from of ['203.0.113.5', '203.0.113.5', '::ffff:203.0.113.5', '127.0.0.1', '2001:db8:1:2::10', '2001:db8:1:2::99', '198.51.100.7']) hosts.noteDial('mbp', 'accepted', { from });
  ok(seen.length === 3 && seen.map((s) => s.address).join(',') === '203.0.113.5,2001:db8:1:2::10,198.51.100.7' && seen[0].first === true && seen[1].first === false, 'a new dial address: ONE item per address (IPv4; an IPv6 /64; the IPv4-mapped spelling is the same; loopback = a relay, never)', seen);
  const hd2 = path.join(tmp, 'hdial2'); fs.mkdirSync(hd2, { recursive: true });
  const hosts2 = new HostManager({ dataDir: hd2 });
  hosts2.setDialToken('old', 'z'.repeat(64));
  hosts2.findByDeviceId('old').dial = { lastAccept: { at: 1, from: '192.0.2.44' }, firstConnectAt: 1 };
  const seen2 = []; hosts2.onDeviceAlert = (k, f) => seen2.push(f);
  hosts2.noteDial('old', 'accepted', { from: '192.0.2.44' });
  ok(seen2.length === 0, 'a device paired before this lane: its last accepted address is known (no item at the first restart)');
  const w1 = ALERTS.itemOf('new-address', { hostKey: 'h', machine: 'Mac', address: '198.51.100.7', addressKey: '198.51.100.7' });
  ok(verdictOf(/Mac connected from a new address: 198\.51\.100\.7/.test(w1.text)), 'the new-address words name the machine and the address');
  ok(gateOf(/hosts\.onDeviceAlert\?\.\('pairing-minted'/.test(read('src/server/dial-pairing.js'))) && verdictOf(/function agentdMintDialPair\(deviceId, \{[^}]*by = 'system:dial-pairing', from = ''/.test(read('src/server/dial-pairing.js'))), 'the ONE minter files the pairing item (by + from)');
}

console.log('— ⑦b ROW B-a824 (主开发 r12939): the Machines alerts through the REAL For-you list — never silently full');
{
  const UT = require('../src/user-todos.js');
  const SWR = require('../src/store-writer.js');
  const W8 = await import(path.join(REPO, 'src/server/device-upgrade-watch.js')); const WATCH = W8.default || W8;
  const sw = SWR.create({ log: { log() {}, info() {}, warn() {}, error() {} } });
  let tc = 1_800_000_000_000;   // the list's own clock (an item's createdAt)
  const lists = [];
  const listAt = (dir, o = {}) => { const T = new UT.UserTodoManager({ dataDir: dir, expirySweepMs: 0, writer: sw, now: () => tc, ...o }); lists.push(T); return T; };
  const dirOf = (name) => { const d = path.join(tmp, 'a824-' + name); fs.mkdirSync(d, { recursive: true }); return d; };
  const alertsOf = (M, T, dir, lines, schedule = (fn) => fn()) => M.create({ userTodos: T, dataDir: dir, writer: sw, log: (l) => lines.push(String(l)), now: () => tc, schedule });
  const watchOf = (T, dir, al) => WATCH.create({ userTodos: T, dataDir: dir, tickMs: 0, alerts: al, writer: sw, log: () => {} });
  const copyOf = (it) => (it ? { ...it } : null);   // the list's get() hands its LIVE item: a copy as it stands now
  const openOf = (T, pred = () => true) => T.idsWhere((i) => i.sessionKey === 'machines' && i.status === 'open').map((id) => copyOf(T.get(id))).filter(pred);
  const UPG = (k, from, to) => ({ hostKey: 'm' + k, machine: 'Machine ' + k, from, to, by: 'system:device-upgrade' });
  const PAIR = (generation) => ({ hostKey: 'host-dial-mac', machine: 'Mac', deviceId: 'mac', by: 'human:abcabcabcabc', from: '192.168.1.5', generation });
  // device-update unit 3 (form A, r14914 (5)): this tree files NO upgrade notice — the notices these laws settle are the ones a hub up to
  // the release (2.369.452) filed and a list keeps: its own filing, word for word (keyed `upg:<hostKey>`, kind notice, the hub's cap)
  const releaseNotice = (T, f) => { const w = ALERTS.itemOf('upgrade-pushed', f); tc += 60_000; return T.add('machines', { origin: 'machines', text: w.text, detail: w.detail, i18n: w.i18n, urgency: 'normal', kind: 'notice', itemKey: `upg:${f.hostKey}`, by: 'agent', sessionName: 'Machines', openCap: ALERTS.OPEN_CAP }).id; };
  const twenty = (T) => { for (let k = 0; k < 20; k++) releaseNotice(T, UPG(k, '2.369.443', '2.369.444')); };
  const MUT8 = mutantCopies('device-alerts-a824', REPO);
  const SRC8 = read('src/server/device-alerts.js'), F8 = 'src/server/device-alerts.js';
  try {
    // (1) LAW 1: the hub's own alert is never refused by the agent's limit
    const law1 = (M, tag) => {
      const d = dirOf('law1-' + tag), T = listAt(d), lines = [], al = alertsOf(M, T, d, lines);
      twenty(T);
      const n20 = openOf(T).length, p = al.file('pairing-minted', PAIR(7));
      const q = al.file('upgrade-pushed', UPG(7, '2.369.444', '2.369.445'));   // an ordinary push now: a journal line, no item
      return { n20, p, q, open: openOf(T).length, urgent: openOf(T, (i) => i.urgency === 'urgent').length, lines, seen: al.seen() };
    };
    const g1 = law1(ALERTS, 'tip');
    ok(g1.n20 === 20 && g1.p.filed === true && g1.urgent === 1 && g1.lines.some((l) => /^\[device-alerts\] pairing-minted host-dial-mac — told the owner \(For you, urgent\)$/.test(l)),
      `(1) law 1: twenty open upgrade notices of twenty machines (${g1.n20}, the release's), then a pairing minted — FILED, urgent (${g1.urgent}), and only then «told»`, g1.lines.slice(-2));
    ok(g1.q.filed === false && g1.q.quiet === true && g1.open === 21 && g1.lines.some((l) => /^\[device-alerts\] upgrade-pushed m7 2\.369\.444 → 2\.369\.445 — an ordinary signed update: no notice \(its activity line keeps it\)$/.test(l)) && !g1.lines.some((l) => /Machine \d|\bMac\b/.test(l)),
      'r12943: the journal names a machine by its KEY (the kind, the host key, the versions) — never the name a person gave it, nor any word of the item; form A: the ordinary push files nothing', g1.lines);
    const R1 = MUT8.load(F8, editAnchor(SRC8, ", by: 'agent', sessionName: 'Machines', openCap: OPEN_CAP });", ", by: 'agent', sessionName: 'Machines' });", F8), 'no-open-cap');
    const r1 = law1(R1, 'red');
    ok(r1.n20 === 20 && r1.p.filed === false && r1.p.code === 'full' && r1.urgent === 0 && !Object.keys(r1.seen).some((k) => /^pair:/.test(k)),
      `RED (a copy with the release's add — the agent's limit of twenty): the pairing is refused (${r1.p.code}), nothing urgent stands — the leg above would go red`, r1.p);

    // (2) LAW 2, for the notices the release filed (form A files none): a machine's keyed notice stays ONE — the next push files nothing
    // beside it — and is settled at its hello at the pushed version
    const law2 = (M, tag) => {
      const d = dirOf('law2-' + tag), T = listAt(d), al = alertsOf(M, T, d, []);
      const id = releaseNotice(T, UPG(1, '2.369.443', '2.369.444')), b = al.file('upgrade-pushed', UPG(1, '2.369.444', '2.369.445'));
      const one = openOf(T), uw = watchOf(T, d, al);
      uw.answered({ hostKey: 'm1', version: '2.369.443', machine: 'Machine 1' });
      const afterOld = openOf(T).length;
      uw.answered({ hostKey: 'm1', version: '2.369.444', machine: 'Machine 1' });
      return { id, b, one, afterOld, settled: copyOf(T.get(id)), afterNew: openOf(T).length };
    };
    const g2 = law2(ALERTS, 'tip');
    ok(g2.b.filed === false && g2.b.quiet === true && g2.one.length === 1 && g2.one[0].id === g2.id && g2.afterOld === 1 && !!g2.settled && g2.settled.status === 'done' && g2.settled.resolvedBy === 'system' && g2.afterNew === 0,
      `(2) law 2: the release's notice of one machine and the next push (form A: nothing filed) — ONE open item (${g2.one.length}); its hello at an older version settles nothing (${g2.afterOld} open), at the pushed one it is settled (${g2.settled && g2.settled.status} by ${g2.settled && g2.settled.resolvedBy})`, g2);
    const R2 = MUT8.load(F8, editAnchor(SRC8, "    if (kind === 'upgrade-pushed' && w.notice) {", '    if (false) {', F8), 'loud-push');
    const r2 = law2(R2, 'red');
    ok(r2.one.length === 2,
      `RED (a copy without form A's quiet push — it files the ordinary push as before): ${r2.one.length} open items of one machine — the leg above would go red`, r2.one.map((i) => i.text));

    // (3) LAW 3: not filed is never «told», never seen — filed at the next call; a held list's refusal at the list's read
    const law3 = (M, tag) => {
      const d = dirOf('law3-' + tag), T = listAt(d, { maxItems: 2 }), lines = [], al = alertsOf(M, T, d, lines);   // a list full past its own bound (its maxItems seam): the third open item is refused
      const ADDR = (n) => ({ hostKey: 'h1', machine: 'Box', address: `198.51.100.${n}`, addressKey: `198.51.100.${n}` });
      const toldN = () => lines.filter((l) => /^\[device-alerts\] new-address h1 — told the owner \(For you, urgent\)$/.test(l)).length;
      const first = al.file('new-address', ADDR(7)); al.file('new-address', ADDR(8));
      const told2 = toldN(), third = al.file('new-address', ADDR(9));
      const seen3 = Object.keys(al.seen()).some((k) => /198\.51\.100\.9$/.test(k)), told3 = toldN() > told2;
      T.setStatus(first.id, 'done', 'user');   // the person answers one: room again
      const next = al.file('new-address', ADDR(9));
      return { third, seen3, told3, next, lines };
    };
    const g3 = law3(ALERTS, 'tip');
    ok(g3.third.filed === false && g3.third.code === 'full' && !g3.seen3 && !g3.told3 && g3.lines.some((l) => /^\[device-alerts\] new-address h1 NOT filed \(full\) — the owner was not told; the event stays unseen$/.test(l)) && g3.next.filed === true,
      `(3) law 3: a refused filing (${g3.third.code}) is never «told» and never seen — the journal says it by its code; the next call files it (${g3.next.filed})`, g3.lines.slice(-3));
    const R3 = MUT8.load(F8, editAnchor(SRC8, "      return { filed: false, key: w.key, id: null, code };\n    }\n", "    }\n", F8), 'seen-then-told');
    const r3 = law3(R3, 'red');
    ok(r3.third.id === null && r3.seen3 && r3.told3 && r3.next.again === true,
      `RED (a copy with the release's order — seen and «told» whatever the add answered): the refused event is «told», seen, and never filed again (${JSON.stringify(r3.next)})`, r3.lines.slice(-3));
    {
      const dh = dirOf('law3-held'); fs.mkdirSync(path.join(dh, 'user-todos.json'));   // a folder where the file is: its read FAILS — the list is HELD
      const TH = listAt(dh, { unreadRetry: { firstMs: 60_000, maxMs: 60_000 } }), LH = [], alH = alertsOf(ALERTS, TH, dh, LH);
      const ph = alH.file('pairing-minted', PAIR(9));
      const before = { seen: Object.keys(alH.seen()).length, told: LH.some((l) => /told the owner/.test(l)) };
      fs.rmdirSync(path.join(dh, 'user-todos.json')); fs.writeFileSync(path.join(dh, 'user-todos.json'), JSON.stringify({ items: [] }));
      await TH.readAgain();
      const back = openOf(TH, (i) => i.urgency === 'urgent');
      ok(ph.filed === false && ph.code === 'todos-unread' && before.seen === 0 && !before.told && LH.some((l) => /^\[device-alerts\] pairing-minted host-dial-mac NOT filed \(todos-unread\) — the owner was not told; the event stays unseen, owed to For you's read$/.test(l))
        && back.length === 1 && /New pairing command for Mac/.test(back[0].text) && Object.keys(alH.seen()).length === 1,
        `(3) a HELD list refuses the pairing (${ph.code}): not seen, not «told»; at the list's read it is filed (${back.length} urgent) and only then seen`, LH);
    }

    // (4) LAW 4: the release's pile — settled at the load, once, off the start's turn
    const law4 = (M, tag) => {
      const d = dirOf('law4-' + tag), T = listAt(d);
      const releaseFile = (k, from, to) => { const w = ALERTS.itemOf('upgrade-pushed', UPG(k, from, to)); tc += 60_000; return T.add('machines', { origin: 'machines', text: w.text, detail: w.detail, i18n: w.i18n, urgency: w.notice ? 'normal' : 'urgent', ...(w.notice ? { kind: 'notice' } : {}), by: 'agent', sessionName: 'Machines' }).id; };   // the release's own filing, word for word: one item a push, no key
      releaseFile(1, '2.369.441', '2.369.442'); releaseFile(1, '2.369.442', '2.369.443'); const newest1 = releaseFile(1, '2.369.443', '2.369.444');
      releaseFile(2, '2.369.442', '2.369.443'); const newest2 = releaseFile(2, '2.369.443', '2.369.444');
      const down = releaseFile(1, '2.369.444', '2.369.440');   // a downgrade: URGENT — never the hub's to settle
      const keyed = releaseNotice(T, UPG(3, '2.369.443', '2.369.444'));   // a later release's keyed notice (a machine that never came back)
      const L = []; let later = null;
      const al = alertsOf(M, T, d, L, (fn) => { later = fn; });
      const inTurn = openOf(T).length;
      if (later) later();
      const left = openOf(T).map((i) => i.id).sort();
      const L2 = []; alertsOf(M, T, d, L2);   // a second load
      const left2 = openOf(T).map((i) => i.id).sort();
      return { newest1, newest2, keyed, down, inTurn, left, left2, L, L2, al };
    };
    // round 396 M2: FORM A FILES NO NOTICE — the load settles EVERY open «pushed» notice (keyed or not, the newest too): a machine that
    // fails or never comes back keeps none beside its «could not update» item; the urgent downgrade stays (never the hub's to settle)
    const g4 = law4(ALERTS, 'tip'), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    ok(g4.inTurn === 7 && same(g4.left, [g4.down]) && same(g4.left2, g4.left)
      && g4.L.some((l) => /^\[device-alerts\] at the load: 6 «pushed» notice\(s\) a hub up to the release filed — settled \(form A files none; each push stays a line of its machine's activity record\)$/.test(l)) && !g4.L2.some((l) => /at the load/.test(l)),
      `(4) law 4 (M2): the release's pile (five unkeyed notices of two machines, one keyed of a machine that never came back, one urgent downgrade) — nothing settled in the start's own turn (${g4.inTurn} open), then EVERY notice, the newest too (${g4.left.length} left: the urgent one); a second load settles nothing (${g4.left2.length})`, g4);
    const R4 = MUT8.load(F8, editAnchor(SRC8, '  if (userTodos) schedule(() => { try { settlePile(); }', '  if (false) schedule(() => { try { settlePile(); }', F8), 'no-load-settle');
    const r4 = law4(R4, 'red');
    ok(r4.left.length === 7,
      `RED (a copy whose load settles nothing): the pile stays (${r4.left.length} open) — the leg above would go red`, r4.left.length);
    const R4n = MUT8.load(F8, editAnchor(SRC8, '    const n = settleWhere(() => true);\n', "    const n = settleWhere((i) => !i.itemKey);\n", F8), 'keyed-kept');
    const r4n = law4(R4n, 'red-keyed');
    ok(r4n.left.length === 2 && r4n.left.includes(r4n.keyed), `RED (a copy whose load keeps a keyed notice — a later release's, the newest of its machine): it stays open beside its machine's item (${r4n.left.length} open) — M2's leg would go red`, r4n.left);

    // (5) r12943: THE WATCH's OWN URGENT ITEMS TOO — twenty open items under the key, then a refused bundle and a first trust: FILED
    const law5 = (WM, tag) => {
      const d = dirOf('law5-' + tag), T = listAt(d), al = alertsOf(ALERTS, T, d, []);
      twenty(T);
      const n20 = openOf(T).length, L = [];
      const uw = WM.create({ userTodos: T, dataDir: d, tickMs: 0, alerts: al, writer: sw, log: (l) => L.push(String(l)) });
      const r = uw.refused({ hostKey: 'm30', machine: 'Machine 30', from: '2.369.444', to: '2.369.445', code: 'bad-signature', keyId: '0123456789abcdef' });
      const t = uw.trusted({ hostKey: 'm31', machine: 'Machine 31', from: '2.369.444', to: '2.369.445', keyIds: ['fedcba9876543210'] });
      return { n20, r, t, urgent: openOf(T, (i) => i.urgency === 'urgent').length, L };
    };
    const g5 = law5(WATCH, 'tip');
    ok(g5.n20 === 20 && g5.r && g5.r.filed === true && g5.t && g5.t.filed === true && g5.urgent === 2
      && g5.L.some((l) => /^\[device-upgrade\] m30: REFUSED the agent update 2\.369\.444 → 2\.369\.445 \(bad-signature, key 0123456789abcdef\) — told the user \(For you, urgent\)$/.test(l))
      && g5.L.some((l) => /^\[device-upgrade\] m31: trusted release key fedcba9876543210 on first use \(2\.369\.444 → 2\.369\.445\) — told the user \(For you, urgent\)$/.test(l)) && !g5.L.some((l) => /Machine \d/.test(l)),
      `(5) r12943: twenty open items under the key (${g5.n20}), then the watch's own urgent items — a refused bundle and a first trust: both FILED (${g5.urgent} urgent); their journal lines by the host key`, g5.L);
    const WSRC = read('src/server/device-upgrade-watch.js'), FW = 'src/server/device-upgrade-watch.js';
    const R5 = MUT8.load(FW, editAnchor(WSRC, "urgency: 'urgent', by: 'agent', sessionName: 'Machines', openCap: OPEN_CAP });\n        if (it && it.id) { rec.itemId = it.id; rec.text = it.text; }", "urgency: 'urgent', by: 'agent', sessionName: 'Machines' });\n        if (it && it.id) { rec.itemId = it.id; rec.text = it.text; }", FW), 'refused-no-cap');
    const r5 = law5(R5, 'red');
    ok(!!r5.r && r5.r.filed === false && r5.L.some((l) => /^\[device-upgrade\] m30: the refused update's For-you item was not filed \(full\)$/.test(l)) && r5.L.some((l) => /^\[device-upgrade\] m30: REFUSED .* — NOT told \(no item filed\)$/.test(l)),
      'RED (a copy of the watch whose refused bundle keeps the agents\' limit): refused «full», and its journal says NOT told — the leg above would go red', r5.L);

    // ═══ THE FOLLOW (主开发 r12972) ═══
    // (6) THE MUST: the two other producers of URGENT items under the machines word — a changed host key, a spent pairing word
    const HKW = require('../src/server/host-key-watch.js'), PWW = require('../src/server/pairing-word-watch.js');
    const KEYED = (id, fp) => [{ id, name: 'Machine ' + id.slice(1) }, { kind: 'ssh', code: 'host-key-changed', fp }];
    const law6 = (HK, PW, tag) => {
      const d = dirOf('law6-' + tag), T = listAt(d), L = [];
      twenty(T);
      const hk = HK.create({ userTodos: T, log: (l) => L.push(String(l)) }), pw = PW.create({ userTodos: T, log: (l) => L.push(String(l)) });
      const a = hk.refused(...KEYED('m40', 'SHA256:abcdefghijklmnop'));
      const b = pw.spent({ id: 'm41', name: 'Machine 41', transport: 'dial' }, { fp: 'SHA256:qrstuvwxyz012345' });
      return { a, b, urgent: openOf(T, (i) => i.urgency === 'urgent').length, L };
    };
    const g6 = law6(HKW, PWW, 'tip');
    ok(g6.a === true && g6.b === true && g6.urgent === 2,
      `(6) r12972 MUST: twenty open items, then a changed host key and a spent pairing word — both FILED (${g6.urgent} urgent)`, g6.L);
    const HKSRC = read('src/server/host-key-watch.js'), FHK = 'src/server/host-key-watch.js', PWSRC = read('src/server/pairing-word-watch.js'), FPW = 'src/server/pairing-word-watch.js';
    const R6h = MUT8.load(FHK, editAnchor(HKSRC, ", ...(urgency === 'urgent' ? { openCap: OPEN_CAP } : {}) }); return true; }", " }); return true; }", FHK), 'hk-no-cap');
    const R6p = MUT8.load(FPW, editAnchor(PWSRC, ", sessionName: 'Machines', openCap: OPEN_CAP }); }", ", sessionName: 'Machines' }); }", FPW), 'pw-no-cap');
    const r6 = law6(R6h, R6p, 'red');
    ok(r6.a === false && r6.b === false && r6.urgent === 0 && r6.L.some((l) => /^\[host-key\] m40: the For-you item was not filed \(full\)$/.test(l)) && r6.L.some((l) => /^\[pairing-word\] m41: the For-you item was not filed \(full\)$/.test(l)),
      'RED (copies keeping the agents\' limit): both refused «full» — and their journal says the machine by its key, the error by its code', r6.L);
    // (7) (a) LAW 3 IN THE WATCH: a refused bundle the list refused is filed at the next refusal; a held list's at its read
    const REFUSAL = { hostKey: 'm60', machine: 'Machine 60', from: '2.369.444', to: '2.369.445', code: 'bad-signature', keyId: '0123456789abcdef' };
    const law7 = (WM, tag) => {
      const d = dirOf('law7-' + tag), T = listAt(d, { maxItems: 1 }), al = alertsOf(ALERTS, T, d, []);
      const p = al.file('pairing-minted', PAIR(11));   // the one open item the list's maximum allows (its maxItems seam)
      const uw = WM.create({ userTodos: T, dataDir: d, tickMs: 0, alerts: al, writer: sw, log: () => {} });
      const first = uw.refused(REFUSAL);
      T.setStatus(p.id, 'done', 'user');   // room again
      const second = uw.refused(REFUSAL);
      return { first, second, urgent: openOf(T, (i) => /refused an agent update|REFUSED|bad signature/i.test(i.text)).length };
    };
    const g7 = law7(WATCH, 'tip');
    ok(!!g7.first && g7.first.filed === false && !!g7.second && g7.second.filed === true && g7.urgent === 1,
      `(7) r12972 (a): the watch's refused bundle the list refused is NOT seen — the next refusal files it (${g7.second && g7.second.filed})`, g7);
    const R7 = MUT8.load(FW, editAnchor(WSRC, "    if (prev && prev.to === t && prev.refused === c && prev.itemId) return { filed: false, row: rowOf(key) };", "    if (prev && prev.to === t && prev.refused === c) return { filed: false, row: rowOf(key) };", FW), 'refused-seen-at-once');
    const r7 = law7(R7, 'red');
    ok(!!r7.second && r7.second.filed === false && r7.urgent === 0, 'RED (a copy with the release\'s mark — seen whatever the add answered): the refused bundle is never filed — the leg above would go red', r7);
    {
      const dh = dirOf('law7-held'); fs.mkdirSync(path.join(dh, 'user-todos.json'));   // a folder where the file is: the list HELD
      const TH = listAt(dh, { unreadRetry: { firstMs: 60_000, maxMs: 60_000 } }), LH = [];
      const uw = WATCH.create({ userTodos: TH, dataDir: dh, tickMs: 0, alerts: null, writer: sw, log: (l) => LH.push(String(l)) });
      const r = uw.refused(REFUSAL), t = uw.trusted({ hostKey: 'm61', machine: 'Machine 61', from: '2.369.444', to: '2.369.445', keyIds: ['fedcba9876543210'] });
      fs.rmdirSync(path.join(dh, 'user-todos.json')); fs.writeFileSync(path.join(dh, 'user-todos.json'), JSON.stringify({ items: [] }));
      await TH.readAgain();
      const back = openOf(TH, (i) => i.urgency === 'urgent').length;
      ok(r.filed === false && t.filed === false && LH.some((l) => /^\[device-upgrade\] m60: the refused update's For-you item was not filed \(todos-unread\)$/.test(l)) && back === 2,
        `(7) a HELD list refuses the watch's refused bundle and first trust; at the list's read both are filed (${back} urgent)`, LH);
    }

    // (8) (c) THE PILE BY ITS KEY, restated by round 396 M2: two machines of one name, each its keyed notice — the release kept each
    // machine's newest; form A files none, so the load settles BOTH (no grouping is left to lose one)
    const law8 = (M, tag) => {
      const d = dirOf('law8-' + tag), T = listAt(d);
      releaseNotice(T, { hostKey: 'm70', machine: 'Twin', from: '2.369.443', to: '2.369.444' });   // the release's keyed notices
      releaseNotice(T, { hostKey: 'm71', machine: 'Twin', from: '2.369.443', to: '2.369.444' });
      alertsOf(M, T, d, []);   // the next load
      return openOf(T).length;
    };
    const g8 = law8(ALERTS, 'tip');
    ok(g8 === 0, `(8) r12972 (c) under M2: two machines of one name, each its keyed notice — the load settles both (${g8} open)`, g8);
    const r8 = law8(R4, 'red');
    ok(r8 === 2, `RED (the copy whose load settles nothing): both stay open (${r8}) — the leg above would go red`, r8);

    // (9) (d) A REMOVED MACHINE's NOTICE GOES — through the real hosts.remove and server.js's own wiring
    const SERVER = read('server.js');
    ok(SERVER.includes("hosts.onHostRemoved = (h) => deviceAlerts.settleRemoved(h && h.id, h && h.name);"), 'r12972 (d): server.js wires the removal to device-alerts (hosts.onHostRemoved → settleRemoved)');
    const law9 = async (HM, tag) => {
      const hd = dirOf('law9-hosts-' + tag), H = new HM({ dataDir: hd });
      H.setDialToken('rm' + tag, 'r'.repeat(64));
      const hr = H.findByDeviceId('rm' + tag);
      const d = dirOf('law9-' + tag), T = listAt(d), al = alertsOf(ALERTS, T, d, []);
      releaseNotice(T, { hostKey: hr.id, machine: hr.name || hr.id, from: '2.369.443', to: '2.369.444' });   // the release's keyed notice
      H.onHostRemoved = (h) => al.settleRemoved(h && h.id, h && h.name);   // server.js's wiring (its text pinned above)
      const before = openOf(T).length;
      const landed = await Promise.race([H.remove(hr.id), new Promise((r) => setTimeout(() => r('timeout'), 15000))]);
      return { before, landed, after: openOf(T).length };
    };
    const { HostManager: HM9 } = require('../src/hosts.js');
    const g9 = await law9(HM9, 'tip');
    ok(g9.before === 1 && g9.landed === true && g9.after === 0, `(9) r12972 (d): the machine removed (its removal landed: ${g9.landed}) — its upgrade notice goes (${g9.before} → ${g9.after} open)`, g9);
    const HSRC = read('src/hosts.js'), FH = 'src/hosts.js';
    const R9 = MUT8.load(FH, editAnchor(HSRC, "      try { this.onHostRemoved?.(h); } catch { }", "", FH), 'no-removed-hook');
    const r9 = await law9(R9.HostManager, 'red');
    ok(r9.after === 1, `RED (a hosts copy without the removal's hook): the removed machine's notice stays (${r9.after} open) — the leg above would go red`, r9);

    // (10) (e) the watch's stuck item: its lines by the KEY, NOT told when nothing was filed
    {
      const d = dirOf('law10'), T = listAt(d), al = alertsOf(ALERTS, T, d, []), L = [];
      twenty(T);   // twenty open: a stuck item (not urgent) keeps the agents' limit
      const uw = WATCH.create({ userTodos: T, dataDir: d, tickMs: 0, alerts: al, writer: sw, log: (l) => L.push(String(l)) });
      const st = uw.stuck({ hostKey: 'm80', machine: 'Machine 80', from: '2.369.444', to: '2.369.445' });
      ok(!!st && st.filed === false && L.some((l) => /^\[device-upgrade\] m80: the stuck update's For-you item was not filed \(full\)$/.test(l)) && L.some((l) => /^\[device-upgrade\] m80: agent stays at 2\.369\.444 \(expected 2\.369\.445\) — NOT told \(no item filed\)$/.test(l)) && !L.some((l) => /Machine 80/.test(l)),
        '(10) r12972 (e): a stuck item the list refused — its lines say the machine by its key and NOT told', L);
    }
  } finally {
    for (const L of lists) { try { L.stop(); } catch { } }
    try { sw.stop && sw.stop(); } catch { }
  }
}

console.log('— ⑧ the census: every hub act call names who asked');
{
  const r = censusActCalls({ root: REPO });
  ok(r.missing.length === 0 && r.calls.length >= 60, `${r.calls.length} act calls in ${new Set(r.calls.map((c) => c.file)).size} files, each with its by`, r.missing);
  const h = read('src/hosts.js');
  const cut = h.replace("const r = await dm.runCmd('sh', ['-c', script], { timeoutMs, by, ...(env ? { env } : {}) });", "const r = await dm.runCmd('sh', ['-c', script], { timeoutMs, ...(env ? { env } : {}) });");
  const m = censusActCalls({ root: REPO, files: ['src/hosts.js'], override: { 'src/hosts.js': cut } });
  ok(cut !== h && m.missing.length === 1 && m.missing[0].method === 'runCmd', 'MUTANT: hosts.js _hostShell run-cmd without by ⇒ RED', m.missing);
}

console.log('— ⑧ b who pressed: each place that acts on a machine in the hub\'s own name has its answer (row B-0577)');
{
  const said = (override) => {
    const at = (f, w) => `${f} · ${w}`, rows = new Map(HUB_NAMED.map((r) => [at(r[0], r[1]), r])), found = censusHubNamed({ root: REPO, override }), here = new Set(found.map((s) => at(s.file, s.what)));
    return { found, without: found.filter((s) => !rows.has(at(s.file, s.what))).map((s) => `${at(s.file, s.what)} ×${s.n} (line ${s.lines.join(', ')})`), moved: found.filter((s) => rows.has(at(s.file, s.what)) && rows.get(at(s.file, s.what))[2] !== s.n).map((s) => `${at(s.file, s.what)}: ${rows.get(at(s.file, s.what))[2]} → ${s.n} (line ${s.lines.join(', ')})`), gone: [...rows.keys()].filter((k) => !here.has(k)) };
  };
  const now = said({}), yes = HUB_NAMED.filter((r) => r[3] === 'yes');
  ok(now.found.length >= 30 && !now.without.length && !now.moved.length && !now.gone.length, `${now.found.length} places act on a machine in the hub's own name, each in the list with its answer; a person's press still comes unnamed by ${yes.length} of them`, { without: now.without, moved: now.moved, gone: now.gone });
  ok(HUB_NAMED.every((r) => r.length === 5 && ['yes', 'no'].includes(r[3]) && r[4].length > 8) && new Set(HUB_NAMED.map((r) => r[0] + r[1])).size === HUB_NAMED.length, 'every row says yes or no, and why; none stands twice', HUB_NAMED.filter((r) => !['yes', 'no'].includes(r[3])));
  const start = read('src/ws-create.js'), bare = start.replace('{ timeoutMs: 5000, by: pressedBy(ws, data) }', '{ timeoutMs: 5000 }'), named = said({ 'src/ws-create.js': bare }), dial = read('src/spawn/dial.js'), sweep = dial.replace(', press: pressed(ws, data), by: startedBy(ws, data) });', ' });'), unswept = said({ 'src/spawn/dial.js': sweep });
  ok(bare !== start && named.without.length === 1 && /^src\/ws-create\.js · _hostShell\(\) ×1 /.test(named.without[0]) && sweep !== dial && unswept.without.length === 1 && /^src\/spawn\/dial\.js · sweepWriters\(\) ×1 /.test(unswept.without[0]), 'RED (a start\'s look at its folder, and its sweep, that name nobody, copies): each said as a place without an answer', { named: named.without, unswept: unswept.without });
  const fresh = said({ 'src/made-up.js': "async function f(dm) { await dm.fsWrite('/x', 'y', { by: 'system:made-up' }); }" }), took = said({ 'src/ctx-sync.js': '' }), twice = said({ 'src/ctx-sync.js': `${read('src/ctx-sync.js')}\nconst AGAIN = 'system:ctx-sync';\n` });
  ok(fresh.without.join().startsWith('src/made-up.js · system:made-up ×1') && took.gone.join() === 'src/ctx-sync.js · system:ctx-sync' && twice.moved.join().startsWith('src/ctx-sync.js · system:ctx-sync: 1 → 2'), 'RED (copies): a new name, a second place of a known one, and a place that went are each said', { fresh: fresh.without, took: took.gone, twice: twice.moved });
  // THE PAGE'S BROWSER ACTS: a route of the person's hands who pressed (`act`) to the keeper's verb; each step the keeper takes on that machine goes by that word
  const DOORS = ['src/routes/browser.js', 'src/routes/browser-trace.js'], VERB = /\b(?:k\.(?:useHere|removeProfile|browse|start|setBrowserChoice)|pr\.approve|tr\.forgetProfile)\(|\bk\.(?:attach|switchBackend)\([^\n]*\bby: (?:'user'|\{ kind: 'user' \})/;
  const ACT = /, act: (?:require\('\.\/vault\.js'\)\.)?pressOfReq\(req\)|\{ act: pressOfReq\(req\) \}/, doors = DOORS.flatMap((f) => read(f).split('\n').map((l, i) => ({ l, at: `${f}:${i + 1}` })).filter((d) => VERB.test(d.l) && !/^\s*(?:\/\/|\*)/.test(d.l))), mute = (l) => !ACT.test(l);
  ok(doors.length >= 9 && !doors.some((d) => mute(d.l)), `${doors.length} routes a person's page acts on a browser through each hand on who pressed`, doors.filter((d) => mute(d.l)).map((d) => d.at));
  ok(doors.every((d) => mute(d.l.replace(ACT, ''))), 'RED (the word dropped from each in turn, copies): each is said', doors.filter((d) => !mute(d.l.replace(ACT, ''))).map((d) => d.at));
}

// r5950 (lane lg-remote-hardening): the watch's ledger and the alerts' record ride the process's store writer — on disk before the folder goes
try { await require('../src/store-writer.js').storeWriter().whenDurable(['alerts', 'three-tip', 'three-loud', 'three-quiet'].flatMap((d) => ['device-upgrades.json', 'device-alerts.json'].map((f) => path.join(tmp, d, f)))); } catch { }
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
