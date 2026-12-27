#!/usr/bin/env node
// LANE BROWSER-PROPOSE step 1 — THE AUTOMATION FLAG BY DEFAULT (userW's fleet pod, 2026-09-30: a FRESH Google sign-in
// refused with "This browser or app may not be secure" — the agent's browser announced itself as automated; the
// generated config carried no `--disable-blink-features=AutomationControlled`).
//
//   ① PURE (src/browser-profiles.js): `automationFlagVerdict` / `withAutomationFlag` over every args shape (none, a
//      comma string, a newline string, a list), the user's own AutomationControlled value wins either way it points,
//      a `--disable-blink-features=…` switch of theirs is never overridden (Chromium keeps one value per switch), off
//      adds nothing; `generatedConfigParts` composes the flag BEFORE the keeper's mark (the mark rides LAST, its rule
//      unchanged) and says which way it decided.
//   ② ORCH browser-env (the REAL module, scratch dirs): rung D's spawn config carries the flag by default, not with
//      `browser.automationFlag: false`, keeps the user's own value and says so ONCE in the journal; the child config
//      inherits it with its own mark last.
//   ③ ORCH the REAL keeper over a fake agent-browser: a named chromium profile's launch config carries the flag + the
//      mark last and the record is stamped; the setting off ⇒ neither; a row whose launch is not ours to stamp (its
//      `automationFlag` cell false — the fixture's in-place row) is untouched; a browser launched before the change keeps its file
//      (the holdDialogs precedent — a different launch config relaunches Chrome).
//   ④ Controls (scripts/mutant-copy.mjs): a verdict that ignores the user's value, and a browser-env that never passes
//      the setting, are both RED against the rows above.
//   ⑥ B-fbbe (lane nl-mounts, 主开发 r7903 / r7934): a browser we start always has a UTF-8 CHARACTER TYPE — the ONE verdict
//      (src/browser-verbs.js) over every locale shape (none, C / POSIX in each of LC_ALL / LC_CTYPE / LANG, a UTF-8 one, a real
//      non-UTF-8 charset untouched), the agent-browser runtime's call, every desktop application (appStartEnv), the app system's
//      helper, the walk's name asked once, this suite's own door — REDS: the wider rule, no LC_ALL branch, the runtime as released,
//      B-34bc's rule as released.
//
// The measurement behind the flag (navigator.webdriver true → false, headed AND headless, agent-browser 0.38.1) is
// scripts/measure-automation-flag.mjs, recorded in docs/kb-file-structure.md (browser-env.js). No real browser here.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, chromeEnv, driverArgs } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { writeFakeAgentBrowser } from './fixtures/fake-agent-browser.mjs';
import { wired, FIXTURE_ID } from './fixtures/browser-switcher-views.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const B = require('../src/browser-profiles.js');
const HUB_LIVES = process.env.BROWSER_ENV_HUB_LIVES === '1';   // the heavy twin test-browser-env-hubs: + row B-4112's two hub lives (⑤ to ⑩)

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const FLAG = '--disable-blink-features=AutomationControlled';
const argList = (a) => (Array.isArray(a) ? a : String(a || '').split(/[,\n]/)).map((x) => String(x).trim()).filter(Boolean);

// B-fbbe (r8071 (6)): this fast suite asks NO real locale walk — the process's ONE walk (src/desktop-display.js ctypeLocaleOnce) is a
// stand-in, set before any leg starts a browser (③'s keeper included): no `locale` child is started here
require('../src/desktop-display.js').ctypeLocaleOnce({ walk: async () => ({ ok: true, locale: 'C.UTF-8', verified: true }), log: () => { } });
const ROOT = scratch('bprop');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const fake = writeFakeAgentBrowser(path.join(ROOT, 'bin'), path.join(ROOT, 'ab-state'), { launchIdentity: true });   // row B-4112 (r15062: opt-in): a command of another launch view starts its browser again, as 0.38.2 does
const servers = new Set();
process.on('exit', () => { fake.reap(); for (const s of servers) { try { s.close(); } catch { } } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));

// ═══ ① PURE ══════════════════════════════════════════════════════════════════
console.log('— ① the flag rule (PURE)');
{
  const V = B.automationFlagVerdict;
  ok(B.AUTOMATION_FLAG === FLAG, 'the flag is spelled once: --disable-blink-features=AutomationControlled');
  const rows = [
    [undefined, { on: true }, 'added', FLAG],
    ['', { on: true }, 'added', FLAG],
    ['--no-sandbox', { on: true }, 'added', '--no-sandbox,' + FLAG],
    ['--no-sandbox\n--lang=en', { on: true }, 'added', '--no-sandbox\n--lang=en\n' + FLAG],
    [['--no-sandbox'], { on: true }, 'added', ['--no-sandbox', FLAG]],
    ['--no-sandbox,' + FLAG, { on: true }, 'theirs', '--no-sandbox,' + FLAG],
    ['--enable-blink-features=AutomationControlled', { on: true }, 'theirs', '--enable-blink-features=AutomationControlled'],
    ['--disable-blink-features=Foo', { on: true }, 'their-switch', '--disable-blink-features=Foo'],
    [['--disable-blink-features'], { on: true }, 'their-switch', ['--disable-blink-features']],
    ['--no-sandbox', { on: false }, 'off', '--no-sandbox'],
  ];
  for (const [args, o, why, want] of rows) {
    const v = V(args, o);
    const got = B.withAutomationFlag(args, o);
    ok(v.why === why && v.add === (why === 'added') && JSON.stringify(got) === JSON.stringify(want), `${JSON.stringify(args)} (${o.on ? 'on' : 'off'}) ⇒ ${why}: ${JSON.stringify(want)}`, { v, got });
  }
  const g = B.generatedConfigParts({ userConfig: { args: '--no-sandbox' }, mark: 'bk-0000beef', automationFlag: true });
  ok(argList(g.config.args).join(' ') === `--no-sandbox ${FLAG} --disable-logging --log-level=3 --vibespace-keeper=bk-0000beef` && g.automationFlag === 'added', 'generatedConfigParts: the flag composes BEFORE the launch tail (B-1789 cure: the quiet log switches, then the keeper mark — it rides LAST, its rule unchanged) — and the answer says it was added', g);
  const gS = B.generatedConfigParts({ userConfig: { args: '--no-sandbox' }, mark: 'bk-0000beef', quietLog: false });
  ok(argList(gS.config.args).join(' ') === '--no-sandbox --vibespace-keeper=bk-0000beef', 'B-1789 cure: quietLog false (the keeper\'s file for a record launched before the switches — its stamp) ⇒ the mark alone, still last', gS.config.args);
  const g0 = B.generatedConfigParts({ userConfig: { args: '--no-sandbox' }, mark: 'bk-0000beef' });
  ok(!argList(g0.config.args).includes(FLAG) && g0.automationFlag === 'off', 'generatedConfigParts without the setting passed adds nothing (every caller passes the setting — the default lives in the setting, never in the composer)', g0);
  const gT = B.generatedConfigParts({ userConfig: { args: '--enable-blink-features=AutomationControlled' }, mark: 'bk-0000beef', automationFlag: true });
  ok(argList(gT.config.args).join(' ') === '--enable-blink-features=AutomationControlled --disable-logging --log-level=3 --vibespace-keeper=bk-0000beef' && gT.automationFlag === 'theirs', 'the user\'s own AutomationControlled value wins (even one pointing the other way) and the mark still rides last', gT);
  const forged = B.generatedConfigParts({ userConfig: { args: `--vibespace-keeper=bk-evil,${FLAG}` }, mark: 'bk-0000beef', automationFlag: true });
  ok(argList(forged.config.args).join(' ') === `${FLAG} --disable-logging --log-level=3 --vibespace-keeper=bk-0000beef`, 'a forged mark in the user file is still dropped (sanctionedConfig) — the flag rule changes nothing about the mark', forged.config.args);
}

// ═══ ② browser-env (the REAL module) ═══════════════════════════════════════════
console.log('— ② browser-env: rung D\'s spawn config');
const BE = require('../src/server/browser-env.js');
function mkEnv(settings, userCfg) {
  const d = fs.mkdtempSync(path.join(ROOT, 'env-'));
  const h = path.join(d, 'home'); fs.mkdirSync(path.join(h, '.agent-browser'), { recursive: true });
  if (userCfg) fs.writeFileSync(path.join(h, '.agent-browser', 'config.json'), JSON.stringify(userCfg));
  const lines = [];
  const be = BE.create({ dataDir: path.join(d, 'data'), homeDir: h, serverSetting: (k) => settings[k], log: { log() {}, warn: (l) => lines.push(String(l)), error() {} }, env: {}, socketDirBase: path.join(d, 'sock'), facts: { floor: async () => ({ state: 'ok' }) } });
  return { be, lines, d };
}
{
  const K1 = 'bk-00000e01';
  const { be } = mkEnv({}, { args: '--no-sandbox' });
  const r = await be.envFor({ browserKey: K1 });
  const cfg = r.configPath ? JSON.parse(fs.readFileSync(r.configPath, 'utf8')) : null;
  ok(r.variant === B.VARIANTS.D && gateOf(cfg) && argList(cfg.args).join(' ') === `--no-sandbox ${FLAG} --disable-logging --log-level=3 --vibespace-keeper=${K1}` && r.automationFlag === 'added', 'DEFAULT (no setting stored): the spawn config carries the flag, the user\'s own args kept, the mark last', cfg);
  const child = await be.childConfigFor(K1 + '.1');
  const cc = child.path ? JSON.parse(fs.readFileSync(child.path, 'utf8')) : null;
  ok(gateOf(cc) && argList(cc.args).join(' ') === `--no-sandbox ${FLAG} --disable-logging --log-level=3 --vibespace-keeper=${K1}.1`, 'a sub-agent\'s own config inherits the flag, with ITS OWN mark last', cc);
  const { be: beOff } = mkEnv({ 'browser.automationFlag': false }, { args: '--no-sandbox' });
  const rOff = await beOff.envFor({ browserKey: 'bk-00000e02' });
  const cOff = JSON.parse(fs.readFileSync(rOff.configPath, 'utf8'));
  ok(!argList(cOff.args).includes(FLAG) && rOff.automationFlag === 'off', '`browser.automationFlag: false` ⇒ no flag (the user\'s choice)', cOff);
  const { be: beT, lines } = mkEnv({}, { args: '--no-sandbox,--disable-blink-features=Foo' });
  const rT = await beT.envFor({ browserKey: 'bk-00000e03' });
  const cT = JSON.parse(fs.readFileSync(rT.configPath, 'utf8'));
  await beT.envFor({ browserKey: 'bk-00000e04' });
  const said = lines.filter((l) => /does not add --disable-blink-features=AutomationControlled/.test(l));
  ok(argList(cT.args).join(' ') === '--no-sandbox --disable-blink-features=Foo --disable-logging --log-level=3 --vibespace-keeper=bk-00000e03' && said.length === 1 && verdictOf(/drop yours/.test(said[0])), 'a --disable-blink-features switch of the user\'s is theirs: never overridden, and the journal says why ONCE (two spawns, one line)', { cT, said });
}
// B-1789 (a sub-agent's child browser stopped answering ~20–25 s after its start): the spawn file — and the helper's copy — carry
// lane browser-stderr-pipe's quiet log switches, by THE LAUNCH TAIL every launch road passes (B.launchTail; the census of roads
// is test-browser-stderr-pipe's); a user's own logging switch wins. CONTROLS: the tail without the switches; the helper's
// line put back to the release's
{
  const quietOf = (args) => argList(args).filter((x) => x === '--disable-logging' || x === '--log-level=3').length;
  const { be: beQ } = mkEnv({}, { args: '--no-sandbox,--v=1' });
  const rQ = await beQ.envFor({ browserKey: 'bk-00000e05' });
  const cQ = JSON.parse(fs.readFileSync(rQ.configPath, 'utf8'));
  ok(quietOf(cQ.args) === 0 && verdictOf(argList(cQ.args).includes('--v=1')), 'B-1789: a user\'s own logging switch (--v=1) is theirs — the spawn file adds no quiet switch beside it', cQ.args);
  // B-1789 cure (its readers: «the second fix has no leg» — a parent file written BEFORE the switches): a helper's copy of such a
  // parent still starts a quiet Chrome, its own mark last
  const KP = 'bk-00000e07';
  const { be: beP, d: dP } = mkEnv({}, { args: '--no-sandbox' });
  const rP = await beP.envFor({ browserKey: KP });
  const old = { ...JSON.parse(fs.readFileSync(rP.configPath, 'utf8')), args: `--no-sandbox,${FLAG},--vibespace-keeper=${KP}` }; // the release's spawn file
  fs.writeFileSync(rP.configPath, JSON.stringify(old, null, 2));
  const childOf = async (be0) => { const c = await be0.childConfigFor(KP + '.1'); return c.path ? JSON.parse(fs.readFileSync(c.path, 'utf8')) : null; };
  const cP = await childOf(beP);
  ok(gateOf(cP) && argList(cP.args).join(' ') === `--no-sandbox ${FLAG} --disable-logging --log-level=3 --vibespace-keeper=${KP}.1`, 'B-1789 cure: a helper of a conversation whose spawn file was written BEFORE the switches gets them in its own copy (its mark last)', cP && cP.args);
  // CONTROLS — the composer's tail without the switches (every road reads it: the spawn file is then loud), and the helper's
  // line put back to the release's (a mark only: the old parent's helper is then loud)
  const MQ = mutantCopies('b1789-env', REPO);
  const bsrc = fs.readFileSync(path.join(REPO, 'src/browser-profiles.js'), 'utf8');
  const TANCH = '  const a = quiet ? VERBS.withQuietLogging(args) : args;';
  if (!bsrc.includes(TANCH)) ok(false, 'the anchor of the control «B-1789 the launch tail» is not in the source (src/browser-profiles.js)');
  else {
    const Bc = MQ.load('src/browser-profiles.js', editAnchor(bsrc, TANCH, '  const a = args;', "src/browser-profiles.js"), 'b1789-tail-no-quiet');
    const cg = Bc.generatedConfigParts({ userConfig: { args: '--no-sandbox' }, mark: 'bk-00000e06', holdDialogs: true, automationFlag: true }).config;
    ok(quietOf(cg.args) === 0 && quietOf(B.generatedConfigParts({ userConfig: { args: '--no-sandbox' }, mark: 'bk-00000e06', holdDialogs: true, automationFlag: true }).config.args) === 2,
      'CONTROL (B-1789 cure, a launch tail without the switches): the composer browser-env\'s spawn file is made by (the call above, as envFor makes it) carries none — the spawn-file legs above are RED on it', cg.args);
  }
  const esrc = fs.readFileSync(path.join(REPO, 'src/server/browser-env.js'), 'utf8');
  const CANCH = '    out.args = B.launchTail(out.args, childKey, { hub: hubIdNow() });';   // row B-456e U3: the helper's line carries the hub's switch
  if (!esrc.includes(CANCH)) ok(false, 'the anchor of the control «B-1789 the helper\'s copy» is not in the source (src/server/browser-env.js)');
  else {
    const BEc = MQ.load('src/server/browser-env.js', editAnchor(esrc, CANCH, '    out.args = B.withKeeperMark(out.args, childKey);', "src/server/browser-env.js"), 'b1789-child-mark-only'); // stale-pins: kept — the release's helper line
    const bc = BEc.create({ dataDir: path.join(dP, 'data'), homeDir: path.join(dP, 'home'), serverSetting: () => undefined, log: { log() {}, warn() {}, error() {} }, env: {}, socketDirBase: path.join(dP, 'sock'), facts: { floor: async () => ({ state: 'ok' }) } }); // the SAME data dir: it reads the old parent file above
    const cc0 = await childOf(bc);
    ok(gateOf(cc0) && quietOf(cc0.args) === 0, 'CONTROL (B-1789 cure, the release\'s helper line): the old parent\'s helper launches with Chrome\'s logging on — the leg above is RED on it', cc0 && cc0.args);
  }
  for (const r of copiesCensus(MQ.files, MQ.dir, REPO, { label: 'B-1789 CONTROL: ' })) ok(verdictOf(r.pass), r.name, r.detail);
}

