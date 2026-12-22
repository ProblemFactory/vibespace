#!/usr/bin/env node
// test-s3-sign-standin — B-b8a3 unit 1 (lane bl-storage): THE S3 STAND-IN PROVED WITH NO PROGRAM AT ALL, before a box row hands real rclone
// programs to it (test-mount-s3-proxy-sign, whose first section is these same legs). In process: the vendor's own published signatures
// accepted and each refused with one thing moved; what a rewritten header does to a signature that holds it; the answers an S3 program
// reads; the address reader on a planted line — then two signed requests over a loopback socket, so the road a program takes is read too.
// AND, the same way, what test-mount-cache-folder stands on (its first section is ③'s legs): its two storages, its folder reader, its name.
import './scratch.mjs';   // FIRST (B-ba47)
import http from 'node:http';
import { scratchDir } from './scratch.mjs';
import { cacheFolderLegs } from './lib/cache-folder-standin.mjs';
import { checker } from './lib/check.mjs';
import { AE, REWRITTEN, remotesOf, s3StandIn, signProofLegs, signedRequest, startOf } from './lib/s3-sign-standin.mjs';
import { rowWordLegs } from './lib/row-word-legs.mjs';

const { ok, report } = checker();
console.log('① the stand-in, in process');
signProofLegs(ok);

console.log('the program of another box row: test-device-mount-rclone, started both ways');
rowWordLegs(ok);

console.log('② the same road over a loopback socket');
const keys = { id: 'STANDIN', key: 'made-up', token: 'made-up-t' };
let seen = null;
const S = await s3StandIn({ keys, objects: { 'a.txt': 'hello\n' }, proxy: { rewrite: true }, onRequest: () => { seen = remotesOf(process.pid, startOf(process.pid)); } }).listen();
const get = (signed) => new Promise((resolve, no) => {
  const r = signedRequest({ method: 'GET', url: '/shelf/a.txt', headers: [['Host', `127.0.0.1:${S.port}`], ['Accept-Encoding', 'identity']] }, keys, { signed });
  const q = http.request({ host: '127.0.0.1', port: S.port, method: r.method, path: r.url, headers: r.headers.flat() }, (res) => { let t = ''; res.on('data', (d) => { t += d; }); res.on('end', () => resolve({ status: res.statusCode, text: t })); });
  q.on('error', no); q.end();
});
const left = await get([AE]), out = await get([]);
ok(left.status === 403 && left.text.includes('<Code>SignatureDoesNotMatch</Code>') && S.rec[0].headerAlone === true, 'the header signed and rewritten on its way: 403 SignatureDoesNotMatch, that header alone the cause', S.rec[0]);
ok(out.status === 200 && out.text === 'hello\n' && S.rec[1].came === REWRITTEN && S.rec[1].tokenSigned, 'RED: the same proxy, the header not signed: the object is served, its session token signed', S.rec[1]);
ok(!!seen && seen.near.length >= 1 && seen.far.length === 0, 'the address reader sees this process\'s own loopback socket, and no far one', seen);
ok(remotesOf(process.pid, '0').near.length === 0, 'RED: the same number with another start time is another process: nothing of it is read');
await S.close();

console.log('③ the cache folder measure\'s stand-ins and reader');
await cacheFolderLegs(ok, scratchDir('cache-folder-legs'));

report();
