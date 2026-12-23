#!/usr/bin/env node
// R1 — machine fact probes, one implementation for every machine
// (docs/design-three-tier.md `probe.*`).
//
// The same facts existed three ways: the local backend-status route, the ssh
// backendStatus script, and the ssh accountsStatus script — with drift bugs
// (the apiKeyHelper blind spot, the same-dialog contradictions). This test
// proves the ONE implementation: called in-process (device #0's shape) AND
// served by a REAL daemon over probe-cli/probe-creds, with identical facts —
// against a FIXTURE home so assertions are exact and no real creds are read.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import { gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 600) : '')); } };

// fixture home: expired machine login + console key + helper + one held sub
const home = scratchDir('probes');   // B-a2fc slice A1: stamped
// 主开发 r14600 (B): THE REMOVAL IS ARMED WHERE THE ROOT IS MADE — this fixture home here; the agent root and its data folder join the
// list at their own making below. The end ends every agent under the agent root by its own birth record (endDaemonsAndWait), then
// removes the roots, on exit and on SIGTERM, SIGINT and SIGHUP — armed before the first start
const roots = [home]; let agentRoot = null;
process.on('exit', () => { if (agentRoot) { try { endDaemonsAndWait(agentRoot); } catch { } } for (const d of roots) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
const w = (p, o) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(o)); };
w(path.join(home, '.claude', '.credentials.json'), { claudeAiOauth: { subscriptionType: 'max' } }); // token-LESS = expired, not never-set-up
// fixture key is CONCATENATED so no key-shaped literal exists in this file
// (the push guard rightly flags anything that looks real)
w(path.join(home, '.claude.json'), { primaryApiKey: 'sk-ant-' + 'fixture-not-a-real-key-' + 'TAIL1234', oauthAccount: { emailAddress: 'user@example.com' } });
w(path.join(home, '.claude', 'settings.json'), { apiKeyHelper: '/x/helper.sh' });
w(path.join(home, '.vibespace', 'subs', 'sub-h1', '.credentials.json'), { claudeAiOauth: { accessToken: 'tok' } });
w(path.join(home, '.vibespace', 'subs', 'sub-h1', '.claude.json'), { oauthAccount: { emailAddress: 'held@example.com' } });
w(path.join(home, '.vibespace', 'subs', 'sub-h1', '.vibespace-login-status.json'), { state: 'success', attempt: 'attempt-12345678' });
w(path.join(home, '.codex', 'auth.json'), { tokens: { id_token: 'x.' + Buffer.from(JSON.stringify({ email: 'cx@example.com', 'https://api.openai.com/auth': { chatgpt_plan_type: 'pro' } })).toString('base64url') + '.y' } });

// ── in-process call under the fixture home ──
const origHome = os.homedir;
os.homedir = () => home; // module reads os.homedir() at call time
delete require.cache[require.resolve(REPO + '/src/machine-probes.js')];
const probes = require(REPO + '/src/machine-probes.js');
const creds = await probes.credsFacts();
ok(creds.subscription.loggedIn === false && creds.subscription.email === 'user@example.com', 'expired machine login: loggedIn=false but identity email read');
ok(gateOf(creds.cliKey.present) && creds.cliKey.tail === 'TAIL1234', 'console primaryApiKey detected with tail');
ok(creds.keyHelper === true, 'apiKeyHelper reported as the INDEPENDENT flag (the 2.191.0 class)');
ok(creds.hostSubs.length === 1 && creds.hostSubs[0] === 'sub-h1', 'held sub dir with a real token counted');
ok(creds.hostSubEmails['sub-h1'] === 'held@example.com', 'held-dir identity email (the auto-merge anchor)');
ok(creds.hostSubLoginStatus['sub-h1']?.state === 'success', 'on-host login helper marker parsed');
ok(creds.codex.email === 'cx@example.com' && creds.codex.plan === 'pro', 'codex JWT identity decoded');
const cli = await probes.cliFacts({ claudeCmd: '/nonexistent-claude', codexCmd: '/nonexistent-codex' });
ok(cli.claude.installed === false && cli.claude.machineLoginState === 'expired', 'cliFacts: token-less claudeAiOauth reads EXPIRED, never "never set up"');
ok(cli.claude.loggedIn === true && cli.claude.loginMethod === 'console-key', 'login ladder: console key wins when no oauth token');
os.homedir = origHome;

