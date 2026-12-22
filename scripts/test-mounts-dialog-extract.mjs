#!/usr/bin/env node
// THE D1 EXTRACTION IS PIXEL-IDENTICAL (docs/design-integrations-per-account.zh.md
// §6 D1 / §8.1 #12; lane integrations chunk 1). `_mountsDialog`, `oauthLinkRow`,
// `_wireOAuthConnect` and the throwing fetch wrapper moved out of
// src/lib/sidebar-mounts.js into src/lib/mounts-dialog.js so the channel
// account dialogs can use the SAME component. The owner's rule for the move:
// the storage side must render exactly as before.
//
// §0 provenance — scripts/fixtures/mounts-dialog-baseline/baseline.js holds
//    the four pre-extraction blocks BYTE FOR BYTE; proved against the git
//    object of 348aa226 (2.369.160) when the history is present, else SKIP
//    with evidence (a shallow CI clone has no parent commit)
// §1 headless chrome, file:// bundles, no server: the REAL storage dialogs
//    (Connect storage × drive / gmail-custom / onedrive consent in flight /
//    s3 advanced open; New submount; Import share link; chunk 3: Re-authorize
//    a Drive mount with its consent in flight) rendered twice — the
//    REAL mixin (A, through the shared module) and the same mixin with the
//    baseline blocks installed over it (B) — then compared: the dialog's
//    outerHTML identical AND the two screenshots identical PIXEL BY PIXEL
//    (decoded RGBA, not the PNG bytes)
// §2 the control: C = B with ONE character changed in the submit label (the
//    re-authorize dialog: in the provider's name) must
//    differ by pixels — proves the comparator can fail
// §3 edit-unsaved (lane dialog-unsaved-guard): the Edit dialog closing with a changed field ASKS (the shell's own flag)
// §3 D2 (chunk 4a): the storage Edit dialog — switching a Drive / Gmail
//    record's OAuth client IS a re-authorization. Save stores the other
//    fields, Re-authorize opens under the NEW client (its start carries the
//    new client, never `mountId`), the minted token lands WITH it; an
//    unchanged client is a plain save; a custom id without its secret is
//    refused inline. The CONTROL is a patched copy of sidebar-mounts.js with
//    the decision neutered (the pre-D2 silent save) — it must still PATCH the
//    new client beside the old token, and it must draw the Edit dialog
//    identically (D2 changes what Save does, not what Edit draws). The switch
//    dialog's skeleton equals the plain re-authorize dialog's. Screenshots:
//    MDLG_SHOT_DIR=<dir>.
// §4 主开发 r15291 (2): Connect storage × Google Drive by what the instance holds (no preset · one · one named default · several, none
//    default): the shared Google client last, and no choice where the hub takes a preset all the same (r15309 (5)); the own client first and
//    chosen where there is no preset; its two fields empty ⇒ the sign-in button and Connect refuse by name, nothing is asked. THE ROW of a
//    storage on that client: one quiet line. PICTURES of the row and of the dialog without a preset, in English, Chinese and Japanese:
//    VS_UI_SHOTS_DIR/test-mounts-dialog-extract (the kit's --shots), else MDLG_SHOT_DIR.
//
//   node scripts/test-mounts-dialog-extract.mjs      (SKIPs without chrome)
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { scratch, freePort, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 4 (主开发 r11298, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 4 (主开发 r11298, lane bl-ci): the start's own temp folder
// B-1279 slice 4 (主开发 r11298, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-mounts-dialog-extract'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const BASE_SHA = '348aa226';
const FIXTURE = path.join(REPO, 'scripts/fixtures/mounts-dialog-baseline/baseline.js');
let pass = 0, fail = 0, skip = 0;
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── §0 provenance ──
console.log('§0 the baseline fixture is the pre-extraction code, byte for byte');
const fixture = fs.readFileSync(FIXTURE, 'utf-8');
const region = (name) => { const m = new RegExp(`// BEGIN verbatim ${name}\\n([\\s\\S]*?)\\n// END verbatim ${name}`).exec(fixture); return m ? m[1] : null; };
const NAMES = [
  // name, the first line of the block in the old file, the block's last line
  ['oauthLinkRow', 'function oauthLinkRow(url) {', '}'],
  ['api', 'async function api(url, opts = {}) {', '}'],
  ['_mountsDialog', '    _mountsDialog(title, fields, submitLabel, onSubmit, opts = {}) {', '    },'],
  ['_wireOAuthConnect', '    _wireOAuthConnect(ctx, { tokenKey, backend, label, clientIdKey, clientSecretKey }) {', '    },'],
  // chunk 3: the storage re-authorize dialog's shape moved into the module (`reauthDialog`)
  ['_showDriveReauthDialog', '    _showDriveReauthDialog(m) {', '    },'],
];
for (const [n] of NAMES) ok(!!region(n), `the fixture carries the ${n} region`);
let blob = null;
try { blob = execFileSync('git', ['show', `${BASE_SHA}:src/lib/sidebar-mounts.js`], { cwd: REPO, env: gitEnvFrom(process.env), stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).toString(); } catch {}
if (!blob) { skip++; console.log(`  - SKIP provenance: ${BASE_SHA} is not in this clone (git show failed — a shallow checkout); the pixel legs below still run`); }
else {
  const lines = blob.split('\n');
  for (const [n, first, last] of NAMES) {
    const i = lines.indexOf(first);
    const j = i < 0 ? -1 : lines.indexOf(last, i + 1);
    const orig = i < 0 || j < 0 ? null : lines.slice(i, j + 1).join('\n');
    ok(orig !== null && orig === region(n), `${n} in the fixture === ${BASE_SHA}:src/lib/sidebar-mounts.js (${orig ? orig.split('\n').length : 0} lines)`,
      orig === null ? 'the block was not found in the git object' : 'the fixture drifted from the original');
  }
}

// ── §1 chrome ──
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP §1–§2: no chrome/chromium'); console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass}${skip ? `, ${skip} skipped` : ''})`); process.exit(fail ? 1 : 0); }

const D = scratch('mdlg-extract');
const PROFILE = scratch('mdlg-extract-chrome');
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
let chrome = null;
const cleanup = () => { try { chrome?.kill('SIGKILL'); } catch {} try { fs.rmSync(D, { recursive: true, force: true }); } catch {} try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

const entry = path.join(D, 'entry.js');
fs.writeFileSync(entry, `
import { installSidebarMounts } from ${JSON.stringify(path.join(REPO, 'src/lib/sidebar-mounts.js'))};
import { installBaseline } from ${JSON.stringify(FIXTURE)};
const [variant, scenario] = (location.hash.slice(1) || 'A:connect-drive').split(':');
// the instance's presets, by scenario (r15291 (2)): §1's Connect dialogs hold ONE — the pre-extraction blocks draw a hint as one line, and
// several presets now say two; §3's Edit dialogs hold two (a switch between them); §4 names its own state
const P = (...l) => l.map(([key, label]) => ({ key, label })), ACME = ['acme', 'Acme Workspace'], LAB = ['lab', 'Research Lab'];
const PRESETS = { 'google-none': [], 'google-one': P(ACME), 'google-default': P(ACME, ['default', 'Company']), 'google-several': P(ACME, LAB) }[scenario.split('~')[0]] || (scenario.startsWith('edit-') ? P(ACME, LAB) : P(ACME));
const J = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } });
// chunk 4 (D2): the stub RECORDS every call (url, method, parsed body) and
// serves the two Edit dialogs' decrypted configs; a consent "lands" when the
// scenario sets window.__statusToken (the dialog's own 1.5 s status poll reads it)
window.__calls = [];
const CFG = {
  m1: { id: 'm1', name: 'team-drive', type: 'drive', clientPreset: 'acme', clientId: null, clientSecret: '', token: '{"access_token":"OLD"}', driveFolder: '', driveMode: null, teamDriveId: null, rootFolderId: null, customPath: null },
  g1: { id: 'g1', name: 'inbox', type: 'gmail', clientPreset: 'acme', clientId: null, clientSecret: '', token: '{"refresh_token":"OLD"}', syncCount: 200, labelIds: 'INBOX', query: '', groupBy: 'label-month', customPath: null },
};
window.fetch = async (url, opts = {}) => {
  const u = String(url);
  let body = null; try { body = opts.body ? JSON.parse(opts.body) : null; } catch {}
  window.__calls.push({ url: u, method: opts.method || 'GET', body });
  if (u.includes('/api/mounts/drive-defaults')) return J({ presets: PRESETS });
  if (u.includes('/gdrive-auth/start') || u.includes('/gmail-auth/start')) return J({ url: 'https://login.example.test/oauth2/authorize?client_id=vs-test&state=s-1234&redirect_uri=http%3A%2F%2F127.0.0.1%3A53682%2F' });
  if (u.includes('/gdrive-auth/status')) return J(window.__statusToken ? { active: false, token: window.__statusToken } : { running: true });
  if (u.includes('/gmail-auth/status')) return J(window.__statusToken ? { running: false, token: window.__statusToken } : { running: true });
  for (const k of ['m1', 'g1']) if (u.endsWith('/api/mounts/' + k + '/config')) return J(CFG[k]);
  return J({});
};
window.open = () => null; // "popup blocked" — the cross-browser link row + paste-back render
// lane dc-mount-client: the dialogs render from the providers' client cells (GET /api/mounts providers) — the REAL rows
function S() { this._mountsData = { providers: ${JSON.stringify(require(path.join(REPO, 'src/mount-providers/index.js')).clientRows())} }; this._hostsData = { hosts: [{ id: 'h1', name: 'Build box', host: 'build.example.test', user: 'dev', port: 22 }] }; }
installSidebarMounts(S);
S.prototype._renderMounts = () => {};
if (variant !== 'A') installBaseline(S);
if (variant === 'C') { const orig = S.prototype._mountsDialog; S.prototype._mountsDialog = function (title, fields, submitLabel, ...rest) { return orig.call(this, title, fields, submitLabel + '.', ...rest); }; }
// the re-authorize dialog has no submit label: its control changes ONE character of the provider's name
if (variant === 'C') { const origP = S.prototype._oauthProviderNames; S.prototype._oauthProviderNames = function (m) { const p = origP.call(this, m); return { ...p, signin: p.signin + '.' }; }; }
const s = new S();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const setSel = (key, v) => { const el = s._lastMountsDialog.inputs[key]; el.value = v; el.dispatchEvent(new Event('change')); };
(async () => {
  try {
    if (scenario.startsWith('connect-')) {
      await s._showAddMountDialog();
      if (scenario === 'connect-drive') setSel('type', 'drive');
      if (scenario === 'connect-gmail-custom') { setSel('type', 'gmail'); setSel('gmailClientChoice', 'custom'); }
      if (scenario === 'connect-onedrive-consent') {
        setSel('type', 'onedrive');
        await sleep(30); // the block's visibility follows its token field through a MutationObserver
        const wraps = [...document.querySelectorAll('.dialog-overlay .mounts-drive-connect')].filter((w) => w.style.display !== 'none');
        wraps.find((w) => /OneDrive/.test(w.querySelector('button').textContent)).querySelector('button').click();
        for (let i = 0; i < 50 && !document.querySelector('.dialog-overlay .mounts-oauth-link'); i++) await sleep(20);
      }
      if (scenario === 'connect-s3-advanced') { setSel('type', 's3'); document.querySelector('.dialog-overlay details.mounts-advanced').open = true; }
    }
    // §4 (r15291 (2)): the storage's row — on the shared client, and after it has another
    let google = null;
    if (scenario.startsWith('google-row')) {
      const box = document.createElement('div'); box.className = 'mounts-panel'; box.style.cssText = 'position:absolute;left:0;top:0;width:340px;padding:10px;background:var(--bg-secondary);'; document.body.appendChild(box);
      const M = { id: 'm1', name: 'team-drive', type: 'drive', mode: 'rw', path: '/mnt/team-drive', source: 'Google Drive', mounted: true, childCount: 0 };
      const on = s._buildMountRow({ ...M, sharedClient: 'none' }), off = s._buildMountRow(M); box.append(on); if (scenario === 'google-row') box.append(off);
      const line = on.querySelector('.mounts-sharedclient'), probe = document.createElement('span'); probe.style.color = 'var(--text-secondary)'; box.appendChild(probe);
      google = { text: line ? line.textContent : '', title: line ? line.title : '', quiet: !!line && getComputedStyle(line).color === getComputedStyle(probe).color, wide: line ? line.scrollWidth <= line.clientWidth + 1 : false, off: off.querySelectorAll('.mounts-sharedclient').length, badges: on.querySelectorAll('.mounts-badge').length }; probe.remove();
    }
    // Google Drive picked; what the client list holds; then, where the own client is chosen, both doors with its fields empty
    if (scenario.startsWith('google-') && !scenario.startsWith('google-row')) {
      await s._showAddMountDialog(); setSel('type', 'drive'); await sleep(30);
      const ctx = s._lastMountsDialog, sel = ctx.inputs.clientChoice, seen = (el) => !!el && el.offsetParent !== null, hints = () => [...document.querySelectorAll('.dialog-overlay .mounts-field-hint')].filter(seen).map((x) => x.textContent);
      google = { order: [...sel.options].map((o) => o.value || 'shared'), names: [...sel.options].map((o) => o.textContent), value: sel.value || 'shared', idSeen: seen(ctx.inputs.clientId), secretSeen: seen(ctx.inputs.clientSecret), hints: hints() };
      if (scenario === 'google-none') {
        const n0 = window.__calls.length, asked = () => window.__calls.slice(n0).filter((c) => c.url.endsWith('-auth/start') || (c.method === 'POST' && c.url.endsWith('/api/mounts'))).length;
        const wrap = [...document.querySelectorAll('.dialog-overlay .mounts-drive-connect')].find((w) => w.style.display !== 'none'), btn = wrap.querySelector('button');
        btn.click(); await sleep(50); google.pressed = { said: wrap.querySelector('.mounts-field-hint').textContent, again: !btn.disabled, asked: asked() };
        ctx.inputs.token.value = '{"access_token":"T"}'; const go = document.querySelector('.dialog-overlay .dialog-actions .btn-create');
        go.click(); await sleep(50); google.submitted = { said: document.querySelector('.dialog-overlay .cfg-err').textContent, open: seen(sel), asked: asked() };
        ctx.inputs.clientId.value = 'cid.apps.example.test'; ctx.inputs.clientSecret.value = 'sec'; btn.click();
        for (let i = 0; i < 50 && !asked(); i++) await sleep(20);
        const st = window.__calls.slice(n0).find((c) => c.url.endsWith('-auth/start')); google.withBoth = st ? st.body : null;
      }
      if (scenario.endsWith('~draw')) sel.scrollIntoView({ block: 'center' });
    }
    if (scenario === 'add-child-drive') s._showAddChildDialog({ id: 'c1', name: 'team-drive', type: 'drive' });
    if (scenario === 'import-share') s._showImportShareDialog();
    if (scenario === 'reauth-drive') {
      // the consent in flight: the sign-in button pressed ⇒ the link row + the paste-back box
      s._showDriveReauthDialog({ id: 'm1', name: 'team-drive', type: 'drive' });
      document.querySelector('#mount-reauth-dialog .mounts-btn-primary').click();
      for (let i = 0; i < 50 && !document.querySelector('#mount-reauth-dialog .mounts-oauth-link'); i++) await sleep(20);
    }
    // chunk 4 — D2: the storage Edit dialog; switching the OAuth client IS a re-authorization
    let after = null;
    if (scenario.startsWith('edit-')) {
      const isG = scenario.includes('gmail');
      await s._showEditMountDialog(isG ? { id: 'g1', name: 'inbox', type: 'gmail', path: '/mnt/inbox' } : { id: 'm1', name: 'team-drive', type: 'drive', path: '/mnt/team-drive' });
      const f = document.querySelector('#mount-edit-dialog form');
      const set = (k, v) => { const el = f.querySelector('[name="' + k + '"]'); el.value = v; el.dispatchEvent(new Event('change')); };
      if (scenario === 'edit-unsaved') {
        // lane dialog-unsaved-guard: the shell's OWN flag (a change event bubbling in the form) — a clean ✕ closes; a field
        // changed + ✕ ⇒ the in-place sheet; Discard closes and writes nothing
        const n0 = window.__calls.length;
        document.querySelector('#mount-edit-dialog .dialog-close').click();
        const cleanClosed = !document.getElementById('mount-edit-dialog');
        await s._showEditMountDialog({ id: 'm1', name: 'team-drive', type: 'drive', path: '/mnt/team-drive' });
        const box = document.querySelector('#mount-edit-dialog form [name="driveFolder"]');
        box.value = 'Docs3'; box.dispatchEvent(new Event('change', { bubbles: true }));
        document.querySelector('#mount-edit-dialog .dialog-close').click();
        const sheet = document.querySelector('#mount-edit-dialog .dialog-unsaved');
        const words = sheet ? [...sheet.querySelectorAll('button')].map((x) => x.textContent) : [];
        if (sheet) sheet.querySelector('.dialog-unsaved-discard').click();
        after = { cleanClosed, sheet: !!sheet, words, gone: !document.getElementById('mount-edit-dialog'), saveCalls: window.__calls.slice(n0) };
      } else if (scenario !== 'edit-drive-draw') {
        if (scenario === 'edit-switch-drive' || scenario === 'edit-switch-drive-inflight' || scenario === 'edit-switch-gmail') set('clientPreset', 'lab');
        if (scenario === 'edit-switch-drive-custom') { set('clientPreset', ''); set('clientId', 'cid-9.apps.example.test'); set('clientSecret', 'sec-9'); }
        if (scenario === 'edit-custom-nosecret') { set('clientPreset', ''); set('clientId', 'cid-9.apps.example.test'); }
        if (isG) set('query', 'is:starred'); else set('driveFolder', 'Docs2');
        const n0 = window.__calls.length;
        f.requestSubmit();
        for (let i = 0; i < 100 && document.getElementById('mount-edit-dialog') && !document.querySelector('#mount-edit-dialog .cfg-err')?.textContent; i++) await sleep(20);
        await sleep(100);
        const rd = document.getElementById('mount-reauth-dialog');
        after = { reauth: !!rd, editOpen: !!document.getElementById('mount-edit-dialog'), editErr: document.querySelector('#mount-edit-dialog .cfg-err')?.textContent || '', saveCalls: window.__calls.slice(n0), reauthHtml: null };
        if (rd) {
          rd.querySelector('.mounts-btn-primary').click();
          for (let i = 0; i < 50 && !rd.querySelector('.mounts-oauth-link'); i++) await sleep(20);
          after.reauthHtml = rd.outerHTML;
          if (scenario === 'edit-switch-drive-inflight') await sleep(100); // the consent stays in flight (the screenshot)
          else window.__statusToken = '{"access_token":"NEW"}';
          const landed = () => window.__calls.some((c) => c.url.endsWith('/drive-token') || (c.method === 'PATCH' && c.body && c.body.token));
          for (let i = 0; i < 200 && !landed(); i++) await sleep(20);
          await sleep(50);
        }
      }
    }
    await sleep(150);
    // lane path-field: a path input is THE path field now (src/lib/path-field.js — a deliberate change at every door, the
    // storage dialogs' too); both variants draw each one as ONE canonical box before the compare (A's field, B's old
    // wrap + list), and count them — the same rows hold one; the rest of the dialog stays identical
    let pathInputs = 0;
    window.__pathFieldSeen = !!document.querySelector('.path-field .pf-row input');
    for (const n of [...document.querySelectorAll('.path-field, div:has(> .path-autocomplete)')]) {
      const inp = n.querySelector('input'); const box = document.createElement('div');
      box.className = 'canon-path'; box.style.cssText = 'height:30px;border:1px solid #888;'; box.textContent = inp ? (inp.value || inp.placeholder) : '';
      n.replaceWith(box); pathInputs++;
    }
    window.__pathInputs = pathInputs;
    // lane ui-language (the walk's machines-16: «the key dialog had no way out but its ✕»): EVERY form of the shared component names
    // its Cancel — the ✕'s own door, before the submit (src/lib/mounts-dialog.js). The pre-extraction blocks stay byte for byte (§0);
    // the twin is RESTATED here, the one deliberate change drawn into it the way the product draws it — looked at side by side
    // before (ui-language/evidence/mirror403/mdlg: in all six the only difference was this button, ~67 × 26 px; re-authorize none)
    window.__cancelAdded = false;
    if (variant !== 'A') {
      const ov = document.getElementById('mounts-dialog-overlay'), acts = ov && ov.querySelector('.dialog-actions'), sub = acts && acts.querySelector('.btn-create');
      if (sub && !acts.querySelector('.btn-cancel')) { const c = document.createElement('button'); c.type = 'button'; c.className = 'btn-cancel'; c.textContent = 'Cancel'; sub.before(c); window.__cancelAdded = true; }
    }
    const dlg = scenario === 'edit-switch-drive-inflight' ? document.getElementById('mount-reauth-dialog')
      : scenario.startsWith('edit-') ? document.getElementById('mount-edit-dialog') : (document.querySelector('body > .dialog-overlay') || document.getElementById('mount-reauth-dialog'));
    // (lane dialog-yield r3: every storage form names its OWN id now — Connect storage 'mount-add-dialog', New submount
    // 'mount-submount-dialog', Import share link 'share-import-dialog' — where the pre-extraction blocks used the shared
    // 'mounts-dialog-overlay'; the root's id is the caller's, not what the dialog DRAWS: it is set aside before the compare)
    const html = dlg ? dlg.outerHTML.replace(' id="' + dlg.id + '"', ' id="(set by the caller)"') : null;
    window.__state = { html, after, google, calls: window.__calls, pathInputs: window.__pathInputs, fieldDrawn: !!window.__pathFieldSeen };
  } catch (e) { window.__state = { error: e.message + ' | ' + e.stack }; }
})();
`);
try { execFileSync(path.join(REPO, 'node_modules/.bin/esbuild'), [entry, '--bundle', `--outfile=${path.join(D, 'b.js')}`,
  '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css', '--log-level=error'], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] }); }
catch (e) { ok(false, 'the throwaway bundle builds (run `npm run build` once in a fresh worktree — src/lib/build-version.js is generated)', String(e.stderr || e.message).slice(0, 600)); process.exit(1); }
fs.writeFileSync(path.join(D, 't.html'), '<!doctype html><html data-theme="dark"><head><meta charset="utf-8">'
  + `<link rel="stylesheet" href="file://${path.join(REPO, 'public/style.css')}"></head>`
  + `<body><script src="file://${path.join(D, 'b.js')}"></script></body></html>`);
// §3's CONTROL (chunk 4, D2): a patched copy of sidebar-mounts.js with the
// client-switch decision neutered — the pre-D2 silent save. The legs below
// must tell the two apart, and the copy must draw the Edit dialog exactly as
// the real file does (D2 changes what Save DOES, not what Edit DRAWS).
const D2_MARKER = 'const sw = patch.token === undefined ? this._mountClientSwitch(';
const smSrc = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf-8');
const d2MarkerFound = smSrc.includes(D2_MARKER);
ok(verdictOf(d2MarkerFound), '§3 the D2 decision is where the control neuters it (sidebar-mounts.js carries the marker)');
const oldCopy = path.join(D, 'sidebar-mounts.old.js');
fs.writeFileSync(oldCopy, editAnchor(smSrc, D2_MARKER, 'const sw = false ? this._mountClientSwitch(', "src/lib/sidebar-mounts.js")
  .replace(/from '\.\/([^']+)'/g, (m0, f) => `from ${JSON.stringify(path.join(REPO, 'src/lib', f))}`)
  .replace(/from '\.\.\/([^']+)'/g, (m0, f) => `from ${JSON.stringify(path.join(REPO, 'src', f))}`));
const entryOld = path.join(D, 'entry-old.js');
fs.writeFileSync(entryOld, fs.readFileSync(entry, 'utf-8').replace(JSON.stringify(path.join(REPO, 'src/lib/sidebar-mounts.js')), JSON.stringify(oldCopy)));
try { execFileSync(path.join(REPO, 'node_modules/.bin/esbuild'), [entryOld, '--bundle', `--outfile=${path.join(D, 'b-old.js')}`,
  '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css', '--log-level=error'], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] }); }
