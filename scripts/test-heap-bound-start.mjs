#!/usr/bin/env node
// INCIDENT H1 (lane bl-jobs; 主开发 r6929 / r6933): THE HEAP BOUND FOLLOWS THE MACHINE — the heavy half. A REAL hub started in a
// scratch root with an INJECTED memory reading (VIBESPACE_HEAP_MEMORY_MB, honoured only under the suite's mark VS_NO_REAL_CLI=1):
// no leg loads the machine or needs real memory (a bound is a limit, not a use).
//   ① 128 GB injected (the incident's machine: a quarter is more than the ceiling) → the hub replaces itself ONCE (the same pid) and
//      runs with --max-old-space-size=8192 (the ceiling, 主开发 r6976), saying where it came from
//   ② 2 GB injected (a quarter is 512 MB, under any runtime's own limit) → the runtime's own limit is the floor: no exec, no flag, said
//   ③ the operator's own flag in the arguments → left as it stands, whatever is injected
//   ④ THE OFF ROAD: NODE_OPTIONS=--max-old-space-size=0 → the operator's word: no exec, no flag of ours — the runtime's own bound
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { freePort, vncEnv } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker();
const VNC_ENV = await vncEnv();
const repo = process.cwd();
const root = mintRoot('heap-bound-start'), wt = path.join(root, 't');
execSync(`git worktree add --detach ${wt} HEAD`, { stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'scripts']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const cmdlineOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').filter(Boolean); } catch { return null; } };
async function start(tag, env, nodeArgs = []) {
  const home = path.join(root, 'home-' + tag); fs.mkdirSync(home, { recursive: true });
  const port = await freePort();
  const hub = startHub({ root, tree: wt, port, log: 'hub-' + tag, env: { ...strippedEnv(), ...VNC_ENV, HOME: home, VS_NO_REAL_CLI: '1', VIBESPACE_SKIP_AGENT_HOOKS: '1', ...env }, nodeArgs });
  const line = await hub.waitForLog(/\[runtime\] heap bound[^\n]*/, 60000);
  const up = await hub.ready({ ms: 60000 });
  const cmd = cmdlineOf(hub.pid), log = hub.log();
  return { hub, line, up, cmd, log };
}
{
  const a = await start('big', { VIBESPACE_HEAP_MEMORY_MB: '131072' });
  ok(!!a.line && /heap bound 8192 MB — the ceiling \(a quarter of the control group's 131072 MB is more\)/.test(a.line), '① 128 GB injected: the boot line says 8192 MB and where it came from (the ceiling)', a.line);
  ok(!!a.cmd && a.cmd.includes('--max-old-space-size=8192') && a.up, '① the hub runs with the bound — its own pid, replaced in place (the pid recorded at the spawn carries the flag)', a.cmd);
  ok((String(a.log).match(/replaces itself once for its heap bound/g) || []).length === 1 && !/switched from/.test(String(a.log)), '① ONE exec for the bound, never two — and the boot names no runtime switch that did not happen (r7030 (b))', String(a.log).split('\n').filter((l) => /\[runtime\]/.test(l)));
  await a.hub.stop();
}
{
  const b = await start('small', { VIBESPACE_HEAP_MEMORY_MB: '2048' });
  ok(!!b.line && /the runtime's own/.test(b.line) && !!b.cmd && !b.cmd.some((x) => /max[-_]old[-_]space/.test(x)) && !/replaces itself once for its heap bound/.test(String(b.log)), '② 2 GB injected: the floor — no exec, no flag, said', { line: b.line, cmd: b.cmd });
  await b.hub.stop();
}
{
  const c = await start('operator', { VIBESPACE_HEAP_MEMORY_MB: '65536' }, ['--max-old-space-size=3000']);
  ok(!!c.line && /the operator's own flag, left as it stands/.test(c.line) && !!c.cmd && c.cmd.includes('--max-old-space-size=3000') && !c.cmd.includes('--max-old-space-size=8192'), '③ the operator\'s own flag is left as it stands (no flag of ours beside it)', { line: c.line, cmd: c.cmd });
  await c.hub.stop();
}
{
  const d = await start('off', { VIBESPACE_HEAP_MEMORY_MB: '131072', NODE_OPTIONS: '--max-old-space-size=0' });
  ok(!!d.line && /the operator's own flag, left as it stands/.test(d.line) && !!d.cmd && !d.cmd.some((x) => /max[-_]old[-_]space/.test(x)) && !/replaces itself once for its heap bound/.test(String(d.log)) && d.up, '④ THE OFF ROAD: NODE_OPTIONS=--max-old-space-size=0 keeps the runtime\'s own bound — the operator\'s word, no exec, no flag of ours', { line: d.line, cmd: d.cmd });
  await d.hub.stop();
}
report();
