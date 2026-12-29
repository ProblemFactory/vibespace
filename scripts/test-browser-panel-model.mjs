#!/usr/bin/env node
// DESIGN 015 (lane browser-panel-tidy) — THE AGENT BROWSER PANEL'S ROW MODEL, DOM-free (src/lib/browser-panel-model.js):
//   ① the line: per cell {l1, l2} over the mockup's five profile shapes + a paired machine's, a stuck, a legacy, a
//      not-ours and a leave-page-dialogs one — the state's ONE secondary by priority, the usage words, the chips' order;
//   ② the fold: only the facts present, each labelled; an absent act's why is there;
//   ③ the menu: the closed act list in order, check rows for the two switches, Delete… last after a separator, NO item
//      is ever `disabled` (absent instead);
//   ④ THE ACT CENSUS: every act the 2.369.204 profile row offered (Browse yourself, record, record mine, Stop, Restart,
//      Restart to hold dialogs, Change build…, Rename…, Delete…, Replay…, Change…) appears exactly once in the primary ∪
//      the ⋯ menu ∪ the who cell, and the view runs each — CONTROL: a patched copy that drops Replay… goes red;
//   ⑤ the grid: style.css's template = GRID (the minimums the stacked re-flow is judged by); orphanOrder;
//   ⑥ words: every t() literal of the model has zh + ja; the module is PURE (no import, no DOM).
// Run: node scripts/test-browser-panel-model.mjs
import { anchored } from './scratch.mjs';   // FIRST (B-ba47); 主开发 r10441 (b): ⑨'s red copy is an anchored edit
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1400) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const M = await import('../src/lib/browser-panel-model.js');
const TV = await import('../src/lib/browser-trace-view.js');
const BT = require('../src/browser-trace.js');
const BS = require('../src/browser-stuck.js');
const BH = require('../src/browser-human.js');
const BF = require('../src/browser-fact.js');
const PC = await import('../src/lib/browser-proposal-card.js');
const RG = require('../src/runaway-guard.js');
const SW = await import('../src/lib/browser-session-words.js');
const DW = await import('../src/lib/browser-display-words.js');
const BM = await import('../src/lib/browser-build-model.js');
const zh = (await import('../src/lib/i18n-zh.js')).default, ja = (await import('../src/lib/i18n-ja.js')).default;
const fill = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));
const tOf = (d) => (s, p) => fill(d ? (d[s] || s) : s, p);
const WORDS = (t) => ({ t, state: TV.stateText, why: TV.rowWhyText, ago: TV.agoText, bytes: BT.bytesText, size: SW.sizeText, memory: RG.memoryText, display: DW.displayFactText, human: BH.humanStateLine });
const NOW = 1_780_000_000_000, H = 3600000, GB = 1024 ** 3, MB = 1024 ** 2;
const x = (r, more = {}, t = tOf(null)) => ({ w: WORDS(t), chip: 'Chromium', mine: 'dev-box', stuck: null, autoDialogs: false, autoText: null, buildLine: BM.cardBuildLine({ buildChoice: r.buildChoice, choice: r.browser, running: more.running || null, missing: r.buildMissing, live: !!r.live }, t), limits: { bytesPerProfile: GB, recordingFloor: '0.37.0' }, now: NOW, ...more });

// the mockup's five profiles (q015-mockups/direction-a2) + the four edge shapes
const P = {
  personal: { id: 'bp-00000001', label: 'personal-life', provider: 'chromium', buildChoice: true, state: 'in-use', held: 1, live: true, canBrowse: true, human: { state: 'driving' }, dir: '/home/u/.agent-browser/vs-bp-personal-life', bytes: 1.2 * GB, trace: { n: 88, used: 12.3 * MB, limit: GB, fitBytes: 1.1 * MB, last: NOW - 60000 }, recordings: [], usage: { memBytes: 412 * MB, memMetric: 'pss' }, display: { fallback: { why: 'no-display', rung: 'hidden-window' } }, browser: { kind: 'build', version: '151.0.7922.34' }, use: { mode: 'only', who: [] } },
  market: { id: 'bp-00000002', label: '市场部共享账号（仅限周报与采购平台，勿登录个人微信或支付宝）', provider: 'chromium', buildChoice: true, state: 'kept', ageMs: 12 * H, canBrowse: true, launchHost: 'Mac-one', bytes: 6.81 * GB, trace: { n: 13, used: 3 * MB, limit: GB }, recordings: [{ file: 'a.webm' }, { file: 'b.webm' }], recordingBytes: 40 * MB, legacy: false, use: { mode: 'only', who: [] } },
  sales: { id: 'bp-00000003', label: '営業部・共有プロファイル（請求書ポータル専用）', provider: 'chromium', buildChoice: true, state: 'live', live: true, canBrowse: true, mediated: true, bytes: 490 * MB, trace: { n: 259, used: 30 * MB, limit: GB }, recordings: [1, 2, 3, 4, 5].map((i) => ({ file: i + '.webm' })), recording: { file: 'now.webm' }, record: true, use: { mode: 'all' } },
  office: { id: 'bp-00000004', label: 'office-devices', provider: 'chromium', buildChoice: true, state: 'kept', ageMs: 5 * H, host: 'Mac-one', canBrowse: false, bytes: null, trace: { n: 0 }, recordings: [], use: { mode: 'only', who: [] } },
  research: { id: 'bp-00000005', label: 'research', provider: 'chromium', buildChoice: true, state: 'kept', ageMs: 72 * H, canBrowse: true, bytes: 26.5 * MB, trace: { n: 30, used: MB, limit: GB }, recordings: [], use: { mode: 'only', who: [] } },
  legacy: { id: 'shared', label: 'Shared (legacy)', provider: 'chromium', buildChoice: true, state: 'kept', ageMs: 12 * H, canBrowse: true, legacy: true, bytes: 6.81 * GB, trace: { n: 13, used: MB, limit: GB }, recordings: [] },
  notours: { id: 'bp-00000007', label: 'Imported', provider: 'chromium', buildChoice: true, state: 'not-ours', canBrowse: true, bytes: 2 * MB, trace: { n: 0 }, recordings: [], use: { mode: 'all' } },
  dialogs: { id: 'bp-00000008', label: 'Bank', provider: 'chromium', buildChoice: true, state: 'live', live: true, canBrowse: true, bytes: 80 * MB, trace: { n: 4, used: MB, limit: GB }, recordings: [], use: { mode: 'all' } },
  closed: { id: 'bp-00000009', label: 'Flaky', provider: 'chromium', buildChoice: true, state: 'in-use', held: 2, live: true, canBrowse: true, browserClosed: 'browser_unstable', bytes: 5 * MB, trace: { n: 2, used: MB, limit: GB }, recordings: [], use: { mode: 'all' } },
};
const STUCK = BS.stuckWords({ state: 'unresponsive' }, tOf(null));
const AUTO = 'Accepts leave-page dialogs by itself (typed input is lost) until its next start';

console.log('— ① the line: per cell {l1, l2}');
{
  const L = M.rowLine(P.personal, x(P.personal));
  ok(L.name.l1 === 'personal-life' && L.name.chips[0].key === 'browser' && gateOf(L.name.chips[0].fixed) && L.state.l1 === 'in use' && L.state.l2.text === '1 conversation uses it' && !L.state.l2.tone, 'personal-life: the name, the browser chip first (whole), "in use" + its ONE secondary', L);
  ok(L.usage.l1 === BT.bytesText(1.2 * GB) && L.usage.l2.map((p) => p.text).join(' · ') === '88 action(s)' && gateOf(L.primary) && L.primary.id === 'browse' && gateOf(L.primary.open) && L.primary.label === 'Open your browsing window', 'its size on l1 (never cut), "88 action(s)" on l2 (no recordings word when none), the primary is "Open your browsing window" while the person browses it', L.usage);
  const Lm = M.rowLine(P.market, x(P.market));
  ok(Lm.name.chips.map((c) => c.key).join(',') === 'browser,launch-host' && Lm.state.l2.text === 'last used 12 h ago' && Lm.usage.l2.map((p) => p.text).join(' · ') === '13 action(s) · 2 recording(s)' && Lm.primary.label === 'Browse yourself', 'the 40-character name: chips browser · its machine; "last used 12 h ago"; "13 action(s) · 2 recording(s)"; Browse yourself', Lm);
  const Ls = M.rowLine(P.sales, x(P.sales, { stuck: STUCK }));
  ok(Ls.state.l2.key === 'stuck' && Ls.state.l2.tone === 'warn' && Ls.state.l2.text === STUCK.line && verdictOf(Ls.state.title.includes('its browser is running')), 'a stuck page: the stuck sentence WINS the l2 (warn); the title keeps every sentence', Ls.state);
  ok(gateOf(Ls.usage.l2.some((p) => p.key === 'recording' && p.tone === 'rec')) && verdictOf(Ls.name.chips.some((c) => c.key === 'mediated')), '"recording" is a red part of l2; separate tabs is a chip', Ls);
  const Lo = M.rowLine(P.office, x(P.office));
  ok(Lo.usage.l1 === 'not measured' && Lo.usage.l2[0].text === 'no actions' && Lo.primary === null && Lo.name.chips.map((c) => c.key).join(',') === 'browser,host', "a paired machine's profile: no primary (ABSENT, never greyed), its machine chip, an unmeasured size says so", Lo);
  const Ll = M.rowLine(P.legacy, x(P.legacy));
  ok(Ll.who.kind === 'legacy' && Ll.who.l1 === 'Legacy profile — it keeps no list' && verdictOf(Ll.name.chips.some((c) => c.key === 'legacy')), 'the legacy record: its who cell says it keeps no list; a legacy chip', Ll);
  const Ld = M.rowLine(P.dialogs, x(P.dialogs, { autoDialogs: true, autoText: AUTO }));
  ok(Ld.state.l2.key === 'auto-dialogs' && Ld.state.l2.tone === 'warn', 'a browser that accepts leave-page dialogs itself: that sentence is the l2 (warn)', Ld.state);
  const Lc = M.rowLine(P.closed, x(P.closed, { stuck: STUCK, autoDialogs: true, autoText: AUTO }));
  ok(M.stateLines(P.closed, x(P.closed, { stuck: STUCK, autoDialogs: true, autoText: AUTO })).map((s) => s.key).join(',') === 'stuck,closed,auto-dialogs' && Lc.state.l2.key === 'stuck', 'THE PRIORITY: stuck > unavailable > auto-dialogs > the why (the closed browser\'s why is warn and replaces the plain one)', M.stateLines(P.closed, x(P.closed, { stuck: STUCK, autoDialogs: true, autoText: AUTO })));
  const rf = { ...P.research, renamedFrom: { host: 'pod-old' }, launchHost: 'pod-new' };
  ok(M.nameChips(rf, x(rf)).map((c) => c.key).join(',') === 'browser,renamed' && M.nameChips({ ...P.research, legacy: true, mediated: true, host: 'm1' }, x(P.research)).map((c) => c.key).join(',') === 'browser,host,legacy,mediated', 'the chips\' order: browser · machine · legacy · separate tabs · renamed-from (a renamed record never also shows the launch host)');
}

console.log('— ② the fold: only the facts present');
{
  const F = M.rowFold(P.personal, x(P.personal, { running: '151.0.7922.34' }));
  const keys = F.map((f) => f.key);
  ok(keys.join(',') === 'name,dir,state,memory,build,disk,records,recordings,display,human', 'personal-life folds: name · directory · state · memory · Chrome build · on disk · records · recordings · display · your browsing', keys); // lane browser-disk-sample: + On disk
  ok(F.find((f) => f.key === 'records').v === `88 action(s) · ${BT.bytesText(12.3 * MB)} of ${SW.sizeText(GB)} · page-size frames: ${BT.bytesText(1.1 * MB)} · last ${TV.agoText(60000)}` && F.find((f) => f.key === 'recordings').v === 'no recordings' && verdictOf(F.find((f) => f.key === 'dir').mono), 'records = used of limit + page-size frames + last; recordings say none; the directory is mono', F);
  const Fo = M.rowFold(P.office, x(P.office));
  ok(!Fo.some((f) => ['memory', 'display', 'human', 'dir'].includes(f.key)), 'a fact that is not there is not folded either', Fo.map((f) => f.key));
  const Fn = M.rowFold(P.notours, x(P.notours));
  ok(verdictOf(Fn.find((f) => f.key === 'state').v.includes(TV.rowWhyText(P.notours))), 'a not-ours profile (no record, no Delete…): its fold says why', Fn);
  ok(M.rowFold(P.sales, x(P.sales, { stuck: STUCK })).find((f) => f.key === 'state').tone === 'warn', 'a warn sentence makes the fold\'s state row warn');
  // lane browser-held-not-hung: the dialog watch blind into one tab (the page answers) — the row's quiet INFO, never warn
  const BLIND = BS.stuckWords({ state: 'blind', why: 'held', since: 1 }, tOf(null));
  const Lb = M.rowLine(P.sales, x(P.sales, { stuck: BLIND }));
  ok(BLIND.tone === 'info' && BLIND.action === null && Lb.state.l2.key === 'stuck' && Lb.state.l2.tone === 'info' && M.rowFold(P.sales, x(P.sales, { stuck: BLIND })).find((f) => f.key === 'state').tone !== 'warn' && !/not responding/.test(Lb.state.l2.text), 'a blind watch: its line is the l2 in the INFO tone (the fold\'s state row stays quiet) — never "not responding"', Lb.state.l2);
}

