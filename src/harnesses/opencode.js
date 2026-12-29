'use strict';
// OpenCode (anomalyco) — the FIRST ACP harness (S8, owner decision 2026-09-05:
// OpenCode over Gemini CLI). `opencode acp` speaks ACP v1 (verified 1.18.29:
// loadSession + sessionCapabilities {close, fork, list, resume}, prompt
// image/embeddedContext, config options model + mode(build|plan),
// available_commands_update with the user's skills/commands). Models come from
// the agent's own provider config (models.dev catalog; `opencode auth login`)
// — VibeSpace holds no OpenCode credential.
//
// STORE (S9, B-03f2): opencode keeps sessions in its own sqlite
// (~/.local/share/opencode/opencode.db); there is no per-conversation file to
// locate (locate → null stays). The store FACTS come from `opencode serve`
// through src/opencode-serve.js (one lazily started instance per VibeSpace,
// installed by cli-env): discover = the serve session list (10s cache,
// negative cache, 1.5s budget — never stalls the poll), createReader = a
// serve-backed AcpSessionMessages whose records are rebuilt from
// /session/:id/message (a live session keeps reading its wrapper journal),
// forkSession = POST /session/:id/fork (ws-create mints the fork id BEFORE the
// spawn and resumes it; capsOf('opencode').fork flips only on the OpenAPI
// evidence), no forkChain (OpenCode records no fork parent — a fork is a
// copied session with "(fork #n)" in its title; parentID means a sub-agent
// child, not a fork).
const { acpHarness, updateOf } = require('./acp');
const serve = require('../opencode-serve');

const harness = acpHarness({
  id: 'opencode',
  label: 'OpenCode',
  // no billing row (the agent holds its own login); modelLock true = the status bar's lock item as before
  // (the turn-end re-pin in usage-pool-engine is protocol-neutral)
  ui: { billing: null, effortReport: null, effortLevels: null, modelLock: true, legacyIds: false, resumeResend: false, subagents: 'none', statusBar: { context: 'reported', cache: false, odometer: false, model: true, duration: false, windows: null } },
  command: 'opencode',
  args: ['acp'],
  store: {
    locate: () => null,
  },
  brand: '/brand/opencode.svg',
  terminal: { args: [], resumeFlag: '--session', modelFlag: '--model' },
  // `opencode acp` serves its own conversation over this machine's loopback; 1.x reads the first name, 2.x the second and then the first. Its own client sends the word from 1.14.34 on (read in its source, tag by tag)
  ownWord: { names: ['OPENCODE_SERVER_PASSWORD', 'OPENCODE_PASSWORD'], since: '1.14.34' },
});

// it has no mode of its own that asks before each act, so it names none (`strictestPermission`)
harness.spawn = { permissionOrder: harness.caps.modeOrder, ownModes: true };

// ITS COMPACTION (row B-c19d; read in its source at 2.6.7): to a client that does not ask for the protocol's word, our wrapper among them, it lays the same on a `session_info_update`. A helper's comes under its PARENT's name, with its own
// on it: the parent holds what it held
const protocols = harness.compactionSaid;
harness.compactionSaid = Object.freeze({ words: ['"opencode/compaction"', ...protocols.words], of: (r) => {
  const u = updateOf(r), more = u._meta || {}, c = more['opencode/compaction']; if (more['opencode/child-session']) return null;
  return c && u.sessionUpdate === 'session_info_update' ? (c.status === 'completed' && c.messageId ? { id: String(c.messageId), at: r.ts } : null) : protocols.of(r);
} });

Object.assign(harness.store, {
  // The background service is OPT-IN and lives behind a built-in plugin
  // (2026-09-07 owner decision, default OFF): naming it here is how the
  // client learns which control surface turns this store on — cli-env puts
  // plugins.serviceState(servicePlugin) on the /api/home harness row.
  servicePlugin: serve.SERVICE_PLUGIN_ID,
  // async ({activeSessions}) → session entries; [] (silently) until the serve
  // instance is up, when the CLI is missing, or while negative-cached
  discover: ({ activeSessions } = {}) => serve.facts().discover({ activeSessions }),
  // (session, sessionId, {buffersDir, live}) — live sessions read the journal;
  // the synthetic stopped shape loads from the serve on prepare()
  createReader: (session, sessionId, opts) => new serve.OpencodeServeSessionMessages(session, sessionId, { ...(opts || {}), facts: serve.facts() }),
  // (id, {cwd}) → the NEW Session {id, title, directory, …}; throws LOUDLY
  // (not installed / parked / unreachable / no fork endpoint / 404)
  forkSession: (id, opts) => serve.facts().forkSession(id, opts || {}),
  // RESUME CONTINUITY (B-6b6d round 2): OpenCode's OWN session record names the
  // model, so this harness CAN answer "what is this conversation on" and the
  // hook's PRESENCE says so (src/resume-continuity.js — a knob with no source
  // sends nothing on a resume, which for opencode would have quietly dropped
  // `opencode.defaultModel` with nothing taking its place and nothing saying
  // so). v1 list only, shared cache, bounded, never throws: '' when the serve
  // is off (it is opt-in, default OFF) or the session is gone, and the ladder
  // then takes the instance default and LOGS that it did.
  // The generic acpHarness ships no reader — an ACP agent that can name its
  // conversation's model adds one here, exactly like this.
  lastTurnModel: (id) => serve.facts().sessionModel(id),
  /** The RESOLVED config for the read-only permission-rule view (ruling 10):
   *  the serve's **v1** `GET /config`. Never a v2 route — `/api/permission/
   *  saved` boots an OpenCode instance (measured; see the client method). */
  readPermissionConfig: (opts) => serve.facts().readConfig(opts || {}),
  /** Why the store is unavailable right now (user-action error text). */
  unavailableReason: () => serve.facts().reasonUnavailable(),
  serveState: () => serve.facts().state(),
});

module.exports = harness;
