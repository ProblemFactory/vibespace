#!/usr/bin/env node
// stale-pins — before you line: which suite lines still name text your range REMOVED from the product.
//
// THE TOOL IN THE TREE (主开发 r7353 / r7630, lane bl-ci, road (b)): a straight port of the stale-pin scan every lane ran from
// outside the tree (lane lg-vault-file's tools/stale-pins.py). The same classes, the same lines and the same exit codes, so a
// lane's line reads the same; proven by one compare of both tools over two named ranges (the unit's line). Until the release that
// carries this file is out, lanes go on with the old tool (r7630 (4)).
//
// usage: stale-pins.mjs [--repo DIR] [--min N] [--strict] BASE TIP
//
//   BASE, TIP   two revisions of the lanes repository (e.g. your base and your unit's tip; BASE..TIP is the range judged)
//   --repo DIR  the repository / worktree to read (default: the one the current directory is in); it must sit under
//               /var/tmp/vibespace-lanes
//   --min N     the shortest text judged, in characters (default 16)
//   --strict    a GENERIC finding fails the run too
//
// What it does (git only — diff, ls-tree, cat-file; it runs no suite, builds nothing, walks no folder):
//   1. the product files the range CHANGED or DELETED under src/, public/, data/bin/ and server.js;
//   2. every string, template and regex literal of every scripts/ file at TIP (.mjs .js .cjs) — a regex literal (and a string
//      holding a regex source, e.g. for new RegExp) is read as the fixed texts between its metacharacters (the regex-escaped
//      form of a product line is found too);
//   3. a literal is a FINDING when a changed file held it at BASE — or at ANY commit of BASE..TIP (text your range added and
//      then rewrote counts too: every commit's own diff is read) — and no longer holds it at TIP: a verbatim pin, a mutant
//      anchor (String.replace no-ops silently when its anchor is gone — the red control then stays green or the suite throws),
//      a census row naming a moved line. Multi-line literals are judged whole (an insertion between two pinned lines counts).
//   4. each finding has a class: GONE (no product file holds it at TIP) · MOVED (it now lives in another product file — re-point
//      the pin, it reads the old file) · GENERIC (other product files held it at BASE too: common code such as
//      `const fs = require('fs')`, usually a suite's own stub text — listed apart, it fails the run only with --strict).
//   Blind spot: text that only ever existed in your working tree (an amended or squashed commit) — run it on the unsquashed
//   branch too; a pin built at runtime by joining pieces; a text shorter than --min.
//
// Output: one line per finding — <suite>:<line> [tier] ⇐ <product file>: «the removed text» — then the suite line itself.
// Exit 1 when it finds a GONE or MOVED one (or a GENERIC one with --strict), 0 when none, 2 on a usage or git error.
// Each finding is a line to READ, not a verdict: a pin that still names the old text (move it in the same commit), or a
// deliberate check that the old text is GONE / a fallback for an older tree (leave it — mark the line `stale-pins: kept`
// and it is listed apart and does not fail the run).
//
// THE ONE CHANGE (r7630 (1), the ten lines' item 3 — lines/bl-ci-r7353-stale-pins-scripts-ten-lines.md): the files a pin may name
// grow from the product to the product AND scripts/ (its .mjs .js .cjs and every text file under scripts/fixtures/): a script that
// pins another script's text — a census over a suite's lines, a red control's anchor in another suite, a pattern over a fixture — is
// judged as a product pin is. A literal is NEVER judged against its own file (a suite's own text is the self-reading census's subject).
// Such a finding's class is SCRIPT · GONE / MOVED / GENERIC (the same three, among scripts), printed apart; it fails the run as a
// product one does (a SCRIPT · GENERIC only with --strict). A `stale-pins: kept` mark keeps a line only with its REASON in the
// mark's own comment (r7630 (5)); a bare mark keeps nothing and its row says so. NOT IN IT: a pin joined at run time; a read
// through a variable path (r7630 (6)).
//
// THE PORT'S DIFFERENCES, said whole (the fresh read's list; none stands in scripts/ today — the compare over two ranges is
// byte for byte): a `\u{…` with no closing brace reads as the letter u (the old tool looped for ever); a `\u{…}` past
// U+10FFFF reads as u (the old tool crashed); an escaped surrogate PAIR is one character here (two lone ones there); a
// character past U+FFFF outside a string (an identifier, a regex's quantified character) is read in UTF-16 units; --min takes
// ASCII digits only and a quantifier's braces ASCII-digit-like ones (Python's int() / isdigit() take other scripts' digits);
// no git on PATH, or an output past 1 GiB, exits 2 (the old tool crashed, 1); the usage names the .mjs. Strings are measured
// and cut in code points and stripped of Python's whitespace, as the old tool did.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';   // the main-module check below
import { gitEnvFrom } from './git-env.mjs';