console.log('— ③ the menu: the closed act list, no disabled item');
{
  const ids = (r, more) => M.rowMenu(r, x(r, more)).map((m) => (m.sep ? '|' : m.id)).join(',');
  ok(ids(P.personal) === 'record,record-mine,replay,build,proxy,exit-check,environment,rename,stop,passkeys,|,delete', 'a live local profile: record ☐ · record mine ☑ · Replay… · Change build… · Proxy… · Check the exit… · Environment… · Rename… · Stop | Delete… (B-8b87: + Proxy…; the exit check: + Check the exit…; B-9584 U3: + Environment…)', ids(P.personal));
  ok(ids(P.sales, { stuck: STUCK }) === 'record,record-mine,replay,build,proxy,exit-check,environment,rename,stop,restart,passkeys,|,delete' && ids(P.dialogs, { autoDialogs: true, autoText: AUTO }) === 'record,record-mine,replay,build,proxy,exit-check,environment,rename,stop,restart-hold,passkeys,|,delete', 'stuck ⇒ Restart (its words), else leave-page dialogs ⇒ Restart to hold dialogs — never both', [ids(P.sales, { stuck: STUCK }), ids(P.dialogs, { autoDialogs: true })]);
  ok(ids(P.sales, { stuck: BS.stuckWords({ state: 'blind', why: 'held' }, tOf(null)) }) === 'record,record-mine,replay,build,proxy,exit-check,environment,rename,stop,passkeys,|,delete', 'lane browser-held-not-hung: a blind watch offers NO Restart (the page answers — a restart is not the cure the row pushes)');
  // the exit check: the KEPT exit on the card's chip with its age (the person's view)
  { const er = { ...P.personal, proxy: 'socks5://proxy.example.test:1080', egress: { publicIp: '203.0.113.9', country: 'JP', timezone: 'Asia/Tokyo', checkedAt: 1000, source: 'measured' } };
    const ec = M.nameChips(er, x(er, { now: 1000 + 3 * 3600e3 })).find((c) => c.key === 'exit');
    ok(gateOf(ec) && gateOf(/JP · Asia\/Tokyo/.test(ec.text)) && gateOf(/203\.0\.113\.9/.test(ec.title)) && gateOf(/measured/.test(ec.title)) && !M.nameChips(P.personal, x(P.personal)).some((c) => c.key === 'exit'),
      'the exit check: the card\'s chip names the kept exit (country · zone), its title the address, how it was got and its age; a profile that keeps none shows none', ec);
    const ef = M.rowFold(er, x(er, { now: 1000 + 3 * 3600e3 })).find((f) => f.key === 'exit');
    ok(gateOf(ef) && gateOf(/^203\.0\.113\.9 · JP · Asia\/Tokyo — measured, checked .+/.test(ef.v)) && !/—$/.test(ef.v) && !M.rowFold(P.personal, x(P.personal)).some((f) => f.key === 'exit'),
      'the exit check: the row\'s fold names the kept exit WITH its age — findable on a phone, where the chip\'s title (a hover) is not; a profile that keeps none shows none', ef); }
  // B-8b87: a profile whose proxy address still carries its password (saved before the proxy law) — «Move the password to the vault»
  // right before Proxy…, a warn chip; a paired machine's row offers neither (the forwarder is this hub's); a proxied row's chip names it
  { const leg = { ...P.personal, proxy: 'http://***@proxy.example.test:3128', proxyPasswordInProfile: true };
    const pc = M.nameChips(leg, x(leg)).find((c) => c.key === 'proxy'), ok2 = M.nameChips({ ...P.personal, proxy: 'socks5://proxy.example.test:1080', proxyCredential: 'proxy-login:socks5://proxy.example.test:1080#u' }, x(P.personal)).find((c) => c.key === 'proxy');
    ok(ids(leg) === 'record,record-mine,replay,build,proxy-move,proxy,exit-check,environment,rename,stop,passkeys,|,delete' && !/proxy/.test(ids({ ...P.personal, host: 'm1', proxy: 'http://p.example.test:1' })) && gateOf(pc) && gateOf(/warn/.test(pc.cls || '')) && gateOf(ok2) && verdictOf(/with its login from the vault/.test(ok2.title)),
      'B-8b87: an address that holds its password ⇒ «Move the password to the vault» before Proxy… and a warn chip; a paired machine\'s row offers neither; a proxied row\'s chip names its proxy and its vault login', [ids(leg), pc, ok2 && ok2.title]); }
  ok(ids(P.office) === 'build,environment,rename,passkeys,|,delete' && ids(P.notours) === 'rename', "a paired machine's: no record switches; a not-ours: Rename… only (no record, no build, no Delete…)", [ids(P.office), ids(P.notours)]);
  // r15305: a paired machine's start REFUSED over the browser that runs there: Restart is the row's one way out, as a hung browser's
  { const off = { ...P.office, live: false }, on = (more) => x(off, { joinRefused: 'no_cdp', ...more }), pr = M.rowPrimary(off, on()) || {}, none = (r, y) => (M.rowPrimary(r, y) || {}).id !== 'restart';
    ok(pr.id === 'restart' && pr.warn === true && pr.label === 'Restart' && M.rowActs(off, on()).filter((a) => a === 'restart').length === 1 && ids(P.office, { joinRefused: 'no_cdp' }) === ids(P.office), 'r15305: a paired machine\'s start refused over what runs there ⇒ Restart, the row\'s primary, once; its menu is as it was', [pr, M.rowActs(off, on())]);
    ok(none(off, x(off)) && none({ ...off, live: true }, on()) && none(P.personal, x(P.personal, { joinRefused: 'no_cdp' })) && none(off, on({ held: { whose: 'another', remote: true } })), '…not without that refusal, not on a live row, not on this computer\'s, not on a record set aside'); }
  // r15335: whether one runs there could not be read: a silence passes by itself, so the row's act stays Browse yourself, and Restart stands beside it
  { const off = { ...P.office, canBrowse: true, live: false }, act = (code, r = off) => (M.rowPrimary(r, x(r, { joinRefused: code })) || {}).id, item = (code, r = off) => M.rowMenu(r, x(r, { joinRefused: code })).filter((m) => m.id === 'restart');
    ok(act('browser_unread') === 'browse' && item('browser_unread').length === 1 && item('browser_unread')[0].label === 'Restart' && /logins in a saved profile stay/.test(item('browser_unread')[0].title) && act('no_cdp') === 'restart' && item('no_cdp').length === 0 && act(null) === 'browse' && item(null).length === 0, 'r15335: a start refused because its machine\'s driver did not answer ⇒ Browse yourself stays the primary and Restart is in its menu, once; over a browser that states no address Restart is the primary', { unread: [act('browser_unread'), item('browser_unread')], stated: [act('no_cdp'), item('no_cdp').length] });
    ok(item('browser_unread', { ...off, live: true }).length === 0 && item('browser_unread', { ...P.personal, live: false }).length === 0 && act('browser_unread', { ...off, canBrowse: false }) === 'restart' && item('browser_unread', { ...off, canBrowse: false }).length === 0, '…not on a live row, not on this computer\'s; a row with nothing to browse has Restart as its one act'); }
  const all = Object.values(P).flatMap((r) => M.rowMenu(r, x(r, { stuck: STUCK, autoDialogs: true, autoText: AUTO })));
  ok(gateOf(all.every((m) => !('disabled' in m))) && verdictOf(all.filter((m) => m.check !== undefined).every((m) => ['record', 'record-mine'].includes(m.id))), 'no menu item is ever `disabled`; only the two switches are check rows', all.filter((m) => 'disabled' in m));
  const pm = M.rowMenu(P.personal, x(P.personal));
  ok(pm.find((m) => m.id === 'record').check === false && pm.find((m) => m.id === 'record-mine').check === true && M.rowMenu(P.sales, x(P.sales)).find((m) => m.id === 'record').check === true && pm.at(-1).id === 'delete' && gateOf(pm.at(-1).warn) && verdictOf(pm.at(-2).sep), 'the switches carry their state; Delete… is last, warn, after a separator');
}

