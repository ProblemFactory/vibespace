'use strict';
/**
 * BACKEND READINESS FOR ONBOARDING — `GET /api/backend-status`.
 * Extracted VERBATIM from server.js (2026-09-13) so the channels wiring
 * stanza fits inside the size ratchet: this is a MECHANISM (machine probes +
 * an orchestrator-side composition over the account roster), not bootstrap,
 * so by the routing table it belongs under src/server/.
 *
 * Is each CLI installed and logged in? Login detection is best-effort file
 * existence — it NEVER spawns the CLIs.
 *
 * R1 (three-tier): the machine facts come from the SHARED probe module — the
 * same implementation the device daemon serves as `probe-cli` for remote
 * machines. This route is device #0's in-process call (CS amendment #2: shared
 * implementation, no socket transit). Orchestrator-only composition (env-key
 * overlay, named-account counts) layers on after.
 *
 * THE CLI PATHS ARE CHECKED AT EVERY READ (lane antigravity-card-fixes, the
 * owner 2026-10-20: 「Antigravity CLI 未安装」 for an agy installed after the hub
 * booted): `cliCmds.check` re-validates each registered CLI's resolved path (an
 * uninstall shows) and looks an unresolved one up again — bounded (one lookup
 * per CLI per RECHECK_MS), or now when a person asked (`?recheck=1`: Manage
 * agents after Install, and its Re-check). A path found is adopted for spawns.
 * Lane cli-shell-truth: the check asks the person's LOGIN SHELL (src/server/cli-cmd.js) and every row carries the
 * observed census (`provenance`, `shell`, `askedAt`, `answer`, `unanswered`, `hubPath`, `hint`).
 */