catch (e) { ok(false, 'the control bundle builds', String(e.stderr || e.message).slice(0, 600)); process.exit(1); }
fs.writeFileSync(path.join(D, 't-old.html'), fs.readFileSync(path.join(D, 't.html'), 'utf-8').replace(path.join(D, 'b.js'), path.join(D, 'b-old.js')));

const CDP_PORT = await freePort();
// B-1279 slice 4 (主开发 r11298, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox',
  '--disable-dev-shm-usage', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=900,1400',
  '--allow-file-access-from-files', `--user-data-dir=${PROFILE}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 60, everyMs: 250 }); // B-fcae: the one waiter (a miss always waits)
if (!target) { ok(false, 'chrome answered on its debugging port'); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 256 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result.value; };
await cdp('Page.enable');
// the §47 idiom (no app boots here — the page is a bare bundle — but one rule for every chrome suite)
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
await cdp('Emulation.setDeviceMetricsOverride', { width: 900, height: 1400, deviceScaleFactor: 1, mobile: false });

// minimal PNG decoder (8-bit RGB/RGBA, non-interlaced — what Chrome writes)
function decodePng(buf) {
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p); const type = buf.toString('ascii', p + 4, p + 8); const data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; if (data[8] !== 8 || data[12] !== 0) throw new Error('unsupported png'); }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0; if (!bpp) throw new Error('png colour type ' + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat)); const stride = w * bpp; const out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0; const b = y ? out[(y - 1) * stride + x] : 0; const c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      let v = src[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[y * stride + x] = v & 255;
    }
  }
  return { w, h, bpp, px: out };
}
const diffPixels = (a, b) => {
  if (a.w !== b.w || a.h !== b.h || a.bpp !== b.bpp) return Infinity;
  let n = 0; for (let i = 0; i < a.px.length; i += a.bpp) { for (let k = 0; k < a.bpp; k++) if (a.px[i + k] !== b.px[i + k]) { n++; break; } }
  return n;
};
const render = async (variant, scenario, clip = null) => {
  // variant O = the §3 control bundle (the patched copy); it runs the A path of the entry
  await cdp('Page.navigate', { url: variant === 'O' ? `file://${path.join(D, 't-old.html')}#A:${scenario}` : `file://${path.join(D, 't.html')}#${variant}:${scenario}` });
  // a hash-only change would not reload; navigate via about:blank between shots
  let st = null;
  for (let i = 0; i < 100 && !st; i++) { await sleep(50); st = await evalJs('window.__state || null'); }
  const shot = await cdp('Page.captureScreenshot', { format: 'png', ...(clip ? { clip } : {}) });
  await cdp('Page.navigate', { url: 'about:blank' }); await sleep(50);
  return { st, png: Buffer.from(shot.data, 'base64') };
};

