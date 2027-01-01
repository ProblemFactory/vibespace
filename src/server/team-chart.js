'use strict';
/**
 * THE CHART OF A TEAM, HELD AT THE HUB (row B-5418; 主开发 r18278 / r18279, lane bl-design). ORCH: the facts of one team for PURE src/team-chart.js, and the last picture of each in each form (wide, tall), so that every page of that form
 * draws the same one and the next begins where this one stands. For the person's page alone (GET /api/teams/:id/chart, src/server/team-press.js).
 *
 *   IT IS WORKED OUT WHEN A PAGE ASKS, never by itself: the same facts are the same picture, handed out again. A team whose chart nobody looks at costs nothing.
 *   A PIECE AT A TIME: a first picture takes up to a tenth of a second, and the hub's loop is everybody's. PURE stops every SLICE steps, and the loop turns in between (no thread of its own: measured, one started for it takes twice as long and 8 to 29 MB,
 *     and there is a new first picture once a team and form in a run of VibeSpace). Two that look at one moment wait for one another, so the second is handed what the first had laid out.
 *   WHO IS STOPPED IS NOT ON IT (the person, 2026-12-31): `stopped` says who, and the page has a word for them. Where one stood is kept, and it stands there again once it runs. Whoever leads is on it always, for a picture without it says something else.
 *   A CARD IS AS WIDE AS THE NAME THAT THE PAGE WRITES ON IT: both ask `calledOf` (src/session-name.js). A name that somebody gave, and the title of a program that runs, are at hand here; of whoever has neither, the hub's list is asked for its row.
 *     It is waited for a moment (NAMES_MS) and no longer: a sweep of the list may take seconds. What comes later is told by `more`, so the page looks again, and the card has its width then.
 *   A PICTURE THAT GOES ON (主开发 r18931). PURE lets nobody go further than a stride at once: where somebody has not come all the way, the next look lays the next picture from this one though the facts are the same, and `more` tells the page
 *     to look once more. One of them in PACE_MS, however many pages look, so nobody goes two strides at once; GO_ON of them at the
 *     most over the same facts: whoever does not get there is no reason to ask for ever.
 *   THE PICTURES ARE KEPT IN MEMORY. After a start of VibeSpace a chart is laid out anew from the same facts; nothing else is lost by that.
 *   A TEAM WITH LABELS (PURE src/team-frames.js): a label at the top is one more thing that the same law places, a label below another one stands in its frame, and whoever is under one is not drawn by itself. What the law keeps from picture to picture is the same, by the ids of the labels.
 *   WHILE THE COUNTS CANNOT BE READ (the message groups are not up yet) nobody knows who talks: `talk` is null, and the picture goes on by what was counted last. One that was drawn before anything was ever counted is handed out again
 *     while it lasts and is no beginning for the first real one, which is laid out from scratch. Said once in the journal, not at each look.
 *   A MEMBER WHOSE ID CHANGES keeps its place: where one goes and one comes in one picture, the one takes the spot of the other (two of them in one look are not told apart, and come in as new ones). So does a chat that was cleared, and it is asked first: its place in the team went on with its window (`goneOn`), and that
 *     is where it stands on the chart too; the conversation of before, which is still of the team, comes in as a new one.
 *   A PAST EVENING (`day`): who was there, under which label, who led what and who might act on whom are read out of the book of decisions (PURE src/team-then.js) and judged by the same rules as now; the messages are those of the seven days up to it, and an evening whose seven days are not all kept is none
 *     (src/team-talk.js `evenings`). Whoever was in the team then stands on it, whether it runs now or not. IT BEGINS AT THE PLACES OF THE PICTURE OF NOW, so whoever stands there now stood there then; it moves nobody on that one. One that is over is another no more: the last EVES of them are kept.
 */
const CHART = require('../team-chart.js');
const FRAMES = require('../team-frames.js');
const LAB = require('../team-labels.js');
const RIGHTS = require('../team-rights.js');
const { ACTS, TO_NOBODY } = require('../team-record.js');
const { sameConversation } = require('../task-membership.js');
const THEN = require('../team-then.js');
const TR = require('../team-record.js');
const { mid } = require('../trail-team.js');
const { daysOf } = require('../zone-days.js');
const { calledOf, sessionGivenName, sessionDisplayName } = require('../session-name.js');

