#!/usr/bin/env node
// THE WRITE-ONLY LAW — a secret field's bytes never ride a GET answer (lane ui-controls-and-bugs; 主开发's rulings 2026-11-13).
// The UI walk found the storage Edit dialog showing a Google Drive record's OAuth token in an edit box. The dialog is fed by
// GET /api/mounts/:id/config, so the defect was the ROUTE. The channel accounts' GET /api/channels/adapters/:id/config did
// the same with a custom app secret. THE LAW, one census over the TABLES that mark a field secret:
//   · the storage records — a secret is what a record SEALS (every `<cell>Enc`; a raw rclone parameter by its name,
//     MountManager.SECRET_PARAM);
//   · the integration registry — every row field `secret: true` (the channel vendors' client secrets are rows here too);
//   · the channel accounts — a vendor's client secret (R.clientFieldsOf(row).secretKey), held on the account.
// A GET answer says a secret is SET (`held` / `set` / `client.secretSet`) and never carries its bytes; the forms draw
// «已保存» + «替换…» (an empty box, sent only when typed). The integrations mask keeps ONLY its declared tail
// (R.MASK_TAIL_MIN: the last 4 — «masking permits 4»). Fast tier, in-process, no server. Every leg is derived from the
// tables, so the next secret field / row / route is RED until its answer obeys:
// ① STORAGE: every sealed cell named in the tree × every provider row (+ a child), masked and not — no byte; `held` names it
// ② the rclone PARAMETER rule: secret names held and blank, the others keep their value
// ③ INTEGRATIONS: every registry row's every secret field, planted as a company preset — list() and publicView() carry at
//    most its declared tail; `set` says it is set
// ④ CHANNEL ACCOUNTS: every vendor row with a client secret — an account holding a planted custom secret: adapterConfig,
//    adapterView and the accounts digest carry no byte; `client.secretSet` says it is held
// ⑤ THE ROUTES: every GET handler in the tree that decrypts (`.dec(` / `_dec(` / `oauthTokenOf` / `oauthClientOf`) is a
//    named, reasoned site; `mounts.config(` has ONE caller
// ⑥ THE PAGES: the storage Edit dialog (heldFields / wireHeld / the submit's skip, SECRET_FIELD covers ①'s cells) and
//    the shared field renderer (`held` → «已保存» + «替换…»); the channel dialogs never read `client.appSecret`
// ⑦ CONTROLS: copies without the law (storage writeOnly / channels' adapterConfig answering the secret) are RED
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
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
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const ROOT = scratch('write-only-secrets');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
for (const k of Object.keys(process.env)) if (/^VIBESPACE_(INTEGRATION|GDRIVE|PRESETS)/.test(k)) delete process.env[k];
const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
const PROV = require(path.join(REPO, 'src/mount-providers/index.js'));
const R = require(path.join(REPO, 'src/integration-registry.js'));
const STORE = require(path.join(REPO, 'src/server/integration-store.js'));
const ENG_PATH = path.join(REPO, 'src/server/channels-engine.js');
const { secretBox } = require(path.join(REPO, 'src/secret-box.js'));
const MC = mutantCopies('write-only-secrets', REPO);
const quiet = { log() {}, info() {}, warn() {}, error() {}, debug() {} };

// ── ① ② STORAGE ──────────────────────────────────────────────────────────────────────────────────────────────────
const PROVIDER_FILES = fs.readdirSync(path.join(REPO, 'src/mount-providers')).filter((f) => f.endsWith('.js')).map((f) => `src/mount-providers/${f}`);
const CELLS = [...new Set(['src/mounts.js', ...PROVIDER_FILES].flatMap((f) => [...read(f).matchAll(/\b([a-z][A-Za-z]*)Enc\b/g)].map((m) => m[1])))]
  .filter((c) => c !== 'params' && c !== 'extraParams').sort();
const plantOf = (c) => `wo-${c}-7f3a`;
// THE EXPECTED VERDICTS ARE WRITTEN HERE, never derived from SECRET_PARAM (the acceptance reader's mutant — `key` dropped from
// the rule — stayed green while the census asked the rule about itself). The four the reader found leaking by name (storj
// passphrase / access_grant, Azure connection_string, headers) and a name nobody listed are secrets; a boolean value, an
// allow-listed name and an _id / _file / _url name are plain (the reader: key_use_agent=true and token_url were hidden).
const PARAMS = { token: 'wo-p-tok-7f3a', client_secret: 'wo-p-cs-7f3a', pass: 'wo-p-pw-7f3a', secret_access_key: 'wo-p-sak-7f3a', service_account_credentials: 'wo-p-sac-7f3a',
  passphrase: 'wo-p-pp-7f3a', access_grant: 'wo-p-ag-7f3a', connection_string: 'wo-p-cn-7f3a', headers: 'wo-p-hd-7f3a', key: 'wo-p-key-7f3a', mystery_setting: 'wo-p-ms-7f3a',
  team_drive: 'kept-team-drive', access_key_id: 'kept-akid', key_file: '/kept/key/file', key_use_agent: 'true', ask_password: 'false', token_url: 'https://kept.example.test/token', region: 'kept-region' };
