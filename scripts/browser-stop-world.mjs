// browser-stop-world.mjs — THE ONE WORLD of the two suites of a browser's stop (主开发 r16213, lane bl-design): test-browser-stop-verb (browsers.stop and the leases it goes by) and
// test-browser-unused-stop (a named browser nobody has used for the bound). Every line below is the old suite's own, moved word for word: the waits, the scratch root, the fake
// agent-browser (a daemon that is a real `sleep`), its journals, the keepers to end and the cleanup. Each suite builds its own scratch root at its load.
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms = 5000, step = 20) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(step); } return !!(await pred()); };
const threw = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const quiet = { log() { }, warn() { }, error() { } };

// ── scratch world ──
const ROOT = scratch('browser-stop-verb');
fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
const NODE_DIR = path.dirname(process.execPath);
const PATH_ENV = `${BIN}:${NODE_DIR}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.PATH = PATH_ENV;
// the fake agent-browser (the housekeeping suite's shape: a daemon that is a real `sleep`)
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab');
const [a, b] = argv.filter((x) => x !== '--json');
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
// lane B: the fake keeps TABS (the measured 0.38.1 shapes: open / tab new answer the tab's targetId, a tab new makes
// the new tab the active one, a CDP target id is a tab ref) and logs every command it ran (the suite reads the sequence)
const tid = () => Array.from({ length: 32 }, () => '0123456789ABCDEF'[Math.floor(Math.random() * 16)]).join('');
const write = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // by a temp file of its own process and a rename: no verb's read meets a torn file (lane bl-loop-b, 主开发 r5152)
fs.appendFileSync(path.join(st, 'cmds.log'), JSON.stringify({ ns, argv: argv.filter((x) => x !== '--json') }) + '\\n');
const failUrl = process.env.FAKE_AB_FAIL_URL || '';
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); s = { pid: c.pid, config: process.env.AGENT_BROWSER_CONFIG || null, n: 1, tabs: [{ tabId: 't1', targetId: tid(), url: 'about:blank', label: null, active: true }] }; write(s); fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, pid: s.pid, config: s.config }) + '\\n'); }
  if (failUrl && String(b).includes(failUrl)) { out({ success: false, error: 'fake: net::ERR_NAME_NOT_RESOLVED' }); process.exit(1); }
  s.tabs = s.tabs || []; const act = s.tabs.find((t) => t.active) || s.tabs[0]; if (act) act.url = b; write(s); out({ success: true, data: { targetId: act ? act.targetId : null, url: b } }); process.exit(0); }
if (a === 'tab') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); }
  const rest = argv.slice(1).filter((x) => x !== '--json');
  if (rest[0] === 'new') { let label = null; const r2 = rest.slice(1); const li = r2.indexOf('--label'); if (li >= 0) { label = r2[li + 1]; r2.splice(li, 2); } const url = r2[0] || 'about:blank';
    if (failUrl && url.includes(failUrl)) { out({ success: false, error: 'fake: net::ERR_NAME_NOT_RESOLVED' }); process.exit(1); }
    s.n = (s.n || 1) + 1; for (const t of s.tabs) t.active = false; const t = { tabId: 't' + s.n, targetId: tid(), url, label, active: true }; s.tabs.push(t); write(s); out({ success: true, data: { tabId: t.tabId, targetId: t.targetId, url, label, total: s.tabs.length } }); process.exit(0); }
  if (!rest.length || rest[0] === 'list') { out({ success: true, data: { tabs: s.tabs } }); process.exit(0); }
  if (rest[0] === 'close') { out({ success: false, error: 'fake: this suite never closes a tab' }); process.exit(1); }
  const t = s.tabs.find((x) => x.tabId === rest[0] || x.label === rest[0] || x.targetId === rest[0]); if (!t) { out({ success: false, error: 'fake: no tab ' + rest[0] }); process.exit(1); }
  for (const x of s.tabs) x.active = x === t; write(s); out({ success: true, data: { tabId: t.tabId, targetId: t.targetId } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:1/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (s && alive(s.pid)) { try { process.kill(s.pid, 'SIGKILL'); closed = 1; } catch { } } try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed, failed: [], sessions: [] } }); process.exit(0); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const launches = () => { try { return fs.readFileSync(path.join(AB_STATE, 'launches.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const cmds = (ns) => { try { return fs.readFileSync(path.join(AB_STATE, 'cmds.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((c) => !ns || c.ns === ns); } catch { return []; } };
const fakeTabs = (ns) => { try { return JSON.parse(fs.readFileSync(path.join(AB_STATE, ns + '.json'), 'utf8')).tabs || []; } catch { return []; } };
const servers = [];
const keepers = [];
function cleanup() { for (const k of keepers) { try { k.shutdown(); } catch { } } for (const l of launches()) { try { process.kill(l.pid, 'SIGKILL'); } catch { } } for (const s of servers) { try { s.close(); } catch { } } fs.rmSync(ROOT, { recursive: true, force: true }); }
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(130); });

const KEY_A = 'bk-0000a001', KEY_B = 'bk-0000b002', KEY_A1 = 'bk-0000a001.1';
fs.writeFileSync(path.join(HOME, '.agent-browser', 'config.json'), JSON.stringify({ args: '--no-sandbox' }));
const rtEnv = { PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB_STATE };

export { sleep, until, threw, quiet, ROOT, HOME, AB_STATE, PATH_ENV, launches, cmds, fakeTabs, keepers, KEY_A, KEY_B, KEY_A1, rtEnv };
