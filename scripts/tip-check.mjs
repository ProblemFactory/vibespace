#!/usr/bin/env node
// THE ONE CHECK BEFORE A TIP IS HANDED OVER (主开发 r15196, lane bl-tests-a, 2026-12-22).
//
//   nice -n 19 node scripts/tip-check.mjs --base=<sha>     the tree this script stands in, as it is now, against <sha>
//   … --tree=<dir>                                          another checkout, read with this script's table (the proof's road)
//   … --whole                                               every check over the whole tree (slower; the small world's own control)
//
// Why: in four days 491 tips were gated; of 185 with a red, 101 had a census or a pin red — a row or a quoted line that had not moved
// with the code — and 35 had nothing else. Each of those is a certain red that a reading of the diff can name before the gate is asked.
// Three parts, one page:
//   A  THE TABLES: the suites' own checks (TABLES below, each named by its words), read by scripts/lib/suite-slice.mjs — the suite's own
//      lines over the tree, in a read-only world; no suite runs, no rule is written twice; what a line says is what the gate would say
//   B  THE PINS: every text and every regular expression a suite holds that the diff takes out of the file it names — gone, or standing
//      another number of times where the suite counts it (a split's length, a match's length, an anchor that must stand once)
//   C  NOT READ, by name: a check whose reading needs what the read-only world refuses, and what this script never reads
// It starts nothing but git's questions and writes nothing. A find is a hint, the gate stays the judge. Exit 0: clean; 1: finds; 2: no reading.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readOnlyWorld, UNSAID } from './lib/suite-slice.mjs';

const acorn = createRequire(import.meta.url)('acorn');
const HERE = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const CODE = /^(?:src\/|server\.js$|data\/bin\/)/, SRC = /^(?:src\/|server\.js$)/, SCRIPTS = /^scripts\/.*\.(?:mjs|js|cjs|json)$/, DOCS = /^(?:docs\/|CLAUDE\.md$|package\.json$)/;
const either = (...rs) => ({ test: (f) => rs.some((r) => r.test(f)) });
/** One row a check: the suite, the changed files that can move it (its own suite, and any script or fixture it names, always can), its words;
 *  «?words»: a line the suite prints only when something is stale.
 *  'namers': the changed files and the suites that name one of them are read (an anchor of another suite stands where it stood).
 *  'each': the rule judges every suite by itself (and costs a minute over them all), so the changed ones alone are read. */
