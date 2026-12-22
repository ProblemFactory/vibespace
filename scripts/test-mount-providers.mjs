#!/usr/bin/env node
// STORAGE PROVIDER ROWS (lane dc-mount-providers, rv-server M6). A storage provider is ONE file in
// src/mount-providers/ (a PURE row: facts + its hooks into MountManager's generic lifecycle) and ONE line in
// src/mount-providers/index.js; src/mounts.js asks the row and names no provider (test-architecture §78, family
// `mount`). ① the folder and its list agree · ② a FAKE provider `acme` — one file + one added index line, nothing
// else — is added, listed, labelled, configured, edited, given a child, mounted through rclone's env, judged
// OAuth-backed and offered as a lendable Google client (the channels' "From storage" borrow) by the REAL manager
// code · ③ DIFFERENTIAL: every real provider's add / list / config / update / addChild / rclone env / OAuth facts
// answer the same on this tree as on the pre-move manager (the base commit's src/mounts.js, loaded as a copy) ·
// ④ patched-copy controls: the old ladders restored (a default-only rclone env, the literal vendor map) ⇒ ② red.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const ROOT = scratch('mount-providers');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
const PROV = require(path.join(REPO, 'src/mount-providers/index.js'));
const MC = mutantCopies('mount-providers', REPO);   // patched copies live outside the tree (§51)

// ── ① the folder IS the family: every file is listed once, every row's id is its file name ──
{
  const files = fs.readdirSync(path.join(REPO, 'src/mount-providers')).filter((f) => f.endsWith('.js') && f !== 'index.js').sort();
  const idx = read('src/mount-providers/index.js');
  const listed = [...idx.matchAll(/^\s*require\('\.\/([\w-]+\.js)'\),$/gm)].map((m) => m[1]);
  ok(JSON.stringify([...listed].sort()) === JSON.stringify(files), `① index.js lists every provider file exactly once (${listed.length} lines, ${files.length} files)`, JSON.stringify({ listed, files }));
  ok(gateOf(PROV.rows.every((r) => r.id + '.js' === listed[PROV.rows.indexOf(r)])) && PROV.rows.filter((r) => r.default).length === 1, '① each row\'s id is its file name; exactly one default row (a record without a type)');
  ok(gateOf(PROV.rowOf('constructor')) && !PROV.rowOf('constructor').create && PROV.rowOf(undefined) === PROV.defaultRow, '① an unknown type has no row (no prototype keys); no type = the default row');
}

// ── ② a FAKE provider through ONE registration line drives the real manager ──
// lane dc-mount-client: the fake row's CLIENT cells (pure data, published by clientRows()) — ④ renders them
const ACME_CLIENT = { pick: 10, form: 10, pickLabel: 'Acme Cloud', tag: 'ACME', offersChild: true, driveReauth: true,
  names: { product: 'Acme Drive', signin: 'Acme' }, signins: { acme: 'Acme' },
  connect: [{ key: 'acmeHost', label: 'Acme host', placeholder: 'acme.example.test' }, { key: 'acmeToken', label: 'Acme access', type: 'textarea' }],
  child: { path: { key: 'remotePath', label: 'Acme folder', placeholder: 'acme/sub' } },
  edit: [{ key: 'acmeHost', label: 'Acme host', placeholder: 'acme.example.test' }, { key: 'acmeKey', label: 'Acme key' }],
  submit: { map: { token: 'acmeToken' }, drop: ['acmeToken'] } };
const ACME = `'use strict';
module.exports = {
  id: 'acme',
  oauth: 'google',
  oauthBacked: () => true,
  label: (m) => 'ACME ' + m.acmeHost,
  config(m, out, dec) { Object.assign(out, { acmeHost: m.acmeHost, acmeKey: dec(m.acmeKeyEnc) }); },
  create(m, cfg, x) {
    if (!cfg.acmeHost) throw new Error('acmeHost required');
    Object.assign(m, { acmeHost: String(cfg.acmeHost), acmeKeyEnc: x._enc(String(cfg.acmeKey || '')), clientId: cfg.clientId || null, clientSecretEnc: cfg.clientSecret ? x._enc(cfg.clientSecret) : null });
  },
  child(m, cfg) { m.remotePath = String(cfg.remotePath || ''); },
  update(m, patch, setIf, x) { setIf('acmeHost'); if (patch.acmeKey) m.acmeKeyEnc = x._enc(String(patch.acmeKey)); },
  client: ${JSON.stringify(ACME_CLIENT)},   // lane dc-mount-client: its CLIENT cells ride the same row
  rclone(m, env, P, R, x) { env[P('TYPE')] = 'acme'; env[P('HOST')] = m.acmeHost; env[P('KEY')] = x._dec(m.acmeKeyEnc); return R + ':' + (m.remotePath || ''); },
};
`;
const acmeFile = MC.write('src/mount-providers/acme.js', ACME, 'fake');
const idxSrc = read('src/mount-providers/index.js');
const lastReq = idxSrc.lastIndexOf("  require('./");
const lineEnd = idxSrc.indexOf('\n', lastReq) + 1;
const idxAcme = idxSrc.slice(0, lineEnd) + `  require(${JSON.stringify(acmeFile)}),\n` + idxSrc.slice(lineEnd);
const added = idxAcme.split('\n').filter((l) => !idxSrc.split('\n').includes(l));
ok(added.length === 1 && idxAcme.split('\n').length === idxSrc.split('\n').length + 1, '② the fake provider is ONE file + ONE added line in index.js (nothing else in the tree changes)', JSON.stringify(added));
const idxCopy = MC.write('src/mount-providers/index.js', idxAcme, 'acme');
const mountsSrc = read('src/mounts.js');
const NEEDLE = "require('./mount-providers/index.js')";
ok(mountsSrc.split(NEEDLE).length === 2, '② src/mounts.js reaches the family through its one list require');
const withList = (src, tag) => MC.load('src/mounts.js', editAnchor(src, NEEDLE, `require(${JSON.stringify(idxCopy)})`, "src/mounts.js", 'join'), tag).MountManager;
async function drive(MM, tag) {
  const dd = path.join(ROOT, 'acme-' + tag); fs.mkdirSync(dd, { recursive: true });
  const mm = new MM({ dataDir: dd });
  const out = {};
  try {
    const id = mm.add({ type: 'acme', name: 'Acme ' + tag, acmeHost: 'h1.example', acmeKey: 'k-1', clientId: 'acme-client.apps.googleusercontent.com', clientSecret: 's-1' });
    const row = () => mm.list().find((r) => r.id === id);
    out.listed = row() && row().type === 'acme' && row().source === 'ACME h1.example';
    // lane ui-controls-and-bugs (THE WRITE-ONLY LAW): its config hook is reached (acmeHost answers) and its SEALED key — a new row's
    // secret, covered with no row of its own — is named in `held`, never sent
    out.config = ((c) => c.acmeHost === 'h1.example' && !JSON.stringify(c).includes('k-1') && (c.held || []).includes('acmeKey'))(mm.config(id));
    await mm.update(id, { acmeHost: 'h2.example', acmeKey: 'k-2' });
    const { env, remote } = mm._rcloneFor(mm._get(id));
    out.env = env.RCLONE_CONFIG_VS_TYPE === 'acme' && env.RCLONE_CONFIG_VS_HOST === 'h2.example' && env.RCLONE_CONFIG_VS_KEY === 'k-2' && remote === 'VS:';
    const kid = mm.addChild(id, { name: 'Acme child ' + tag, remotePath: 'inbox' });
    const ce = mm._rcloneFor(mm._get(kid));
    out.child = ce.env.RCLONE_CONFIG_VS_HOST === 'h2.example' && ce.remote === 'VS:inbox';
    out.oauth = mm._oauthBacked(mm._get(id)) === true;
    out.lent = mm.oauthClientsFor('google').some((c) => c.mountId === id && c.type === 'acme');
  } catch (e) { out.error = String(e.message || e); }
  return out;
}
const real = await drive(MountManager, 'real');
ok(real.error === 'unknown mount type: acme', '② CONTROL: the real list (no acme line) refuses the fake type — the line is what admits it', JSON.stringify(real));
const fake = await drive(withList(mountsSrc, 'acme'), 'acme');
ok(verdictOf(fake.listed), '② the manager adds and lists it, labelled by its row', JSON.stringify(fake));
ok(gateOf(fake.config) && gateOf(fake.env) && verdictOf(fake.child), '② its row\'s config / edit / rclone env reach the real lifecycle — a child resolves the parent\'s connection');
ok(gateOf(fake.oauth) && verdictOf(fake.lent), '② its declared cells reach the OAuth facts: OAuth-backed, and its own Google client is offered to a channel account (oauthClientsFor)');

