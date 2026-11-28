#!/usr/bin/env node
// test-browser-cli-tmpdir — row B-2241 (主开发 r5680; the placed once-red of test-browser-display, r5614 / r5619): THE SHIPPED BROWSER
// CLI's RUN DIRECTORY IS EVERY SUITE's OWN. data/bin/vibespace-browser makes <TMPDIR>/vibespace-browser-cwd-<uid> BEFORE its /resolve
// call and starts the driver in it AFTER (the whole launch between). A child env with no TMPDIR makes that the FIXED
// /tmp/vibespace-browser-cwd-<uid>, shared by every such CLI on a machine; gone inside the window ⇒ «spawn …/agent-browser ENOENT
// [binary_absent]», a red for nobody's product. THE LAW: a suite that RUNS the CLI names a TMPDIR for it, or stands in the TABLE
// below with its reason. OWED rows only fall (the ratchet): a new suite can never join the fixed name.
// THE READ (a text reading of every scripts/*.mjs and scripts/fixtures/*.mjs, file by file): a file RUNS the CLI when it names the
// CLI (its path, or 'vibespace-browser' handed to a launcher) and calls a process (execFile / execFileSync / spawn / spawnSync / fork).
// A file that names TMPDIR passes; every other runner is a TABLE row. Its limit, said: a file-level read — a file that names TMPDIR on
// one leg and hands the CLI none on another is caught only by its own `owed-legs` row (each read by a reader, kept until its cure).
// REDS: a planted runner with no TMPDIR and no row; the ratchet grown; a row whose file no longer needs it.
// Run: node scripts/test-browser-cli-tmpdir.mjs
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';

const REPO = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { ok, report } = checker({ whole: true });

