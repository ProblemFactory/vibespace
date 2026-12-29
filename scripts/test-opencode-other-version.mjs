#!/usr/bin/env node
// OPENCODE 2 AND THE BACKGROUND SERVICE (主开发 r19496): `opencode serve` of version 2 is another program, so it is asked its version and never started as the service: no crash, no «starting…», no park. One sentence says so, in the page's language, at the card,
// at the list, and at every act that needs the service.
//   ① the number and the sentence, PURE  ② the REAL locator over a stand-in program  ③ the facts behind it: the list, an opening, a fork, a roll-back, the rules  ④ the plugin and its row  ⑤ the card, the offer and the list of the page  ⑥ the helper over ssh  ⑦ the routes
// A stand-in program of this suite's own; no real `opencode`, no network but the loopback. A red copy a rule.
// Run: node scripts/test-opencode-other-version.mjs
import { anchored, scratch } from './scratch.mjs';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const REL = 'src/opencode-serve.js', REAL = require('../' + REL), SRC = read(REL), M = mutantCopies('oc-other-version', REPO), redOf = (tag, from, to) => M.load(REL, anchored(SRC, from, to, tag), tag);
const ROOT = scratch('oc-other-version'); fs.mkdirSync(ROOT, { recursive: true });
const J = JSON.stringify, same = (a, b) => J(a) === J(b), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (is, ms = 8000) => { for (const by = Date.now() + ms; Date.now() < by;) { const v = await is(); if (v) return v; await sleep(15); } return null; };
const SAYS = 'This is OpenCode 2.7.0. VibeSpace cannot list, open or fork its stopped conversations yet. New chats and terminals work.', KEY = SAYS.replace('2.7.0', '{version}'), I18N = { key: KEY, params: { version: '2.7.0' } };

// the program: `starts` gets a line each time it is started as a service. Version 1 serves; version 2 ends at once, as the real one does on a flag of version 1
const put = (file, line) => { fs.writeFileSync(file, `#!/usr/bin/env node
const fs = require('fs'), D = process.env.OC_DIR, SAYS = ${J(line)};
if (process.argv[2] === '--version') { fs.appendFileSync(D + '/asked', '.'); if (SAYS === null) process.exit(3); console.log(SAYS); process.exit(0); }
fs.appendFileSync(D + '/starts', process.argv.slice(2).join(' ') + '\\n');
if (/ ?v?2\\./.test(SAYS || '')) { console.error('Invalid value for flag --log-level'); process.exit(1); }
require('http').createServer((q, r) => { const p = q.url.split('?')[0], say = (o, s = 200) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (p === '/global/health') return say({ healthy: true, version: '1.19.6' }); if (p === '/doc') return say({ paths: {} }); if (p === '/session') return say([]); if (p === '/project') return say([]); say({}); }).listen(Number(process.argv[process.argv.indexOf('--port') + 1]), '127.0.0.1');
setInterval(() => { if (!fs.existsSync(D)) process.exit(0); }, 100);
`, { mode: 0o755 }); };
const execImpl = (cmd, args, o, cb) => { try { fs.mkdirSync(path.join(o.cwd, '.git'), { recursive: true }); fs.writeFileSync(path.join(o.cwd, '.git', 'HEAD'), 'ref: refs/heads/main\n'); cb(null, '', ''); } catch (e) { cb(e); } };
let nth = 0;
const world = (line, { mod = REAL, on = true } = {}) => {
  const d = path.join(ROOT, `w${++nth}`), file = path.join(d, 'opencode'), text = (f) => { try { return fs.readFileSync(path.join(d, f), 'utf8'); } catch { return ''; } }; fs.mkdirSync(path.join(d, 'data'), { recursive: true }); put(file, line);
  const env = { PATH: process.env.PATH, HOME: d, OC_DIR: d }, w = { d, on, env, file, logs: [], said: [], starts: () => text('starts').split('\n').filter(Boolean), asked: () => text('asked').length }, log = (l) => w.logs.push(String(l));
  w.loc = mod.createServeLocator({ dataDir: path.join(d, 'data'), command: file, env: () => env, autostart: () => w.on, versionOf: (cmd) => mod.versionLineThere(cmd, env), execImpl, guardSampleMs: 0, backoffBaseMs: 10, maxCrashes: 2, bootTimeoutMs: 6000, killWaitMs: 3000, onState: (s) => w.said.push(s), log: { log, warn: log, error: log } });
  w.facts = mod.createFacts(w.loc, { log: { log, warn: log, error: log } }); return w;
};

