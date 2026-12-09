#!/usr/bin/env node
// ROW B-43ba ROAD (i) — THE TWO LINES THROUGH A REAL DEVICE AGENT's COMMAND DOOR (主开发 r10421 (3); heavy: a real agent, build:agentd's
// bundle, in a scratch root). Leg ③ of test-device-unit-cure runs the two lines under a real sh, its ④ scripts the door, the measure's
// part K uses a stand-in door: none proves that the REAL door carries a line of many lines with quoted blocks and returns the file's
// bytes whole. If it did not, every machine would be held with «not a text an installer wrote», silently. Here:
//   a real agent (the hub's own client, its local road), a stand-in manager FIRST on the agent's spawn PATH (also in the planted home's
//   ~/.local/bin, which the agent puts first), and a planted home holding a released installer's unit for the agent's own root;
//   THE HUB's REAL CALLS through the door — the opened link's one send point (_request, the asked update's road) and the send before the
//   hello's ok (_sendBeforeOk, the hello's road) — ⇒ the reply's file bytes EQUAL the planted file's ⇒ the verdict «cure» ⇒ the cured
//   text on disk byte for byte (its mode kept) ⇒ the read-back «cured»; the stand-in manager asked one show, then one reload and one
//   show, never a restart. The agent's control group here is this run's, not a unit's: the reply's cgroup line is replaced by the unit's
//   before the verdict, said (a real manager's reading of it is the measure's part K).
//   ITS RED: the same reply with ONE byte lost at the file's end (what a door that trims its output would hand the hub) ⇒ held «text».
// Run: node scripts/test-device-unit-cure-door.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { endDaemonsAndWait } from './scratch.mjs';
import { agentdBundle } from './agentd-bundle.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const UC = require('../src/device-unit-cure.js');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-unit-door-'));
const ROOT = path.join(tmp, 'agentd'), HOME = path.join(tmp, 'home'), SC = path.join(tmp, 'sc'), BIN = path.join(SC, 'bin'), RUN = path.join(tmp, 'run');
for (const d of [ROOT, BIN, RUN, path.join(HOME, '.config', 'systemd', 'user'), path.join(HOME, '.local', 'bin')]) fs.mkdirSync(d, { recursive: true });
// THE STAND-IN MANAGER (test-device-unit-cure's): it records each call; a daemon-reload reads each unit file's kill mode as a manager
// would; show answers it. Placed twice: first on the PATH the agent inherits, and in the planted home's ~/.local/bin (the agent's own first)
const STANDIN = [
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
for (const f of [path.join(BIN, 'systemctl'), path.join(HOME, '.local', 'bin', 'systemctl')]) fs.writeFileSync(f, STANDIN, { mode: 0o755 });
const calls = () => { try { return fs.readFileSync(path.join(SC, 'calls'), 'utf-8').trim().split('\n').filter(Boolean); } catch { return []; } };

// the agent's environment (it inherits the hub's): its root, the planted home, the stand-in first, the manager's runtime folder named
process.env.VIBESPACE_AGENTD_ROOT = ROOT;
process.env.VIBESPACE_NODE_MODULES = path.join(repo, 'node_modules');
process.env.HOME = HOME;
process.env.PATH = `${BIN}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.XDG_RUNTIME_DIR = RUN;
process.env.SC_DIR = SC;
const KEY = path.basename(ROOT), UNIT = UC.unitOf(KEY), FILE = path.join(HOME, '.config', 'systemd', 'user', UNIT);
const vars = { key: KEY, root: ROOT, node: process.execPath };
const PLANTED = UC.render(UC.ACCEPTED_FORMS.find((f) => f.id === 'device-root').text, vars), CURED = UC.render(UC.CURED_FORM, vars);
const insideOf = (text) => `VS-CURE CG 0::/user.slice/user@1000.service/app.slice/${UNIT}\n` + String(text).replace(/^VS-CURE CG .*\n?/gm, '');

const version = require('../package.json').version;
const bundle = path.join(tmp, 'agentd.js');
await agentdBundle({ version, outfile: bundle });
const { DeviceManager } = require('../src/agentd/client.js');
const acts = [];
const dm = new DeviceManager({ dataDir: path.join(tmp, 'data'), bundlePath: bundle, version, log: () => { }, onAct: (l) => acts.push(l) });
try {
  dm.installLocal();
  await dm.connect();
  const viaRequest = (line, ms) => dm._request({ op: 'run-cmd', cmd: 'sh', args: ['-c', line], timeoutMs: ms, waitMs: ms + 5000, by: 'system:unit-cure' }, { asked: null });
  const viaBeforeOk = (line, ms) => dm._sendBeforeOk(dm._conn.mux, dm._conn.info, { op: 'run-cmd', cmd: 'sh', args: ['-c', line], timeoutMs: ms, by: 'system:unit-cure' }, { waitMs: ms + 5000 });
  for (const [label, run] of [['the opened link\'s one send point (_request)', viaRequest], ['the send before the hello\'s ok (_sendBeforeOk)', viaBeforeOk]]) {
    fs.writeFileSync(FILE, PLANTED); fs.chmodSync(FILE, 0o640);
    await run('systemctl --user daemon-reload', 10000);
    fs.rmSync(path.join(SC, 'calls'), { force: true });
    const r1 = await run(UC.readLine(), 10000);
    const p = UC.parseRead(r1.stdout);
    const word = (w) => (p.lines.find(([k]) => k === w) || [])[1];
    ok(r1.code === 0 && p.file === PLANTED && word('KEY') === KEY && word('ROOT') === ROOT && word('PATH') === FILE, `${label}: the REAL door carries the read's ${UC.readLine().split('\n').length} lines and hands back the file's bytes WHOLE (${PLANTED.length} bytes), the agent's own root and its installer key`, { stdout: String(r1.stdout).slice(0, 900), stderr: r1.stderr });
    ok(calls().length === 1 && /^--user show /.test(calls()[0]), `${label}: the read asked the manager ONE show, nothing else (the stand-in first on the agent's spawn PATH)`, calls());
    const v = UC.verdictOfRead(insideOf(r1.stdout));
    ok(v.act === 'cure' && v.form === 'device-root' && v.accepted === PLANTED, `${label}: the verdict over that reply (its cgroup line the unit's): CURE, the released form`, v);
    fs.rmSync(path.join(SC, 'calls'), { force: true });
    const r2 = await run(UC.cureLine(v), 20000);
    const b = UC.readBackVerdict(r2.stdout);
    ok(b.cured && b.read === 'process' && fs.readFileSync(FILE, 'utf-8') === CURED && (fs.statSync(FILE).mode & 0o777) === 0o640, `${label}: the REAL door carries the cure's quoted blocks — the cured text on disk byte for byte, its mode kept, read back «cured»`, { out: r2.stdout, err: r2.stderr, b });
    ok(calls().length === 2 && calls()[0] === '--user daemon-reload' && /^--user show /.test(calls()[1]) && !calls().some((c) => /restart|stop|start/.test(c)), `${label}: the cure asked one reload and one show — never a restart`, calls());
    // RED: the same reply with ONE byte lost at the file's end — what a door that trims its output would hand the hub
    const cut = UC.verdictOfRead(insideOf(String(r1.stdout).replace('\nVS-CURE-FILE-END', 'VS-CURE-FILE-END')));
    ok(cut.act === 'hold' && cut.why === 'text', `RED (${label}): a reply one byte short at the file's end is HELD «not a text an installer wrote» — the legs above see a door that does not carry the bytes whole`, cut);
  }
  ok(acts.filter((l) => l.op === 'run-cmd' && l.by === 'system:unit-cure').length >= 6, 'every run through the door is ONE act line by its own asker name, on both roads', acts.map((l) => [l.op, l.by, l.ok]));
} catch (e) {
  ok(false, `the real agent's scene did not finish: ${(e && e.stack) || e}`);
} finally {
  try { dm.stop(); } catch { }
  try { endDaemonsAndWait(ROOT); } catch { }   // the agent this suite started, by its own root
}
report();
