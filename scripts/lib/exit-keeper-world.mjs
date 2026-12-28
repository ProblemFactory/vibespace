// THE BROWSER KEEPER OVER A NETWORK THAT IS LENT (row B-1c15), shared by test-exit-keeper, -turns, -ends and -back: the REAL keeper (src/server/browser-keeper.js) over the hub, its machines and the site of scripts/lib/exit-world.mjs, with the stand-in
// browser of the browser suites. In-process: loopback sockets, the stand-in browser, stand-in machines. No name is looked up: whatever would leave by this server itself is counted by a stand-in lookup (`direct`).
import { anchored, scratch } from '../scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from '../mutant-copy.mjs';
import { writeFakeAgentBrowser } from '../fixtures/fake-agent-browser.mjs';
import { target } from './exit-world.mjs';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const require = createRequire(import.meta.url), KEEPER = 'src/server/browser-keeper.js';
export const ONE = 'bk-0000c001', TWO = 'bk-0000c002', NAMES = { [ONE]: 'c-1', [TWO]: 'c-2' }, who = (...l) => l.map((id) => ({ kind: 'session', id: `claude:${id}` }));
export const listed = (...l) => ({ exit: { use: { mode: 'only', who: who(...l) }, run: { mode: 'nobody', ask: false } } });   // a machine whose network is lent to these conversations alone
export const code = async (f) => { try { await f(); return 'done'; } catch (e) { return { code: e.code, says: String(e.message) }; } };
export const free = async (port) => { const once = () => new Promise((yes) => { const s = net.createServer(); s.once('error', () => yes(false)); s.listen(port, '127.0.0.1', () => s.close(() => yes(true))); }); for (let i = 0; i < 500; i++) { if (await once()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };

/** ONE SUITE'S KEEPERS → { K, keeper, fake, AB, cut, later, ends } : `cut(rel, from, to, tag)` a copy of a file of the tree with one piece changed (several: a list of pairs), loaded · `later(ms)` puts these keepers' clock on */
export async function keepersOf(tag) {
  const MC = mutantCopies(tag, REPO), cut = (rel, pairs, name) => MC.load(rel, pairs.reduce((src, [from, to]) => anchored(src, from, to, `${name}: ${rel}`), fs.readFileSync(path.join(REPO, rel), 'utf8')), name), cutOf = (from, to, name) => cut(KEEPER, [[from, to]], name);
  const K = require('../../src/server/browser-keeper.js'), ROOT = scratch(tag), HOME = path.join(ROOT, 'home'), AB = path.join(ROOT, 'ab-state'); fs.mkdirSync(HOME, { recursive: true });
  const fake = writeFakeAgentBrowser(path.join(ROOT, 'bin'), AB), PATH_ENV = `${path.join(ROOT, 'bin')}:${path.dirname(process.execPath)}:/usr/bin:/bin`;
  const cdp = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(J({ Browser: 'Chrome/149.0.1.1' })); }), CDP_PORT = await new Promise((r) => cdp.listen(0, '127.0.0.1', () => r(cdp.address().port)));
  let nth = 0, ahead = 0;
  /** the KEEPER of this hub over a data folder; `direct`: how often something was about to leave by this server itself */
  function keeper(h, { dir = path.join(ROOT, `data-${++nth}`), mod = K, tailnet = null } = {}) {
    fs.mkdirSync(dir, { recursive: true }); const direct = [], told = [], ended = [], lines = [];
    const k = mod.create({ dataDir: dir, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB, FAKE_AB_CDP_PORT: String(CDP_PORT) }), serverSetting: () => undefined, liveKeys: () => new Set(Object.keys(NAMES)), install: false, tickMs: 3600e3, now: () => Date.now() + ahead, log: { log: (l) => lines.push(String(l)), warn() { }, error() { } }, hostKnown: () => false, userTodos: { add: () => ({ id: 'u1' }) },
      conversationKeysForKey: (bk) => ({ keys: NAMES[bk] ? [NAMES[bk]] : [], live: true }), taskIdsForKey: () => ({ ids: [], unreadable: false, live: true }), egressResolve: (name) => { direct.push(name); return '127.0.0.1'; }, exits: () => h.ex, tellEnded: (l) => ended.push(...l.map((d) => d.browserKey)), broadcast: (m) => told.push(m.type), ...(tailnet ? { tailnet } : {}) });
    h.ex.onRejudged = () => k.exitsRejudged();
    k.direct = direct; k.dir = dir; k.lines = lines; k.row = (id) => k.list().profiles.find((x) => x.id === id) || {}; k.heard = told; k.ended = ended; k.over = async () => { k.shutdown(); await k._forwardersClose(); };
    k.shop = (more = {}) => k.createProfile({ label: 'Shop', exitVia: { host: 'mac', reach: 'public' }, ...more }, { owner: { kind: 'instance', id: null } });
    k.told = () => { const c = (fake.launches().at(-1) || {}).config || {}, l = Array.isArray(c.args) ? c.args : String(c.args || '').split(/\s*[,\n]\s*/); return l.filter((a) => a.startsWith('--proxy-') || a.startsWith('--force-webrtc')); };
    k.port = (id) => ((k._reg().browsers[id] || {}).egress || {}).port || 0;
    k.takes = (id, browserKey, o = {}) => code(() => k.attach({ profileId: id, browserKey, sessionId: `s-${browserKey}`, ...o }));
    k.drives = (id) => k._reg().leases.filter((l) => l.profileId === id).map((l) => l.browserKey);
    return k;
  }
  return { K, KEEPER, keeper, fake, AB, cut, cutOf, later: (ms) => { ahead += ms; }, ends: () => { cdp.close(); target.s.close(); fake.reap(); } };
}