export const LANES = '/var/tmp/vibespace-lanes';
export const PRODUCT = Object.freeze(['src', 'public', 'data/bin', 'server.js']);
export const KEEP_MARK = 'stale-pins: kept';
export const HOLDERS = Object.freeze([...PRODUCT, 'scripts']);   // r7630: the files a pin may name — the product AND scripts/
export const K = 8;   // the shingle length of the quick filter (≤ --min)
// THE MEMORY LAW (主开发 r7739): a scan holds at most MEMORY_BOUND_BYTES of git's answers — every diff and listing it keeps and every
// DISTINCT file version it reads — whatever the range's size; a range past it is refused BY NAME (exit 2), never a child's buffer
// error. A version is read ONCE by its object id (a train's range walks 49 941 versions of 699 distinct blobs: 6.23 GiB as asked,
// 302 MiB read), in reads of at most BATCH_BYTES each.
export const MEMORY_BOUND_BYTES = 1024 * 1024 * 1024;
export const BATCH_BYTES = 256 * 1024 * 1024;
const mib = (n) => (n / 1048576).toFixed(1);
const pastBound = (what, bound) => `the range is past the scan's memory bound (${mib(bound)} MiB of git's answers, r7739): ${what} — judge a shorter range (a commit's own, or the range in parts)`;
const USAGE = 'usage: stale-pins.mjs [--repo DIR] [--min N] [--strict] BASE TIP';

class Die extends Error { constructor(msg, code = 2) { super(msg); this.code = code; } }
const die = (msg, code = 2) => { throw new Die(msg, code); };

// ── Python's string rules where they decide the output (the old tool's measure, cut and strip) ──
const PY_WS = '\\t\\n\\x0b\\x0c\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
const PY_STRIP = new RegExp(`^[${PY_WS}]+|[${PY_WS}]+$`, 'g');
export const pyStrip = (s) => String(s).replace(PY_STRIP, '');
export const cpLen = (s) => { let n = 0; for (const _ of String(s)) n++; return n; };
export const cpCut = (s, n) => { let out = '', k = 0; for (const ch of String(s)) { if (k++ >= n) break; out += ch; } return out; };
const isAlnum = (c) => /^[\p{L}\p{N}]$/u.test(c);
const isAlpha = (c) => /^\p{L}$/u.test(c);
const isDigit = (c) => /^\p{Nd}$/u.test(c);
const HEX = '[0-9a-fA-F]';
const PY_INT16 = new RegExp(`^[+-]?(?:0[xX]_?)?${HEX}+(?:_${HEX}+)*$`);
const PY_INT10 = /^[+-]?[0-9]+(?:_[0-9]+)*$/;
/** Python's int(s, base) for base 16 / 10 — surrounding whitespace, a sign, underscores between digits (16: a 0x prefix); else null. */
export function pyInt(s, base) {
  const t = pyStrip(s);
  if (!(base === 16 ? PY_INT16 : PY_INT10).test(t)) return null;
  const neg = t.startsWith('-'), body = t.replace(/^[+-]/, '').replace(/^0[xX]/, base === 16 ? '' : '0x').replace(/_/g, '');
  const v = parseInt(body, base);
  return Number.isNaN(v) ? null : (neg ? -v : v);
}
const pyChr = (v) => { if (v === null || v < 0 || v > 0x10ffff) throw new RangeError('chr'); return String.fromCodePoint(v); };

function git(repo, args, data, mem = null, maxBuf = 0) {
  const bound = mem ? mem.bound : MEMORY_BOUND_BYTES;
  const r = spawnSync('git', ['-C', repo, ...args], { input: data, env: gitEnvFrom(process.env), maxBuffer: maxBuf || bound });
  if (r.error && r.error.code === 'ENOBUFS') die(pastBound(`git ${args[0]} answered more than ${mib(maxBuf || bound)} MiB`, bound));   // named, never the child's error
  if (r.error) die(`git ${args.slice(0, 4).join(' ')} failed: ${String(r.error.message || r.error).trim().slice(0, 300)}`);
  if (r.status !== 0) die(`git ${args.slice(0, 4).join(' ')} failed: ${cpCut(pyStrip((r.stderr || Buffer.alloc(0)).toString('utf8')), 300)}`);
  if (mem && args[0] !== 'cat-file') { mem.used += r.stdout.length; if (mem.used > mem.bound) die(pastBound(`git's answers reached ${mib(mem.used)} MiB at its ${args[0]}`, mem.bound)); }
  return r.stdout;
}

