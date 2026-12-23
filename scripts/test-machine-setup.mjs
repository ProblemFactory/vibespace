#!/usr/bin/env node
// THE PAIRING DOES IT (lane machine-needs-at-pairing pick 3 — 主开发's law 3 and Q1–Q4; the owner 2026-11-13: «需要 ffmpeg 之类的事情
// 不能在安装的时候自动解决吗？») — fast: read + in-process + a real bash:
//   ① THE SHEET'S STEP ② (src/lib/sidebar-mounts.js): «what this device will be used for» sits between the system and the command;
//      the defaults (Windows' desktop set and a Mac's screen set ticked; a Mac's Screen Sharing — it listens on the local network —
//      and Linux's xpra unticked); the tick IS the command's flag (-Setup / --setup); the rows' facts come from the PURE rows
//   ② THE AGENT'S SETUP MODES (src/agentd/setup-mode.js through agentd.js, run on this box): an unknown word exits 2; a plan this machine cannot run is
//      refused by name; a need not met exits 4 with its ✗ line — said, never the pairing's end
//   ③ THE MAC / LINUX INSTALLER (scripts/vibespace-agentd-install.sh): its setup block run in a real bash under `set -euo pipefail`
//      with a stand-in agent — a need not met is SAID in the last lines and the script goes on (law 3); the xpra plan runs under
//      sudo; RED CONTROL: the block without its `|| true` guards ends the script at the first unmet need
//   ④ THE WINDOWS INSTALLER (scripts/vibespace-agentd-install.ps1 — read; no PowerShell here): -Setup; the setup after the agent
//      runs; ffmpeg through the agent; TightVNC in the agent's ONE administrator window (visible then, a child of it — its exit is
//      never the task's), inline when already administrator, alone with -NoElevate (Q2); its result read off port 5900; the
//      summary LAST
//   ⑥ CAN IT KEEP A TERMINAL (row B-fb3d, 主开发 r15441 3): the agent's own look and words as the installers' ONE last line — nothing is
//      installed, a machine that can keep them is told nothing, a bundle that cannot be asked is not started; it never ends the pairing
//      (RED: its guard cut)
import './scratch.mjs';   // B-ba47: a suite runs on a home of its own, decided at import — a NEW one takes the import first
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url); // pick 3d: the PURE rows and setup-mode's answer, read directly
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 700) : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

