'use strict';
// WHAT THE TEAM'S RECORD KEEPS OF ITS MEMBERS' REQUESTS FOR A PERMISSION (row B-5418, 主开发 r19889; who says yes: src/team-approval.js). PURE, CJS. One more field of the record (`led.asks`, src/team-record.js), this computer's own like `room`: it is in no answer of `read`, and goes with no export.
//   rows   the requests that wait: with whom each lies ('answered': an answer went, and its program has not said yet that it heard it), since when, which request it is (`mark`), and since when its lead was told, or since when the message to it stands on its way (`sent`). Every request of a member has one, also where it is the person's at once: what the person had before their eyes does not go to a lead after a restart
//   said   WHAT A LEAD ANSWERED: who, yes or no, what it was in one line, when. It is written BEFORE the answer goes to the program. So whoever hears that program say «accepted», also after a restart that heard nothing of it, finds the number here and does not take a lead's yes for the person's
//   no     what the person refused a member: marks of the steps, no word of them, and when the last one was. They stay as long as that conversation is of the team, and come back with it
// A conversation's id changes, a chat is cleared, a member leaves: src/team-record.js asks renamed / movedOn / kept here.
const { sameConversation } = require('./task-membership.js');

const ROWS_MAX = 200, SAID_MOST = 50, SAID_MAX = 1000, NO_MOST = 200, NO_MAX = 400, LINE_MAX = 200, WORDS_MAX = 2000, NOTE_MAX = 300;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), keyOk = (v) => typeof v === 'string' && v.length > 0 && v.length <= 200, text = (v, max) => (typeof v === 'string' && v ? v.slice(0, max) : null), at = (v) => (Number(v) > 0 ? Number(v) : 0);
const ID = /^perm-[0-9a-f]{8}$/, idOk = (v) => typeof v === 'string' && ID.test(v), numOk = (v) => typeof v === 'string' && v.length > 0 && v.length <= 200;
const KINDS = Object.freeze(['step', 'file', 'words']);

/** one that waits, or null: it names nothing. One whose place cannot be read lies with the person */
function rowOf(r) {
  if (!isObj(r) || !idOk(r.id) || !keyOk(r.key) || !numOk(r.rid)) return null; const lead = keyOk(r.lead) ? r.lead : null, leads = r.with === 'lead' && !!lead && typeof r.mark === 'string' && !!r.mark;
  return { id: r.id, key: r.key, rid: r.rid, call: text(r.call, 200), with: leads ? 'lead' : r.with === 'answered' ? r.with : 'person', lead, why: leads || r.with === 'answered' ? null : text(r.why, 40) || 'not_known', since: at(r.since), mark: text(r.mark, 80), told: leads ? at(r.told) : 0, ...(leads && !at(r.told) && at(r.sent) ? { sent: at(r.sent), by: text(r.by, 40) || 'kept' } : {}), ...(r.from === true ? { from: true } : {}), ...(text(r.note, NOTE_MAX) ? { note: text(r.note, NOTE_MAX) } : {}) };   // (`sent`: the message to its lead stands on its way since then, held back `by` that, src/wake-heard.js · `from`: it lay with a lead before · `note`: the lead's line for the person as it passed it on)
}
function saidOf(r) {
  if (!isObj(r) || !idOk(r.id) || !keyOk(r.key) || !numOk(r.rid) || !keyOk(r.by)) return null;
  return { id: r.id, key: r.key, rid: r.rid, call: text(r.call, 200), by: r.by, name: text(r.name, 200), yes: r.yes === true, kind: KINDS.includes(r.kind) ? r.kind : 'step', what: text(r.what, LINE_MAX) || '', text: text(r.text, WORDS_MAX), at: at(r.at) };
}
const noOf = (r) => (isObj(r) && keyOk(r.key) ? { key: r.key, at: at(r.at), is: (Array.isArray(r.is) ? r.is : []).filter((x) => typeof x === 'string' && /^[0-9a-f]{16,64}$/.test(x)).slice(-NO_MOST) } : null);
const list = (v, one) => (Array.isArray(v) ? v.map(one).filter(Boolean) : []);
/** as it holds → { rows, said, no } */
const read = (led) => { const a = isObj(led) && isObj(led.asks) ? led.asks : {}; return { rows: list(a.rows, rowOf), said: list(a.said, saidOf), no: list(a.no, noOf) }; };
/** the newest `most` of each member's, and no more than `max` of all */
function bounded(l, most, max) { const n = new Map(), out = []; for (const r of [...l].reverse()) { const i = (n.get(r.key) || 0) + 1; n.set(r.key, i); if (i <= most && out.length < max) out.push(r); } return out.reverse(); }
/** written anew; the very same record where nothing in it is another */
function write(led, next) {
  const was = read(led), now = { rows: next.rows.slice(-ROWS_MAX), said: bounded(next.said, SAID_MOST, SAID_MAX), no: next.no.slice(-NO_MAX) }; if (JSON.stringify(was) === JSON.stringify(now)) return led;
  const { asks: _, ...rest } = isObj(led) ? led : {}; return now.rows.length || now.said.length || now.no.length ? { ...rest, asks: now } : rest;
}
const same = (r, key) => sameConversation(r.key, key);

