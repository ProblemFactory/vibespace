// scripts/module-loads.mjs — THE HUB'S FILES LOAD EACH OTHER DOWNWARDS ONLY, AND NEVER IN A CIRCLE; today's exceptions only get fewer.
//
//   node scripts/module-loads.mjs            this tree, in about two seconds: what is wrong and what to do (test-architecture §117 asks the same)
//   node scripts/module-loads.mjs --lower    takes the lines out of scripts/modules/*.txt whose load or file is gone. It never adds one
//   node scripts/module-loads.mjs --left     what is left: the largest circle, the listed loads of each module, the lines a cut has set free
//   … --root=<dir>                           another checkout, read with its own table (or with this one's: --table=<dir>)
//
// Why: from 2026-12-25 to 2027-01-01 the largest circle of the hub grew from 40 files to 71, each step a small load inside a function that
// nobody saw. A change of one file of a circle can reach all of it. So a LOAD here is every literal relative require, require.resolve, import and
// import(), wherever it stands: a load inside a function counts like one at the top (at the top the hub has no circle at all).
//
// THE RULES, each judged by NAME and never by a number, so that two branches that both got better stay right when they are joined:
//   upwards   a load from a module into one that stands above it (MODULES in scripts/modules.mjs, top first) and is not on the list
//   circle    a load between two files of ONE module that closes a circle inside that module and is not on the list
//             These two are every circle there can be: one that leaves its module has to come back up somewhere, and that load is the fault. A load
//             that runs downwards is never one, even where an OLD listed load makes a circle of it: who wrote it could not cure that
//   gone      a line of the list whose load is no longer in the code, or a line of the table whose file is gone: whoever took it out takes the line out
//   added     a line of the list that was not there on the day it was founded (scripts/modules/founded.txt): the list takes no new line
//   homeless  a product file of the hub that no module claims
//   starts    a file of the hub that loads child_process or node-pty and is not on the list: who starts a program is the device's side (the person's word
//             of 2027-01-01, hub and device apart). By file; each single place that starts one is a row of test-architecture §94
// A line whose load still stands but is neither any more («set free» by somebody's cut, or by a file that changed its module) is no fault: a NEW load
// that closed a circle over it would be off the list itself. --left names them, --lower --free takes them out.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gitEnvFrom } from './git-env.mjs';
import { MODULES, isPage, sideOf, readTable } from './modules.mjs';

const acorn = createRequire(import.meta.url)('acorn');
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pos = new Map(MODULES.map((m, i) => [m, i]));
const key = (a, b) => `${a} > ${b}`;
const mark = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);
const short = (f) => f.replace(/^src\//, '');

/** The hub's product files: server.js, src/ without the page, the node programs of data/bin (what git knows, and what is new and not ignored). */
export function hubFiles(root) {
  const said = execFileSync('git', ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'server.js', 'src', 'data/bin'], { encoding: 'utf8', env: gitEnvFrom(process.env), maxBuffer: 1 << 28 });
  return [...new Set(said.split('\0'))].filter((f) => {
    if (!f || isPage(f) || !fs.existsSync(path.join(root, f))) return false;
    if (/\.(js|mjs|cjs)$/.test(f)) return true;
    return !/\.[a-z]+$/.test(f) && /^#!.*node/.test(fs.readFileSync(path.join(root, f), 'utf8').slice(0, 80));
  });
}

/** The loads a text spells: [{ spec, at }], by acorn's own words, so that one in a comment or inside a string is none. */
const STARTS = /^(?:node:)?(child_process|node-pty)$/;
export function loadsOf(text) {
  const out = []; if (!/['"](?:\.\.?\/|(?:node:)?child_process['"]|node-pty['"])/.test(text)) return out;
  let p2 = null, p1 = null;
  for (const t of acorn.tokenizer(text, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true })) {
    if (t.type.label === 'string' && (/^\.\.?\//.test(t.value) || STARTS.test(t.value)) && p1 && (p1.value === 'from' || p1.type.label === 'import'
      || (p1.type.label === '(' && p2 && (p2.value === 'require' || p2.value === 'resolve' || p2.type.label === 'import')))) out.push({ spec: t.value, at: t.start });
    p2 = p1; p1 = t;
  }
  return out;
}

