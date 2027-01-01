#!/usr/bin/env node
// THE USER CHANGELOG'S STYLE GATE (fast, in-process). The owner's 2026-09-29
// ask: the changelog a user reads is written for the person using VibeSpace,
// in the interface's language, not the engineers' record it had become
// (headings of hundreds of characters, lane / round / suite names, quotes of
// messages). The rules live in docs/changelog-style.md; their executable form
// is the PURE src/changelog-style.js; this suite runs it over the real files:
//   ① CHANGELOG.md / CHANGELOG.zh.md / CHANGELOG.ja.md lint clean WHOLE — the
//      title + one intro line, `## <version> — <YYYY-MM-DD>` headings newest
//      first with non-increasing dates, known sections in order, one-line
//      bullets under the length limit (en 160 / zh 90 / ja 90 code points),
//      no engineering words, no CJK in the English file, the exact
//      Maintenance line;
//   ② the translations have the English file's structure (same versions,
//      dates, sections, bullet counts);
//   ③ every version from 2.369.198 on has its section in the engineering log
//      (docs/changelog-engineering.md) — each release writes both;
//   ④ the newest version is package.json's — or the NEXT one by the day of its
//      entry: a branch writes the release entry before package.json is
//      bumped, and the bump makes them equal; a release is numbered
//      year.month.nth (since 2027-01), no number left out and none twice;
//   ⑤ controls: planted copies of the real files (written into this run's
//      scratch dir, never the checkout) each go RED by the rule they break,
//      and patched copies of the module without that rule let the same plant
//      through — so every rule is what catches its plant;
//   ⑦ the numbers by month are in their order, behind every older one, for
//      each place of the product that compares two of ours, and fit its form;
//   ⑧ a long list of versions stands by its months in the Update dialog.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 600) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const t0 = Date.now();

const S = require(path.join(REPO, 'src/changelog-style.js'));
const FILES = { en: 'CHANGELOG.md', zh: 'CHANGELOG.zh.md', ja: 'CHANGELOG.ja.md' };
const TEXT = {
  en: fs.readFileSync(path.join(REPO, 'CHANGELOG.md'), 'utf8'),
  zh: fs.readFileSync(path.join(REPO, 'CHANGELOG.zh.md'), 'utf8'),
  ja: fs.readFileSync(path.join(REPO, 'CHANGELOG.ja.md'), 'utf8'),
};
const LOG = fs.readFileSync(path.join(REPO, 'docs/changelog-engineering.md'), 'utf8');
const PKG = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8')).version;
const newestAllowed = (x, pkg = PKG) => x.version === pkg || x.version === S.nextOf(pkg, x.date);   // x: {version, date} of an entry
const rulesOf = (problems) => [...new Set(problems.map((p) => p.rule))];
const show = (problems) => problems.slice(0, 6).map((p) => p.message);

console.log('— ① the three files lint clean, whole');
for (const lang of S.LANGS) {
  const vs = S.versionsOf(TEXT[lang]);
  const bullets = (TEXT[lang].match(/^- /gm) || []).length;
  const problems = S.lint(TEXT[lang], lang);
  ok(`${FILES[lang]} (${lang}): ${vs.length} versions, ${bullets} bullets, 0 problems`, problems.length === 0 && vs.length > 100, show(problems));
  ok(`${FILES[lang]} starts with "${S.TITLE[lang]}" and one intro line that points at the engineering log`,
    TEXT[lang].split('\n')[0] === S.TITLE[lang] && verdictOf(/docs\/changelog-engineering\.md/.test(TEXT[lang].split('\n')[2] || '')), TEXT[lang].split('\n').slice(0, 3));
}

console.log('— ② the translations have the English structure');
for (const lang of ['zh', 'ja']) {
  const problems = S.parity(TEXT.en, TEXT[lang], lang);
  ok(`${FILES[lang]} ≡ ${FILES.en} in versions, dates, sections and bullet counts`, problems.length === 0, show(problems));
}

