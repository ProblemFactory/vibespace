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
import { scratchDir } from './scratch.mjs';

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
  ok(plan.ok === true && plan.kind === 'folder' && JSON.stringify(plan.start) === JSON.stringify([own.npm, 'install', '-g', '--prefix', own.prefix, '@openai/codex@latest']) && plan.pathFirst === own.bin && plan.pkgDir === own.pkgDir,
    'planUpdate: an npm-owned copy is updated by ITS folder\'s npm, into ITS prefix, that folder\'s bin first on the PATH', plan);
  const ref = (o) => P.planUpdate({ known: true, ownUpdate: null, cmdPath: '/home/u/.local/bin/codex', real: nvm, ...o });
  const codes = {
    'no-cli': P.planUpdate({ known: false, cmdPath: '/x', real: '/x', facts }).code,
    'cli-missing': P.planUpdate({ known: true, cmdPath: null, real: null, facts }).code,
    'link-unfollowed': ref({ real: null, facts }).code,
    'not-a-package': ref({ real: '/opt/codex/bin/codex', facts }).code,
    'not-a-package (the folder\'s package file names another)': ref({ facts: { ...facts, pkgName: 'something-else' } }).code,
    'no-owner-npm': ref({ facts: { ...facts, npmUsable: false } }).code,
    'not-writable': ref({ facts: { ...facts, writable: false } }).code,
  };
  ok(Object.entries(codes).every(([k, v]) => k.split(' ')[0] === v) && Object.values(codes).every((c) => P.REFUSALS.includes(c)),
    'planUpdate REFUSES BY NAME where the owner cannot be told: not a CLI the door serves, no program in the shell, a link not followed, a copy no npm owns (and no updater of its own), a package file naming another, a folder with no npm, a folder not writable', codes);
  const OWN = ['update'];
  const self = P.planUpdate({ known: true, ownUpdate: OWN, cmdPath: '/home/u/.local/bin/claude', real: '/home/u/.local/share/claude/versions/2.1.332', facts: {} });
  const selfNpm = P.planUpdate({ known: true, ownUpdate: OWN, cmdPath: '/home/u/.local/bin/claude', real: '/home/u/.nvm/versions/node/v22.1.0/lib/node_modules/@anthropic-ai/claude-code/cli.js', facts: { pkgName: '@anthropic-ai/claude-code', npmUsable: true, writable: true } });
  const agy = P.planUpdate({ known: true, ownUpdate: OWN, cmdPath: '/home/u/.local/bin/agy', real: '/home/u/.local/share/agy/agy', facts: {} });
  const bad = P.planUpdate({ known: true, ownUpdate: [''], cmdPath: '/home/u/.local/bin/agy', real: '/home/u/.local/share/agy/agy', facts: {} });
  ok(self.ok && self.kind === 'own' && JSON.stringify(self.start) === '["/home/u/.local/bin/claude","update"]' && selfNpm.ok && selfNpm.kind === 'folder' && selfNpm.start[0] === '/home/u/.nvm/versions/node/v22.1.0/bin/npm' && selfNpm.start[5] === '@anthropic-ai/claude-code@latest'
    && agy.ok && agy.kind === 'own' && JSON.stringify(agy.start) === '["/home/u/.local/bin/agy","update"]' && bad.code === 'not-a-package',
    'the own updater (a descriptor\'s ownUpdate): a native claude updates itself (the shell\'s path + update); an npm-installed claude is updated by ITS folder\'s npm, never its own updater; agy by its own; an empty word is no updater', { self, selfNpm, agy, bad });
  const npmPlan = plan, run0 = { code: 0, tail: 'changed 2 packages' };
  const A = (o) => P.updateAnswer({ plan: npmPlan, before: 'codex-cli 0.50.0', run: run0, afterPath: '/home/u/.local/bin/codex', ...o });
  const ans = {
    updated: A({ after: 'codex-cli 0.99.0', pkgVersion: '0.99.0' }),
    same: A({ after: 'codex-cli 0.50.0', pkgVersion: '0.50.0' }),
    elsewhere: A({ after: 'codex-cli 0.50.0', pkgVersion: '0.99.0' }),
    failed: A({ run: { code: 1, tail: 'npm error code EACCES' }, after: 'codex-cli 0.50.0', pkgVersion: '0.50.0' }),
    unread: A({ after: null, pkgVersion: '0.99.0' }),
  };
  ok(ans.updated.outcome === 'updated' && ans.updated.ok && ans.updated.after === '0.99.0' && ans.same.outcome === 'same' && ans.elsewhere.outcome === 'elsewhere' && ans.elsewhere.newVersion === '0.99.0' && ans.elsewhere.after === '0.50.0' && ans.elsewhere.newCopy === npmPlan.pkgDir
    && ans.failed.outcome === 'failed' && ans.failed.why === 'exit 1' && /EACCES/.test(ans.failed.tail) && ans.unread.outcome === 'unread' && !ans.unread.ok
    && Object.values(ans).filter((x) => x.outcome === 'updated').length === 1,
    'updateAnswer: «updated» ONLY when the shell\'s copy reads the new version; the same version ⇒ nothing newer; the folder reading another than the shell\'s copy ⇒ both named; a failed run or an unread copy claims nothing', ans);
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
while [ $# -gt 0 ]; do case "$1" in --prefix) prefix="$2"; shift 2;; install|-g) shift;; *) pkg="$1"; shift;; esac; done
echo "$self" >> "$self/ran.log"; echo "\${PATH%%:*}" > "$self/path-first.txt"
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
const resolutionOf = (answer) => { const cc = createCliCmds({ ask: async () => answer, log: () => { } }); cc.register('codex', { name: 'codex', current: null }); return cc; };
const starterOf = () => {
  const runs = [];
  return { runs, run: async (cmd, args, o = {}) => { runs.push({ cmd, args, envAdd: o.envAdd, timeoutMs: o.timeoutMs, termFirst: o.termFirst }); const r = spawnSync(cmd, args, { env: { ...process.env, ...(o.envAdd || {}) }, encoding: 'utf8', timeout: 20000 }); return { code: r.status, timedOut: false, stdout: r.stdout || '', stderr: r.stderr || '', ...(r.error ? { error: String(r.error.message) } : {}) }; } };
};
const harnessOf = (id) => (id === 'codex' ? { id } : null);   // the codex descriptor's row as the door reads it: no ownUpdate
const doorOf = (link, extra = {}) => { const st = starterOf(); const door = CU.create({ cliCmds: resolutionOf({ kind: 'path', path: link }), versionOf, harnessOf, starter: st, hubPath: HUB_PATH, log: () => { }, ...extra }); return { door, st }; };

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
  ok(st.runs.length === 1 && r0.cmd === path.join(prefixA, 'bin', 'npm') && JSON.stringify(r0.args) === JSON.stringify(['install', '-g', '--prefix', prefixA, '@openai/codex@latest']) && firstPathOf(prefixA) === path.join(prefixA, 'bin')
      && String(r0.envAdd && r0.envAdd.PATH).startsWith(path.join(prefixA, 'bin') + ':') && r0.timeoutMs === CU.RUN_MS && r0.termFirst > 0,
    'ONE start through the starter: folder A\'s own npm, into prefix A, A\'s bin first on its PATH (its node), bounded, SIGTERM first', r0);
  ok(fs.lstatSync(link).isSymbolicLink() && fs.readlinkSync(link) === path.join(pkgDirOf(prefixA), 'bin', 'codex.js'), 'the person\'s link is not touched: it still names the same file');
}

