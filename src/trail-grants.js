'use strict';
// WHAT THE BOOK OF DECISIONS SAYS OF A ROW OF THE GRANTS (src/trail.js, src/server/trail.js: who decided what, when and by which right) — PURE. A file of its own: src/grant-model.js is in the program of a paired machine as well, and nobody there writes a line.
const { ENTRY_FIELDS, bareOf, normRow, principalKey } = require('./grant-model.js');

/** Twelve hex of a text that is not to be written down itself (a command's shape, an inline filter): whether it is another one now is all it tells */
const shapeHash = (x) => { const s = JSON.stringify(x); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, '0').slice(-12); };
const whole = (v) => v, commandSaid = (c) => ({ program: String((c && c.program) || '').split('/').pop().slice(0, 40), shape: shapeHash(c) });
const scopeSaid = (s) => ({ ...(s.kind === 'window' ? { any: true } : s.command ? commandSaid(s.command) : { host: s.host, ...(s.tool ? { tool: s.tool } : {}) }), ...(s.until != null ? { until: s.until } : {}), ...(s.source ? { source: s.source } : {}) });
/** EVERY DOOR, AND HOW MUCH AN ENTRY OF IT MAY: the settings of ENTRY_FIELDS in closed words, ids and numbers. A door that is not here, or a field of it that is neither here nor in SETTINGS_UNSAID, is red (test-trail) */
const SETTINGS = Object.freeze({
  'browser-profile': {}, 'automation-key-use': {}, 'automation-key-reach': {}, exit: {}, 'browser-login': {}, connection: {}, 'sign-in-place': {},
  'channel-reach': { level: whole, authority: whole },
  'channel-watch': { notify: whole, mode: whole, digestMinutes: whole, dailyWakeCap: whole, receiptWake: whole, delivery: whole, origin: whole, filterId: whole, filter: shapeHash },
  'channel-api': { tier: whole, perDay: whole, windows: (l) => l.map((w) => ({ cls: w.cls, until: w.until })) },
  window: { origin: whole },
  'group-visibility': { level: whole },
  'vault-use': { hosts: whole, until: whole, tool: whole, toolFor: whole, source: whole, commands: (l) => l.map(commandSaid), scopes: (l) => l.map(scopeSaid) },
  'vault-job': { jobs: whole },
});
/** …and what of a row no line says, with the reason: `<door>.<field>`, `row.<field>`, `entry.<field>` */
const SETTINGS_UNSAID = Object.freeze({
  'vault-use.mac': 'the vault\'s mark over the member: no setting, made anew at every write of the row',
  'vault-job.since': 'when each job was approved: the line\'s own time says it',
  'channel-watch.via': 'the word an agent gave for its watch: no right, and free text',
  'entry.name': 'a display name: a line holds ids', 'entry.at': 'the line has its time', 'entry.by': 'the line has its author, minted',
  'entry.along': 'the hub\'s own mark on whom it left out: the line of that act says the rule', 'entry.looked': 'when the hub last looked for a conversation that is gone: nobody\'s decision',
  'entry.worked': 'an entry of the list as it holds today: such a row is never written',
  'row.at': 'the line has its time', 'row.by': 'read by the rules of this model, and kept as it is; the line has its author, minted',
  'row.rule': 'what a rule matches is the channels\' own record, carried here for a start that completes it', 'row.cleared': 'when a list was emptied, for the same start',
  'row.worked': 'a row that was worked out is never written',
});
/** one entry's settings, as a line says them: `true` where it has none */
function settingsOf(door, e) {
  const out = {}; for (const [f, word] of Object.entries(SETTINGS[door] || {})) if (e[f] !== undefined && e[f] !== null) out[f] = word(e[f]);
  for (const f of ['only', 'keeps']) if (e[f] === true) out[f] = true;
  return Object.keys(out).length ? out : true;
}
/** THE KEYS of the grants in the book: what is decided, by ids. The principal stands last, so a resource may hold any sign */
const trailKeys = Object.freeze({ grant: (door, resource, who) => `grant|${door}|${resource}|${who}`, except: (door, resource, who) => `except|${door}|${resource}|${who}`, block: (door, resource, who) => `block|${door}|${resource}|${who}` });
/** WHAT ONE CHANGE OF A ROW DECIDED: the row before and after (null: none) → [{ k, from, to }], `null` = is not there. Over `to`, `except` and `blocks`, each entry with its settings, so one that stays and may more now shows.
 *  A row this release cannot read let nobody in: whoever a repair names is let in by it. Whom such a row left out is named where that can be read (the store names the rest, src/server/grants-store.js) */
function setsOf(before, next) {
  const row = next || before, n0 = before ? normRow(before) : null, was = n0 && n0.ok ? n0.row : null, out = [], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const over = (key, a, b) => { for (const [k, v] of b) { const had = a.has(k) ? a.get(k) : null; if (!same(had, v)) out.push({ k: key(row.door, row.resource, k), from: had, to: v }); } for (const [k, v] of a) if (!b.has(k)) out.push({ k: key(row.door, row.resource, k), from: v, to: null }); };
  const people = (list, as) => new Map((Array.isArray(list) ? list : []).map((e) => [principalKey(bareOf(e)), e]).filter(([k]) => k).map(([k, e]) => [k, as(e)]));
  over(trailKeys.grant, people(was && was.to, (e) => settingsOf(row.door, e)), people(next && next.to, (e) => settingsOf(row.door, e)));
  over(trailKeys.except, people(was ? was.except : before && before.except, () => true), people(next && next.except, () => true));
  const blocks = (r) => new Map((r && Array.isArray(r.blocks) ? r.blocks : []).filter(Boolean).map((b) => [String(b.key), true])); over(trailKeys.block, blocks(was), blocks(next));
  return out;
}
/** does an entry of this door go on under a changed id of its conversation (moveConversationKey: a row whose members the vault marks stays as it is) */
const movesWithId = (door) => !Object.values(ENTRY_FIELDS[door] || {}).includes('mac');

module.exports = { settingsOf, setsOf, trailKeys, SETTINGS, SETTINGS_UNSAID, movesWithId };
