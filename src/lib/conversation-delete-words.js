// conversation-delete-words.js — PURE (row B-333c; 主开发 r19514; lane lg-vault-file): what «Delete this conversation…» says: before the press, of what goes and what stays; why it is refused; why a program's own file could not go. Each sentence is true of the state it is said in.
import { t } from './i18n.js';

const i18nKey = (s) => s;   // the extraction marker (scripts/i18n-extract.mjs)
/** five of them by name, and how many more there are (`n`: of all) */
const few = (list, n, say) => { const l = (list || []).map(String), shown = l.slice(0, 5).join(', '), more = Math.max(l.length, Number(n) || 0) - Math.min(5, l.length); return more > 0 ? say('{names}, and {n} more', { names: shown, n: more }) : shown; };
const names = (jobs, n, say) => few((jobs || []).map((j) => j.name || j.id), n, say);
/** why it cannot be deleted now, in a sentence a person can act on. PURE */
export function whyNotWords(no, { program = '', machine = '' } = {}, say = t) {
  const there = no && no.host ? (no.hostName || machine || no.host) : '';
  switch (no && no.code) {
    case 'runs': return no.elsewhere && there ? say('{program} has this conversation open on {machine}. Close it there first, then delete it.', { program, machine: there }) : no.elsewhere ? say('{program} has this conversation open outside VibeSpace. Close it there first, then delete it.', { program }) : no.inWindow ? say('The window “{name}” has this conversation open. End that window first, then delete it.', { name: no.inWindow }) : say('This conversation is running. End it first, then delete it.');
    case 'may_run': return no.inWindow ? say('The window “{name}” may still run this conversation. End that window first, then delete it.', { name: no.inWindow }) : there ? say('Its program may still run on {machine}. Make sure that it has ended there, then delete it.', { machine: there }) : say('Its program may still run. Make sure that it has ended, then delete it.');
    case 'moving': return say('This conversation is being moved to another account. Delete it when that is done.');
    case 'work_runs': return say('Background work that it started still runs: {names}. Stop it there first, then delete the conversation.', { names: names(no.jobs, no.n, say) });
    case 'fork_waits': return say('“{name}” was forked from this conversation and still waits for its first message. Send it one, or end it, then delete this conversation.', { name: no.name || '?' });
    case 'repairing': return say('The file of this conversation is being repaired. Delete it when that is done.');
    case 'ending': return say('This conversation is still ending. Try again in a moment.');
    case 'going': return say('This conversation is being deleted already.');
    case 'list_unread': if (there) return say('VibeSpace could not read what runs on {machine} now. Nothing was deleted. Try again in a moment.', { machine: there }); break;
    case 'broke_off': return say('The deletion broke off. What was begun of it goes on by itself; look at the list again in a few minutes.');
  }
  return say('VibeSpace cannot read everything it needs for this right now. Nothing was deleted. Try again in a moment.');
}
/** WHAT STAYS, a sentence for each word of src/delete-places.js STAYS (`said`): scripts/test-conversation-delete.mjs holds the two together */
const SENT = i18nKey('What it sent to others stays, and so do the files that it wrote into your folders.'), USED = i18nKey('How much it used, the record of what it did, and pictures of pages in a browser stay as well.');
export const STAYS = { sent: SENT, folder: SENT, usage: USED, logs: USED, browser: USED };
/** what the dialog says of a deletion → { lines, box: null | { on, can, off, left } }: `off` = what is true with the box off, `left` = what stays of it in its program all the same, with the box on. PURE */
export function sayOf(f, { program = '' } = {}, say = t) {
  const lines = [say('The messages and pictures of this conversation go, with the copy that VibeSpace keeps, and so do its name, its settings and the messages that still wait for it.')], machines = f.machines || [], here = f.keeps === 'service' ? !f.off && !f.never && !machines.length : f.files > 0;
  if ((f.stopped || []).length) lines.push(say('Background work that it started and that has stopped goes too: {names}.', { names: few(f.stopped, 0, say) }));
  if (f.helpers > 0) lines.push(say('The conversations of the helpers that it began go with it ({n}).', { n: f.helpers }));
  if (f.dropped === 'maybe') lines.push(say('Files that you dropped into it go too, if there are any on {machine}. A conversation that was forked from it can no longer show them.', { machine: machines.map((m) => m.name).join(', ') }));
  else if (f.dropped) lines.push(say('Files that you dropped into it go too. A conversation that was forked from it can no longer show them.'));
  for (const m of machines) if (m.mute) lines.push(say('VibeSpace cannot read what runs on {machine} now. If this conversation is open there, close it there first.', { machine: m.name }));
  // (a machine that does not say what runs there may say it by the press, which asks longer: src/server/conversation-delete-wiring.js heldThere)
  let box = null, can = here || (f.keeps === 'files' && machines.some((m) => !m.away && !m.windows)); const no = (off) => { box = { on: false, can: false, off }; };
  if (f.keeps === 'nothing') lines.push(say('{program} may keep a record of its own. VibeSpace does not know of one.', { program }));
  else if ((f.forks || []).length) { can = false; no(say('The file stays, and this conversation stays in the list, for others were forked from it and read their beginning there: {names}.', { names: few(f.forks, 0, say) })); }
  else if (can) {
    box = { on: true, can: true, off: [f.keeps === 'service' ? say('With this off, the conversation stays in the list, and can be opened again.') : say('With this off, the conversation stays in the list and in the search, and can be opened again.'), f.browser ? say('Its browser stays with it.') : ''].filter(Boolean).join(' ') };
    for (const m of machines) lines.push(m.windows ? notThere(m, say) : m.away ? say('{machine} does not answer now. If that is still so when you delete this, its file stays there, and the conversation stays in the list.', { machine: m.name }) : m.mute ? say('If that is still so when you delete this, its file on {machine} stays, and the conversation stays in the list.', { machine: m.name }) : say('With this on, its file on {machine} goes as well.', { machine: m.name }));
  } else if (machines.length && f.keeps === 'service') no(say('VibeSpace cannot delete {program}\'s own record on {machine}. It stays there, and the conversation stays in the list.', { program, machine: machines[0].name }));
  else if (machines.length) no(notThere(machines[0], say));
  else if (f.keeps === 'service' && f.never && f.off) no(say('VibeSpace cannot delete {program}\'s own record. It stays there, but VibeSpace does not list it now: what you can read of it here goes.', { program }));
  else if (f.keeps === 'service' && f.never) no(say('VibeSpace cannot delete {program}\'s own record. It stays, and the conversation stays in the list.', { program }));
  else if (f.keeps === 'service') no(say('{program}\'s service is off, so its own record stays, and the conversation is in the list again when the service runs.', { program }));
  // (…else its own file is gone already: VibeSpace's copy is all there is)
  if (f.browser && (!box || box.can)) lines.push(say('Its own browser goes too, with everything that is signed in there.'));   // (box off: it stays, and the words beside the box say so)
  lines.push(...new Set(Object.values(STAYS).map((x) => say(x))));
  const left = [(f.shared || []).includes('typed') && say('{program} keeps one list of what you typed, for all conversations. That list stays.', { program }), (f.shared || []).includes('title') && say('Its title stays in {program}\'s own list.', { program })].filter(Boolean);
  if (box && box.can) box.left = left.join(' '); else if (!box) lines.push(...left);   // (beside the box, for it is what the box does not do; where its file stays anyway, nobody asks)
  lines.push(say('This cannot be undone.'));   // (alone, and last: at the end of a longer one it was passed over)
  return { lines, box };
}
const notThere = (m, say) => (m.windows ? say('VibeSpace cannot delete a file on {machine} yet, for it runs Windows. It stays there, and the conversation stays in the list.', { machine: m.name }) : say('{machine} does not answer now. Its file stays there, and the conversation stays in the list.', { machine: m.name }));
/** why its own file could not go, in words. PURE */
export function whyFile(code, { keptOn = [] } = {}, say = t) {
  const machine = keptOn.join(', ') || '?';
  switch (code) {
    case 'machine_away': case 'no_answer': return say('{machine} does not answer', { machine });
    case 'windows_there': return say('{machine} runs Windows', { machine });
    case 'its_service_is_there': return say('it is on {machine}', { machine });
    case 'runs_there': return say('its program runs on {machine}, or may still run there', { machine });
    case 'list_unread': return keptOn.length ? say('VibeSpace could not read what runs on {machine}', { machine }) : say('VibeSpace could not read which other conversations need it');
    case 'unavailable': return say('its service does not run');
    case 'read_by_forks': return say('another conversation was forked from it and reads its beginning there');
    case 'unreadable_there': case 'not_removed': case 'EACCES': case 'EPERM': return say('VibeSpace may not read or remove it');
    default: return say('it did not work: {code}', { code });
  }
}
/** WHAT BECAME OF IT, after the press: `r` = the hub's answer, `f` = what it said before. The conversations of a program behind a service are in no search, and in the list only while it is asked for them. PURE */
export function doneWords(r, f, { program = '' } = {}, say = t) {
  const stays = !!r.why || r.file === 'stays', service = !!f && f.keeps === 'service', far = !!f && (f.machines || []).length > 0, off = service && !far && (f.off || r.why === 'unavailable'), why = r.why ? whyFile(r.why, r, say) : '', out = [];
  if (!stays) out.push(say('The conversation is deleted.'));
  else if (off) out.push(f.never ? say('What VibeSpace kept is deleted. {program}\'s own record stays there, and VibeSpace does not list it now.', { program }) : say('What VibeSpace kept is deleted. {program}\'s own record stays, and the conversation is in the list again when its service runs.', { program }));
  else if (service) out.push(why ? say('What VibeSpace kept is deleted. {program}\'s own record could not be ({why}), so the conversation stays in the list.', { program, why }) : say('What VibeSpace kept is deleted. The conversation stays in the list, for {program}\'s own record stays.', { program }));
  else out.push(why ? say('What VibeSpace kept is deleted. {program}\'s own file could not be ({why}), so the conversation stays in the list and in the search.', { program, why }) : say('What VibeSpace kept is deleted. The conversation stays in the list and in the search, for {program}\'s own file stays.', { program }));
  if ((r.left || []).length) out.push(stays ? say('A part of what VibeSpace kept could not go now. Delete it once more in a while.') : say('A part of it could not go yet. VibeSpace goes on with that by itself.'));
  return out.join(' ');
}