console.log('① the number and the sentence');
ok(same(['opencode v2.7.0', '2.0.0', 'v10.1.2-beta.1', '3.0.1'].map(REAL.otherVersion), ['2.7.0', '2.0.0', '10.1.2', '3.0.1']) && same(['1.19.6', 'opencode 1.99.0', 'v1.0.0', '', null, 'local', '0.0.0-dev'].map(REAL.otherVersion), [null, null, null, null, null, null, null]), 'from version 2 on it is another one, wherever the number stands; an older one, and one that names none, is not');
ok(REAL.OTHER_VERSION_WORDS === KEY && same(REAL.otherVersionIn(SAYS), I18N) && same(REAL.otherVersionIn(`Error: ${SAYS}`), I18N) && REAL.otherVersionIn('OpenCode is not installed') === null && REAL.otherVersionIn(KEY) === null && REAL.otherVersionIn(null) === null, 'the sentence is read off a text again, which is all that a paired machine hands on; no other text is taken for it');

console.log('② the service');
{
  const w = world('opencode v2.7.0'), got = await w.loc.ensure(), s = w.loc.state(); await w.loc.ensure(); const again = w.loc.state();
  const BLIND = redOf('unasked', 'const other = await lookVersion(); if (other || cancelled(epoch)) return null;', '');
  const r = world('opencode v2.7.0', { mod: BLIND }); await r.loc.ensure(); await until(() => r.loc.state().parked); const rs = r.loc.state();
  ok(got === null && w.starts().length === 0 && s.otherVersion === '2.7.0' && !s.parked && s.crashes === 0 && s.lastError === null && again.crashes === 0 && w.said.some((x) => x.otherVersion === '2.7.0') && r.starts().length === 2 && rs.parkedKind === 'crash', 'a program of version 2 is never started: no crash, no park, and whoever listens is told its version (RED, its version not asked: started twice, then parked after its crashes)', { s, starts: w.starts(), red: { starts: r.starts().length, kind: rs.parkedKind } });
  put(w.file, '1.19.6'); const c = await w.loc.ensure(), up = w.loc.state(); put(w.file, 'opencode v2.7.0'); await w.loc.lookVersion(); const kept = await w.loc.ensure(), on = w.loc.state();
  ok(!!c && up.ready && up.otherVersion === null && w.starts().length === 1 && kept === c && on.ready && on.otherVersion === '2.7.0', 'version 1 put there later is met by the next step and serves; one of version 1 that runs is gone on with when the program becomes another one', { up: [up.ready, up.otherVersion], on: [on.ready, on.otherVersion], starts: w.starts().length });
  const pid = on.pid; w.loc.stop({ killRecorded: true }); await until(() => { try { process.kill(pid, 0); return false; } catch { return true; } });
  const n = world(null), nc = await n.loc.ensure(), ns = n.loc.state(); ok(!!nc && ns.ready && ns.otherVersion === null, 'a program that does not say its version is tried as ever', { ns: ns.ready }); n.loc.stop({ killRecorded: true }); await until(() => !n.loc.state().ready);
  const off = world('opencode v2.7.0', { on: false }); await off.loc.ensure(); const before = [off.asked(), off.loc.state().otherVersion]; await off.loc.lookVersion(); ok(same(before, [0, null]) && off.loc.state().otherVersion === '2.7.0' && off.starts().length === 0, 'with the service off nobody asks the program, until somebody would offer the service', { before });
}

console.log('③ the acts that need it');
{
  const w = world('opencode v2.7.0'); await w.loc.ensure();
  const no = async (f) => { try { await f(); return 'no refusal'; } catch (e) { return [e.message, e.code, e.i18n]; } }, F = w.facts, each = await Promise.all([() => F.readConversation('ses_1'), () => F.forkSession('ses_1', {}), () => F.revertTo('ses_1', { messageID: 'm1' }), () => F.unrevert('ses_1', {}), () => F.readConfig({})].map(no));
  ok(same(await F.discover({}), []) && each.every((x) => same(x, [SAYS, 'unavailable', I18N])), 'the list is empty; an opening, a fork, a roll-back, its undoing and the rules are refused in the one sentence, with the page\'s key', each.find((x) => !same(x, [SAYS, 'unavailable', I18N])));
  ok(F.reasonUnavailable() === SAYS, 'the reason of all of them is that sentence, whether or not the service is on', F.reasonUnavailable()); w.on = false; ok(F.reasonUnavailable() === SAYS, '…so nobody is told to turn it on', F.reasonUnavailable());
  const CE = require('../src/server/cli-env.js');
  ok(CE.storeFailureReason({ store: { serveState: () => ({ parked: true, parkedKind: 'crash', otherVersion: '2.7.0' }), unavailableReason: () => SAYS } }) === null && CE.storeFailureReason({ store: { serveState: () => ({ parked: true, parkedKind: 'crash' }), unavailableReason: () => 'parked' } }) === 'parked', 'that is no broken store: no error on every page (a real park still is)');
}

