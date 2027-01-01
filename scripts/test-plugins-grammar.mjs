#!/usr/bin/env node
// test-plugins-grammar — lane plugin-settings-p0 (the VS Code plugin model, docs/design-plugin-settings.zh.md): the
// Plugins sidebar is a plain LIST and a plugin's configuration lives in All Settings. ① a census over
// `ls src/plugins/*.js`: every plugin has a settings table (src/plugin-settings.js) or says why not (`noSettings`),
// every table names a real plugin, helper files are not plugins ② the sidebar: a row = dot · name + description ·
// chip · ONE switch · [install] · ⚙ and the list draws no other control — no key box, no feature checkbox, no budget
// (RED CONTROL = the base's card: its Turn on button, key box and 3 checkboxes) ③ no engine / route reads a
// plugin's configuration out of plugins.json `config` (only frp's relay token, a secret, lives there) ④ lane
// llm-plugin-rename (the Decision API plugin is the LLM plugin): a census over src/ + scripts/ + data/bin + the agent docs
// + public/ — the old name is in no file but the migration, the registry's declared legacy env spellings and the legs that
// prove them (each row says why); the design docs keep their FILE names (history) — RED: a planted user-visible string.
// ⑥ lane plugin-consent-layout: both consent bodies open with `.dialog-intro` and the list of powers has its own rule (RED: the
// base 160045063's files).
// ⑦ lane plugin-update-button: the REAL plugins-ui.js in a fake DOM — a plugin that can update has «Update…» (B-db5d: a row of
// the row's «⋯» menu with Uninstall…, never inline), an uploaded / hand-placed one says how instead, the press opens the Update
// dialog and sends nothing else; the chip's menu has no Update (RED: the base 63f59d572's file; anchored copies of the checkpoint's row).
// ⑧ 主开发 r15678 (7): the same page's BUILT-IN rows — a program whose download was refused says so on its row, by the code, beside Install; one that is
// installed says nothing of an old refusal (RED: a copy that draws it whatever is installed, and one that draws none).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import { verdictOf, gateOf } from './lib/check.mjs';
import { zhClause } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, m) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
const PS = require(path.join(repo, 'src/plugin-settings.js'));
const read = (rel) => fs.readFileSync(path.join(repo, rel), 'utf8');
// THE BASE (7b6fa3c7b, the LLM plugin's base — a lane commit master never held): B-43a0 (lane bl-tests-e) — the RED controls
// below ran only where that branch was fetched (the push gate) and SKIPPED everywhere else. The few lines each control counts are
// FROZEN once (scripts/fixtures/off-master/7b6fa3c7b-plugins.json) and read on every checkout, the runner's depth-1 clone too.
const FX43 = JSON.parse(read('scripts/fixtures/off-master/7b6fa3c7b-plugins.json'));

console.log('① every plugin file has a settings table or a reason');
const files = fs.readdirSync(path.join(repo, 'src/plugins')).filter((f) => f.endsWith('.js')).sort();
const plugins = [], helpers = [];
for (const f of files) {
  const m = require(path.join(repo, 'src/plugins', f));
  if (m && typeof m === 'object' && !Array.isArray(m) && typeof m.id === 'string') plugins.push(m); else helpers.push(f);
}
ok(JSON.stringify(helpers) === JSON.stringify(['frp-pin.js', 'index.js', 'proc.js', 'program-land.js', 'tailscale-sign.js', 'which-kept.js']), `① helper files (no plugin id): ${helpers.join(', ')}`); // which-kept.js: where a command lives, KEPT (lane hub-sync-holds, rank 13) · program-land.js: how a downloaded program takes its place (B-574d)
const listed = require(path.join(repo, 'src/plugins/index.js')).map((p) => p.id).sort();
ok(JSON.stringify(plugins.map((p) => p.id).sort()) === JSON.stringify(listed), `① every plugin file is on the one list (${listed.join(', ')})`);
for (const p of plugins) {
  const tbl = PS.PLUGIN_SETTINGS[p.id];
  ok(!!tbl !== (typeof p.noSettings === 'string' && p.noSettings.length > 10), `① ${p.id}: ${tbl ? `a table of ${tbl.rows.length} rows` : `no table — «${p.noSettings}»`}`);
}
ok(verdictOf(Object.keys(PS.PLUGIN_SETTINGS).every((id) => plugins.some((p) => p.id === id))), '① every table names a real plugin');

console.log('② the sidebar is a list: name · description · chip · switch · [install] · ⚙ — nothing else');
// the list's controls, counted in the source of the Plugins panel (src/lib/plugins-ui.js minus the dialogs it opens:
// consent, install, the harness service offer — those are not the list)
const listSrc = (src) => { const a = src.indexOf('async openPluginsDialog('); const b = src.indexOf('async _pluginConsentDialog('); return src.slice(0, b > 0 ? b : undefined).slice(a > 0 ? a : 0); };
const helpersSrc = (src) => src.slice(0, src.indexOf('export function installPluginsUI'));
const controls = (src) => ({
  inputs: (src.match(/createElement\('(input|select|textarea)'\)/g) || []).length,
  password: (src.match(/type = 'password'|type: 'password'/g) || []).length,
  checkbox: (src.match(/'checkbox'/g) || []).length,
  budget: (src.match(/Budget|budget/g) || []).length,
  integrationCard: (src.match(/mountIntegrationCard|renderDictationCard/g) || []).length,
});
const now = read('src/lib/plugins-ui.js');
const c = controls(helpersSrc(now) + listSrc(now));
ok(c.inputs === 1 && c.checkbox === 1 && !c.password && !c.integrationCard, `② ONE input in the list's code — the switch's checkbox (role=switch): ${JSON.stringify(c)}`);
ok(verdictOf(/cb\.setAttribute\('role', 'switch'\)/.test(now)), '② the toggle is a role=switch');
const rowFn = now.slice(now.indexOf('function pluginRow('), now.indexOf('\n}\n', now.indexOf('function pluginRow(')));
// lane ui-phone-and-fit pick 1: the row is the RAIL ROW (src/lib/rail-row.js) — railRow draws lead · the name block · the controls in
// the order given (a fourth control folds into «⋯», its order kept); the law read through it: dot · name+description · chip · switch · [install] · ⚙
const RAIL = read('src/lib/rail-row.js');
ok(gateOf(/railRow\(\{ className: 'plugin-row', lead: dot, name: label,[^}]*desc: description \|\| '',[^}]*main: \[fact\], controls: \[open, c, sw, install, gear\], max: open \? 4 : 3 \}\)/.test(rowFn))
  && gateOf(/r\.replaceChildren\(\.\.\.\[lead, m, ctl\]\.filter\(Boolean\)\);/.test(RAIL)) && verdictOf(/const list = \(controls \|\| \[\]\)\.filter\(Boolean\);/.test(RAIL)), '② a row appends exactly dot · name+description · [«Update…» while something is new, row B-44c1: the row then takes four, so that nothing else folds] · chip · [switch — none when it cannot be used, lane ui-controls-and-bugs: railRow drops it] · [install] · ⚙');
