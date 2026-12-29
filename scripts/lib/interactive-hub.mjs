// THE HUB'S SIDE OF THE BENCH FOR THE THIRD MODE (row B-1c52): a conversation joined by src/server/interactive-road.js as the hub joins every
// terminal, over the wrapper of the product with the stand-in for Claude Code behind it, started with the start's own data. No program of a vendor is
// started. Shared by test-interactive-road (what is known and told) and test-interactive-hand (what a person does).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { openBench } from './interactive-bench.mjs';
import { wrapped } from './interactive-wrapped.mjs';
const require = createRequire(import.meta.url), ROAD = require('../../src/server/interactive-road.js'), C = require('../../src/interactive-claude.js'), { create } = require('../../src/server/interactive-session.js'), HAND = require('../../src/server/interactive-hand.js');
const J = JSON.stringify, START = C.wrapperStart();
export const SID = 'made';
/** THE ROAD IS WIRED ONCE, as in a hub; a session belongs to one world, so worlds may play beside each other. (`making`: the half of the session that is being joined, in the same turn) */
const OF = new WeakMap(); let making = null;
ROAD.wire({ dir: 'made', toPages: (s, id, f) => OF.get(s).pages.push(JSON.parse(J(f))), moved: () => { }, asks: (s) => { OF.get(s).asks.push(ROAD.askedOf(s).asks.map((a) => a.id)); }, patch: (s, id, f) => { const H = OF.get(s); H.writes++; Object.assign(H.rec, JSON.parse(J(f))); }, left: (s, id) => { OF.get(s).left.push(id); }, count: (s, act, code) => { OF.get(s)?.counted.push(`${act} ${code}`); }, words: (s) => HAND.takeOver(s, (texts) => OF.get(s).back(texts)), make: (p) => making(p) });

/** a session that a suite made itself belongs to this world */
export const known = (session, H) => { OF.set(session, H); return session; };
/** each hub that comes joins its own terminal by the road; `rec` = the record, `pages` = every frame to the pages */
export function hubs({ guarded = true } = {}) {
  const H = { rec: {}, pages: [], asks: [], writes: 0, session: null, ptys: [], left: [], counted: [], laid: [], back: (texts) => { H.laid.push(texts); return true; } };   // `back`: what the hub lays in front of the draft · `left`: a conversation that is over, asked for what waited · `counted`: each act, and each ask that went to its own screen, as the hub's sum hears it
  H.make = (o) => {
    const heard = []; H.pty = { write: (t) => o.write(t), resize: () => { H.sized = (H.sized || 0) + 1; }, onData: (cb) => { heard.push(cb); } }; H.ptys.push(H.pty);
    const session = H.session = { form: ROAD.FORM, mode: 'terminal', name: SID, pty: H.pty, ...(H.rec.interactive ? { _interactiveKept: JSON.parse(J(H.rec.interactive)) } : {}) };
    OF.set(session, H); making = (p) => create({ ...p, journal: o.journal, told: (l) => { p.told(l); o.told(l); } });
    if (guarded) ROAD.guard(session, SID, H.pty); else { const w = H.pty.write; ROAD.guard({ ...session }, SID, H.pty); H.pty.write = w; }
    ROAD.attach(session, SID, H.pty);
    return Object.assign(Object.create(session.interactive), session.interactive, { feed: (d) => { for (const cb of heard) cb(d); }, joined() { }, hello() { } });
  };
  H.last = () => H.pages.at(-1); return H;
}
/** one conversation in a folder of its own: `drive(a, H)` = the bench's hands and the hub. `held` = the program's asks wait for a reply as the product holds them, and it makes the calls of our start alone; else each is told and let go at once.
 *  `program` = a small script of the test in the stand-in's place. → the bench's hands, ended */
export async function hubWorld(root, scene, drive, { guarded = true, held = false, knobs = {}, program = null } = {}) {
  const H = hubs({ guarded }); fs.mkdirSync(root, { recursive: true });
  const a = await openBench({ root, scene: held ? { events: Object.keys(C.CALLS), ...scene } : scene, knobs: { pace: 0.1, ...knobs }, terminal: wrapped({ hub: H.make, program, ...(held ? { calls: START.calls } : { hold: {} }), more: { marks: START.marks, lines: START.lines, words: START.words, apart: START.apart } }) }); a.t = a.terminal; a.H = H;
  if (held) a.onCall('PermissionRequest', () => a.HOLD);
  try { await drive(a, H); } catch (e) { a.faults.push(`it broke: ${e.stack}`); } finally { await a.end(); }
  return a;
}