console.log('— ③ A COPY THE DOOR CANNOT ATTRIBUTE: refused by name, nothing installed');
{
  const cases = [];
  { const link = fresh(); const other = path.join(HOME, 'opt', 'codex', 'bin', 'codex'); fs.mkdirSync(path.dirname(other), { recursive: true }); fs.writeFileSync(other, '#!/bin/sh\n', { mode: 0o755 }); fs.rmSync(link); fs.symlinkSync(other, link);
    const { door, st } = doorOf(link); cases.push(['not-a-package', await door.update('codex'), st]); }
  { const link = fresh({ npmA: null }); const { door, st } = doorOf(link); cases.push(['no-owner-npm', await door.update('codex'), st]); }
  { const link = fresh(); const { door, st } = doorOf(link, { fsp: { ...fs.promises, realpath: async () => { throw Object.assign(new Error('ELOOP'), { code: 'ELOOP' }); } } }); cases.push(['link-unfollowed', await door.update('codex'), st]); }
  { fresh(); const st = starterOf(); const door = CU.create({ cliCmds: resolutionOf({ kind: 'none' }), versionOf, harnessOf, starter: st, log: () => { } }); cases.push(['cli-missing', await door.update('codex'), st]); }
  const rows = cases.map(([want, a, st]) => ({ want, code: a.code, ok: a.ok, starts: st.runs.length, A: versionAtDir(prefixA), B: versionAtDir(prefixB), ranA: ranOf(prefixA), ranB: ranOf(prefixB) }));
  ok(rows.every((r) => r.code === r.want && r.ok === false && r.starts === 0 && r.ranA === 0 && r.ranB === 0 && r.B === '0.50.0' && (r.A === '0.50.0' || r.want === 'cli-missing')),
    'each refused BY NAME — a copy no npm owns, a folder with no npm of its own, a link that cannot be followed, a shell that finds no program — and NOTHING started, no package file changed in either folder', rows);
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
  ok(af.outcome === 'failed' && af.why === 'exit 1' && /EACCES/.test(af.tail) && af.after === '0.50.0' && !af.ok, 'a run that failed says so (exit 1, npm\'s last words kept) and what the shell\'s copy reads — never «updated»', af);
}

