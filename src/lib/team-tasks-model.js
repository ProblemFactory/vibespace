// THE TASKS OF A TEAM, WITHOUT THE PAGE (row B-5418; the owner's word of 2026-12-29: the task is the main line of a team). PURE: no element, no word of a language, no clock of its own.
// A TASK as the hub's list has it (src/team-task-book.js rowOf): { id, name, by: [{ key, name }] whoever has it, or made it once it was handed in, state: 'none' | 'work' | 'waits' | 'left' (and 'done' | 'dropped' of one that has ended), since: the last change of the place where it lies,
//   waits: who is to check it, left: who had it and is gone, back: how often it came back, later, till: it was put off, till when }.
// WHOSE TURN IT IS is what its place says: the person's · nobody's, for whoever had it is gone · somebody's who is stopped · in work · the team's own check · not begun · put off. What the page knows by itself is laid over the hub's list (`standing`): a member that is stopped, and what stands open in For you.
export const STATES = Object.freeze(['you', 'left', 'stopped', 'work', 'waits', 'none', 'later']);
const ENDS = Object.freeze(['done', 'dropped']), older = (a, b) => a.since - b.since, MOMENT = 60e3, HOUR = 36e5;
export const ends = (x) => ENDS.includes(x.state);

/** the day of an instant in the reader's zone → '2026-12-29': a day ends at the midnight of whoever looks */
export const dayOf = (ms, zone = undefined) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);
/** an instant that lies on that day there, for whoever prints it: noon of Greenwich, or the midnight before it where that is the next day already (the noon of the device is another day in a zone that is far enough away) */
export const noonOf = (day, zone = undefined) => { const noon = Date.parse(`${day}T12:00:00Z`); return [noon, noon - 12 * HOUR].find((ms) => dayOf(ms, zone) === day) ?? noon; };

/**
 * WHAT THE PAGE KNOWS BY ITSELF, LAID OVER THE HUB'S LIST. `stopped`: Map(key → since when) of the members that do not go on by themselves; `asks`: what stands open of these members before the person: [{ key, name, text, since }].
 * ONE THAT WAITS FOR THE PERSON does so by a question of its member, which is of the task that one has in hand (where it has none, or several, the question is a line of its own, `free`), or because it was handed in and nobody else may check it (`judge`).
 * So the number told here and the one For you tells never contradict each other → { …d, tasks }
 */
export function standing(d, { stopped = new Map(), asks = [] } = {}) {
  const tasks = (d.tasks || []).map((x) => ({ ...x, state: x.later ? 'later' : x.state === 'waits' && x.waits && x.waits.you ? 'you' : x.state, judge: !!(x.state === 'waits' && x.waits && x.waits.you), asks: [] })), free = [];
  for (const a of asks) { const mine = tasks.filter((x) => x.state === 'work' && x.by.some((w) => w.key === a.key)); if (mine.length === 1) mine[0].asks.push(a); else free.push({ id: `ask ${a.key}`, name: a.text, by: [{ key: a.key, name: a.name }], state: 'you', since: a.since, asks: [a], free: true }); }
  for (const x of tasks) {
    if (x.asks.length) { x.state = 'you'; x.since = Math.min(...x.asks.map((a) => a.since)); }
    else if (x.state === 'work' && x.by.length && x.by.every((w) => stopped.has(w.key))) { x.state = 'stopped'; x.since = Math.max(...x.by.map((w) => stopped.get(w.key) || 0)) || x.since; }   // (it stands still since that one stopped, and not since it was begun)
  }
  return { ...d, tasks: [...tasks, ...free] };
}

/** THE TASKS AS THEIR PAGE SHOWS THEM: one head a place where they lie, in the order of who has to do something → [{ is: a state, tasks: the oldest first }], none that is empty */
export const sectionsOf = (d) => STATES.map((s) => ({ is: s, tasks: d.tasks.filter((x) => x.state === s).sort(older) })).filter((x) => x.tasks.length);

/** WHAT ONE HAS IN HAND → { task: what waits for the person first, then the one it is at, then the one that is next, n: how many open ones it has with that, without those it handed in } */
export function handOf(d, key) {
  const order = ['you', 'stopped', 'work', 'none'], mine = d.tasks.filter((x) => !x.free && !x.judge && order.includes(x.state) && x.by.some((w) => w.key === key)).sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || older(a, b));
  return { task: mine[0] || null, n: mine.length };
}

/**
 * THE LIFE OF A TASK, EVENT BY EVENT → [{ did, at, to: till when it stayed so (null: it does still), who, from, word, till }]. `spans`: the hub's, the oldest first.
 *   did: 'made' · 'given' · 'begun' · 'on' (it went on) · 'joined' · 'off' · 'back' · 'handed' · 'left' · 'came' (whoever had it is back from the archive, and has it again) · 'later' · 'free' (nobody has it any more) · 'taken' · 'dropped'
 * That a task was put down a moment before somebody had it says nothing, and neither does that one was given what it then began: one line stands for both.
 */
export function lifeOf(spans) {
  const l = spans || [], out = [], same = (a, b) => !!a && !!b && a.key === b.key;
  l.forEach((x, i) => {
    const was = l[i - 1], next = l[i + 1], short = x.to !== null && x.to !== undefined && next, did = x.s === 'done' ? 'taken' : x.s === 'dropped' || x.s === 'later' ? x.s : x.why === 'back' ? 'back' : x.why === 'came' ? 'came' : x.s === 'left' ? 'left' : x.s === 'waits' ? 'handed' : x.s === 'work' ? (['joined', 'off'].includes(x.why) ? x.why : l.slice(0, i).some((y) => y.s === 'work' && same(y.who, x.who)) ? 'on' : 'begun') : x.why === 'given' ? 'given' : !i ? 'made' : was.s === 'later' ? 'on' : 'free';
    if (did === 'made' && short && x.to - x.at < HOUR) return; if (did === 'given' && short && x.to - x.at < MOMENT && next.s === 'work' && same(next.who, x.who)) return;
    out.push({ did, at: x.at, to: ends({ state: x.s }) || did === 'off' ? x.at : x.to ?? null, who: x.who || null, from: x.from || null, word: x.word || '', till: x.till || '' });
  });
  return out;
}
/** A TASK BY ITS WORDS: the number before them is for the agents, and stands on the task's own page alone */
export const plainName = (x) => { const n = String((x && x.name) || ''), id = String((x && x.id) || ''); return id && n.startsWith(`${id} `) ? n.slice(id.length + 1) : n; };
