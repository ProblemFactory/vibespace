#!/usr/bin/env node
// test-import-credentials — B-574d U2 (lane bl-windows, 主开发 r6673): src/routes/persistence.js no longer writes on the hub's loop
// where it need not, and the import's sign-in files are written as credentials:
//   §1 THE IMPORT's SIGN-IN FILE through the synced door (src/fd-close.js renameSynced): the ORDER RECORDED — its temp opened 0600
//      (the mode from the first byte), synced, then renamed over the file; an old file at 0644 comes back 0600 with the new bytes; no
//      temp left. RED: the release's write in place (writeFileSync: no sync asked, no rename — and an existing file keeps its 0644)
//   §2 A FAILED WRITE (an EIO placed at the temp's sync): the person is answered BY NAME (which sign-in, the code — never its bytes,
//      never its path), the old file stands byte for byte, no temp is left, the import stops there (the Codex file is not written),
//      the journal's line names the sign-in and the code only. RED: the release's write (it throws out of the route: no answer)
//   §3 NO FOLDER IS MADE AT A READ: a data folder not there stays absent through the first reads (the settings, the conversation
//      list); the first save makes it and lands (src/store-hold.js's direct write makes its folder). RED: a store hold whose direct
//      write makes no folder — the first save on a fresh folder fails (nothing else makes it now)
// Run: node scripts/test-import-credentials.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { scratchDir, anchored, landingWriter } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const roots = [];
const HOME = scratchDir('impcred-home'); roots.push(HOME);
process.env.HOME = HOME;   // os.homedir() reads HOME at the router's setup: the sign-in files land in this scratch home
const CLAUDE = path.join(HOME, '.claude', '.credentials.json'), CODEX = path.join(HOME, '.codex', 'auth.json');
const PREL = 'src/routes/persistence.js', SHREL = 'src/store-hold.js';
const PSRC = fs.readFileSync(path.join(REPO, PREL), 'utf8'), SHSRC = fs.readFileSync(path.join(REPO, SHREL), 'utf8');
const M = mutantCopies('import-credentials', REPO);
const fresh = () => { for (const k of Object.keys(require.cache)) if (k.endsWith(path.join('src', 'routes', 'persistence.js'))) delete require.cache[k]; return require(path.join(REPO, PREL)); };