/** Every load of the hub, once: Map «a > b» → { from, to, spec, at }. `plant`: { file: text } over the tree's own; `over`: an earlier reading of the
 *  same tree, so that only what was planted is read again. */
export function readLoads(root, { plant = {}, over = null } = {}) {
  const files = [...new Set([...(over ? over.files : hubFiles(root)), ...Object.keys(plant)])].sort(), known = new Set(files), said = new Map(), loads = new Map(), starts = new Map(), unread = [];
  const text = (f) => plant[f] ?? fs.readFileSync(path.join(root, f), 'utf8');
  for (const f of files) {
    if (over && plant[f] === undefined) said.set(f, over.said.get(f)); else { try { said.set(f, loadsOf(text(f))); } catch (e) { unread.push(`${f}: ${e.message}`); said.set(f, []); } }
    for (const { spec, at } of said.get(f)) {
      const st = STARTS.exec(spec); if (st) { if (sideOf(f) === 'hub' && !starts.has(key(f, st[1]))) starts.set(key(f, st[1]), { from: f, to: st[1], spec, at }); continue; }
      const b = path.posix.normalize(path.posix.join(path.posix.dirname(f), spec)), to = [b, `${b}.js`, `${b}.mjs`, `${b}.cjs`, `${b}/index.js`].find((c) => known.has(c));
      if (to && to !== f && !loads.has(key(f, to))) loads.set(key(f, to), { from: f, to, spec, at });
    }
  }
  return { files, said, loads, starts, unread, lineOf: (p) => text(p.from).slice(0, p.at).split('\n').length };
}

/** The circles: Map file → the number of its circle (files that reach each other). */
export function circles(pairs) {
  const adj = new Map(); for (const { from, to } of pairs) { if (!adj.has(from)) adj.set(from, []); if (!adj.has(to)) adj.set(to, []); adj.get(from).push(to); }
  let n = 0, id = 0; const I = new Map(), L = new Map(), held = [], on = new Set(), out = new Map();
  const enter = (v, stack) => { I.set(v, n); L.set(v, n++); held.push(v); on.add(v); stack.push([v, 0]); };
  for (const r of adj.keys()) {
    if (I.has(r)) continue;
    const stack = []; enter(r, stack);
    while (stack.length) {
      const top = stack[stack.length - 1], v = top[0], a = adj.get(v);
      if (top[1] < a.length) { const w = a[top[1]++]; if (!I.has(w)) enter(w, stack); else if (on.has(w)) L.set(v, Math.min(L.get(v), I.get(w))); continue; }
      stack.pop(); if (stack.length) { const p = stack[stack.length - 1][0]; L.set(p, Math.min(L.get(p), L.get(v))); }
      if (L.get(v) === I.get(v)) { const c = []; let w; do { w = held.pop(); on.delete(w); c.push(w); } while (w !== v); if (c.length > 1) { id++; for (const x of c) out.set(x, id); } }
    }
  }
  return out;
}
const inCircle = (ring, p) => ring.has(p.from) && ring.get(p.from) === ring.get(p.to);

/** The shortest way back from `to` to `from`: the circle a load closes, as its files in turn. */
function wayBack(pairs, from, to) {
  const adj = new Map(); for (const p of pairs) { if (!adj.has(p.from)) adj.set(p.from, []); adj.get(p.from).push(p.to); }
  const came = new Map([[to, null]]), q = [to];
  for (let i = 0; i < q.length; i++) { if (q[i] === from) { const way = []; for (let x = from; x !== null; x = came.get(x)) way.unshift(x); return way; } for (const w of adj.get(q[i]) || []) if (!came.has(w)) { came.set(w, q[i]); q.push(w); } }
  return [to, from];
}

