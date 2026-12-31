// A HUB'S KEYS, POOLS AND DEFAULTS IN ONE PROCESS, shared by test-agents-of-a-key, test-empty-pool and test-default-by-use (row B-6631): the REAL accounts store, provider store and vault over a data folder
// of its own, the REAL routes over a server of its own on loopback, and the REAL create (src/ws-create.js) with a stub pty (lib/billing-create.mjs). Nothing is executed and no vendor is asked; names, addresses and keys are made up.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir } from '../scratch.mjs';
import { createsOf } from './billing-create.mjs';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const require = createRequire(import.meta.url);
/** a made-up key, built as it runs (never a literal that looks like one) */
export const KEY = ['sk-', 'made', 'up-', 'for-', 'a-suite-', '7f31'].join('');
const PW = ['a', 'made', 'up', 'second', 'word'].join('-');
/** a Claude sign-in that is good for `days` more */
export const signIn = (days = 20) => JSON.stringify({ claudeAiOauth: { accessToken: 'x', refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + days * 864e5, subscriptionType: 'max' } });

/** one world: `Mods` = { spawn, accounts, providers } — mutant copies in the place of the real modules */
export async function keyWorld(tag, { Mods = {} } = {}) {
  const DATA = scratchDir(`${tag}-data`), quiet = { log() { }, warn() { }, error() { } };
  const vault = require(path.join(REPO, 'src/server/vault-engine.js')).create({ dataDir: DATA, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, register: false }); await vault.setup(PW, {});
  const PS = Mods.providers || require(path.join(REPO, 'src/server/provider-store.js')), PSP = Mods.spawn || require(path.join(REPO, 'src/server/provider-spawn.js')), MP = require(path.join(REPO, 'src/model-providers.js')), { AccountManager } = Mods.accounts || require(path.join(REPO, 'src/accounts.js'));
  const store = PS.create({ dataDir: DATA, vault: () => vault, log: () => { } }), pushed = [], am = new AccountManager({ dataDir: DATA, onChange: (l) => pushed.push(l) });
  am.setProviderLookup((a) => store.forAccount(a)); am.setProviderSpawn(PSP.create({ providers: store, dataDir: DATA }), (id, be, model) => PSP.modelFor(store, id, model, be));
  am.setProviderRows(() => MP.rosterRowsOf(store.thirdParty(), { usable: (p) => vault.state() === 'unlocked' && store.hasKey(p.id) }), () => MP.rowsNotFor(store.thirdParty()));
  /** a Claude subscription that is signed in (or, `signed: false`, not) */
  const sub = (name, { signed = true, days = 20 } = {}) => { const { id } = am.createSubscription({ name }); if (signed) fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), signIn(days), { mode: 0o600 }); return id; };
  const creates = createsOf(tag);
  /** one real create on these stores → { sent, spawned, session, err } */
  const start = async (data, { mod = null, ...opts } = {}) => { const x = await creates.drive(mod || require(path.join(REPO, 'src/ws-create.js')), data, { accounts: am, managedDir: path.join(DATA, 'no-managed'), ...opts }); return { ...x, env: (x.spawned[0] || {}).env || {}, err: x.sent.find((m) => m.type === 'error') || null }; };
  return { DATA, vault, PW, store, am, MP, pushed, sub, start, creates };
}
/** `mount(app)` over a loopback server → { call(method, url, body, headers) → { status, body }, close } : asked as this instance's own page asks */
export async function serve(mount) {
  const express = require('express'), app = express(); app.use(express.json()); mount(app);
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const at = `127.0.0.1:${srv.address().port}`;
  const call = (method, url, body, headers = {}) => new Promise((res, rej) => {
    const text = body === undefined ? null : JSON.stringify(body), q = http.request({ host: '127.0.0.1', port: srv.address().port, method, path: url, headers: { Origin: `http://${at}`, Host: at, ...(text ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text) } : {}), ...headers } }, (r) => { let s = ''; r.on('data', (d) => { s += d; }); r.on('end', () => { let j = null; try { j = JSON.parse(s); } catch { j = s; } res({ status: r.statusCode, body: j }); }); });
    q.on('error', rej); q.end(text);
  });
  return { call, close: () => new Promise((r) => srv.close(r)) };
}