/** a request of `row.key` lies there from now on, over the row that stands for it */
const withRow = (led, row) => { const r = rowOf(row), a = read(led); return r ? write(led, { ...a, rows: a.rows.some((x) => x.id === r.id) ? a.rows.map((x) => (x.id === r.id ? r : x)) : [...a.rows, r] }) : led; };
/** these wait no more */
const withoutRows = (led, ids) => { const a = read(led); return a.rows.some((r) => ids.includes(r.id)) ? write(led, { ...a, rows: a.rows.filter((r) => !ids.includes(r.id)) }) : led; };
const withSaid = (led, one) => { const r = saidOf(one), a = read(led); return r ? write(led, { ...a, said: [...a.said.filter((x) => x.id !== r.id), r] }) : led; };
/** …and one that did not reach its program after all */
const withoutSaid = (led, id) => { const a = read(led); return a.said.some((r) => r.id === id) ? write(led, { ...a, said: a.said.filter((r) => r.id !== id) }) : led; };
/** THE PERSON SAID NO to `key`: to this step (`is`, its mark), at that hour */
function withNo(led, key, is, now) {
  const a = read(led), had = a.no.find((r) => same(r, key)), row = noOf({ key: had ? had.key : key, at: now, is: [...(had ? had.is.filter((x) => x !== is) : []), is] }); return row ? write(led, { ...a, no: [...a.no.filter((r) => r !== had), row] }) : led;
}
/** what of a No holds for `key` now → { at: when the last one was, is: [the marks] } */
const noFor = (led, key) => read(led).no.find((r) => same(r, key)) || { at: 0, is: [] };
/** IS THIS YES A LEAD'S: the answer to the request `rid` of `key`, for that very call. Codex counts its requests anew with each start of its program, so the number alone says nothing */
const gaveYes = (led, key, rid, call) => read(led).said.some((r) => r.yes && r.rid === String(rid) && r.call === (call == null ? null : String(call)) && same(r, key));

/** WHAT A PAGE HEARS OF IT WITH THE TEAM, no word of any request (a lead's line for the person goes along): with whom each lies, and what the message to that lead is held back by, while it is on its way (`coming`), and since when there is an answer of a lead's for a member (the answers themselves are asked for: `saidFor`) → { rows, last: { key: when } } | null: nothing */
function forPage(led) { const a = read(led), last = {}; for (const r of a.said) last[r.key] = Math.max(last[r.key] || 0, r.at); return a.rows.length || a.said.length ? { rows: a.rows.map(({ key, rid, call, with: w, lead, why, since, note, sent, by }) => ({ key, rid, call, with: w, lead, since, ...(sent ? { coming: by } : {}), ...(why ? { why } : {}), ...(note ? { note } : {}) })), last } : null; }
/** the answers of a lead to one member, or to all of them, the newest first */
const saidFor = (led, key = null) => read(led).said.filter((r) => key === null || same(r, key)).reverse();

/** A CONVERSATION'S ID CHANGED, in every place that names it */
const NAMES = Object.freeze({ rows: ['key', 'lead'], said: ['key', 'by'], no: ['key'] });
function renamed(led, from, to) {
  const a = isObj(led) ? led.asks : null; if (!isObj(a) || from === to) return led; const next = { ...a }; let moved = false;
  for (const [field, names] of Object.entries(NAMES)) if (Array.isArray(a[field])) next[field] = a[field].map((r) => { if (!isObj(r) || !names.some((n) => r[n] === from)) return r; moved = true; return { ...r, ...Object.fromEntries(names.filter((n) => r[n] === from).map((n) => [n, to])) }; });
  if (!moved) return led; const no = list(next.no, noOf), mine = no.filter((r) => r.key === to);   // (two rows of one member's No become one, for none of them is taken back)
  return { ...led, asks: { ...next, no: mine.length > 1 ? [...no.filter((r) => r.key !== to), { key: to, at: Math.max(...mine.map((r) => r.at)), is: [...new Set(mine.flatMap((r) => r.is))].slice(-NO_MOST) }] : next.no } };
}
/** A CHAT WAS CLEARED: what waits and what was answered went along with its window (`led`: renamed already). What the person refused is said of both: the old one, brought back, gets no more than before */
const movedOn = (led, was, from) => { const no = noFor(was, from), a = read(led); return no.at ? write(led, { ...a, no: [...a.no.filter((r) => r.key !== from), { key: from, at: no.at, is: no.is }] }) : led; };
/** AT EVERY WRITE OF THE GROUPS: whoever left waits for nobody here. What was answered and refused stays, for coming back takes none of it back */
const kept = (led, onList) => { const a = read(led); return a.rows.some((r) => !onList(r.key)) ? write(led, { ...a, rows: a.rows.filter((r) => onList(r.key)) }) : led; };

module.exports = { ROWS_MAX, SAID_MOST, LINE_MAX, WORDS_MAX, KINDS, read, withRow, withoutRows, withSaid, withoutSaid, withNo, noFor, gaveYes, forPage, saidFor, renamed, movedOn, kept };
