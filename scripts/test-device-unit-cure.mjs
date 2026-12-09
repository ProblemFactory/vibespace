#!/usr/bin/env node
// ROW B-43ba ROAD (i) — THE HUB CURES A PAIRED LINUX MACHINE's DEVICE UNIT BEFORE AN UPDATE (主开发 r10402 (C) R1–R9; fast, in-process
// plus one real sh per line over a stand-in systemctl; nothing of the machine's own systemd is asked). Legs:
//   ① THE TEXTS (R2, R3): the cured form is the tree installer's own heredoc (drift guard); THE CENSUS: every systemd unit text the
//      installer's history ever wrote is an accepted form or the cured one (git, guarded: a shallow checkout SKIPs by name).
//   ② STEP 1's VERDICT (R1): outside its unit ⇒ nothing (beside a stale file); cured by the manager ⇒ nothing (cured by hand too);
//      inside and not cured ⇒ cure only an accepted form; a person's edit, a link, another fragment, a quote, a silent manager ⇒ held.
//   ③ THE TWO LINES run by a real sh over a stand-in manager: step 1 reads the root, the key, the file's exact bytes and the manager's
//      show; step 2 writes the cured text with the file's own mode, reloads, reads back; a file changed between the two ⇒ CHANGED,
//      nothing written; the manager still reading another mode ⇒ held. RED: a copy of the module without the second check writes
//      over a person's edit.
//   ④ THE HELLO (R5, R6): an update due to a Linux agent waits for the read over the open link — pushed after a cure or a reading
//      of nothing to do, asked of the owner when the hub's gate asks, WAITING (never pushed) when held; the facts reach the row.
//      Pins: the hello's push carries !cureFirst; every door that makes a running agent update itself is reached only past it.
//   ⑤ THE ROW (R7): src/server/device-upgrade-watch.js keeps the hold (counted at a repeat) and the hub's act with its time; the
//      client's words say a conversation ends only on a reading inside the unit, and carry the hand command.
// Run: node scripts/test-device-unit-cure.mjs
import './scratch.mjs';
import fs from 'node:fs';
import net from 'node:net';
import crypto from 'node:crypto';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker, gateOf } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const verdictOk = (acts) => acts.some((l) => l && l.op === 'run-cmd' && l.by === 'system:unit-cure');
const UC = require('../src/device-unit-cure.js');
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf-8');
const tmp = scratch('unit-cure'); fs.mkdirSync(tmp, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, step = 25) { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } }

// ── ① THE TEXTS ──
console.log('① the texts: the cured form is the installer\'s own; the accepted forms are its history');
const heredocsOf = (src) => {
  const lines = String(src).split('\n'), out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^\s*cat > (.*)<<\s*([A-Za-z_]+)\s*$/.exec(lines[i]);
    if (!m) continue;
    const end = lines.indexOf(m[2], i + 1);
    if (end < 0) continue;
    const body = lines.slice(i + 1, end).join('\n') + '\n';
    if (body.includes('[Service]') && body.includes('vibespace-device.js')) out.push(body);
  }
  return out;
};
{
  const now = heredocsOf(read('scripts/vibespace-agentd-install.sh'));
  ok(now.length === 1 && now[0] === UC.CURED_FORM, 'CURED_FORM is byte for byte the tree installer\'s write_systemd_unit heredoc (a drift guard: the hub writes what the installer writes)', now);
  ok(UC.ACCEPTED_FORMS.every((f) => !f.text.includes('KillMode') && f.text.includes('Restart=always\nRestartSec=5\n')) && new Set(UC.ACCEPTED_FORMS.map((f) => f.text)).size === UC.ACCEPTED_FORMS.length, 'each accepted form is a released text with no kill mode, and none twice');
  ok(UC.CURED_FORM.includes('RestartSec=5\nKillMode=process\nOOMPolicy=continue\n') && UC.CURED_KILL_MODE === 'process', 'the cured form carries the two lines after RestartSec=5; the word for cured is the one shared word (src/agentd/reexec.js)');
  // THE CENSUS (R2): the history, read with git — every old-object read guarded (test-architecture §75); a shallow checkout SKIPs by name
  const git = (args) => spawnSync('git', args, { cwd: REPO, encoding: 'utf-8', timeout: 20000, maxBuffer: 8 * 1024 * 1024 });
  const shallow = git(['rev-parse', '--is-shallow-repository']);
  if (shallow.status !== 0 || String(shallow.stdout).trim() !== 'false') console.log(`  SKIP the history census: this checkout ${shallow.status !== 0 ? 'has no git history to read' : 'is shallow (a depth-1 checkout)'} — the accepted list is held to the history where the history is there`);
  else {
    const shas = String(git(['log', '--format=%H', 'HEAD', '--', 'scripts/vibespace-agentd-install.sh']).stdout || '').split('\n').filter((l) => /^[0-9a-f]{40}$/.test(l));
    const seen = new Map();
    let unread = 0;
    for (const sha of shas) {
      try {
        const r = git(['show', `${sha}:scripts/vibespace-agentd-install.sh`]);
        if (r.status !== 0) { unread++; continue; }
        for (const b of heredocsOf(r.stdout)) seen.set(b, sha.slice(0, 9));   // newest first: the last one kept is the commit that first wrote it
      } catch { unread++; }
    }
    const known = new Set([...UC.ACCEPTED_FORMS.map((f) => f.text), UC.CURED_FORM]);
    const missing = [...seen.keys()].filter((b) => !known.has(b)).map((b) => seen.get(b));
    const unseen = UC.ACCEPTED_FORMS.filter((f) => !seen.has(f.text)).map((f) => f.id);
    ok(shas.length > 0 && unread === 0 && missing.length === 0 && unseen.length === 0, `THE CENSUS (R2): the ${seen.size} unit texts the installer's history wrote (${shas.length} commits) are exactly the accepted forms and the cured one`, { missing, unseen, unread });
    ok(UC.ACCEPTED_FORMS.every((f) => seen.get(f.text) === f.first.slice(0, 9)), 'each accepted form names the commit that first wrote it', UC.ACCEPTED_FORMS.map((f) => [f.id, f.first, seen.get(f.text)]));
  }
}

