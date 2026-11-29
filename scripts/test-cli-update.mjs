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
import fs from 'node:fs';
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
const CU_SRC = read('src/server/cli-update.js');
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
printf '{"name":"@openai/codex","version":"0.99.0"}\\n' > "$prefix/lib/node_modules/@openai/codex/package.json"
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
    fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ name: PKG, version: '0.50.0' }) + '\n');
    fs.writeFileSync(path.join(d, 'bin', 'codex.js'), '#!/usr/bin/env node\n', { mode: 0o755 });
    if (npm) fs.writeFileSync(path.join(pre, 'bin', 'npm'), npm, { mode: 0o755 });
  }
  const link = path.join(HOME, '.local', 'bin', 'codex'); fs.mkdirSync(path.dirname(link), { recursive: true });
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
  return { runs, run: async (cmd, args, o = {}) => { runs.push({ cmd, args, envAdd: o.envAdd, env: o.env, wholeEnv: !!o.wholeEnv, timeoutMs: o.timeoutMs, termFirst: o.termFirst }); const r = spawnSync(cmd, args, { env: envOf(o), encoding: 'utf8', timeout: 20000 }); return { code: r.status, timedOut: false, stdout: r.stdout || '', stderr: r.stderr || '', ...(r.error ? { error: String(r.error.message) } : {}) }; } };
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
  const relGuard = M.load('src/server/cli-update.js', anchored(CU_SRC, 'const why = ownerPageWhy(req);', "const why = pressBearer(req.headers) ? 'bearer' : null;", 'the release\'s header check'), 'guard');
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
  const relOrder = M.load('src/server/cli-update.js', anchored(CU_SRC, '    let plan = planUpdate({ known: true, ownUpdate: row.ownUpdate, cmdPath, real, facts });\n', '    if (own && !facts.npmUsable) facts.shellNpm = await shellNpm();\n    let plan = planUpdate({ known: true, ownUpdate: row.ownUpdate, cmdPath, real, facts });\n', 'the cure\'s order (the shell first)'), 'order');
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
  const relEnv = M.load('src/server/cli-update.js', anchored(CU_SRC, 'capture: true, wholeEnv: true, env, onLateExit', 'capture: true, envAdd: { PATH: env.PATH }, onLateExit', 'b05b576b0\'s env road'), 'env');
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