const SECRET_P = ['token', 'client_secret', 'pass', 'secret_access_key', 'service_account_credentials', 'passphrase', 'access_grant', 'connection_string', 'headers', 'key', 'mystery_setting'];
const PLAIN_P = ['team_drive', 'access_key_id', 'key_file', 'key_use_agent', 'ask_password', 'token_url', 'region'];
const decOf = (id) => { let s = ''; try { s = read(`src/mount-providers/${id}.js`); } catch {} return [...s.matchAll(/(\w+):\s*(?:this\.)?_?dec\(m\.(\w+)Enc\)/g)].map((m) => m[1]); };
function plantMounts(MM, tag) {
  const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true });
  const mm = new MM({ dataDir: dir });
  const out = { answered: 0, leaks: [], held: {}, params: {}, errors: [] };
  const secrets = [...CELLS.map(plantOf), ...SECRET_P.map((p) => PARAMS[p]), 'wo-x-tok-7f3a'];
  PROV.rows.forEach((r, i) => {
    const id = `mnt-wo${String(i).padStart(2, '0')}parent`, kid = `mnt-wo${String(i).padStart(2, '0')}child`;
    const rec = { id, name: 'wo-' + r.id, type: r.id, origin: 'manual', mode: 'rw', rcloneType: 'drive', backend: 'dropbox', clientId: 'cid.apps.example.test', createdAt: 0,
      paramsEnc: Object.fromEntries(Object.entries(PARAMS).map(([k, v]) => [k, mm._enc(v)])), extraParamsEnc: { token: mm._enc('wo-x-tok-7f3a'), region: mm._enc('kept-region') } };
    for (const c of CELLS) rec[c + 'Enc'] = mm._enc(plantOf(c));
    mm._state.mounts.push(rec);
    mm._state.mounts.push({ id: kid, name: 'wo-' + r.id + '-child', type: r.id, parentId: id, origin: 'manual', mode: 'rw', createdAt: 0 });
    for (const [rid, label] of [[id, r.id], [kid, r.id + ' (child)']]) for (const masked of [false, true]) {
      let a; try { a = mm.config(rid, { masked }); } catch (e) { out.errors.push(`${label}: ${e.message}`); continue; }
      out.answered++;
      const text = JSON.stringify(a);
      for (const v of secrets) if (text.includes(v)) out.leaks.push(`${label}${masked ? ' (outside the window)' : ' (inside the window)'} carried ${v}`);
      if (!masked && rid === id) { out.held[r.id] = a.held || []; out.params[r.id] = a.params || null; }
    }
  });
  return out;
}
console.log('① STORAGE — every sealed cell × every provider row: no byte, inside the vault\'s reveal window or out of it');
ok(CELLS.length >= 7 && verdictOf(['token', 'clientSecret', 'secretKey', 'pass'].every((c) => CELLS.includes(c))), `the sealed cells are read from the tree (${CELLS.join(', ')})`);
const mt = plantMounts(MountManager, 'mounts');
ok(mt.answered >= PROV.rows.length * 4, `config() answered for every row and its child, masked and not (${mt.answered} answers over ${PROV.rows.length} rows)`, mt.errors.join(' ; '));
ok(mt.leaks.length === 0, `none of the ${CELLS.length} planted cells, the ${SECRET_P.length} secret parameters or the extra-parameter token reached an answer`, mt.leaks.slice(0, 6).join(' ; '));
for (const r of PROV.rows) { const cells = decOf(r.id); if (cells.length) ok(verdictOf(cells.every((c) => (mt.held[r.id] || []).includes(c))), `${r.id}: every cell its config hook decrypts (${cells.join(', ')}) is named in \`held\``, JSON.stringify(mt.held[r.id])); }
console.log('② THE rclone PARAMETER RULE');
const raw = PROV.rows.find((r) => r.rawRclone), rp = raw && mt.params[raw.id];
ok(!!rp && SECRET_P.length >= 4 && verdictOf(SECRET_P.every((p) => rp[p] === '' && (mt.held[raw.id] || []).includes('param:' + p))), `${raw && raw.id}: the secret parameters (${SECRET_P.join(', ')}) are blank and held`, JSON.stringify(rp));
ok(!!rp && PLAIN_P.length >= 3 && verdictOf(PLAIN_P.every((p) => rp[p] === PARAMS[p])), `${raw && raw.id}: the others (${PLAIN_P.join(', ')}) keep their value inside the window`, JSON.stringify(rp));
{ const a = (() => { const dir = path.join(ROOT, 'sp'); fs.mkdirSync(dir, { recursive: true }); const mm = new MountManager({ dataDir: dir });
    mm._state.mounts.push({ id: 'mnt-sp', name: 'sp', type: raw.id, origin: 'manual', mode: 'rw', createdAt: 0, paramsEnc: Object.fromEntries(Object.entries(PARAMS).map(([k, v]) => [k, mm._enc(v)])) });
    mm._state.mounts.push({ id: 'mnt-cells', name: 'cells', type: 'webdav', origin: 'manual', mode: 'rw', createdAt: 0, passEnc: mm._enc('wo-cell-7f3a') });
    const rn = (id) => (typeof mm.revealNeeded === 'function' ? mm.revealNeeded(id) : 'none');   // absent (the release / an older pick) ⇒ RED by name
    return { cfg: mm.config('mnt-sp'), needRaw: rn('mnt-sp'), needCells: rn('mnt-cells') }; })();
  ok(JSON.stringify([...(a.cfg.secretParams || [])].sort()) === JSON.stringify(SECRET_P.map((p) => 'param:' + p).sort()),
    'the record names EVERY write-only parameter field in `secretParams` — the page draws them from it (it keeps no copy of the rule)', JSON.stringify(a.cfg.secretParams));
  ok(a.needRaw === true && a.needCells === false,
    'revealNeeded: a raw rclone record shows sealed PLAIN parameters (the vault\'s reveal is asked); a record of cells only shows nothing sealed — no reveal, no audit', JSON.stringify({ needRaw: a.needRaw, needCells: a.needCells })); }