console.log('— ③ every version from ' + S.ENGINEERING_LOG_SINCE + ' on has its engineering section');
{
  const gaps = S.engineeringGaps(TEXT.en, LOG);
  const since = S.versionsOf(TEXT.en).filter((v) => S.compareVersions(v.version, S.ENGINEERING_LOG_SINCE) >= 0).map((v) => v.version);
  ok(`${since.length} version(s) from ${S.ENGINEERING_LOG_SINCE} on (${since.join(', ')}) — each heads a section in docs/changelog-engineering.md`, since.length >= 1 && gaps.length === 0, gaps);
  const all = S.versionsOf(TEXT.en).map((v) => v.version);
  const logged = S.headedVersions(LOG);
  const unlogged = all.filter((v) => !logged.has(v));
  ok('and the engineering log still holds every older version verbatim (the user file names no version the log lacks)', unlogged.length === 0, unlogged.slice(0, 10));
}

console.log('— ④ the newest version is package.json\'s (or the release being cut)');
{
  const newest = S.versionsOf(TEXT.en)[0];
  // A branch writes the release's entry before package.json is bumped (its
  // commit is the bump); from then on they are equal.
  ok(`the newest entry ${newest && newest.version} is package.json's ${PKG} or the one behind it, ${newest && S.nextOf(PKG, newest.date)}`, !!newest && verdictOf(newestAllowed(newest)), newest);
  for (const lang of ['zh', 'ja']) ok(`${FILES[lang]}'s newest entry is the same version`, S.versionsOf(TEXT[lang])[0]?.version === newest?.version);
}

