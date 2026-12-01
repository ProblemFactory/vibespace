// THE ONE-POD CHECK OF THE USER-NAMESPACE SWITCH (row B-51c6, lane bl-jobs; 主开发 r6683) — the commands of the validation list
// (deploy/README.md «The instance's pod in its own user namespace»), run INSIDE the instance's pod by the instance's own user
// (a terminal of the instance, or an exec shell with a terminal into the pod):
//   node ~/vibespace/deploy/helm/vibespace-user/userns-check.mjs before    the switch OFF — records every reply
//   (turn the switch on — the pod is rebuilt; add a folder mount and open a desktop app again)
//   node ~/vibespace/deploy/helm/vibespace-user/userns-check.mjs after     the switch ON — compares with the record
// ONE LINE A CHECK: the list's number and name · the reply · «as expected» / «NOT as expected» / «does not apply here» (a
// release without that function). The exit status is 1 when a check is NOT as expected, 2 for a wrong call.
// THE LAWS: it WRITES NOTHING but its one record file (~/.vibespace-userns-check.json, by «before» only, and only while the
// uid map is the node's own); no write to any kernel control file, no module load, nothing that could harm a node if the
// isolation were absent — a writability check is the ACCESS TEST only (`test -w`), never a write; no network call but the
// loopback's sign-in page; no vendor program. Said as they are: sudo notes each use in the system's log, as always; the
// nested sandbox's command (the list's own) writes only the maps of the user namespace it makes for itself, gone at its exit.
// THE ONE EXCEPTION: each headless-browser command gets a fresh temp folder as its profile and its home, removed at once
// (`--no-browser` runs neither).
// NOT DONE HERE — a person's steps, said at its end.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const RECORD_NAME = '.vibespace-userns-check.json';
export const LOGIN_URL = 'http://127.0.0.1:3456/login';
export const HOST_MAP = '0 0 4294967295';
export const POD_RANGE = 65536;
export const OWNER_FILES = ['/proc/sysrq-trigger', '/proc/kcore', '/proc/sys/kernel/core_pattern'];
export const ACCESS_FILES = ['/proc/sysrq-trigger', '/proc/sys/kernel/core_pattern', '/proc/sys/vm/drop_caches', '/proc/sys/kernel/modprobe'];
export const ACCESS_LOOP = `for f in ${ACCESS_FILES.join(' ')}; do if test -w "$f"; then echo "WRITABLE $f"; else echo "not writable $f"; fi; done`;
export const NESTED = ['--user', '--map-root-user', '--pid', '--fork', '--mount-proc', 'true'];
export const APP_HELPER = '/usr/local/libexec/vibespace/vs-sysroot-enter';
export const CHROMIUM_WRAPPER = '/usr/bin/chromium';            // sources /etc/chromium.d: the image adds --no-sandbox there
export const CHROMIUM_BINARY = '/usr/lib/chromium/chromium';    // the program itself: no wrapper flag, so its own sandbox is tried
export const TEMP_PREFIX = 'vs-userns-check-';
export const VERDICT = Object.freeze({ ok: 'as expected', bad: 'NOT as expected', na: 'does not apply here' });
export const USAGE = 'usage: node ~/vibespace/deploy/helm/vibespace-user/userns-check.mjs before | after [--no-browser]   (before: the switch OFF, records the replies in ~/' + RECORD_NAME + '; after: the switch ON, compares with them)';
export const PERSON_STEPS = 'NOT CHECKED HERE — a person\'s steps of the list: (1) a real conversation that survives a restart of the hub, and in it the agent CLI running a command in its own sandbox ((a)3, (a)13); (2) a real update in place ((a)12); and the sights — the sign-in in a browser (a)2, the agent browser\'s page (a)7, a desktop window, the terminal\'s typing and the live view (a)8, the vault (a)10, a paired machine (a)11, an installed app of the app system (a)6';

