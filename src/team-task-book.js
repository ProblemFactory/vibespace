'use strict';
// THE TASKS OF A TEAM AND THEIR COURSE (the owner's word of 2026-12-29: the task is the main line of a team: who did it, how far, what came of it, what it used). PURE (CJS): no file, no clock, no page; its one writer is src/server/team-tasks.js.
//
// A TASK IS WHAT ITS LINES SAY. Each act is one line, never changed; `fold` reads them from the first one on. Nothing else is kept of a task, so how it stood at any moment can be read back.
//   { n, at, t: the task | [tasks], did, by: whose act, name: what that one was called then, … }
//   did     made { text, row } · given { to, toName, why } · begun { to } · joined { to, toName } · off { to, why } · in { text } · added { text } · taken { text } · back { text } · later { till, why } · again · dropped { why } · note { text }, noted { of: the line of that note }: a word for oneself, no task's · left { to } · moved { from, to } · told { to, woke } · untold { to, why, places }: that turn was not begun, what it was for is news still, and the lift of which places is a new chance
// ONE IN HAND, THE OTHERS IN LINE BEHIND IT. Whoever has nothing in hand begins what it is given at once; else it lies in line, costs nothing, and begins when what is in hand was handed in, was taken away or is put off. What came back, and what was laid aside for another one, stands
//   first in that line. So a turn is always of one task (src/server/turn-log.js), but for one that two have together.
// WHAT IS HANDED IN LIES WITH WHOEVER JUDGES IT (`judgeOf`), and nobody judges what it made itself. It wakes nobody by itself.
// WHOSE A TASK IS WHEN ITS MEMBER LEFT: nobody's (`left`), with the name of who had it, until somebody gives it on. Nothing of it is lost.
// UNDER A LABEL (src/team-labels.js) whoever leads it does all of this with the tasks of its people, and judges what they made; what its lead made lies with the one above. A task may be put to a label: its lead gives it out. `team`: { lead, here, opened?, above?(key): who leads that one, the nearest first, lidOf?(key), leadsOf?(lid): who leads that label, the nearest first }
// A WORD THAT CANNOT BE READ IS PASSED OVER, and never makes a task look further on than it is. A line of a later version changes nothing here but the count: it stays in the file as it is, and no line of this version takes its number.

const YOU = 'you';
const STATES = Object.freeze(['none', 'work', 'waits', 'left', 'later', 'done', 'dropped']), ENDS = Object.freeze(['done', 'dropped']);
const DID = Object.freeze(['made', 'given', 'put', 'begun', 'joined', 'off', 'in', 'added', 'taken', 'back', 'later', 'again', 'dropped', 'left', 'came', 'moved', 'told', 'untold', 'note', 'noted']);
const TEXT_MAX = 8000, WHY_MAX = 300, NAME_MAX = 120, OPEN_MAX = 500, AT_ONCE = 40, NOTE_MAX = 1000, NOTES_MAX = 50;

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const isKey = (k) => typeof k === 'string' && k.length > 0 && k.length <= 200;
const words = (t, max) => String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
const oneLine = (t, max = WHY_MAX) => words(t, TEXT_MAX).replace(/\s+/g, ' ').trim().slice(0, max);
/** what a task is called: its first line with words in it */
const nameOf = (text) => { const l = words(text, TEXT_MAX).split('\n').map((x) => x.trim()).find(Boolean) || ''; return l.length > NAME_MAX ? `${l.slice(0, NAME_MAX - 1).trimEnd()}…` : l; };

// ── the reading ──
/** a line as the file has it → the line, or null: not one that this version can read */
function readLine(text) {
  let l = null; try { l = JSON.parse(text); } catch { return null; }
  if (!l || typeof l !== 'object' || !Number.isSafeInteger(l.n) || l.n < 1) return null; return Number.isFinite(l.at) && DID.includes(l.did) ? l : { n: l.n, later: true };   // (a word of a later version: this one leaves it as it stands and goes on counting behind it, so that none of its own lines takes a number that was used)
}
const fresh = () => ({ n: 0, last: 0, tasks: new Map(), told: new Map(), notes: new Map() });
/** a stretch of its life ends, another begins. `who`: whom it lies with, as that one was called then */
function goes(x, s, l, who, more = {}) {
  for (const y of x.life) if (y.to === null && !ENDS.includes(y.s)) y.to = l.at;
  x.state = s; x.since = l.at; x.life.push({ s, at: l.at, to: null, n: l.n, who, ...more });
}
const actor = (l) => (l.by === YOU ? { you: true } : { key: l.by, name: l.name || '' });
/** …of a holder as it was called in its newest line */
const held = (x, key) => x.have.find((w) => w.key === key) || null;