console.log('— ⑤ THE ROUTE');
{
  const link = fresh();
  let handler = null; const app = { post: (p, fn) => { if (p === '/api/cli-update') handler = fn; } };
  let release = null; const gate = new Promise((r) => { release = r; });
  const st = { runs: [], run: async (cmd, args, o) => { st.runs.push(cmd); await gate; return starterOf().run(cmd, args, o); } };
  CU.create({ app, cliCmds: resolutionOf({ kind: 'path', path: link }), versionOf, harnessOf, starter: st, hubPath: HUB_PATH, log: () => { } });
  const call = (body, headers = {}) => new Promise((resolve) => { const res = { _s: 200, status(c) { this._s = c; return this; }, json(o) { resolve({ status: this._s, ...o }); } }; handler({ body, headers }, res); });
  const bearer = await call({ backend: 'codex' }, { authorization: 'Bearer vsst_' + 'x'.repeat(8) });
  const unknown = await call({ backend: 'nope' });
  const noCli = await call({ backend: 'shell' });   // a harness the resolution does not hold (no CLI): not one the door serves
  const first = call({ backend: 'codex' });
  await new Promise((r) => setTimeout(r, 50));
  const second = await call({ backend: 'codex' });
  release(); const done = await first;
  ok(!!handler && bearer.status === 403 && bearer.code === 'agent_forbidden' && unknown.status === 400 && unknown.code === 'no-cli' && noCli.status === 400 && noCli.code === 'no-cli' && second.status === 409 && second.code === 'update-running' && done.outcome === 'updated' && st.runs.length === 1,
    'POST /api/cli-update: a bearer refused (a person\'s act), an unknown row and a harness with no CLI refused, a second press while one runs refused by name (one start), the first answered by its re-read', { bearer: bearer.status, unknown: unknown.status, second: second.status, done: done.outcome, starts: st.runs.length });
}

