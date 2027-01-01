'use strict';
// WHAT A PROGRAM SAYS BESIDE ITS ASK FOR A PERMISSION (row B-5418). PURE, CJS. The converters kept the tool and its input, and dropped why it is asked: a rule of the person's that asks in every mode looked like an ordinary step (src/team-approval.js askedAlways reads this).
// Kept are the NAMES of the fields that hold something, and Claude's own word for the reason: no value of one.
const holds = (v) => !(v === undefined || v === null || v === false || v === '' || (typeof v === 'object' && !Object.keys(v).length));
/** `request`: as the program sent it · `why`: its own word for the reason, where it has one → { why, fields } */
const askedOf = (request, why = null) => ({ why: typeof why === 'string' && why ? why.slice(0, 60) : null, fields: Object.keys(request || {}).filter((k) => holds(request[k])).map((k) => k.slice(0, 60)).sort().slice(0, 60) });
module.exports = { askedOf };