/** the export's own sealing (persistence encryptSensitive): the import's decryptSensitive reads it back */
const seal = (obj, pass) => {
  const salt = crypto.randomBytes(16), key = crypto.scryptSync(String(pass), salt, 32), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return { manifest: Object.keys(obj), cipher: 'aes-256-gcm', kdf: 'scrypt', salt: salt.toString('base64'), iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') };
};
const SECRET = ['sk-ant-', 'oat01-', 'impcred', '7f3a9c'].join('');   // built at run time: a token-shaped fixture is never a literal
const CREDS = { claudeAiOauth: { accessToken: SECRET, refreshToken: SECRET + '-r', expiresAt: 1 } };
const CODEX_CREDS = { tokens: { access_token: SECRET + '-codex' } };
const PAGE_HEADERS = { host: '127.0.0.1:1', origin: 'http://127.0.0.1:1', 'sec-fetch-site': 'same-origin' };   // the owner's page (the person verdict)
const world = (P, d) => { P.setup({ writer: landingWriter(), dataDir: d, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => [], getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } }); return P.router; };
/** one route's answer: { status, body } — or { threw } when the handler threw out (the release's failed write) */
const call = (R, method, p, { body = {}, headers = {} } = {}) => new Promise((resolve) => {
  const l = R.stack.find((x) => x.route && x.route.path === p && x.route.methods[method]);
  let status = 200, done = false;
  const res = { headersSent: false, status(c) { status = c; return res; }, json(x) { if (!done) { done = true; res.headersSent = true; resolve({ status, body: x }); } return res; }, set() { return res; }, setHeader() { }, cookie() { return res; } };
  try { const r = l.route.stack[0].handle({ body, query: {}, params: {}, headers, socket: {} }, res, (e) => { if (!done) { done = true; resolve({ threw: String((e && (e.code || e.message)) || e) }); } }); if (r && typeof r.then === 'function') r.catch((e) => { if (!done) { done = true; resolve({ threw: String((e && (e.code || e.message)) || e) }); } }); }
  catch (e) { if (!done) { done = true; resolve({ threw: String((e && (e.code || e.message)) || e) }); } }
  setTimeout(() => { if (!done) { done = true; resolve({ status: null, body: null, silent: true }); } }, 3000).unref();
});
const importBody = (keys, sections = {}) => ({ file: { app: 'vibespace-config', sections, sensitive: seal({ claudeCreds: CREDS, codexCreds: CODEX_CREDS }, 'a pass') }, sections: Object.keys(sections), includeSensitive: keys, passphrase: 'a pass' });
const reset = () => { fs.rmSync(path.join(HOME, '.claude'), { recursive: true, force: true }); fs.rmSync(path.join(HOME, '.codex'), { recursive: true, force: true }); };
const oldFile = () => { fs.mkdirSync(path.dirname(CLAUDE), { recursive: true }); fs.writeFileSync(CLAUDE, 'THE OLD SIGN-IN'); fs.chmodSync(CLAUDE, 0o644); };
const modeOf = (f) => { try { return (fs.statSync(f).mode & 0o777).toString(8); } catch { return null; } };
const temps = (dir) => { try { return fs.readdirSync(dir).filter((n) => n.includes('.tmp')); } catch { return []; } };
/** THE ORDER, RECORDED (test-hub-stores-synced F1's form): every open (with its mode), sync and rename of the sign-in's own temp */
const recordOrder = (file) => {
  const o = fs.openSync, s = fs.fsyncSync, r = fs.renameSync, w = fs.writeFileSync, fds = new Set(), seq = [];
  fs.openSync = function (p, fl, mode, ...a) { const fd = o.call(this, p, fl, mode, ...a); if (typeof p === 'string' && p.startsWith(file + '.') && p.includes('tmp')) { fds.add(fd); seq.push(`open ${typeof mode === 'number' ? mode.toString(8) : '-'}`); } return fd; };
  fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) seq.push('sync'); return s.call(this, fd, ...a); };
  fs.renameSync = function (a, b, ...x) { if (String(b) === file && String(a).startsWith(file + '.')) seq.push('rename'); return r.call(this, a, b, ...x); };
  fs.writeFileSync = function (p, ...a) { if (String(p) === file) seq.push('write-in-place'); return w.call(this, p, ...a); };
  return { seq, restore: () => { fs.openSync = o; fs.fsyncSync = s; fs.renameSync = r; fs.writeFileSync = w; } };
};

const OLDLINE = "        if (failed) return afterAllG(movedOf(), () => { exitSafe(res); res.status(500).json({ error: `${what} was not imported (${failed}) — the file it had stands${applied.length ? `; imported before it: ${applied.join(', ')}` : ''}`, code: 'credential_not_written', what: key, applied }); });";   // stale-pins: kept (U2 as lined — the red's own copy of the line this follow replaced)
const NEWLINE = "        if (failed) return afterAllG(movedOf(), () => { exitSafe(res); res.status(500).json({ error: `${what} was not imported (${failed}) — the file it had stands${applied.length ? `; imported before it: ${applied.join(', ')}` : ''}${setAsideSaid.length ? `; set aside first under a dated name (kept whole, nothing deleted): ${setAsideSaid.join(', ')}` : ''}`, code: 'credential_not_written', what: key, errCode: failed, applied, ...(setAsideSaid.length ? { setAside: setAsideSaid } : {}) }); });";
const WRITE_LINE = "      FCM.renameSynced(`${file}.${process.pid}.tmp`, file, JSON.stringify(obj), { mode: 0o600, where: `[import] ${what}`, say: (l) => console.warn(l) });";
const CALL_LINE = '        const failed = importCredential(file, sens[key], what);';