console.log('— ⑤ controls: every rule catches its plant');
const M = mutantCopies('chlog', REPO);
const planted = [];
const plant = (name, text) => { const f = path.join(M.dir, name); fs.writeFileSync(f, text); planted.push(f); return fs.readFileSync(f, 'utf8'); };
// the plant's host bullet has ROOM for the planted words (lane hooks-create, 2026-10-01: the newest entry's first bullet
// was 153 chars, so "+ (lane-changelog)" also broke the 160 limit and every patched copy without ONE rule still saw a
// problem — the control judged the length rule, not its own); the first bullet of ≤ 120 chars that is NOT the pinned
// Maintenance line (rel253, a Maintenance-only release: a plant there also broke the "maintenance" rule, so the same
// three controls judged that rule instead of their own)
const firstBullet = (text) => { const re = /^- (.*)$/gm; let m; while ((m = re.exec(text))) if (m[1].length <= 120 && !Object.values(S.MAINTENANCE_LINE).includes(m[1])) return m[1]; throw new Error('no bullet of ≤ 120 chars to plant into'); };
const replaceOnce = (text, from, to) => { const i = text.indexOf(from); if (i < 0) throw new Error('plant anchor missing: ' + from.slice(0, 60)); return text.slice(0, i) + to + text.slice(i + from.length); };
{
  const en = TEXT.en, b0 = firstBullet(en);
  const cases = [
    ['a lane name', 'lane.en.md', replaceOnce(en, `- ${b0}`, `- ${b0.replace(/\.$/, '')} (lane-changelog).`), 'en', 'banned:lane'],
    ['a CJK character in the English file', 'cjk.en.md', replaceOnce(en, `- ${b0}`, `- ${b0.replace(/\.$/, '')}（new）.`), 'en', 'banned:cjk'],
    ['a quote of a message', 'quote.en.md', replaceOnce(en, `- ${b0}`, `- ${b0.replace(/\.$/, '')}, as asked: "\u8bf7\u4fee\u4e00\u4e0b".`), 'en', 'banned:cjk'],
    ['"the owner"', 'owner.en.md', replaceOnce(en, `- ${b0}`, `- ${b0.replace(/\.$/, '')}, as the owner asked.`), 'en', 'banned:owner'],
    ['a suite name', 'suite.en.md', replaceOnce(en, `- ${b0}`, `- ${b0.replace(/\.$/, '')} (test-changelog-style).`), 'en', 'banned:test-suite name'],
    ['an English bullet of 161 characters', 'long.en.md', replaceOnce(en, `- ${b0}`, `- ${'A'.repeat(160)}.`), 'en', 'length'],
    ['a Chinese bullet of 91 characters', 'long.zh.md', replaceOnce(TEXT.zh, `- ${firstBullet(TEXT.zh)}`, `- ${'改'.repeat(90)}。`), 'zh', 'length'],
  ];
  for (const [what, name, text, lang, rule] of cases) {
    const p = S.lint(plant(name, text), lang);
    ok(`CONTROL ${what}: RED by "${rule}"`, verdictOf(rulesOf(p).includes(rule)), rulesOf(p));
  }
  // An out-of-order section: the first entry with Added and Fixed gets Fixed first.
  {
    const m = /^(### Added\n(?:- .*\n)+)\n(### Changed\n(?:- .*\n)+\n)?(### Fixed\n(?:- .*\n)+)/m.exec(en);
    const swapped = en.slice(0, m.index) + m[3] + '\n' + (m[2] || '') + m[1] + en.slice(m.index + m[0].length);
    const p = S.lint(plant('section-order.en.md', swapped), 'en');
    ok('CONTROL an out-of-order section (Fixed above Added): RED by "section-order"', verdictOf(rulesOf(p).includes('section-order')), rulesOf(p));
  }
  // An out-of-order version: the second and third entries swap places.
  {
    const blocks = en.split(/\n(?=## )/);
    const [head, v1, v2, v3, ...rest] = blocks;
    const p = S.lint(plant('version-order.en.md', [head, v1, v3, v2, ...rest].join('\n')), 'en');
    ok('CONTROL two versions out of order: RED by "order"', verdictOf(rulesOf(p).includes('order')), rulesOf(p));
  }
  // A heading without a date (the old style).
  {
    const v = S.versionsOf(en)[1];
    const p = S.lint(plant('undated.en.md', replaceOnce(en, `## ${v.version} — ${v.date}\n`, `## ${v.version} — a summary of the release\n`)), 'en');
    ok('CONTROL an undated heading (the old style): RED by "heading"', verdictOf(rulesOf(p).includes('heading')), rulesOf(p));
  }
  // A parity break: one bullet dropped from the Chinese file.
  {
    const b = `- ${firstBullet(TEXT.zh)}\n`;
    const p = S.parity(en, plant('drop.zh.md', replaceOnce(TEXT.zh, b, '')), 'zh');
    ok('CONTROL one bullet dropped in zh: parity RED by "sections"', verdictOf(rulesOf(p).includes('sections')), p.slice(0, 2));
  }
  // A version missing from the engineering log.
  {
    const v = '2.369.198';
    const i = LOG.search(new RegExp(`^## ${v.replace(/\./g, '\\.')}(?![\\d.])`, 'm'));
    const cut = LOG.slice(0, i) + '## 0.0.0 — (heading removed by the control)' + LOG.slice(i + `## ${v}`.length);
    const gaps = S.engineeringGaps(en, plant('log-missing.md', cut));
    ok(`CONTROL ${v}'s section missing from the engineering log: RED naming ${v}`, i >= 0 && verdictOf(gaps.includes(v)), gaps);
  }
  // The newest version ahead of package.json by more than one release.
  {
    const newest = S.versionsOf(en)[0], far = S.nextOf(S.nextOf(PKG, newest.date), newest.date);
    const bumped = S.versionsOf(plant('far.en.md', replaceOnce(en, `## ${newest.version} —`, `## ${far} —`)))[0];
    ok(`CONTROL a newest entry of ${far} (package.json ${PKG}) is refused by ④'s rule`, bumped.version === far && !newestAllowed(bumped));
  }
  // The number of a release: made-up months laid on top of the newest entry from before them.
  {
    const old = en.slice(en.indexOf(`\n## ${S.LAST_OLD} — `) + 1), day = (i) => `2027-${String(i).padStart(2, '0')}-20`, one = (v, d) => `## ${v} — ${d}\n\n### Fixed\n- A line.\n\n`;
    const made = (name, ...rows) => S.lint(plant(`${name}.en.md`, `${S.TITLE.en}\n\nOne line.\n\n${rows.map((r) => one(...r)).join('')}${old}`), 'en');
    const good = made('by-month', ['2027.12.1', day(12)], ['2027.3.2', day(3)], ['2027.3.1', day(3)], ['2027.1.2', day(1)], ['2027.1.1', day(1)]);
    ok('a month begins at 1 and goes on by one, a month without a release is none, and the numbers before it stand', old.startsWith('## ') && good.length === 0, show(good));
    for (const [what, rule, ...rows] of [
      ['a number left out', 'number-skip', ['2027.1.3', day(1)], ['2027.1.1', day(1)]], ['a month that begins at 2', 'number-skip', ['2027.2.2', day(2)], ['2027.1.1', day(1)]], ['the first of all at 2', 'number-skip', ['2027.1.2', day(1)]],
      ['a number told twice', 'order', ['2027.1.1', day(1)], ['2027.1.1', day(1)]], ['a day of another month', 'number-month', ['2027.1.1', day(2)]], ['a zero in front', 'number', ['2027.01.1', day(1)]], ['a month that is none', 'number', ['2027.13.1', day(12)]],
      ['one more of the numbers from before', 'number', ['2.369.470', day(1)]],
    ]) { const p = made(`number-${planted.length}`, ...rows); ok(`CONTROL ${what} (${rows.map((r) => r[0]).join(', ')}): RED by "${rule}"`, verdictOf(rulesOf(p).includes(rule)), show(p)); }
  }
}
{
  // Patched copies of the module, each without ONE rule: the plant that
  // rule caught goes through — the rule, not something else, is the catch.
  const src = fs.readFileSync(path.join(REPO, 'src/changelog-style.js'), 'utf8');
  const cut = (from, to) => { if (!src.includes(from)) throw new Error('module anchor missing: ' + from); return editAnchor(src, from, to, "src/changelog-style.js"); };
  const noBanned = M.load('src/changelog-style.js', cut('for (const [re, rule] of BANNED) if', 'for (const [re, rule] of []) if'), 'no-banned');
  const noCjk = M.load('src/changelog-style.js', cut("if (lang === 'en' && CJK.test(b))", 'if (false)'), 'no-cjk');
  const noLen = M.load('src/changelog-style.js', cut('if (len > max)', 'if (false)'), 'no-length');
  const noCount = M.load('src/changelog-style.js', editAnchor(src, '.map((s) => `${s.s}:${s.n}`)', '.map((s) => `${s.s}`)', "src/changelog-style.js", 'join'), 'no-count');
  const noOrder = M.load('src/changelog-style.js', cut('if (secs.indexOf(s) <= last)', 'if (false)'), 'no-order');
  const noSkip = M.load('src/changelog-style.js', cut('if (x && up && !up.old && up.nth !==', 'if (false && up.nth !=='), 'no-skip');
  const noMonth = M.load('src/changelog-style.js', cut('else if (!x.old && !sameMonth(x, monthOf(m[2])))', 'else if (false)'), 'no-month');
  const read = (n) => fs.readFileSync(path.join(M.dir, n), 'utf8');
  ok('PATCHED COPY without the banned table: the lane name goes through', !rulesOf(noBanned.lint(read('lane.en.md'), 'en')).length);
  ok('PATCHED COPY without the CJK rule: the quoted message goes through', !rulesOf(noCjk.lint(read('quote.en.md'), 'en')).length);
  ok('PATCHED COPY without the length limit: the 161-character bullet goes through', !rulesOf(noLen.lint(read('long.en.md'), 'en')).length);
  ok('PATCHED COPY without the section order: Fixed above Added goes through', !rulesOf(noOrder.lint(read('section-order.en.md'), 'en')).length);
  { const has = (mod, rule) => planted.map((f) => path.basename(f)).filter((f) => f.startsWith('number-')).filter((f) => rulesOf(S.lint(read(f), 'en')).includes(rule) && !rulesOf(mod.lint(read(f), 'en')).includes(rule)).length;
    ok('PATCHED COPIES without the count of a month, without its day: the three left out, the one told twice and the other month go through', has(noSkip, 'number-skip') === 4 && has(noMonth, 'number-month') === 1, [has(noSkip, 'number-skip'), has(noMonth, 'number-month')]); }
  ok('PATCHED COPY that compares sections but not bullet counts: the dropped zh bullet goes through', noCount.parity(TEXT.en, read('drop.zh.md'), 'zh').length === 0);
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 5, label: 'patched copies: ' })) ok(r.name, verdictOf(r.pass), r.detail);
  ok(`the ${planted.length} planted files are in this run's scratch dir, never the checkout`, planted.length >= 12 && verdictOf(planted.every((f) => f.startsWith(M.dir + path.sep) && fs.existsSync(f))));
}