// ── ④ patched-copy controls: the pre-move ladders restored ⇒ ② red ──
{
  const ENV_LINE = '    remote = (row.rclone ? row : PROVIDERS.defaultRow).rclone(m, cfg, P, R, this);';   // the provider fills the RCLONE_CONFIG_VS_* object (lane spawn-env-debts: `cfg`, built into the env after)
  const VENDOR = 'static OAUTH_CLIENT_VENDOR = Object.freeze(Object.fromEntries(PROVIDERS.rows.filter((r) => r.oauth).map((r) => [r.id, r.oauth])));';
  ok(mountsSrc.split(ENV_LINE).length === 2 && mountsSrc.split(VENDOR).length === 2, '④ control anchors exist once');
  const m1 = await drive(withList(mountsSrc.replace(ENV_LINE, '    remote = PROVIDERS.defaultRow.rclone(m, cfg, P, R, this);'), 'ladder'), 'ladder');
  ok(gateOf(m1.listed) && !m1.env, '④ NEGATIVE CONTROL: a rclone env that knows only its old arms (default = S3) mounts the fake as S3 — the env assert is red', JSON.stringify(m1));
  const m2 = await drive(withList(mountsSrc.replace(VENDOR, "static OAUTH_CLIENT_VENDOR = Object.freeze({ drive: 'google', gmail: 'google', onedrive: 'microsoft' });"), 'vendor'), 'vendor');
  ok(gateOf(m2.listed) && !m2.lent, '④ NEGATIVE CONTROL: the literal vendor map restored never offers the fake\'s client — the borrow assert is red', JSON.stringify(m2));
}