export const CLI_RE = /data\/bin\/vibespace-browser|'data\/bin',\s*'vibespace-browser'|'bin',\s*'vibespace-browser'|[(,]\s*'vibespace-browser'\s*[,)]/;
export const SPAWN_RE = /\b(?:execFile|execFileSync|spawn|spawnSync|fork)\s*\(/;
export const TMPDIR_RE = /\bTMPDIR\b/;

// THE TABLE (B-2241's census, by reading at the release 6b620ab1f; lines/bl-browser-a-display-cli-tmp.md names the reader). Kinds:
//   owed        — hands the CLI no TMPDIR and runs a page verb (the fixed directory is made): cured by B-2241, its row then goes
//   owed-legs   — names TMPDIR on some legs, hands the CLI none on others (read by a reader): cured by B-2241, its row then goes
//   inherits    — the CLI's env is a copy of the suite process's env (the kit gives that process a private TMPDIR), or an agent
//                 session's real env
//   no-run-dir  — hands the CLI no TMPDIR but runs only verbs that make no run directory (the CLI's own verbs, or refused ones)
//   reads-only  — names the CLI in its text (a census, a pin) and runs other programs, never the CLI
export const TABLE = Object.freeze({
  // owed (B-2241 U2: the heavy suites)
  'scripts/test-browser-cli-pin.mjs': ['owed', 'agent() hands the CLI an inline env with no TMPDIR (get title)'],
  'scripts/test-browser-profiles-ui.mjs': ['owed', 'agent() hands the CLI an inline env with no TMPDIR (open, tab, get)'],
  'scripts/test-browser-site-reset.mjs': ['owed', 'cli() hands the CLI an inline env with no TMPDIR (page verbs)'],
  'scripts/test-browser-stuck.mjs': ['owed', 'cliEnv has no TMPDIR (page verbs)'],
  'scripts/test-desktop-app-rung-chrome.mjs': ['owed', 'cliEnv has no TMPDIR (--profile H get url)'],
  // owed-legs (B-2241 U2 / U3)
  'scripts/test-browser-ephemeral.mjs': ['owed-legs', 'cliEnvFor and decoyEnv hand the CLI no TMPDIR (snapshot, click, open)'],
  'scripts/test-browser-mediation-chrome.mjs': ['owed-legs', 'shell → viaCli hands the CLI no TMPDIR (get title, get attr); its other legs set one'],
  'scripts/test-browser-verbs.mjs': ['owed-legs', 'baseEnv (the default of cli()), twinEnv, bare, wenv hand the CLI no TMPDIR; the /tmp path controls among them are deliberate (its line 1201) and stay as their own named row at the cure'],
  // inherits
  'scripts/measure-shared-profile-freeze.mjs': ['inherits', 'kenv ← BASE_ENV, a copy of process.env (a measure, no tier)'],
  'scripts/test-browser-dialog-chrome.mjs': ['inherits', 'env ← BASE_ENV, a copy of process.env'],
  'scripts/test-browser-hidden-paint.mjs': ['inherits', 'kenv ← BASE_ENV, a copy of process.env'],
  'scripts/test-browser-human-ui.mjs': ['inherits', 'env is a copy of process.env'],
  'scripts/test-browser-live-fit.mjs': ['inherits', 'baseEnv is a copy of process.env'],
  'scripts/test-browser-live-input.mjs': ['inherits', 'env is a copy of process.env'],
  'scripts/test-browser-live-ui.mjs': ['inherits', 'the agent session\'s real env (sessionEnvOf, /proc environ)'],
  'scripts/test-browser-live.mjs': ['inherits', 'every CLI env from process.env or the fake claude\'s env dump'],
  'scripts/test-browser-passkey-chrome.mjs': ['inherits', 'env ← BASE_ENV, a copy of process.env'],
  'scripts/test-browser-propose-chrome.mjs': ['inherits', 'the stub claude runs the CLI with env: process.env'],
  'scripts/test-browser-resume-ui.mjs': ['inherits', 'agentEnv, the fake claude\'s env dump'],
  'scripts/test-browser-share.mjs': ['inherits', 'kenv ← BASE_ENV, a copy of process.env'],
  'scripts/test-browser-site-reset-chrome.mjs': ['inherits', 'env ← BASE_ENV, a copy of process.env'],
  'scripts/test-browser-takeover-queue-ui.mjs': ['inherits', 'the agent session\'s real env (sessionEnvOf, /proc environ)'],
  'scripts/test-browser-x-picture.mjs': ['inherits', 'env is a copy of process.env'],
  'scripts/test-vault-login-chrome.mjs': ['inherits', 'env ← BASE_ENV, a copy of process.env'],
  'scripts/test-window-drag-ui.mjs': ['inherits', 'the agent session\'s real env (sessionEnvOf, /proc environ)'],
  // no-run-dir
  'scripts/test-browser-backend.mjs': ['no-run-dir', 'cliEnv runs only backend / blocked (the CLI\'s own verbs)'],
  'scripts/test-browser-identity-census.mjs': ['no-run-dir', 'only the CLI\'s own verbs, and children (refused before the run directory)'],
  'scripts/test-browser-mediation.mjs': ['no-run-dir', 'all four commands are refused raw_cdp_refused before the run directory'],
  // reads-only
  'scripts/fixtures/r29-login-nails.mjs': ['reads-only', 'a fixture of login words; it names the CLI in text'],
  'scripts/test-agent-tool-rules.mjs': ['reads-only', 'matches the CLI\'s name in tool rules'],
  'scripts/test-browser-builds-keeper.mjs': ['reads-only', 'names the CLI in text; runs the keeper and the fake driver, never the CLI'],
  'scripts/test-browser-kept-sweep.mjs': ['reads-only', 'names the CLI in text'],
  'scripts/test-browser-windows.mjs': ['reads-only', 'names the CLI in text; runs the bridge over stand-ins'],
  'scripts/test-migrations.mjs': ['reads-only', 'names the CLI in text'],
  'scripts/test-peer-text-census.mjs': ['reads-only', 'a census of doors; names the CLI in text'],
  'scripts/test-peer-text-census-attacks.mjs': ['reads-only', 'a census of doors; names the CLI in text'],
  'scripts/test-tailnet-browsers.mjs': ['reads-only', 'names the CLI in text'],
  'scripts/test-temp-rename-census.mjs': ['reads-only', 'a census of writes; names the CLI in text'],
  'scripts/test-throwaway-boot.mjs': ['reads-only', 'names the CLI in text'],
});
export const KINDS = Object.freeze(['owed', 'owed-legs', 'inherits', 'no-run-dir', 'reads-only']);
export const OWED_MAX = 8; // B-2241: 17 at the release 6b620ab1f; U1 cured the nine fast suites → 8 (owed 5 + owed-legs 3). Only falls.

/** THE JUDGE over a set of files `{rel: text}` (the tree's, or a planted copy): → {runners, unnamed, stale, owed, badKind} */
export function judge(texts, table = TABLE) {
  const runners = [], unnamed = [], stale = [], badKind = [];
  for (const [rel, t] of Object.entries(texts)) {
    if (!(CLI_RE.test(t) && SPAWN_RE.test(t))) continue;
    runners.push(rel);
    if (!TMPDIR_RE.test(t) && !table[rel]) unnamed.push(rel);
  }
  for (const [rel, [kind]] of Object.entries(table)) {
    if (!KINDS.includes(kind)) badKind.push(rel);
    const t = texts[rel];
    if (t === undefined) { stale.push(`${rel}: no such file`); continue; }
    const runs = CLI_RE.test(t) && SPAWN_RE.test(t);
    if (!runs) { stale.push(`${rel}: no longer runs the CLI`); continue; }
    // an owed / inherits / no-run-dir / reads-only row of a file that NOW names TMPDIR is stale (cured or changed: drop its row);
    // an owed-legs row names TMPDIR already (its other legs) — it goes only by its cure, read by the unit that cures it
    if (kind !== 'owed-legs' && TMPDIR_RE.test(t)) stale.push(`${rel}: names TMPDIR now — its «${kind}» row goes`);
  }
  const owed = Object.entries(table).filter(([, [k]]) => k === 'owed' || k === 'owed-legs').map(([rel]) => rel);
  return { runners, unnamed, stale, owed, badKind };
}

const readTree = () => {
  const out = {};
  for (const dir of ['scripts', 'scripts/fixtures']) {
    for (const n of fs.readdirSync(path.join(REPO, dir))) {
      if (!n.endsWith('.mjs')) continue;
      const rel = `${dir}/${n}`;
      try { out[rel] = fs.readFileSync(path.join(REPO, rel), 'utf8'); } catch { /* unreadable: not a runner */ }
    }
  }
  return out;
};

console.log('— B-2241: every suite that runs the shipped browser CLI hands it a TMPDIR of its own, or stands in the table');
const tree = readTree();
const j = judge(tree);
ok(j.runners.length >= 40, `the read finds the CLI's runners (${j.runners.length} files): the census reads something`, j.runners.length);
ok(j.unnamed.length === 0, 'every file that runs the CLI names a TMPDIR for it or stands in the table with its reason — none shares the fixed /tmp/vibespace-browser-cwd-<uid> unnamed', j.unnamed);
ok(j.stale.length === 0, 'every table row is still needed: its file runs the CLI, and an owed / inherits / no-run-dir / reads-only file names no TMPDIR', j.stale);
ok(j.badKind.length === 0, 'every row has one of the named kinds', j.badKind);
ok(j.owed.length <= OWED_MAX, `the ratchet: ${j.owed.length} owed row(s) of ${OWED_MAX} — it only falls (B-2241)`, j.owed);
ok(j.owed.length === OWED_MAX, `OWED_MAX is the owed rows' count, never above it (lower it with a cure: ${j.owed.length})`, { owed: j.owed.length, OWED_MAX });

console.log('— the census\'s own controls (planted texts; nothing on disk)');
{
  const planted = { ...tree, 'scripts/test-planted-cli.mjs': "execFile(process.execPath, [path.join(REPO, 'data/bin/vibespace-browser'), 'open', 'x'], { env: { PATH } });" };
  ok(judge(planted).unnamed.includes('scripts/test-planted-cli.mjs'), 'CONTROL: a planted suite that runs the CLI with no TMPDIR and no row is named — RED');
  const plantedLauncher = { ...tree, 'scripts/test-planted-launcher.mjs': "const run = (bin, a) => execFile(process.execPath, [path.join(REPO, 'data/bin', bin), ...a], { env: { PATH } }); run('vibespace-browser', ['get', 'url']);" };
  ok(judge(plantedLauncher).unnamed.includes('scripts/test-planted-launcher.mjs'), 'CONTROL: the CLI handed to a launcher by name (\'vibespace-browser\' as an argument) is a runner too — RED');
  const cured = { ...tree, 'scripts/test-planted-cured.mjs': "execFile(process.execPath, [path.join(REPO, 'data/bin/vibespace-browser'), 'open', 'x'], { env: { PATH, TMPDIR: CLI_TMP } });" };
  ok(!judge(cured).unnamed.includes('scripts/test-planted-cured.mjs'), 'the same suite with a TMPDIR of its own passes');
  const someOwed = Object.keys(TABLE).find((k) => TABLE[k][0] === 'owed');
  const grown = { ...TABLE, 'scripts/test-planted-cli.mjs': ['owed', 'a new owed row'] };
  ok(judge(planted, grown).owed.length > OWED_MAX, 'CONTROL: an owed row added beyond the ratchet is counted above OWED_MAX — RED');
  if (someOwed) {
    const curedOwed = { ...tree, [someOwed]: tree[someOwed] + '\n// TMPDIR\n' };
    ok(judge(curedOwed).stale.some((x) => x.startsWith(someOwed)), 'CONTROL: an owed file that now names TMPDIR leaves its row stale — RED until the row goes');
  }
}
report();