// THE ONE TABLE, DENY BY DEFAULT (主开发's closure 2026-11-13: the rule was still a guess by name). Every rclone option a provider of
// this tree writes — read from the PROVIDERS (P('X'), RCLONE_CONFIG_VS_X, a *_KEYS set), never from the table — has its row, plain
// or secret; a name with no row is a secret whatever its value or its ending
{ const T = MountManager.RCLONE_PARAMS, SP = MountManager.SECRET_PARAM;
  const known = [...new Set(['src/mounts.js', ...PROVIDER_FILES].flatMap((f) => { const s = read(f); return [...[...s.matchAll(/\bP\('([A-Z0-9_]+)'\)/g)].map((m) => m[1]),
    ...[...s.matchAll(/RCLONE_CONFIG_VS_([A-Z0-9_]+)/g)].map((m) => m[1]), ...[...s.matchAll(/_KEYS = new Set\(\[([^\]]*)\]\)/g)].flatMap((m) => [...m[1].matchAll(/'([a-z0-9_]+)'/g)].map((x) => x[1]))].map((x) => x.toLowerCase()); }))].sort();
  const missing = T ? known.filter((k) => !Object.prototype.hasOwnProperty.call(T, k)) : known;
  ok(!!T && gateOf(Object.isFrozen(T)) && known.length >= 20 && missing.length === 0 && verdictOf(Object.values(T).every((v) => v === 'plain' || v === 'secret')),
    `THE ONE TABLE: every rclone option the tree's providers write has its row, plain or secret (${known.length} options; with no row: ${missing.join(', ') || 'none'})`);
  const unknown = [['mystery_url', 'https://kept.example.test/x'], ['unlisted_flag', 'true'], ['service_creds_id', 'abc'], ['some_path', '/x/y']];
  ok(verdictOf(unknown.every(([n, v]) => SP(n, v) === true)), 'deny by default: a name with no row is a SECRET whatever its value or its ending (a boolean, an _url / _id / _path name)', JSON.stringify(unknown.map(([n, v]) => [n, SP(n, v)]))); }
// A CREDENTIAL URL is a secret whatever its row (the closure's verifier: url / endpoint / api_url with userinfo and a signed
// storage_url came back in clear) — the verdicts written here; then through the answer, inside the window and out
{ const SP = MountManager.SECRET_PARAM;
  const cases = [['url', 'https://someone:' + 'wo-u-1@files.example.test/dav', true], ['endpoint', 'https://ak:' + 'wo-u-2@s3.example.test', true], ['api_url', 'http://user@sia.example.test:9980', true],
    ['storage_url', 'https://acct.blob.example.test/c?sv=2024-01-01&sig=wo-u-4', true], ['url', 'https://files.example.test/dav?token=wo-u-5', true],
    ['url', 'https://files.example.test/dav', false], ['endpoint', 'https://s3.example.test', false], ['token_url', 'https://kept.example.test/token', false], ['region', 'eu-west', false]];
  const got = cases.map(([n, v]) => SP(n, v));
  ok(verdictOf(cases.every(([, , want], i) => got[i] === want)), 'a value that parses as a URL with userinfo or a signed query is a SECRET whatever its name; a bare URL keeps its plain row', JSON.stringify(cases.map(([n, v], i) => [n, v.slice(0, 36), got[i]])));
  const dir = path.join(ROOT, 'curl'); fs.mkdirSync(dir, { recursive: true }); const mm = new MountManager({ dataDir: dir });
  const CP = { url: 'https://someone:' + 'wo-u-1@files.example.test/dav', endpoint: 'https://ak:' + 'wo-u-2@s3.example.test', api_url: 'http://user:' + 'wo-u-3@sia.example.test:9980', storage_url: 'https://acct.blob.example.test/c?sv=2024-01-01&sig=wo-u-4' };
  mm._state.mounts.push({ id: 'mnt-curl', name: 'curl', type: raw.id, origin: 'manual', mode: 'rw', createdAt: 0, paramsEnc: Object.fromEntries(Object.entries(CP).map(([k, v]) => [k, mm._enc(v)])) });
  mm._state.mounts.push({ id: 'mnt-curl2', name: 'curl2', type: raw.id, origin: 'manual', mode: 'rw', createdAt: 0, paramsEnc: { url: mm._enc(CP.url), region: mm._enc('eu') } });
  const inside = mm.config('mnt-curl'), outside = mm.config('mnt-curl', { masked: true }), rn = (id) => (typeof mm.revealNeeded === 'function' ? mm.revealNeeded(id) : 'none');
  const leaks = ['wo-u-1', 'wo-u-2', 'wo-u-3', 'wo-u-4'].filter((x) => JSON.stringify(inside).includes(x) || JSON.stringify(outside).includes(x));
  ok(leaks.length === 0 && gateOf(Object.keys(CP).every((k) => (inside.params || {})[k] === '' && (outside.params || {})[k] === '')) && rn('mnt-curl') === false && rn('mnt-curl2') === true,
    'a raw record planted with credential URLs (url / endpoint / api_url userinfo, a signed storage_url) answers none of their bytes inside the window or out — blank, never the mask of a plain field; no reveal asked for a record with no plain parameter',
    JSON.stringify({ leaks, inside: inside.params, outside: outside.params, reveal: [rn('mnt-curl'), rn('mnt-curl2')] })); }

