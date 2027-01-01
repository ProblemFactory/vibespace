'use strict';
/**
 * WHO PUTS A MEMBER OF A TEAM ON HOLD, AND WHO LIFTS IT (piece 3 of spending, 2026-12-31) — ORCH: `vibespace-team hold <member> [--until reset|<time>|resume] --why "…"`, and the half of `resume` that ends one.
 *   · IT TAKES THE RIGHT TO `end`: whoever may stop a member may put it off. Nobody holds whoever leads (src/team-rights.js), and nobody itself.
 *   · THE HOUR is an answer of the hub's own: `reset` = when the week that presses first on this member begins anew, or its account serves it again, by what the hub keeps (src/server/spend-room-read.js). No maker is asked. Where
 *     no reading names it the act is refused by name, and nothing is guessed. Without `--until` it holds until somebody lifts it.
 *   · WHAT IS SAID OF IT: whoever puts it hears until when and what a hold cannot hold there. As it ends, whoever put it and the lead read one line with their next turn, and the member one before what came for it; nobody is woken for it.
 * The hold itself, its clock and its one end are src/server/member-holds.js; what the gate does with it src/server/spend-guard.js.
 */
const { parseUntil } = require('../ask-setting.js');
const { sameConversation } = require('../task-membership.js');

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const WHY_MAX = 300, SHORTEST_MS = 60e3, LONGEST_MS = 62 * 24 * 3600e3;

/**
 * @param {object} o
 * @param {(caller: object, member: string, act: string) => object} o.target   whom a word means, and may this one do it (src/server/team-acts.js)
 * @param {(key: string) => object|null} o.liveOf        its live session { id, s }
 * @param {(key: string) => string} o.called             a member as another one reads it
 * @param {() => object|null} o.holds                    src/server/member-holds.js, null while the hub starts
 * @param {(team: object[]) => Promise<object>} o.roomOf what an account has left (src/server/spend-room-read.js)
 * @param {(ms: number) => string} o.when                a time on the owner's clock
 * @param {() => number} o.zoneMin                       …and how far that is east of UTC now, in minutes
 * @param {(live: object) => boolean} o.keepsStill       does its program hold its own starts too (a timer, a goal, a helper's end)?
 * @param {(hold: object) => boolean} o.tell            …and it hears of this one (src/server/hold-wrappers.js put)
 * @param {(key: string, text: string) => void} o.note   a line that somebody reads with its next turn; it wakes nobody
 * @param {(team: string, line: object) => void} o.book  one line in the Task Group's record of what was done, with its time: { note, session: whose act }
 * @param {(key: string) => string|null} o.leadOf        who leads the team T
 */