console.log('① THE SHEET\'S STEP ②');
const sm = read('src/lib/sidebar-mounts.js');
const at = (re) => { const m = re.exec(sm); return m ? m.index : -1; };
const iOs = at(/const s1 = step\('os'/), iNeeds = at(/const sN = step\('needs', tr\('What this device will be used for'\)\)/), iCopy = at(/const s2 = step\('copy'/);
ok(iOs > 0 && iOs < iNeeds && iNeeds < iCopy, '«What this device will be used for» is step ② — after the system, before the command (the tick changes it)', { iOs, iNeeds, iCopy });
ok(verdictOf(/const setupOn = \{ win: \{ desktop: true \}, mac: \{ mac: true, sharing: false \}, linux: \{ xpra: false \} \};/.test(sm)), 'the defaults (主开发 Q1 / Q4): Windows\' desktop set and a Mac\'s screen set ticked; a Mac\'s Screen Sharing and Linux\'s xpra unticked');
ok(gateOf(/\+ setupArg\(k\);/.test(sm)) && gateOf(/-Setup ' \+ on\.join\(','\)/.test(sm)) && gateOf(/--setup ' \+ on\.join\(','\)/.test(sm)) && verdictOf(/cb\.onchange = \(\) => \{ setupOn\[k\]\[n\.key\] = cb\.checked; setOs\(k\); \};/.test(sm)), 'the tick IS the command: -Setup / --setup appended by the ONE builder, re-drawn by the ONE switch');
ok(gateOf(/FFI\.FFMPEG\.label, publisher: FFI\.FFMPEG\.publisher, mb: Math\.round\(MB\(FFI\.FFMPEG\.bytes\)\)/.test(sm)) && verdictOf(/MDM\.TIGHTVNC\.label, mb: MB\(MDM\.TIGHTVNC\.bytes\)/.test(sm)), 'each thing by name, source and size from the PURE rows (src/ffmpeg-install.js, TIGHTVNC) — never a copy in the page');
ok(gateOf(/listens on the local network/.test(sm)) && gateOf(/listens on this PC only \(127\.0\.0\.1 and ::1, port 5900\)/.test(sm)) && verdictOf(/it listens on nothing/.test(sm)), 'what each listens on is said before the copy: ffmpeg nothing; TightVNC this PC only; a Mac\'s Screen Sharing the local network');
ok(verdictOf(/if \(k === 'win' && winNoElevate && setupOn\.win\.desktop\)[^\n]*TightVNC alone still asks/.test(sm)), 'Q2: with normal rights, the sheet says TightVNC alone still asks once');

console.log('② THE AGENT\'S SETUP MODES');
{
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-setup-'));
  const run = (...a) => { const r = spawnSync(process.execPath, [path.join(REPO, 'src/agentd/agentd.js'), ...a], { encoding: 'utf8', timeout: 60000, env: { ...process.env, HOME: T, VIBESPACE_AGENTD_ROOT: path.join(T, 'root'), VIBESPACE_DEVICE_ROOT: path.join(T, 'root') } }); return { rc: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
  const bogus = run('--setup', 'bogus'), plan = run('--setup-plan', 'nothing'), vnc = run('--setup-plan', 'tightvnc'), ff = run('--setup', 'ffmpeg');
  ok(bogus.rc === 2 && plan.rc === 2, 'an unknown word exits 2 (nothing done)', { bogus, plan });
  ok(process.platform === 'win32' || (vnc.rc === 3 && verdictOf(/Windows/.test(vnc.out))), 'a plan this machine cannot run is refused by name (TightVNC off Windows: exit 3)', vnc);
  ok(process.platform === 'win32' || (ff.rc === 4 && verdictOf(/ffmpeg: .*Windows/.test(ff.out))), 'a need not met exits 4 with its line — said, never fatal (ffmpeg off Windows)', ff);
  fs.rmSync(T, { recursive: true, force: true });
}

console.log('③ THE MAC / LINUX INSTALLER, its setup block in a real bash');
{
  const sh = read('scripts/vibespace-agentd-install.sh');
  const i = sh.indexOf('# WHAT THIS MACHINE WILL BE USED FOR (lane machine-needs-at-pairing pick 3');
  const block = i >= 0 ? sh.slice(i) : '';
  ok(gateOf(block) && gateOf(/--setup\) SETUP="\$2"; shift 2;;/.test(sh)) && sh.indexOf(block) > sh.indexOf('retire_siblings\n'), 'the setup block opens the installer\'s LAST part — after the agent runs and the older installs are retired (the pairing is done first)');
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-setup-sh-'));
  fs.mkdirSync(path.join(T, 'root/current'), { recursive: true });
  // the installer reads sudo's password from /dev/tty (curl | bash has no stdin); a suite has no terminal, so its copy reads /dev/null —
  // with no terminal at all the real line fails before sudo and is SAID ✗ (the declined case below)
  fs.writeFileSync(path.join(T, 'block.sh'), block.split('< /dev/tty').join('< /dev/null'));
  fs.writeFileSync(path.join(T, 'agent'), '#!/bin/sh\ncase "$*" in *--setup-plan*) echo "echo PLAN-RAN"; exit 0;; *--setup*) echo "→ opened Screen & System Audio Recording — switch vibespace-screen on there"; echo "✗ could not open Accessibility (x) — open it by hand"; exit 4;; esac\n', { mode: 0o755 });
  const bash = (osName, setup, sudoOk, file = 'block.sh') => spawnSync('bash', ['-c', `set -euo pipefail; uname() { echo ${osName}; }; sudo() { [ "${sudoOk}" = yes ] && { shift 0; "$@"; } < /dev/null; }; ROOT=${T}/root; NODE_BIN=${T}/agent; SETUP=${setup}; source ${T}/${file}; echo SCRIPT-WENT-ON`], { encoding: 'utf8', timeout: 30000 });
  const mac = bash('Darwin', 'mac,sharing', 'no'), lin = bash('Linux', 'xpra', 'yes'), linNo = bash('Linux', 'xpra', 'no');
  ok(mac.status === 0 && gateOf(/SCRIPT-WENT-ON/.test(mac.stdout)) && gateOf(/What this machine will be used for:\n  → opened Screen & System Audio Recording[\s\S]*  ✗ could not open Accessibility/.test(mac.stdout)) && verdictOf(/the pairing is done; a need not met keeps its button/.test(mac.stdout)), 'a Mac: the panes the agent opened and the one it could not are SAID in the last lines, and the script goes on (law 3)', mac.stdout);
  ok(lin.status === 0 && gateOf(/PLAN-RAN/.test(lin.stdout)) && gateOf(/✓ xpra: installed/.test(lin.stdout)) && verdictOf(/SCRIPT-WENT-ON/.test(lin.stdout)), 'Linux: the xpra plan from the agent runs under sudo, said ✓', lin.stdout);
  ok(linNo.status === 0 && gateOf(/✗ xpra: not installed \(sudo was declined/.test(linNo.stdout)) && verdictOf(/SCRIPT-WENT-ON/.test(linNo.stdout)), 'Linux, sudo declined: ✗ said, the script goes on', linNo.stdout);
  fs.writeFileSync(path.join(T, 'unguarded.sh'), block.replace(/ \|\| true # exit 4[^\n]*/, '').replace(/PRC=0; PLAN=\$\(([^\n]*)\) \|\| PRC=\$\? # set -e[^\n]*/, 'PLAN=$($1); PRC=$?'));
  const red = bash('Darwin', 'mac', 'no', 'unguarded.sh');
  ok(red.status !== 0 && !/SCRIPT-WENT-ON/.test(red.stdout), 'RED CONTROL: without its guards, the first unmet need ends the script under set -e (the pairing\'s end) — the guards are what keep it going', { status: red.status });
  fs.rmSync(T, { recursive: true, force: true });
}

console.log('④ THE WINDOWS INSTALLER (read)');
{
  const ps = read('scripts/vibespace-agentd-install.ps1');
  const iSetup = ps.indexOf("if ($Setup -match '(^|,)desktop(,|$)')"), iRun = ps.indexOf('-> starting daemon with dial-out'), iPersist = ps.indexOf("$persist = 'none (re-run this command after a reboot)'");
  ok(gateOf(/\[string\]\$Setup/.test(ps)) && iRun > 0 && iRun < iSetup && iSetup < iPersist, '-Setup desktop runs after the agent is started (the pairing done) and before its one administrator moment');
  ok(gateOf(/--setup ffmpeg 2>&1 \| Tee-Object -Variable ffOut \| Out-Host/.test(ps)) && verdictOf(/--setup-plan tightvnc/.test(ps)), 'ffmpeg through the agent\'s own setup (shown as it goes); TightVNC\'s commands from the agent\'s PURE plan');
  ok(gateOf(/if \(\$vncCmds\) \{ \$reg = \$reg \+ "`n" \+ 'powershell\.exe -NoProfile -ExecutionPolicy Bypass -EncodedCommand ' \+ \(VsEnc \$vncCmds\) \+ "`n" \+ 'exit 0' \}/.test(ps)) && verdictOf(/if \(\$vncCmds\) \{ \$proc = Start-Process powershell\.exe -Verb RunAs -Wait -PassThru -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-EncodedCommand',\$enc \}/.test(ps)), 'TightVNC rides the agent\'s ONE administrator window — visible then (its password typed there), a child of it, so the window\'s exit stays the task\'s');
  ok(gateOf(/if \(\$vncCmds\) \{ powershell\.exe -NoProfile -ExecutionPolicy Bypass -EncodedCommand \(VsEnc \$vncCmds\) \}/.test(ps)) && verdictOf(/if \(\$NoElevate -and \$vncCmds\) \{/.test(ps)), 'already administrator: TightVNC inline in that console; -NoElevate: TightVNC alone asks ONE prompt (Q2)');
  ok(gateOf(/TightVNC's result is what listens now/.test(ps)) && verdictOf(/Get-NetTCPConnection -LocalPort 5900 -State Listen/.test(ps)), 'TightVNC\'s result is what listens on 5900 afterwards — never the window\'s exit');
  const iSummary = ps.lastIndexOf("Write-Host 'What this machine will be used for:'");
  ok(iSummary > ps.indexOf('function Get-VsDial') && !/exit \d/.test(ps.slice(iSummary)), 'the summary comes after the older installs are retired, with only the one line about terminals (⑥) below it, and ends nothing: the pairing stays done');
}


console.log('⑤ THE READER\'S LIST ON PICK 3 (主开发 15:15Z — pick 3d)');
{
  // «already installed» only when nothing is left to do
  let SM = null; try { SM = require(path.join(REPO, 'src/agentd/setup-mode.js')); } catch { SM = null; }
  const M = require(path.join(REPO, 'src/desktop-apps.js'));
  const facts = { platform: 'linux', apt: '/usr/bin/apt-get', distro: 'debian', codename: 'bookworm', aptXpra: '3.1', sudo: true };
  const present = M.xpraInstallPlan({ ...facts, xpra: '6.5.3' });
  const A = SM && typeof SM.planAnswer === 'function' ? SM.planAnswer(present) : null, B = SM && typeof SM.planAnswer === 'function' ? SM.planAnswer({ ...present, packages: [] }) : null;
  ok(gateOf(present.already) && present.packages.length > 0 && gateOf(A) && A.rc === 0 && A.text === present.script && gateOf(B) && B.rc === 5, '--setup-plan says «there already» (exit 5) ONLY when the plan has nothing left to do: xpra present with its companions still to install ⇒ the plan runs', { already: present.already, packages: present.packages, A: A && A.rc, B: B && B.rc });
  // Linux: the text sudo runs is the plan's stdout only — the agent's stderr never joins it
  const sh = read('scripts/vibespace-agentd-install.sh');
  const block = sh.slice(Math.max(0, sh.indexOf('# WHAT THIS MACHINE WILL BE USED FOR (lane machine-needs-at-pairing pick 3')));
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-setup-err-'));
  fs.mkdirSync(path.join(T, 'root/current'), { recursive: true });
  fs.writeFileSync(path.join(T, 'block.sh'), block.split('< /dev/tty').join('< /dev/null'));
  fs.writeFileSync(path.join(T, 'agent'), '#!/bin/sh\ncase "$*" in *--setup-plan*) echo "(node:4242) Warning: a stand-in warning line on stderr" >&2; echo "echo PLAN-RAN"; exit 0;; esac\nexit 0\n', { mode: 0o755 });
  const r = spawnSync('bash', ['-c', `set -euo pipefail; uname() { echo Linux; }; sudo() { printf '%s' "$3" > ${T}/ran.sh; }; ROOT=${T}/root; NODE_BIN=${T}/agent; SETUP=xpra; source ${T}/block.sh; echo SCRIPT-WENT-ON`], { encoding: 'utf8', timeout: 20000 });
  const ran = fs.existsSync(path.join(T, 'ran.sh')) ? fs.readFileSync(path.join(T, 'ran.sh'), 'utf8') : null;
  ok(r.status === 0 && ran === 'echo PLAN-RAN', 'Linux: what sudo runs is the plan\'s STDOUT only — a warning the agent writes on stderr never becomes root shell text', { ran, status: r.status });
  fs.rmSync(T, { recursive: true, force: true });
  // Windows: an optional need can never end the installer (read — no PowerShell here; the owner's first run checks it)
  const ps = read('scripts/vibespace-agentd-install.ps1');
  const iS = ps.indexOf("if ($Setup -match '(^|,)desktop(,|$)')"), seg = iS >= 0 ? ps.slice(iS, ps.indexOf("$persist = 'none", iS)) : '';
  const iC = seg.indexOf("$ErrorActionPreference = 'Continue'"), iT = seg.indexOf('  try {'), iFf = seg.indexOf('--setup ffmpeg'), iVnc = seg.indexOf('--setup-plan tightvnc'), iCatch = seg.indexOf("  } catch { $setupLines += ('x the setup stopped: "), iFin = seg.indexOf('  finally { $ErrorActionPreference = $eapWas }');
  ok(iC > 0 && iC < iT && iT < iFf && iFf < iVnc && iVnc < iCatch && iCatch < iFin, 'Windows: the two setup calls run under ErrorActionPreference Continue inside try — anything thrown is SAID and the installer goes on to register its task (the preference restored after)', { iC, iT, iFf, iVnc, iCatch, iFin });
  // step ②'s words: what will be installed, from where, with whose key, what persists, what runs as administrator / root
  const sm = read('src/lib/sidebar-mounts.js');
  const ffRow = (sm.match(/tr\('\{app\} \(\{publisher\}, \{mb\} MB, \{licence\}\)[^\n]*/) || [''])[0], xRow = (sm.match(/tr\('From the distribution, or from xpra\.org[^\n]*/) || [''])[0];
  ok(gateOf(/from its release on GitHub \(\{where\}\) into \{folder\}/.test(ffRow)) && gateOf(/VibeSpace did not build it/.test(ffRow)) && gateOf(/as administrator/.test(ffRow)) && gateOf(/where: FFI\.FFMPEG\.url\.replace\(\/\^https:\\\/\\\/\(github\\\.com/.test(ffRow)) && verdictOf(/folder: FFI\.FFMPEG_FOLDER/.test(ffRow)), 'step ② (Windows): the ffmpeg row says where from (its release address) and where it lands, that VibeSpace did not build it, and who runs it — from the PURE row', ffRow.slice(0, 200));
  // the sheet's own count (pick 3g): step ② «what this device will be used for» made the pairing FOUR steps — the intro says so in every language
  const zhD = read('src/lib/i18n-zh.js'), jaD = read('src/lib/i18n-ja.js');
  ok(gateOf(/tr\('Paired as "\{id\}"\. Put it on the device in four steps:'/.test(sm)) && !/in three steps/.test(sm) && gateOf(zhD.includes('分四步装到设备上')) && verdictOf(jaD.includes('次の 4 ステップ')), 'the sheet\'s intro says FOUR steps (system, what for, copy, run) — en / zh / ja');
  ok(gateOf(M.XPRA_APT_PACKAGES.every((p) => new RegExp(`\\b${p}\\b`).test(xRow))) && gateOf(/stays an apt source/.test(xRow)) && gateOf(new RegExp(`held at ${M.XPRA_PIN_MAJOR}\\.x`).test(xRow)) && gateOf(/one sudo/.test(xRow)) && verdictOf(/SHA-256/.test(xRow)), 'step ② (Linux): the xpra row names every package the plan installs (XPRA_APT_PACKAGES), that xpra.org stays an apt source, the 6.x hold, the key file\'s SHA-256, and the one sudo', xRow.slice(0, 200));
}

console.log('⑥ CAN THIS MACHINE KEEP A TERMINAL: the installers\' one last line (B-fb3d)');
{
  const DT = require(path.join(REPO, 'src/dtach-fact.js'));
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-setup-term-')), H = path.join(T, 'home');
  // THE AGENT'S MODE, run on this box over a home of its own: a dtach there ⇒ exit 0 and not a word; and the same words for every answer (the look itself:
  // scripts/test-dtach-fact.mjs)
  const put = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `#!/bin/sh\n${t}\n`, { mode: 0o755 }); };
  put(path.join(H, '.local/bin/dtach'), 'echo RAN >> "$HOME/asked"');
  const run = (...a) => { const r = spawnSync(process.execPath, [path.join(REPO, 'src/agentd/agentd.js'), ...a], { encoding: 'utf8', timeout: 60000, env: { ...process.env, HOME: H, VIBESPACE_AGENTD_ROOT: path.join(T, 'root'), VIBESPACE_DEVICE_ROOT: path.join(T, 'root') } }); return { rc: r.status, out: r.stdout || '', err: r.stderr || '' }; };
  const can = run('--setup', 'terminals');
  ok(process.platform === 'win32' || (can.rc === 0 && can.out === '' && !fs.existsSync(path.join(H, 'asked'))), 'the agent\'s mode where dtach is: exit 0, not a word, and it is only looked for, never run', can);
  // …and where it cannot, or did not answer: the REAL mode in a process of its own, only the machine's answer handed in (true on a machine that has dtach too)
  const mode = (fact) => { const f = path.join(T, 'mode.cjs'); fs.writeFileSync(f, `require(${JSON.stringify(path.join(REPO, 'src/machine-probes.js'))}).dtachFact = async () => (${JSON.stringify(fact)});\nrequire(${JSON.stringify(path.join(REPO, 'src/agentd/setup-mode.js'))}).main([process.execPath, 'agent', '--setup', 'terminals']);\n`); const r = spawnSync(process.execPath, [f], { encoding: 'utf8', timeout: 60000, env: { ...process.env, HOME: H } }); return { rc: r.status, out: r.stdout || '', err: r.stderr || '' }; };
  const APT = { state: 'no', manager: 'apt-get', root: false }, m = { no: mode(APT), win: mode({ state: 'windows' }), yes: mode({ state: 'yes' }), none: mode(null) }, go = process.platform === 'win32' ? '->' : '→';
  ok(m.no.rc === 4 && m.no.out === `${go} terminals: ${DT.installerLine(APT)}\n` && m.win.rc === 4 && m.win.out === `${go} terminals: ${DT.installerLine({ state: 'windows' })}\n`, 'the agent\'s mode where dtach is not, and on Windows: exit 4 and one line, the shared words', m);
  ok(m.yes.rc === 0 && m.yes.out === '' && m.none.rc === 0 && m.none.out === '', '…and not a word where it is, nor where the machine did not answer', m);
  // THE LAST LINE of the Mac / Linux installer: the block from its own comment to the end, in a real bash with a stand-in agent
  const sh = read('scripts/vibespace-agentd-install.sh'), i = sh.indexOf('# CAN IT KEEP A TERMINAL WHEN ITS CONNECTION DROPS (row B-fb3d'), block = i >= 0 ? sh.slice(i) : '';
  ok(gateOf(block) && i > sh.indexOf('What this machine will be used for:') && !/sudo|apt-get|brew /.test(block), 'the line comes last, below what the machine will be used for, and its block runs no package manager and no sudo');
  const root = path.join(T, 'r'), bundle = path.join(root, 'current/vibespace-device.js'), agent = path.join(T, 'agent'); fs.mkdirSync(path.dirname(bundle), { recursive: true });
  const bash = (text) => { const f = path.join(T, 'block.sh'); fs.writeFileSync(f, text); fs.rmSync(path.join(T, 'calls'), { force: true }); const r = spawnSync('bash', ['-c', `set -euo pipefail; ROOT=${root}; NODE_BIN=${agent}; source ${f}; echo SCRIPT-WENT-ON`], { encoding: 'utf8', timeout: 20000 }); return { rc: r.status, out: r.stdout, calls: fs.existsSync(path.join(T, 'calls')) ? fs.readFileSync(path.join(T, 'calls'), 'utf8') : '' }; };
  const words = `→ terminals: ${DT.installerLine(APT)}`, says = (t, rc) => put(agent, `echo "$*" >> ${T}/calls; echo '(node:4242) Warning: a stand-in warning' >&2; ${t ? `echo '${t}'; ` : ''}exit ${rc}`);
  fs.writeFileSync(bundle, 'a bundle that carries VS-DTACH'); says(words, 4); const cannot = bash(block), red = bash(block.split('\n').map((l) => l.replace(/\) \|\| true # it answers 4[^\n]*/, ')')).join('\n'));
  says('', 0); const keeps = bash(block);
  fs.writeFileSync(bundle, 'an older bundle'); says(words, 4); const older = bash(block); fs.rmSync(bundle); const none = bash(block);
  ok(cannot.rc === 0 && cannot.out === `${words}\nSCRIPT-WENT-ON\n` && cannot.calls === `${bundle} --setup terminals\n` && words.endsWith(': sudo apt-get install -y dtach'), 'a machine that cannot keep them: ONE line in the agent\'s own words, its command last (a person copies it), a warning on stderr not shown, and the script goes on', cannot);
  ok(keeps.rc === 0 && keeps.out === 'SCRIPT-WENT-ON\n' && keeps.calls !== '' && older.rc === 0 && older.out === 'SCRIPT-WENT-ON\n' && older.calls === '' && none.rc === 0 && none.out === 'SCRIPT-WENT-ON\n' && none.calls === '', 'a machine that can: no line; a bundle without the question, or none there: not started for it, no line', { keeps, older, none });
  ok(red.rc !== 0 && !/SCRIPT-WENT-ON/.test(red.out), 'RED CONTROL: without its guard the agent\'s «it cannot» (exit 4) ends the script under set -e', red);
  // Windows (read — no PowerShell here): the same mode, last, under Continue inside try, and its bytes ASCII
  const ps = read('scripts/vibespace-agentd-install.ps1'), iP = ps.lastIndexOf('# row B-fb3d: can this machine keep a terminal'), last = iP >= 0 ? ps.slice(iP) : '';
  const order = ["$ErrorActionPreference = 'Continue'", '\ntry {', "-SimpleMatch 'VS-DTACH' -Quiet", '--setup terminals 2>$null', '} catch { }', 'finally { $ErrorActionPreference = $eapWas; $global:LASTEXITCODE = $codeWas }'].map((x) => last.indexOf(x));
  ok(gateOf(last) && order.every((x, n) => x > 0 && (n === 0 || x > order[n - 1])) && /^[\x00-\x7f]*$/.test(last) && !/exit \d|Install-|winget|choco/i.test(last), 'Windows: the same question asked last, under ErrorActionPreference Continue inside try (a warning on stderr never loses the line), installing nothing, ending nothing, and leaving the exit code it found', order);
  ok(['yes', 'no', 'windows'].every((s) => /^[\x20-\x7e]*$/.test(DT.installerLine({ state: s, manager: 'brew', root: false }))), 'the installers\' words are ASCII: a Windows console decodes a child\'s bytes in its own code page');
  fs.rmSync(T, { recursive: true, force: true });
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
