'use strict';
/**
 * page-end — AN END A PERSON PRESSES ON A PAGE NAMES A PROCESS, NEVER A NUMBER ALONE (row B-55ac, 主开发 r16035 / r16039).
 *
 * A page draws a process it was told of seconds or hours ago; the press comes later. A machine hands a number out again: the
 * press then named whatever held the number NOW, and the test of kind beside it («is it a claude?») passes for the wrong
 * conversation's claude. So every such row carries the process's START beside its number (src/proc-identity.js's token), the
 * page hands both back, and the hub ends by both through the product's ONE verdict. The three doors: Terminate on a conversation
 * of this machine (src/routes/sessions.js) and of a paired one (src/hosts.js killRemotePid, the verdict's sh twin), the Kill of
 * an orphaned listener (src/port-forward.js killOrphan).
 *
 *   askedEnd(pid, start, {machine})   what the page asked → { pid, start } | throws by name (nothing was signalled)
 *   endShown(asked, {…})              this machine's end: the verdict, the door's own test, the signal → { ok: true, gone }
 *   endRefusal(code, {pid, machine})  the refusal the doors throw: an Error with { status, code, i18n }
 *   endRefusalBody(err)               …as a route's answer | null for any other error
 *
 * A PAGE OF AN EARLIER VIBESPACE hands the number alone (no `start` at all): refused by its own name, so the person is told to
 * reload; a row whose start nobody could read (`start: null`) is refused by another. Nothing falls back to the bare number.
 * The boot id is not asked: a row is a reading of a running machine, and after a restart the same number would have to be given
 * to a process of the same kind at the same tick after the boot.
 */
const PI = require('../proc-identity.js');
const i18nKey = (k) => k;   // the extraction marker scripts/i18n-extract.mjs reads (zh/ja: src/lib/i18n-zh.js / i18n-ja.js)

const WORDS = Object.freeze({
  end_page_old: i18nKey('Nothing was ended: this page is older than VibeSpace and did not say which process it showed. Reload the page, then try again.'),
  end_no_start: i18nKey('Nothing was ended: when this process started could not be read, so it cannot be told from another program that has its number now. If it still runs, end it by hand.'),
  end_moved: i18nKey('Nothing was ended: the process this row showed is gone and its number belongs to another program now. The list is read again.'),
  end_unread: i18nKey('Nothing was ended: it could not be checked that this is still the process the row showed. Try again; if it still runs, end it by hand.'),
});
/** `machine`: a paired machine's name — there the two sentences every other stop of a paired machine already says are said (one voice) */
function endRefusal(code, { pid = null, machine = null } = {}) {
  const far = machine && pid ? { end_no_start: PI.noBirthWords, end_unread: PI.notReadWords }[code] : null;
  const w = far ? far(`pid ${pid}`, machine) : { text: WORDS[code], i18n: { key: WORDS[code] } };
  return Object.assign(new Error(w.text), { code, status: 409, i18n: w.i18n });
}
const endRefusalBody = (err) => (err && Object.hasOwn(WORDS, String(err.code)) ? { error: err.message, code: err.code, i18n: err.i18n } : null);

function askedEnd(pid, start, { machine = null } = {}) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 1) throw Object.assign(new Error('bad pid'), { status: 400 });
  if (start === undefined) throw endRefusal('end_page_old');
  const token = PI.shownStart(start);
  if (!token) throw endRefusal('end_no_start', { pid: n, machine });
  return { pid: n, start: token };
}

/** `test(pid)`: the door's own question, asked of the process the verdict has just proven — it throws its own refusal; `before(pid)`:
 *  what the door notes ahead of the signal. The signal proves the process once more, in the call that sends it (signalIdentity). */
function endShown(asked, { what = 'a process a page showed', test = null, before = null } = {}) {
  const id = PI.identityFromToken(asked.pid, asked.start);
  const not = (why) => {
    if (why === 'gone' || why === 'zombie') return { ok: true, gone: true };
    if (why === 'not-ours') throw Object.assign(new Error("permission denied (another user's process)"), { status: 403 });
    throw endRefusal(why === 'pid-recycled' ? 'end_moved' : 'end_unread');
  };
  const { verdict } = PI.judge(id);
  if (verdict !== 'same') return not(verdict);
  if (test) test(asked.pid);
  if (before) before(asked.pid);
  const r = PI.signalIdentity(id, 'SIGTERM', { what });
  return r.ok ? { ok: true, gone: false } : not(r.why);
}

module.exports = { askedEnd, endShown, endRefusal, endRefusalBody, WORDS };