const SCENARIOS = ['connect-drive', 'connect-gmail-custom', 'connect-onedrive-consent', 'connect-s3-advanced', 'add-child-drive', 'import-share', 'reauth-drive'];
console.log('\n§1 the real storage dialogs, through the shared module (A) vs the pre-extraction blocks (B)');
const keep = path.join(D, 'shots'); fs.mkdirSync(keep, { recursive: true });
for (const sc of SCENARIOS) {
  const A = await render('A', sc), B = await render('B', sc), C = await render('C', sc);
  const good = A.st && A.st.html && B.st && B.st.html;
  ok(!!good, `${sc}: both variants rendered the dialog`, JSON.stringify({ A: A.st && (A.st.error || !!A.st.html), B: B.st && (B.st.error || !!B.st.html) }).slice(0, 400));
  if (!good) continue;
  if (sc === 'reauth-drive') ok(gateOf(A.st.html.includes('mounts-oauth-link')) && gateOf(A.st.html.includes('127.0.0.1:53682')) && verdictOf(A.st.html.includes('Sign in with Google')), `${sc}: the re-authorize consent is in flight — the sign-in button, the cross-browser link row and the paste-back box are drawn`);
  if (sc === 'connect-onedrive-consent') ok(gateOf(A.st.html.includes('mounts-oauth-link')) && verdictOf(A.st.html.includes('127.0.0.1:53682')), `${sc}: the consent is in flight — the cross-browser link row and the paste-back box are drawn`);
  // B-b589 (主开发 r6115, law 9): the OAuth paste-back box (mounts-dialog.js pasteBack) now wears the «not a sign-in» marks — its
  // change commits only what a person put there. The pre-extraction blocks never had them: the two sides are compared with those
  // marks taken out of BOTH, and the box (only it) is pinned to have gained them (one data-1p-ignore more in A than in B where drawn)
  const B589_MARK = / (?:autocomplete="off"|autocapitalize="off"|autocorrect="off"|data-lpignore="true"|data-1p-ignore="true"|data-bwignore="true"|data-form-type="other")/g;
  const unmark = (h) => h.replace(B589_MARK, '');
  const gained = (A.st.html.match(/ data-1p-ignore="true"/g) || []).length - (B.st.html.match(/ data-1p-ignore="true"/g) || []).length;
  ok(gained === (sc === 'connect-onedrive-consent' || sc === 'reauth-drive' ? 1 : 0), `${sc}: B-b589 — the paste-back box, and nothing else, gained the «not a sign-in» marks (${gained})`);
  ok(unmark(A.st.html) === unmark(B.st.html), `${sc}: the dialog's outerHTML is identical, the B-b589 marks aside (${A.st.html.length} chars)`);
  if (sc === 'connect-s3-advanced') ok(A.st.pathInputs >= 1 && A.st.pathInputs === B.st.pathInputs && verdictOf(A.st.fieldDrawn), `${sc}: lane path-field — the advanced «Where to put it» row is THE path field in A, the old completion in B (${A.st.pathInputs} / ${B.st.pathInputs} path inputs)`);
  const pa = decodePng(A.png), pb = decodePng(B.png), pc = decodePng(C.png);
  const dAB = diffPixels(pa, pb), dAC = diffPixels(pa, pc);
  if (dAB) { fs.writeFileSync(path.join(keep, `${sc}.A.png`), A.png); fs.writeFileSync(path.join(keep, `${sc}.B.png`), B.png); }
  ok(dAB === 0, `${sc}: A and B are identical pixel by pixel (${pa.w}×${pa.h}, ${dAB} differing pixels)`);
  ok(dAC > 0 && dAC !== Infinity, `§2 control ${sc}: one character changed in the submit label ⇒ ${dAC} differing pixels`);
}
// ── §3 D2 (chunk 4): switching the OAuth client of a storage record IS a
// re-authorization — Save stores the other fields, then opens Re-authorize
// under the NEW client; the token minted there lands WITH the client. ──
console.log('\n§3 D2 — the storage Edit dialog: switching the OAuth client opens Re-authorize');
{
  const call = (st, re, method) => (st?.calls || []).filter((c) => re.test(c.url) && (!method || c.method === method));
  const saveCall = (af, re, method) => (af?.saveCalls || []).filter((c) => re.test(c.url) && (!method || c.method === method));
  // the Edit dialog draws the same before and after D2 (the control copy differs only in what Save does)
  const dA = await render('A', 'edit-drive-draw'), dO = await render('O', 'edit-drive-draw');
  ok(!!(dA.st?.html && dO.st?.html), 'edit-drive-draw: the storage Edit dialog rendered (real + control copy)', JSON.stringify({ A: dA.st?.error, O: dO.st?.error }).slice(0, 300));
  if (dA.st?.html && dO.st?.html) {
    ok(dA.st.html === dO.st.html && verdictOf(/Preset: Research Lab/.test(dA.st.html)), `edit-drive-draw: the Edit dialog's outerHTML is identical to the control's (${dA.st.html.length} chars) — D2 draws nothing new`);
    const dd = diffPixels(decodePng(dA.png), decodePng(dO.png));
    ok(dd === 0, `edit-drive-draw: …and pixel-identical (${dd} differing pixels)`);
  }
  const sw = await render('A', 'edit-switch-drive');
  const af = sw.st?.after;
  ok(!!af, 'edit-switch-drive: the dialog saved', JSON.stringify(sw.st?.error || null));
  const p1 = saveCall(af, /\/api\/mounts\/m1$/, 'PATCH');
  ok(p1.length === 1 && p1[0].body.driveFolder === 'Docs2' && !('clientPreset' in p1[0].body) && !('token' in p1[0].body),
    'edit-switch-drive: Save stores the NON-client fields only (driveFolder), never the new client beside the old token', JSON.stringify(p1));
  ok(af?.reauth === true && af?.editOpen === false, 'edit-switch-drive: …then the Edit dialog closes and Re-authorize opens', JSON.stringify({ reauth: af?.reauth, editOpen: af?.editOpen }));
  ok(gateOf(/Preset: Research Lab/.test(af?.reauthHtml || '')) && gateOf(/mounts-oauth-link/.test(af?.reauthHtml || '')) && verdictOf(/Sign in with Google/.test(af?.reauthHtml || '')),
    'edit-switch-drive: the re-authorize dialog names the NEW client, and its consent is the storage block (Sign in with Google, the cross-browser link row)');
  const st1 = call(sw.st, /\/gdrive-auth\/start$/, 'POST');
  ok(st1.length === 1 && st1[0].body.clientPreset === 'lab' && !st1[0].body.mountId,
    'edit-switch-drive: the consent starts under the NEW client ({clientPreset:"lab"}, not the record\'s own via mountId)', JSON.stringify(st1));
  const fin1 = call(sw.st, /\/api\/mounts\/m1\/drive-token$/, 'POST');
  ok(fin1.length === 1 && fin1[0].body.token === '{"access_token":"NEW"}' && fin1[0].body.client?.clientPreset === 'lab',
    'edit-switch-drive: the minted token lands WITH the client in one write (drive-token {token, client})', JSON.stringify(fin1));
  const so = await render('O', 'edit-switch-drive');
  const pO = saveCall(so.st?.after, /\/api\/mounts\/m1$/, 'PATCH');
  ok(so.st?.after?.reauth === false && pO.length === 1 && pO[0].body.clientPreset === 'lab',
    '§3 control: the patched copy (the pre-D2 silent save) PATCHes clientPreset beside the old token and opens nothing — the legs above tell the two apart', JSON.stringify({ after: so.st?.after && { reauth: so.st.after.reauth }, pO }));
  const same = await render('A', 'edit-same-drive');
  const p2 = saveCall(same.st?.after, /\/api\/mounts\/m1$/, 'PATCH');
  ok(same.st?.after?.reauth === false && same.st?.after?.editOpen === false && p2.length === 1 && p2[0].body.driveFolder === 'Docs2' && !call(same.st, /-auth\/start$/).length,
    'edit-same-drive: an unchanged client ⇒ a plain save, no re-authorize, no consent', JSON.stringify({ after: same.st?.after && { reauth: same.st.after.reauth }, p2 }));
  const cu = await render('A', 'edit-switch-drive-custom');
  const st3 = call(cu.st, /\/gdrive-auth\/start$/, 'POST');
  const fin3 = call(cu.st, /\/api\/mounts\/m1\/drive-token$/, 'POST');
  ok(cu.st?.after?.reauth === true && st3.length === 1 && st3[0].body.clientId === 'cid-9.apps.example.test' && st3[0].body.clientSecret === 'sec-9',
    'edit-switch-drive-custom: a switch to a custom client starts the consent under that id + secret', JSON.stringify(st3));
  ok(fin3.length === 1 && fin3[0].body.client?.clientId === 'cid-9.apps.example.test' && fin3[0].body.client?.clientSecret === 'sec-9',
    'edit-switch-drive-custom: …and lands the custom client with the token', JSON.stringify(fin3));
  const ns = await render('A', 'edit-custom-nosecret');
  ok(ns.st?.after?.editOpen === true && gateOf(/secret/i.test(ns.st?.after?.editErr || '')) && !call(ns.st, /-auth\/start$/).length && !saveCall(ns.st?.after, /\/api\/mounts\/m1$/, 'PATCH').length,
    'edit-custom-nosecret: a custom client without its secret is refused inline, before any save or consent (a consent under rclone\'s built-in client would be wasted)', JSON.stringify(ns.st?.after && { editOpen: ns.st.after.editOpen, editErr: ns.st.after.editErr }));
  const un = await render('A', 'edit-unsaved');
  ok(un.st?.after?.cleanClosed === true && un.st.after.sheet === true && un.st.after.words.join('|') === 'Keep editing|Discard|Save' && un.st.after.gone === true && !saveCall(un.st.after, /\/api\/mounts\/m1$/, 'PATCH').length,
    'edit-unsaved (lane dialog-unsaved-guard): the shell\'s own flag — a clean ✕ closes; a field changed + ✕ asks in place (Keep editing / Discard / Save); Discard closes and writes nothing', JSON.stringify(un.st?.after || un.st));
  const gm = await render('A', 'edit-switch-gmail');
  const pg = saveCall(gm.st?.after, /\/api\/mounts\/g1$/, 'PATCH');
  const stg = call(gm.st, /\/gmail-auth\/start$/, 'POST');
  const fing = call(gm.st, /\/api\/mounts\/g1$/, 'PATCH').filter((c) => c.body?.token);
  ok(pg.length === 1 && pg[0].body.query === 'is:starred' && !('clientPreset' in pg[0].body), 'edit-switch-gmail: Save stores the non-client fields only', JSON.stringify(pg));
  ok(gm.st?.after?.reauth === true && gateOf(/Sign in with Google/.test(gm.st?.after?.reauthHtml || '')) && stg.length === 1 && stg[0].body.clientPreset === 'lab',
    'edit-switch-gmail: Re-authorize opens and Gmail\'s own consent starts under the new preset', JSON.stringify(stg));
  ok(fing.length === 1 && fing[0].body.clientPreset === 'lab' && fing[0].body.token === '{"access_token":"NEW"}',
    'edit-switch-gmail: the token lands with the preset in ONE PATCH', JSON.stringify(fing));
  // the switch dialog IS the storage re-authorize dialog — same skeleton (tags,
  // classes, the consent in flight), only the hint's words differ
  const inf = await render('A', 'edit-switch-drive-inflight'), plain = await render('A', 'reauth-drive');
  const skel = (h) => String(h || '').replace(/>[^<]*</g, '><');
  ok(!!inf.st?.html && gateOf(/mounts-oauth-link/.test(inf.st.html)) && skel(inf.st.html) === skel(plain.st?.html),
    'edit-switch-drive-inflight: the switch dialog has the plain re-authorize dialog\'s exact skeleton (same shared component; only the hint names the new client)');
  if (process.env.MDLG_SHOT_DIR) for (const [n, r] of [['edit-drive', dA], ['switch-reauth', inf], ['switch-landed', sw]]) fs.writeFileSync(path.join(process.env.MDLG_SHOT_DIR, `d2-${n}.png`), r.png);
}

