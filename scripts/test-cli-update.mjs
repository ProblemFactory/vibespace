#!/usr/bin/env node
import './scratch.mjs';   // FIRST (§113 THE ROW): the stand-in homes below live under the re-homed scratch root
// THE CLI UPDATE DOOR (主开发 r5800, the owner's report of 2026-11-28: «Update» on the Codex row said it updated two packages, and
// the version read after it still said the old one — the shell's link pointed into ONE node version's global folder, the update
// ran ANOTHER node version's npm, which installed a second copy into ITS folder). THE LAW: AN UPDATE UPDATES THE COPY THE PERSON's
// SHELL RUNS, OR IT SAYS BY NAME THAT IT DID NOT. Stand-ins only: two node-version folders and a link in a scratch home, a
// stand-in npm (a shell script that writes the «latest» package file into the prefix it is given — no package is fetched from
// the network), the REAL resolution object (src/server/cli-cmd.js createCliCmds) over a stand-in shell answer, the REAL door
// (src/server/cli-update.js) over a stand-in starter that runs the stand-in npm.
//   ① the plan and the answer (PURE src/cli-update-plan.js): who owns a copy; each refusal by name; «updated» only on the re-read
//   ② the door: the update lands in the copy the link points at, by that folder's own npm (its bin first on the PATH), the other
//      folder untouched; the answer is the re-read's
//   ③ a copy the door cannot attribute is REFUSED BY NAME and nothing is installed (no package manager started, no file changed)
//   ④ the words after are the re-read's — RED CONTROL: the release's road (the hub PATH's npm, no prefix: a second copy in the
//      other folder, npm's own «changed 2 packages») says updated while the shell's copy is unchanged; and the door with that
//      road planted says what the shell's copy reads, never «updated»
//   ⑤ the route: a person's press only (a bearer refused), one update per CLI at a time, an unknown row refused
//   ⑥ the page: the words (each code, en/zh/ja), the button posts the door on this machine and types nothing; another machine's
//      row opens a terminal there with nothing typed; server.js wires the door
//   ⑭ row B-e243: a copy that goes with the container's image — the fact (src/image-stamp.js), the status route's field, the
//      page's line and command, and a rebuild played out over the stand-ins
//   ⑮ row B-e243, second half: the door asks the copy's own npm where it installs — an update in a pod lands under the home and
//      a rebuild keeps it; a full home, a run ended in the middle; and the row's sentence that names a newer copy
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0, skipped = 0;
const ok = (c, msg, detail) => {
  if (typeof msg !== 'string' || msg.length === 0) throw new TypeError(`ok(cond, name): the name is a ${typeof msg} — the arguments are swapped`);
  if (c === true) { pass++; console.log(`  ✓ ${msg}`); } else { fail++; console.log(`  ✗ ${msg}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700) : ''}`); }
};
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const P = require(path.join(REPO, 'src/cli-update-plan.js'));
const CU = require(path.join(REPO, 'src/server/cli-update.js'));
const { createCliCmds } = require(path.join(REPO, 'src/server/cli-cmd.js'));
const { serviceEnv } = require(path.join(REPO, 'src/agent-env.js'));
const { SECRET_NAME } = require(path.join(REPO, 'src/server/child-starter.js'));
const M = mutantCopies('cli-update', REPO);
const CU_SRC = read('src/server/cli-update.js'), RUN_REL = 'src/cli-update-run.js', RUN_SRC = read(RUN_REL);
/** the door over a changed copy of what plans and starts (row B-6631: src/cli-update-run.js, shared with a paired machine's agent) */
const doorOver = (src, name) => { const run = M.load(RUN_REL, src, name); return { ...CU, create: (o) => CU.create({ ...o, run }) }; };
const PKG = '@openai/codex';

console.log('— ① THE PLAN AND THE ANSWER (PURE)');
{
  const nvm = '/home/u/.nvm/versions/node/v20.11.1/lib/node_modules/@openai/codex/bin/codex.js';
  const own = P.npmOwnerOf(nvm);
  ok(!!own && own.prefix === '/home/u/.nvm/versions/node/v20.11.1' && own.pkg === PKG && own.pkgDir === '/home/u/.nvm/versions/node/v20.11.1/lib/node_modules/@openai/codex' && own.npm === '/home/u/.nvm/versions/node/v20.11.1/bin/npm' && own.bin === '/home/u/.nvm/versions/node/v20.11.1/bin' && own.nodeModules === '/home/u/.nvm/versions/node/v20.11.1/lib/node_modules',
    'npmOwnerOf: a copy inside <prefix>/lib/node_modules/<package>/ is owned by THAT prefix — the package READ from its path (a scope\'s two names), its folder, its npm, its bin', own);
  const plain = P.npmOwnerOf('/usr/local/lib/node_modules/opencode-ai/bin/opencode');
  ok(!!plain && plain.pkg === 'opencode-ai' && plain.prefix === '/usr/local' && P.npmOwnerOf('/opt/codex/bin/codex') === null && P.npmOwnerOf('/usr/lib/node_modules/@openai') === null && P.npmOwnerOf('/usr/lib/node_modules/x') === null && P.npmOwnerOf('C:\\npm\\node_modules\\@openai\\codex\\bin\\codex.js') === null && P.npmOwnerOf(null) === null,
    'npmOwnerOf: an unscoped package by its one name; a copy outside every npm global folder, a bare scope, a folder with nothing under it, a Windows path: no owner', plain);
  ok(!/claude-code|@openai|opencode/.test(read('src/cli-update-plan.js').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join('\n')),
    'no package name is kept by hand in the plan\'s code (kb-design-lessons §24: the owner refused a hand-kept source of truth) — the owner is read from the copy');
  ok(P.versionIn('codex-cli 0.63.0') === '0.63.0' && P.versionIn('2.1.332 (Claude Code)') === '2.1.332' && P.versionIn('v1.2.3-beta.1\nx') === '1.2.3-beta.1' && P.versionIn('no number') === null && P.versionIn(null) === null,
    'versionIn: the version inside a --version answer\'s first line (codex «codex-cli X», claude «X (Claude Code)»), else null');
  const facts = { pkgName: PKG, npmUsable: true, writable: true };
  const plan = P.planUpdate({ known: true, ownUpdate: null, cmdPath: '/home/u/.local/bin/codex', real: nvm, facts });
  ok(plan.ok === true && plan.kind === 'folder' && JSON.stringify(plan.start) === JSON.stringify([own.npm, 'install', '-g', '--prefix', own.prefix, '--', '@openai/codex@latest']) && plan.pathFirst === own.bin && plan.pkgDir === own.pkgDir,
    'planUpdate: an npm-owned copy is updated by ITS folder\'s npm, into ITS prefix (the option list closed with «--» before the spec), that folder\'s bin first on the PATH', plan);
  const viaShell = P.planUpdate({ known: true, ownUpdate: null, cmdPath: '/home/u/.local/bin/codex', real: '/home/u/.npm-global/lib/node_modules/@openai/codex/bin/codex.js', facts: { pkgName: PKG, npmUsable: false, shellNpm: '/usr/local/bin/npm', writable: true } });
  ok(viaShell.ok && viaShell.npmBy === 'shell' && JSON.stringify(viaShell.start) === JSON.stringify(['/usr/local/bin/npm', 'install', '-g', '--prefix', '/home/u/.npm-global', '--', '@openai/codex@latest']) && viaShell.pathFirst === '/usr/local/bin',
    'r5855 (2) NOTHING A PERSON HAD IS TAKEN AWAY: a prefix with no npm of its own (npm config set prefix ~/.npm-global) is updated by the npm the login shell resolves, THAT copy\'s prefix named', viaShell);
  const named = (pkg, real) => P.planUpdate({ known: true, ownUpdate: null, cmdPath: '/l', real, facts: { pkgName: pkg, npmUsable: true, writable: true } });
  const fileSpec = named('file:x', '/p/lib/node_modules/file:x/bin/x'), dash = named('-f', '/p/lib/node_modules/-f/bin/x');
  ok(fileSpec.code === 'package-name' && P.PKG_NAME.test('@openai/codex') && P.PKG_NAME.test('opencode-ai') && !P.PKG_NAME.test('file:x') && !P.PKG_NAME.test('a b') && !P.PKG_NAME.test('@x/y/z') && dash.ok && dash.start.indexOf('--') === dash.start.length - 2 && dash.start[dash.start.length - 1] === '-f@latest',
    'r5855 (6) npm\'s name rule is checked BEFORE anything is planned (a folder named «file:x» refused by name), and the option list is CLOSED before the spec: a name like «-f» reaches npm after «--», never as an option', { fileSpec, dash: dash.start });
  const ref = (o) => P.planUpdate({ known: true, ownUpdate: null, cmdPath: '/home/u/.local/bin/codex', real: nvm, ...o });
  const codes = {
    'no-cli': P.planUpdate({ known: false, cmdPath: '/x', real: '/x', facts }).code,
    'cli-missing': P.planUpdate({ known: true, cmdPath: null, real: null, facts }).code,
    'link-unfollowed': ref({ real: null, facts }).code,
    'not-a-package': ref({ real: '/opt/codex/bin/codex', facts }).code,
    'not-a-package (the folder\'s package file names another)': ref({ facts: { ...facts, pkgName: 'something-else' } }).code,
    'no-npm': ref({ facts: { ...facts, npmUsable: false, shellNpm: null } }).code,
    'not-writable': ref({ facts: { ...facts, writable: false } }).code,
  };
  ok(Object.entries(codes).every(([k, v]) => k.split(' ')[0] === v) && Object.values(codes).every((c) => P.REFUSALS.includes(c)),
    'planUpdate REFUSES BY NAME where the owner cannot be told: not a CLI the door serves, no program in the shell, a link not followed, a copy no npm owns (and no updater of its own), a package file naming another, no npm at all (neither the folder\'s nor the shell\'s), a folder not writable', codes);
  const OWN = ['update'];
  const self = P.planUpdate({ known: true, ownUpdate: OWN, cmdPath: '/home/u/.local/bin/claude', real: '/home/u/.local/share/claude/versions/2.1.332', facts: {} });
  const selfNpm = P.planUpdate({ known: true, ownUpdate: OWN, cmdPath: '/home/u/.local/bin/claude', real: '/home/u/.nvm/versions/node/v22.1.0/lib/node_modules/@anthropic-ai/claude-code/cli.js', facts: { pkgName: '@anthropic-ai/claude-code', npmUsable: true, writable: true } });
  const agy = P.planUpdate({ known: true, ownUpdate: OWN, cmdPath: '/home/u/.local/bin/agy', real: '/home/u/.local/share/agy/agy', facts: {} });
  const bad = P.planUpdate({ known: true, ownUpdate: [''], cmdPath: '/home/u/.local/bin/agy', real: '/home/u/.local/share/agy/agy', facts: {} });
  ok(self.ok && self.kind === 'own' && JSON.stringify(self.start) === '["/home/u/.local/bin/claude","update"]' && selfNpm.ok && selfNpm.kind === 'folder' && selfNpm.start[0] === '/home/u/.nvm/versions/node/v22.1.0/bin/npm' && selfNpm.start[5] === '--' && selfNpm.start[6] === '@anthropic-ai/claude-code@latest'
    && agy.ok && agy.kind === 'own' && JSON.stringify(agy.start) === '["/home/u/.local/bin/agy","update"]' && bad.code === 'not-a-package',
    'the own updater (a descriptor\'s ownUpdate): a native claude updates itself (the shell\'s path + update); an npm-installed claude is updated by ITS folder\'s npm, never its own updater; agy by its own; an empty word is no updater', { self, selfNpm, agy, bad });
  const npmPlan = plan, run0 = { code: 0, tail: 'changed 2 packages' };
  const A = (o) => P.updateAnswer({ plan: npmPlan, before: 'codex-cli 0.50.0', run: run0, afterPath: '/home/u/.local/bin/codex', ...o });
  const ans = {
    updated: A({ after: 'codex-cli 0.99.0', pkgVersion: '0.99.0' }),
    same: A({ after: 'codex-cli 0.50.0', pkgVersion: '0.50.0' }),
    elsewhere: A({ after: 'codex-cli 0.50.0', pkgVersion: '0.99.0' }),
    failed: A({ run: { code: 1, tail: 'npm error code EACCES\nnpm error path /x\n\n' }, after: 'codex-cli 0.50.0', pkgVersion: '0.50.0' }),
    reads: A({ before: null, after: 'codex-cli 0.99.0', pkgVersion: '0.99.0' }),
    unread: A({ after: null, pkgVersion: '0.99.0' }),
  };
  ok(ans.updated.outcome === 'updated' && ans.updated.ok && ans.updated.after === '0.99.0' && ans.same.outcome === 'same' && ans.elsewhere.outcome === 'elsewhere' && ans.elsewhere.newVersion === '0.99.0' && ans.elsewhere.after === '0.50.0' && ans.elsewhere.newCopy === npmPlan.pkgDir
    && ans.failed.outcome === 'failed' && ans.failed.why === 'exit 1' && /EACCES/.test(ans.failed.tail) && ans.failed.last === 'npm error path /x' && ans.reads.outcome === 'reads' && ans.reads.ok && ans.unread.outcome === 'unread' && !ans.unread.ok
    && Object.values(ans).filter((x) => x.outcome === 'updated').length === 1,
    'updateAnswer: «updated» ONLY when the read BEFORE is known and the shell\'s copy reads the new version (no read before ⇒ «now reads», r5855 (5)); the same version ⇒ nothing newer; the folder reading another ⇒ both named; a failed run keeps the program\'s last line; an unread copy claims nothing', ans);
  const sa = P.updateAnswer({ plan: self, before: '2.1.330 (Claude Code)', run: { code: 0 }, afterPath: '/home/u/.local/bin/claude', after: '2.1.332 (Claude Code)' });
  const ss = P.updateAnswer({ plan: self, before: '2.1.332 (Claude Code)', run: { code: 0 }, afterPath: '/home/u/.local/bin/claude', after: '2.1.332 (Claude Code)' });
  ok(sa.outcome === 'updated' && sa.after === '2.1.332' && ss.outcome === 'same', 'a CLI\'s own updater: the shell\'s copy read again decides — a new version is «updated», the same one is not', { sa, ss });
}

// ── the world: two node-version folders (A: the one the person's link points into; B: the one first on the hub's PATH) ──
const HOME = scratchDir('cli-update-home');
const prefixA = path.join(HOME, '.nvm', 'versions', 'node', 'v20.11.1'), prefixB = path.join(HOME, '.nvm', 'versions', 'node', 'v24.22.1');
const HUB_PATH = [path.join(prefixB, 'bin'), process.env.PATH || '/usr/bin:/bin'].join(':');   // the hub's PATH: folder B's node first (the owner's machine)
const pkgDirOf = (pre) => path.join(pre, 'lib', 'node_modules', '@openai', 'codex');
const versionAtDir = (pre) => { try { return JSON.parse(fs.readFileSync(path.join(pkgDirOf(pre), 'package.json'), 'utf8')).version; } catch { return null; } };
const NPM_OK = `#!/bin/sh
# a stand-in npm: says who ran it and with which PATH, then writes the «latest» package file into --prefix, else into ITS OWN
# prefix (as npm -g does) — no network
self="$(cd "$(dirname "$0")/.." && pwd)"; prefix="$self"; pkg=""
while [ $# -gt 0 ]; do case "$1" in --prefix) prefix="$2"; shift 2;; install|-g|--) shift;; *) pkg="$1"; shift;; esac; done
echo "$self" >> "$self/ran.log"; echo "\${PATH%%:*}" > "$self/path-first.txt"; echo "\${HTTPS_PROXY:-none}" > "$self/proxy.txt"
mkdir -p "$prefix/lib/node_modules/@openai/codex"
printf '{"name":"@openai/codex","version":"0.99.0","bin":{"codex":"bin/codex.js"}}\\n' > "$prefix/lib/node_modules/@openai/codex/package.json"
echo "changed 2 packages in 3s"
`;
const NPM_FAIL = `#!/bin/sh
self="$(cd "$(dirname "$0")/.." && pwd)"; echo "$self" >> "$self/ran.log"
echo "npm error code EACCES" >&2; exit 1
`;
const fresh = ({ npmA = NPM_OK, npmB = NPM_OK } = {}) => {
  fs.rmSync(HOME, { recursive: true, force: true });
  for (const [pre, npm] of [[prefixA, npmA], [prefixB, npmB]]) {
    const d = pkgDirOf(pre); fs.mkdirSync(path.join(d, 'bin'), { recursive: true }); fs.mkdirSync(path.join(pre, 'bin'), { recursive: true });
    fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ name: PKG, version: '0.50.0', bin: { codex: 'bin/codex.js' } }) + '\n');
    fs.writeFileSync(path.join(d, 'bin', 'codex.js'), '#!/usr/bin/env node\n', { mode: 0o755 });
    if (npm) fs.writeFileSync(path.join(pre, 'bin', 'npm'), npm, { mode: 0o755 });
  }
  const link = path.join(HOME, '.local', 'bin', 'codex'); fs.mkdirSync(path.dirname(link), { recursive: true }); fs.chmodSync(path.dirname(link), 0o755);
  fs.symlinkSync(path.join(pkgDirOf(prefixA), 'bin', 'codex.js'), link);
  return link;
};
const ranOf = (pre) => { try { return fs.readFileSync(path.join(pre, 'ran.log'), 'utf8').trim().split('\n').filter(Boolean).length; } catch { return 0; } };
const firstPathOf = (pre) => { try { return fs.readFileSync(path.join(pre, 'path-first.txt'), 'utf8').trim(); } catch { return null; } };
/** the stand-in program's own --version: the package file of the copy the path names */
const versionOf = async (id, p) => { let d = path.dirname(fs.realpathSync(p)); for (let i = 0; i < 6; i++, d = path.dirname(d)) { const f = path.join(d, 'package.json'); if (fs.existsSync(f)) return `codex-cli ${JSON.parse(fs.readFileSync(f, 'utf8')).version}`; } return null; };
/** the REAL resolution over a stand-in shell answer (the person's login shell said `answer`) */
const resolutionOf = (answer, id = 'codex') => { const cc = createCliCmds({ ask: async () => answer, log: () => { } }); cc.register(id, { name: id, current: null }); return cc; };
const starterOf = () => {
  const runs = [];
  const envOf = (o) => (o.wholeEnv ? { ...(o.env || {}) } : { ...serviceEnv(process.env), ...Object.fromEntries(Object.entries(o.envAdd || {}).filter(([k]) => !SECRET_NAME.test(k))) });   // the real starter's two roads
  return { runs, run: async (cmd, args, o = {}) => { runs.push({ cmd, args, envAdd: o.envAdd, env: o.env, wholeEnv: !!o.wholeEnv, timeoutMs: o.timeoutMs, termFirst: o.termFirst }); const r = spawnSync(cmd, args, { env: envOf(o), encoding: 'utf8', timeout: 20000 }); return { code: r.status, signal: r.signal || null, timedOut: false, stdout: r.stdout || '', stderr: r.stderr || '', ...(r.error ? { error: String(r.error.message) } : {}) }; } };
};
const harnessOf = (id) => (id === 'claude' ? { id, ownUpdate: ['update'] } : id === 'codex' ? { id } : null);   // the descriptors' rows as the door reads them (no table keyed by a harness: test-harness-add-census)
const doorOf = (link, extra = {}, mod = CU) => { const st = extra.starter || starterOf(); const door = mod.create({ cliCmds: resolutionOf({ kind: 'path', path: link }, extra.id || 'codex'), versionOf, harnessOf, starter: st, hubPath: HUB_PATH, shellNpm: async () => null, home: HOME, log: () => { }, ...extra }); return { door, st }; };

console.log('— ② THE DOOR: the update lands in the copy the person\'s link points at');
{
  const link = fresh();
  const { door, st } = doorOf(link);
  const a = await door.update('codex');
  ok(a.ok === true && a.outcome === 'updated' && a.after === '0.99.0' && a.before === '0.50.0' && a.copy === link && a.by === 'folder' && a.prefix === prefixA,
    'the answer: updated to 0.99.0 — the copy the shell runs (the link), owned by folder A', a);
  ok(versionAtDir(prefixA) === '0.99.0' && versionAtDir(prefixB) === '0.50.0' && ranOf(prefixA) === 1 && ranOf(prefixB) === 0,
    'the new version is IN THE COPY THE LINK POINTS AT (folder A 0.99.0); folder B (first on the hub\'s PATH) untouched — its npm never ran', { A: versionAtDir(prefixA), B: versionAtDir(prefixB), ranA: ranOf(prefixA), ranB: ranOf(prefixB) });
  const r0 = st.runs[0] || {};
  ok(st.runs.length === 1 && r0.cmd === path.join(prefixA, 'bin', 'npm') && JSON.stringify(r0.args) === JSON.stringify(['install', '-g', '--prefix', prefixA, '--', '@openai/codex@latest']) && firstPathOf(prefixA) === path.join(prefixA, 'bin')
      && r0.wholeEnv === true && String(r0.env && r0.env.PATH).startsWith(path.join(prefixA, 'bin') + ':') && r0.timeoutMs === CU.RUN_MS && r0.termFirst > 0,
    'ONE start through the starter: folder A\'s own npm, into prefix A, A\'s bin first on its PATH (its node), its WHOLE env built by the lawful builder, bounded, SIGTERM first', r0);
  ok(fs.lstatSync(link).isSymbolicLink() && fs.readlinkSync(link) === path.join(pkgDirOf(prefixA), 'bin', 'codex.js'), 'the person\'s link is not touched: it still names the same file');
}