export const TABLES = Object.freeze([
  ['test-sync-fs-census', SRC, ['sites is claimed by a row', "every row's count is exact", 'the owed rows are the']],
  ['test-loop-child-census', SRC, ['is a row with its exact count']],
  ['test-deferred-save-census', SRC, ['every call site has a row', 'every row names a function that still calls a save', 'every verdict is of the closed set', 'every verdict holds in the code']],
  ['test-store-writer-dropped-census', SRC, ['producers handed to the store writer', 'callers of the synchronous flush']],
  ['test-positional-read-census', SRC, ['every positional read under src/']],
  ['test-data-store-census', SRC, ['is in its module exactly once', "is in its file's row"]],
  ['test-start-door-census', SRC, ['every start that hands a folder', 'every door asks, ONE site']],
  ['test-session-schema', SRC, ['is registered in src/session-schema.js']],
  ['test-held-words', SRC, ['code of the tree is classified', 'ending in unread / unreadable has a class']],
  ['test-card-lines', SRC, ['every minting site is a row', "every Map and Set the page's view makes", 'every session field the code makes']],
  ['test-todos-held-census', SRC, ['For-you store is a row']],
  ['test-store-write-census', SRC, ['every urgent or rank-0 writer is a row', 'the CHAIN pinned by scope']],
  ['test-peer-text-census', CODE, ['every piece a print line', 'every fromName the tree writes']],
  ['test-stop-rung', CODE, ['r9097 THE CENSUS']],
  ['test-integration-registry', either(SRC, SCRIPTS), ["nothing outside the route calls the store's test("]],
  ['test-self-reading-suites', SCRIPTS, ['every self-reader has a row with its classes', 'every row is still a self-reader', "every file citing a script's line has a row"]],
  ['test-planted-pid-census', SCRIPTS, ['r11210 (2)']],
  ['test-agent-end-census', SCRIPTS, ['no start shape is UNSEEN', 'no row is dead', 'every row holds:']],
  ['test-pid-identity', SCRIPTS, ['no suite signals more numbers than its row holds']],
  ['test-ci-gate', SCRIPTS, ['every heavy row names a category', 'every fast row obeys THE TIER RULE', 'the over-list == the fast rows', 'every literal sha a script reads']],
  ['test-ci-gate-hosts', SCRIPTS, ['every hosted suite has a time on the runner']],
  ['test-ci-gate-scripts', /^scripts\/test-/, ['no literal wall-clock bound under'], 'each'],
  ['test-egress-census', /^scripts\/(?:ci\.mjs|egress-carried-rows\.json)$/, ['the CARRIED rows are exactly']],
  ['test-anchor-census', either(CODE, SCRIPTS), ['?ANCHOR ('], 'namers'],
  ['test-journal-names', CODE, ['no NEW person-given or blind journal line']],
  ['test-record-clear-census-interp', CODE, ['whose text field reaches a sink is classified', 'I no dead row (every receiver', 'is of a class the sink allows AND shows it', 'that reach the five stores write no file']],
  ['test-jobs-side-files', CODE, ['every caller of the engine\'s lookup', 'every not-ready gate outside']],
  ['test-changelog-style', /^CHANGELOG/, ['bullets, 0 problems']],
  ['test-architecture', either(CODE, SCRIPTS), ['signal/alive sites', 'every row names a live site']],
  ['test-architecture', SRC, ['reader files (', 'every row names a live reader']],
  ['test-architecture', SRC, ['THE START CENSUS', 'no file branches on a member id more often']],
  ['test-architecture', SRC, ["every sync write inside a named store's sites", "every write row's site really times"]],
  ['test-architecture', SRC, ['each a literal row of the table', 'every product line naming the temp folder']],
  ['test-architecture', SCRIPTS, ["every chrome suite pre-sets 'vs-onboarded'", 'every driver line a suite writes']],
  ['test-architecture', SCRIPTS, ['THE ORDER (stated as', 'take the scratch import first']],
  ['test-architecture', SCRIPTS, ['every suite with such a read says', 'THE ENVIRONMENT IS BUILT, its table held both ways']],
  ['test-architecture', either(SRC, SCRIPTS), ["THE HUB'S OWN KNOBS:"]],
  ['test-architecture', DOCS, ['line is ≤ 300 characters or a moved', 'no INDEX line stranded', "past package.json's"]],
]);
/** What this script never reads, said on every page. */
export const NEVER = 'behaviour (what a suite does by running), a pin whose text is built at run time, a check without a row in TABLES';

