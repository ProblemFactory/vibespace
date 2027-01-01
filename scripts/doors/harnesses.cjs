'use strict';
// The doors of «harnesses»: one row a door. What a row says, and how it is held against the code: scripts/lib/doors-model.mjs.
module.exports = [
  { at: 'POST /api/accounts/cli-check-again', who: 'no-token', by: '/^Bearer/', layer: 'act', changes: 'checks an installed program against a stand-in' },
  { at: 'GET /api/agent-hooks', who: 'sign-in', layer: 'read' },
  { at: 'POST /api/agent-hooks/install', who: 'page', by: 'ownPress', layer: 'act', changes: "VibeSpace's lines in the settings of agents' programs" },
  { at: 'POST /api/agent-hooks/uninstall', who: 'sign-in', layer: 'act', changes: "VibeSpace's lines in the settings of agents' programs" },
  { at: 'GET /api/available-models', who: 'sign-in', layer: 'read' },
  { at: 'GET /api/backend-status', who: 'sign-in', layer: 'read' },
  { at: 'POST /api/cli-config/apply', who: 'sign-in', layer: 'act', changes: "VibeSpace's lines in the settings of agents' programs" },
  { at: 'GET /api/cli-copies', who: 'no-token', by: 'pressBearer', layer: 'read' },
  { at: 'POST /api/cli-copies/use', who: 'page', by: 'ownerPageWhy', layer: 'act', changes: "an agent's program on this machine: updated, removed, chosen" },
  { at: 'POST /api/cli-models/open', who: 'page', by: 'modelsMint', layer: 'act', changes: 'the list of models a program knows' },
  { at: 'POST /api/cli-models/refresh', who: 'page', by: 'modelsMint', layer: 'act', changes: 'the list of models a program knows' },
  { at: 'GET /api/cli-registration', who: 'sign-in', layer: 'read' },
  { at: 'POST /api/cli-registration/draft', who: 'sign-in', layer: 'act', changes: "VibeSpace's lines in the settings of agents' programs" },
  { at: 'POST /api/cli-remove', who: 'page', by: 'ownerPageWhy', layer: 'act', changes: "an agent's program on this machine: updated, removed, chosen" },
  { at: 'POST /api/cli-remove/read', who: 'page', by: 'ownerPageWhy', layer: 'read' },
  { at: 'GET /api/cli-update', who: 'no-token', by: 'pressBearer', layer: 'read' },
  { at: 'POST /api/cli-update', who: 'page', by: 'ownerPageWhy', layer: 'act', changes: "an agent's program on this machine: updated, removed, chosen" },
  { at: 'POST /api/local-oracle/:id', who: 'sign-in', layer: 'act', changes: 'asks an installed program what it may do' },
  { at: 'GET /api/opencode/state', who: 'sign-in', layer: 'read' },
];
