'use strict';
// B-ca30 unit 2 (主开发 r9427 fork (a), r9429, r9382 (3)): THE WORDS of the press on a terminal notice that keeps billing paid overage
// («Move now…»). PURE: imports nothing, CJS, so the hub and the confirm dialog (src/lib/pool-terminal-move-dialog.js) share ONE spelling
// of every sentence. The confirm says only what is true at the press: the target the plan chose; «stops billing» only when that target
// does not bill paid overage; the restart sends nothing (it comes back idle); a terminal shows the hub no turn, so whatever runs is said
// to be stopped; the count only while the press row is counted. A refusal is said BY NAME, a cap with its bound and when it frees.
const i18nKey = (s) => s;
const nameOf = (p, id, name) => String((p && p[name]) || (p && p[id]) || '');

/** the confirm's lines for a plan the hub answered ok -> [{key, params}] */
function moveLines(p) {
  const target = nameOf(p, 'to', 'toName'), member = nameOf(p, 'member', 'memberName');
  const lines = [{ key: i18nKey('Move "{title}" from {member} onto {target} now? It ends the conversation and resumes it there, in the same terminal window: nothing is sent into it, so the move bills no turn.'), params: { title: String((p && p.title) || ''), member, target } }];
  lines.push({ key: i18nKey('VibeSpace cannot see whether it is working right now: whatever runs in its terminal is stopped, and anything typed there and not sent is lost.'), params: {} });
  // r9719 MUST 1: the target's money by the pin's one answer; «stops billing» only when it bills nothing (a plan without it is «unknown»)
  const pays = p && Object.prototype.hasOwnProperty.call(p, 'toPays') ? p.toPays : 'unknown';
  if (pays === 'overage') lines.push({ key: i18nKey('{target} bills paid overage too: its turns go on billing paid overage there.'), params: { target } });
  else if (pays === 'credits') lines.push({ key: i18nKey('{member} can bill usage credits past its quota — this conversation will be billed there once its quota is spent.'), params: { member: target } });
  else if (pays === null) lines.push({ key: i18nKey('It stops billing paid overage on {member}.'), params: { member } });
  else lines.push({ key: i18nKey('It is not known yet whether {member} bills past its quota — this conversation may be billed there.'), params: { member: target } });
  if (p && p.counted) lines.push({ key: i18nKey('The spending ceiling counts the restart once, as a turn nobody typed (nothing is sent).'), params: {} });
  return lines;
}