/** rev:path → text (null when missing). r7739: ONE git cat-file --batch-check names every version's object and size; each DISTINCT
 *  object is then read ONCE, in --batch reads of at most mem.batch bytes, and counted against the scan's bound before it is read. */
function blobs(repo, specs, mem = null) {
  const out = new Map();
  if (!specs.length) return out;
  const m = mem || { bound: MEMORY_BOUND_BYTES, batch: BATCH_BYTES, used: 0, versions: 0, distinct: 0 };
  const heads = git(repo, ['cat-file', '--batch-check'], Buffer.from(specs.map((s) => s + '\n').join(''), 'utf8'), m).toString('utf8').split('\n');
  const idOf = new Map(), sizeOf = new Map();
  specs.forEach((s, k) => {
    const h = heads[k] || '';
    if (!h || h.endsWith(' missing') || h.endsWith(' ambiguous')) { idOf.set(s, null); return; }
    const [id, , size] = h.split(' ');
    idOf.set(s, id); sizeOf.set(id, Number(size));
  });
  const ids = [...new Set([...idOf.values()].filter(Boolean))], need = ids.reduce((x, id) => x + sizeOf.get(id), 0);
  m.versions += specs.length; m.distinct += ids.length;
  if (m.used + need > m.bound) die(pastBound(`its ${specs.length} file versions are ${ids.length} distinct ones, ${mib(need)} MiB, beside ${mib(m.used)} MiB held`, m.bound));
  m.used += need;
  const textOf = new Map();
  for (let i = 0; i < ids.length;) {
    const chunk = []; let bytes = 0;
    while (i < ids.length && (!chunk.length || bytes + sizeOf.get(ids[i]) <= m.batch)) { bytes += sizeOf.get(ids[i]); chunk.push(ids[i]); i += 1; }
    const raw = git(repo, ['cat-file', '--batch'], Buffer.from(chunk.map((s) => s + '\n').join(''), 'utf8'), null, bytes + chunk.length * 128 + 1048576);
    let j = 0;
    for (const id of chunk) {
      const nl = raw.indexOf(0x0a, j), size = Number(raw.subarray(j, nl).toString('utf8').split(/\s+/)[2]);
      j = nl + 1; textOf.set(id, raw.subarray(j, j + size).toString('utf8')); j += size + 1;
    }
  }
  for (const s of specs) out.set(s, idOf.get(s) ? textOf.get(idOf.get(s)) : null);
  return out;
}

// ── a light JS tokenizer: literals with their offsets (comments skipped; regex vs division by the token before) ──
const WORD_OPS = new Set(['return', 'typeof', 'case', 'in', 'of', 'void', 'delete', 'throw', 'new', 'yield', 'await', 'else', 'do', 'instanceof']);

/** PURE: every string, template piece and regex literal of a JS source — [offset, kind ('str' | 'tpl' | 're'), raw text]. */
export function literals(src) {
  const out = [], n = src.length;
  let i = 0, prev = '';
  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n') { i += 1; continue; }
    if (src.startsWith('//', i)) { const j = src.indexOf('\n', i); i = j < 0 ? n : j; continue; }
    if (src.startsWith('/*', i)) { const j = src.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      out.push([i, 'str', src.slice(i + 1, j)]);
      i = j + 1; prev = 'v';
      continue;
    }
    if (c === '`') {
      let j = i + 1, cur = [];
      while (j < n && src[j] !== '`') {
        if (src[j] === '\\') { cur.push(src.slice(j, j + 2)); j += 2; continue; }
        if (src.startsWith('${', j)) {
          out.push([i, 'tpl', cur.join('')]);
          cur = []; let depth = 1; j += 2;
          while (j < n && depth) {
            const ch = src[j];
            if (ch === '{') depth += 1;
            else if (ch === '}') depth -= 1;
            else if (ch === "'" || ch === '"' || ch === '`') {
              const q = ch; j += 1;
              while (j < n && src[j] !== q) j += src[j] === '\\' ? 2 : 1;
            }
            j += 1;
          }
          continue;
        }
        cur.push(src[j]); j += 1;
      }
      out.push([i, 'tpl', cur.join('')]);
      i = j + 1; prev = 'v';
      continue;
    }
    if (c === '/' && (prev === '' || prev === 'op')) {
      let j = i + 1, cls = false;
      while (j < n && src[j] !== '\n') {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '[') cls = true;
        else if (src[j] === ']') cls = false;
        else if (src[j] === '/' && !cls) break;
        j += 1;
      }
      if (j < n && src[j] === '/') {
        let k = j + 1;
        while (k < n && isAlpha(src[k])) k += 1;
        out.push([i, 're', src.slice(i + 1, j)]);
        i = k; prev = 'v';
        continue;
      }
    }
    if (isAlnum(c) || c === '_' || c === '$') {
      let j = i;
      while (j < n && (isAlnum(src[j]) || src[j] === '_' || src[j] === '$')) j += 1;
      prev = WORD_OPS.has(src.slice(i, j)) ? 'op' : 'v';
      i = j;
      continue;
    }
    prev = c === ')' || c === ']' || c === '}' ? 'v' : 'op';
    i += 1;
  }
  return out;
}