// ── the same facts served by a REAL daemon over the op ──
const { spawn } = await import('node:child_process');
// B-a2fc slice A1 (主开发 r14380 / r14385, record 4084's form): the root is minted by scratchDir under /tmp and STAMPED with this
// run's record; the end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under
// that root by its own birth record (endDaemonsAndWait), then the root; the suite's own end at its last lines still ends its agents first.
// The end is the one armed at the fixture home above: each root joins it where it is made (主开发 r14600 (B))
const root = scratchDir('probes-root'); agentRoot = root; roots.push(root);
const dataDir = scratchDir('probes-data'); roots.push(dataDir);
process.env.VIBESPACE_AGENTD_ROOT = path.join(root, 'agentd');
const { DeviceManager } = require(REPO + '/src/agentd/client.js');
// daemon child runs with HOME pointed at the fixture → its probe ops must
// report the fixture facts (proving the bundled module reads ITS machine)
const origSpawn = (await import('node:child_process')).spawn;
process.env.HOME = home; // DeviceManager spawns the daemon inheriting env
const dm = new DeviceManager({ dataDir, bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-test', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
await dm.connect();
const viaOp = await dm.probeCreds();
ok(!!viaOp?.facts, 'daemon answers probe-creds');
const f = viaOp.facts;
ok(f.cliKey?.tail === 'TAIL1234' && f.keyHelper === true && f.hostSubs?.[0] === 'sub-h1' && f.codex?.email === 'cx@example.com',
  'daemon-served facts IDENTICAL to the in-process call (one implementation, two transports)');
const viaCli = await dm.probeCli();
ok(!!viaCli?.facts?.claude, 'daemon answers probe-cli');
ok(viaCli.facts.claude.loginMethod === 'console-key', 'daemon cli login ladder matches');

// ── row B-fb3d (主开发 r15441 3 / r15465 B): CAN THIS MACHINE KEEP A TERMINAL — one look (src/dtach-fact.js), by this process and by a REAL agent; the
// hub's real client asks it as its link comes up. AND AN OLDER AGENT — the same bundle without the word in its hello and without the flag in its
// handler, as the release's — is never asked; asked past the gate it answers what it always did, which is no fact
{
  const NOW = process.env.VIBESPACE_AGENTD_ROOT, BUNDLE = path.join(REPO, 'data/bin/vibespace-agentd.js'), VERSION = require(REPO + '/package.json').version, said = (x) => JSON.stringify(x);   // the bundle's own version: no update is pushed on these links
  const linkOf = (bundlePath, agentd, data) => {
    process.env.VIBESPACE_AGENTD_ROOT = agentd;
    const l = { said: [], sent: [], m: null };
    l.m = new DeviceManager({ dataDir: data, bundlePath, version: VERSION, nodeModules: path.join(REPO, 'node_modules'), log: () => { }, onDtach: (f) => l.said.push(f) });
    const send = l.m._request.bind(l.m); l.m._request = (x) => { l.sent.push(x); return send(x); };   // every question that leaves the hub
    l.asks = () => l.sent.filter((x) => x.dtach === true).length;
    return l;
  };
  const until = async (f) => { for (let i = 0; i < 200 && !f(); i++) await new Promise((r) => setTimeout(r, 50)); return !!f(); };
  const a = linkOf(BUNDLE, NOW, dataDir), info = (await a.m.connect()).info, came = await until(() => a.said.length === 1), here = await probes.dtachFact();
  ok(info.capabilities.includes('dtach-fact') && came && a.asks() === 1 && !!here && said(a.said[0]) === said(here), 'B-fb3d: a real agent names the word, is asked once as its link comes up, and its answer is this process\'s own look, letter for letter', { said: a.said, here, asks: a.asks() });
  const only = await a.m.probeCli(null, { dtach: true });
  ok(viaCli.facts.dtach === undefined && said(Object.keys(only.facts)) === '["dtach"]', '…the question without the flag answers as it always did, with it that one fact alone (no program is looked for or started)', only.facts);
  a.m.stop();
  // A MACHINE WHOSE ANSWER CHANGES, on a box that has dtach or none: another agent root, and an `sh` that answers the look alone from a file (any other line
  // goes to /bin/sh). It stands in ~/.local/bin, which only the environment of a TERMINAL's start puts in front (agentd.js spawnEnv; every other folder it
  // adds is on this PATH already) — so the answer that comes home proves the PATH the agent looks with, too
  const PATH0 = process.env.PATH, bin = path.join(home, '.local/bin'), answer = path.join(home, 'dtach-answer'), says = (t) => fs.writeFileSync(answer, `VS-DTACH ${t}\n`), chRoot = path.join(root, 'changes'), chData = scratchDir('probes-change-data'); roots.push(chData);
  fs.mkdirSync(chRoot, { recursive: true }); fs.mkdirSync(bin, { recursive: true }); fs.writeFileSync(path.join(bin, 'sh'), `#!/bin/sh\ncase "$2" in *VS-DTACH*) cat "${answer}"; exit 0;; esac\nexec /bin/sh "$@"\n`, { mode: 0o755 }); says('no yum user');
  process.env.PATH = [...new Set([path.dirname(process.execPath), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', ...PATH0.split(':')])].filter((d) => d && d !== bin).join(':');
  const c = linkOf(BUNDLE, path.join(chRoot, 'agentd'), chData); await c.m.connect(); await until(() => c.said.length === 1); says('yes - user'); const now = await c.m.askDtach();
  ok(said(c.said[0]) === said({ state: 'no', manager: 'yum', root: false }) && now?.state === 'yes' && said(c.said[1]) === said(now), 'a machine without dtach says so with the PATH its terminals start with; dtach installed there, asked again, it can', c.said);
  c.m.stop(); process.env.PATH = PATH0; fs.rmSync(path.join(bin, 'sh')); endDaemonsAndWait(chRoot);
  const text = fs.readFileSync(BUNDLE, 'utf8'), LIST = /capabilities: \[([^\]]*)\]/, FLAG = 'msg.dtach === true', oldText = text.replace(LIST, (all, inner) => `capabilities: [${inner.split(',').map((x) => x.trim()).filter((x) => x && x !== '"dtach-fact"').join(', ')}]`).replace(FLAG, 'false');
  const formed = text.split(FLAG).length === 2 && !oldText.includes('"dtach-fact"') && !oldText.includes(FLAG) && oldText.length < text.length;
  ok(formed, '…the older agent\'s copy: the word gone from its hello, the flag from its handler (each found by content)');
  const oldRoot = path.join(root, 'older'), oldData = scratchDir('probes-old-data'), oldBundle = path.join(oldRoot, 'bundle', 'vibespace-agentd.js'); roots.push(oldData);
  fs.mkdirSync(path.dirname(oldBundle), { recursive: true }); fs.writeFileSync(oldBundle, oldText);
  const o = linkOf(oldBundle, path.join(oldRoot, 'agentd'), oldData), oldInfo = (await o.m.connect()).info, none = await o.m.askDtach();
  ok(!oldInfo.capabilities.includes('dtach-fact') && oldInfo.capabilities.includes('cli-level') && none === null && o.asks() === 0 && o.said.length === 0, 'AN OLDER REAL AGENT IS NEVER ASKED: not known, nothing on its row', { none, asks: o.asks(), said: o.said });
  const past = await o.m.probeCli(null, { dtach: true });
  ok(!!past?.facts?.claude && past.facts.dtach === undefined && require(REPO + '/src/dtach-fact.js').factOf(past.facts.dtach) === null, 'CONTROL: asked past the gate it answers as it always did — no fact in it, and none is made of it', past && past.facts && Object.keys(past.facts));
  o.m.stop(); endDaemonsAndWait(oldRoot); process.env.VIBESPACE_AGENTD_ROOT = NOW;
}

endDaemonsAndWait(process.env.VIBESPACE_AGENTD_ROOT);
fs.rmSync(home, { recursive: true, force: true });
fs.rmSync(root, { recursive: true, force: true });
fs.rmSync(dataDir, { recursive: true, force: true });
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
