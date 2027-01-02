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
import { codexWorlds, codexRecords, stretched } from './lib/codex-worlds.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), HOME = scratchDir('card-whole');
process.env.HOME = HOME; delete process.env.CODEX_HOME;   // BEFORE the product loads: its sessions are this scratch HOME's
const { S, store, today, WORLDS } = codexWorlds({ REPO, HOME, require }), { DatabaseSync } = require('node:sqlite'), MC = mutantCopies('card-whole', REPO), open = (f) => { const db = new DatabaseSync(f); db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = OFF'); return db; }, { record, readAgain } = codexRecords({ REPO, HOME, require, MC, open });
const N = require(path.join(REPO, 'src/normalizers.js'));
const list = (conv, more = {}) => { const mm = N.createMessageManager('codex', 'v', { threadId: conv }); mm.convertHistory(today(conv, more)); return mm.messages; }, filesOf = async (conv, more = {}) => (await S.codexRecordFiles(conv, more.forkedFrom || [])).files;
/** the same conversation, every answer of a tool's a long one · or what each was handed, and its answer short */
const byLine = (text, fn) => text.split('\n').map((l) => { let r = null; try { r = JSON.parse(l); } catch { return l; } const [x] = fn([r]); return x === r ? l : JSON.stringify(x); }).join('\n'), long = (text, n = 3000, side = 'out') => byLine(text, (r) => stretched(r, (_, s) => (s === side ? n : 0)));
const each = async (w, conv, more = {}, n = 50, CW) => readAgain(w, { files: await filesOf(conv, more), conv, list: list(conv, more), n, ...(CW ? { CW } : {}) });

console.log('① EACH CARD THAT WAS CUT');
{
  const out = []; for (const [what, files, asked] of WORLDS) { const its = Object.fromEntries(Object.entries(files).map(([n, t]) => [n, long(t)])); await store(its); for (const [conv, more = {}] of asked) for (const how of [{}, { most: 1 }]) for (const n of how.most || out.length % 3 ? [50] : [50, 1]) { const w = record(conv, how), r = await S.codexRecordFiles(conv, more.forkedFrom || []); if (r.no) continue; await w.make(r.files, { gap: r.gap || null }); const x = await each(w, conv, more, n); out.push({ what, cut: x.cut, off: x.off.slice(0, 3) }); } }
  const wrong = out.filter((x) => x.off.length); ok(!wrong.length && out.reduce((n, x) => n + x.cut, 0) > 200, `${out.length} records of ${WORLDS.length} worlds, ${out.reduce((n, x) => n + x.cut, 0)} cards that were cut: each is had whole, as a window draws it`, wrong);
}
{
  const B = idOf(60), all = long(textOf(talk({ id: B, turns: 60 })), 20000), lines = all.trimEnd().split('\n'), half = lines.slice(0, Math.floor(lines.length / 2)).join('\n') + '\n'; await store({ [nameOf(B)]: half }); const w = record(B, { most: 400_000 }); await w.make((await S.codexRecordFiles(B)).files); await store({ [nameOf(B)]: all }); await w.make((await S.codexRecordFiles(B)).files); const x = await each(w, B), alone = await each(w, B, {}, 1), parts = w.ask((db) => Number(db.prepare('SELECT COUNT(*) AS n FROM part').get().n));
  ok(x.cut > 100 && alone.cut === x.cut && !x.off.length && !alone.off.length && parts > 5 && x.read < all.length / 2 && alone.read < all.length / 3, 'a long one, which went on: the same, and not much more than the stretch around them is read: a third of the file at the most for one', { cut: x.cut, alone: alone.read, off: x.off.slice(0, 3), parts, read: x.read, size: all.length });
}
{
  // what a tool was handed is long, its answer is short and comes two turns later, behind the next place: the first stretch has the card while it still runs
  const P = idOf(61), text = long(textOf(talk({ id: P, turns: 40 })), 9000, 'in'); await store({ [nameOf(P)]: text }); const w = record(P, { most: 1 }); await w.make(await filesOf(P)); const x = await each(w, P, {}, 1);
  const OLD = MC.load('src/card-whole.js', anchored(fs.readFileSync(path.join(REPO, 'src/card-whole.js'), 'utf8'), ' && FORM.sideOf(k.body) === want.kept', '', 'by what it was cut of alone'), 'by what it was cut of alone'), red = await each(w, P, {}, 1, OLD);
  ok(x.cut > 100 && !x.off.length, `${x.cut} long commands with short answers, some of them turns later: each card is had with its answer`, x.off.slice(0, 4)); ok(red.off.length > 0 && red.off.every(([, why]) => why === 'another one'), 'RED (known by what it was cut of alone, as handed in first): a card whose answer came later is had as one that still runs', red.off.slice(0, 4));
}
report();