console.log('— ③ A COPY THE DOOR CANNOT ATTRIBUTE: refused by name, nothing installed');
{
  const cases = [];
  { const link = fresh(); const other = path.join(HOME, 'opt', 'codex', 'bin', 'codex'); fs.mkdirSync(path.dirname(other), { recursive: true }); fs.writeFileSync(other, '#!/bin/sh\n', { mode: 0o755 }); fs.rmSync(link); fs.symlinkSync(other, link);
    const { door, st } = doorOf(link); cases.push(['not-a-package', await door.update('codex'), st]); }
  { const link = fresh({ npmA: null }); const { door, st } = doorOf(link); cases.push(['no-npm', await door.update('codex'), st]); }
  { const link = fresh(); const { door, st } = doorOf(link, { fsp: { ...fs.promises, realpath: async () => { throw Object.assign(new Error('ELOOP'), { code: 'ELOOP' }); } } }); cases.push(['link-unfollowed', await door.update('codex'), st]); }
  { fresh(); const st = starterOf(); const door = CU.create({ cliCmds: resolutionOf({ kind: 'none' }), versionOf, harnessOf, starter: st, log: () => { } }); cases.push(['cli-missing', await door.update('codex'), st]); }
  const rows = cases.map(([want, a, st]) => ({ want, code: a.code, ok: a.ok, starts: st.runs.length, A: versionAtDir(prefixA), B: versionAtDir(prefixB), ranA: ranOf(prefixA), ranB: ranOf(prefixB) }));
  ok(rows.every((r) => r.code === r.want && r.ok === false && r.starts === 0 && r.ranA === 0 && r.ranB === 0 && r.B === '0.50.0' && (r.A === '0.50.0' || r.want === 'cli-missing')),
    'each refused BY NAME — a copy no npm owns, no npm at all (the folder has none, the shell resolves none), a link that cannot be followed, a shell that finds no program — and NOTHING started, no package file changed in either folder', rows);
  if (typeof process.getuid === 'function' && process.getuid() === 0) { skipped++; console.log('  ⚠ SKIP: the not-writable case — this suite runs as root, who may write every folder (a root run cannot plant an unwritable folder)'); }
  else {
    const link = fresh(); const nm = path.join(prefixA, 'lib', 'node_modules');
    fs.chmodSync(nm, 0o555);
    let a = null, st = null; try { ({ door: a, st } = doorOf(link)); a = await a.update('codex'); } finally { fs.chmodSync(nm, 0o755); }
    ok(a && a.code === 'not-writable' && a.path === nm && st.runs.length === 0 && versionAtDir(prefixA) === '0.50.0' && ranOf(prefixA) === 0, 'a folder this account may not write: refused by name (the folder named), nothing started', a);
  }
}

console.log('— ④ THE WORDS AFTER ARE THE RE-READ\'S (RED CONTROL: the release\'s road)');
{
  // the release: «Update» typed `npm install -g @openai/codex@latest` into a terminal — the npm first on the hub's PATH (folder B),
  // no prefix — and npm's own words were the answer
  const link = fresh();
  const rel = starterOf(); const rr = await rel.run(path.join(prefixB, 'bin', 'npm'), ['install', '-g', '@openai/codex@latest'], { envAdd: { PATH: HUB_PATH } });
  const releaseSaysUpdated = rr.code === 0 && /changed \d+ packages/.test(rr.stdout);
  const shellReads = P.versionIn(await versionOf('codex', link));
  const claimHolds = (saysUpdated, reads) => !saysUpdated || reads === '0.99.0';   // the law: a claim of «updated» only where the shell's copy reads the new version
  ok(releaseSaysUpdated && shellReads === '0.50.0' && versionAtDir(prefixB) === '0.99.0' && !claimHolds(releaseSaysUpdated, shellReads),
    'RED CONTROL (the release\'s road, its witness): npm said «changed 2 packages» (exit 0) and wrote 0.99.0 into folder B, while the shell\'s copy reads 0.50.0 — the release\'s claim breaks the law', { releaseSaysUpdated, shellReads, B: versionAtDir(prefixB), out: rr.stdout.trim() });
  const link2 = fresh();
  const planted = (o) => { const p = P.planUpdate(o); return p.ok && p.kind === 'folder' ? { ...p, start: [path.join(prefixB, 'bin', 'npm'), 'install', '-g', '@openai/codex@latest'], pathFirst: path.join(prefixB, 'bin') } : p; };
  const { door, st } = doorOf(link2, { planUpdate: planted });
  const a = await door.update('codex');
  ok(st.runs.length === 1 && st.runs[0].cmd === path.join(prefixB, 'bin', 'npm') && versionAtDir(prefixB) === '0.99.0' && versionAtDir(prefixA) === '0.50.0'
      && a.outcome !== 'updated' && a.after === '0.50.0' && claimHolds(a.outcome === 'updated', a.after),
    '…the door with the release\'s road PLANTED (its witness: B\'s npm ran and B reads 0.99.0): the answer is the shell\'s copy read again — it reads 0.50.0, and nothing says «updated»', { outcome: a.outcome, after: a.after, A: versionAtDir(prefixA), B: versionAtDir(prefixB) });
  const link3 = fresh({ npmA: NPM_FAIL }); const f = doorOf(link3); const af = await f.door.update('codex');
  ok(af.outcome === 'failed' && af.why === 'exit 1' && af.last === 'npm error code EACCES' && /EACCES/.test(af.tail) && af.after === '0.50.0' && !af.ok, 'a run that failed says so (exit 1) WITH npm\'s own last line (r5855\'s must) and what the shell\'s copy reads — never «updated»', af);
}

console.log('— ⑤ THE ROUTE: a person\'s press by the tree\'s one verdict; answered at once; the outcome pushed to every page');
const routeOf = (link, mod = CU, extra = {}) => {
  const h = {}; const app = { post: (p, fn) => { h['POST ' + p] = fn; }, get: (p, fn) => { h['GET ' + p] = fn; } };
  let release = null; const gate = new Promise((r) => { release = r; });
  const pushed = [];
  const st = { runs: [], run: async (cmd, args, o) => { st.runs.push(cmd); await gate; return starterOf().run(cmd, args, o); } };
  const door = mod.create({ app, cliCmds: resolutionOf({ kind: 'path', path: link }), versionOf, harnessOf, starter: st, hubPath: HUB_PATH, shellNpm: async () => null, home: HOME, broadcast: (m) => pushed.push(m), log: () => { }, ...extra });
  const call = (verb, p, body, headers = {}) => new Promise((resolve) => { const res = { _s: 200, status(c) { this._s = c; return this; }, json(o) { resolve({ status: this._s, ...o }); } }; h[verb + ' ' + p]({ body, headers, query: body, socket: {} }, res); });
  return { door, st, pushed, release: () => release(), call };
};
const PAGE = { 'sec-fetch-site': 'same-origin' };
{
  const link = fresh();
  const R = routeOf(link);
  const bearer = await R.call('POST', '/api/cli-update', { backend: 'codex' }, { ...PAGE, authorization: 'Bearer vsst_' + 'x'.repeat(8) });
  const noPage = await R.call('POST', '/api/cli-update', { backend: 'codex' }, {});
  const foreign = await R.call('POST', '/api/cli-update', { backend: 'codex' }, { 'sec-fetch-site': 'cross-site' });
  const unknown = await R.call('POST', '/api/cli-update', { backend: 'nope' }, PAGE);
  const noCli = await R.call('POST', '/api/cli-update', { backend: 'shell' }, PAGE);
  let answered = false;
  const firstP = R.call('POST', '/api/cli-update', { backend: 'codex' }, PAGE).then((a) => { answered = true; return a; });
  await new Promise((r) => setImmediate(r));
  const first = await firstP;
  const mid = await R.call('GET', '/api/cli-update', {}, PAGE);
  const second = await R.call('POST', '/api/cli-update', { backend: 'codex' }, PAGE);
  for (let i = 0; i < 300 && R.st.runs.length < 1; i++) await new Promise((r) => setTimeout(r, 10));   // the door's own reads first, then its ONE start (held at the gate)
  const startsBefore = R.st.runs.length;
  R.release();
  for (let i = 0; i < 200 && !R.pushed.length; i++) await new Promise((r) => setTimeout(r, 10));
  const after = await R.call('GET', '/api/cli-update', {}, PAGE);
  ok(bearer.status === 403 && bearer.code === 'not-the-page' && bearer.why === 'bearer' && noPage.status === 403 && noPage.why === 'no-browser' && foreign.status === 403 && foreign.why === 'cross-site' && R.st.runs.length === startsBefore
      && unknown.status === 400 && unknown.code === 'no-cli' && noCli.status === 400 && noCli.code === 'no-cli',
    'r5855 (3) THE PRESS IS A PERSON\'S BY THE TREE\'S ONE VERDICT (ownerPageWhy): a bearer, a call with NO page (a header-less local call on an instance with no sign-in), another site — each refused, nothing started; an unknown row and a harness with no CLI refused', { bearer, noPage: noPage.why, foreign: foreign.why });
  ok(answered && first.status === 200 && first.started === true && startsBefore === 1 && JSON.stringify(mid.running) === '["codex"]' && mid.since.codex === first.since && second.status === 409 && second.code === 'update-running'
      && R.pushed.length === 1 && R.pushed[0].type === 'cli-update' && R.pushed[0].backend === 'codex' && R.pushed[0].answer.outcome === 'updated' && after.running.length === 0 && after.last.codex.outcome === 'updated' && after.own.codex === undefined,
    'r5855 (4) THE ANSWER DOES NOT HANG ON ONE LONG REQUEST: the press answered «started» while the update still ran; a page opened mid-run reads «running» (since the press); a second press refused; the outcome PUSHED once to every page (cli-update) and kept as the last answer', { first, mid, pushed: R.pushed.map((m) => m.answer && m.answer.outcome), after: after.last });
}
{
  // RED CONTROLS of (3) and (4): the release's two route forms in a copy of the module — the header check alone, the answer held
  const link = fresh();
  const relGuard = M.load('src/server/cli-update.js', anchored(CU_SRC, 'const why = ownerPageWhy(req);   // the tree\'s ONE verdict of a person\'s press', "const why = pressBearer(req.headers) ? 'bearer' : null;   // the tree's ONE verdict of a person's press", 'the release\'s header check'), 'guard');
  const G = routeOf(link, relGuard);
  const noPage = await G.call('POST', '/api/cli-update', { backend: 'codex' }, {});
  G.release(); for (let i = 0; i < 200 && !G.pushed.length; i++) await new Promise((r) => setTimeout(r, 10));
  const link2 = fresh();
  const relHold = M.load('src/server/cli-update.js', anchored(CU_SRC, "    start(backend, pr, since);\n    res.json({ ok: true, started: true, since });", '    start(backend, pr, since).p.then((a) => res.json(a));', 'the release\'s held answer'), 'hold');
  const H = routeOf(link2, relHold);
  let heldAnswered = false; const heldP = H.call('POST', '/api/cli-update', { backend: 'codex' }, PAGE).then((a) => { heldAnswered = true; return a; });
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
  const answeredBeforeEnd = heldAnswered;
  H.release(); const held = await heldP;
  ok(noPage.status === 200 && noPage.started === true && G.st.runs.length === 1 && !answeredBeforeEnd && held.outcome === 'updated',
    'RED CONTROLS (each on its witness): the header check alone lets a call with no page START an install (it ran); the held answer does not answer until the update ends — the two legs above would read red on them', { noPage, answeredBeforeEnd, held: held.outcome });
}

console.log('— ⑤a THE FOLLOW (主开发 r5907): a refusal answered by the press itself; the name judged before the shell is asked');
{
  // (1) a refused update answers the PRESS: no «started», no push, nothing started, no slot left
  const link = fresh(); const other = path.join(HOME, 'opt', 'codex', 'bin', 'codex'); fs.mkdirSync(path.dirname(other), { recursive: true }); fs.writeFileSync(other, '#!/bin/sh\n', { mode: 0o755 }); fs.rmSync(link); fs.symlinkSync(other, link);
  const R = routeOf(link);
  const a = await R.call('POST', '/api/cli-update', { backend: 'codex' }, PAGE);
  await new Promise((r) => setTimeout(r, 30)); R.release();
  const st = await R.call('GET', '/api/cli-update', {}, PAGE);
  ok(a.status === 200 && a.ok === false && a.code === 'not-a-package' && !a.started && R.pushed.length === 0 && R.st.runs.length === 0 && st.running.length === 0,
    'r5907 (1): a refused update (a copy no npm owns) is answered BY THE PRESS ITSELF — its refusal, never «started», no push after it, nothing started, the slot freed', { a, pushed: R.pushed.length });
  const relPress = M.load('src/server/cli-update.js', anchored(CU_SRC, "    if (!pr.ok) { running.delete(backend); return res.json(pr); }   // r5907 (1): a refusal is answered by the press itself — no «started», no push\n", '', 'the cure\'s press (started before the plan)'), 'press');
  const RR = routeOf(link, relPress);
  const ra = await RR.call('POST', '/api/cli-update', { backend: 'codex' }, PAGE);
  for (let i = 0; i < 200 && !RR.pushed.length; i++) await new Promise((r) => setTimeout(r, 10));
  ok(ra.started === true && RR.pushed.length === 1 && RR.pushed[0].answer.ok === false,
    '…RED CONTROL (the cure\'s press in a copy: «started» before the plan): the same refused copy answers «started» and its refusal arrives later by push — two words, the first untrue; the leg above reads it red', { ra, pushed: RR.pushed.map((m) => m.answer && (m.answer.code || m.answer.outcome)) });
}
{
  // (r5855 (6), r5907): the package's NAME is judged before the shell is asked for anything — a folder named «file:x» with no npm
  const bad = path.join(HOME, 'odd-prefix'); const d = path.join(bad, 'lib', 'node_modules', 'file:x');
  fs.rmSync(HOME, { recursive: true, force: true }); fs.mkdirSync(path.join(d, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ name: 'file:x', version: '1.0.0' }) + '\n'); fs.writeFileSync(path.join(d, 'bin', 'x'), '#!/bin/sh\n', { mode: 0o755 });
  const link = path.join(HOME, '.local', 'bin', 'codex'); fs.mkdirSync(path.dirname(link), { recursive: true }); fs.symlinkSync(path.join(d, 'bin', 'x'), link);
  let asked = 0; const shellNpm = async () => { asked++; return '/usr/bin/npm'; };
  const { door, st } = doorOf(link, { shellNpm });
  const a = await door.update('codex');
  const relOrder = doorOver(anchored(RUN_SRC, '    let plan = planUpdate({ known: true, ownUpdate: row.ownUpdate, cmdPath, real, facts });\n', '    if (own && !facts.npmUsable) facts.shellNpm = await shellNpm();\n    let plan = planUpdate({ known: true, ownUpdate: row.ownUpdate, cmdPath, real, facts });\n', 'the cure\'s order (the shell first)'), 'order');
  let asked2 = 0; const { door: d2 } = doorOf(link, { shellNpm: async () => { asked2++; return '/usr/bin/npm'; } }, relOrder);
  const a2 = await d2.update('codex');
  ok(a.code === 'package-name' && asked === 0 && st.runs.length === 0 && a2.code === 'package-name' && asked2 === 1,
    'the NAME first: a folder named «file:x» is refused by name before the login shell is asked anything (asked 0); RED CONTROL: the cure\'s order in a copy asks the shell first (asked 1)', { a: a.code, asked, asked2 });
}

console.log('— ⑤b THE ROUND\'S LEGS (r5855): the own updater through the door, an odd path, the shell\'s npm, the egress names, the slot');
{
  // the OWN-UPDATER ROAD through the door: a native claude (no npm folder) — the shell's path + «update», the env whole, nothing else
  const D = path.join(HOME, '.local', 'share', 'claude', 'versions'), cl = path.join(HOME, '.local', 'bin', 'claude');
  fs.rmSync(path.join(HOME, '.local'), { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true }); fs.mkdirSync(path.dirname(cl), { recursive: true });
  const stand = (v) => `#!/bin/sh\nif [ "$1" = update ]; then printf '#!/bin/sh\\necho "2.1.332 (Claude Code)"\\n' > "${D}/2.1.332"; chmod 755 "${D}/2.1.332"; ln -sfn "${D}/2.1.332" "${cl}"; echo "Successfully updated"; exit 0; fi\necho "${v} (Claude Code)"\n`;
  fs.writeFileSync(path.join(D, '2.1.330'), stand('2.1.330'), { mode: 0o755 }); fs.symlinkSync(path.join(D, '2.1.330'), cl);
  const versionOwn = async (id, p) => { const r = spawnSync(fs.realpathSync(p), ['--version'], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim().split('\n')[0] : null; };
  const { door, st } = doorOf(cl, { id: 'claude', versionOf: versionOwn });
  const a = await door.update('claude');
  const r0 = st.runs[0] || {};
  ok(a.ok && a.outcome === 'updated' && a.before === '2.1.330' && a.after === '2.1.332' && a.by === 'own' && st.runs.length === 1 && r0.cmd === cl && JSON.stringify(r0.args) === '["update"]' && r0.wholeEnv === true && !!r0.env && r0.env.PATH === serviceEnv(process.env, { egress: true }).PATH,
    'THE OWN-UPDATER ROAD THROUGH THE DOOR (the round\'s lens three): a native claude (no npm folder) is updated by ITS OWN updater run as the shell\'s path — [«update»], its env whole with the hub\'s PATH (no folder put first); the re-read reads the new build', { a, r0: { cmd: r0.cmd, args: r0.args } });
  // RED: a door whose descriptor row carries no own updater refuses it — the leg above would read red
  const { door: none, st: st2 } = doorOf(cl, { id: 'claude', versionOf: versionOwn, harnessOf: (id) => ({ id }) });
  const n = await none.update('claude');
  ok(n.code === 'not-a-package' && st2.runs.length === 0, '…RED CONTROL: the same copy with NO own updater handed (served() dropping the row) is refused and nothing starts — the leg above catches it', n);
}
{
  // A PATH WITH A SPACE, A QUOTE AND A LEADING DASH: the start is a list, never a shell line — it lands in that folder
  const odd = path.join(HOME, "my node's", '-v20 x');
  fs.rmSync(HOME, { recursive: true, force: true });
  const d = path.join(odd, 'lib', 'node_modules', '@openai', 'codex'); fs.mkdirSync(path.join(d, 'bin'), { recursive: true }); fs.mkdirSync(path.join(odd, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ name: PKG, version: '0.50.0' }) + '\n'); fs.writeFileSync(path.join(d, 'bin', 'codex.js'), '#!/usr/bin/env node\n', { mode: 0o755 }); fs.writeFileSync(path.join(odd, 'bin', 'npm'), NPM_OK, { mode: 0o755 });
  const link = path.join(HOME, '.local', 'bin', 'codex'); fs.mkdirSync(path.dirname(link), { recursive: true }); fs.symlinkSync(path.join(d, 'bin', 'codex.js'), link);
  const { door, st } = doorOf(link);
  const a = await door.update('codex');
  ok(a.outcome === 'updated' && a.after === '0.99.0' && JSON.stringify(st.runs[0].args) === JSON.stringify(['install', '-g', '--prefix', odd, '--', '@openai/codex@latest']) && st.runs[0].cmd === path.join(odd, 'bin', 'npm'),
    'a prefix with a space, a quote and a leading dash («my node\'s/-v20 x») reaches the npm whole, as one list item after --prefix — the update lands in that folder', { a: a.outcome, args: st.runs[0] && st.runs[0].args });
}
{
  // r5855 (2): the folder has NO npm of its own — the npm the login shell resolves runs with THIS copy's prefix named
  const link = fresh({ npmA: null });
  const tools = path.join(HOME, 'tools', 'bin'); fs.mkdirSync(tools, { recursive: true }); fs.writeFileSync(path.join(tools, 'npm'), NPM_OK, { mode: 0o755 });
  const { door, st } = doorOf(link, { shellNpm: async () => path.join(tools, 'npm') });
  const a = await door.update('codex');
  ok(a.outcome === 'updated' && a.after === '0.99.0' && versionAtDir(prefixA) === '0.99.0' && versionAtDir(prefixB) === '0.50.0' && st.runs[0].cmd === path.join(tools, 'npm') && JSON.stringify(st.runs[0].args) === JSON.stringify(['install', '-g', '--prefix', prefixA, '--', '@openai/codex@latest']) && String(st.runs[0].env.PATH).startsWith(tools + ':'),
    'r5855 (2) NOTHING A PERSON HAD IS TAKEN AWAY: a prefix with no npm of its own is updated by the npm the shell resolves, with prefix A named — A reads 0.99.0, B untouched', { a: a.outcome, cmd: st.runs[0] && st.runs[0].cmd });
  const link2 = fresh({ npmA: null });
  const { door: rel, st: st2 } = doorOf(link2, { shellNpm: async () => path.join(tools, 'npm'), planUpdate: (o) => P.planUpdate({ ...o, facts: { ...o.facts, shellNpm: null } }) });
  const r = await rel.update('codex');
  ok(r.code === 'no-npm' && st2.runs.length === 0 && versionAtDir(prefixA) === '0.50.0', '…RED CONTROL (b05b576b0\'s form, the shell\'s npm not asked): the same copy is refused and nothing installs — the leg above catches it', r);
}
{
  // r5855's MUST: the child's WHOLE env carries the egress names (a planted proxy reaches the stand-in npm)
  const PROXY = 'http://proxy.example.invalid:3128';
  const link = fresh();
  const base = { ...process.env, HTTPS_PROXY: PROXY, NO_PROXY: 'localhost', NODE_EXTRA_CA_CERTS: '/etc/ssl/stand-in-root.pem' };
  const { door, st } = doorOf(link, { baseEnv: base });
  const a = await door.update('codex');
  const saw = fs.readFileSync(path.join(prefixA, 'proxy.txt'), 'utf8').trim();
  ok(a.outcome === 'updated' && saw === PROXY && st.runs[0].env.NO_PROXY === 'localhost' && st.runs[0].env.NODE_EXTRA_CA_CERTS === '/etc/ssl/stand-in-root.pem' && !Object.keys(st.runs[0].env).some((k) => /^VIBESPACE_/.test(k)),
    'r5855\'s MUST: the update\'s child gets its WHOLE env from the lawful builder with the egress names — a planted HTTPS_PROXY reaches the stand-in npm, NO_PROXY with it; none of the hub\'s own names', { saw });
  const link2 = fresh();
  const relEnv = doorOver(anchored(RUN_SRC, 'capture: true, wholeEnv: true, env, onLateExit', 'capture: true, envAdd: { PATH: env.PATH }, onLateExit', 'b05b576b0\'s env road'), 'env');
  const { door: rd } = doorOf(link2, { baseEnv: base }, relEnv);
  const ra = await rd.update('codex');
  const saw2 = fs.readFileSync(path.join(prefixA, 'proxy.txt'), 'utf8').trim();
  ok(ra.outcome === 'updated' && saw2 !== PROXY, '…RED CONTROL (b05b576b0\'s env road: envAdd through the starter, the service env only): the planted proxy never reaches the npm — the leg above catches it', { saw2 });
}
{
  // r5855 (7): the slot is freed when the child's END is known (onLateExit), not at the bound's first signal
  const link = fresh();
  let late = null;
  const st = { runs: [], run: async (cmd, args, o) => { st.runs.push(cmd); setTimeout(() => { late = Date.now(); o.onLateExit && o.onLateExit(); }, 600); return { code: null, timedOut: true, stdout: '', stderr: '' }; } };
  const { door } = doorOf(link, { starter: st, lateMs: 5000 });
  const { p } = door.start('codex');
  await new Promise((r) => setTimeout(r, 300));
  const heldMid = door.running.has('codex');
  const ans = await p;
  const freedAfterEnd = !door.running.has('codex') && late !== null;
  const { door: d0 } = doorOf(fresh(), { starter: { runs: [], run: async (cmd, args, o) => { setTimeout(() => o.onLateExit && o.onLateExit(), 600); return { code: null, timedOut: true, stdout: '', stderr: '' }; } }, lateMs: 0 });
  const s0 = d0.start('codex'); await new Promise((r) => setTimeout(r, 300)); const freedEarly = !d0.running.has('codex'); await s0.p;
  ok(heldMid && freedAfterEnd && ans.outcome === 'failed' && ans.why === 'timed out' && freedEarly,
    'r5855 (7): a run past its bound keeps its slot until the child\'s end is known (a second press still refused meanwhile), then frees it; RED CONTROL: no wait for the end (lateMs 0) frees it at the bound\'s first signal', { heldMid, freedAfterEnd, freedEarly });
}

