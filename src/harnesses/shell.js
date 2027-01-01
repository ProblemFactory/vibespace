'use strict';
// Plain login-shell terminals — no AI, no chat pipeline (S1).
const { BACKEND_CAPS } = require('../backend-caps');
const { ShellAdapter } = require('../adapters/shell');

module.exports = {
  id: 'shell',
  label: 'Terminal',
  kind: 'terminal',
  caps: BACKEND_CAPS.shell,
  Adapter: ShellAdapter,
  adapterConfig: (cfg) => ({ ptyWrapper: cfg.ptyWrapper }),
  wrapper: null,
  Normalizer: null,
  store: null,
  quota: require('./null-quota.js').NULL_QUOTA, // no quota concept
  // AUTO-RESUME (owner ruling 2026-09-08): NEITHER half. There is no agent to
  // restart a turn on and no quota window to wait for, so the derived caps row
  // is the honest nothing and every surface — the status-bar toggle, the
  // engine's arm, the module's fire — refuses by that row rather than by an id.
  resume: null,
  // SPAWN FACTS (lane dc-ws-create): what src/ws-create.js used to ask as `backend === 'shell'`.
  spawn: {
    homeFallback: true, // a terminal in $HOME is fine: a missing explicit cwd falls back instead of refusing
    loginShell: true,   // a paired device runs ITS user's login shell ($SHELL → UserShell → zsh → bash), argv -l
  },
  settingsPrefix: null,
  settings: null,               // no instance settings (a plain shell has no model, no CLI config)
  configFiles: {},
  refusalOf: null,   // B-e243: a plain shell has no model a vendor could refuse
  nowFrom: Object.freeze({ terminal: null }),   // row B-5418: a shell says nothing of what it does
  compactionSaid: null,   // a shell has no conversation
  artifactsOf: null, // lane artifacts-model: a plain shell never produces a deliverable row (no write record to witness)
  inject: null,
};
