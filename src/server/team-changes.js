'use strict';
/**
 * WHO CHANGED WHAT IN A TEAM, DAY BY DAY (PURE src/team-changes.js reads it out of the book of decisions) — ORCH. For the team's page: `GET /api/teams/:id/book`. Asked of the book off the loop, as it is opened; nothing is written for it and nothing is kept here.
 * A conversation has the name that it has now, whoever did it the one that the line has of it; a label what it was called then.
 */
const CH = require('../team-changes.js');
const TT = require('../trail-team.js');
const { daysOf } = require('../zone-days.js');
const { validZone } = require('../when-words.js');

const NAME = 80, WHY = 300, DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const no = (code, why) => ({ ok: false, code, why });

/**
 * @param {() => object|null} o.tasks   the Task Group store
 * @param {() => object} o.book         the book of decisions (src/server/trail.js)
 * @param {(key: string) => string|null} o.nameOf
 * @param {() => string} o.zone         the instance's own, where the reader names none
 */
function create({ tasks, book, nameOf = () => null, zone = () => 'UTC', belt = (t, n) => String(t).slice(0, n) }) {
  /** → { ok, n: { an act: how many }, days: [{ day, lines: [{ n, at, by: 'you' | a key | 'hub', name?, act, on: { kind: 'team' | 'label' | 'one', id, name }, k?, from?, to?, fromName?, toName?, lid?, lidName?, up?, upName?, pick?, over?, overName?, overs?, pass?, folder?, paid?, list?, why? }] }], more?: the number to ask on with (`before`) }, the newest first */
  async function list(T, { label = '', member = '', day = '', tz = '', acts = '', before = '' } = {}) {
    const tk = tasks(); if (!tk || tk.isHeldUnread()) return no('not_ready', 'the Task Groups are not read yet: ask again in a moment'); const team = tk.ledOf(T); if (!team) return no('no_team', 'that Task Group is no team');
    const labels = team.labels || []; if (label && !labels.some((l) => l.id === label)) return no('no_label', 'there is no such label in this team'); if (day && !DAY_RE.test(day)) return no('bad_args', 'a day is written as 2027-01-31'); if (before && !/^\d{1,16}$/.test(before)) return no('bad_args', '`before` is the number that the last answer gave');
    const Z = daysOf(validZone(tz) || zone()), its = String(acts || '').split(',').map((x) => x.trim()).filter(Boolean);
    const r = await book().ask('changes', { heads: CH.headsOf(T), labels: labels.map((l) => [l.id, l.name]), of: { lid: label || null, cid: member ? TT.mid(member) : null, acts: its.length ? its : null, ...(before ? { before: Number(before) } : {}), ...(day ? { from: Z.startOf(day), till: Z.startOf(Z.dayPlus(day, 1)) } : {}) } }); if (!r.ok) return no('not_ready', 'the book of decisions could not be read now: ask again in a moment');
    const raw = tk.get(T), keyOf = new Map([...(team.members || []).map((m) => m.key), ...((raw && raw.sessions) || [])].map((k) => [TT.mid(k), k])), key = (cid) => keyOf.get(cid) || (cid.includes(':') ? cid : `claude:${cid}`), named = (k, was = '') => belt(nameOf(k) || was || '', NAME);
    const on = (x, r1) => (x.kind === 'one' ? { kind: 'one', id: key(x.id), name: named(key(x.id)) } : x.kind === 'label' ? { kind: 'label', id: x.id, name: belt((r1.names && r1.names[x.id]) || r1.name || '', 60) } : { kind: 'team', id: T, name: belt((raw && raw.title) || '', 200) });
    const over = (x) => (x.over !== 'some' ? { over: x.over } : { over: { key: key(x.those[0]) }, overName: named(key(x.those[0])), ...(x.those.length > 1 || x.own ? { overs: [...x.those.map((c) => ({ key: key(c), name: named(key(c)) })), ...(x.own ? ['own'] : [])] } : {}) });
    const ends = (r1) => { const out = {}; if (r1.from === undefined && r1.to === undefined) return out; out.from = r1.from; out.to = r1.to; if (r1.act === 'lead') for (const w of ['from', 'to']) { if (r1[w]) { out[w] = key(r1[w]); out[`${w}Name`] = named(out[w]); } } else if (['move', 'relabel'].includes(r1.act)) for (const w of ['from', 'to']) if (r1[w]) out[`${w}Name`] = belt((r1.names || {})[r1[w]] || '', 60); return out; };
    const line = (r1) => ({
      n: r1.n, at: r1.at, ...(r1.by.kind === 'person' ? { by: 'you' } : r1.by.kind === 'agent' ? { by: key(r1.by.id), name: named(key(r1.by.id), r1.by.name) } : r1.by.kind === 'unknown' ? { by: 'unknown' } : { by: 'hub' }), act: r1.act, on: on(r1.on, r1), ...(r1.k ? { k: r1.k } : {}), ...(r1.place === 'you' ? { place: 'you' } : {}), ...ends(r1),
      ...(r1.lid ? { lid: r1.lid, lidName: belt((r1.names || {})[r1.lid] || '', 60) } : {}), ...(r1.up ? { up: r1.up, upName: belt((r1.names || {})[r1.up] || '', 60) } : {}), ...(r1.pick ? { pick: r1.pick } : {}), ...('over' in r1 ? over(r1) : {}), ...(r1.pass ? { pass: true } : {}), ...(r1.folder ? { folder: r1.folder } : {}), ...(r1.paid ? { paid: r1.paid } : {}),
      ...(r1.list ? { list: r1.list.map((x) => { const o = on(x.on, r1); return { what: x.what, ...(x.k ? { k: x.k } : {}), on: o, name: o.name, ...('over' in x ? over(x) : {}) }; }) } : {}), ...(r1.why ? { why: belt(r1.why, WHY) } : {}),
    });
    const days = []; for (const r1 of r.rows) { const d = Z.at(r1.at).day; if (!days.length || days[days.length - 1].day !== d) days.push({ day: d, lines: [] }); days[days.length - 1].lines.push(line(r1)); } return { ok: true, n: r.n, days, ...(r.more ? { more: r.more } : {}) };
  }
  return { list };
}
module.exports = { create };
