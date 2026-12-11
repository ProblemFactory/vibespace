'use strict';
// test-old-mail-engine ⑭'s HUB OF ITS OWN (U3c unit B, 主开发 r11120 B8): a process that runs the older mails' run's DRIVER
// (src/server/old-mail-engine.js) over the run's REAL files (src/old-mail-files.js) through ITS OWN store writer, with its REAL mark
// (this process's pid, its start from the process table, the boot) and the owner's verdict through src/proc-identity.js's asynchronous
// door. It prints «ready», then, at its parent's line, takes ONE step of the account's run (a stand-in page of one mail, an ask that
// keeps it — no vendor) and prints {step, g}; at its parent's second line it ends (the process gone). A scratch folder, made-up ids.
const path = require('path');
const [dir, acc] = process.argv.slice(2);
const REPO = path.resolve(__dirname, '..', '..');
const SW = require(path.join(REPO, 'src/store-writer.js'));
const OMF = require(path.join(REPO, 'src/old-mail-files.js'));
const E = require(path.join(REPO, 'src/server/old-mail-engine.js'));
const PI = require(path.join(REPO, 'src/proc-identity.js'));
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const w = SW.create({ log: quiet });
const files = OMF.createOldMailFiles({ dir, writer: () => w, segOf: (id) => String(id) });
const self = { pid: process.pid, start: PI.startTokenOf(process.pid).token, bootId: PI.bootToken() };
const R = E.createOldMailRuns({ files, self, verdictOf: (m) => PI.tokenVerdicts([{ pid: m.pid, token: m.start, bootId: m.bootId }]).then((a) => a[0]), firstAskAfterMs: 0 });
const doors = { page: async (cursor) => (cursor === null ? [{ id: `m-${process.pid}`, keptPart: false }] : []), ask: async () => ({ ok: true }), live: async () => true };
let lines = 0;
process.stdin.on('data', async (b) => {
  for (const ch of String(b)) {
    if (ch !== '\n') continue;
    lines++;
    if (lines === 1) {
      let step = null;
      try { step = await R.step(acc, doors); } catch (e) { step = { threw: String((e && e.code) || e) }; }
      process.stdout.write(`${JSON.stringify({ step, g: R.ownerOf(acc) || null, pid: process.pid })}\n`);
    } else {
      R.close();
      try { await w.durable(path.join(dir, acc, 'old-mail.json')); } catch { }
      try { w.stop(); } catch { }
      process.exit(0);
    }
  }
});
// r11290 Q1: its input closed (the leg ended, on any way out) — it ends too, never left standing
process.stdin.on('end', () => { try { R.close(); } catch { } try { w.stop(); } catch { } process.exit(0); });
process.stdout.write('ready\n');
