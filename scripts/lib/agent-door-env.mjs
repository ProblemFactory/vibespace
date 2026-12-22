// THE AGENT'S SIDE, TAKEN FROM THE DOOR (主开发 r15556 (3)) — the environment an agent's driver command runs with, as the product makes it: a
// lease of the keeper's, the REAL answer of POST /api/agent/browser/resolve (src/routes/browser.js, its router called in process: no port),
// laid by the CLI's own rule (src/browser-verbs.js childEnv). Never built by hand: box row 3754 fell on a hand-made side that lacked the pair
// the keeper's calls carried (row B-4112), so each change of speaker re-attached the session — and a pair the next change adds would be
// missing from every hand-made copy again.
// `env` = what the door and the CLI change over `base` (a name they take away is there as undefined: a child process never gets it), so a
// caller lays it over its own environment: { ...base, ...env }. `why` is null when the door answered, else what failed, in words.
// The routes module holds ONE context: a suite that mounts the browser routes itself calls setup after this.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const SID = 'sess-door-env';

/** One request through a router in this process → { status, body } (status 0 = no answer in `ms`, or no route took it). */
export function askRouter(router, { method = 'POST', url, headers = {}, body = {}, ms = 60000 }) {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve({ status: 0, body: { error: `no answer in ${ms} ms` } }), ms);
    const done = (status, b) => { clearTimeout(t); resolve({ status, body: b }); };
    const res = { statusCode: 200, locals: {}, headersSent: false, setHeader() { }, getHeader() { return undefined; }, status(c) { this.statusCode = c; return this; }, json(b) { this.headersSent = true; done(this.statusCode, JSON.parse(JSON.stringify(b))); return this; } };
    try { router.handle({ method, url, originalUrl: url, headers, body, query: {} }, res, (e) => done(0, { error: e ? String((e && e.message) || e) : `no route took ${method} ${url}` })); } catch (e) { done(0, { error: String((e && e.message) || e) }); }
  });
}

/** The agent `browserKey` on `profileId` of the keeper `kk` → { env, answer, status, dropped, why }. A first ask makes the lease, and with it
 *  the window of its own the product opens. */
export async function agentDoorEnv({ kk, profileId, browserKey, base = {}, home = '', argv = ['open', 'about:blank'] }) {
  const R = require('../../src/routes/browser.js'), V = require('../../src/browser-verbs.js');
  const no = (why, more = {}) => ({ env: null, answer: null, status: 0, dropped: [], why, ...more });
  try { await kk.attach({ profileId, browserKey, sessionId: SID }); } catch (e) { return no(`the keeper gave no lease: ${String((e && e.message) || e).slice(0, 200)}`); }
  const token = 'vsst_' + 'd'.repeat(24);
  R.setup({ keeper: kk, activeSessions: new Map([[SID, { agentToken: token, _browserKey: browserKey, _browserVariant: 'D', _browserEnv: null, name: 'the agent behind the door' }]]), tasksForSession: () => [] });
  const r = await askRouter(R.router, { url: '/api/agent/browser/resolve', headers: { authorization: `Bearer ${token}` }, body: { handle: '', argv, wrapper: true } });
  const a = r.body || {};
  if (r.status !== 200 || a.kind !== 'attachment' || !Array.isArray(a.env) || !a.env.length) return no(`the door answered ${r.status} ${a.code || a.kind || ''} ${String(a.error || 'no environment').slice(0, 200)}`, { answer: a, status: r.status });
  const built = V.childEnv(base, a, { home, uid: typeof process.getuid === 'function' ? process.getuid() : null });
  if (built.needsConfig) return no('the door named no config: the CLI would compose one of its own', { answer: a, status: r.status });
  const env = {};
  for (const k of new Set([...Object.keys(base), ...Object.keys(built.env)])) if (built.env[k] !== base[k]) env[k] = built.env[k];
  return { env, answer: a, status: r.status, dropped: built.dropped, why: null };
}
