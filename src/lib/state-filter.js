// WHAT THE FLAT LIST CAN BE NARROWED TO: the states that a card shows and what is said of its conversation beside them, by the cards' own words (./conv-now.js, row B-5418). No list of its own: a state that is added there stands here too.
// One box holds for whoever is at work, whatever step it is at; one that works on with a question of its open is found by both, and a terminal of which nobody can say more by its own box and, while its window waits, by the one of who waits for the person.
// That it says it needs an answer is no box of its own: for whoever looks for it, that is «waits for you» (nobody who read the menu for the first time could tell the two apart).
// The menu names what there is: who works, who waits for the person, who rests and who is stopped always, any other state only while somebody on the list is in it, or its box is ticked. Twelve boxes, most of which found nobody, were read as a riddle; and words alone, for the sign of «Stopped» beside a box looked like a second box.
import { STATES } from '../conv-now.js';
import { REMARKS, busy, remarkWord, wordOf } from './conv-now.js';

const SAID = 'said:', KEPT = 'vibespace.taskViewStates', BEFORE = 'vibespace.taskViewFilter', AT_WORK = 'busy', YOU = 'you', ALWAYS = [AT_WORK, YOU, 'rests', 'stopped'];
/** every box there can be, in the order of the menu */
export const PICKS = Object.freeze([AT_WORK, ...STATES.filter((x) => !busy(x)), ...REMARKS.filter((x) => x !== 'asks').map((x) => SAID + x)]);
/** the boxes one conversation is found by. `now`: what it does, `remark`: remarkOf's, `needs`: it waits for the person by what its row knows (sidebar-team.js _needsPerson) */
export function picksOf(now, remark, needs = false) { const sign = (remark && remark.sign) || null; return [...new Set([busy(now.does) ? AT_WORK : now.does, ...(needs || sign === 'asks' ? [YOU] : []), ...(sign && sign !== 'asks' ? [SAID + sign] : [])])]; }
const pickWord = (id) => (id.startsWith(SAID) ? remarkWord(id.slice(SAID.length)) : wordOf(id === AT_WORK ? 'works' : id));

// What was kept under the names of before finds what it found («working» held a terminal of which nobody can say more, too). It stands under a name of its own: an older page that is opened again reads its own, and a name that this page does not know is no box, so it never hides everybody
const WAS = { working: [AT_WORK, 'terminal'], 'needs-input': [YOU], blocked: [SAID + 'stuck'], review: [SAID + 'look'], done: [SAID + 'done'], idle: ['rests', 'queue', 'lead'], running: ['terminal'] };
/** the boxes this browser kept → their names, or null: everybody is shown */
export function keptPicks() {
  const read = (key) => { try { const text = localStorage.getItem(key); return text === null ? undefined : JSON.parse(text); } catch { return undefined; } }, now = read(KEPT), list = now !== undefined ? now : (read(BEFORE) || []);
  const ids = Array.isArray(list) ? [...new Set(now !== undefined ? list : list.flatMap((x) => WAS[x] || []))].filter((x) => PICKS.includes(x)) : []; return ids.length ? ids : null;
}
/** the boxes in `menu`. `found`: the names that somebody on the list is found by now; `moved(picks)`: another choice of them, null where none is left */
export function stateBoxes(menu, picks, found, moved) {
  const on = new Set(picks || []), there = new Set([...ALWAYS, ...on, ...found]);
  for (const id of PICKS) {
    if (!there.has(id)) continue; const row = document.createElement('label'), box = document.createElement('input'), word = document.createElement('span');
    row.className = 'status-filter-item'; row.dataset.pick = id; box.type = 'checkbox'; box.checked = on.has(id); word.textContent = pickWord(id);
    box.onchange = () => { if (box.checked) on.add(id); else on.delete(id); const now = PICKS.filter((x) => on.has(x)); try { localStorage.setItem(KEPT, JSON.stringify(now)); } catch { /* (it holds for this page) */ } moved(now.length ? now : null); };
    row.append(box, word); menu.appendChild(row);
  }
}