/** so many pictures go on from one another over the same facts, and so long each of them stands (a page asks again after 700 ms) */
const GO_ON = 16, PACE_MS = 500;
/** so long a look waits for the rows of whoever has no name at hand, and so long a row that had none is not asked for again, from its answer on: a list may take longer than that to answer, and would be swept at every look */
const NAMES_MS = 400, ROW_MS = 5000;
/** so many pictures of past evenings are kept */
const EVES = 40;
/** what one may do to another, as the panel of a line says it */
const OVER = Object.freeze(ACTS.filter((act) => !TO_NOBODY.includes(act)));

/** `all`, NAMES_MS at the most */
const atMost = (all) => { let t = null; return Promise.race([all, new Promise((r) => { t = setTimeout(r, NAMES_MS); })]).finally(() => clearTimeout(t)); };

/**
 * @param {object} o
 * @param {(what: { team: string }) => object} o.where   the team as the person's page asks about it: { ok, tk, T, team, here } (src/server/team-press.js place)
 * @param {(team: string, here: (id: string) => boolean) => object[]|null} o.talk   who wrote to whom (src/server/groups-engine.js talkIn); null: the message groups are not up
 * @param {(team: string) => string[]} o.evenings   the days of whose evening that can be told, today's last (src/server/groups-engine.js talkDays)
 * @param {(heads: string[], at: number) => Promise<object>} o.stood   what the book of decisions said at a moment: { ok, standing, first } (`stood` of src/server/trail-worker.js)
 * @param {() => string} o.zone   the owner's: where a day ends
 * @param {(key: string) => boolean} o.runs   does that conversation run now
 * @param {(key: string) => { live: object|null, custom: string, said: string }} o.known   what is at hand of how it is called: the facts of one that runs ({ webuiName, nameExplicit, cliTitle, cwd }), the person's own name for it, what the hub says of it elsewhere
 * @param {(key: string) => Promise<object|null>} o.rowOf   its row on the hub's list of conversations
 * @param {(all: Promise) => Promise} o.within   waits for it, NAMES_MS at the most
 * @param {() => Promise<void>} o.turn   the loop turns once
 */
