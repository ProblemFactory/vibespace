// HOW A BOX ROW HANDS test-device-mount-rclone ITS PROGRAM (主开发 r15448, lane bl-storage): that file itself, started as a child both ways.
// It looked for data/bin/rclone, which a cut tree does not hold, so it skipped whole and ended 0, and three box rows read nothing. The two
// legs: with no program handed its first line says that no leg ran; with one handed, THAT file is the one it starts. The handed file here is a
// stand-in that says no version, so the suite stops by name before anything is mounted, on every machine. RED: both legs over a copy with the
// lookup back (its place a folder of this run's own, empty as a cut tree's).
// The legs are asked by test-s3-sign-standin (fast). NOT a test-*.mjs on purpose (the tier census would demand a tier).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { anchored, scratchDir } from '../scratch.mjs';
import { mutantCopies } from '../mutant-copy.mjs';

const REPO = path.resolve(new URL('../..', import.meta.url).pathname);
// Spelled in two pieces and declared as the asking row's `reads:`: started here, that file ends before it loads a product module, so its text
// is the row's input, not everything it starts with a program in hand
const SUITE = ['scripts', 'test-device-mount-rclone.mjs'].join('/');
const OLD_LINE = ['SKIP', 'the program or the mount device is missing'].join(': ');   // what the lookup said, and then it ended 0

export function rowWordLegs(ok) {
  const dir = scratchDir('row-word'), asked = path.join(dir, 'asked.log'), standIn = path.join(dir, 'program');
  fs.writeFileSync(standIn, `#!/bin/sh\necho "$*" >> '${asked}'\necho 'a stand-in: no version'\n`, { mode: 0o755 });
  const start = (file, handed) => {
    fs.writeFileSync(asked, '');
    const env = { ...process.env }; delete env.VS_STEP0_RCLONE;
    if (handed) env.VS_STEP0_RCLONE = handed;
    const r = spawnSync(process.execPath, [file], { encoding: 'utf8', timeout: 60000, env }), out = r.stdout || '';
    return { code: r.status, first: out.split('\n')[0], last: out.trim().split('\n').pop(), err: (r.stderr || '').slice(-600), asked: fs.readFileSync(asked, 'utf8') };
  };
  const saysNone = (r) => r.code === 0 && r.first.startsWith('SKIP: no leg of this suite ran') && r.first.includes('VS_STEP0_RCLONE') && r.last === 'ALL PASS (0)';
  const tookIt = (r) => r.code === 1 && r.asked === 'version\n' && r.err.includes('its file gives no rclone version');

  const none = start(path.join(REPO, SUITE), ''), given = start(path.join(REPO, SUITE), standIn);
  ok(saysNone(none), 'no program handed: its first line says that no leg ran and names the word, its last one counts none', none);
  ok(tookIt(given), 'a program handed by VS_STEP0_RCLONE: that file is asked its version, and one that says none is refused by name', given);

  const src = fs.readFileSync(path.join(REPO, SUITE), 'utf8');
  const old = mutantCopies('row-word', REPO).write(SUITE, anchored(src, "const HANDED = process.env.VS_STEP0_RCLONE || '';\n",
    `const HANDED = ${JSON.stringify(path.join(dir, 'tree', 'program'))};\nif (!fs.existsSync(HANDED)) { console.log(${JSON.stringify(OLD_LINE)}); process.exit(0); }\n`, 'the lookup back'), 'lookup');
  const wasNone = start(old, ''), wasGiven = start(old, standIn);
  ok(!saysNone(wasNone) && wasNone.code === 0, 'RED: with the lookup back, the first line does not say it, and the file ends 0', wasNone);
  ok(!tookIt(wasGiven) && wasGiven.asked === '', 'RED: with the lookup back, the handed program is never asked', wasGiven);
}