const ESC = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };
const isHex2 = (t) => t.length === 2 && /^[0-9a-fA-F]{2}$/.test(t);

/** PURE: a JS string body's escapes read as the old tool read them. */
export function jsUnescape(s) {
  const out = [], n = s.length;
  let i = 0;
  while (i < n) {
    const c = s[i];
    if (c !== '\\' || i + 1 >= n) { out.push(c); i += 1; continue; }
    const d = s[i + 1];
    if (Object.prototype.hasOwnProperty.call(ESC, d)) { out.push(ESC[d]); i += 2; }
    else if (d === 'x' && i + 3 < n && isHex2(s.slice(i + 2, i + 4))) { out.push(String.fromCharCode(parseInt(s.slice(i + 2, i + 4), 16))); i += 4; }
    else if (d === 'u' && s.slice(i + 2, i + 3) === '{') {
      const j = s.indexOf('}', i + 3);
      try { if (j < 0) throw new RangeError('no brace'); out.push(pyChr(pyInt(s.slice(i + 3, j), 16))); i = j + 1; } catch { out.push(d); i += 2; }
    } else if (d === 'u' && s.slice(i + 2, i + 6).length === 4) {
      try { out.push(pyChr(pyInt(s.slice(i + 2, i + 6), 16))); i += 6; } catch { out.push(d); i += 2; }
    } else if (d === '\n') { i += 2; }
    else { out.push(d); i += 2; }
  }
  return out.join('');
}

/** PURE: the fixed texts a regex source spells between its metacharacters (an escaped metacharacter is its own text). */
export function regexChunks(pat) {
  const chunks = [], n = pat.length;
  let cur = [], i = 0;
  const end = () => { chunks.push(cur.join('')); cur = []; };
  while (i < n) {
    const c = pat[i];
    if (c === '\\' && i + 1 < n) {
      const d = pat[i + 1];
      if (isAlnum(d)) {
        if (d === 'n' || d === 't') cur.push(d === 'n' ? '\n' : '\t');
        else end();   // \s \d \w \b \x… \u… — a class or an escape, not a fixed text
        i += 2;
        continue;
      }
      cur.push(d); i += 2;
      continue;
    }
    if (c === '[') {
      end();
      let j = i + 1;
      while (j < n && pat[j] !== ']') j += pat[j] === '\\' ? 2 : 1;
      i = j + 1;
      continue;
    }
    if (c === '(') {
      end();
      i += 1;
      if (pat.slice(i, i + 1) === '?') {   // (?: (?= (?! (?<= (?<! (?<name>
        i += 1;
        const a = pat.slice(i, i + 1);
        if (a === ':' || a === '=' || a === '!') i += 1;
        else if (a === '<') {
          const b = pat.slice(i + 1, i + 2);
          if (b === '=' || b === '!') i += 2;
          else { const j = pat.indexOf('>', i); i = j > 0 ? j + 1 : i + 1; }
        }
      }
      continue;
    }
    if (c === '*' || c === '+' || c === '?') {
      if (cur.length) cur.pop();   // the quantified character is not fixed
      end(); i += 1;
      continue;
    }
    if (c === '{') {
      const j = pat.indexOf('}', i);
      const body = j > 0 ? pat.slice(i + 1, j) : '';
      if (body && [...body].every((ch) => isDigit(ch) || ch === ',')) {
        if (cur.length) cur.pop();
        end(); i = j + 1;
        continue;
      }
      cur.push(c); i += 1;
      continue;
    }
    if (c === '.' || c === ')' || c === '|' || c === '^' || c === '$') { end(); i += 1; continue; }
    cur.push(c); i += 1;
  }
  end();
  return chunks.filter((x) => x);
}

