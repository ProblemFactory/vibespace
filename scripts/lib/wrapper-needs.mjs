// WHAT CODEX'S CHAT WRAPPER CANNOT START WITHOUT (row B-b79a): the one rule of what waits with it, and the record of what is given back that the rule writes. Every other file of src/ that it
// reads has a road without it (no table of the modes: read-only, and the chat says so; no gate of a steer: none is steered).
// For a suite that runs a copy of the wrapper in a folder of its own: `needsAt(dir)` lays the two under <dir>/src. scripts/test-waits-as-typed.mjs ⑥ holds the list to what the rule really loads.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const NEEDS = ['src/waits-as-typed.js', 'src/queue-putback.js'];
export function needsAt(dir) {
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  for (const f of NEEDS) fs.copyFileSync(path.join(REPO, f), path.join(dir, f));
  return dir;
}
