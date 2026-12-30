// AN AGENT PROGRAM THAT KEEPS ITS OWN SIGN-INS, ON ITS ROW OF MANAGE AGENTS (row B-6631; OpenCode is the first): the words and the buttons of each state, and the
// window that installs one. The facts are the hub's (src/server/harness-setup.js, by way of GET /api/backend-status); where a program was found, or why it was not, is
// said by the line that every row has (cli-missing-dialog.js). Nothing here says «not logged in»: whether anybody is, cannot be seen from outside such a program.
import { t } from './i18n.js';

/** the row's own state → { state, status, tone: 'ok' | 'dim' | 'warn' | 'bad', lines, recheck, update: may «Update» stand on it, acts: [{ act: 'signin' | 'install' | 'show' | 'page', label, title, primary }],
 *    where: false = the line «not found by your login shell» is left out: beside «installing» it reads as a fault, and it is none }
 *  here        the shell found it; while its install still runs, no «Update» beside it. A copy of an old package is said to be one, with what to do: an update never makes the new one of it, and npm does not lay that one
 *              beside it. A copy that came another way than npm is updated as it came. Neither has a button that would end in an error of npm
 *  installing  a person began to install it, and that command runs
 *  not-seen    …and nobody can tell whether it does (a computer that does not say who has the front of a terminal): the person looks, and may begin it anew, which closes that first terminal
 *  not-known   the shell did not answer, or the hub said nothing of this program (a read that failed, a hub of before): never «not installed»
 *  not-found   …it is over, its window stands, and the shell finds nothing: what went wrong stands in that window
 *  absent      it is not here, and nobody installs it
 *  Wherever a sentence speaks of the install's terminal, «Show the terminal» leads there: another screen may have closed its window, and the terminal lives on */
export function ownProgramView(info, { cli }) {
  const f = info || {}, need = f.setup || {}, begun = f.installing || null;
  const pageAs = (label) => (need.page ? [{ act: 'page', label, title: t('Opens the page of its vendor') }] : []), page = pageAs(t('How to install'));
  const install = (label, title, primary = true) => (need.install ? [{ act: 'install', label, title, primary }] : []), show = begun ? [{ act: 'show', label: t('Show the terminal'), title: '' }] : [];
  if (f.installed) {
    const old = f.copy === 'old', other = f.copy === 'other', open = !!begun && begun.runs !== false;
    return { state: 'here', status: old ? t('an old version is installed') : t('installed'), tone: old ? 'warn' : 'ok', recheck: t('Re-check'), update: !old && !other && !(begun && begun.runs === true),
      lines: [...(open ? [t('Close that window only when the install has ended.')] : []), ...(old ? [t('An update of it does not lead to the new version. Take it off first ({command}), then install the new one.', { command: f.takeOff })] : other ? [t('This copy was not installed with npm, so it cannot be updated from here.')] : []),
        t('{cli} keeps its own sign-ins. Which ones there are cannot be seen here.', { cli })],
      acts: [...(open ? show : []), ...(need.signIn ? [{ act: 'signin', label: t('Sign in in a terminal'), title: need.signIn }] : []), ...(old ? page : other ? pageAs(t('How to update')) : [])] };
  }
  if (!f.setup || f.answer === 'unanswered') return { state: 'not-known', status: t('it cannot be said now whether it is installed'), tone: 'warn', recheck: t('Re-check'), lines: begun && begun.runs !== false ? [t('Close that window only when the install has ended.')] : [], acts: begun ? show : page };
  if (begun && begun.runs === null) return { state: 'not-seen', where: false, status: t('it cannot be seen whether the install has ended'), tone: 'warn', recheck: t('It is installed, check again'),
    lines: [t('Look into its terminal window. If an error stands there, install it again here: that terminal is closed first.')], acts: [...show, ...install(t('Install again'), t('Closes the terminal of the first install and begins anew'), false), ...page] };
  if (begun && begun.runs !== false) return { state: 'installing', where: false, status: t('installing in a terminal window'), tone: 'dim', recheck: t('It is installed, check again'),
    lines: [t('Close that window only when the install has ended.')], acts: show };
  if (begun) return { state: 'not-found', status: t('not found yet'), tone: 'warn', recheck: t('Re-check'),
    lines: [t('Look at the last lines of the install window: an error may stand there.')], acts: [...install(t('Install again'), t('Leave that window open until the install has ended')), ...show, ...page] };
  return { state: 'absent', status: t('not installed'), tone: 'bad', recheck: t('Re-check'), lines: [], acts: need.install ? install(t('Install'), need.install) : page };
}

/** what a person reads before such a program's own sign-in opens: its list offers other vendors' subscriptions too, a ChatGPT one and a Claude one by the names it has for them (`offers`; null: nobody read that version's list) */
export function signInWords(cli, offers = null) {
  return { title: t('Sign in to {cli} in a terminal', { cli }), confirmText: t('Open the terminal'),
  message: [offers ? t('Its list has “{openai}” and “{claude}” in it too.', { openai: offers[0], claude: offers[1] }) : '', t('Sign in with a ChatGPT or Claude subscription only in its own program; here a key that is paid by use is the right one.')].filter(Boolean).join(' ') };
}

/** …and before an install is begun anew beside one of which nobody can tell whether it has ended */
export function installAgainWords() {
  return { title: t('Start the install again?'), confirmText: t('Start over'), cancelDefault: true, message: t('It cannot be seen whether the first install has ended. Its terminal is closed, and that stops an install that still runs. One inside tmux goes on: end it there first.') };
}

/** `runs`: does the install still run → true, or null where nobody can tell */
export function stopInstallWords(cli, runs) {
  return { title: t('Stop the install?'), confirmText: t('Stop it and close'), cancelText: runs ? t('Keep installing') : t('Leave it open'), danger: true, cancelDefault: true,
  message: runs ? t('{cli} is still being installed in this window. Closing the window stops that.', { cli }) : t('It cannot be seen whether the install of {cli} has ended. If it has not, closing the window stops it.', { cli }) };
}

/** A WINDOW WHOSE INSTALL STILL RUNS ASKS BEFORE IT CLOSES: a helper terminal ends with its window, and with it the install, half done and unsaid.
 *  `ends()` would this close end an install's terminal at all (no: it closes at once) · `runs()` a promise of whether that install still runs, asked anew at each close ·
 *  `ask(runs)` the person's answer · `close(o)` closes the window by the door it came from, with what that press had already answered. One question at a time */
export function holdInstallWindow(win, { ends, runs, ask, close }) {
  const before = win.onCloseRequest;
  let out = false, go = false;
  win.onCloseRequest = (o) => {
    if (typeof before === 'function' && before(o) === false) return false;
    if (go || !ends()) return true;
    if (out) return false;
    out = true;
    Promise.resolve().then(runs).catch(() => null).then((r) => (r === false ? true : ask(r === true))).then((yes) => { out = false; if (!yes) return; go = true; try { close(o); } finally { go = false; } }, () => { out = false; });
    return false;
  };
}
