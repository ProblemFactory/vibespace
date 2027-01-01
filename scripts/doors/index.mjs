// THE REGISTER OF DOORS: every address the hub answers and every message a page may send, one row each, in the file of the module that owns it. What a
// row says: scripts/lib/doors-model.mjs; what holds it against the code: scripts/test-doors.mjs. A new module is a new file here.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
let all = null, owners = null;
/** → [{ module, row }] */
export const rowsOf = () => (all ??= fs.readdirSync(HERE).filter((f) => f.endsWith('.cjs')).sort().flatMap((f) => require(path.join(HERE, f)).map((row) => ({ module: f.slice(0, -4), row }))));
/** whose a door is, asked as src/interface/owners.js is: { kind: 'route', method, path } | { kind: 'message', type } (`live:<type>` for one of the live browser) → the module, or null */
export function ownerOf({ kind = 'route', method = 'GET', path: p = '', type = '' } = {}) {
  owners ??= new Map(rowsOf().map((r) => [r.row.at, r.module])); return owners.get(kind === 'message' ? (type.includes(':') ? type : `ws:${type}`) : `${String(method).toUpperCase()} ${p}`) ?? null;
}