// ── ② STEP 1's VERDICT ──
console.log('② step 1\'s verdict: from what runs (R1); the file decides only whether the hub may write (R2)');
const ROOT = '/home/u/.vibespace/agentd', KEY = 'agentd', UNIT = UC.unitOf(KEY), FPATH = `/home/u/.config/systemd/user/${UNIT}`, NODE = '/home/u/.vibespace/node/bin/node';
const vars = { key: KEY, root: ROOT, node: NODE };
const FORM_B = UC.render(UC.ACCEPTED_FORMS[1].text, vars), FORM_A = UC.render(UC.ACCEPTED_FORMS[0].text, vars), CURED = UC.render(UC.CURED_FORM, vars);
const HAND = FORM_B.replace('RestartSec=5\n', 'RestartSec=5\nKillMode=process\nOOMPolicy=continue\n');   // the owner's hand command: two lines, no mark
function answer({ root = ROOT, key = KEY, cg = `0::/user.slice/user-1000.slice/user@1000.service/app.slice/${UNIT}`, kill = 'control-group', fragment = FPATH, file = FORM_B, link = false, noRoot = false, silent = null } = {}) {
  if (noRoot) return 'VS-CURE NO-ROOT\n';
  const L = [`VS-CURE ROOT ${root}`, `VS-CURE KEY ${key}`, `VS-CURE PATH ${FPATH}`];
  if (cg) L.push(`VS-CURE CG ${cg}`);
  if (silent !== null) L.push(`VS-CURE SHOW-FAILED ${silent}`);
  else L.push(`VS-CURE SHOW KillMode=${kill}`, 'VS-CURE SHOW Restart=always', `VS-CURE SHOW FragmentPath=${fragment}`, 'VS-CURE SHOW DropInPaths=');
  if (link) L.push('VS-CURE LINK');
  else if (file === null) L.push('VS-CURE NO-FILE');
  else return L.join('\n') + '\nVS-CURE FILE-BEGIN\n' + file + 'VS-CURE-FILE-END\n';
  return L.join('\n') + '\n';
}
{
  const V = (o) => UC.verdictOfRead(answer(o));
  ok(V({ noRoot: true }).act === 'none' && V({ noRoot: true }).why === 'no-root', 'no root: not an installer\'s agent — nothing to do, no hold');
  const out = V({ cg: '0::/user.slice/user-1000.slice/session-3.scope' });
  ok(out.act === 'none' && out.why === 'outside' && out.inside === false, 'an agent OUTSIDE its installer-named unit: nothing to do, no hold — beside a stale file of today\'s text (R1)', out);
  const v1 = V({ cg: `1:name=systemd:/user.slice/user@1000.service/${UNIT}` });
  ok(v1.act === 'cure' && v1.inside === true, 'a cgroup v1 machine: its systemd line names the unit — inside');
  const cured = V({ kill: 'process', file: HAND });
  ok(cured.act === 'none' && cured.why === 'cured' && V({ kill: 'process', file: 'a person\'s own text\n' }).act === 'none', 'the manager reads the cured kill mode: nothing to write, no hold — a machine cured BY HAND (two lines, no mark) is never held and never written (R1)', cured);
  const cb = V(), ca = V({ file: FORM_A }), cc = V({ file: CURED });
  ok(cb.act === 'cure' && cb.form === 'device-root' && cb.accepted === FORM_B && cb.cured === CURED && ca.act === 'cure' && ca.form === 'agentd-root' && cc.act === 'cure' && cc.form === 'cured', 'inside, not cured: either released form is CURED (a machine paired long ago too), and the cured text the manager has not read is read again (R2)', { cb, ca, cc });
  const edit = V({ file: FORM_B.replace('RestartSec=5', 'RestartSec=10') });
  ok(edit.act === 'hold' && edit.why === 'text' && edit.read === 'control-group', 'a person\'s own edit: HELD, never touched — what the manager read is kept for the row', edit);
  ok(V({ file: HAND }).why === 'text', 'the hand text the manager has NOT read (no daemon-reload yet): held — the row\'s hand command finishes it');
  ok(V({ link: true }).why === 'link' && V({ fragment: '/etc/systemd/user/' + UNIT }).why === 'elsewhere' && V({ file: null }).why === 'no-file', 'a link, a unit the manager reads from another file, no file at the installer\'s place: held');
  const viaLink = UC.verdictOfRead(answer({ fragment: '/data/home/u/.config/systemd/user/' + UNIT }).replace(`VS-CURE PATH ${FPATH}`, `VS-CURE PATH ${FPATH}\nVS-CURE REAL /data/home/u/.config/systemd/user/${UNIT}`));
  ok(viaLink.act === 'cure', 'a home reached through a link: the manager names the file by its real path — the same file, cured', viaLink);
  const q = V({ root: "/home/u/it's", file: UC.render(UC.ACCEPTED_FORMS[1].text, { ...vars, root: "/home/u/it's" }) });
  ok(q.act === 'hold' && q.why === 'quote', 'a root holding a single quote: held (no text with a quote goes into a shell line)', q);
  const s = V({ silent: 'Failed to connect to bus: No medium found' });
  ok(s.act === 'hold' && s.why === 'silent' && gateOf(/No medium found/.test(s.words)) && !s.read, 'the manager does not answer: held, its own words kept, nothing claimed about its kill mode', s);
  const nocg = V({ cg: null });
  ok(nocg.act === 'cure' && nocg.inside === null, 'no cgroup line read: the doubt counts as inside (an installer\'s file is cured; the row says «may»)');
  ok(UC.verdictOfRead('').why === 'unread' && UC.verdictOfRead('garbage\n').why === 'unread', 'an answer with no line of its own: held (unread)');
  ok(V({ key: 'a b' }).why === 'key', 'a key that is not an installer key: held');
  let threw = 0; for (const bad of [{ key: 'a;b', accepted: 'x', cured: 'y' }, { key: KEY, accepted: "it's", cured: 'y' }, { key: KEY }]) { try { UC.cureLine(bad); } catch { threw++; } }
  ok(threw === 3, 'cureLine refuses a key that is not an installer key, a text with a single quote, a missing text');
  ok(UC.asksFirst('linux') && !UC.asksFirst('darwin') && !UC.asksFirst('win32'), 'only a Linux agent is read first (macOS and Windows: today\'s update)');
}