// ── ③ DIFFERENTIAL: the pre-move manager and this one answer the same for every real provider ──
{
  const BASE = process.env.MOUNT_PROVIDERS_BASE || 'b48b26ae4';
  let baseSrc = null;
  try { baseSrc = execFileSync('git', ['-C', REPO, 'show', `${BASE}:src/mounts.js`], { encoding: 'utf8', maxBuffer: 1 << 26 }); } catch {}
  // a depth-1 checkout (the Actions mirror) holds no pre-move object — the differential degrades to a named SKIP (§75).
  // A lane that changes a provider's behaviour ON PURPOSE re-points BASE at its own base commit (the diff names the field).
  if (!baseSrc) console.log(`  SKIP ③ the differential — ${BASE} is not in this checkout (a shallow clone)`);
  else ok(!baseSrc.includes(NEEDLE), `③ the pre-move manager is readable (${BASE}:src/mounts.js, no provider list)`);
  const OLD = baseSrc ? MC.load('src/mounts.js', baseSrc, 'base', { same: true }).MountManager : null;
  const ADDS = [
    { type: 's3', endpoint: 'https://s3.example', bucket: 'b', prefix: '/p/q/', accessKey: 'AK', secretKey: 'SK', sessionToken: 'ST' },
    { type: 'drive', token: 'Paste: {"access_token":"a","expiry":"x"} done', driveFolder: '/F/', driveMode: 'shared-drive', teamDriveId: ' TD ', clientId: 'cid', clientSecret: 'cs' },
    { type: 'gmail', token: '{"access_token":"g"}', syncCount: '', groupBy: 'day', labelIds: 'INBOX', query: 'is:unread', email: 'a@example.com' },
    { type: 'onedrive', token: '{"t":1}', remotePath: '/Docs/', driveId: ' D1 ', driveType: 'business', region: 'us' },
    { type: 'cloud', backend: 'dropbox', token: '{"t":2}', remotePath: '/x/' },
    { type: 'cloud', backend: 'nope', token: '{"t":2}' },
    { type: 'webdav', url: 'https://dav.example/', vendor: 'nextcloud', user: 'u', bearerToken: 'bt' },
    { type: 'vibespace', url: 'https://vs.example///', bearerToken: 'share-tok' },
    { type: 'sftp', sshHost: 'h', sshUser: 'u', sshPort: '2222', sshPath: '/srv', keyPath: '/k/id' },
    { type: 'sftp', sshHost: 'h', sshUser: 'u', keyPath: 'rel/id' },
    { type: 'rclone', rcloneType: 'b2', params: { account: 'acc', key: 'kk' }, remotePath: '/bkt/x' },
    { type: 'rclone', rcloneType: 's3', params: { provider: 'Other' }, remotePath: '' },
    { type: 'rclone', rcloneType: 'drive', params: { token: '{"t":3}', team_drive: 'TD2', client_id: 'c2', client_secret: 's2' } },
    { type: 'rclone', rcloneType: 'onedrive', params: { token: '{"t":4}', drive_id: 'd4', drive_type: 'personal' } },
    { type: 'rclone', rcloneType: 'box', params: { token: '{"t":5}', client_id: 'c5' } },
    { type: 'cephfs', cephMonHosts: '10.0.0.1:6789,10.0.0.2', cephSecret: 'cs', cephPath: 'vol' },
    { type: 'zzz' },
    { endpoint: 'https://s3.example', bucket: 'nb', accessKey: 'AK', secretKey: 'SK' },
  ];
  const CHILD = { bucket: 'kb', prefix: '/kp/', remotePath: '/kr', driveFolder: '/kf/', driveMode: 'shared-with-me', sshPath: '/ks' };
  const PATCH = { endpoint: 'https://s3b.example', prefix: '/n/', secretKey: 'SK2', driveFolder: 'G', driveMode: 'mydrive', rootFolderId: ' R ', remotePath: '/r2/', driveType: 'personal', clientId: 'cid2',
    clientSecret: 'cs2', syncCount: '5', groupBy: 'bogus', query: 'q2', url: 'https://dav2.example/', vendor: 'other', bearerToken: 'bt2', sshPort: 'x', sshPath: '/p2', params: { key: 'k2', account: '' }, rcloneType: 'b2' };
  const decAll = (mm, o) => JSON.parse(JSON.stringify(o, (k, v) => (/Enc$/.test(k) && typeof v === 'string' ? 'dec:' + mm._dec(v) : /Enc$/.test(k) && v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, 'dec:' + mm._dec(b)])) : v)));
  async function snap(MM, tag) {
    const dir = path.join(ROOT, 'diff-' + tag);
    fs.mkdirSync(dir, { recursive: true });
    const mm = new MM({ dataDir: dir });
    const norm = (o) => JSON.parse(JSON.stringify(o ?? null).split(dir).join('<D>').replace(/mnt-[0-9a-f]{10}/g, 'mnt-ID'));
    const tryv = async (fn) => { try { return { v: norm(await fn()) }; } catch (e) { return { err: String(e.message || e) }; } };
    const facts = (id) => {
      const m = mm._get(id);
      let env = null; try { const r = mm._rcloneFor(m); env = { remote: r.remote, ...Object.fromEntries(Object.entries(r.env).filter(([k]) => k.startsWith('RCLONE_CONFIG_VS_'))) }; } catch (e) { env = { err: String(e.message || e) }; }
      return norm({ rec: decAll(mm, { ...m, createdAt: 0 }), list: { ...mm.list().find((r) => r.id === id), createdAt: 0 }, config: mm.config(id), env,
        oauth: mm._oauthBacked(m), revocable: mm._revocable(m), share: mm.canShareFromMount(m), ceph: mm.canCephShare(m), lends: mm._lendsOAuthClient(m) });
    };
    const out = [];
    for (const [i, cfg] of ADDS.entries()) {
      const name = `p${i}`;
      const a = await tryv(() => mm.add({ ...cfg, name }));
      if (a.err) { out.push({ i, add: a }); continue; }
      const id = mm._state.mounts.find((m) => m.name === name).id;
      const row = { i, add: facts(id) };
      row.child = await tryv(() => { const k = mm.addChild(id, { ...CHILD, name: name + 'c' }); return facts(k); });
      if (!row.child.err) { const k = mm._state.mounts.find((m) => m.name === name + 'c').id; row.childUpd = await tryv(async () => { await mm.update(k, { ...PATCH }); return facts(k); }); }
      row.upd = await tryv(async () => { await mm.update(id, { ...PATCH, clientPreset: undefined }); return facts(id); });
      row.reauth = await tryv(() => { const c = mm._get(id); const T = mm.startDriveAuth; let got = null; mm.startDriveAuth = (o) => { got = o; return 'started'; }; try { mm.startDriveAuthForMount(id); } finally { mm.startDriveAuth = T; } return got || c.type; });
      out.push(row);
    }
    out.push({ migrate: await tryv(() => { const raw = { id: 'mnt-0123456789', name: 'raw', type: 'rclone', rcloneType: 'onedrive', paramsEnc: { token: mm._enc('{"t":9}'), drive_id: mm._enc('dd') } }; mm._state.mounts.push(raw); mm._state._cloudUnified2 = false; mm._maybeMigrateDrive(); return decAll(mm, mm._get('mnt-0123456789')); }) });
    out.push({ vendor: MM.OAUTH_CLIENT_VENDOR, identity: ['drive', 'gmail'].map((t) => MM._clientIdentity(t, { clientId: 'c', hasSecret: false, clientPreset: 'k' })) });
    return out;
  }
  if (baseSrc) {
    let before = await snap(OLD, 'base'); const after = await snap(MountManager, 'tree');
    const firstDiff = (a, b, at = '') => {
      if (JSON.stringify(a) === JSON.stringify(b)) return null;
      if (a && b && typeof a === 'object' && typeof b === 'object') for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = firstDiff(a[k], b[k], at + '.' + k); if (d) return d; }
      return `${at}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`;
    };
    // lane mount-liveness (the ONE child resolver): a CHILD of an OAuth record now reads its parent's row, so it IS OAuth-backed
    // (the s3 default row said false) — the one named delta; the base's answer is lifted to it before comparing
    const lift = (b, a, k) => (b && a && b[k] && a[k] && b[k].v && a[k].v && b[k].v.oauth === false && a[k].v.oauth === true) ? { ...b, [k]: { ...b[k], v: { ...b[k].v, oauth: true } } } : b;
    const childDelta = (b, a) => lift(lift(b, a, 'child'), a, 'childUpd');   // the child as added, and after its edit
    const lifted = before.filter((b, i) => childDelta(b, after[i]) !== b).length;
    ok(lifted > 0, `③ the child-resolver delta is real: ${lifted} OAuth rows' children now read OAuth-backed (their parent's row)`);
    before = before.map((b, i) => childDelta(b, after[i]));
    // lane ui-controls-and-bugs (THE WRITE-ONLY LAW, src/mounts.js writeOnly; 主开发's ruling 2026-11-13): config() answers no SECRET —
    // every cell the record seals (the scenario's own `rec` names them: `<k>Enc`) and a secret-named rclone parameter — and names them in
    // `held`: the named delta, applied to the base's answer from the record beside it (and proven real)
    // (+ `secretParams`, the reader's round: every write-only parameter field named, set or not — the page draws them from it)
    const LAW = (f) => { const c = JSON.parse(JSON.stringify(f.config)), held = [], secretParams = [];
      for (const [k, v] of Object.entries(f.rec || {})) if (/Enc$/.test(k) && typeof v === 'string') { delete c[k.slice(0, -3)]; if (v !== 'dec:') held.push(k.slice(0, -3)); }
      for (const [bag, pre] of [['params', 'param:'], ['extraParams', 'extraParams:']]) if (c[bag] && typeof c[bag] === 'object') for (const q of Object.keys(c[bag])) if (MountManager.SECRET_PARAM(q, c[bag][q])) { secretParams.push(pre + q); if (c[bag][q]) held.push(pre + q); c[bag][q] = ''; }
      if (held.length) c.held = held; if (secretParams.length) c.secretParams = secretParams; return { ...f, config: c }; };
    const lawed = (x) => JSON.parse(JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && 'rec' in v && v.config && typeof v.config === 'object' && 'type' in v.config ? LAW(v) : v)));
    const lawedN = before.filter((b) => JSON.stringify(lawed(b)) !== JSON.stringify(b)).length;
    ok(lawedN > 0, `③ the write-only delta is real: ${lawedN} scenarios' base config() answered a secret the tree now only names in \`held\``);
    before = before.map(lawed);
    // lane vfs-cache-local: every list row gains ONE cell, `cache` (where its VFS cache lives) — the named delta, dropped
    // from the tree's answer before comparing (and proven present)
    const CELL = (x) => JSON.parse(JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && 'mounted' in v && 'cache' in v) ? (({ cache, ...r }) => r)(v) : v));
    ok(verdictOf(JSON.stringify(after).includes('"cache":{"dir":')), '③ the cache-cell delta is real: list rows carry cache {dir, network, pendingMove, why}');
    after.splice(0, after.length, ...after.map(CELL));
    // B-5ce7 (batch 16): every list row gains ONE cell, `parked` (null unless the mount is kept disconnected) — the named delta,
    // dropped from the tree's answer before comparing (and proven present)
    const PARK = (x) => JSON.parse(JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && 'mounted' in v && 'parked' in v && v.parked === null) ? (({ parked, ...r }) => r)(v) : v));
    ok(verdictOf(JSON.stringify(after).includes('"parked":null')), '③ the parked-cell delta is real: list rows carry parked (null unless the mount is kept disconnected)');
    after.splice(0, after.length, ...after.map(PARK));
    // B-323e (主开发 r1501 (8)): every list row gains ONE cell, `disconnecting` (false unless a person's Disconnect runs) — the named
    // delta, dropped from the tree's answer before comparing (and proven present)
    const DISC = (x) => JSON.parse(JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && 'mounted' in v && 'disconnecting' in v && v.disconnecting === false) ? (({ disconnecting, ...r }) => r)(v) : v));
    ok(verdictOf(JSON.stringify(after).includes('"disconnecting":false')), '③ the disconnecting-cell delta is real: list rows carry disconnecting (false unless a person\'s Disconnect runs)');
    after.splice(0, after.length, ...after.map(DISC));
    // 主开发 r10320 / r10322: every list row gains ONE cell, `program` (null unless the hub could not install its pinned mount program) —
    // the named delta, dropped from the tree's answer before comparing (and proven present)
    const PROG = (x) => JSON.parse(JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && 'mounted' in v && 'program' in v && v.program === null) ? (({ program, ...r }) => r)(v) : v));
    ok(verdictOf(JSON.stringify(after).includes('"program":null')), '③ the program-cell delta is real: list rows carry program (null unless the pinned program could not be installed)');
    after.splice(0, after.length, ...after.map(PROG));
    // B-1e09 (主开发 r14130 M6): a direct storage's list row gains TWO cells, `direct` (true) and `directGrants` (its count) — the named
    // delta, dropped from the tree's answer before comparing (and proven present)
    const DIRECT = (x) => JSON.parse(JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && 'mounted' in v && v.direct === true) ? (({ direct, directGrants, ...r }) => r)(v) : v));
    ok(verdictOf(JSON.stringify(after).includes('"direct":true')), '③ the direct-cell delta is real: a direct storage\'s list row carries direct and directGrants');
    after.splice(0, after.length, ...after.map(DIRECT));
    // 主开发 r15248 B (5): every list row gains ONE cell, `cacheLeft` (null unless an older cache folder with files not uploaded stands
    // beside the storage's) — the named delta, dropped from the tree's answer before comparing (and proven present)
    const LEFT = (x) => JSON.parse(JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && 'mounted' in v && 'cacheLeft' in v && v.cacheLeft === null) ? (({ cacheLeft, ...r }) => r)(v) : v));
    ok(verdictOf(JSON.stringify(after).includes('"cacheLeft":null')), '③ the cacheLeft-cell delta is real: list rows carry cacheLeft (null unless an older cache folder still holds files not uploaded)');
    after.splice(0, after.length, ...after.map(LEFT));
    let same = 0; const diffs = [];
    before.forEach((b, i) => { if (JSON.stringify(b) === JSON.stringify(after[i])) same++; else diffs.push(`scenario ${i}: ` + firstDiff(b, after[i])); });
    ok(before.length === after.length && diffs.length === 0, `③ every provider answers the same before and after the move (${same}/${before.length} scenarios: add · list · config · child · edit · rclone env · OAuth/share facts · re-auth client · raw-rclone adoption)`, diffs.join('\n    '));
    ok(before.filter((r) => r.add && !r.add.err).length >= 15 && verdictOf(before.some((r) => r.add && r.add.err)), '③ the scenarios reach every row (15+ adds land, the unknown type is refused)');
  }
}
// ⑤ lane dc-mount-client — the CLIENT half: the same ONE index line carries acme's client cells to GET /api/mounts
// (`providers` = clientRows()) and the REAL src/lib/sidebar-mounts.js (an esbuild node bundle, DOM stubbed) renders
// them — the Connect dialog's type + fields + submit body, the Edit fields, the submount path, the re-authorize
// names, the sign-in name — with ZERO client edits. Controls (patched copies, never src/): the old PROVIDER_LABELS
// literal table back in the client ⇒ acme unnamed ⇒ red; a literal type branch planted ⇒ §78 rise ⇒ red.
{
  const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
  const { census } = await import(path.join(REPO, 'scripts/id-branch-census.mjs'));
  const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : noop), apply: () => noop, construct: () => noop, set: () => true, has: () => true });
  for (const g of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'matchMedia', 'getComputedStyle', 'requestAnimationFrame', 'HTMLElement', 'Element', 'Node', 'MutationObserver', 'ResizeObserver', 'IntersectionObserver', 'customElements', 'history', 'screen']) if (!(g in globalThis)) globalThis[g] = noop;
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => { calls.push({ url: String(url), method: opts.method || 'GET', body: opts.body ? JSON.parse(opts.body) : null }); const j = String(url).endsWith('/drive-defaults') ? { presets: [] } : { id: 'acme-1' }; return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => j, text: async () => JSON.stringify(j) }; };
  const SM = path.join(REPO, 'src/lib/sidebar-mounts.js');
  const bundle = async (src, tag) => {
    const out = path.join(ROOT, `sidebar-mounts.${tag}.mjs`);
    await esbuild.build({ stdin: { contents: src, resolveDir: path.dirname(SM), sourcefile: SM }, bundle: true, format: 'esm', platform: 'browser', outfile: out, logLevel: 'silent', loader: { '.css': 'empty' },
      plugins: [{ name: 'bv', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'bv' })); b.onLoad({ filter: /.*/, namespace: 'bv' }, () => ({ contents: "export const BUILD_VERSION = '0';" })); } }] });
    return (await import(out)).installSidebarMounts;
  };
  const acmeRows = require(idxCopy).clientRows();
  const probe = async (install, rows) => {
    function S() { this._mountsData = { providers: rows }; this._hostsData = { hosts: [] }; }
    install(S);
    const s = new S(); let dlg = null;
    s._mountsDialog = (title, fields, submitLabel, onSubmit) => { dlg = { fields, onSubmit }; };
    s._connectNewMount = async () => false;
    await s._showAddMountDialog();
    const typeOpts = dlg.fields.find((f) => f.key === 'type').options;
    const host = dlg.fields.find((f) => f.key === 'acmeHost');
    calls.length = 0;
    try { await dlg.onSubmit({ type: 'acme', name: 'a1', acmeHost: 'h.example.test', acmeToken: '{"t":1}', mode: 'rw' }, { close() {} }); } catch {}
    const post = calls.find((c) => c.url.endsWith('/api/mounts') && c.method === 'POST');
    return { typeOpts, host: host && { label: host.label, ph: host.placeholder, mine: host.when({ type: 'acme' }), other: host.when({ type: 's3' }) }, body: post && post.body,
      edit: s._mountEditFields({ type: 'acme', acmeHost: 'h.example.test' }), editChild: s._mountEditFields({ type: 'acme', parentId: 'p' }),
      names: s._oauthProviderNames({ type: 'acme' }), reauth: s._isDriveBacked({ type: 'acme' }), signin: s._signins().acme, row: s._providerRow('acme') };
  };
  const smSrc = read('src/lib/sidebar-mounts.js');
  const real = await probe(await bundle(smSrc, 'tree'), acmeRows);
  ok(JSON.stringify(real.typeOpts.at(-1)) === '["acme","Acme Cloud"]' && real.typeOpts.length === 10, '⑤ Connect storage: the type list offers acme last (its pick + pickLabel cells)', JSON.stringify(real.typeOpts));
  ok(gateOf(real.host) && real.host.label === 'Acme host' && real.host.ph === 'acme.example.test' && real.host.mine === true && real.host.other === false, '⑤ …acme\'s own fields render, shown only while acme is picked', JSON.stringify(real.host));
  ok(gateOf(real.body) && real.body.type === 'acme' && real.body.token === '{"t":1}' && !('acmeToken' in real.body) && real.body.acmeHost === 'h.example.test', '⑤ …and its submit cells shape the POST body (acmeToken → token, the UI key dropped)', JSON.stringify(real.body));
  ok(JSON.stringify(real.edit) === JSON.stringify([['acmeHost', 'Acme host', 'acme.example.test', 'h.example.test'], ['acmeKey', 'Acme key', '', '']]) && JSON.stringify(real.editChild) === '[]', '⑤ the Edit dialog prefills acme\'s edit cells (a child without editChild cells edits nothing)', JSON.stringify(real.edit));
  ok(real.names.product === 'Acme Drive' && real.names.signin === 'Acme' && real.reauth === true && real.signin === 'Acme' && real.row.tag === 'ACME' && real.row.offersChild === true, '⑤ the re-authorize names, the sign-in name, the chip tag and the ＋ come off acme\'s row', JSON.stringify({ names: real.names, signin: real.signin }));
  ok(!PROV.clientRows().some((r) => r.id === 'acme') && verdictOf(PROV.clientRows().every((r) => r.client === undefined && 'oauth' in r)), '⑤ the real providers list publishes no acme row (flat client cells, the oauth cell beside them)');
  const old = smSrc.replace(/_signins\(\) \{[^\n]*\},/, "_signins() { return { onedrive: 'Microsoft', drive: 'Google', dropbox: 'Dropbox', box: 'Box', pcloud: 'pCloud', yandex: 'Yandex', jottacloud: 'Jottacloud', hidrive: 'HiDrive' }; },");
  const ctl = old !== smSrc && await probe(await bundle(old, 'old-labels'), acmeRows);
  ok(gateOf(ctl) && ctl.signin === undefined, '⑤ CONTROL: the old PROVIDER_LABELS literal table back in the client ⇒ acme has no sign-in name (red)', JSON.stringify(ctl && ctl.signin));
  const planted = smSrc.replace('    _providerRows() {', "    _plant(m) { if (m.type === 'gmail') return 1; },\n    _providerRows() {");
  const c = census(REPO, { read: (f) => (f === 'src/lib/sidebar-mounts.js' ? planted : fs.readFileSync(path.join(REPO, f), 'utf8')) });
  const base = JSON.parse(read('scripts/fixtures/id-branch-baseline.json'));
  const n = (c.counts.mount || {})['src/lib/sidebar-mounts.js'] || 0, b0 = ((base.mount || {})['src/lib/sidebar-mounts.js']) || 0;
  ok(planted !== smSrc && n === 1 && b0 === 0, '⑤ CONTROL: a literal `m.type === \'gmail\'` planted in sidebar-mounts.js is a §78 mount rise (0 → 1)', JSON.stringify({ n, b0 }));
  // ⑤ DIFFERENTIAL: the client of the base (f02c9dfa9, before the rows' client cells) vs this tree over every real
  // provider — the Connect dialog's fields (+ each `when` over the types), the submit body, the Edit fields (top +
  // child), the re-authorize names, the D2 client-switch rule: identical. SKIP by name on a shallow clone (§75).
  let baseSm = null; try { baseSm = execFileSync('git', ['-C', REPO, 'show', 'f02c9dfa9:src/lib/sidebar-mounts.js'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch {}
  // lane ui-needs-a-button pick 4 (storage-1): the four token placeholders' WORDS changed on purpose — the Connect button sits ABOVE
  // the box, never «below» — so the base client is given the new words and the differential still compares every field's behaviour
  if (baseSm) { const n0 = (baseSm.match(/tr\('click "Connect[^"]*" below — no terminal needed'\)/g) || []).length; baseSm = baseSm.replace(/tr\('click "Connect([^"]*)" below — no terminal needed'\)/g, "tr('press “Connect$1” — no terminal needed')"); ok(n0 === 4, '⑤ the base client’s four «… below — no terminal needed» placeholders are given the new words (4)', n0); // …and the two company sentences (M3: «ask your admin» only beside a company preset) — the same rule, the new words · stale-pins: kept (the base client’s red-control fallback)
    const CO = [["tr(\"No company OAuth client on this instance — ask your admin. Meanwhile the built-in client works, and your own avoids rclone's shared quota.\")", "[tr('The built-in client comes last: all rclone users share it, and it will be heavily rate limited from 1 April 2027.'), tr('How to make your own: rclone.org/drive')]"],   // r15291 (2): these words
      ["tr('No company OAuth client on this instance — ask your admin, or provide your own (it needs the gmail.readonly scope).')", "tr('Gmail needs your own OAuth client here (with the gmail.readonly scope).')"]];
    const co = CO.filter(([a]) => baseSm.includes(a)).length; for (const [a, b] of CO) baseSm = baseSm.split(a).join(b);
    ok(co === 2, '⑤ the base client’s two «ask your admin» hints are given the new words (2)', co);
    // 主开发 r15291 (2) (the owner's word, 2026-12-22): Drive's own client stands first and the shared one last, or nowhere where the only preset is
    // taken all the same (r15309 (5)) — the base client is given the new order, the shared one's new name and the new first choice of an instance without a preset; every other cell is still compared
    const SC = [["        ['', tr('Built-in client (rclone shared — being retired by Google)')],\n        ['custom', tr('Custom (own client id/secret)')],\n", "        ['custom', tr('Custom (own client id/secret)')],\n        ...(presets.length ? [] : [['', tr('Built-in client (shared by all rclone users)')]]),\n"],
      ["options: clientOpts, value: presets[0]?.key || '', when: is('drive'),", "options: clientOpts, value: presets[0]?.key || 'custom', when: is('drive'),"]];
    const scn = SC.map(([a]) => baseSm.split(a).length - 1); for (const [a, b] of SC) baseSm = baseSm.split(a).join(b);
    ok(scn.join() === '1,1', '⑤ the base client’s Drive client list is given the new order, name and first choice (1 each)', scn.join());
    // B-8703 unit 2 (主开发 r700): the Drive scope hint's words changed on purpose — the folder path field stands beside it, so
    // «the folder path above» says no direction — the base client is given the new words; every field's behaviour is still compared
    const DA = "the folder path above is inside it.", DB = "the folder path is inside it.", dn = baseSm.split(DA).length - 1; baseSm = baseSm.split(DA).join(DB);
    ok(dn === 1, '⑤ the base client’s Drive scope hint is given the new words (1 — «the folder path above» → «the folder path»)', dn); }
  if (!baseSm) console.log('  SKIP ⑤ differential base-vs-tree client — f02c9dfa9 not in this clone (shallow)');
  else {
    const TYPES = PROV.rows.map((r) => r.id);
    const sorted = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
    const facts = async (install) => {
      function S() { this._mountsData = { providers: PROV.clientRows() }; this._hostsData = { hosts: [{ id: 'h1', name: 'Box', host: 'b', user: 'u', port: 22 }] }; }
      install(S);
      const s = new S(); let dlg = null; const out = {};
      s._mountsDialog = (title, fields, submitLabel, onSubmit) => { dlg = { fields, onSubmit }; };
      s._connectNewMount = async () => false;
      for (const presets of [[], [{ key: 'acme', label: 'Acme' }]]) {
        globalThis.__presets = presets;
        await s._showAddMountDialog();
        // lane path-field: `pathKind` is a NEW cell (sftp's key path is a FILE for THE path field) — the base never had it
        out['connect' + presets.length] = dlg.fields.map(({ pathKind, ...f }) => sorted({ ...f, when: f.when && TYPES.flatMap((t) => [f.when({ type: t }), f.when({ type: t, clientChoice: 'custom', gmailClientChoice: 'custom', driveMode: 'shared-drive' })]), autocomplete: typeof f.autocomplete === 'function' ? [f.autocomplete({ fromHost: { value: 'h1' } }), f.autocomplete({})] : f.autocomplete }));
        const all = Object.fromEntries(dlg.fields.map((f) => [f.key, f.key === 'params' || f.key === 'extraParams' ? 'a = 1\nb = 2' : f.key + '-v']));
        for (const t of TYPES) for (const ch of ['custom', '']) { calls.length = 0; try { await dlg.onSubmit({ ...all, type: t, clientChoice: ch, gmailClientChoice: ch }, { close() {} }); } catch {} out[`submit-${t}-${ch}-${presets.length}`] = sorted(calls.find((c) => c.url.endsWith('/api/mounts'))?.body); }
      }
      const cfg = { endpoint: 'e', bucket: 'b', prefix: 'p', accessKey: 'a', secretKey: 's', remotePath: 'r', params: { region: 'x', n: null }, driveFolder: 'f', driveMode: '', teamDriveId: 't', rootFolderId: 'r', clientPreset: 'acme', token: 'tok', clientId: 'c', clientSecret: 'cs', syncCount: 0, groupBy: '', labelIds: 'L', query: 'q', driveType: '', driveId: 'd', url: 'u', vendor: '', user: 'us', pass: 'pw', bearerToken: 'bt', sshHost: 'h', sshUser: 'u', sshPort: 22, sshPath: '/p', keyPath: '/k', backend: 'box', source: 'remote:x', rcloneType: 'drive' };
      for (const t of [...TYPES, undefined]) {
        out['edit-' + t] = sorted([s._mountEditFields({ ...cfg, type: t }, [{ key: 'acme', label: 'Acme' }]), s._mountEditFields({ ...cfg, type: t, parentId: 'p' }), s._mountEditFields({ ...cfg, type: t, syncCount: undefined, sshPort: 0 })]);
        out['names-' + t] = sorted([s._isDriveBacked({ ...cfg, type: t }) && s._oauthProviderNames({ ...cfg, type: t }), s._isDriveBacked({ ...cfg, type: t, rcloneType: 's3' }), s._isDriveBacked({ ...cfg, type: t }) && s._oauthProviderNames({ ...cfg, type: t, backend: 'zz' })]);   // names are only ever asked for a drive-backed record (D2's own rows: the d2 facts)
        out['d2-' + t] = sorted([s._mountClientSwitch({ type: t, clientPreset: 'acme' }, { clientPreset: 'lab' }, []), s._mountClientSwitch({ type: t, clientId: 'a', clientSecret: 'x' }, { clientId: 'b' }, []), s._mountClientSwitch({ type: t, clientId: 'a', clientSecret: 'x' }, { clientSecret: 'y' }, [])]);
      }
      return out;
    };
    const fetch0 = globalThis.fetch;
    globalThis.fetch = async (url, opts) => (String(url).endsWith('/drive-defaults') ? { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ presets: globalThis.__presets }), text: async () => JSON.stringify({ presets: globalThis.__presets }) } : fetch0(url, opts));
    const before = await facts(await bundle(baseSm, 'base')), after = await facts(await bundle(smSrc, 'tree2'));
    // 主开发 r15291 (2): Connect's OAuth client by the instance's state, over the real client: the shared one last, own client first where there is
    // no preset; the line why only where the shared one can be reached; an own client with an empty field is refused, nothing is sent
    const states = async (install) => {
      function S() { this._mountsData = { providers: PROV.clientRows() }; this._hostsData = { hosts: [] }; }
      install(S);
      const s = new S(); let dlg = null; const out = {};
      s._mountsDialog = (title, fields, submitLabel, onSubmit) => { dlg = { fields, onSubmit }; }; s._connectNewMount = async () => false;
      const P = (...ks) => ks.map((k) => ({ key: k, label: k.toUpperCase() }));
      for (const [k, presets] of [['none', []], ['one', P('acme')], ['two', P('acme', 'lab')], ['default', P('acme', 'default')]]) {
        globalThis.__presets = presets; await s._showAddMountDialog();
        const f = dlg.fields.find((x) => x.key === 'clientChoice'); out[k] = { order: f.options.map((o) => o[0] || 'shared').join(), value: f.value, why: [].concat(f.hint).filter((h) => /comes last/.test(h)).length, how: [].concat(f.hint).filter((h) => /rclone\.org\/drive/.test(h)).length };
      }
      for (const [k, v, presets] of [['empty', {}, []], ['idOnly', { clientId: 'i' }, []], ['both', { clientId: 'i', clientSecret: 's' }, []], ['emptyPreset', {}, P('acme')]]) {
        globalThis.__presets = presets; await s._showAddMountDialog(); calls.length = 0; let said = ''; try { await dlg.onSubmit({ type: 'drive', name: 'n', token: '{}', clientChoice: 'custom', clientId: '', clientSecret: '', ...v }, { close() {} }); } catch (e) { said = e.message; }
        out[k] = { said, sent: calls.filter((c) => c.url.endsWith('/api/mounts')).length };
      }
      return out;
    };
    const st = await states(await bundle(smSrc, 'tree3')), NEED = PROV.byId.drive.client.submit.client.need;
    ok(st.none.order === 'custom,shared' && st.none.value === 'custom' && st.none.why === 1 && st.none.how === 1, '⑤ Connect, no preset: the own client first and chosen, the shared one last, the line why and where to make one', JSON.stringify(st.none));
    ok(st.one.order === 'acme,custom' && st.one.value === 'acme' && st.one.why === 0 && st.default.order === 'acme,default,custom' && st.default.value === 'acme' && st.default.why === 0, '⑤ …one preset, or one named default: the preset stays chosen, and the shared client, which the hub would not use, is no choice', JSON.stringify([st.one, st.default]));
    ok(st.two.order === 'acme,lab,custom,shared' && st.two.value === 'acme' && st.two.why === 1 && st.two.how === 0, '⑤ …several presets, none default: the line why stands below the presets\' own sentence', JSON.stringify(st.two));
    ok(st.empty.said === NEED.shared && st.empty.sent === 0 && st.idOnly.said === NEED.shared && st.idOnly.sent === 0 && st.both.said === '' && st.both.sent === 1 && st.emptyPreset.said === NEED.preset && st.emptyPreset.sent === 0,
      '⑤ …the own client with an empty field is refused by name, by the choices that stand there, and nothing is sent; with both it is sent', JSON.stringify([st.empty, st.idOnly, st.both, st.emptyPreset]));
    const noNeed = editAnchor(smSrc, 'if (need) throw new Error(need);', '', 'src/lib/sidebar-mounts.js'), rn = await states(await bundle(noNeed, 'no-need'));
    ok(noNeed !== smSrc && rn.empty.sent === 1 && rn.empty.said === '', '⑤ CONTROL: Connect without the refusal ⇒ a storage with no client goes to the hub, silently on the shared one (red)', JSON.stringify(rn.empty));
    const diffs = Object.keys(before).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
    ok(PROV.clientRows().find((r) => r.id === 'sftp')?.fields?.find?.((f) => f.key === 'keyPath')?.pathKind === 'file' || verdictOf(JSON.stringify(PROV.clientRows()).includes('"key":"keyPath","label":"Private key path (absolute) — or use password","placeholder":"~/.ssh/id_ed25519","autocomplete":"local","pathKind":"file"')), '⑤ lane path-field: sftp\'s key path declares pathKind file (THE path field takes a file there)');
    ok(diffs.length === 0 && Object.keys(before).length === Object.keys(after).length, `⑤ DIFFERENTIAL: the base client and this tree answer the same over every real provider (${Object.keys(before).length} facts: Connect fields ×2 preset sets, ${TYPES.length * 4} submit bodies, Edit top/child, names, D2)`, diffs.slice(0, 3).map((k) => { const a = [].concat(before[k]), b = [].concat(after[k]); const i = a.findIndex((x, n) => x !== b[n]); return `${k}[${i}]: ${String(a[i]).slice(0, 300)} ≠ ${String(b[i]).slice(0, 300)}`; }).join('\n    '));
  }
}

