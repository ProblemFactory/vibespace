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
/** A PIECE OF CONFIG IN THE ENVIRONMENT, which the program lays over its files: the model of one start in it. `own` = the piece that stands there already, whose other words stay → its text, or null: `own` is no plain JSON (it may
 *  hold comments), and nothing is laid over what a person wrote */
const CONTENT_VAR = 'OPENCODE_CONFIG_CONTENT';
function contentWithModel(model, own = '') {
  let o = {}; if (own) { try { o = JSON.parse(own); } catch { return null; } if (!o || typeof o !== 'object' || Array.isArray(o)) return null; }
  return JSON.stringify({ ...o, model: String(model) });
}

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
  // ITS TERMINAL (主开发 r19497, r19504). From version 2 on the windows of an account share one background server, which keeps the environment it was begun with. Each terminal of ours is a conversation of its own, so each gets
  // a server of its own, gone with it (not where the person typed `--server`: another choice of the same, and the program refuses the two together). `--model` is no word of that window any more: a picked model goes in the
  // piece of config that the program reads from its environment (measured at 2.7.0: it stands above the home's own file, at a start and at a Resume). `resumeModel`: a Resume is handed the model saved with the conversation
  // or none, never the default for new ones
  terminal: { args: [], resumeFlag: '--session', modelFlag: '--model', promptFlag: '--prompt', resumeModel: 'saved', from: { since: '2.0.0', args: ['--standalone'], not: ['--server'], model: { name: CONTENT_VAR, of: contentWithModel } } },
  // `opencode acp` serves its own conversation over this machine's loopback; 1.x reads the first name, 2.x the second and then the first. Its own client sends the word from 1.14.34 on (read in its source, tag by tag)
  ownWord: serve.OWN_WORD,
});

// row B-6631: where its installer lays it, under the home (src/cli-update-plan.js planRemove)
harness.laidAt = Object.freeze([Object.freeze({ word: '.opencode/bin/opencode', file: '.opencode/bin/opencode' })]);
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
  // row B-333c (src/program-files.js): a person deletes the conversation: OpenCode's service takes it out of its database, with its messages → { went }; it throws by its code (off as it ships: `unavailable`)
  dropOwn: async (id, ids = [id]) => { const its = [...new Set([id, ...ids])]; for (const x of its.reverse()) await serve.facts().deleteSession(x); return { went: its.length }; },   // (its helpers first: while it stands it is in the list, and can be deleted once more)
  /** …and the conversations of its helpers go with it. No branch reads its record: the service copies it */
  relatives: async (ids) => ({ helpers: serve.facts().helpersOf(ids), taken: [], forks: [] }),
  dropsNone: () => !!serve.facts().state().otherVersion,   // from version 2 on nothing that VibeSpace may ask of the program takes a conversation away (src/opencode-two.js): its record stays, whatever runs
  // RESUME CONTINUITY (B-6b6d round 2): OpenCode's OWN session record names the
  // model, so this harness CAN answer "what is this conversation on" and the
  // hook's PRESENCE says so (src/resume-continuity.js — a knob with no source
  // sends nothing on a resume, which for opencode would have quietly dropped
  // `opencode.defaultModel` with nothing taking its place and nothing saying
  // so). v1 list only, shared cache, bounded, never throws: '' when the serve
  // is off (it is opt-in, default OFF) or the session is gone, and the ladder
  // then takes the instance default and LOGS that it did (a chat's; a terminal
  // is handed none then: `terminal.resumeModel`).
  // The generic acpHarness ships no reader — an ACP agent that can name its
  // conversation's model adds one here, exactly like this.
  lastTurnModel: (id) => serve.facts().sessionModel(id),
  /** The RESOLVED config for the read-only permission-rule view (ruling 10):
   *  the serve's **v1** `GET /config`. Never a v2 route — `/api/permission/
   *  saved` boots an OpenCode instance (measured; see the client method). */
  readPermissionConfig: (opts) => serve.facts().readConfig(opts || {}),
  /** Why the store is unavailable right now (user-action error text). */
  unavailableReason: () => serve.facts().reasonUnavailable(),
  /** …asked by who does not know whether it is: null = it runs, or whoever asks it now starts it (switched on, nothing that stands in its way): then it is asked, and waited for */
  offBecause: () => { const st = serve.facts().state(); return st.ready || st.reads || (st.installed && st.autostart !== false && !st.parked && !st.stopped && !st.otherStands) ? null : serve.facts().reasonUnavailable(); },
  serveState: () => serve.facts().state(),
});

module.exports = harness;