console.log('— ⑥ GET /api/changelog-diff serves the device\'s language, entry by entry (the real route, in-process, a fixture canonical)');
{
  // The canonical repo as a directory: en lists 9.9.3 / 9.9.2 / 9.9.1, zh has
  // 9.9.3 and 9.9.1 only (9.9.2 not translated), ja has no file at all (an
  // older canonical). The running version is 9.9.1.
  const fx = path.join(M.dir, 'canonical'), root = path.join(M.dir, 'root');
  fs.mkdirSync(fx, { recursive: true }); fs.mkdirSync(root, { recursive: true });
  const entry = (v, sec, b) => `## ${v} — 2026-09-0${v.slice(-1)}\n\n### ${sec}\n- ${b}\n`;
  fs.writeFileSync(path.join(fx, 'CHANGELOG.md'), ['# Changelog\n\nintro\n', entry('9.9.3', 'Added', 'Three in English.'), entry('9.9.2', 'Fixed', 'Two in English.'), entry('9.9.1', 'Changed', 'One in English.')].join('\n'));
  fs.writeFileSync(path.join(fx, 'CHANGELOG.zh.md'), ['# 更新日志\n\n简介\n', entry('9.9.3', '新增', '第三版的中文。'), entry('9.9.1', '更改', '第一版的中文。')].join('\n'));
  fs.writeFileSync(path.join(fx, 'package.json'), JSON.stringify({ version: '9.9.3' }));
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ version: '9.9.1' }));
  const prev = process.env.VIBESPACE_CHANGELOG_FIXTURE_DIR;
  process.env.VIBESPACE_CHANGELOG_FIXTURE_DIR = fx;
  const routes = {};
  const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; } };
  require(path.join(REPO, 'src/server/ops-routes.js')).create({ app, rootDir: root, wss: { clients: new Set() }, WS_OPEN: 1 });
  const call = (p, query) => new Promise((resolve) => { const res = { status() { return res; }, json: resolve }; routes['GET ' + p]({ query }, res); });
  const zh = await call('/api/changelog-diff', { lang: 'zh', fresh: '1' });
  ok('zh: the entries newer than the running 9.9.1 — 9.9.3 in Chinese, 9.9.2 (not in the zh file) in English, each saying so',
    zh.lang === 'zh' && gateOf(same(zh.entries.map((e) => [e.version, e.lang]), [['9.9.3', 'zh'], ['9.9.2', 'en']])) && gateOf(/第三版/.test(zh.entries[0].body)) && gateOf(/### 新增/.test(zh.entries[0].body)) && verdictOf(/Two in English/.test(zh.entries[1].body)), zh);
  const ja = await call('/api/changelog-diff', { lang: 'ja', fresh: '1' });
  ok('ja: the canonical has no CHANGELOG.ja.md (an older release) — every entry in English, lang "en"',
    ja.lang === 'ja' && verdictOf(same(ja.entries.map((e) => [e.version, e.lang]), [['9.9.3', 'en'], ['9.9.2', 'en']])), ja);
  const xx = await call('/api/changelog-diff', { lang: 'xx' });
  ok('an unknown lang is English', xx.lang === 'en' && gateOf(xx.entries.every((e) => e.lang === 'en')) && xx.entries.length === 2, xx);
  const none = await call('/api/changelog-diff', {});
  ok('no lang is English, keyed on `## <version>` as before (the dated heading is the entry head)', none.lang === 'en' && none.entries[0].head === '9.9.3 — 2026-09-03' && none.current === '9.9.1', none);
  // /api/version on the real checkout (its commit is read with one `git rev-parse`)
  const routes2 = {};
  require(path.join(REPO, 'src/server/ops-routes.js')).create({ app: { get: (p, h) => { routes2['GET ' + p] = h; }, post() {} }, rootDir: REPO, wss: { clients: new Set() }, WS_OPEN: 1 });
  const ver = await new Promise((resolve) => { const res = { status() { return res; }, json: resolve }; routes2['GET /api/version']({ query: { fresh: '1' } }, res); });
  ok('/api/version reads the fixture canonical too (latest 9.9.3) — the gate never reaches the network', ver.latest === '9.9.3' && ver.version === PKG, ver);
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ version: '9.9.3' }));
  delete require.cache[path.join(root, 'package.json')];
  const at = await call('/api/changelog-diff', { lang: 'zh' });
  ok('on the latest version: the running version\'s own entry, in Chinese', at.atLatest === true && verdictOf(same(at.entries.map((e) => [e.version, e.lang]), [['9.9.3', 'zh']])), at);
  // THE CHANGE OF THE NUMBERS' FORM, WALKED: what somebody on the last of the old ones is told, and what stands on the way back
  const walked = async (name, running, canonical) => {
    const c = path.join(M.dir, `walk-${name}`), r = path.join(M.dir, `walk-${name}-root`), out = {}; for (const d of [c, r]) fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(c, 'CHANGELOG.md'), ['# Changelog\n\nintro\n', ...canonical.map((v) => `## ${v} — 2027-01-01\n\n### Fixed\n- What ${v} did.\n`)].join('\n')); fs.writeFileSync(path.join(c, 'package.json'), JSON.stringify({ version: canonical[0] })); fs.writeFileSync(path.join(r, 'package.json'), JSON.stringify({ version: running }));
    process.env.VIBESPACE_CHANGELOG_FIXTURE_DIR = c; const rt = {}; require(path.join(REPO, 'src/server/ops-routes.js')).create({ app: { get: (p, h) => { rt[p] = h; }, post() {} }, rootDir: r, wss: { clients: new Set() }, WS_OPEN: 1 });
    const ask = (p) => new Promise((resolve) => { const res = { status() { return res; }, json: resolve }; rt[p]({ query: { fresh: '1' } }, res); }), d = await ask('/api/changelog-diff'), v = await ask('/api/version');
    return { latest: v.latest, listed: d.entries.map((e) => e.version).join(' '), atLatest: d.atLatest };
  };
  const NEW1 = '2027.1.1', OLD1 = S.LAST_OLD, fwd = await walked('forward', OLD1, [NEW1, OLD1, '2.369.468']), two = await walked('two-on', OLD1, ['2027.1.2', NEW1, OLD1]), back = await walked('back', NEW1, [OLD1, '2.369.468']);
  ok(`somebody on ${OLD1} is told of ${NEW1}, and sees what it did and nothing else; two releases behind, both`, same(fwd, { latest: NEW1, listed: NEW1, atLatest: false }) && same(two, { latest: '2027.1.2', listed: `2027.1.2 ${NEW1}`, atLatest: false }), { fwd, two });
  ok(`on ${NEW1}, with a canonical that still says ${OLD1}, nothing is offered: no update to an older one`, back.atLatest === true && back.latest === OLD1, back);
  { const SIG = require(path.join(REPO, 'src/agentd-signature.js')), crypto = require('node:crypto'), C = { crypto }, K = SIG.generateKeyPair(C), bytes = Buffer.from('a bundle'), to = (v, floor, more = {}) => SIG.verify([{ keyId: K.keyId, publicKey: K.publicKey }], bytes, v, SIG.sign(K.privateKeyPem, bytes, v, { ...C, ...more }), { ...C, floor });
    const on = to(NEW1, OLD1), off = to(OLD1, NEW1), signed = to(OLD1, NEW1, { allowDowngradeTo: OLD1 });
    ok(`a paired machine that ran ${OLD1} takes ${NEW1}; one that ran ${NEW1} refuses ${OLD1} by name, but for a rollback that the release key signed`, on.ok === true && on.rollback === false && off.ok === false && off.code === 'downgrade' && signed.ok === true && signed.rollback === true, { on: on.ok, off: off.code, signed: signed.rollback ?? signed.code }); }
  if (prev === undefined) delete process.env.VIBESPACE_CHANGELOG_FIXTURE_DIR; else process.env.VIBESPACE_CHANGELOG_FIXTURE_DIR = prev;
}