// ── ③ THE TWO LINES, run by a real sh over a stand-in manager ──
console.log('③ the two lines, run by a real sh over a stand-in manager');
const SC = path.join(tmp, 'sc'), BIN = path.join(SC, 'bin'), HOME = path.join(tmp, 'home'), AROOT = path.join(tmp, 'roots', 'agentd'), RUN = path.join(tmp, 'run');
for (const d of [BIN, path.join(HOME, '.config', 'systemd', 'user'), AROOT, RUN]) fs.mkdirSync(d, { recursive: true });
// THE STAND-IN MANAGER: it records each call; a daemon-reload reads each unit file's kill mode as a manager would; show answers it
fs.writeFileSync(path.join(BIN, 'systemctl'), [
  '#!/bin/sh',
  'printf \'%s\\n\' "$*" >> "$SC_DIR/calls"',
  'for a in "$@"; do last=$a; done',
  'case "$1 $2" in',
  '  "--user daemon-reload")',
  '    [ -e "$SC_DIR/reload-fails" ] && { echo "Failed to reload daemon: Access denied" >&2; exit 1; }',
  '    for f in "$HOME"/.config/systemd/user/*.service; do [ -f "$f" ] || continue; m=control-group; grep -qx "KillMode=process" "$f" && [ ! -e "$SC_DIR/stuck" ] && m=process; printf "%s\\n" "$m" > "$SC_DIR/mode.$(basename "$f")"; done',
  '    exit 0;;',
  '  "--user show")',
  '    [ -e "$SC_DIR/silent" ] && { echo "Failed to connect to bus: No medium found" >&2; exit 1; }',
  '    m=$(cat "$SC_DIR/mode.$last" 2>/dev/null || echo control-group)',
  '    printf "KillMode=%s\\nRestart=always\\nFragmentPath=%s\\nDropInPaths=\\n" "$m" "$HOME/.config/systemd/user/$last"',
  '    if [ "$m" = process ]; then echo OOMPolicy=continue; else echo OOMPolicy=stop; fi',
  '    exit 0;;',
  'esac',
  'exit 0',
].join('\n') + '\n', { mode: 0o755 });
const SH_ENV = { PATH: `${BIN}:${process.env.PATH || '/usr/bin:/bin'}`, HOME, LANG: 'C.UTF-8', VIBESPACE_DEVICE_ROOT: AROOT, XDG_RUNTIME_DIR: RUN, SC_DIR: SC };
const sh = (line) => spawnSync('sh', ['-c', line], { env: SH_ENV, encoding: 'utf-8', timeout: 20000 });
const calls = () => { try { return fs.readFileSync(path.join(SC, 'calls'), 'utf-8').trim().split('\n').filter(Boolean); } catch { return []; } };
const RKEY = 'agentd', RUNIT = UC.unitOf(RKEY), RFILE = path.join(HOME, '.config', 'systemd', 'user', RUNIT);
const rvars = { key: RKEY, root: AROOT, node: '/opt/node/bin/node' };
const insideOf = (text) => `VS-CURE CG 0::/user.slice/user@1000.service/app.slice/${RUNIT}\n` + text.replace(/^VS-CURE CG .*\n?/gm, '');   // as the agent's own child reads it
{
  const B = UC.render(UC.ACCEPTED_FORMS[1].text, rvars);
  fs.writeFileSync(RFILE, B); fs.chmodSync(RFILE, 0o640);
  sh('systemctl --user daemon-reload'); fs.rmSync(path.join(SC, 'calls'), { force: true });
  const r1 = sh(UC.readLine());
  const p = UC.parseRead(r1.stdout);
  const word = (w) => (p.lines.find(([k]) => k === w) || [])[1];
  ok(r1.status === 0 && word('ROOT') === AROOT && word('KEY') === RKEY && word('PATH') === RFILE && p.file === B, 'STEP 1 by a real sh: the root, the installer\'s key for it, the file\'s place and its EXACT bytes', { out: r1.stdout.slice(0, 800), err: r1.stderr });
  ok(calls().length === 1 && gateOf(/^--user show -p KillMode -p Restart -p FragmentPath -p DropInPaths agentd$/.test(calls()[0].replace(RUNIT, 'agentd'))) && !calls().some((c) => /reload|stop|restart|start/.test(c)), 'step 1 asks the manager ONE show of its unit, by name — no reload, no stop, no start', calls());
  ok(UC.verdictOfRead(r1.stdout).why === 'outside' || UC.verdictOfRead(r1.stdout).inside === null, 'this suite\'s own shell is in no such unit: outside (or not read) — the verdict reads the real line');
  fs.writeFileSync(RFILE, B.replace(/\n$/, '')); const nonl = UC.parseRead(sh(UC.readLine()).stdout).file;
  ok(nonl === B.replace(/\n$/, ''), 'a file with no line end at its end is read byte for byte too');
  fs.writeFileSync(RFILE, B); fs.chmodSync(RFILE, 0o640);
  const v = UC.verdictOfRead(insideOf(sh(UC.readLine()).stdout));
  ok(v.act === 'cure' && v.form === 'device-root', 'read inside its unit (the agent\'s own child), not cured, a released form: CURE', v);
  fs.rmSync(path.join(SC, 'calls'), { force: true });
  const r2 = sh(UC.cureLine(v));
  const b = UC.readBackVerdict(r2.stdout);
  ok(b.cured && b.read === 'process' && b.oom === 'continue' && b.reload === 'ok' && fs.readFileSync(RFILE, 'utf-8') === UC.render(UC.CURED_FORM, rvars), 'STEP 2: the cured text written, the manager read it again, its show reads KillMode=process — CURED', { out: r2.stdout, b });
  ok((fs.statSync(RFILE).mode & 0o777) === 0o640 && !fs.existsSync(RFILE + '.vs-cure'), 'the file keeps the mode of the file it replaced (cp -p); nothing left beside it (R4)', (fs.statSync(RFILE).mode & 0o777).toString(8));
  ok(calls().length === 2 && calls()[0] === '--user daemon-reload' && gateOf(/^--user show /.test(calls()[1])) && !calls().some((c) => /restart|stop|start/.test(c)), 'step 2 asks the manager to read its files again, then one show — NEVER a restart, a stop or a start', calls());
  // a person's edit between the two steps: CHANGED, nothing written, nothing reloaded
  fs.writeFileSync(RFILE, B); sh('systemctl --user daemon-reload');
  const v2 = UC.verdictOfRead(insideOf(sh(UC.readLine()).stdout));
  const EDIT = B.replace('RestartSec=5', 'RestartSec=7');
  fs.writeFileSync(RFILE, EDIT); fs.rmSync(path.join(SC, 'calls'), { force: true });
  const r3 = UC.readBackVerdict(sh(UC.cureLine(v2)).stdout);
  ok(r3.why === 'changed' && !r3.cured && fs.readFileSync(RFILE, 'utf-8') === EDIT && calls().length === 0, 'a file changed between the read and the write: CHANGED — the person\'s edit kept byte for byte, the manager not even asked (R4)', { r3, calls: calls() });
  // RED: a copy of the module WITHOUT the second check writes over that edit
  const M = mutantCopies('unit-cure', REPO);
  const src = read('src/device-unit-cure.js');
  const RED = M.load('src/device-unit-cure.js', anchored(src, '[ "$(cat "$F"; printf x)" != "\\${O}x" ]', 'false', 'the second check taken away'), 'no-second-check');
  sh(RED.cureLine(v2));
  ok(fs.readFileSync(RFILE, 'utf-8') === UC.render(UC.CURED_FORM, rvars), 'RED (the second check taken away): the person\'s edit is WRITTEN OVER — the leg above is red on it');
  // the manager that still reads another mode after the write: held, what it read kept
  fs.writeFileSync(RFILE, B); sh('systemctl --user daemon-reload'); fs.writeFileSync(path.join(SC, 'stuck'), '');
  const v3 = UC.verdictOfRead(insideOf(sh(UC.readLine()).stdout));
  const r4 = UC.readBackVerdict(sh(UC.cureLine(v3)).stdout);
  fs.rmSync(path.join(SC, 'stuck'));
  ok(!r4.cured && r4.why === 'readback' && r4.read === 'control-group', 'written and reloaded, but the manager still reads KillMode=control-group (a drop-in, say): NOT cured — held, what it read kept', r4);
  fs.writeFileSync(path.join(SC, 'silent'), '');
  const s1 = UC.verdictOfRead(insideOf(sh(UC.readLine()).stdout));
  fs.rmSync(path.join(SC, 'silent'));
  ok(s1.act === 'hold' && s1.why === 'silent' && gateOf(/No medium found/.test(s1.words)), 'a manager that does not answer the shell: held, with its own last words', s1);
  const nr = sh(UC.readLine().replace('R="${VIBESPACE_DEVICE_ROOT:-${VIBESPACE_AGENTD_ROOT:-}}"', 'R=""'));
  ok(UC.verdictOfRead(nr.stdout).why === 'no-root', 'no root in its environment: NO-ROOT, read by the real line');
}

