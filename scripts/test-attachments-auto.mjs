#!/usr/bin/env node
// test-attachments-auto — A CHANNEL MESSAGE's ATTACHMENTS FETCHED BY THEMSELVES (row B-5ab4 step 3 part B, UNIT 2 — lane bl-vault,
// 主开发 r6653 / r6655; the plan: lane nl-mounts' read.md items 2, 4, 7, 8, 9; the rulings r6592 F1, F2, A1–A9). FAST, in-process.
//   ① the size's STEPS (r6655): one choice row Off … No limit; the stored value a number of MB with ONE value for no limit
//   ② the VERDICT for one file: off / kept / gone / removed / over / wait / fetch — and its bound (an unstated size cut at it)
//   ③ THE FINDS never paid twice (A3): a remembered over-size, gone or removed is never fetched by itself again; a RAISE re-opens
//      only over-size
//   ④ THE QUEUE's OVERFLOW (r6655): nothing the door was handed is silently never fetched — the dropped owe the keep pass again
// Run: node scripts/test-attachments-auto.mjs
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';   // FIRST after node's own (§113); anchored(): the reds' edits, by their anchor
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let passed = 0, failed = 0;
const ok = (c, name, detail) => { if (typeof name !== 'string') throw new TypeError('a leg\'s name is not a string — its arguments are swapped (test-ci-gate-tiers §7b)'); if (c) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail === undefined ? '' : ' — ' + JSON.stringify(detail).slice(0, 600)}`); } };
const A = require(path.join(REPO, 'src/attachment-auto.js'));
const SRC = require('node:fs').readFileSync(path.join(REPO, 'src/attachment-auto.js'), 'utf8');
const MUT = mutantCopies('attachments-auto', REPO);
const MB = 1024 * 1024;

console.log('① the size\'s steps (r6655)');
{
  ok(JSON.stringify(A.AUTO_STEPS) === JSON.stringify([0, 50, 100, 200, 500, 1024, 2048, 5120, 10240, -1]) && A.AUTO_DEFAULT === 200 && A.NO_LIMIT === -1,
    'ONE choice row: Off, 50 MB, 100 MB, 200 MB (the default), 500 MB, 1 GB, 2 GB, 5 GB, 10 GB, No limit — the stored value MB, -1 the one value for «no limit»', A.AUTO_STEPS);
  ok(A.boundOf(200) === 200 * MB && A.boundOf(-1) === Infinity && A.boundOf(0) === 0 && A.boundOf('garbage') === 200 * MB && A.boundOf(137) === 137 * MB,
    'the bound: MB × 2^20; «no limit» Infinity (only the disk\'s floor stops it); Off 0; a stored number no step names still works as itself; garbage reads the default');
  ok(A.isRaise(200, 500) && A.isRaise(0, 50) && A.isRaise(10240, -1) && !A.isRaise(500, 200) && !A.isRaise(-1, 10240) && !A.isRaise(200, 200), 'a RAISE (it starts the keep pass, F2): a larger size, Off → any, any → no limit; a lowering or the same is none');
}

console.log('② the verdict for one file');
{
  const V = (o, s = 200) => A.verdictOf(o, s);
  ok(V({ stated: 10 * MB }).v === 'fetch' && V({ stated: 10 * MB }).bound === 200 * MB, 'a stated size under the size: fetched by itself, the stream bound at the size');
  const w = V({ stated: 300 * MB });
  ok(w.v === 'wait' && w.find && w.find.over.by === 'length' && w.find.over.bytes === 300 * MB && w.find.over.size === 200 * MB, 'a stated size OVER the size: not fetched — marked over by its length; fetched when a person opens it', w);
  ok(V({ stated: null }).v === 'fetch' && V({ stated: null }).bound === 200 * MB && V({}).v === 'fetch', 'an UNSTATED size (every Lark file, A7): fetched by itself, its stream cut at the size');
  ok(V({ stated: 50 * MB * 1000 }, -1).v === 'fetch' && V({ stated: 50 * MB * 1000 }, -1).bound === Infinity, '«no limit»: anything is fetched by itself — only the disk\'s floor stops it');
  ok(V({ stated: 1 }, 0).v === 'off', 'Off: nothing by itself');
  ok(V({ stated: 1, record: { kept: { bytes: 1 } } }).v === 'kept', 'kept: its bytes are on disk — nothing again');
  const R = MUT.load('src/attachment-auto.js', anchored(SRC, "  if (stated != null && stated !== '' && Number.isFinite(s) && s > bound) return", '  if (false) return', 'the stated size not judged'), 'stated');
  ok(R.verdictOf({ stated: 300 * MB }, 200).v === 'fetch', 'RED (the release\'s road: nothing judged by size): a 300 MB file would be fetched by itself under a 200 MB setting');
}

console.log('③ the finds, never paid twice (A3)');
{
  const V = (record, s = 200, stated = 10 * MB) => A.verdictOf({ stated, record }, s).v;
  ok(V({ gone: { status: 404 } }) === 'gone' && V({ removed: { by: 'limit' } }) === 'removed' && V({ over: { by: 'cut', bytes: 201 * MB, size: 200 * MB } }, 200, null) === 'over',
    'a remembered find — no longer served, removed by the person\'s own limit, found over the size — is never fetched by itself again');
  ok(V({ over: { by: 'cut', bytes: 201 * MB, size: 200 * MB } }, 500, null) === 'fetch' && V({ gone: { status: 404 } }, 500) === 'gone' && V({ removed: { by: 'limit' } }, -1) === 'removed',
    'a RAISE of the size re-opens ONLY the over-size find (gone and removed stay remembered)');
  const c = A.cutFind(200 * MB, 200 * MB + 1, 7), g = A.goneFind(410, 8);
  ok(c.over.by === 'cut' && c.over.size === 200 * MB && c.over.at === 7 && g.gone.status === 410 && A.isGoneAnswer({ status: 404 }) && A.isGoneAnswer({ status: 410 }) && A.isGoneAnswer({ code: 'gone' }) && !A.isGoneAnswer({ status: 500 }),
    'the finds unit 2 writes on unit 1\'s record (files.mark): over by the cut, gone by the vendor\'s 404 / 410 / own code — a 500 is no find');
  const R = MUT.load('src/attachment-auto.js', anchored(SRC, "  if (r.gone) return { v: 'gone' };\n", '', 'the gone find unread'), 'gone');
  ok(R.verdictOf({ stated: 1, record: { gone: { status: 404 } } }, 200).v === 'fetch', 'RED: a find not read back — the vendor would be asked again for a file it no longer serves');
}

console.log('④ the queue\'s overflow (r6655)');
{
  const e = (i, at) => ({ account: 'a', conv: 'c', msg: 'm' + i, att: 'f', msgAt: at });
  const r1 = A.enqueue([], [e(1, 100), e(2, 200), e(1, 100)], 5);
  ok(r1.queue.length === 2 && r1.added === 2 && r1.dropped === 0 && r1.owedFrom === undefined, 'the same file is queued once; nothing dropped owes nothing');
  const r2 = A.enqueue(r1.queue, [e(3, 300), e(4, 400), e(5, 500), e(6, 600)], 4);
  ok(r2.queue.length === 4 && r2.dropped === 2 && r2.owedFrom === 200 && r2.queue[0].msg === 'm3', 'past the bound the OLDEST are dropped — and the keep pass is owed again from the newest dropped message\'s time (the pass walks newest first: it meets them again)', r2);
  let st = A.owe({}, 200); st = A.owe(st, 150); ok(st.owed && st.from === 200 && !st.done, 'two owed starts keep the NEWER one, so no stretch is skipped');
  ok(A.owe({ owed: true, from: 100 }, null).from === null && A.finish(st).owed === false && A.step(st, 120).from === 120, 'owed from the newest (null) wins; a pass steps older; a finished pass owes nothing');
  // the leg r6655 asks: a walk hands the door more than the bound — every file under the size is fetched in the end
  const handed = Array.from({ length: 50 }, (_, i) => e(i, 1000 + i));
  let q = [], keep = {}, fetched = new Set();
  const r = A.enqueue(q, handed, 10); q = r.queue; if (r.dropped) keep = A.owe(keep, r.owedFrom);
  for (const x of q) fetched.add(x.msg);   // the queue's own files fetched
  if (keep.owed) for (const x of handed.filter((h) => keep.from === null || h.msgAt <= keep.from).sort((a, b) => b.msgAt - a.msgAt)) fetched.add(x.msg);   // the owed keep pass, newest first from its cursor
  ok(r.dropped === 40 && fetched.size === 50, 'r6655\'s leg: a walk hands the door MORE than its bound — the overflow owes the keep pass, and every file under the size is fetched in the end', { dropped: r.dropped, fetched: fetched.size });
  const R = MUT.load('src/attachment-auto.js', anchored(SRC, "owedFrom: gone.length ? (times.length ? Math.max(...times) : null) : undefined", 'owedFrom: undefined', 'the overflow owes nothing'), 'owe');
  const rr = R.enqueue([], handed, 10);
  ok(rr.owedFrom === undefined && rr.dropped === 40, 'RED: an overflow that owes nothing — forty files handed to the door would never be fetched (the keep pass runs only at the update and at a raise)');
}

console.log('⑤ the settings row (r6655): the steps as one choice row, the stored value MB');
{
  const { SETTINGS_SCHEMA } = await import(pathToFileURL(path.join(REPO, 'src/lib/settings-schema.js')).href);
  const row = SETTINGS_SCHEMA['channels.attachmentAutoMB'] || {};
  const vals = (row.options || []).map((o) => o.value);
  ok(row.type === 'enum' && row.numeric === true && row.default === A.AUTO_DEFAULT && JSON.stringify(vals) === JSON.stringify(A.AUTO_STEPS) && /No limit/.test(String((row.options || []).slice(-1)[0] && row.options.slice(-1)[0].label)),
    'ONE choice row, its steps the module\'s own (Off … No limit by its name), numeric (stored as a number of MB), default 200', vals);
  const H = require(path.join(REPO, 'src/settings-held-strict.js'));
  const strict = H.STRICT_WHILE_HELD && H.STRICT_WHILE_HELD['channels.attachmentAutoMB'];
  ok(!!strict && strict.kind === 'vendor' && strict.strict === 0, 'while the settings are held (B-225b): its strict side is Off — nothing is fetched by itself (a vendor call)', strict);
  const E = require('node:fs').readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  ok(/'channels\.attachmentAutoMB': \{ dflt: 200, min: -1, max: 1048576 \}/.test(E), 'the engine\'s bound: default 200, -1 (no limit) its lowest value, 1 TB its highest');
  const UI = require('node:fs').readFileSync(path.join(REPO, 'src/lib/settings-ui.js'), 'utf8');
  ok(/this\.settings\.set\(path, schema\.numeric \? Number\(select\.value\) : select\.value\)/.test(UI), 'the settings window stores a numeric choice as a NUMBER (a later step added changes no stored value)');
}

console.log(failed ? `\nFAILED (${passed} passed, ${failed} failed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