// ── §4 主开发 r15291 (2) (the owner's word, 2026-12-22): the Google client ALL rclone users share stands last in Connect storage ──
console.log('\n§4 Connect storage × Google Drive: the shared client last, by what the instance holds');
{
  const LAST = /comes last: all rclone users share it, and it will be heavily rate limited from 1 April 2027/, HOW = /How to make your own: rclone\.org\/drive/, NEED = 'Enter the client ID and secret first, or choose the built-in client.';
  const g = {}; for (const k of ['none', 'one', 'default', 'several', 'row']) { const r = await render('A', 'google-' + k); g[k] = r.st?.google || { error: r.st?.error || 'no state' }; }
  const say = (o) => JSON.stringify(o).slice(0, 700), has = (o, re) => (o.hints || []).filter((h) => re.test(h)).length;
  ok(String(g.none.order) === 'custom,shared' && g.none.value === 'custom' && g.none.idSeen === true && g.none.secretSeen === true && has(g.none, LAST) === 1 && has(g.none, HOW) === 1,
    'no preset: the own client first and chosen, its two fields open; the shared one last; the line why, and where to make one', say(g.none));
  ok(gateOf(Array.isArray(g.none.names)) && g.none.names[1] === 'Built-in client (shared by all rclone users)' && verdictOf(!/retired/.test(g.none.names.join())), 'the shared client is named by what it is, no longer «being retired»', say(g.none.names));
  ok(g.none.pressed?.said === NEED && g.none.pressed.again === true && g.none.pressed.asked === 0, 'the sign-in button with the own client\'s fields empty: refused by name, no sign-in is asked, the button stays', say(g.none.pressed));
  ok(g.none.submitted?.said === NEED && g.none.submitted.open === true && g.none.submitted.asked === 0, '…and Connect the same: the dialog stays, nothing is saved', say(g.none.submitted));
  ok(g.none.withBoth?.clientId === 'cid.apps.example.test' && g.none.withBoth.clientSecret === 'sec' && !g.none.withBoth.clientPreset, '…with both filled the sign-in starts under that client', say(g.none.withBoth));
  ok(String(g.one.order) === 'acme,custom' && g.one.value === 'acme' && g.one.idSeen === false && has(g.one, LAST) === 0 && String(g.default.order) === 'acme,default,custom' && g.default.value === 'acme' && has(g.default, LAST) === 0,
    'one preset, or one named default: the preset stays chosen, and the shared client, which the hub would not use, is no choice', say([g.one, g.default]));
  ok(String(g.several.order) === 'acme,lab,custom,shared' && g.several.value === 'acme' && has(g.several, LAST) === 1 && has(g.several, HOW) === 0, 'several presets, none default: the presets first, and the line why below their own sentence', say(g.several));
  ok(/^This storage signs in to Google with a client that all rclone users share; it will be heavily rate limited from 1 April 2027\. /.test(g.row.text || '') && g.row.title === 'https://rclone.org/drive/#making-your-own-client-id' && g.row.quiet === true && g.row.wide === true && g.row.badges === 0 && g.row.off === 0,
    'the row: one line in the note\'s colour, whole inside a narrow panel, no badge, the steps\' address as its title; gone when the storage has another client', say(g.row));
  const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-mounts-dialog-extract') : process.env.MDLG_SHOT_DIR || null;
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    for (const lang of ['en', 'zh', 'ja']) {
      const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` });
      for (const k of ['none', 'row']) { const r = await render('A', `google-${k}~draw`, k === 'row' ? { x: 0, y: 0, width: 370, height: 170, scale: 2 } : null); fs.writeFileSync(path.join(SHOTS, `connect-google-${k}-${lang}.png`), r.png); }
      await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    }
    console.log('  pictures: ' + fs.readdirSync(SHOTS).filter((f) => f.startsWith('connect-google-')).length);
  }
}

// teardown: chrome writes into its profile until it is GONE — wait for the
// exit, then remove with retries (a bare rmSync right after SIGKILL left the
// profile dir behind: the 2.369.160 r2 ENOTEMPTY class)
try { ws.close(); } catch {}
if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
  const gone = new Promise((r) => chrome.once('exit', r));
  try { chrome.kill('SIGKILL'); } catch {}
  await Promise.race([gone, sleep(5000)]);
}
for (const dir of [PROFILE, D]) {
  for (let i = 0; i < 20 && fs.existsSync(dir); i++) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { await sleep(100); } }
}
ok(!fs.existsSync(PROFILE) && !fs.existsSync(D), 'teardown: the scratch bundle dir and the chrome profile are gone');
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass}${skip ? `, ${skip} skipped` : ''})`);
process.exit(fail ? 1 : 0);
