// fork-world.mjs — THE ONE WORLD of a fork's four suites (the ten-second rule of a fast row; lane bl-accounts, rows B-a545 / B-4492 / B-22bb): test-fork-keeps (the rule, the roads, the wiring), test-fork-dialog and
// test-fork-dialog-pays (the dialog) and test-fork-pays (whose account it runs on) import it. Every line below is test-fork-keeps's own setup, moved word for word: the page's own fork functions over the world of the stated picks (scripts/stated-picks-world.mjs),
// the create, the program's first record and what lands with each of the two; the hub's answer to who pays, and the page's functions that ask it. Each suite builds its own scratch folders and copies, in its own process.
// NOT a test-*.mjs on purpose: the tier census would demand a tier.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { REPO, J, loadLifecycle } from './layout-dup-world.mjs';
import { quiet } from './live-run-world.mjs';
import { require, read, M, W, CWD, flag, OPS, WC_REL, PAGESRC, INST, NAME, CID, world } from './stated-picks-world.mjs';
import path from 'node:path';
export const FS_REL = 'src/server/fork-start.js', START = require(path.join(REPO, FS_REL)), FSSRC = read(FS_REL);
export const H = require(path.join(REPO, 'src/harnesses'));
export const WCSRC = read(WC_REL), create = (from, to, why) => M.load(WC_REL, anchored(WCSRC, from, to, why), why.replace(/[^a-z]+/gi, '-').slice(0, 24)), start = (from, to, why) => M.load(FS_REL, anchored(FSSRC, from, to, why), why.replace(/[^a-z]+/gi, '-').slice(0, 24));
// ── a fork's whole way: the page's own function, the create, the program's first record, the notify at which the picks land ────────────
export const REAL = ['./fork-dialog.js', './fork-groups.js', '../conversation-spec.js'], installReal = await loadLifecycle(PAGESRC, { real: REAL });
const PARTS = ['forkSession', 'forkFromMessage', '_openForkDialog', '_defaultForkName', '_doForkSession', '_openStartNow', '_forkPays', '_forkPaysNow', '_payerName', '_forkPaid'];
/** `whole` = that page's own `createSession` too: else the frame is built by the world's, whatever `install` was made of */
export const pageOf = (w, inst = INST, install = installReal, whole = false) => { const P = w.page(); class L { } install(L); for (const k of whole ? [...PARTS, 'createSession'] : PARTS) P.app[k] = L.prototype[k].bind(P.app); P.app._getBackendSessionDefaults = () => ({ ...inst }); OPS.provide({ userState: () => w.state() }); return P; };
export const srcInfo = (id, o = {}) => ({ backend: 'claude', backendSessionId: id, sessionId: id, cwd: CWD, name: NAME, webuiMode: 'chat', ...o });
/** `kept` = what is saved with the source, `live` = it runs now, `inst` = the instance's defaults, `ask` = laid over the page's frame, `at` = the message it is forked from, `hub` = the world's own parts → what the fork was started with, and what is saved with each of the two */
export const forked = async (kept, { live = null, inst = INST, ask = {}, info = {}, hub = {}, install, whole = false, held = false, at = null } = {}) => {
  const w = world(hub), SRC = CID(), OWN = CID(), backend = info.backend || 'claude', key = `${backend}:${SRC}`;
  const { account = '', ...picks } = kept || {}; if (kept) w.R.savePicks([{ key, config: picks }]);
  if (live) w.live('src-run', backend, { _startedByKey: false, backendSessionId: SRC, ...(backend === 'claude' ? { claudeSessionId: SRC } : {}), ...live });
  const P = pageOf(w, inst, install, whole); await quiet(() => P.app._doForkSession(srcInfo(SRC, info), 'go on', at));
  if (account) OPS.provide({ userState: () => { const st = w.state(), all = st.sessionConfigs || {}; return { ...st, sessionConfigs: { ...all, [key]: { ...(all[key] || {}), account } } }; } });   // (the account is laid over what the hub reads: `src` names the other picks alone)
  if (held) OPS.provide({ userState: () => { throw Object.assign(new Error('held'), { code: 'store_unread' }); } });
  const frame = { ...P.creates[0], ...ask }, sent = [], before = new Set(w.active.keys());
  const sp = await quiet(() => w.H.handle({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, JSON.parse(J(frame))));
  const [id, session] = [...w.active.entries()].find(([k]) => !before.has(k)) || [], run = { id, session, sp, errs: sent.filter((m) => m.type === 'error').map((m) => m.message) };
  if (!session) return { frame, started: false, code: (sent.find((m) => m.type === 'error') || {}).code, said: run.errs.join(' | '), src: w.saved(key) };
  const out = { w, run, frame, started: true, created: sent.find((m) => m.type === 'created') || {}, permission: backend === 'codex' ? sp.env.CODEX_WEBUI_PERMISSION_MODE || null : flag(run, '--permission-mode'), model: flag(run, '--model'), effort: flag(run, '--effort'), deny: flag(run, '--disallowedTools'), allow: flag(run, '--allowedTools'), args: sp.args };
  await quiet(async () => w.notify()); out.waiting = w.saved(key);
  if (backend === 'claude' && session.mode === 'chat') { const cli = w.cli(run); await cli.feed(w.init(OWN, { permissionMode: out.permission || 'default' })); await quiet(async () => w.notify()); out.own = w.saved('claude:' + OWN); out.c = { run, cid: OWN, key: 'claude:' + OWN, cli }; }
  out.src = w.saved(key);
  return out;
};
// WHO PAYS (row B-22bb): the hub's answer over a source as the hub holds it (a run of it, or the kept record the next Resume is answered from), and the page's own functions over an accounts list. A page's row of an ended
// conversation names no account (src/lib/sidebar.js `_merge`), so none is given one here
export const SESS = require(path.join(REPO, 'src/routes/sessions.js')), PAYS = [...REAL, './agent-meta.js', '../resume-account.js'], PAY_PARTS = ['_forkPays', '_forkPaysNow', '_payerName', '_forkPaid', '_askHostLogin', '_resumeAccountVerdict', '_resumePays', 'resumeAccountCheck', '_hostOwnLogin', '_hostLabel', '_hostSends'], paysPage = (text = PAGESRC) => loadLifecycle(anchored(text, "import { t } from './i18n.js';", 'const t = (s, p = {}) => String(s).replace(/\\{(\\w+)\\}/g, (m, k) => (k in p ? p[k] : m));', 'its words are filled, as a person reads them'), { real: PAYS }), installPays = await paysPage();
export const acctRow = (id, more = {}) => ({ ...W.ACCOUNTS[id].rec, backend: 'claude', ...(W.ACCOUNTS[id].rec.type === 'pooled' ? { pooled: true, memberOptions: ['sub-a1'] } : { loggedIn: true }), ...more });
export const acctList = (ids = ['sub-a1', 'sub-b2', 'pool-p1'], more = {}) => ({ answered: true, accounts: ids.map((x) => (typeof x === 'string' ? acctRow(x) : x)), defaultAccountId: 'sub-b2', subscription: { loggedIn: true }, ...more });
/** `run` = the account its run is on now ('' = the machine's own login, null = it does not run), `ended` = the one its kept record names, `listed` = some run is listed whose files are still being read ('record': whose record could not be read, which this hub does not try again) → that run, as the hub holds it */
export const sourceOf = (w, cid, { run = null, ended = null, more = {}, listed = false } = {}) => { if (listed) w.live('cw-9-9', 'claude', { backendSessionId: null, claudeSessionId: null, _metaUnread: { sock: 'cw-9-9', socketPath: '/x', ...(listed === 'record' ? {} : { why: 'files' }) } }); SESS._noteSweptRows(ended === null ? [] : [{ backend: 'claude', sessionId: cid, backendSessionId: cid, cwd: CWD, name: NAME, mode: 'chat', status: 'stopped', accountId: ended, kept: 'cw-1-1.json' }]);
  return run === null ? null : w.live('src-run', 'claude', { backendSessionId: cid, claudeSessionId: cid, _startedByKey: false, _accountId: run || null, ...more }); };
export const paying = (app, { list = acctList(), page = installPays } = {}) => { class L { } page(L); for (const k of PAY_PARTS) app[k] = L.prototype[k].bind(app); app._accounts = list; return app; };
/** the hub's list of providers answers so for «pv-gone», while `fn` runs (src/server/provider-spawn.js modelFor) */
export const withProvider = async (answer, fn) => { const was = W.accounts.providerModelFor; W.accounts.providerModelFor = (id, ...m) => (id === 'pv-gone' ? answer : was(id, ...m)); try { return await fn(); } finally { W.accounts.providerModelFor = was; } }, REMOVED = { ok: false, code: 'provider-unknown', message: 'unknown model provider pv-gone — it was removed' };