// ⑤b 主开发 r15291 (2) (the owner's word, 2026-12-22): THE GOOGLE CLIENT ALL rclone USERS SHARE — the hub's cell on the storage's row, the row's
// quiet line, and Connect's order. The hub's rule is MountManager._driveClient's: an own client, else the preset named, else the only one
// or `default`; what is left is rclone's shared client
{
  const TOK = '{"access_token":"a","refresh_token":"r-shared"}', D1 = 'https://rclone.org/drive/#making-your-own-client-id';
  const envs = { none: '', one: JSON.stringify([{ key: 'acme', label: 'Acme', clientId: 'c1', clientSecret: 's1' }]), two: JSON.stringify([{ key: 'acme', label: 'Acme', clientId: 'c1', clientSecret: 's1' }, { key: 'lab', label: 'Lab', clientId: 'c2', clientSecret: 's2' }]) };
  const keep = ['VIBESPACE_GDRIVE_CLIENTS', 'VIBESPACE_GDRIVE_CLIENT_ID', 'VIBESPACE_GDRIVE_CLIENT_SECRET'].map((k) => [k, process.env[k]]);
  const cells = async (MM, tag) => {
    const dd = path.join(ROOT, 'shared-' + tag); fs.mkdirSync(dd, { recursive: true });
    const mm = new MM({ dataDir: dd }), out = {};
    const cell = (id) => mm.list().find((r) => r.id === id).sharedClient || '-';
    process.env.VIBESPACE_GDRIVE_CLIENTS = '';
    const plain = mm.add({ type: 'drive', name: 'g plain', token: TOK }), own = mm.add({ type: 'drive', name: 'g own', token: TOK, clientId: 'mine', clientSecret: 'ms' });
    const child = mm.addChild(plain, { name: 'g child', driveFolder: 'x' }), sa = mm.add({ type: 'drive', name: 'g sa', token: TOK, extraParams: { service_account_file: '/k.json' } });
    const mint = mm.add({ type: 'drive', name: 'g mint', token: TOK, clientPreset: 'gone' }); mm._get(mint).mintedClient = { id: 'c9', key: 'gone', sealed: mm._enc('s9') };
    const s3 = mm.add({ type: 's3', name: 's', endpoint: 'https://s3.example', bucket: 'b', accessKey: 'AK', secretKey: 'SK' });
    const named = mm.add({ type: 'drive', name: 'g gone', token: TOK, clientPreset: 'gone' });
    const childId = typeof child === 'string' ? child : child && child.id;
    out.none = { plain: cell(plain), own: cell(own), child: cell(childId), service: cell(sa), minted: cell(mint), s3: cell(s3), gone: cell(named) };
    for (const k of ['one', 'two']) { process.env.VIBESPACE_GDRIVE_CLIENTS = envs[k]; out[k] = { plain: cell(plain), own: cell(own), gone: cell(named) }; }
    process.env.VIBESPACE_GDRIVE_CLIENTS = envs.two; await mm.update(plain, { clientPreset: 'lab', token: '{"access_token":"b","refresh_token":"r-lab"}' }); out.moved = cell(plain);
    return out;
  };
  for (const [k] of keep) delete process.env[k];
  try {
    const c = await cells(MountManager, 'tree');
    ok(c.none.plain === 'none' && c.none.gone === 'none', '⑤b no preset here: a Drive storage with no client of its own (or naming a preset that is gone) carries `sharedClient: none`', JSON.stringify(c.none));
    ok(c.none.own === '-' && c.none.minted === '-' && c.none.service === '-' && c.none.child === '-' && c.none.s3 === '-', '⑤b …an own client, a client its token was minted under, a service account, a submount and another provider carry nothing', JSON.stringify(c.none));
    ok(c.one.plain === '-' && c.one.gone === 'presets' && c.two.plain === 'presets' && c.two.own === '-' && c.moved === '-', '⑤b the only preset is taken by the hub itself (nothing said); among two with no `default` none is, and the way out names presets; a preset chosen on the storage ends the cell', JSON.stringify(c));
    // CONTROL: the row's cell without the hub's own rule ⇒ a storage that signs in with the instance's preset is told it shares a client
    const src = read('src/mount-providers/drive.js'), cut = editAnchor(src, ' || MM._driveClient(m)) return {};', ') return {};', 'src/mount-providers/drive.js');
    const PRE = PROV.byId.drive.listFields, bad = { exports: {} }; new Function('module', 'exports', 'require', cut)(bad, bad.exports, require);
    PROV.byId.drive.listFields = bad.exports.listFields;
    let r; try { r = await cells(MountManager, 'red'); } finally { PROV.byId.drive.listFields = PRE; }
    ok(cut !== src && r.one.plain === 'presets' && r.moved === 'presets', '⑤b CONTROL: the cell without the hub\'s own rule ⇒ a storage on the instance\'s preset is told it shares a client (red)', JSON.stringify(r));
  } finally { for (const [k, v] of keep) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }

  // the row's line: the product's own block over a row that keeps what it is given, in three languages
  const SMS = read('src/lib/sidebar-mounts.js'), from = SMS.indexOf('      const sc = m.sharedClient && '), block = SMS.slice(from, SMS.indexOf('\n      }\n', from) + 9);
  const drawn = (m, t = (s) => s) => { const kids = []; new Function('m', 'row', 'document', 'tr', 'const self = this; return (function () {' + block + '}).call(self);').call({ _providerRow: (id) => PROV.clientRows().find((x) => x.id === id) || {} }, m, { appendChild: (x) => kids.push(x) }, { createElement: () => ({}) }, t); return kids; };
  const n1 = drawn({ type: 'drive', sharedClient: 'none' }), p1 = drawn({ type: 'drive', sharedClient: 'presets' });
  ok(from > 0 && n1.length === 1 && n1[0].className === 'mounts-syncline mounts-sharedclient' && n1[0].title === D1 && !/https?:/.test(n1[0].textContent) && /When no file waits to be uploaded, enter your own OAuth client in Edit and sign in again\.$/.test(n1[0].textContent) && /from 1 April 2027/.test(n1[0].textContent),
    '⑤b the row: one line in the note class, the waiting files named, the page\'s address in its title alone', JSON.stringify(n1));
  ok(p1.length === 1 && /When no file waits to be uploaded, choose a preset or enter your own OAuth client in Edit, and sign in again\.$/.test(p1[0].textContent) && drawn({ type: 'drive' }).length === 0 && drawn({ type: 's3', sharedClient: 'none' }).length === 0, '⑤b …with presets it names them; no cell, or another provider ⇒ no line', JSON.stringify(p1));
  const D = PROV.byId.drive.client, F = D.connect.find((f) => f.key === 'clientChoice');
  const said = [F.clients.builtin, ...F.hint.none, D.submit.client.need.shared, D.submit.client.need.preset, D.sharedClient.none, D.sharedClient.presets], miss = [];
  for (const l of ['zh', 'ja']) { const dict = read(`src/lib/i18n-${l}.js`); for (const s of said) if (dict.split(`\n  ${JSON.stringify(s)}: "`).length !== 2) miss.push(`${l}: ${s.slice(0, 40)}`); }
  ok(said.length === 7 && miss.length === 0, '⑤b the seven sentences stand in Chinese and in Japanese, each once', miss.join(' · '));
}