/** PURE: the texts a literal is judged by — a regex by its fixed chunks; a string (and a template piece) unescaped, and when it
 *  holds a backslash also read as a regex source. */
export function forms(kind, raw) {
  if (kind === 're') return regexChunks(raw);
  const text = jsUnescape(raw), out = [text];
  if (text.includes('\\')) out.push(...regexChunks(text));
  return out;
}

const TEXT = ['.js', '.mjs', '.cjs', '.css', '.html', '.json', '.md', '.txt', '.svg', '.sh', '.py', '.yaml', '.yml', '.toml'];
const textual = (p) => TEXT.some((x) => p.endsWith(x)) || !path.basename(p).includes('.');   // data/bin CLIs carry no extension
/** r7630: a scripts/ file a pin may name — a script (.mjs .js .cjs) or a text file under scripts/fixtures/. */
export const isScriptHolder = (p) => p.startsWith('scripts/') && (/\.(?:mjs|js|cjs)$/.test(p) || (p.startsWith('scripts/fixtures/') && textual(p)));
const isProduct = (p) => !p.startsWith('scripts/');
/** r7630 (5): a kept mark keeps a line only with its REASON in the mark's own comment (words beside the mark) — {marked, reason}. */
export function keptOf(line) {
  const s = String(line), i = s.indexOf(KEEP_MARK);
  if (i < 0) return { marked: false, reason: false };
  const slash = s.lastIndexOf('//', i), star = s.lastIndexOf('/*', i);
  let text;
  if (slash >= 0 || star >= 0) {   // its comment: a `//` one runs to the line's end (a `/*` inside it is its text); a `/* */` one to its close
    const a = slash >= 0 ? slash : star, e = slash >= 0 ? -1 : s.indexOf('*/', i);
    text = s.slice(a + 2, e >= 0 ? e : s.length);
  } else {   // a mark in a string (a leg's name): its reason is in the same literal
    const q = Math.max(s.lastIndexOf("'", i), s.lastIndexOf('"', i), s.lastIndexOf('`', i));
    if (q < 0) return { marked: true, reason: false };
    const e = s.indexOf(s[q], i + KEEP_MARK.length);
    text = s.slice(q + 1, e >= 0 ? e : s.length);
  }
  return { marked: true, reason: /\p{L}{3,}/u.test(text.split(KEEP_MARK).join('')) };   // every mark taken out: two marks are no reason
}
const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// Python's os.path.realpath never throws: a root that is not there (a test machine, the hosted runner) is read as written
const realOf = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };

/** THE SCAN — { lines, code } (code 0 / 1); throws Die (code 2) on a usage or git error. */
export function scan({ repo, base, tip, min = 16, strict = false, holders = HOLDERS, memoryBound = MEMORY_BOUND_BYTES, batchBytes = BATCH_BYTES }) {
  const mem = { bound: memoryBound, batch: batchBytes, used: 0, versions: 0, distinct: 0 };   // r7739: ONE budget for the whole scan
  const G = (args) => git(repo, args, undefined, mem), B = (specs) => blobs(repo, specs, mem);
  const revs = G(['rev-list', '--reverse', '--first-parent', `${base}..${tip}`]).toString('utf8').split('\n').filter(Boolean);
  // 1 · the product files BASE..TIP touched — by its net diff and by EVERY commit of the range (text added and then rewritten
  //     inside the range counts) — their removed lines, the lines around each change, and the versions that held text
  const removed = new Map(), touched = new Map(), nameSet = new Set(), binaryNames = new Set();
  const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
  const eat = (diffText) => {
    let cur = null;
    for (const line of diffText.split('\n')) {
      { const b = /^Binary files a\/(.+?) and (?:b\/.+|\/dev\/null) differ$/.exec(line); if (b) binaryNames.add(b[1]); }   // a step that removes text with no «-» line
      if (line.startsWith('--- ')) { cur = line.startsWith('--- a/') ? line.slice(6) : null; if (cur && !isProduct(cur) && !isScriptHolder(cur)) cur = null; if (cur) nameSet.add(cur); continue; }
      if (line.startsWith('+++ ') || line.startsWith('@@') || cur === null) continue;
      if (line.startsWith('-')) { push(removed, cur, line.slice(1)); push(touched, cur, line.slice(1)); }
      else if (line.startsWith(' ')) push(touched, cur, line.slice(1));
    }
  };
  eat(G(['diff', '--no-renames', '-U1', base, tip, '--', ...holders]).toString('utf8'));
  if (revs.length > 1) eat(G(['log', '-p', '--first-parent', '-m', '--no-renames', '-U1', '--format=', `${base}..${tip}`, '--', ...holders]).toString('utf8'));
  const names = [...nameSet].sort(byCode);
  const heldAt = [base, ...revs.slice(1).map((r) => `${r}^`)];   // every version a commit of the range changed FROM
  const text = B([...heldAt.flatMap((h) => names.map((f) => `${h}:${f}`)), ...names.map((f) => `${tip}:${f}`)]);
  // r7630: the same version of a file is read once (a file most commits of the range leave alone repeats) — the same answer
  const held = new Map(names.map((f) => [f, [...new Set(heldAt.map((h) => text.get(`${h}:${f}`)).filter((x) => x))]]));
  const after = new Map(names.map((f) => [f, text.get(`${tip}:${f}`) || '']));
  const remAll = names.flatMap((f) => removed.get(f) || []).join('\n');
  const tchAll = names.flatMap((f) => touched.get(f) || []).join('\n');
  const shingles = (s) => { const out = new Set(); for (let k = 0; k <= s.length - K; k++) out.add(s.slice(k, k + K)); return out; };
  const remSh = shingles(remAll), tchSh = shingles(tchAll);

  // 2 · every literal of every scripts/ file at TIP
  const scripts = G(['ls-tree', '-r', '--name-only', tip, '--', 'scripts']).toString('utf8').split('\n')
    .filter((p) => p.endsWith('.mjs') || p.endsWith('.js') || p.endsWith('.cjs'));
  const stext = B(scripts.map((p) => `${tip}:${p}`));
  const ci = stext.get(`${tip}:scripts/ci.mjs`) || '';
  const tier = (p) => {
    const b = path.basename(p), dot = b.lastIndexOf('.'), nm = dot >= 0 ? b.slice(0, dot) : b;
    for (const t of ['fast', 'heavy']) if (ci.includes(`name: '${nm}', tier: '${t}'`)) return t;
    return '—';
  };
  const cand = new Map();   // form → [[script, offset]]
  for (const p of scripts) {
    const src = stext.get(`${tip}:${p}`) || '';
    for (const [off, kind, raw] of literals(src)) {
      for (const fm of forms(kind, raw)) if (cpLen(pyStrip(fm)) >= min) push(cand, fm, [p, off]);
    }
  }

  // 3 · a finding: a touched file held it (at BASE or inside the range) and does not at TIP
  const findings = [];
  const remOf = new Map(names.map((f) => [f, (removed.get(f) || []).join('\n')]));
  for (const [fm, where] of cand) {
    const multi = fm.includes('\n');
    if (multi) {
      const pieces = fm.split('\n').filter((x) => cpLen(x) >= K);
      if (!pieces.length || !pieces.some((x) => tchSh.has(x.slice(0, K)) && tchAll.includes(x))) continue;
    } else if (!(remSh.has(fm.slice(0, K)) && remAll.includes(fm))) continue;
    // r7630: a one-line text a file held and holds no more sat on a line that a walked diff REMOVED from that file (every commit's
    // own diff is read) — so that file's own removed lines are asked first: the same answer, read from a few lines instead of every
    // version of every touched file (a touched ci.mjs is 1.5 MB a version). A file that any walked step diffs as BINARY (no «-»
    // lines there) is asked the old way.
    const hit = names.filter((f) => (multi || binaryNames.has(f) || remOf.get(f).includes(fm)) && !after.get(f).includes(fm) && held.get(f).some((h) => h.includes(fm)));
    if (hit.length) findings.push([fm, where, hit]);
  }

  // 4 · the class of each: is the text still in the product at TIP (another file), and was it common at BASE?
  const elsewhereTip = new Map(), elsewhereBase = new Map();
  if (findings.length) {
    const prod = (rev) => G(['ls-tree', '-r', '--name-only', rev, '--', ...PRODUCT]).toString('utf8').split('\n').filter((p) => p && textual(p));
    const tipFiles = prod(tip), baseFiles = prod(base);
    const allText = B([...tipFiles.map((p) => `${tip}:${p}`), ...baseFiles.map((p) => `${base}:${p}`)]);
    for (const [fm, , hit] of findings) {
      elsewhereTip.set(fm, tipFiles.filter((p) => !hit.includes(p) && (allText.get(`${tip}:${p}`) || '').includes(fm)));
      elsewhereBase.set(fm, baseFiles.filter((p) => !hit.includes(p) && (allText.get(`${base}:${p}`) || '').includes(fm)));
    }
  }
  const klass = (fm) => ((elsewhereBase.get(fm) || []).length ? 'GENERIC' : (elsewhereTip.get(fm) || []).length ? 'MOVED' : 'GONE');
  // SCRIPT (r7630): among the scripts/ holders — never the hit ones, never a file that pins the text (its own literal holds it)
  let scriptText = null;
  const scriptKlass = (fm, hit, where) => {
    if (!scriptText) {
      const list = (rev) => G(['ls-tree', '-r', '--name-only', rev, '--', 'scripts']).toString('utf8').split('\n').filter((p) => p && isScriptHolder(p));
      const tipS = list(tip), baseS = list(base), all = B([...tipS.map((p) => `${tip}:${p}`), ...baseS.map((p) => `${base}:${p}`)]);
      scriptText = { tipS, baseS, all };
    }
    const skip = new Set([...hit, ...where.map(([p]) => p)]);
    const at = (rev, files) => files.filter((p) => !skip.has(p) && (scriptText.all.get(`${rev}:${p}`) || '').includes(fm));
    const b = at(base, scriptText.baseS), t = at(tip, scriptText.tipS);
    return b.length ? { k: 'SCRIPT · GENERIC', extra: ` — ${b.length} other scripts/ file(s) held it at BASE too` } : t.length ? { k: 'SCRIPT · MOVED', extra: ` — now in ${t.slice(0, 3).join(', ')}` } : { k: 'SCRIPT · GONE', extra: '' };
  };

  const rows = [];
  for (const [fm, where, hit] of findings) {
    for (const [p, off] of where) {
      const own = hit.filter((f) => f !== p);   // r7630: a literal is never judged against its own file
      if (!own.length) continue;
      const prodHit = own.filter(isProduct), scrHit = own.filter((f) => !isProduct(f));
      const src = stext.get(`${tip}:${p}`);
      let ln = 1;
      for (let q = src.indexOf('\n'); q >= 0 && q < off; q = src.indexOf('\n', q + 1)) ln += 1;
      const line = src.split('\n')[ln - 1], mark = keptOf(line), base = { p, ln, t: tier(p), fm, line, kept: mark.reason, bare: mark.marked && !mark.reason };
      // a hit of both kinds is two rows: the product's (its own class) and the scripts' (theirs) — neither hides the other
      if (prodHit.length) rows.push({ ...base, hit: prodHit, k: klass(fm), sextra: null, script: false });
      if (scrHit.length) { const sk = scriptKlass(fm, own, where); rows.push({ ...base, hit: scrHit, k: sk.k, sextra: sk.extra, script: true }); }
    }
  }
  rows.sort((a, b) => byCode(a.p, b.p) || a.ln - b.ln);
  const kept = rows.filter((r) => r.kept), live = rows.filter((r) => !r.kept);
  const isGen = (r) => r.k === 'GENERIC' || r.k === 'SCRIPT · GENERIC';
  const real = live.filter((r) => !r.script && !isGen(r)), scriptReal = live.filter((r) => r.script && !isGen(r)), generic = live.filter(isGen);
  const fail = [...real, ...scriptReal, ...(strict ? generic : [])];
  const prodNames = names.filter(isProduct), scriptNames = names.filter((f) => !isProduct(f));
  const lines = [];
  const walked = revs.length > 1 ? `, ${revs.length} commit(s) walked` : '';
  lines.push(`stale-pins ${base.slice(0, 9)}..${tip.slice(0, 9)}: ${prodNames.length} product file(s) touched${scriptNames.length ? `, ${scriptNames.length} scripts/ file(s) touched` : ''}${walked}, ${scripts.length} scripts/ files read, `
    + `${real.length} finding(s)` + (scriptReal.length ? ` + ${scriptReal.length} script` : '') + (generic.length ? ` + ${generic.length} generic` : '') + (kept.length ? ` + ${kept.length} kept` : ''));
  const show = (group) => {
    for (const r of group) {
      const s = r.fm.replace(/\n/g, '\\n');
      let extra = '';
      if (r.script) extra = r.sextra;
      else if (r.k === 'MOVED') extra = ` — now in ${elsewhereTip.get(r.fm).slice(0, 3).join(', ')}`;
      else if (r.k === 'GENERIC') extra = ` — ${elsewhereBase.get(r.fm).length} other product file(s) held it at BASE too`;
      if (r.bare) extra += ` — its «${KEEP_MARK}» mark gives no reason, so it keeps nothing: write why in the same comment`;
      lines.push(`${r.p}:${r.ln} [${r.t}] ${r.k} ⇐ ${r.hit.join(', ')}: «${cpCut(s, 110)}${cpLen(s) > 110 ? '…' : ''}»${extra}`);
      lines.push(`    ${cpCut(pyStrip(r.line), 200)}`);
    }
  };
  for (const [title, group] of [['FINDINGS (GONE / MOVED)', real], ['SCRIPT (text another script held — GONE / MOVED)', scriptReal], ['GENERIC (common text — fails only with --strict)', generic], ['KEPT (marked «stale-pins: kept» with its reason)', kept]]) {
    if (group.length) { lines.push(`— ${title}`); show(group); }
  }
  if (real.length || scriptReal.length) {
    lines.push('Each finding names text the range removed from the product or from another script: move the pin / anchor in the same commit (MOVED: '
      + 're-point it at the file that holds the text now), or — a deliberate absence check or an older-tree fallback — '
      + 'mark its line «stale-pins: kept — <why>», the reason in the same comment.');
  }
  return { lines, code: fail.length ? 1 : 0, stats: { versions: mem.versions, distinct: mem.distinct, bytes: mem.used } };
}

