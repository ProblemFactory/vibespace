// WHAT A STAND-IN OF THE REWINDING CLAUDE IS HELD AGAINST (row B-437e unit 2, lane card-door-in-chat): the newest RECORDED run of the real
// program (scripts/fixtures/claude-cli/<version>-rewind-run.json, printed by the fenced scripts/test-claude-rewind-cli.mjs and put there by a
// person). A recording that names a red leg (`failed`) judges nothing: it is passed over; with none left, nothing is known and every judge
// here says so. Two stand-ins are held to it: the stub CLI of test-rewind-dark-chrome (its «done» answer: `rewoundAnswer`, by its fields) and
// scripts/fixtures/claude-rewind-cli.cjs (its whole recording: `differences`). Reads files; starts nothing, ends nothing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CAPTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'scripts/fixtures/claude-cli/');
const RUN = /^(\d+)\.(\d+)\.(\d+)-rewind-run\.json$/;
const S = JSON.stringify;
/** the newest recording with no red leg → { from, run, fields } (`fields` of its «done» answer; `resolution` rides only some: no stand-in owes it) */
export function knownRun(dir = CAPTURES) {
  const runs = fs.readdirSync(dir).map((f) => RUN.exec(f)).filter(Boolean).sort((a, b) => b[1] - a[1] || b[2] - a[2] || b[3] - a[3]);
  for (const [f] of runs) {
    const run = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (Array.isArray(run.failed) && !run.failed.length) return { from: f, run, fields: Object.keys((run.rewind && run.rewind.reply) || {}).filter((k) => k !== 'resolution') };
  }
  return { from: 'no recorded run', run: null, fields: [] };
}
/** a stand-in's answer against it: the same fields, none missing and none of its own → null, or what is wrong */
export function judgeStandIn(answer, known) {
  const has = Object.keys(answer || {}), lost = known.fields.filter((k) => !has.includes(k)), extra = has.filter((k) => !known.fields.includes(k));
  if (!known.fields.length) return `${known.from} names no field`;
  if (lost.length) return `the stand-in's answer leaves out ${lost.join(', ')} (${known.from})`;
  return extra.length ? `the stand-in's answer has ${extra.join(', ')}, which ${known.from} has not` : null;
}
/** the answer itself; a stub's program text carries this function's own text. `talk` = the conversation's records in order, { uuid, person } */
export function rewoundAnswer(target, words, talk = [{ uuid: target, person: true }]) {
  const at = talk.findIndex((m) => m.uuid === target), stays = talk.slice(0, at), gone = talk.slice(at), ids = (list) => list.map((m) => m.uuid), before = stays.findLast((m) => !m.person);
  return { rewound: true, targetMessageUuid: target, prefillText: words, precedingAssistantUuid: before ? before.uuid : null, removedUserMessageUuids: ids(gone.filter((m) => m.person)), firstRemovedUuids: ids(gone), lastKeptUuids: ids(stays) };
}

/** the kinds of transcript row the real program writes and the stand-in does not: a recording keeps their kinds alone, never what they hold */
export const NOT_WRITTEN = Object.freeze(['api-request-route', 'api-request-shape', 'api-request-blob', 'api-request', 'queue-operation', 'attachment', 'atis-latch', 'tools-used', 'call-started']);
/** the frames of data/bin/chat-wrapper.js itself, which a scene's stream holds beside the program's */
const WRAPPERS = Object.freeze(['queue_changed', '_stdin_ack', 'frame_stamp', 'rewind_out']);
/** a recorded list of kinds (`user · assistant ×2`) as the kinds one after another, those in `without` left out */
export const kindsIn = (text, without = []) => String(text || '').split(' · ').filter(Boolean).flatMap((x) => { const [k, n] = x.split(' ×'); return Array(Number(n || 1)).fill(k); }).filter((k) => !without.includes(k));
/** A STAND-IN'S OWN RECORDING AGAINST THE REAL ONE → what differs, a line each ([] = nothing). Not held together: how often a press was made
 *  again, the words of a request beside its marks (the program puts its own reminders there), the outside scene (it ends on the first
 *  ask, wherever the program stands). The real transcript was read while its last row could still be on its way, so the stand-in's may go
 *  one `last-prompt` past it; it never stops before it. */
export function differences(mine, { from, run: real }) {
  if (!real) return [`${from}: nothing to hold it against`];
  const out = [], hold = (what, a, b) => { if (S(a) !== S(b)) out.push(`${what}: ${S(a)}, recorded ${S(b)}`); };
  const marks = (r) => r && { marks: r.marks, replies: r.replies };
  hold('the answer', mine.rewind.reply, real.rewind.reply); hold('its row', mine.rewind.row, real.rewind.row); hold('the next request', marks(mine.rewind.nextRequest), marks(real.rewind.nextRequest));
  hold('the request without a press', marks(mine.withoutAPress.nextRequest), marks(real.withoutAPress.nextRequest));
  hold('while a turn runs', mine.whileRunning, real.whileRunning); hold('after the turn', mine.afterTheTurn.reply, real.afterTheTurn.reply);
  hold('the files', mine.files, real.files); hold('the files without the switch', mine.filesWithoutTheSwitch, real.filesWithoutTheSwitch); hold('asked of the proxy', mine.cameToTheProxy, real.cameToTheProxy);
  for (const r of real.scenes.filter((x) => x.scene !== 'outside')) {
    const m = mine.scenes.find((x) => x.scene === r.scene) || {};
    hold(`${r.scene}, its turns`, m.turns, r.turns); hold(`${r.scene}, its stream`, kindsIn(m.stream, WRAPPERS), kindsIn(r.stream, WRAPPERS));
    const a = kindsIn(m.transcript), b = kindsIn(r.transcript, NOT_WRITTEN), past = a.slice(b.length);
    if (S(a.slice(0, b.length)) !== S(b) || (past.length && S(past) !== '["last-prompt"]')) out.push(`${r.scene}, its transcript: ${a.join(' · ')}, recorded ${b.join(' · ')}`);
  }
  return out;
}
