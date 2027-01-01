#!/usr/bin/env node
// THE UPDATE DIALOG, SEEN (heavy, chrome): ⚙ → Update VibeSpace… on a
// throwaway server whose canonical repo is a local fixture
// (VIBESPACE_CHANGELOG_FIXTURE_DIR — the route never reaches the network).
// The fixture is built from the REAL user changelogs: their top entries are
// relabelled newer than the running version so the dialog lists four of them,
// the second-newest real entry replaced by the OLD-format engineering block
// (what an older canonical serves) — absent from the Chinese file, so a zh
// device gets it in English — and no Japanese file at all (an older release).
//   zh and en, at 1280 px (a mouse) and 390 px (touch): every entry is
//   `v<version> — <date>`, then its sections as small headings in the device's
//   language and its bullets as a DOM list (li count = the file's bullets),
//   the old-format entry as paragraphs + a list, never a <pre>; nothing but
//   div / h4 / ul / li / p inside the list (text, never markup from the file);
//   the dialog fits a phone. ja at 1280 px: every entry in English, lang="en".
//   Then the whole of the real changelog, as for whoever comes from far behind: the
//   newest month and the one before it stand open, each older one is a row that opens.
// Screenshots for the human look go to the suite's shots dir (not removed).
// Run: node scripts/test-update-dialog.mjs   (SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): the starts' own temp folder
// B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every start of this suite is handed this folder of its own (0700, removed at its exit)
const SCRUB_TMP = scrubTmpOf('stmp-update-dialog'); fs.chmodSync(SCRUB_TMP, 0o700); process.on('exit', () => { try { fs.rmSync(SCRUB_TMP, { recursive: true, force: true }); } catch { } });
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('update-dialog-smoke'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const PROFILE = scratch('update-dialog-chrome');
const FIXTURE = scratch('update-dialog-canonical');
const SHOTS = scratch('update-dialog-shots');
fs.mkdirSync(FIXTURE, { recursive: true });
fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 800) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the fixture canonical ──
const read = (f) => fs.readFileSync(path.join(repo, f), 'utf8');
const RUNNING = JSON.parse(read('package.json')).version;               // the scratch server runs the checkout's version
const bump = (v, n) => v.replace(/\d+$/, (x) => String(Number(x) + n));
const blocksOf = (text) => { const parts = text.split(/\n(?=## )/); return { head: parts[0], blocks: parts.slice(1) }; };
const versionOf = (block) => /^## (\d+\.\d+\.\d+)/.exec(block)[1];
const relabel = (block, v) => block.replace(/^## \d+\.\d+\.\d+/, `## ${v}`);
const USER = { en: blocksOf(read('CHANGELOG.md')), zh: blocksOf(read('CHANGELOG.zh.md')) };
const OLD = blocksOf(read('docs/changelog-engineering.md').slice(read('docs/changelog-engineering.md').indexOf('\n# Changelog\n')));
const oldBlock = OLD.blocks.find((b) => versionOf(b) === '2.369.198');       // the verbatim engineering entry (old format)
// Four entries newer than RUNNING: +4 = the newest real entry, +3 = the second, +2 = the OLD-format block, +1 = the third.
const NEW = [bump(RUNNING, 4), bump(RUNNING, 3), bump(RUNNING, 2), bump(RUNNING, 1)];
const idxOlder = (lang) => USER[lang].blocks.findIndex((b) => versionOf(b) === RUNNING); // the running version's entry and older stay as they are
const fixtureOf = (lang, withOld) => {
  const b = USER[lang].blocks;
  const top = [relabel(b[0], NEW[0]), relabel(b[1], NEW[1]), ...(withOld ? [relabel(oldBlock, NEW[2])] : []), relabel(b[2], NEW[3])];
  return [USER[lang].head, ...top, ...b.slice(idxOlder(lang))].join('\n');
};
fs.writeFileSync(path.join(FIXTURE, 'CHANGELOG.md'), fixtureOf('en', true));
fs.writeFileSync(path.join(FIXTURE, 'CHANGELOG.zh.md'), fixtureOf('zh', false));   // the old-format entry is not in zh ⇒ English there
fs.writeFileSync(path.join(FIXTURE, 'package.json'), JSON.stringify({ version: NEW[0] }));
// (no CHANGELOG.ja.md: a canonical from before the translations ⇒ every ja entry in English)
/** What the fixture says each shown entry holds: [{version, lang, sections:[name], bullets}] */
const expectOf = (lang) => {
  const src = fs.readFileSync(path.join(FIXTURE, 'CHANGELOG.md'), 'utf8');
  const zh = fs.readFileSync(path.join(FIXTURE, 'CHANGELOG.zh.md'), 'utf8');
  const byV = (text) => new Map(blocksOf(text).blocks.map((b) => [versionOf(b), b]));
  const en = byV(src), zm = byV(zh);
  return NEW.map((v) => {
    const b = lang === 'zh' && zm.has(v) ? zm.get(v) : en.get(v);
    const inLang = lang === 'zh' && zm.has(v) ? 'zh' : 'en';
    return { version: v, lang: inLang, date: (/^## \S+ — (\d{4}-\d{2}-\d{2})$/m.exec(b) || [])[1] || null,
      sections: (b.match(/^#{3,6} .+$/gm) || []).map((l) => l.replace(/^#+\s+/, '').replace(/\*\*(.+?)\*\*/g, '$1')),
      bullets: (b.match(/^\s*[-*] .+$/gm) || []).length, old: v === NEW[2] };
  });
};
// a number of ours stands beside its words (src/lib/changelog-entry.js versionSaid): written out here by language, from the number alone
const MONTH_EN = (m) => new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2027, m - 1, 15)));
const said = (v, lang) => { const m = /^20[2-9]\d\.(\d+)\.(\d+)$/.exec(v); return `v${v}${!m ? '' : lang === 'zh' ? ` · ${m[1]} 月第 ${m[2]} 版` : lang === 'ja' ? ` · ${m[1]}月の第 ${m[2]} 版` : ` · ${MONTH_EN(+m[1])}, version ${m[2]}`}`; };
const SECTION_WORDS = { en: ['Added', 'Changed', 'Fixed', 'Removed', 'Security', 'Maintenance'], zh: ['新增', '更改', '修复', '移除', '安全', '维护'] };

// ── throwaway server in a worktree (overlays the gate's ALREADY-BUILT public/) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(root, 'home'), { recursive: true }); // the hub's HOME lies in its root (hub-boot.mjs)
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANGELOG_FIXTURE_DIR: FIXTURE, HOME: path.join(root, 'home') } });
const REAL_MOUSE = '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800', REAL_MOUSE,
  '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): through the one scrub
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch {}
  try { fs.rmSync(FIXTURE, { recursive: true, force: true }); } catch {}
};
process.on('exit', cleanup);