/** When a load came into its file, in seconds (Infinity: not committed yet; 0: git cannot say). Asked only where there is a fault to name. */
async function bornAt(root, p) {
  const git = async (...a) => (await promisify(execFile)('git', ['-C', root, ...a], { encoding: 'utf8', env: gitEnvFrom(process.env), maxBuffer: 1 << 28, timeout: 5000 })).stdout;
  try { const was = await git('show', `HEAD:${p.from}`).catch(() => ''); if (!loadsOf(was).some((l) => l.spec === p.spec)) return Infinity; return +(await git('log', '-1', '--format=%ct', `-S${p.spec}`, '--', p.from)) || 0; } catch { return 0; }
}

/** Of the loads that are off the list and stand in a circle, the few that MADE it: the others were there before and are in it only through these.
 *  MOST: how many circles are told one by one, and how many equal candidates git is asked about, all at once. */
const MOST = 8;
async function makers(root, all, off, age) {
  const made = []; let pairs = all, left = off;
  while (left.length && made.length < MOST) {
    const ring = circles(pairs), near = pairs.filter((p) => inCircle(ring, p));
    const score = left.map((p) => { const r = circles(near.filter((x) => x !== p)); return [p, left.filter((x) => x !== p && inCircle(r, x)).length]; });
    const least = Math.min(...score.map((s) => s[1])), like = score.filter((s) => s[1] === least).map((s) => s[0]);
    let one = like[0], sure = like.length === 1;
    if (!sure && like.length <= MOST) { const born = (await Promise.all(like.map(async (p) => [p, await age(root, p)]))).sort((a, b) => b[1] - a[1]); one = born[0][0]; sure = born[0][1] > born[1][1]; }
    made.push({ ...one, circle: [one.from, ...wayBack(near, one.from, one.to)], or: sure ? [] : like.filter((p) => p !== one) });
    pairs = pairs.filter((p) => p !== one); const r = circles(pairs); left = left.filter((p) => p !== one && inCircle(r, p));
  }
  return made;
}

/** What is wrong by the two rules, list or no list: { up, inside } and the circles of the whole hub. */
function wrong(all, mod) {
  const up = (p) => mod.get(p.from) && mod.get(p.to) && pos.get(mod.get(p.to)) < pos.get(mod.get(p.from));
  const own = all.filter((p) => mod.get(p.from) && mod.get(p.from) === mod.get(p.to)), inner = circles(own);
  return { up, own, inside: (p) => mod.get(p.from) === mod.get(p.to) && inCircle(inner, p), ring: circles(all) };
}

/** The judgement over one reading. `age`: when a load came in (a suite hands its own). */
export async function judge(root, read, table, { founded = new Set(fs.readFileSync(path.join(table.dir, 'founded.txt'), 'utf8').split(/\s+/).filter((w) => /^[0-9a-f]{8}$/.test(w))), age = bornAt } = {}) {
  const all = [...read.loads.values()], mod = new Map(read.files.map((f) => [f, table.moduleOf(f)])), { up, own, inside, ring } = wrong(all, mod);
  const off = all.filter((p) => !table.loads.has(key(p.from, p.to)));
  const once = (f) => table.moved.get(f) && !read.files.includes(table.moved.get(f)) ? table.moved.get(f) : f;
  const sizes = {}; for (const v of ring.values()) sizes[v] = (sizes[v] || 0) + 1;
  const listed = [...table.loads.keys()];
  return {
    circle: (await makers(root, own, off.filter(inside), age)).map((p) => ({ ...p, line: read.lineOf(p) })), upwards: off.filter(up).map((p) => ({ ...p, line: read.lineOf(p), circle: inCircle(ring, p) ? [p.from, ...wayBack(all, p.from, p.to)] : null })),
    starts: [...read.starts].filter(([k]) => !table.loads.has(k)).map(([, p]) => ({ ...p, line: read.lineOf(p) })),
    gone: listed.filter((k) => !read.loads.has(k) && !read.starts.has(k)), goneFiles: [...table.files.keys()].filter((f) => !fs.existsSync(path.join(root, f)) && !read.files.includes(f)),
    added: listed.filter((k) => { const [a, b] = k.split(' > '); return !founded.has(mark(key(once(a), once(b)))); }), started: read.starts.size,
    homeless: read.files.filter((f) => !mod.get(f)), twice: table.twice, odd: table.odd, unread: read.unread,
    free: listed.filter((k) => { const p = read.loads.get(k); return p && !inside(p) && !up(p); }),
    largest: Math.max(0, ...Object.values(sizes)), inCircles: ring.size, files: read.files.length, loads: all.length, mod, all,
  };
}

