// SCENES PLAYED SIDE BY SIDE AND HELD TO THEIR RECORDINGS (row B-1c52): the part two suites share, the one on the bench's own terminal (test-interactive-more)
// and the one through the product's wrapper (test-interactive-more-wrapped).
import path from 'node:path';
import { playScene } from '../interactive-scenes.mjs';
/** the ones that last longest begin: behind the others they would be all that a suite still waits for */
const LONG = ['sign-in', 'behind-quiet', 'commands', 'alt-keys'];
const left = (l) => (l.length ? l.join('\n      ') : '');
/** `names` = the scenes, `terminal` = a maker of the terminal between (null: the bench's own); `players` at a time. → what the stand-in had to assume, scene by scene */
export async function playAll(names, { ok, root, pace, terminal = () => null, players = 10 }) {
  const waiting = [...LONG.filter((n) => names.includes(n)), ...names.filter((n) => !LONG.includes(n))], leaning = [];
  await Promise.all(Array.from({ length: players }, async () => {
    for (let name; (name = waiting.shift());) {
      const began = Date.now(), p = await playScene(name, { root: path.join(root, name), pace, terminal: terminal() });
      ok(!p.faults.length && p.recorded !== null && !p.differs.length, `${name}: ${p.recorded ? `${p.recorded.screens.length} screens, ${p.recorded.verdicts.length} points` : 'nothing'} as recorded (${Date.now() - began} ms)`, left([...p.faults, ...p.differs]));
      if (p.assumed.length) leaning.push(`${name}: ${p.assumed.join(', ')}`);
    }
  }));
  return leaning;
}