console.log('— ⑤c B-27e2 (主开发 r8274, the owner\'s word «A»): an update that would leave a pool with no account for new conversations — the FIRST press starts nothing and says it, the SECOND goes ahead');
{
  // the door over the suite's own stand-in road (the codex link), told that this CLI's update is held (holdsOn) and what the hold
  // would leave (a stand-in preview: two accounts held, the pool named, the last check 271 s)
  const HELD = [{ id: 'a1', name: 'Token A' }, { id: 'a2', name: 'Token B' }];
  const previewOf = (emptied) => () => ({ held: HELD, emptied, aboutMs: 271000 });
  const turns = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
  const runStarted = async (R) => { for (let i = 0; i < 300 && R.st.runs.length < 1; i++) await new Promise((r) => setTimeout(r, 10)); return R.st.runs.length; };   // the door's own reads first, then its ONE start (a fact, a counted 3 s)
  const finish = async (R) => { R.release(); for (let i = 0; i < 200 && !R.pushed.length; i++) await new Promise((r) => setTimeout(r, 10)); };
  // (1) A POOL LEFT WITH NONE: the first press starts nothing and answers who, how long and which pool; the slot is free; the second
  // press (confirmHold, the page's own dialog) starts the update
  {
    const R = routeOf(fresh(), CU, { holdsOn: () => true, holdPreview: previewOf([{ id: 'p1', name: 'Pool One' }]) });
    const first = await R.call('POST', '/api/cli-update', { backend: 'codex' }, PAGE);
    await turns();
    const mid = await R.call('GET', '/api/cli-update', {}, PAGE);
    const runsAfterFirst = R.st.runs.length, pushedAfterFirst = R.pushed.length;
    const bearer = await R.call('POST', '/api/cli-update', { backend: 'codex', confirmHold: true }, { ...PAGE, authorization: 'Bearer vsst_' + 'x'.repeat(8) });
    const second = await R.call('POST', '/api/cli-update', { backend: 'codex', confirmHold: true }, PAGE);
    const ran = await runStarted(R); await finish(R);
    ok(first.status === 200 && first.ok === false && first.code === 'would-empty-pool' && JSON.stringify(first.held) === JSON.stringify(HELD) && first.emptied.length === 1 && first.emptied[0].name === 'Pool One' && first.aboutMs === 271000
        && runsAfterFirst === 0 && pushedAfterFirst === 0 && mid.running.length === 0,
      'THE FIRST PRESS, a pool left with none: NOTHING started (no run, the slot free, nothing pushed) — answered «would-empty-pool» with the accounts held, the pool left with none and the last check\'s time', { first, runsAfterFirst, running: mid.running });
    ok(bearer.status === 403 && bearer.code === 'not-the-page' && second.status === 200 && second.started === true && ran === 1,
      'THE SECOND PRESS (confirmHold, from the person\'s page) goes ahead — ONE start; the same press with a bearer is refused (the press stays the person\'s own page only)', { second, ran, bearer: bearer.status });
  }
  // (2) EVERY OTHER CASE STARTS AT THE FIRST PRESS: a pool that keeps another account; a preview that cannot be read; a CLI whose
  // update holds nothing (the default: only claude's is held)
  const startsAtOnce = async (extra) => { const R = routeOf(fresh(), CU, extra); const a = await R.call('POST', '/api/cli-update', { backend: 'codex' }, PAGE); const ran = await runStarted(R); await finish(R); return { a, ran }; };
  const kept = await startsAtOnce({ holdsOn: () => true, holdPreview: previewOf([]) });
  const unread = await startsAtOnce({ holdsOn: () => true, holdPreview: () => { throw new Error('a stand-in that cannot read'); } });
  const notHeld = await startsAtOnce({ holdPreview: previewOf([{ id: 'p1', name: 'Pool One' }]) });   // the default holdsOn: codex's update holds nothing
  ok([kept, unread, notHeld].every((x) => x.a.started === true && x.ran === 1),
    'every other case starts at the FIRST press, as before: a pool that keeps another account, a preview that cannot be read (never a refusal for good), a CLI whose update the check does not hold (the default holds claude\'s only)', { kept: kept.a, unread: unread.a, notHeld: notHeld.a });
  const realHarness = require(path.join(REPO, 'src/harnesses')).get;
  ok(/holdsOn = \(backend\) => \{ let h = null; try \{ h = harnessOf\(backend\); \} catch \{ h = null; \} return !!\(h && typeof h\.expirySweep === 'function'\); \}, holdPreview = \(\) => \(typeof global\.__vsUpdateHoldPreview === 'function' \? global\.__vsUpdateHoldPreview\(\) : null\)/.test(CU_SRC)
      && typeof realHarness('claude')?.expirySweep === 'function',
    'the door\'s defaults: the hold is the update of a harness that DECLARES the long-lived token (its expirySweep: claude\'s row declares it), read off its row, never its id; its preview the self-measure\'s own global');
  // (3) RED: the door as it stands — the check taken out — starts at the first press with a pool left with none
  {
    const i0 = CU_SRC.indexOf("    // B-27e2 (主开发 r8274, the owner's word «A»)"), i1 = CU_SRC.indexOf('\n    }\n', CU_SRC.indexOf("return res.json({ ok: false, code: 'would-empty-pool'", i0));
    if (i0 < 0 || i1 < 0) throw new Error('ANCHOR GONE: the door\'s hold check — move the RED with the product lines (B-0d3e)');
    const REL = M.load('src/server/cli-update.js', anchored(CU_SRC, CU_SRC.slice(i0, i1 + '\n    }\n'.length), '', 'the door as it stands'), 'no-hold-check');
    const R = routeOf(fresh(), REL, { holdsOn: () => true, holdPreview: previewOf([{ id: 'p1', name: 'Pool One' }]) });
    const a = await R.call('POST', '/api/cli-update', { backend: 'codex' }, PAGE); const ran = await runStarted(R); await finish(R);
    ok(a.started === true && ran === 1, 'RED: the door as it stands STARTS at the first press though a pool is left with no account — the incident of 2026-12-02 (every conversation waited about four and a half minutes)', a);
  }
  // (4) THE WORDS (compiled from the page): who, about how long, which pool — plain, no code word, no name of a sign-in kind; zh and ja
  {
    const ma = read('src/lib/manage-agents.js');
    const s0 = ma.indexOf('\nexport function cliHoldWords('), s1 = ma.indexOf('\n}\n', s0 + 1);
    const body = s0 >= 0 && s1 > s0 ? ma.slice(s0 + 1, s1 + 2).replace(/^export /, '') : '';
    const tt = (x, v = {}) => String(x).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
    let W = null; try { W = new Function('t', `${body}\nreturn cliHoldWords;`)(tt); } catch { W = null; }
    const one = W ? W({ held: HELD, emptied: [{ name: 'Pool One' }], aboutMs: 271000 }, { cli: 'Claude Code' }) : null;
    const two = W ? W({ held: HELD, emptied: [{ name: 'P1' }, { name: 'P2' }], aboutMs: null }, { cli: 'Claude Code' }) : null;
    const text = (w) => (w ? [w.title, ...w.message, ...w.items, w.tail, w.confirmText].join(' | ') : '');
    ok(!!one && one.title === 'Update Claude Code now?' && one.message[0] === 'While the new version of Claude Code is checked, for about 5 minutes, these accounts take no new conversation and no conversation moved from another account:' && JSON.stringify(one.items) === '["Token A","Token B"]'
        && one.tail === 'In the pool Pool One, conversations that would move to another account wait until then.' && one.confirmText === 'Update anyway'
        && /for about five minutes,/.test(two.message[0]) && two.tail === 'In these pools, conversations that would move to another account wait until then: P1, P2.'
        && ![text(one), text(two)].some((x) => /token|oat|long-lived|sign-in|would-empty|\{\w+\}/i.test(x.replace(/Token [AB]/g, ''))),
      'the words (compiled from the page), ALL that waits (r8293 (b)): which accounts take no new conversation and no conversation moved from another account, for about how long (the last check, else about five minutes), and in which pool the conversations that would move to another account wait — no code word, no name of a sign-in kind', { one: text(one), two: text(two) });
    const keys = [...body.matchAll(/(?<![\w.])t\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
    const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
    const missing = keys.filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
    ok(keys.length === 8 && missing.length === 0, `every sentence of the hold's words has its zh and ja entry (${keys.length})`, missing);
    const p0 = ma.indexOf("if (r && r.code === 'would-empty-pool') {"), press = p0 >= 0 ? ma.slice(p0, ma.indexOf('r = await press(true);', p0) + 22) : '';
    ok(/await showConfirmDialog\(\{ title: w\.title, message: w\.message, items: w\.items, extra: tail, confirmText: w\.confirmText \}\)/.test(press) && /if \(!\(await showConfirmDialog\([^\n]*\)\)\) \{ btn\.classList\.remove\('is-busy'\); return; \}/.test(press) && !/\bconfirm\(|window\.confirm/.test(press)
        && /const w = cliHoldWords\(r, \{ cli: b\.label \}\), tail = document\.createElement\('p'\); tail\.className = 'dialog-hint'; tail\.textContent = w\.tail;/.test(press) && !/tail\.style\./.test(press),
      'the page: the door\'s first answer opens the tree\'s OWN dialog (never a native one); its tail in the dialog\'s own hint style (no size of its own, r8293 (b)); its confirm is the second press (confirmHold); its cancel leaves the button as it was — nothing greyed, nothing refused for good');
  }
}

console.log('— ⑥ THE PAGE AND THE WIRING');
{
  const ma = read('src/lib/manage-agents.js');
  const s0 = ma.indexOf('\nfunction cliUpdateWords('), s1 = ma.indexOf('\n}\n', s0 + 1);
  const body = s0 >= 0 && s1 > s0 ? ma.slice(s0 + 1, s1 + 2) : '';
  const tt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
  let W = null; try { W = new Function('t', `${body}\nreturn cliUpdateWords;`)(tt); } catch (e) { W = null; }
  const say = (r) => (W ? W(r, { cli: 'Codex', host: r.code === 'remote' ? 'box-2' : '' }) : ''), there = (r) => (W ? W(r, { cli: 'Codex', host: 'box-2' }) : '');
  ok(there({ outcome: 'newest', after: '0.99.0' }) === `box-2: ${say({ outcome: 'newest', after: '0.99.0' })}` && /^box-2: .*too old for this/.test(there({ code: 'host_needs_daemon' })), 'another machine\'s answer (row B-6631): the same words behind its name; an agent there that cannot do it yet says what to do meanwhile', [there({ outcome: 'newest', after: '0.99.0' }), there({ code: 'host_needs_daemon' })]);
  const all = ['updated', 'reads', 'same', 'newest', 'elsewhere', 'failed', 'unread', ...P.REFUSALS, 'update-running', 'remote', 'started', 'not-the-page'].map((k) => [k, say(P.OUTCOMES.includes(k) ? { outcome: k, after: '0.99.0', before: '0.50.0', copy: '/h/.local/bin/codex', newCopy: '/h/b/lib/node_modules/@openai/codex', newVersion: '0.99.0', why: 'exit 1', last: 'npm error code EACCES' } : { ok: false, code: k, path: '/h/x', command: 'npm install -g @openai/codex@latest' })]);
  ok(!!W && all.every(([, s]) => s && !/\{\w+\}/.test(s)) && /^Codex updated to 0\.99\.0 — the copy your shell runs \(\/h\/\.local\/bin\/codex\)\.$/.test(all[0][1]) && all.filter(([, s]) => /updated to/.test(s)).length === 1
      && all.filter(([k]) => P.REFUSALS.includes(k)).every(([, s]) => /nothing was installed/.test(s)) && /box-2/.test(all.find(([k]) => k === 'remote')[1]) && /npm install -g @openai\/codex@latest$/.test(all.find(([k]) => k === 'remote')[1]) && /nothing is claimed/.test(say({ error: 'offline' }))
      && /«npm error code EACCES»/.test(all.find(([k]) => k === 'failed')[1]) && /^Codex now reads 0\.99\.0/.test(all.find(([k]) => k === 'reads')[1]),
    'the words (compiled from the page): «updated to X» for the one outcome that earns it («now reads X» with no read before); a failed run carries the program\'s own last line as text; every refusal «nothing was installed» by its cause; the remote row with no updater names its machine and gives the recipe in words; a failed ask claims nothing', all);
  const keys = [...body.matchAll(/(?<![\w.])t\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const missing = keys.filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
  ok(keys.length >= 15 && missing.length === 0, `every sentence of the words has its zh and ja entry (${keys.length})`, missing);
  const btn = ma.slice(ma.indexOf('    const updateOf = (b, m) => {'), ma.indexOf('\n    };\n', ma.indexOf('    const updateOf = (b, m) => {')));
  ok(/fetchJson\('\/api\/cli-update', \{ method: 'POST'/.test(btn) && /if \(!m\.home\) return \{ act: \(\) => \{ [^\n]*if \(ownUpdate\) \{ [^\n]*runOn\(m, `\$\{b\.cliName \|\| b\.key\} \$\{ownUpdate\.join\(' '\)\}`, \{ purpose: installPurpose\(b\.key\) \}\);[^\n]*\} else \{ showToast\(cliUpdateWords\(\{ code: 'remote', command: b\.installCmd \}[^\n]*runOn\(m, undefined\); \}/.test(btn)
      && /if \(r && r\.started\) \{ this\._cliUpdatePressed = [^;]+; showToast\(cliUpdateWords\(\{ code: 'started' \}/.test(btn) && /busy: \(door\.running \|\| \[\]\)\.includes\(b\.key\)/.test(btn) && !/updateCmd|absCmd\(/.test(btn) && !/updateCmd/.test(ma)
      && /_cliUpdateDone\(msg\) \{/.test(ma) && /msg\.type === 'cli-update'\) this\._cliUpdateDone\?\.\(msg\)/.test(read('src/lib/app.js')),
    'the button: this machine posts the door (the answer «started», the outcome by the hub\'s push to every page, «Updating…» on a page opened mid-run); another machine\'s row with an own updater types THAT updater into its login-shell terminal (as at the release, r5855 (1)), one with none opens a terminal with nothing typed; no row keeps an update command of its own', btn.slice(0, 300));
  // THE OWN UPDATER IS DECLARED BY ITS HARNESS (no table keyed by a harness in the door): claude and antigravity declare
  // ['update'] (the words their rows always ran), codex declares none — read through the registry the door reads
  // (every registered harness read from the registry itself — never a roster of ids here: test-harness-add-census)
  const H = require(path.join(REPO, 'src/harnesses/index.js'));
  const rows = H.ids().map((id) => [id, H.get(id).ownUpdate]);
  const declared = rows.filter(([, u]) => u != null).map(([id]) => id).sort().join(',');
  ok(rows.length >= 4 && declared === 'antigravity,claude' && rows.every(([, u]) => u == null || (Object.isFrozen(u) && JSON.stringify(u) === '["update"]')),
    'the descriptors declare the own updater: exactly claude and antigravity, each a frozen [«update»]; every other registered harness (codex among them) none', rows.map(([id, u]) => `${id} ${JSON.stringify(u || null)}`).join(' · '));
  // r5907 (2): A MISSED PUSH NEVER LEAVES «UPDATING» FOR EVER — the page's reconcile, compiled from the page
  const q0 = ma.indexOf('\nfunction cliUpdatePending('), q1 = ma.indexOf('\n}\n', q0 + 1);
  const pendSrc = q0 >= 0 && q1 > q0 ? ma.slice(q0 + 1, q1 + 2) : '';
  const pendOf = (src) => { try { return new Function(`${src}\nreturn cliUpdatePending;`)(); } catch { return null; } };
  const PEND = pendOf(pendSrc), RELP = pendOf(pendSrc.replace("  return 'unknown';\n", "  return 'running';\n"));
  const scenes = (f) => f ? [f(null, {}, 'codex'), f(100, { running: ['codex'], last: {} }, 'codex'), f(100, { running: [], last: { codex: { outcome: 'updated', at: 150 } } }, 'codex'), f(100, { running: [], last: { codex: { outcome: 'updated', at: 50 } } }, 'codex'), f(100, { running: [], last: {} }, 'codex')] : [];
  const sc = scenes(PEND), rc = scenes(RELP);
  ok(!!PEND && sc[0] === null && sc[1] === 'running' && sc[2] && sc[2].show && sc[2].show.outcome === 'updated' && sc[3] === 'unknown' && sc[4] === 'unknown' && !!RELP && rc[4] === 'running' && pendSrc !== pendSrc.replace("  return 'unknown';\n", "  return 'running';\n"),
    'r5907 (2): the page that pressed reads the door at its next draw — the door\'s answer newer than the press is shown; «running» only while the door says so; neither (the hub restarted mid-run) is «not known», never «Updating»; RED CONTROL: a reconcile that trusts the press alone says «running» after a restart', { sc, rc4: rc[4] });
  ok(/this\._cliUpdatePressed = \{ \.\.\.\(this\._cliUpdatePressed \|\| \{\}\), \[b\.key\]: r\.since \}/.test(ma) && /const pend = cliUpdatePending\(\(this\._cliUpdatePressed \|\| \{\}\)\[b\.key\], factsOf\(\{ id: '' \}\)\.door \|\| \{\}, b\.key\);/.test(ma) && /if \(pend === 'unknown'\) \{[^]*?rb\.textContent = t\('Re-check'\);/.test(ma)
      && /_cliUpdateDone\(msg\) \{\n    const here = [^\n]*\n    if \(msg && msg\.backend && !msg\.host && this\._cliUpdatePressed\)/.test(ma) && /_cliUpdateLinkBack\(\) \{/.test(ma) && /this\.ws\.onStateChange\(\(connected\) => \{ if \(connected\) this\._cliUpdateLinkBack\?\.\(\); \}\)/.test(read('src/lib/app.js')),
    'the wiring: a press marks its time; the draw reconciles it (the door\'s answer shown, or «not known» with the Re-check door); the push clears the mark; the link\'s return draws again', null);
  ok(/The \{cli\} update did not finish within its time, and the program said nothing more/.test(ma) && /lateTimer = setTimeout\(resolve, lateMs\); \}\)\]\); clearTimeout\(lateTimer\);/.test(RUN_SRC),
    'r5907 (3): a timed-out update says the program said nothing more; the wait for its end clears its own timer');
  const sv = read('server.js');
  ok(/require\('\.\/src\/server\/cli-update\.js'\)\.create\(\{ app, cliCmds, starter: require\('\.\/src\/server\/child-starter'\)\.childStarter\(\), broadcast: \(m\) => bcastAll\(m\), refuse: \(id, p\) => machineProbes\.realCliRefusal\(id, \{ cmd: p \}\), machines: require\('\.\/src\/server\/machine-programs\.js'\)\.install\(/.test(sv),
    'server.js wires the door: the one resolution (cliCmds), the hub\'s starter, the hub\'s push to every page; its version read is the door\'s own default (versionLineOf)');
  // THE VERSION READ: the first line of the copy's own --version, as the rows read it — «codex-cli X» kept whole (the rows' cliVersion
  // read it as «unparsed», so every codex answer would have been «not read»); under VS_NO_REAL_CLI only the named stand-in runs
  const asked = [];
  const via = async (p, args, o) => { asked.push([p, args, o.timeout]); return { err: null, stdout: 'codex-cli 0.63.0\nextra\n' }; };
  const line = await CU.versionLineOf('codex', '/h/.local/bin/codex', { env: {}, via });
  const flagged = await CU.versionLineOf('codex', '/h/.local/bin/codex', { env: { VS_NO_REAL_CLI: '1' }, via });
  const failed = await CU.versionLineOf('codex', '/h/.local/bin/codex', { env: {}, via: async () => ({ err: new Error('exit 1'), stdout: '' }) });
  ok(line === 'codex-cli 0.63.0' && P.versionIn(line) === '0.63.0' && flagged === null && failed === null && asked.length === 1 && asked[0][0] === '/h/.local/bin/codex' && JSON.stringify(asked[0][1]) === '["--version"]' && asked[0][2] === 5000,
    'the door\'s version read: the copy\'s own --version, its first line whole (codex «codex-cli 0.63.0» → 0.63.0), 5 s; under VS_NO_REAL_CLI with no stand-in named nothing is started; a failed answer is «not read»', { line, flagged, failed, asked });
  ok(require(path.join(REPO, 'src/machine-probes.js')).cliVersion.toString().includes('cliVersionOf(l)') && require(path.join(REPO, 'src/cli-caps.js')).cliVersionOf('codex-cli 0.63.0') === null,
    '…why not the rows\' cliVersion: its line rule (a line that STARTS with a number) reads codex\'s answer as none (the witness: cliVersionOf(«codex-cli 0.63.0») is null)');
}

console.log('— ⑦ THE COPIES (PURE src/cli-copies.js, 主开发 r5805 / r5854): the shape, the neighbours, the verdicts, the recipe');
{
  const C = require(path.join(REPO, 'src/cli-copies.js'));
  const nvmS = C.versionShapeOf('/h/.nvm/versions/node/v20.11.1'), fnmS = C.versionShapeOf('/h/.local/share/fnm/node-versions/v22.1.0/installation'), other = C.versionShapeOf('/opt/nodes/18.20.4');
  ok(!!nvmS && nvmS.parent === '/h/.nvm/versions/node' && nvmS.manager === 'nvm' && nvmS.version === 'v20.11.1' && !!fnmS && fnmS.manager === 'fnm' && fnmS.sub === 'installation' && !!other && other.manager === null
      && C.versionShapeOf('/usr/local') === null && C.versionShapeOf('/usr') === null && C.versionShapeOf(null) === null,
    'versionShapeOf: nvm\'s and fnm\'s version folders by their shape, any folder of version-named folders with no manager known; /usr/local and /usr are no such shape (no neighbours read)', { nvmS, fnmS, other });
  const nb = C.neighbourPrefixes(nvmS, ['v24.22.1', 'v20.11.1', '.cache', 'alias', 'current']), cut = C.neighbourPrefixes(nvmS, ['v1.0.0', 'v2.0.0', 'v3.0.0'], 2), fn = C.neighbourPrefixes(fnmS, ['v22.1.0', 'v23.0.0']);
  ok(JSON.stringify(nb.prefixes) === '["/h/.nvm/versions/node/v20.11.1","/h/.nvm/versions/node/v24.22.1"]' && !nb.cut && cut.prefixes.length === 2 && cut.cut === true && fn.prefixes[1] === '/h/.local/share/fnm/node-versions/v23.0.0/installation',
    'neighbourPrefixes: ONE listing\'s version-named entries only (no .cache, alias, current), sorted, bounded — a bound reached is said (cut)', { nb, cut, fn });
  ok(C.binOf({ name: PKG, bin: { codex: 'bin/codex.js' } }, 'codex') === 'bin/codex.js' && C.binOf({ name: 'opencode-ai', bin: 'bin/x' }, 'opencode-ai') === 'bin/x' && C.binOf({ name: PKG, bin: 'x.js' }, 'other') === null && C.binOf({ name: PKG }, 'codex') === null,
    'binOf: the command\'s own file from the package file\'s «bin» (object or string form), else none');
  const base = { isLink: true, linkUid: 7, dirUid: 7, dirMode: 0o40755, uid: 7, dirReal: '/h/.local/bin', homeReal: '/h' };
  const lv = { ok: C.linkVerdict(base), 'not-a-link': C.linkVerdict({ ...base, isLink: false }), 'link-not-yours': C.linkVerdict({ ...base, linkUid: 8 }), 'folder-not-yours': C.linkVerdict({ ...base, dirUid: 0 }), 'folder-open': C.linkVerdict({ ...base, dirMode: 0o40775 }), 'outside-home': C.linkVerdict({ ...base, dirReal: '/usr/local/bin' }) };
  const tb = { binRel: 'bin/codex.js', targetReal: '/p/lib/node_modules/@openai/codex/bin/codex.js', pkgDirReal: '/p/lib/node_modules/@openai/codex', isFile: true, runnable: true };
  const tv = { ok: C.targetVerdict(tb), 'no-command-file': C.targetVerdict({ ...tb, binRel: null }), 'target-outside-copy': C.targetVerdict({ ...tb, targetReal: '/p/lib/node_modules/@openai/codex-evil/x.js' }), 'target-not-a-file': C.targetVerdict({ ...tb, isFile: false }), 'target-not-runnable': C.targetVerdict({ ...tb, runnable: false }) };
  ok(Object.entries(lv).every(([k, v]) => (k === 'ok' ? v === null : v === k)) && Object.entries(tv).every(([k, v]) => (k === 'ok' ? v === null : v === k)) && C.inside('/a/b/c', '/a/b') && !C.inside('/a/bc', '/a/b') && !C.inside('/a/b', '/a/b'),
    'the verdicts: the link — a symbolic link, the person\'s own, in a folder of theirs not writable by others, under their home; the target — the command\'s file INSIDE the chosen copy (a like-named neighbour folder is outside), a regular file, runnable', { lv, tv });
  ok(C.recipeFor('nvm', 'v24.22.1') === 'nvm alias default 24.22.1' && C.recipeFor('fnm', 'v22.1.0') === 'fnm default 22.1.0' && C.recipeFor(null, 'v24.22.1') === null && C.recipeFor('nvm', 'latest') === null,
    'recipeFor: the one command for a manager the shape shows (nvm, fnm); no manager known ⇒ no command');
}

console.log('— ⑧ THE LISTING AND THE PRESS (the REAL door over stand-ins: the person\'s link, two version folders, the hub\'s node in B)');
const RC = () => path.join(HOME, '.bashrc');
const copiesDoorOf = (link, extra = {}, mod = CU) => { const said = []; const st = starterOf(); const door = mod.create({ cliCmds: resolutionOf({ kind: 'path', path: link }), versionOf, harnessOf, starter: st, hubPath: HUB_PATH, nodePath: path.join(prefixB, 'bin', 'node'), home: HOME, log: (l) => said.push(l), ...extra }); return { door, st, said }; };
/** THE WHOLE scratch home (r5956 (g)): every path under it, its kind, its bytes or its link — compared before and after a press */
const snap = (root = HOME) => { const out = new Map(); const walk = (d) => { let names = []; try { names = fs.readdirSync(d); } catch { return; } for (const n of names.sort()) { const f = path.join(d, n); let st; try { st = fs.lstatSync(f); } catch { continue; } if (st.isSymbolicLink()) out.set(f, 'link:' + fs.readlinkSync(f)); else if (st.isDirectory()) { out.set(f, 'dir:' + (st.mode & 0o777).toString(8)); walk(f); } else out.set(f, 'file:' + (st.mode & 0o777).toString(8) + ':' + fs.readFileSync(f).toString('base64')); } }; walk(root); return out; };
const changedIn = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)).sort();
const bytesOf = () => [RC(), path.join(pkgDirOf(prefixA), 'package.json'), path.join(pkgDirOf(prefixB), 'package.json')].map((f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } }).join('\u0000');
const freshCopies = () => { const link = fresh(); fs.writeFileSync(path.join(pkgDirOf(prefixB), 'package.json'), JSON.stringify({ name: PKG, version: '0.99.0', bin: { codex: 'bin/codex.js' } }) + '\n'); fs.writeFileSync(RC(), 'export PATH="$HOME/.local/bin:$PATH"\n'); return link; };
{
  const link = freshCopies(), before = bytesOf(), pathBefore = process.env.PATH;
  const { door, said, st } = copiesDoorOf(link);
  const home0 = snap();
  const L = await door.copies('codex');
  const A = (L.copies || []).find((c) => c.id === prefixA), B = (L.copies || []).find((c) => c.id === prefixB);
  ok(L.ok && L.copies.length === 2 && !!A && !!B && A.shell && !B.shell && B.hub && A.version === '0.50.0' && B.version === '0.99.0' && A.folder === 'v20.11.1' && B.folder === 'v24.22.1'
      && L.decides.kind === 'link' && L.decides.link === link && L.decides.from === fs.realpathSync(link) && L.decides.why === null && B.use === true && A.use === false && !L.bound.cut && !L.bound.timedOut && st.runs.length === 0,
    'the listing: both copies with their versions and folders, the shell\'s marked (A), the hub\'s node noted (B), the person\'s link names what decides it; «Use this copy» on B only; nothing started', L);
  const u = await door.use('codex', { prefix: prefixB, from: L.decides.from });
  const left = fs.readdirSync(path.dirname(link));
  const homeDiff = changedIn(home0, snap());
  ok(u.ok === true && u.outcome === 'now-runs' && u.after === '0.99.0' && fs.readlinkSync(link) === fs.realpathSync(path.join(pkgDirOf(prefixB), 'bin', 'codex.js')) && fs.lstatSync(link).isSymbolicLink()
      && bytesOf() === before && process.env.PATH === pathBefore && JSON.stringify(left) === '["codex"]' && st.runs.length === 0 && JSON.stringify(homeDiff) === JSON.stringify([link]),
    'the press: the ONE link now points at B\'s own codex file, the shell\'s re-read reads 0.99.0; THE WHOLE HOME (every path, its kind, its bytes or its link) differs in that one link alone (r5956 (g)); the PATH the same; no file left beside the link; nothing started', { u, left, homeDiff });
  ok(said.length === 1 && /^\[cli-copies\] codex: the person's link now points at the copy of node v24\.22\.1 \(0\.99\.0\)/.test(said[0]) && !said[0].includes(HOME),
    'one journal line, with no home path in it', said);
  const L2 = await door.copies('codex');
  const A2 = L2.copies.find((c) => c.id === prefixA), B2 = L2.copies.find((c) => c.id === prefixB);
  const back = A2 && A2.use ? await door.use('codex', { prefix: prefixA, from: L2.decides.from }) : null;
  ok(!!A2 && A2.use === true && B2.shell === true && B2.use === false && !!back && back.outcome === 'now-runs' && back.after === '0.50.0' && fs.readlinkSync(link) === fs.realpathSync(path.join(pkgDirOf(prefixA), 'bin', 'codex.js')) && fs.existsSync(pkgDirOf(prefixB)),
    'THE WAY BACK IS THE SAME DOOR: the copy left behind carries «Use this copy» in its turn, and the press brings the link back; nothing was deleted', { back });
}

{
  // r5854 (2) THE PRESS IS A PERSON'S: the owner's page only (ownerPageWhy), inside the same-origin gate; an agent's read refused
  const link = freshCopies();
  const R = routeOf(link, CU, { nodePath: path.join(prefixB, 'bin', 'node') });
  const L = await R.call('GET', '/api/cli-copies', { backend: 'codex' }, PAGE);
  const agentRead = await R.call('GET', '/api/cli-copies', { backend: 'codex' }, { ...PAGE, authorization: 'Bearer vsst_' + 'y'.repeat(8) });
  const noPage = await R.call('POST', '/api/cli-copies/use', { backend: 'codex', prefix: prefixB, from: L.decides && L.decides.from }, {});
  const agentPress = await R.call('POST', '/api/cli-copies/use', { backend: 'codex', prefix: prefixB, from: L.decides && L.decides.from }, { ...PAGE, authorization: 'Bearer vsst_' + 'y'.repeat(8) });
  const untouched = fs.readlinkSync(link) === path.join(pkgDirOf(prefixA), 'bin', 'codex.js');
  const press = await R.call('POST', '/api/cli-copies/use', { backend: 'codex', prefix: prefixB, from: L.decides && L.decides.from }, PAGE);
  ok(L.ok && L.copies.length === 2 && agentRead.status === 403 && noPage.status === 403 && noPage.code === 'not-the-page' && noPage.why === 'no-browser' && agentPress.status === 403 && agentPress.why === 'bearer' && untouched
      && press.outcome === 'now-runs' && fs.readlinkSync(link) === fs.realpathSync(path.join(pkgDirOf(prefixB), 'bin', 'codex.js')),
    'the routes: GET /api/cli-copies lists for the person\'s page (an agent\'s read refused); POST /api/cli-copies/use is a person\'s press by the tree\'s ONE verdict — a call with no page and an agent\'s sign-in refused, the link untouched; the page\'s press repoints it', { noPage: noPage.why, agentPress: agentPress.why, press: press.outcome });
}

console.log('— ⑨ REFUSED BY NAME: nothing changes');
{
  const rows = [];
  const tryUse = async (name, prep, extra = {}, usePrefix = null) => {
    const link = freshCopies(); const ctx = prep ? prep(link) || {} : {};
    const before = fs.readlinkSync(link), bytes = bytesOf();
    const { door } = copiesDoorOf(link, { ...extra, ...(ctx.extra || {}) });
    const L = await door.copies('codex');
    const u = await door.use('codex', { prefix: usePrefix || prefixB, from: ctx.from !== undefined ? ctx.from : L.decides && L.decides.from });
    rows.push({ name, code: u.code, listWhy: L.decides && L.decides.why, useB: ((L.copies || []).find((c) => c.id === prefixB) || {}).use, same: fs.readlinkSync(link) === before && bytesOf() === bytes });
    if (ctx.undo) ctx.undo();
  };
  await tryUse('changed', () => ({ from: '/somewhere/else/codex.js' }));
  await tryUse('not-a-listed-copy', null, {}, path.join(HOME, 'no-such-prefix'));
  await tryUse('folder-open', (link) => { fs.chmodSync(path.dirname(link), 0o775); return { undo: () => fs.chmodSync(path.dirname(link), 0o755) }; });
  await tryUse('outside-home', () => ({ extra: { home: path.join(HOME, 'elsewhere') } }));
  await tryUse('link-not-yours', () => ({ extra: { uid: (typeof process.getuid === 'function' ? process.getuid() : 0) + 1 } }));
  await tryUse('target-outside-copy', () => { fs.writeFileSync(path.join(HOME, 'outside.js'), '#!/bin/sh\n', { mode: 0o755 }); fs.writeFileSync(path.join(pkgDirOf(prefixB), 'package.json'), JSON.stringify({ name: PKG, version: '0.99.0', bin: { codex: '../../../../../../outside.js' } }) + '\n'); });
  await tryUse('target-not-runnable', () => { fs.chmodSync(path.join(pkgDirOf(prefixB), 'bin', 'codex.js'), 0o644); });
  const want = { changed: ['changed', null, true], 'not-a-listed-copy': ['not-a-listed-copy', null, true], 'folder-open': ['folder-open', 'folder-open', false], 'outside-home': ['outside-home', 'outside-home', false], 'link-not-yours': ['link-not-yours', 'link-not-yours', false], 'target-outside-copy': ['target-outside-copy', null, false], 'target-not-runnable': ['target-not-runnable', null, false] };
  ok(rows.length === 7 && rows.every((r) => r.same && r.code === want[r.name][0] && r.listWhy === want[r.name][1] && r.useB === want[r.name][2]),
    'each refused BY NAME at the press, every fact read again (the link moved since the list, a copy not listed, a folder others may write, a link outside the home, a link not the person\'s, a command file outside the chosen copy, one not runnable) — the list offers no press where the press would refuse, and the link, the rc file and the package files read the same', rows);
  // the PATH decides: the shell resolves npm's own bin link INSIDE version A (nvm's <v>/bin) — the package manager's file, never the person's
  const link = freshCopies(); const binLink = path.join(prefixA, 'bin', 'codex'); fs.symlinkSync('../lib/node_modules/@openai/codex/bin/codex.js', binLink);
  const before = bytesOf();
  const { door } = copiesDoorOf(binLink);
  const L = await door.copies('codex'), u = await door.use('codex', { prefix: prefixB, from: fs.realpathSync(binLink) });
  const B = (L.copies || []).find((c) => c.id === prefixB) || {};
  ok(L.ok && L.decides.kind === 'path' && L.decides.dir === path.join(prefixA, 'bin') && L.decides.manager === 'nvm' && B.use === false && B.recipe === 'nvm alias default 24.22.1' && u.code === 'no-link' && fs.readlinkSync(binLink) === '../lib/node_modules/@openai/codex/bin/codex.js' && bytesOf() === before,
    'WHERE THE PATH DECIDES (npm\'s bin link inside the version folder): no press — the recipe for nvm as text (nvm alias default 24.22.1); a press is refused (no-link) and the package manager\'s link is untouched', { decides: L.decides, recipe: B.recipe, u: u.code });
  void link;
}

console.log('— ⑩ RED CONTROLS: a press planted to touch more than the one link');
{
  const opsOf = [];
  const judge = (link, before, ops) => bytesOf() === before && !ops.some((o) => o.path === link && o.op !== 'rename-to');   // the one link only ever replaced by a rename
  const tracing = (plant) => { const T = { ...fs.promises,
    symlink: async (t, p) => { opsOf.push({ op: 'symlink', path: p }); return fs.promises.symlink(t, p); },
    unlink: async (p) => { opsOf.push({ op: 'unlink', path: p }); return fs.promises.unlink(p); },
    rename: async (a, b) => { opsOf.push({ op: 'rename-to', path: b }); if (plant === 'rc') fs.appendFileSync(RC(), 'export PATH="/planted:$PATH"\n'); if (plant === 'in-place') { await T.unlink(b); await fs.promises.unlink(a); return fs.promises.symlink(fs.readlinkSync(path.join(path.dirname(b), '.planted-target')), b); } return fs.promises.rename(a, b); } }; return T; };
  const run = async (plant) => {
    opsOf.length = 0; const link = freshCopies(); const before = bytesOf();
    if (plant === 'in-place') fs.symlinkSync(fs.realpathSync(path.join(pkgDirOf(prefixB), 'bin', 'codex.js')), path.join(path.dirname(link), '.planted-target'));
    const { door } = copiesDoorOf(link, { fsp: tracing(plant) });
    const L = await door.copies('codex'); const u = await door.use('codex', { prefix: prefixB, from: L.decides.from });
    return { held: judge(link, before, opsOf), u: u.outcome, ops: opsOf.map((o) => o.op), rcPlanted: /planted/.test(fs.readFileSync(RC(), 'utf8')) };
  };
  const honest = await run(null), rc = await run('rc'), inPlace = await run('in-place');
  ok(honest.held && honest.u === 'now-runs' && JSON.stringify(honest.ops) === '["symlink","rename-to"]' && !rc.held && rc.rcPlanted && !inPlace.held && inPlace.ops.includes('unlink'),
    'RED CONTROL (each on its witness): the honest press holds (one new link renamed over the old); a press planted to write the rc file reads RED on the changed bytes (the plant wrote); a link written IN PLACE (unlinked, then made: a moment with no program) reads RED on its unlink', { honest, rc, inPlace });
}

console.log('— ⑪ THE PAGE: the copies\' lines and words, compiled from the page');
{
  const ma = read('src/lib/manage-agents.js');
  const i0 = ma.indexOf('\nfunction cliCopiesLines('), i1 = ma.indexOf('\n/** row B-e243 (主开发 r15442): THE COPY THE SHELL RUNS', i0);
  const tt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
  let F = null; try { F = new Function('t', `${ma.slice(i0, i1)}\nreturn { cliCopiesLines, cliCopiesWords };`)(tt); } catch (e) { F = null; }
  const A = { id: '/h/a', version: '0.50.0', folder: 'v20.11.1', shell: true, use: false }, B = { id: '/h/b', version: '0.99.0', folder: 'v24.22.1', hub: true, use: true };
  const linkLines = F ? F.cliCopiesLines({ command: 'codex', copies: [A, B], decides: { kind: 'link', link: '/h/.local/bin/codex', why: null }, bound: { cut: false, timedOut: false, max: 24 } }, { cli: 'Codex' }).map((l) => l.text) : [];
  const pathLines = F ? F.cliCopiesLines({ command: 'codex', copies: [A, { ...B, use: false, recipe: 'nvm alias default 24.22.1' }], decides: { kind: 'path', dir: '/h/.nvm/versions/node/v20.11.1/bin', manager: 'nvm' }, bound: { cut: true, timedOut: true, max: 24 } }, { cli: 'Codex' }).map((l) => l.text) : [];
  ok(linkLines.length === 4 && /^0\.50\.0 — the folder of node v20\.11\.1 · your shell runs this one$/.test(linkLines[0]) && /^0\.99\.0 — the folder of node v24\.22\.1 · the node that runs VibeSpace$/.test(linkLines[1]) && /\/h\/\.local\/bin\/codex is a link of yours/.test(linkLines[2]) && /^Running conversations keep the copy they started with/.test(linkLines[3])
      && pathLines.some((l) => l === 'For 0.99.0, run in a terminal: nvm alias default 24.22.1') && pathLines.some((l) => /first folder it searches for programs: \/h\/\.nvm/.test(l)) && pathLines.some((l) => /Only the first 24/.test(l)) && pathLines.some((l) => /did not answer in time/.test(l)) && !pathLines.some((l) => /Running conversations/.test(l)),
    'the lines: each copy (version, folder), the shell\'s marked, the hub\'s node noted, what decides it, the running conversations\' sentence where a press is offered; where the PATH decides the recipe as text and no press; the bounds said', { linkLines, pathLines });
  const C = require(path.join(REPO, 'src/cli-copies.js'));
  const codes = ['confirm', 'now-runs', 'still-runs', ...C.USE_REFUSALS, 'update-running', 'choice-running', 'not-the-page'];
  const said = codes.map((k) => [k, F ? F.cliCopiesWords({ code: k === 'now-runs' || k === 'still-runs' ? undefined : k, outcome: k, after: '0.99.0', path: '/h/.local/bin/codex', link: '/h/.local/bin/codex', from: '/a', to: '/b', v0: '0.50.0', v1: '0.99.0', why: 'EACCES' }, { cli: 'Codex' }) : '']);
  ok(!!F && said.every(([, w]) => w && !/\{\w+\}/.test(w)) && said.find(([k]) => k === 'confirm')[1] === '/h/.local/bin/codex now points at /a and runs /a (0.50.0). It will point at /b (0.99.0). Nothing else changes.'
      && F.cliCopiesWords({ code: 'confirm', link: '/h/.local/bin/codex', points: '/h/.npm-global/bin/codex', from: '/a', v0: '0.50.0', to: '/b', v1: '0.99.0' }) === '/h/.local/bin/codex now points at /h/.npm-global/bin/codex and runs /a (0.50.0). It will point at /b (0.99.0). Nothing else changes.'
      && said.filter(([k]) => C.USE_REFUSALS.includes(k) && !C.LINK_REFUSALS.includes(k) && k !== 'swap-failed').every(([, w]) => /nothing was changed/.test(w)) && /nothing else was touched/.test(said.find(([k]) => k === 'swap-failed')[1]),
    'the words: the confirm sentence shows the exact change first; every refusal by its cause, «nothing was changed»', said);
  const keys = [...ma.slice(i0, ma.indexOf('\n/** «2.1.355» of what a program answered', i0)).matchAll(/(?<![\w.])t\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const missing = keys.filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
  ok(keys.length >= 28 && missing.length === 0, `every sentence of the copies' words has its zh and ja entry (${keys.length})`, missing);
  const fill = ma.slice(i1, ma.indexOf('\n/** «2.1.355» of what a program answered', i1));
  ok(/const lines = r && r\.copies\.length > 1 \? [^\n]* : \[\]/.test(fill) && /if \(!fold\) return null;/.test(fill) && fill.indexOf('showConfirmDialog(') > 0 && fill.indexOf('showConfirmDialog(') < fill.indexOf("fetchJson('/api/cli-copies/use'") && /techFold\(/.test(fill)
      && /\.\.\.\(x\.copies && x\.copies\.copies\.length \? \[\{ copies: true, label: t\('Copies of \{cli\}…'/.test(ma) && /const c = m\.home \? \(factsOf\(m\)\.copies \|\| \{\}\)\[b\.key\] : null; if \(c && c\.copies\.length > 1\) out\.copies = c;/.test(ma),
    'the page: nothing shows when one copy stands; the copies open from the program\'s «…», in the one fold (techFold); the confirm comes BEFORE the press; this machine\'s rows only');
}

console.log('— ⑫ THE ROUND\'S CURE (主开发 r5956): resolved paths, the way back, every read bounded, the swap\'s own name, the slot, the push');
const DOOR_SRC = read('src/server/cli-update.js');
{
  // M1: the package manager's OWN link reached THROUGH A LINKED FOLDER on the search path (fnm's shape): resolved, it is inside a copy
  const link = freshCopies(); fs.chmodSync(path.join(prefixA, 'bin'), 0o755);
  const own = path.join(prefixA, 'bin', 'codex'); fs.symlinkSync('../lib/node_modules/@openai/codex/bin/codex.js', own);
  const via = path.join(HOME, '.local', 'share', 'fnm-current', 'bin'); fs.mkdirSync(path.dirname(via), { recursive: true }); fs.symlinkSync(path.join(prefixA, 'bin'), via);
  const shellSees = path.join(via, 'codex'); const home0 = snap();
  const { door } = copiesDoorOf(shellSees);
  const L = await door.copies('codex'); const B = (L.copies || []).find((c) => c.id === prefixB) || {};
  const u = await door.use('codex', { prefix: prefixB, from: L.decides && L.decides.from });
  ok(L.decides.kind === 'path' && L.decides.dir === path.join(prefixA, 'bin') && B.use === false && B.recipe === 'nvm alias default 24.22.1' && u.code === 'no-link' && fs.readlinkSync(own) === '../lib/node_modules/@openai/codex/bin/codex.js' && changedIn(home0, snap()).length === 0,
    'M1: the shell\'s entry reached through a LINKED FOLDER into a version\'s own bin folder is judged on RESOLVED paths — inside a copy: the search path decides (the nvm recipe as text), NO press; a press refused; npm\'s own link and the whole home untouched', { decides: L.decides, use: B.use, u: u.code });
  const textual = M.load('src/server/cli-update.js', anchored(DOOR_SRC, '    const inCopy = roots.some((pre) => C.inside(cmdPath, pre) || (!!dirReal && (dirReal === pre || C.inside(dirReal, pre))));', '    const inCopy = [own.prefix, ...list.map((c) => c.id)].some((pre) => C.inside(cmdPath, pre));', 'the text-only judge'), 'm1');
  const { door: td } = copiesDoorOf(shellSees, {}, textual);
  const TL = await td.copies('codex'); const TB = (TL.copies || []).find((c) => c.id === prefixB) || {};
  const tu = TB.use ? await td.use('codex', { prefix: prefixB, from: TL.decides.from }) : null;
  ok(TB.use === true && !!tu && tu.outcome === 'now-runs' && fs.readlinkSync(own) !== '../lib/node_modules/@openai/codex/bin/codex.js',
    '…RED CONTROL (the code as it was, the path judged as text, in a copy): a press is offered, and it rewrites the PACKAGE MANAGER\'s own link inside version A — the leg above reads it red', { use: TB.use, now: fs.readlinkSync(own) });
}
{
  // M2: THE WAY BACK — the hub's own node outside the version folders' family: listed, but no press (from it, A would not be listed)
  const link = freshCopies();
  const sys = path.join(HOME, 'sys'); const sd = path.join(sys, 'lib', 'node_modules', '@openai', 'codex'); fs.mkdirSync(path.join(sd, 'bin'), { recursive: true }); fs.mkdirSync(path.join(sys, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(sd, 'package.json'), JSON.stringify({ name: PKG, version: '1.0.0', bin: { codex: 'bin/codex.js' } }) + '\n'); fs.writeFileSync(path.join(sd, 'bin', 'codex.js'), '#!/usr/bin/env node\n', { mode: 0o755 });
  const { door } = copiesDoorOf(link, { nodePath: path.join(sys, 'bin', 'node') });
  const L = await door.copies('codex');
  const H = (L.copies || []).find((c) => c.id === sys) || {}, B = (L.copies || []).find((c) => c.id === prefixB) || {};
  const before = fs.readlinkSync(link);
  const u = await door.use('codex', { prefix: sys, from: L.decides.from });
  ok(L.copies.length === 3 && H.hub && H.noBack === true && H.use === false && B.use === true && u.code === 'no-way-back' && fs.readlinkSync(link) === before,
    'M2: a copy outside the family (the hub\'s node under a prefix with no version folders) is listed with NO press — from it, the copy the shell runs would not be listed again; a press on it is refused (no-way-back), nothing changed; a copy of the same family keeps its press', { hub: { use: H.use, noBack: H.noBack }, b: B.use, u: u.code });
  const noBack = M.load('src/server/cli-update.js', anchored(anchored(DOOR_SRC, "      c.use = decides.kind === 'link' && !decides.why && !c.shell && !c.targetWhy && !c.noBack;", "      c.use = decides.kind === 'link' && !decides.why && !c.shell && !c.targetWhy;", 'no way-back check (the list)'), "    if (c.noBack) return { ok: false, code: 'no-way-back', path: c.pkgDir };\n", '', 'no way-back check (the press)'), 'm2');
  const { door: nd } = copiesDoorOf(link, { nodePath: path.join(sys, 'bin', 'node') }, noBack);
  const NL = await nd.copies('codex'); const NH = (NL.copies || []).find((c) => c.id === sys) || {};
  const nu = NH.use ? await nd.use('codex', { prefix: sys, from: NL.decides.from }) : null;
  const afterList = nu ? await nd.copies('codex') : null;
  ok(NH.use === true && !!nu && nu.outcome === 'now-runs' && !!afterList && afterList.copies.length === 1,
    '…RED CONTROL (no way-back check, in a copy): the press on the hub\'s copy goes, and from there the list holds ONE copy — no fold, no «Use this copy» back; the leg above reads it red', { after: afterList && afterList.copies.length });
}
{
  // (f): versions ordered as versions, and the cap keeps the copy left behind listed — else no press
  const C = require(path.join(REPO, 'src/cli-copies.js'));
  const order = C.neighbourPrefixes({ parent: '/n', sub: '' }, ['v10.0.0', 'v8.1.0', 'v9.0.0', 'v10.2.0']).prefixes.map((x) => x.split('/').pop());
  ok(JSON.stringify(order) === '["v8.1.0","v9.0.0","v10.0.0","v10.2.0"]', '(f) versions are ordered AS VERSIONS (v8 before v10), not as text', order);
  const link = freshCopies();
  const parent = path.dirname(prefixA);
  for (let i = 0; i < C.MAX_VERSIONS; i++) { const pre = path.join(parent, `v10.${i}.0`); const d = pkgDirOf(pre); fs.mkdirSync(path.join(d, 'bin'), { recursive: true }); fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ name: PKG, version: `0.${i}.0`, bin: { codex: 'bin/codex.js' } }) + '\n'); fs.writeFileSync(path.join(d, 'bin', 'codex.js'), '#!/usr/bin/env node\n', { mode: 0o755 }); }
  const { door } = copiesDoorOf(link);   // 24 folders v10.0.0 … v10.23.0 sort before the shell's v20.11.1: it falls past the cap of 24
  const L = await door.copies('codex');
  const neighbours = (L.copies || []).filter((c) => !c.shell && !c.hub);
  ok(L.bound.cut === true && neighbours.length >= 1 && neighbours.every((c) => c.use === false && c.noBack === true),
    '(f) where the copy the shell runs falls past the cap of 24, no neighbour is offered a press — from it the copy left behind would not be listed again', { cut: L.bound.cut, n: neighbours.length });
}
{
  // M3: EVERY read inside the one bound — a home that stalls (its realpath never answers): the listing answers, nothing is offered,
  // a press refuses by name with nothing changed; the press's own ceiling frees its slot
  const link = freshCopies();
  const stall = { ...fs.promises, realpath: async (f) => (f === HOME ? new Promise(() => { }) : fs.promises.realpath(f)) };
  const { door } = copiesDoorOf(link, { fsp: stall, readMs: 150 });
  const t0 = Date.now(); const L = await door.copies('codex'); const ms = Date.now() - t0;
  const before = fs.readlinkSync(link); const u = await door.use('codex', { prefix: prefixB, from: fs.realpathSync(link) });
  ok(L.ok && L.bound.timedOut === true && L.decides.kind === 'unread' && (L.copies || []).every((c) => !c.use) && u.code === 'timed-out' && fs.readlinkSync(link) === before,
    'M3: a home whose read stalls — the listing ANSWERS (the fact: its reply came, the bound said reached), nothing is offered; a press refuses by name (timed-out), nothing changed', { ms, kind: L.decides.kind, u: u.code });
  const unbounded = M.load('src/server/cli-update.js', anchored(DOOR_SRC, 'bounded(realOf(home))', 'realOf(home)', 'the home read outside the bound'), 'm3');
  const { door: ud } = copiesDoorOf(link, { fsp: stall, readMs: 150 }, unbounded);
  const answered = await Promise.race([ud.copies('codex').then(() => true), new Promise((r) => setTimeout(() => r(false), 1000))]);
  ok(answered === false, '…RED CONTROL (the home read outside the bound, in a copy): the listing does not answer in a second — the leg above reads it red', { answered });
  // the press's ceiling: a shell ask that never answers — the press answers timed-out at its ceiling, the slot is free again
  const h = {}; const app = { post: (pp, fn) => { h['POST ' + pp] = fn; }, get: (pp, fn) => { h['GET ' + pp] = fn; } };
  const hung = { check: () => new Promise(() => { }), ids: () => ['codex'] };
  CU.create({ app, cliCmds: hung, versionOf, harnessOf, starter: starterOf(), hubPath: HUB_PATH, home: HOME, log: () => { }, useMs: 200 });
  const call = (body) => new Promise((resolve) => { const res = { _s: 200, status(c) { this._s = c; return this; }, json(o) { resolve({ status: this._s, ...o }); } }; h['POST /api/cli-copies/use']({ body, headers: PAGE, socket: {} }, res); });
  const c1 = await Promise.race([call({ backend: 'codex', prefix: prefixB, from: 'x' }), new Promise((r) => setTimeout(() => r({ hung: true }), 2000))]);
  const c2 = await Promise.race([call({ backend: 'codex', prefix: prefixB, from: 'x' }), new Promise((r) => setTimeout(() => r({ hung: true }), 2000))]);
  ok(c1.code === 'timed-out' && c2.code === 'timed-out', 'M3: the press has a ceiling of its own — a shell ask that never answers ends at it (timed-out), and the slot is free for the next press (not «choice-running»)', { c1, c2 });
}
{
  // (a): the swap's cleanup removes its temporary name ONLY when the press made it — a file already there is never removed
  const link = freshCopies(); let planted = null;
  const clash = { ...fs.promises, symlink: async (t, p) => { planted = p; fs.writeFileSync(p, 'a file of the person\'s\n'); throw Object.assign(new Error('EEXIST'), { code: 'EEXIST' }); } };
  const { door } = copiesDoorOf(link, { fsp: clash });
  const L = await door.copies('codex'); const u = await door.use('codex', { prefix: prefixB, from: L.decides.from });
  const kept = !!planted && fs.existsSync(planted);
  const oldCatch = M.load('src/server/cli-update.js', anchored(DOOR_SRC, 'if (made) { try { await fsp.unlink(tmp); } catch { } }', 'try { await fsp.unlink(tmp); } catch { }', 'the cleanup before the cure'), 'a');
  let planted2 = null; const clash2 = { ...fs.promises, symlink: async (t, p) => { planted2 = p; fs.writeFileSync(p, 'a file of the person\'s\n'); throw Object.assign(new Error('EEXIST'), { code: 'EEXIST' }); } };
  const { door: od } = copiesDoorOf(link, { fsp: clash2 }, oldCatch);
  const OL = await od.copies('codex'); await od.use('codex', { prefix: prefixB, from: OL.decides.from });
  ok(u.code === 'swap-failed' && u.why === 'EEXIST' && kept && !!planted2 && !fs.existsSync(planted2),
    '(a): a failed make of the temporary link never unlinks a file already there (kept); RED CONTROL: the cleanup before the cure, in a copy, removes it', { u, kept, removedByOld: !!planted2 && !fs.existsSync(planted2) });
}
{
  // (c) a hard link of the person's own (no npm folder owns that path): nothing listed, no press, no recipe
  const link = freshCopies(); fs.rmSync(link); fs.linkSync(path.join(pkgDirOf(prefixA), 'bin', 'codex.js'), link);
  const { door } = copiesDoorOf(link);
  const L = await door.copies('codex');
  ok(L.ok && L.copies.length === 0 && L.decides.kind === 'own', '(c): a hard link (or a wrapper) of the person\'s own — no copy listed, no press, no recipe that would change nothing', L.decides);
  // (g) a command file that is itself a LINK leading out of the copy: no press
  const link2 = freshCopies(); const bf = path.join(pkgDirOf(prefixB), 'bin', 'codex.js'); fs.rmSync(bf); fs.writeFileSync(path.join(HOME, 'outside.js'), '#!/bin/sh\n', { mode: 0o755 }); fs.symlinkSync(path.join(HOME, 'outside.js'), bf);
  const { door: d2 } = copiesDoorOf(link2);
  const L2 = await d2.copies('codex'); const B = (L2.copies || []).find((c) => c.id === prefixB) || {};
  ok(B.targetWhy === 'target-outside-copy' && B.use === false, '(g): a command file that is itself a link leading OUT of the chosen copy is judged on its resolved path — no press', { targetWhy: B.targetWhy });
}
{
  // (d) the press has a slot of its own; (e) every open page hears the change
  const link = freshCopies();
  let releaseSwap = null; const held = new Promise((r) => { releaseSwap = r; });
  const slow = { ...fs.promises, rename: async (a, b) => { await held; return fs.promises.rename(a, b); } };
  const R = routeOf(link, CU, { fsp: slow, nodePath: path.join(prefixB, 'bin', 'node') });
  const L = await R.call('GET', '/api/cli-copies', { backend: 'codex' }, PAGE);
  const pressP = R.call('POST', '/api/cli-copies/use', { backend: 'codex', prefix: prefixB, from: L.decides.from }, PAGE);
  await new Promise((r) => setTimeout(r, 100));
  const state = await R.call('GET', '/api/cli-update', {}, PAGE);
  const upd = await R.call('POST', '/api/cli-update', { backend: 'codex' }, PAGE);
  const second = await R.call('POST', '/api/cli-copies/use', { backend: 'codex', prefix: prefixB, from: L.decides.from }, PAGE);
  releaseSwap(); const press = await pressP;
  ok(state.running.length === 0 && upd.status === 409 && upd.code === 'choice-running' && second.status === 409 && second.code === 'choice-running' && press.outcome === 'now-runs' && R.pushed.some((m) => m.type === 'cli-copies' && m.backend === 'codex')
      && /msg\.type === 'cli-copies'\) this\._cliCopiesChanged\?\.\(msg\)/.test(read('src/lib/app.js')),
    '(d) the choice has a slot of its own (no page reads «Updating» during a swap; an update and a second choice wait their turn by name); (e) after it every open page hears the change (cli-copies) and reads its rows again', { running: state.running, upd: upd.code, pushed: R.pushed.map((m) => m.type) });
}

console.log('— ⑬ THE FOLLOW (主开发 r5990): a press abandoned at its ceiling while its new link is being made renames nothing');
{
  const stallAt = async (mod) => {
    const link = freshCopies();
    let release = null; const gate = new Promise((r) => { release = r; });
    let ended = null; const endP = new Promise((r) => { ended = r; });
    const slowMake = { ...fs.promises,
      symlink: async (t, pp) => { await gate; return fs.promises.symlink(t, pp); },   // the stall, placed at the new link's making
      unlink: async (pp) => { const v = await fs.promises.unlink(pp); ended('unlink'); return v; },
      rename: async (a, b) => { const v = await fs.promises.rename(a, b); ended('rename'); return v; } };
    const R = routeOf(link, mod, { fsp: slowMake, useMs: 200, nodePath: path.join(prefixB, 'bin', 'node') });
    const L = await R.call('GET', '/api/cli-copies', { backend: 'codex' }, PAGE);
    const before = fs.readlinkSync(link);
    const a = await R.call('POST', '/api/cli-copies/use', { backend: 'codex', prefix: prefixB, from: L.decides.from }, PAGE);   // answered at the ceiling
    release(); const how = await endP;   // the stalled making finishes AFTER the page was told
    return { a, how, same: fs.readlinkSync(link) === before, left: fs.readdirSync(path.dirname(link)) };
  };
  const cured = await stallAt(CU);
  const rel = M.load('src/server/cli-update.js', anchored(DOOR_SRC, "      if (token.gone) { try { await fsp.unlink(tmp); } catch { } return { ok: false, code: 'timed-out' }; }\n", '', 'the press\'s mark read once, before the making'), 'r5990');
  const red = await stallAt(rel);
  ok(cured.a.code === 'timed-out' && cured.how === 'unlink' && cured.same && JSON.stringify(cured.left) === '["codex"]' && red.a.code === 'timed-out' && red.how === 'rename' && !red.same,
    'r5990 (a): the press answered «timed-out — nothing was changed» at its ceiling while its new link was still being made: the mark is read AGAIN before the rename, so the new name is removed and nothing is renamed (the link and its folder as before); RED CONTROL (the mark read once, in a copy): the rename lands after the page was told', { cured, red: { how: red.how, same: red.same } });
}

console.log('— ⑭ A COPY THAT GOES WITH THE IMAGE (row B-e243): the fact, the route\'s field, the line, its command, the rebuild played out');
{
  const STAMP_REL = 'src/image-stamp.js', ROUTE_REL = 'src/server/backend-status-route.js', STAMP_SRC = read(STAMP_REL), ROUTE_SRC = read(ROUTE_REL), MA = read('src/lib/manage-agents.js');
  const ST = require(path.join(REPO, STAMP_REL)), RT = require(path.join(REPO, ROUTE_REL));
  const POD_FACTS = { stamp: true, rootDev: 40, fileDev: 40, homeDev: 7 };
  // THE VERDICT (PURE): every fact known, each one flipped alone
  const flips = [['no stamp (not an image)', { stamp: false }], ['a stamp not known', { stamp: null }], ['the home on the container\'s own filesystem (no volume for it: a copy there would go too)', { homeDev: 40 }], ['the copy on a volume of its own', { fileDev: 9 }], ['the copy in the home\'s volume', { fileDev: 7 }],
    ['the root not read', { rootDev: undefined }], ['the copy\'s folder not read', { fileDev: undefined }], ['the home not read', { homeDev: undefined }]].map(([what, f]) => [what, ST.layerVerdict({ ...POD_FACTS, ...f })]);
  ok(ST.layerVerdict(POD_FACTS) === true && flips.every(([, v]) => v === false) && ST.layerVerdict() === false, 'layerVerdict: true only for an image whose home is a volume, for a copy on the container\'s own filesystem; each fact flipped alone, or not read, is false', flips);
  const stampAlone = M.load(STAMP_REL, anchored(STAMP_SRC, 'stamp === true && [rootDev, fileDev, homeDev].every((d) => Number.isInteger(d)) && fileDev === rootDev && homeDev !== rootDev;', 'stamp === true;', 'the stamp alone'), 'image-stamp-alone');
  ok(stampAlone.layerVerdict({ ...POD_FACTS, homeDev: 40 }) === true && stampAlone.layerVerdict({ ...POD_FACTS, fileDev: 9 }) === true, 'RED: a verdict from the stamp alone offers a copy that a container with no volume for its home would lose too, and calls a copy on a volume lost');

  // THE READS: a stand-in filesystem by device number — an overlay: a FOLDER answers the overlay's device, a file may answer a lower layer's
  const COPY = '/usr/local/lib/node_modules/@openai/codex/bin/codex.js', STAMP = ST.IMAGE_STAMP_PATH, POD = { [STAMP]: 41, '/': 40, [path.dirname(COPY)]: 40, [COPY]: 41, '/home/u': 7 };
  const fspOf = (devs, asked = []) => ({ asked, stat: async (p) => { asked.push(p); if (!(p in devs)) throw Object.assign(new Error('no such file'), { code: 'ENOENT' }); return { dev: devs[p] }; } });
  const lookOf = async (mod, devs, file = COPY) => { const f = fspOf(devs); return { v: await mod.inImageLayer(file, { home: '/home/u', fsp: f }), asked: f.asked }; };
  const without = (k) => { const { [k]: _gone, ...rest } = POD; return rest; };
  const inPod = await lookOf(ST, POD), plain = await lookOf(ST, without(STAMP)), noHome = await lookOf(ST, without('/home/u')), bare = await lookOf(ST, POD, 'codex');
  ok(inPod.v === true && plain.v === false && JSON.stringify(plain.asked) === JSON.stringify([STAMP]) && noHome.v === false && bare.v === false && bare.asked.length === 0 && !inPod.asked.includes(COPY),
    'inImageLayer: the stamp is looked at first and, where there is none, nothing else is; the copy is judged by its FOLDER; a read that fails and a name that is no path claim nothing', { inPod, plain, noHome, bare });
  const byFile = await lookOf(M.load(STAMP_REL, anchored(STAMP_SRC, "['/', path.dirname(file), home]", "['/', file, home]", 'the file itself'), 'image-stamp-by-file'), POD);
  ok(byFile.v === false, 'RED: a copy that asks the FILE misses a pod\'s own codex (on an overlay a file answers its lower layer\'s device)', byFile);

  // THE STATUS ROUTE lays the field on the probe's one fact — no row by a harness's name, nothing for a copy under the home
  const statusOf = async (mod, { inImageLayer, codex = { userLocal: false, binPath: COPY } } = {}) => {
    let h = null; const asked = [];
    mod.create({ app: { get: (_p, fn) => { h = fn; } }, machineProbes: { cliFacts: async () => ({ platform: 'linux', claude: { installed: true, install: { binPath: '/home/u/.local/share/claude/v', userLocal: true } }, codex: { installed: true, install: { ...codex } } }), nestedProcPeek: () => null }, accounts: { list: () => ({ accounts: [] }) }, claudeCmd: 'claude', codexCmd: 'codex',
      ...(inImageLayer ? { inImageLayer: async (p) => { asked.push(p); return inImageLayer(p); } } : {}) });
    let body = null; await h({ query: {} }, { json: (b) => { body = b; } });
    return { body, asked };
  };
  const yes = await statusOf(RT, { inImageLayer: async () => true }), no = await statusOf(RT, { inImageLayer: async () => false }), broke = await statusOf(RT, { inImageLayer: async () => { throw new Error('a read'); } }), homeCopyRow0 = await statusOf(RT, { inImageLayer: async () => true, codex: { userLocal: true, binPath: '/home/u/.local/lib/x' } });
  ok(yes.body.codex.install.inImage === true && yes.body.codex.install.binPath === COPY && JSON.stringify(yes.asked) === JSON.stringify([COPY]) && !('inImage' in yes.body.claude.install) && !('inImage' in no.body.codex.install) && !('inImage' in broke.body.codex.install) && broke.body.codex.installed === true && homeCopyRow0.asked.length === 0 && !('inImage' in homeCopyRow0.body.codex.install),
    'GET /api/backend-status: a copy outside the home that goes with the image carries install.inImage: true beside the probe\'s own fact; a copy under the home is not even asked; «no» and a failed look leave the field out and the answer whole', { yes: yes.body.codex, asked: yes.asked });
  const askAll = M.load(ROUTE_REL, anchored(ROUTE_SRC, 'r.install && r.install.userLocal === false', 'r.install', 'every copy asked'), 'route-every-copy');
  ok((await statusOf(askAll, { inImageLayer: async () => true, codex: { userLocal: true, binPath: '/home/u/.local/lib/x' } })).body.codex.install.inImage === true, 'RED: a route that asks of every copy calls a copy under the home the image\'s');
  // the hub's own reader is the real one: the route's default names it, and the hub hands in no other
  const SERVER_SRC = read('server.js'), ownReader = (route, server) => route.includes("inImageLayer = require('../image-stamp.js').inImageLayer } = {}") && typeof ST.inImageLayer === 'function' && server.includes("require('./src/server/backend-status-route.js').create({") && !server.includes('inImageLayer');
  ok(ownReader(ROUTE_SRC, SERVER_SRC) && (fs.existsSync(STAMP) || !('inImage' in (await statusOf(RT)).body.codex.install)), 'the route\'s own reader is src/image-stamp.js\'s, and the hub hands in no other; on a machine that is no VibeSpace image the field is absent');
  ok(!ownReader(anchored(ROUTE_SRC, "inImageLayer = require('../image-stamp.js').inImageLayer }", 'inImageLayer }', 'no reader of its own'), SERVER_SRC), 'RED: a route with no reader of its own says nothing in a pod either, in silence (its failed look is caught)');
  const relRoute = M.load(ROUTE_REL, anchored(ROUTE_SRC, 'if ((await inImageLayer(r.install.binPath)) === true) r.install.inImage = true;', '', 'the release\'s route'), 'route-without-the-field');
  ok(!('inImage' in (await statusOf(relRoute, { inImageLayer: async () => true })).body.codex.install), 'RED: the release\'s route says only «outside the home» — the same for a pod and for a person\'s own computer');

  // THE LINE (compiled from the page): only where the hub says the copy goes with its image; the exact command; both halves said
  const fnOf = (src, name) => { const a = src.indexOf(`\nfunction ${name}(`), b = src.indexOf('\n}\n', a + 1); return a >= 0 && b > a ? src.slice(a + 1, b + 2) : ''; };
  const tt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
  const ofSrc = fnOf(MA, 'homeCopyOf'), rowSrc = fnOf(MA, 'homeCopyRow'), compileOf = (src) => new Function('t', `${src}\nreturn homeCopyOf;`)(tt);
  const CMD = 'npm install -g --prefix "$HOME/.local" @openai/codex@latest', declared = [...MA.matchAll(/homeCopyCmd: '([^']+)'/g)].map((m) => m[1]);
  const B = { key: 'codex', label: 'Codex', homeCopyCmd: declared[0] }, POD_INFO = { installed: true, install: { binPath: COPY, userLocal: false, inImage: true } }, PLAIN_INFO = { installed: true, install: { binPath: '/opt/homebrew/lib/node_modules/@openai/codex/bin/codex.js', userLocal: false } };
  const lineOf = compileOf(ofSrc), onPod = lineOf(B, POD_INFO), silent = [lineOf(B, PLAIN_INFO), lineOf(B, POD_INFO, { remote: true }), lineOf(B, { ...POD_INFO, installed: false }), lineOf({ key: 'x', label: 'X' }, POD_INFO), lineOf(B, { installed: true }), lineOf(B, null)];
  ok(declared.length === 1 && declared[0] === CMD && !!onPod && onPod.cmd === CMD && /^This copy of Codex is part of the container image: .*brings the image’s version back\. .*stays, and gets no newer by itself\.$/.test(onPod.words) && silent.every((x) => x === null),
    'the line: this machine\'s row that declares a home copy\'s command, on an image only — both halves in it (a rebuild brings the old version back; a home copy grows old by itself); silent on a person\'s own computer, on a paired machine\'s row, for a CLI not installed, for a row that declares none', { onPod, silent });
  const asClaude = compileOf(anchored(ofSrc, 'info.install.inImage !== true', 'info.install.userLocal', 'the release\'s condition'));
  ok(asClaude(B, PLAIN_INFO) !== null, 'RED: the release\'s condition for Claude Code (outside the home) puts the container\'s line before a person whose codex is npm\'s or Homebrew\'s own, on their own computer');
  const el = (tag) => ({ tag, kids: [], className: '', innerHTML: '', textContent: '', title: '', onclick: null, appendChild(k) { this.kids.push(k); } });
  const rowOf = new Function('t', 'document', 'escHtml', `${rowSrc}\nreturn homeCopyRow;`)(tt, { createElement: el }, (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'));
  let pressed = 0; const drawn = rowOf({ path: '/x/"<b>', ...onPod, press: () => { pressed++; } }), btn = drawn.kids[0]; btn.onclick();
  ok(drawn.className === 'ob-cli-ephemeral btn-bar' && drawn.innerHTML.includes('title="/x/&quot;&lt;b>"') && drawn.kids.length === 1 && btn.textContent === 'Install persistent copy' && btn.title.startsWith(`${CMD} — installs under your home directory`) && /press Re-check/.test(btn.title) && !/restart|rebuild|~\//.test(btn.title) && pressed === 1,
    'the row: the words, the path on hover (escaped), ONE button that says the very command it types; no «after the next restart» (a Re-check takes the new copy at once), no promise about a rebuild (a home may be no volume of its own)', { html: drawn.innerHTML, title: btn.title });
  const rawOf = new Function('t', 'document', 'escHtml', `${anchored(rowSrc, "escHtml(path || '')", "path || ''", 'the path as it is')}\nreturn homeCopyRow;`)(tt, { createElement: el }, (s) => String(s));
  ok(rawOf({ path: '/x/"<b>', ...onPod, press: () => {} }).innerHTML.includes('title="/x/"<b>"'), 'RED: the path laid in as it is breaks out of its title (the law above bites)');
  const wired = (src) => src.split('notes.appendChild(homeCopyRow({').length === 3 && src.includes('homeCopy = homeCopyOf(b, info, { remote: false }), lay = (cmd) => { this._cliRecheckDue = true; runOn(hub, cmd, { purpose: installPurpose(b.key) });') && src.includes('if (withHub) await hubNotes(b, factsOf(hub).status[b.key] || {}, notes, stale);') && src.includes('...homeCopy, press: () => lay(homeCopy.cmd) }));') && src.includes('cmd: b.installCmd, press: () => lay(b.installCmd) }));');
  ok(wired(MA), 'the wiring: both rows draw through the one row; a press marks this machine for a person\'s Re-check at the next draw and types the command it showed');
  ok(!wired(anchored(MA, 'if (withHub) await hubNotes(b, factsOf(hub).status[b.key]', 'await hubNotes(b, factsOf(one || hub).status[b.key]', 'a paired machine\'s copy told as this one\'s')) && !wired(anchored(MA, 'lay(homeCopy.cmd)', 'lay(b.installCmd)', 'another command typed')), 'RED: a page that says it of a paired machine\'s copy, or types another command than it showed, is seen (the law above bites)');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'), keysOf = (src) => [...src.matchAll(/(?<![\w.])t\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const keys = keysOf(ofSrc + rowSrc), missing = (z, j) => keys.filter((k) => !z.includes(`${JSON.stringify(k)}:`) || !j.includes(`${JSON.stringify(k)}:`));
  ok(keys.length === 3 && missing(zh, ja).length === 0 && missing(zh, ja.split(JSON.stringify(keys[0])).join('""')).length === 1, 'each of its sentences has its zh and ja entry (three); RED: one entry taken out of ja is named', missing(zh, ja));

  // THE REBUILD PLAYED OUT: the pod's own copy (folder B: the image's, its npm the one the shell resolves), the page's very command
  // run by a shell, the update door over the copy it made, then the image's folder back as the image has it
  const IMAGE = prefixB, LOCAL = path.join(HOME, '.local'), binOf = (pre) => path.join(pre, 'bin', 'codex');
  const podHome = () => { fresh({ npmA: null }); fs.rmSync(LOCAL, { recursive: true, force: true }); fs.symlinkSync(path.join(pkgDirOf(IMAGE), 'bin', 'codex.js'), binOf(IMAGE)); };
  const rebuild = () => fs.writeFileSync(path.join(pkgDirOf(IMAGE), 'package.json'), JSON.stringify({ name: PKG, version: '0.50.0', bin: { codex: 'bin/codex.js' } }) + '\n');
  const readsNow = async (shell) => P.versionIn(await versionOf('codex', shell));
  podHome();
  const typed = spawnSync('/bin/sh', ['-c', CMD], { env: { HOME, PATH: `${path.join(IMAGE, 'bin')}:/usr/bin:/bin` }, encoding: 'utf8', timeout: 20000 });
  fs.mkdirSync(path.join(pkgDirOf(LOCAL), 'bin'), { recursive: true }); fs.writeFileSync(path.join(pkgDirOf(LOCAL), 'bin', 'codex.js'), '#!/usr/bin/env node\n', { mode: 0o755 }); fs.mkdirSync(path.join(LOCAL, 'bin'), { recursive: true }); fs.symlinkSync(path.join(pkgDirOf(LOCAL), 'bin', 'codex.js'), binOf(LOCAL));   // the program and npm's own link (the stand-in npm writes the package file only)
  const landed = { home: versionAtDir(LOCAL), image: versionAtDir(IMAGE) };
  fs.writeFileSync(path.join(pkgDirOf(LOCAL), 'package.json'), JSON.stringify({ name: PKG, version: '0.60.0', bin: { codex: 'bin/codex.js' } }) + '\n');   // the home copy, grown old
  const { door: homeDoor, st: homeRuns } = doorOf(binOf(LOCAL), { shellNpm: async () => path.join(IMAGE, 'bin', 'npm') });
  const up = await homeDoor.update('codex'), imageAfter = versionAtDir(IMAGE); rebuild();
  const kept = await readsNow(binOf(LOCAL));
  ok(typed.status === 0 && landed.home === '0.99.0' && landed.image === '0.50.0' && up.outcome === 'updated' && up.prefix === LOCAL && homeRuns.runs.length === 1 && imageAfter === '0.50.0' && kept === '0.99.0',
    'the page\'s own command, run by a shell, puts the package under the home and leaves the image\'s folder alone; the update door then updates THAT copy with the shell\'s npm; after a rebuild the shell\'s copy still reads the new version', { typed: typed.stderr, landed, up: up.outcome, kept });
  podHome();
  const { door: podDoor } = doorOf(binOf(IMAGE)), upImage = await podDoor.update('codex'), afterUpdate = await readsNow(binOf(IMAGE)); rebuild();
  ok(upImage.outcome === 'updated' && upImage.prefix === IMAGE && afterUpdate === '0.99.0' && (await readsNow(binOf(IMAGE))) === '0.50.0', 'RED: with no home copy the same Update lands in the image\'s folder, reads the new version, and after a rebuild the old one is back', { upImage: upImage.outcome, afterUpdate });
}

console.log('— ⑮ AN UPDATE THAT SURVIVES A REBUILD (row B-e243, second half): the door asks the copy\'s own npm where it installs');
{
  const PLAN_REL = 'src/cli-update-plan.js', DOOR_REL = 'src/server/cli-update.js', COPIES_REL = 'src/cli-copies.js', PLAN_SRC = read(PLAN_REL), COPIES_SRC = read(COPIES_REL), C = require(path.join(REPO, COPIES_REL));
  // THE FACTS AND THE PLAN (PURE)
  const SP = '/h/.local/bin/:rel/bin::/h/x/bin:/usr/local/bin:/usr/bin:/usr/local/bin';
  ok(JSON.stringify(P.dirsBefore('/usr/local/bin', SP)) === '["/h/.local/bin","/h/x/bin"]' && JSON.stringify(P.dirsBefore('/usr/local/bin/', SP)) === '["/h/.local/bin","/h/x/bin"]' && P.dirsBefore('/h/.local/bin', SP).length === 0 && P.dirsBefore('/nowhere', SP).length === 0 && P.dirsBefore('/usr/bin', null).length === 0 && P.dirsBefore(null, SP).length === 0,
    'dirsBefore: the absolute folders searched before the copy\'s own, its first place on the path counting, a slash at the end no difference; a folder not on the path, no path read: none');
  ok(P.prefixSaid('/h/.local\n') === '/h/.local' && P.prefixSaid('a word\n/h/.local/\n\n') === '/h/.local' && P.prefixSaid('/') === '/' && P.prefixSaid('undefined\n') === null && P.prefixSaid('') === null && P.prefixSaid(null) === null,
    'prefixSaid: the last line npm printed, an absolute path only — a word, nothing at all: not known');
  const alias = (text) => ({ kind: 'alias', text }), decides = [null, alias("alias codex='codex --full-auto'"), alias('alias codex=codex'), alias('codex: aliased to codex --x')], not = [alias("alias codex='/usr/local/bin/codex --full-auto'"), alias("alias codex='FOO=1 codex'"), alias('codex: aliased to FOO=1 codex'), alias("alias codex='npx codex'"), alias("alias codex='codexx'"), alias(''), { kind: 'function', text: 'codex' }];
  ok(decides.every((w) => P.pathDecides(w, 'codex') === true) && not.every((w) => P.pathDecides(w, 'codex') === false),
    'pathDecides: no alias and no function of the name, or an alias that only adds words behind the bare name: the search path decides; any other alias, any function: not known', { decides: decides.map((w) => P.pathDecides(w, 'codex')), not: not.map((w) => P.pathDecides(w, 'codex')) });
  const IMG = '/usr/local/lib/node_modules/@openai/codex/bin/codex.js', place = { npmPrefix: '/h/.local', npmPrefixFirst: true, npmPrefixReady: true }, base = { pkgName: PKG, npmUsable: true, writable: true };
  const planOf = (facts, mod = P) => mod.planUpdate({ known: true, ownUpdate: null, cmdPath: '/usr/local/bin/codex', real: IMG, facts });
  const there = planOf({ ...base, ...place }), today = planOf(base);
  const flips = [['npm\'s place not known', { npmPrefix: undefined }], ['a word, no path', { npmPrefix: 'x' }], ['the same folder', { npmPrefix: '/usr/local' }], ['not searched before the copy', { npmPrefixFirst: false }], ['not known whether it is', { npmPrefixFirst: undefined }], ['it cannot take the program', { npmPrefixReady: false }], ['not known whether it can', { npmPrefixReady: undefined }]].map(([what, f]) => [what, JSON.stringify(planOf({ ...base, ...place, ...f })) === JSON.stringify(today)]);
  ok(there.ok && JSON.stringify(there.start) === JSON.stringify(['/usr/local/bin/npm', 'install', '-g', '--prefix', '/h/.local', '--', '@openai/codex@latest']) && there.pathFirst === '/usr/local/bin' && there.prefix === '/h/.local' && there.pkgDir === '/h/.local/lib/node_modules/@openai/codex' && there.leaves === '/usr/local'
      && today.prefix === '/usr/local' && !('leaves' in today) && flips.every(([, same]) => same === true),
    'planUpdate: the copy\'s own npm into the folder it says it installs into — only where all three facts are known and so; each one flipped alone gives exactly the plan of before', { there, flips });
  const closed = planOf({ ...base, writable: false }), opened = planOf({ ...base, writable: false, ...place }), theirNpm = planOf({ pkgName: PKG, npmUsable: false, shellNpm: '/opt/node/bin/npm', writable: true, ...place });
  ok(closed.code === 'not-writable' && closed.path === '/usr/local/lib/node_modules' && opened.ok && opened.prefix === '/h/.local' && planOf({ ...base, writable: false, ...place, npmPrefixReady: false }).code === 'not-writable' && theirNpm.ok && theirNpm.prefix === '/usr/local' && theirNpm.npmBy === 'shell',
    'a copy in a folder this account may not write is updated into its npm\'s own place where that can take it, refused by name where not; an npm that is not the copy\'s own is never followed to its place');
  const FULL = ['npm warn tar TAR_ENTRY_ERROR ENOSPC: no space left on device, write', 'npm error code ENOSPC', 'npm error syscall write', 'npm error errno -28', 'npm error nospc ENOSPC: no space left on device, write', 'npm error nospc There appears to be insufficient space on your system to finish.', 'npm error A complete log of this run can be found in: /h/.npm/_logs/1-debug-0.log'].join('\n');
  ok(P.lastLineOf(FULL) === 'npm error nospc ENOSPC: no space left on device, write' && P.lastLineOf('a\nnpm error code EDQUOT\nnpm error A complete log') === 'npm error code EDQUOT' && P.lastLineOf('x\nEDQUOT: disk quota exceeded, open\nnpm error code EDQUOT\nz') === 'EDQUOT: disk quota exceeded, open' && P.lastLineOf('npm error code EACCES\nnpm error path /x\n\n') === 'npm error path /x' && P.lastLineOf(null) === '',
    'lastLineOf: the line that names the full disk (or a spent quota), its sentence before its bare code; with no such line the last one, as before');
  const lastOnly = M.load(PLAN_REL, anchored(PLAN_SRC, "(fullDiskLine(tail) || linesOf(tail).pop() || '').slice(0, 300);", "(linesOf(tail).pop() || '').slice(0, 300);", 'the last line alone'), 'last-line-only');
  ok(/A complete log of this run/.test(lastOnly.lastLineOf(FULL)), 'RED: the last line alone tells a person with a full disk where npm\'s log is, and not that the disk is full');

  // NOTHING NEWER, NO SECOND COPY (r15497): the registry's newest against what the shell runs, only where a copy would be left elsewhere
  const nothing = (o) => P.newestAnswer({ plan: there, before: 'codex-cli 0.99.0', newest: '0.99.0', path: '/usr/local/bin/codex', ...o });
  ok(P.newestSaid('0.99.0\n') === '0.99.0' && P.newestSaid('a word\n1.2.0-rc.1\n\n') === '1.2.0-rc.1' && P.newestSaid('codex 0.99.0\n') === null && P.newestSaid("@openai/codex@0.99.0 '0.99.0'") === null && P.newestSaid('') === null && P.newestSaid(null) === null
      && JSON.stringify(nothing({})) === JSON.stringify({ ok: true, outcome: 'newest', copy: '/usr/local/bin/codex', before: '0.99.0', after: '0.99.0', kind: 'folder' }) && nothing({ newest: '0.98.0' }) === null && nothing({ newest: '0.99.1' }) === null && nothing({ newest: null }) === null && nothing({ before: null }) === null && nothing({ plan: today }) === null && nothing({ before: 'codex-cli 0.99.0-rc.1' }) === null,
    'newestSaid, newestAnswer: the last line npm printed, a version and nothing else; an answer with no start only where the update would leave a second copy, both versions are known and the registry\'s newest is the very one the shell runs (an older one is started too: a release taken back)');

  // npm's unpacker only WARNS of a file it could not write whole, and the run ends with 0
  const CUT = ['npm warn tar TAR_ENTRY_ERROR ENOSPC: no space left on device, write', 'changed 2 packages in 3s'].join('\n'), said0 = { plan: there, before: 'codex-cli 0.50.0', run: { code: 0, tail: CUT }, afterPath: '/h/.local/bin/codex', after: 'codex-cli 0.99.0', pkgVersion: '0.99.0' }, cutAns = P.updateAnswer(said0), cleanAns = P.updateAnswer({ ...said0, run: { code: 0, tail: 'changed 2 packages in 3s' } });
  ok(!cutAns.ok && cutAns.outcome === 'failed' && cutAns.why === 'no space left' && cutAns.last === 'npm warn tar TAR_ENTRY_ERROR ENOSPC: no space left on device, write' && cutAns.after === '0.99.0' && P.updateAnswer({ ...said0, after: null }).outcome === 'failed' && cleanAns.outcome === 'updated',
    'a run that ended with 0 and named a full disk is no success, whatever the version reads: npm may have cut a file short', { cutAns, cleanAns: cleanAns.outcome });
  const zeroIsFine = M.load(PLAN_REL, anchored(PLAN_SRC, '|| run.code !== 0 || cut;', '|| run.code !== 0;', 'the exit code alone decides'), 'exit-code-decides');
  ok(zeroIsFine.updateAnswer(said0).outcome === 'updated', 'RED: the exit code alone calls the same run «updated»');

  // THE POD, over stand-ins: the image's folder (its node, its npm with a built-in setting, its codex 0.50.0) and a home on a volume.
  // The shell looks through its folders one after another; a rebuild puts the image's folder back and leaves the home alone
  const IMAGE = path.join(HOME, 'image'), LOCAL = path.join(HOME, '.local'), OTHER = path.join(HOME, 'other'), LOG = path.join(HOME, 'npm-ran.log'), binOf = (pre) => path.join(pre, 'bin', 'codex');
  const PUT = ['mkdir -p "$prefix/lib/node_modules/@openai/codex/bin" "$prefix/bin"', 'b="$prefix/bin/codex"', 'if [ -e "$b" ] || [ -L "$b" ]; then case "$(readlink "$b")" in ../lib/node_modules/@openai/codex/*) ;; *) echo "npm error code EEXIST" >&2; exit 1;; esac; fi',
    'printf \'{"name":"@openai/codex","version":"0.99.0","bin":{"codex":"bin/codex.js"}}\\n\' > "$prefix/lib/node_modules/@openai/codex/package.json"', 'printf \'#!/usr/bin/env node\\n\' > "$prefix/lib/node_modules/@openai/codex/bin/codex.js"; chmod 755 "$prefix/lib/node_modules/@openai/codex/bin/codex.js"', 'ln -sfn ../lib/node_modules/@openai/codex/bin/codex.js "$b"', 'echo "changed 2 packages in 3s"'].join('\n');
  const FULL_RUN = `cat >&2 <<'END'\n${FULL}\nEND\nexit 228`, KILLED = 'mkdir -p "$prefix/lib/node_modules/@openai/codex/bin" "$prefix/bin"\nkill -9 $$';
  /** the image's npm: `prefix -g` says what its settings say, `view` the registry's newest; an install goes where it is told, else into its own place */
  const npmOfImage = ({ says = 'echo "$HOME/.local"', newest = 'echo 0.99.0', install = PUT } = {}) => `#!/bin/sh\necho "$*" >> "$HOME/npm-ran.log"\nif [ "$1" = prefix ]; then ${says}; exit; fi\nif [ "$1" = view ]; then ${newest}; exit; fi\nprefix="$HOME/.local"\nwhile [ $# -gt 0 ]; do case "$1" in --prefix) prefix="$2"; shift 2;; *) shift;; esac; done\n${install}\n`;
  const copyIn = (pre, version) => { const d = pkgDirOf(pre); fs.mkdirSync(path.join(d, 'bin'), { recursive: true }); fs.mkdirSync(path.join(pre, 'bin'), { recursive: true }); fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ name: PKG, version, bin: { codex: 'bin/codex.js' } }) + '\n'); fs.writeFileSync(path.join(d, 'bin', 'codex.js'), '#!/usr/bin/env node\n', { mode: 0o755 }); fs.rmSync(binOf(pre), { force: true }); fs.symlinkSync('../lib/node_modules/@openai/codex/bin/codex.js', binOf(pre)); };
  const image = (npm, version = '0.50.0') => { fs.rmSync(IMAGE, { recursive: true, force: true }); copyIn(IMAGE, version); fs.writeFileSync(path.join(IMAGE, 'bin', 'npm'), npm, { mode: 0o755 }); };
  const GIB = 1024 ** 3, HOME_FIRST = [path.join(LOCAL, 'bin'), path.join(IMAGE, 'bin'), '/usr/bin', '/bin'];
  const pod = ({ npm = npmOfImage(), version = '0.50.0', dirs = HOME_FIRST, via = 'program', wrapper = null, mod = CU, before = () => {}, extra = {} } = {}) => {
    fs.rmSync(HOME, { recursive: true, force: true }); fs.mkdirSync(HOME, { recursive: true }); image(npm, version); before();
    const found = () => dirs.map((d) => path.join(d, 'codex')).find((f) => f.startsWith(HOME) && fs.existsSync(f)) || null;
    const cc = createCliCmds({ ask: async () => { const f = found(); return f ? { kind: 'path', path: f, via, wrapper, shellPath: dirs.join(':') } : { kind: 'none', shellPath: dirs.join(':') }; }, resolve: async () => null, log: () => { } }); cc.register('codex', { name: 'codex', current: null });
    const st = starterOf(), said = [];
    const door = mod.create({ cliCmds: cc, versionOf, harnessOf, starter: st, hubPath: `${path.join(IMAGE, 'bin')}:/usr/bin:/bin`, shellNpm: async () => null, home: HOME, nodePath: path.join(IMAGE, 'bin', 'node'), baseEnv: { HOME, PATH: '/usr/bin:/bin' }, freeAt: async () => ({ free: 50 * GIB }), log: (l) => said.push(l), ...extra });
    const reads = async () => { const f = found(); return f ? P.versionIn(await versionOf('codex', f)) : null; };
    return { door, st, said, found, reads, rebuild: () => image(npm) };
  };
  const npmRan = () => { try { return fs.readFileSync(LOG, 'utf8').trim().split('\n'); } catch { return []; } };
  const ASKED = "    if (own && facts.npmUsable && (plan.ok || plan.code === 'not-writable')) {";
  const neverAsks = doorOver(anchored(RUN_SRC, ASKED, "    if (false) {", 'the first half\'s door (no question)'), 'door-never-asks');

  // THE HOLE: the update of the image's copy, and a rebuild after it
  const p1 = pod(), a1 = await p1.door.update('codex'), v1 = await p1.reads(), imageAfter = versionAtDir(IMAGE), r1 = p1.st.runs.map((r) => r.args.join(' ')); p1.rebuild(); const k1 = await p1.reads();
  ok(a1.outcome === 'updated' && a1.before === '0.50.0' && a1.after === '0.99.0' && a1.copy === binOf(LOCAL) && a1.prefix === LOCAL && a1.left === IMAGE && v1 === '0.99.0' && imageAfter === '0.50.0' && k1 === '0.99.0' && versionAtDir(IMAGE) === '0.50.0',
    'an update pressed in a pod goes where the image\'s npm says it installs, under the home: the shell runs the new version, the image\'s copy stays as it was, and AFTER A REBUILD the shell still runs the new version', { a1, k1 });
  const askDir = String(p1.st.runs[1].args[5]), KEPT = path.join(os.tmpdir(), 'vs-npm-ask-');
  ok(askDir.startsWith(KEPT) && askDir.length > KEPT.length && !fs.existsSync(askDir) && JSON.stringify(r1) === JSON.stringify(['prefix -g --no-update-notifier', `view -g --prefix ${LOCAL} --cache ${askDir} --json=false --no-update-notifier -- @openai/codex@latest version`, `install -g --prefix ${LOCAL} -- @openai/codex@latest`]) && JSON.stringify(npmRan()) === JSON.stringify(r1) && p1.st.runs.every((r) => r.cmd === path.join(IMAGE, 'bin', 'npm') && r.wholeEnv === true && JSON.stringify(r.env) === JSON.stringify(p1.st.runs[2].env)) && p1.st.runs.slice(0, 2).every((r) => r.timeoutMs === CU.ASK_MS && r.termFirst > 0) && CU.ASK_MS <= 15000
      && p1.said.some((l) => l.includes("(that npm's own place; the copy in ~/image stays)")) && p1.said.every((l) => !l.includes(HOME)),
    'two questions to that npm (where it installs, the registry\'s newest; its own look for a newer npm told off; the second with the install\'s own prefix, so with its settings files, and an empty cache of its own that is gone after it), bounded, with the very environment of the update after them, then one start; the journal says where it goes and what stays, with no home path in it', { r1, said: p1.said });
  const h1 = pod({ mod: neverAsks }), b1 = await h1.door.update('codex'), bv = await h1.reads(); h1.rebuild(); const bk = await h1.reads();
  ok(b1.outcome === 'updated' && b1.prefix === IMAGE && !('left' in b1) && bv === '0.99.0' && bk === '0.50.0' && !fs.existsSync(LOCAL) && h1.st.runs.length === 1, 'RED (the door that never asks): the same press lands in the pod\'s own layer, says «updated», and a rebuild brings the old version back', { b1: b1.outcome, bv, bk });

  // NOTHING NEWER (r15497): the press installs nothing, no second copy is left, and the shell goes on with the image's
  const neverLooks = doorOver(anchored(RUN_SRC, 'const newest = plan.leaves && before ? await newestOf(plan) : null,', 'const newest = null,', 'the registry not asked'), 'door-registry-not-asked');
  const evens = []; for (const [what, o, code, copyLeft, n] of [
    ['the newest is what the shell runs', {}, 'newest', false, 2],
    ['the question fails', { npm: npmOfImage({ newest: 'echo 0.99.0; exit 1' }) }, 'same', true, 3], ['the answer is no version', { npm: npmOfImage({ newest: 'echo undefined' }) }, 'same', true, 3],
    ['RED: a door that does not ask', { mod: neverLooks }, 'same', true, 2], ['the copy\'s own folder (no second copy to leave): not asked', { npm: npmOfImage({ says: `echo "${IMAGE}"` }) }, 'same', false, 2],
  ]) { const p = pod({ version: '0.99.0', ...o }), a = await p.door.update('codex'); evens.push({ what, good: a.ok === true && a.outcome === code && a.after === '0.99.0' && fs.existsSync(pkgDirOf(LOCAL)) === copyLeft && p.st.runs.length === n && (code !== 'newest' || (a.copy === binOf(IMAGE) && !('left' in a) && !('prefix' in a) && p.found() === binOf(IMAGE) && p.said.some((l) => /nothing newer .* nothing started/.test(l)) && p.said.every((l) => !l.includes(HOME)))), a, runs: p.st.runs.length }); }
  const hangs = async (mod) => { const p = pod({ version: '0.99.0', mod }), runIt = p.st.run; let ask = null; p.st.run = async (cmd, args, o) => { if (args[0] !== 'view') return runIt(cmd, args, o); ask = o; p.st.runs.push({ cmd, args }); return { code: null, timedOut: true, stdout: '0.99.0\n', stderr: '' }; }; const a = await p.door.update('codex'); return { a, ask, kept: String(p.st.runs[1].args[5]) }; };
  const hung = await hangs(CU), aHung = hung.a;
  ok(evens.length === 5 && evens.every((e) => e.good) && !fs.existsSync(hung.kept) && hung.kept.startsWith(KEPT) && aHung.outcome === 'same' && aHung.left === IMAGE && fs.existsSync(pkgDirOf(LOCAL)),
    'nothing newer than what the shell runs: nothing is installed and no copy is left in the home; a question that fails, hangs or answers no version is today\'s road (RED: a door that does not ask leaves a whole second copy)', evens.filter((e) => !e.good));
  // an ask that outlived its bound may write its cache again: the folder goes at its end, and where its end can no longer be heard (the starter lost)
  const deaf = await hangs(doorOver(anchored(RUN_SRC, 'onLateExit: drop, onLost: drop }', 'onLateExit: drop }', 'a lost starter not heard'), 'door-deaf-to-a-lost-starter'));
  const stays = []; for (const [h, word] of [[hung, 'onLateExit'], [hung, 'onLost'], [deaf, 'onLateExit'], [deaf, 'onLost']]) { fs.mkdirSync(path.join(h.kept, '_cacache'), { recursive: true }); await h.ask[word]?.('the starter failed'); stays.push(fs.existsSync(h.kept)); fs.rmSync(h.kept, { recursive: true, force: true }); }
  ok(JSON.stringify(stays) === '[false,false,false,true]', 'the ask\'s cache folder is removed again at a late end, and where the starter that held it is lost (RED: a door deaf to that leaves it for good)', stays);
  // A RELEASE TAKEN BACK (r15528): the registry's newest is older than what the shell runs; going back is the vendor's own cure
  const BACK = npmOfImage({ newest: 'echo 0.98.0', install: anchored(PUT, '"version":"0.99.0"', '"version":"0.98.0"', 'a stand-in npm that brings the older version') });
  const p0 = pod({ version: '0.99.0', npm: BACK }), a0 = await p0.door.update('codex'), v0 = await p0.reads();
  const orOlder = M.load(PLAN_REL, anchored(PLAN_SRC, 'return order === 0 ?', 'return order !== null && order <= 0 ?', 'an older one held for nothing newer'), 'plan-or-older').newestAnswer({ plan: there, before: 'codex-cli 0.99.0', newest: '0.98.0', path: binOf(IMAGE) });
  ok(a0.ok === true && a0.outcome === 'updated' && a0.before === '0.99.0' && a0.after === '0.98.0' && a0.left === IMAGE && a0.copy === binOf(LOCAL) && p0.st.runs.length === 3 && v0 === '0.98.0' && orOlder && orOlder.outcome === 'newest',
    'the registry\'s newest is OLDER than what the shell runs: the ordinary road, and the shell runs what the registry holds now (RED: a rule of «not newer» would keep the version its vendor took back)', { a0, v0, orOlder });

  // A FULL HOME: the old copy still runs, and the words name the disk
  const p2 = pod({ npm: npmOfImage({ install: FULL_RUN }) }), a2 = await p2.door.update('codex');
  ok(!('half' in a2) && !a2.ok && a2.outcome === 'failed' && a2.why === 'exit 228' && a2.last === 'npm error nospc ENOSPC: no space left on device, write' && a2.after === '0.50.0' && a2.copy === binOf(IMAGE) && versionAtDir(IMAGE) === '0.50.0' && (await p2.reads()) === '0.50.0',
    'a full home: npm\'s line that names the full disk is shown, nothing is claimed, and the shell still runs the image\'s copy, untouched', a2);

  // A RUN ENDED IN THE MIDDLE: npm killed with the package half there and no link
  const p3 = pod({ npm: npmOfImage({ install: KILLED }) }), a3 = await p3.door.update('codex');
  ok(!a3.ok && a3.outcome === 'failed' && a3.why === 'SIGKILL' && a3.half === pkgDirOf(LOCAL) && a3.halfRuns === false && a3.after === '0.50.0' && a3.copy === binOf(IMAGE) && fs.existsSync(pkgDirOf(LOCAL)) && !fs.existsSync(binOf(LOCAL)) && versionAtDir(IMAGE) === '0.50.0',
    'a run ended in the middle: named by its signal, nothing claimed, and the folder that holds the half copy named; the shell finds the image\'s copy, untouched', a3);
  const noSignal = M.load(PLAN_REL, anchored(PLAN_SRC, 'run.signal ? String(run.signal) : `exit ${run.code}`', '`exit ${run.code}`', 'the exit code alone'), 'no-signal-name');
  ok(noSignal.updateAnswer({ plan: there, run: { code: null, signal: 'SIGKILL' } }).why === 'exit null', 'RED: the exit code alone says «exit null» of it');
  image(npmOfImage()); fs.symlinkSync('../lib/node_modules/@openai/codex/bin/codex.js', binOf(LOCAL));   // …and what it may leave as well: the package's own link, to a program that is not there
  const a4 = await p3.door.update('codex');
  ok(a4.outcome === 'updated' && a4.prefix === LOCAL && a4.copy === binOf(LOCAL) && a4.after === '0.99.0', 'the next press puts it right: what the ended run left (a half package, its own dead link) is that package\'s, and npm takes it', a4);

  // WHAT A RUN THAT DID NOT FINISH LEFT: a cut copy the shell now runs says so, the next press puts it right and says that; a whole
  // one that stood there before is not called unfinished
  const CUT_RUN = `${PUT}\necho "npm warn tar TAR_ENTRY_ERROR ENOSPC: no space left on device, write" >&2`, REFUSE = 'echo "npm error code E404" >&2; exit 1', byShell = { shellNpm: async () => path.join(IMAGE, 'bin', 'npm') };
  const setNpm = (o) => fs.writeFileSync(path.join(IMAGE, 'bin', 'npm'), npmOfImage(o), { mode: 0o755 }), wholeThere = () => { copyIn(LOCAL, '0.60.0'); fs.rmSync(binOf(LOCAL)); };
  const p5 = pod({ npm: npmOfImage({ install: CUT_RUN }), extra: byShell }), a5 = await p5.door.update('codex'); setNpm({ install: REFUSE }); const b5 = await p5.door.update('codex'); setNpm({}); const c5 = await p5.door.update('codex'), d5 = await p5.door.update('codex');
  ok(!a5.ok && a5.why === 'no space left' && a5.half === pkgDirOf(LOCAL) && a5.halfRuns === true && a5.copy === binOf(LOCAL) && a5.left === IMAGE, 'a home that filled while npm unpacked: no success, the folder of the cut copy is named, and that the shell runs it now', a5);
  ok(b5.outcome === 'failed' && b5.why === 'exit 1' && b5.half === pkgDirOf(LOCAL) && b5.halfRuns === true && !('left' in b5) && c5.outcome === 'same' && c5.anew === true && c5.prefix === LOCAL && c5.copy === binOf(LOCAL) && !('half' in c5) && d5.outcome === 'same' && !('anew' in d5),
    'the presses after it go into that copy: one that fails names it unfinished again; one that ends says that it was installed anew, not that nothing was; the one after that has nothing to put right', { b5, c5, d5 });
  // the same with an answer the registry did not give: the good run leaves a second copy, and the sentence that names both folders is the one
  const NOBODY = 'echo "npm error code E503" >&2; exit 1', p10 = pod({ version: '0.99.0', npm: npmOfImage({ newest: NOBODY, install: KILLED }) }), a10 = await p10.door.update('codex'); setNpm({ newest: NOBODY }); const b10 = await p10.door.update('codex');
  ok(a10.half === pkgDirOf(LOCAL) && a10.halfRuns === false && b10.outcome === 'same' && b10.left === IMAGE && b10.prefix === LOCAL && !('anew' in b10), 'an ended run put right by one that leaves a second copy of the same version: both folders are named, not «installed anew»', { a10, b10 });
  let space = 50 * GIB; const p11 = pod({ npm: npmOfImage({ install: KILLED }), extra: { freeAt: async () => ({ free: space }) } }), a11 = await p11.door.update('codex'); space = 0; setNpm({}); const b11 = await p11.door.update('codex'); space = 50 * GIB; image(npmOfImage({ install: REFUSE })); const c11 = await p11.door.update('codex');
  ok(a11.half === pkgDirOf(LOCAL) && b11.outcome === 'updated' && b11.prefix === IMAGE && !('left' in b11) && c11.outcome === 'failed' && c11.half === pkgDirOf(LOCAL), 'a good run elsewhere (no room in the home) does not make the unfinished folder a whole one: the next press into the home that fails names it', { a11, b11, c11 });
  const CUT_FILE = `${CUT_RUN}\nprintf '{"name":"@open' > "$prefix/lib/node_modules/@openai/codex/package.json"`, forgets = doorOver(anchored(RUN_SRC, '|| (await cutCopy(backend, own.pkgDir) ? own.pkg : null)', '|| null', 'the cut copy forgotten'), 'door-forgets-the-cut');
  const p8 = pod({ npm: npmOfImage({ install: CUT_FILE }), extra: byShell }), a8 = await p8.door.update('codex'); setNpm({}); const b8 = await p8.door.update('codex'), p9 = pod({ npm: npmOfImage({ install: CUT_FILE }), extra: byShell, mod: forgets }); await p9.door.update('codex'); setNpm({}); const b9 = await p9.door.update('codex');
  ok(a8.half === pkgDirOf(LOCAL) && a8.after === null && b8.ok === true && b8.outcome === 'reads' && b8.after === '0.99.0' && b9.ok === false && b9.code === 'not-a-package', 'the file cut short may be the package file itself: the next press knows its own unfinished copy (RED: a door that forgets says it was not installed by npm)', { a8, b8, b9 });
  const NAMES = '&& (ans.why === P.NO_SPACE || !stood) ?', namesAny = doorOver(anchored(RUN_SRC, NAMES, '?', 'what stood before not asked'), 'door-half-is-any-folder'), newOnly = doorOver(anchored(RUN_SRC, NAMES, '&& !stood ?', 'a full disk not asked'), 'door-half-is-new-only');
  const over = async (o) => { const p = pod(o), a = await p.door.update('codex'); return { half: a.half || null, runs: a.halfRuns, why: a.why, n: p.st.runs.length, there: versionAtDir(LOCAL) }; }, inOwn = { npm: npmOfImage({ says: `echo "${IMAGE}"`, install: CUT_RUN }) };
  const o1 = await over({ npm: npmOfImage({ install: REFUSE }), before: wholeThere }), o2 = await over({ npm: npmOfImage({ install: REFUSE }), before: wholeThere, mod: namesAny }), o3 = await over({ npm: npmOfImage({ install: CUT_RUN }), before: wholeThere }), o4 = await over({ npm: npmOfImage({ install: CUT_RUN }), before: wholeThere, mod: newOnly }), o5 = await over(inOwn);
  ok(o1.half === null && o1.why === 'exit 1' && o1.n === 3 && o1.there === '0.60.0' && o2.half === pkgDirOf(LOCAL), 'a run npm refused before it wrote, over a package that stood there whole: nothing is called unfinished (RED: a door that names any folder it finds there does)', { o1, o2 });
  ok(o3.half === pkgDirOf(LOCAL) && o3.runs === true && o4.half === null && o4.why === 'no space left' && o5.half === pkgDirOf(IMAGE) && o5.runs === true, 'a run that named a full disk: the folder it wrote into is named, also over a package that stood there and in the copy\'s own folder (RED: a door that names a new folder alone says nothing)', { o3, o4, o5 });

  // TODAY'S ROAD where the place is not that npm's to use, or not known: each lands in the copy's own folder, as before
  const mine = () => { fs.mkdirSync(path.join(LOCAL, 'bin'), { recursive: true }); fs.symlinkSync('/nowhere/of-the-person', binOf(LOCAL)); }, homeBin = path.join(HOME, 'bin'), scope = path.dirname(pkgDirOf(LOCAL));
  const noWrite = { fsp: { ...fs.promises, access: async (f, m) => { if ((m & fs.constants.W_OK) && !String(f).startsWith(IMAGE)) throw Object.assign(new Error('EACCES'), { code: 'EACCES' }); return fs.promises.access(f, m); } } };
  const cases = [
    ['another program\'s name stands in that folder (a dead link of the person\'s)', { before: mine }, 2],
    ['the home may not be written', { extra: noWrite }, 2],
    ['npm\'s place is not on the shell\'s path', { dirs: [path.join(OTHER, 'bin'), path.join(IMAGE, 'bin'), '/usr/bin'] }, 2],
    ['npm says the copy\'s own folder', { npm: npmOfImage({ says: `echo "${IMAGE}"` }) }, 2],
    ['npm says no path', { npm: npmOfImage({ says: 'echo undefined' }) }, 2, /did not say where it installs/],
    ['the question fails', { npm: npmOfImage({ says: 'echo "$HOME/.local"; exit 1' }) }, 2, /did not say where it installs/],
    ['nothing is searched before the copy\'s folder', { dirs: [path.join(IMAGE, 'bin'), path.join(LOCAL, 'bin'), '/usr/bin'] }, 1],
    ['the shell runs an alias, whatever its path says', { via: 'alias' }, 1],
    ['a link of the person\'s decides', { dirs: [path.join(LOCAL, 'bin'), homeBin, '/usr/bin'], before: () => { fs.mkdirSync(homeBin); fs.symlinkSync(path.join(pkgDirOf(IMAGE), 'bin', 'codex.js'), path.join(homeBin, 'codex')); } }, 1],
    ['an alias names a program by its place', { wrapper: alias(`alias codex='${binOf(IMAGE)} --full-auto'`) }, 1],
    ['a function wears the name', { wrapper: { kind: 'function', text: 'codex' } }, 1],
    ['the home\'s disk has less than a program needs', { extra: { freeAt: async () => ({ free: GIB - 1 }) } }, 2],
    ['the home\'s disk was not read', { extra: { freeAt: async () => null } }, 2],
    ['the package\'s scope folder is another account\'s', { before: () => fs.mkdirSync(scope, { recursive: true }), extra: { fsp: { ...fs.promises, access: async (f, m) => { if ((m & fs.constants.W_OK) && String(f) === scope) throw Object.assign(new Error('EACCES'), { code: 'EACCES' }); return fs.promises.access(f, m); } } } }, 2],
    ['a dead link stands on the way', { before: () => { fs.mkdirSync(LOCAL, { recursive: true }); fs.symlinkSync('/nowhere/at-all', path.join(LOCAL, 'lib')); } }, 2],
  ];
  const got = []; for (const [what, o, n, word] of cases) { const p = pod(o), a = await p.door.update('codex'); got.push({ what, good: a.outcome === 'updated' && a.prefix === IMAGE && versionAtDir(IMAGE) === '0.99.0' && versionAtDir(LOCAL) === null && p.st.runs.length === n && p.said.some((l) => /did not say where it installs/.test(l)) === !!word, runs: p.st.runs.length, a: a.outcome, prefix: a.prefix }); }
  ok(got.length === 15 && got.every((g) => g.good), 'the copy\'s own folder, as before: another program\'s name in that folder, a home not writable, a scope folder of another account, a dead link on the way, a place the shell does not search, the same folder, a disk with no room or not read, no answer or a failed one (said in the journal); and no question at all where nothing is searched before the copy, for an alias or a function, for a person\'s own link', got.filter((g) => !g.good));
  const bare = pod({ wrapper: alias("alias codex='codex --full-auto'") }), aBare = await bare.door.update('codex'), tight = pod({ extra: { freeAt: async () => ({ free: GIB - 1 }) } }); await tight.door.update('codex'); const blind = pod({ extra: { freeAt: async () => { throw new Error('x'); } } }), aBlind = await blind.door.update('codex');
  ok(aBare.outcome === 'updated' && aBare.prefix === LOCAL && tight.said.some((l) => l.includes('~/.local has no room for the program — the copy\'s own folder')) && blind.said.some((l) => l.includes('~/.local has a disk that could not be read')) && aBlind.prefix === IMAGE,
    'an alias that only adds words behind the bare name leaves the path to decide: the home; a disk with no room, or not read, is said in the journal', { aBare: aBare.prefix, tight: tight.said, blind: blind.said });
  // the door's OWN disk reader (no stand-in), and one that throws at once: an answer either way, never a press that fails
  const { diskFree } = require(path.join(REPO, 'src/disk-free.js')), real = pod({ extra: { freeAt: undefined } }), aReal = await real.door.update('codex'), room = await diskFree(HOME), bang = pod({ extra: { freeAt: () => { throw new Error('x'); } } }), aBang = await bang.door.update('codex');
  ok(!!room && Number.isFinite(room.free) && aReal.outcome === 'updated' && aReal.prefix === (room.free >= GIB ? LOCAL : IMAGE) && !real.said.some((l) => /could not be read/.test(l)) && aBang.outcome === 'updated' && aBang.prefix === IMAGE && bang.said.some((l) => /could not be read/.test(l)),
    'the door\'s own reader of the disk answers for a folder that is not there yet (the update goes by what it read); one that throws at once is a disk not read', { room, aReal: aReal.prefix, aBang: aBang.prefix });
  // the home reached through a link: the shell's path names npm's folder by another name
  const LINKED = { dirs: [path.join(HOME, 'way', '.local', 'bin'), path.join(IMAGE, 'bin'), '/usr/bin'], before: () => { fs.symlinkSync('.', path.join(HOME, 'way')); fs.mkdirSync(path.join(LOCAL, 'bin'), { recursive: true }); } };
  const viaLink = pod(LINKED), aLink = await viaLink.door.update('codex'), byName = pod({ ...LINKED, mod: doorOver(anchored(RUN_SRC, ' || (!!binReal && (await Promise.all(before.map(realOf))).includes(binReal));', ';', 'folders compared by name alone'), 'door-folders-by-name') }), aName = await byName.door.update('codex');
  ok(aLink.outcome === 'updated' && aLink.prefix === LOCAL && aLink.after === '0.99.0' && aName.prefix === IMAGE, 'a home reached through a link: npm\'s folder is the one the shell searches first, by its real path; RED: compared by name alone the update goes into the image', { aLink: aLink.prefix, aName: aName.prefix });
  const cured = [['fits = !!room && room.free >= ROOM_BYTES;', 'fits = true;', 'the room not asked', cases[11][1]], ["!P.pathDecides(seen.wrapper, path.basename(cmdPath)) || ", '', 'an alias not told apart', cases[9][1]], [' && (await makeable(path.dirname(to.pkgDir)))', '', 'the scope folder not asked', cases[13][1]], ['if (x === path.dirname(x) || (await lstatOf(x))) return false;', 'if (x === path.dirname(x)) return false;', 'a dead link climbed past', cases[14][1]]];
  const reds = []; for (const [a, b, name, o] of cured) { const p = pod({ ...o, mod: doorOver(anchored(RUN_SRC, a, b, name), `door-${name.replace(/ /g, '-')}`) }), r = await p.door.update('codex'); reds.push({ name, home: r.prefix === LOCAL || p.st.runs.some((x) => x.args[0] === 'install' && x.args[3] === LOCAL) }); }
  ok(reds.length === 4 && reds.every((r) => r.home), 'RED: a door that does not ask for room, does not tell an alias apart, does not ask the scope folder, or climbs past a dead link sends the update into the home in each of those scenes', reds);
  const late = pod(), lateRun = late.st.run; late.st.run = async (cmd, args, o) => { if (args[0] !== 'prefix') return lateRun(cmd, args, o); late.st.runs.push({ cmd, args }); return { code: null, timedOut: true, stdout: `${LOCAL}\n`, stderr: '' }; };
  const aLate = await late.door.update('codex');
  ok(aLate.outcome === 'updated' && aLate.prefix === IMAGE && late.said.some((l) => /did not say where it installs/.test(l)), 'a question that passes its bound is no answer, whatever it had printed: the copy\'s own folder', aLate);
  const takes = doorOver(anchored(RUN_SRC, 'npmPrefixReady: free && fits && (await makeable(to.nodeModules))', 'npmPrefixReady: fits && (await makeable(to.nodeModules))', 'the name not looked at'), 'door-name-not-looked-at'), t1 = pod({ mod: takes, before: mine }), at1 = await t1.door.update('codex');
  ok(at1.outcome === 'failed' && at1.last === 'npm error code EEXIST' && at1.after === '0.50.0', 'RED: a door that does not look at the name sends npm into a folder where it refuses — an update that worked before fails at every press', at1);
  const anyFolder = doorOver(anchored(RUN_SRC, "|| (await realOf(dir)) !== (await realOf(own.bin))) return null;", ') return null;', 'the person\'s link not told apart'), 'door-any-link'), t2 = pod({ mod: anyFolder, ...cases[8][1] }), at2 = await t2.door.update('codex');
  ok(at2.prefix === LOCAL && versionAtDir(IMAGE) === '0.50.0', 'RED: a door that does not tell a person\'s link apart puts a second copy before the one that link names');
  // a copy in a folder this account may not write was refused; its npm's own place takes the update now
  const shut = { fsp: { ...fs.promises, access: async (f, m) => { if ((m & fs.constants.W_OK) && String(f).startsWith(IMAGE)) throw Object.assign(new Error('EACCES'), { code: 'EACCES' }); return fs.promises.access(f, m); } } };
  const s1 = pod({ extra: shut }), as1 = await s1.door.update('codex'), at = { home: versionAtDir(LOCAL), image: versionAtDir(IMAGE) }, s2 = pod({ extra: shut, mod: neverAsks }), as2 = await s2.door.update('codex');
  ok(as1.outcome === 'updated' && as1.prefix === LOCAL && at.home === '0.99.0' && at.image === '0.50.0' && as2.code === 'not-writable' && s2.st.runs.length === 0, 'the image\'s folder closed to this account: the update goes to npm\'s own place; RED: the door that never asks refuses it (not-writable)', { as1: as1.outcome, as2: as2.code });

  // THE ROW SAYS A NEWER COPY (r15442 (ii)): the home's copy stays before a newer image's, and the listing names the newer one
  const order = [['0.9.0', '0.10.0'], ['1.2.0-rc.1', '1.2.0'], ['1.2.0-alpha.2', '1.2.0-alpha.10'], ['1.2.0-1', '1.2.0-beta'], ['1.2.0-beta', '1.2.0-beta.1'], ['1.2.9', '2.0.0-rc.1']];
  ok(order.every(([a, b]) => C.releaseOrder(a, b) < 0 && C.releaseOrder(b, a) > 0) && C.releaseOrder('1.2.0', '1.2.0') === 0 && C.releaseOrder('1.2.0+a', '1.2.0+b') === 0 && C.releaseOrder('1.2', '1.3.0') === null && C.releaseOrder(null, '1.0.0') === null,
    'releaseOrder: versions in the order of semver (0.9 before 0.10, a pre-release before its release, its numbers as numbers and before words); no version: no order');
  const N = (shell, ...vs) => { const n = C.newerCopy(shell, vs.map((version, i) => ({ version, pkgDir: `/p${i}`, folder: i ? 'v2' : null }))); return n && `${n.version} ${n.pkgDir} ${n.than}`; };
  ok(N('0.60.0', '0.99.0') === '0.99.0 /p0 0.60.0' && N('0.60.0', '0.61.0', '0.99.0', '0.70.0') === '0.99.0 /p1 0.60.0' && N('0.99.0', '0.99.0') === null && N('0.99.0', '0.60.0') === null && N(null, '0.99.0') === null && N('0.60.0', null) === null && C.newerCopy('0.60.0', undefined) === null,
    'newerCopy: the newest of the others, only when it is newer than the shell\'s; equal, older, not read: none');
  const listed = async (imageV, homeV, { mod = CU, extra = {}, dirs = HOME_FIRST, spoil = () => {} } = {}) => { const p = pod({ mod, extra, dirs, before: () => { image(npmOfImage(), imageV); copyIn(LOCAL, homeV); spoil(); } }); return p.door.copies('codex'); };
  const older = await listed('0.99.0', '0.60.0'), newerHome = await listed('0.60.0', '0.99.0'), even = await listed('0.99.0', '0.99.0'), dead = await listed('0.99.0', '0.60.0', { spoil: () => fs.chmodSync(path.join(pkgDirOf(IMAGE), 'bin', 'codex.js'), 0o644) });
  // a read out of time AFTER both versions are known: the last one (the link's own text) never answers, and the clock says the bound is over
  const stalls = () => { let t = 0; return { now: () => t, fsp: { ...fs.promises, readlink: () => { t = 1e9; return new Promise(() => {}); } } }; }, slow = await listed('0.99.0', '0.60.0', { extra: stalls() }), slowRed = await listed('0.99.0', '0.60.0', { extra: stalls(), mod: M.load(DOOR_REL, anchored(CU_SRC, 'const newer = timedOut ? null : C.newerCopy((list', 'const newer = C.newerCopy((list', 'a listing out of time'), 'door-late-newer') });
  ok(older.ok && JSON.stringify(older.newer) === JSON.stringify({ version: '0.99.0', pkgDir: pkgDirOf(IMAGE), folder: null, than: '0.60.0' }) && older.copies.find((c) => c.shell).id === LOCAL && older.decides.kind === 'path' && older.copies.every((c) => !c.use) && newerHome.newer === null && even.newer === null && dead.newer === null && slow.newer === null && slow.bound.timedOut === true && slow.copies.length === 2 && slowRed.newer !== null,
    'the listing: the copy under the home is the shell\'s (its folder comes first: no press, nothing changed) and the image\'s newer one is named with its place; the home\'s newer or equal, an image\'s copy that does not run, a read out of time with both versions known: nothing is said (RED: without that question it is)', { older: older.newer, slow: slow.newer });
  const IMAGE_FIRST = [path.join(IMAGE, 'bin'), path.join(LOCAL, 'bin'), '/usr/bin'], passed = await listed('0.60.0', '0.99.0', { dirs: IMAGE_FIRST }), noHome = await listed('0.60.0', '0.99.0', { dirs: IMAGE_FIRST, mod: M.load(DOOR_REL, anchored(CU_SRC, 'kept = late || prefixes.includes(underHome) ? null : await rowOf(underHome);', 'kept = null;', 'the home not looked at'), 'door-home-not-looked-at') });
  ok(passed.newer && passed.newer.version === '0.99.0' && passed.newer.pkgDir === pkgDirOf(LOCAL) && passed.newer.than === '0.60.0' && passed.copies.length === 1 && passed.copies[0].shell === true && noHome.newer === null,
    'a shell whose own files put the image first: the newer copy under ~/.local is named, and is no row of the list; RED: a door that does not look there says nothing', { passed: passed.newer, copies: passed.copies.length });
  const anyOther = M.load(COPIES_REL, anchored(COPIES_SRC, 'best ? best.version : shell) > 0) best = c;', 'best ? best.version : shell) !== 0) best = c;', 'any other version'), 'copies-any-other');
  ok(anyOther.newerCopy('0.99.0', [{ version: '0.60.0', pkgDir: '/p' }]) !== null, 'RED: a rule that takes any other version calls the image\'s OLDER copy newer');
  // a CLI with an installer of its own under the home (no npm folder owns it): no list of copies, but the image's newer one is said
  const CL = '@anthropic-ai/claude-code', clImage = (v) => { const d = path.join(IMAGE, 'lib', 'node_modules', '@anthropic-ai', 'claude-code'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ name: CL, version: v, bin: { claude: 'cli.js' } })); fs.writeFileSync(path.join(d, 'cli.js'), '#!/usr/bin/env node\n', { mode: 0o755 }); fs.symlinkSync('../lib/node_modules/@anthropic-ai/claude-code/cli.js', path.join(IMAGE, 'bin', 'claude')); };
  const native = async (homeV, imageV, { mod = CU, mute = 0, list = true, spoil = () => {} } = {}) => {
    fs.rmSync(HOME, { recursive: true, force: true }); image(npmOfImage()); if (imageV) clImage(imageV); spoil();
    const prog = path.join(LOCAL, 'share', 'claude', 'versions', homeV), link = path.join(LOCAL, 'bin', 'claude'); fs.mkdirSync(path.dirname(prog), { recursive: true }); fs.mkdirSync(path.dirname(link), { recursive: true }); fs.writeFileSync(prog, '#!/bin/sh\n', { mode: 0o755 }); fs.symlinkSync(prog, link);
    const asked = [], door = mod.create({ cliCmds: resolutionOf({ kind: 'path', path: link }, 'claude'), versionOf: async (_id, p) => { asked.push(p); return asked.length <= mute ? null : `${homeV} (Claude Code)`; }, harnessOf, starter: starterOf(), nodePath: path.join(IMAGE, 'bin', 'node'), home: HOME, log: () => { } });
    return { L: list ? await door.copies('claude') : null, asked, door, prog };
  };
  const n1 = await native('2.1.300', '2.1.332'), n2 = await native('2.1.332', '2.1.300'), n3 = await native('2.1.300', null);
  ok(n1.L.newer && n1.L.newer.version === '2.1.332' && n1.L.newer.than === '2.1.300' && n1.L.newer.pkgDir === path.join(IMAGE, 'lib', 'node_modules', CL) && n1.L.copies.length === 0 && n1.L.decides.kind === 'own' && n2.L.newer === null && n3.L.newer === null && n3.asked.length === 0,
    'a CLI with its own installer, under the home: the image\'s newer copy is named the same way, its list stays empty; an older one is not, and with none in the image the program is not even asked for its version', { n1: n1.L, n2: n2.L.newer });

  const shutImage = { spoil: () => fs.chmodSync(path.join(IMAGE, 'lib', 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js'), 0o644) }, n4 = await native('2.1.300', '2.1.332', shutImage), n5 = await native('2.1.300', '2.1.332', { ...shutImage, mod: M.load(DOOR_REL, anchored(CU_SRC, "beside && (await bounded(can(path.join(hubPrefix, 'bin', command), fs.constants.X_OK))) ?", 'beside ?', 'not asked whether it runs'), 'door-not-asked-whether-it-runs') });
  ok(n4.L.newer === null && n4.asked.length === 0 && n5.L.newer !== null, 'an image\'s copy that does not run is no newer copy there either; RED: not asked, it is named');

  // the listing is read at every draw: the program is started for its version once for one file, and again when the file is another
  const m1 = await native('2.1.300', '2.1.332', { list: false }), two = await Promise.all([m1.door.copies('claude'), m1.door.copies('claude')]), first = m1.asked.length; await m1.door.copies('claude'); const once = m1.asked.length; fs.writeFileSync(m1.prog, '#!/bin/sh\n# another build\n', { mode: 0o755 }); await m1.door.copies('claude'); const again = m1.asked.length;
  const mute = await native('2.1.300', '2.1.332', { mute: 1 }), heard = await mute.door.copies('claude'), every = await native('2.1.300', '2.1.332', { mod: M.load(DOOR_REL, anchored(CU_SRC, 'bounded(versionOfFile(backend, cmdPath, real))', 'bounded(versionAt(backend, cmdPath))', 'asked at every draw'), 'door-asks-every-draw') }); await every.door.copies('claude');
  ok(first === 1 && once === 1 && two.every((l) => l.newer && l.newer.version === '2.1.332') && again === 2 && mute.L.newer === null && heard.newer !== null && mute.asked.length === 2 && every.asked.length === 2,
    'three listings of one file start the program once, the first two asked at the same time; another file, or an answer that did not come, is asked again; RED: without that memory each listing is a start', { first, once, again, mute: mute.asked.length, every: every.asked.length });

  // THE SENTENCE ON THE PAGE (compiled from it): the arrow names the newer version, the head of the program's «…» says where that copy is, for one copy or many or an empty list
  const MA = read('src/lib/manage-agents.js'), tt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)), cut = (from, to) => { const a = MA.indexOf(from), b = MA.indexOf(to, a); if (a < 0 || b < a) throw new Error('ANCHOR GONE: ' + from); return MA.slice(a, b); };
  const newestSrc = cut('    const newestOf = (b, machines) =>', '\n'), cmpSrc = cut('const versionOf = (info) =>', '\nconst acctTypeRank'), saysSrc = cut('function cliNewerCopyWords(', '\n/** every copy of a program');
  const draw = (src, copies) => { const facts = { copies: { codex: copies }, status: { codex: { version: 'codex-cli 0.60.0' } } }; return new Function('t', 'factsOf', `${cmpSrc}\n${saysSrc}\n${src}\nreturn [newestOf({ key: 'codex' }, [{ id: '' }]), cliNewerCopyWords(factsOf().copies.codex, { cli: 'Codex' })];`)(tt, () => facts); };
  const one = { version: '0.60.0', pkgDir: '/h/x' }, NEW = { version: '0.99.0', pkgDir: '/usr/local/lib/node_modules/@openai/codex', than: '0.60.0' }, LINE = 'Your shell runs Codex 0.60.0; a newer copy, 0.99.0, is in /usr/local/lib/node_modules/@openai/codex.';
  const many = draw(newestSrc, { copies: [one, one], newer: NEW }), none = draw(newestSrc, { copies: [], newer: NEW }), quiet = draw(newestSrc, { copies: [one, one], newer: null }), silent = draw(newestSrc, null);
  ok(JSON.stringify(many) === JSON.stringify(['0.99.0', LINE]) && JSON.stringify(none) === JSON.stringify(['0.99.0', LINE]) && JSON.stringify(quiet) === '["0.60.0",null]' && JSON.stringify(silent) === '["0.60.0",null]'
      && /out\.newerCopy = c \? cliNewerCopyWords\(c, \{ cli: b\.label \}\) : null;/.test(MA) && /\.\.\.rows, x\.newerCopy \? `<span class="row-head-line">\$\{escHtml\(x\.newerCopy\)\}<\/span>` : ''/.test(MA),
    'the page: the arrow of the update names the newer version, and one sentence in the program\'s «…» names the version the shell runs, the newer one and its place — for a CLI whose list is empty too; nothing where there is no newer copy', { many, none, quiet, silent });
  const w0 = MA.indexOf('\nfunction cliUpdateWords('), words = new Function('t', `${MA.slice(w0, MA.indexOf('\n}\n', w0) + 2)}\nreturn cliUpdateWords;`)(tt), W = (o) => words({ copy: '/h/.local/bin/codex', after: '0.99.0', ...o }, { cli: 'Codex' }), went = { prefix: '/h/.local', left: '/usr/local' };
  ok(W({ outcome: 'updated', ...went }) === 'Codex updated to 0.99.0 — the copy your shell runs (/h/.local/bin/codex). It went into /h/.local; the copy in /usr/local stays as it was.' && W({ outcome: 'updated', prefix: '/usr/local' }) === 'Codex updated to 0.99.0 — the copy your shell runs (/h/.local/bin/codex).'
      && W({ outcome: 'same', ...went }) === 'Codex 0.99.0 is the newest already. A copy of it now stands in /h/.local, before the one in /usr/local; it stays, and gets no newer by itself.' && W({ outcome: 'same', prefix: '/usr/local' }) === 'Codex still reads 0.99.0 — nothing newer was installed.'
      && W({ outcome: 'newest' }) === 'Codex 0.99.0 is the newest already.' && W({ outcome: 'failed', why: 'no space left', last: 'ENOSPC', half: '/h/.local/x', ...went }) === 'The Codex update did not finish (no space left): «ENOSPC». The copy your shell runs reads 0.99.0. The unfinished copy is in /h/.local/x.' && W({ outcome: 'same', anew: true, prefix: '/h/.local' }) === 'Codex 0.99.0 was installed anew — the copy your shell runs (/h/.local/bin/codex).' && W({ outcome: 'failed', why: 'no space left', half: '/h/x', halfRuns: true }).endsWith('reads 0.99.0. The unfinished copy is in /h/x, and your shell runs it now. Press Update again to install it anew.') && W({ outcome: 'failed', why: 'timed out', after: null, half: '/h/x' }).endsWith('nothing is claimed. The unfinished copy is in /h/x.') && W({ outcome: 'failed', why: 'exit 1', half: '/h/x' }).endsWith('reads 0.99.0. The unfinished copy is in /h/x.') && !/unfinished/.test(W({ outcome: 'failed', why: 'exit 1' })),
    'the notice of an update that went into another folder names both; one that installed the same version says that a copy stands there now, stays and gets no newer by itself; nothing newer, nothing installed: «is the newest already»; a run that did not finish names the folder of its half copy, and says where the shell runs that one; the press that puts it right says «installed anew»; an update in its own folder reads as before', [W({ outcome: 'updated', ...went }), W({ outcome: 'same', ...went })]);
  const listOnly = anchored(newestSrc, '(its.newer || {}).version, ', '', 'the copies of the list alone');
  ok(draw(listOnly, { copies: [], newer: NEW })[0] === '0.60.0', 'RED: a page that looks at the copies of the list alone says nothing newer of a CLI with its own installer');
}

fs.rmSync(HOME, { recursive: true, force: true });
console.log(fail ? `${fail} FAILED (${pass} passed${skipped ? `, ${skipped} skipped` : ''})` : `ALL PASS (${pass}${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