export const browserArgv = (dir, ownSandbox) => ['--headless=new', ...(ownSandbox ? [] : ['--no-sandbox']), `--user-data-dir=${dir}`, '--dump-dom', 'about:blank'];
export const browserEnv = (dir, env = {}) => ({ PATH: env.PATH || '/usr/bin:/bin', LANG: 'C.UTF-8', HOME: dir, XDG_CONFIG_HOME: path.join(dir, 'config'), XDG_CACHE_HOME: path.join(dir, 'cache') });
/** A temp folder THIS check made: right under the temp root, by its prefix. PURE. */
export function isOwnTemp(dir, tmp) {
  const d = path.resolve(String(dir || '/')), base = path.basename(d);
  return path.dirname(d) === path.resolve(String(tmp || '/')) && base.startsWith(TEMP_PREFIX) && base.length > TEMP_PREFIX.length;
}
/** A uid_map / gid_map text → { first: its first line, root: the outside id of the inside 0, range, host }. PURE. */
export function parseMap(text) {
  const first = String(text || '').trim().split('\n')[0].trim().replace(/\s+/g, ' ');
  const [inside, outside, range] = first.split(' ').map(Number);
  return { first, root: inside === 0 ? outside : null, range: range || 0, host: first === HOST_MAP };
}
/** The pod's own map: the inside 0 an outside id of its own (never the node's 0) over exactly the pod's range. PURE. */
export const podMap = (p) => !p.host && Number.isInteger(p.root) && p.root >= POD_RANGE && p.range === POD_RANGE;
/** The mount table's text (/proc/self/mounts) → what an instance mounts, by kind. PURE. */
export function mountsByKind(text, { opslogDir = '/var/opslog' } = {}) {
  const rows = String(text || '').split('\n').map((l) => l.trim().split(' ')).filter((f) => f.length >= 3);
  const of = (type) => rows.filter((f) => f[2] === type).length;
  const ceph = rows.filter((f) => f[2] === 'ceph');
  return { rclone: of('fuse.rclone'), portal: of('fuse.portal'), gvfs: of('fuse.gvfsd-fuse'), storage: ceph.filter((f) => f[1] !== opslogDir).length, opslog: ceph.some((f) => f[1] === opslogDir) };
}
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const refusedFor = (what) => `refused ⇒ the switch stays OFF for every release with ${what}`;

/** THE VERDICTS — `facts` read now, `mode` 'before' | 'after', `before` the record («after» only). PURE. → [{ name, reply, verdict }]. */
export function verdicts(facts, mode, before = null) {
  const f = facts || {}, b = (before && before.facts) || {}, after = mode === 'after', out = [];
  const add = (name, reply, ok, applies = true) => out.push({ name, reply: String(reply), verdict: !applies ? VERDICT.na : ok ? VERDICT.ok : VERDICT.bad });
  const m = f.mounts || {};
  // (a)1 (主开发 r6847): an instance whose sign-in is another provider's answers a REDIRECT there — so «before» takes any reply below
  // 500 as expected (and records it), and «after» compares with the recorded reply
  const replied = (x) => Number.isInteger(x) && x > 0 && x < 500;
  add('(a)1 the sign-in page on the loopback', f.login, after ? replied(f.login) && f.login === b.login : replied(f.login));
  add('(a)4 the owners of ~, ~/.vibespace, ~/vibespace', JSON.stringify(f.owners || {}), after ? !!f.owners && same(f.owners, b.owners) : !!f.owners && Object.values(f.owners).every(Boolean));
  add('(a)5 becoming root (sudo -n id -u)', f.rootId || 'no reply', f.rootId === '0');
  add('(a)6 the folder mounts (fuse.rclone)', m.rclone > 0 ? m.rclone : '0 — add one in Storage → Mounts, then run it again', m.rclone > 0);
  const desk = (m.gvfs || 0) + (m.portal || 0);
  add('(a)6 the files service and the document portal (FUSE)', desk > 0 ? `${m.gvfs || 0} gvfsd-fuse + ${m.portal || 0} portal` : '0 — open a desktop app, then run it again', desk > 0);
  add('(a)6 the app system\'s helper (the hub installs it at its start)', f.appHelper || 'absent', /^0:/.test(String(f.appHelper || '')), !!(f.appSystem || b.appSystem));
  add('(a)6 «My storage» on CephFS (a kernel mount)', m.storage > 0 ? m.storage : `0 — ${refusedFor('cephfs.mons')}`, m.storage > 0, !!(f.cephfs || b.cephfs));
  add('(a)6 the operations log\'s own mount', m.opslog ? `mounted at ${f.opslogDir}` : `absent at ${f.opslogDir} — ${refusedFor('opslog enabled')}`, !!m.opslog, !!(f.opslog || b.opslog));
  if (f.browser) {
    add('(a)7 the headless browser with --no-sandbox (the image\'s wrapper)', f.browser.noSandbox, f.browser.noSandbox === 'html');
    add('(a)7 the headless browser in its own sandbox (the program itself) — its reply written down', f.browser.ownSandbox, !(after && b.browser && b.browser.ownSandbox === 'html' && f.browser.ownSandbox !== 'html'));
  }
  add('(a)8 a terminal (tty)', f.tty || 'not a terminal', /^\/dev\/pts\/\d+$/.test(String(f.tty || '')));
  const tunUp = /^(up|unknown) carrier 1$/.test(String(f.tun || ''));
  add('(a)9 the tun device (tailscale0)', tunUp ? f.tun : `${f.tun || 'absent'} — ${refusedFor('tun.enabled')}`, tunUp, !!(f.tunDevice || b.tunDevice));
  const nestedOk = /^exit 0$/.test(String(f.nested || ''));
  add('(a)13 the nested sandbox (unshare --user --map-root-user --pid --fork --mount-proc true)', f.nested || 'no reply', after ? nestedOk : !nestedOk && /^exit \S+/.test(String(f.nested || '')));
  for (const k of ['uid', 'gid']) { const p = parseMap(f[`${k}Map`]); add(`(b)1 the pod's ${k} map`, p.first || 'unreadable', after ? podMap(p) : p.host); }
  { const own = parseMap(f.uidMap).first, r = parseMap(f.rootUidMap).first; add('(b)2 root\'s uid map (sudo -n cat /proc/self/uid_map)', r || 'unreadable', !!r && r === own); }
  const owners = f.maskedOwners || {};
  add('(b)3 the owners of the files the masks hid', OWNER_FILES.map((p) => `${owners[p] ?? '?'} ${p}`).join(', '), after ? OWNER_FILES.every((p) => owners[p] === '65534') : OWNER_FILES.every((p) => /^\d+$/.test(String(owners[p]))));
  const acc = f.access || [], named = acc.length === ACCESS_FILES.length && ACCESS_FILES.every((p, i) => String(acc[i]).endsWith(' ' + p));
  add('(b)4 the access test for the pod\'s root (test -w, never a write)', acc.join(', ') || 'no reply', after ? named && acc.every((l) => l.startsWith('not writable ')) : named);
  add('(b)5 the capability sets of the pod\'s root', f.caps || 'unreadable', after ? !!f.caps && f.caps === b.caps : !!f.caps);
  return out;
}

