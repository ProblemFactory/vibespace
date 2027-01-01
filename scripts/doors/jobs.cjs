'use strict';
// The doors of «jobs»: one row a door. What a row says, and how it is held against the code: scripts/lib/doors-model.mjs.
module.exports = [
  { at: 'GET /api/agent/jobs', who: 'agent', by: "a conversation's own token", layer: 'read' },
  { at: 'POST /api/agent/jobs', who: 'agent', by: "a conversation's own token", layer: 'act', changes: 'a background command of an agent: starts, stops' },
  { at: 'GET /api/agent/jobs-docs', who: 'agent', by: "a conversation's own token", layer: 'read' },
  { at: 'GET /api/agent/jobs/:ref', who: 'agent', by: "a conversation's own token", layer: 'read' },
  { at: 'POST /api/agent/jobs/:ref/:act', who: 'agent', by: "a conversation's own token", layer: 'act', changes: 'a background command of an agent: starts, stops' },
  { at: 'GET /api/jobs', who: 'sign-in', layer: 'read' },
  { at: 'POST /api/jobs', who: 'sign-in', also: ['page', 'its port is to be public'], layer: 'act', changes: "starts a command in the person's name" },
  { at: 'GET /api/jobs-escapes', who: 'sign-in', layer: 'read' },
  { at: 'GET /api/jobs-wake-grants', who: 'sign-in', layer: 'read' },
  { at: 'GET /api/jobs/:id', who: 'sign-in', layer: 'read' },
  { at: 'POST /api/jobs/:id/:act', who: 'sign-in', layer: 'act', changes: 'a background command: stops it, runs it again, puts it away' },
  { at: 'GET /api/jobs/held', who: 'sign-in', layer: 'read' },
  { at: 'POST /api/jobs/seen', who: 'sign-in', layer: 'act', changes: 'a job was looked at' },
];