// ── ④ THE HELLO ──
console.log('④ the hello: an update due to a Linux agent waits for the read, over the open link');
{
  const { DeviceManager } = require('../src/agentd/client.js');
  const bundle = path.join(tmp, 'bundle.js'); fs.writeFileSync(bundle, '// a bundle\n');
  const world = (answers, { held = null, pol = null } = {}) => {
    const facts = [], pushed = [], asked = [], runs = [];
    const dm = new DeviceManager({ dataDir: path.join(tmp, 'dm' + Math.random().toString(36).slice(2, 8)), bundlePath: bundle, version: '2.369.440', log: () => { }, transport: { kind: 'stream' }, onUnitCure: (f) => facts.push(f) });
    const mux = { control: () => { } };
    dm._conn = { mux, info: { platform: 'linux' }, pending: new Map() };
    dm.connect = async () => dm._conn;
    dm.runCmd = async (cmd, args, opts) => { runs.push({ cmd, args, by: opts && opts.by }); const a = answers.shift(); if (a instanceof Error) throw a; return { code: 0, stdout: a || '' }; };
    dm._upgrade = async (m, o) => { pushed.push(o); return {}; };
    dm._askUpgrade = (from) => { asked.push(from); };
    const sock = { destroy: () => { } };
    return { dm, facts, pushed, asked, runs, go: () => dm._cureThenUpdate('2.369.438', { mux, sock, platform: 'linux', held, pol }) };
  };
  const curedBack = 'VS-CURE WRITTEN\nVS-CURE RELOADED\nVS-CURE SHOW KillMode=process\nVS-CURE SHOW OOMPolicy=continue\nVS-CURE SHOW Restart=always\n';
  const w1 = world([answer({ cg: '0::/user.slice/session-2.scope' })]); await w1.go();
  ok(w1.runs.length === 1 && w1.runs[0].by === 'system:unit-cure' && w1.pushed.length === 1 && w1.facts[0].state === 'fine' && w1.facts[0].why === 'outside', 'outside its unit: ONE read, then the update pushed over the open link; the row told «fine»', { runs: w1.runs, facts: w1.facts });
  const w2 = world([answer(), curedBack]); await w2.go();
  ok(w2.runs.length === 2 && w2.pushed.length === 1 && w2.facts[0].state === 'cured' && w2.facts[0].read === 'process' && w2.facts[0].key === KEY, 'inside, a released form: read, cured, read back — THEN the update pushed; the row keeps what the hub did', w2.facts);
  const w3 = world([answer({ file: 'a person\'s own text\nExecStart=x\n' })]); await w3.go();
  ok(w3.runs.length === 1 && w3.pushed.length === 0 && w3.asked.length === 0 && w3.facts[0].state === 'held' && w3.facts[0].why === 'text' && w3.facts[0].read === 'control-group' && w3.facts[0].to === '2.369.440', 'a person\'s edit: the update WAITS — never pushed this hello; the row told why, what the manager read, and the version held', w3.facts);
  const w4 = world([answer(), 'VS-CURE WRITTEN\nVS-CURE RELOADED\nVS-CURE SHOW KillMode=control-group\n']); await w4.go();
  ok(w4.pushed.length === 0 && w4.facts[0].state === 'held' && w4.facts[0].why === 'readback', 'written but read back uncured: the update waits', w4.facts);
  const DP = require('../src/device-policy.js');
  const noRun = DP.reportOf({ allow: ['upgrade'], source: 'install' });
  const w5 = world([], { pol: noRun }); await w5.go();
  ok(!!noRun && !DP.allows(noRun, 'run') && w5.runs.length === 0 && w5.pushed.length === 0 && w5.facts[0].why === 'commands-off', 'the machine\'s own list leaves commands off: nothing run, the update waits, said (R6)', w5.facts);
  const w6 = world([Object.assign(new Error('refused'), { code: 'ask_expired' })]); await w6.go();
  ok(w6.pushed.length === 0 && w6.facts[0].why === 'asked', 'the hub\'s act gate refuses the read (cluster automation unanswered): the update waits, said', w6.facts);
  const w7 = world([Object.assign(new Error('run-cmd timeout'), { code: 'request-timeout' })]); await w7.go();
  ok(w7.pushed.length === 0 && w7.facts[0].why === 'door' && gateOf(/timeout/.test(w7.facts[0].words)), 'a door that does not answer: the update waits, its words kept', w7.facts);
  const w8 = world([answer({ cg: '0::/x/session-1.scope' })], { held: 'ask' }); await w8.go();
  ok(w8.asked.length === 1 && w8.pushed.length === 0, 'nothing to do and the hub\'s gate ASKS the owner: the ask goes (never a push past it)');
  const w9 = world([answer({ cg: '0::/x/session-1.scope' })]); w9.dm.runCmd = async (c, a, o) => { w9.runs.push(o); w9.dm._conn = null; return { code: 0, stdout: answer({ cg: '0::/x/session-1.scope' }) }; }; await w9.go();
  ok(w9.pushed.length === 0, 'the link gone while the read ran: nothing pushed (the next hello reads again)');
  // THE PINS: the hello holds the push; every door that makes a running agent update itself is reached only past the verdict (R5)
  const src = read('src/agentd/client.js');
  ok(gateOf(src.includes("const cureFirst = held !== 'deny' && this._transport.kind !== 'local' && UC.asksFirst(msg.platform) && msg.daemonVersion !== expected && led.tries <= 2 && DP.allows(pol, 'upgrade') && fs.existsSync(this._bundlePath) && this._mayPush(msg.daemonVersion, expected);"))
    && gateOf(src.includes('this._mayPush(msg.daemonVersion, expected) && !held && !cureFirst) {')) && src.includes("if (cureFirst) this._cureThenUpdate(msg.daemonVersion, { mux, sock, platform: msg.platform, held, pol });"),
  'the hello: an update due to a Linux agent is never pushed before `ok` — the read runs over the open link first');
  const calls = (re) => (src.match(re) || []).length;
  ok(calls(/this\._upgrade\(mux/g) === 3 && calls(/this\._askUpgrade\(/g) === 2 && calls(/this\._pushOverLink\(/g) === 1 && calls(/this\._cureThenUpdate\(/g) === 1,
    'R5\'s census: the agent is pushed an update at three places only — the hello (past !cureFirst), an allowed ask, and _pushOverLink (reached only from the read\'s verdict); the ask is entered only past it on Linux', { up: calls(/this\._upgrade\(mux/g), ask: calls(/this\._askUpgrade\(/g) });
}

// ── ④b THE HELLO, END TO END over the real Mux: a fake agent that says its platform, answers run-cmd as scripted, records its ops ──
console.log('④b the hello end to end (the real Mux): a Linux agent\'s update waits for the read; another platform\'s is pushed before ok');
{
  const { DeviceManager } = require('../src/agentd/client.js');
  const { Mux, PROTO_VERSION } = require('../src/agentd/mux.js');
  const SIG = require('../src/agentd-signature.js');
  const sb = path.join(tmp, 'signed-bundle.js'); fs.writeFileSync(sb, 'module.exports = { VERSION: "9.9.9" };\n');
  { const k = SIG.generateKeyPair({ crypto }); fs.writeFileSync(path.join(tmp, 'signed-bundle.manifest.json'), JSON.stringify(SIG.sign(k.privateKeyPem, fs.readFileSync(sb), '9.9.9', { crypto }))); }   // a throwaway release key: the push is this hub's to make
  let n = 0;
  const e2e = async (platform, stdout) => {
    const ops = [], acts = [], facts = [];
    const srv = net.createServer((sock) => {
      const mux = new Mux(sock, {
        onControl: (m) => {
          ops.push(m.op);
          if (m.op === 'hello') mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: '0.0.1', capabilities: [], platform });
          if (m.op === 'run-cmd') mux.control({ op: 'cmd-result', id: m.id, code: 0, stdout, stderr: '', timedOut: false });
          if (m.op === 'upgrade') mux.control({ op: 'upgrade-failed', code: 'test', error: 'not here' });
        },
        onData: (chan, buf) => mux.credit(chan, buf.length), onDead: () => { },
      });
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const s = await new Promise((res, rej) => { const c = net.connect(srv.address().port, '127.0.0.1'); c.on('connect', () => res(c)); c.on('error', rej); });
    const dm = new DeviceManager({ dataDir: path.join(tmp, `e2e-${++n}`), bundlePath: sb, version: '1.1.1', log: () => { }, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => s }, onAct: (l) => acts.push(l), onUnitCure: (f) => facts.push(f), machine: 'box1' });
    await Promise.race([dm.connect().catch(() => null), sleep(2500)]);
    await until(() => ops.includes('upgrade'), 1500);
    try { dm.stop(); } catch { } try { s.destroy(); } catch { } srv.close();
    return { ops, acts, facts };
  };
  const a = await e2e('linux', 'VS-CURE NO-ROOT\n');
  ok(a.ops.join() === 'hello,ok,run-cmd,upgrade' && a.facts[0].state === 'fine' && verdictOk(a.acts), 'a Linux agent: the hello\'s ok FIRST, then the read through its run-cmd (one act line, system:unit-cure), then the push over that link', { ops: a.ops, facts: a.facts });
  const h = await e2e('linux', answer({ file: 'a person\'s own text\nExecStart=x\n' }));
  ok(h.ops.join() === 'hello,ok,run-cmd' && h.facts[0].state === 'held' && h.facts[0].why === 'text', 'a Linux agent whose unit is a person\'s edit: read, and NO push — the link kept, the update waits', { ops: h.ops, facts: h.facts });
  const d = await e2e('darwin', '');
  ok(d.ops[0] === 'hello' && d.ops[1] === 'upgrade' && !d.ops.includes('run-cmd') && d.facts.length === 0, 'a macOS agent: the push before ok, as before — nothing read', d.ops);
}

// ── ⑤ THE ROW ──
console.log('⑤ the row: the hold counted, the hub\'s act kept with its time; the words');
{
  const W = require('../src/server/device-upgrade-watch.js');
  const logs = [];
  const wd = path.join(tmp, 'watch'); fs.mkdirSync(wd, { recursive: true });
  let t = 1_800_000_000_000;
  const w = W.create({ dataDir: wd, tickMs: 0, log: (l) => logs.push(l), now: () => t });
  w.onAgentUpgrade('cure', { hostKey: 'host-dial-a', machine: 'Box', state: 'held', why: 'text', read: 'control-group', key: KEY, inside: true, to: '2.369.440' });
  t += 60000;
  w.onAgentUpgrade('cure', { hostKey: 'host-dial-a', machine: 'Box', state: 'held', why: 'text', read: 'control-group', key: KEY, inside: true, to: '2.369.440' });
  const r1 = w.rowOf('host-dial-a');
  ok(!!r1 && !!r1.cure && r1.cure.held.why === 'text' && r1.cure.held.n === 2 && r1.cure.held.last === t && logs.filter((l) => /WAITS/.test(l)).length === 1, 'a hold: on the row (why, what was read, the version), a repeat at a later hello COUNTED, said in the log once', { r1, logs });
  w.onAgentUpgrade('cure', { hostKey: 'host-dial-a', machine: 'Box', state: 'cured', read: 'process', key: KEY });
  const r2 = w.rowOf('host-dial-a');
  ok(!r2.cure.held && r2.cure.did.at === t && r2.cure.did.read === 'process', 'the hub cured it: the hold goes, what was done is KEPT on the row with its time (R7)', r2);
  w.onAgentUpgrade('cure', { hostKey: 'host-dial-b', machine: 'Mac', state: 'fine', why: 'outside' });
  ok(w.rowOf('host-dial-b') === null, 'nothing to do: nothing on the row');
  w.onAgentUpgrade('cure', { hostKey: 'host-dial-c', machine: 'Pi', state: 'held', why: 'silent', to: '2.369.440' });
  w.onAgentUpgrade('matched', { hostKey: 'host-dial-c', version: '2.369.440' });
  ok(w.rowOf('host-dial-c') === null || !w.rowOf('host-dial-c').cure, 'a machine that reports the version (re-installed by its person): its hold goes');
  ok(w.onAgentUpgrade('cure', { hostKey: 'host-dial-d', state: 'bogus' }) === null && w.onAgentUpgrade('cure', { state: 'held' }) === null, 'a state it does not know, or no machine: nothing');
  await w.whenWritten?.();
  const w2 = W.create({ dataDir: wd, tickMs: 0, log: () => { } });
  ok(!!w2.rowOf('host-dial-a') && w2.rowOf('host-dial-a').cure.did.at === t, 'the hub\'s act outlives a restart (data/device-upgrades.json, `cures`)');
  // the client's words (src/lib/exit-access-dialog.js unitCureText) — read as text: a conversation ends only on a reading inside the unit
  const dlg = read('src/lib/exit-access-dialog.js');
  const fn = dlg.slice(dlg.indexOf('export function unitCureText('), dlg.indexOf('function upgradeLineOf('));
  ok(fn.length > 0 && gateOf(/hd\.read && hd\.read !== 'process'\s*\n\s*\? \(hd\.inside === null \? t\('Agent update to \{to\} waits: this machine\\'s agent runs under a setting that may end its conversations/.test(fn)) && (fn.match(/that ends its conversations/g) || []).length === 1 && (fn.match(/that may end its conversations/g) || []).length === 1,
    'R8: «ends its conversations» only on a kill mode the manager READ inside the unit; «may» where its control group was not read; an unread setting claims nothing', fn.slice(0, 300));
  ok(fn.includes('add the two lines KillMode=process and OOMPolicy=continue, run systemctl --user daemon-reload, and check that systemctl --user show -p KillMode vibespace-device-{key}.service prints KillMode=process. Do not restart it.') && fn.includes('Or run the install command again on that machine'), 'the hand command on the row is the measured one: the two lines, the re-read, the read-back, no restart (R7)');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const keys = [...fn.matchAll(/t\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const missing = keys.filter((k) => !zh.includes(JSON.stringify(k)) || !ja.includes(JSON.stringify(k)));
  ok(keys.length >= 19 && missing.length === 0, `every one of the row's ${keys.length} sentences has its zh and ja`, missing);
}
report();