console.log('§1 the import\'s sign-in file through the synced door: the order recorded, 0600 from the first byte');
{
  const run = async (P, tag) => {
    reset(); oldFile();
    const d = scratchDir('impcred-1-' + tag); roots.push(d);
    const R = world(P, d), rec = recordOrder(CLAUDE);
    let a; try { a = await call(R, 'post', '/api/config/import', { body: importBody(['claudeCreds']), headers: PAGE_HEADERS }); } finally { rec.restore(); }
    let bytes = null; try { bytes = fs.readFileSync(CLAUDE, 'utf8'); } catch { }
    return { status: a.status, applied: a.body && a.body.applied, seq: rec.seq.join(' '), mode: modeOf(CLAUDE), landed: bytes === JSON.stringify(CREDS), temps: temps(path.dirname(CLAUDE)) };
  };
  const t = await run(fresh(), 'tip');
  ok(t.status === 200 && Array.isArray(t.applied) && t.applied.includes('claudeCreds') && t.seq === 'open 600 sync rename' && t.landed && t.mode === '600' && t.temps.length === 0,
    `the import writes the Claude Code sign-in as «${t.seq}» — its temp 0600 from the first byte, synced BEFORE its rename; the old 0644 file comes back 0600 with the new bytes; no temp left`, t);
  const rel = await run(M.load(PREL, anchored(PSRC, WRITE_LINE, '      fs.writeFileSync(file, JSON.stringify(obj), { mode: 0o600 });   /* the plant: the release\'s write in place */', 'imp-release-write'), 'imp-release-write'), 'red');
  ok(rel.landed && rel.seq === 'write-in-place' && rel.mode === '644',
    `RED (the release's write in place): «${rel.seq}» — no sync asked and no rename, and the existing file keeps its 0644 (the mode was set only at a create)`, rel);
}

console.log('§2 a FAILED write: answered by name, the old file stands, no temp, the import stops there, no bytes said');
{
  const run = async (P, tag) => {
    reset(); oldFile();
    const d = scratchDir('impcred-2-' + tag); roots.push(d);
    const R = world(P, d);
    const o = fs.openSync, s = fs.fsyncSync, w = fs.writeFileSync, fds = new Set(), warns = [], cw = console.warn;
    fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && p.startsWith(CLAUDE + '.') && p.includes('tmp')) fds.add(fd); return fd; };
    fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) throw Object.assign(new Error('a placed EIO at the sync'), { code: 'EIO' }); return s.call(this, fd, ...a); };
    fs.writeFileSync = function (p, ...a) { if (String(p) === CLAUDE) throw Object.assign(new Error('a placed EIO at the write'), { code: 'EIO' }); return w.call(this, p, ...a); };   // (the release's road)
    console.warn = (...x) => { warns.push(x.map(String).join(' ')); };
    let a; try { a = await call(R, 'post', '/api/config/import', { body: importBody(['claudeCreds', 'codexCreds']), headers: PAGE_HEADERS }); } finally { fs.openSync = o; fs.fsyncSync = s; fs.writeFileSync = w; console.warn = cw; }
    const words = JSON.stringify(a.body || a);
    return { status: a.status, threw: a.threw || null, code: a.body && a.body.code, what: a.body && a.body.what, errCode: a.body && a.body.errCode, error: a.body && a.body.error, kept: fs.readFileSync(CLAUDE, 'utf8') === 'THE OLD SIGN-IN', temps: temps(path.dirname(CLAUDE)), codex: fs.existsSync(CODEX),
      bytesSaid: words.includes(SECRET) || warns.some((l) => l.includes(SECRET)), pathSaid: words.includes(HOME) || warns.some((l) => l.includes(HOME)), said: warns.filter((l) => /\[import\] the Claude Code sign-in was not imported \(EIO\)/.test(l)).length };
  };
  const t = await run(fresh(), 'tip');
  ok(t.status === 500 && t.code === 'credential_not_written' && t.what === 'claudeCreds' && t.errCode === 'EIO' && /^the Claude Code sign-in was not imported \(EIO\) — the file it had stands/.test(t.error || ''),
    'the person is answered BY NAME: which sign-in was not imported and the code (500, credential_not_written)', t);
  ok(t.kept && t.temps.length === 0 && t.codex === false, 'the old file stands byte for byte, no temp is left, and the import stopped there (the Codex sign-in was not written)', t);
  ok(t.bytesSaid === false && t.pathSaid === false && t.said === 1, 'no credential byte and no path in the answer or the journal; the journal says the sign-in and the code, once', t);
  const rel = await run(M.load(PREL, anchored(PSRC, CALL_LINE, '        fs.writeFileSync(file, JSON.stringify(sens[key]), { mode: 0o600 }); const failed = null;   /* the plant: the release\'s step */', 'imp-release-step'), 'imp-release-step'), 'red');
  ok((rel.threw === 'EIO' || (rel.status === 500 && rel.code === 'EIO')) && rel.code !== 'credential_not_written', `RED (the release's step): the failed write reaches no answer of its own — it throws out of the route (${rel.threw}), or since B-574d's import doors the route's guard answers the throw bare (${rel.status} ${rel.code}) — never the answer by name`, rel);
}