// ⑥ lane mount-argv-dir-cache — the directory cache is a ROW cell (src/mount-argv.js builds the argv from it): every
// row that runs rclone declares `dirCache`, rclone's poll < ttl law holds, and only a row of ONE ChangeNotify backend
// (onedrive, drive) declares a poll — a multi-backend row (cloud, rclone) or a backend without ChangeNotify never does.
{
  const MA = require(path.join(REPO, 'src/mount-argv.js'));
  const bad = PROV.rows.flatMap((r) => {
    if (r.rclone === false) return r.dirCache ? [`${r.id}: dirCache on a row with no rclone`] : [];
    const d = MA.dirCacheOf(r);
    return [...(!r.dirCache ? [`${r.id}: no dirCache`] : []), ...(!d.ok ? [`${r.id}: ${d.why}`] : []),
      ...(d.poll && !MA.CHANGE_NOTIFY_BACKENDS.includes(r.rcloneType) ? [`${r.id}: poll without ChangeNotify`] : [])];
  });
  ok(bad.length === 0, `⑥ dirCache census: ${PROV.rows.filter((r) => r.dirCache).length} rclone rows declare it, poll < ttl, poll only on onedrive / drive`, bad.join('; '));
  ok(PROV.rows.filter((r) => r.dirCache?.poll).map((r) => r.id).sort().join() === 'drive,onedrive', '⑥ the polling rows are exactly onedrive + drive ({5m, 1m} = rclone\'s own defaults)');
}
// ⑦ lane spawn-env-debts — THE rclone ENV IS BUILT: a hub env PLANTED with runtime-built fakes (an agent conversation's
// tokens, a cloud key, a stray RCLONE_CONFIG_* remote) beside the names rclone measurably reads (an egress proxy, a trust
// root, SSH_AUTH_SOCK, XDG_CACHE_HOME): _rcloneFor hands every mount daemon / probe the service list + RCLONE_ENV_KEEP +
// the egress door + the record's own RCLONE_CONFIG_VS_* — nothing else. CONTROL: the pre-fix `{ ...process.env }` (a
// patched copy) hands the daemon every planted name ⇒ RED.
{
  const r8 = () => require('crypto').randomBytes(8).toString('hex');
  const PLANT = { VIBESPACE_SESSION_TOKEN: 'vs-sess-' + r8(), CLAUDE_CODE_MESSAGING_TOKEN: 'cc-msg-' + r8(), AWS_SECRET_ACCESS_KEY: 'aws-' + r8(), RCLONE_CONFIG_STRAY_TOKEN: 'stray-' + r8() };
  const KEPT = { HTTPS_PROXY: 'http://127.0.0.1:9', no_proxy: 'localhost', SSL_CERT_FILE: '/etc/ssl/x.pem', SSH_AUTH_SOCK: '/tmp/a.sock', XDG_CACHE_HOME: '/tmp/xc' };
  const saved = Object.fromEntries(Object.keys({ ...PLANT, ...KEPT }).map((k) => [k, process.env[k]]));
  Object.assign(process.env, PLANT, KEPT);
  const env7 = (MM, tag) => { const dd = path.join(ROOT, 'env-' + tag); fs.mkdirSync(dd, { recursive: true }); const mm = new MM({ dataDir: dd }); const id = mm.add({ type: 's3', name: 'e7 ' + tag, endpoint: 'https://s3.example', bucket: 'b', accessKey: 'AK', secretKey: 'SK7' }); return mm._rcloneFor(mm._get(id)).env; };
  try {
    const e = env7(MountManager, 'real');
    const { SERVICE_ENV_KEEP, RCLONE_ENV_KEEP, EGRESS_ENV } = require(path.join(REPO, 'src/agent-env.js'));
    const allowed = new Set([...SERVICE_ENV_KEEP, ...RCLONE_ENV_KEEP, ...EGRESS_ENV]);
    const extra = Object.keys(e).filter((k) => !allowed.has(k) && !/^LC_[A-Z]+$/.test(k) && !k.startsWith('RCLONE_CONFIG_VS_'));
    ok(verdictOf(Object.keys(PLANT).every((k) => process.env[k] === PLANT[k])), '⑦ the planted names reached the hub (the leg is not vacuous)');
    ok(extra.length === 0 && !Object.values(PLANT).some((v) => Object.values(e).includes(v)), '⑦ the rclone env = the service list + RCLONE_ENV_KEEP + egress + its own RCLONE_CONFIG_VS_*: no planted name or value, no stray RCLONE_CONFIG_ remote', JSON.stringify(extra));
    ok(e.RCLONE_CONFIG_VS_SECRET_ACCESS_KEY === 'SK7' && verdictOf(Object.keys(KEPT).every((k) => e[k] === KEPT[k])), "⑦ kept: the record's credential, the egress proxy + trust root, SSH_AUTH_SOCK (an sftp remote through ssh-agent), XDG_CACHE_HOME (rclone's default cache)", JSON.stringify(Object.keys(e)));
    const mSpread = editAnchor(mountsSrc, 'const env = rcloneEnv(cfg);', 'const env = { ...process.env, ...cfg };', "src/mounts.js");
    const b = env7(MC.load('src/mounts.js', mSpread, 'env-spread').MountManager, 'spread');
    ok(mSpread !== mountsSrc && verdictOf(Object.keys(PLANT).every((k) => b[k] === PLANT[k])), '⑦ CONTROL: the pre-fix `{ ...process.env }` (a patched copy) hands the daemon every planted name ⇒ RED');
  } finally { for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