console.log('— ⑦ the numbers by month for every place that compares two of ours');
{
  // from the last of the old ones on: a later month, a tenth release (not before the second), a year's last month, the year behind it
  const LINE = ['2.301.0', '2.369.99', S.LAST_OLD, '2027.1.1', '2027.1.2', '2027.1.10', '2027.2.1', '2027.10.1', '2027.12.3', '2028.1.1'];
  const rd = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), lift = (f, from, to) => { const s = rd(f), i = s.indexOf(from), j = i < 0 ? -1 : s.indexOf(to, i); if (j < 0 || s.indexOf(from, i + 1) >= 0) throw new Error(`${f}: not there once: ${from}`); return s.slice(i, j + to.length); };
  const SIG = require(path.join(REPO, 'src/agentd-signature.js')), PM = require(path.join(REPO, 'src/plugin-manifest.js')), POD = require(path.join(REPO, 'src/pod-update-model.js')), FB = require(path.join(REPO, 'src/feedback-model.js')), DA = require(path.join(REPO, 'src/server/device-alerts.js'));
  const newer = (f) => (a, b) => (f(a, b) ? 1 : f(b, a) ? -1 : 0);
  const PLACES = {
    'the changelog (src/changelog-style.js)': S.compareVersions, 'an update of a paired machine and its way back (src/agentd-signature.js)': SIG.compareVersions, 'the lowest version a plugin asks for (src/plugin-manifest.js)': PM.compareVersions,
    'the cluster\'s lowest version (src/pod-update-model.js)': POD.appCompare, 'the entries behind the running one (src/server/ops-routes.js)': newer(new Function(`${lift('src/server/ops-routes.js', 'function versionNewerThan(a, b) {', '\n}\n')}; return versionNewerThan;`)()),
    'whether an update of a machine is a notice or urgent (src/server/device-alerts.js)': newer((a, b) => DA.upgradeIsNotice({ from: b, to: a })),
    'the page\'s own (src/lib/app.js)': newer(new Function(`return ({ ${lift('src/lib/app.js', '  _versionNewer(a, b) {', '\n  }\n')} })._versionNewer;`)()),
  };
  for (const [what, cmp] of Object.entries(PLACES)) { const wrong = []; if (typeof cmp === 'function') LINE.forEach((a, i) => LINE.forEach((b, j) => { if (Math.sign(cmp(a, b)) !== Math.sign(i - j)) wrong.push(`${a} : ${b}`); })); else wrong.push('no such comparison'); ok(`${what}: ${LINE.length} numbers in their order`, wrong.length === 0, wrong.slice(0, 5)); }
  ok('RED a comparison of letters: the tenth release of a month before its second', ['2027.1.10', '2027.1.2'].sort()[0] === '2027.1.10');
  const plug = (need, host) => PM.validateManifest({ id: 'a-plugin', name: 'A', version: '1.0.0', engines: { vibespace: need } }, { hostVersion: host }), says = (r) => (r.errors || []).some((e) => /requires VibeSpace/.test(e));
  ok('a plugin that asks for 2027.1.10 is refused on 2027.1.2 and on the last of the old ones, never on 2027.12.3', says(plug('2027.1.10', '2027.1.2')) && says(plug('2027.1.10', S.LAST_OLD)) && !says(plug('2027.1.10', '2027.12.3')) && !says(plug(S.LAST_OLD, '2027.1.1')), plug('2027.1.10', '2027.1.2'));
  const forms = { 'the signed bundle': SIG.VERSION_RE, 'the cluster\'s image': POD.APP_RE, 'a report marked as handled': FB.RELEASE_RE };
  for (const [what, re] of Object.entries(forms)) ok(`${what} takes each form of the number`, re instanceof RegExp && LINE.every((v) => re.test(v)), String(re));
}

