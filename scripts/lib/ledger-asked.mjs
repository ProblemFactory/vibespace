// ledger-asked.mjs — A HUB THAT WAS ASKED ALREADY (B-574d, 主开发 r16329): a start of the spend guard books no turn ahead; the first turn
// nobody typed books them and waits for that landing. A suite whose scene begins later than that — the guard is there, a turn may be let go —
// imports this file: every guard the tree makes from then on has been asked once and its write has landed before the scene sees it, by the
// guard's own door (`noteGateWait`: a producer waits for the landing). A guard that waits for something else (another keeper's lock, a
// ledger that does not read) stays as it is. A guard made from a COPY with a line undone is not the tree's: `askedCopy(mod)` asks it the same
// way (a red control's guard left unasked refuses its first turn for the ledger's write, not for the line the copy undoes).
// `landAtOnce()`: for a scene that spends its turns in ONE turn of the loop, on a clock of its own — no write can land between two of them.
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const SG = require(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src/server/spend-guard.js'));
let atOnce = false;
const done = new WeakSet();
/** from the call on, a guard made by this file books at once: a turn refused for the ledger's own write ALONE is asked once more behind that
 *  write, in the same call. Never for a scene about that refusal */
export function landAtOnce() { atOnce = true; }
export function asked(Guard, g) {
  if (done.has(g)) return g;
  done.add(g);
  if (atOnce) for (const k of ['authorize', 'authorizeBatch']) { const ask = g[k]; g[k] = (q) => { const v = ask(q); if (!v || v.ok !== false || v.why !== 'ledger-unwritten') return v; g.flush(); return ask(q); }; }
  const s = g.snapshot();
  if (s.ledgerHeldBy || s.ledgerUnreadable) return g;
  Guard.noteGateWait('ledger-unwritten'); g.flush();
  return g;
}
/** the tree's own `create`, nothing asked: a scene about the START itself */
export const unasked = SG.create;
SG.create = (deps) => asked(SG, unasked(deps));
/** a loaded copy of the guard, its `create` asked like the tree's own → the same module */
export function askedCopy(mod) { const make = mod.create; mod.create = (deps) => asked(mod, make(deps)); return mod; }