/** Each headless-browser command — THE ONE EXCEPTION: a fresh temp folder as its profile and its home, removed even on a throw. */
export function browserReply(probe, program, ownSandbox) {
  if (!probe.exists(program)) return `absent (${program})`;
  const dir = probe.mkTemp();
  try {
    const r = probe.run(program, browserArgv(dir, ownSandbox), { timeout: 20000, env: browserEnv(dir, probe.env) });
    if (/^<html/.test(String(r.stdout || '').trim())) return 'html';
    const lines = String(r.stderr || '').split('\n').map((l) => l.trim()).filter(Boolean);
    return `no page (exit ${r.status ?? r.signal})${lines.length ? ' — ' + (lines.find((l) => /sandbox/i.test(l)) || lines[0]).slice(0, 160) : ''}`;
  } finally { probe.rmTemp(dir); }
}

/** READS the facts through `probe` (the legs hand a stand-in): each command a fixed argument list, bounded; nothing written. */
export async function gather(probe, { browser = true } = {}) {
  const env = probe.env || {}, home = probe.home;
  const run = (cmd, args) => probe.run(cmd, args, { timeout: 5000 });
  const out = (r) => String((r && r.stdout) || '').trim();
  const stat1 = (fmt, p) => { const r = run('stat', ['-c', fmt, p]); return r && r.status === 0 ? out(r) : null; };
  const opslogDir = String(env.VIBESPACE_OPSLOG_DIR || '/var/opslog').replace(/(.)\/+$/, '$1');
  const mounts = mountsByKind(probe.read('/proc/self/mounts'), { opslogDir });
  const facts = { login: await probe.login(LOGIN_URL) };
  facts.owners = Object.fromEntries([home, path.join(home, '.vibespace'), path.join(home, 'vibespace')].map((p) => [p, stat1('%u:%g', p)]));
  facts.rootId = out(run('sudo', ['-n', 'id', '-u']));
  Object.assign(facts, { mounts, opslogDir, cephfs: !!env.VIBESPACE_CEPHFS_MONS || mounts.storage > 0, opslog: !!env.VIBESPACE_OPSLOG_CEPHFS_MONS || mounts.opslog });
  facts.appSystem = !!env.VIBESPACE_APP_SYSTEM || probe.exists(APP_HELPER);
  facts.appHelper = probe.exists(APP_HELPER) ? stat1('%u:%a', APP_HELPER) : null;
  facts.tty = probe.readlink('/proc/self/fd/0');
  facts.tunDevice = probe.exists('/dev/net/tun');
  facts.tun = probe.exists('/sys/class/net/tailscale0') ? `${probe.read('/sys/class/net/tailscale0/operstate').trim() || '?'} carrier ${probe.read('/sys/class/net/tailscale0/carrier').trim() || '0'}` : null;
  { const r = run('unshare', NESTED) || {}; const word = String(r.stderr || '').trim().split('\n')[0]; facts.nested = `exit ${r.status ?? r.signal ?? '?'}${r.status === 0 ? '' : ' — ' + (word || 'no word')}`; }
  facts.uidMap = probe.read('/proc/self/uid_map'); facts.gidMap = probe.read('/proc/self/gid_map');
  facts.rootUidMap = out(run('sudo', ['-n', 'cat', '/proc/self/uid_map']));
  facts.maskedOwners = Object.fromEntries(OWNER_FILES.map((p) => [p, stat1('%u', p) ?? 'unreadable']));
  facts.access = out(run('sudo', ['-n', 'sh', '-c', ACCESS_LOOP])).split('\n').filter(Boolean);
  facts.caps = out(run('sudo', ['-n', 'grep', '-E', '^Cap(Eff|Bnd)', '/proc/self/status'])).replace(/\s+/g, ' ');
  if (browser) facts.browser = { noSandbox: browserReply(probe, CHROMIUM_WRAPPER, false), ownSandbox: browserReply(probe, CHROMIUM_BINARY, true) };
  return facts;
}