/** ONE MORE LINE, laid on what the ones before it said */
function lay(B, l) {
  if (l.n <= B.n) return B;   // (an append without an answer may stand twice)
  B.n = l.n; if (l.later) return B;
  if (l.did === 'moved') {
    if (!isKey(l.from) || !isKey(l.to)) return B;
    for (const x of B.tasks.values()) { for (const w of x.have) if (w.key === l.from) w.key = l.to; if (x.left && x.left.key === l.from) x.left.key = l.to; if (x.giver === l.from) x.giver = l.to; if (x.madeBy === l.from) x.madeBy = l.to; for (const y of x.life) for (const f of ['who', 'from']) if (y[f] && y[f].key === l.from) y[f] = { ...y[f], key: l.to }; }
    if (B.told.has(l.from)) { B.told.set(l.to, B.told.get(l.from)); B.told.delete(l.from); } if (B.notes.has(l.from)) { B.notes.set(l.to, [...(B.notes.get(l.to) || []), ...B.notes.get(l.from)].slice(-NOTES_MAX)); B.notes.delete(l.from); } return B;
  }
  if (l.did === 'note') { if (isKey(l.by) && words(l.text, NOTE_MAX)) B.notes.set(l.by, [...(B.notes.get(l.by) || []), { n: l.n, text: words(l.text, NOTE_MAX), at: l.at }].slice(-NOTES_MAX)); return B; }
  if (l.did === 'noted') { const left = (B.notes.get(l.by) || []).filter((x) => x.n !== l.of); if (left.length) B.notes.set(l.by, left); else B.notes.delete(l.by); return B; }
  if (l.did === 'told') { if (isKey(l.to)) { const had = B.told.get(l.to) || { upTo: 0, woke: 0 }; B.told.set(l.to, { upTo: Math.max(had.upTo, l.n), woke: l.woke === true ? l.at : had.woke, was: { upTo: had.upTo, woke: had.woke } }); } return B; }
  if (l.did === 'untold') { const had = isKey(l.to) && B.told.get(l.to); if (had && had.was) B.told.set(l.to, { ...had.was, no: l.at, why: typeof l.why === 'string' ? l.why : '', places: Array.isArray(l.places) ? l.places.filter(isKey) : [] }); return B; }
  if (l.did === 'made') {
    const id = String(l.t), text = words(l.text, TEXT_MAX); if (!/^[1-9]\d{0,8}$/.test(id) || B.tasks.has(id) || !text) return B;
    const x = { id, name: nameOf(text), text, at: l.at, place: l.n, madeBy: l.by, row: typeof l.row === 'string' ? l.row : null, have: [], giver: null, state: 'none', since: l.at, backs: 0, result: null, left: null, till: null, inN: 0, lid: null, life: [] };
    B.last = Math.max(B.last, Number(id)); B.tasks.set(id, x); goes(x, 'none', l, actor(l)); return B;
  }
  const x = B.tasks.get(String(l.t)); if (!x) return B; if (typeof l.lid === 'string' || (l.lid === null && l.did === 'given')) x.lid = l.lid; const who = isKey(l.to) ? { key: l.to, name: l.toName || '' } : null;
  switch (l.did) {
    case 'given': x.place = l.n; if (x.result && x.have[0]) x.before = [...(x.before || []), { text: x.result, who: { ...x.have[0] }, at: x.since }].slice(-5); if (who) { x.have = [who]; x.giver = l.by; x.left = null; x.till = null; x.result = null; goes(x, 'none', l, who, { why: 'given', from: actor(l), ...(l.why ? { word: l.why } : {}) }); } else { x.have = []; x.giver = null; x.left = null; x.till = null; goes(x, 'none', l, actor(l)); } break;
    case 'put': if (x.result && x.have[0]) x.before = [...(x.before || []), { text: x.result, who: { ...x.have[0] }, at: x.since }].slice(-5); x.have = []; x.giver = l.by; x.left = null; x.till = null; x.result = null; x.place = l.n; goes(x, 'none', l, actor(l)); break;
    case 'joined': if (who && !held(x, who.key)) { x.have.push(who); x.life.push({ s: 'work', at: l.at, to: null, n: l.n, who, why: 'joined' }); } break;
    case 'begun': { const w = who && held(x, who.key); if (!w || x.state !== 'none') break; for (const y of inHand(B, w.key)) if (y.have.length === 1) { y.place = -l.n; goes(y, 'none', l, w, { why: 'given' }); } goes(x, 'work', l, w); break; }
    case 'off': { const w = who && held(x, who.key); if (!w) break; x.have = x.have.filter((y) => y !== w); for (const y of x.life) if (y.to === null && y.who && y.who.key === w.key) y.to = l.at; x.life.push({ s: 'work', at: l.at, to: l.at, n: l.n, who: w, why: 'off', ...(l.why ? { word: l.why } : {}) }); if (!x.have.length) goes(x, 'none', l, actor(l)); break; }
    case 'left': { const w = who && held(x, who.key); if (!w) break; x.have = x.have.filter((y) => y !== w); if (!x.have.length && !ENDS.includes(x.state) && x.state !== 'waits') { x.left = w; x.was = x.state; goes(x, 'left', l, w); } else if (!x.have.length) x.have = [{ ...w, gone: true }]; break; }
    case 'came': if (!who) break; if (x.state === 'left' && x.left && x.left.key === who.key) { const s = x.was === 'work' && inHand(B, who.key).length ? 'none' : ['work', 'later'].includes(x.was) ? x.was : 'none'; x.have = [who]; x.left = null; goes(x, s, l, who, { why: 'came' }); } else if (x.have.length === 1 && x.have[0].gone && x.have[0].key === who.key) x.have = [who]; break;
    case 'in': if (['work', 'none'].includes(x.state)) { x.result = words(l.text, TEXT_MAX); x.inN = l.n; goes(x, 'waits', l, actor(l), { why: 'in' }); } break;
    case 'added': if (x.state === 'waits') { x.result = words(`${x.result || ''}\n\n${words(l.text, TEXT_MAX)}`, TEXT_MAX); x.inN = l.n; } break;
    case 'taken': if (!ENDS.includes(x.state)) { x.till = null; if (l.text) x.word = oneLine(l.text); goes(x, 'done', l, actor(l), l.text ? { word: oneLine(l.text) } : {}); } break;
    case 'back': if (x.have.length) { x.backs++; const gone = x.have.every((w) => w.gone); if (gone) { x.left = x.have[0]; x.was = 'work'; x.have = []; goes(x, 'left', l, x.left, { why: 'back', from: actor(l), word: words(l.text, TEXT_MAX) }); } else {
      x.have = x.have.filter((w) => !w.gone); const busy = inHand(B, x.have[0].key).some((y) => y !== x), more = { why: 'back', from: actor(l), word: words(l.text, TEXT_MAX) }; goes(x, 'work', l, x.have[0], more); if (busy) { x.life[x.life.length - 1].to = l.at; x.place = -l.n; goes(x, 'none', l, x.have[0], { why: 'given' }); } } } break;
    case 'later': if (!ENDS.includes(x.state)) { x.till = l.till || null; goes(x, 'later', l, actor(l), { ...(l.till ? { till: l.till } : {}), ...(l.why ? { word: l.why } : {}) }); } break;
    case 'again': if (x.state === 'later') { x.till = null; x.place = l.n; goes(x, 'none', l, x.have[0] || actor(l), x.have[0] ? { why: 'given' } : {}); } break;
    case 'dropped': if (!ENDS.includes(x.state)) goes(x, 'dropped', l, actor(l), l.why ? { word: l.why } : {}); break;
    default: break;
  }
  return B;
}
/** every line, the first one on → the book as it stands */
const fold = (lines, B = fresh()) => lines.reduce(lay, B);

