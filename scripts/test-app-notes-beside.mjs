#!/usr/bin/env node
// test-app-notes-beside — row B-e5ba, cure 2 (主开发 r18781), lane hub-loop-stalls: AN APP'S NOTIFICATIONS ARE LOOKED AT BESIDE THE LOOP.
// The hub looks every five seconds, for each running desktop app, whether the app's notifications file has grown (src/desktop-serve.js drainNotes). That look stood on the
// hub's own thread: with the drive of the data folder away it held every page, and nobody had pressed anything.
//   ① the look and the read ask no disk on the loop; what is new is announced once, what was there before a restart never; RED CONTROL: a copy that asks on the loop
//   ② the drive does not answer: one look is out, whatever is asked meanwhile; the window's own ask is answered within its bound with what is known; once the drive is back
//     every notice comes, once, in its order
//   ③ an app that says a last word and ends while its look is out: that word is told all the same, once, and nothing of the app is kept or watched any more
// The machine half is the real one, with no display and no app of its own: a made-up record, a file in a scratch folder, and a disk in the leg's hand.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { diskAnswered, untilFact } from './lib/disk-answers.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), ROOT = scratchDir('app-notes'), FILE = 'src/desktop-serve.js';
const DS = require(path.join(REPO, FILE)), D = require(path.join(REPO, 'src/desktop-display.js'));
const J = JSON.stringify, gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };

// ── THE DISK, in the leg's hand: a look at a notifications file off the loop waits while `held`, and every call on the loop that names one is written down ──
const raw = { stat: fs.promises.stat }, disk = { held: null, asked: 0, loop: [], mine: false };   // `mine`: the suite itself writes (an app does, in another process)
fs.promises.stat = async function (p, ...a) { if (String(p).endsWith('notify.jsonl')) { disk.asked++; if (disk.held) await disk.held.p; } return raw.stat.call(this, p, ...a); };
const was = {};
for (const n of Object.keys(fs)) if (n.endsWith('Sync') && typeof fs[n] === 'function') { was[n] = fs[n]; fs[n] = Object.assign(function (...a) { if (!disk.mine && a.some((x) => String(x).endsWith('notify.jsonl'))) disk.loop.push(n); return was[n].apply(fs, a); }, was[n]); }

const env = () => ({ PATH: process.env.PATH, HOME: ROOT }), log = { log() { }, warn() { }, error() { } };
const display = { ...D, xFilesRoot: ROOT, hostFacts: async () => ({ hostId: null, bins: {}, xpra: null, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }) };
let worlds = 0;
/** one machine half with one app whose notifications are on; `was`: what stood in its file before this life of the hub */
function world(mod = DS, before = []) {
  const said = [], ds = mod.install({ dataDir: path.join(ROOT, 'w' + (++worlds)), env, display, registryRows: [], log, now: () => Date.now(), tickMs: 3600e3, apps: { catalogRows: () => [], refreshCatalog: async () => { }, witnessRows: () => [] }, hooks: { onNotify: (rec, note) => said.push(note.nid) } });
  const id = 'da-made-up-' + worlds, dir = path.join(ds.logRoot, id, 'portal'), file = path.join(dir, 'notify.jsonl'); fs.mkdirSync(dir, { recursive: true });
  const add = (...nids) => { disk.mine = true; try { was.appendFileSync.call(fs, file, nids.map((nid) => J({ nid, app: 'Made-up', summary: `notice ${nid}`, at: nid }) + '\n').join('')); } finally { disk.mine = false; } };
  if (before.length) add(...before);
  ds._store().apps[id] = { id, notify: 'on' };
  return { ds, id, add, said, ask: async () => { const v = ds.notifications(id), r = await v; return r.notes.map((x) => x.nid).join(); }, end: () => { try { ds.shutdown(); } catch { /* nothing of it runs */ } } };
}

console.log('① THE LOOK STANDS BESIDE THE LOOP');
const first = async (mod) => {
  const w = world(mod, [1, 2]); disk.loop.length = 0;
  try {
    const a = await w.ask(), quiet = w.said.join(); w.add(3); const b = await w.ask(); await diskAnswered(); const c = await w.ask(); await diskAnswered();
    return { a, quiet, b, c, said: w.said.join(), loop: disk.loop.slice() };
  } finally { w.end(); }
};
{
  const r = await first(DS);
  ok(r.a === '1,2' && r.quiet === '' && r.b === '1,2,3' && r.c === '1,2,3' && r.said === '3', 'what stood in the file before is shown and not announced; a new notice is shown and announced once', r);
  ok(r.loop.length === 0, 'and no call that names the file stood on the loop', r.loop);
  const LOOK = '    try { size = (await fs.promises.stat(file)).size; } catch { return; }\n';
  const red = await first(mutantCopies('app-notes', REPO).load(FILE, anchored(fs.readFileSync(path.join(REPO, FILE), 'utf8'), LOOK, '    try { size = fs.statSync(file).size; } catch { return; }\n', 'the look on the loop'), 'on-the-loop'));
  ok(red.c === '1,2,3' && red.loop.length >= 3 && red.loop.every((n) => n === 'statSync'), 'RED CONTROL: a copy that asks on the loop shows the same, and each of its looks is counted there', red);
}

console.log('② THE DRIVE DOES NOT ANSWER');
{
  const w = world(DS, [1]);
  try {
    const known = await w.ask(); await diskAnswered();
    disk.held = gate(); disk.asked = 0; w.add(2, 3);
    const t0 = performance.now(), asks = await Promise.all([w.ask(), w.ask(), w.ask()]), took = performance.now() - t0, out = disk.asked;
    ok(known === '1' && asks.every((x) => x === '1') && w.said.length === 0, 'asked three times while the drive is away: each is answered with the notice that is known, and nothing is announced', { known, asks, said: w.said });
    ok(out === 1, 'and one look is out at the drive, whatever was asked', out);
    ok(took >= 900, 'they waited for the look until their bound, no less', Math.round(took));
    const h = disk.held; disk.held = null; h.open(); await untilFact(() => w.said.length === 2, 'the two notices'); await diskAnswered(); const back = await w.ask();
    ok(back === '1,2,3' && w.said.join() === '2,3', 'the drive answers again: both notices come, each once, in their order', { back, said: w.said });
  } finally { if (disk.held) { disk.held.open(); disk.held = null; } w.end(); }
}

console.log('③ ITS APP ENDED WHILE THE LOOK WAS OUT');
{
  const w = world(DS, [1]);
  try {
    await w.ask(); await diskAnswered();
    disk.held = gate(); w.add(2); const p = w.ask(); await untilFact(() => disk.asked > 0, 'the look');
    w.ds._store().apps[w.id].notify = 'off'; w.ds._endNotes(w.id);
    const h = disk.held; disk.held = null; h.open(); await p; await diskAnswered();
    ok(w.said.join() === '2' && (await w.ask()) === '', 'what it said last is told, once, and nothing of its notices is kept', w.said);
  } finally { if (disk.held) { disk.held.open(); disk.held = null; } w.end(); }
}

fs.promises.stat = raw.stat; for (const n of Object.keys(was)) fs[n] = was[n];
report();