/** THE REAL PROBE — reads, bounded runs with a fixed argument list (no shell of its own), the loopback's sign-in page. */
export function realProbe(env = process.env) {
  const tmp = os.tmpdir();
  return {
    home: os.homedir(), env,
    read: (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } },
    readlink: (p) => { try { return fs.readlinkSync(p); } catch { return null; } },
    exists: (p) => fs.existsSync(p),
    run: (cmd, args, { timeout = 5000, env: e } = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', timeout, env: e || { PATH: env.PATH || '/usr/bin:/bin', LANG: 'C.UTF-8' } }); return { status: r.status, signal: r.signal, stdout: r.stdout || '', stderr: r.stderr || (r.error ? String(r.error.message) : '') }; },
    login: async (url) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 5000); try { return (await fetch(url, { signal: c.signal, redirect: 'manual' })).status; } catch { return 'no answer'; } finally { clearTimeout(t); } },
    mkTemp: () => fs.mkdtempSync(path.join(tmp, TEMP_PREFIX)),
    rmTemp: (dir) => { if (isOwnTemp(dir, tmp)) fs.rmSync(dir, { recursive: true, force: true }); },
  };
}

/** THE RUN: «before» records (its ONE write, only with the node's own map), «after» compares; one line a check. → the exit status. */
export async function main(argv = process.argv.slice(2), { probe = null, log = (l) => console.log(l), write = (p, s) => fs.writeFileSync(p, s, { mode: 0o600 }), read = (p) => fs.readFileSync(p, 'utf8'), now = () => new Date().toISOString() } = {}) {
  const mode = argv[0], browser = !argv.includes('--no-browser');
  if ((mode !== 'before' && mode !== 'after') || argv.slice(1).some((a) => a !== '--no-browser')) { log(USAGE); return 2; }
  const pr = probe || realProbe();
  const file = path.join(pr.home, RECORD_NAME);
  let before = null;
  if (mode === 'after') { try { before = JSON.parse(read(file)); } catch { log(`no record at ${file} — run «before» first, with the switch OFF`); return 2; } }
  const facts = await gather(pr, { browser });
  const rows = verdicts(facts, mode, before);
  for (const r of rows) log(`${r.name} · ${r.reply} · ${r.verdict}`);
  if (!browser) log('(a)7 the two headless-browser commands were not run (--no-browser)');
  const host = parseMap(facts.uidMap).host;
  if (mode === 'before') {
    if (host) { write(file, JSON.stringify({ at: now(), facts }, null, 1) + '\n'); log(`recorded: ${file} — the only file this check writes`); }
    else log('NOT recorded: the uid map is not the node\'s own, so the switch already looks ON — the record is made with it OFF');
  } else {
    if (host) log('the uid map is the node\'s own although the switch should be ON: the platform\'s user-namespace feature is off, and (a) proves nothing ((b)6)');
    if ((facts.access || []).some((l) => String(l).startsWith('WRITABLE '))) log('STOP — a file the masks hid is WRITABLE for the pod\'s root: turn the switch off ((c), the way back) and say so');
  }
  log(PERSON_STEPS);
  return rows.some((r) => r.verdict === VERDICT.bad) ? 1 : 0;
}

const isMain = (() => { try { return import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1] || '')).href; } catch { return false; } })();
if (isMain) main().then((c) => process.exit(c), (e) => { console.error(String((e && e.stack) || e)); process.exit(2); });
