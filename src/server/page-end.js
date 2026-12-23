'use strict';
/**
 * page-end — AN END A PERSON PRESSES ON A PAGE NAMES A PROCESS, NEVER A NUMBER ALONE (row B-55ac, 主开发 r16035 / r16039).
 *
 * A page draws a process it was told of seconds or hours ago; the press comes later. A machine hands a number out again: the
 * press then named whatever held the number NOW, and the test of kind beside it («is it a claude?») passes for the wrong
 * conversation's claude. So every such row carries the process's START beside its number (src/proc-identity.js's token), the
 * page hands both back, and the hub ends by both through the product's ONE verdict. The three doors: Terminate on a conversation
 * of this machine (src/routes/sessions.js) and of a paired one (src/hosts.js killRemotePid, the verdict's sh twin), the Kill of
 * an orphaned listener (src/port-forward.js killOrphan). A fourth door sends six signals, not one: the System panel's process
 * table (src/server/sysinfo-wiring.js signalProc, here and on a paired machine) — B-55ac's second unit, 主开发 r16058.
 *
 *   personsPress(req, res)            a route that takes a process from a page asks this first: a person on a page of this hub →
 *                                     true; any credential, a script, another site → answered 403 by name, false
 *   orphanRoute(portForwards)         POST /api/ports/kill-orphan, whole: the person first, then the manager's killOrphan
 *   askedEnd(pid, start, {machine, sent})   what the page asked → { pid, start } | throws by name (nothing was signalled)
 *   endShown(asked, {signal, …})      this machine's end: the verdict, the door's own test, the signal → { ok: true, gone }
 *   endRefusal(code, {pid, machine, sent, agentOld})  the refusal the doors throw: an Error with { status, code, i18n }
 *   endRefusalBody(err)               …as a route's answer | null for any other error
 *   farWord(out, may)                 what a paired machine's script answered: its last line that is, whole, one of `may` | null
 * `sent`: the press was no end (a pause, a resume …): the refusal says «nothing was sent», never «nothing was ended».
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
/** …the same four for a signal that is no end (the System panel's Pause and Resume) */
const SENT_WORDS = Object.freeze({
  end_page_old: i18nKey('Nothing was sent: this page is older than VibeSpace and did not say which process it showed. Reload the page, then try again.'),
  end_no_start: i18nKey('Nothing was sent: when this process started could not be read, so it cannot be told from another program that has its number now.'),
  end_moved: i18nKey('Nothing was sent: the process this row showed is gone and its number belongs to another program now. The list is read again.'),
  end_unread: i18nKey('Nothing was sent: it could not be checked that this is still the process the row showed. Try again.'),
});
/** …and a row of a PAIRED MACHINE that carries no start (主开发 r16325). It is an old row (a list an earlier VibeSpace kept on disk, drawn
 *  until the machine is read again), or the machine's agent is too old to say one: then its update is the one door that mends it, and
 *  the page draws that door beside the words (`agentOld`). Neither sends the person to the other computer at the first press. */
const FAR_ROW_OLD = i18nKey('Nothing was ended: the list did not say yet when this process started on {machine}, so it cannot be told from another program that has its number now. The list is being read again, which can take a minute: try again then. If this still comes back, end it on that machine.');
const FAR_AGENT_OLD = i18nKey('Nothing was ended: the VibeSpace agent on {machine} is too old to say when a process started. Update the agent, then try again.');
/** WHO MAY PRESS (主开发 r16058): a route that ends or signals a process of a machine answers a person's press on a page of this hub
 *  alone, by the hub's one verdict of a person (src/routes/vault.js personVerdict, as the vault's doors ask it). A conversation's, a
 *  job's or an automation's credential is refused by name, and so is a call no page of this hub made. */
const PRESS_WORDS = Object.freeze({
  human_only: 'only the person, on a page of this VibeSpace, ends or signals a process of a machine — a conversation\'s, a job\'s or an automation\'s credential cannot',
  cross_site: 'only the person, on a page of this VibeSpace, ends or signals a process of a machine — a script or another site cannot; use the page',
});
function personsPress(req, res, { verdict = (r) => require('../routes/vault.js').personVerdict(r) } = {}) {
  const v = verdict(req);
  if (v.ok) return true;
  const code = v.code === 'human_only' ? 'human_only' : 'cross_site';
  res.status(403).json({ error: PRESS_WORDS[code], code });
  return false;
}
/** POST /api/ports/kill-orphan — {pid, start}: a person's press on an orphaned listener of this machine; `portForwards.killOrphan` proves
 *  the deleted folder once more, so it reaches no healthy process. A function of its own, so that a suite can drive its gate. */