/** Where a file could stand so that this load runs downwards: the lowest module that loads it, if nothing it loads itself stands above that. */
function lowerHome(j, p) {
  const users = j.all.filter((x) => x.to === p.to).map((x) => j.mod.get(x.from)).filter(Boolean), low = users.sort((a, b) => pos.get(b) - pos.get(a))[0];
  return low && j.all.filter((x) => x.from === p.to).every((x) => j.mod.get(x.to) && pos.get(j.mod.get(x.to)) >= pos.get(low)) ? low : null;
}

/** What a person reads, a text a fault: which file now loads which, what comes of it, what to do. */
export const STUCK = 'None of this fits? Ask whoever holds the modules (docs/kb-file-structure.md, «scripts/modules.mjs»). The list of old loads takes no new line.';
export function told(j) {
  const out = [], m = (f) => j.mod.get(f), HAND = (to, from) => `let ${to} be handed to ${from} as a parameter by the file that starts both (as server.js does)`;
  for (const p of j.upwards) { const low = lowerHome(j, p);
    out.push(`${p.from}:${p.line} now loads ${p.to}. «${m(p.from)}» may not know «${m(p.to)}»: that module stands above it (MODULES in scripts/modules.mjs).\n`
      + (p.circle ? `      It closes a circle too: ${p.circle.map(short).join(' → ')}\n` : '')
      + (low ? `      What to do: ${short(p.to)} itself needs nothing above «${low}». If it is a small question that many ask, move its line «${p.to}» into scripts/modules/${low}.txt and the load is right as it stands. If it is «${m(p.to)}»'s own business, ${HAND('the answer', short(p.from))}.`
        : `      What to do: ${HAND('the function', short(p.from))}; or let «${m(p.from)}» say what happened and «${m(p.to)}» listen.`)); }
  for (const p of j.circle) out.push(`${p.from}:${p.line} now loads ${p.to}, and that closes a circle inside «${m(p.from)}»: ${p.circle.map(short).join(' → ')}\n`
    + (p.or.length ? `      (one of these is the new one, git cannot say which: ${[p, ...p.or].slice(0, 5).map((x) => `${short(x.from)} → ${short(x.to)}`).join(', ')})\n` : '')
    + `      Whoever changes one of these files has changed them all; a load inside a function counts too.\n      What to do: ${HAND('the function', short(p.from))}; or put the one thing both need into a file of its own that loads neither.`);
  for (const p of j.starts) out.push(`${p.from}:${p.line} now starts programs by itself (${p.to}). Who starts one shall be the device's side, on this machine as on any other.\n      What to do: ask a file that does it already (src/server/child-starter.js for a short command; the device agent's calls, src/agentd/client.js, for one on a machine), or ${HAND('the function', short(p.from))}.`);
  for (const f of j.homeless) { const t = {}; for (const x of j.all) { const o = x.from === f ? x.to : x.to === f ? x.from : null; if (o && m(o) && m(o) !== 'base' && m(o) !== 'hub') t[m(o)] = (t[m(o)] || 0) + 1; } const best = Object.entries(t).sort((a, b) => b[1] - a[1])[0];
    out.push(`${f} belongs to no module yet.\n      What to do: add the line «${f}» to ${best ? `scripts/modules/${best[0]}.txt (most of what it loads, or is loaded by, is there)` : 'the file of its module in scripts/modules/'}, or begin its name with a word of its module («browser-», «channel-» …).`); }
  if (j.gone.length || j.goneFiles.length) out.push(`${[...j.gone, ...j.goneFiles].length} line(s) of scripts/modules/ name what is gone. Good: it got less. Take them out with «node scripts/module-loads.mjs --lower»:\n${[...j.gone, ...j.goneFiles].slice(0, 12).map((k) => `      ${k}`).join('\n')}`);
  if (j.added.length) out.push(`${j.added.length} line(s) were put onto the list of loads that are still allowed, and it only gets shorter. Take them out again and cure the load itself:\n${j.added.slice(0, 12).map((k) => `      ${k}`).join('\n')}`);
  for (const t of j.twice) out.push(`two modules claim the same: ${t}. Take one of the two lines out.`);
  for (const t of j.odd) out.push(`a line nobody can read: scripts/modules/${t}`);
  for (const t of j.unread) out.push(`a file that could not be read for its loads: ${t}`);
  return out;
}