ok((listSrc(now).match(/pluginRow\(\{/g) || []).length === 2, '② built-in AND manifest plugins draw through the same row');
// lane decision-spend-readout: the ONE extra line a row may carry is a READOUT under the description (the LLM plugin's
// money today) — a div inside the name+description block, painted from the PURE line, never a control
const factIsReadout = (src, fn) => /main: \[fact\]/.test(fn) && /for \(const x of \(main \|\| \[\]\)\) if \(x\) m\.appendChild\(x\);/.test(RAIL)
  && (src.match(/\bfact = Object\.assign\(document\.createElement\('(\w+)'\)/g) || []).every((m) => /'div'/.test(m))
  && /\bfact = Object\.assign\(document\.createElement\('div'\), \{ className: 'plugin-row-fact' \}\)/.test(src)
  && !/\bfact\.(onclick|addEventListener|tabIndex|contentEditable)\b/.test(src) && /paintDecisionLine\(fact, x, 'short'\)/.test(src);
ok(verdictOf(factIsReadout(listSrc(now), rowFn)), '② the row\'s second line (plugin-row-fact) is a readout in the name+description block: a div, painted from decisionTodayLine, no handler');
const asButton = listSrc(now).replace("fact = Object.assign(document.createElement('div'), { className: 'plugin-row-fact' });", () => "fact = Object.assign(document.createElement('button'), { className: 'plugin-row-fact' }); fact.onclick = () => {};");
ok(asButton !== listSrc(now) && !factIsReadout(asButton, rowFn), '② RED CONTROL: the same line drawn as a button with a handler is refused by the census');
const cb = controls(FX43.panelLines.join('\n'));
ok(FX43.panelLines.length > 5 && cb.inputs > 1 && cb.checkbox >= 3 && cb.integrationCard > 0, `② RED CONTROL: the base's panel (7b6fa3c7b, its control lines frozen) draws ${cb.inputs} inputs, ${cb.checkbox} checkboxes, a key box (${cb.integrationCard} card mounts) — this census refuses it`);
const voiceCard = read('src/lib/voice-plugin-card.js');
ok(!/createElement\('(input|select)'\)/.test(voiceCard) && verdictOf(/renderVoiceSheet/.test(voiceCard)), '② the Voice sheet holds actions only (Connect + proposal cards) — no key box, no language select');

console.log('③ nobody reads a plugin\'s configuration from plugins.json config');
const READERS = ['src/server/decision-engine.js', 'src/server/voice-teach-engine.js', 'src/routes/voice.js', 'src/plugins/llm.js', 'src/plugins/voice-input.js', 'src/plugins/tailscale.js', 'src/plugins/frp.js'];
const code = (src) => src.split('\n').map((l) => l.replace(/\s\/\/ .*$/, '')).filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join('\n'); // comments may say "never rec.config"
const configReads = (src) => (code(src).match(/(peek\(\)|rec)\.config\b|\.config \|\| \{\}|\(\(plugin\.peek\(\) \|\| \{\}\)\.config\)/g) || []).length;
const hits = READERS.map((f) => [f, configReads(read(f))]).filter(([f, n]) => n && f !== 'src/plugins/frp.js');
ok(!hits.length, `③ no config reads in ${READERS.length - 1} engines / plugins / routes${hits.length ? ' — ' + JSON.stringify(hits) : ''}`);
const frp = read('src/plugins/frp.js');
ok(gateOf(/token: c\.token \|\| FRPS_TOKEN/.test(frp)) && gateOf(/serverAddr: v\.serverAddr \|\| FRPS_ADDR/.test(frp)) && verdictOf(/subDomainHost: v\.subDomainHost/.test(frp)), '③ frp reads only its relay TOKEN (a secret) from its record; the address / port / subdomain host are settings rows');
const baseHits = FX43.configReadLines.map((x) => configReads(x.line)).reduce((a, x) => a + x, 0);
ok(FX43.configReadLines.length > 3 && baseHits >= 4, `③ RED CONTROL: the base (7b6fa3c7b, its seven readers' config lines frozen) reads plugin configuration from plugins.json ${baseHits} times`);

console.log('④ the old plugin name is gone from every file an owner or an agent reads (lane llm-plugin-rename)');
// the needles: the id, the English name, the zh / ja names, the old env prefix; the design docs keep their FILE names
const OLD_NAME = /decision-api|Decision API|决策 ?API|判定 ?API|DECISION_API/;
const DOC_NAME = /design-decision-api(\.zh)?\.md/g;
// the files where the old name is RIGHT — each with why (a row that holds no hit any more is RED: it would hide a new one)
const ALLOWED = {
  'src/server/migrations.js': 'the 2026-10-llm-rename migration moves the stores off the old id (a shipped migration\'s note is never edited)',
  'src/integration-registry.js': 'the LLM row\'s declared legacy spellings (clusterEnv.legacy) — the fleet\'s presets still carry them',
  'scripts/test-migrations.mjs': 'the stores of a pre-rename instance the migration moves (fixtures)',
  'scripts/test-cluster-presets.mjs': 'the legacy env leg (the old prefix alone resolves; both set ⇒ the new one wins)',
  'scripts/test-plugin-settings.mjs': 'its RED control re-plants the base\'s second truth, frozen from the plugin\'s old file (7b6fa3c7b)',
  'scripts/test-plugins-grammar.mjs': 'this census\'s own needles',
  'scripts/fixtures/off-master/7b6fa3c7b-plugins.json': 'the base\'s frozen lines (B-43a0): its old id and label ARE what ④\'s RED control reads',
  'scripts/test-settings-view.mjs': 'its §9b word needle + the base\'s row words as that needle\'s RED control',
};
const nameCensus = (files, readOf) => {
  const hits = {};
  for (const f of files) {
    let t; try { t = readOf(f); } catch { continue; }
    const n = t.replace(DOC_NAME, '').split('\n').filter((l) => OLD_NAME.test(l)).length;
    if (n) hits[f] = n;
  }
  return { hits, offenders: Object.keys(hits).filter((f) => !Object.hasOwn(ALLOWED, f)) };
};
let tracked = null;
try { tracked = execFileSync('git', ['-C', repo, 'ls-files', '--', 'src', 'scripts', 'data/bin', 'docs/agent', 'public'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter((f) => f && !/\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip|gz|wasm)$/i.test(f)); } catch { tracked = null; }
if (!tracked || !tracked.length) console.log('  SKIP ④ — no git file list here (the census reads the tracked files)');
else {
  const nc = nameCensus(tracked, read);
  ok(tracked.length > 400 && !nc.offenders.length, `④ ${tracked.length} files: the old name only in the ${Object.keys(nc.hits).length} allowed (${Object.entries(nc.hits).map(([f, n]) => f + ' ' + n).join(', ')})${nc.offenders.length ? ' — RED: ' + nc.offenders.map((f) => f + ' ' + nc.hits[f]).join(', ') : ''}`);
  const dead = Object.keys(ALLOWED).filter((f) => !nc.hits[f]);
  ok(!dead.length, `④ every allowed row still holds the old name (a dead row would hide a new hit)${dead.length ? ' — dead: ' + dead.join(', ') : ''}`);
  // RED CONTROLS — a planted user-visible string in three shapes, through the SAME census
  const plant = (f, from, to) => nameCensus([f], (x) => { const t = read(x); if (!t.includes(from)) throw new Error('anchor'); return t.replace(from, to); }).offenders.includes(f);
  ok(verdictOf(plant('src/plugins/llm.js', "label: 'LLM',", "label: 'Decision API',")), '④ RED CONTROL: the plugin\'s label planted back as "Decision API" is caught');
  ok(verdictOf(plant('src/lib/i18n-zh.js', '"Judging model": "判断模型",', '"Judging model": "决策 API 判断模型",')), '④ RED CONTROL: a zh word planted back as 「决策 API」 is caught');
  ok(verdictOf(plant('src/lib/settings-ui.js', "pluginCategoryOf('llm')", "pluginCategoryOf('decision-api')")), '④ RED CONTROL: the old id planted back into a client door is caught');
  ok(!OLD_NAME.test('see docs/design-decision-api.zh.md §2.2'.replace(DOC_NAME, '')), '④ the design doc\'s FILE name is not a hit (its head note says the plugin is the LLM plugin now)');
  ok(FX43.pluginNames.length === 2 && verdictOf(FX43.pluginNames.every((l) => OLD_NAME.test(l))), '④ RED CONTROL: the base\'s plugin file (7b6fa3c7b, its id and label frozen) names the old plugin — the needle reads it');
}

// ⑤ lane engine-plugin (design-custom-browser-plugin §1.1): the capability word `browser-engine` — the built-in family's half of
// the ONE engine table: a plugin that declares it must have the two verbs (refused by name at registration otherwise), the
// manager lists every one that declares it, and hands out only a verb CAP_VERBS names for a capability it declares
console.log('— ⑤ the capability word browser-engine (CAP_VERBS: probe + launchOptions)');
{
  const PL = require(path.join(repo, 'src/plugins.js'));
  ok(JSON.stringify(PL.CAP_VERBS['browser-engine']) === JSON.stringify(['probe', 'launchOptions']), '⑤ CAP_VERBS[\'browser-engine\'] = [probe, launchOptions] (the engine registry\'s two verbs)');
  const base0 = { install() {}, start() {}, stop() {}, status() { return {}; } };
  const def = (extra = {}) => ({ id: 'fake-engine', label: 'Fake engine', description: 'x', provides: ['browser-engine'], create: () => ({ ...base0, ...extra }) });
  let e1 = null; try { PL.validatePlugin(def(), { ...base0 }); } catch (e) { e1 = e; }
  let e2 = null; try { PL.validatePlugin(def(), { ...base0, probe() {}, launchOptions() {} }); } catch (e) { e2 = e; }
  ok(gateOf(e1) && gateOf(/verb probe\(\) missing/.test(e1.message)) && !e2, '⑤ a built-in plugin declaring browser-engine without probe() is refused BY NAME at registration; with both verbs it registers', e1 && e1.message);
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vs-pg-eng-'));
  try {
    const m = new PL.PluginManager({ dataDir: dir, broadcast: () => {}, plugins: [def({ probe: () => ({ ok: 1 }), launchOptions: () => ({}) }), { id: 'plain-one', label: 'Plain', description: 'x', provides: [], create: () => ({ ...base0 }) }] });
    let e3 = null; try { m.capVerb('plain-one', 'browser-engine', 'probe'); } catch (e) { e3 = e; }
    let e4 = null; try { m.capVerb('fake-engine', 'browser-engine', 'install'); } catch (e) { e4 = e; }
    ok(JSON.stringify(m.providerIds('browser-engine')) === '["fake-engine"]' && m.capVerb('fake-engine', 'browser-engine', 'probe')().ok === 1 && gateOf(e3) && verdictOf(e4), '⑤ providerIds lists every declarer; capVerb hands out only a CAP_VERBS verb of a declared capability (a plugin that does not declare it, or another verb, refused)', { e3: e3 && e3.message, e4: e4 && e4.message });
    const reg = require(path.join(repo, 'src/server/browser-engines.js')).create({ plugins: m });
    ok(JSON.stringify(reg.rows()) === JSON.stringify([{ id: 'builtin.fake-engine', label: 'Fake engine', family: 'builtin', version: null }]), '⑤ …and the engine table addresses a built-in engine `builtin.<id>` (the manifest id rule), beside the manifest family', reg.rows());
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// ⑥ lane plugin-consent-layout (the owner on the plugin consent dialog, 2026-11-01: «布局问题»): a dialog's explanation is that
// dialog's body text — both consent bodies (the plugin consent + Show capabilities…, the harness-service offer) open with
// `.dialog-intro`, never the Usage window's 10 px dim `.usage-note`; the list of powers has its own rule (padding-left ≤ 20 px,
// margin 0, the intro's size). THE FENCE — the layout itself is measured in headless chrome (test-plugin-consent-chrome).
// RED CONTROL = the base 160045063's files (SKIP by name when the object is absent).
console.log('⑥ the consent dialogs open with their own body text (.dialog-intro); the list of powers has its own rule');
{
  const at = (sha, rel) => { try { return execFileSync('git', ['-C', repo, 'show', `${sha}:${rel}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
  const fence = (ui, css) => {
    const intros = ['async _pluginConsentDialog(', '_harnessServiceDialog('].map((fn) => { const a = ui.indexOf(fn); const m = a < 0 ? null : ui.slice(a).match(/body\.innerHTML = `\s*<div class="([^"]+)"/); return m ? m[1] : null; });
    const rule = (sel) => { const m = css.match(new RegExp('^' + sel.replace(/\./g, '\\.') + ' \\{([^}]*)\\}', 'm')); return m ? m[1] : null; };
    const list = rule('.plugin-caps-list'), intro = rule('.dialog-intro'), px = (r, k) => { const m = r && r.match(new RegExp(k + ':\\s*(\\d+)px')); return m ? +m[1] : null; };
    return { intros, listPad: px(list, 'padding-left'), listMargin0: !!list && /margin:\s*0[;\s]/.test(list), listFs: px(list, 'font-size'), introFs: px(intro, 'font-size'), introDim: !intro || /--text-dim/.test(intro) };
  };
  const holds = (f) => f.intros.every((c) => c === 'dialog-intro') && f.listPad != null && f.listPad <= 20 && f.listMargin0 && f.listFs != null && f.listFs === f.introFs && !f.introDim;
  const f = fence(now, read('public/style.css'));
  ok(verdictOf(holds(f)), `⑥ both consent bodies open with ${JSON.stringify(f.intros)}; .plugin-caps-list { padding-left ${f.listPad}px, margin 0: ${f.listMargin0}, ${f.listFs}px } = .dialog-intro's ${f.introFs}px, not --text-dim`);
  const zh = read('src/lib/i18n-zh.js').split('\n').find((l) => l.includes('"Can be chosen as the agent browser: it names the program')) || '';
  ok(verdictOf(zh.includes(zhClause("Can be chosen as the agent browser: it names the program VibeSpace starts as a profile's browser, outside the plugin sandbox.", 1))), '⑥ the browser-engine capability in zh names the program VibeSpace starts as a profile\'s browser');
  const bu = at('160045063', 'src/lib/plugins-ui.js'), bc = at('160045063', 'public/style.css');
  if (bu && bc) { const fb = fence(bu, bc); ok(!holds(fb), `⑥ RED CONTROL: the base 160045063 fails the same fence (${JSON.stringify(fb.intros)}, list rule ${fb.listPad == null ? 'absent' : fb.listPad + 'px'})`); }
  else console.log('  SKIP ⑥ RED CONTROL — the base object 160045063 is not in this clone');
}

// ⑦ lane plugin-update-button (the owner, 2026-11-02, asked to press Update on the Custom Browser Kernel row: «有问题，看聊天» —
// the owner's screenshot showed name · switch · ⚙ · 「运行中」 · 「卸载…」 and no Update; it lived ONLY in the status chip's menu, and a
// status chip reads as a badge). The lane's answer was a labelled control on the row (since B-db5d: a row of the row's «⋯»). The REAL plugins-ui.js,
// esbuild-bundled with its imports stubbed (utils: fetchJson / showToast / showContextMenu recorded; i18n: the English words),
// renders the manifest list into a fake DOM: git / path / github-release installs ⇒ «Update…» with Uninstall… (B-db5d: the «⋯» rows);
// a zip install ⇒ no Update button (never a greyed one) + «upload the new .vsp»; a hand-placed folder ⇒ «placed by hand»; a press
// opens the Update dialog (row B-44c1: what changed first — it asks /whats-new and updates nothing by itself; the dialog's own legs:
// ⑩); the chip's menu lists no Update (ONE door). RED CONTROL = the base 63f59d572's file
// through the same walk (SKIP by name when the object is absent). The row's layout at 1000 × 600 zh: test-plugin-consent-chrome ⑨.
// B-db5d (the owner, 2026-11-18, on this row at a narrow width: «更新 卸载应该收进...里»): Update… and Uninstall… are ROWS OF THE
// ROW'S «⋯» MENU at every width — the walk opens the «⋯» as a person does and presses its rows (Update… first; NO Update row for
// an uploaded file or a hand-placed folder; Uninstall… asks its confirm); a plugin with settings keeps its ⚙ on the row. RED
// CONTROLS 2–3 = anchored copies of this tree's file: the checkpoint's row (the two buttons inline, the ⚙ counted into the «⋯»), an
// Update… that updates at once.
console.log('⑦ a plugin that can update has «Update…» in its row\'s «⋯» (B-db5d: with «Uninstall…», never inline); one that cannot says how; the chip has no Update');
{
  const esbuild = require(path.join(repo, 'node_modules/esbuild'));
  const { pathToFileURL } = await import('node:url');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MUT = mutantCopies('plugins-grammar', repo);
  const W = globalThis.__pu = { calls: [], posts: [], toasts: [], menus: [], confirms: [], modals: [], facts: null, updates: [], holds: [], push: null, looks: 0, lists: 0, look: null, mute: false, menu: false, asksMenu: 0, pressed: false, asksPress: 0, rest: 0, dead: false, teach: null, skips: [], byId: {} };
  const STUBS = {
    './utils.js': `const W = globalThis.__pu;
      export const createModalShell = (o) => W.modal(o); export const freshKey = (k) => k;
      export const fetchJson = (u, o) => W.fetchJson(u, o); export const showToast = (m, o) => { W.toasts.push([m, (o && o.type) || 'info']); };
      export const showConfirmDialog = async (o) => { W.confirms.push(o && o.title); return false; }; export const showContextMenu = (x, y, items) => { W.menus.push(items); };
      export const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); export const copyText = async () => {};
      export const heldWordsOf = (d) => (d && d.code === 'plugins_unread' ? 'plugins held' : null); export const pluginsHeldWords = () => 'plugins held';`,   // B-f276 family unit 1: the held store's words by code
    './i18n.js': 'export const resolveLang = () => "zh"; export const t = (s, p) => String(s).replace(/\\{(\\w+)\\}/g, (m, k) => (p && k in p ? String(p[k]) : m));',
    './agent-meta.js': 'export const BACKEND_META = {};',
    './voice-plugin-card.js': 'export const renderVoiceSheet = () => {};',
    './settings-schema.js': "export const pluginCategoryOf = (id) => (id === 'kit.path' ? 'plugin.kit' : null); export const SETTINGS_SCHEMA = {};",   // kit.path has settings: its ⚙ is a real button (B-db5d: it stays inline)
    './decision-readout.js': 'export const decisionLineOf = () => null, paintDecisionLine = () => {}, liveDecisionLine = () => null;',
    '../plugin-cred-state.js': 'export const pluginGitCredOf = () => null;',
  };
  class El {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.dataset = {}; this.attrs = {}; this._text = ''; this.className = ''; this.title = ''; this.disabled = false; this.onclick = null; }
    get classList() { const el = this; const has = () => el.className.split(/\s+/).filter(Boolean); return { add: (...c) => { el.className = [...new Set([...has(), ...c])].join(' '); }, contains: (c) => has().includes(c), toggle: (c, on) => { el.className = [...has().filter((x) => x !== c), ...(on ? [c] : [])].join(' '); } }; }
    append(...ns) { for (const n of ns) this.appendChild(typeof n === 'string' ? Object.assign(new El('#text'), { _text: n }) : n); }
    appendChild(n) { n.parentNode = this; this.children.push(n); return n; }
    // the rail row (lane ui-phone-and-fit pick 1) fills a row with replaceChildren and finds its parts by a class or a tag
    replaceChildren(...ns) { for (const c of this.children) c.parentNode = null; this.children = []; this._text = ''; this.append(...ns); if (this.scrollTop) this.scrollTop = 0; }   // (a box whose content goes stands at its top again)
    contains(n) { return this.all().includes(n); }
    closest(sel) { for (let x = this; x; x = x.parentNode) if (x.className.split(/\s+/).includes(sel.slice(1))) return x; return null; }
    focus() { W.focused = this; }
    removeAttribute(k) { delete this.attrs[k]; }
    querySelectorAll(sels) { return this.all().slice(1).filter((e) => sels.split(', ').some((sel) => (sel.startsWith('.') ? e.className.split(/\s+/).includes(sel.slice(1)) : e.tagName === sel.toUpperCase()))); }
    querySelector(sel) { if (sel.includes(':active')) { W.asksPress++; return W.pressed ? {} : null; } return this.querySelectorAll(sel)[0] || null; }
    get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
    set textContent(v) { this._text = String(v); this.children = []; }
    get innerHTML() { return this._html || ''; }
    set innerHTML(h) { this._html = String(h); this._text = this._html.replace(/<[^>]*>/g, ''); this.children = []; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0 }; }
    all() { return [this, ...this.children.flatMap((c) => c.all())]; }
    get isConnected() { return true; }
    click() { return this.onclick ? this.onclick({ currentTarget: this, stopPropagation() { }, preventDefault() { } }) : undefined; }
  }
  globalThis.document = { createElement: (tag) => new El(tag), querySelector: (sel) => { if (sel === '.context-menu') W.asksMenu++; return sel === '.context-menu' && W.menu ? {} : null; }, getElementById: (id) => W.byId[id] || null, body: new El('body'),
    get activeElement() { return W.focused && W.root && W.root.contains(W.focused) ? W.focused : this.body; } };   // (an element that left the page has no focus)
  const SHA = 'a'.repeat(40);
  const mrow = (id, install) => ({ id, label: id, version: '0.1.5', description: 'a plugin', valid: true, enabled: true, server: true, state: 'running', install, contributes: {} });
  const ROWS = [
    mrow('kit.git', { source: 'git', value: 'https://example.invalid/userW/kit.git', ref: 'main', sha: SHA }),
    mrow('kit.path', { source: 'path', value: '/srv/kit' }),
    mrow('kit.release', { source: 'github-release', value: 'userW/kit' }),
    mrow('kit.zip', { source: 'zip', value: 'kit.vsp' }),
    mrow('kit.hand', null),
  ];
  // the server's answers: an update's from W.updates, what the dialog is told from W.facts (⑩)
  W.fetchJson = async (u, o) => {
    W.calls.push([u, (o && o.method) || 'GET']); if (u === '/api/plugins/look') W.looks++;
    if (u === '/api/plugins') return W.dead ? null : { plugins: W.builtin || [] };
    if (u === '/api/plugins/manifests') { W.lists++; const h = W.holds.shift(), now_ = W.mute ? null : JSON.parse(JSON.stringify({ plugins: ROWS, ...(W.look ? { look: W.look } : {}) })); if (h) await h; return now_; }
    if (u === '/api/voice/teach') return { proposals: Array(W.teach || 0).fill({}) };
    const m = /^\/api\/plugins\/manifests\/([^/]+)\/update$/.exec(u);
    if (o && o.body) W.posts.push([u.split('/').pop(), JSON.parse(o.body)]);
    if (m) return W.updates.shift() || { plugin: { id: m[1], version: '0.1.6' } };
    if (/\/whats-new$/.test(u)) return typeof W.facts === 'function' ? await W.facts() : W.facts || { error: 'nothing in this leg' };
    if (/\/skip$/.test(u)) return W.skips.length ? W.skips.shift() : { ok: true };
    return {};
  };
  W.modal = (o) => { const m = { id: o.id, title: o.title, body: new El('div'), closed: false }; Object.defineProperty(m.body, 'isConnected', { get: () => !m.closed }); W.modals.push(m); return { body: m.body, close: () => { m.closed = true; } }; };
  const tick = () => new Promise((r) => setTimeout(r, 15));
  const J = JSON.stringify;
  // ONE BUNDLE A SOURCE TEXT (the panel's and the dialog's), loaded anew for each scene: its module's own memory begins empty
  const bundles = new Map(); let loads = 0;
  const load = async (src, tag, entry = 'plugins-ui.js') => {
    const key = [entry, src, STUBS['./plugin-update-dialog.js'] || ''].join('\0'); let f = bundles.get(key);
    if (!f) {
      const stub = { name: 'pu-stubs', setup(b) {
        b.onResolve({ filter: /^\.\.?\// }, (a) => (Object.hasOwn(STUBS, a.path) ? { path: a.path, namespace: 'pu-stub' } : null));
        b.onLoad({ filter: /.*/, namespace: 'pu-stub' }, (a) => ({ contents: STUBS[a.path], loader: 'js', resolveDir: path.join(repo, 'src/lib') }));
      } };
      const out = await esbuild.build({ stdin: { contents: src, resolveDir: path.join(repo, 'src/lib'), sourcefile: entry, loader: 'js' }, bundle: true, format: 'esm', write: false, plugins: [stub], logLevel: 'silent' });
      f = path.join(MUT.dir, `plugins-ui-${tag}-${bundles.size}.mjs`); fs.writeFileSync(f, out.outputFiles[0].text); MUT.files.push(f); bundles.set(key, f);
    }
    return import(`${pathToFileURL(f).href}?load=${++loads}`);
  };
  const walk = async (src, tag) => {
    const { installPluginsUI } = await load(src, tag);
    function App() { }
    installPluginsUI(App);
    const app = new App(); const root = new El('div'); W.root = root; app.ws = { onGlobal: (fn) => { W.push = fn; return () => { }; } };
    await app.openPluginsDialog({ container: root });
    const rowOf = (id) => root.all().find((e) => e.className.split(/\s+/).includes('plugin-row') && e.dataset.plugin === id) || null;   // the rail row: 'rail-row plugin-row'
    const buttons = (row) => (row ? row.all().filter((e) => e.tagName === 'BUTTON') : []);
    // B-db5d: THE «⋯» AS A PERSON PRESSES IT — the row's own more button; its menu = the rows showContextMenu was handed (a row's
    // action presses its button: what the button does is what the row does)
    const menuOf = (row) => { const more = row && row.all().find((e) => /\brail-row-more\b/.test(e.className)); if (!more) return null; W.menus.length = 0; more.onclick({ stopPropagation() { } }); return W.menus[0] || []; };
    const rows = {};
    for (const { id } of ROWS) {
      const row = rowOf(id), menu = menuOf(row);
      rows[id] = { buttons: buttons(row).map((e) => e.textContent), inline: buttons(row).some((e) => e.textContent === 'Update…' || e.textContent === 'Uninstall…'), menu: menu ? menu.map((i) => i.label) : null,
        fact: (row && row.all().find((e) => /\bplugin-row-fact\b/.test(e.className)) || {}).textContent || null };
    }
    const press = async (id) => {
      W.calls.length = 0; W.modals.length = 0;
      const item = (menuOf(rowOf(id)) || []).find((i) => i.label === 'Update…' && typeof i.action === 'function');
      if (item) { await item.action(); await tick(); }
      return { asked: W.calls.filter(([, m]) => m === 'POST').map(([u]) => u.replace('/api/plugins/manifests/', '')), dialogs: W.modals.map((m) => m.id) };
    };
    const pressed = {}; for (const id of ['kit.git', 'kit.path', 'kit.release']) pressed[id] = await press(id);
    // the menu's Uninstall… asks its confirm (refused here: nothing is deleted)
    W.calls.length = 0; W.confirms.length = 0;
    const un = (menuOf(rowOf('kit.zip')) || []).find((i) => i.label === 'Uninstall…' && typeof i.action === 'function');
    if (un) { await un.action(); await tick(); }
    const puninstall = { pressed: !!un, confirms: [...W.confirms], deletes: W.calls.filter(([, m]) => m === 'DELETE').length };
    W.menus.length = 0;
    const chip = rowOf('kit.git') && rowOf('kit.git').all().find((e) => /\bplugin-chip\b/.test(e.className));
    if (chip && chip.onclick) chip.onclick({ currentTarget: chip, stopPropagation() { } });
    const built = Object.fromEntries((W.builtin || []).map(({ id }) => { const row = rowOf(id), facts = row ? row.all().filter((e) => e.dataset.installRefused) : []; return [id, { drawn: !!row, buttons: buttons(row).map((e) => e.textContent), refused: facts.map((e) => [e.dataset.installRefused, e.textContent]) }]; }));
    return { app, root, rowOf, menuOf, rows, built, pressed, puninstall, menu: (W.menus[0] || []).map((i) => i.label) };
  };
  const ZIP_WORDS = 'Installed from an uploaded file — upload the new .vsp through Install plugin…';
  const HAND_WORDS = 'Placed by hand — reinstall it through Install plugin… to make it updatable';
  const verdict = (w) => ({
    // B-db5d: Update… then Uninstall… are the row's «⋯» rows (never inline buttons); a source that cannot update has NO Update row
    updatable: ['kit.git', 'kit.path', 'kit.release'].every((id) => J(w.rows[id].menu) === J(['Update…', 'Uninstall…']) && !w.rows[id].inline),
    zip: J(w.rows['kit.zip'].menu) === J(['Uninstall…']) && !w.rows['kit.zip'].inline && w.rows['kit.zip'].fact === ZIP_WORDS,
    hand: J(w.rows['kit.hand'].menu) === J(['Uninstall…']) && !w.rows['kit.hand'].inline && w.rows['kit.hand'].fact === HAND_WORDS,
    gearInline: w.rows['kit.path'].buttons.includes('⚙') && !(w.rows['kit.path'].menu || []).includes('Open settings'),
    uninstall: w.puninstall.pressed && J(w.puninstall.confirms) === J(['Uninstall plugin']) && w.puninstall.deletes === 0,
    opens: Object.entries(w.pressed).every(([id, p]) => J(p) === J({ asked: [`${id}/whats-new`], dialogs: ['plugin-update-dialog'] })),   // row B-44c1
    oneDoor: w.menu.includes('Show capabilities…') && !w.menu.some((l) => /^Update/.test(l)),
  });
  const w = await walk(now, 'now'), v = verdict(w);
  ok(verdictOf(v.updatable), `⑦ B-db5d: git / path / github-release installs: the row's «⋯» lists «Update…» then «Uninstall…», neither drawn on the row (${['kit.git', 'kit.path', 'kit.release'].map((id) => `${id}: row ${J(w.rows[id].buttons)}, ⋯ ${J(w.rows[id].menu)}`).join(' · ')})`);
  ok(verdictOf(v.zip), `⑦ a zip install: the «⋯» has NO Update row (only ${J(w.rows['kit.zip'].menu)}), the row says «${w.rows['kit.zip'].fact}» (row ${J(w.rows['kit.zip'].buttons)})`);
  ok(verdictOf(v.hand), `⑦ a hand-placed folder: the «⋯» has NO Update row (only ${J(w.rows['kit.hand'].menu)}), the row says «${w.rows['kit.hand'].fact}» (row ${J(w.rows['kit.hand'].buttons)})`);
  ok(verdictOf(v.gearInline), `⑦ B-db5d: a plugin with settings keeps its ⚙ ON the row, never in the «⋯» (kit.path: row ${J(w.rows['kit.path'].buttons)}, ⋯ ${J(w.rows['kit.path'].menu)})`);
  ok(verdictOf(v.uninstall), `⑦ B-db5d: the «⋯»'s «Uninstall…» asks its confirm (${J(w.puninstall.confirms)}) and, refused, deletes nothing (${w.puninstall.deletes} DELETE)`);
  ok(verdictOf(v.opens), `⑦ the press opens the Update dialog, which asks what changed; nothing is updated by it (${J(w.pressed)})`);
  ok(verdictOf(v.oneDoor), `⑦ ONE door: the chip's menu lists ${J(w.menu)} — no Update`);
  const b0 = (() => { try { return execFileSync('git', ['-C', repo, 'show', '63f59d572:src/lib/plugins-ui.js'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } })();
  if (b0 === null) console.log('  SKIP ⑦ RED CONTROL — the base object 63f59d572 is not in this clone');
  else {
    const wb = await walk(b0, 'base'), vb = verdict(wb);
    const red = Object.entries(vb).filter(([, x]) => !x).map(([k]) => k);
    ok(verdictOf(['updatable', 'zip', 'hand', 'opens', 'oneDoor'].every((k) => red.includes(k))), `⑦ RED CONTROL: the base 63f59d572 fails the same walk — ${red.join(', ')} (its kit.git row: ${J(wb.rows['kit.git'].buttons)}; its chip menu: ${J(wb.menu)})`);
  }
  // B-db5d RED CONTROLS — anchored copies of THIS tree's file (scratch.mjs anchored: a moved line throws by name; never a git object a
  // shallow clone lacks — a skip is no red): (1) THE CHECKPOINT'S ROW — the cluster not always-folded (Update… / Uninstall… inline,
  // the ⚙ of a plugin with settings counted into the «⋯»); (2) an Update… that updates at once, as it was before the dialog
  const { anchored } = await import('./scratch.mjs');
  const runRed = async (name, from, to, keys) => {
    const code = anchored(now, from, to, name);
    const wc = await walk(code, name.replace(/\W+/g, '-').slice(0, 24)), vc = verdict(wc);
    const red = Object.entries(vc).filter(([, x]) => !x).map(([k]) => k);
    ok(verdictOf(keys.every((k) => red.includes(k))), `⑦ B-db5d RED CONTROL (${name}): the same walk goes red on ${keys.join(', ')} (red: ${red.join(', ')})`);
  };
  await runRed('the checkpoint row', " actions.dataset.railFold = 'always';", '', ['updatable', 'zip', 'hand', 'gearInline', 'opens']);
  await runRed('an Update that goes at once', 'upd.onclick = () => this.openPluginUpdate(p.id);', "upd.onclick = () => fetchJson(`/api/plugins/manifests/${p.id}/update`, { method: 'POST' });", ['opens']);

  console.log('⑧ a built-in program whose download was refused says so on its row');
  const refusedRow = (id, label, cap, installed, installRefused) => ({ id, label, provides: [cap], description: 'a program', installed, running: false, enabled: false, configured: true, installRefused });
  W.builtin = [refusedRow('tailscale', 'Tailscale', 'tunnel', false, { code: 'program_uncheckable', program: 'Tailscale', at: 1 }), refusedRow('frp', 'Public URLs (frp)', 'relay', true, { code: 'program_unproven', program: 'frp', at: 1 }), { ...refusedRow('other', 'Another', 'tunnel', false), installRefused: undefined }];
  const wr = await walk(now, 'refused'), T8 = 'Tailscale could not be checked, so it was not installed. Nothing on this machine changed. Try again later.';
  const all8 = (x) => ({ said: J(x.built.tailscale.refused) === J([['program_uncheckable', T8]]) && x.built.tailscale.buttons.includes('Install'), installed: x.built.frp.drawn && !x.built.frp.refused.length, none: x.built.other.drawn && !x.built.other.refused.length });
  ok(verdictOf(Object.values(all8(wr)).every(Boolean)), `⑧ the row of a program that is not installed says why, beside Install; an installed one and one never refused say nothing (${J(wr.built)})`);
  const COND = 'if (p.installRefused && !p.installed && programRefusalWords(p.installRefused)) {', reds = [];
  for (const [tag, to] of [['whatever-is-installed', 'if (p.installRefused && programRefusalWords(p.installRefused)) {'], ['never-drawn', 'if (false) {']]) reds.push(Object.entries(all8(await walk(anchored(now, COND, to, tag), tag))).filter(([, x]) => !x).map(([k]) => k).join());
  ok(J(reds) === J(['installed', 'said']), `⑧ RED CONTROL: drawn whatever is installed, an installed program wears an old refusal; never drawn, a person learns nothing (${J(reds)})`);
  W.builtin = [];

  console.log('⑨ row B-44c1: a plugin that has a new version says so on its own row, with «Update…» in the open; every other row as it was');
  const news = async (o, src = now, tag = 'news') => { ROWS.forEach((r) => { r.news = o[r.id] || null; }); W.looks = 0; const x = await walk(src, tag), looks = W.looks; ROWS.forEach((r) => { delete r.news; }); return { ...x.rows, looks }; };
  const N9 = { 'kit.git': { state: 'new', version: '0.1.6', at: 1 }, 'kit.path': { state: 'same', version: '0.1.5', at: 1 }, 'kit.release': { state: 'skipped', version: '0.2.0', at: 1 } };
  const n9 = await news(N9), open9 = (r) => r.buttons.includes('Update…') && J(r.menu) === J(['Uninstall…']), shut9 = (r) => !r.inline && J(r.menu) === J(['Update…', 'Uninstall…']);
  ok(n9['kit.git'].fact === 'New version 0.1.6, you have 0.1.5' && open9(n9['kit.git']) && n9['kit.path'].fact === 'New content, still 0.1.5' && open9(n9['kit.path']) && n9['kit.path'].buttons.includes('⚙'), `⑨ something new: the row says it, «Update…» stands in the open and not in the «⋯», and the ⚙ stays where it was (${J([n9['kit.git'], n9['kit.path']])})`);
  ok(n9['kit.release'].fact === '0.2.0 is skipped; you will hear of a higher one' && shut9(n9['kit.release']) && n9['kit.zip'].fact === ZIP_WORDS && n9['kit.hand'].fact === HAND_WORDS, `⑨ a skipped version is said quietly, «Update…» back in the «⋯»; an uploaded file and a hand-placed folder say what they said (${J(n9['kit.release'])})`);
  W.look = { at: 1, looking: false, on: true }; const f9 = await news({ 'kit.git': { state: null, code: 'vault-locked', at: 1 }, 'kit.path': { state: null, code: 'E_ODD', why: 'an odd answer', at: 1 }, 'kit.release': { state: 'needs', version: '2.0.0', needs: '9.0.0', at: 1 } }, now, 'news-fail'); W.look = { ...W.look, on: false }; const f9off = (await news({ 'kit.git': { state: null, code: 'vault-locked', at: 1 } }, now, 'news-fail'))['kit.git'].fact; W.look = null;
  ok(/^Could not look for a new version: the vault is locked; VibeSpace looks again once it is open \(/.test(f9['kit.git'].fact) && /^Could not look for a new version: the vault is locked — For you names what waits on it; Unlock… there \(/.test(f9off) && /^Could not look for a new version: its source gave no usable answer \(/.test(f9['kit.path'].fact) && f9['kit.release'].fact === 'Version 2.0.0 needs VibeSpace 9.0.0 or later' && shut9(f9['kit.release']), `⑨ a look that failed says why, in the page's words; a version for a newer VibeSpace has no press (${J([f9['kit.git'].fact, f9off, f9['kit.path'].fact, f9['kit.release'].fact])})`);
  // B-5e72: a higher version that cannot be used here is named beside the one that is offered, and alone where nothing under it is good
  const B9 = { version: '0.1.9', code: 'build_platform_unsupported', why: 'no kernel for sun-sparc computers' }, o9 = await news({ 'kit.git': { state: 'new', version: '0.1.6', at: 1, over: { version: '0.1.8', needs: '9.0.0' } }, 'kit.path': { state: 'skipped', version: '0.1.6', at: 1, over: B9 }, 'kit.release': { state: null, code: 'plugin_tree_rejected', why: 'raw', at: 1, over: { version: '0.1.7', code: 'plugin_tree_rejected', why: 'raw' } } }, now, 'news-over');
  ok(o9['kit.git'].fact === 'New version 0.1.6, you have 0.1.5 · Version 0.1.8 needs VibeSpace 9.0.0 or later' && open9(o9['kit.git']) && o9['kit.path'].fact === '0.1.6 is skipped; you will hear of a higher one · Version 0.1.9 cannot be used here: the engine offers no kernel for this computer' && o9['kit.release'].fact === 'Version 0.1.7 cannot be used here: its package is no valid plugin' && shut9(o9['kit.release']), `⑨ B-5e72: a higher version that cannot be used here is named, and why, beside the one that is offered; alone it is no «could not look» (${J([o9['kit.git'].fact, o9['kit.path'].fact, o9['kit.release'].fact])})`);
  const r9 = await news(N9, anchored(now, 'if (updateInTheOpen(p)) {', 'if (false) {', 'news-hidden'), 'news-hidden'), q9 = await news(N9, anchored(now, "    askLook('open');", '', 'news-unasked'), 'news-unasked');
  ok(!open9(r9['kit.git']) && n9.looks > 0 && q9.looks === 0, `⑨ RED CONTROLS: the press left in the «⋯», nobody sees it; the list that opens asks the hub to look (${n9.looks}, without the line ${q9.looks})`);

  console.log('⑩ row B-44c1: the Update dialog — what changed, what the press means, and the press');
  const DLG = './plugin-update-dialog.js', dialogText = read('src/lib/plugin-update-dialog.js');
  const NEW_RIGHT = { id: 'child-process', text: 'Server: run other programs (child processes)', params: {} }, OLD_RIGHT = { id: 'fs-read', text: 'Server: read files under {paths}', params: { paths: '/srv/kit' } };
  const F = (o = {}) => ({ id: 'kit.git', name: 'kit', have: '0.1.5', version: '0.1.6', state: 'new', unchanged: false, key: 'k6', print: 'h6', needs: null, tooOld: false, rights: [], asks: [OLD_RIGHT], enabled: true, consent: false, kernel: null, runs: false, source: 'example.invalid/userW/kit · main', notes: { kind: 'none', entries: [], more: 0 }, ...o });
  /** the dialog over one answer of the hub → what it says, and its presses; `red` = another text of the dialog's file */
  const dialog = async (facts, { updates = [], red = null, tag = 'dialog' } = {}) => {
    if (red) STUBS[DLG] = red; const x = await walk(now, tag); delete STUBS[DLG];
    W.facts = facts; W.updates = [...updates]; W.posts.length = 0; W.toasts.length = 0; W.modals.length = 0;
    await x.app.openPluginUpdate('kit.git'); const m = W.modals[0];
    const say = () => m.body.textContent, labels = () => m.body.all().filter((e) => e.tagName === 'BUTTON').map((e) => e.textContent);
    const press = async (re) => { const b = m.body.all().find((e) => e.tagName === 'BUTTON' && re.test(e.textContent)); if (!b || b.disabled) return false; await b.click(); await tick(); return true; };
    return { x, m, say, labels, press };
  };
  const KERNEL = { same: false, version: '0.1.6', bytes: 432 * 1048576, free: 86 * 1073741824, enough: true, first: false, inUse: true };
  const d1 = await dialog(F({ rights: [NEW_RIGHT], asks: [OLD_RIGHT, NEW_RIGHT], consent: true, runs: true, kernel: KERNEL, notes: { kind: 'changelog', lang: 'zh', more: 2, entries: [{ version: '0.1.6', head: '0.1.6 — 2026-12-27', body: '### Fixed\n- <img src=x onerror=boom()> **bold**' }] } }));
  const s1 = d1.say(), l1 = d1.labels(), html1 = d1.m.body.all().map((e) => e._html || '').join('');
  ok(['0.1.5 → 0.1.6', 'Update available', 'v0.1.6 — 2026-12-27', '<img src=x onerror=boom()> bold', 'The notes are longer', 'It asks for one more right', 'run other programs', 'the same power as VibeSpace itself', 'a download of 432 MB', '86.0 GB free', 'keeps the old kernel', 'stops for a few seconds'].every((x) => s1.includes(x)) && !s1.includes('/srv/kit') && !/onerror/.test(html1), `⑩ it says the two versions, the author's words as text, the ONE right that is new, the kernel and its size, what keeps running (${J(s1.slice(0, 400))})`);
  ok(J(l1) === J(['Skip this version', 'Cancel', 'Agree and update to 0.1.6']) && await d1.press(/^Agree/) && J(W.posts) === J([['whats-new', { lang: 'zh' }], ['update', { expect: 'h6', consent: true }]]) && d1.m.closed && W.toasts.some(([x]) => x === 'Updated kit.git to 0.1.6'), `⑩ «Agree and update» sends the print of what was shown, and the agreement; then it closes (${J(l1)}, ${J(W.posts)})`);
  const dk = (await dialog(F({ kernel: { same: true, version: 'k' } }))).say();
  ok(dk.includes('The browser kernel stays the same') && dk.includes('Nothing large is downloaded, and browsers that run now go on') && !dk.includes('new kernel'), `⑩ a new version with the same kernel: nothing large is downloaded, and browsers that run go on (${J(dk.slice(-420, -200))})`);
  const d2 = await dialog(F()); const s2 = d2.say(), l2 = d2.labels(); await d2.press(/^Update to/);
  ok(!/right|kernel|stops for/.test(s2) && s2.includes('gives no notes') && J(l2) === J(['Skip this version', 'Cancel', 'Update to 0.1.6']) && J(W.posts[1]) === J(['update', { expect: 'h6', consent: false }]), `⑩ nothing new asked for: no such line, «Update to 0.1.6», and no agreement is sent (${J(l2)}, ${J(W.posts[1])})`);
  let nth = 0; const moving = () => F(++nth === 1 ? {} : { version: '0.1.7', print: 'h7', key: 'k7' }), MOVED = { error: 'another package', code: 'plugin_moved_on', kept: true };
  const d3 = await dialog(moving, { updates: [MOVED] }); await d3.press(/^Update to/); const s3 = d3.say(), open3 = !d3.m.closed; await d3.press(/^Update to 0\.1\.7/);
  ok(open3 && s3.includes('Its source has changed since you looked') && s3.includes('0.1.5 → 0.1.7') && J(W.posts.map(([w, b]) => b.expect || w)) === J(['whats-new', 'h6', 'whats-new', 'h7']), `⑩ the source moved on: the dialog is drawn anew and says so; the next press names what it shows now (${J(W.posts)})`);
  const d4 = await dialog(F(), { updates: [{ error: 'raw words', code: 'plugin_git_timeout', kept: true }, { error: 'raw words', code: 'E_ODD' }] }); await d4.press(/^Update to/); const s4 = d4.say(); await d4.press(/^Update to/); const s4b = d4.say();
  ok(!d4.m.closed && s4.includes('Could not update: the host did not answer in time') && s4.includes('was not touched') && s4b.includes('Could not update: raw words') && !s4b.includes('was not touched'), `⑩ an update that failed: why, in the page's words; «not touched» only when the hub has seen it; and the press again (${J(s4.slice(-160))})`);
  const other = {}; for (const [k, o] of Object.entries({ same: { state: 'same', version: '0.1.5' }, unchanged: { state: 'none', unchanged: true, version: '0.1.5' }, rebased: { state: 'none', version: '0.1.5' }, needs: { tooOld: true, needs: '9.0.0' }, lower: { state: 'lower', version: '0.1.4' }, dropped: { consent: true }, off: { enabled: false, rights: [NEW_RIGHT], asked: true }, offPlain: { enabled: false, rights: [NEW_RIGHT] }, titles: { notes: { kind: 'commits', since: true, entries: [{ version: '', head: '', body: '- one' }], more: 0 } }, anew: { notes: { kind: 'commits', since: false, entries: [{ version: '', head: '', body: '- one' }], more: 0 } } })) { const d = await dialog(F(o)); other[k] = [d.labels(), d.say()]; }
  ok(J(other.same[0]) === J(['Cancel', 'Update']) && other.same[1].includes('New content, still 0.1.5') && J(other.unchanged[0]) === J(['Close']) && J(other.rebased[0]) === J(['Close']) && other.rebased[1].includes('You already have what its source holds') && J(other.needs[0]) === J(['Close']) && other.needs[1].includes('needs VibeSpace 9.0.0') && J(other.lower[0]) === J(['Cancel', 'Install 0.1.4']), `⑩ the same number, nothing new, one for a newer VibeSpace, a lower number: each says so, by its own button (${J(Object.entries(other).map(([k, v]) => [k, v[0]]))})`);
  ok(other.dropped[1].includes('What it may do has changed') && other.dropped[1].includes('/srv/kit') && other.dropped[0].includes('Agree and update to 0.1.6') && other.off[1].includes('It is turned off now. You are asked to agree when you turn it on.') && other.off[0].includes('Update to 0.1.6') && other.offPlain[1].includes('It is turned off now.') && !other.offPlain[1].includes('You are asked to agree'), `⑩ a surface that changed without a new line is agreed to as a whole; a plugin that is off is not agreed to here (${J([other.dropped[0], other.off[0]])})`);
  ok(other.titles[1].includes('The titles of the changes since yours:') && other.anew[1].includes('The titles of its newest changes:') && !other.anew[1].includes('since yours'), `⑩ titles instead of notes: the changes since yours, or, where yours is not among them, its newest ones (${J(other.anew[1].slice(0, 160))})`);
  const dv = await dialog(F({ over: { version: '0.2.0', needs: '9.0.0' } })), db = await dialog(F({ bar: { code: 'browser_engine_protocol', why: 'raw' }, kernel: null })), dn = await dialog({ error: 'raw', code: 'plugin_tree_rejected', over: { version: '0.1.7', code: 'plugin_tree_rejected', why: 'raw' } }), dm = await dialog({ error: 'raw', code: 'plugin_file_missed', again: true, over: { version: '0.1.7', code: 'plugin_file_missed', why: 'raw' } });
  ok(dv.say().includes('0.1.5 → 0.1.6') && dv.say().includes('Version 0.2.0 needs VibeSpace 9.0.0 or later') && J(dv.labels()) === J(['Skip this version', 'Cancel', 'Update to 0.1.6']) && db.say().includes('Version 0.1.6 cannot be used here: its browser kernel is described in a form this VibeSpace does not know') && J(db.labels()) === J(['Close']) && !db.say().includes('Update available') && dn.say().startsWith('Version 0.1.7 cannot be used here: its package is no valid plugin') && J(dn.labels()) === J(['Close']) && dm.say().startsWith('Version 0.1.7 cannot be used here: its file could not be downloaded') && J(dm.labels()) === J(['Close', 'Try again']), `⑩ B-5e72: the version it offers, and why not the higher one; where none can be used here it names the highest and why, and offers no press; where more is to be read, or a file did not come, it may be tried again (${J([dv.labels(), db.labels(), dn.labels(), dm.labels()])})`);
  const BOTH = F({ tooOld: true, needs: '9.0.0', bar: { code: 'build_platform_unsupported', why: 'raw' } }), WHY_BAR = "f.bar ? overWords({ version: f.version, ...f.bar }) : f.tooOld ? t('Version {version} needs VibeSpace {needs} or later', v) : ''", dq = (await dialog(BOTH)).say(), dqr = (await dialog(BOTH, { red: anchored(dialogText, WHY_BAR, "f.tooOld ? t('Version {version} needs VibeSpace {needs} or later', v) : ''", 'needs-first'), tag: 'needs-first' })).say();
  ok(dq.includes('Version 0.1.6 cannot be used here: the engine offers no kernel for this computer') && !dq.includes('needs VibeSpace') && dqr.includes('needs VibeSpace 9.0.0'), `⑩ B-5e72: a version without a kernel for this computer that also needs a newer VibeSpace: the dialog names the kernel, as the row does; a newer VibeSpace would not help (RED CONTROL, the version first: a person updates VibeSpace for nothing) (${J([dq.slice(0, 160), dqr.slice(0, 160)])})`);
  const dU = await dialog(F({ consent: true, rights: [NEW_RIGHT] }), { updates: [{ plugin: { id: 'kit.git', version: '0.1.6' }, unsaved: true }] }); await dU.press(/^Agree/); const tU = J(W.toasts), dC = await dialog({ error: 'raw', code: 'updated_by_cluster' }), lC = [dC.labels(), dC.say()];
  ok(dU.m.closed && /kit\.git is at 0\.1\.6 now, but the plugin list could not be saved/.test(tU) && !/Updated kit\.git/.test(tU) && J(lC[0]) === J(['Close']) && lC[1].includes('the cluster updates this plugin'), `⑩ an update whose agreement could not be saved says so; one that the cluster updates offers no other try (${tU}, ${J(lC)})`);
  const d5 = await dialog(F()); await d5.press(/^Skip/); const p5 = J(W.posts[1]); let bad = 0; const d6 = await dialog(() => (bad++ ? F() : { error: 'x', code: 'vault-locked' })); const s6 = d6.say(); await d6.press(/^Try again/); const gone = await dialog({ error: 'unknown plugin', code: 'plugin_gone' }), mute = await dialog(() => null), l6 = [gone.labels(), mute.labels(), gone.say().includes('not installed any more'), mute.say().includes('VibeSpace did not answer')];
  ok(p5 === J(['skip', { key: 'k6' }]) && d5.m.closed && s6.includes('Could not read what changed: the vault is locked — For you names what waits on it; Unlock… there') && d6.say().includes('0.1.5 → 0.1.6') && J(l6) === J([['Close'], ['Close', 'Try again'], true, true]), `⑩ «Skip this version» names it; a source that could not be read says why, with «Try again»; a plugin that is gone offers no other try; a hub that does not answer is said as that (${p5}, ${J(l6)})`);
  // AN UPDATE UNDER WAY, its dialog closed or not: the row's «Update…» is off and says why (B-db5d), whatever redraws the rows; then it is live again
  const until = async (is, ms = 4000) => { for (let i = 0; i < ms / 25 && !is(); i++) await new Promise((r) => setTimeout(r, 25)); return is(); };
  const under = async (opt, ms) => {
    let letGo; const d = await dialog(F(), { updates: [new Promise((r) => { letGo = r; })], ...opt }), first = () => (d.x.menuOf(d.x.rowOf('kit.git')) || [])[0] || {};
    const pressing = d.press(/^Update to/), off = await until(() => !!first().off, ms), said = first().off || null; letGo({ plugin: { id: 'kit.git', version: '0.1.6' } }); await pressing;
    return { off, said, live: await until(() => first().label === 'Update…' && !first().off) };
  };
  const u7 = await under({}), u7r = await under({ red: anchored(dialogText, '      setGoing(id, true);\n', '', 'dialog-untold'), tag: 'dialog-untold' }, 700);
  ok(u7.off && u7.said === 'Updating kit.git…' && u7.live && !u7r.off, `⑩ while an update runs, the «⋯»'s Update… is an OFF row that says why («${u7.said}»), and live again after it (RED CONTROL, the rows not told: ${u7r.off})`);

  console.log('⑪ row B-44c1: the list follows the hub\'s push where the person stands');
  const PUSH = { type: 'plugins-manifests-updated' }, NEW1 = { state: 'new', version: '0.1.6', at: 1 }, NEW2 = { state: 'new', version: '0.1.7', at: 2 }, has = (e, c) => e.className.split(/\s+/).includes(c);
  // (the panel gathers pushes for 150 ms, for 5 here, and a pointer has rested after a second, here when the scene says so; in every copy alike: no scene is about those numbers)
  const soon = (src) => anchored(anchored(src, '      }, 150);\n', '      }, 5);\n', 'gathers for 150 ms'), 'performance.now() - movedAt < REST', 'performance.now() - movedAt < globalThis.__pu.rest', 'a pointer rests'), till = async (is, ms = 4000) => { for (const end = Date.now() + ms; !is() && Date.now() < end;) await new Promise((r) => setTimeout(r, 4)); return is(); };
  const follow = async (text, tag) => {
    const src = soon(text); delete ROWS[0].news; W.look = { at: 1, looking: false, on: true }; const x = await walk(src, tag), out = {}, kit = () => x.rowOf('kit.git'), first = kit();
    const secs = () => x.root.all().filter((e) => has(e, 'plugin-manifests')).length, line = () => (kit()?.all().find((e) => has(e, 'plugin-news-line')) || {}).textContent || null, head = () => (x.root.all().find((e) => has(e, 'plugin-news-head')) || {}).textContent || '';
    const turn = () => new Promise((r) => setImmediate(() => setImmediate(r))), push = async () => { const n = W.lists; W.push(PUSH); await till(() => W.lists > n); await turn(); }, hold = () => { let open; W.holds = [new Promise((r) => { open = r; })]; return open; };
    // a look begins: the same rows, other words above them
    W.look = { at: 1, looking: true, on: true }; await push(); out.look = [kit() === first, head()];
    // its answer comes slowly: the list stands meanwhile; then it is replaced at once, where it was scrolled to
    x.root.scrollTop = 120; ROWS[0].news = NEW1; W.look = { at: 2, looking: false, on: true }; let open = hold(); await push(); out.meanwhile = [secs(), kit() === first, x.root.scrollTop]; open(); await till(() => line(), 1000); out.then = [secs(), line(), x.root.scrollTop];
    // two pushes close together, the first one answered last
    ROWS[0].news = { ...NEW1, version: '0.0.1' }; open = hold(); await push(); ROWS[0].news = NEW2; await push(); await till(() => /0\.1\.7/.test(line() || ''), 1000); open(); await turn(); out.later = [secs(), line()];
    // an open «⋯»: nothing is drawn under it; then the focus stands on the same control of the same row
    const chip = () => kit().all().find((e) => has(e, 'plugin-chip')); chip().focus(); ROWS[0].news = NEW1; const n = W.lists, was = chip(); W.menu = true; W.asksMenu = 0; W.push(PUSH); await till(() => W.asksMenu >= 3 || W.lists > n); out.menu = W.lists - n;
    W.menu = false; await till(() => chip() !== was, 2000); await turn(); out.focus = [chip() !== was, document.activeElement === chip()];
    // a press under way when the push comes, and one that begins while the hub answers: the row under it stays until it is let go
    const line0 = line(); W.pressed = true; W.asksPress = 0; ROWS[0].news = NEW2; const n1 = W.lists; W.push(PUSH); await till(() => W.asksPress >= 3 || W.lists > n1); out.press = W.lists - n1; W.pressed = false; await till(() => W.lists > n1); await till(() => line() !== line0);
    ROWS[0].news = NEW1; open = hold(); await push(); W.pressed = true; const under = kit(); open(); await turn(); out.press2 = kit() === under; W.pressed = false; await till(() => kit() !== under, 2000); await turn(); out.press3 = line();
    // r19279: the pointer moves over the list (somebody aims at a switch): what the hub pushes waits, asked for or answered, until it has left or has rested
    const moves = (to = 100) => { W.rest = 1e9; x.root.onpointermove({ clientX: to, clientY: 0 }); }, lets = () => { x.root.onpointerup?.({ clientX: 0, clientY: 0 }); moves(3); }, asked = () => W.asksMenu + W.asksPress, n2 = W.lists, k0 = asked(), aim = kit(); moves(); ROWS[0].news = NEW2; W.push(PUSH); await till(() => asked() >= k0 + 6 || W.lists > n2); out.aim = [W.lists - n2, kit() === aim];
    x.root.onpointerleave?.(); await till(() => kit() !== aim, 1000); out.left = line(); W.rest = 0; await till(() => /0\.1\.7/.test(line() || ''), 1000);
    ROWS[0].news = NEW1; open = hold(); await push(); moves(); const aim2 = kit(); open(); await turn(); out.aim2 = kit() === aim2; W.rest = 0; await till(() => kit() !== aim2, 1000); out.rested = line(); x.root.onpointerleave?.(); await till(() => kit() && kit() !== aim2, 1000);
    // a press's own drawing: not under another press that is down, an answer that does not come is not drawn there either; at once behind its press, though the hand drifts a little as it lets go, but not under one that has moved on; and where no rows stand, at once
    const rescan = () => { const n = W.lists; x.root.all().find((e) => e.tagName === 'BUTTON' && e.textContent === 'Rescan').click(); return till(() => W.lists > n).then(turn); }, down = kit(); W.pressed = true; await rescan(); out.own = kit() === down; W.pressed = false; await till(() => kit() && kit() !== down, 1000); out.own2 = kit() !== down;
    const stands = kit(); W.pressed = W.dead = true; await rescan(); out.dead = kit() === stands; W.pressed = W.dead = false; await push(); await till(() => kit() && kit() !== stands, 1000);
    const mine = kit(); moves(); lets(); await rescan(); out.own3 = kit() !== mine; W.rest = 0; await till(() => kit() && kit() !== mine, 1000);
    const next = kit(); lets(); moves(); await rescan(); out.own4 = kit() === next; W.rest = 0; x.root.onpointerleave?.(); await till(() => kit() && kit() !== next, 1000);
    W.dead = true; await rescan(); const none = !kit(); W.dead = false; moves(); W.push(PUSH); await till(() => kit(), 1000); out.bare = [none, !!kit()]; W.rest = 0; x.root.onpointerleave?.(); await till(() => kit(), 1000);
    // a switch that was pressed and refused: its own drawing is overtaken by a push whose facts are the same, and is still done
    const sw = kit(); open = hold(); const more = x.root.all().find((e) => e.tagName === 'BUTTON' && e.textContent === 'Rescan').click(); await till(() => W.lists > 0 && !W.holds.length); await push(); out.owed = kit() !== sw; open(); await more; await turn();
    // the built-in row that counts what waits
    W.teach = 2; W.builtin = [{ id: 'voice', label: 'Dictation', provides: ['dictation'], description: 'd', installed: true, running: true, enabled: true, configured: true }]; const waits = () => (x.rowOf('voice')?.all().find((e) => has(e, 'plugin-chip')) || {}).textContent; await push(); const w2 = waits(); W.teach = 3; await push(); out.teach = [w2, waits()]; W.teach = null; W.builtin = []; await push();
    // a push whose question gets no answer
    W.mute = true; await push(); W.mute = false; out.mute = [secs(), line()];
    delete ROWS[0].news; W.look = null; return out;
  };
  const fo = await follow(now, 'follows'), WANT = { look: [true, 'Looking for new versions…'], meanwhile: [1, true, 120], then: [1, 'New version 0.1.6, you have 0.1.5', 120], later: [1, 'New version 0.1.7, you have 0.1.5'], menu: 0, focus: [true, true], press: 0, press2: true, press3: 'New version 0.1.6, you have 0.1.5', aim: [0, true], left: 'New version 0.1.7, you have 0.1.5', aim2: true, rested: 'New version 0.1.6, you have 0.1.5', own: true, own2: true, dead: true, own3: true, own4: true, bare: [true, true], owed: true, teach: ['2 waiting', '3 waiting'], mute: [1, 'New version 0.1.6, you have 0.1.5'] };
  ok(J(fo) === J(WANT), `⑪ a look that begins changes the head's words alone; a slow answer leaves the list standing, scrolled where it was; the later of two answers wins; nothing is drawn under an open «⋯» or a press, nor under a pointer that moves over the list, until it has left or rested; what a press did is drawn at once, but not under the next press or a hand that has moved on; where no rows stand no pointer is asked; the focus stays on its control; a refused press is drawn as it is; the count that waits follows; no answer empties nothing (${J(fo)})`);
  const reds11 = {}; for (const [tag, from, to] of [['emptied first', "      const mine = ++turn;   // two pushes", "      body.replaceChildren(); const mine = ++turn;   // two pushes"], ['scrolled to its top', '      for (const [x, top] of at) x.scrollTop = top;\n', ''], ['the older answer over the newer', 'if (mine !== turn || (pushed', 'if ((pushed'], ['drawn under the menu', "document.querySelector('.context-menu') || ", ''], ['drawn under a press', " || body.querySelector('button:active, label:active, input:active, a:active')", ''], ['looked for at the push alone', 'if ((pushed || drawn) && held())', 'if (false)'], ['the pointer not asked', '(!!drawn && performance', '(false && performance'], ['a pointer that left', 'body.onpointerleave = () => { up = null; movedAt = -Infinity; }; ', ''], ['a pointer that never rests', '(!!drawn && performance', '(!!drawn && movedAt > 0 || false && performance'], ['its own drawing not asked', '(pushed || drawn) && held()', 'pushed && held()'], ['its own drawing under a hand that moved on', '(!!drawn && performance', '(!!drawn && !owed && performance'], ['a press that keeps its aim', ' body.onpointerup = (e) => { up = e; movedAt = -Infinity; };', ''], ['a drift that counts as a move', '< DRIFT) return;', '< 0) return;'], ['rows awaited where none stand', '(!!drawn && performance', '(performance'], ['the press not owed', 'if (!pushed) owed = true;', ''], ['no answer, no list', '(pushed && drawn && !owed && !(r?.plugins && m?.plugins))', 'false']]) {
    const x = await follow(anchored(now, from, to, tag), tag.replace(/\W+/g, '-')); reds11[tag] = Object.keys(WANT).filter((k) => J(x[k]) !== J(WANT[k]));
  }
  ok(reds11['emptied first'].includes('meanwhile') && J(reds11['scrolled to its top']) === J(['then']) && reds11['the older answer over the newer'].includes('later') && reds11['drawn under the menu'].includes('menu') && ['press', 'press2'].every((k) => reds11['drawn under a press'].includes(k)) && J(reds11['looked for at the push alone']) === J(['press2', 'aim2', 'own', 'dead', 'own4']) && J(reds11['the pointer not asked']) === J(['aim', 'aim2', 'own4']) && J(reds11['a pointer that left']) === J(['left']) && J(reds11['a pointer that never rests']) === J(['rested']) && J(reds11['its own drawing not asked']) === J(['own', 'dead', 'own4']) && J(reds11['its own drawing under a hand that moved on']) === J(['own4']) && J(reds11['a press that keeps its aim']) === J(['own3']) && J(reds11['a drift that counts as a move']) === J(['own3']) && J(reds11['rows awaited where none stand']) === J(['bare']) && J(reds11['the press not owed']) === J(['own2', 'owed']) && J(reds11['no answer, no list']) === J(['mute']), `⑪ RED CONTROLS: each rule taken out is seen by its own scene (${J(reds11)})`);

  console.log('⑫ row B-44c1: the dot that leads to the list, and the two presses of the For-you item');
  const NUI = read('src/lib/plugin-news-ui.js'), dots = async (src, tag) => {
    const U = await load(src, tag, 'plugin-news-ui.js'), out = {};
    for (const [k, news] of Object.entries({ new: [{ state: 'same' }, NEW1], same: [{ state: 'same' }, { state: 'skipped' }, { state: 'needs' }], none: [null, undefined] })) {
      W.byId = { 'btn-global-settings': new El('button'), 'mobile-nav-gear': new El('button') }; const app = { pluginClient: { manifests: news.map((n) => ({ id: 'x', news: n })) } }, row = new El('div'), b = Object.values(W.byId), wears = () => b.map((e) => [has(e, 'plugin-news'), e.attrs['aria-description'] || null]);
      U.drawNewsDot(app); U.dotOnRow(row, app); const on = wears(); U.drawNewsDot({ pluginClient: { manifests: [] } }); out[k] = [on, row.children.map((c) => [c.className, c.attrs.role, c.attrs['aria-label']]), wears()];
    }
    return out;
  };
  const OFF2 = [[false, null], [false, null]], SAYS = 'A plugin has a new version', DOTS = { new: [[[true, SAYS], [true, SAYS]], [['plugin-news-dot', 'img', SAYS]], OFF2], same: [OFF2, [], OFF2], none: [OFF2, [], OFF2] };
  const dt = await dots(NUI, 'dot'), dr1 = await dots(anchored(NUI, "    b.classList.toggle('plugin-news', on);\n", '', 'no-dot'), 'no-dot'), dr2 = await dots(anchored(NUI, "p.news && p.news.state === 'new')", 'p.news)', 'any-dot'), 'any-dot');
  ok(J(dt) === J(DOTS) && J(dr1.new) !== J(DOTS.new) && J(dr2.same) !== J(DOTS.same), `⑫ a plugin with a new version: the dot, with words for who does not see it, on the settings button and on the row of the menu, and gone with it; other content, a skipped one, none: no dot (RED CONTROLS: not drawn; drawn for anything) (${J(dt)})`);
  const GEAR = read('src/lib/gear-menu.js'), CSS_ = read('public/style.css');
  ok(/id: 'tools', submenu: true,[^\n]*decorate: \(el, c\) => dotOnRow\(el, c\.app\)/.test(GEAR) && /label: \(\) => t\('Plugins…'\), run: \(c\) => c\.app\.openPluginsDialog\(\), decorate: \(el, c\) => dotOnRow\(el, c\.app\)/.test(GEAR) && read('src/lib/plugin-client.js').includes('    drawNewsDot(this.app);') && /:is\(#btn-global-settings, #mobile-nav-gear\)\.plugin-news::after \{ content: ''/.test(CSS_) && /\n\.plugin-news-dot \{ flex: none; width: 6px;/.test(CSS_), '⑫ the way to the list wears it: «Tools», then «Plugins…»; it is drawn with every list the page is told');
  const press12 = async (answer, reply) => { const U = await load(NUI, 'dot', 'plugin-news-ui.js'), opened = []; W.posts.length = 0; W.toasts.length = 0; if (reply !== undefined) W.skips = [reply]; const over = await U.answerPluginNews({ openPluginUpdate: (id) => { opened.push(id); } }, { type: 'plugin-news', pluginId: 'kit.git', key: 'k6' }, answer); return [over, opened.join(), J(W.posts), W.toasts.map(([m]) => m).join()]; };
  const SK = J([['skip', { key: 'k6' }]]), p12 = { see: await press12('see'), skip: await press12('skip'), moved: await press12('skip', { error: 'raw', code: 'news_moved_on' }), unsaved: await press12('skip', { error: 'raw', code: 'write_failed' }), mute: await press12('skip', null) };
  ok(J(p12.see) === J([false, 'kit.git', '[]', '']) && J(p12.skip) === J([true, '', SK, '']) && p12.moved[0] === false && p12.moved[3].startsWith('Something else was found since') && p12.unsaved[0] === false && p12.unsaved[3].includes('could not be saved on the server') && p12.mute[0] === false && p12.mute[3] === 'The answer was not taken', `⑫ «See what changed…» opens the dialog and leaves the item; «Skip this version» names it and the item goes; a skip that was not taken says why, and the item stays (${J(p12)})`);
  ok(read('src/lib/user-todos-actions.js').includes("'new-version': answerPluginNews,") && read('src/lib/user-todos-actions.js').includes('return DOOR_PRESS[btn.door](app, rec.action, answer);'), '⑫ the item\'s buttons are answered there');
  const r1 = await dialog(F(), { red: anchored(dialogText, 'expect: f.print, ', '', 'dialog-unbound'), tag: 'dialog-unbound' }); await r1.press(/^Update to/); const unbound = J(W.posts[1]);
  const r2 = await dialog(F(), { updates: [MOVED], red: anchored(dialogText, "if (r?.code === 'plugin_moved_on' && !gone) { load(true); return; }", '', 'dialog-stays'), tag: 'dialog-stays' }); await r2.press(/^Update to/);
  ok(unbound === J(['update', { consent: false }]) && !r2.say().includes('Nothing was installed; this is what it holds now'), `⑩ RED CONTROLS: a press that names no package (${unbound}); a dialog that still shows the old one`);
}

console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass} passed)`);
process.exit(fail ? 1 : 0);