const orphanRoute = (portForwards) => (req, res) => {
  if (!personsPress(req, res)) return;
  try { const b = req.body || {}; res.json(portForwards.killOrphan(b.pid, b.start)); }
  catch (e) { res.status(e.status || 400).json({ error: e.message, ...(e.code ? { code: e.code, i18n: e.i18n } : {}) }); }
};
/** `machine`: a paired machine's name — there an end that could not be checked is said in the sentence its other stops already say, and a
 *  row with no start in the two sentences above */
function endRefusal(code, { pid = null, machine = null, sent = false, agentOld = false } = {}) {
  const own = (sent ? SENT_WORDS : WORDS)[code], farKey = agentOld ? FAR_AGENT_OLD : FAR_ROW_OLD, far = !!machine && !sent;
  const w = far && code === 'end_unread' && pid ? PI.notReadWords(`pid ${pid}`, machine)
    : far && code === 'end_no_start' ? { text: farKey.replace('{machine}', () => machine), i18n: { key: farKey, params: { machine: String(machine) } } }
      : { text: own, i18n: { key: own } };
  return Object.assign(new Error(w.text), { code, status: 409, i18n: w.i18n }, far && code === 'end_no_start' && agentOld ? { agentOld: true } : {});
}
const endRefusalBody = (err) => (err && Object.hasOwn(WORDS, String(err.code)) ? { error: err.message, code: err.code, i18n: err.i18n, ...(err.agentOld ? { agentOld: true } : {}) } : null);

/** WHAT A PAIRED MACHINE'S SCRIPT ANSWERED → its word | null: the LAST line that is, whole, one of the words it can end in (`may`). A login
 *  shell may print ahead of it (a banner, a profile's own echo): a word inside such a line is nobody's answer. The one reader of both
 *  scripts, Terminate's (src/hosts.js killRemotePid) and the process table's (src/server/sysinfo-wiring.js) — 主开发 r16314 / r16325. */
const farWord = (out, may) => String(out || '').split('\n').map((l) => l.trim()).filter((l) => may.includes(l)).pop() || null;

function askedEnd(pid, start, { machine = null, sent = false } = {}) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 1) throw Object.assign(new Error('bad pid'), { status: 400 });
  if (start === undefined) throw endRefusal('end_page_old', { sent });
  const token = PI.shownStart(start);
  if (!token) throw endRefusal('end_no_start', { pid: n, machine, sent });
  return { pid: n, start: token };
}

/** `test(pid)`: the door's own question, asked of the process the verdict has just proven — it throws its own refusal; `before(pid)`:
 *  what the door notes ahead of the signal. The signal proves the process once more, in the call that sends it (signalIdentity). */
function endShown(asked, { signal = 'SIGTERM', sent = false, what = 'a process a page showed', test = null, before = null } = {}) {
  const id = PI.identityFromToken(asked.pid, asked.start);
  const codeOf = (why) => (why === 'pid-recycled' ? 'end_moved' : 'end_unread');
  const not = (why) => {
    if (why === 'gone' || why === 'zombie') return { ok: true, gone: true };
    if (why === 'not-ours') throw Object.assign(new Error("permission denied (another user's process)"), { status: 403 });
    throw endRefusal(codeOf(why), { sent });
  };
  const { verdict } = PI.judge(id);
  if (verdict !== 'same') {
    if (verdict !== 'gone' && verdict !== 'zombie') console.warn(`[page-end] ${codeOf(verdict)}: pid ${asked.pid} not signalled`);   // the toast alone held it (主开发 r16325); the second proof's refusal is signalIdentity's own line
    return not(verdict);
  }
  if (test) test(asked.pid);
  if (before) before(asked.pid);
  const r = PI.signalIdentity(id, signal, { what });
  return r.ok ? { ok: true, gone: false } : not(r.why);
}

module.exports = { personsPress, orphanRoute, askedEnd, endShown, endRefusal, endRefusalBody, farWord, WORDS, SENT_WORDS, FAR_WORDS: Object.freeze([FAR_ROW_OLD, FAR_AGENT_OLD]), PRESS_WORDS };