function create({ target, liveOf, called, belt, mask = (t) => t, holds, roomOf, when, zoneMin = () => 0, keepsStill = () => false, tell = () => false, note = () => { }, book = () => { }, leadOf = () => null, conversationOf, now = () => Date.now(), log = () => { } }) {
  /** `--until` → { ok, at: ms | null, how } | a refusal */
  async function hourOf(until, key) {
    const word = String(until == null ? '' : until).trim(); if (!word || word === 'resume') return { ok: true, at: null, how: 'resume' };
    if (word !== 'reset') {
      const p = parseUntil(word, { now: now(), tzOffsetMin: zoneMin(), least: SHORTEST_MS, most: LONGEST_MS });
      if (!p.ok) return no('bad_until', p.code === 'until-range' ? `--until ${belt(word, 60)}: that is less than a minute away, or more than two months, or it has passed: nothing was done` : `--until ${belt(word, 60)}: say reset, resume, a time of day (22:00), a stretch (90m, 6h, 3d) or a moment (2027-01-05T09:00): nothing was done`);
      return { ok: true, at: p.untilRel != null ? now() + p.untilRel : p.untilAt, how: 'time' };
    }
    const hit = liveOf(key), none = (why) => no('no_reset', `when its account begins anew is not known (${why}): nothing was done. Say an hour (--until 22:00, 6h, 3d), or leave it until you lift it (--until resume)`);
    if (!hit) return none('it does not run, so it is not settled which account it would run on');
    const r = await roomOf([{ key, cids: [conversationOf(key)], s: hit.s }]); if (!r || !r.ok) return no((r && r.code) || 'not_ready', (r && r.why) || 'the accounts are not up yet: ask again in a moment');
    const row = r.rows.find((x) => x.members.includes(key)); if (!row) return none('nobody can say now who pays for it'); if (row.state === 'by_use') return none('it is billed by use, which has no week');
    const at = row.until || (row.weeks || []).map((w) => w.reset).find(Boolean) || null; return at && at > now() ? { ok: true, at, how: 'reset' } : none('no reading of it names that hour');
  }

  async function hold({ member, until = null, why = null } = {}, caller) {
    const said = String(why || '').replace(/\s+/g, ' ').trim(); if (!said) return no('why_missing', 'say why (--why "…"): the member and the user read it'); if (said.length > WHY_MAX) return no('why_too_long', `--why is at most ${WHY_MAX} characters: nothing was done`);
    const first = target(caller, member, 'end'); if (!first.ok) return first; const H = holds(); if (!H) return no('not_ready', 'the hub is still starting: nothing was done, ask again in a moment');
    const h = await hourOf(until, first.key); if (!h.ok) return h;
    const t = target(caller, first.key, 'end'); if (!t.ok) return t;   // (behind the wait: the right may be gone, and so may the member)
    const r = await H.put(t.w.T, t.key, { until: h.at, how: h.how, by: t.w.me, why: mask(said) }); if (!r.ok) return no(r.code === 'hour_passed' ? 'bad_until' : r.code, r.code === 'hour_passed' ? 'that hour has passed: nothing was done' : r.code === 'not_written' ? 'it could not be written to the disk, so it does not stand: try again in a moment' : 'the Task Groups are not read yet: nothing was done, ask again in a moment');
    const hit = liveOf(t.key), told = !!hit && keepsStill(hit) && tell(r.hold) === true; log(`${t.w.T}: ${t.w.me} put ${t.key} on hold`); written(t.w.T, `[team] ${called(t.key)} is on hold ${untilSaid(r.hold)}: ${belt(said, WHY_MAX)}`, t.w.me); if (t.w.team.lead && !sameConversation(t.w.team.lead, t.w.me)) note(t.w.team.lead, `${called(t.w.me)} put ${called(t.key)} on hold ${untilSaid(r.hold)}: ${belt(said, WHY_MAX)}`);
    return { ok: true, target: t.key, until: r.hold.until ? { at: new Date(r.hold.until).toISOString(), said: when(r.hold.until) } : null, how: r.hold.how, ...(r.was ? { again: true } : {}), ...(hit ? { runs: true, ...(told ? {} : { alone: true }) } : {}) };
  }
  /** …AND BOTH ENDS OF A HOLD STAND IN THE GROUP'S RECORD OF WHAT WAS DONE (r19835): who, and when. Where that cannot be written, the hold is what it is, and what waited goes in */
  const written = (T, words, session) => { try { book(T, { note: words, session }); } catch (e) { log(`${T}: a hold, or its end, could not be written down (${(e && (e.code || e.name)) || 'an error'})`); } };
  const untilSaid = (h) => (h.until ? `until ${when(h.until)}` : 'until somebody lifts it');

  /** ITS END BY A WORD OF WHOEVER MAY → true: one stood and is over | false: none stood | a refusal */
  async function lifted(t) { const H = holds(); if (!H) return false; const r = await H.lift(t.w.T, t.key, { by: 'lead', who: t.w.me }); return r.ok ? true : r.code === 'not_held' ? false : no(r.code, 'that it ends could not be written to the disk, so it is on hold still: it is tried again by itself in a minute, or ask again'); }

  /** …AND WHO READS OF AN END, whoever made it (member-holds `onEnd`, before what waited goes in): the member, and whoever put it and leads, but for the one that did it and has its answer */
  function ended(h) {
    const gone = h.endedBy === 'gone', how = h.endedBy === 'clock' ? 'its hour came' : h.endedBy === 'person' ? 'the user has it go on' : gone ? 'it is no member any more' : `${h.who ? called(h.who) : 'somebody'} lifted it`;
    if (!gone) written(h.T, `[team] hold on ${called(h.key)} ended: ${h.endedBy === 'person' ? 'the user wrote to it, or pressed so' : how}`, h.endedBy === 'lead' ? h.who || null : null);
    if (!gone) note(h.key, `You were on hold in your team since ${when(h.at)} (${belt(h.why, WHY_MAX)}), and that is over: ${how}. Nothing was started here meanwhile that the user did not type; what came for you was kept, and goes in now.`);
    const spent = h.sum && h.sum.cut > 0 ? ` Its own program had begun ${h.sum.cut} turn${h.sum.cut === 1 ? '' : 's'} meanwhile, and each was stopped${h.sum.paid ? `; ${h.sum.paid} of them had asked its model already, and that is paid` : ''}.` : '';
    for (const key of [h.by, leadOf(h.T)].filter((k, i, l) => k && l.findIndex((x) => x && sameConversation(x, k)) === i)) if (!sameConversation(key, h.key) && !(h.who && sameConversation(key, h.who))) note(key, `${called(h.key)} is on hold no more: ${how}. What was kept for it goes in now.${spent}`);
  }
  /** ITS GOAL GOES ON UNDER THE HOLD (src/server/hold-wrappers.js `runsOn`): whoever put it and the lead were told that nothing starts there by itself, and read with their next turn that this does, and what ends it */
  function runsOn(h) {
    for (const key of [h.by, leadOf(h.T)].filter((k, i, l) => k && l.findIndex((x) => x && sameConversation(x, k)) === i)) if (!sameConversation(key, h.key)) note(key, `${called(h.key)} is on hold, and its program has a goal that could not be set aside: it goes on there, turn after turn, and uses what its account has. vibespace-team stop ends that; it stays on hold.`);
  }
  return { hold, lifted, ended, runsOn, hourOf };
}

module.exports = { create, WHY_MAX, SHORTEST_MS, LONGEST_MS };
