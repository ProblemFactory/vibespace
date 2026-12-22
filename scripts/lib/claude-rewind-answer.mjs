// THE «DONE» ANSWER OF A REWIND, AS A STAND-IN GIVES IT (row B-437e unit 2, lane card-door-in-chat) — one place for the answer a stub CLI
// writes (test-rewind-dark-chrome's) and for what it is judged by: the newest RECORDED run of the real program
// (scripts/fixtures/claude-cli/<version>-rewind-run.json, printed by the fenced scripts/test-claude-rewind-cli.mjs and put there by a person),
// or, until one is recorded, the capture read off the program's bytes. Reads files; starts nothing, ends nothing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CAPTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'claude-cli');
const RUN = /^(\d+)\.(\d+)\.(\d+)-rewind-run\.json$/;
const read = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
/** → { from, fields }: the fields the program's answer is known to have, and where that is read */
export function knownAnswer(dir = CAPTURES) {
  const runs = fs.readdirSync(dir).map((f) => RUN.exec(f)).filter(Boolean).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
  if (runs.length) { const f = runs[runs.length - 1][0], r = read(dir, f); return { from: f, fields: Object.keys((r.rewind && r.rewind.reply) || {}) }; }
  const c = read(dir, '2.1.322-rewind-conversation.json');
  return { from: `${c.cli}-rewind-conversation.json (no recorded run yet)`, fields: c.reply.done.filter((k) => k !== 'resolution') };   // `resolution` rides only some answers
}
/** a stand-in's answer against it: the same fields, none missing and none of its own → null, or what is wrong */
export function judgeStandIn(answer, known) {
  const has = Object.keys(answer || {}), lost = known.fields.filter((k) => !has.includes(k)), extra = has.filter((k) => !known.fields.includes(k));
  if (!known.fields.length) return `${known.from} names no field`;
  if (lost.length) return `the stand-in's answer leaves out ${lost.join(', ')} (${known.from})`;
  return extra.length ? `the stand-in's answer has ${extra.join(', ')}, which ${known.from} has not` : null;
}
/** the answer itself; a stub's program text carries this function's own text (the first message has no reply before it) */
export function rewoundAnswer(target, words) { return { rewound: true, targetMessageUuid: target, prefillText: words, precedingAssistantUuid: null }; }
