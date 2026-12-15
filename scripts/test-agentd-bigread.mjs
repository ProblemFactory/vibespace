#!/usr/bin/env node
// Big-transfer integrity over the device plane (2.187.0). The mux control
// channel is credit-EXEMPT, so fs-done / stream-exit could OVERTAKE data still
// queued behind the 256KB credit window — fsReadRange resolved with exactly
// INITIAL_WINDOW bytes for any bigger read (real incident: a 45MB remote
// transcript cached as a 256KB prefix and stamped complete → permanently
// ancient chat history), and runStream dropped the queued stdout tail of a
// fast-exiting producer (usage scans, streamed downloads). Both are now
// COUNT-GATED.
// B-43ba ROAD (i)'s DOOR (主开发 r10421 (3)): the hub's two lines for a paired machine's unit (src/device-unit-cure.js) through THIS
// real agent's command door — a line of many lines with quoted blocks — on both of the hub's roads (the opened link's _request and the
// send before the hello's ok, _sendBeforeOk): the reply's file bytes equal a planted released unit's, the verdict «cure» (the reply's
// cgroup line replaced by the unit's, said: this agent's group is the run's), the cured text on disk byte for byte with its mode, read
// back «cured», over a stand-in manager first on the agent's spawn PATH (and in the planted home's ~/.local/bin, which the agent puts
// first); its red: the same reply one byte short at the file's end is held «not an installer's text».
// Run: node scripts/test-agentd-bigread.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import { agentdBundle } from './agentd-bundle.mjs';   // B-ba47's class: the daemon bundled at a stamp, nothing written under src/
import { verdictOf } from './lib/check.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');
// B-a2fc slice C (主开发 r12290 / r12291, the thirteen rows' first slice): the root is minted by scratchDir under /tmp and STAMPED with
// this run's record; the end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under
// that root by its own birth record (endDaemonsAndWait), then the root; the suite's own end at its last lines still ends its agents first
const tmp = scratchDir('bigread');
process.on('exit', () => { try { endDaemonsAndWait(tmp); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
process.env.VIBESPACE_AGENTD_ROOT = path.join(tmp, 'agentd');
process.env.VIBESPACE_NODE_MODULES = path.join(repo, 'node_modules');
const dataDir = path.join(tmp, 'data'); fs.mkdirSync(dataDir, { recursive: true });
// B-43ba road (i)'s door: the agent inherits a planted home, a stand-in manager first on its PATH, the manager's runtime folder named
const UC = require('../src/device-unit-cure.js');
const DOOR_HOME = path.join(tmp, 'home'), DOOR_SC = path.join(tmp, 'sc'), DOOR_BIN = path.join(DOOR_SC, 'bin'), DOOR_RUN = path.join(tmp, 'run');
for (const d of [DOOR_BIN, DOOR_RUN, path.join(DOOR_HOME, '.config', 'systemd', 'user'), path.join(DOOR_HOME, '.local', 'bin')]) fs.mkdirSync(d, { recursive: true });
const DOOR_STANDIN = [
  '#!/bin/sh',
  'printf \'%s\\n\' "$*" >> "$SC_DIR/calls"',
  'for a in "$@"; do last=$a; done',
  'case "$1 $2" in',
  '  "--user daemon-reload")',
  '    for f in "$HOME"/.config/systemd/user/*.service; do [ -f "$f" ] || continue; m=control-group; grep -qx "KillMode=process" "$f" && m=process; printf "%s\\n" "$m" > "$SC_DIR/mode.$(basename "$f")"; done',
  '    exit 0;;',
  '  "--user show")',
  '    m=$(cat "$SC_DIR/mode.$last" 2>/dev/null || echo control-group)',
  '    printf "KillMode=%s\\nRestart=always\\nFragmentPath=%s\\nDropInPaths=\\n" "$m" "$HOME/.config/systemd/user/$last"',
  '    if [ "$m" = process ]; then echo OOMPolicy=continue; else echo OOMPolicy=stop; fi',
  '    exit 0;;',
  'esac',
  'exit 0',
].join('\n') + '\n';
for (const f of [path.join(DOOR_BIN, 'systemctl'), path.join(DOOR_HOME, '.local', 'bin', 'systemctl')]) fs.writeFileSync(f, DOOR_STANDIN, { mode: 0o755 });
process.env.HOME = DOOR_HOME; process.env.PATH = `${DOOR_BIN}:${process.env.PATH || '/usr/bin:/bin'}`; process.env.XDG_RUNTIME_DIR = DOOR_RUN; process.env.SC_DIR = DOOR_SC;

let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

const version = require('../package.json').version;
const bundle = path.join(tmp, 'agentd.js');
await agentdBundle({ version, outfile: bundle });   // build:agentd's own bundle, the stamp answered in the build (scripts/agentd-bundle.mjs): nothing written under src/

const { DeviceManager } = require('../src/agentd/client.js');
const dm = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });
dm.installLocal();
await dm.connect();

try {
  // a 3MB random file — far past the 256KB credit window
  const big = path.join(tmp, 'big.bin');
  const content = crypto.randomBytes(3 * 1024 * 1024);
  fs.writeFileSync(big, content);

  // 1) full-range read must return EVERY byte (old code: exactly 262144)
  const whole = await dm.fsReadRange(big, 0, content.length);
  check('fsReadRange returns the FULL range past the credit window',
    whole.data.length === content.length, `got ${whole.data.length} of ${content.length}`);
  check('full-range bytes are intact', sha(whole.data) === sha(content));

  // 2) mid-file delta (the transcript-slab shape)
  const OFF = 1024 * 1024;
  const delta = await dm.fsReadRange(big, OFF, content.length - OFF);
  check('delta read returns the full remainder', delta.data.length === content.length - OFF, String(delta.data.length));
  check('delta bytes match the slice', sha(delta.data) === sha(content.subarray(OFF)));

  // 3) runStream: `cat` writes 3MB and exits immediately — the exact
  //    stream-exit-overtakes-queued-stdout scenario
  const chunks = [];
  const r = await dm.runStream('cat', [big], { by: 'system:test', onData: (b) => chunks.push(b) });
  const streamed = Buffer.concat(chunks);
  check('runStream exits 0 without truncation flag', r.code === 0 && !r.truncated, JSON.stringify(r));
  check('runStream delivers ALL stdout of a fast-exiting producer',
    streamed.length === content.length, `got ${streamed.length} of ${content.length}`);
  check('streamed bytes are intact', sha(streamed) === sha(content));

  // 4) small read still fine (the common path)
  const small = await dm.fsReadRange(big, 0, 1000);
  check('small read unchanged', small.data.length === 1000 && verdictOf(small.data.equals(content.subarray(0, 1000))));

  // 5) read-range on a missing file rejects (no hang)
  let errMsg = '';
  try { await dm.fsReadRange(path.join(tmp, 'nope.bin'), 0, 10); } catch (e) { errMsg = e.message; }
  check('missing-file read rejects instead of hanging', !!errMsg, errMsg);

  // 6) r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW), on the REAL daemon: its hello says
  //    `read-range-counted` and the client marks every read counted; a REAL short read — a kernel file whose stat says 4096 bytes and
  //    whose read answers a few (a sysfs attribute) — comes back as the bytes READ, never zeros padded to the length asked (the
  //    release padded it: its RED is the action's own text, scripts/test-remote-save-safe.mjs ⑮)
  const caps = (dm.status && dm.status().info && dm.status().info.capabilities) || [];
  check('r7308 the real daemon says read-range-counted in its hello', Array.isArray(caps) && caps.includes('read-range-counted'), JSON.stringify(caps).slice(0, 200));
  const sysFile = ['/sys/devices/system/cpu/online', '/sys/kernel/mm/transparent_hugepage/enabled'].find((f) => { try { const st = fs.statSync(f); return st.size > 0 && fs.readFileSync(f).length < st.size; } catch { return false; } });
  if (!sysFile) console.log('  ⊘ SKIP r7308 the real short read — this machine has no kernel file whose stat says more than its read (sysfs absent)');
  else {
    const st = fs.statSync(sysFile), truth = fs.readFileSync(sysFile);
    const rr = await dm.fsReadRange(sysFile, 0, st.size);
    check(`r7308 a REAL short read on the real daemon (${sysFile}: stat ${st.size}, read ${truth.length}): the bytes READ, counted — never ${st.size} with zeros`,
      rr.counted === true && rr.data.length === truth.length && rr.data.equals(truth) && !rr.data.includes(0), `counted ${rr.counted}, ${rr.data.length} bytes, zeros ${rr.data.includes(0)}`);
  }
  // ── B-43ba road (i): THE TWO LINES THROUGH THIS REAL AGENT's COMMAND DOOR, on both of the hub's roads ──
  {
    const ROOT = process.env.VIBESPACE_AGENTD_ROOT, KEY = path.basename(ROOT), UNIT = UC.unitOf(KEY), FILE = path.join(DOOR_HOME, '.config', 'systemd', 'user', UNIT);
    const vars = { key: KEY, root: ROOT, node: process.execPath };
    const PLANTED = UC.render(UC.ACCEPTED_FORMS.find((f) => f.id === 'device-root').text, vars), CURED = UC.render(UC.CURED_FORM, vars);
    const insideOf = (text) => `VS-CURE CG 0::/user.slice/user@1000.service/app.slice/${UNIT}\n` + String(text).replace(/^VS-CURE CG .*\n?/gm, '');
    const calls = () => { try { return fs.readFileSync(path.join(DOOR_SC, 'calls'), 'utf-8').trim().split('\n').filter(Boolean); } catch { return []; } };
    const verbs = (c) => c.split(' ')[1];
    const viaRequest = (line, ms) => dm._request({ op: 'run-cmd', cmd: 'sh', args: ['-c', line], timeoutMs: ms, waitMs: ms + 5000, by: 'system:unit-cure' }, { asked: null });
    const viaBeforeOk = (line, ms) => dm._sendBeforeOk(dm._conn.mux, dm._conn.info, { op: 'run-cmd', cmd: 'sh', args: ['-c', line], timeoutMs: ms, by: 'system:unit-cure' }, { waitMs: ms + 5000 });
    // r10606: THE AGENT's OWN PATH decides which manager command the door reaches — its node folder stands first, and where that folder
    // holds a manager command the legs below would ask a REAL manager to read its files again. Proved first, through the door itself:
    // the command must resolve inside this run's scratch folder, else both roads are skipped BY NAME (PARTIAL)
    const where = String(((await viaRequest('command -v systemctl', 10000)) || {}).stdout || '').trim();
    const ours = where.startsWith(DOOR_SC + path.sep) || where.startsWith(DOOR_HOME + path.sep);
    if (!ours) console.log(`  ⊘ SKIP B-43ba door, both roads (PARTIAL): the agent's own PATH finds the manager command at ${where || 'nothing'}, outside this run's scratch folder — the legs would ask a REAL manager; not run`);
    else console.log(`  · B-43ba door: the agent's own PATH reaches the stand-in manager inside this run's scratch folder (${where})`);
    for (const [label, run] of ours ? [['the opened link\'s one send point (_request)', viaRequest], ['the send before the hello\'s ok (_sendBeforeOk)', viaBeforeOk]] : []) {
      fs.writeFileSync(FILE, PLANTED); fs.chmodSync(FILE, 0o640);
      await run('systemctl --user daemon-reload', 10000);
      fs.rmSync(path.join(DOOR_SC, 'calls'), { force: true });
      const r1 = await run(UC.readLine(), 10000);
      const p = UC.parseRead(r1.stdout);
      const word = (w) => (p.lines.find(([k]) => k === w) || [])[1];
      check(`B-43ba door, ${label}: the REAL door carries the read's ${UC.readLine().split('\n').length} lines and hands back the file's bytes WHOLE (${PLANTED.length} bytes), the agent's own root and its installer key`, r1.code === 0 && p.file === PLANTED && word('KEY') === KEY && word('ROOT') === ROOT && word('PATH') === FILE, String(r1.stdout).slice(0, 900) + ' / ' + String(r1.stderr || '').slice(0, 300));
      check(`B-43ba door, ${label}: the read asked the manager whether it answers (the installer's own test) and ONE show, nothing else`, calls().length === 2 && verbs(calls()[0]) === 'show-environment' && verbs(calls()[1]) === 'show', JSON.stringify(calls()));
      const v = UC.verdictOfRead(insideOf(r1.stdout));
      check(`B-43ba door, ${label}: the verdict over that reply (its cgroup line the unit's): CURE, the released form`, v.act === 'cure' && v.form === 'device-root' && v.accepted === PLANTED, JSON.stringify(v).slice(0, 300));
      fs.rmSync(path.join(DOOR_SC, 'calls'), { force: true });
      const r2 = await run(UC.cureLine(v), 20000);
      const b = UC.readBackVerdict(r2.stdout);
      check(`B-43ba door, ${label}: the REAL door carries the cure's quoted blocks — the cured text on disk byte for byte, its mode kept, read back «cured»`, b.cured && b.read === 'process' && fs.readFileSync(FILE, 'utf-8') === CURED && (fs.statSync(FILE).mode & 0o777) === 0o640, String(r2.stdout).slice(0, 600) + ' / ' + String(r2.stderr || '').slice(0, 300));
      check(`B-43ba door, ${label}: the cure asked one reload and one show — never a restart, a stop or a start`, calls().length === 2 && verbs(calls()[0]) === 'daemon-reload' && verbs(calls()[1]) === 'show', JSON.stringify(calls()));
      const cut = UC.verdictOfRead(insideOf(String(r1.stdout).replace('\nVS-CURE-FILE-END', 'VS-CURE-FILE-END')));
      check(`B-43ba door, RED (${label}): a reply one byte short at the file's end is HELD «not a text an installer wrote» — the legs above see a door that does not carry the bytes whole`, cut.act === 'hold' && cut.why === 'text', JSON.stringify(cut).slice(0, 200));
    }
    // 主开发 r10464 (1): A MACHINE WHOSE SYNC HAS NO DATA-ONLY FORM — a stand-in sync first on THIS run's path (handed with the run, the
    // agent's own environment untouched), its help without the form: the helper says so on the error stream, the write lands, the
    // verdict reads cured (the error stream never turns a verdict); the stand-in is never asked a data-only sync
    {
      const NOSYNC = path.join(DOOR_SC, 'nosync');
      fs.mkdirSync(NOSYNC, { recursive: true });
      fs.writeFileSync(path.join(NOSYNC, 'sync'), ['#!/bin/sh', 'case "$1" in --help) echo "Usage: sync [FILE]..."; echo "Synchronize cached writes to persistent storage"; exit 0;; esac', 'printf \'%s\\n\' "$*" >> "$SC_DIR/sync-calls"', 'exit 0'].join('\n') + '\n', { mode: 0o755 });
      const run = (line, ms) => dm._request({ op: 'run-cmd', cmd: 'sh', args: ['-c', line], env: { PATH: `${NOSYNC}:${DOOR_BIN}:${process.env.PATH}` }, timeoutMs: ms, waitMs: ms + 5000, by: 'system:unit-cure' }, { asked: null });
      fs.writeFileSync(FILE, PLANTED); fs.chmodSync(FILE, 0o640);
      await run('systemctl --user daemon-reload', 10000);
      const v = UC.verdictOfRead(insideOf((await run(UC.readLine(), 10000)).stdout));
      const r2 = await run(UC.cureLine(v), 20000);
      const b = UC.readBackVerdict(r2.stdout);
      const asked = (() => { try { return fs.readFileSync(path.join(DOOR_SC, 'sync-calls'), 'utf-8'); } catch { return ''; } })();
      check('B-43ba door, a machine whose sync has NO data-only form: the helper says so on the error stream, the cured text lands byte for byte, the verdict reads cured — and that sync is never asked a data-only sync',
        v.act === 'cure' && /no data-only sync/.test(String(r2.stderr || '')) && b.cured === true && fs.readFileSync(FILE, 'utf-8') === CURED && !/(^|\s)-d(\s|$)/m.test(asked), JSON.stringify({ stderr: String(r2.stderr || '').slice(0, 300), b, asked: asked.slice(0, 200) }));
    }
  }
} catch (e) {
  failed++; console.error('  ✗ threw:', e.stack || e.message);
} finally {
  dm.stop();
  endDaemonsAndWait(process.env.VIBESPACE_AGENTD_ROOT);
  await sleep(200);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
}
console.log(failed ? `\n${failed} FAILED` : '\nagentd big-read integrity test passed');
process.exit(failed ? 1 : 0);
