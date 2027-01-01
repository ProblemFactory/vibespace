'use strict';
// A RIGHT INSIDE A TEAM, BY THE NAME THAT THE PERSON'S PAGE HAS FOR IT (the page the person accepted on 2027-01-01 has ten; the hub gives nine, src/team-rights.js). PURE (CJS), read by both, so no list of them goes over the wire.
//   The page's ten (src/team-tree.js ACTS): open · task, give out and judge tasks · set, the settings of others · move, under another label · stop · archive · label, make and change labels · say · ask, go to the person itself · billed, use an account billed by use.
//   task, move and label come with leading a team or a label and with nothing else; everybody may say; billed is a right of its own kind, with an amount and an end. So these five are no right that the hub gives by itself.
//   give (let others do something, and keep things from them) and counts (see how much the others write to each other) are none of the ten: whoever leads has them, and where one has such a right by itself the page says it in its own words (ASIDE).
const PAGE = Object.freeze({ open: ['open'], end: ['stop', 'archive'], set: ['set'], words: ['set'], context: ['set'], report: ['ask'], ask: ['ask'], give: [], counts: [] });
const ASIDE = Object.freeze(['give', 'counts']), LEADS = Object.freeze(['task', 'move', 'label']);
/** the page's names of a right of the hub's → [names], none: one of ASIDE, or no right at all */
const onPage = (act) => (Object.hasOwn(PAGE, act) ? [...PAGE[act]] : []);
/** …the rights of the hub's that the page gives by one of its names → [acts]: of `ask` both, to speak first and to put a question; none: it is not given by itself */
const ofPage = (name) => Object.keys(PAGE).filter((act) => PAGE[act].includes(name));
module.exports = { onPage, ofPage, ASIDE, LEADS };