console.log('④ the plugin');
{
  const P = require('../src/plugins/opencode-serve.js'), w = world('opencode v2.7.0'), rec = { enabled: true, desiredUp: true }; let told = 0;
  const v = P.create({ opts: { opencodeServe: { facts: () => w.facts, serveEnvOverride: () => null } }, peek: () => rec, rec: () => rec, save() { }, notify() { told++; } });
  await w.loc.ensure(); const on = v.status(); rec.enabled = rec.desiredUp = w.on = false; const off = await v.statusAsync();
  ok(on.starting === false && on.otherVersion === '2.7.0' && on.reason === SAYS && !on.parked && off.otherVersion === '2.7.0' && w.starts().length === 0, 'its status names the version and says neither «starting» nor «parked»; asked anew by a person it looks first, and starts nothing', { on, off: off.otherVersion });
  const PM = require('../src/plugins.js'), row = Object.values(PM).find((x) => typeof x === 'function' && x.prototype && typeof x.prototype._serviceRow === 'function').prototype._serviceRow.call({ _hold: { held: () => false } }, { id: 'opencode-serve', label: 'L', description: 'D' }, {}, on);
  ok(row.otherVersion === '2.7.0' && row.starting === false && row.enabled === true, 'the short row that every page is handed has it too', row);
}

console.log('⑤ the page');
const UI = read('src/lib/plugins-ui.js'), SB = read('src/lib/sidebar.js'), t = (k, p = {}) => k.replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m)), el = (tag) => { const kids = []; return { tag, kids, append: (...a) => kids.push(...a), appendChild: (a) => kids.push(a), setAttribute() { }, style: {}, dataset: {} }; }, doc = { createElement: el };
const cut = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a + 1); if (a < 0 || b < 0) throw new Error('not found: ' + from.slice(0, 40)); return text.slice(a, b); };
{
  const words = cut(UI, 'export const otherVersionWords = ', '\nfunction serveRecordWords').replace('export ', ''), body = cut(UI, "          chip = !p.installed ? t('the opencode CLI is not installed')", '\n        } else {\n          // relay (frp)');
  const card = (p) => new Function('t', 'p', 'running', 'document', 'serveRecordWords', 'act', 'api', 'UI_ICONS', `${words}\nlet chip, tone, chipTitle, fact, swDisabled, onSwitch;\n${body}\nreturn { chip, tone, title: chipTitle, fact: fact && fact.textContent, held: swDisabled };`)(t, p, !!p.running, doc, () => '', () => { }, () => { }, {});
  const base = { installed: true, enabled: true, envForced: null }, on = card({ ...base, otherVersion: '2.7.0' }), off = card({ ...base, enabled: false, otherVersion: '2.7.0' }), one = card({ ...base, starting: true }), run = card({ ...base, running: true, port: 5 });
  ok(on.chip === 'no support for OpenCode 2.7.0 yet' && on.tone === 'warn' && on.fact === SAYS && on.title === SAYS && !on.held && off.held === true && off.fact === SAYS, 'the card names the version, with the sentence below it; a switch that is on can be turned off, and nobody can turn it on for nothing', { on, off });
  ok(one.chip === 'starting…' && !one.fact && !one.held && run.chip === 'running on 127.0.0.1:5' && run.tone === 'ok', 'with version 1 the card is what it was', { one, run });
  const offerOf = async (st, o) => { const toasts = [], asked = []; const self = { _harnessServiceState: async () => st, _harnessServiceDialog: async () => { asked.push(1); return false; }, enableHarnessService: async () => true }; const f = new Function('t', 'BACKEND_META', 'showToast', 'pluginsHeldWords', 'pluginsDoor', 'fetchJson', `${words}\nreturn { ${cut(UI, 'async _offerHarnessService(backend, {', '\n  /** Enable + start the service')} }`)(t, { opencode: { label: 'OpenCode', servicePlugin: 'opencode-serve' } }, (x) => toasts.push(x), () => '', () => null, async () => ({}));
    const r = await f._offerHarnessService.call(self, 'opencode', o); return [r, toasts, asked.length]; };
  const two = { installed: true, enabled: false, prompted: false, envForced: null, otherVersion: '2.7.0' }, { otherVersion: _v, ...oneOf } = two; void _v;
  ok(same(await offerOf(two, {}), [false, [], 0]) && same(await offerOf(two, { needsService: true }), [false, [SAYS], 0]) && same(await offerOf({ ...two, enabled: true }, { needsService: true }), [false, [SAYS], 0]) && (await offerOf(oneOf, {}))[2] === 1, 'the service is not offered to somebody who has version 2; an act that needs it says the sentence; with version 1 it is offered as ever');
  const rows = (svc) => { const listEl = el('div'); new Function('BACKEND_META', 'tr', 'document', `return { ${cut(SB, '_renderServiceHintRows(sessions) {', '\n  /** What the list shows, as one word')} }`)({ opencode: { id: 'opencode', label: 'OpenCode', servicePlugin: 'x', service: svc } }, t, doc)._renderServiceHintRows.call({ listEl, app: {} }, [{ backend: 'opencode' }]); return listEl.kids.map((k) => k.textContent || k.kids.map((x) => x.textContent).join('|')); };
  const s0 = { installed: true, prompted: true, envForced: null };
  ok(same(rows({ ...s0, enabled: true, otherVersion: '2.7.0' }), ['Stopped OpenCode conversations are not listed: VibeSpace cannot read them from version 2.7.0 yet.']) && same(rows({ ...s0, enabled: false, otherVersion: '2.7.0' }), []) && rows({ ...s0, enabled: false }).length === 1 && same(rows({ ...s0, enabled: true }), []), 'the list says why it is short to somebody who has turned the service on, and tells nobody to turn it on for version 2');
  const dict = async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default, [ZH, JA] = [await dict('zh'), await dict('ja')]; ok(!!ZH[KEY] && !!JA[KEY] && ZH[KEY].includes('{version}') && JA[KEY].includes('{version}'), 'the sentence stands in the two other languages');
}

