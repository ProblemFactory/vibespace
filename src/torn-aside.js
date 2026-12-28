'use strict';
/**
 * TORN BYTES KEPT BESIDE THEIR FILE, before a store's own text goes over them (`<file><mark><ms>`, the mark its caller's; r3136, B-574d U2b): once per content, compared byte for
 * byte with the newest copies, no digest written under data/. → { name: the copy's basename, fresh: kept by THIS call } · null: no place for it, so the
 * caller writes nothing (the live file is then their only copy). `fs` is the caller's: the readings' own write (src/usage-cache-write.js, in a machine's
 * agent too) and the store writer's thread (src/store-writer-worker.js lookCheck). A store whose reads are held keeps its copies off the loop by src/store-read-hold.js
 */
const path = require('path');
const COPY_LOOK = 20;
function asideTorn(fs, file, buf, mark) {
  const dir = path.dirname(file), head = path.basename(file) + mark;
  let names = [];
  try { names = fs.readdirSync(dir).filter((n) => n.startsWith(head)).sort().slice(-COPY_LOOK); } catch { names = []; }
  for (const n of names.reverse()) { try { const b = fs.readFileSync(path.join(dir, n)); if (b.length === buf.length && b.equals(buf)) return { name: n, fresh: false }; } catch { /* not this one */ } }
  for (let k = 0; k < 5; k++) {
    const to = path.join(dir, head + Date.now() + (k ? '-' + k : ''));
    try { fs.writeFileSync(to, buf, { flag: 'wx', mode: 0o600 }); return { name: path.basename(to), fresh: true }; } catch (e) { if (!e || e.code !== 'EEXIST') return null; }
  }
  return null;
}
module.exports = { asideTorn };