console.log('— ⑥ THE PAGE AND THE WIRING');
{
  const ma = read('src/lib/manage-agents.js');
  const s0 = ma.indexOf('\nfunction cliUpdateWords('), s1 = ma.indexOf('\n}\n', s0 + 1);
  const body = s0 >= 0 && s1 > s0 ? ma.slice(s0 + 1, s1 + 2) : '';
  const tt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
  let W = null; try { W = new Function('t', `${body}\nreturn cliUpdateWords;`)(tt); } catch (e) { W = null; }
  const say = (r) => (W ? W(r, { cli: 'Codex', host: 'box-2' }) : '');
  const all = ['updated', 'same', 'elsewhere', 'failed', 'unread', ...P.REFUSALS, 'update-running', 'remote'].map((k) => [k, say(P.OUTCOMES.includes(k) ? { outcome: k, after: '0.99.0', before: '0.50.0', copy: '/h/.local/bin/codex', newCopy: '/h/b/lib/node_modules/@openai/codex', newVersion: '0.99.0', why: 'exit 1' } : { ok: false, code: k, path: '/h/x' })]);
  ok(!!W && all.every(([, s]) => s && !/\{\w+\}/.test(s)) && /^Codex updated to 0\.99\.0 — the copy your shell runs \(\/h\/\.local\/bin\/codex\)\.$/.test(all[0][1]) && all.filter(([, s]) => /updated to/.test(s)).length === 1
      && all.filter(([k]) => P.REFUSALS.includes(k)).every(([, s]) => /nothing was installed/.test(s)) && /box-2/.test(all.find(([k]) => k === 'remote')[1]) && /nothing is claimed/.test(say({ error: 'offline' })),
    'the words (compiled from the page): «updated to X» for the one outcome that earns it; every refusal «nothing was installed» by its cause; the remote row names its machine; a failed ask claims nothing', all);
  const keys = [...body.matchAll(/t\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const missing = keys.filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
  ok(keys.length >= 15 && missing.length === 0, `every sentence of the words has its zh and ja entry (${keys.length})`, missing);
  const btn = ma.slice(ma.indexOf("updBtn.textContent = t('Update');"), ma.indexOf('actions.appendChild(updBtn);'));
  ok(/fetchJson\('\/api\/cli-update', \{ method: 'POST'/.test(btn) && /if \(selectedHost\) \{/.test(btn) && /run\(undefined\)/.test(btn) && !/updateCmd|absCmd\(/.test(btn) && !/updateCmd/.test(ma) && /showToast\(cliUpdateWords\(r, \{ cli: b\.label \}\)/.test(btn),
    'the button: this machine posts the door and shows ITS words (never types an update command); another machine\'s row opens a terminal there with nothing typed; no row keeps an update command of its own', btn.slice(0, 300));
  // THE OWN UPDATER IS DECLARED BY ITS HARNESS (no table keyed by a harness in the door): claude and antigravity declare
  // ['update'] (the words their rows always ran), codex declares none — read through the registry the door reads
  // (every registered harness read from the registry itself — never a roster of ids here: test-harness-add-census)
  const H = require(path.join(REPO, 'src/harnesses/index.js'));
  const rows = H.ids().map((id) => [id, H.get(id).ownUpdate]);
  const declared = rows.filter(([, u]) => u != null).map(([id]) => id).sort().join(',');
  ok(rows.length >= 4 && declared === 'antigravity,claude' && rows.every(([, u]) => u == null || (Object.isFrozen(u) && JSON.stringify(u) === '["update"]')),
    'the descriptors declare the own updater: exactly claude and antigravity, each a frozen [«update»]; every other registered harness (codex among them) none', rows.map(([id, u]) => `${id} ${JSON.stringify(u || null)}`).join(' · '));
  const sv = read('server.js');
  ok(/require\('\.\/src\/server\/cli-update\.js'\)\.create\(\{ app, cliCmds, starter: require\('\.\/src\/server\/child-starter'\)\.childStarter\(\) \}\)/.test(sv),
    'server.js wires the door: the one resolution (cliCmds), the hub\'s starter; its version read is the door\'s own default (versionLineOf)');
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