// ── what stands ──
const open = (B) => [...B.tasks.values()].filter((x) => !ENDS.includes(x.state));
const byLine = (a, b) => a.since - b.since || Number(a.id) - Number(b.id);
/** what one has in hand, the oldest first · what lies in line for it, in the order it was given */
const inHand = (B, key) => open(B).filter((x) => x.state === 'work' && held(x, key)).sort(byLine);
const inLine = (B, key) => open(B).filter((x) => x.state === 'none' && held(x, key)).sort((a, b) => a.place - b.place);
/** WHO JUDGES IT → a key | YOU: whoever gave it, while that one is here and did not make it; else whoever leads; what the lead made itself the person judges, and so it is while nobody leads */
function judgeOf(x, { lead = null, here = [], above = null } = {}) {
  const made = (k) => !!held(x, k); if (x.giver && x.giver !== YOU && x.giver !== lead && here.includes(x.giver) && !made(x.giver)) return x.giver;
  return [...(above && x.have[0] ? above(x.have[0].key) : []), lead].find((k) => k && !made(k)) || YOU;
}
/** what waits for one, the longest first */
const waitsFor = (B, key, team) => open(B).filter((x) => x.state === 'waits' && judgeOf(x, team) === key).sort(byLine);
/** …and the ones of them that it was not told of yet */
const newsFor = (B, key, team) => { const t = B.told.get(key); return waitsFor(B, key, team).filter((x) => x.inN > (t ? t.upTo : 0)); };