console.log('— ④ THE ACT CENSUS');
// the 2.369.204 profile row's acts (src/lib/browser-trace-view.js profileRow + whoCell at 9d448a44) → the model's ids
const TODAY = { 'Browse yourself': 'browse', record: 'record', 'Also record my own actions': 'record-mine', Stop: 'stop', Restart: 'restart', 'Restart to hold dialogs': 'restart-hold', 'Change build…': 'build', 'Rename…': 'rename', 'Delete…': 'delete', 'Replay…': 'replay', 'Change…': 'who' };
const census = (Mod) => {
  const full = { ...P.personal }, fx = x(full, { stuck: STUCK });
  const dl = { ...P.dialogs, trace: { n: 1 } }, dx = x(dl, { autoDialogs: true, autoText: AUTO });
  const per = [Mod.rowActs(full, fx), Mod.rowActs(dl, dx)];
  const union = new Set(per.flat());
  const missing = Object.values(TODAY).filter((id) => !union.has(id));
  const dup = per.filter((a) => new Set(a).size !== a.length);
  return { missing, dup, union: [...union] };
};
{
  ok(Object.values(TODAY).length === 11 && gateOf(Object.values(TODAY).every((id) => M.ROW_ACTS.includes(id))) && M.ROW_ACTS.length === 18 && gateOf(M.ROW_ACTS.includes('use-here')) /* row B-456e U2: «Use it here», a primary */ && gateOf(M.ROW_ACTS.includes('end-held')) /* row B-456e U1: End it… on a browser set aside */ && gateOf(M.ROW_ACTS.includes('passkeys')) && gateOf(M.ROW_ACTS.includes('proxy')) && gateOf(M.ROW_ACTS.includes('proxy-move')) && gateOf(M.ROW_ACTS.includes('exit-check')) && verdictOf(M.ROW_ACTS.includes('environment')), 'the model names the eleven acts the 2.369.204 row offered + lane passkey-ui\'s Passkeys + B-8b87\'s Proxy… and «Move the password to the vault» (n)… (ROW_ACTS)');
  const c = census(M);
  ok(!c.missing.length && !c.dup.length, 'every act appears in the primary ∪ the ⋯ menu ∪ the who cell — exactly once per row (a full live row + a leave-page-dialogs row cover all eleven)', c);
  for (const r of Object.values(P)) { const a = M.rowActs(r, x(r, { stuck: STUCK, autoDialogs: true, autoText: AUTO })); if (new Set(a).size !== a.length) ok(false, `no act twice on ${r.label}`, a); }
  ok(true, 'no act twice on any of the nine shapes');
  // the view runs every menu id (RUN) and draws the other two (the primary button, the who cell's Change…)
  const tv = read('src/lib/browser-trace-view.js');
  const runBlk = tv.slice(tv.indexOf('  const RUN = {'), tv.indexOf('\n  };\n', tv.indexOf('  const RUN = {')));
  const runIds = [...runBlk.matchAll(/^    '?([a-z-]+)'?: (?:async )?\(r\) =>/gm)].map((m) => m[1]);
  ok(gateOf(M.ROW_ACTS.filter((id) => id !== 'browse' && id !== 'who').every((id) => runIds.includes(id))) && runIds.length === 16, 'the view runs each of the sixteen menu acts by its id (RUN; row B-456e U2: + use-here; U1: + end-held; lane passkey-ui: + passkeys; B-8b87: + proxy, proxy-move; the exit check: + exit-check; B-9584 U3: + environment)', runIds);
  ok(gateOf(/if \(L\.primary\) \{[\s\S]{0,400}app\.browseYourself\(r\.id/.test(tv)) && verdictOf(/btn\(t\('Change…'\), \(\) => \{ if \(rowNow\) openWhoDialog\(app, rowNow\.id/.test(tv)), 'the primary opens Browse yourself; the who cell\'s Change… opens the who dialog');
  // lane browser-unresponsive: a hung row's primary is Restart — the view runs RUN.restart (THE user's restart route)
  ok(verdictOf(/if \(L\.primary\.id === 'restart'\) \{[^\n]*bb\.onclick = \(\) => RUN\.restart\(r\);/.test(tv)), 'a hung row\'s primary (Restart) runs RUN.restart');
  ok(verdictOf(/if \(L\.primary\.id === 'use-here'\) \{[^\n]*bb\.onclick = \(\) => RUN\['use-here'\]\(r\);/.test(tv)), 'row B-456e U2: a profile another VibeSpace holds — the primary runs RUN[\'use-here\']');
  ok(tv.includes('joinRefused: joinRefusedOf(r.id),') && verdictOf(/const rowSig = [^\n]*joinRefusedOf\(r\.id\)[^\n]*\]\); \};/.test(tv)) && tv.includes("b.state === 'failed' && b.joinRefused"), 'r15305: that refusal is read off the record the digest carries, while it is still the failed one, and is part of what redraws the row');
  const menuFn = tv.slice(tv.indexOf('  function openRowMenu('), tv.indexOf('  const patchSwitch'));
  ok(menuFn.length > 100 && !/disabled/.test(menuFn) && gateOf(/showContextMenu\(/.test(menuFn)) && verdictOf(/rowMenu\(r, x\)/.test(menuFn)), 'the ⋯ menu is showContextMenu over rowMenu — the view never passes `disabled`');
  // CONTROL: a patched copy that drops Replay… from the menu
  const src = read('src/lib/browser-panel-model.js');
  const needle = "  if (r.trace && r.trace.n) out.push({ id: 'replay'";
  ok(verdictOf(src.includes(needle)), 'control setup: the Replay… line is where the control cuts');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-bpm-'));
  const f = path.join(dir, 'browser-panel-model.mjs');
  fs.writeFileSync(f, editAnchor(src, needle, '  if (false) out.push({ id: \'replay\'', "src/lib/browser-panel-model.js"));
  const Mc = await import(f);
  const cc = census(Mc);
  ok(cc.missing.join() === 'replay', 'CONTROL: the copy without Replay… is caught by the census (missing: replay)', cc);
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log('— ④b row B-456e U2: A PROFILE ANOTHER VIBESPACE HOLDS on a paired machine — its line, its one act, the confirm\'s words');
{
  const row = { ...P.office, canBrowse: true, live: false, keepsFolder: 'elsewhere' }, at = NOW - 2 * H, el = (o) => ({ ...row, elsewhere: { state: 'another', name: 'desk-two', at, running: true, seenAt: NOW, ...o } });
  const lineOf = (r, t) => (M.stateLines(r, x(r, {}, t)).find((l) => l.key === 'elsewhere') || {}).text || null, prim = (r, more) => (M.rowPrimary(r, x(r, more)) || {}).id || null;
  const HELD = { remote: true, whose: 'another', take: true, why: 'x' };
  ok(prim(el()) === 'use-here' && prim(row, { held: HELD }) === 'use-here' && prim(row, { held: { ...HELD, take: undefined } }) === 'browse' && prim({ ...el(), live: true }) === 'browse' && prim({ ...el(), host: null }) === 'browse' && prim({ ...el(), state: 'not-ours' }) === null && prim(row) === 'browse',
    'the press is the row\'s one act where the machine named another VibeSpace, or the keeper says a set-aside record may be taken; never on a browser that runs for this one, on this computer, or on a folder VibeSpace does not keep');
  const lines = ['another', 'unknown', 'unreadable', 'copy'].map((state) => lineOf(el({ state }))), noName = lineOf(el({ name: null }));
  ok(lines.every(Boolean) && new Set([...lines, noName]).size === 5 && /desk-two/.test(lines[0]) && !/desk-two/.test(lines.slice(1).join()) && lineOf(el({ state: 'odd' })) === null && lineOf(row) === null, 'each state has its own sentence; a state nobody wrote draws none', { lines, noName });
  const all = [zh, ja].map((d) => ['another', 'unknown', 'unreadable', 'copy'].map((state) => lineOf(el({ state }), tOf(d))));
  ok(all.every((ls, i) => ls.every((l, j) => l && l !== lines[j] && !/[{}]/.test(l) && (i || /[\u4e00-\u9fff]/.test(l)))), 'the sentences stand in Chinese and Japanese', all);
  const c = (o, more = {}, t = tOf(null)) => M.useHereConfirm({ state: 'another', name: 'desk-two', at, running: true, exists: true, machine: 'Mac-one', shown: 'd', ...o }, { label: 'Bank', now: NOW, ...more }, t, TV.agoText);
  const run = c({}), idle = c({ running: false }), odd = c({ state: 'unreadable', name: null }), none = c({ state: 'none', name: null }), moved = c({}, { changed: true });
  ok(run.title === 'Use Bank here?' && run.confirmText === 'Use it here' && /desk-two has this browser open now/.test(run.message) && /closes it there/.test(run.message) && /not sent is lost/.test(run.message) && /can no longer start, stop or delete it/.test(run.message) && /sign-ins saved in it stay/.test(run.message), 'a browser that runs: the confirm names the computer, says it closes there, what is lost and what stays', run);
  ok(!/closes it|is lost/.test(idle.message) && /used this profile last/.test(idle.message) && /could not be read on Mac-one/.test(odd.message) && /A browser runs on it now/.test(odd.message) && /Nothing on Mac-one says/.test(none.message) && moved.message.startsWith('This changed while you were reading.') && !/changed while/.test(run.message), 'nothing runs: nothing is said to close; a record not read, no record, and facts that moved each say so', { idle, odd, none, moved });
  ok([zh, ja].every((d) => [run, idle, odd, none, moved].every((e, i) => { const l = [c({}, {}, tOf(d)), c({ running: false }, {}, tOf(d)), c({ state: 'unreadable', name: null }, {}, tOf(d)), c({ state: 'none', name: null }, {}, tOf(d)), c({}, { changed: true }, tOf(d))][i]; return l.title !== e.title && l.confirmText !== e.confirmText && l.message !== e.message && !/[{}]|[a-z]{4,} [a-z]{3,}/.test(l.message.replace(/desk-two|Mac-one|VibeSpace|2 h ago/g, '')); })), 'the confirm in Chinese and Japanese: no English sentence left in it');
  const CODES = ['owner_unsupported', 'running', 'profile_busy', 'browser_unread', 'owner_unwritable', 'host_unavailable'], refusedAs = (e, d) => M.useHereRefusal(e, { machine: 'Mac-one', common: BM.machineRefusalWords(e, { machine: 'Mac-one' }, tOf(d)) }, tOf(d)), at1 = (code) => ({ code, ...(code === 'host_unavailable' ? { host: 'Mac-one' } : {}) }), said = CODES.map((code) => refusedAs(at1(code), null));
  ok(said.every((s) => /Mac-one/.test(s)) && new Set(said).size === CODES.length && M.useHereRefusal({ code: 'another' }, {}, tOf(null)) === '' && [zh, ja].every((d) => CODES.every((code, i) => refusedAs(at1(code), d) !== said[i])), 'each refusal of the press has the page\'s own words, in three languages; an unknown code leaves the server\'s', said);
  const locked = [null, zh, ja].map((d) => M.useHereRefusal({ code: 'folder_locked' }, { machine: 'Mac-one', folder: '~/.agent-browser/vs-bp-1' }, tOf(d)));
  ok(new Set(locked).size === 3 && locked.every((s) => /Mac-one/.test(s) && /SingletonLock/.test(s) && s.includes('~/.agent-browser/vs-bp-1') && !/[{}]/.test(s)) && !/did not close/.test(locked[0]), 'a folder that is locked while nothing runs: the page names the file to delete and its folder, in three languages — never «did not close»', locked);
  const after = (d) => refusedAs({ code: 'owner_unwritable', closed: true }, d);
  ok(/the browser that ran on Mac-one was closed/.test(after(null)) && after(null).endsWith(said[4]) && [zh, ja].every((d) => after(d) && after(d) !== after(null) && !/[{}]/.test(after(d))) && M.useHereRefusal({ code: 'launch_failed', closed: true }, {}, tOf(null)) === '', 'a press that failed after it closed the browser says the close first; the server\'s own sentence says it itself', after(null));
  // THE PRESS AS THE PAGE RUNS IT: what was read is what is sent; «it changed» asks the person again, every time, with the facts of now
  const O = (shown, o = {}) => ({ state: 'another', name: 'desk-two', at, running: true, exists: true, machine: 'Mac-one', shown, ...o }), moves = { error: 'x', code: 'owner_changed' };
  const pressOf = async (Mod, { first, answers = [], yes = () => true }) => { const asked = [], sent = []; const out = await Mod.pressUseHere({ look: async () => first, ask: async (o, again) => { asked.push(`${o.shown}${again ? ' again' : ''}`); return yes(asked.length); }, send: async (s) => { sent.push(s); return answers[sent.length - 1]; } }); return { asked: asked.join(), sent: sent.join(), out }; };
  const twice = { first: O('a'), answers: [{ ...moves, owner: O('b') }, { ...moves, owner: O('c') }, { browser: {}, was: 'another' }] };
  const p1 = await pressOf(M, twice), p2 = await pressOf(M, { ...twice, yes: (n) => n < 2 }), p3 = await pressOf(M, { first: O('m', { state: 'mine' }), answers: [{ browser: {} }] }), p4 = await pressOf(M, { first: O('n', { state: 'none', running: false, exists: false }), answers: [{ browser: {} }] });
  const p5 = await pressOf(M, { first: null }), p6 = await pressOf(M, { first: O('a'), answers: [{ error: 'busy', code: 'profile_busy' }] }), p7 = await pressOf(M, { first: O('a'), answers: [{ ...moves }] });
  ok(p1.asked === 'a,b again,c again' && p1.sent === 'a,b,c' && p1.out.sent && !!p1.out.res.browser, 'the press: asked with what stands there, and again each time it changed meanwhile; what is sent is always what was just read', p1);
  ok(p2.asked === 'a,b again' && p2.sent === 'a' && p2.out.sent === false, 'a No to the second question sends nothing more, and is no failure to tell', p2);
  ok(p3.asked === '' && p3.sent === 'm' && p4.asked === '' && p4.sent === 'n', 'a profile that is this VibeSpace\'s by now, or of which nothing is there, asks nothing', { p3, p4 });
  ok(p5.sent === '' && !p5.out.sent && p6.sent === 'a' && p6.out.res.code === 'profile_busy' && p7.sent === 'a' && p7.out.sent && p7.out.res.code === 'owner_changed', 'no answer to show: nothing is sent; a refusal, or a change with no facts beside it, is handed on to be told', { p5, p6, p7 });
  { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-bpm-')), f = path.join(dir, 'browser-panel-model.mjs'); fs.writeFileSync(f, editAnchor(read('src/lib/browser-panel-model.js'), '&& !await ask(o, changed)) return', '&& !changed && !await ask(o, changed)) return', 'src/lib/browser-panel-model.js')); const r1 = await pressOf(await import(f), twice); fs.rmSync(dir, { recursive: true, force: true });
    ok(r1.asked === 'a' && r1.sent === 'a,b,c', 'RED (asked once only): the press goes on with an owner and a browser the person was never shown', r1); }
  const tvs = read('src/lib/browser-trace-view.js'), use = tvs.slice(tvs.indexOf("'use-here': async (r) => {"), tvs.indexOf("'restart-hold': async (r) => {")), live = read('src/lib/browser-live-window.js');
  ok(use.length > 200 && use.length < 4000 && gateOf(/await pressUseHere\(\{/.test(use)) && gateOf(/pinned: true/.test(use)) && gateOf(/finally \{ note\.remove\(\); \}/.test(use)) && gateOf(/finally \{ st\.busy = false; \}/.test(use)) && verdictOf(/bprof-use-here'; bb\.onclick = \(\) => RUN\['use-here'\]\(r\);/.test(tvs)), 'the page\'s press runs that road; its toast stands until the reply, and its button is never greyed');
  // THE SAME PRESS, RUN: the page's own lines with stand-ins for the hub and the toast; the door and its codes are the real ones
  const DOOR = await import('../src/lib/agent-update-door.js');
  const NP = await import('../src/lib/browser-new-profile-model.js');
  const pressRun = async (src, { busy = false, look, sent, isAgentOld = DOOR.isAgentOld } = {}) => {
    const said = [], asked = [], opened = [], st = { busy }, app = { sidebar: { _hostsData: { hosts: [{ id: 'other', transport: 'dial', deviceId: 'd0' }, { id: 'mac-1', transport: 'dial', deviceId: 'd1' }] }, _showDevicePairDialog: (h) => opened.push(h.id) } };
    const w = { st, app, t: tOf(null), fetchJson: async (u) => { const at = u.split('/').pop(); asked.push(at); return at === 'owner' ? look : sent; }, jsonInit: () => ({}), showToast: (text, o = {}) => { said.push({ text, type: o.type || 'info', door: o.action || null }); return { remove() { } }; }, showConfirmDialog: async () => true, load: () => { },
      pressUseHere: M.pressUseHere, useHereConfirm: M.useHereConfirm, useHereRefusal: M.useHereRefusal, startUnreadyWords: BF.startUnreadyWords, agoText: TV.agoText, isAgentOld, agentUpdateAction: DOOR.agentUpdateAction, machineStepWords: NP.machineStepWords, machineRefusalWords: BM.machineRefusalWords };
    await new Function(...Object.keys(w), `return ({ ${src} })['use-here'];`)(...Object.values(w))({ id: 'bp-00000004', label: 'Bank', host: 'mac-1' });
    const e = said.filter((s) => s.type === 'error'); for (const s of e) if (s.door) s.door.run();
    return { asked: asked.join(), said: said.map((s) => s.text), errors: e.length, door: opened.join(), busy: st.busy };
  };
  const free = { owner: O('n', { state: 'none', running: false, exists: false }) }, old = { error: 'x', code: 'owner_unsupported' };
  const q1 = await pressRun(use, { look: old }), q2 = await pressRun(use, { look: free, sent: old }), q3 = await pressRun(use, { look: free, sent: { error: 'x', code: 'profile_busy' } }), q4 = await pressRun(use, { look: undefined }), q5 = await pressRun(use, { busy: true, look: free, sent: { browser: {} } }), q6 = await pressRun(use, { look: free, sent: { browser: {} } });
  ok(q1.asked === 'owner' && q1.errors === 1 && /too old for this/.test(q1.said[0]) && q1.door === 'mac-1' && q2.asked === 'owner,use-here' && q2.errors === 1 && q2.door === 'mac-1' && !q1.busy && !q2.busy, 'an agent too old for the press, met at the look or at the press: said once, and the toast\'s «Update its agent…» opens THAT machine\'s sheet', { q1, q2 });
  ok(q3.errors === 1 && q3.door === '' && q3.said[1].endsWith(BM.machineRefusalWords({ code: 'profile_busy' }, { machine: 'mac-1' }, tOf(null))) && q4.errors === 1 && q4.door === '' && q4.asked === 'owner' && /server unreachable/.test(q4.said[0]) && q6.errors === 0 && q6.said.length === 2 && q6.door === '', 'any other refusal, and no answer at all, is said without that door; a press that went through says so', { q3, q4, q6 });
  ok(q5.asked === '' && q5.said.length === 1 && /still on its way/.test(q5.said[0]) && q5.busy && [zh, ja].every((d) => d[q5.said[0]] && d[q5.said[0]] !== q5.said[0]), 'a press while another act is on its way asks nothing and says why, in three languages', q5);
  const r5 = await pressRun(editAnchor(use, "if (st.busy) { showToast(t('Another act on this page is still on its way; press again in a moment')); return; }", 'if (st.busy) return;', 'src/lib/browser-trace-view.js'), { busy: true, look: free }), r6 = await pressRun(use, { look: old, isAgentOld: (c) => c !== 'owner_unsupported' && DOOR.isAgentOld(c) });
  ok(r5.said.length === 0 && r5.asked === '', 'RED (the press while busy says nothing): the person pressed and the page did not answer', r5);
  ok(r6.errors === 1 && r6.door === '', 'RED (the code not among those that open the door): the refusal names an old agent and offers no way on', r6);
  // no browser tool there, met at the look: the one command, in the page's language; a folder locked by nobody who can be checked: its own name there
  const none7 = { error: 'x', code: 'browser_cli_missing', step: { code: 'browser_cli_missing', command: 'npm install -g the-tool', shell: 'sh', machine: 'mac-1' } }, q7 = await pressRun(use, { look: none7 }), q8 = await pressRun(use, { look: free, sent: { error: 'x', code: 'folder_locked' } });
  ok(q7.asked === 'owner' && q7.errors === 1 && /mac-1/.test(q7.said[0]) && q7.said[0].endsWith('npm install -g the-tool') && q8.errors === 1 && q8.said[1].includes(`SingletonLock in ~/.agent-browser/${require('../src/browser-profiles.js').profileDirName('bp-00000004')} `), 'a machine with no browser tool: the press names the one command to run there; a locked folder: the file to delete, by the folder\'s own name on that machine', { q7, q8 });
  const r7 = await pressRun(editAnchor(use, "step: machineStepWords(e && e.step, { machine: String(r.host || ''), t }), ", '', 'src/lib/browser-trace-view.js'), { look: none7 });
  ok(r7.errors === 1 && !/npm install/.test(r7.said[0]), 'RED (the step not handed on): the server\'s sentence alone, with no command', r7);
  const quits = live.split('/quit`').slice(1).map((x) => x.slice(0, 700));
  ok(quits.length === 2 && quits.every((x) => gateOf(/sayStop\(r, /.test(x) && !/showToast\(t\('Stopped/.test(x))) && verdictOf(live.split("if (stopToastOf(r, ").length === 3), 'both Quit presses of the browsing window say what the machine said, by the row\'s own words; the two Stops of a conversation\'s browser say it where it refused');
  const changed = [null, zh, ja].map((d) => M.deleteRefusal({ code: 'delete_changed' }, tOf(d)));
  ok(M.deleteRequest(el()).body.keeps === 'elsewhere' && M.deleteRequest({ ...row, keepsFolder: undefined }).body.keeps === null && !('keeps' in M.deleteRequest({ ...row, host: null }).body) && new Set(changed).size === 3 && changed.every(Boolean) && M.deleteRefusal({ code: 'running' }, tOf(null)) === '', 'the Delete of a paired machine\'s row carries what its confirm said is kept, and a changed answer has the page\'s own words', changed);
  const del = (r, more) => M.rowMenu(r, x(r, more)).find((m) => m.id === 'delete');
  ok(del(el()).warn === false && /record in this VibeSpace only/.test(del(el()).title) && del({ ...row, keepsFolder: null }).warn === true, 'its Delete is the record only, and is not drawn as a dangerous act', del(el()));
  const toast = TV.stopToastOf({ browser: { state: 'stopped', elsewhere: { state: 'another' } } }, 'Bank');
  const nobody = TV.stopToastOf({ browser: { state: 'stopped', elsewhere: { state: 'unknown' } } }, 'Bank');
  ok(toast.type === 'warn' && /Bank was not closed/.test(toast.text) && /another VibeSpace/.test(toast.text) && nobody.type === 'warn' && /Bank was not closed/.test(nobody.text) && !/another VibeSpace/.test(nobody.text), 'a Stop that the machine refused is never told as «Stopped», and names another VibeSpace only where the machine did', { toast, nobody });
}

console.log('— ⑤ the grid and the order');
{
  const css = read('public/style.css');
  const m = css.match(/\.bprof-table \{ display: grid; grid-template-columns: minmax\((\d+)px, 1\.5fr\) minmax\((\d+)px, 1fr\) minmax\((\d+)px, 1\.3fr\) (\d+)px max-content; column-gap: (\d+)px; \}/);
  ok(gateOf(m) && [m[1], m[2], m[3], m[4]].map(Number).join() === M.GRID.mins.join() && Number(m[5]) === M.GRID.gap, `style.css's .bprof-table template = GRID (${M.GRID.mins.join(' · ')} + max-content acts, gap ${M.GRID.gap})`, m && m[0]);
  ok(verdictOf(/\.bprof-head, \.bprof-table > \.bprof-row\.bprof-profile \{ grid-column: 1 \/ -1; display: grid; grid-template-columns: subgrid;/.test(css)), 'the column titles and every row are SUBGRIDS of the one template');
  ok(M.gridNeed(140) === 140 + 100 + 170 + 120 + 140 + 40 && M.gridNeed(-5) === 570, 'gridNeed = the minimums + the widest acts + four gaps');
  // the narrowest desktop window: 860 px (createWindow) → its list is ≥ 820 px; the widest acts measured on the real panel are ≤ 210 px (en "Open your browsing window" + ⋯)
  ok(M.gridNeed(210) <= 820, `the grid fits the 860 px window's list in every language (need ${M.gridNeed(210)} ≤ 820 with the widest acts)`);
  const o = M.orphanOrder([{ name: 'b', bytes: 5 }, { name: 'a', bytes: null }, { name: 'c', bytes: 50 }, { name: 'a2', bytes: 5 }]);
  ok(o.map((r) => r.name).join() === 'c,a2,b,a', 'orphanOrder: the largest first, ties by name, an unmeasured one last', o.map((r) => r.name));
}

console.log('— ⑦ lane passkey-ui: THE PASSKEYS TABLE (design-passkey-store §2.5)');
{
  const pub = (o) => ({ id: 'abcd1234', rpId: 'github.com', userName: 'alice', displayName: 'Alice A', source: 'agent', createdAt: Date.UTC(2026, 9, 1), lastUsedAt: 0, uses: 0, signCount: 0, policy: 'ask', ...o });
  const xw = { w: { t: (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? p[k] : m)), ago: () => '5m ago', date: () => '2026-10-01' } };
  const tb = M.passkeyTable({ keys: [pub({}), pub({ id: 'ef567890', rpId: 'vercel.com', userName: '', displayName: 'Bob', source: 'you', lastUsedAt: 5, uses: 3, policy: 'yes' })], agentsOff: false }, xw);
  ok(tb.rows.length === 2 && tb.rows[0].site === 'github.com' && tb.rows[0].user === 'alice' && tb.rows[0].userTitle === 'Alice A' && tb.rows[0].sourceText === 'agent · 2026-10-01' && tb.rows[0].lastUsed === 'never' && tb.rows[1].user === 'Bob' && tb.rows[1].source === 'you' && tb.rows[1].lastUsed === '5m ago' && tb.rows[1].uses === 3, 'rows from publicRows: site · user (display name in its title) · source + date · last used', tb.rows);
  ok(tb.rows[0].segments.map((s) => `${s.value}:${s.label}:${s.on ? 1 : 0}`).join() === 'yes:Allow:0,ask:Ask each time:1,no:Never:0' && tb.rows[1].segments.find((s) => s.on).value === 'yes' && M.policySegments('bogus').find((s) => s.on).value === 'ask', 'the policy control: three segments in order, exactly one on (an unknown policy reads ask)');
  ok(tb.switchOn === false && M.passkeyTable({ keys: [], agentsOff: true }, xw).switchOn === true && tb.switchLabel === 'Agents never sign in with passkeys' && verdictOf(/deleting the profile deletes them/.test(tb.note)), 'the head row: the agents-never switch + its one sentence');
  { const dn = M.passkeyTable({ keys: [], agentsOff: false, displaced: 1 }, xw).note; ok(gateOf(dn.startsWith('A page replaced the credentials API (taken back) · ')) && gateOf(/deleting the profile deletes them/.test(dn)) && !/replaced/.test(tb.note), 'lane passkey-prewrap-fix: a page that replaced the credentials API (the last hour) is said first on the Passkeys card\'s line; none ⇒ not said', dn); }
  const em = M.passkeyTable({ keys: [], agentsOff: false }, xw);
  ok(!tb.empty && gateOf(em.empty) && gateOf(/card appears in For you/.test(em.empty.line)) && !('hint' in em.empty) && !em.rows.length, 'the empty state: one line + the agents\' CLI hint');
  const leak = M.passkeyTable({ keys: [pub({ keySealed: 'AAAA' }), pub({ id: 'zz', credentialId: 'zzzzzzzzzzzz' }), pub({ id: 'bad id!' })] }, xw);
  ok(leak.rows.length === 0 && leak.refused === 3, 'a row that carries a key field (or the whole credential id, or a bad id) is REFUSED — never drawn', leak);
  const keyCensus = (Mx) => { const t2 = Mx.passkeyTable({ keys: [pub({ keySealed: 'SECRET' })] }, xw); return JSON.stringify(t2).includes('SECRET'); };
  ok(!keyCensus(M), 'the key census: no table output carries a key field\'s value');
  const dw = M.passkeyDeleteWords(tb.rows[0], xw);
  ok(dw.title === 'Delete the passkey for github.com?' && verdictOf(/alice on github\.com/.test(dw.message)), 'Delete… names the site and the user', dw);
  ok(M.rowMenu(P.personal, x(P.personal, { passkeys: 2 }))[M.rowMenu(P.personal, x(P.personal, {})).findIndex((m) => m.id === 'passkeys')].label === 'Passkeys (2)…' && M.rowMenu(P.personal, x(P.personal, {})).find((m) => m.id === 'passkeys').label === 'Passkeys (0)…' && !M.rowMenu(P.notours, x(P.notours, {})).some((m) => m.id === 'passkeys'), 'the ⋯ menu: Passkeys (n)… with n = 0 too; a not-ours profile has none');
  // RED CONTROL: a row model that SPREADS the publicRow (and drops the refusal) carries the key into the table
  const src = read('src/lib/browser-panel-model.js');
  const n1 = "  if (!k || typeof k !== 'object' || PASSKEY_KEY_FIELDS.some((f) => Object.prototype.hasOwnProperty.call(k, f))) return null;";
  const n2 = '  return {\n    id, site:';
  ok(gateOf(src.includes(n1)) && verdictOf(src.includes(n2)), 'control setup: the refusal + the named-field row are where the control cuts');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-bpm-pk-'));
  const f = path.join(dir, 'browser-panel-model.mjs');
  fs.writeFileSync(f, editAnchor(editAnchor(src, n1, "  if (!k || typeof k !== 'object') return null;", "src/lib/browser-panel-model.js"), n2, '  return {\n    ...k, id, site:', "src/lib/browser-panel-model.js"));
  const Mc = await import(f);
  ok(gateOf(keyCensus(Mc)) && Mc.passkeyTable({ keys: [pub({ keySealed: 'SECRET' })] }, xw).refused === 0, 'CONTROL: a copy whose row spreads the publicRow (no refusal) is caught by the key census (RED)');
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log('— ⑥ words and purity');
{
  const src = read('src/lib/browser-panel-model.js');
  const lits = [...src.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const miss = lits.filter((k) => !(k in zh) || !(k in ja));
  ok(lits.length >= 25 && !miss.length, `every t() literal of the model has zh + ja (${lits.length})`, miss);
  ok(!/^\s*import\s/m.test(src) && !/\brequire\(/.test(src) && !/\b(document|window)\./.test(src), 'PURE: no import, no require, no document / window');
  const tz = tOf(zh);
  const Lz = M.rowLine(P.legacy, x(P.legacy, {}, tz));
  ok(Lz.who.l1 === '旧版配置，没有名单' && M.rowMenu(P.personal, x(P.personal, {}, tz))[0].label === '录制屏幕' && verdictOf(M.rowFold(P.personal, x(P.personal, {}, tz)).map((f) => f.k).includes('目录')), 'zh: the legacy words, 录制屏幕, the fold\'s 目录');
  const tv = read('src/lib/browser-trace-view.js');
  ok(verdictOf(['Profile', 'State', 'Who can use it', 'Disk · records', 'Maintenance', 'How long records are kept', '{n} director(ies) · {size}', '{n} profile(s) · {size} on disk'].every((k) => tv.includes(`t('${k}'`) && k in zh && k in ja)), 'the view\'s new words (column titles, Maintenance, the ⓘ, the heads) have zh + ja');
}

console.log('— ⑨ 主开发 r10441 (b): NOT READ IS NEVER EMPTY — a read of the linked VibeSpaces that did not answer keeps what was shown');
{
  const R = (r, had) => M.linkedReadOf(r, { hadRows: had });   // the PURE model's (the trace view's load draws through it)
  const two = { links: [{ id: 'pl-0000000a', name: 'Desk A' }, { id: 'pl-0000000b', name: 'Desk B' }] };
  const got = { read2: R(two, false), readEmpty: R({ links: [] }, true), failedHad: R({ error: 'server unreachable' }, true), failedFirst: R({ error: 'HTTP 503' }, false), none: R(null, true) };
  ok(got.read2.read && got.read2.shown && got.read2.links.length === 2 && got.readEmpty.read && !got.readEmpty.shown && got.readEmpty.links.length === 0
    && !got.failedHad.read && got.failedHad.shown && got.failedHad.kept && got.failedHad.links === null && !got.failedFirst.read && got.failedFirst.shown && !got.failedFirst.kept && !got.none.read && got.none.shown,
    '⑨ r10441 (b): a read that answered draws exactly its list (the section hidden only when that list is EMPTY); a read that did not answer keeps what was shown — the section stays and says so, never drawn as an empty list', got);
  // the section's own load: through linkedReadOf, and a read that did not answer returns BEFORE the rows are cleared
  const tv = read('src/lib/browser-trace-view.js');
  const ll = tv.slice(tv.indexOf('  async function loadLinked() {'), tv.indexOf('  loadLinked();\n'));
  ok(gateOf(ll.length > 200) && gateOf(/const lr = linkedReadOf\(r, \{ hadRows: linkedRows\.childElementCount > 0 \}\);/.test(ll)) && gateOf(/linkedUnread\.style\.display = lr\.shown \? '' : 'none'; linkedRows\.style\.display = lr\.shown \? '' : 'none';[^\n]*\n    if \(!lr\.read\) return;\n    linkedRows\.textContent = '';/.test(ll)) && verdictOf(!/linked\.style\.display = links\.length/.test(ll)),
    '⑨ the section\'s load draws through linkedReadOf: a read that did not answer says its line and returns before the rows are cleared (r12199: the owning rows and the unread line hide by it; the section itself stands for the asking part)');
  const k1 = 'The linked VibeSpaces could not be read just now', k2 = k1 + ' — the list below is from the last read that answered';
  for (const [lang, d] of [['zh', zh], ['ja', ja]]) ok(!!d[k1] && !!d[k2] && d[k1] !== k1 && d[k2] !== k2 && !/\d/.test(d[k1] + d[k2]), `⑨ the line in ${lang}, worded (none falls back to English), no number`, { k1: d[k1], k2: d[k2] });
  // RED: TODAY's FORM (主开发 r10441) — the failed read drawn as an empty list, the section hidden: a copy of the PURE model (it imports
  // nothing), the one edit anchored, loaded from a data URL
  const pm = read('src/lib/browser-panel-model.js');
  const todaysSrc = anchored(pm, "  return { read: false, links: null, shown: true, kept: !!hadRows };\n", "  return { read: true, links: [], shown: false, kept: false };   /* RED: today's form — a failed read drawn as an empty list */\n", 'the read that did not answer');
  const Mr = await import('data:text/javascript;base64,' + Buffer.from(todaysSrc).toString('base64'));
  const red = Mr.linkedReadOf({ error: 'server unreachable' }, { hadRows: true });
  ok(red.shown === false && red.read === true, 'RED (today\'s form: a failed read drawn as an empty list, the section hidden) — the ⑨ leg is red on it', red);
}

console.log('— ⑦ B-53df: the three RESTART doors say a refusal by its CODE (every code, in the device\'s words)');
{
  const en = tOf(null), tz = tOf(zh), tj = tOf(ja);
  const W = (r, t, label = 'Bank') => BM.restartRefusalWords(r, { label, human: BH.humanRefusalText }, t);
  const by = W({ code: 'browsing_yourself', error: 'raw' }, en);
  ok(by === BH.humanRefusalText('browsing_yourself', { label: 'Bank', act: 'restart' }) && gateOf(/then restart it/.test(by)) && W({ code: 'browsing_yourself' }, tz) !== by && verdictOf(W({ code: 'browsing_yourself' }, tz).includes('Bank')), 'browsing_yourself: the person\'s restart words (en; zh in its own words, the label kept)', by);
  const land = 'The browser kernel is being replaced — try again in a moment.';
  ok(W({ code: 'engine_kernel_landing', error: 'raw' }, en) === land && W({ code: 'engine_kernel_landing' }, tz) === zh[land] && W({ code: 'engine_kernel_landing' }, tj) === ja[land], 'engine_kernel_landing: en / zh / ja (the row\'s named code)');
  const un = "That engine's plugin did not answer — restart the plugin, then try again.";
  ok(W({ code: 'browser_engine_unanswered' }, tj) === ja[un] && W({ code: 'browser_build_missing' }, en) === BM.buildRefusalWords({ code: 'browser_build_missing' }, en), 'an engine / build refusal of the start inside the restart: the build words (ja; en)');
  const back = "That engine's plugin is starting again just now — try again in a few seconds.", soon = { code: 'engine_plugin_restarting' }, rowOf = (t) => BM.engineNote({ id: 'acme.engine', label: 'Acme', ...soon }, t);
  ok([en, tz, tj].every((t) => BM.buildRefusalWords(soon, t) === t(back) && rowOf(t) === t(back)) && zh[back] !== undefined && ja[back] !== undefined, 'row B-e523: an engine whose plugin starts again just now has its own words at a refused press and on its row (en, zh, ja)', [en, tz, tj].map(rowOf));
  ok(gateOf(/pid 4242/.test(W({ code: 'profile_locked', holderPid: 4242 }, en))) && W({ code: 'browser_unstable' }, tz) === zh['Its browser keeps closing — press Stop on its row first, then try again.'], 'profile_locked names the holder pid; browser_unstable in zh');
  ok(W({ code: 'launch_failed', error: 'chrome exited' }, en) === '' && W({ code: 'backend_no_key', error: 'x' }, en) === '' && W({ error: 'boom' }, en) === '' && W(null, en) === '', 'a launch failure (what failed and why — the server\'s facts), no code ⇒ no words — the door says the server\'s sentence');
  // 主开发 r15311 (2): a start whose time ran out — the ONE launch failure whose words are VibeSpace's own, said in the page's language at every door that shows a refused start
  { const P = require('../src/browser-profiles.js'), KEYS = [`the browser did not start: ${P.START_TIMED_OUT}`, `the browser did not start in time: ${P.START_NO_ANSWER}`], langs = [en, tz, tj], view = read('src/lib/browser-trace-view.js');
    const rows = KEYS.map((key) => { const r = { code: 'launch_failed', error: `Mac-one: ${key}` }, said = langs.map((t) => BF.startUnreadyWords(r.error, t)); return { key, r, said, press: langs.map((t, i) => M.useHereRefusal(r, { machine: 'Mac-one', unready: said[i] }, t)), door: langs.map((t) => BF.startSaid(r, t).error), card: langs.map((t) => PC.proposalStateText({ kind: 'site-reset', state: 'failed', outcome: { step: 'start', error: r.error } }, t)), tip: BF.browserFactWords(BF.browserFactFor({ browserKey: 'bk-0000000a', variant: 'D' }, { own: { state: 'failed', lastError: key } }), tz).tooltip }; });
    ok(rows.every((x) => x.said[0] === x.key && x.said[1] === zh[x.key] && x.said[2] === ja[x.key] && new Set(x.said).size === 3 && x.press.join() === x.said.join() && x.door.every((d, i) => d === `Mac-one: ${x.said[i]}`) && x.card.every((c, i) => c.includes(x.said[i])) && x.tip.includes(zh['Why it did not start: {error}'].replace('{error}', zh[x.key]))), 'the hub\'s very words are the page\'s keys: «Use it here», a door\'s answer (the machine\'s name kept), a proposal\'s card and the line «Why it did not start» say them in three languages', rows);
    const other = { code: 'launch_failed', error: 'the browser did not start: chrome exited' }, fine = { browser: { state: 'ready' } };
    ok(BF.startSaid(other, tz) === other && BF.startSaid(fine, tz) === fine && BF.startSaid(null, tz) === null && BF.startUnreadyWords(null, tz) === '' && BF.startText(other.error, tz) === other.error && BF.startText(null, tz) === '', 'another failure, a start that went through and no answer at all are handed on as they came');
    const closed = M.useHereRefusal({ ...rows[0].r, closed: true }, { machine: 'Mac-one', unready: rows[0].said[1] }, tz);
    ok(closed.includes(rows[0].said[1]) && closed !== rows[0].said[1] && closed.includes('Mac-one'), 'after a close the press says the close first', closed);
    // THE DOORS: every page request that may start a browser and shows what the hub answers is read through startSaid (the panel's acts share one; the switch has words of its own)
    const DOOR_RE = /await fetchJson\((?:`\/api\/browser\/(?:profiles|session|kept)\/\$\{[^`]*\}\/(?:browse|resume|restart|build)`|'\/api\/browser\/profiles\/' \+ encodeURIComponent\(p\.id\) \+ '\/browse')/g;
    const PAGES = { 'src/lib/browser-live-window.js': 3, 'src/lib/chat-renderers.js': 1, 'src/lib/browser-build-dialog.js': 1, 'src/lib/user-todos-actions.js': 1, 'src/lib/manage-agents.js': 1 };
    const raw = (src) => [...src.matchAll(DOOR_RE)].filter((m) => src.slice(m.index - 'startSaid('.length, m.index) !== 'startSaid(').length;
    const seen = Object.entries(PAGES).map(([file, n]) => { const src = read(file); return { file, n, doors: [...src.matchAll(DOOR_RE)].length, raw: raw(src), red: raw(src.split('startSaid(await ').join('(await ')) }; });
    ok(seen.every((x) => x.doors === x.n && x.raw === 0) && verdictOf(/const r = startSaid\(await fetchJson\(url, init\), t\);/.test(view)) && verdictOf(/unready: startUnreadyWords\(e && e\.error, t\)/.test(view)) && verdictOf(/st\.title = startText\(e\.lastError, t\)/.test(view)) && verdictOf(/'Live view unavailable: \{why\}', \{ why: startText\(m\.error \|\| m\.code, t\) \}/.test(read('src/lib/browser-live-window.js'))) && read('src/lib/browser-proposal-card.js').split('startText(').length === 4, 'each page door of a start is read through it: the answers, and what the hub pushes (a live view\'s status, a proposal\'s end)', seen);
    ok(seen.every((x) => x.red === x.n), 'RED (a door that shows the hub\'s answer as it came) is seen at each', seen); }
  const sh = "This profile's browser is shared with other conversations — restarting it would close their tabs too. Stop it from the Agent browser panel if that is what you want.";
  ok(W({ code: 'shared', error: 'x' }, en) === sh && W({ code: 'shared' }, tz) === zh[sh] && W({ code: 'browser_released' }, tj) === ja['That browser has not started yet — there is nothing to restart.'] && W({ code: 'not-found' }, tz) === zh['That browser is not there any more — there is nothing to restart.'],
    'the restart routes\' own codes in the device\'s words: `shared` (the live view\'s most common), `browser_released`, `not-found` (never «This profile no longer exists») — en / zh / ja');
  ok(W({ code: 'cap', n: 6 }, en) === '' && W({ code: 'remote_profile', machine: 'm' }, en) === '', 'cap / remote_profile ⇒ the server\'s sentence (their person words name Browse yourself)');
  // THE CODE CENSUS: every code humanRefusalText words is placed — a restart word (RESTART_HUMAN_CODES), the build words, or kept out by name
  const hsrc = read('src/browser-human.js');
  const body = hsrc.slice(hsrc.indexOf('function humanRefusalText('), hsrc.indexOf('function humanShareLine('));
  const codes = [...new Set([...body.matchAll(/case '([\w-]+)':/g)].map((m) => m[1]))];
  const OUT = new Set(['not-found', 'not_attachable', 'cap', 'remote_profile', 'not_browsing', 'not_web', 'not_your_tab', 'tabs_unreadable']); // Browse yourself's own (its window, its tabs, «pair it again to browse it») — no restart meets them with these words (not-found has the restart's own)
  const unplaced = codes.filter((c) => !BM.RESTART_HUMAN_CODES.includes(c) && !OUT.has(c) && BM.buildRefusalWords({ code: c }, en) === null);
  ok(codes.length >= 14 && !unplaced.length, `every humanRefusalText code is placed for the restart doors (${codes.length})`, unplaced);
  // THE DOORS: each routes its refusal through the picker before the server's sentence
  const doorsRaw = (src) => {
    const raw = [];
    const tv = src['src/lib/browser-trace-view.js'];
    const acts = [...tv.matchAll(/act\(`\/api\/browser\/profiles\/\$\{encodeURIComponent\(r\.id\)\}\/restart`[^\n]*/g)].map((m) => m[0]);
    if (acts.length !== 2 || acts.some((l) => !/t\('Could not restart the browser'\), restartWordsOf\(r\)\)/.test(l))) raw.push('browser-trace-view restart / restart-hold');
    if (!/reason: \(r && r\.error && typeof wordsOf === 'function' && wordsOf\(r\)\) \|\| \(r && r\.error\)/.test(tv) || !/restartRefusalWords\(r, \{ label: [^\n]*human: humanRefusalText, step: machineStepWords\([^\n]*\) \}, t\)/.test(tv)) raw.push('browser-trace-view act');
    const lv = src['src/lib/browser-live-window.js'];
    if (!/t\('Could not restart the browser: \{why\}', \{ why: restartRefusalWords\(r, \{ label: [^\n]*human: humanRefusalText, step: machineStepWords\([^\n]*\) \}, t\) \|\| String\(r\.error\) \}\)/.test(lv)) raw.push('browser-live-window restartBrowser');
    const ut = src['src/lib/user-todos-actions.js'];
    const blk = ut.slice(ut.indexOf("rec.action.type === 'browser-restart'"), ut.indexOf("rec.action.type === 'browser-restart'") + 1200);
    if (!/showToast\(\(r && r\.error && restartRefusalWords\(r, \{ label: String\(\(\(\(app\._browserProfiles && app\._browserProfiles\.profiles\) \|\| \[\]\)\.find\(\(x\) => x && x\.id === rec\.action\.profileId\)[^\n]*human: humanRefusalText \}, t\)\) \|\| \(r && r\.error\)/.test(blk)) raw.push('user-todos-actions browser-restart'); // the review: the item's profile NAMED (never «this profile»)
    return raw;
  };
  const FILES = ['src/lib/browser-trace-view.js', 'src/lib/browser-live-window.js', 'src/lib/user-todos-actions.js'];
  const now = Object.fromEntries(FILES.map((f) => [f, read(f)]));
  ok(!doorsRaw(now).length, 'the three doors (the panel\'s Restart + Restart to hold, the live view\'s Restart, the For-you item) word a refusal by its code', doorsRaw(now));
  // CONTROL: the doors as they were (r.error raw) — the census goes red on each
  const old = {
    'src/lib/browser-trace-view.js': now['src/lib/browser-trace-view.js'].split(", restartWordsOf(r));").join(');').replace("(r && r.error && typeof wordsOf === 'function' && wordsOf(r)) || ", ''),
    'src/lib/browser-live-window.js': now['src/lib/browser-live-window.js'].replace(/why: restartRefusalWords\(r, \{[^\n]*?\}, t\) \|\| String\(r\.error\)/, 'why: String(r.error)'),   // stale-pins: kept — the base's line, written back by this RED control
    'src/lib/user-todos-actions.js': now['src/lib/user-todos-actions.js'].replace(/\(r && r\.error && restartRefusalWords\(r, \{[^\n]*?\}, t\)\) \|\| /, ''),
  };
  ok(gateOf(FILES.every((f) => old[f] !== now[f])) && doorsRaw(old).length === 4, 'CONTROL: the doors printing r.error raw (the base\'s lines) are caught — all four (RED)', doorsRaw(old));
  // B-a470 (the review's MUST-FIX on B-53df × B-a470): an engine plugin's OWN error rides the refusal — the restart door QUOTES it, never «another version of the engine protocol»
  const FA = { status: 500, code: 'ERR_ACCESS_DENIED', message: 'Access to this API has been restricted.', permission: 'FileSystemRead', resource: '/usr/bin/python3', label: 'Kernel' };
  const qa = W({ code: 'browser_engine_protocol', error: 'raw', failed: FA }, en), qz = W({ code: 'browser_engine_protocol', failed: { ...FA, resource: null } }, tz);
  ok(gateOf(qa.includes('/usr/bin/python3')) && gateOf(qa.includes('ERR_ACCESS_DENIED')) && !/another version/.test(qa) && gateOf(qz.includes('ERR_ACCESS_DENIED')) && gateOf(qz.includes('文件夹之外')) && verdictOf(/another version/.test(W({ code: 'browser_engine_protocol' }, en))),
    'B-53df × B-a470: a restart refused by an engine plugin\'s own error QUOTES it (en with the path; zh) — the protocol words only without the fact', { qa, qz });
  // CONTROL (the picker): a copy without the person's words falls to the generic build sentence — caught
  const msrc = read('src/lib/browser-build-model.js');
  const cut = "  const own = typeof human === 'function' && RESTART_HUMAN_CODES.includes(code) ? human(code, facts, t) : '';";
  ok(verdictOf(msrc.includes(cut)), 'control setup: the picker\'s person-words line is where the control cuts');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-bpm-rs-'));
  const f = path.join(dir, 'browser-build-model.mjs');
  fs.writeFileSync(f, editAnchor(msrc, cut, "  const own = '';", "src/lib/browser-build-model.js"));
  const Mc = await import(f);
  ok(Mc.restartRefusalWords({ code: 'browsing_yourself' }, { label: 'Bank', human: BH.humanRefusalText }, en) !== by, 'CONTROL: a picker without the person\'s words says another sentence for browsing_yourself (RED)');
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log('— ⑦b row B-456e (主开发 r15909 (b)): what a paired machine refused is said by ONE table at the four presses — Stop, Restart, Delete, «Use it here»');
{
  const LANG = [null, zh, ja], NB = await import('../src/lib/browser-new-profile-model.js'), DOOR = await import('../src/lib/agent-update-door.js');
  const AT = { host: 'Mac-one', error: 'THE SERVER, IN ENGLISH' }, STATES = ['asked', 'unfiled', 'reading', 'unwritten', 'unsettled'];
  const refused = [...['profile_busy', 'browser_unread', 'owner_unwritable', 'host_unavailable', 'another_hub', 'owner_unknown', 'owner_unreadable'].map((code) => ({ code, ...AT })), ...STATES.map((hubState) => ({ code: 'hub_unnamed', hubState, ...AT }))];
  const inAll = (list, opts) => list.map((e) => LANG.map((d) => BM.machineRefusalWords(e, opts, tOf(d))));
  const whole = (rows) => rows.every((r) => r.every((x) => x && !/[{}]|THE SERVER/.test(x)) && new Set(r).size === LANG.length) && new Set(rows.map((r) => r[0])).size === rows.length;
  const said = inAll(refused, {});
  ok(whole(said) && said.every((r) => r.every((x) => x.includes('Mac-one'))), 'each refusal, and each state that keeps this VibeSpace from naming itself, has a sentence of its own with the machine\'s name, in three languages', said);
  const LEFT = ['profile_busy', 'browser_unread', 'running', 'host_unavailable', 'remove_unsupported', 'another_hub'], left = inAll(LEFT.map((code) => ({ code, ...AT })), { left: true });
  ok(whole(left) && left.every((r) => !/press/.test(r[0])), 'why a deleted profile\'s folder stayed there: the reason alone, in three languages, and no «press again» for a row that is gone', left);
  const none = [BM.machineRefusalWords({ code: 'profile_busy' }, {}, tOf(null)), BM.machineRefusalWords({ code: 'launch_failed', ...AT }, {}, tOf(null)), BM.machineRefusalWords({ code: 'hub_unnamed', ...AT }, {}, tOf(null)), BM.machineRefusalWords({ code: 'remove_failed', ...AT }, { left: true }, tOf(null)), BM.machineRefusalWords(null, {}, tOf(null))];
  ok(none.every((x) => x === ''), 'no machine to name, a code or a state the table does not know: no words, so the door says the server\'s sentence', none);
  // THE FOUR PRESSES, RUN: the page's own lines with stand-ins for the hub and the toast
  const tv = read('src/lib/browser-trace-view.js'), file = 'src/lib/browser-trace-view.js';
  const cut = (from, to) => { const i = tv.indexOf(from), j = tv.indexOf(to, i + from.length); if (i < 0 || j < 0) throw new Error(`the page's lines are not where this leg looks: ${from}`); return tv.slice(i, j); };
  const HELP = cut('async function act(url, init, what, wordsOf = null) {', 'export function openBrowserProfilesWindow('), STOP = cut('    stop: async (r) => {', '    // (r14992'), BACK = cut('    restart: async (r) => {', '\n') + '\n', DEL = cut('    delete: async (r) => {', '\n  };\n'), USE = cut("    'use-here': async (r) => {", "    'restart-hold': async (r) => {");
  const pressed = async (which, answer, { d = null, src = HELP, look = null, isAgentOld = DOOR.isAgentOld } = {}) => {
    const toasts = [], T = tOf(d), st = { busy: false };
    const w = { t: T, st, app: {}, fetchJson: async (u) => (look && u.endsWith('/owner') ? look : answer), startSaid: BF.startSaid, PROXY_REFUSALS: [], sayProxyRefusal: () => { }, showToast: (text, o = {}) => { toasts.push({ text, type: o.type || 'info', door: o.action || null }); return { remove() { } }; }, showConfirmDialog: async () => true, load: () => { }, sayStop: () => { }, stoppedNow: () => { },
      restartRefusalWords: BM.restartRefusalWords, machineRefusalWords: BM.machineRefusalWords, humanRefusalText: BH.humanRefusalText, usersOf: () => [], deleteRequest: M.deleteRequest, deleteRefusal: M.deleteRefusal,
      pressUseHere: M.pressUseHere, useHereConfirm: M.useHereConfirm, useHereRefusal: M.useHereRefusal, startUnreadyWords: BF.startUnreadyWords, agoText: TV.agoText, isAgentOld, agentUpdateAction: (machine) => ({ machine }), machineStepWords: NB.machineStepWords };
    await new Function(...Object.keys(w), `${src}\nreturn ({ ${STOP}${BACK}${USE}${DEL} })[${JSON.stringify(which)}];`)(...Object.values(w))({ id: 'bp-00000004', label: 'Bank', host: 'Mac-one' });
    return toasts;
  };
  const free = { owner: { state: 'none', name: null, at: null, running: false, exists: false, machine: 'Mac-one', shown: 'n' } }, ACTS = ['stop', 'restart', 'delete', 'use-here'];
  const runs = []; for (const act of ACTS) for (const [i, e] of refused.entries()) for (const [k, d] of LANG.entries()) { const e1 = { ...e }; if (e.code !== 'host_unavailable') delete e1.host; /* that one is said of a machine the answer names (r15943 (a)) */ const got = (await pressed(act, e1, { d, look: free })).filter((x) => x.type === 'error'); runs.push({ act, code: e.hubState || e.code, k, ok: got.length === 1 && got[0].text.includes(said[i][k]) && !/THE SERVER/.test(got[0].text), got }); }
  ok(runs.length === ACTS.length * refused.length * LANG.length && runs.every((x) => x.ok), `the four presses run: every refusal is said once, in the page's words and language (${runs.length} presses)`, runs.filter((x) => !x.ok).slice(0, 4));
  const other = await pressed('stop', { code: 'odd', error: 'its driver said odd' }), local = await pressed('stop', { code: 'profile_busy', error: 'its own words' }, { src: HELP.replace("String((row && row.host) || '')", "''") });
  ok(other.length === 1 && /its driver said odd/.test(other[0].text) && local.length === 1 && /its own words/.test(local[0].text), 'a refusal the table does not know, and one with no machine, keep the server\'s sentence', { other, local });
  const blind = editAnchor(HELP, 'const machineWordsOf = (row) => (r) => machineRefusalWords(r, { machine: hostOf(row) }, t);', "const machineWordsOf = (row) => (r) => '';", file), r1 = await pressed('stop', refused[0], { d: zh, src: blind }), r2 = await pressed('delete', refused[0], { d: ja, src: blind }), r3 = await pressed('restart', refused[0], { d: zh, src: editAnchor(HELP, "machine: hostOf(row), human: humanRefusalText", 'human: humanRefusalText', file) }), r3b = await pressed('restart', { code: 'profile_busy', error: AT.error }, { d: zh, src: editAnchor(HELP, "machine: hostOf(row), human: humanRefusalText", 'human: humanRefusalText', file) });
  ok([r1, r2, r3b].every((x) => x.length === 1 && /THE SERVER, IN ENGLISH/.test(x[0].text)) && !/THE SERVER/.test(r3[0].text), 'RED (a Stop, a Delete, a Restart that do not read the table): the person reads the server\'s English sentence — a Restart only where the answer names no machine either', { r1, r2, r3, r3b });
  // 主开发 r15943 (a): this side cannot read its list of machines: nobody was asked, so the page keeps the server's sentence, whatever row it was pressed on
  const mine = []; for (const act of ACTS) mine.push(...(await pressed(act, { code: 'host_unavailable', error: 'the paired machines cannot be read right now' }, { d: zh, look: free })).filter((x) => x.type === 'error'));
  const { mod: Loose, done } = await (async () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-bpm-at-')), f = path.join(dir, 'browser-build-model.mjs'); fs.writeFileSync(f, editAnchor(read('src/lib/browser-build-model.js'), "case 'host_unavailable': return e.host ? t(", "case 'host_unavailable': return at ? t(", 'src/lib/browser-build-model.js')); return { mod: await import(f), done: () => fs.rmSync(dir, { recursive: true, force: true }) }; })();
  ok(mine.length === ACTS.length && mine.every((x) => /cannot be read right now/.test(x.text)), 'an answer of «not available» that names no machine keeps the server\'s sentence at the four presses', mine);
  ok(/did not answer/.test(Loose.machineRefusalWords({ code: 'host_unavailable' }, { machine: 'Mac-one' }, tOf(null))), 'RED (the row\'s own machine named for it): a machine nobody asked is said not to have answered'); done();
  // …and a machine with no browser to run, met by a Restart: the one command, in the page's language
  const none1 = [], step = { code: 'browser_cli_missing', shell: 'bash', command: 'npm install -g agent-browser', machine: 'Mac-one' }; for (const d of LANG) none1.push(...await pressed('restart', { code: 'browser_cli_missing', error: AT.error, step }, { d }));
  const none0 = await pressed('restart', { code: 'browser_cli_missing', error: AT.error, step }, { d: zh, src: editAnchor(HELP, ', step: machineStepWords(r && r.step, { machine: hostOf(row), t })', '', file) });
  ok(none1.length === 3 && new Set(none1.map((x) => x.text)).size === 3 && none1.every((x) => x.text.includes('npm install -g agent-browser') && x.text.includes('Mac-one') && !/THE SERVER/.test(x.text)) && none0.length === 1 && /THE SERVER/.test(none0[0].text), 'a Restart on a machine with no browser tool says the one command to run there, in three languages (RED: the step not handed on, the server\'s English sentence)', { none1, none0 });
  // WHAT A DELETE LEFT THERE, run: the reason in the page's language; no answer in time is not told as «was left there»
  const gone = (code, more = {}) => ({ machine: { host: 'Mac-one', removed: false, dir: 'x', code, left: 'THE SERVER, IN ENGLISH', ...more } });
  const stay = []; for (const [i, code] of LEFT.entries()) for (const [k, d] of LANG.entries()) { const got = await pressed('delete', gone(code), { d }); stay.push({ code, k, ok: got.length === 1 && got[0].type === 'warn' && got[0].text.includes(left[i][k]) && !/THE SERVER/.test(got[0].text), got }); }
  ok(stay.length === LEFT.length * LANG.length && stay.every((x) => x.ok), 'a Delete whose folder stayed there says why, in the page\'s language', stay.filter((x) => !x.ok).slice(0, 3));
  const doors = stay.filter((x) => x.got.some((y) => y.door)), shut = await pressed('delete', gone('remove_unsupported'), { isAgentOld: (c) => c !== 'remove_unsupported' && DOOR.isAgentOld(c) });
  ok(doors.length === LANG.length && doors.every((x) => x.code === 'remove_unsupported' && x.got[0].door.machine === 'Mac-one'), 'an agent too old to delete the folder: that toast alone carries «Update its agent…», for that machine', doors);
  ok(shut.length === 1 && shut[0].text === doors[0].got[0].text && !shut[0].door, 'RED (the code not among those that open the door): the toast names an old agent and offers no way on', shut);
  const late = []; for (const d of LANG) late.push(...await pressed('delete', gone('remove_unanswered'), { d }));
  const odd = await pressed('delete', gone('remove_failed'), { d: zh });
  ok(late.length === 3 && new Set(late.map((x) => x.text)).size === 3 && late.every((x) => x.type === 'warn' && x.text.includes('Mac-one') && !/THE SERVER/.test(x.text)) && /may still be deleting/.test(late[0].text) && !/was left there/.test(late[0].text) && odd.length === 1 && /THE SERVER/.test(odd[0].text), 'a machine that had not answered when VibeSpace stopped waiting: «may still be deleting it», in three languages, never «was left there»; what only the machine knows stays its own sentence', { late, odd });
  const DELR = editAnchor(DEL, "else if (res && res.machine && res.machine.code === 'remove_unanswered')", "else if (res && res.machine && res.machine.code === 'never')", file), T0 = [];
  { const w = { t: tOf(null), fetchJson: async () => gone('remove_unanswered'), startSaid: BF.startSaid, PROXY_REFUSALS: [], sayProxyRefusal: () => { }, showToast: (text) => { T0.push(text); }, showConfirmDialog: async () => true, load: () => { }, restartRefusalWords: BM.restartRefusalWords, machineRefusalWords: BM.machineRefusalWords, humanRefusalText: BH.humanRefusalText, usersOf: () => [], deleteRequest: M.deleteRequest, deleteRefusal: M.deleteRefusal, isAgentOld: DOOR.isAgentOld };
    await new Function(...Object.keys(w), `${HELP}\nreturn ({ ${DELR} }).delete;`)(...Object.values(w))({ id: 'bp-00000004', label: 'Bank', host: 'Mac-one' }); }
  ok(T0.length === 1 && /was left there/.test(T0[0]), 'RED (the removal\'s silence told as before): «was left there», while the machine may still be deleting it', T0);
  // the browsing window's own doors: its Quits and its list's Stop read the same table
  const lv = read('src/lib/browser-live-window.js'), quit = "t('Could not quit the browser: {why}', { why: machineRefusalWords(r, {}, t) || ", bare = lv.split("t('Could not quit the browser: {why}', { why: ").length - 1;
  ok(bare === 3 && lv.split(quit).length - 1 === bare && lv.split("act: 'stop' }, t) : (machineRefusalWords(r, {}, t) || ").length === 2, 'the browsing window\'s Quit presses and its list\'s Stop say a machine\'s refusal by the same table', { bare });
}

console.log('— ⑧ row B-d62d (主开发 r9685 (3) / r10204 (14)): a FAILED START\'s clause, per case and kind, in en, zh and ja');
{
  const line = (openLeft, t) => (M.stateLines({}, { openLeft, w: { t } }).find((l) => l.key === 'open-left') || {}).text || '';
  const C = { endedN: { what: 'ended', kind: 'named' }, endedC: { what: 'ended', kind: 'conversation' }, silentN: { what: 'silent', kind: 'named' }, silentC: { what: 'silent', kind: 'conversation' },
    foundN: { what: 'found', kind: 'named' }, foundOther: { what: 'found', kind: 'named', other: true }, unreadN: { what: 'unread', kind: 'named' }, unreadC: { what: 'unread', kind: 'conversation' },
    // 主开发 r10382 (2) and (4): no folder compared; an ended driver process whose browser was not read, not found or not ended in time
    foundUnknown: { what: 'found', kind: 'named', folderUnknown: true }, endedBrowser: { what: 'ended', kind: 'named', browserLeft: true },
    late: { what: 'late', kind: 'named' } };   // 主开发 r15352: a paired machine's start that we stopped waiting for
  const en = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, line(v, tOf(null))]));
  ok(/was ended/.test(en.endedN) && en.endedC === en.endedN && /the next Stop or start ends it once it answers/.test(en.silentN) && en.late === 'its browser may still be running — the next start joins it' && /ends by itself when idle, or this conversation's next start takes it over/.test(en.silentC)
    && /found in its folder was not opened by this start — left as found/.test(en.foundN) && /from another folder — not proven this start's, left as found/.test(en.foundOther)
    && /could not read when this start began/.test(en.unreadN) && /— if one stands, it was left$/.test(en.unreadN) && !/running/.test(en.unreadN) && /ends by itself when idle/.test(en.unreadC)
    && /this start's own folder is not known, so no folder was compared — not proven this start's, left as found/.test(en.foundUnknown) && !/another folder/.test(en.foundUnknown)
    && /^The driver process this start opened was ended; its browser could not be read or ended in time, so it may still be standing$/.test(en.endedBrowser) && line(null, tOf(null)) === '' && line({ what: 'none', kind: 'named' }, tOf(null)) === '' && !Object.values(en).some((x) => /\d{2,}/.test(x)),
    'the clause says what is true for each case and kind — ended; not answered (a named profile: the next Stop or start ends it; a paired machine\'s: its browser may still be running, and the next start joins it, r15352; a conversation\'s own: it ends by itself when idle, or its next start takes it over); found and left (in its own folder, answering from another, or with no folder compared — 主开发 r10382 (2)); the start\'s moment unread, saying no process runs (r10382 (1)); an end whose browser was not read or ended (r10382 (4)) — and names no number', en);
  for (const [lang, d] of [['zh', zh], ['ja', ja]]) {
    const got = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, line(v, tOf(d))]));
    ok(Object.keys(C).every((k) => !!got[k] && got[k] !== en[k]) && !Object.values(got).some((x) => /\d{2,}/.test(x)), `the clause in ${lang}: every case and kind is worded in ${lang} (none falls back to English), no number`, got);
  }
  // WIRING (the rows themselves are read through the keeper's own list() and ephemerals() in the heavy test-browser-failed-start):
  // BOTH rows draw the clause through the ONE reader, and a drawn named row is rebuilt when its clause comes or goes
  const tv = read('src/lib/browser-trace-view.js');
  const erow = tv.slice(tv.indexOf('  function ephemeralRow(e) {'), tv.indexOf('  function orphanRow(o) {'));
  ok(gateOf(/export function openLeftLineOf\(row, w = \{ t \}\)/.test(tv)) && gateOf(/const ol = openLeftLineOf\(e, WORDS\); if \(ol\) st\.appendChild\(el\('div', 'bprof-open-left', ol\.text\)\)/.test(erow))
    && gateOf(/function openLeftOf\(id\) \{[^\n]*return openLeftLineOf\(b\) \? b\.openLeft : null; \}/.test(tv)) && verdictOf(/const rowSig = [^\n]*autoDialogsOf\(r\), openLeftOf\(r\.id\), heldOf\(r\.id\), runningBuildOf\(r\.id\)\]\); \};/.test(tv)),
    'the conversation\'s row and the named row each draw the clause through openLeftLineOf, and the named row\'s keyed signature carries it (a row drawn before the failure is rebuilt with it, and when Stop clears it)');
  ok(TV.openLeftLineOf({ state: 'failed', openLeft: { what: 'ended', kind: 'conversation' } }) !== null && TV.openLeftLineOf({ state: 'ready', openLeft: { what: 'ended', kind: 'named' } }) === null && TV.openLeftLineOf(null) === null,
    'the one reader: a failed row\'s clause, nothing for a row no longer failed (Stop cleared it) or none');
}

// 主开发 r15769: A REFUSED STOP SAYS WHAT WAS NOT ENDED, WHY, AND THE ONE ACT THAT MAKES STOP WORK — one sentence in the three languages, on the toast and
// first on the row; and the act it names has its button: the same Stop stays in the row's menu while something a Stop named still stands
console.log('— r15769: a refused Stop: what, why, and the one act');
{
  const rec = { state: 'failed', standing: true, standingBy: { what: 'unproven', procs: [{ pid: 4000777, starttime: '5' }, { pid: 4000778, starttime: '6' }] } }, row = { ...P.market, live: false };
  const there = { ...rec, standingBy: { what: 'elsewhere', folder: '/srv/other/data', procs: [{ pid: 4000777, starttime: '5' }] } }, langs = [null, zh, ja];
  const said = langs.map((d) => M.standsText(rec, tOf(d))), saidThere = langs.map((d) => M.standsText(there, tOf(d))), stop = (r, more, Mm = M) => Mm.rowMenu(r, x(r, more)).filter((m) => m.id === 'stop');
  ok(said[0] === 'Something still runs on this profile (process 4000777, 4000778) and was not ended, because VibeSpace cannot prove that it started it — end it on the machine VibeSpace runs on (a VibeSpace terminal window there will do), then press Stop again' && new Set(said).size === 3 && said.every((s) => /4000777, 4000778/.test(s)), 'the sentence names every such process, why, and the one act, in en, zh and ja', said);
  ok(/because it seems to have been started from another VibeSpace folder \(\/srv\/other\/data\) — stop it in that VibeSpace, or end it by hand if that one is gone, then press Stop again$/.test(saidThere[0]) && new Set(saidThere).size === 3 && saidThere.every((s) => /4000777/.test(s) && s.includes('/srv/other/data')), 'what seems another VibeSpace\'s is said as that, with the folder: the act is another one', saidThere);
  ok([{ ...rec, state: 'stopped' }, { ...rec, state: 'ready' }, { ...rec, standing: undefined }, { ...rec, standingBy: null }, { ...rec, state: 'stopped', standingBy: { what: 'unproven', procs: [] } }, { ...rec, standingBy: { what: 'unproven' } }, null].every((b) => M.standsText(b, tOf(null)) === ''), 'nothing is said of a record that stopped or runs, or whose Stop named no such process');
  const none0 = ['unproven', 'elsewhere'].map((what) => langs.map((d) => M.standsText({ ...rec, standingBy: { what, folder: '/srv/other/data', procs: [] } }, tOf(d))));
  ok(none0[0][0] === 'This browser is not marked as stopped yet — press Stop again, and VibeSpace checks whether anything still runs on this profile' && new Set(none0[0]).size === 3 && none0[1].join() === none0[0].join(), 'with none of them left to name, the row asks for the press that looks again, and does not say stopped', none0);
  const notRead = langs.map((d) => M.standsText({ ...rec, standingBy: { what: 'unread', procs: [] } }, tOf(d)));
  ok(notRead[0] === 'VibeSpace could not read what runs on this machine, so it is not known whether something still runs on this profile — press Stop again, and VibeSpace looks once more' && new Set(notRead).size === 3 && !notRead.some((s) => none0[0].includes(s)), '主开发 r18014: where what runs there could not be read, the row says that it is not known, in the three languages', notRead);
  const toast = TV.stopToastOf({ browser: rec }, 'Bank'), plain = TV.stopToastOf({ browser: { state: 'failed', standing: true } }, 'Bank');
  ok(toast.type === 'error' && toast.text === `Bank — ${said[0]}` && plain.type === 'error' && /^Bank is NOT stopped/.test(plain.text), 'the press is answered with it; what stands for another reason keeps its own words', { toast, plain });
  const openLeft = { what: 'silent', kind: 'named', at: 1 }, st = M.stateLines(row, x(row, { standing: rec, openLeft })), l2 = M.rowLine(row, x(row, { standing: rec, openLeft })).state.l2;
  ok(st.filter((l) => l.key === 'stands').length === 1 && !st.some((l) => l.key === 'open-left') && l2.key === 'stands' && l2.tone === 'warn' && l2.text === said[0], 'the row says it first, and no more that the next Stop ends it', st);
  ok(!M.stateLines(row, x(row)).some((l) => l.key === 'stands') && M.stateLines(row, x(row, { openLeft })).some((l) => l.key === 'open-left') && !M.stateLines(row, x(row, { standing: rec, held: { whose: 'unproven', endable: true } })).some((l) => l.key === 'stands'), 'no such words where no Stop was refused, nor on a row set aside, which has its own');
  ok(stop(row, { standing: rec }).length === 1 && stop(row, {}).length === 0 && stop({ ...row, live: true }, { standing: rec }).length === 1 && stop(row, { standing: rec, held: { whose: 'unproven', endable: true } }).length === 0, 'its Stop stays in the menu, once; a row at rest offers none, and one set aside has its End');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-bpm-st-')), f = path.join(dir, 'browser-panel-model.mjs'), src = read('src/lib/browser-panel-model.js');
  fs.writeFileSync(f, editAnchor(editAnchor(src, "if (r.live || (x.standing && !x.held)) out.push({ id: 'stop',", "if (r.live /* RED: a running row alone */) out.push({ id: 'stop',", 'src/lib/browser-panel-model.js'), "if (!stands && x.openLeft && ", "if (true /* RED: beside the sentence */ && x.openLeft && ", 'src/lib/browser-panel-model.js'));
  const R = await import(f), none = stop(row, { standing: rec }, R), both = R.stateLines(row, x(row, { standing: rec, openLeft })); fs.rmSync(dir, { recursive: true, force: true });
  ok(none.length === 0 && both.some((l) => l.key === 'open-left'), 'RED (Stop for a running row alone, the older clause kept): the sentence says «press Stop again» and the row has no Stop, and it says beside it that the next Stop ends it', { none, both });
  const tv = read('src/lib/browser-trace-view.js');
  ok(tv.includes('standing: standingOf(r.id),') && verdictOf(/const rowSig = [^\n]*standingOf\(r\.id\)[^\n]*\]\); \};/.test(tv)) && tv.includes("b.state === 'failed' && b.standing ?"), 'it is read off the record the digest carries, while that is still the failed one, and redraws the row');
  ok(/delete rest\.standingBy;/.test(read('src/server/browser-keeper.js').split('function agentBrowserView(rec) {')[1].split('\n  }\n')[0]), 'an agent is not handed that fact: what the row asks is the person\'s to do');
}

// B-ae8c (主开发 r11922 (a) + (b)): AN ID THE JOURNAL PRINTS IS AN ID A PERSON CAN SEE AND COPY AT THE THING IT NAMES — the profile's
// Rename… dialog holds ONE read-only ID line with the copy control Session Properties uses; Session Properties' ID section holds the
// conversation's browser key, only for a conversation that has one; the new word in the three languages
{
  const tv = read('src/lib/browser-trace-view.js'), u = read('src/lib/utils.js'), sp = read('src/lib/session-props.js'), zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const ren = (tv.match(/ {4}rename: async \(r\) => \{[\s\S]{0,1200}?\n {4}\},/) || [''])[0];
  ok(/showInputDialog\(\{[^\n]*rows: \[\{ label: t\('ID'\), value: String\(r\.id\) \}\] \}\)/.test(ren), "B-ae8c (a): the profile's Rename… dialog shows its ID in one read-only line", ren.slice(0, 240));
  const inp = (u.match(/export function showInputDialog\([\s\S]{0,6000}?\n {4}okBtn\.onclick = submit;/) || [''])[0];
  ok(/for \(const rw of Array\.isArray\(rows\) \? rows : \[\]\)/.test(inp) && /session-detail-value session-detail-copyable/.test(inp) && /copyText\(String\(rw\.value\)\)/.test(inp) && /t\('Click to copy'\)/.test(inp) && /t\('Copied!'\)/.test(inp),
    "B-ae8c (a): the input dialog's read-only lines take the copy control Session Properties uses (its class, its words, its copy)");
  ok(/if \(\/\^bk-\[0-9a-f\]\{8\}\$\/\.test\(String\(s\.browserKey \|\| ''\)\)\) row\(idSec, t\('Browser key'\), escHtml\(s\.browserKey\), \{ copy: s\.browserKey \}\);/.test(sp),
    "B-ae8c (b): Session Properties' ID section shows the conversation's browser key with its copy control — only for one that has one");
  ok(zh.includes('"Browser key": "浏览器标识"') && ja.includes('"Browser key": "ブラウザ識別子"'), 'B-ae8c (b): «Browser key» in zh and ja');
}

console.log('— row B-ae8c (主开发 r12154 (2), r12523): the sites a profile\'s proxy refused, ONE line on its row; where its list is changed, with its door');
{
  const w = { t: (s0, p) => String(s0).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m)), settingName: (key) => (key === 'plugin.kx.egressAllowlist' ? { label: 'Sites it may visit' } : null) };
  const two = { id: 'bp-0000aaaa', state: 'ready', refused: { recent: [{ site: 'cdn.example', code: 'not_listed', at: 2 }, { site: 'api.example', code: 'list_unread', at: 1 }], more: 0, setting: 'plugin.kx.egressAllowlist' } };
  const l2 = M.refusedLine(two, { w });
  ok(!!l2 && l2.key === 'refused' && l2.text === 'Refused here: cdn.example (not on its list), api.example (its list could not be read)', 'two refusals: the sites newest first, each with the reason in a person\'s words', l2);
  const st = M.stateLines(two, { w });
  // r12722 s3: the refused line stands AFTER the closed and why lines — a closed browser's row says why it closed first
  const wy = { ...w, why: () => 'it closed by itself' };
  const order = (r0) => M.stateLines(r0, { w: wy }).map((x) => x.key).filter((k) => ['closed', 'why', 'refused'].includes(k)).join(',');
  const face = (r0) => ((M.rowLine(r0, { w: wy }).state || {}).l2 || {}).key || null;
  ok(order({ ...two, browserClosed: true }) === 'closed,refused' && order(two) === 'refused,why' && face(two) === 'refused' && face({ ...two, browserClosed: true }) === 'closed',
    'r12729: the refused line is the FACE of an open row with a why (its second line, before the why); a closed browser\'s row says why it closed first', { closed: order({ ...two, browserClosed: true }), open: order(two), faceOpen: face(two), faceClosed: face({ ...two, browserClosed: true }) });
  ok(st.length >= 1 && st[0].key === 'refused', 'the line is a state line of the row (with nothing more urgent, the row\'s second line)', st.map((x) => x.key));
  const wh = M.refusedWhere(two, { w });
  ok(!!wh && wh.words === 'Its list is «Sites it may visit»' && wh.setting === 'plugin.kx.egressAllowlist' && !/Settings ›|→/.test(wh.words), 'r12523 (c): where its list is changed — the setting by its own name, for the house\'s settings door beside it (never a menu path in words)', wh);
  const many = { ...two, refused: { ...two.refused, recent: [...two.refused.recent, { site: 'x.example', code: 'list_empty', at: 0 }], more: 4 } };
  ok(/x\.example \(its list is empty\) and 4 more$/.test(M.refusedLine(many, { w }).text), 'bounded with no control: the latest three by name, the rest as a count in words', M.refusedLine(many, { w }).text);
  const none = { id: 'bp-0000bbbb', state: 'ready', refused: null };
  ok(M.refusedLine(none, { w }) === null && M.refusedWhere(none, { w }) === null && !M.stateLines(none, { w }).some((x) => x.key === 'refused') && M.refusedLine({ ...none, refused: { recent: [], more: 0 } }, { w }) === null,
    'none refused: no line at all (no empty line, no greyed line), and no door');
  const own = { ...two, refused: { recent: [{ site: 'shop.example', code: 'proxy_refused', at: 2 }, { site: 'localhost', code: 'local_address', at: 1 }], more: 0, setting: null } };
  ok(M.refusedLine(own, { w }).text === 'Refused here: shop.example (the profile\'s own proxy refused it), localhost (a local address — never reached through it)' && M.refusedWhere(own, { w }) === null,
    'r12523 (b): a refusal the profile\'s own proxy made says so — never «not on its list»; a profile with no list names no setting', M.refusedLine(own, { w }).text);
  const off = { ...two, refused: { ...two.refused, setting: 'plugin.gone.egressAllowlist' } };
  const whOff = M.refusedWhere(off, { w });
  ok(!!whOff && whOff.words === 'Its list is a setting of the plugin that provides this browser' && whOff.setting === null, 'a list whose setting row is not shown (its plugin off): said as the plugin\'s setting, no door to a row that is not there', whOff);
  const mark = { ...two, refused: { recent: [{ site: '<img src=x onerror=alert(1)>.example', code: 'not_listed', at: 1 }], more: 0, setting: null } };
  ok(M.refusedLine(mark, { w }).text.includes('<img src=x onerror=alert(1)>.example'), 'a site holding markup stays its characters in the line\'s TEXT (the view sets it as text; the picture suite reads it drawn)');
  const VSRC = fs.readFileSync(path.join(REPO, 'src/lib/browser-trace-view.js'), 'utf8');
  ok(/settingName: \(key\) => \{ const row = SETTINGS_SCHEMA\[key\];/.test(VSRC) && /^import \{ SETTINGS_SCHEMA \} from '\.\/settings-schema\.js';/m.test(VSRC)
    && /const rw = refusedWhere\(r, x\); if \(rw\) \{ const d = rw\.setting \? settingsDoor\(app, rw\.setting, \{ kind: 'secondary' \}\) : null; const nl = needLine\(\{ words: rw\.words, tone: 'need', doors: d \? \[d\] : \[\] \}\);/.test(VSRC),
    'the view names the list\'s setting from the Settings window\'s own schema, and draws where it is changed as a need line with the house\'s settings door');
}

{ // 主开发 r18896: a folder on its way aside while the data drive has not answered: its words, and what became of it
  const fill = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && k in p ? String(p[k]) : m)), clock = (ms) => `at ${ms}`, g = { dir: '/b/one', kind: 'profile', label: 'Shop', since: 50, why: 'no answer' };
  const quiet = M.goingWords(g, { t: fill, clock }), no = M.goingWords({ ...g, why: 'refused', code: 'ENOSPC' }, { t: fill, clock });
  ok(quiet.line === 'Being removed since at 50. The data drive has not answered yet; it finishes by itself.' && no.line === 'Being removed since at 50. The data drive refused the change (ENOSPC); it is tried again by itself.' && quiet.title === no.title && quiet.title === 'Until then its folder stays where it is.', 'on its way aside: since when, and which of the two cases, no answer yet or the drive\'s own no', { quiet, no });
  // the sentence of the press (主开发 r19063), and the refusal of a conversation whose own folder it is, from the route to the page's words
  const cut = (f, from, to) => { const s = fs.readFileSync(path.join(REPO, f), 'utf8'), i = s.indexOf(from); return s.slice(i, s.indexOf(to, i) + to.length).replace(/^export /, ''); };
  const SAY = cut('src/lib/utils.js', 'export function sayNotOnDisk(body) {', '\n}\n'), saysOf = (src) => { const said = []; new Function('showToast', 't', `${src}\nreturn sayNotOnDisk;`)((x) => said.push(x), (x) => x)({ notOnDisk: true, code: 'removal-not-on-disk' }); return said.join(); };
  const s1 = saysOf(SAY), s0 = saysOf(anchored(SAY, "if (body.code === 'removal-not-on-disk')", 'if (false)', 'the code has no sentence of its own'));
  ok(s1 === 'Being removed. It finishes by itself when the data drive answers (it is slow or failing). If VibeSpace restarts before that, it may be back in the list.' && /a restart before then loses it/.test(s0), 'a press the drive has not answered is told what goes on, and what a restart may bring; RED (no sentence of its own): that a restart loses it', { s1, s0 });
  const why = new Function('t', `${cut('src/lib/browser-live-window.js', '  function resumeWhy(r) {', '\n  }\n')}\nreturn resumeWhy;`)((x) => x), sent = {}; require(path.join(REPO, 'src/routes/browser.js')).fail({ headersSent: false, status(n) { sent.status = n; return this; }, json(b) { sent.body = b; return this; } }, Object.assign(new Error('the folder is being removed'), { code: 'folder_leaving' }));
  ok(sent.status === 409 && !!sent.body && sent.body.code === 'folder_leaving' && why(sent.body) === 'its folder is being removed — try again in a moment', 'a conversation whose own browser had that folder: refused by its own code, and the page has words for it', { sent, why: why(sent.body) });
  const two = { dir: '/b/two', kind: 'folder', label: 'two', since: 60, why: 'no answer' }, three = { ...two, dir: '/b/three', label: 'three' };
  const view = { going: [three], forgotten: [{ from: '/b/one', dir: '/b/one.forgotten-9', at: 90 }, { from: '/b/two', dir: '/b/two.forgotten-1', at: 1 }] };
  ok(JSON.stringify(M.goingEnded([g, two, three], view)) === JSON.stringify([{ kind: 'profile', label: 'Shop', from: '/b/one', to: '/b/one.forgotten-9' }]) && M.goingEnded(undefined, view).length === 0 && M.goingEnded([g], null).length === 0,
    'the drive answered: each that was shown and lies aside now, with where; not one still on its way, and not one with no new place (it stayed, or VibeSpace ended first: an older set-aside of the same folder is not its own)', M.goingEnded([g, two, three], view));
}

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass}${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
