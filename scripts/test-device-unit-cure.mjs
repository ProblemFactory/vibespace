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
  ok(calls().length === 1 && gateOf(/^--user show -p KillMode -p Restart -p FragmentPath -p DropInPaths agentd$/.test(calls()[0].replace(RUNIT, 'agentd'))) && !calls().some((c) => ['daemon-reload', 'stop', 'restart', 'start'].includes(c.split(' ')[1])), 'step 1 asks the manager ONE show of its unit, by name — no reload, no stop, no start', calls());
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
  ok(calls().length === 2 && calls()[0] === '--user daemon-reload' && gateOf(/^--user show /.test(calls()[1])) && !calls().some((c) => ['stop', 'restart', 'start'].includes(c.split(' ')[1])), 'step 2 asks the manager to read its files again, then one show — NEVER a restart, a stop or a start', calls());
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
  // THE FOUR HAND LINES (r10421 (5)(b)), run AS WRITTEN by a real sh over the stand-in manager: the two lines added after RestartSec=5
  // only when absent, the re-read, the show — and run again, nothing doubled
  fs.writeFileSync(RFILE, B); sh('systemctl --user daemon-reload'); fs.rmSync(path.join(SC, 'calls'), { force: true });
  const HL = UC.handLines(RKEY), WANT = B.replace('RestartSec=5\n', 'RestartSec=5\nKillMode=process\nOOMPolicy=continue\n');
  const h1 = sh(HL.join('\n')), afterOne = fs.readFileSync(RFILE, 'utf-8'), c1 = calls();
  const h2 = sh(HL.join('\n'));
  ok(HL.length === 4 && h1.status === 0 && gateOf(/^KillMode=process$/m.test(h1.stdout)) && afterOne === WANT && c1.length === 2 && c1[0] === '--user daemon-reload' && gateOf(/^--user show -p KillMode /.test(c1[1])) && fs.readFileSync(RFILE, 'utf-8') === WANT && gateOf(/^KillMode=process$/m.test(h2.stdout)),
    'THE FOUR HAND LINES, run as written: the two lines after RestartSec=5, the re-read (never a restart), the show prints KillMode=process; run again, nothing doubled', { out: h1.stdout, err: h1.stderr, c1 });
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

