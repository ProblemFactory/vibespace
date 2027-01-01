'use strict';
/**
 * program-files.js — ORCH (row B-333c; 主开发 r19514; lane lg-vault-file): THE FILES A PROGRAM ITSELF KEEPS OF ONE CONVERSATION, named and taken away, on this machine and on a paired one ⇒ kb-file-structure «A CONVERSATION IS DELETED». Asked by a person's
 * deletion alone, and only with the box that says so.
 *
 * A HARNESS SAYS WHAT ITS PROGRAM KEEPS (its store's `ownFiles`): { home: the program's folder under a person's home, homes(dataDir): the folders on this machine, globs(id): patterns under such a folder, below?: where the conversations it began for itself are
 * named }. Every pattern has the id in its last part and a `*` stands for a part of one name, never for a folder's separator, so what is found is this conversation's by its name. An id that is no UUID names nothing: a short one could be a part of another's.
 * One whose program keeps its conversations behind a service has a word of its own, `dropOwn(id)`. A program that says neither keeps nothing we know of.
 * What a program keeps for ALL its conversations in one file (Claude's and Codex's list of typed lines, Codex's and Antigravity's index with the titles) is not touched: that file is not ours to write, and the dialog says so.
 */
const fs = require('fs');
const path = require('path');
const RC = require('./remote-command.js');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, PLAIN = /^[A-Za-z0-9._/*-]+$/, ROUNDS = 6, BELOW_MOST = 500;
const codeOf = (e) => String((e && (e.code || e.name)) || 'an error').slice(0, 60);
const none = (e) => !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR');
/** the patterns of one conversation, each checked: plain letters, no way up, the id in the last part */
function patternsOf(own, id) {
  if (!own || !UUID.test(String(id))) return [];
  return own.globs(String(id)).filter((g) => PLAIN.test(g) && !g.startsWith('/') && !g.split('/').some((s) => s === '..' || s === '.' || !s) && g.split('/').at(-1).includes(id));
}
const namesIn = async (dir) => { try { return await fs.promises.readdir(dir); } catch (e) { if (none(e)) return []; throw e; } };
const IDS = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, SLICE_MS = 8;
/** ONE LOOK AT THE FOLDERS, for all the ids of a deletion: each folder is listed once and its names are filed by the ids in them, so a conversation with a hundred helpers costs no hundred walks. The loop is let go between */
function looker() {
  const lists = new Map(), reals = new Map(); let since = performance.now();
  const rest = async () => { if (performance.now() - since > SLICE_MS) { await new Promise((r) => setImmediate(r)); since = performance.now(); } };
  const listed = async (d) => { let l = lists.get(d); if (!l) { const names = await namesIn(d), by = new Map(); for (const n of names) for (const x of n.match(IDS) || []) { const k = x.toLowerCase(), at = by.get(k); if (at) at.push(n); else by.set(k, [n]); } lists.set(d, l = { names, by }); } await rest(); return l; };
  return {
    /** the names in a folder, or those of them that bear this id */
    names: async (d, id = null) => { const l = await listed(d); return id === null ? l.names : l.by.get(id.toLowerCase()) || []; },
    /** the folder itself: two homes may link to one */
    real: async (d) => { if (!reals.has(d)) reals.set(d, await fs.promises.realpath(d).catch((e) => { if (none(e)) return null; throw e; })); return reals.get(d); },
  };
}
/** the places under `home` that a pattern names; one that cannot be read throws: «none there» is said only of what was looked at */
async function placesOf(home, glob, id, look = looker(), seen = new Set()) {
  const segs = glob.split('/'), fixed = segs.findIndex((x) => x.includes('*')), first = path.join(home, ...segs.slice(0, fixed < 0 ? segs.length - 1 : fixed)), real = await look.real(first);
  const key = `${real}|${segs.slice(fixed < 0 ? segs.length - 1 : fixed).join('/')}`; if (real === null || seen.has(key)) return [];
  seen.add(key); let at = [first];
  for (const seg of segs.slice(fixed < 0 ? segs.length - 1 : fixed)) {
    if (!seg.includes('*')) { at = at.map((d) => path.join(d, seg)); continue; }
    const re = new RegExp(`^${seg.split('*').map((x) => x.replace(/[.]/g, '\\.')).join('[^/]*')}$`), next = [];
    for (const d of at) for (const n of await look.names(d, seg.includes(id) ? id : null)) if (re.test(n) && !(seg[0] === '*' && n[0] === '.')) next.push(path.join(d, n));
    at = next;
  }
  const out = []; for (const f of at) { try { await fs.promises.lstat(f); out.push(f); } catch (e) { if (!none(e)) throw e; } }
  return out;
}
/** the conversation and those it began for itself, which no list shows and nobody could reach any more */
async function family(own, id, namesBelow) {
  const all = new Set([id]); let last = [id];
  for (let round = 0; own.below && last.length && round < ROUNDS && all.size < BELOW_MOST; round++) {
    const next = []; for (const x of last) for (const n of await namesBelow(x)) { const c = String(n).replace(/\.json$/, ''); if (UUID.test(c) && !all.has(c)) { all.add(c); next.push(c); } }
    last = next;
  }
  return [...all];
}
const listOf = (ids) => [...new Set([ids].flat().map(String))];
/** WHAT STANDS ON THIS MACHINE of these ids (the first is the conversation's own) → [paths], its own first */
async function filesHere(own, ids, dataDir) {
  const its = listOf(ids).filter((id) => patternsOf(own, id).length), out = new Set(), look = looker(), seen = new Set(); if (!its.length) return [];
  const homes = await own.homes(dataDir);
  for (const id of its) for (const home of homes) for (const x of await family(own, id, (c) => namesIn(path.join(home, own.below(c))))) for (const g of patternsOf(own, x)) for (const f of await placesOf(home, g, x, look, seen)) out.add(f);
  return [...out];
}
/** how many helpers of its own it has here beside these ids, each a conversation that no list shows (`below`) */
async function helpersHere(own, ids, dataDir) {
  if (!own.below) return 0; const its = listOf(ids), all = new Set(); for (const home of await own.homes(dataDir)) for (const id of its) for (const x of await family(own, id, (c) => namesIn(path.join(home, own.below(c))))) if (!its.includes(x)) all.add(x);
  return all.size;
}
/** …and it is gone → { went } (how many files and folders). ITS OWN LAST: they name the others, and while one of them stands the conversation is in the list; so the first that does not go ends it there, by its code */
async function dropHere(own, ids, dataDir) {
  const files = await filesHere(own, ids, dataDir);
  for (const f of files.reverse()) { await require('./zst-plain.js').dropPlain(f); await fs.promises.rm(f, { recursive: true, force: true }); }
  return { went: files.length };
}
/** was one of them written behind `at`? Then somebody went on with it */
async function writtenSince(own, ids, dataDir, at) { for (const f of await filesHere(own, ids, dataDir)) { const st = await fs.promises.lstat(f).catch((e) => { if (none(e)) return null; throw e; }); if (st && st.isFile() && st.mtimeMs > at) return true; } return false; }

// «none there» is said of a folder that is not there, never of one that could not be entered or listed. (No «!» in a script: a login shell may be csh, src/remote-command.js)
const HEAD = (home, dirs) => `if [ -d "$HOME" ]; then :; else printf '@@VS-UNREAD\\n'; exit 0; fi; if [ -e "$HOME"/${home} ]; then :; else printf '@@VS-NONE\\n'; exit 0; fi; cd -- "$HOME"/${home} 2>/dev/null || { printf '@@VS-UNREAD\\n'; exit 0; }; for d in . ${dirs.join(' ')}; do if [ -d "$d" ]; then if [ -r "$d" ] && [ -x "$d" ]; then :; else printf '@@VS-UNREAD\\n'; exit 0; fi; fi; done`;
const dirsOf = (globs) => [...new Set(globs.flatMap((g) => { const x = g.split('/').slice(0, -1); return x.map((_, k) => x.slice(0, k + 1).join('/')); }))];
/** a command has its bound (src/remote-command.js MAX_COMMAND): so many ids are asked about in one */
const PATTERNS_A_CALL = 30, IDS_A_CALL = 500, parts = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
const fault = (code, words) => Object.assign(new Error(words), { code });
/** ON A PAIRED MACHINE, by its shell: the same patterns, given as one argument, under the program's folder there, its own last. `run(script, args)` → what it printed */
async function dropThere(own, ids, run) {
  const asked = listOf(ids).filter((id) => patternsOf(own, id).length); if (!asked.length) return { went: 0 };
  const ask = async (dirs, body, arg) => { const out = String(await run(`${HEAD(own.home, dirs)}; ${RC.decodeArg('g', 1)}; ${body}`, [arg])); if (out.includes('@@VS-UNREAD')) throw fault('unreadable_there', 'a folder of that program could not be read there'); return out; };
  const said = (out, word) => out.split('\n').filter((l) => l.startsWith(`@@VS-${word} `)).map((l) => l.slice(word.length + 6).trim()), NAMES = 'for p in $g; do [ -e "$p" ] && printf \'@@VS-IS %s\\n\' "${p##*/}"; done; :';
  const its = []; for (const id of asked) for (const x of await family(own, id, async (c) => said(await ask([], NAMES, `${own.below(c)}/*.json`), 'IS'))) if (!its.includes(x)) its.push(x);
  if (own.heads) { const r = await readersThere(own, its, ask, said, NAMES); if (r.length) return { left: 'read_by_forks', readers: r.length }; }
  let went = 0;
  for (const x of its.reverse()) {
    const globs = patternsOf(own, x), out = await ask(dirsOf(globs), 'n=0; b=0; for p in $g; do if [ -e "$p" ] || [ -L "$p" ]; then k=$(printf %s "$PWD/$p" | { sha1sum 2>/dev/null || shasum 2>/dev/null; } | cut -c1-16); [ -n "$k" ] && rm -f -- "${TMPDIR:-/tmp}/vibespace-zst-$(id -u)/$k"-* 2>/dev/null; if rm -rf -- "./$p"; then n=$((n+1)); else b=1; break; fi; fi; done; printf \'@@VS-GONE %s %s\\n\' "$n" "$b"', globs.slice().reverse().join(' ')), m = /@@VS-GONE (\d+) (\d+)/.exec(out);
    if (!m && !out.includes('@@VS-NONE')) throw fault('no_answer', 'the machine did not say what it did');
    if (m && Number(m[2]) > 0) throw fault('not_removed', 'a file there could not be removed');
    went += m ? Number(m[1]) : 0;
  }
  return { went };
}
/** …BUT NOT ONE THAT ANOTHER CONVERSATION READS: a program whose branch holds nothing of what came before it (`heads`: { under: the folders, name, marks: what its first lines say then }) would lose its beginning. Asked of the first lines of every record there →
 *  [their files]. A record that could not be read, or one that nothing there can unpack, is not known: then nothing goes (`find` says by its end whether each was read) */
async function readersThere(own, its, ask, said, NAMES) {
  const H = own.heads, names = []; for (const some of parts(its, PATTERNS_A_CALL)) names.push(...said(await ask([], NAMES, some.flatMap((x) => patternsOf(own, x)).join(' ')), 'IS'));
  const files = names.flatMap((n) => n.match(IDS) || []);
  if (!names.length) return [];
  const any = H.marks.map((m) => `index($0,"\\"${m}\\"")`).join('||'), sh = H.marks.map((m) => `*'"${m}"'*`).join('|'), find = 'find $u -type f -name', no = "{ printf '@@VS-UNREAD\\n'; exit 0; }";
  let reads = []; for (const some of parts([...new Set([...its, ...files])], IDS_A_CALL)) {
  const out = await ask([], `u=; for d in ${H.under}; do [ -d "$d" ] && u="$u $d"; done; [ -n "$u" ] || { printf '@@VS-ASKED\\n'; exit 0; }; ${find} '${H.name}' -exec awk -v ids="$g" 'BEGIN{n=split(ids,a," ")} FNR<=3{ if (${any}) for(i=1;i<=n;i++) if(index($0,a[i])) print "@@VS-READS " FILENAME } FNR==3{ nextfile }' {} + 2>/dev/null || ${no}; `
    + `if [ -n "$(${find} '${H.name}.zst' 2>/dev/null | head -n 1)" ]; then command -v zstd >/dev/null 2>&1 || ${no}; ${find} '${H.name}.zst' 2>/dev/null | while IFS= read -r p; do h=$(zstd -dc -- "$p" 2>/dev/null | head -n 3 | head -c 400000); case "$h" in '') printf '@@VS-UNREAD\\n';; ${sh}) for i in $g; do case "$h" in *"$i"*) printf '@@VS-READS %s\\n' "$p";; esac; done;; esac; done; fi; printf '@@VS-ASKED\\n'`, some.join(' '));
  if (!out.includes('@@VS-ASKED')) throw fault('no_answer', 'the machine did not say what it looked at');
  reads = reads.concat(said(out, 'READS'));
  }
  return [...new Set(reads)].filter((f) => !its.some((x) => f.includes(x)));
}
/** THE PROGRAM'S OWN FILES OF A CONVERSATION GO → { went } | { none: true } (it keeps none that we know of, or none stands) | { left: code }. `ids`: its own first, then those that go with it. `remote(host)` = who runs a script there → a function, or null: it does not answer */
async function drop({ store, ids, host = '', dataDir, remote = async () => null }) {
  const its = listOf(ids);
  if (typeof store?.dropOwn === 'function') { if (host) return { left: 'its_service_is_there' }; try { return await store.dropOwn(its[0], its); } catch (e) { return { left: codeOf(e) }; } }
  const own = store && store.ownFiles;
  if (!own || !its.some((id) => patternsOf(own, id).length)) return { none: true };
  try {
    if (!host) { const r = await dropHere(own, its, dataDir); return r.went ? r : { none: true }; }
    const run = await remote(host); if (!run) return { left: 'machine_away' };
    const r = await dropThere(own, its, run); return r.left || r.went ? r : { none: true };
  } catch (e) { return { left: host && !(e && e.code) ? 'no_answer' : codeOf(e) }; }   // (that machine's shell says no code: it did not come to its end)
}
module.exports = { drop, dropHere, dropThere, filesHere, helpersHere, writtenSince, patternsOf, placesOf };