// ── B: the pins ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const count = (text, s) => { let n = 0; for (let i = text.indexOf(s); i >= 0; i = text.indexOf(s, i + s.length)) n++; return n; };
const PINNED = either(CODE, /^public\/[^/]+$/, /^scripts\/.*\.mjs$/, /^\.github\//);
const ONCE = new Set(['anchored', 'editAnchor', 'replaceOnce', 'swap', 'cut']);
/** The hunks of one file: the old and the new lines of each, with `ctx` lines around. */
export function regionsOf(was, now, diff, ctx) {
  const a = was.split('\n'), b = now.split('\n'), out = [];
  for (const m of diff.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
    const [o, on, n, nn] = [+m[1], m[2] === undefined ? 1 : +m[2], +m[3], m[4] === undefined ? 1 : +m[4]], os = on ? o - 1 : o, ns = nn ? n - 1 : n;
    out.push([a.slice(Math.max(0, os - ctx), os + on + ctx).join('\n'), b.slice(Math.max(0, ns - ctx), ns + nn + ctx).join('\n')]);
  }
  return out;
}
/** The texts and the regular expressions a suite holds, each with how it is used: { text | re, line, use }. */
export function pinsOf(ast, src) {
  const out = [], up = [];
  const line = (i) => src.slice(0, i).split('\n').length;
  const constant = (n) => (n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : n.type === 'BinaryExpression' && n.operator === '+' ? ((l, r) => (l === null || r === null ? null : l + r))(constant(n.left), constant(n.right)) : null);
  // how the call around a text or a pattern uses it: 'once' (an edit's anchor), a COUNT held against a number written there (`split(x).length - 1
  // === 2`, `(s.match(re) || []).length >= 1`, `count(s, x) === 1`: { op, n, plus }), or 'holds' (its presence alone is read)
  const useOf = () => {
    let k = up.length - 1; const p = up[k]; if (!p || p.type !== 'CallExpression') return 'holds';
    const name = p.callee.type === 'Identifier' ? p.callee.name : p.callee.property && p.callee.property.name;
    if (ONCE.has(name)) return 'once';
    const asks = /^(?:split|match|matchAll)$/.test(name || ''); let plus = name === 'split' ? 1 : 0, len = !asks && /count|times|occur/i.test(name || '');
    for (k--; k >= 0; k--) {
      const n = up[k];
      if (n.type === 'MemberExpression' && !n.computed && n.property.name === 'length') { len = true; continue; }
      if (/^(?:LogicalExpression|SpreadElement|ArrayExpression)$/.test(n.type) && !len) continue;
      if (n.type !== 'BinaryExpression' || !len) return 'holds';
      const [l, r] = [n.left, n.right].map((x) => (x.type === 'Literal' && typeof x.value === 'number' ? x.value : null));
      if (n.operator === '-' && r !== null) { plus -= r; continue; }
      if (r !== null && /^(?:[=!]==?|[<>]=?)$/.test(n.operator)) return { op: n.operator, n: r, plus };
      return l !== null && /^[=!]==?$/.test(n.operator) ? { op: n.operator, n: l, plus } : 'holds';
    }
    return 'holds';
  };
  (function go(n) {
    const c = constant(n);
    if (c !== null && c !== undefined) { if (c.length >= 12 && /[^\w-]/.test(c)) out.push({ text: c, at: n.start, end: n.end, use: useOf() }); return; }
    if (n.type === 'Literal' && n.regex) { if (quoted(n.regex.pattern).length >= QUOTED) out.push({ re: n.regex, at: n.start, end: n.end, use: useOf() }); return; }
    if (n.type === 'ImportDeclaration') return;
    up.push(n);
    for (const k in n) { if (k === 'type' || k === 'start' || k === 'end' || k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') go(x); } else if (v && typeof v.type === 'string') go(v); }
    up.pop();
  })(ast);
  for (const p of out) Object.defineProperty(p, 'line', { get: () => line(p.at) });
  return out;
}
/** The longest run of plain characters a pattern asks for: a pattern with a long one quotes a line; one without is a scan over many files. */
export const quoted = (pattern) => { let best = '', run = ''; for (const m of pattern.matchAll(/\\([\s\S])|\[(?:\\[\s\S]|[^\]\\])*\]|[\s\S]/g)) { const c = m[1] !== undefined ? (/\w/.test(m[1]) ? '' : m[1]) : m[0].length === 1 && !/[.*+?^${}()|[\]]/.test(m[0]) ? m[0] : ''; run = c ? run + c : ''; if (run.length > best.length) best = run; } return best; };
const RE_MS = 60, QUOTED = 10, COMMON = 3;
const sandbox = vm.createContext({});
const COUNTER = new vm.Script('ps.map(({ p, f }) => { const r = new RegExp(p, f); return ts.map((t) => { r.lastIndex = 0; let n = 0, m; while (n < 200 && (m = r.exec(t))) { n++; if (!m[0].length) r.lastIndex++; } return n; }); })');
const flagsOf = (f) => [...new Set([...f.replace(/[yd]/g, ''), 'g'])].join('');
/** How often each regular expression finds something in each text; null for one that does not end inside RE_MS (no loop is held). */
export function reCounts(res, texts) {
  const ask = (list, ms) => { sandbox.ps = list.map((r) => ({ p: r.pattern, f: flagsOf(r.flags) })); sandbox.ts = texts; try { return Array.from(COUNTER.runInContext(sandbox, { timeout: ms }), (x) => Array.from(x)); } catch { return null; } };
  return ask(res, RE_MS * 4) || res.map((r) => { const g = ask([r], RE_MS); return g ? g[0] : null; });
}
const meant = ({ op, n, plus }, c) => { const v = c + plus; return op[0] === '=' ? v === n : op[0] === '!' ? v !== n : op === '>=' ? v >= n : op === '<=' ? v <= n : op === '>' ? v > n : v < n; };
export function stalePins({ world, base, changed, scripts, budgetMs = 20000 }) {
  const finds = [], slow = new Set(), t0 = Date.now(), files = []; let read = 0, over = false;
  const APART = '\n\u0000\n';
  for (const f of changed.filter((x) => PINNED.test(x))) {
    const w = world.git(['show', `${base}:${f}`], { encoding: 'utf8' }); if (w.status !== 0) continue;   // a new file: nothing pinned it
    let now = ''; try { now = world.textOf(path.join(world.root, f)); } catch { /* taken away: every pin on it is stale */ }
    const diff = world.git(['diff', '-U0', '--no-color', '--no-ext-diff', base, '--', f], { encoding: 'utf8' }).stdout, side = (ctx) => { const g = regionsOf(w.stdout, now, diff, ctx); return [g.map((x) => x[0]).join(APART), g.map((x) => x[1]).join(APART)]; };
    files.push({ f, named: new RegExp(`['"\`/]${path.basename(f).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`]`), was: w.stdout, now, near: side(3), far: side(40) });
  }
  // which of a list's pins a file's change can have moved: by the lines around its hunks first, then over the whole file
  const moved = (list, x, s) => {
    const texts = list.filter((p) => p.text !== undefined && count(x.near[0], p.text) !== count(x.near[1], p.text)).map((p) => ({ p, n: count(x.was, p.text), m: count(x.now, p.text) }));
    const res = list.filter((p) => p.re), far = res.length ? reCounts(res.map((p) => p.re), x.far) : [], cand = res.filter((p, i) => { if (!far[i]) slow.add(`${s}:${p.line}`); return far[i] && far[i][0] !== far[i][1]; });
    const whole = cand.length ? reCounts(cand.map((p) => p.re), [x.was, x.now]) : [];
    cand.forEach((p, i) => { if (!whole[i]) slow.add(`${s}:${p.line}`); else texts.push({ p, n: whole[i][0], m: whole[i][1] }); });
    return texts.filter(({ n, m }) => n && n !== m);
  };
  // a text that stands in COMMON other files of its kind is a way of writing, no line of this file: the suite that holds it means a rule
  const KINDS = [['src', 'server.js', 'data/bin', 'public'], ['scripts'], ['.github']], commons = new Map();
  const common = (f, p) => {
    const text = (p.text !== undefined ? p.text : quoted(p.re.pattern)).split('\n').sort((a, b) => b.length - a.length)[0], kind = KINDS.find((k) => k.some((d) => f === d || f.startsWith(`${d}/`))), key = `${kind[0]}|${text}`;
    if (!commons.has(key)) { const g = world.git(['grep', '-l', '-F', '-e', text, base, '--', ...kind], { encoding: 'utf8' }); commons.set(key, g.stdout.split('\n').filter(Boolean).map((l) => l.slice(base.length + 1))); }
    if (commons.get(key).filter((x) => x !== f && x !== p.of).length >= COMMON) return true;
    // a frozen copy the suite names (scripts/fixtures/, as the tip has it: often made by this same diff) holds the text: it is held of that copy
    const kept = `scripts/fixtures|${text}`; if (!commons.has(kept)) { const g = world.git(['grep', '-l', '-F', '-e', text, '--', 'scripts/fixtures'], { encoding: 'utf8' }); commons.set(kept, g.stdout.split('\n').filter(Boolean)); }
    return commons.get(kept).some((x) => x !== f && p.src.includes(path.basename(x)));
  };
  if (files.length) for (const s of scripts) {
    if (Date.now() - t0 > budgetMs) { over = true; break; }
    let src; try { src = world.textOf(path.join(world.root, s)); } catch { continue; }
    const on = files.filter((x) => x.f !== s && (x.named.test(src) || (/^src\/server\/channels-/.test(x.f) && src.includes('engineSource'))));
    if (!on.length) continue;
    read++;
    // the suite's texts and patterns by its TOKENS first; its parse (how each is used) only when one of them moved
    const quick = tokensOf(src); if (!quick || !on.some((x) => moved(quick, x, s).length)) continue;
    // a text the suite did not hold at the base was written with this diff in view (a red copy quoting the line it replaces): no pin of it
    let old = null; if (changed.includes(s)) { const w = world.git(['show', `${base}:${s}`], { encoding: 'utf8' }); old = w.status === 0 ? w.stdout : ''; }
    let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true }); } catch { continue; }
    const pins = pinsOf(ast, src), seen = new Set();
    for (const x of on) for (const { p, n, m } of moved(pins, x, s)) {
      if (typeof p.use === 'object' ? !meant(p.use, n) || meant(p.use, m) : !(m === 0 || (p.use === 'once' && n === 1))) continue;   // it stood as it was meant at the base, and does not now
      if (old !== null && !old.includes(src.slice(p.at, p.end))) continue;
      const what = p.text !== undefined ? `«${p.text}»` : `/${p.re.pattern}/`, key = `${x.f}|${what}`;
      if (seen.has(key)) continue; seen.add(key); if (common(x.f, { ...p, of: s, src })) continue;
      finds.push({ suite: s, line: p.line, file: x.f, what, was: n, now: m, use: p.use });
    }
  }
  return { finds, slow: [...slow], read, files: files.length, over };
}
/** The strings and patterns of a script by its tokens alone (null: it cannot be read so). */
function tokensOf(src) {
  const out = [], put = (o, at) => out.push(Object.defineProperty({ ...o, at }, 'line', { get: () => src.slice(0, at).split('\n').length }));
  try {
    for (const t of acorn.tokenizer(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true })) {
      if ((t.type === acorn.tokTypes.string || t.type === acorn.tokTypes.template) && typeof t.value === 'string' && t.value.length >= 6) put({ text: t.value }, t.start);
      else if (t.type === acorn.tokTypes.regexp && quoted(t.value.pattern).length >= QUOTED) put({ re: { pattern: t.value.pattern, flags: t.value.flags } }, t.start);
    }
  } catch { return null; }
  return out;
}

// ── A: the tables, and the page ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** The rows a diff can move: by their own scope, or because the suite, or a script or fixture it names, is itself in the diff. */
export function rowsFor(changed, textOf, tables = TABLES) {
  const own = changed.filter((f) => /^scripts\//.test(f));
  return tables.filter(([suite, scope]) => { if (changed.some((f) => scope.test(f))) return true; let t = ''; try { t = textOf(`scripts/${suite}.mjs`); } catch { return false; } return own.some((f) => f === `scripts/${suite}.mjs` || t.includes(path.basename(f))); });
}
export async function tipCheck({ root, base, tables = TABLES, whole = false }) {
  const t0 = Date.now(), world = Object.assign(readOnlyWorld(root), { root }), lines = (a) => a.split('\0').filter(Boolean);
  const ask = (args) => { const r = world.git(args, { encoding: 'utf8' }); if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${String(r.stderr).trim().slice(0, 200)}`); return r.stdout; };
  const from = ask(['rev-parse', '--verify', `${base}^{commit}`]).trim(), at = ask(['rev-parse', 'HEAD']).trim();
  const changed = lines(ask(['diff', '--name-only', '-z', '--no-renames', from])), scripts = lines(ask(['ls-files', '-z', '--', 'scripts'])).filter((f) => /\.mjs$/.test(f));
  const unheld = lines(ask(['ls-files', '-z', '--others', '--exclude-standard', '--', 'src', 'scripts', 'docs', 'data/bin']));
  const out = { from, at, changed, unheld, tables: [], pins: null, ms: {} };
  const rows = rowsFor(changed, (f) => world.textOf(path.join(root, f)), tables);
  // each row's checks are first asked twice in a small world — the changed files alone, as they were and as they are: when all they came
  // to hold there is the same, the diff moved nothing they read; else (or when they do not stand there) the whole tree is read
  const was = readOnlyWorld(root, { view: { only: changed, base: from } }), now = readOnlyWorld(root, { view: { only: changed } });
  const told = async (w, rel, words) => { try { return await w.told(rel, words); } finally { w.forget(); } };   // a view's trees are let go before the next is read
  const namers = () => {
    const names = changed.filter((f) => CODE.test(f) || /^public\//.test(f)).map((f) => path.basename(f)), engine = changed.some((f) => /^src\/server\/channels-/.test(f));
    const on = names.length ? scripts.filter((s) => { let t = ''; try { t = world.textOf(path.join(root, s)); } catch { return false; } return names.some((n) => t.includes(n)) || (engine && t.includes('engineSource')); }) : [];
    return readOnlyWorld(root, { view: { only: [...new Set([...changed, ...on])] } });
  };
  const alone = readOnlyWorld(root, { view: { only: changed, hide: /^scripts\/test-/ } });
  for (const [suite, , words, how] of rows) {
    const t = Date.now(), rel = `scripts/${suite}.mjs`;
    const w = whole ? null : how === 'each' ? alone : how === 'namers' ? namers() : null;
    if (w) { for (const r of await w.read(rel, words)) out.tables.push({ suite, ...r }); w.forget(); out.ms[suite] = Date.now() - t; continue; }
    const a = whole ? null : await told(was, rel, words), b = a === null ? null : await told(now, rel, words);
    if (a !== null && a === b) out.tables.push(...words.map((w) => ({ suite, words: w, said: '=' })));
    else for (const r of await world.read(rel, words)) out.tables.push({ suite, ...r });
    const ms = Date.now() - t; out.ms[suite] = (out.ms[suite] || 0) + ms; world.forget();
  }
  // this table's own words: a check reworded in the tree the table stands in leaves its row dead (test-tip-check ⑥ is red then)
  if (root === HERE) for (const x of out.tables) if (x.why === UNSAID) Object.assign(x, { said: '✗', line: `✗ TABLES names a check «${x.words}» that ${x.suite} does not say — move the words (scripts/tip-check.mjs)`, suite: 'test-tip-check', why: undefined });
  const t = Date.now(); out.pins = stalePins({ world, base: from, changed, scripts }); out.ms.pins = Date.now() - t;
  out.ms.all = Date.now() - t0;
  return out;
}
const clip = (s, n) => { const t = String(s).replace(/\s+/g, ' '); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
export function pageOf(r, { most = 40 } = {}) {
  const red = r.tables.filter((x) => x.said === '✗'), green = r.tables.filter((x) => x.said === '✓'), same = r.tables.filter((x) => x.said === '='), unread = r.tables.filter((x) => !x.said), P = r.pins, L = [];
  L.push(`tip-check ${r.at.slice(0, 9)} against ${r.from.slice(0, 9)}: ${r.changed.length} changed files · ${red.length + P.finds.length ? `${red.length} table(s) and ${P.finds.length} pin(s) stale` : 'CLEAN'} · ${(r.ms.all / 1000).toFixed(1)} s`);
  if (red.length) L.push('A · THE TABLES (the suite\'s own line):', ...red.flatMap((x) => [x.line, ...(x.more || [])].slice(0, 12).map((l) => `  ${x.suite} ${clip(l, 520)}`)));
  if (P.finds.length) L.push('B · THE PINS (a text or a pattern a suite holds of a changed file):', ...P.finds.slice(0, most).map((x) => `  ${x.suite}:${x.line} holds ${clip(x.what, 150)} — ${x.file}: ${x.was} → ${x.now}${x.now ? (typeof x.use === 'object' ? ` (it counts them: ${x.use.op} ${x.use.n - x.use.plus})` : ' (it must stand once)') : ''}`), ...(P.finds.length > most ? [`  … and ${P.finds.length - most} more`] : []));
  L.push(`read: ${green.length + red.length + same.length} checks of ${new Set(r.tables.filter((x) => x.said).map((x) => x.suite)).size} suites (${same.length} hold the same over the changed files as at the base, ${green.length + red.length} read over the whole tree), the pins of ${P.read} scripts on ${P.files} changed files${P.over ? ' — CUT at its time, the rest not read' : ''}`);
  if (unread.length) L.push('NOT READ:', ...unread.map((x) => `  ${x.suite} «${clip(x.words, 60)}»: ${clip(x.why, 200)}`));
  if (P.slow.length) L.push(`NOT READ: ${P.slow.length} regular expression(s) that did not end in ${RE_MS} ms: ${P.slow.slice(0, 6).join(', ')}${P.slow.length > 6 ? ', …' : ''}`);
  if (r.unheld.length) L.push(`NOT READ: ${r.unheld.length} file(s) git does not hold yet: ${r.unheld.slice(0, 6).join(', ')}`);
  L.push(`never read here: ${NEVER}`);
  return L.join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const arg = (n) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : null; };
  const root = fs.realpathSync(arg('tree') || HERE), base = arg('base');
  if (!base) { console.error('usage: node scripts/tip-check.mjs --base=<sha> [--tree=<checkout>] [--json]'); process.exitCode = 2; }
  else {
    try {
      const r = await tipCheck({ root, base, whole: process.argv.includes('--whole') });
      console.log(process.argv.includes('--json') ? JSON.stringify(r) : pageOf(r));
      process.exitCode = r.tables.some((x) => x.said === '✗') || r.pins.finds.length ? 1 : 0;
    } catch (e) { console.error(`tip-check: no reading — ${e.message}`); process.exitCode = 2; }
  }
}