// ── ④ THE READ's VERDICT through a scripted door (the hub's _unitCure: what each answer makes of the update) ──
console.log('④ the read through a scripted door: the update goes, or waits, said');
{
  const { DeviceManager } = require('../src/agentd/client.js');
  const bundle = path.join(tmp, 'bundle.js'); fs.writeFileSync(bundle, '// a bundle\n');
  const curedBack = 'VS-CURE WRITTEN\nVS-CURE RELOADED\nVS-CURE SHOW KillMode=process\nVS-CURE SHOW OOMPolicy=continue\nVS-CURE SHOW Restart=always\n';
  const scene = async (answers, pol = null) => {
    const facts = [], runs = [];
    const dm = new DeviceManager({ dataDir: path.join(tmp, 'dm' + Math.random().toString(36).slice(2, 8)), bundlePath: bundle, version: '2.369.440', log: () => { }, transport: { kind: 'stream' }, onUnitCure: (f) => facts.push(f) });
    const run = async (line, ms) => { runs.push({ line, ms }); const x = answers.shift(); if (x instanceof Error) throw x; return { code: 0, stdout: x || '' }; };
    const v = await dm._unitCure(pol, run);
    dm._saidUnitCure(v, '2.369.438', '2.369.440');
    return { v, facts, runs };
  };
  const w1 = await scene([answer({ cg: '0::/user.slice/session-2.scope' })]);
  ok(w1.runs.length === 1 && w1.runs[0].ms === 10000 && w1.v.act === 'none' && w1.facts[0].state === 'fine' && w1.facts[0].why === 'outside', 'outside its unit: ONE read (10 s at most), nothing to do — the update goes; the row told «fine»', w1.facts);
  const w2 = await scene([answer(), curedBack]);
  ok(w2.runs.length === 2 && w2.runs[1].ms === 20000 && w2.v.act === 'none' && w2.v.did === true && w2.facts[0].state === 'cured' && w2.facts[0].read === 'process' && w2.facts[0].key === KEY, 'inside, a released form: read, cured, read back — the update goes; the row keeps what the hub did', w2.facts);
  const w3 = await scene([answer({ file: 'a person\'s own text\nExecStart=x\n' })]);
  ok(w3.runs.length === 1 && w3.v.act === 'hold' && w3.facts[0].state === 'held' && w3.facts[0].why === 'text' && w3.facts[0].read === 'control-group' && w3.facts[0].to === '2.369.440' && w3.facts[0].inside === true, 'a person\'s edit: the update WAITS; the row told why, what the manager read inside the unit, and the version held', w3.facts);
  const w4 = await scene([answer(), 'VS-CURE WRITTEN\nVS-CURE RELOADED\nVS-CURE SHOW KillMode=control-group\n']);
  ok(w4.v.act === 'hold' && w4.facts[0].why === 'readback' && w4.facts[0].inside === true, 'written but read back uncured: the update waits (and the row still knows it was read inside)', w4.facts);
  const DP = require('../src/device-policy.js');
  const noRun = DP.reportOf({ allow: ['upgrade'], source: 'install' });
  const w5 = await scene([], noRun);
  ok(!!noRun && !DP.allows(noRun, 'run') && w5.runs.length === 0 && w5.facts[0].why === 'commands-off', 'the machine\'s own list leaves commands off: nothing run, the update waits, said (R6)', w5.facts);
  const w7 = await scene([Object.assign(new Error('run-cmd timeout'), { code: 'request-timeout' })]);
  ok(w7.v.act === 'hold' && w7.facts[0].why === 'door' && gateOf(/request-timeout/.test(w7.facts[0].words)), 'a door that does not answer: the update waits, its words kept', w7.facts);
  ok(UC.predatesUnit('2.161.9') && UC.predatesUnit('2.150.0') && !UC.predatesUnit('2.162.0') && !UC.predatesUnit('2.369.438') && !UC.predatesUnit('3.0.0') && !UC.predatesUnit('') && !UC.predatesUnit('dev'), 'an agent older than the installer\'s first unit (2.162.0) is never read; an unread version is read (r10421 (4))');
}