console.log('§2b (主开发 r6854) a failed RENAME; the stores set aside first are SAID with the failure');
{
  reset(); oldFile();
  const d = scratchDir('impcred-2b'); roots.push(d);
  const R = world(fresh(), d);
  const r0 = fs.renameSync, cw = console.warn;
  fs.renameSync = function (a, b, ...x) { if (String(b) === CLAUDE && String(a).startsWith(CLAUDE + '.')) throw Object.assign(new Error('a placed EXDEV at the rename'), { code: 'EXDEV' }); return r0.call(this, a, b, ...x); };
  console.warn = () => { };
  let a; try { a = await call(R, 'post', '/api/config/import', { body: importBody(['claudeCreds']), headers: PAGE_HEADERS }); } finally { fs.renameSync = r0; console.warn = cw; }
  const rn = { status: a.status, code: a.body && a.body.code, errCode: a.body && a.body.errCode, kept: fs.readFileSync(CLAUDE, 'utf8') === 'THE OLD SIGN-IN', temps: temps(path.dirname(CLAUDE)) };
  ok(rn.status === 500 && rn.code === 'credential_not_written' && rn.errCode === 'EXDEV' && rn.kept && rn.temps.length === 0, 'a failed RENAME: answered by name with the rename\'s own code, the old file stands byte for byte, no temp left (the door removes it)', rn);
  const aside = async (P, tag) => {
    reset(); oldFile();
    const d2 = scratchDir('impcred-2c-' + tag); roots.push(d2);
    fs.writeFileSync(path.join(d2, 'bookmarks.json'), 'not a list {');   // a DAMAGED store: the person's whole replace sets it aside first
    const R2 = world(P, d2);
    const o = fs.openSync, s = fs.fsyncSync, fds = new Set(), cw2 = console.warn;
    fs.openSync = function (p, ...x) { const fd = o.call(this, p, ...x); if (typeof p === 'string' && p.startsWith(CLAUDE + '.') && p.includes('tmp')) fds.add(fd); return fd; };
    fs.fsyncSync = function (fd, ...x) { if (fds.has(fd)) throw Object.assign(new Error('a placed EIO at the sync'), { code: 'EIO' }); return s.call(this, fd, ...x); };
    console.warn = () => { };
    let a2; try { a2 = await call(R2, 'post', '/api/config/import', { body: importBody(['claudeCreds'], { bookmarks: [] }), headers: PAGE_HEADERS }); } finally { fs.openSync = o; fs.fsyncSync = s; console.warn = cw2; }
    return { status: a2.status, setAside: (a2.body && a2.body.setAside) || null, said: /; set aside first under a dated name \(kept whole, nothing deleted\): bookmarks\.json/.test((a2.body && a2.body.error) || ''), asideKept: fs.readdirSync(d2).filter((n) => n.startsWith('bookmarks') && n !== 'bookmarks.json').length };
  };
  const t2 = await aside(fresh(), 'tip');
  ok(t2.status === 500 && Array.isArray(t2.setAside) && t2.setAside.includes('bookmarks.json') && t2.said && t2.asideKept >= 1,
    'the store this import set aside FIRST (a damaged bookmarks.json, kept whole under a dated name) is said with the failure — in the words and as setAside', t2);
  const r2 = await aside(M.load(PREL, anchored(PSRC, NEWLINE, OLDLINE + '   /* the plant: U2 as lined (ffc92194a) — the set-aside part dropped */', 'imp-no-aside'), 'imp-no-aside'), 'red');
  ok(r2.asideKept >= 1 && r2.setAside === null && r2.said === false, 'RED (U2 as lined, the set-aside part dropped): a store moved aside and nothing says so', r2);
}