console.log('— ⑧ a long list of versions, by its months');
{
  const L = await import(pathToFileURL(path.join(REPO, 'src/lib/changelog-entry.js')).href), e = (v, d) => ({ version: v, head: d ? `${v} — ${d}` : v, body: '' });
  const got = (...rows) => L.changelogMonths(rows.map((r) => e(...r))).map((m) => `${m.year}-${m.month}${m.open ? '+' : ''}:${m.entries.length}`).join(' ');
  const real = S.versionsOf(TEXT.en), months = L.changelogMonths(real.map((v) => e(v.version, v.date)));
  ok('the newest month and the one before it stand open, the others are rows of their own', got(['2027.1.2', '2027-01-09'], ['2027.1.1', '2027-01-01'], ['2.369.460', '2026-12-28'], ['2.369.400', '2026-11-30'], ['2.300.0', '2025-12-31']) === '2027-1+:2 2026-12+:1 2026-11:1 2025-12:1', got(['2027.1.2', '2027-01-09'], ['2.369.400', '2026-11-30']));
  ok('a month without a release in between leaves the newest one alone open; an entry without a day stands with the one above it', got(['2027.3.1', '2027-03-02'], ['2027.1.9', '2027-01-30']) === '2027-3+:1 2027-1:1' && got(['2027.1.1', '2027-01-01'], ['2.369.1', null], ['2.300.0', '2026-10-01'], ['2.299.0', null]) === '2027-1+:2 2026-10:2' && got(['2.299.0', null]) === 'null-null+:1');
  ok(`the real list: ${real.length} versions in ${months.length} months, each once, two open at most`, months.reduce((n, m) => n + m.entries.length, 0) === real.length && new Set(months.map((m) => `${m.year}-${m.month}`)).size === months.length && months.filter((m) => m.open).length <= 2 && months.length > 2);
}

