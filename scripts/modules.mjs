// scripts/modules.mjs — THE ONE TABLE OF WHICH FILE BELONGS TO WHICH MODULE, and which module may know which.
//
//   import { moduleOf, sideOf, MODULES } from './modules.mjs';
//   moduleOf('src/server/browser-keeper.js')  → 'browsers'        null = nobody has said (never a guess: the caller decides)
//   sideOf('src/server/browser-keeper.js')    → 'hub' | 'page' | 'device' | 'program'
//   node scripts/modules.mjs src/server/x.js …                    the same from a shell
//
// THE TABLE IS ONE SMALL FILE A MODULE: scripts/modules/<module>.txt, so two people who add a file to two modules never meet.
// A line of it is one of:
//   browser-*                 every file whose name begins with «browser-» (or is «browser»); folders and «vibespace-» do not count
//   src/channels/             every file under that folder
//   src/server/x.js           that one file
//   src/a.js > src/b.js       a load of this module that stands in a circle or runs upwards: the debt list of scripts/module-loads.mjs.
//   src/a.js > child_process  the same list: this file starts processes by itself (child_process, node-pty), which shall become the device's work
//   src/a.js > ?path          the same list: it loads something that its text does not say
//                             IT ONLY GETS SHORTER
//   src/a.js = local 5 line 2 what this file held of it on the day it was counted (scripts/module-counts.mjs); it may hold fewer, never more
//   src/a.js + local 1: why   one more «is it this machine?» than that, and in a sentence why it has to be asked there (local alone; each release tells how many)
//   door: src/x-door.js       the one file of this module that others load. With it the module is held to two more counts (there, hushed)
//   src/new.js < src/old.js   the file was renamed, or this part was taken out of it. The old lines of src/old.js hold for src/new.js, each line for ONE
//                             load, and only once that load is gone from where it stood; and its module, where the new name says none of its own
// A single file wins over a folder, a folder over a word, a longer word over a shorter one.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'modules');

/** TOP FIRST: a module may load what stands below it, never what stands above it. Four layers: the gate and the wiring · what does the work ·
 *  what all of them ask and what calls nobody back · the ground (shell and chat: the page's, and what the hub shares with it). */
export const MODULES = Object.freeze(['hub',
  'channels', 'jobs', 'browsers', 'desktops', 'plugins', 'teams', 'messages', 'runs',
  'accounts', 'records', 'files', 'mounts', 'machines', 'harnesses',
  'vault', 'base', 'shell', 'chat']);

export const isPage = (f) => f.startsWith('src/lib/') || f.startsWith('public/') || /^src\/(client|[a-z-]+-entry)\.js$/.test(f);
export const sideOf = (f) => (isPage(f) ? 'page' : f.startsWith('src/agentd/') ? 'device' : f.startsWith('data/bin/') ? 'program' : 'hub');
const nameOf = (f) => f.split('/').pop().replace(/\.[a-z]+$/, '').replace(/^vibespace-/, '');

/** One module's text → its lines by kind. */
export function parse(text) {
  const t = { words: [], folders: [], files: [], loads: [], moved: [], counts: [], grants: [], doors: [], odd: [] };
  for (const raw of String(text).split('\n')) {
    const l = raw.trim(); if (!l || l.startsWith('#')) continue;
    const two = /^(\S+) ([<>]) (\S+)$/.exec(l), held = /^(\S+) =((?: [a-z]+ \d+)+)$/.exec(l), door = /^door: (\S+)$/.exec(l);
    const more = /^(\S+) \+ local ([1-9]\d*): (\S.{19,})$/.exec(l);
    if (more) t.grants.push([more[1], +more[2], more[3], l]);
    else if (held) t.counts.push([held[1], Object.fromEntries([...held[2].matchAll(/([a-z]+) (\d+)/g)].map((m) => [m[1], +m[2]])), l]);
    else if (door) t.doors.push(door[1]);
    else if (two) (two[2] === '>' ? t.loads : t.moved).push([two[1], two[3]]);
    else if (/^[^\s/]+-\*$/.test(l)) t.words.push(l.slice(0, -2));
    else if (/^\S+\/$/.test(l)) t.folders.push(l);
    else if (/^\S+$/.test(l)) t.files.push(l);
    else t.odd.push(l);
  }
  return t;
}

/** The whole table. `dir`: another folder of the same shape (a suite's planted one). `twice`: what two modules both claim. */
export function readTable(dir = DIR) {
  const words = new Map(), folders = new Map(), files = new Map(), loads = new Map(), moved = new Map(), counts = new Map(), grants = [], doors = new Map(), twice = [], odd = [];
  const put = (map, k, m) => { if (map.has(k)) twice.push(`${k}: ${map.get(k)} and ${m}`); else map.set(k, m); };
  for (const m of MODULES) {
    const t = parse(fs.readFileSync(path.join(dir, `${m}.txt`), 'utf8'));
    for (const w of t.words) put(words, w, m); for (const d of t.folders) put(folders, d, m); for (const f of t.files) put(files, f, m);
    for (const [a, b] of t.loads) put(loads, `${a} > ${b}`, m); for (const [a, b] of t.moved) put(moved, a, b);
    for (const [f, n, line] of t.counts) put(counts, f, { n, line, m }); for (const [file, n, why, line] of t.grants) grants.push({ file, n, why, line, m }); for (const f of t.doors) { if (doors.has(m)) twice.push(`${m} has two doors: ${doors.get(m)} and ${f}`); doors.set(m, f); }
    for (const l of t.odd) odd.push(`${m}.txt: ${l}`);
  }
  const moduleOf = (f, seen = []) => {
    if (files.has(f)) return files.get(f);
    if (!/^(src\/|server\.js$|data\/bin\/)/.test(f) || (/\.[a-z]+$/.test(f) && !/\.(js|mjs|cjs)$/.test(f))) return null;   // a picture, a sheet, a helper in another language: only by its own line
    const under = [...folders.keys()].filter((d) => f.startsWith(d)).sort((a, b) => b.length - a.length)[0]; if (under) return folders.get(under);
    const w = nameOf(f).split('-'); for (let i = w.length; i > 0; i--) { const m = words.get(w.slice(0, i).join('-')); if (m) return m; }
    return moved.has(f) && !seen.includes(f) ? moduleOf(moved.get(f), [...seen, f]) : null;   // of no module by its own name: of the one it came from
  };
  return { words, folders, files, loads, moved, counts, grants, doors, twice, odd, moduleOf, dir };
}

let table = null;
export const moduleOf = (f) => (table ??= readTable()).moduleOf(f);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) for (const f of process.argv.slice(2)) console.log(`${f}\t${moduleOf(f) ?? 'nobody has said'}\t${sideOf(f)}`);
