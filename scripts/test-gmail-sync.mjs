#!/usr/bin/env node
// Offline e2e for the Gmail sync engine (2.134.0): a mock Gmail API served on
// 127.0.0.1 + a patched API base exercises seed sync, filename shape (RFC2047
// subject), dedup-by-directory, incremental history sync, and expired-history
// reseed. Run: node scripts/test-gmail-sync.mjs
import './scratch.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);

let failed = 0;
const check = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`check: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) { console.log(`  ✓ ${name}`); return; }
  failed++; console.error(`  ✗ ${name}${extra ? `\n    ${extra}` : ''}`);
};
const b64url = (s) => Buffer.from(s).toString('base64url');

// ── mock Gmail API ──
const MSGS = {
  m1aaaa11: { internalDate: '1783900000000', raw: b64url('Subject: Hello world\r\nFrom: a@b.c\r\n\r\nbody one') },
  m2bbbb22: { internalDate: '1783900100000', raw: b64url('Subject: =?utf-8?B?5Lit5paH5rWL6K+V?=\r\nFrom: x@y.z\r\n\r\n你好') },
  m3cccc33: { internalDate: '1783900200000', raw: b64url('Subject: Later mail\r\n\r\nincremental body') },
};
let phase = 'seed'; // seed → incr → expired
let page2 = Promise.resolve(); // what the second page's answer waits for (the SEED CHECKPOINT scene holds it)
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const send = (o) => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(o));
  if (u.pathname.endsWith('/profile')) return send({ emailAddress: 'tester@example.com', historyId: '1000', messagesTotal: 2 });
  if (u.pathname.endsWith('/messages')) {
    if (globalThis.__paged) {
      // seed ordered new→old: m1(ts 200) then m2(ts 100). Honor the date cursor
      // (before:<sec> in q) so a restart pulls strictly-older mail.
      const q = u.searchParams.get('q') || '';
      const beforeSec = (q.match(/before:(\d+)/) || [])[1];
      let order = [{ id: 'm1aaaa11', ts: 1783900000 }, { id: 'm2bbbb22', ts: 1783900100 }]
        .sort((a, b) => b.ts - a.ts); // new→old
      if (beforeSec) order = order.filter((m) => m.ts < Number(beforeSec));
      const pt = u.searchParams.get('pageToken');
      if (!order.length) return send({ messages: [] });
      if (!pt) return send({ messages: [{ id: order[0].id }], nextPageToken: order.length > 1 ? 'P2' : undefined });
      return void page2.then(() => send({ messages: order.slice(1).map((m) => ({ id: m.id })) }));
    }
    return send({ messages: ['m1aaaa11', 'm2bbbb22'].map((id) => ({ id })) });
  }
  if (u.pathname.includes('/messages/')) {
    const id = u.pathname.split('/').pop();
    if (!MSGS[id]) return res.writeHead(404).end('{}'); // deleted since history listed it
    const labelIds = id === 'm1aaaa11' ? ['INBOX'] : id === 'm2bbbb22' ? [] : ['SENT'];
    return send({ id, internalDate: MSGS[id].internalDate, raw: MSGS[id].raw, labelIds });
  }
  if (u.pathname.endsWith('/labels')) {
    return send({ labels: [{ id: 'INBOX', name: 'INBOX', type: 'system' }, { id: 'Label_7', name: 'Receipts', type: 'user' }] });
  }
  if (u.pathname.endsWith('/history')) {
    if (phase === 'expired') return res.writeHead(404).end('{}');
    if (phase === 'gone') return send({ historyId: '3000', history: [{ messagesAdded: [{ message: { id: 'm4dead444' } }] }] });
    return send({ historyId: '2000', history: [{ messagesAdded: [{ message: { id: 'm3cccc33' } }] }] });
  }
  res.writeHead(404).end('{}');
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;

// patch the module's API base + token endpoint (worker refresh not exercised:
// give it a far-future access token)
const gsPath = require.resolve('../src/gmail-sync.js');
let src = fs.readFileSync(gsPath, 'utf-8');
src = src.replace("const API = 'https://gmail.googleapis.com/gmail/v1/users/me';", `const API = 'http://127.0.0.1:${port}/gmail/v1/users/me';`);
const tmpMod = path.join(os.tmpdir(), `gmail-sync-test-${Date.now()}.js`);
fs.writeFileSync(tmpMod, src);
const { GmailSync } = require(tmpMod);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gmail-'));
// B-574d (lane nl-journals): the cursor goes through the store writer — this suite loads a COPY of the module from the temp folder, where
// its lazy require('./store-writer.js') cannot resolve: it is handed the process's writer (the pass awaits each landing, so the state
// file is on disk when a pass ends, as before)
const gs = new GmailSync({ presets: () => [{ key: 't', label: 'T', clientId: 'c', clientSecret: 's' }], storeWriter: require('../src/store-writer.js').storeWriter() });
const cfg = {
  id: 'mnt-test', dir,
  token: JSON.stringify({ refresh_token: 'r', access_token: 'a', expiry: Date.now() + 3600e3 }),
  clientPreset: 't', syncCount: 10, labelIds: 'INBOX', query: '', pollSeconds: 9999,
};
const w = gs.start(cfg);
// wait for first sync
for (let i = 0; i < 100 && w.state !== 'idle' && w.state !== 'error'; i++) await new Promise((r) => setTimeout(r, 50));
check('seed sync reaches idle', w.state === 'idle', w.error || '');
let files = fs.readdirSync(dir).filter((f) => f.endsWith('.eml')).sort();
check('two messages seeded', files.length === 2, files.join(','));
check('RFC2047 subject decoded in filename', verdictOf(files.some((f) => f.includes('中文测试'))), files.join(','));
check('id rides the filename tail', verdictOf(files.every((f) => /_(m1aaaa11|m2bbbb22)\.eml$/.test(f))));
check('email learned', gs.status('mnt-test').email === 'tester@example.com');
const body = fs.readFileSync(path.join(dir, files.find((f) => f.includes('m1aaaa11'))), 'utf-8');
check('raw eml content intact', gateOf(body.includes('Subject: Hello world')) && verdictOf(body.includes('body one')));
const state1 = JSON.parse(fs.readFileSync(path.join(dir, '.vibespace-gmail-state.json'), 'utf-8'));
check('historyId persisted', state1.historyId === '1000');

// incremental
phase = 'incr';
await w._forceOnce?.() ?? await (async () => { await gsSyncOnce(); })().catch(() => {});
async function gsSyncOnce() { await gs._syncOnce(w); }
await gs._syncOnce(w).catch((e) => check('incremental sync throws nothing', false, e.message));
files = fs.readdirSync(dir).filter((f) => f.endsWith('.eml'));
check('incremental adds the new message', verdictOf(files.some((f) => f.includes('m3cccc33'))), files.join(','));
check('no duplicates on re-sync', files.length === 3);
const state2 = JSON.parse(fs.readFileSync(path.join(dir, '.vibespace-gmail-state.json'), 'utf-8'));
check('historyId advanced', state2.historyId === '2000');

// GONE message: history lists an id deleted before fetch (spam auto-purge) —
// the pass must SKIP it and still advance the cursor. Regression for the
// fatal-404 freeze: the cursor never advanced, so every 120s retry re-listed
// and re-404'd the same dead id forever (sync frozen at done=0, real report).
phase = 'gone';
await gs._syncOnce(w).catch((e) => check('gone-message pass throws nothing', false, e.message));
files = fs.readdirSync(dir).filter((f) => f.endsWith('.eml'));
check('gone message not written, others intact', files.length === 3 && !files.some((f) => f.includes('m4dead444')), files.join(','));
const stateGone = JSON.parse(fs.readFileSync(path.join(dir, '.vibespace-gmail-state.json'), 'utf-8'));
check('cursor advanced PAST the dead id', stateGone.historyId === '3000', JSON.stringify(stateGone.historyId));

// expired history → reseed without duplicates
phase = 'expired';
await gs._syncOnce(w).catch((e) => check('expired-history reseed throws nothing', false, e.message));
files = fs.readdirSync(dir).filter((f) => f.endsWith('.eml'));
check('reseed keeps exactly 3 files (dedup by dir)', files.length === 3, files.join(','));

// date grouping: month subfolders + cross-subdir dedup
const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'gmail-g-'));
phase = 'seed';
const w2 = gs.start({ ...cfg, id: 'mnt-g', dir: dir2, groupBy: 'month' });
for (let i = 0; i < 100 && w2.state !== 'idle' && w2.state !== 'error'; i++) await new Promise((r) => setTimeout(r, 50));
check('grouped sync reaches idle', w2.state === 'idle', w2.error || '');
const subs = fs.readdirSync(dir2).filter((f) => /^\d{4}-\d{2}$/.test(f));
check('month subfolder created', subs.length >= 1, fs.readdirSync(dir2).join(','));
const grouped = subs.flatMap((d) => fs.readdirSync(path.join(dir2, d)));
check('emails live inside the month folder', grouped.filter((f) => f.endsWith('.eml')).length === 2, grouped.join(','));
await gs._syncOnce(w2).catch(() => {});
check('dedup works across subfolders', subs.flatMap((d) => fs.readdirSync(path.join(dir2, d))).filter((f) => f.endsWith('.eml')).length >= 2);
gs.stop('mnt-g');
fs.rmSync(dir2, { recursive: true, force: true });

// label-month layout: Inbox/ + Archive/ subtrees, dedup across them
const dir3 = fs.mkdtempSync(path.join(os.tmpdir(), 'gmail-l-'));
phase = 'seed';
const w3 = gs.start({ ...cfg, id: 'mnt-l', dir: dir3, groupBy: 'label-month', labelIds: '' });
for (let i = 0; i < 100 && w3.state !== 'idle' && w3.state !== 'error'; i++) await new Promise((r) => setTimeout(r, 50));
check('label-month sync reaches idle', w3.state === 'idle', w3.error || '');
const hasInbox = fs.existsSync(path.join(dir3, 'Inbox')) && fs.readdirSync(path.join(dir3, 'Inbox')).some((d) => /^\d{4}-\d{2}$/.test(d));
const hasArchive = fs.existsSync(path.join(dir3, 'Archive'));
check('Inbox/<month>/ + Archive/ created by label precedence', gateOf(hasInbox) && verdictOf(hasArchive), fs.readdirSync(dir3).join(','));
await gs._syncOnce(w3).catch(() => {});
const countL = (root) => { let n = 0; const walk = (d, depth) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory() && depth < 2) walk(path.join(d, e.name), depth + 1); else if (e.name.endsWith('.eml')) n++; } }; walk(root, 0); return n; };
// the 2nd pass is INCREMENTAL (historyId persisted) → m3 arrives with SENT
check('incremental lands under Sent/ + no duplicates', countL(dir3) === 3 && verdictOf(fs.existsSync(path.join(dir3, 'Sent'))), String(countL(dir3)));
// labels list endpoint
const labs = await gs.listLabels({ token: cfg.token, clientPreset: 't' });
check('listLabels returns system+user', labs.length === 2 && labs[0].type === 'system' && labs[1].name === 'Receipts');
gs.stop('mnt-l');
fs.rmSync(dir3, { recursive: true, force: true });

// SEED CHECKPOINT: interrupt after page 1, restart → resumes from page 2 (no re-list of page 1). The second page is HELD until the pass
// is stopped: unheld, both pages were through before the first look and «after page 1» was never read — every line below was then green by
// the finished seed's historyId, and red where a machine was slow (2.369.469's own public run). The total is the whole mailbox's: no label here
globalThis.__paged = true;
const dir4 = fs.mkdtempSync(path.join(os.tmpdir(), 'gmail-cp-')), stateAt4 = () => { try { return JSON.parse(fs.readFileSync(path.join(dir4, '.vibespace-gmail-state.json'), 'utf-8')); } catch { return {}; } };
phase = 'seed';
let letPage2; page2 = new Promise((r) => { letPage2 = r; });
const w4 = gs.start({ ...cfg, id: 'mnt-cp', dir: dir4, groupBy: 'none', labelIds: '' });
// let it fetch page 1 then stop
for (let i = 0; i < 400 && !stateAt4().seedOldestMs; i++) await new Promise((r) => setTimeout(r, 25));
gs.stop('mnt-cp'); letPage2();
await new Promise((r) => setTimeout(r, 50));
const stateAfterP1 = stateAt4(), first4 = fs.readdirSync(dir4).filter((f) => f.endsWith('.eml'));
check('it stands after page 1: one message of two is there, and the seed is not done', first4.length === 1 && !stateAfterP1.historyId, JSON.stringify({ first4, stateAfterP1 }));
check('checkpoint persists a DATE cursor (seedOldestMs) after page 1', stateAfterP1.seedOldestMs === 1783900100000, JSON.stringify(stateAfterP1));
check('seed captured a determinate total from profile.messagesTotal', stateAfterP1.seedTotal === 2, JSON.stringify(stateAfterP1));
check('seed-start historyId anchored', stateAfterP1.seedHistoryId === '1000', JSON.stringify(stateAfterP1));
// restart → should resume, end with BOTH messages, no duplicates
const w4b = gs.start({ ...cfg, id: 'mnt-cp', dir: dir4, groupBy: 'none', labelIds: '' });
for (let i = 0; i < 100 && w4b.state !== 'idle'; i++) await new Promise((r) => setTimeout(r, 40));
const cpFiles = fs.readdirSync(dir4).filter((f) => f.endsWith('.eml'));
const cpIds = cpFiles.map((f) => (f.match(/_([^_]+)\.eml$/) || [])[1]);
check('resume completes seed — page-1 + page-2 present, no duplicates', gateOf(cpIds.includes('m1aaaa11')) && gateOf(cpIds.includes('m2bbbb22')) && new Set(cpIds).size === cpIds.length, cpFiles.join(','));
const finalState = JSON.parse(fs.readFileSync(path.join(dir4, '.vibespace-gmail-state.json'), 'utf-8'));
check('seed done → historyId set, seed cursor cleared', !!finalState.historyId && !finalState.seedPageToken);

gs.stop('mnt-cp');
fs.rmSync(dir4, { recursive: true, force: true });
globalThis.__paged = false;

gs.stop('mnt-test');
srv.close();
fs.rmSync(dir, { recursive: true, force: true });
fs.rmSync(tmpMod, { force: true });
console.log(failed ? `\n${failed} FAILED` : '\nall green');
process.exit(failed ? 1 : 0);