/** The lines of `drop` out of the table's files; nothing else moves. */
function takeOut(table, drop) {
  let n = 0; for (const m of MODULES) { const f = path.join(table.dir, `${m}.txt`), was = fs.readFileSync(f, 'utf8').split('\n'), now = was.filter((l) => !drop.has(l.trim())); if (now.length !== was.length) { n += was.length - now.length; fs.writeFileSync(f, now.join('\n')); } }
  return n;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), has = (k) => process.argv.includes(`--${k}`), t0 = performance.now();
  const root = path.resolve(arg('root') || HERE), table = readTable(arg('table') || path.join(root, 'scripts/modules')), read = readLoads(root);
  if (has('found')) {   // THE FOUNDING, and only it: every load that is wrong today becomes a line. Done once, by whoever holds the modules
    const all = [...read.loads.values()], mod = new Map(read.files.map((f) => [f, table.moduleOf(f)])), { up, inside } = wrong(all, mod);
    const bad = [...all.filter((p) => inside(p) || up(p)).map((p) => key(p.from, p.to)), ...read.starts.keys()].sort();
    takeOut(table, new Set(table.loads.keys()));
    for (const m of MODULES) { const mine = bad.filter((k) => (mod.get(k.split(' > ')[0]) || 'hub') === m), f = path.join(table.dir, `${m}.txt`); if (mine.length) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\n*$/, '\n') + mine.join('\n') + '\n'); }
    fs.writeFileSync(path.join(table.dir, 'founded.txt'), `# the loads that stood on the list on the day it was founded, a short hash each (sha1 of «a > b»): a line that is not among them was added later. Never edited by hand\n${bad.map(mark).sort().join(' ')}\n`);
    console.log(`founded: ${bad.length} loads, in ${((performance.now() - t0) / 1000).toFixed(1)} s`); process.exit(0);
  }
  const j = await judge(root, read, table), line = `the hub: ${j.files} files, ${j.loads} loads; the largest circle ${j.largest} files, ${j.inCircles} in any circle; ${table.loads.size} loads listed, ${j.started} of them files that start programs by themselves (${((performance.now() - t0) / 1000).toFixed(1)} s)`;
  if (has('lower')) console.log(`${takeOut(table, new Set([...j.gone, ...j.goneFiles, ...(has('free') ? j.free : [])]))} line(s) taken out. ${line}`);
  else if (has('left')) { const by = {}; for (const [, m] of table.loads) by[m] = (by[m] || 0) + 1; console.log(line); for (const m of MODULES) if (by[m]) console.log(`  ${m.padEnd(10)} ${by[m]}`); console.log(`set free by a cut, to be taken out with --lower --free: ${j.free.length}`); }
  else { const t = told(j); for (const x of t) console.log(`✗ ${x}\n`); if (t.length) console.log(`${STUCK}\n`); console.log(`${t.length ? `${t.length} fault(s)` : 'clean'} — ${line}`); process.exitCode = t.length ? 1 : 0; }
}