const CAP_BOUND = Object.freeze({ 'hour-cap': 'perIdentityHour', 'day-cap': 'perIdentityDay', 'instance-cap': 'perInstanceDay' });
/** a refusal of the plan or of the press, by its code -> {key, params}. fmtTime(ms) says an instant in the reader's words */
function refusalLine(code, p = {}, { fmtTime = (ms) => new Date(ms).toISOString() } = {}) {
  const target = nameOf(p, 'to', 'toName'), member = nameOf(p, 'member', 'memberName');
  if (CAP_BOUND[code]) {
    const L = p && p.limits && typeof p.limits === 'object' ? p.limits : {};
    const bound = Number.isFinite(Number(L[CAP_BOUND[code]])) ? Number(L[CAP_BOUND[code]]) : null;
    const at = Number(p && p.retryAfter) > 0 ? fmtTime(Number(p.retryAfter)) : null;
    const params = { target, bound: bound == null ? '?' : String(bound), when: at || '' };
    if (code === 'hour-cap') return at ? { key: i18nKey('Not moved: {target} has reached its limit of {bound} turns nobody typed this hour (a restart counts as one). It frees at {when}; the item stays.'), params }
      : { key: i18nKey('Not moved: {target} has reached its limit of {bound} turns nobody typed this hour (a restart counts as one). The item stays.'), params };
    if (code === 'day-cap') return at ? { key: i18nKey('Not moved: {target} has reached its limit of {bound} turns nobody typed today (a restart counts as one). It frees at {when}; the item stays.'), params }
      : { key: i18nKey('Not moved: {target} has reached its limit of {bound} turns nobody typed today (a restart counts as one). The item stays.'), params };
    return at ? { key: i18nKey('Not moved: this VibeSpace has reached its limit of {bound} turns nobody typed today (a restart counts as one). It frees at {when}; the item stays.'), params }
      : { key: i18nKey('Not moved: this VibeSpace has reached its limit of {bound} turns nobody typed today (a restart counts as one). The item stays.'), params };
  }
  switch (code) {
    case 'ended': return { key: i18nKey('The conversation has ended: there is nothing to move.'), params: {} };
    case 'not-terminal': return { key: i18nKey('It no longer runs in a terminal window: the pool moves it by itself.'), params: {} };
    case 'not-in-pool': return { key: i18nKey('It no longer bills a pool: there is nothing to move.'), params: {} };
    case 'nobody': return { key: i18nKey('VibeSpace cannot tell which account serves it now, so nothing is moved.'), params: {} };
    case 'not-paying': return { key: i18nKey('{member} no longer bills paid overage: there is nothing to move.'), params: { member } };
    case 'cross-move': return { key: i18nKey('Its move changes provider: the pool asks that on its own item, so nothing is moved here.'), params: {} };
    case 'payer-unknown': return { key: i18nKey('The pool cannot say right now which account this conversation would go to, so nothing is moved. Try again in a moment; if it stays so, pick its account on its account chip, then end it and resume it.'), params: {} };   // B-b189
    case 'no-target': return { key: i18nKey('The pool has no other account for it now. To move it, end it and resume it: its account chip choice applies then.'), params: {} };
    case 'cannot-serve': return { key: i18nKey('{target} cannot take a turn now, so nothing is moved. The pool asks again on its next pass.'), params: { target } };
    case 'in-flight': return Number(p && p.until) > 0
      ? { key: i18nKey('A restart of it was asked a moment ago: nothing more is asked until {when}. If it has not restarted by then, press again.'), params: { when: fmtTime(Number(p.until)) } }
      : { key: i18nKey('Nothing more is asked for it now.'), params: {} };   // r9776 (6): no time known — nothing more is said than what is true
    case 'pays-changed': return { key: i18nKey('What {target} bills changed since this was shown: nothing was moved. Open it again to see what it bills now.'), params: { target } };   // r9776 (1)
    case 'no-id': return { key: i18nKey('It has no conversation id to resume it by, so nothing can move it: end it and start it again on the account you want.'), params: {} };
    case 'fork-waits': return { key: i18nKey('“{name}” was forked from this conversation and still waits for its first message — send it one, or end it, then resume this conversation.'), params: { name: String((p && p.fork) || '?') } };   // row B-34bd: the resume's own refusal
    case 'in-terminal': return { key: i18nKey('The terminal “{window}” runs this conversation too, or may, so nothing is moved. Terminate that terminal first.'), params: { window: String((p && p.window) || '?') } };   // row B-0848
    case 'overage-in-use': return { key: i18nKey('{target} bills paid overage, and «Allow unattended turns while an account bills paid overage» is off: nothing is moved.'), params: { target } };
    case 'no-answer': return { key: i18nKey('No answer came from the hub, so it is not known whether the move was asked. If it was, nothing restarts from here: the conversation stays where it is, and a press again is refused for up to ten minutes; press again after that.'), params: {} };   // r9776 (d): the restart rode the lost answer: nothing restarts from here
    case 'target-changed': return { key: i18nKey('The pool chose another account since this was shown: nothing was moved. Open it again to see where it goes now.'), params: {} };
    case 'human_only': case 'cross_site': return { key: i18nKey('Only a person on this VibeSpace page can move it.'), params: {} };
    default: return { key: i18nKey('Not moved: the hub refused it ({code}). The item stays.'), params: { code: String(code || '?') } };
  }
}

/** B-ca30 (主开发 r13588 small 2): THE RESTARTS A PRESS HANDED TO A PAGE RUN ONE AFTER ANOTHER — each starts when the one before it has
 *  finished (its old process ended and its resume asked: the page's cold restart answers then), never all at once (a members edit can hand
 *  many). PURE: `startOne(item)` → a promise (or a value). → a promise of how many ran */
async function oneAfterAnother(items, startOne) {
  let n = 0;
  for (const x of Array.isArray(items) ? items : []) { try { await startOne(x); n++; } catch { } }
  return n;
}

module.exports = { moveLines, refusalLine, CAP_BOUND, oneAfterAnother };
