#!/usr/bin/env node
// test-card-whole.mjs — FAST (in-process, node:sqlite over scratch files; no program, no hub): A CARD OF A RECORD, READ AGAIN WHOLE (src/card-whole.js; src/record-form.js `part`; src/record-reader.js `wantsOf`; row B-333c).
//   ① over the made-up and the real conversations with Codex: the cards of a page that were cut are had whole, as a window draws them, however the record was made; and not more than the stretch around them is read
//   ② what cannot be had: a file that is another one by now, one that is gone: no other card in its place
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk, textOf, nameOf, idOf } from './lib/codex-talk.mjs';
import { codexWorlds, codexRecords } from './lib/codex-worlds.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), HOME = scratchDir('card-whole');
process.env.HOME = HOME; delete process.env.CODEX_HOME;   // BEFORE the product loads: its sessions are this scratch HOME's
const { S, store, today, WORLDS } = codexWorlds({ REPO, HOME, require }), { DatabaseSync } = require('node:sqlite'), MC = mutantCopies('card-whole', REPO), open = (f) => { const db = new DatabaseSync(f); db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = OFF'); return db; }, { record } = codexRecords({ REPO, HOME, require, MC, open });
const CW = require(path.join(REPO, 'src/card-whole.js')), R = require(path.join(REPO, 'src/record-reader.js')), N = require(path.join(REPO, 'src/normalizers.js')), FILE = require(path.join(REPO, 'src/record-file.js')), face = (c) => JSON.stringify([c.role, c.toolName || null, c.content, c.toolStatus || null]);
/** the same conversation, every answer of a tool's a long one */
const long = (text, n = 3000) => text.split('\n').map((l, i) => { let r = null; try { r = JSON.parse(l); } catch { return l; } const p = r.payload || {}; if (p.type === 'function_call_output' && typeof p.output === 'string') p.output += `\n${`and ${i} more, `.repeat(Math.ceil(n / 12))}`; else if (p.type === 'item_completed' && p.item && typeof p.item.aggregated_output === 'string') p.item.aggregated_output += `\n${`and ${i} more, `.repeat(Math.ceil(n / 12))}`; else return l; return JSON.stringify(r); }).join('\n');
/** the cards of a record, `n` at a time as a page has them, those that were cut read again → { cut: how many, off: those that came otherwise, read: the most bytes that one page took } */
async function each(w, conv, more = {}, n = 50) {
  const files = (await S.codexRecordFiles(conv, more.forkedFrom || [])).files, mm = N.createMessageManager('codex', 'v', { threadId: conv }); mm.convertHistory(today(conv, more)); const by = new Map(mm.messages.map((c) => [c.id, c])), off = [], all = w.rows().length; let read = 0, cut = 0; const at = FILE.at;
  for (let o = 0; o < all; o += n) {
    const a = w.ask((db) => R.page(db, { sessionId: 'v', offset: o, limit: n, whole: true })), q = a.whole; if (!q) { if (a.messages.some((m) => m.cut)) off.push([o, 'not asked']); continue; }
    let took = 0; FILE.at = (fd, x, len) => { took += len; return at(fd, x, len); }; let r; try { r = await CW.wholeOf({ by: 'rollout', files, conv, ...q }); } finally { FILE.at = at; } read = Math.max(read, took); cut += q.at.length;
    q.at.forEach((i, k) => { const c = r.cards && r.cards[k], m = a.messages[i]; if (!c || face(c) !== face(by.get(m.id))) off.push([m.id, r.no || (c ? 'another one' : 'none')]); });
  }
  return { cut, off, read };
}

console.log('① EACH CARD THAT WAS CUT');
{
  const out = []; for (const [what, files, asked] of WORLDS) { const its = Object.fromEntries(Object.entries(files).map(([n, t]) => [n, long(t)])); await store(its); for (const [conv, more = {}] of asked) for (const how of [{}, { most: 1 }]) for (const n of how.most || out.length % 3 ? [50] : [50, 1]) { const w = record(conv, how), r = await S.codexRecordFiles(conv, more.forkedFrom || []); if (r.no) continue; await w.make(r.files, { gap: r.gap || null }); const x = await each(w, conv, more, n); out.push({ what, cut: x.cut, off: x.off.slice(0, 3) }); } }
  const wrong = out.filter((x) => x.off.length); ok(!wrong.length && out.reduce((n, x) => n + x.cut, 0) > 200, `${out.length} records of ${WORLDS.length} worlds, ${out.reduce((n, x) => n + x.cut, 0)} cards that were cut: each is had whole, as a window draws it`, wrong);
}
{
  const B = idOf(60), all = long(textOf(talk({ id: B, turns: 60 })), 20000), lines = all.trimEnd().split('\n'), half = lines.slice(0, Math.floor(lines.length / 2)).join('\n') + '\n'; await store({ [nameOf(B)]: half }); const w = record(B, { most: 400_000 }); await w.make((await S.codexRecordFiles(B)).files); await store({ [nameOf(B)]: all }); await w.make((await S.codexRecordFiles(B)).files); const x = await each(w, B), alone = await each(w, B, {}, 1), parts = w.ask((db) => Number(db.prepare('SELECT COUNT(*) AS n FROM part').get().n));
  ok(x.cut > 100 && alone.cut === x.cut && !x.off.length && !alone.off.length && parts > 5 && x.read < all.length / 2 && alone.read < all.length / 3, 'a long one, which went on: the same, and not much more than the stretch around them is read: a third of the file at the most for one', { cut: x.cut, alone: alone.read, off: x.off.slice(0, 3), parts, read: x.read, size: all.length });
}
report();