console.log('§3 no folder is made at a read; the first save makes it (the store hold\'s direct write)');
{
  const run = async (P, tag) => {
    const d = path.join(scratchDir('impcred-3-' + tag), 'data'); roots.push(path.dirname(d));   // the data folder itself NOT made
    const R = world(P, d);
    const g = await call(R, 'get', '/api/settings'), u = await call(R, 'get', '/api/user-state');
    const absentAfterReads = !fs.existsSync(d);
    const w = await call(R, 'post', '/api/settings', { body: { 'appearance.theme': 'a first save' } });
    let saved = null; try { saved = JSON.parse(fs.readFileSync(path.join(d, 'settings.json'), 'utf8'))['appearance.theme']; } catch { }
    return { get: g.status, userState: u.status, absentAfterReads, save: w.status || w.threw, saved };
  };
  const t = await run(fresh(), 'tip');
  ok(t.get === 200 && t.userState === 200 && t.absentAfterReads === true, 'the first reads (the settings, the conversation list) answer and make NO folder — a folder not there is a first run', t);
  ok(t.save === 200 && t.saved === 'a first save', 'the first save makes the folder and lands (the store hold\'s direct write — nothing else makes it now)', t);
  // RED (主开发 r6854 (3)): the release's folder making put back AT THE READ (a copy) — «no folder at a read» fails on it
  const MK = await run(M.load(PREL, anchored(PSRC, '    if (!_settingsRead) { settingsHold.readAtStart(); _settingsRead = true; }', '    if (!_settingsRead) { fs.mkdirSync(dataDir, { recursive: true }); settingsHold.readAtStart(); _settingsRead = true; } /* the plant: the release\'s folder made at the read */', 'p-mk-at-read'), 'p-mk-at-read'), 'red-mk');
  ok(MK.absentAfterReads === false, 'RED (the release\'s folder made at the read, put back in a copy): the folder exists after the first reads — the leg above fails on it', MK);
  // RED: the store hold whose direct write makes no folder, in a closed world (the persistence copy requires that copy)
  const NOMK = M.write(SHREL, anchored(SHSRC, '    fs.mkdirSync(path.dirname(file), { recursive: true });\n', '    /* the plant: the direct write makes no folder */\n', 'sh-nomk'), 'sh-nomk', { name: 'store-hold-nomk' });
  const PR = M.load(PREL, anchored(PSRC, "const SH = require('../store-hold.js');", `const SH = require(${JSON.stringify(NOMK)});`, 'p-nomk'), 'p-nomk');
  const r = await run(PR, 'red');
  ok(r.absentAfterReads === true && r.save !== 200 && r.saved === null, `RED (a store hold whose direct write makes no folder): the first save on a fresh folder fails (${r.save}) — the folder's one maker is that write`, r);
}

for (const d of roots) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
report();