function create({ app, machineProbes, accounts, activeSessions = null, refreshPids = undefined, claudeCmd, codexCmd, cliCmds = null, adapters = null,
  setup = require('./harness-setup.js').create({ sessions: () => activeSessions || new Map(), pids: refreshPids }), inImageLayer = require('../image-stamp.js').inImageLayer } = {}) {
  if (!app) throw new Error('backend-status-route: app is required');

  // WHERE A HARNESS'S OWN SANDBOX DOES NOT WORK (row B-73e4): `?only=noSandbox` answers that alone, { <harness>: { noSandbox: true } } for each whose check here answered no. The New
  // Session form asks it at every open, so it is a reply of its own: the whole reply below asks the login shell and starts each CLI for its version
  const noSandbox = (id) => { try { const ad = adapters ? adapters.get(id) : null; return !!(ad && typeof ad.sandboxMissing === 'function' && ad.sandboxMissing()); } catch { return false; } };
  app.get('/api/backend-status', async (req, res) => {
    if (String(req.query?.only || '') === 'noSandbox') return res.json(Object.fromEntries(require('../harnesses').list().filter((h) => noSandbox(h.id)).map((h) => [h.id, { noSandbox: true }])));
    // row B-1c52: `?only=interactive` = { <harness>: { interactive: true } } where a conversation can start in Chat (interactive) here: its row in New Session stands for nobody else
    if (String(req.query?.only || '') === 'interactive') return res.json(Object.fromEntries(require('../harnesses').list().filter((h) => require('./interactive-start.js').offered(h.id)).map((h) => [h.id, { interactive: true }])));
    // row B-6631: `?only=installs` = the installs a person began that still stand, { <harness>: { at, runs, each: { <its terminal>: runs } } }: what the window of one asks before it closes
    if (String(req.query?.only || '') === 'installs') return res.json(await setup.installs());
    const force = String(req.query?.recheck || '') === '1';
    const live = {};
    if (cliCmds && typeof cliCmds.check === 'function') {
      let over = null; try { over = await setup.ended(); } catch { over = null; }   // row B-6631: behind an install that is over the shell is asked now, as at a person's press: it was one
      try { await Promise.all(cliCmds.ids().map(async (id) => { live[id] = await cliCmds.check(id, { reask: force || !!(over && over.ids.has(id)) }); })); if (over) over.seen(); } catch { } // ?recheck=1 = a PERSON's press: the shell asked now
    }
    const cmdOf = (id) => (id in live ? live[id] : (cliCmds?.current?.(id) ?? null));
    let out;
    try { out = await machineProbes.cliFacts({ claudeCmd: live.claude || cliCmds?.current?.('claude') || claudeCmd, codexCmd: live.codex || cliCmds?.current?.('codex') || codexCmd }); } catch { out = { claude: {}, codex: {} }; }
    if (!out.claude.loggedIn && process.env.ANTHROPIC_API_KEY) { out.claude.loggedIn = true; out.claude.loginMethod = 'env-key'; }
    // Named-account nuance (2.267.1): under full pooling the MACHINE login
    // legitimately idles to token-less — count usable named identities so the
    // client can say what's actually true instead of "not logged in".
    // 主开发 r3132 (d): the accounts list UNREAD — its counts below are «not known», never «no named login»: the reply carries the fact
    { const accountsHeld = (() => { try { const h = accounts && typeof accounts.held === 'function' ? accounts.held() : null; return h ? { code: h.code || 'unread', at: Number(h.at) || null } : null; } catch { return { code: 'held-unknown', at: null }; } })(); if (accountsHeld) out.accountsHeld = accountsHeld; }
    try {
      const l = accounts.list();
      out.claude.namedLoggedIn = (l.accounts || []).filter((a) =>
        (a.backend || 'claude') === 'claude' && (a.loggedIn || (!a.pooled && a.type === 'api'))).length;   // an API-key account by its TYPE (B-ba7d: the list carries no key tail)
      if (out.codex) out.codex.namedLoggedIn = (l.accounts || []).filter((a) => a.backend === 'codex' && a.loggedIn).length; // onboarding readiness per backend (2.369.21)
      // B-360d: a named login whose sign-in is not read yet (or could not be read) is counted APART — the chip says «reading»,
      // never «Log in», for an account that may well be signed in
      const count = (be, st) => (l.accounts || []).filter((a) => (a.backend || 'claude') === be && a.facts && a.facts.state === st).length;
      out.claude.namedUnread = count('claude', 'unread'); out.claude.namedUnreadable = count('claude', 'unreadable');
      if (out.codex) { out.codex.namedUnread = count('codex', 'unread'); out.codex.namedUnreadable = count('codex', 'unreadable'); }
    } catch {}
    // A harness whose DESCRIPTOR answers its own machine facts (creds.machineStatus — antigravity, lane
    // antigravity-harness): a stat only; its named-login count rides the same row. Its version is the program's own word, asked once a file (row B-6631; `agy --version` asks no network: B-2063's record), beside the others
    try {
      const l = accounts.list(), its = require('../harnesses').list().filter((h) => h.creds && typeof h.creds.machineStatus === 'function' && !out[h.id]), said = Object.fromEntries(await Promise.all(its.map(async (h) => [h.id, setup.versionHere ? await setup.versionHere(h.id, cmdOf(h.id), force).catch(() => null) : null])));
      for (const h of require('../harnesses').list()) {
        if (!h.creds || typeof h.creds.machineStatus !== 'function' || out[h.id]) continue;
        out[h.id] = { ...h.creds.machineStatus({ cmd: cmdOf(h.id) }), ...(said[h.id] ? { version: said[h.id] } : {}), namedLoggedIn: (l.accounts || []).filter((a) => a.backend === h.id && a.loggedIn).length, namedUnread: (l.accounts || []).filter((a) => a.backend === h.id && a.facts && a.facts.state === 'unread').length, namedUnreadable: (l.accounts || []).filter((a) => a.backend === h.id && a.facts && a.facts.state === 'unreadable').length }; // the CHECKED path (null = not installed now)
      }
    } catch {}
    // A PROGRAM THAT KEEPS ITS OWN SIGN-INS (row B-6631; OpenCode): its row is made by src/server/harness-setup.js, with what a person needs to get it and an install that stands
    try { for (const [id, row] of Object.entries(await setup.rows({ cmdOf, force }))) if (!out[id]) out[id] = row; } catch {}
    // THE OBSERVED CENSUS (lane cli-shell-truth): per CLI where it was found and by whom — provenance 'shell' (the
    // person's login shell) / 'hub-path' (the hub's own walk) / 'boot' (a configured path), the shell asked, when, why
    // it could not be asked, the hub's PATH as a HINT. A CLI the shell did not find is NOT installed here, whatever the
    // hub's own PATH holds (a hint, never a spawn).
    try {
      for (const id of cliCmds && typeof cliCmds.census === 'function' ? cliCmds.ids() : []) {
        const c = cliCmds.census(id);
        if (!c || !out[id]) continue;
        const { missing, ...row } = c;
        Object.assign(out[id], row);
        if (missing && live[id] == null) { out[id].installed = false; out[id].cmdPath = null; out[id].version = null; }
      }
    } catch {}
    // A COPY THAT GOES WITH THE IMAGE (row B-e243): the probe's `install` says a copy lies outside the home; on a VibeSpace
    // image whose home a rebuild keeps, that copy is the image's — `install.inImage: true`. The hub's word about ITS machine,
    // laid on the probe's one fact (the page reads both off the row); absent wherever anything is not known.
    try {
      const outside = Object.values(out).filter((r) => r && r.install && r.install.userLocal === false);
      await Promise.all(outside.map(async (r) => { if ((await inImageLayer(r.install.binPath)) === true) r.install.inImage = true; }));
    } catch {}
    // THE COMMAND SANDBOX (lane lg-providers, 主开发 r5751): a harness that DECLARES `sandbox` and is installed here (after the census: a CLI the shell did not find is not) carries this
    // machine's fact (the check starts at the first ask, off the loop — the route never waits; the answer is kept until the next start)
    try {
      for (const h of require('../harnesses').list()) {
        if (!h.sandbox || h.sandbox.needs !== 'nested-proc' || !out[h.id] || out[h.id].installed === false) continue;   // the one check the probes know
        out[h.id].sandbox = (typeof machineProbes.nestedProcPeek === 'function' ? machineProbes.nestedProcPeek() : null) || { state: 'checking', why: 'the check runs once, off the loop' };   // never waited for here
      }
    } catch {}
    res.json(out);
  });
}

module.exports = { create };