console.log('— ⑥ THE PAGE AND THE WIRING');
{
  const ma = read('src/lib/manage-agents.js');
  const s0 = ma.indexOf('\nfunction cliUpdateWords('), s1 = ma.indexOf('\n}\n', s0 + 1);
  const body = s0 >= 0 && s1 > s0 ? ma.slice(s0 + 1, s1 + 2) : '';
  const tt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
  let W = null; try { W = new Function('t', `${body}\nreturn cliUpdateWords;`)(tt); } catch (e) { W = null; }
  const say = (r) => (W ? W(r, { cli: 'Codex', host: 'box-2' }) : '');
  const all = ['updated', 'reads', 'same', 'elsewhere', 'failed', 'unread', ...P.REFUSALS, 'update-running', 'remote', 'started', 'not-the-page'].map((k) => [k, say(P.OUTCOMES.includes(k) ? { outcome: k, after: '0.99.0', before: '0.50.0', copy: '/h/.local/bin/codex', newCopy: '/h/b/lib/node_modules/@openai/codex', newVersion: '0.99.0', why: 'exit 1', last: 'npm error code EACCES' } : { ok: false, code: k, path: '/h/x', command: 'npm install -g @openai/codex@latest' })]);
  ok(!!W && all.every(([, s]) => s && !/\{\w+\}/.test(s)) && /^Codex updated to 0\.99\.0 — the copy your shell runs \(\/h\/\.local\/bin\/codex\)\.$/.test(all[0][1]) && all.filter(([, s]) => /updated to/.test(s)).length === 1
      && all.filter(([k]) => P.REFUSALS.includes(k)).every(([, s]) => /nothing was installed/.test(s)) && /box-2/.test(all.find(([k]) => k === 'remote')[1]) && /npm install -g @openai\/codex@latest$/.test(all.find(([k]) => k === 'remote')[1]) && /nothing is claimed/.test(say({ error: 'offline' }))
      && /«npm error code EACCES»/.test(all.find(([k]) => k === 'failed')[1]) && /^Codex now reads 0\.99\.0/.test(all.find(([k]) => k === 'reads')[1]),
    'the words (compiled from the page): «updated to X» for the one outcome that earns it («now reads X» with no read before); a failed run carries the program\'s own last line as text; every refusal «nothing was installed» by its cause; the remote row with no updater names its machine and gives the recipe in words; a failed ask claims nothing', all);
  const keys = [...body.matchAll(/(?<![\w.])t\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const missing = keys.filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
  ok(keys.length >= 15 && missing.length === 0, `every sentence of the words has its zh and ja entry (${keys.length})`, missing);
  const btn = ma.slice(ma.indexOf("updBtn.textContent = t('Update');"), ma.indexOf('actions.appendChild(updBtn);'));
  ok(/fetchJson\('\/api\/cli-update', \{ method: 'POST'/.test(btn) && /if \(selectedHost && ownUpdate\) \{/.test(btn) && /run\(`\$\{b\.cliName \|\| b\.key\} \$\{ownUpdate\.join\(' '\)\}`\)/.test(btn) && /\} else if \(selectedHost\) \{[^]*run\(undefined\)/.test(btn)
      && /if \(r && r\.started\) \{ this\._cliUpdatePressed = [^;]+; showToast\(cliUpdateWords\(\{ code: 'started' \}/.test(btn) && /\(doorState\.running \|\| \[\]\)\.includes\(b\.key\)/.test(btn) && !/updateCmd|absCmd\(/.test(btn) && !/updateCmd/.test(ma)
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
  ok(/this\._cliUpdatePressed = \{ \.\.\.\(this\._cliUpdatePressed \|\| \{\}\), \[b\.key\]: r\.since \}/.test(ma) && /const pend = cliUpdatePending\(\(this\._cliUpdatePressed \|\| \{\}\)\[b\.key\], doorState, b\.key\);/.test(ma) && /if \(pend === 'unknown'\) \{[^]*?rb\.textContent = t\('Re-check'\);/.test(ma)
      && /_cliUpdateDone\(msg\) \{\n    if \(msg && msg\.backend && this\._cliUpdatePressed\)/.test(ma) && /_cliUpdateLinkBack\(\) \{/.test(ma) && /this\.ws\.onStateChange\(\(connected\) => \{ if \(connected\) this\._cliUpdateLinkBack\?\.\(\); \}\)/.test(read('src/lib/app.js')),
    'the wiring: a press marks its time; the draw reconciles it (the door\'s answer shown, or «not known» with the Re-check door); the push clears the mark; the link\'s return draws again', null);
  ok(/The \{cli\} update did not finish within its time, and the program said nothing more/.test(ma) && /lateTimer = setTimeout\(resolve, lateMs\); \}\)\]\); clearTimeout\(lateTimer\);/.test(CU_SRC),
    'r5907 (3): a timed-out update says the program said nothing more; the wait for its end clears its own timer');
  const sv = read('server.js');
  ok(/require\('\.\/src\/server\/cli-update\.js'\)\.create\(\{ app, cliCmds, starter: require\('\.\/src\/server\/child-starter'\)\.childStarter\(\), broadcast: \(m\) => bcastAll\(m\) \}\)/.test(sv),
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

fs.rmSync(HOME, { recursive: true, force: true });
console.log(fail ? `${fail} FAILED (${pass} passed${skipped ? `, ${skipped} skipped` : ''})` : `ALL PASS (${pass}${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
