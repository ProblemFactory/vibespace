// scripts/lib/folder-end.mjs — A SUITE'S FOLDER GOES ONCE NOTHING IS OWED TO IT ANY MORE (主开发 r18421). Since B-574d the audit's lines, the
// accounts list and other stores are written by the store writer's own thread, after the act that asked for them came back: a removal
// beside such a write met a folder that was filled again (ENOTEMPTY: test-vault-law was red so after its last check had passed), and a
// line landing after the removal makes the folder anew. So the writer ends first: what is owed to a file under the folder is written
// (its own synchronous flush, a stop's), then the folder goes, ONCE. A removal that fails is a red, never tried again. The end by
// facts, with the old end as its red control: test-vault-law ⑬. A child process that writes there is the suite's own to end first.
// A write the storage REFUSED (a store whose own folder is not there: test-vault-law ⑧'s and test-vault-engine's For-you list) is not
// on its way, and would be tried again for ever: its file goes with the folder, by the writer's own word for that (forget).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const W = () => require('../../src/store-writer.js').storeWriter();

/** the files under `root` the process's store writer still owes a write */
export const owedUnder = (root) => W().stats().map((s) => s.file).filter((f) => f.startsWith(root + path.sep) && W().pending(f));

export function endAndRemove(root) {
  const t0 = Date.now();
  let owed = owedUnder(root);
  for (let i = 0; i < 64 && owed.length && Date.now() - t0 < 30000; i++) {
    W().flushSync(owed);
    for (const s of W().stats()) if (s.failures > 0 && !s.inflight && owed.includes(s.file)) W().forget(s.file);
    owed = owedUnder(root);
  }
  if (owed.length) throw new Error(`the folder is not removed: the store writer still owes ${owed.map((f) => path.basename(f)).join(', ')} — the storage did not take it`);
  fs.rmSync(root, { recursive: true, force: true });
}