console.log('— ⑨ a number of ours beside its words: the month, and which version of it');
{
  const L = await import(pathToFileURL(path.join(REPO, 'src/lib/changelog-entry.js')).href), e = (v, d) => ({ version: v, head: d ? `${v} — ${d}` : v, body: '' });
  const name = (m) => new Intl.DateTimeFormat(undefined, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2027, m - 1, 15)));
  const two = ['2027.1.2', '2027.1.3'].map((v) => L.entryTitle(e(v, '2027-01-02'), true));
  ok('two of one day: the second and the third version of January, the day beside each', two[0] === `v2027.1.2 · ${name(1)}, version 2 — 2027-01-02` && two[1] === `v2027.1.3 · ${name(1)}, version 3 — 2027-01-02`, two);
  ok('2027.10.12: version 12 of October', L.versionSaid('2027.10.12') === `v2027.10.12 · ${name(10)}, version 12`, L.versionSaid('2027.10.12'));
  const bare = [S.LAST_OLD, '2.301.0', '9.9.9', '2027.13.1', '2027.01.2', '?'];
  ok('a number from before 2027, and what is none of ours, stands bare', bare.every((v) => L.versionSaid(v) === `v${v}`), bare.map(L.versionSaid));
  ok('a plugin counts as it likes: its 2027.1.2 stands bare, with its day', L.entryTitle(e('2027.1.2', '2027-01-02')) === 'v2027.1.2 — 2027-01-02' && L.entryTitle(e('spring')) === 'spring');
  for (const [lang, want] of [['zh', '10 月第 12 版'], ['ja', '10月の第 12 版']]) { const d = (await import(pathToFileURL(path.join(REPO, `src/lib/i18n-${lang}.js`)).href)).default, said = String(d['{month}, version {n}']).replace('{month}', 10).replace('{n}', 12); ok(`${lang}: ${want}`, said === want, said); }
  // the places that show a person our number: the update window (its head and its entries) and the ⚙ row. None writes it by itself
  const page = ['src/lib/app.js', 'src/lib/gear-menu.js'].map((f) => fs.readFileSync(path.join(REPO, f), 'utf8'));
  ok('the head of the update window and the ⚙ row say it by this function alone', page.every((s) => s.includes('versionSaid(') && !/`v\$\{(?:cur|latest|v\.version|v\.latest)\}/.test(s)));
}

console.log(`  (${Date.now() - t0} ms)`);
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