console.log('⑥ over ssh');
{
  const OP = 'data/bin/vibespace-opencode-op', op = read(OP), w = world('opencode v2.7.0'), file = path.join(w.d, 'op.cjs'); fs.writeFileSync(file, op);
  ok(op.includes(`const OTHER_VERSION_WORDS = '${KEY}';`) && op.includes(cut(SRC, 'const otherVersion = (line) =>', '\n')), 'the helper has the module\'s own rule and sentence');
  const a = await new Promise((done) => { const c = execFile(process.execPath, [file], { env: { ...w.env, OPENCODE_CMD: w.file }, timeout: 30000 }, (e, out, err) => { let o = null; try { o = JSON.parse(String(out).trim().split('\n').pop()); } catch { } done(o || { e: String(e), err: String(err).slice(0, 300), out: String(out).slice(0, 300) }); }); c.stdin.end(J({ op: 'read', params: { id: 'ses_1' } })); });
  ok(a.ok === false && a.error === SAYS && w.starts().length === 0, 'on a machine over ssh the program is asked first too, and nothing is started', { a, starts: w.starts() });
}

console.log('⑦ the routes');
{
  const src = read('src/routes/opencode.js'), fail = new Function('otherVersionIn', `${cut(src, 'function fail(res, e) {', '\nfunction notify')}\nreturn fail;`)(REAL.otherVersionIn), res = () => { const r = { status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; } }; return r; };
  const far = fail(res(), new Error(SAYS)), other = fail(res(), Object.assign(new Error('no such message'), { status: 404 }));
  ok(far.code === 503 && same(far.body, { error: SAYS, code: null, i18n: I18N }) && other.code === 404 && !('i18n' in other.body), 'a refusal that came from another machine as text alone reaches the page with its key; any other is what it was', { far, other });
  const SR = read('src/routes/sessions.js'), VW = read('src/lib/chat-view.js'); ok(/transcript-error', \.\.\.\(i18n \? \{ i18n \} : \{\}\) \}\);/.test(SR) && VW.includes('if (no && no.i18n && no.i18n.key) throw Object.assign(new Error(t(no.i18n.key, i18nParams(no.i18n)))'), 'an ended conversation that cannot be opened says it in its window, in the place of a number');
}

fs.rmSync(ROOT, { recursive: true, force: true });
report();
