// B-d8f4 (9): a SUITE's stand-in for the marked walk's child (src/server/marked-walk-child.js) — the same argv, the same one JSON line,
// with PI.membersOf called IN THIS PROCESS, so a suite's stub of membersOf answers the engine's walk as it did before the walk left the
// hub's loop. Never the product's road: src/server/marked-walk.js setRunImpl(inProcessWalker(PI)) in a suite, null to undo.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
// B-6eab: the answer is built by the product's own walkAnswer (src/server/marked-walk.js), the child's — with THIS process's PI, so a
// suite's stub of membersOf or hubShapedIn answers the engine's walk and its shapes
export const inProcessWalker = (PI) => (cmd, args) => {
  const i = args.findIndex((a) => /marked-walk-child\.js$/.test(String(a)));
  const answer = require('../../src/server/marked-walk.js').walkAnswer(args.slice(i + 1), PI);
  return Promise.resolve({ started: true, code: 0, signal: null, stdout: JSON.stringify(answer) + '\n', stderr: '' });
};