/** THE COMMAND LINE — its exit code; `lanes` is the root a repository must sit under (a suite hands its own scratch root). */
export function main(argv, { cwd = process.cwd(), lanes = LANES, out = (s) => process.stdout.write(s + '\n'), err = (s) => process.stderr.write(s + '\n'), memoryBound = MEMORY_BOUND_BYTES, batchBytes = BATCH_BYTES } = {}) {
  try {
    let repo = null, mn = 16, strict = false;
    const pos = [];
    for (let k = 0; k < argv.length; k++) {
      const a = argv[k];
      if (a === '--repo') repo = argv[++k] === undefined ? null : argv[k];
      else if (a === '--min') { const v = pyInt(argv[++k] === undefined ? '' : argv[k], 10); if (v === null) die('--min takes a number'); mn = v; }
      else if (a === '--strict') strict = true;
      else if (a === '-h' || a === '--help') { out(HELP); return 0; }
      else if (a.startsWith('-')) die(`unknown option ${a} (see --help)`);
      else pos.push(a);
    }
    if (pos.length !== 2) die(USAGE);
    if (mn < K) die(`--min is at least ${K}`);
    const top = spawnSync('git', ['-C', repo || cwd, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', env: gitEnvFrom(process.env) });
    if (top.status !== 0) die('not inside a git repository (use --repo)');
    const root = realOf(top.stdout.trim());
    if (!(root + '/').startsWith(realOf(lanes) + '/')) die(`${root} is not under ${lanes} — this tool reads the lanes repository only`);
    const rev = (r) => git(root, ['rev-parse', '--verify', '--quiet', r + '^{commit}']).toString('utf8').trim();
    const r = scan({ repo: root, base: rev(pos[0]), tip: rev(pos[1]), min: mn, strict, memoryBound, batchBytes });
    for (const l of r.lines) out(l);
    return r.code;
  } catch (e) {
    if (e instanceof Die) { err(`stale-pins: ${e.message}`); return e.code; }
    throw e;
  }
}

// the help: a constant (the old tool printed its docstring; this file never reads its own text — test-self-reading-suites)
const HELP = [
  'stale-pins — before you line: which suite lines still name text your range REMOVED from the product or from another script.',
  '',
  USAGE,
  '',
  '  BASE, TIP   two revisions of the lanes repository (BASE..TIP is the range judged)',
  '  --repo DIR  the repository / worktree to read (default: the one the current directory is in); under /var/tmp/vibespace-lanes',
  '  --min N     the shortest text judged, in characters (default 16)',
  '  --strict    a GENERIC finding fails the run too',
  '',
  'Git only (diff, ls-tree, cat-file): the files the range changed under src/, public/, data/bin/, server.js and scripts/ (its scripts',
  'and fixtures); every string, template and regex literal of every scripts/ file at TIP. A literal is a finding when a changed file held',
  'it (at BASE or a commit of the range) and holds it no more at TIP — never against its own file. Classes: GONE · MOVED · GENERIC',
  '(apart; fails only with --strict) · SCRIPT · GONE / MOVED / GENERIC (the holder is a script) · KEPT (marked «stale-pins: kept» with its',
  'reason in the same comment). Exit 1 on a GONE / MOVED / SCRIPT finding (a GENERIC one with --strict), 0 on none, 2 on a usage or git error.',
  'Its memory: at most 1 GiB of git\'s answers, each distinct file version read once; a range past it is refused by name (exit 2).',
].join('\n');
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