// ── ③ INTEGRATIONS ────────────────────────────────────────────────────────────────────────────────────────────────
console.log('③ INTEGRATIONS — every registry row\'s every secret field (a company preset): at most its declared tail');
const accountBound = (row) => { try { return !!R.bindsPerAccount(row.id); } catch { return false; } };   // its secret lives on each ACCOUNT (④), not on a card
const perMachine = (row) => { try { return !!R.bindsPerMachine(row.id); } catch { return row.bindsPerMachine === true; } };   // kept per paired machine (③b)
const secretRows = R.ROWS.filter((row) => (row.fields || []).some((f) => f.secret) && !accountBound(row) && !perMachine(row));
const machineRows = R.ROWS.filter((row) => (row.fields || []).some((f) => f.secret) && perMachine(row));
const iIdx = new Map(); const iPlant = (row, f) => { const k = row.id + '.' + f.key; if (!iIdx.has(k)) iIdx.set(k, iIdx.size); return `wQ${iIdx.get(k).toString(36)}x7f3a9c1d2e8b5`; };   // opaque: no word of a field name inside
const windows = (p, n = 6) => Array.from({ length: p.length - n + 1 }, (_, i) => p.slice(i, i + n));   // every 6-window reaches past a 4-char tail
const entries = secretRows.map((row) => ({ id: row.id, key: 'wo', label: 'Write-only census', values: Object.fromEntries(row.fields.map((f) => [f.key, f.secret ? iPlant(row, f) : 'wo-plain'])) }));
const istore = STORE.create({ dataDir: path.join(ROOT, 'istore'), env: { VIBESPACE_INTEGRATIONS: JSON.stringify(entries) }, log: quiet });
let iviews = [], ilist = null;
try { ilist = istore.list(); } catch (e) { ilist = { error: e.message }; }
for (const row of secretRows) { try { iviews.push([row, istore.publicView(row.id)]); } catch (e) { iviews.push([row, { error: e.message }]); } }
const iText = JSON.stringify(ilist) + JSON.stringify(iviews.map(([, v]) => v));
const fieldsCount = secretRows.reduce((n, row) => n + row.fields.filter((f) => f.secret).length, 0);
ok(secretRows.length >= 8 && fieldsCount >= 9, `the secret fields are read from the registry (${fieldsCount} fields over ${secretRows.length} rows: ${secretRows.map((r) => r.id).join(', ')})`);
const iLeaks = secretRows.flatMap((row) => row.fields.filter((f) => f.secret).map((f) => [row, f, iPlant(row, f)])).filter(([, , p]) => windows(p).some((w) => iText.includes(w)));
ok(iLeaks.length === 0, 'list() and every publicView() carry at most a secret\'s last 4 characters (the declared mask tail) — never more', iLeaks.slice(0, 4).map(([r, f]) => `${r.id}.${f.key}`).join(', '));
const planted = iviews.filter(([row, v]) => v && v.set && row.fields.filter((f) => f.secret).every((f) => v.set[f.key] === true));
ok(planted.length === secretRows.length, `every row SAYS its planted secrets are set (\`set\`) — the census planted what it judged (${planted.length}/${secretRows.length})`, iviews.filter(([r, v]) => !planted.some(([p]) => p === r)).map(([r, v]) => `${r.id}: ${v.error || JSON.stringify(v.set)}`).join(' ; '));

console.log('③b PER-MACHINE ROWS — a machine\'s record (machineView): not even a tail');
const CAND = { user: ['wouser'], domain: [''], certFp: [Array(32).fill('ab').join(':')], auth: ['vnc', 'password', 'user-password', 'vnc-password', 'none', 'userpass'] };
const mPlant = (row, f) => `wM${row.id.length.toString(36)}${f.key.length.toString(36)}x7f3a9c1d2e8b5q`;
const mviews = [];
for (const row of machineRows) {
  const plain = row.fields.filter((f) => !f.secret), combos = plain.reduce((acc, f) => acc.flatMap((c) => (CAND[f.key] || ['wo-plain']).map((v) => ({ ...c, [f.key]: v }))), [{}]);
  let view = null, why = 'no accepted combination';
  for (const c of combos) {
    const vals = { ...c, ...Object.fromEntries(row.fields.filter((f) => f.secret).map((f) => [f.key, mPlant(row, f)])) };
    try { istore.setMachineValues(row.id, 'host-wo', vals); view = istore.machineView(row.id, 'host-wo'); break; } catch (e) { why = e.message; }
  }
  mviews.push([row, view, why]);
}
ok(machineRows.length >= 2 && verdictOf(mviews.every(([row, v]) => v && row.fields.filter((f) => f.secret).every((f) => v.set[f.key] === true))), `every per-machine row holds its planted secrets and SAYS so (${machineRows.map((r) => r.id).join(', ')})`, mviews.filter(([, v]) => !v).map(([r, , w]) => `${r.id}: ${w}`).join(' ; '));
const mText = JSON.stringify(mviews.map(([, v]) => v));
ok(gateOf(mviews.every(([, v]) => !!v)) && verdictOf(machineRows.every((row) => row.fields.filter((f) => f.secret).every((f) => !windows(mPlant(row, f), 4).some((w) => mText.includes(w))))), 'machineView carries none of a secret — not even a 4-character tail');