let up = false;
up = await hub.ready();

// ── raw CDP ──
const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 80, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
if (!up || !target) { console.error(`  ✗ boot: server up ${up}, chrome page ${!!target}`); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result));
  ws.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const until = async (expr, { timeout = 10000, step = 50 } = {}) => { const t0 = Date.now(); for (;;) { const v = await evalJs(expr); if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
const URL = `http://127.0.0.1:${PORT}/`;
const POLL_APP = 'new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })';
const center = async (sel) => {
  const r = await evalJs(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (!r) throw new Error('no element ' + sel);
  return r;
};
const click = async (sel) => {
  const c = await center(sel);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c.x, y: c.y });
  await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: c.x, y: c.y, button: 'left', buttons: 1, clickCount: 1 });
  await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: c.x, y: c.y, button: 'left', buttons: 0, clickCount: 1 });
};
const tap = async (sel) => {
  const c = await center(sel);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y }] });
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
const shot = async (name) => { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); };
const POP = '.global-settings-popover';
const DLG = '#update-confirm-dialog';

let langScript = null, onboarded = false;
async function load({ lang, width, height, phone }) {
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: !!phone });
  await cdp('Emulation.setTouchEmulationEnabled', phone ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  if (!onboarded) { await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); onboarded = true; }
  if (langScript) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: langScript });
  langScript = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` })).identifier;
  await cdp('Page.navigate', { url: URL });
  await sleep(1000);
  await evalJs(POLL_APP);
  await until(`!!(window.app && app._repoDir)`);
}

/** ⚙ → Update VibeSpace… the way a person does it, then the dialog's facts. */
async function openUpdate({ phone }) {
  await evalJs(`document.querySelector('${POP}')?.remove(); document.querySelector('${DLG}')?.remove(); true`);
  if (phone) await tap('#mobile-nav-gear'); else await click('#btn-global-settings');
  const found = await until(`(() => { const r = [...document.querySelectorAll('${POP} .gs-menu-item')].find((x) => x.textContent.includes(window.__updLabel)); if (!r) return false; r.id = 'upd-smoke-row'; return true; })()`);
  if (!found) throw new Error('no Update VibeSpace… row in the ⚙ menu');
  const row = await until(`(() => { const e = document.querySelector('#upd-smoke-row .gs-ver'), m = document.querySelector('${POP}').getBoundingClientRect(); if (!e || !e.textContent) return null; const r = e.getBoundingClientRect(); return { words: e.textContent, lines: Math.round(r.height / parseFloat(getComputedStyle(e).lineHeight)), within: r.left >= m.left && r.right <= m.right && m.left >= 0 && m.right <= innerWidth }; })()`);
  await shot(`gear-row-${(await evalJs(`localStorage.getItem('vibespace.lang')`))}-${phone ? 'phone' : 'desktop'}.png`);
  if (phone) await tap('#upd-smoke-row'); else await click('#upd-smoke-row');
  await until(`!!document.querySelector('${DLG} .ucl-list .ucl-entry, ${DLG} .ucl-list .empty-hint')`, { timeout: 15000 });
  const facts = await evalJs(`(() => {
    const d = document.querySelector('${DLG}');
    const box = d.querySelector('.dialog').getBoundingClientRect();   // the id is the overlay's (createModalShell)
    const entries = [...d.querySelectorAll('.ucl-list > .ucl-entry')].map((e) => ({
      lang: e.lang, ver: e.querySelector('.ucl-ver')?.textContent,
      sections: [...e.querySelectorAll(':scope > h4.ucl-sec')].map((h) => h.textContent),
      lists: e.querySelectorAll(':scope > ul.ucl-items').length,
      bullets: e.querySelectorAll(':scope > ul.ucl-items > li').length,
      paras: e.querySelectorAll(':scope > p.ucl-para').length,
      firstLi: e.querySelector('li')?.textContent || '',
    }));
    const tags = [...new Set([...d.querySelectorAll('.ucl-list *')].map((x) => x.tagName))];
    return { entries, tags, pre: d.querySelectorAll('pre').length, head: d.querySelector('.ucl-head')?.textContent,
      box: { l: box.left, r: box.right, w: box.width }, vw: innerWidth, uiLang: document.documentElement.lang || null };
  })()`);
  return { ...facts, row };
}

const LABEL = { en: 'Update VibeSpace…', zh: '更新 VibeSpace…', ja: 'VibeSpace を更新…' };
try {
  await cdp('Page.enable');
  for (const [lang, width, height, phone] of [['zh', 1280, 800, false], ['zh', 390, 844, true], ['en', 1280, 800, false], ['en', 390, 844, true], ['ja', 1280, 800, false]]) {
    const leg = `${lang} ${width}px${phone ? ' (touch)' : ''}`;
    console.log(`update dialog — ${leg}`);
    await load({ lang, width, height, phone });
    await evalJs(`window.__updLabel = ${JSON.stringify(LABEL[lang])}; true`);
    const f = await openUpdate({ phone });
    await sleep(200);
    await shot(`update-dialog-${lang}-${width}.png`);
    const want = lang === 'ja' ? expectOf('en') : expectOf(lang);
    check(`${leg}: the head says «${said(RUNNING, lang)} → ${said(NEW[0], lang)}» and four entries are listed, newest first`, f.entries.length === 4 && verdictOf((f.head || '').startsWith(`${said(RUNNING, lang)} → ${said(NEW[0], lang)}`)), { head: f.head, n: f.entries.length });
    check(`${leg}: the ⚙ row says the same on two lines, inside its menu`, verdictOf(!!f.row && f.row.words === `${said(RUNNING, lang)}\n→ ${said(NEW[0], lang)}` && f.row.lines === 2 && f.row.within), f.row);
    check(`${leg}: each entry reads "v<version> · <month, which one> — <date>" (the old-format one has no date)`, f.entries.length === 4 && verdictOf(f.entries.every((e, i) => e.ver === `${said(want[i].version, lang)}${want[i].date ? ` — ${want[i].date}` : ''}`)), f.entries.map((e) => e.ver));
    const wantLang = lang === 'ja' ? want.map(() => 'en') : want.map((w) => w.lang);
    check(`${leg}: each entry is in ${lang === 'en' ? 'English' : lang === 'zh' ? 'Chinese, the untranslated one in English' : 'English (the canonical has no ja file)'} (lang ${wantLang.join(',')})`, verdictOf(same(f.entries.map((e) => e.lang), wantLang)), f.entries.map((e) => e.lang));
    for (let i = 0; i < want.length; i++) {
      const e = f.entries[i] || {}, w = want[i];
      if (w.old) {
        check(`${leg}: v${w.version} (an old-format entry) renders as paragraphs + a list — its ${w.bullets} lines under "- " as list items, its prose as <p>`, e.paras >= 1 && e.bullets === w.bullets && e.lists >= 1 && !/\*\*/.test(e.firstLi), e);
        continue;
      }
      const words = SECTION_WORDS[w.lang] || SECTION_WORDS.en;
      check(`${leg}: v${w.version} — its sections are small headings in ${w.lang} (${e.sections && e.sections.join(' / ')}), its ${w.bullets} bullets list items, no paragraph`,
        gateOf(same(e.sections, w.sections)) && gateOf(e.sections.every((s) => words.includes(s))) && e.bullets === w.bullets && e.lists === w.sections.length && e.paras === 0, { got: e, want: w });
    }
    check(`${leg}: never a <pre>, and nothing but div / h4 / ul / li / p inside the list (${f.tags.join(',')})`, f.pre === 0 && verdictOf(f.tags.every((t) => ['DIV', 'H4', 'UL', 'LI', 'P'].includes(t))), f.tags);
    if (phone) check(`${leg}: the dialog fits the phone (${Math.round(f.box.l)}..${Math.round(f.box.r)} of ${f.vw})`, f.box.l >= 0 && f.box.r <= f.vw + 0.5, f.box);
  }
  // whoever updates from far behind: the route's answer is the whole real file, in the device's language
  const ALL = Object.fromEntries(['en', 'zh'].map((lang) => [lang, USER[lang].blocks.map((b) => { const nl = b.indexOf('\n'); return { version: versionOf(b), head: b.slice(3, nl).trim(), body: b.slice(nl + 1).trim(), lang }; })]));
  const monthOf = (e) => e.head.slice(-10, -3), nearest = monthOf(ALL.en[0]), before = new Date(Date.UTC(+nearest.slice(0, 4), +nearest.slice(5) - 2, 15)).toISOString().slice(0, 7), openN = ALL.en.filter((e) => [nearest, before].includes(monthOf(e))).length, older = [...new Set(ALL.en.map(monthOf))].filter((m) => ![nearest, before].includes(m));
  for (const [lang, width, height, phone] of [['zh', 1280, 800, false], ['zh', 390, 844, true], ['en', 1280, 800, false]]) {
    const leg = `${lang} ${width}px${phone ? ' (touch)' : ''}, from far behind`;
    console.log(`update dialog — ${leg}`);
    await load({ lang, width, height, phone });
    await evalJs(`window.__updLabel = ${JSON.stringify(LABEL[lang])}; { const real = window.fetch; window.fetch = (u, o) => { const said = String(u).includes('/api/changelog-diff') ? ${JSON.stringify(JSON.stringify({ current: '1.0.0', latest: ALL.en[0].version, lang, entries: ALL[lang], atLatest: false }))} : String(u).includes('/api/version') ? ${JSON.stringify(JSON.stringify({ version: '1.0.0', commit: null, latest: ALL.en[0].version, phase: 'ready' }))} : null; return said ? Promise.resolve(new Response(said, { headers: { 'Content-Type': 'application/json' } })) : real(u, o); }; } true`);   // (both answers are of one hub: the route sends what is newer than the running version alone; with today's release in the head and months of before below it, two readers of three asked where the new ones end)
    const f = await openUpdate({ phone }), rows = () => evalJs(`[...document.querySelectorAll('${DLG} .ucl-list > .ucl-month')].map((b) => ({ open: b.getAttribute('aria-expanded') === 'true' && !b.nextElementSibling.hidden, words: b.textContent, n: b.nextElementSibling.querySelectorAll('.ucl-entry').length }))`);
    const r0 = await rows(), countOf = (r) => +(/· (\d+) /.exec(r.words) || [])[1];
    check(`${leg}: ${openN} versions of ${nearest} and ${before} stand open, ${older.length} older months are a row each, none of them drawn`, f.entries.length === openN && r0.length === older.length && verdictOf(r0.every((r) => !r.open && r.n === 0)), { entries: f.entries.length, rows: r0.slice(0, 3) });
    check(`${leg}: a number of 2027 has its words, one from before stands bare (${f.entries.map((e) => e.ver)[0]} | ${f.entries.map((e) => e.ver).at(-1)})`, verdictOf(f.entries.every((e, i) => e.ver === `${said(ALL.en[i].version, lang)} — ${ALL.en[i].head.slice(-10)}`)) && verdictOf(f.entries.some((e) => !/·/.test(e.ver))), f.entries.map((e) => e.ver).slice(0, 4));
    check(`${leg}: each row names its month and how many versions it holds (${r0.slice(0, 2).map((r) => r.words).join(' | ')})`, r0.reduce((n, r) => n + countOf(r), 0) === ALL.en.length - openN && verdictOf(r0.every((r, i) => r.words.includes(older[i].slice(0, 4)) && (lang !== 'zh' || r.words.startsWith(`${older[i].slice(0, 4)}年${+older[i].slice(5)}月 · `)))), r0.slice(0, 4));
    await evalJs(`document.querySelector('${DLG} .ucl-month').id = 'ucl-first'; document.querySelector('${DLG} .ucl-month').scrollIntoView({ block: 'center' }); true`); await sleep(200);
    await shot(`update-dialog-months-${lang}-${width}.png`);
    if (phone) await tap('#ucl-first'); else await click('#ucl-first');
    await until(`document.querySelectorAll('#ucl-first + .ucl-month-list .ucl-entry').length > 0`); const r1 = await rows(); await sleep(200);
    await shot(`update-dialog-months-open-${lang}-${width}.png`);
    check(`${leg}: a press opens the month: its ${r1[0] && r1[0].n} versions stand below it, the others stay closed`, r1[0].open && r1[0].n === countOf(r1[0]) && verdictOf(r1.slice(1).every((r) => !r.open && r.n === 0)), r1.slice(0, 3));
  }
} catch (e) {
  failed++;
  console.error('  ✗ smoke crashed: ' + e.message);
}
function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
console.log(`screenshots: ${SHOTS}`);
console.log(failed ? `FAILED (${failed})` : 'ALL PASS');
process.exit(failed ? 1 : 0);
