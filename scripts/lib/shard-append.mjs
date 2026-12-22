// THE USAGE SHARDS' APPENDS AS A SUITE SEES THEM (B-574d, 主开发 r15199 (3)): every append to usage-history/events-<month>.ndjson is made off
// the loop, through a file handle opened for appending (src/usage-ledger-dedup.js ShardLanes) — a patched fs.appendFileSync never sees one.
// `onShardAppend(hook)` → undo: each such append goes through `hook(file, text, write)`, where `write(bytes)` is the real one. What the hook
// throws is the append's failure (a full disk); a promise it never settles is a disk that does not answer; `write(half)` and then a
// throw is a write cut in the middle of a row. `only`: the files it is asked for (a RegExp; every shard by default).
import fs from 'node:fs';

export const SHARD_FILE = /(?:^|[\\/])events-\d{4}-\d{2}\.ndjson$/;

export function onShardAppend(hook, { only = SHARD_FILE } = {}) {
  const open = fs.promises.open;
  const seen = async function (file, flags, ...rest) {
    const fh = await open.call(this, file, flags, ...rest);
    if (flags === 'a' && only.test(String(file))) {
      const write = fh.appendFile.bind(fh);
      fh.appendFile = async (data, ...x) => hook(String(file), String(data), (bytes) => write(bytes, ...x));
    }
    return fh;
  };
  fs.promises.open = seen;
  return () => { if (fs.promises.open === seen) fs.promises.open = open; else throw new Error('shard-append: another seam stands over this one — undo that one first'); };
}
