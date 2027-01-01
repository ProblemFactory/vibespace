'use strict';
// WHAT A PROGRAM SAYS BESIDE ITS ASK FOR A PERMISSION (row B-5418). PURE, CJS. The converters kept the tool and its input, and dropped why it is asked: a rule of the person's that asks in every mode looked like an ordinary step (src/team-approval.js saysMore reads this).
// Kept are the NAMES of the fields that hold something, Claude's own word for the reason, and of one field what it holds: the path that it stopped for (`blocked_path` → `paths`), which says nothing by its name alone. Of no other a value.
const holds = (v) => !(v === undefined || v === null || v === false || v === '' || (typeof v === 'object' && !Object.keys(v).length));
/** one path, as recorded, or several; anything else is no path: the name stands there, and nobody can say where it points */
const pathsOf = (v) => { const l = Array.isArray(v) ? v : [v]; return l.length && l.length <= 20 && l.every((p) => typeof p === 'string' && p && p.length <= 4096) ? { paths: l } : {}; };
/** …and one that says something by being there, also where it holds «no»: Claude names it with a step that it looked at more closely */
const THERE = Object.freeze(['classifier_approvable']);
/** `request`: as the program sent it · `why`: its own word for the reason, where it has one → { why, fields, paths? } */
const askedOf = (request, why = null) => ({ why: typeof why === 'string' && why ? why.slice(0, 60) : null, fields: Object.keys(request || {}).filter((k) => holds(request[k]) || (THERE.includes(k) && request[k] !== undefined && request[k] !== null)).map((k) => k.slice(0, 60)).sort().slice(0, 60), ...pathsOf(request && request.blocked_path) });
module.exports = { askedOf };
