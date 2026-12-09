'use strict';
// test-old-mail-engine ③'s SECOND HUB, a process of its own (r9873 U3b): it takes generation <g> of the older mails' run's owner through
// ITS OWN store writer (src/old-mail-files.js) the moment its parent writes a line — so two takers race as two hubs do: two processes,
// two writers, two temp names (the writer names its temp by its process id; one process's two writers would share one). Prints
// «ready», then {ok} — true when this process's exclusive create landed. Made-up marks, a scratch folder; nothing else is read.
const path = require('path');
const [dir, acc, g, pid] = process.argv.slice(2);
const REPO = path.resolve(__dirname, '..', '..');
const SW = require(path.join(REPO, 'src/store-writer.js'));
const OMF = require(path.join(REPO, 'src/old-mail-files.js'));
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const w = SW.create({ log: quiet });
const files = OMF.createOldMailFiles({ dir, writer: () => w, segOf: (id) => String(id) });
process.stdin.once('data', async () => {
  let ok = false;
  try { ok = (await files.oldMailTake(acc, Number(g), { pid: Number(pid), start: `l${pid}`, bootId: 'boot' })) === true; } catch { ok = false; }
  process.stdout.write(`${JSON.stringify({ ok })}\n`);
  try { w.stop(); } catch { }
  process.exit(0);
});
process.stdout.write('ready\n');