console.log('— ②b lane hooks-create H5: the window preference on a machine with no desktop (resolved at the LAUNCH, never baked at the spawn)');
{
  // rung D's spawn config carries the preference AS STORED: unset ⇒ no `headed` key (the user's own config decides there).
  // It is composed at the SPAWN; the display is probed at the LAUNCH — a config that baked "no desktop now" would open a
  // visible window on a desktop that logged in since. The keeper's launch config (the planned file every call names) is
  // where an unset preference becomes headed:true on a no-desktop + Xvfb machine.
  const { be: beU } = mkEnv({}, { args: '--no-sandbox' });
  const rU = await beU.envFor({ browserKey: 'bk-00000e51' });
  const cU = JSON.parse(fs.readFileSync(rU.configPath, 'utf8'));
  const { be: beY } = mkEnv({ 'browser.headed': 'yes' }, { args: '--no-sandbox' });
  const cY = JSON.parse(fs.readFileSync((await beY.envFor({ browserKey: 'bk-00000e52' })).configPath, 'utf8'));
  const { be: beN } = mkEnv({ 'browser.headed': 'no' }, { args: '--no-sandbox', headed: true });
  const cN = JSON.parse(fs.readFileSync((await beN.envFor({ browserKey: 'bk-00000e53' })).configPath, 'utf8'));
  ok(!('headed' in cU) && cY.headed === true && cN.headed === false, 'H5 rung D\'s spawn config: unset stays unset (no headed key), yes / no ride as stored', { cU, cY, cN });
  const D = require('../src/browser-display.js');
  const DC = require('../src/server/browser-display-config.js');
  const podX = { ...D.displayVerdict({}), xvfb: true };
  const desk = { ...D.displayVerdict({ env: { XDG_RUNTIME_DIR: '/r' }, entries: [{ path: '/r/wayland-0', type: 'socket', alive: true }] }), xvfb: true };
  // 2.369.200: H5's rule ships behind its switch, OFF (browser-display NO_DESKTOP_WINDOW_DEFAULT) — these legs judge the RULE
  // with the switch ON (the shape it will ship in — still OFF in 2.369.202; `noDesktopWindow: true`); the shipped default is judged by the leg right after
  const mkDisp = (v, o = { noDesktopWindow: true }) => DC.create({ dir: path.join(ROOT, 'disp-' + Math.random().toString(36).slice(2, 8)), writeJson: (f, o2) => fs.writeFileSync(f, JSON.stringify(o2, null, 2)), log: { warn() {} }, probe: async () => v, ...o });
  const dOff = mkDisp(podX, {});
  const fOff = await dOff.factFor({ baseFile: rU.configPath, mode: 'auto', preference: null });
  ok(D.NO_DESKTOP_WINDOW_DEFAULT === false && !fOff.wanted.byDefault && !fOff.fallback && dOff.fileFor(rU.configPath, fOff) === rU.configPath, 'H5 OFF (2.369.200): the keeper\'s launch for an UNSET preference on a no-desktop + Xvfb machine asks no window — the base file, as in .199', fOff);
  const dP = mkDisp(podX);
  const fP = await dP.factFor({ baseFile: rU.configPath, mode: 'auto', preference: null });
  const fileP = dP.fileFor(rU.configPath, fP);
  const cP = JSON.parse(fs.readFileSync(fileP, 'utf8'));
  ok(fP.wanted.byDefault === true && fP.fallback.rung === 'hidden-window' && fileP !== rU.configPath && cP.headed === true && gateOf(argList(cP.args).includes('--ozone-platform=x11')) && gateOf(argList(cP.args).includes(FLAG)) && verdictOf(argList(cP.args).includes('--vibespace-keeper=bk-00000e51')), 'H5 the keeper\'s LAUNCH config for that spawn file on a no-desktop + Xvfb machine, setting unset: headed:true (x11 pinned; the flag and the mark kept)', { fP, cP });
  const dD = mkDisp(desk);
  const fD = await dD.factFor({ baseFile: rU.configPath, mode: 'auto', preference: null });
  ok(!fD.wanted.byDefault && !fD.fallback && dD.fileFor(rU.configPath, fD) === rU.configPath, 'H5 …the same spawn file on a machine WITH a desktop: unset keeps today\'s meaning (the base file, no window asked)', fD);
  const fNo = await dP.factFor({ baseFile: rU.configPath, mode: 'auto', preference: false });
  const fHl = await dP.factFor({ baseFile: rU.configPath, mode: 'headless', preference: null });
  ok(!fNo.wanted.byDefault && !fHl.wanted.byDefault && dP.fileFor(rU.configPath, fNo) === rU.configPath && dP.fileFor(rU.configPath, fHl) === rU.configPath, 'H5 …browser.headed = no, or browser.noDisplayMode = headless: nothing asks a window (the base file)', { fNo: fNo.wanted, fHl: fHl.wanted });
  const fOld = await dP.factFor({ baseFile: rU.configPath, mode: 'auto' });
  ok(!fOld.wanted.byDefault && !fOld.fallback, 'H5 …a caller that hands no preference (an older keeper) keeps today\'s meaning', fOld);
}

// ═══ ③ the REAL keeper over a fake agent-browser ══════════════════════════════
console.log('— ③ the keeper: named chromium launch stamped + flagged, a row not ours to stamp untouched, setting off, a browser launched before');
const K = require('../src/server/browser-keeper.js');
const cdpSrv = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ Browser: 'Chrome/151.0.7922.34' })); });
servers.add(cdpSrv);
const CDP_PORT = await new Promise((r) => cdpSrv.listen(0, '127.0.0.1', () => r(cdpSrv.address().port)));
// the keeper's PATH holds NO system Xvfb (lane hooks-create H5: with Xvfb on the launch PATH and no desktop, an UNSET
// window preference plans the hidden-window rung — a fact of the box, never of this suite, whose subject is the flag;
// test-browser-display owns the display legs): the fake's one system binary, `sleep`, through a private dir
const SYSBIN = path.join(ROOT, 'sysbin'); fs.mkdirSync(SYSBIN, { recursive: true });
for (const d of ['/usr/bin', '/bin']) { try { if (fs.statSync(path.join(d, 'sleep')).isFile()) { fs.symlinkSync(path.join(d, 'sleep'), path.join(SYSBIN, 'sleep')); break; } } catch { /* next */ } }
const PATH_ENV = `${path.join(ROOT, 'bin')}:${path.dirname(process.execPath)}:${SYSBIN}`;
function mkKeeper(dataDir, settings) {
  return K.create({ dataDir, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: path.join(ROOT, 'ab-state'), FAKE_AB_CDP_PORT: String(CDP_PORT) }), serverSetting: (k) => settings[k], liveKeys: () => new Set(), install: false, log: { log() {}, warn() {}, error() {} }, providers: wired, hostKnown: () => false,
    keys: { keyFor: (id) => ({ integrationId: id, source: 'user', values: { apiKey: 'k' } }), sourceOf: (id) => ({ integrationId: id, source: 'user' }) } }); // the fixture row's key resolves (its integration is a cloud row's)
}
fs.writeFileSync(path.join(HOME, '.agent-browser', 'config.json'), JSON.stringify({ args: '--no-sandbox' }));
{
  const settings = {};
  const k = mkKeeper(path.join(ROOT, 'data-k1'), settings);
  const p = k.createProfile({ label: 'Plain' }, { owner: { kind: 'instance', id: null } });
  await k.start(p.id, { why: 'test' });
  const L1 = fake.launches().at(-1);
  ok(gateOf(L1) && gateOf(L1.config) && argList(L1.config.args).join(' ') === `--no-sandbox ${FLAG} --disable-logging --log-level=3 --allow-browser-signin=false --vibespace-keeper=${p.id} --vibespace-hub=${k.hubSwitch()}` && gateOf(k.hubSwitch()) && !L1.args && k._reg().browsers[p.id].automationFlag === true && k._reg().browsers[p.id].quietLog === true && k._reg().browsers[p.id].signinOff === true, 'a named chromium profile\'s launch ran with the flag + the quiet log switches (lane browser-stderr-pipe) (the user\'s args kept, the mark and this hub\'s switch last — row B-456e U3: the pair) and its record is stamped', L1);
  const pc = k.createProfile({ label: 'Other build', provider: FIXTURE_ID }, { owner: { kind: 'instance', id: null } });
  await k.start(pc.id, { why: 'test' });
  const L2 = fake.launches().at(-1);
  ok(gateOf(L2) && L2 !== L1 && !argList(L2.config && L2.config.args).includes(FLAG) && !argList(L2.args).includes(FLAG) && k._reg().browsers[pc.id].automationFlag === false, 'a row whose launch is not ours to stamp (its automationFlag cell false) is untouched: no flag in its config, none in its env list', L2);
  await k.stop(p.id, { why: 'test' }); await k.stop(pc.id, { why: 'test' });
  // a browser launched BEFORE the change keeps its file: a record without the stamp names the file without the flag
  const rec = k._reg().browsers[p.id];
  const stamped = argList(JSON.parse(fs.readFileSync(k.machineConfigFile('machine', p.id), 'utf8')).args).includes(FLAG);
  delete rec.automationFlag;
  const before = JSON.parse(fs.readFileSync(k.machineConfigFile('machine', p.id), 'utf8'));
  ok(gateOf(stamped) && !argList(before.args).includes(FLAG) && argList(before.args).slice(-2).join(' ') === `--vibespace-keeper=${p.id} --vibespace-hub=${k.hubSwitch()}`, 'the file follows the RECORD\'s stamp: a browser launched before the change (no stamp) keeps its file without the flag — a different launch config would relaunch its Chrome (the holdDialogs precedent)', before);
  const file = k.configFileFor({ ephemeral: false, pairs: null });
  ok(gateOf(file) && !argList(JSON.parse(fs.readFileSync(file, 'utf8')).args).includes(FLAG), 'a lease session\'s machine.json (it never launches) carries no flag', file);
  settings['browser.automationFlag'] = false;
  const k2 = mkKeeper(path.join(ROOT, 'data-k2'), settings);
  const p2 = k2.createProfile({ label: 'Off' }, { owner: { kind: 'instance', id: null } });
  await k2.start(p2.id, { why: 'test' });
  const L3 = fake.launches().at(-1);
  ok(gateOf(L3) && !argList(L3.config.args).includes(FLAG) && argList(L3.config.args).slice(-2).join(' ') === `--vibespace-keeper=${p2.id} --vibespace-hub=${k2.hubSwitch()}` && gateOf(k2.hubSwitch()) && k2._reg().browsers[p2.id].automationFlag === false, '`browser.automationFlag: false` ⇒ the keeper\'s launch carries no flag (the mark and this hub\'s switch still last)', L3);
  await k2.stop(p2.id, { why: 'test' });
}

// ═══ ④ controls ══════════════════════════════════════════════════════════════
// verify r1 V7: the Settings row SHOWS what the server DOES — the server never reads the schema (serverSetting = the file),
// so its own fallback (`setting('browser.automationFlag', true) !== false`) and the schema's default are two spellings of
// one fact; a schema default of false would show "off" over a flag that is on
{
  const { SETTINGS_SCHEMA } = await import('../src/lib/settings-schema.js');
  const row = SETTINGS_SCHEMA['browser.automationFlag'];
  const readers = ['src/server/browser-env.js', 'src/server/browser-keeper.js'].map((f) => fs.readFileSync(path.join(REPO, f), 'utf8'));
  ok(gateOf(row) && row.type === 'boolean' && row.default === true && verdictOf(readers.every((src) => /setting\('browser\.automationFlag', true\) !== false/.test(src))), 'the Settings row\'s default (on) is the server\'s own fallback in both readers — what the row shows is what the launch does (verify r1 V7)', row && row.default);
}

console.log('— ④ controls: patched copies judged by the rows above');
const M = mutantCopies('bprop-env', REPO);
{
  const src = fs.readFileSync(path.join(REPO, 'src/browser-profiles.js'), 'utf8');
  const cut = "  if (list.some((x) => /AutomationControlled/.test(x))) return { add: false, why: 'theirs' };\n";
  ok(verdictOf(src.includes(cut)), 'the theirs rule is where the control cuts it');
  const Bm = M.load('src/browser-profiles.js', editAnchor(src, cut, '', "src/browser-profiles.js"), 'no-theirs');
  const r = Bm.generatedConfigParts({ userConfig: { args: '--enable-blink-features=AutomationControlled' }, automationFlag: true });
  ok(verdictOf(argList(r.config.args).includes(FLAG)), 'CONTROL: a verdict that ignores the user\'s own value adds a second, contradicting flag — the theirs row above would be red', r.config.args);
}
{
  const src = fs.readFileSync(path.join(REPO, 'src/server/browser-env.js'), 'utf8');
  const cut = ', automationFlag: automationFlagOn() });';
  ok(verdictOf(src.includes(cut)), 'browser-env passes the setting where the control cuts it');
  const BEm = M.load('src/server/browser-env.js', editAnchor(src, cut, ' });', "src/server/browser-env.js"), 'no-setting');
  const d = fs.mkdtempSync(path.join(ROOT, 'env-mut-'));
  const be = BEm.create({ dataDir: path.join(d, 'data'), homeDir: HOME, serverSetting: () => undefined, log: { log() {}, warn() {}, error() {} }, env: {}, socketDirBase: path.join(d, 'sock'), facts: { floor: async () => ({ state: 'ok' }) } });
  const r = await be.envFor({ browserKey: 'bk-00000e09' });
  ok(gateOf(r.configPath) && !argList(JSON.parse(fs.readFileSync(r.configPath, 'utf8')).args).includes(FLAG), 'CONTROL: a browser-env that never passes the setting spawns WITHOUT the flag — the DEFAULT row above would be red');
}
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 2 })) ok(verdictOf(c.pass), c.name, c.detail);