// ── what may be done ──
/** MAY THIS ONE GIVE, TAKE AWAY, PUT OFF OR DROP IT: the person, whoever leads, and whoever gave it. `team`: { lead, here } */
const leadsIt = (x, by, team) => x.have.some((w) => !!team.above && team.above(w.key).includes(by)) || (!x.have.length && !!x.lid && !!team.leadsOf && team.leadsOf(x.lid).includes(by));
const mayShape = (x, by, team) => by === YOU || by === team.lead || (!!x && (x.giver === by || leadsIt(x, by, team)));
/** …and whom may it give one to: whoever leads, those of its label; another one, whom it opened */
const reaches = (by, to, team) => by === YOU || by === team.lead || by === to || (!!team.above && team.above(to).includes(by)) || (!!team.opened && team.opened(by).includes(to));
/** the numbers a word means: «3» or «3,4,7» → { ok, ids } */
function idsOf(B, said) {
  const l = [...new Set(String(said == null ? '' : said).split(',').map((s) => s.trim().replace(/^#/, '')).filter(Boolean))]; if (!l.length) return no('task_missing', 'say which task, by its number, or several with a comma between them');
  if (l.length > AT_ONCE) return no('bad_args', `at most ${AT_ONCE} tasks at once`); const odd = l.find((s) => !/^[1-9]\d{0,8}$/.test(s)); if (odd !== undefined) return no('bad_args', `"${odd.slice(0, 40)}" is no number of a task`);
  const none = l.filter((id) => !B.tasks.has(id)); return none.length ? no('no_task', `there is no task ${none.join(', ')} in this team`) : { ok: true, ids: l };
}
/** ACTS → { ok, lines } | a refusal. All of what was asked for, or nothing. `by`: who acts, `team`: { lead, here }, `names(key)`: as it is called now. Each line has no number and no time yet */
function plan(B, act, { by, team, names = () => '', ids = [], to = null, text = '', why = '', till = '', row = null, join = false, lid = null }) {
  const all = ids.map((id) => B.tasks.get(id)), line = (did, x, more = {}) => ({ t: x.id, did, by, name: by === YOU ? '' : names(by), ...more }), why1 = oneLine(why), because = why1 ? { why: why1 } : {}, out = [], lead = team.lead, lidOf = (k) => (team.lidOf ? team.lidOf(k) : null);
  const refuse = (x) => no('no_right', `task ${x.id} is not yours to ${{ give: 'give', off: 'take away', later: 'put off', again: 'take up again', drop: 'drop' }[act] || 'judge'}: whoever leads the team does that${x.giver && x.giver !== YOU && x.giver !== by ? ', or whoever gave it' : ''}`);
  if (act === 'new') {
    const said = words(text, TEXT_MAX); if (!said) return no('text_missing', 'a task is at least one line that says what is to be done');
    if (String(text).length > TEXT_MAX) return no('text_too_long', `a task is at most ${TEXT_MAX} characters: what is longer stands in a file, and the task names it`);
    if (!(to ? reaches(by, to, team) : by === YOU || by === lead || (lid && team.leadsOf && team.leadsOf(lid).includes(by)))) return no('no_right', 'whoever leads makes the tasks of those it leads; another member makes them for itself, or for whom it opened'); if (open(B).length >= OPEN_MAX) return no('too_many', `this team has ${OPEN_MAX} open tasks: take or drop some first`);
    if (to && !team.here.includes(to)) return no('no_member', 'that conversation is not in this team'); const x = { id: String(B.last + 1), have: [], state: 'none' }; out.push(line('made', x, { text: said, ...(row ? { row: String(row).slice(0, 80) } : {}) }));
    if (!to && lid) out.push(line('put', x, { lid, ...because }));
    if (to) { out.push(line('given', x, { to, toName: names(to), lid: lidOf(to), ...because })); if (!inHand(B, to).length) out.push(line('begun', x, { to })); } return { ok: true, lines: out, id: x.id };
  }
  const ended = all.find((x) => ENDS.includes(x.state)); if (ended && act !== 'back') return no('task_over', `task ${ended.id} is ${ended.state === 'done' ? 'done' : 'dropped'} already`);
  /** whoever has nothing in hand by then begins the next one of its line. `less`: these leave its hand */
  const nexts = (keys, less) => { for (const k of new Set(keys)) { if (inHand(B, k).some((x) => !less.includes(x))) continue; const n = inLine(B, k).find((x) => !less.includes(x)); if (n) out.push(line('begun', n, { to: k })); } };
  const hands = all.flatMap((x) => x.have.filter((w) => !w.gone).map((w) => w.key));
  switch (act) {
    case 'give': {
      if (lid && !to) { const bad = all.find((x) => !mayShape(x, by, team)); if (bad) return refuse(bad); if (!(by === YOU || by === lead || (team.leadsOf && team.leadsOf(lid).includes(by)))) return no('no_right', 'that label is led by another one'); for (const x of all) out.push(line('put', x, { lid, ...because })); nexts(hands, all); return { ok: true, lines: out }; }
      if (!to || !team.here.includes(to)) return no('no_member', 'say whom: a member of this team'); const opens = team.opened ? team.opened(by) : [], bad = all.find((x) => !mayShape(x, by, team) && !(opens.includes(to) && (held(x, by) || !x.have.length))); if (bad) return refuse(bad); if (!reaches(by, to, team)) return no('no_right', `${names(to) || to} is led by another one: give it to that one, or to somebody you lead`);
      const had = all.find((x) => x.have.length === 1 && x.have[0].key === to && !x.have[0].gone && ['none', 'work'].includes(x.state)); if (had) return no('has_it', `${names(to) || to} has task ${had.id} already`);
      if (join) { const shut = all.find((x) => !['none', 'work'].includes(x.state)); if (shut) return no('not_free', `task ${shut.id} is not in work, so nobody joins it`); for (const x of all) out.push(line('joined', x, { to, toName: names(to) })); return { ok: true, lines: out }; }
      let free = !inHand(B, to).some((x) => !all.includes(x)); for (const x of all) { out.push(line('given', x, { to, toName: names(to), lid: lidOf(to), ...because })); if (free) { out.push(line('begun', x, { to })); free = false; } } nexts(hands.filter((k) => k !== to), all); return { ok: true, lines: out };
    }
    case 'take': {   // for oneself: what lies in line for it, or what nobody has
      const other = all.find((x) => !held(x, by) && x.have.length); if (other) return no('no_right', `task ${other.id} is with ${other.have[0].name || other.have[0].key}: whoever leads the team gives it on`); const off = all.find((x) => ['later', 'waits', 'work'].includes(x.state)); if (off) return no('not_free', `task ${off.id} ${{ later: 'is put off', waits: 'is handed in', work: 'is in your hand already' }[off.state]}`);
      if (all.length > 1) return no('bad_args', 'one task at a time is taken in hand');   // (what was in hand goes back into the line, first)
      const x = all[0]; if (!held(x, by)) { if (x.lid && lidOf(by) !== x.lid && by !== lead && !(team.leadsOf && team.leadsOf(x.lid).includes(by))) return no('no_right', `task ${x.id} lies with a label that you do not stand in`); out.push(line('given', x, { to: by, toName: names(by), lid: lidOf(by) })); } out.push(line('begun', x, { to: by })); return { ok: true, lines: out };
    }
    case 'off': { const bad = all.find((x) => !mayShape(x, by, team)); if (bad) return refuse(bad); const none = all.find((x) => !held(x, to)); if (none) return no('not_its', `${names(to) || to} does not have task ${none.id}`); for (const x of all) out.push(line('off', x, { to, ...because })); nexts([to], all); return { ok: true, lines: out }; }
    case 'in': {
      const said = words(text, TEXT_MAX); if (!said) return no('text_missing', 'say what came of it, in words: whoever judges it reads that'); if (String(text).length > TEXT_MAX) return no('text_too_long', `what came of it is at most ${TEXT_MAX} characters: what is longer stands in a file, and the words name it`);
      const bad = all.find((x) => !held(x, by)); if (bad) return no('not_yours', `task ${bad.id} is not with you, so it is not yours to hand in`); const lies = all.find((x) => x.state === 'later'); if (lies) return no('not_free', `task ${lies.id} is put off: whoever leads the team takes it up again`);
      for (const x of all) out.push(line(x.state === 'waits' ? 'added' : 'in', x, { text: said, ...(lidOf(by) ? { lid: lidOf(by) } : {}) })); nexts([by], all); return { ok: true, lines: out };
    }
    case 'accept': case 'back': {
      const own = all.find((x) => held(x, by)); if (own) return no('own_work', `you made task ${own.id} yourself, and nobody judges its own work: ${judgeOf(own, team) === YOU ? 'the user does' : 'whoever leads the team does'}`); const bad = all.find((x) => !mayShape(x, by, team) && judgeOf(x, team) !== by); if (bad) return refuse(bad);
      if (act === 'accept') { const not = by === YOU ? null : all.find((x) => x.state !== 'waits'); if (not) return no('not_in', `task ${not.id} was not handed in yet. What is not wanted any more is dropped: task drop ${not.id}`); for (const x of all) out.push(line('taken', x, text ? { text: oneLine(text) } : {})); nexts(hands, all); return { ok: true, lines: out }; }
      const said = words(text, TEXT_MAX); if (!said && by !== YOU) return no('text_missing', 'say what is missing: whoever made it reads that'); const not = all.find((x) => !['waits', 'done'].includes(x.state)); if (not) return no('not_in', `task ${not.id} was not handed in yet, so there is nothing to send back`);
      for (const x of all) out.push(line('back', x, { text: said })); return { ok: true, lines: out };
    }
    case 'later': case 'drop': { const bad = all.find((x) => !mayShape(x, by, team)); if (bad) return refuse(bad); const lies = act === 'later' && all.find((x) => x.state === 'waits'); if (lies) return no('not_free', `task ${lies.id} is handed in: accept it, or send it back`); for (const x of all) out.push(line(act === 'drop' ? 'dropped' : 'later', x, { ...because, ...(act === 'later' && till ? { till: oneLine(till, 80) } : {}) })); nexts(hands, all); return { ok: true, lines: out }; }
    case 'again': { const bad = all.find((x) => !mayShape(x, by, team)); if (bad) return refuse(bad); const not = all.find((x) => x.state !== 'later'); if (not) return no('not_later', `task ${not.id} is not put off`); const seen = new Set(); for (const x of all) { out.push(line('again', x)); const k = x.have[0] && x.have[0].key; if (k && !seen.has(k) && !inHand(B, k).length) { seen.add(k); out.push(line('begun', x, { to: k })); } } return { ok: true, lines: out }; }
    default: return no('bad_args', `there is no act "${String(act).slice(0, 40)}"`);
  }
}
/** WHO IS HERE NO MORE leaves what it has: → lines. `here`: the members of now */
function leaves(B, here) {
  const out = []; for (const x of open(B)) for (const w of x.have) if (!w.gone && !here.includes(w.key)) out.push({ t: x.id, did: 'left', by: w.key, name: w.name, to: w.key }); return out;
}

/** …AND WHOEVER COMES BACK (an archive that was undone) has again what is still nobody's and was its own, in the state it had then → lines. What somebody else has by now stays there */
function comes(B, here) {
  const out = []; for (const x of open(B)) { const w = x.state === 'left' ? x.left : x.have.length === 1 && x.have[0].gone ? x.have[0] : null; if (w && here.includes(w.key)) out.push({ t: x.id, did: 'came', by: w.key, name: w.name, to: w.key, toName: w.name }); }
  // (one whose hand was given on meanwhile begins the next of its line, as ever)
  for (const key of new Set(out.map((l) => l.to))) { const its = out.filter((l) => l.to === key).map((l) => B.tasks.get(l.t)).filter((x) => x.state === 'left'); if (!inHand(B, key).length && !its.some((x) => x.was === 'work')) { const next = [...its.filter((x) => x.was !== 'later'), ...inLine(B, key)].sort(byLine)[0]; if (next) out.push({ t: next.id, did: 'begun', by: key, name: out.find((l) => l.to === key).name, to: key }); } }
  return out;
}

// ── as it is told ──
/** the day of an instant in the reader's zone → '2026-12-29' */
function dayOf(ms, zone) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: zone || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms); } catch { return new Date(ms).toISOString().slice(0, 10); } }
/** a task as the page has it: { id, name, by, state, since, waits?, left?, back?, till? }. `called(key)`: its name now */
function rowOf(x, team, called = () => '') {
  const open1 = !ENDS.includes(x.state) && x.state !== 'waits', lid = open1 && x.have.length && team.lidOf ? team.lidOf(x.have[0].key) : x.lid, label = (team.labelName && lid && team.labelName(lid)) || '';   // (a label follows a change while the task is in hand: what was done stays under the one it was done in)
  const person = (w) => { const l = team.lidOf && x.have.includes(w) ? (open1 ? team.lidOf(w.key) : x.lid) : team.lidOf ? team.lidOf(w.key) : null; return { key: w.key, name: called(w.key) || w.name || '', label: (l && team.labelName && team.labelName(l)) || '', ...(l ? { lid: l } : {}) }; }, judge = x.state === 'waits' ? judgeOf(x, team) : null;
  return { id: x.id, name: `${x.id} ${x.name}`, by: x.have.map(person), state: x.state === 'later' ? 'none' : x.state, since: x.since, lid: lid || null, label, ...(judge ? { waits: judge === YOU ? { key: YOU, you: true, name: '' } : person({ key: judge }) } : {}), ...(x.left ? { left: person(x.left) } : {}), ...(x.backs ? { back: x.backs } : {}), ...(x.state === 'later' ? { later: true } : {}), ...(x.till ? { till: x.till } : {}), ...(x.row ? { row: x.row } : {}) };
}
/** …and all of one: its words, its course, what came of it */
const wholeOf = (x, team, called) => ({ task: rowOf(x, team, called), text: x.text, life: x.life.map(({ n: _, ...y }) => y), ...(x.result ? { result: x.result } : {}), ...(x.before ? { before: x.before.map((y) => ({ text: y.text, who: y.who, at: y.at })) } : {}), ...(x.word ? { said: { text: x.word } } : {}) });
/** the finished ones by the reader's day, the newest first → [{ day, tasks }] */
function daysOf(B, zone) { const by = new Map(); for (const x of [...B.tasks.values()].filter((y) => y.state === 'done').sort((a, b) => b.since - a.since)) { const d = dayOf(x.since, zone); if (!by.has(d)) by.set(d, []); by.get(d).push(x); } return [...by].map(([day, tasks]) => ({ day, tasks })); }

/** A WORD FOR ONESELF, kept until it is done: it wakes nobody and is nobody else's. `text`: a new one · `done`: the number of one that is over (its place in the list, the first is 1) → { ok, line } | a refusal */
function notePlan(B, by, { text = '', done = null } = {}) {
  const its = B.notes.get(by) || []; if (done !== null) { const hit = its[Number(done) - 1]; return hit ? { ok: true, line: { did: 'noted', by, of: hit.n } } : no('no_note', its.length ? `you have ${its.length} note${its.length === 1 ? '' : 's'}: say the number of one` : 'you have no note'); }
  if (!words(text, TEXT_MAX)) return no('text_missing', 'the note has no words in it'); if (words(text, TEXT_MAX).length > NOTE_MAX) return no('text_too_long', `a note has at most ${NOTE_MAX} characters`); return its.length >= NOTES_MAX ? no('too_many', `you have ${NOTES_MAX} notes: say first which are done`) : { ok: true, line: { did: 'note', by, text: words(text, NOTE_MAX) } };
}
const notesOf = (B, key) => (B.notes.get(key) || []).map((x, i) => ({ n: i + 1, text: x.text, at: x.at }));

module.exports = { notePlan, notesOf, YOU, STATES, ENDS, DID, TEXT_MAX, WHY_MAX, NAME_MAX, OPEN_MAX, AT_ONCE, readLine, fresh, lay, fold, open, inHand, inLine, judgeOf, waitsFor, newsFor, mayShape, idsOf, plan, leaves, comes, dayOf, rowOf, wholeOf, daysOf, nameOf };