// ── ④b THE HELLO, END TO END over the real Mux: a fake agent that says its platform and version, answers run-cmd as scripted ──
console.log('④b the hello end to end (the real Mux): the read IN FRONT of the ok, the update in the release\'s place');
{
  const { DeviceManager } = require('../src/agentd/client.js');
  const { Mux, PROTO_VERSION } = require('../src/agentd/mux.js');
  const SIG = require('../src/agentd-signature.js');
  const sb = path.join(tmp, 'signed-bundle.js'); fs.writeFileSync(sb, 'module.exports = { VERSION: "9.9.9" };\n');
  { const k = SIG.generateKeyPair({ crypto }); fs.writeFileSync(path.join(tmp, 'signed-bundle.manifest.json'), JSON.stringify(SIG.sign(k.privateKeyPem, fs.readFileSync(sb), '9.9.9', { crypto }))); }   // a throwaway release key: the push is this hub's to make
  let n = 0;
  const e2e = async ({ platform = 'linux', from = '2.369.100', answers = [], actGate = null, settleMs = 1500 } = {}) => {
    const ops = [], acts = [], facts = [], runs = [];
    const srv = net.createServer((sock) => {
      const mux = new Mux(sock, {
        onControl: (m) => {
          ops.push(m.op);
          if (m.op === 'hello') mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: from, capabilities: [], platform });
          if (m.op === 'run-cmd') { runs.push(m); const a = answers.shift(); mux.control({ op: 'cmd-result', id: m.id, code: 0, stdout: a == null ? '' : a, stderr: '', timedOut: false }); }
          if (m.op === 'upgrade') mux.control({ op: 'upgrade-failed', code: 'test', error: 'not here' });
        },
        onData: (chan, buf) => mux.credit(chan, buf.length), onDead: () => { },
      });
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const s = await new Promise((res, rej) => { const c = net.connect(srv.address().port, '127.0.0.1'); c.on('connect', () => res(c)); c.on('error', rej); });
    const dm = new DeviceManager({ dataDir: path.join(tmp, `e2e-${++n}`), bundlePath: sb, version: '1.1.1', log: () => { }, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => s }, onAct: (l) => acts.push(l), onUnitCure: (f) => facts.push(f), machine: 'box1', ...(actGate ? { actGate } : {}) });
    let connected = null;
    await Promise.race([dm.connect().then(() => { connected = true; }, () => { connected = false; }), sleep(2500)]);
    await until(() => ops.includes('upgrade'), settleMs);
    try { dm.stop(); } catch { } try { s.destroy(); } catch { } srv.close();
    return { ops, acts, facts, runs, connected };
  };
  const curedBack = 'VS-CURE WRITTEN\nVS-CURE RELOADED\nVS-CURE SHOW KillMode=process\n';
  const a = await e2e({ answers: ['VS-CURE NO-ROOT\n'] });
  ok(a.ops.join() === 'hello,run-cmd,upgrade' && a.facts[0].state === 'fine' && a.acts.some((l) => l.op === 'run-cmd' && l.by === 'system:unit-cure' && l.ok === true), 'a Linux agent: the read through its run-cmd IN FRONT of the ok (one act line, system:unit-cure), then the push in the release\'s place — before any ok', { ops: a.ops, facts: a.facts });
  ok(a.connected !== true, '…and no link opens on that line: the fake agent refuses the bundle, and the push\'s own refusal branch ends the hello, as ever');
  const c = await e2e({ answers: [answer({ cg: `0::/user.slice/user@1000.service/app.slice/${UNIT}` }), curedBack] });
  ok(c.ops.join() === 'hello,run-cmd,run-cmd,upgrade' && c.facts[0].state === 'cured' && c.runs.length === 2 && gateOf(String(c.runs[1].args[1]).includes("\nU='vibespace-device-agentd.service'")), 'inside its unit, a released form: read, CURED, read back — all before the ok — then the push', { ops: c.ops, facts: c.facts });
  const h = await e2e({ answers: [answer({ file: 'a person\'s own text\nExecStart=x\n' })] });
  ok(h.ops.join() === 'hello,run-cmd,ok' && h.connected === true && h.facts[0].state === 'held' && h.facts[0].why === 'text', 'a person\'s edit: read, NO push — the link opens on the agent as it is (the ok after the read), the update waits', { ops: h.ops, facts: h.facts });
  const d = await e2e({ platform: 'darwin' });
  ok(d.ops.join() === 'hello,upgrade' && d.facts.length === 0, 'a macOS agent: the push before the ok, as before — nothing read', d.ops);
  const o = await e2e({ from: '2.150.0' });
  ok(o.ops.join() === 'hello,upgrade' && o.facts.length === 0, 'a Linux agent older than the installer\'s first unit: never read, the push as before (r10421 (4))', o.ops);
  // THE ASKED UPDATE (r10421 (2)): ONE consent — the update's own card first (its request carries `cure`), and its Allow covers the read
  const asked = [];
  const askGate = (answer2) => ({ verdict: () => ({ verdict: 'ask' }), check: async (req) => { asked.push(req); await sleep(50); return answer2; } });
  const k1 = await e2e({ answers: ['VS-CURE NO-ROOT\n'], actGate: askGate({ ok: true, ask: 'allowed', answeredBy: 'human:0123456789ab' }) });
  const readLine = k1.acts.find((l) => l.op === 'run-cmd');
  ok(k1.ops.join() === 'hello,ok,run-cmd,upgrade' && asked.length === 1 && asked[0].op === 'upgrade' && asked[0].cure === true && !!readLine && readLine.ask === 'allowed' && readLine.answeredBy === 'human:0123456789ab', 'an ASKED update: the link opens, ONE card (the update\'s, carrying cure), its Allow covers the read — nothing run before it — then the push; the read\'s act line carries that answer', { ops: k1.ops, asked, readLine });
  const k2 = await e2e({ answers: ['VS-CURE NO-ROOT\n'], actGate: askGate({ ok: false, code: 'hub_act_denied', ask: 'denied' }) });
  ok(k2.ops.join() === 'hello,ok' && k2.runs.length === 0, 'the update denied: nothing run on the machine, no push', k2.ops);
  const P = require('../src/hub-act-policy.js');
  const st1 = P.standingOf({ by: 'system:device-upgrade', machine: 'box1', kind: 'upgrade', cure: true }), st0 = P.standingOf({ by: 'system:device-upgrade', machine: 'box1', kind: 'upgrade' });
  ok(gateOf(st1.detail.includes("Before it updates, the hub checks and fixes the agent's service setting so that the update does not end the machine's conversations.")) && !st0.detail.includes('Before it updates') && st1.text === st0.text && st1.i18n.detail.length === 3 && st0.i18n.detail.length === 2, 'the update\'s card says it in ONE sentence, only for an update that carries cure; its title unchanged (the same standing item)', st1.detail);
  // r10430 THE LAW: AFTER ANY WAIT, A CONTINUATION ACTS ONLY ON A HANDSHAKE STILL OPEN; the send before the ok ENDS WITH ITS LINE; the
  // agent's own refusal is taken by its name. Each scene: a fake agent whose line DIES during the read (or the cure's second line);
  // the hub's own loop dials again and the second agent is already at the version — its link must be left alone
  const dial = async (DM, plan, { waitAfter = 150, onNext = null } = {}) => {
    const conns = [];
    let cur = null;
    const srv = net.createServer((sock) => {
      const me = { ops: [], i: conns.length }; conns.push(me);
      const beh = plan[Math.min(me.i, plan.length - 1)];
      let runs = 0;
      const mux = new Mux(sock, {
        onControl: (m) => {
          me.ops.push(m.op);
          if (m.op === 'hello') mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: beh.from, capabilities: [], platform: 'linux' });
          if (m.op === 'run-cmd') beh.run(m, mux, sock, ++runs);
          if (m.op === 'upgrade') mux.control({ op: 'upgrade-failed', code: 'test', error: 'not here' });
        },
        onData: (chan, buf) => mux.credit(chan, buf.length), onDead: () => { },
      });
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const next = () => new Promise((res, rej) => { const c = net.connect(srv.address().port, '127.0.0.1'); c.on('connect', () => { cur = c; res(c); }); c.on('error', rej); });
    await next();
    if (onNext) onNext(next);
    const facts = [], begun = [], acts = [];
    const dm = new DM({ dataDir: path.join(tmp, `dial-${++n}`), bundlePath: sb, version: '1.1.1', log: () => { }, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => cur }, onAct: (l) => acts.push(l), onUnitCure: (f) => facts.push(f), onUpgradeBegin: (a, b) => begun.push([a, b]), machine: 'box1' });
    const t0 = Date.now();
    let conn = null; try { conn = await Promise.race([dm.connect(), sleep(6000).then(() => null)]); } catch { conn = null; }
    const ms = Date.now() - t0;
    await sleep(waitAfter);
    const live = dm._conn;
    const tries = dm._ledgerRead('9.9.9').tries;
    try { dm.stop(); } catch { } try { cur.destroy(); } catch { } srv.close();
    return { conns, facts, begun, acts, conn, live, tries, ms, next };
  };
  // the first agent's line DIES at its `at`-th run (1: the read, 2: the cure's second line); the hub's next socket is made first (its loop
  // dials again after its back-off), and that agent is already at the version
  const atVersion = { from: '9.9.9', run: () => { } };
  const scene = (DM, at, opts = {}) => {
    const holder = {};
    const first = { from: '2.369.100', run: (m, mux, sock, k) => {
      if (k < at) { mux.control({ op: 'cmd-result', id: m.id, code: 0, stdout: answer({ cg: `0::/user.slice/user@1000.service/app.slice/${UNIT}` }), stderr: '', timedOut: false }); return; }
      (holder.next ? holder.next() : Promise.resolve()).then(() => sock.destroy(), () => sock.destroy());
    } };
    return dial(DM, [first, atVersion], { ...opts, onNext: (f) => { holder.next = f; } });
  };
  const judgeDied = (r) => r.conn !== null && !!r.live && !!r.live.info && r.live.info.daemonVersion === '9.9.9' && r.facts.length === 0 && r.begun.length === 0 && r.tries === 0 && !r.conns[0].ops.includes('ok') && !r.conns[0].ops.includes('upgrade') && r.acts.some((l) => l.op === 'run-cmd' && l.code === 'link-lost');
  const d1 = await scene(DeviceManager, 1);
  ok(judgeDied(d1) && d1.conns[0].ops.join() === 'hello,run-cmd' && d1.conns[1].ops.join() === 'hello,ok', 'r10430: the line DIES during the read — the read ends WITH it (its act line «link-lost»), no link opened on it, no try counted, no update begun, no row fact; the hub\'s next dial opens its own link, left alone', { conns: d1.conns, facts: d1.facts, tries: d1.tries, acts: d1.acts.map((l) => [l.op, l.code]) });
  const d2 = await scene(DeviceManager, 2);
  ok(judgeDied(d2) && d2.conns[0].ops.join() === 'hello,run-cmd,run-cmd' && d2.conns[1].ops.join() === 'hello,ok', 'r10430: the line DIES during the cure\'s second line — the same: nothing of that handshake acts, the next dial\'s link left alone', { conns: d2.conns, facts: d2.facts, tries: d2.tries });
  // THE REDS: a copy of the client WITHOUT the law (no gate, the read ending only by its own timer — shortened here to 900 ms)
  const MM = mutantCopies('unit-cure-client', REPO);
  const csrc = read('src/agentd/client.js');
  let m1 = anchored(csrc, 'then((v) => { if (settled) return; this._saidUnitCure(v,', 'then((v) => { this._saidUnitCure(v,', 'the continuation\'s guard taken away');
  m1 = anchored(m1, '(e) => { if (settled) return; this._saidUnitCure({', '(e) => { this._saidUnitCure({', 'the failure branch\'s guard taken away');
  m1 = anchored(m1, "off = gate && gate.onEnd ? gate.onEnd(() => { done(); said({ ok: false, code: 'link-lost' }); reject(lost()); }) : null;", 'off = null;', 'the read no longer ends with its line');
  m1 = anchored(m1, '{ waitMs: ms + 5000, gate }', '{ waitMs: 900, gate }', 'its wait shortened');
  const RED1 = MM.load('src/agentd/client.js', m1, 'no-law').DeviceManager;
  const r1 = await scene(RED1, 1, { waitAfter: 1200 });
  ok(!judgeDied(r1) && r1.facts.length > 0, 'RED (the law taken away): the read\'s late timer writes a row fact for a decided handshake (and opens a link on its dead line) — the leg above is red on it', { facts: r1.facts, live: r1.live && r1.live.info && r1.live.info.daemonVersion });
  // the agent's OWN refusal (its list changed since the greeting): op-refused under the read's id — taken by its name, at once
  const refuses = { from: '2.369.100', run: (m, mux) => mux.control({ op: 'op-refused', id: m.id, code: 'op-not-allowed', flag: 'run', error: 'this machine\'s allow list leaves run off' }) };
  const f1 = await dial(DeviceManager, [refuses]);
  ok(f1.conn !== null && f1.facts.length === 1 && f1.facts[0].why === 'commands-off' && f1.conns[0].ops.join() === 'hello,run-cmd,ok', 'the agent\'s own refusal of the read is taken BY ITS NAME — commands off, the link opens as it is (never read as silence)', { facts: f1.facts, ms: f1.ms, ops: f1.conns[0].ops });
  let m2 = anchored(csrc, "(m.op === 'cmd-result' || m.op === 'op-refused') && m.id === id", "m.op === 'cmd-result' && m.id === id", 'the refusal no longer taken');
  m2 = anchored(m2, '{ waitMs: ms + 5000, gate }', '{ waitMs: 900, gate }', 'its wait shortened');
  const RED2 = MM.load('src/agentd/client.js', m2, 'refusal-as-silence').DeviceManager;
  const f2 = await dial(RED2, [refuses]);
  ok(f2.facts.length === 1 && f2.facts[0].why === 'door', 'RED (the refusal not taken): it is read as the door\'s silence — the leg above is red on it', { facts: f2.facts, ms: f2.ms });
  ok(f1.ms < f2.ms, 'the refusal is taken AT ONCE: its hello ends before the red copy\'s, which waits out its whole wait (a control measured in this run)', { refusal: f1.ms, red: f2.ms });
  // THE PINS (R5): every door that makes a running agent update itself is reached only past the read's verdict on Linux
  const src = read('src/agentd/client.js');
  const calls = (re) => (src.match(re) || []).length;
  ok(gateOf(src.includes("const cureFirst = held !== 'deny' && this._transport.kind !== 'local' && UC.asksFirst(msg.platform) && !UC.predatesUnit(msg.daemonVersion)")) && gateOf(src.includes('this._cureBeforeOk(mux, msg, pol, gate).then((v) => { if (settled) return; this._saidUnitCure(v, msg.daemonVersion, expected); if (v.act === \'hold\') openLink(); else pushNow(); }'))
    && calls(/this\._upgrade\(mux/g) === 2 && calls(/pushNow\(\)/g) === 2 && calls(/this\._askUpgrade\(/g) === 1 && gateOf(src.includes('return (cure ? this._unitCure(')),
  'R5: the hello\'s push (pushNow, after the read when cureFirst) and the allowed ask (after its read) are the only two pushes; the read runs before either');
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
  const hr = w2.rowOf('host-dial-a');
  w.onAgentUpgrade('cure', { hostKey: 'host-dial-e', machine: 'Box', state: 'held', why: 'text', read: 'control-group', key: KEY, inside: true, to: '2.369.440' });
  const he = w.rowOf('host-dial-e').cure.held;
  w.onAgentUpgrade('cure', { hostKey: 'host-dial-f', machine: 'Box', state: 'held', why: 'readback', read: 'control-group', key: KEY, inside: true, to: '2.369.440' });
  ok(JSON.stringify(he.hand) === JSON.stringify(UC.handLines(KEY)) && he.rewrites === true && w.rowOf('host-dial-f').cure.held.rewrites === false && !!hr, 'the row serves the four hand lines with the hold, and whether the install command REWRITES a file that is not the installer\'s');
  // the client's words (src/lib/exit-access-dialog.js unitCureText / unitCureSteps) — read as text
  const dlg = read('src/lib/exit-access-dialog.js');
  const fn = dlg.slice(dlg.indexOf('const WEEK_MS = '), dlg.indexOf('function upgradeLineOf('));
  ok(fn.length > 0 && gateOf(/if \(hd\.read && hd\.read !== 'process'\) return hd\.inside === null \? t\('Agent update to \{to\} waits: its setting may end its conversations/.test(fn)) && (fn.match(/its setting ends its conversations/g) || []).length === 1 && (fn.match(/its setting may end its conversations/g) || []).length === 1,
    'R8: ONE short sentence — «ends its conversations» only on a kill mode read inside the unit; «may» without the cgroup line; an unread setting claims nothing', fn.slice(0, 300));
  ok(!fn.includes('keeps the conversations') && fn.includes('it fixes the setting before it stops the agent.') && fn.includes('it REPLACES this file with the installer\\\'s own text.') && fn.includes('now - c.did.at < WEEK_MS'), 'the install command fixes the setting BEFORE it stops the agent (never «keeps the conversations»: a terminal conversation ends at any agent exit), it replaces a file not the installer\'s, and the «fixed» fact leaves the row after a week (r10421 (5))');
  const sbm = read('src/lib/sidebar-mounts.js'), mag = read('src/lib/manage-agents.js');
  const FOLD = "const cs = unitCureSteps(h); const more = cs ? techFold(cs.split('\\n'), { summary: 'details', mono: true }) : null;";
  ok(gateOf(sbm.includes(FOLD)) && gateOf(mag.includes(FOLD)), 'the steps live one press away, in the house fold (plain-words techFold, «Details»), on the sidebar row and in Manage Agents (no new control)');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const keys = [...fn.matchAll(/t\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'")).concat(["Before it updates, the hub checks and fixes the agent's service setting so that the update does not end the machine's conversations."]);
  const missing = keys.filter((k) => !zh.includes(JSON.stringify(k)) || !ja.includes(JSON.stringify(k)));
  ok(keys.length >= 20 && missing.length === 0, `every one of the row's and the card's ${keys.length} sentences has its zh and ja`, missing);
}
report();