// ═══ ⑤ WHICH HOME EACH CHILD SEES (lane profile-lock-roll verify r8, T2 ⑦) ════════════════════════════════════════════════
// Two children, two homes, on purpose. (a) The keeper's browser DAEMON (agent-browser) is spawned with the keeper's `env()` —
// the server's agentEnv() in production, this suite's scratch env here — so its HOME is the keeper's `homeDir` and its socket root
// `$HOME/.agent-browser` is the keeper's. (b) The agent's `vibespace-browser` reads the ACCOUNT's home off the passwd entry
// (`os.userInfo().homedir`, r4 takeover finding 2) for the machine's own things (~/.agent-browser/config.json, the pinned composed
// config under ~/.vibespace/browser-config) and takes the socket root from the keeper's /resolve answer — never from $HOME. A suite
// that runs the CLI without test-browser-verbs' PASSWD_PRELOAD (os.userInfo faked onto the scratch HOME) therefore reaches the
// owner's real home READ-ONLY for config.json (r8 census: 21 fast suites do; the pinned-config dir on the owner's box was last
// written 2026-09-26, six days of gate runs later), and the two deliberate reads are censused by test-architecture §68.
console.log('— ⑤ which HOME each child sees: the daemon the keeper\'s, the CLI the account\'s (passwd), the socket root the keeper\'s');
{
  const cliSrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-browser'), 'utf8');
  ok(gateOf(/function accountHome\(\)[\s\S]*os\.userInfo\(\)\.homedir/.test(cliSrc)) && verdictOf(/const HOMES = accountHome\(\);/.test(cliSrc)), '⑤ the CLI reads the ACCOUNT\'s home off the passwd entry (accountHome → the getpwuid answer), never $HOME, for the machine\'s own things');
  ok(gateOf(/path\.join\(HOMES\.home, '\.agent-browser', 'config\.json'\)/.test(cliSrc)) && verdictOf(/path\.join\(HOMES\.home, '\.vibespace', 'browser-config'\)/.test(cliSrc)), '⑤ the account home is where the CLI reads config.json and pins a composed config (the two writes/reads a bare suite could reach — read-only unless an `open` through the real binary composes a config)');
  const wiring = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok(verdictOf(/require\('\.\/browser-keeper'\)\.create\(\{[\s\S]{0,400}env: \(\) => agentEnv\(\)/.test(wiring)), '⑤ the keeper is wired with env: () => agentEnv() — the daemon\'s HOME is the server\'s (the keeper\'s homeDir), the suites\' scratch HOME here');
  const verbs = fs.readFileSync(path.join(REPO, 'scripts/test-browser-verbs.mjs'), 'utf8');
  ok(gateOf(/PASSWD_PRELOAD/.test(verbs)) && verdictOf(/os\.userInfo = \(o\) => \(\{ \.\.\.real\(o\), homedir: /.test(verbs)), '⑤ the ONE way a suite redirects the CLI\'s account home is test-browser-verbs\' passwd preload (os.userInfo faked onto the scratch HOME) — a suite without it reaches the real passwd home read-only');
}

// ── B-574d «browser-stores» 7/8 (lane nl-migrations, 主开发 r5101 / r5128 (b)): the generated configs are DERIVED — their read-side check
// at the conversation's start: the file read back as an object after its write, or written again ONCE (a write that tore heals at
// once), said once by name when it still does not read (the browser falls back as before). RED (anchored copy): one write, no second
console.log('— B-574d browser-stores 7/8: a generated config read back, or written again once');
{
  const readBack = async (BEmod, tag, tornWrites) => {
    const d = fs.mkdtempSync(path.join(ROOT, `bs7-${tag}-`)), h = path.join(d, 'home'); fs.mkdirSync(path.join(h, '.agent-browser'), { recursive: true });
    const lines = []; let n = 0;
    const writeJson = (f, o) => { n++; if (n <= tornWrites) fs.writeFileSync(f, '{ torn'); else fs.writeFileSync(f, JSON.stringify(o, null, 2)); };   // the first `tornWrites` writes land torn
    const be = BEmod.create({ dataDir: path.join(d, 'data'), homeDir: h, serverSetting: () => undefined, log: { log() {}, warn: (l) => lines.push(String(l)), error() {} }, env: {}, socketDirBase: path.join(d, 'sock'), facts: { floor: async () => ({ state: 'ok' }) }, writeJson });
    const r = await be.envFor({ browserKey: 'bk-0000b7b7', integrationOn: true });
    const cfg = (r.pairs || []).find((p) => String(p).startsWith('AGENT_BROWSER_CONFIG='));
    return { tore: Math.min(n, tornWrites), variant: r.variant, named: !!cfg, writes: n, said: lines.filter((l) => l.includes('does not read back after two writes')).length };
  };
  // 主开发 r5135 law 1: judged only when the product wrote through the plant (a torn write made: its witness); else a NAMED SKIP
  const skip7 = (name) => console.log(`  SKIP ${name}: the product never wrote through the placed torn write — its plant was never read (主开发 r5135 law 1): not judged`);
  const R1 = await readBack(BE, 'once', 1), R2 = await readBack(BE, 'always', 99);
  if (!R1.tore) skip7('7/8 (torn once)'); else ok(R1.variant === 'D' && gateOf(R1.named) && R1.writes === 2 && R1.said === 0, 'B-574d browser-stores 7/8: a generated config whose write tore ONCE is written again at once — the conversation keeps rung D, its config named, nothing said', R1);
  if (!R2.tore) skip7('7/8 (torn always)'); else ok(R2.variant === 'C' && !R2.named && R2.said === 1, '…one that still does not read after the second write falls back as before (rung C, never named) and is SAID once by name', R2);
  const esrc7 = fs.readFileSync(path.join(REPO, 'src/server/browser-env.js'), 'utf8');
  const BE1 = mutantCopies('bs7-env', REPO).load('src/server/browser-env.js', editAnchor(esrc7, '    for (let i = 0; i < 2; i++) {\n      try { await writeJson(p, obj, ask); }', '    for (let i = 0; i < 1; i++) {\n      try { await writeJson(p, obj, ask); }', 'src/server/browser-env.js'), 'bs7-one-write');
  const R1x = await readBack(BE1, 'red', 1);
  if (!R1x.tore) skip7('7/8 RED'); else ok(R1x.variant === 'C', 'RED (anchored copy: one write, no second): the config that tore once drops the conversation to rung C — 7/8 goes red', R1x);
}

// ⑥ B-fbbe (lane nl-mounts, 主开发 r7903 / r7934): A BROWSER WE START ALWAYS HAS A UTF-8 CHARACTER TYPE — measured on the hub box (rows
// 2289 / 2291 against 2293): Chrome with no locale saved two Chinese-named downloads as «download». THE ONE VERDICT (src/browser-verbs.js
// ctypeVerdict / withUtf8Ctype): it acts only when the character type is not named, or named C / POSIX; then LC_CTYPE alone becomes
// UTF-8 (an LC_ALL of C / POSIX handed on as LANG); a locale named with a real charset is the person's and stays. Its starts: A the
// agent-browser runtime, D every desktop application (appStartEnv), G the suites' shared Chrome starts (scripts/scratch.mjs chromeEnv); B
// (the attach road's Chrome) by its effect in test-browser-keeper-launch ②, C (the agent's command) in test-browser-verbs. The NAME: the walk once.
console.log('— ⑥ B-fbbe: a browser we start always has a UTF-8 character type (the one verdict, its starts, the walk asked once)');
await (async () => {
  const BV = require('../src/browser-verbs.js');
  const U = 'C.UTF-8', L = 'linux';
  const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
  const applies = (e) => e.LC_ALL || e.LC_CTYPE || e.LANG || '';   // the character type that APPLIES (LC_ALL > LC_CTYPE > LANG)
  const rows = [
    ['none named ⇒ LC_CTYPE alone', { PATH: '/x' }, { PATH: '/x', LC_CTYPE: U }],
    ['an empty value is no value', { LANG: '', LC_ALL: '' }, { LANG: '', LC_ALL: '', LC_CTYPE: U }],
    ['LANG=C ⇒ the character type alone (the language, the formats, LANGUAGE stay)', { LANG: 'C', LC_TIME: 'de_DE.UTF-8', LANGUAGE: 'fr' }, { LANG: 'C', LC_TIME: 'de_DE.UTF-8', LANGUAGE: 'fr', LC_CTYPE: U }],
    ['LC_CTYPE=POSIX ⇒ replaced (it decided over a UTF-8 LANG)', { LANG: 'en_US.UTF-8', LC_CTYPE: 'POSIX' }, { LANG: 'en_US.UTF-8', LC_CTYPE: U }],
    ['LC_ALL=C ⇒ handed on as LANG=C, the categories it overrode not handed', { LC_ALL: 'C', LANG: 'en_US.UTF-8', LC_TIME: 'de_DE.UTF-8', LC_MESSAGES: 'fr_FR.UTF-8' }, { LANG: 'C', LC_CTYPE: U }],
    ['a UTF-8 locale named ⇒ untouched', { LANG: 'zh_CN.UTF-8' }, { LANG: 'zh_CN.UTF-8' }],
    ['a REAL non-UTF-8 charset named ⇒ the person\'s choice, untouched', { LANG: 'zh_CN.GB18030' }, { LANG: 'zh_CN.GB18030' }],
    ['…an LC_ALL of one too', { LC_ALL: 'fr_FR.ISO-8859-1', LANG: 'C' }, { LC_ALL: 'fr_FR.ISO-8859-1', LANG: 'C' }],
    ['…a locale with no charset suffix (its own default charset)', { LANG: 'en_US' }, { LANG: 'en_US' }],
  ];
  for (const [what, env, want] of rows) { const got = BV.withUtf8Ctype(env, U, L); ok(same(got, want), `B-fbbe the verdict — ${what}`, { env, got }); }
  ok(rows.every(([, env]) => { const got = BV.withUtf8Ctype(env, U, L); return BV.ctypeVerdict(env, L).act ? /\.utf-?8$/i.test(applies(got)) : applies(got) === applies(env); }),
    'B-fbbe: after the change the character type that APPLIES is UTF-8 wherever the verdict acted, and the person\'s own wherever it did not');
  ok(!BV.ctypeVerdict({}, 'darwin').act && !BV.ctypeVerdict({ LANG: 'C' }, 'win32').act && same(BV.withUtf8Ctype({ LANG: 'C' }, U, 'darwin'), { LANG: 'C' }), 'B-fbbe: nothing on macOS or Windows (their file names are not decided by these variables)');
  const MB = mutantCopies('bfbbe-ctype', REPO);
  const BVSRC = fs.readFileSync(path.join(REPO, 'src/browser-verbs.js'), 'utf8');
  const WIDE = MB.load('src/browser-verbs.js', editAnchor(BVSRC, '  if (CTYPE_NO_CHARSET.includes(e[by])) return', "  if (CTYPE_NO_CHARSET.includes(e[by]) || !/\\.utf-?8(@|$)/i.test(e[by])) return", 'src/browser-verbs.js'), 'bfbbe-wide');
  const wg = WIDE.withUtf8Ctype({ LANG: 'zh_CN.GB18030' }, U, L);
  ok(wg.LC_CTYPE === U, 'RED (a verdict that counts a named non-UTF-8 charset as none — the wider rule first proposed): the person\'s own GB18030 character type is overwritten; the untouched row above would be red', wg);
  const NOALL = MB.load('src/browser-verbs.js', editAnchor(BVSRC, "  if (v.by === 'LC_ALL') { delete out.LC_ALL; for (const c of CTYPE_CATEGORIES) delete out[c]; out.LANG = v.value; }\n", '', 'src/browser-verbs.js'), 'bfbbe-noall');
  const na = NOALL.withUtf8Ctype({ LC_ALL: 'C' }, U, L);
  ok(applies(na) === 'C', 'RED (no LC_ALL branch): LC_CTYPE is set, but LC_ALL=C still decides — the browser\'s character type stays C', na);
  // r8071 (2): AN UNVERIFIED NAME ONLY WHERE ITS FAILURE LEAVES THE PROGRAM AS IT WAS — an unknown LC_CTYPE fails setlocale as a whole
  const UV = { verified: false };
  const h1 = BV.withUtf8Ctype({ LANG: 'de_DE.UTF-8', LC_CTYPE: 'C' }, U, L, UV), h2 = BV.withUtf8Ctype({ LANG: 'de_DE.UTF-8', LC_CTYPE: 'C' }, U, L);
  const h3 = BV.withUtf8Ctype({ PATH: '/x' }, U, L, UV), h4 = BV.withUtf8Ctype({ LANG: 'C' }, U, L, UV), h5 = BV.withUtf8Ctype({ LC_ALL: 'C', LC_TIME: 'de_DE.UTF-8' }, U, L, UV), h6 = BV.withUtf8Ctype({ LANG: 'C', LC_MESSAGES: 'fr_FR.UTF-8' }, U, L, UV);
  ok(h1.LC_CTYPE === 'C' && h1.LANG === 'de_DE.UTF-8' && h2.LC_CTYPE === U && h3.LC_CTYPE === U && h4.LC_CTYPE === U && h5.LC_CTYPE === U && h5.LANG === 'C' && h6.LC_CTYPE === undefined,
    'r8071 (2): an UNVERIFIED name is handed only where its failure costs nothing — none named, LANG=C, LC_ALL=C (every category C already): handed; LC_CTYPE=C beside a real LANG, or LANG=C beside a real LC_MESSAGES: NOT handed (a verified name is)', { h1, h2, h3, h4, h5, h6 });
  const NOHARM = MB.load('src/browser-verbs.js', editAnchor(BVSRC, '  if (!verified && ctypeUnverifiedHarms(base, platform)) return { ...base };\n', '', 'src/browser-verbs.js'), 'bfbbe-noharm');
  const hr = NOHARM.withUtf8Ctype({ LANG: 'de_DE.UTF-8', LC_CTYPE: 'C' }, U, L, UV);
  ok(hr.LC_CTYPE === U, 'RED (no harm rule): an unverified name is handed beside the person\'s real LANG — on a machine without it their whole locale falls to C', hr);
  // r8071 (1): THE START's BOUND — the walk not there in time ⇒ this start goes with C.UTF-8 unverified at once; RED: a start that waits the walk
  const DDSRC1 = fs.readFileSync(path.join(REPO, 'src/desktop-display.js'), 'utf8');
  const never = () => new Promise(() => { });
  const hold1 = setInterval(() => { }, 1000);
  const tb0 = Date.now(); const bn = await require('../src/desktop-display.js').ctypeNameFor({ waitMs: 60, once: never }); const bms = Date.now() - tb0;
  const WAITS = MB.load('src/desktop-display.js', editAnchor(DDSRC1, '  return Promise.race([Promise.resolve().then(() => once()), late]).finally(() => clearTimeout(t))\n', '  return Promise.resolve().then(() => once()).finally(() => clearTimeout(t))\n', 'src/desktop-display.js'), 'bfbbe-waits');
  let wDone = false; WAITS.ctypeNameFor({ waitMs: 60, once: never }).then(() => { wDone = true; }); await new Promise((r) => setTimeout(r, 300));
  clearInterval(hold1);
  ok(bn.locale === U && bn.verified === false && bn.late === true && !wDone, `r8071 (1): a start whose walk has not answered goes in ${bms} ms (bound 60) with C.UTF-8 unverified — RED (a start that waits the walk): still waiting after 300 ms`, { bn, bms, redDone: wDone });
  // site A: the agent-browser runtime — every call hands the verdict's env (a suite's stand-in runner asks no walk: C.UTF-8)
  const F = require('../src/browser-facts.js');
  const pick = (e) => ({ LC_ALL: e.LC_ALL, LC_CTYPE: e.LC_CTYPE, LANG: e.LANG });
  const callOf = async (Fm, env, extra = {}) => { let seen = null; const fx = (bin, args, o, cb) => { seen = o.env; setImmediate(() => cb(null, '{"success":true,"data":{}}\n', '')); }; await Fm.createBrowserRuntime({ env, execFileImpl: fx, daemonCwd: () => ({ ok: true, dir: ROOT }), ...extra }).info(null); return seen || {}; };
  const a0 = await callOf(F, { PATH: '/x' }), a1 = await callOf(F, { PATH: '/x', LANG: 'en_US.UTF-8' });
  const a2 = await callOf(F, { PATH: '/x', LC_ALL: 'POSIX' }, { ctypeLocale: async () => ({ locale: 'en_US.UTF-8', verified: true }) });
  const a3 = await callOf(F, { PATH: '/x', LANG: 'de_DE.UTF-8', LC_CTYPE: 'C' }, { ctypeLocale: async () => ({ locale: 'C.UTF-8', verified: false, late: true }) });
  const a4 = await callOf(F, { PATH: '/x', LANG: 'de_DE.UTF-8', LC_CTYPE: 'C' }, { ctypeLocale: async () => ({ locale: 'en_US.UTF-8', verified: true }) });
  ok(a3.LC_CTYPE === 'C' && a3.LANG === 'de_DE.UTF-8' && a4.LC_CTYPE === 'en_US.UTF-8' && a4.LANG === 'de_DE.UTF-8', 'r8071 (2) site A: LC_CTYPE=C beside a real LANG — an UNVERIFIED name (a late walk) is NOT handed (its failure would lose the person\'s language); a verified one is', { a3: pick(a3), a4: pick(a4) });
  ok(a0.LC_CTYPE === U && !a0.LANG && !a0.LC_ALL && a1.LANG === 'en_US.UTF-8' && !a1.LC_CTYPE && a2.LC_CTYPE === 'en_US.UTF-8' && a2.LANG === 'POSIX' && !a2.LC_ALL,
    'B-fbbe site A — the agent-browser runtime (the keeper, this machine\'s access road, a paired machine\'s browser-serve) hands the verdict\'s env on its call: none named ⇒ LC_CTYPE alone; a UTF-8 LANG untouched; LC_ALL=POSIX ⇒ LANG=POSIX + the walk\'s name', { a0: pick(a0), a1: pick(a1), a2: pick(a2) });
  const BFSRC = fs.readFileSync(path.join(REPO, 'src/browser-facts.js'), 'utf8');
  const NOA = MB.load('src/browser-facts.js', editAnchor(BFSRC, '    if (ctype) e = VERBS.withUtf8Ctype(e, ctype.locale, platform, { verified: ctype.verified });', '', 'src/browser-facts.js'), 'bfbbe-noa');
  const ar = await callOf(NOA, { PATH: '/x' });
  ok(!ar.LC_CTYPE && !ar.LANG && !ar.LC_ALL, 'RED (the runtime as released: no verdict on its call): a call with no locale starts the daemon and its browser with none — the reported harm', pick(ar));
  // site D: every desktop application (appStartEnv) takes the SAME verdict — B-34bc's «none named» widened to «none, C or POSIX»
  const DD = require('../src/desktop-display.js');
  const noTool = { bins: { locale: null } };   // no `locale` to ask: the rule's C.UTF-8, unverified (no child here)
  const d0 = await DD.appStartEnv({ PATH: '/x', LANG: 'C', LC_TIME: 'C' }, noTool), d1 = await DD.appStartEnv({ PATH: '/x', LANG: 'fr_FR.ISO-8859-1' }, noTool), d2 = await DD.appStartEnv({ PATH: '/x', LC_ALL: 'POSIX', LC_TIME: 'de_DE.UTF-8' }, noTool);
  ok(d0.added && d0.env.LC_CTYPE === U && d0.env.LANG === 'C' && d0.env.LC_TIME === 'C' && !d1.added && !d1.env.LC_CTYPE && d2.added && d2.env.LANG === 'POSIX' && !d2.env.LC_ALL && !d2.env.LC_TIME && d2.env.LC_CTYPE === U,
    'B-fbbe site D — every application the desktop starts takes the SAME verdict: LANG=C ⇒ LC_CTYPE alone; a real non-UTF-8 charset untouched; LC_ALL=POSIX handed on as LANG', { d0: pick(d0.env), d1: pick(d1.env), d2: pick(d2.env) });
  const DDSRC = fs.readFileSync(path.join(REPO, 'src/desktop-display.js'), 'utf8');
  const OLD = MB.load('src/desktop-display.js', editAnchor(DDSRC, '  if (!BV.ctypeVerdict(base, platform).act) return', '  if (ctypeOf(base) || !BV.ctypeVerdict(base, platform).act) return', 'src/desktop-display.js'), 'bfbbe-b34bc');
  const od = await OLD.appStartEnv({ PATH: '/x', LANG: 'C' }, noTool);
  ok(!od.added && !od.env.LC_CTYPE, 'RED (B-34bc\'s rule as released: only when NO locale is named): a LANG=C machine\'s applications start with no UTF-8 character type', pick(od.env));
  // r8071 (2) site D: an unverified name (no locale tool here) beside a REAL category (LC_TIME=de_DE.UTF-8) is not handed; r8071 (1): a walk
  // that does not answer holds the start at most waitMs — the start goes with C.UTF-8 unverified where that costs nothing
  const d3 = await DD.appStartEnv({ PATH: '/x', LANG: 'C', LC_TIME: 'de_DE.UTF-8' }, noTool);
  const hold4 = setInterval(() => { }, 1000);   // the stand-in walk below never answers: this run stays alive while the start's bound runs
  const t0d = Date.now(); const d4 = await DD.appStartEnv({ PATH: '/x' }, { walk: () => new Promise(() => { }), waitMs: 80 }); const d4ms = Date.now() - t0d; clearInterval(hold4);
  ok(!d3.added && !d3.env.LC_CTYPE && d3.env.LC_TIME === 'de_DE.UTF-8' && d4.added && d4.env.LC_CTYPE === U && d4.why === 'late',
    `r8071 (1)(2) site D: an unverified name beside the person\'s real LC_TIME is not handed; a walk that has not answered in ${d4ms} ms (bound 80) lets the start go with C.UTF-8 (nothing else named: its failure costs nothing)`, { d3: pick(d3.env), d4: { ...pick(d4.env), why: d4.why, ms: d4ms } });
  // its fresh read's shoulds (b) (c): a walk that hit its DEADLINE is asked again after its pause (only an ANSWER is kept for good) — RED: the
  // deadline's answer kept for the process's life; a LATE start beside the person's real LC_TIME says it was late, and is named apart
  const DDSRCr = fs.readFileSync(path.join(REPO, 'src/desktop-display.js'), 'utf8');
  const hold5 = setInterval(() => { }, 1000);
  const retryOf = async (DM) => {
    let T = 1000; const clock = () => T, never5 = () => new Promise(() => { }), answers = async () => ({ ok: true, locale: 'en_US.UTF-8', verified: true });
    const r1 = await DM.ctypeLocaleOnce({ walk: never5, deadlineMs: 30, now: clock, log: () => { } });
    const r2 = await DM.ctypeLocaleOnce({ walk: answers, now: clock, log: () => { } });   // inside the pause: the same (deadline) answer
    T += DM.CTYPE_RETRY_MS + 1;
    const r3 = await DM.ctypeLocaleOnce({ walk: answers, now: clock, log: () => { } });
    return { r1: !!(r1 && r1.deadline), r2: r2 === r1, r3: r3 && r3.locale };
  };
  const rg = await retryOf(MB.load('src/desktop-display.js', DDSRCr, 'bfbbe-retry', { same: true }));
  const KEPT = MB.load('src/desktop-display.js', editAnchor(DDSRCr, '  if (_ctypeWalk && !fresh && !(_ctypeRetryAt && now() >= _ctypeRetryAt)) return _ctypeWalk;', '  if (_ctypeWalk && !fresh) return _ctypeWalk;', 'src/desktop-display.js'), 'bfbbe-kept');   // stale-pins: kept (the red rebuilds the release's line)
  const rr = await retryOf(KEPT);
  const d5 = await DD.appStartEnv({ PATH: '/x', LANG: 'C', LC_TIME: 'de_DE.UTF-8' }, { walk: () => new Promise(() => { }), waitMs: 50 });
  clearInterval(hold5);
  ok(rg.r1 && rg.r2 && rg.r3 === 'en_US.UTF-8' && rr.r1 && rr.r3 === 'C.UTF-8' && !d5.added && /^named-beside: the locale walk had not answered within 50 ms/.test(d5.why),
    'its fresh read (b): a walk that hit its deadline is asked again after its pause — the next answer (en_US.UTF-8) serves; RED (the deadline kept for good): C.UTF-8 unverified for the process\'s life; (c) a late start beside the person\'s real LC_TIME says it was late, named apart from «no UTF-8 here»', { rg, rr, d5: d5.why });
  const AS = require('../src/app-system.js');
  ok(AS.ENV_KEEP.includes('LC_CTYPE') && AS.SUDOERS_TEXT.includes(' LC_ALL LC_CTYPE '), 'B-fbbe site D — the app system\'s helper lets the character type cross (its allowlist and its sudo rule; test-app-system holds the helper\'s own list equal)');
  // the NAME: the desktop's walk, asked ONCE a process and kept; a walk past its deadline, or one that found none ⇒ C.UTF-8 unverified, said once
  const said = [], log = (m) => said.push(m);
  const hold = setInterval(() => { }, 1000);   // the walks below wait on unref'd timers: this run stays alive while they do
  const w1 = await DD.ctypeLocaleOnce({ fresh: true, walk: async () => ({ ok: true, locale: 'en_US.UTF-8', verified: true }), log });
  const w2 = await DD.ctypeLocaleOnce({ fresh: true, walk: () => new Promise(() => { }), deadlineMs: 60, log });
  let lateFail = null; const late = new Promise((res, rej) => { lateFail = rej; });
  const w3 = await DD.ctypeLocaleOnce({ fresh: true, walk: () => late, deadlineMs: 60, log }); lateFail(new Error('late')); await new Promise((r) => setTimeout(r, 30));
  const w4 = await DD.ctypeLocaleOnce({ fresh: true, walk: async () => ({ ok: false, why: '`locale charmap` answers no UTF-8 for any of them' }), log });
  clearInterval(hold);
  ok(w1.locale === 'en_US.UTF-8' && w1.verified && w2.locale === U && !w2.verified && /did not answer within 60 ms/.test(w2.why) && w3.locale === U && !w3.verified && w4.locale === U && !w4.verified && said.length === 3 && said.every((l) => l.includes('C.UTF-8 is handed unverified')),
    'B-fbbe the NAME — the walk\'s verified answer; a walk past its deadline ⇒ C.UTF-8 unverified, said ONCE (its late failure says nothing more); a walk that found none ⇒ C.UTF-8 unverified, said', { w1, w2, w3, w4, said });
  const k1 = DD.ctypeLocaleOnce({ walk: async () => ({ ok: true, locale: U, verified: true }), log }), k2 = DD.ctypeLocaleOnce({ log });
  const kn = await require('../src/desktop-display.js').ctypeNameFor({ waitMs: 60 });
  ok(k1 === k2 && kn.locale === U && kn.verified === true && !kn.late, 'B-fbbe the NAME is asked ONCE a process and kept: a second ask answers the same promise, and a start after it takes the kept answer at once (this suite\'s stand-in walk — no child)', kn);
  // site G (r8071 (3), r8072): NOTHING IS REWRITTEN AT IMPORT — the suites' shared Chrome starts ask scripts/scratch.mjs chromeEnv
  const ge = { PATH: '/x', HOME: '/h' }, g1 = chromeEnv(ge), g2 = chromeEnv({ PATH: '/x', LANG: 'de_DE.UTF-8', LC_CTYPE: 'C' }), g3 = chromeEnv({ LANG: 'zh_CN.UTF-8' });
  const SCR = fs.readFileSync(path.join(REPO, 'scripts/scratch.mjs'), 'utf8'), CPT = fs.readFileSync(path.join(REPO, 'scripts/cdp-page-target.mjs'), 'utf8');
  ok(g1.LC_CTYPE === U && g1.HOME === '/h' && !('LC_CTYPE' in ge) && g2.LC_CTYPE === 'C' && same(g3, { LANG: 'zh_CN.UTF-8' }) && !/export const SUITE_CTYPE/.test(SCR) && SCR.includes('env: chromeEnv(env)') && CPT.includes('env: chromeEnv(rest.env || process.env)'),
    'B-fbbe site G — the suites\' shared Chrome starts (scratch.mjs chromeReach, cdp-page-target.mjs launchChrome / startChrome) hand chromeEnv: no locale ⇒ LC_CTYPE=C.UTF-8 alone (unverified: never beside a real LANG); the env handed in is not changed; nothing is rewritten at import', { g1: pick(g1), g2: pick(g2) });
})();

// ═══ 主开发 r9827 / r9818 (6) (B-1279): A CONVERSATION's OWN BROWSER ENVIRONMENT on the run's own short socket folder ═══
// The REAL module, with the one export (scripts/lib/keeper-record-ends.mjs socketPlaces — its socketDirBase), on a home too long for the
// driver's names: the conversation's socket folder is decided under THE RUN's OWN short socket folder (made at the first ask: exclusive,
// 0700, /tmp/vs-sk-<random>), never the machine's shared one. RED (主开发 r9983 (a)): the same environment handed a STAND-IN for the
// machine's base decides <stand-in>/vs-ab-<uid> — the machine's own folder is never touched by a suite, the product's check included.
console.log('— r9827: a conversation\'s own browser environment on the run\'s own short socket folder');
{
  const KREc = await import('./lib/keeper-record-ends.mjs');
  const dc = fs.mkdtempSync(path.join(ROOT, 'envsk-')), hc = path.join(dc, 'h'.repeat(60)); fs.mkdirSync(path.join(hc, '.agent-browser'), { recursive: true });
  fs.writeFileSync(path.join(hc, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs() }));   // rung D; its driver line built by driverArgs (test-architecture §47e)
  const mkc = (tag, extra) => BE.create({ ...extra, dataDir: path.join(dc, 'data-' + tag), homeDir: hc, serverSetting: () => undefined, log: { log() {}, warn() {}, error() {} }, env: {}, facts: { floor: async () => ({ state: 'ok' }) } });
  const pc = KREc.socketPlaces(), basec = KREc.runSocketBaseMade();
  const MBc = scratch('env-mb'); fs.mkdirSync(MBc, { recursive: true, mode: 0o700 });   // the stand-in for the machine's base
  const rc = await mkc('own', pc).envFor({ browserKey: 'bk-0000c9a1' }), rr = await mkc('stand-in', { socketDirBase: MBc }).envFor({ browserKey: 'bk-0000c9a2' });
  ok(/^\/tmp\/vs-sk-[A-Za-z0-9]{6}$/.test(basec || '') && rc.variant === B.VARIANTS.D && !!rc.socket && rc.socket.needed === true && rc.socketDir === `${basec}/vs-ab-${process.getuid()}` && fs.existsSync(rc.socketDir),
    `r9827: a conversation's own browser environment with the one export, on a home too long for the names, decides its socket folder under the run's OWN short socket folder (${basec}) — never the machine's shared one`, { socket: rc.socket, socketDir: rc.socketDir });
  ok(rr.socketDir === `${MBc}/vs-ab-${process.getuid()}`, 'r9827 RED (the same environment handed the stand-in for the machine\'s base) — its socket folder is that stand-in\'s short folder, as production\'s is the machine\'s; the leg above is red on it', rr.socketDir);
}

// ═══ 主开发 r14803 (3) / r14847 (row B-ae8c's end): a FAILURE by its CODE, never its message — the journal AND the telemetry ═══
// Each line driven with an error whose message carries a planted folder (or a word of the person's file): the folder and the word in
// NO journal line and NO telemetry field, the code there; each with its RED copy (the line as it stood, a patched copy of the module)
console.log('— r14847: a failure by its code, never its message — the journal and the telemetry');
{
  const KRE = await import('./lib/keeper-record-ends.mjs');
  const PD = 'vs-person-folder-14847', PW = 'vsplant1', R21 = fs.mkdtempSync(path.join(ROOT, 'r14847-'));
  const H21 = path.join(R21, 'home'); fs.mkdirSync(path.join(H21, '.agent-browser'), { recursive: true });
  fs.writeFileSync(path.join(H21, '.agent-browser', 'config.json'), JSON.stringify({ args: '--no-sandbox', profile: '/shared' }));   // its `profile` is a dropped key
  const HL21 = path.join(R21, 'h'.repeat(60)); fs.mkdirSync(path.join(HL21, '.agent-browser'), { recursive: true });
  fs.writeFileSync(path.join(HL21, '.agent-browser', 'config.json'), JSON.stringify({ args: '--no-sandbox' }));   // a home too long for the names (rung D; no driver runs here)
  const has = (xs, s) => xs.some((x) => String(x).includes(s));
  const runOf = (mod, over = {}) => {
    const l = [], t = [];
    const e = (mod || BE).create({ dataDir: path.join(R21, 'data'), homeDir: H21, serverSetting: () => undefined, env: {}, socketDirBase: path.join(R21, 'sock'), facts: { floor: async () => ({ state: 'ok' }) }, keepOn: () => false, ...over,
      telemetry: { event: (k, v) => t.push(`${k} ${v}`) }, log: { log() { }, error() { }, warn: (s) => l.push(String(s)) } });
    return { e, l, t };
  };
  const NOT = (r, ...xs) => xs.every((x) => !has(r.l, x) && !has(r.t, x));
  const M21 = mutantCopies('r14847-env', REPO), BE_SRC = fs.readFileSync(path.join(REPO, 'src/server/browser-env.js'), 'utf8');
  const mutBE = (edits) => { let src = BE_SRC; for (const [from, to] of edits) src = editAnchor(src, from, to, 'src/server/browser-env.js'); return M21.load('src/server/browser-env.js', src); };
  // 571 + 572: the project file does not parse (a parse message quotes the person's file)
  const PJ = path.join(R21, PD, 'proj-torn'); fs.mkdirSync(PJ, { recursive: true }); fs.writeFileSync(path.join(PJ, 'agent-browser.json'), PW);
  let parseMsg = ''; try { JSON.parse(PW); } catch (x) { parseMsg = x.message; }
  const a = runOf(); const ra = await a.e.envFor({ browserKey: 'bk-21212101', integrationOn: true, cwd: PJ });
  ok(!!parseMsg && !!ra.projectConfig && ra.projectConfig.error === 'SyntaxError' && a.l.some((x) => /could not be layered into the generated config — SyntaxError\./.test(x)) && NOT(a, parseMsg, PW, PD),
    '571: a project file that does not parse is said by its error\'s NAME (SyntaxError) — never the parse message, which quotes the person\'s file', a.l);
  ok(has(a.t, `browser-project-config-unreadable ${B.PROJECT_CONFIG_NAME}: SyntaxError`), '572 (r14847 (B)): its telemetry event carries the file by its code name and the error by its name', a.t);
  { const q = runOf(mutBE([['project.error = errWord(e);', 'project.error = String(e && e.message);'], ["telemetry?.event?.('browser-project-config-unreadable', `${B.PROJECT_CONFIG_NAME}: ${pc.error}`)", "telemetry?.event?.('browser-project-config-unreadable', pc.path)"]]));   // stale-pins: kept — a RED copy's text: the line as it stood, gone on purpose
    await q.e.envFor({ browserKey: 'bk-21212102', integrationOn: true, cwd: PJ });
    ok(has(q.l, parseMsg) && has(q.t, PD), 'RED (a copy: 571 / 572 as they stood): the parse message — the file\'s own word — in the journal, the folder a person chose in the event', [q.l, q.t]); }
  // 602: a dropped key's line names the project file by its code name, never the folder a person chose
  const PJ2 = path.join(R21, PD, 'proj-ok'); fs.mkdirSync(PJ2, { recursive: true }); fs.writeFileSync(path.join(PJ2, 'agent-browser.json'), JSON.stringify({ confirmActions: 'navigate' }));
  const b = runOf(); await b.e.envFor({ browserKey: 'bk-21212103', integrationOn: true, cwd: PJ2 });
  const db = b.l.filter((x) => /config drops `profile`/.test(x));
  ok(db.length === 1 && db[0].includes(`and the project's ${B.PROJECT_CONFIG_NAME} is carried across unchanged`) && NOT(b, PD), '602: a dropped key\'s line names the project file by its code name — no folder', b.l);
  { const q = runOf(mutBE([["? ` and the project's ${B.PROJECT_CONFIG_NAME}` : '')", "? ` and ${pc.path}` : '')"]]));   // stale-pins: kept — a RED copy's text: the line as it stood, gone on purpose
    await q.e.envFor({ browserKey: 'bk-21212104', integrationOn: true, cwd: PJ2 });
    ok(has(q.l.filter((x) => /config drops `profile`/.test(x)), PJ2), 'RED (a copy: 602 as it stood): the folder a person chose in the line', q.l); }
  // 486 + 505 + 558 / 559: the generated config and the per-session folder each fail with a message naming a planted folder
  const D3 = path.join(R21, PD, 'data-3'), K3 = 'bk-21212105', K3R = 'bk-21212106';
  fs.mkdirSync(path.join(D3, 'browser-profiles'), { recursive: true });
  for (const k of [K3, K3R]) fs.writeFileSync(path.join(D3, 'browser-profiles', k), 'a file where the folder goes');
  const wErr = () => { throw Object.assign(new Error(`EACCES: permission denied, open '${path.join(R21, PD, 'cfg.json')}'`), { code: 'EACCES' }); };
  const c = runOf(null, { dataDir: D3, writeJson: wErr }); const rc3 = await c.e.envFor({ browserKey: K3, integrationOn: true });
  const whys = (rc3.fallbacks || []).map((f) => f.why).join(' | ');
  ok(/generated config unusable \(EACCES\)/.test(whys) && /per-session profile directory unusable \(EEXIST\)/.test(whys) && !whys.includes(PD) && NOT(c, PD),
    `486 / 505 / 558: each fallback says its failure by its code (${whys.slice(0, 160)})`, c.l);
  ok(c.t.some((x) => /^browser-variant-fallback .*generated config unusable \(EACCES\)/.test(x)), '559 (r14847 (B)): the fallback\'s telemetry carries the same words', c.t);
  { const q = runOf(mutBE([['reasons[0] = `generated config unusable (${errWord(e)})`;', 'reasons[0] = `generated config unusable: ${e && e.message}`;'], ['reasons[1] = `per-session profile directory unusable (${errWord(e)})`;', 'reasons[1] = `per-session profile directory unusable: ${e && e.message}`;']]), { dataDir: D3, writeJson: wErr });   // stale-pins: kept — a RED copy's text: the line as it stood, gone on purpose
    await q.e.envFor({ browserKey: K3R, integrationOn: true });
    ok(has(q.l, PD) && has(q.t, PD), 'RED (a copy: 486 / 505 as they stood): the messages — the planted folder — in the journal and the telemetry', [q.l, q.t]); }
  // 459 + 614: the kept folder cannot be made (a file where it goes)
  const D4 = path.join(R21, PD, 'data-4'), K4 = 'bk-21212107', K4R = 'bk-21212108';
  fs.mkdirSync(path.join(D4, 'browser-profiles'), { recursive: true });
  for (const k of [K4, K4R]) fs.writeFileSync(path.join(D4, 'browser-profiles', k), 'a file where the kept folder goes');
  const d = runOf(null, { dataDir: D4, keepOn: () => true }); const rd = await d.e.envFor({ browserKey: K4, integrationOn: true });
  ok(d.l.some((x) => /keeps its tabs but not its logins after it stops — its directory could not be made \(EEXIST\)/.test(x)) && NOT(d, PD),
    `459 / 614: the kept folder's failure by its code (${rd.kept && rd.kept.why})`, d.l);
  { const q = runOf(mutBE([['keptWhy = `its directory could not be made (${errWord(e)})`;', 'keptWhy = `its directory could not be made: ${e && e.message}`;']]), { dataDir: D4, keepOn: () => true });   // stale-pins: kept — a RED copy's text: the line as it stood, gone on purpose
    await q.e.envFor({ browserKey: K4R, integrationOn: true });
    ok(has(q.l, PD), 'RED (a copy: 459 as it stood): the mkdir\'s message — the planted folder — in the journal', q.l); }
  // 661 + 558 / 559: the resolver itself throws — said by the error's name
  const vl = B.variantLadder, boom = () => { throw new Error(`cannot read ${path.join(R21, PD, 'ladder')}`); };
  const thrown = async (mod, key) => { B.variantLadder = boom; try { const r = runOf(mod); r.r = await r.e.envFor({ browserKey: key, integrationOn: true }); return r; } finally { B.variantLadder = vl; } };
  const f6 = await thrown(null, 'bk-21212109'), w6 = ((f6.r.fallbacks || [])[0] || {}).why || '';
  ok(f6.r.variant === B.VARIANTS.NONE && /^resolver threw \(Error\) — /.test(w6) && f6.l.some((x) => /resolver threw \(Error\)/.test(x)) && f6.t.some((x) => /^browser-variant-fallback .*resolver threw \(Error\)/.test(x)) && NOT(f6, PD),
    `661 / 558 / 559: a resolver that throws is said by the error's name, in the journal and the telemetry (${w6.slice(0, 60)})`, [f6.l, f6.t]);
  { const q = await thrown(mutBE([['why: `resolver threw (${errWord(e)}) — with the config', 'why: `resolver threw: ${e && e.message} — with the config']]), 'bk-21212110');   // stale-pins: kept — a RED copy's text: the line as it stood, gone on purpose
    ok(has(q.l, PD) && has(q.t, PD), 'RED (a copy: 661 as it stood): the message — the planted folder — in the journal and the telemetry', [q.l, q.t]); }
  // 624 (r14847 (A)): the run's own short socket base stands for an operator's VIBESPACE_BROWSER_SOCKET_BASE (not the machine's place):
  // the line names the folder by its code name; 627 + 628: a short folder that cannot be made (its base a FILE) — refused by its KIND
  const pc = KRE.socketPlaces(), basec = KRE.runSocketBaseMade(), uid = process.getuid();
  const s = runOf(null, { ...pc, dataDir: path.join(R21, 'data-sock'), homeDir: HL21 });
  const rs = await s.e.envFor({ browserKey: 'bk-21212111', integrationOn: true }), s1 = s.l.filter((x) => /AGENT_BROWSER_SOCKET_DIR=/.test(x));
  ok(!!basec && rs.socketDir === `${basec}/vs-ab-${uid}` && s1.length === 1 && s1[0].includes(`AGENT_BROWSER_SOCKET_DIR=vs-ab-${uid} under the operator's VIBESPACE_BROWSER_SOCKET_BASE is set`) && NOT(s, basec),
    '624: a folder under a base that is not the machine\'s place is named by its code name in the line (the pair itself is the folder)', s.l);
  { const q = runOf(mutBE([['AGENT_BROWSER_SOCKET_DIR=${shownDir} is set', 'AGENT_BROWSER_SOCKET_DIR=${res.socketDir} is set']]), { ...pc, dataDir: path.join(R21, 'data-sock-r'), homeDir: HL21 });   // stale-pins: kept — a RED copy's text: the line as it stood, gone on purpose
    await q.e.envFor({ browserKey: 'bk-21212112', integrationOn: true });
    ok(has(q.l, basec), 'RED (a copy: 624 as it stood): the folder itself in the line', q.l); }
  const FB = `${basec}/pf`; fs.writeFileSync(FB, 'a file where the socket base goes');
  try {
    const u = runOf(null, { dataDir: path.join(R21, 'data-sock-2'), homeDir: HL21, socketDirBase: FB });
    const ru = await u.e.envFor({ browserKey: 'bk-21212113', integrationOn: true });
    ok(!!ru.socket && ru.socket.refusedKind === 'unwritable', `setup: a short folder under a FILE is refused, unwritable (${ru.socket && ru.socket.refusedKind})`, ru.socket);
    ok(u.l.some((x) => /the short socket directory could NOT be used — it could not be made or used \(unwritable\)\. Nothing is set/.test(x)) && NOT(u, FB) && has(u.t, 'browser-socket-dir-refused unwritable'),
      '627 / 628: the short folder\'s refusal by its KIND, in the journal and the telemetry — never the folder, never the stat\'s message', [u.l, u.t]);
    const q = runOf(mutBE([['socket.refused = SOCKET_REFUSED[r.kind] || `it could not be used (${socket.refusedKind})`;', 'socket.refused = r.why;'], ['and the short socket directory could NOT be used', 'and the short directory ${sk.dir} could NOT be used']]), { dataDir: path.join(R21, 'data-sock-2r'), homeDir: HL21, socketDirBase: FB });   // stale-pins: kept — a RED copy's text: the line as it stood, gone on purpose
    await q.e.envFor({ browserKey: 'bk-21212114', integrationOn: true });
    ok(has(q.l, FB), 'RED (a copy: 627 as it stood): the folder and the stat\'s message in the line', q.l);
  } finally { fs.rmSync(FB, { force: true }); }
  for (const r of copiesCensus(M21.files, M21.dir, REPO, { label: 'r14847 CONTROL: ' })) ok(verdictOf(r.pass), r.name, r.detail);
}
// ═══ ⑥ row B-4112 (主开发 r14729 / r14732): the driver's WebMCP testing interface OFF BY DEFAULT ════════════════════════════
// The ONE rule (src/browser-verbs.js webmcpPairsFor, the keeper's too) over stand-ins only: what a real page sees is read by
// test-browser-propose-chrome's page leg on a box row (a kit row cannot hand the driver)
// 主开发 r15036: THE LAUNCH DECIDES, ONCE — the driver counts the switch in a browser's launch identity, so a browser running at the
// hub's update keeps its view (no stamp ⇒ no pair) until its next launch; the legs ⑤ to ⑩ (the heavy twin's) run two hub lives over one store
console.log('— ⑥ row B-4112: the WebMCP pair — the ONE rule (PURE), decided at the launch and stamped on the browser\'s record; every call and answer follow the stamp; a browser running at the update is not started again');
{
  const PAIR = { AGENT_BROWSER_NO_WEBMCP: '1' };
  ok(JSON.stringify(K.webmcpPairsFor({})) === JSON.stringify(PAIR) && K.WEBMCP_KEY === 'AGENT_BROWSER_NO_WEBMCP', 'B-4112 ① PURE: nothing names the feature ⇒ the pair (the driver\'s own off switch, help-0.38.2 255–256)', K.webmcpPairsFor({}));
  // unit 3 (主开发 r15181): ONE RULE FOR EVERY MACHINE THAT LAUNCHES — the keeper holds the shared module's own functions, never a twin
  { const V = require('../src/browser-verbs.js'); ok(['webmcpPairsFor', 'webmcpNamedBy', 'webmcpMerge'].every((n) => typeof V[n] === 'function' && K[n] === V[n]) && K.WEBMCP_KEY === V.WEBMCP_KEY, 'B-4112 ① ONE RULE: the keeper\'s three functions of it ARE src/browser-verbs.js\'s own (the module the device\'s bundle holds) — a copy with the same words would not be');
    const serve = fs.readFileSync(new URL('../src/browser-serve.js', import.meta.url), 'utf8'), WORD = /AGENT_BROWSER_NO_WEBMCP/;   // the machine's half (its own legs: test-remote-profile-start ②d)
    ok(!WORD.test(serve) && /webmcpPairsFor \} = require\('\.\/browser-verbs\.js'\)/.test(serve) && WORD.test('  AGENT_BROWSER_NO_WEBMCP: 1'), 'B-4112 ① ONE RULE: what a paired machine runs takes the same function and spells the switch nowhere itself (control: the word planted is seen)'); }
  const theirs = [
    [{ configs: [{ noWebmcp: false }] }, 'a key of the person\'s config whose name holds it'],
    [{ configs: [{ launch: { WebMCP: true } }] }, 'a nested key, another case'],
    [{ args: '--no-sandbox,--no-webmcp' }, 'a launch switch of the call'],
    [{ configs: [{ args: '--enable-features=WebMCPTesting' }] }, 'a config\'s args naming the feature in a switch'],
    [{ configs: [{ args: ['--x', '--disable-features=WebMCP'] }] }, 'a config\'s args as a list'],
  ];
  for (const [inp, why] of theirs) ok(Object.keys(K.webmcpPairsFor(inp)).length === 0, `B-4112 ① PURE: ${why} ⇒ NO pair — theirs stands (the driver ranks its environment over a config file)`, { inp, named: K.webmcpNamedBy(inp) });
  ok(JSON.stringify(K.webmcpPairsFor({ configs: [{ args: '--no-sandbox', headed: true }, null, 'x'], args: '--window-size=1,1' })) === JSON.stringify(PAIR), 'B-4112 ① PURE: configs and switches that name something else (and no config at all) ⇒ the pair', null);
  // round 378: a VALUE elsewhere (an address, a path) is not read — only keys and each switch token
  ok(JSON.stringify(K.webmcpPairsFor({ configs: [{ proxy: 'http://webmcp.example:8080', profile: '/home/x/webmcp-notes', args: '--user-data-dir=/tmp/a' }] })) === JSON.stringify(PAIR), 'B-4112 ① PURE: the word in a VALUE elsewhere (a proxy address, a profile path) is not read ⇒ the pair', null);
  // round 378: the verdict KEPT BESIDE a composed config's path, in memory — read back by its path, never by the file
  const fK = path.join(ROOT, 'kept-webmcp.json');
  K.keepWebmcpAt(fK, K.webmcpNamedBy({ configs: [{ noWebmcp: false }] }));
  ok(gateOf(!fs.existsSync(fK)) && verdictOf(K.webmcpVerdictAt(fK) && K.webmcpVerdictAt(fK).keys.join() === 'noWebmcp') && Object.keys(K.webmcpPairsFor({ named: K.webmcpVerdictAt(fK) })).length === 0, 'B-4112 ① the verdict is kept beside a path IN MEMORY (no file there at all) and the rule reads it — no read of the file a call makes', K.webmcpVerdictAt(fK));
  ok(Object.keys(K.webmcpPairsFor({ named: K.webmcpNamedBy({ args: '--no-sandbox --enable-features=WebMCP' }) })).length === 0, 'B-4112 ① an engine\'s own arguments naming the feature ⇒ NO pair', null);
  // r15036: THE LAUNCH's ONE DECISION over a record (the keeper's own function, a suite's seam): the config the launch names, the engine
  // the record runs, the launch's own switches; a verdict that turned takes an older stamp OFF
  const kj = K.create({ dataDir: path.join(ROOT, 'data-w-judge'), homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME }), serverSetting: () => undefined, liveKeys: () => new Set(), install: false, log: { log() {}, warn() {}, error() {} } });
  const fN = path.join(ROOT, 'kept-none.json'); K.keepWebmcpAt(fN, K.webmcpNamedBy({ configs: [{ args: '--no-sandbox' }] }));
  const judge = (rec, o) => { const r = { ...rec }; kj._webmcpLaunch(r, o); return 'webmcpOff' in r ? r.webmcpOff : null; };
  const J = { plain: judge({}, { config: fN }), theirs: judge({ webmcpOff: true }, { config: fK }), engine: judge({ webmcpOff: true, engineView: { args: ['--x', '--enable-features=WebMCP'] } }, { config: fN }), engineOther: judge({ engineView: { args: ['--x'] } }, { config: fN }), args: judge({}, { config: fN, args: '--a,--enable-features=WebMCPTesting' }), argsList: judge({}, { config: fN, args: ['--disable-features=WebMCP'] }) };
  kj.shutdown();
  ok(J.plain === true && J.theirs === null && J.engine === null && J.engineOther === true && J.args === null && J.argsList === null, 'B-4112 ① the LAUNCH\'s decision on a record: nothing names the feature ⇒ stamped (an engine naming something else too); the launch\'s config, its engine\'s arguments or its own switches (a line or a list) name it ⇒ no stamp, an older one taken off', J);
}
const webmcpRun = async (Kmod, tag, userCfg, { bare = false } = {}) => {
  fs.writeFileSync(path.join(HOME, B.USER_CONFIG_REL), JSON.stringify(userCfg));
  try {
    const kk = Kmod.create({ dataDir: path.join(ROOT, 'data-w-' + tag), homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: path.join(ROOT, 'ab-state'), FAKE_AB_CDP_PORT: String(CDP_PORT) }), serverSetting: () => undefined, liveKeys: () => new Set() });
    const pw = kk.createProfile({ label: 'WebMCP ' + tag }, { owner: { kind: 'instance', id: null } });
    const c0 = fake.calls().length;
    await kk.start(pw.id, { why: 'test' });
    // r15036: an answer is FOR A BROWSER THAT RUNS — an attachment's pairs (the conversation's own session name, the profile's namespace)
    const forIt = ['AGENT_BROWSER_SESSION=vs-bk-00000b40', `AGENT_BROWSER_NAMESPACE=${kk._reg().browsers[pw.id].ns}`];
    const answers = { answer: kk.webmcpPairsForAnswer({ pairs: forIt }), answerOwn: kk.webmcpPairsForAnswer({ pairs: [...forIt, 'AGENT_BROWSER_NO_WEBMCP=0'] }), answerNone: kk.webmcpPairsForAnswer({ pairs: [] }) };
    // 主开发 r15094, THE CORE LAW ON THE CALL DOOR: the stamp taken off the record (a browser running at the hub's update), then ONE keeper
    // call for that browser («get cdp-url») and ONE answer to an agent; the stamp is put back for the close, whose calls ② judges
    const c1 = fake.calls().length; let off = null;
    if (bare) {
      const rec = kk._reg().browsers[pw.id], was = rec.webmcpOff ?? null;
      delete rec.webmcpOff; rec.cdpUrl = null; await kk.leaseCliOpts(pw.id, 'bk-00000b40');
      off = { was, calls: fake.calls().slice(c1).filter((c) => c.verb !== '--version').map((c) => ({ verb: c.verb, webmcp: c.webmcp })), answer: kk.webmcpPairsForAnswer({ pairs: forIt }) };
      if (was !== null) rec.webmcpOff = was;
    }
    const c2 = fake.calls().length;
    await kk.stop(pw.id, { why: 'test' });
    // r14744: the keeper's CLI version ask (cliVersionAt — its own child, a sanitized env, «--version»: no browser starts) is told apart
    // BY THE VERB — its count printed, never judged; the legs judge the calls made FOR A BROWSER (the wrapper's door composes those)
    const made = fake.calls(), all = [...made.slice(c0, c1), ...made.slice(c2)].map((c) => ({ verb: c.verb, webmcp: c.webmcp }));
    return { calls: all.filter((c) => c.verb !== '--version'), probes: all.filter((c) => c.verb === '--version').length, ...answers, off };
  } finally { fs.writeFileSync(path.join(HOME, B.USER_CONFIG_REL), JSON.stringify({ args: '--no-sandbox' })); }
};
{
  const w = await webmcpRun(K, 'on', { args: '--no-sandbox' }, { bare: true });
  ok(w.calls.length >= 2 && verdictOf(w.calls.every((c) => c.webmcp === '1')), `B-4112 ② the KEEPER's door: every driver call it made FOR A BROWSER (its launch, its reads, its close — ${w.calls.length}) carried AGENT_BROWSER_NO_WEBMCP set to 1 — red: one without it (its version asks, ${w.probes}, told apart by the verb: no browser starts there)`, w.calls);
  ok(JSON.stringify(w.answer) === JSON.stringify(['AGENT_BROWSER_NO_WEBMCP=1']) && verdictOf(w.answerOwn.length === 0) && verdictOf(w.answerNone.length === 0), 'B-4112 ③ the ANSWER for the agent\'s own commands (/resolve, folded into its env) names the pair for a browser launched with it — none where the session\'s own pairs already name the key, none where the pairs name no browser this hub records', { answer: w.answer, answerOwn: w.answerOwn, answerNone: w.answerNone });
  const VB = require('../src/browser-verbs.js'), BST = require('../src/browser-stream.js');
  const ce = VB.childEnv({ PATH: '/x' }, { spawnEnv: [], env: w.answer });
  ok(verdictOf(ce.env.AGENT_BROWSER_NO_WEBMCP === '1'), 'B-4112 ③ …and the CLI\'s own rule (childEnv, unchanged) lays the answer\'s pair on the driver child', ce.env.AGENT_BROWSER_NO_WEBMCP);
  const oneAsk = (r) => r.off.was === true && r.off.calls.length === 1 && /^get cdp-url/.test(r.off.calls[0].verb);   // the scene FORMED: launched with the pair, then its one call
  ok(gateOf(oneAsk(w)) && verdictOf(w.off.calls[0].webmcp === null) && verdictOf(w.off.answer.length === 0), 'B-4112 ③ MUST (r15036, the core law on the call door): the same browser with NO STAMP on its record — one keeper call for it and one answer to an agent carry no pair (laid on a browser started without it, the pair closes it and starts it again)', w.off);
  const t = await webmcpRun(K, 'theirs', { args: '--no-sandbox', noWebmcp: false });
  ok(t.calls.length >= 2 && verdictOf(t.calls.every((c) => c.webmcp === null)) && verdictOf(t.answer.length === 0), 'B-4112 ④ a PERSON\'s own config naming the feature (a key whose name holds «webmcp») ⇒ NO pair on any keeper call nor in the answer — their value stands; red: ours set over theirs', { calls: t.calls, answer: t.answer });
  // CONTROLS — their own copies (round 378 (4): counted by their own census below, never after another's)
  const MW = mutantCopies('b4112-env', REPO);
  const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const cut = '      const opts = webmcpOff(ns, ownRoot(ns, attachOpts(ns, o) || withConfig(ns, o, m)));\n';
  ok(verdictOf(ksrc.includes(cut)), 'B-4112 the keeper composes every call through the rule where the control cuts it');
  const Km = MW.load('src/server/browser-keeper.js', editAnchor(ksrc, cut, '      const opts = ownRoot(ns, attachOpts(ns, o) || withConfig(ns, o, m));\n', 'src/server/browser-keeper.js'), 'no-webmcp');
  const wm = await webmcpRun(Km, 'control', { args: '--no-sandbox' });
  ok(wm.calls.length >= 2 && verdictOf(wm.calls.some((c) => c.webmcp !== '1')), 'B-4112 CONTROL: the wrapper without the rule — its calls go without the pair, so ② above would be red on it', wm.calls);
  // 7d90cff92's rule (record 4591: the verdict of the MOMENT on every call and answer, the record never read) — the heavy twin's update
  // scenes below use this copy too
  const kcopy = (edits, tag) => MW.load('src/server/browser-keeper.js', edits.reduce((s, [a, b]) => editAnchor(s, a, b, 'src/server/browser-keeper.js'), ksrc), tag);
  const MOMENT = (ex) => `!Object.keys(webmcpPairsFor({ named: webmcpKeptFor(${ex}[VERBS.CONFIG_KEY]), args: webmcpArgsText(${ex}.AGENT_BROWSER_ARGS) })).length`;
  const K45 = kcopy([['|| !webmcpStamped(ns, ex)) return opts;', `|| ${MOMENT('ex')}) return opts;`], ['|| !webmcpStamped(null, pe)) return [];', `|| ${MOMENT('pe')}) return [];`]], 'rule-of-7d90cff92');
  const w45 = await webmcpRun(K45, 'moment', { args: '--no-sandbox' }, { bare: true });
  ok(gateOf(oneAsk(w45)) && verdictOf(w45.off.calls[0].webmcp === '1') && verdictOf(w45.off.answer.join() === 'AGENT_BROWSER_NO_WEBMCP=1'), 'B-4112 ③ MUST RED (record 4591\'s own rule): the call and the answer both carry the pair for a browser with no stamp — the leg above is red on it', w45.off);
  // round 378 MUST — ZERO ADDED SYNCHRONOUS READS A CALL: a counting stand-in of the file system over a run of keeper calls (launch,
  // reads, close) and answers, each read attributed by its stack to the rule's own functions; red: the code at 9dc2db4e3 (its two reads
  // a call — the file the call names and the person's config — put back by an anchored copy)
  const FS_SYNC = ['readFileSync', 'statSync', 'lstatSync', 'existsSync', 'openSync', 'readSync', 'accessSync', 'readdirSync', 'realpathSync', 'fstatSync'];
  // r15036: a CALL's and an ANSWER's functions; the launch's own (webmcpLaunch, and the kept verdict it asks) are counted apart — a launch
  // may read a config file nobody of this hub life composed, once
  const RULE_FN = /\b(webmcpOff|webmcpStamped|webmcpPairsForAnswer)\b/, LAUNCH_FN = /\b(webmcpLaunch|webmcpKeptFor)\b/;
  /** round 379 (a): every SYNCHRONOUS ENTRY of the file system (a read, a stat, an exists, an open …) made while `fn` runs, attributed by
   *  its stack to the rule's own functions — `byRule` (calls and answers) and `byLaunch` of `all` */
  const countRuleFs = async (fn) => {
    const real = {}; let byRule = 0, byLaunch = 0, all = 0;
    for (const m of FS_SYNC) { real[m] = fs[m]; fs[m] = function (...args) { all++; const at = String(new Error().stack || ''); if (RULE_FN.test(at)) byRule++; else if (LAUNCH_FN.test(at)) byLaunch++; return real[m].apply(this, args); }; }
    let out = null;
    try { out = await fn(); } finally { for (const m of FS_SYNC) fs[m] = real[m]; }
    return { byRule, byLaunch, all, out };
  };
  const ruleReads = async (Kmod, tag) => {
    const c = await countRuleFs(() => webmcpRun(Kmod, tag, { args: '--no-sandbox' }));
    const w = c.out;
    return { byRule: c.byRule, all: c.all, calls: w.calls.length, carried: w.calls.filter((x) => x.webmcp === '1').length, probes: w.probes, answer: w.answer };
  };
  const rTip = await ruleReads(K, 'reads-tip');
  ok(rTip.calls >= 2 && gateOf(rTip.carried === rTip.calls) && verdictOf(rTip.byRule === 0), `B-4112 MUST (round 378): over ${rTip.calls} keeper calls FOR A BROWSER and the answers, every one carried the pair and the rule made ZERO synchronous entries of the file system (a read, a stat, an exists, an open … — all of them in the run: ${rTip.all}; version asks, told apart by the verb: ${rTip.probes}) — red: one of its own a call`, rTip);
  const STAMPED = '  function webmcpStamped(ns, ex) {\n';
  ok(verdictOf(ksrc.includes(STAMPED)), 'B-4112 a call\'s one reader of the stamp is where the red copy puts the old reads back');
  const Kr = MW.load('src/server/browser-keeper.js', editAnchor(ksrc, STAMPED, STAMPED + "    try { const file = ex && ex[VERBS.CONFIG_KEY]; if (typeof file === 'string' && file.startsWith('/')) JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* the code at 9dc2db4e3 */ }\n    userConfigRead();\n", 'src/server/browser-keeper.js'), 'reads-9dc2db4e3');
  const rOld = await ruleReads(Kr, 'reads-old');
  ok(rOld.calls >= 2 && verdictOf(rOld.byRule >= rOld.calls), `B-4112 MUST RED (the code at 9dc2db4e3's reads, put back): the rule reads files on every call (${rOld.byRule} reads over ${rOld.calls} calls and the answers) — the MUST above is red on it`, rOld);
  // ⑤ to ⑩ run in the HEAVY twin test-browser-env-hubs (this file with BROWSER_ENV_HUB_LIVES=1): some two hundred starts of the stand-in
  // driver, slow for the fast tier. Inside this one guard, not re-indented: the scenes share the helpers above them
  if (!HUB_LIVES) console.log('— B-4112 ⑤ to ⑩ (two hub lives over one store) run in the heavy twin test-browser-env-hubs');
  if (HUB_LIVES) {
  // ── 主开发 r15036: TWO HUB LIVES OVER ONE STORE — a conversation's own browser (its pairs and spawn file browser-env's own) and a named
  // profile's, started by one keeper that ends as a hub ends at an update (its browsers stand), then adopted by another. The fake driver
  // restarts a browser as 0.38.2 does (its launch identity: the pair ADDED to a browser started without it), and counts the browsers it
  // started in a namespace: the number stands ⇔ the person's tabs and typed text stand
  const KSP = (await import('./lib/keeper-record-ends.mjs')).socketPlaces();   // every keeper below on the run's own short socket folder (r9818)
  const { execFile } = await import('node:child_process');
  const quiet = { log() {}, warn() {}, error() {} };
  const PLAIN = { args: '--no-sandbox' }, THEIRS = { args: '--no-sandbox', noWebmcp: false }, WM = 'AGENT_BROWSER_NO_WEBMCP=1';
  const personSays = (x) => fs.writeFileSync(path.join(HOME, B.USER_CONFIG_REL), typeof x === 'string' ? x : JSON.stringify(x));
  const wEnv = () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: path.join(ROOT, 'ab-state'), FAKE_AB_CDP_PORT: String(CDP_PORT) });
  let wSeq = 0;
  const wKey = () => 'bk-00000b' + (0x50 + (++wSeq)).toString(16);
  const wPairs = (data, key) => BE.create({ dataDir: path.join(ROOT, data), homeDir: HOME, serverSetting: () => undefined, log: quiet, env: {}, socketDirBase: KSP.socketDirBase || path.join(ROOT, 'sock-w'), facts: { floor: async () => ({ state: 'ok' }) } }).envFor({ browserKey: key });   // (its socket folder the run's own, as the keepers')
  const wKeeper = (Kmod, data, key) => Kmod.create({ ...KSP, dataDir: path.join(ROOT, data), homeDir: HOME, env: wEnv, serverSetting: () => undefined, liveKeys: () => new Set([key]), install: false, tickMs: 3600e3, log: quiet, daemonTable: async () => [], pageAsk: async () => ({ list: true, pages: [{ reached: true }] }) });
  const callsSince = (c0) => fake.calls().slice(c0).filter((c) => c.verb !== '--version').map((c) => ({ ns: c.ns, verb: c.verb, webmcp: c.webmcp }));
  const ensure = (k, w) => k.ensureEphemeral({ browserKey: w.key, sessionId: 'sess-' + w.key, envPairs: w.pairs, sessionName: 'webmcp', variant: w.variant });
  const stampsOf = (k, w) => { const R = k._reg().browsers; return { eph: R[w.eph].webmcpOff ?? null, named: R[w.named].webmcpOff ?? null }; };
  const answersOf = (k, w) => ({ eph: k.webmcpPairsForAnswer({ pairs: w.pairs }).join(), named: k.webmcpPairsForAnswer({ pairs: [`AGENT_BROWSER_SESSION=vs-${w.key}`, `AGENT_BROWSER_NAMESPACE=${w.nsNamed}`] }).join() });
  const numbersOf = (w) => [w.nsEph, w.nsNamed].map((ns) => (fake.stateOf(ns) || {}).browserNo ?? null).join();
  /** the agent's OWN command, as the CLI lays it: its session's pairs, then the answer's (src/browser-verbs.js childEnv); with no answer,
   *  the driver called bare under the session's pairs */
  const OPENS = ['open', 'https://form.example/typed', '--json'];
  const agentRuns = (w, argv, answer = '') => new Promise((res) => execFile(fake.bin, argv, { env: VB.childEnv(wEnv(), { spawnEnv: w.pairs, env: [...w.pairs, ...answer.split(',').filter(Boolean)] }).env, timeout: 30000 }, (e) => res(!e)));
  /** run a start whose browser's «open» the fake HOLDS, and read THE STORE ON DISK meanwhile — what a hub that ends in that moment leaves */
  const diskAtLaunch = async (k, ns, go) => {
    const hold = path.join(ROOT, 'ab-state', 'hold-open-' + ns), c0 = fake.calls().length; let disk = 'the launch was not met';
    fs.writeFileSync(hold, '');
    const p = go(); p.catch(() => {});   // (awaited below: a start that refuses early is thrown there)
    try {
      for (let i = 0; i < 500; i++) { if (fake.calls().slice(c0).some((c) => c.ns === ns && /^open/.test(c.verb))) { const r = Object.values(JSON.parse(fs.readFileSync(k.storeFile, 'utf8')).browsers).find((x) => x.ns === ns); disk = r ? { state: r.state, stamp: r.webmcpOff ?? null } : 'no record on disk'; break; } await new Promise((res) => setTimeout(res, 10)); }
    } finally { fs.rmSync(hold, { force: true }); }
    return { out: await p, disk };
  };
  /** ONE HUB LIFE that starts both browsers and ends, leaving them running */
  const hubStarts = async (Kmod, tag) => {
    const key = wKey(), data = 'data-w-' + tag, env = await wPairs(data, key), k = wKeeper(Kmod, data, key), c0 = fake.calls().length;
    const w = { key, data, pairs: env.pairs, variant: env.variant, nsEph: 'vs-' + key, disk: {} };
    const e = await diskAtLaunch(k, w.nsEph, () => ensure(k, w)); w.eph = e.out.profile.id; w.disk.eph = e.disk;
    w.named = k.createProfile({ label: 'WebMCP ' + tag }, { owner: { kind: 'instance', id: null } }).id;
    w.disk.named = (await diskAtLaunch(k, 'vs-' + w.named, () => k.start(w.named, { why: 'test' }))).disk;
    w.nsNamed = k._reg().browsers[w.named].ns;
    w.stamps = stampsOf(k, w); w.answers = answersOf(k, w); w.numbers = numbersOf(w);
    // each browser's own calls FROM ITS LAUNCH ON (a session info asked before it — is one running? — is launch-free, no browser's yet)
    const all = callsSince(c0);
    w.launch = [w.nsEph, w.nsNamed].map((ns) => { const l = all.filter((c) => c.ns === ns); return l.slice(Math.max(0, l.findIndex((c) => /^open/.test(c.verb)))); });
    k.shutdown();
    return w;
  };
  /** THE NEXT HUB LIFE over the same store: it adopts both, reads each one's address again under its launch's view, answers the agent,
   *  whose own command runs, then finds the conversation's browser running where its record no longer says so (the start's own adoption) */
  const hubNext = async (Kmod, w, { stop = false } = {}) => {
    const k = wKeeper(Kmod, w.data, w.key), c0 = fake.calls().length, r0 = fake.relaunches().length;
    await k.boot();
    const R = () => k._reg().browsers;
    const adopted = [w.eph, w.named].every((id) => R()[id].state === 'ready' && !!R()[id].adoptedAt);
    const stamps = stampsOf(k, w), first = answersOf(k, w);                         // read back from disk, before any command of this hub
    // 主开发 r15062: A LIVE VIEW LEFT OPEN RECONNECTS FIRST — «stream status» under the conversation's own pairs, before any agent command
    const view = await k.streamPortFor(BST.streamTargetFor({ browserKey: w.key, envPairs: w.pairs })), viewNo = (fake.stateOf(w.nsEph) || {}).browserNo ?? null;
    await k.cdpEndpointFor(w.eph, { fresh: true });                                  // «get cdp-url» under the conversation's own pairs
    R()[w.named].cdpUrl = null; await k.leaseCliOpts(w.named, w.key);                // «get cdp-url» under the named one's launch view
    const answers = answersOf(k, w), agent = await agentRuns(w, OPENS, answers.eph), numbers = numbersOf(w);
    R()[w.eph].state = 'stopped'; const again = await ensure(k, w), atStart = { adopted: !!R()[w.eph].adoptedAt, state: again.browser.state, stamp: R()[w.eph].webmcpOff ?? null };
    if (stop) { await k.stop(w.eph, { why: 'test' }); await k.stop(w.named, { why: 'test' }); }
    const calls = callsSince(c0);
    k.shutdown();
    return { adopted, stamps, first, view: { ok: view.ok, code: view.code || null, no: viewNo }, answers, agent, numbers, atStart, calls, relaunches: fake.relaunches().slice(r0) };
  };
  const mayLaunch = (c) => !/^session info/.test(c.verb);   // the driver returns from every «session …» before any launch (cli/src/main.rs 1515)
  const made = (h, re) => h.calls.filter((c) => re.test(c.verb)).length;
  /** the scene FORMED: both adopted by the boot, the live view's ask answered, both addresses read again, the agent's own command ran, the
   *  start's own adoption met */
  const formed = (h) => h.adopted && h.view.ok === true && made(h, /^stream status/) === 1 && h.agent && h.atStart.adopted && h.atStart.state === 'ready' && made(h, /^get cdp-url/) >= 2 && made(h, /^session info/) >= 3 && made(h, /^open https/) === 1;
  // the red copies: a hub that neither decides nor stamps at a launch (the release's own view of a launch, and the plan's «does not
  // stamp»); 7d90cff92's rule (K45, above); a stamp made at the adoption; the start's adoption with the carry gone; a lookup by the
  // session alone
  const STAMP = ").length) rec.webmcpOff = true;\n    else delete rec.webmcpOff;\n";
  const CARRY = 'if (prevKnown && nowKnown && !rec.notStartedByHub && prev.webmcpOff === true) rec.webmcpOff = true;';
  const Kn = kcopy([[STAMP, ').length) { /* no stamp */ }\n']], 'no-stamp');
  const Ka = kcopy([["rec.state = 'ready'; rec.adoptedAt = now(); recaptureBrowser(rec, 'boot');", "rec.state = 'ready'; rec.webmcpOff = true; rec.adoptedAt = now(); recaptureBrowser(rec, 'boot');"], [CARRY, 'if (prev) rec.webmcpOff = true;']], 'stamps-at-the-adoption');
  const Kc = kcopy([[CARRY, '']], 'no-carry');
  const Kl = kcopy([['browserRecordForCall(ns || (typeof e.AGENT_BROWSER_NAMESPACE === \'string\' && e.AGENT_BROWSER_NAMESPACE) || null, e)', 'browserRecordForCall(ns || null, e)']], 'by-session');
  // ⑤ A BROWSER RUNNING AT THE UPDATE (started without the pair, its record without the stamp)
  const u = await hubStarts(Kn, 'before');
  ok(gateOf(u.numbers === '1,1') && u.launch.every((l) => l.length >= 2) && verdictOf(u.launch.flat().every((c) => c.webmcp === null)) && verdictOf(u.stamps.eph === null && u.stamps.named === null) && verdictOf(!u.answers.eph && !u.answers.named), 'B-4112 ⑤ SETUP and the RED of ⑥ below (a hub that does not stamp at the launch): both browsers started, no call of theirs and no answer carries the pair, no stamp on either record', { launch: u.launch, stamps: u.stamps, answers: u.answers });
  const h1 = await hubNext(K, u, { stop: true });
  ok(gateOf(formed(h1)) && gateOf(made(h1, /^close/) >= 2) && verdictOf(h1.calls.every((c) => c.webmcp === null)) && verdictOf(!h1.answers.eph && !h1.answers.named), `B-4112 ⑤ MUST (r15036): the hub's update over two browsers started WITHOUT the pair — every call of this hub for them (${h1.calls.length}: its boot's reads, their addresses, their close) and both answers go WITHOUT it, the agent's own command too`, { calls: h1.calls, answers: h1.answers });
  ok(gateOf(formed(h1)) && verdictOf(h1.numbers === '1,1') && verdictOf(h1.relaunches.length === 0), 'B-4112 ⑤ MUST: …and each is STILL THE SAME BROWSER after them (its number stands: tabs and typed text with it)', { numbers: h1.numbers, relaunches: h1.relaunches });
  ok(verdictOf(h1.stamps.eph === null && h1.stamps.named === null) && gateOf(h1.atStart.adopted) && verdictOf(h1.atStart.stamp === null), 'B-4112 ⑦ an unstamped record STAYS unstamped over an adoption — the boot\'s, and the start\'s own (a daemon found running)', { stamps: h1.stamps, atStart: h1.atStart });
  const u2 = await hubStarts(Kn, 'before-2');
  const h2 = await hubNext(K45, u2);
  ok(gateOf(u2.numbers === '1,1') && gateOf(h2.adopted) && verdictOf(h2.answers.eph === WM && h2.answers.named === WM) && verdictOf(h2.numbers === '2,2') && verdictOf(h2.relaunches.length === 2), 'B-4112 ⑤ MUST RED (record 4591\'s own rule, 7d90cff92: the verdict of the moment, the record never read): the same update answers the pair and BOTH browsers are closed and started again — the three legs above are red on it', { numbers: h2.numbers, relaunches: h2.relaunches, answers: h2.answers });
  const viewAsk = (h) => h.calls.find((c) => /^stream status/.test(c.verb)) || {};
  ok(gateOf(formed(h1)) && verdictOf(viewAsk(h1).webmcp === null && h1.view.no === 1), 'B-4112 ⑤ MUST (主开发 r15062): a LIVE VIEW left open that reconnects after the update — its «stream status» for the conversation\'s own browser, before any agent command — goes without the pair, and the browser it shows is the same one', { view: h1.view, ask: viewAsk(h1) });
  ok(gateOf(h2.view.ok === true) && verdictOf(viewAsk(h2).webmcp === '1' && h2.view.no === 2) && verdictOf(/^stream status/.test((h2.relaunches[0] || {}).verb || '')), 'B-4112 ⑤ MUST RED (7d90cff92\'s rule): the view\'s ask ALONE closes the conversation\'s browser and starts it again, with no agent command yet — the leg above is red on it', { view: h2.view, ask: viewAsk(h2), relaunches: h2.relaunches });
  const h3 = await hubNext(Ka, u2, { stop: true });
  ok(gateOf(h3.adopted) && verdictOf(h3.stamps.eph === true && h3.stamps.named === true) && verdictOf(h3.atStart.stamp === true) && verdictOf(h3.calls.some((c) => c.webmcp === '1')), 'B-4112 ⑦ RED (a copy that stamps at the adoption): a browser started without the pair is given it — the leg above is red on it', { stamps: h3.stamps, atStart: h3.atStart });
  // ⑥ A NEW LAUNCH stamps, and everything of that browser's life carries what it was launched with — this hub's life and the next one's
  const n = await hubStarts(K, 'new');
  ok(gateOf(n.numbers === '1,1') && verdictOf(n.stamps.eph === true && n.stamps.named === true) && n.launch.every((l) => l.length >= 2) && verdictOf(n.launch.flat().every((c) => c.webmcp === '1')) && verdictOf(n.answers.eph === WM && n.answers.named === WM), `B-4112 ⑥ a NEW launch stamps its record on both roads (a conversation's own browser, a named profile) and from the launch on every call (${n.launch.flat().length}) and both answers carry the pair — red: ⑤'s hub that does not stamp`, { stamps: n.stamps, launch: n.launch, answers: n.answers });
  const landed = (d) => d.state === 'starting' && d.stamp === true;
  const c4 = await countRuleFs(() => hubNext(K, n)), h4 = c4.out;
  ok(verdictOf(landed(n.disk.eph) && landed(n.disk.named)) && gateOf(h4.adopted) && verdictOf(h4.first.eph === WM && h4.first.named === WM) && gateOf(u.disk.eph.state === 'starting' && u.disk.named.state === 'starting') && verdictOf(u.disk.eph.stamp === null && u.disk.named.stamp === null), 'B-4112 ⑥ (主开发 r15053) a hub restart between the stamp and the first command: the stamp is ON DISK while the browser\'s launch is still in flight, on both roads, and the next hub\'s first answers — read back from disk, before any command — are the same (red: ⑤\'s hub that does not stamp has none there)', { disk: n.disk, first: h4.first, unstamped: u.disk });
  ok(gateOf(formed(h4)) && verdictOf(h4.stamps.eph === true && h4.stamps.named === true) && verdictOf(h4.atStart.stamp === true) && gateOf(h4.calls.filter(mayLaunch).length >= 4) && verdictOf(h4.calls.filter(mayLaunch).every((c) => c.webmcp === '1')) && verdictOf(h4.answers.eph === WM && h4.answers.named === WM) && verdictOf(h4.numbers === '1,1' && h4.relaunches.length === 0), `B-4112 ⑦ a stamped record STAYS stamped over a hub restart (the boot's adoption and the start's own): every call that can start a browser (${h4.calls.filter(mayLaunch).length} of ${h4.calls.length}; a session info never does) and both answers of the next hub carry the pair, and both browsers are still the same`, h4);
  ok(gateOf(h4.calls.length >= 5) && verdictOf(c4.byRule === 0 && c4.byLaunch === 0), `B-4112 round 378 over the next hub's life too: its calls and answers made ZERO entries of the file system by the rule (of ${c4.all}), and with no launch in it the launch's part made none`, { byRule: c4.byRule, byLaunch: c4.byLaunch, all: c4.all });
  // ⑧ TWO BROWSERS OF ONE CONVERSATION, each answered by its own stamp: an attachment's pairs name the conversation's own session, so
  // only the namespace tells them apart (in memory: the stamp of one taken off, then of the other)
  const twoOf = (Kmod) => { const k = wKeeper(Kmod, n.data, n.key); k.list(); const R = k._reg().browsers, o = {}; R[n.eph].webmcpOff = true; delete R[n.named].webmcpOff; o.ephOnly = answersOf(k, n); delete R[n.eph].webmcpOff; R[n.named].webmcpOff = true; o.namedOnly = answersOf(k, n); R[n.eph].webmcpOff = true; k.shutdown(); return o; };
  const t1 = twoOf(K), t2 = twoOf(Kl);
  ok(verdictOf(t1.ephOnly.eph === WM && !t1.ephOnly.named) && verdictOf(!t1.namedOnly.eph && t1.namedOnly.named === WM), 'B-4112 ⑧ two browsers of ONE conversation, one launched with the pair and one without: each answer follows its OWN browser\'s stamp, either way round', t1);
  ok(verdictOf(t2.ephOnly.named === WM && !t2.namedOnly.named), 'B-4112 ⑧ RED (a copy that finds the record by the session alone): the named browser is answered with the stamp of the conversation\'s own, both ways round — the leg above is red on it', t2);
  const h5 = await hubNext(Kc, n, { stop: true });
  ok(gateOf(formed(h5)) && verdictOf(h5.stamps.eph === true && h5.atStart.stamp === null), 'B-4112 ⑦ RED (a copy whose start does not carry the stamp over its adoption): the browser launched with the pair loses it — ⑦ above is red on it', { stamps: h5.stamps, atStart: h5.atStart });
  // ⑦ THE STAMP GOES WITH THE PROCESS IT WAS WRITTEN FOR (the first reader's find): the browser this hub launched with the pair ended, and
  // the driver called bare under the session's pairs (no answer of ours, so no pair) started another. BEFORE THE KEEPER LOOKS (no tick in
  // these scenes) a page watch that lost its browser asks for the address again; then the conversation's next command: `refused` false =
  // the start finds that one running and adopts it; true = its «is one running?» is not answered, and it launches over it. `stopped` = the
  // hub's own Stop ended the first one: its record says so already (no mark of a gone process is met, no watch is left)
  const replaced = async (Kmod, tag, refused = false, stopped = false) => {
    const key = wKey(), data = 'data-w-' + tag, env = await wPairs(data, key), k = wKeeper(Kmod, data, key), w = { key, pairs: env.pairs, variant: env.variant }, ns = 'vs-' + key;
    const standing = () => { const s = fake.stateOf(ns) || {}; return { pid: s.pid ?? null, no: s.browserNo ?? null, off: s.webmcpOff ?? null }; };
    try {
      const id = (await ensure(k, w)).profile.id, rec = () => k._reg().browsers[id];
      const first = { ...standing(), recorded: rec().pid, stamp: rec().webmcpOff ?? null }, r0 = fake.relaunches().length;
      const ended = stopped ? (await k.stop(id, { why: 'test' })).state === 'stopped' : await agentRuns(w, ['close', '--all', '--json']), began = await agentRuns(w, OPENS), theirs = standing();
      const watch = stopped ? { ok: true } : await k.cdpEndpointFor(id, { fresh: true }), watched = standing();   // «get cdp-url» under the conversation's own pairs
      if (refused) fs.writeFileSync(path.join(ROOT, 'ab-state', 'info-refused-' + ns), '1');
      const again = await ensure(k, w), at = { state: again.browser.state, pid: rec().pid, adopted: !!rec().adoptedAt, stamp: rec().webmcpOff ?? null };
      const answer = k.webmcpPairsForAnswer({ pairs: w.pairs }).join(), next = await agentRuns(w, OPENS, answer);
      const out = { first, ended, began, theirs, watch: watch.ok === true, watched, at, answer, next, last: standing(), relaunches: fake.relaunches().slice(r0) };
      await k.stop(id, { why: 'test' });
      return out;
    } finally { k.shutdown(); }
  };
  /** the scene FORMED: launched with the pair and stamped, ended, another one started without the pair, and the record now names that one */
  const swapped = (r, adopted) => r.first.no === 1 && r.first.off === true && r.first.stamp === true && r.first.recorded === r.first.pid && r.ended && r.began && r.theirs.no === 1 && r.theirs.off === false && r.theirs.pid !== r.first.pid && r.watch && r.at.state === 'ready' && r.at.pid === r.theirs.pid && r.at.adopted === adopted && r.next;
  const same = (r) => r.watched.no === 1 && r.at.stamp === null && r.answer === '' && r.last.no === 1 && r.last.pid === r.theirs.pid && r.relaunches.length === 0;
  const lost = (r) => r.at.stamp === true && r.last.no === 2 && r.relaunches.length === 1;
  // the marks of a gone process (a conversation's, a named profile's, the boot's) leaving the stamp on; the start's carry with no proof; both
  const MARKS = [["    delete rec.webmcpOff;   // row B-4112 (主开发 r15094): the launch's stamp goes with its process", '    //'], ["    delete rec.webmcpOff;   // row B-4112 (主开发 r15094): …a named profile's too", '    //'], ["if (daemonGone(rec)) { delete rec.webmcpOff; reapOrphan(rec, 'boot'); }", "if (daemonGone(rec)) { reapOrphan(rec, 'boot'); }"]];
  const UNPROVEN = [CARRY, 'if (prev && prev.webmcpOff === true) rec.webmcpOff = true;'];
  const Kg = kcopy(MARKS, 'marked-gone-still-stamped'), Kp = kcopy([UNPROVEN], 'carried-with-no-proof'), Kq = kcopy([...MARKS, UNPROVEN], 'carried-with-the-record');
  const Ku = kcopy([['        if (!(info && info.ok)) delete rec.webmcpOff;', '       ']], 'unanswered-taken-for-none');
  const Kd = kcopy([[' && (r.pid == null || numberStands(r.pid)));', ');']], 'a-gone-process-still-stamps');
  const s1 = await replaced(K, 'swap'), s2 = await replaced(Kq, 'swap-red'), s3= await replaced(K, 'unread', true), s4 = await replaced(Ku, 'unread-red', true);
  ok(gateOf(swapped(s1, true)) && verdictOf(same(s1)), 'B-4112 ⑦ MUST: a browser started without the pair in the place of one this hub launched with it, found by the conversation\'s next command: adopted WITHOUT the stamp — no pair in the answer, the SAME browser after the command', s1);
  ok(gateOf(swapped(s2, true)) && verdictOf(lost(s2)), 'B-4112 ⑦ MUST RED (the stamp carried with the record, as this cure\'s first form fd8fd25ac did): that browser is closed and started again — the leg above is red on it', s2);
  ok(gateOf(swapped(s3, false)) && verdictOf(same(s3)), 'B-4112 ⑦ MUST: …and where the start\'s «is one running?» was not answered, so it launches: without the pair, the SAME browser', s3);
  ok(gateOf(swapped(s4, false)) && verdictOf(lost(s4)), 'B-4112 ⑦ MUST RED (not answered taken for none running): the launch itself closes that browser and starts it again — the leg above is red on it', s4);
  const s5 = await replaced(Kd, 'watch-red');
  ok(gateOf(swapped(s5, true)) && verdictOf(s5.watched.no === 2 && /^get cdp-url/.test((s5.relaunches[0] || {}).verb || '')), 'B-4112 ⑦ MUST RED (a record whose process is gone still lends its stamp): the page watch\'s ask ALONE, before the keeper looks again, closes the browser that took its place — both MUST legs above are red on it', s5);
  const s6 = await replaced(K, 'stopped', false, true), s7 = await replaced(Kp, 'stopped-red', false, true);
  ok(gateOf(swapped(s6, true)) && verdictOf(same(s6)), 'B-4112 ⑦ MUST: …and where the hub\'s own Stop ended the first one (its record stopped, never marked gone): the start\'s adoption asks for the same number and start — no stamp, the SAME browser after the command', s6);
  ok(gateOf(swapped(s7, true)) && verdictOf(lost(s7)), 'B-4112 ⑦ MUST RED (the start\'s carry with no proof of the process): that browser is closed and started again — the leg above is red on it', s7);
  // 主开发 r15094: A RECORD MARKED GONE HAS NO STAMP. Its number may be ANOTHER PROCESS's by then and signal 0 says that one stands — here
  // the number is this suite's own process, the recorded start the browser's. `road`: the boot finds it so, or a live view that asks
  const recycled = async (Kmod, tag, road) => {
    const w = await hubStarts(Kmod, tag), k = wKeeper(Kmod, w.data, w.key), ids = [w.eph, w.named], R = () => k._reg().browsers;
    k.list();   // its store read (what the hub before it still owed the file lands first), nothing judged yet
    const pids = ids.map((id) => R()[id].pid), others = () => { for (const id of ids) R()[id].pid = process.pid; };
    try {
      if (road === 'boot') others();
      await k.boot();
      const adopted = ids.map((id) => R()[id].state).join();
      if (road === 'view') { others(); await k.streamPortFor(BST.streamTargetFor({ browserKey: w.key, envPairs: w.pairs })); await k.streamPortFor({ ok: true, kind: 'profile', profileId: w.named, ns: w.nsNamed, sessionName: `vs-${w.key}` }); }
      return { launched: w.stamps, adopted, states: ids.map((id) => R()[id].state).join(), stamps: stampsOf(k, w), answers: answersOf(k, w) };
    } finally {
      ids.forEach((id, i) => Object.assign(R()[id], { pid: pids[i], state: 'ready' }));   // each its own number again, for the Stop that ends it
      for (const id of ids) await k.stop(id, { why: 'test' }).catch(() => {});
      k.shutdown();
    }
  };
  const goneMet = (r, road) => r.launched.eph === true && r.launched.named === true && r.adopted === (road === 'boot' ? 'stopped,stopped' : 'ready,ready') && r.states === 'stopped,stopped';
  for (const road of ['boot', 'view']) {
    const g = await recycled(K, `gone-${road}`, road), r = await recycled(Kg, `gone-${road}-red`, road), at = road === 'boot' ? 'the hub\'s boot' : 'a live view\'s ask';
    ok(gateOf(goneMet(g, road)) && verdictOf(g.stamps.eph === null && g.stamps.named === null) && verdictOf(!g.answers.eph && !g.answers.named), `B-4112 ⑦ (主开发 r15094) a record ${at} marks gone, its number another process's now — a conversation's and a named profile's: the stamp is off with its process, no answer carries the pair`, g);
    ok(gateOf(goneMet(r, road)) && verdictOf(r.stamps.eph === true && r.stamps.named === true) && verdictOf(r.answers.eph === WM && r.answers.named === WM), `B-4112 ⑦ RED (${at}, the marks leaving the stamp on): both answers carry the pair of a browser that is gone — the leg above is red on it`, r);
  }
  // ⑨ THE PERSON NAMES THE FEATURE WHILE THE BROWSER RUNS: its calls keep the launch's value; their word decides at the next launch
  const midLife = async (Kmod, tag) => {
    const key = wKey(), k = wKeeper(Kmod, 'data-w-' + tag, key), id = k.createProfile({ label: 'WebMCP ' + tag }, { owner: { kind: 'instance', id: null } }).id;
    const ask = async () => { const c0 = fake.calls().length, rec = k._reg().browsers[id]; rec.cdpUrl = null; await k.leaseCliOpts(id, key); return { carried: callsSince(c0).map((c) => c.webmcp ?? 'none').join(), answer: k.webmcpPairsForAnswer({ pairs: [`AGENT_BROWSER_SESSION=vs-${key}`, `AGENT_BROWSER_NAMESPACE=${rec.ns}`] }).join(), no: (fake.stateOf(rec.ns) || {}).browserNo, off: (fake.stateOf(rec.ns) || {}).webmcpOff }; };
    try {
      await k.start(id, { why: 'test' });
      const before = await ask(); personSays(THEIRS); const after = await ask();
      await k.stop(id, { why: 'test' }); await k.start(id, { why: 'test' });
      const next = await ask(), stamp = k._reg().browsers[id].webmcpOff ?? null;
      await k.stop(id, { why: 'test' });
      return { before, after, next, stamp };
    } finally { personSays(PLAIN); k.shutdown(); }
  };
  const m1 = await midLife(K, 'mid');
  ok(gateOf(m1.before.carried === '1' && m1.before.answer === WM && m1.before.off === true) && verdictOf(m1.after.carried === '1' && m1.after.answer === WM && m1.after.no === 1), 'B-4112 ⑨ a browser launched WITH the pair, then the person\'s config names the feature while it runs: its calls and its answer keep the launch\'s value, the same browser', m1);
  ok(verdictOf(m1.stamp === null && m1.next.carried === 'none' && m1.next.answer === '' && m1.next.off === false), 'B-4112 ⑨ …and at its NEXT launch their word decides: launched without the pair, no stamp, no call and no answer carries it', m1);
  const m2 = await midLife(K45, 'mid-old');
  ok(gateOf(m2.before.carried === '1') && verdictOf(m2.after.carried === 'none' && m2.after.answer === ''), 'B-4112 ⑨ RED (record 4591\'s own rule): the pair is dropped in the middle of the browser\'s life — the leg above is red on it', m2);
  // ⑩ round 379, AT THE LAUNCH: A SPAWN FILE NOBODY OF THIS HUB LIFE COMPOSED (a conversation from before a restart). Its own word is read
  // once, there; a file that cannot be read leaves the person's own verdict, seeded once; a verdict not known WITHHOLDS the pair
  const unkept = async (Kmod, tag, spawn, person) => {
    const key = wKey(), data = 'data-w-' + tag, env = await wPairs(data, key), file = path.join(ROOT, `spawn-of-an-earlier-hub-${tag}.json`);
    fs.writeFileSync(file, typeof spawn === 'string' ? spawn : JSON.stringify(spawn));
    const w = { key, variant: env.variant, pairs: [...env.pairs.filter((x) => !x.startsWith('AGENT_BROWSER_CONFIG=')), `AGENT_BROWSER_CONFIG=${file}`] };
    personSays(person);
    const k = wKeeper(Kmod, data, key);
    try {
      const c = await countRuleFs(() => ensure(k, w)), id = c.out.profile.id;
      const r = { stamp: k._reg().browsers[id].webmcpOff ?? null, answer: k.webmcpPairsForAnswer({ pairs: w.pairs }).join(), off: (fake.stateOf('vs-' + key) || {}).webmcpOff, byLaunch: c.byLaunch, byRule: c.byRule };
      await k.stop(id, { why: 'test' });
      return r;
    } finally { personSays(PLAIN); k.shutdown(); }
  };
  const ONCE = "    if (typeof config === 'string' && config.startsWith('/') && !webmcpNamedAt.has(config)) {\n";
  const SEED = "    if (personWebmcp === null && !personSeeded) { personSeeded = true; try { userConfigRead(); } catch { /* it stays unknown: withheld */ } }\n    return personWebmcp || WEBMCP_UNKNOWN;\n";
  const Kf = kcopy([[ONCE, '    if (false) {\n']], 'spawn-file-unread'), Ks = kcopy([[SEED, '    return personWebmcp || WEBMCP_NONE;\n']], 'no-seed-4ab0b71e8');
  const withheld = (r) => r.stamp === null && r.answer === '' && r.off === false, given = (r) => r.stamp === true && r.answer === WM && r.off === true;
  const f1 = await unkept(K, 'unkept', THEIRS, PLAIN), f2 = await unkept(Kf, 'unkept-red', THEIRS, PLAIN);
  ok(verdictOf(withheld(f1)) && gateOf(f1.byLaunch === 1 && f1.byRule === 0), 'B-4112 ⑩ a spawn file of an earlier hub life that names the feature (nobody of this life composed it): read ONCE, at the launch ⇒ NO pair', f1);
  ok(verdictOf(given(f2)), 'B-4112 ⑩ RED (the launch does not read it): the pair is set over the word the browser is launched with', f2);
  const f3 = await unkept(K, 'torn', '{ torn', THEIRS), f4 = await unkept(Ks, 'torn-red', '{ torn', THEIRS);
  ok(verdictOf(withheld(f3)) && gateOf(f3.byRule === 0), 'B-4112 ⑩ (round 379) a spawn file that cannot be read, the person\'s config naming the feature: their verdict (seeded through the keeper\'s own read) ⇒ NO pair', f3);
  ok(verdictOf(given(f4)), 'B-4112 ⑩ RED (the code at 4ab0b71e8 — no seed, an unknown verdict read as none): the pair is set OVER the person\'s own value', f4);
  const f5 = await unkept(K, 'both-torn', '{ torn', '{ torn');
  ok(verdictOf(withheld(f5)), 'B-4112 ⑩ (round 379) the person\'s config does not parse either (a verdict NOT KNOWN) ⇒ the pair WITHHELD — the safe side, never set', f5);
  }   // HUB_LIVES
  for (const r of copiesCensus(MW.files, MW.dir, REPO, { label: 'B-4112 CONTROL: ', minCopies: HUB_LIVES ? 14 : 3 })) ok(verdictOf(r.pass), r.name, r.detail);
}
// round 379 (b): THE ONE FOLD at route level — no answer of /resolve or of a job carries a raw driverEnv field, and a same-key pair is
// never laid over; every answer that spreads envBasis goes through it (the route's own lines, read)
{
  const RB = require('../src/routes/browser.js');
  const F = RB.foldDriverEnv;
  const a1 = F({ ok: true, env: ['AGENT_BROWSER_SESSION=s'], spawnEnv: ['AGENT_BROWSER_SESSION=s'], driverEnv: ['AGENT_BROWSER_NO_WEBMCP=1'] });
  const a2 = F({ ok: true, env: ['AGENT_BROWSER_NO_WEBMCP=0'], driverEnv: ['AGENT_BROWSER_NO_WEBMCP=1'] });
  const a3 = F({ ok: true, kind: 'attachment', driverEnv: ['AGENT_BROWSER_NO_WEBMCP=1'] });
  ok(typeof F === 'function' && !('driverEnv' in a1) && a1.env.join() === 'AGENT_BROWSER_SESSION=s,AGENT_BROWSER_NO_WEBMCP=1' && a1.spawnEnv.join() === 'AGENT_BROWSER_SESSION=s' && verdictOf(a2.env.join() === 'AGENT_BROWSER_NO_WEBMCP=0' && !('driverEnv' in a2)) && verdictOf(!('driverEnv' in a3) && !('env' in a3)), 'B-4112 (b) the ONE fold: the pair joins env once and never spawnEnv; a same-key pair already in env is never laid over; an answer with no env array loses the raw field and gains nothing', { a1, a2, a3 });
  const rsrc = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8').split('\n');
  const spreads = rsrc.map((l, i) => ({ l, n: i + 1 })).filter((x) => /\benvBasis\(f\b/.test(x.l) && !/^function envBasis/.test(x.l));
  const unfolded = spreads.filter((x) => !/^\s*(return )?send\(\{/.test(x.l) && !/foldDriverEnv\(\{/.test(x.l)).map((x) => `${x.n}: ${x.l.trim().slice(0, 90)}`);
  ok(spreads.length >= 5 && verdictOf(unfolded.length === 0), `B-4112 (b) every answer that spreads envBasis (${spreads.length} in src/routes/browser.js — an agent's /resolve and a job's) is sent through the fold (send, or foldDriverEnv) — none raw`, unfolded);
}
// round 379 (c): the kept verdicts made OUTSIDE the keeper — browser-env's spawn file and a helper's copy
{
  const KC = 'bk-00000c41';
  const { be } = mkEnv({}, { args: '--no-sandbox', noWebmcp: false });
  const r = await be.envFor({ browserKey: KC });
  const vS = r.configPath ? K.webmcpVerdictAt(r.configPath) : null;
  const ch = await be.childConfigFor(KC + '.1');
  const vC = ch && ch.path ? K.webmcpVerdictAt(ch.path) : null;
  ok(gateOf(!!r.configPath) && verdictOf(!!vS && vS.keys.includes('noWebmcp')) && gateOf(!!(ch && ch.path)) && verdictOf(!!vC && vC.keys.includes('noWebmcp')), 'B-4112 (c) browser-env keeps the verdict beside its SPAWN FILE (the person\'s key naming the feature) and beside a HELPER\'s copy (its parent\'s verdict carried) — the rule reads them by path, never the file', { spawn: vS, child: vC });
  const { be: be2 } = mkEnv({}, { args: '--no-sandbox' });
  const r2 = await be2.envFor({ browserKey: 'bk-00000c42' });
  const v2 = r2.configPath ? K.webmcpVerdictAt(r2.configPath) : null;
  ok(gateOf(!!v2) && verdictOf(v2.keys.length === 0 && v2.switches.length === 0 && Object.keys(K.webmcpPairsFor({ named: v2 })).length === 1), 'B-4112 (c) …and a spawn file whose person names nothing keeps «none named» — the pair', v2);
}
console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass}${fail ? ` passed, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
