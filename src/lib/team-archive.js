// A MEMBER OF A TEAM IS ARCHIVED, FROM THE TEAM'S OWN WINDOW (row B-5418; 主开发 r20018): what it does is ended first, and then it is put away. That is what the lead's command does (`vibespace-team archive`) and what the sample said that the person agreed to; one word for two things would harm somebody one day.
// BOTH BY THE DOORS THAT ARE THERE: the card's own end (./session-card.js session.terminate, with the jobs it would leave behind in its question) and the one line that writes the mark (./sidebar-state.js). Who is at work, or takes a right with it, is asked about first, once, with all of it in one question.
// WHAT DID NOT STOP IS NOT PUT AWAY, and that is said: put away it would go on unseen. Nor is one taken for stopped because the list has lost it for a moment: then the hub is asked (`hasEnded`).
// WITHOUT A QUESTION GOES ONLY WHAT IS KNOWN TO REST («审查», 2027-01-01): of a program outside and of a terminal that reports nothing the page cannot say whether they work, and it says so before it ends them.
import { showConfirmDialog, showToast } from './utils.js';
import { t } from './i18n.js';
import { runCommand } from './contributions.js';

const STOP_MS = 30e3, LOOK_MS = 250, ASK_MS = 1000;   // (the page's own list is looked at as often as it may move; the hub, where no list has that one, once a second)
/** does its program run, whatever it does there (`s`: its row in the list, null: no list has it) */
export const isOn = (s) => !!s && s.status !== 'stopped';
/** …of a member: the hub's answer and the list have to say so both, for the list hears of an end a moment later, and one that was stopped just now was asked about as if it worked */
export const runsNow = (m) => m.runs !== false && isOn(m.s);
/** what an end would cut short, as far as the page knows → 'rest': nothing, it is known to rest · 'work': it works, or has something open for the person · 'unseen': it runs, and what it does is told by nobody */
export const cutsShort = (m) => (['rests', 'queue', 'lead'].includes(m.now.does) && !m.now.asks ? 'rest' : ['terminal', 'away'].includes(m.now.does) ? 'unseen' : 'work');
/** has one ended that was told to (`row`: its row in the list now; `asks()`: does the hub say that it runs, null where it cannot tell)? The list answers where it has it; one that stops is on no list for a moment, and that is no end: then the hub's word counts, and only its word */
export const hasEnded = async (row, asks) => (row ? !isOn(row) : (await asks()) === false);
/**
 * `m`: the member (./team-cast.js); `x`: the context of its card (session-card.js rowContext); `is`: what its end would cut short (`cutsShort`); `lost`: what goes with it, in words; `rowNow()`: its row as the list has it now; `hubRuns()`: does the hub say that it runs (`hasEnded`) → true: it is put away · false: it is not (no was said, or it did not stop)
 */
export async function archiveMember({ app, m, x, is, lost = [], rowNow, hubRuns = async () => null, run = runCommand, ask = showConfirmDialog, stopMs = STOP_MS, askMs = ASK_MS }) {
  const sidebar = app.sidebar, on = runsNow(m), q = { title: t('Archive {name}?', { name: m.name }), message: [...(is === 'rest' ? [] : [is === 'unseen' ? t('It is not known here whether this conversation is running. It will be stopped first. You can unarchive it at any time and continue.') : t('This conversation is running and will be stopped first. You can unarchive it at any time and continue.'), t('Commands it runs in the background will be stopped too.')]), ...lost], confirmText: t('Archive'), danger: false }, still = () => { showToast(t('{name} was not archived because it did not stop. Try again, or stop it first.', { name: m.name }), { type: 'error' }); return false; };
  if (on) {
    const sent = await run('session.terminate', { ...x, endSays: q, asks: is !== 'rest' || lost.length > 0 }); if (sent === null) return still(); if (!sent) return false;
    let asked = -Infinity, said = null; const once = async () => { if (Date.now() - asked >= askMs) { asked = Date.now(); said = await hubRuns(); } return said; };
    for (const till = Date.now() + stopMs; !(await hasEnded(rowNow(), once)); await new Promise((r) => setTimeout(r, LOOK_MS))) if (Date.now() > till) return still();
  } else if (lost.length && !(await ask(q))) return false;
  const now = rowNow() || m.s || m.key; if (!sidebar.isArchived(now)) sidebar._toggleArchive(now); return true;   // (it was asked already, and another page may have put it away meanwhile)
}