// ── ④ CHANNEL ACCOUNTS ────────────────────────────────────────────────────────────────────────────────────────────
console.log('④ CHANNEL ACCOUNTS — every vendor row with a client secret: an account holding a planted custom secret');
const vendorRows = R.ROWS.filter((row) => { try { const cf = R.clientFieldsOf(row); return accountBound(row) && cf && cf.secretKey && (row.fields || []).some((f) => f.key === cf.secretKey && f.secret) && fs.existsSync(path.join(REPO, 'src/channels', row.id, 'manifest.js')); } catch { return false; } });
async function plantChannels(enginePath, tag) {
  const dir = path.join(ROOT, tag); fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
  const box = secretBox(path.join(dir, '.channels-key'));
  const plants = {};
  const adapters = vendorRows.map((row) => {
    plants[row.id] = `wC${row.id.length.toString(36)}x7f3a9c1d2e8b5k`;   // opaque: no word of the JSON inside
    return { id: `acc-wo-${row.id}`, kind: row.id, label: `WO ${row.id}`, enabled: true, credentialKey: 'custom', credential: { appId: `woapp-${row.id}`, appSecretEnc: box.enc(plants[row.id]) },
      auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: false }, scan: null };
  });
  fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters }));
  const ENG = require(enginePath);
  const integrations = STORE.create({ dataDir: path.join(dir, 'istore'), env: {}, log: quiet });
  const e = ENG.create({ dataDir: dir, env: {}, serverSetting: () => undefined, broadcast: () => {}, liveSessions: () => [], integrations, log: quiet });
  const out = { answered: 0, leaks: [], said: {}, errors: [] };
  for (const row of vendorRows) {
    const id = `acc-wo-${row.id}`;
    const answers = [];
    try { const c = e.adapterConfig(id); answers.push(c); out.said[row.id] = !!(c && c.client && c.client.secretSet === true); } catch (er) { out.errors.push(`${row.id} config: ${er.message}`); }
    try { const rec = e.adapterRecords().adapters.find((x) => x.id === id); answers.push(e.adapterView(rec)); } catch (er) { out.errors.push(`${row.id} view: ${er.message}`); }
    out.answered += answers.length;
    if (windows(plants[row.id], 4).some((w) => JSON.stringify(answers).includes(w))) out.leaks.push(`${row.id}: an answer carried the custom secret (or a tail of it)`);
  }
  try { const d = JSON.stringify(e.digest({ scope: 'accounts' })); for (const [k, p] of Object.entries(plants)) if (windows(p, 4).some((w) => d.includes(w))) out.leaks.push(`the accounts digest carried ${k}'s secret (or a tail)`); out.answered++; } catch (er) { out.errors.push(`digest: ${er.message}`); }
  try { await e.stop(); } catch {}
  return out;
}
ok(vendorRows.length >= 3, `the account-bound vendor rows with a client secret are read from the registry (${vendorRows.map((r) => r.id).join(', ')})`);
const ch = await plantChannels(ENG_PATH, 'channels');
ok(ch.answered >= vendorRows.length * 2 && ch.errors.length === 0, `adapterConfig + adapterView answered for every vendor, and the digest (${ch.answered} answers)`, ch.errors.join(' ; '));
ok(ch.leaks.length === 0, 'no answer carries an account\'s custom client secret — not even a 4-character tail (only an Integrations card keeps one)', ch.leaks.join(' ; '));
ok(verdictOf(vendorRows.every((row) => ch.said[row.id])), 'adapterConfig SAYS the secret is held (client.secretSet) — the Edit dialog\'s «已保存» stands on it', JSON.stringify(ch.said));

