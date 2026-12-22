#!/usr/bin/env node
// test-silent-stand-in — 主开发 r15850 / r15856 (lane bl-storage): THE STAND-IN OF THE SILENT STREAM MEASURE PROVED WITH NO PROGRAM, before a box
// row hands it a real rclone (test-mount-silent-stream runs these same legs first). Box row 3800 read two cells as NOT FORMED: with rclone
// v1.76.1 the tap missed the measured request over HTTP/1.1, so its connection never went deaf. Here a plain client sends that program's
// own 171 bytes with each listing: the cell forms; its red copy, the tap as it was, shows that row's picture. Then the two readers of the
// refused sign-in cells: where a Go program waits by its own stack, and the one word for what it did. No rclone, no mount, the loopback alone.
// Run: node scripts/test-silent-stand-in.mjs
import './scratch.mjs';   // FIRST (B-ba47)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { silentStreamLegs } from './lib/silent-stand-in.mjs';

const { ok, report } = checker();
const dir = scratchDir('silent-stand-in'), K = path.join(dir, 'k.pem'), C = path.join(dir, 'c.pem');
execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', K, '-out', C, '-days', '2', '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1'], { stdio: 'ignore', timeout: 30000 });
await silentStreamLegs(ok, { key: fs.readFileSync(K, 'utf8'), cert: fs.readFileSync(C, 'utf8') });
report();