function create({ where, talk = () => null, evenings = () => [], stood = async () => ({ ok: false }), zone = () => 'UTC', runs = () => true, known = () => ({ live: null, custom: '', said: '' }), rowOf = async () => null, within = atMost, turn = () => new Promise((r) => setImmediate(r)), now: clock = Date.now, log = () => { } }) {
  const last = new Map(), dark = new Set(), queue = new Map();   // «team form» → { of: the facts it was drawn from, picture, went: how many went on over these facts, at: when it was drawn, pairs: what was counted then, null = nothing ever, rest: where those stood who are not on it now } · the teams whose counts could not be read, said once · «team form» → the look that is on its way
  const teamOf = (at) => at.slice(0, at.lastIndexOf(' ')), rows = new Map();   // `rows`: team → key → { row, at: when it was answered, on: the question that is out }

  /** the rows of those of `here` who have no name at hand → does one of them come later */
  async function askNames(T, here) {
    const own = new Map([...(rows.get(T) || [])].filter(([k]) => here.includes(k))); rows.set(T, own);
    for (const k of here) {
      const f = known(k), r = own.get(k); if (sessionGivenName(f.live, f.custom) || (r && (r.on || (r.row && (r.row.name || r.row.cliTitle)) || Math.abs(clock() - r.at) < ROW_MS))) continue;
      const one = { row: r ? r.row : null, at: clock(), on: null }; one.on = Promise.resolve().then(() => rowOf(k)).then((row) => { one.row = row || one.row; }, () => { /* the list did not answer: what is at hand stands, and it is asked again later */ }).then(() => { one.on = null; one.at = clock(); }); own.set(k, one);
    }
    const out = () => [...own.values()].filter((r) => r.on).map((r) => r.on); if (out().length) await within(Promise.all(out())); return out().length > 0;
  }
  /** what the page writes on the card of `k`: the facts of one that runs go before those of its row, as on the page's own list. `member`: what the team's record says of it */
  function nameFor(T, k, lead, member) {
    const f = known(k), row = ((rows.get(T) || new Map()).get(k) || {}).row || null, s = f.live || row ? { ...(row || {}), webuiName: null, ...(f.live || {}), cliTitle: (f.live && f.live.cliTitle) || (row && row.cliTitle) || null, cwd: (row && row.cwd) || (f.live && f.live.cwd) || null } : null;
    return calledOf({ s, custom: f.custom, said: f.said, key: k, for: (member && member.for) || '' }) || (k === lead ? sessionDisplayName(s, f.custom) || f.said || k : `Member ${k.slice(k.indexOf(':') + 1).slice(0, 6)}`);
  }

  /** who wrote to whom, by the names of the team's list → [{ a, b, direct, named, handed, group, weight, last }] | null */
  function talked(w, day = null) {
    const at = (id) => w.here.find((k) => sameConversation(k, id)) || null;
    try { const rows = talk(w.T, (id) => !!at(id), day); return rows && (dark.delete(w.T), rows.map((r) => ({ ...r, a: at(r.a), b: at(r.b) })).filter((r) => r.a && r.b)); } catch (e) { if (!dark.has(w.T)) log(`${w.T}: how much its members wrote to each other could not be read (${(e && e.code) || 'no code'})`); dark.add(w.T); return null; }
  }

  /** the picture before, by the names of today → { at, goal, drawn, rest }, as PURE layout takes it. `members`: what the team's record says of each */
  function asBefore(p, here, members, rest) {
    const old = Object.keys(p.at), now = new Map(old.map((x) => [x, here.find((k) => sameConversation(x, k)) || null])), stood = new Set(now.values());
    const rowOf = (k) => members.find((m) => sameConversation(m.key, k)) || {}, on = (k) => rowOf(k).goneOn, last = (k) => { const seen = new Set(); for (let n = on(k); n && !seen.has(n); n = on(k)) { seen.add(n); k = n; } return here.find((x) => sameConversation(x, k)) || null; };
    // (the latest clear first: of a window that was cleared twice each of the two before has its place where the third is, and that one takes the spot of the one that it was a moment ago)
    for (const x of [...old].sort((a, b) => (rowOf(b).goneAt || 0) - (rowOf(a).goneAt || 0))) { const to = on(x) ? last(x) : null; if (to && ![...now.values()].includes(to)) now.set(x, to); }
    const gone = old.filter((x) => !now.get(x)), has = new Set(now.values()), come = here.filter((k) => !stood.has(k) && !has.has(k)); if (gone.length === 1 && come.length === 1) now.set(gone[0], come[0]);   // (the conversation of before a clear stood there already: it does not come)
    const named = (o) => Object.fromEntries(Object.keys(o).filter((x) => now.get(x)).map((x) => [now.get(x), o[x]]));
    return { at: named(p.at), goal: p.goal && named(p.goal), drawn: p.drawn.map(([a, b, how]) => [now.get(a), now.get(b), how]).filter(([a, b]) => a && b), rest };
  }
  /** who may manage each, whoever leads first */
  const managedIn = (all, S, may) => Object.fromEntries(all.filter((k) => k !== S.lead).map((k) => [k, all.filter((x) => x !== k && CHART.ARROWS.some((act) => may.get(x).has(act) && may.get(x).get(act).has(k))).sort((x, y) => (y === S.lead) - (x === S.lead))]));
  /** what was given to each by itself: whoever leads a label may act in it by that, and it is no arrow */
  const singles = (w, S) => Object.fromEntries(w.here.filter((k) => k !== S.lead).map((k) => [k, S.rowsOf(k).filter((r) => OVER.includes(r.act) && (r.over === 'team' || r.now.length)).map((r) => ({ act: r.act, whole: r.over === 'team', now: r.now }))]));
  /** the picture, a piece at a time: the loop turns in between */
  async function drawn(o) { const g = CHART.drawing(o); for (;;) { const r = g.next(); if (r.done) return r.value; await turn(); } }

  /**
   * `form`: 'wide' | 'tall', the window that asks → { ok, form, box, at: { key: { x, y, w, h } }, lines: [{ a, b, talk, ab, ba, way: [{ x, y }], can: { ab: [acts], ba: [acts] } }], whole: [keys], stopped: [keys], managed: { key: [keys] },
   * talk: [{ a, b, direct, named, handed, group, weight, last }] | null, more?: true, and in a team with labels: boxes: [{ id, name, up, lead, leadName, now: how many are under it, those below with it }], quiet: { x, y, w, h, head, keys } | null: who has no line, in a row below, may: { one that is drawn: [what was given to it over the whole team] } }. There `at` and the lines name labels too
   * `more`: somebody goes on in the next picture, or a name comes later, so there is one to ask for; `whole`: whoever may manage the whole team, whoever leads among them; `stopped`: who is not on it; `managed`: who may manage that one, whoever leads first
   */
  function chart(id, { form = 'wide', day = null } = {}) {
    const own = `${id} ${form}`, work = (queue.get(own) || Promise.resolve()).then(() => (day ? evening(id, form, day) : look(id, form))), done = work.then(() => { }, () => { }).then(() => { if (queue.get(own) === done) queue.delete(own); }); queue.set(own, done); return work;
  }
  async function look(id, form) {
    const first = where({ team: id }), led = first.ok && RIGHTS.standing(first.team, first.here).lead, late = first.ok ? await askNames(id, first.here.filter((k) => k === led || runs(k))) : false;   // (…and the team is read behind that, for it may be another by now)
    const own = `${id} ${form}`, w = where({ team: id }); if (!w.ok) { if (w.code === 'no_team') { for (const f of Object.keys(CHART.FORMS)) last.delete(`${id} ${f}`); dark.delete(id); rows.delete(id); } return w; }
    for (const k of last.keys()) if (!w.tk.ledOf(teamOf(k))) last.delete(k); for (const T of dark) if (!w.tk.ledOf(T)) dark.delete(T); for (const T of rows.keys()) if (!w.tk.ledOf(T)) rows.delete(T);
    const S = RIGHTS.standing(w.team, w.here), had = last.get(own) || null, counted = talked(w), pairs = counted || (had && had.pairs) || [], all = w.here, stopped = all.filter((k) => k !== S.lead && !runs(k)), here = all.filter((k) => !stopped.includes(k));
    const rights = Object.fromEntries(here.filter((k) => k !== S.lead).map((k) => [k, S.rowsOf(k).filter((r) => S.has(k, r.act)).map((r) => ({ act: r.act, whole: r.over === 'team', now: r.now }))]));   // (while nobody leads nobody has a right: no arrow, and no mark. The record says «the whole team» only where it is so: src/team-rights.js pruned)
    const tree = (w.team.labels || []).some((l) => !l.away) ? LAB.treeOf(w.team, w.here, sameConversation) : null, called1 = (k) => nameFor(id, k, S.lead, w.team.members.find((m) => sameConversation(m.key, k))), beside = Object.fromEntries(w.team.members.flatMap((m) => { const k = S.at(m.key), by = S.at(m.by); return k && by ? [[k, by]] : []; }));
    const framed = tree ? FRAMES.factsOf({ T: tree, pairs, rights: singles(w, S), runs: (k) => k === S.lead || runs(k), called: called1, beside, form }) : null, stands = framed ? framed.here : here;
    const { lines, whole } = framed || CHART.linesOf({ here, lead: S.lead, rights, pairs }), sizes = framed ? framed.sizes : Object.fromEntries(here.map((k) => [k, CHART.cardOf(called1(k), whole.includes(k), k === S.lead)])), of = JSON.stringify([stands.map((k) => [k, sizes[k].w, sizes[k].h]), S.lead, lines.map((l) => [l.a, l.b, l.ab, l.ba, l.talk])]);
    const still = !!had && had.of === of && !(counted && !had.pairs), goesOn = (h) => h.picture.short && h.went < GO_ON; let picture = still && !(goesOn(had) && Math.abs(clock() - had.at) >= PACE_MS) ? had.picture : null, more = still && goesOn(had);
    if (!picture) {
      const goes = had && (had.pairs || !counted), rest = goes ? { ...had.rest, ...had.picture.at } : {};
      picture = await drawn({ here: stands, sizes, lines, beside: framed ? framed.beside : beside, lead: S.lead, form, was: goes ? asBefore(had.picture, stands, w.team.members, rest) : null });
      const now = { of, picture, went: still ? had.went + 1 : 0, at: clock(), pairs: counted || (had && had.pairs) || null, rest: Object.fromEntries(stopped.filter((k) => rest[k]).map((k) => [k, { x: rest[k].x, y: rest[k].y }])) }; more = goesOn(now); if (w.tk.ledOf(id)) last.set(own, now);   // (…and the team may be gone meanwhile)
    }
    const may = new Map(all.map((k) => [k, new Map(OVER.map((act) => [act, new Set((S.has(k, act) || {}).over || [])]))])), can = (a, b) => OVER.filter((act) => may.get(a).get(act).has(b));
    const P = framed ? FRAMES.laidOut(tree, framed, picture) : { box: picture.box, at: picture.at, lines: lines.map((l, i) => ({ ...l, way: picture.roads[i] })) }, one = (k) => all.includes(k), labelled = framed ? { quiet: P.quiet, may: framed.may, boxes: tree.labels.filter((l) => !l.away).map((l) => ({ id: l.id, name: l.name, up: l.up || null, lead: l.lead || null, leadName: l.lead ? called1(l.lead) : '', now: LAB.inside(tree, l.id).length })) } : {};
    const days = daysFor(w); return { ok: true, form, ...(days.length > 1 ? { days } : {}), box: P.box, at: P.at, whole, stopped: framed ? stopped.filter((k) => !LAB.lidOf(tree, k)) : stopped, lines: P.lines.map((l) => (one(l.a) && one(l.b) ? { ...l, can: { ab: can(l.a, l.b), ba: can(l.b, l.a) } } : l)), managed: managedIn(all, S, may), talk: counted, ...labelled, ...(more || late ? { more: true } : {}) };
  }
  // ── an evening that is over ──
  /** the days that can be chosen → [{ day: 'YYYY-MM-DD', at: the end of it, of today: now }], today's last: none from before the team was made */
  function daysFor(w) { const Z = daysOf(zone()), made = Number((w.tk.get(w.T) || {}).createdAt) || 0, from = made ? Z.at(made).day : '', l = (() => { try { return evenings(w.T); } catch { return []; } })().filter((d) => d >= from); return l.map((day, i) => ({ day, at: i === l.length - 1 ? clock() : Z.startOf(Z.dayPlus(day, 1)) - 1 })); }
  const eves = new Map();   // «team form day» → its picture: where each stands is kept, and what each is called is asked at every answer, for it may be called otherwise since, or its record was cleared
  const calledNow = (w, x) => { const names = Object.fromEntries(Object.keys(x.names).map((k) => [k, nameFor(w.T, k, x.lead, w.team.members.find((m) => sameConversation(m.key, k)))])); return { ...x, names, ...(x.boxes ? { boxes: x.boxes.map((l) => ({ ...l, leadName: l.lead ? names[l.lead] || '' : '' })), under: Object.fromEntries(Object.entries(x.under).map(([l, ms]) => [l, ms.map((m) => ({ ...m, name: names[m.key] || '' }))])) } : {}) }; };
  /** → as `chart`, with `day`, `lead`: who led the team then, `under`: { a label's id: [{ key, name }] } and `names`: { key: what it is called }, for whoever is of the team no more; `stopped`, `managed` and `more` say nothing of it */
  async function evening(id, form, day) {
    const w = where({ team: id }); if (!w.ok) return w; const days = daysFor(w), d = days.slice(0, -1).find((x) => x.day === day); if (!d) return { ok: false, code: 'bad_args', why: 'that evening cannot be shown: its messages are not all kept any more, or the team was not there' }; const own = `${id} ${form} ${day}`; if (eves.has(own)) { const x = eves.get(own); await askNames(id, [...new Set([...w.here, ...Object.keys(x.names)])]); return { ...calledNow(w, x), days }; }
    const r = await stood(THEN.headsOf(id), d.at); if (!r.ok) return { ok: false, code: 'not_ready', why: 'the book of decisions could not be read now: ask again in a moment' }; if (!r.standing.length) return { ok: false, code: 'bad_args', why: 'that evening cannot be shown: the book of decisions had nothing of this team yet' };
    const all = new Map([...w.team.members.map((m) => m.key), ...w.here].map((k) => [mid(k), k])), { led, here } = THEN.recordAt(r.standing, (cid) => all.get(cid) || (cid.includes(':') ? cid : `claude:${cid}`)), team = TR.read(led, here), S = RIGHTS.standing(team, here), w1 = { ...w, team, here }; await askNames(id, [...new Set([...w.here, ...here])]);
    const pairs = talked(w1, day) || [], names = Object.fromEntries(here.map((k) => [k, nameFor(id, k, S.lead, w.team.members.find((m) => sameConversation(m.key, k)))])), tree = (team.labels || []).some((l) => !l.away) ? LAB.treeOf(team, here, sameConversation) : null, ones = singles(w1, S);
    const framed = tree ? FRAMES.factsOf({ T: tree, pairs, rights: ones, runs: () => true, called: (k) => names[k] || '', form }) : null, stands = framed ? framed.here : here, rights = Object.fromEntries(Object.entries(ones).map(([k, l]) => [k, l.filter((x) => S.has(k, x.act))])), { lines, whole } = framed || CHART.linesOf({ here, lead: S.lead, rights, pairs });
    const sizes = framed ? framed.sizes : Object.fromEntries(here.map((k) => [k, CHART.cardOf(names[k], whole.includes(k), k === S.lead)])), now = last.get(`${id} ${form}`) || null; let was = now ? asBefore(now.picture, stands, w.team.members, { ...now.rest, ...now.picture.at }) : null, picture = null;
    for (let i = 0; i <= GO_ON && (!picture || picture.short); i++) { picture = await drawn({ here: stands, sizes, lines, beside: framed ? framed.beside : {}, lead: S.lead, form, was }); was = { at: picture.at, goal: picture.goal, drawn: picture.drawn, rest: {} }; }
    const P = framed ? FRAMES.laidOut(tree, framed, picture) : { box: picture.box, at: picture.at, lines: lines.map((l, i) => ({ ...l, way: picture.roads[i] })) }, may = (a, b) => OVER.filter((act) => ((S.has(a, act) || {}).over || []).includes(b)), one = (k) => here.includes(k);
    const labelled = framed ? { quiet: P.quiet, may: framed.may, boxes: tree.labels.filter((l) => !l.away).map((l) => ({ id: l.id, name: l.name, up: l.up || null, lead: l.lead || null, leadName: l.lead ? names[l.lead] || '' : '', now: LAB.inside(tree, l.id).length })), under: Object.fromEntries(tree.labels.filter((l) => !l.away).map((l) => [l.id, tree.ones.filter((m) => m.lid === l.id).map((m) => ({ key: m.key, name: names[m.key] || '' }))])) } : {};
    const out = { ok: true, form, day, lead: S.lead || null, box: P.box, at: P.at, whole, stopped: [], names, lines: P.lines.map((l) => (one(l.a) && one(l.b) ? { ...l, can: { ab: may(l.a, l.b), ba: may(l.b, l.a) } } : l)), managed: {}, talk: pairs, ...labelled }; eves.set(own, out); if (eves.size > EVES) eves.delete(eves.keys().next().value); return { ...out, days };
  }
  return { chart, held: () => [...new Set([...last.keys()].map(teamOf))] };
}

module.exports = { create, OVER, GO_ON, PACE_MS };