// ── ⑤ THE ROUTES ──────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑤ THE ROUTES — a GET handler that decrypts is a named site; mounts.config( has one caller');
const files = execFileSync('git', ['ls-files', 'src', 'server.js'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter((f) => /\.(c|m)?js$/.test(f));
const DECRYPTING_GETS = { // file → why its GET handler may decrypt (it never answers the bytes)
};
const getsThatDecrypt = [];
for (const f of files) {
  const src = read(f);
  const re = /\b(?:router|app)\.get\(\s*['"`]([^'"`]+)['"`]/g; let m; const starts = [];
  while ((m = re.exec(src))) starts.push([m.index, m[1]]);
  starts.forEach(([at, route], i) => {
    const body = src.slice(at, i + 1 < starts.length ? starts[i + 1][0] : Math.min(src.length, at + 4000)).split(/\n(?:router|app)\.(?:post|put|patch|delete|use)\(/)[0];
    if (/\b(?:box|_box)?\.?_?dec\(|\.oauth(?:Token|Client)Of\(/.test(body.replace(/\/\/[^\n]*/g, ''))) getsThatDecrypt.push(`${f} GET ${route}`);
  });
}
ok(verdictOf(getsThatDecrypt.every((s) => DECRYPTING_GETS[s.split(' GET ')[0]])), `no GET handler decrypts in its own body (${getsThatDecrypt.length} found${getsThatDecrypt.length ? ': ' + getsThatDecrypt.join(', ') : ''}) — a secret reaches a page only through the checked answers above`);
const cfgSites = files.filter((f) => f !== 'src/mounts.js' && /\bmounts\.config\(/.test(read(f)));
ok(cfgSites.length === 1 && cfgSites[0] === 'src/server/mounts-plugins-wiring.js' && (read(cfgSites[0]).match(/\bmounts\.config\(/g) || []).length === 1, 'mounts.config( has ONE caller — GET /api/mounts/:id/config', cfgSites.join(', '));
const adSites = files.filter((f) => f !== 'src/server/channels-auth.js' && /\.adapterConfig\(/.test(read(f)) && !/src\/adapters\//.test(f));
ok(adSites.length === 1 && adSites[0] === 'src/routes/channels.js', 'adapterConfig( has ONE caller — GET /api/channels/adapters/:id/config', adSites.join(', '));
const SERVER_ONLY = { 'src/server/channel-api.js': 'the channel API\'s ONE fetch site — the token goes to Google, never to a page', 'src/server/channels-wiring.js': 'a channel account borrowing a storage mount\'s client (server-side)' };
const readers = files.filter((f) => f !== 'src/mounts.js' && /\.oauth(Token|Client)Of\b/.test(read(f)));
ok(readers.length > 0 && verdictOf(readers.every((f) => SERVER_ONLY[f])), `the server-only readers of a storage OAuth secret are only the named sites (${readers.join(', ')})`, readers.filter((f) => !SERVER_ONLY[f]).join(', '));

// ── ⑥ THE PAGES ───────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑥ THE PAGES — a held secret is «已保存» + «替换…», never its value');
const SM = read('src/lib/sidebar-mounts.js');
const meth = SM.slice(SM.indexOf('    async _showEditMountDialog(m) {'), SM.indexOf('    _showMintShareDialog('));
// 主开发 r11934 / r11953 (row B-ae8c, lane nl-mounts): THE STORAGE'S ID is the edit dialog's FIRST line — read only, its value m.id (the
// word the journal names a storage by: src/task-groups.js «storage <id>»), copied with the conversation properties' own control
{
  const idLineOf = (src) => {
    const at = src.indexOf("idRow.className = 'session-detail-row mount-edit-id'"), end = at > 0 ? src.indexOf('body.appendChild(idRow); }', at) : -1;
    const line = at > 0 && end > at ? src.slice(at, end + 26) : '';
    return { first: at > 0 && src.indexOf('body.appendChild(') === src.indexOf('body.appendChild(idRow)') && src.indexOf('body.appendChild(form)') > end, value: line.includes("idv.textContent = String(m.id || '')"), copies: line.includes("copyText(String(m.id || ''))"), words: line.includes("tr('Click to copy')") && line.includes("tr('Copied!')"), readOnly: !/<input|contenteditable/.test(line) };
  };
  const I = idLineOf(meth);
  ok(I.first === true && I.value === true && I.copies === true && I.words === true && I.readOnly === true, 'B-ae8c: the storage edit dialog\'s FIRST line is the storage\'s ID, read only, its value m.id, copied with the conversation properties\' control (Click to copy / Copied!)', JSON.stringify(I));
  const cut = meth.slice(0, meth.indexOf('      // 主开发 r11934 / r11953 (row B-ae8c, lane nl-mounts)')) + meth.slice(meth.indexOf('body.appendChild(idRow); }') + 27);
  const R = idLineOf(cut);
  ok(R.first === false && R.value === false, 'NEGATIVE CONTROL — the same reading of a dialog without that line finds no ID line (the reading is what holds it)', JSON.stringify(R));
}
ok(meth.length > 1000 && gateOf(/maskVaultFields\(fields, cfg\);[^\n]*\n\s*heldFields\(fields, cfg,/.test(meth)) && gateOf(/if \(opts\?\.html\) return opts\.html;/.test(meth)) && verdictOf(/wireHeld\(form\)/.test(meth)), 'the storage Edit dialog runs every field through heldFields() before it draws, draws its html and wires «替换…»');
ok(verdictOf(/const box = form\.querySelector\(`\[name="\$\{k\}"\]`\);\s*\n\s*if \(!box\) continue;/.test(meth)), 'its submit skips a field with no box (the token\'s sign-in line sends nothing)');
const hf = SM.slice(SM.indexOf('const SECRET_CELL = '), SM.indexOf('function wireHeld('));
const sets = [...hf.matchAll(/f\[3\]\s*=\s*([^;]+);/g)].map((m) => m[1].trim());
ok(hf.length > 400 && sets.length >= 2 && gateOf(sets.every((v) => v === "''")) && gateOf(/tr\('Authorized · \{provider\}'/.test(hf)) && gateOf(/tr\('Saved'\)/.test(hf)) && verdictOf(/tr\('Replace…'\)/.test(hf)), 'heldFields never prefills a secret, says «已保存» + «替换…», and the token is the «已授权 · …» line');
const cellRe = (hf.match(/const SECRET_CELL = \(k\) => \/(\^\([^)]*\)\$)\//) || [])[1];
const FIELD = cellRe ? new RegExp(cellRe) : null;
ok(!!FIELD && verdictOf(CELLS.every((c) => FIELD.test(c))), `SECRET_CELL names every sealed cell of ① (missing: ${CELLS.filter((c) => !FIELD || !FIELD.test(c)).join(', ') || 'none'})`);
// heldFields, EVALUATED from its own source (it builds strings): a parameter field is write-only because the SERVER named it in
// `secretParams` (the acceptance reader's mutant — the page's own copy of the rule ignoring params — stayed green on a text pin);
// a held parameter offers «替换…» AND «删除»; a plain parameter is left as it is
{ const hfn = (() => { try { return new Function('tr', 'escHtml', `${hf}; return heldFields;`)((x, p) => (p ? String(x).replace(/\{(\w+)\}/g, (m, k) => (k in p ? p[k] : m)) : x), (x) => String(x)); } catch (e) { return null; } })();
  const fields = [['param:passphrase', 'passphrase', 'text', 'wo-orig'], ['param:mystery', 'mystery', 'text', 'wo-orig-2'], ['param:region', 'region', 'text', 'eu'], ['secretKey', 'Secret key', 'password', 'wo-orig-3']];
  if (hfn) hfn(fields, { held: ['param:passphrase', 'secretKey'], secretParams: ['param:passphrase', 'param:mystery'] }, 'S3', false);
  const html = (i) => (fields[i][4] && fields[i][4].html) || '';
  ok(!!hfn && gateOf(/Saved/.test(html(0))) && gateOf(/mounts-held-replace/.test(html(0))) && gateOf(/mounts-held-remove/.test(html(0))) && fields[0][3] === ''
    && gateOf(/type="password"/.test(html(1))) && !/mounts-held-remove/.test(html(1)) && fields[1][3] === '' && !fields[2][4] && fields[2][3] === 'eu'
    && gateOf(/Saved/.test(html(3))) && !/mounts-held-remove/.test(html(3)),
    'heldFields (evaluated): a parameter the server named secret is write-only — a held one «已保存» + «替换…» + «删除», an unset one an empty password box; a plain parameter keeps its value; a held CELL has no «删除»', JSON.stringify(fields.map((f) => [f[0], f[3], (f[4] && f[4].html || '').slice(0, 80)]))); }
ok(gateOf(/if \(box\.dataset\.remove === '1'\) params\[k\.slice\(6\)\] = '';/.test(meth)) && verdictOf(/box\.dataset\.remove = '1';/.test(SM)),
  'a held parameter\'s «删除» sends the empty value the server deletes on (the dialog\'s «clear a parameter\'s value to remove it» stays true)');
// «撤销» (the closure's minor: a «删除» mark had no road back but closing the dialog) — wireHeld EVALUATED on a fake form: «删除»
// marks the box and shows «撤销»; «撤销» takes the mark back — «已保存» and both doors again, nothing sent
{ const at = SM.indexOf('function wireHeld('), wsrc = at < 0 ? '' : SM.slice(at, SM.indexOf('\n}\n', at) + 3);
  const lab = {}; const mk = (cls) => ({ cls, hidden: false, dataset: {}, textContent: '', value: '', focus() {}, closest(sel) { return sel === 'label' ? lab : sel === '.' + this.cls ? this : null; } });
  const remove = mk('mounts-held-remove'), replace = mk('mounts-held-replace'), undo = mk('mounts-held-undo'), state = mk('mounts-held-state'), box = mk('box');
  undo.hidden = true; box.hidden = true; state.textContent = 'Saved';
  lab.querySelector = (sel) => ({ '[name]': box, '.mounts-held-state': state, '.mounts-held-undo': undo })[sel] || null;
  lab.querySelectorAll = (sel) => (sel === '.mounts-held-replace, .mounts-held-remove' ? [replace, remove] : []);
  let handler = null; try { new Function('tr', `${wsrc}; return wireHeld;`)((x) => x)({ addEventListener: (t, f) => { handler = f; } }); } catch { /* none ⇒ red */ }
  const press = (el) => { if (handler) handler({ target: { closest: (sel) => el.closest(sel) }, preventDefault() {} }); };
  press(remove); const marked = { remove: box.dataset.remove, state: state.textContent, doors: [replace.hidden, remove.hidden], undoShown: !undo.hidden };
  press(undo); const back = { remove: box.dataset.remove, state: state.textContent, doors: [replace.hidden, remove.hidden], undoShown: !undo.hidden };
  const hf2 = SM.slice(SM.indexOf('const SECRET_CELL = '), SM.indexOf('function wireHeld('));
  ok(!!handler && marked.remove === '1' && marked.state === 'Removed when you save' && gateOf(marked.undoShown) && back.remove === undefined && back.state === 'Saved' && gateOf(back.doors.every((h) => h === false)) && !back.undoShown
    && verdictOf(/class="mounts-btn mounts-held-undo" hidden>\$\{escHtml\(tr\('Undo'\)\)\}/.test(hf2)),
    'a held parameter\'s «删除» shows «撤销», and «撤销» takes the mark back before Save — «已保存», «替换…» and «删除» again, nothing sent (wireHeld evaluated)', JSON.stringify({ marked, back })); }
ok(verdictOf(CELLS.every((c) => !new RegExp(`\\bcfg\\.${c}\\b`).test(SM))), 'no line of src/lib/sidebar-mounts.js reads cfg.<a secret cell>');
const MD = read('src/lib/mounts-dialog.js');
ok(gateOf(/const heldRow = f\.held && el\.tagName === 'INPUT' \? heldSecretRow\(el\) : null;/.test(MD)) && gateOf(/function heldSecretRow\(input\)[\s\S]{0,400}input\.value = ''; input\.hidden = true;/.test(MD)) && gateOf(/tr\('Saved'\)/.test(MD)) && verdictOf(/tr\('Replace…'\)/.test(MD)), 'the shared field renderer draws a `held` field as «已保存» + «替换…» over an EMPTY, hidden box');
const CAD = read('src/lib/channel-account-dialogs.js');
ok(!/\bclient\.appSecret\b|cfg\.client\.appSecret|c\.appSecret/.test(CAD) && (CAD.match(/held: !!(?:c\.secretSet|cfg\.client\.secretSet)/g) || []).length === 3, 'the channel dialogs never read the answer\'s secret — the custom client is {appId, held} from client.secretSet (Edit, Re-authorize, Duplicate)');

// ── ⑦ CONTROLS ────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑦ CONTROLS — the law removed, the census is RED');
const mSrc = read('src/mounts.js');
ok((mSrc.match(/return writeOnly\(out, m\);/g) || []).length === 1, 'src/mounts.js calls the storage law exactly once (config()\'s return)');
const mRed = plantMounts(MC.load('src/mounts.js', editAnchor(mSrc, 'return writeOnly(out, m);', 'return out;', "src/mounts.js"), 'no-law').MountManager, 'mounts-no-law');
ok(mRed.leaks.length >= 10, `a mounts.js without it answers the planted bytes (${mRed.leaks.length} leaks) ⇒ ① red`);
const aSrc = read('src/server/channels-auth.js');
const NEEDLE = 'client = { appId: String(rec.credential.appId || \'\'), secretSet: !!rec.credential.appSecretEnc, undecryptable };';
ok(aSrc.split(NEEDLE).length === 2, 'channels-auth.js answers the custom client as {appId, secretSet, undecryptable} exactly once');
const authMut = MC.write('src/server/channels-auth.js', editAnchor(aSrc, NEEDLE, "client = { appId: String(rec.credential.appId || ''), appSecret: box.dec(rec.credential.appSecretEnc), undecryptable };", "src/server/channels-auth.js"), 'no-law');
const engMut = MC.write('src/server/channels-engine.js', read('src/server/channels-engine.js').replace("require('./channels-auth.js')", `require(${JSON.stringify(authMut)})`), 'no-law');
const cRed = await plantChannels(engMut, 'channels-no-law');
ok(cRed.leaks.length >= vendorRows.length, `a channels-auth.js answering the secret is caught (${cRed.leaks.length} leaks) ⇒ ④ red`, cRed.errors.join(' ; '));
const iSrc = read('src/server/integration-store.js');
const MASK_LINE = 'if (f.secret) masked[f.key] = set[f.key] ? R.maskValue(v) : null;';
ok(iSrc.split(MASK_LINE).length === 2, 'integration-store.js masks a card\'s secret through R.maskValue exactly once (publicView)');
const StoreMut = MC.load('src/server/integration-store.js', editAnchor(iSrc, MASK_LINE, 'if (f.secret) masked[f.key] = set[f.key] ? String(v) : null;', "src/server/integration-store.js"), 'no-law');
const redStore = StoreMut.create({ dataDir: path.join(ROOT, 'istore-no-law'), env: { VIBESPACE_INTEGRATIONS: JSON.stringify(entries) }, log: quiet });
const redText = JSON.stringify(secretRows.map((row) => { try { return redStore.publicView(row.id); } catch (e) { return e.message; } }));
const redI = secretRows.flatMap((row) => row.fields.filter((f) => f.secret).map((f) => iPlant(row, f))).filter((p) => windows(p).some((w) => redText.includes(w)));
ok(redI.length >= 8, `an integration store answering a secret whole is caught (${redI.length} leaks) ⇒ ③ red`);
const eSrc = read('src/server/channels-engine.js');
const VIEW_LINE = "return { appId: String(rec.credential.appId || ''), secretSet: !!rec.credential.appSecretEnc, undecryptable };";
ok(eSrc.split(VIEW_LINE).length === 2, 'channels-engine.js answers an account\'s own client as {appId, secretSet, undecryptable} exactly once (customClientView)');
const engTail = MC.write('src/server/channels-engine.js', editAnchor(eSrc, VIEW_LINE, "return { appId: String(rec.credential.appId || ''), secretSet: !!rec.credential.appSecretEnc, secretMasked: R.maskValue(box.dec(rec.credential.appSecretEnc)), undecryptable };", "src/server/channels-engine.js"), 'tail');
const tRed = await plantChannels(engTail, 'channels-tail');
ok(tRed.leaks.length >= vendorRows.length, `a channels-engine.js whose account view carries the mask tail is caught (${tRed.leaks.length} leaks) ⇒ ④ red on a TAIL`, tRed.errors.join(' ; '));
for (const row of copiesCensus(MC.files, MC.dir, REPO, { minCopies: 5 })) ok(verdictOf(row.pass), row.name, row.detail);

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
