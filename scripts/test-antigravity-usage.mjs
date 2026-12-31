#!/usr/bin/env node
// AN ANTIGRAVITY ACCOUNT SHOWS ITS USAGE AFTER RE-CHECK (lane antigravity-card-fixes, the owner 2026-10-20: the
// Antigravity card showed no usage anywhere). Commit 3 of lane antigravity-harness shipped the judge and the capture kit
// but no reading — the payload's shape needed a signed-in capture. 主开发 captured it (agy 1.4.3, a signed-in Personal
// Ultra account on its HOME root: `agy -p /usage --output-format json` answered WITHOUT a turn), redacted, committed as
// scripts/fixtures/antigravity-usage-1.4.3.json — the ONLY input here (no real agy, no real login).
//   ① the fixture → the typed LIMIT SET (src/quota-model.js): one limit per group as agy names it, a 5h and a 7d window
//      each with its reset, provenance 'cli-usage', agy's window names carried; a partly used variant;
//   ② THE STOP RULE: the same payload with any sign of a turn ⇒ turn-started (never a reading);
//   ③ NEVER GUESSED: every field the capture states, broken one at a time ⇒ 'unparsed';
//   ④ THE DOOR (src/server/cli-usage-door.js) — the real accounts store, the real descriptor, the fake agy
//      (scripts/fixtures/antigravity-agy answering the capture): a person's press reads ONE account once in its own HOME
//      root (the bus disabled, the empty login dir as cwd) and writes through the one write path; an agent, a second
//      press inside the minute, the setting off, a signed-out account, a missing CLI ⇒ refused, agy never runs; a
//      turn-shaped answer ⇒ STOP, nothing written;
//   ⑤ THE CARD: the reading as the roster's donuts (the shared renderer, agy's words in the tooltips), the 'home' stamp
//      the 8 s poll repaints;
//   ⑥ NEVER A TIMER: no probe rung (the auto-cli loop's gate is 'cli-usage'), no limit signal, one door, one caller;
//      no vendor host in the door (test-vendor-whitelist counts HTTP calls — a local CLI spawn is not one);
//   ⑦ NEGATIVE CONTROLS: a parser copy that GUESSES a missing fraction ⇒ ③ RED; a door copy without the STOP ⇒ ④ RED;
//      a door copy without the minute's pace ⇒ ④ RED;
//   ⑧ agy 1.5.19 (主开发 r5799 — the Antigravity row's usage had not refreshed for five days; scripts/fixtures/
//      antigravity-usage-1.5.19.json): a group WHOLLY UNUSED (remaining 1, its reset the epoch) reads as a window not started —
//      nothing used, reset unknown — and never costs the account its other windows (law 1); the epoch beside a used fraction,
//      a reset before the epoch, a fraction out of bounds or a window code no capture shows stays unparsed; ONE answer not
//      understood stops the account's automatic reads until the hub restarts, said once, a person's press still reads once and
//      is told the same (law 2); the account's read record keeps the mark and its row says why its number is old (law 3).
//      REDS (in ⑦): the release's parser (the capture → null), a parser reading ANY fraction at the epoch, the release's door
//      (three reads), a door that keeps no mark, a door that never clears it, a door that stops a person's press too;
//   ⑧c agy 1.5.30 (主开发 r11691 — a resting account read as «not understood» from 2026-12-08; scripts/fixtures/
//      antigravity-usage-1.5.30.json): a group HALF in use whose idle five-hour bucket states NO reset field at all reads as a window
//      not started; no reset beside a fraction below one, a reset present and not a date stay unparsed; null beside exactly 1 is a
//      reading; the door's road: a press answered in that shape writes the reading, clears the mark and lifts the stop. REDS (in ⑦):
//      the release's judge (the capture → unparsed; at the door the mark and the stop stand)
//   ⑧b THE FOLLOW (主开发 r5868): a reading understood LIFTS the «not understood» stop (never a turn's); EVERY CAUSE the door names
//      (the program not found, a start that failed, no answer in time, no answer, an error, signed out, a turn, a write refused)
//      is kept on the record and said in its own words beside the age, and a failed press says the same words; a mark whose
//      write failed is taken back. REDS (in ⑦): a door that lifts nothing, one that lifts a turn's stop too, one that names no
//      timeout, a record that keeps a mark its write lost.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { installPageDom, pageCtx } from './lib/page-dom.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.error('src/lib/build-version.js is missing — run `npm run build` first'); process.exit(1); }

const FIX_REL = 'scripts/fixtures/antigravity-usage-1.4.3.json';
const FIX = JSON.parse(read(FIX_REL));
const AT = Date.parse(FIX.capturedAt);
const QM = require(path.join(REPO, 'src/quota-model.js'));
const U = require(path.join(REPO, 'src/harnesses/antigravity-usage.js'));
const clone = (o) => JSON.parse(JSON.stringify(o));
const judge = (Mod, env, measuredAt = AT) => Mod.judgeUsageAnswer({ code: 0, stdout: JSON.stringify(env), measuredAt });

/** ① ② ③ as rows over a parser module (the real one or a mutant copy). */
function parserLegs(Mod) {
  const out = [];
  const leg = (name, pass, detail) => { if (typeof pass !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof pass}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); return (out.push({ name, pass: !!pass, detail })); };
  const j = judge(Mod, FIX.envelope);
  const set = j.reading;
  leg('the capture is a READING of the pinned shape (usage-groups)', j.verdict === 'reading' && j.shape === 'usage-groups', j.verdict + ' ' + (j.why || ''));
  if (set) {
    leg('…a valid typed limit set (quota-model validateLimitSet)', verdictOf(QM.validateLimitSet(set).ok), JSON.stringify(QM.validateLimitSet(set).errors));
    leg('…one limit per group, named as agy names them, scope model', set.limits.map((l) => l.limitId).join('|') === 'Gemini Models|Claude and GPT models' && verdictOf(set.limits.every((l) => l.name === l.limitId && l.scope === 'model')));
    const w = (l, k) => set.limits.find((x) => x.limitId === l)?.windows.find((x) => x.kind === k);
    const g7 = w('Gemini Models', '7d'), g5 = w('Gemini Models', '5h'), c5 = w('Claude and GPT models', '5h');
    leg('…each group a 7d (agy "weekly", 10080 min) and a 5h (300 min) window with its reset from reset_time', g7?.minutes === 10080 && g5?.minutes === 300 && g7.resetsAt === Date.parse('2026-10-27T17:42:46Z') / 1000 && c5?.resetsAt === Date.parse('2026-10-20T22:42:46Z') / 1000, JSON.stringify({ g7, g5 }));
    leg('…remaining_fraction 1 ⇒ 0 % used, and a window whose reset is a full window away is EMPTY (B-8b12: starts on first use)', verdictOf([g7, g5, c5].every((x) => x.usedPct === 0 && x.state === 'empty' && x.measuredAt === AT)));
    leg('…provenance cli-usage on the set and every limit', set.source === 'cli-usage' && verdictOf(set.limits.every((l) => l.source === 'cli-usage')));
    leg('…agy\'s window names ride extra.windowNames', set.extra?.windowNames?.['Gemini Models/7d'] === 'Weekly Limit Remaining' && set.extra?.windowNames?.['Claude and GPT models/5h'] === 'Five Hour Limit Remaining');
  }
  const used = clone(FIX.envelope);
  used.command.data.groups[0].buckets[1].remaining_fraction = 0.25;
  used.command.data.groups[0].buckets[1].reset_time = new Date(AT + 2 * 3600e3).toISOString();
  const u5 = judge(Mod, used).reading?.limits[0].windows.find((x) => x.kind === '5h');
  leg('a partly used window: remaining 0.25 ⇒ 75 % used, RUNNING (2 h of 5 left)', u5?.usedPct === 75 && u5.state === 'running', JSON.stringify(u5));
  // ② the STOP rule wins over the shape
  const turns = [{ num_turns: 1 }, { conversation_id: 'c-1' }, { usage: { ...FIX.envelope.usage, output_tokens: 3 } }].map((p) => ({ ...clone(FIX.envelope), ...p }));
  leg('THE STOP RULE: the captured payload with any sign of a turn (num_turns, a conversation, one token) is turn-started, never a reading', verdictOf(turns.every((e) => judge(Mod, e).verdict === 'turn-started')), turns.map((e) => judge(Mod, e).verdict).join(','));
  // ③ never guessed
  const breaks = {
    'a window code the capture never showed (daily)': (e) => { e.command.data.groups[0].buckets[0].window = 'daily'; },
    'remaining_fraction missing': (e) => { delete e.command.data.groups[0].buckets[0].remaining_fraction; },
    'remaining_fraction outside 0..1': (e) => { e.command.data.groups[1].buckets[1].remaining_fraction = 1.2; },
    'remaining_fraction a string': (e) => { e.command.data.groups[0].buckets[1].remaining_fraction = '100%'; },
    'reset_time not a date': (e) => { e.command.data.groups[1].buckets[0].reset_time = 'next week'; },
    'a group with no buckets': (e) => { e.command.data.groups[1].buckets = []; },
    'two 5h buckets in one group': (e) => { e.command.data.groups[0].buckets[0].window = '5h'; },
    'a bucket with no name': (e) => { delete e.command.data.groups[0].buckets[0].name; },
    'another command (quota)': (e) => { e.command.name = 'quota'; },
    'no groups': (e) => { e.command.data.groups = []; },
    'no command at all': (e) => { delete e.command; },
  };
  const verdicts = Object.entries(breaks).map(([k, f]) => { const e = clone(FIX.envelope); f(e); return [k, judge(Mod, e).verdict]; });
  leg(`NEVER GUESSED: each of ${verdicts.length} broken fields leaves the answer unparsed`, verdictOf(verdicts.every(([, v]) => v === 'unparsed')), verdicts.filter(([, v]) => v !== 'unparsed').map(([k, v]) => `${k} → ${v}`).join('; '));
  return out;
}

console.log('① ② ③ the fixture → the typed limit set; the STOP rule; never guessed');
for (const r of parserLegs(U)) ok(r.name, verdictOf(r.pass), r.detail);
{
  const raw = read(FIX_REL);
  ok('the fixture is the signed-in capture, redacted: no e-mail, no token-length string, no account name, no turn', gateOf(/signed-in capture/.test(FIX.provenance)) && FIX.version === '1.4.3' && !/@/.test(raw) && !/[A-Za-z0-9_-]{40,}/.test(raw) && !/Personal|Ultra/.test(raw) && U.turnSigns(FIX.envelope).length === 0);
  ok('…and its argv is the reading command', JSON.stringify(FIX.argv) === JSON.stringify(U.USAGE_ARGV));
}

// ── ④ THE DOOR ──────────────────────────────────────────────────────────────
const ROOT = scratch('agy-usage');
fs.rmSync(ROOT, { recursive: true, force: true });
const MACHINE = path.join(ROOT, 'machine-home'), DATA = path.join(ROOT, 'data'), CACHE = path.join(DATA, 'usage-cache'), LOG = path.join(ROOT, 'agy.log');
for (const d of [MACHINE, CACHE]) fs.mkdirSync(d, { recursive: true });
process.env.HOME = MACHINE;
const STUB = path.join(REPO, 'scripts/fixtures/antigravity-agy');
const AGY = require(path.join(REPO, 'src/harnesses/antigravity.js'));
const harnesses = require(path.join(REPO, 'src/harnesses'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const am = new AccountManager({ dataDir: DATA });
const acct = am.createHomeSubscription('antigravity', { name: 'Personal Ultra' });
fs.writeFileSync(path.join(acct.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(acct.id);
const off = am.createHomeSubscription('antigravity', { name: 'Signed out' });
const runs = () => { try { return fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.argv && x.argv[0] === '-p'); } catch { return []; } };
const cwds = () => { try { return fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.usageCwd).map((x) => x.usageCwd); } catch { return []; } };

/** ④ as rows over a door module. */
async function doorLegs(DoorMod) {
  const out = [];
  const leg = (name, pass, detail) => { if (typeof pass !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof pass}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); return (out.push({ name, pass: !!pass, detail })); };
  fs.rmSync(LOG, { force: true }); fs.rmSync(path.join(CACHE, acct.id + '.json'), { force: true });
  const clock = { t: AT };
  let mode = 'capture', installed = true, setting = 'manual';
  const logs = [];
  const door = DoorMod.createCliUsageDoor({
    accounts: am, harnessOf: (id) => harnesses.get(id), cacheDir: CACHE,
    cliCmds: { check: async (be, o) => (be === 'antigravity' && o && o.force === true && installed ? STUB : null) },
    agentEnv: () => ({ PATH: process.env.PATH, AGY_STUB_LOG: LOG, AGY_STUB_USAGE: mode, GEMINI_API_KEY: 'ambient-key' }),
    setting: () => setting, now: () => clock.t, log: (l) => logs.push(l),
  });
  const file = path.join(CACHE, acct.id + '.json');
  const a0 = await door.read(acct.id, { person: false });
  leg('an AGENT\'s call (no person) is refused 403 and agy never runs', a0.status === 403 && a0.code === 'agent_forbidden' && runs().length === 0, JSON.stringify(a0));
  const s0 = await door.read(off.id, { person: true });
  leg('a signed-out account: 409 login-needed, agy never runs', s0.status === 409 && s0.loginNeeded === true && runs().length === 0, JSON.stringify(s0));
  setting = 'off';   // every row Off, Antigravity's own among them (one row per vendor, lane usage-predict 2026-11-16): an AUTOMATIC read is refused by Antigravity's row
  const o0 = await door.read(acct.id, { wall: true });
  leg('Antigravity\'s own row OFF (antigravity.autoUsageReads): an automatic (wall) read is refused 403 auto-reads-off, agy never runs — a person\'s press asks no row (test-agy-after-turn-read ⑭)', o0.status === 403 && o0.code === 'auto-reads-off' && runs().length === 0, JSON.stringify(o0));
  setting = 'manual';
  installed = false;
  const n0 = await door.read(acct.id, { person: true });
  leg('agy not installed (the forced read-time check says null): 409, nothing runs', n0.status === 409 && n0.code === 'not-installed' && runs().length === 0, JSON.stringify(n0));
  installed = true; clock.t += 61000;
  const r1 = await door.read(acct.id, { person: true });
  const run1 = runs()[0];
  leg('A PERSON\'S PRESS: one read, written (2 limits)', r1.ok === true && r1.limits === 2 && runs().length === 1, JSON.stringify(r1));
  leg('…agy ran the reading command in the ACCOUNT\'S HOME root, the bus disabled, its empty login dir as cwd', gateOf(run1) && JSON.stringify(run1.argv) === JSON.stringify(U.USAGE_ARGV) && run1.home === acct.dir && run1.bus === 'disabled:' && cwds()[0] === path.join(acct.dir, '.vibespace-login'), JSON.stringify({ run1, cwd: cwds()[0] }));
  const disk = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  leg('…through the one write path: data/usage-cache/<id>.json holds the typed limits, source cli-usage, agy\'s window names', gateOf(disk) && gateOf(Array.isArray(disk.limits)) && disk.limits.length === 2 && disk.source === 'cli-usage' && disk.windowNames?.['Gemini Models/5h'] === 'Five Hour Limit Remaining' && disk.fetchedAt === clock.t, JSON.stringify(disk)?.slice(0, 300));
  const r2 = await door.read(acct.id, { person: true });
  leg('a second press inside the minute: 429 throttled with the wait, agy NOT run again', r2.status === 429 && r2.throttled === true && r2.retryInMs > 0 && runs().length === 1, JSON.stringify(r2));
  clock.t += 61000;
  const both = await Promise.all([door.read(acct.id, { person: true }), door.read(acct.id, { person: true })]);
  leg('two presses in flight share ONE read', gateOf(both.every((x) => x.ok)) && runs().length === 2, `runs=${runs().length}`);
  const before = fs.readFileSync(file, 'utf8');
  mode = 'turn'; clock.t += 61000;
  const t1 = await door.read(acct.id, { person: true });
  leg('THE STOP: a turn-shaped answer ⇒ 502 turn-started, the cache file UNCHANGED, one loud line', t1.status === 502 && t1.code === 'turn-started' && fs.readFileSync(file, 'utf8') === before && verdictOf(logs.some((l) => /STOP/.test(l))), JSON.stringify(t1));
  mode = 'auth'; clock.t += 61000;
  const u1 = await door.read(acct.id, { person: true });
  leg('agy says not signed in: 409 login-needed, nothing written', u1.status === 409 && u1.loginNeeded === true && fs.readFileSync(file, 'utf8') === before, JSON.stringify(u1));
  mode = 'ok'; clock.t += 61000;
  const p1 = await door.read(acct.id, { person: true });
  leg('a SUCCESS in a shape no capture pinned: unparsed, nothing written (never guessed)', p1.ok === false && p1.code === 'unparsed' && fs.readFileSync(file, 'utf8') === before, JSON.stringify(p1));
  return out;
}

console.log('④ the door: a person\'s press, the account\'s own HOME root, once a minute, the STOP rule');
const DOOR = require(path.join(REPO, 'src/server/cli-usage-door.js'));
for (const r of await doorLegs(DOOR)) ok(r.name, verdictOf(r.pass), r.detail);
ok('the ambient key never reaches agy (the door drops the descriptor\'s keyEnvVars): the stub saw no GEMINI_API_KEY', verdictOf((() => { const src = read('src/server/cli-usage-door.js'); return /for \(const k of creds\.keyEnvVars \|\| \[\]\) delete env\[k\];/.test(src) && AGY.creds.keyEnvVars.includes('GEMINI_API_KEY'); })()));

// ── ⑤ THE CARD ──────────────────────────────────────────────────────────────
console.log('⑤ the card: the reading as the roster\'s donuts');
const MA = await import(path.join(REPO, 'src/lib/manage-agents.js'));
{
  const usageCache = require(path.join(REPO, 'src/usage-cache-write.js'));
  const c = usageCache.readCacheObject(CACHE, acct.id);
  const reading = { limits: c.limits, fetchedAt: c.fetchedAt, source: c.source, windowNames: c.windowNames }; // /api/usage homeAccounts' row (usage-routes onDemandReadings)
  const v = MA.onDemandUsageView(reading);
  ok('onDemandUsageView: four windows, each group 5h then 7d, the group and its window in the page\'s words, agy\'s own number turned to «used» (it says 100 % remaining)', gateOf(v) && v.windows.map((w) => w.label).join(',') === '5h,7d,5h,7d' && v.windows[0].tip === 'Gemini · 5 hours: 0% used' && v.windows[3].tip === 'Claude / GPT · 7 days: 0% used' && v.windows[0].group === 'Gemini Models' && v.windows[3].group === 'Claude and GPT models', JSON.stringify(v?.windows));
  ok('…legacy-shaped buckets the shared renderer reads (utilization 0..1, resetsAt in seconds, the empty state kept)', verdictOf(v.windows.every((w) => w.utilization === 0 && w.resetsAt > 1e9 && w.resetsAt < 1e11 && w.state === 'empty')));
  ok('no reading / no limits ⇒ null (the cell draws nothing — never a fake 0 %)', MA.onDemandUsageView(null) === null && MA.onDemandUsageView({ limits: [] }) === null);
  class App { }
  MA.installManageAgents(App, {});
  const app = new App();
  const html = app._acctUsageHtml(v);
  const titles = [...html.matchAll(/class="acct-usage-donut[^"]*" title="([^"]*)"/g)].map((m) => m[1]);
  ok('the SHARED renderer draws exactly those four donuts, titled by group and window (no 5h/7d from an absent legacy view), a line for each group with its name beside it', titles.length === 4 && titles[1] === 'Gemini · 7 days: 0% used' && [...html.matchAll(/<span class="acct-ring-group" title="([^"]*)">([^<]*)</g)].map((m) => m[1] + '=' + m[2]).join() === 'Gemini Models=Gemini,Claude and GPT models=Claude / GPT', JSON.stringify([titles, html.slice(0, 300)]));
  const snap = MA.rosterUsageSnapshot({ usageSrc: 'home', usageKey: acct.id }, { home: { [acct.id]: reading } });
  ok('the \'home\' stamp resolves through rosterUsageSnapshot (the 8 s poll repaints the cell)', gateOf(snap) && snap.u.windows.length === 4 && MA.rosterUsageSnapshot({ usageSrc: 'home', usageKey: 'nope' }, { home: {} }) === null);
  // the roster row itself
  const dom = installPageDom();
  try {
    app.refreshAccounts = async () => (app._accounts = { accounts: am.list().accounts, defaultAntigravityAccountId: null });
    app._homeAccountUsage = { [acct.id]: reading };
    const ctx = pageCtx({ key: 'antigravity', st: { antigravity: { installed: true, loggedIn: false } } });
    await app._renderHomeAccounts(ctx, 'antigravity');
    const cellOf = (id) => ctx.body.querySelector(`.acct-key-row[data-id="${id}"] > .acct-usage-cell[data-usage-src="home"][data-usage-key="${id}"]`), cell = cellOf(acct.id), offCell = cellOf(off.id);
    ok('THE REPORT: the Personal Ultra row\'s usage cell (stamped home) carries the four donuts', !!cell && cell.querySelectorAll('.acct-usage-donut').length === 4, ctx.body.innerHTML.slice(0, 200));
    ok('…an account never read claims nothing: no reading, no figure (signed in: two empty dashed rings that say so)', !!offCell && offCell.querySelectorAll('.acct-usage-donut:not(.acct-donut-unconfirmed)').length === 0 && !/\d ?%/.test(offCell.textContent), offCell && offCell.innerHTML.slice(0, 300));
  } finally { dom.restore(); }
}

// ── ⑥ NEVER A TIMER ─────────────────────────────────────────────────────────
console.log('⑥ never a timer, one door, no vendor call');
{
  const { capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
  const h = harnesses.get('antigravity');
  ok('antigravity declares NO probe rung (quota.probe null, caps.quotaProbe null) — the auto-cli loop runs only for quotaProbe \'cli-usage\'', h.quota.probe === null && capsOf('antigravity').quotaProbe === null && verdictOf(/capsOf\(a\.backend\)\.quotaProbe !== 'cli-usage'/.test(read('src/server/auto-cli-loop.js'))));
  ok('…a limit signal (the wall the stream names — lane agy-wall-signal), and a resume verb for its pool\'s move alone (r15151): no wait on a clock is armed for it; its pool is member-bound (B-4373 unit C)', h.quota.signalFromStream !== harnesses.NULL_QUOTA.signalFromStream && h.resume.only === 'bound-move' && capsOf('antigravity').autoResume.only === 'bound-move' && capsOf('antigravity').pool === true && capsOf('antigravity').memberBound === true);
  ok('…the on-demand reading is the descriptor\'s: argv, source, judge, the login dir as cwd, and ONE read per wall (onWallSignal — the owner\'s ruling A)', JSON.stringify(h.quota.onDemand.argv) === JSON.stringify(U.USAGE_ARGV) && h.quota.onDemand.source === 'cli-usage' && h.quota.onDemand.judge === U.judgeUsageAnswer && h.quota.onDemand.cwdOf({ HOME: '/r' }) === '/r/.vibespace-login' && h.quota.onDemand.onWallSignal === true);
  const door = read('src/server/cli-usage-door.js'), routes = read('src/server/account-usage-routes.js');
  ok('the door arms no timer of its own (one setTimeout: the 30 s kill of its own child), no setInterval', (door.match(/setTimeout\(/g) || []).length === 1 && gateOf(/setTimeout\(\(\) => \{ timedOut = true; try \{ child\.kill\('SIGKILL'\)/.test(door)) && !/setInterval/.test(door));
  const srcFiles = (dir) => fs.readdirSync(path.join(REPO, dir), { withFileTypes: true }).flatMap((d) => d.isDirectory() ? (d.name === 'public' ? [] : srcFiles(path.join(dir, d.name))) : /\.js$/.test(d.name) ? [path.join(dir, d.name)] : []);
  const makers = [...srcFiles('src'), 'server.js'].filter((f) => /createCliUsageDoor\(/.test(read(f)) && !/cli-usage-door\.js$/.test(f));
  ok(`ONE door, made once (account-usage-routes), read by ONE route (a person's press) + handed to the wall road (src/server/stream-wall.js — test-agy-wall-signal ⑧) and the after-turn road (src/server/after-turn-read.js — test-agy-after-turn-read) (${makers.join(', ')})`, makers.length === 1 && makers[0] === 'src/server/account-usage-routes.js' && (routes.match(/usageDoor\.read\(/g) || []).length === 1 && gateOf(/app\.post\('\/api\/accounts\/home-subscription\/:id\/usage'/.test(routes)) && gateOf(/usageDoor\.read\(req\.params\.id, \{ person: !isAgentBearer\(req\) \}\)/.test(routes)) && (routes.match(/door: usageDoor/g) || []).length === 2 && gateOf(/require\('\.\/stream-wall\.js'\)\.configure\(/.test(routes)) && gateOf(/require\('\.\/after-turn-read\.js'\)\.configure\(/.test(routes)) && gateOf(/door\.read\(key, \{ afterTurn: true \}\)/.test(read('src/server/after-turn-read.js'))) && (read('src/server/stream-wall.js').match(/door\.read\(/g) || []).length === 1 && verdictOf(/door\.read\(key, \{ wall: true \}\)/.test(read('src/server/stream-wall.js'))));
  ok('the reading is a local CLI spawn, not a vendor HTTP call: the door names no host and makes no request', !/https?:\/\/|https\.request|fetch\(|googleapis|google\.com/.test(door));
  ok('/api/usage carries the readings as homeAccounts (what the last press left — no estimate, no poll)', gateOf(/homeAccounts: onDemandReadings\(\)/.test(read('src/usage-routes.js'))) && verdictOf(/this\._homeAccountUsage = data\?\.homeAccounts \|\| \{\};/.test(read('src/lib/usage-meter.js'))));
  ok('the ⋯ «Refresh usage» reads usage only when the login check says signed in, then re-reads /api/usage', verdictOf(/if \(r\?\.loggedIn\) \{\n\s*try \{ u = await fetchJson\(`\/api\/accounts\/home-subscription\/\$\{encodeURIComponent\(id\)\}\/usage`, \{ method: 'POST' \}\);/.test(read('src/lib/manage-agents.js'))));
}

// ── ⑧ agy 1.5.19: A GROUP WHOLLY UNUSED; AN ANSWER NOT UNDERSTOOD (主开发 r5799) ──────────────
console.log('⑧ agy 1.5.19: a window not started reads as nothing used, its reset unknown; one answer not understood stops the automatic reads; the row says why');
const FIX2_REL = 'scripts/fixtures/antigravity-usage-1.5.19.json';
const FIX2 = JSON.parse(read(FIX2_REL));
const AT2 = Date.parse(FIX2.capturedAt);
/** law 1 as rows over a parser module (the real one or a mutant copy). */
function captureLegs(Mod) {
  const out = [];
  const leg = (name, pass, detail) => { if (typeof name !== 'string' || !name) throw new TypeError(`leg(name, pass): the name first (${typeof name})`); out.push({ name, pass: !!pass, detail }); };
  const j = judge(Mod, FIX2.envelope, AT2);
  leg('THE 1.5.19 CAPTURE is a READING of the pinned shape (usage-groups) — on the release it was unparsed, so every read wrote nothing', j.verdict === 'reading' && j.shape === 'usage-groups', `${j.verdict} ${j.why || ''}`);
  const set = j.reading;
  const w = (l, k) => set && set.limits.find((x) => x.limitId === l)?.windows.find((x) => x.kind === k);
  const g7 = w('Gemini Models', '7d'), g5 = w('Gemini Models', '5h'), c7 = w('Claude and GPT models', '7d'), c5 = w('Claude and GPT models', '5h');
  leg('…a valid typed limit set, both groups kept', !!set && QM.validateLimitSet(set).ok && set.limits.length === 2, set && JSON.stringify(QM.validateLimitSet(set).errors));
  leg('…the used group as the CLI states it: weekly 25 % used (reset 2030-01-08), 5h 50 % used (reset 05:00Z), both running', g7?.usedPct === 25 && g7.resetsAt === Date.parse('2030-01-08T00:00:00Z') / 1000 && g5?.usedPct === 50 && g5.resetsAt === Date.parse('2030-01-01T05:00:00Z') / 1000 && g7.state === 'running' && g5.state === 'running', JSON.stringify({ g7, g5 }));
  leg('…THE GROUP WHOLLY UNUSED (remaining 1, reset_time the epoch, no description): both windows nothing used, reset UNKNOWN (resetsAt null, state unknown) — never a reset in 1970', [c7, c5].every((x) => x && x.usedPct === 0 && x.resetsAt === null && x.state === 'unknown' && x.measuredAt === AT2), JSON.stringify({ c7, c5 }));
  const bk = (e, gi, bi) => e.command.data.groups[gi].buckets[bi];
  const breaks = {
    'the epoch beside a used fraction (0.6)': (e) => { bk(e, 1, 0).remaining_fraction = 0.6; },
    'the epoch beside a fraction just below one (0.9999)': (e) => { bk(e, 1, 1).remaining_fraction = 0.9999; },
    'a reset BEFORE the epoch, wholly unused': (e) => { bk(e, 1, 0).reset_time = '1969-12-31T23:59:59Z'; },
    'a fraction outside its bounds beside the epoch (1.2)': (e) => { bk(e, 1, 1).remaining_fraction = 1.2; },
    'a window code no capture shows, beside the epoch (daily)': (e) => { bk(e, 1, 0).window = 'daily'; },
  };
  const verdicts = Object.entries(breaks).map(([k, f]) => { const e = clone(FIX2.envelope); f(e); return [k, judge(Mod, e, AT2).verdict]; });
  leg(`…EVERYTHING ELSE STAYS UNPARSED: each of ${verdicts.length} variants of the unused group leaves the answer unparsed`, verdicts.every(([, v]) => v === 'unparsed'), verdicts.filter(([, v]) => v !== 'unparsed').map(([k, v]) => `${k} → ${v}`).join('; '));
  return out;
}
for (const r of captureLegs(U)) ok(r.name, verdictOf(r.pass), r.detail);
{
  const raw = read(FIX2_REL);
  ok('the 1.5.19 fixture is the signed-in capture, scrubbed: version, argv, no e-mail, no token-length string, no turn; the unused buckets as the CLI stated them', gateOf(/signed-in capture/.test(FIX2.provenance)) && FIX2.version === '1.5.19' && JSON.stringify(FIX2.argv) === JSON.stringify(U.USAGE_ARGV) && !/@/.test(raw) && !/[A-Za-z0-9_-]{40,}/.test(raw) && U.turnSigns(FIX2.envelope).length === 0 && verdictOf(FIX2.envelope.command.data.groups[1].buckets.every((b) => b.remaining_fraction === 1 && b.reset_time === '1970-01-01T00:00:00Z' && !('description' in b))));
}

// ── ⑧c agy 1.5.30: A GROUP HALF IN USE — its idle window states NO reset field at all (主开发 r11691) ──────────────
console.log('⑧c agy 1.5.30: a window wholly unused with NO reset field has not started; a reset field present and not a date stays not understood');
const FIX3_REL = 'scripts/fixtures/antigravity-usage-1.5.30.json';
const FIX3 = JSON.parse(read(FIX3_REL));
const AT3 = Date.parse(FIX3.capturedAt);
function capture3Legs(Mod) {
  const out = [];
  const leg = (name, pass, detail) => { if (typeof name !== 'string' || !name) throw new TypeError(`leg(name, pass): the name first (${typeof name})`); out.push({ name, pass: !!pass, detail }); };
  const j = judge(Mod, FIX3.envelope, AT3);
  leg('THE 1.5.30 CAPTURE is a READING of two limits — on the release it was unparsed, so a resting account was never read', j.verdict === 'reading' && j.shape === 'usage-groups' && !!j.reading && j.reading.limits.length === 2, `${j.verdict} ${j.why || ''}`);
  const set = j.reading;
  const w = (l, k) => set && set.limits.find((x) => x.limitId === l)?.windows.find((x) => x.kind === k);
  const g7 = w('Gemini Models', '7d'), g5 = w('Gemini Models', '5h'), c7 = w('Claude and GPT models', '7d'), c5 = w('Claude and GPT models', '5h');
  leg('…THE IDLE FIVE-HOUR WINDOW (four fields: remaining 1, NO reset_time, no description): nothing used, reset UNKNOWN (resetsAt null, state unknown)', !!c5 && c5.usedPct === 0 && c5.resetsAt === null && c5.state === 'unknown' && c5.measuredAt === AT3, JSON.stringify(c5));
  leg('…the other three windows as stated: its group\'s weekly 10 % used (reset 2030-01-08), the other group 25 % and 50 % used, each with its reset', c7?.usedPct === 10 && c7.resetsAt === Date.parse('2030-01-08T00:00:00Z') / 1000 && g7?.usedPct === 25 && g5?.usedPct === 50 && g5.resetsAt === Date.parse('2030-01-01T05:00:00Z') / 1000, JSON.stringify({ c7, g7, g5 }));
  const bk = (e, gi, bi) => e.command.data.groups[gi].buckets[bi];
  const v = (f) => { const e = clone(FIX3.envelope); f(e); return judge(Mod, e, AT3).verdict; };
  const stays = {
    'no reset beside a fraction below one (the weekly bucket in use, its reset_time removed)': (e) => { delete bk(e, 1, 0).reset_time; },
    'a reset present and EMPTY beside exactly 1': (e) => { bk(e, 1, 1).reset_time = ''; },
    'a reset present as a NUMBER beside exactly 1': (e) => { bk(e, 1, 1).reset_time = 0; },
    'a reset present as an OBJECT beside exactly 1': (e) => { bk(e, 1, 1).reset_time = {}; },
  };
  const verdicts = Object.entries(stays).map(([k, f]) => [k, v(f)]);
  leg(`…STILL NEVER GUESSED: each of ${verdicts.length} variants stays unparsed`, verdicts.every(([, x]) => x === 'unparsed'), verdicts.filter(([, x]) => x !== 'unparsed').map(([k, x]) => `${k} → ${x}`).join('; '));
  leg('…a reset stated as NULL beside exactly 1 reads as not started too (a reading)', v((e) => { bk(e, 1, 1).reset_time = null; }) === 'reading');
  return out;
}
for (const r of capture3Legs(U)) ok(r.name, verdictOf(r.pass), r.detail);
{
  const raw = read(FIX3_REL);
  const idle = FIX3.envelope.command.data.groups[1].buckets[1];
  ok('the 1.5.30 fixture: version, argv, no e-mail, no token-length string, no turn; the idle bucket exactly as the CLI stated it (four fields, no reset_time)', FIX3.version === '1.5.30' && JSON.stringify(FIX3.argv) === JSON.stringify(U.USAGE_ARGV) && !/@/.test(raw) && !/[A-Za-z0-9_-]{40,}/.test(raw) && U.turnSigns(FIX3.envelope).length === 0 && verdictOf(JSON.stringify(Object.keys(idle).sort()) === JSON.stringify(['id', 'name', 'remaining_fraction', 'window']) && idle.remaining_fraction === 1));
}

// ── ⑧d THE CAPTURE READS, IT NEVER SEEDS (主开发 r11691 S1) ──────────────
console.log('⑧d the by-hand capture reads an account\'s home as the hub keeps it — no link of it moves under another caller\'s home');
{
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-capture-env-'));
  const acctDir = path.join(root, 'acct'), caller = path.join(root, 'caller-home'), machineSkills = path.join(root, 'machine-skills');
  const cliDir = path.join(acctDir, path.dirname(AGY.TOKEN_REL));
  for (const d of [cliDir, caller, machineSkills]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(acctDir, AGY.ACCOUNT_MARK), 'An Antigravity account home kept by VibeSpace.\n');
  const link = path.join(cliDir, 'skills');
  fs.symlinkSync(machineSkills, link);   // the account's link, made when its home was seeded on the hub's own machine
  const linkNow = () => { try { return fs.lstatSync(link).isSymbolicLink() ? fs.readlinkSync(link) : 'not a link'; } catch { return null; } };
  const homeWas = process.env.HOME;
  let env = null, refused = null, redAfter = null;
  try {
    process.env.HOME = caller;   // the capture run by hand under ANOTHER home (a stand-in, another user, a service's env): it lacks the link
    env = AGY.captureEnvOf(acctDir);
    const after = linkNow();
    try { AGY.captureEnvOf(path.join(root, 'no-login')); } catch (e) { refused = e && e.code; }
    ok('S1: the capture\'s env is the account\'s own (HOME its root, no session bus) and NO link of its home moved under a caller\'s home that lacks it', gateOf(env && env.HOME === acctDir && env.DBUS_SESSION_BUS_ADDRESS === 'disabled:') && verdictOf(after === machineSkills), JSON.stringify({ env, after }));
    ok('…an account root with no login folder is refused by name (no-login-folder), nothing made', refused === 'no-login-folder' && !fs.existsSync(path.join(root, 'no-login')));
    AGY.creds.spawnEnv(acctDir);   // RED — the release's road (the capture called spawnEnv, which seeds from the caller's home)
    redAfter = linkNow();
    ok(`RED (the release's capture — spawnEnv seeds from the caller's home): the account's link UNLINKED (${redAfter})`, redAfter === null);
  } finally { if (homeWas === undefined) delete process.env.HOME; else process.env.HOME = homeWas; try { fs.rmSync(root, { recursive: true, force: true }); } catch { } }
  ok('…the capture script takes that env, never the seeding one', verdictOf(read('scripts/agy-usage-capture.mjs').includes('Object.assign(env, H.captureEnvOf(account))') && !read('scripts/agy-usage-capture.mjs').includes('H.creds.spawnEnv(account)')));
}

// law 2 + law 3 over a door module: the CLI an in-process stand-in (no spawn), the count's writer the store writer's two verbs
const UNREAD_ANSWERS = {
  unread: { code: 0, out: JSON.stringify({ conversation_id: '', status: 'SUCCESS', response: 'stand-in', duration_seconds: 0, num_turns: 0, usage: { input_tokens: 0, output_tokens: 0 } }) + '\n' },
  capture2: { code: 0, out: JSON.stringify(FIX2.envelope) + '\n' },
  capture3: { code: 0, out: JSON.stringify(FIX3.envelope) + '\n' },
};
/** `cap` = the answer that is understood (its capture's version `ver`); `judgeWith` = a parser module the door judges with (a red's copy) */
async function unreadLegs(DoorMod, tag, { cap = 'capture2', ver = '1.5.19', judgeWith = null } = {}) {
  const out = [];
  const leg = (name, pass, detail) => { if (typeof name !== 'string' || !name) throw new TypeError(`leg(name, pass): the name first (${typeof name})`); out.push({ name, pass: !!pass, detail }); };
  const a2 = am.createHomeSubscription('antigravity', { name: `Unused group ${tag}` });
  fs.writeFileSync(path.join(a2.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(a2.id);
  const clock = { t: AT2, m: 1000 };
  let mode = 'unread';
  const spawned = [], logs = [], owed = new Map();
  const fakeSpawn = (cmd, argv, opts) => {
    spawned.push({ argv, home: opts.env.HOME });
    const c = new EventEmitter(); c.stdout = new EventEmitter(); c.stderr = new EventEmitter(); c.stdin = { end() { } }; c.kill = () => { };
    const a = UNREAD_ANSWERS[mode];
    setImmediate(() => { c.stdout.emit('data', a.out); c.emit('close', a.code, null); });
    return c;
  };
  const writer = { dirty(f, o) { owed.set(f, o); }, durable(f) { const o = owed.get(f); if (!o) return Promise.resolve(false); fs.writeFileSync(f, o.produce()); return Promise.resolve(true); } };
  const harnessFor = (id) => { const h = harnesses.get(id); return judgeWith && h ? { ...h, quota: { ...h.quota, onDemand: { ...h.quota.onDemand, judge: (a) => judgeWith.judgeUsageAnswer(a) } } } : h; };
  const mk = () => DoorMod.createCliUsageDoor({ accounts: am, harnessOf: harnessFor, cacheDir: CACHE,
    cliCmds: { check: async (be, o) => (be === 'antigravity' && o && o.force === true ? STUB : null) },
    agentEnv: () => ({ PATH: process.env.PATH }), setting: (k) => (k === 'antigravity.autoUsageReads' ? 'on' : 'manual'),
    spawnImpl: fakeSpawn, now: () => clock.t, mono: () => clock.m, log: (l) => logs.push(l), countWriter: writer });
  const step = () => { clock.t += 31 * 60e3; clock.m += 31 * 60e3; };
  const mine = () => spawned.filter((x) => x.home === a2.dir).length;
  const said = () => logs.filter((l) => l.includes(a2.id) && /not understood/.test(l)).length;
  const door = mk();
  const r1 = await door.read(a2.id, { afterTurn: true });
  const firstAt = clock.t;
  step(); const r2 = await door.read(a2.id, { afterTurn: true });
  step(); const r3 = await door.read(a2.id, { wall: true });
  leg('LAW 2: an automatic read answered in a shape not understood ⇒ unparsed, nothing written; the next after-turn read and the next wall read are REFUSED (stopped) — agy ran ONCE, not three times', r1.code === 'unparsed' && r2.code === 'stopped' && r3.code === 'stopped' && mine() === 1 && !fs.existsSync(path.join(CACHE, a2.id + '.json')), JSON.stringify({ r1: r1.code, r2: r2.code, r3: r3.code, runs: mine() }));
  leg('…said ONCE in the journal (the stop names the account and «until the hub restarts»), and the door marks it as said (stopSaid: the roads add no line)', said() === 1 && logs.some((l) => l.includes(a2.id) && /until the hub restarts/.test(l)) && door.stopSaid(a2.id) === true, logs.filter((l) => l.includes(a2.id)).join(' | ').slice(0, 300));
  step(); const p1 = await door.read(a2.id, { person: true });
  leg('…A PERSON\'S PRESS still reads once and is TOLD THE SAME: unparsed with the stop, its toast the row\'s own sentence for that cause and the wait, still said once', p1.code === 'unparsed' && p1.stopped === true && mine() === 2 && MA.usageNotReadReason(p1) === `${MA.readFailureWords('unparsed')[1]} Its automatic usage reads wait until an answer is understood (⋯ Refresh usage reads once) or the hub restarts.` && said() === 1, JSON.stringify(p1));
  const rec = DR.todayOf(DR.readDoorReads(CACHE, a2.id), clock.t);
  const row = DR.homeAccountEntry(W.readCacheObject(CACHE, a2.id), rec);
  leg('LAW 3: the account\'s read record keeps the FIRST answer not understood (unreadAt) — and /api/usage serves the row with it', rec.unreadAt === firstAt && row && row.reads.unreadAt === firstAt, JSON.stringify({ rec, row }));
  DR._forget();
  leg('…on disk: a hub restart\'s reader says the same (the store writer wrote it)', DR.todayOf(DR.readDoorReads(CACHE, a2.id), clock.t).unreadAt === firstAt);
  mode = cap; step();
  const p2 = await door.read(a2.id, { person: true });
  const rec2 = DR.todayOf(DR.readDoorReads(CACHE, a2.id), clock.t);
  step(); const r4 = await door.read(a2.id, { afterTurn: true });
  const resumed = logs.filter((l) => l.includes(a2.id) && /the automatic reads of this account resume/.test(l)).length;
  leg(`…a press answered in the ${ver} shape writes the reading, CLEARS the mark and LIFTS the «not understood» stop (r5868 (1)): the next after-turn read RUNS, said once`, p2.ok === true && p2.limits === 2 && rec2.unreadAt === null && r4.ok === true && mine() === 4 && resumed === 1 && door.stoppedWhy(a2.id) === null && door.stopSaid(a2.id) === false, JSON.stringify({ p2, rec2, r4: r4.code, resumed }));
  const door2 = mk();   // a new hub life
  step(); const r5 = await door2.read(a2.id, { afterTurn: true });
  leg('…after a restart (a new door) the automatic read runs too', r5.ok === true && mine() === 5, JSON.stringify(r5));
  return out;
}
const { EventEmitter } = await import('node:events');
const DR = require(path.join(REPO, 'src/door-reads.js'));
const W = require(path.join(REPO, 'src/usage-cache-write.js'));
for (const r of await unreadLegs(DOOR, 'real')) ok(r.name, verdictOf(r.pass), r.detail);
for (const r of await unreadLegs(DOOR, 'real-1530', { cap: 'capture3', ver: '1.5.30' })) ok(r.name, verdictOf(r.pass), r.detail);   // r11691: the r5868 leg's twin in the 1.5.30 shape
{
  // THE ROW'S WORDS (law 3): the reading the door wrote, a later answer not understood — the cell says so beside the age
  const c = W.readCacheObject(CACHE, acct.id);
  const reading = { limits: c.limits, fetchedAt: c.fetchedAt, source: c.source, windowNames: c.windowNames, reads: { total: 1, person: 1, wall: 0, afterTurn: 0, unreadAt: c.fetchedAt + 5 * 86400e3 } };
  const v = MA.onDemandUsageView(reading);
  class App2 { }
  MA.installManageAgents(App2, {});
  const html = new App2()._acctUsageHtml(v);
  const said = (h) => { const m = /^<span class="acct-usage" data-old="([^"]*)" data-old-tone="([a-z]*)"/.exec(h); return m ? { title: m[1].replace(/&#39;|&apos;/g, "'"), tone: m[2] } : null; }, words = said(html);   // the words of the row's «…» (program-cards.js flagsOf 'old')
  ok('LAW 3 — THE ROW: a reading whose later answers were not understood carries the mark (onDemandUsageView unreadAt), and the cell carries the whole sentence for the head of the «…», as a warning (every placeholder filled)', gateOf(v) && v.unreadAt === reading.reads.unreadAt && gateOf(words) && words.tone === 'warn' && gateOf(/^The CLI answered in a shape VibeSpace cannot read yet — nothing was written or guessed\. No read has written anything since .+; these numbers are from .+\.$/.test(words.title)) && !/[{}]/.test(words.title), html.slice(0, 400));
  { const dom = installPageDom(), PC = await import(path.join(REPO, 'src/lib/program-cards.js'));
    try { const app = new App2(), of = (r) => { const host = dom.document.createElement('div'); dom.document.body.append(host); host.innerHTML = `<div class="prog-card" data-program="antigravity"><div class="acct-list">${PC.rowHtml({ id: 'a', icon: '', name: 'A', cell: app._acctUsageHtml(MA.onDemandUsageView(r)) })}</div></div>`; app._accounts = { accounts: [] }; PC.drawProgramFacts(app, { unread: () => false, held: () => null, root: host }); const row = host.querySelector('.acct-key-row'); return PC.rowHeadHtml(row); };
      const bad = of(reading), good = of({ ...reading, reads: { total: 1 } });
      ok('…and a press on the «…» says it, in the warning\'s colour, at every width; a reading that nothing failed after says no such thing', /<span class="is-hot">The CLI answered in a shape VibeSpace cannot read yet/.test(bad) && !/is-hot/.test(good), bad.slice(0, 600)); } finally { dom.restore(); } }
  const noReading = { limits: [], fetchedAt: null, reads: { total: 1, person: 0, wall: 0, afterTurn: 1, unreadAt: c.fetchedAt } };
  ok('…an account with NO reading says it in the same head, beside the day\'s reads (its cell has nothing to draw); one with a reading leaves it to the cell', MA.doorReadsNote(noReading.reads, { reading: false }) === 'Usage read 1× today: 0 by you · 0 after a usage wall · 1 after a turn · not understood' && MA.doorReadsNote(noReading.reads, { reading: true }) === MA.doorReadsLine(noReading.reads) && MA.doorReadsNote({ total: 0, unreadAt: 5, unreadCode: 'timeout' }, { reading: false }) === 'no answer in time' && MA.doorReadsNote(noReading.reads) === MA.doorReadsLine(noReading.reads));
  const MAsrc = read('src/lib/manage-agents.js');
  ok('…and hands whether the account holds a reading, as it stands when the «…» is pressed', gateOf(/const readsNow = \(\) => \{ const h = this\._homeAccountUsage\?\.\[a\.id\]; return doorReadsNote\(h\?\.reads, \{ reading: !!\(h && Array\.isArray\(h\.limits\) && h\.limits\.length\) \}\); \};/.test(MAsrc)) && verdictOf(/also: \[readsNow\]/.test(MAsrc)));
  const fresh = MA.onDemandUsageView({ ...reading, reads: { ...reading.reads, unreadAt: c.fetchedAt - 1000 } });
  ok('…an answer not understood OLDER than the reading says nothing (the reading answered it)', gateOf(fresh) && !('unreadAt' in fresh) && !/CLI answered in a shape/.test(new App2()._acctUsageHtml(fresh)) && verdictOf(/CLI answered in a shape/.test(html)));
  const set2 = judge(U, FIX2.envelope, AT2).reading;
  const v2 = MA.onDemandUsageView({ limits: set2.limits, fetchedAt: set2.fetchedAt, windowNames: set2.extra.windowNames });
  const notStarted = v2 && v2.windows.filter((x) => /^Claude \/ GPT · /.test(x.tip));
  ok('LAW 1 — THE ROW: the unused group draws at 0 % with NO countdown, its tooltip «not started — no reset yet»; the used group keeps its resets', gateOf(notStarted) && notStarted.length === 2 && gateOf(notStarted.every((x) => x.utilization === 0 && !('resetsAt' in x) && / · not started — no reset yet$/.test(x.tip))) && verdictOf(v2.windows.filter((x) => /Gemini/.test(x.tip)).every((x) => x.resetsAt > 1e9 && !/not started/.test(x.tip))), JSON.stringify(v2 && v2.windows));
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const keys = [...Object.values(MA.READ_FAILURE).flat(), 'read wrote nothing', 'The last usage read wrote nothing.', 'not started — no reset yet', 'No read has written anything since {when}; these numbers are from {age}.', 'Its automatic usage reads wait until an answer is understood (⋯ Refresh usage reads once) or the hub restarts.', 'Its automatic usage reads stay stopped until the hub restarts.'];
  ok(`…every sentence has its zh and ja rows (${keys.length}: each cause's two — the day's fence's too (主开发 r7315) — the fallback, the tooltip, the title's tail, the two stops)`, keys.length === 26 && keys.every((k) => ZH.includes(JSON.stringify(k) + ':') && JA.includes(JSON.stringify(k) + ':')), keys.filter((k) => !(ZH.includes(JSON.stringify(k) + ':') && JA.includes(JSON.stringify(k) + ':'))).join(' | '));
  const MAs = read('src/lib/manage-agents.js');
  ok('…the ⋯ «Refresh usage» toast says the row\'s own words for the cause (usageNotReadReason), and a read that wrote nothing repaints the row now', gateOf(MAs.includes("reason: usageNotReadReason(u) || t('server unreachable') })")) && verdictOf(MAs.includes("if (u?.ok || (u && READ_FAILURE[u.code])) { try { const d = await fetchJson('/api/usage');")));
}

// ── ⑧b THE FOLLOW (主开发 r5868): every cause the door names, the lift, a turn's stop, a failed write ─────────
console.log('⑧b every cause the door names is kept and said beside the age (a failed press says the same); a good read lifts only its own stop');
const CAUSE_ANSWERS = {
  turn: { code: 0, out: JSON.stringify({ conversation_id: 'c-9', status: 'SUCCESS', response: 'stand-in', duration_seconds: 1, num_turns: 1, usage: { input_tokens: 5 } }) + '\n' },
  'no-answer': { code: 1, out: '' },
  error: { code: 1, out: JSON.stringify({ conversation_id: '', status: 'ERROR', response: '', error: 'stand-in service error', num_turns: 0, usage: {} }) + '\n' },
  auth: { code: 1, out: JSON.stringify({ conversation_id: '', status: 'ERROR', response: '', error: 'authentication required' }) + '\n', err: "Error: authentication required. Run 'agy' to log in, then retry.\n" },
  reading: { code: 0, out: JSON.stringify(FIX2.envelope) + '\n' },   // its resets lie after the legs' clock (AT2)
};
async function causeLegs(DoorMod, tag) {
  const out = [];
  const leg = (name, pass, detail) => { if (typeof name !== 'string' || !name) throw new TypeError(`leg(name, pass): the name first (${typeof name})`); out.push({ name, pass: !!pass, detail }); };
  const c = W.readCacheObject(CACHE, acct.id);
  class App3 { }
  MA.installManageAgents(App3, {});
  const drawn = (code) => { const html = new App3()._acctUsageHtml(MA.onDemandUsageView({ limits: c.limits, fetchedAt: c.fetchedAt, windowNames: c.windowNames, reads: { total: 1, unreadAt: c.fetchedAt + 60e3, unreadCode: code } })); const m = /^<span class="acct-usage" data-old="([^"]*)" data-old-tone="warn"/.exec(html); return m ? { title: m[1].replace(/&#39;|&apos;/g, "'") } : null; };
  const owed = new Map();
  const writer = { dirty(f, o) { owed.set(f, o); }, durable(f) { const o = owed.get(f); if (!o) return Promise.resolve(false); fs.writeFileSync(f, o.produce()); return Promise.resolve(true); } };
  const cases = [
    ['not-installed', { installed: false }],
    ['spawn-failed', { spawnThrows: true }],
    ['timeout', { hang: true }],
    ['no-answer', { answer: 'no-answer' }],
    ['error', { answer: 'error' }],
    ['login-needed', { answer: 'auth' }],
    ['turn-started', { answer: 'turn' }],
    ['write-refused', { answer: 'reading', writeRefused: true }],
  ];
  for (const [cause, o] of cases) {
    const a = am.createHomeSubscription('antigravity', { name: `Cause ${cause} ${tag}` });
    fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(a.id);
    const clock = { t: AT2, m: 1000 };
    let answer = o.answer || 'reading';
    const fake = (cmd, argv, opts) => {
      if (o.spawnThrows) throw Object.assign(new Error('spawn stand-in EACCES'), { code: 'EACCES' });
      const ch = new EventEmitter(); ch.stdout = new EventEmitter(); ch.stderr = new EventEmitter(); ch.stdin = { end() { } };
      ch.kill = () => { setImmediate(() => ch.emit('close', null, 'SIGKILL')); };
      if (!o.hang) { const x = CAUSE_ANSWERS[answer]; setImmediate(() => { if (x.out) ch.stdout.emit('data', x.out); if (x.err) ch.stderr.emit('data', x.err); ch.emit('close', x.code, null); }); }
      return ch;
    };
    const door = DoorMod.createCliUsageDoor({ accounts: am, harnessOf: (id) => harnesses.get(id), cacheDir: CACHE,
      cliCmds: { check: async (be, q) => (be === 'antigravity' && q && q.force === true && o.installed !== false ? STUB : null) },
      agentEnv: () => ({ PATH: process.env.PATH }), setting: (k) => (k === 'antigravity.autoUsageReads' ? 'on' : 'manual'),
      spawnImpl: fake, now: () => clock.t, mono: () => clock.m, log: () => { }, countWriter: writer, timeoutMs: 25,
      // r12999: the writer's own malformed answer, whose why holds the RAW key (record 4083) — here a key that holds an address
      ...(o.writeRefused ? { usageWrite: { writeReading: () => ({ ok: false, why: 'refusing to write someone@example.test: the producer\'s limit set is malformed', errors: ['limits[0].window.kind must be a known kind'] }) } } : {}) });
    const p = await door.read(a.id, { person: true });
    const rec = DR.todayOf(DR.readDoorReads(CACHE, a.id), clock.t);
    const words = MA.readFailureWords(cause), d = drawn(cause);
    leg(`CAUSE ${cause}: the press answers it, the record keeps it (unreadCode), the row says its own sentence as a warning, and the press's toast says that SAME sentence`,
      p.ok === false && p.code === cause && rec.unreadCode === cause && rec.unreadAt === AT2 && !!d && d.title.startsWith(words[1] + ' No read has written anything since ') && MA.usageNotReadReason(p) === words[1] + (cause === 'turn-started' ? ' Its automatic usage reads stay stopped until the hub restarts.' : '') && (cause === 'turn-started') === (p.stopped === true) && words[0] !== MA.readFailureWords('unparsed')[0] && !/[{}]/.test(d.title),
      JSON.stringify({ code: p.code, rec, d, words }));
    if (cause === 'write-refused') {   // 主开发 r12994 / r12999: the person's page keeps what it has; the journal gets the door's words
      const SEEN = /example\.test|someone[@_]/;
      leg('…r12999 the door\'s refused write: the person\'s answer keeps the writer\'s why (its error), and the door hands its JOURNAL words beside it — the refusal by its kind, the account by its code word, the address (or its file spelling) in none',
        SEEN.test(String(p.error)) && typeof p.words === 'string' && /^(account \S+|an account): not written — the producer's limit set is malformed \(limits\[0\]\.window\.kind must be a known kind\)$/.test(p.words) && !SEEN.test(p.words),
        JSON.stringify({ error: p.error, words: p.words }));
    }
    if (cause === 'turn-started') {
      answer = 'reading'; clock.t += 61e3; clock.m += 61e3;
      const ok2 = await door.read(a.id, { person: true });
      clock.t += 31 * 60e3; clock.m += 31 * 60e3;
      const auto = await door.read(a.id, { afterTurn: true });
      leg('…A TURN\'S STOP IS NEVER LIFTED by a good read (r5868 (1)): the press reads and clears the mark — its reply says the stop holds (the toast says so) — and the next after-turn read is still refused (stopped)', ok2.ok === true && ok2.stopped === true && DR.todayOf(DR.readDoorReads(CACHE, a.id), clock.t).unreadAt === null && auto.code === 'stopped' && !!door.stoppedWhy(a.id), JSON.stringify({ ok2: ok2.code || ok2.ok, auto: auto.code }));
    }
  }
  // while the «not understood» stop stands, a later failure of another cause keeps that cause on the record: the row says why the reads wait
  {
    const a = am.createHomeSubscription('antigravity', { name: `Cause kept ${tag}` });
    fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(a.id);
    const clock = { t: AT2, m: 1000 };
    let hang = false;
    const fake = () => { const ch = new EventEmitter(); ch.stdout = new EventEmitter(); ch.stderr = new EventEmitter(); ch.stdin = { end() { } }; ch.kill = () => { setImmediate(() => ch.emit('close', null, 'SIGKILL')); }; if (!hang) setImmediate(() => { ch.stdout.emit('data', UNREAD_ANSWERS.unread.out); ch.emit('close', 0, null); }); return ch; };
    const door = DoorMod.createCliUsageDoor({ accounts: am, harnessOf: (id) => harnesses.get(id), cacheDir: CACHE,
      cliCmds: { check: async (be, q) => (be === 'antigravity' && q && q.force === true ? STUB : null) },
      agentEnv: () => ({ PATH: process.env.PATH }), setting: (k) => (k === 'antigravity.autoUsageReads' ? 'on' : 'manual'),
      spawnImpl: fake, now: () => clock.t, mono: () => clock.m, log: () => { }, countWriter: writer, timeoutMs: 25 });
    const u1 = await door.read(a.id, { afterTurn: true });
    hang = true; clock.t += 61e3; clock.m += 61e3;
    const p2 = await door.read(a.id, { person: true });
    const rec = DR.todayOf(DR.readDoorReads(CACHE, a.id), clock.t);
    leg('…WHILE THE «not understood» STOP STANDS a press that times out says its own cause (no answer in time) but the record keeps «not understood»: the row says why the automatic reads wait', u1.code === 'unparsed' && p2.code === 'timeout' && rec.unreadCode === 'unparsed' && rec.unreadAt === AT2 && MA.usageNotReadReason(p2) === MA.readFailureWords('timeout')[1], JSON.stringify({ u1: u1.code, p2: p2.code, rec }));
  }
  // a refusal before any read keeps the door's own words (r5868 read: never a cause that did not happen)
  leg('…A REFUSAL BEFORE ANY READ (the count not written, the accounts list unread, no spawn env) keeps the door\'s own words in the toast — never a read\'s cause that did not happen', MA.usageNotReadReason({ ok: false, code: 'count-failed', error: 'the read count could not be written — nothing was read' }) === 'the read count could not be written — nothing was read' && MA.usageNotReadReason({ ok: false, code: 'accounts_unread', error: 'the accounts list could not be read' }) === 'the accounts list could not be read' && MA.usageNotReadReason({ ok: false, code: 'no-account-env', error: 'x' }) === 'x');
  const names = new Set(cases.map(([k]) => k).concat('unparsed', 'day-fence'));   // day-fence: the door's own refusal at the day's fence, said on the row (主开发 r7315)
  leg(`…the table names exactly the causes the door answers (${names.size}), each its own words, and another code reads as «the last read wrote nothing»`, Object.keys(MA.READ_FAILURE).sort().join() === [...names].sort().join() && new Set(Object.values(MA.READ_FAILURE).map((x) => x[0])).size === names.size && MA.readFailureWords('something-else')[0] === 'read wrote nothing');
  return out;
}
for (const r of await causeLegs(DOOR, 'real')) ok(r.name, verdictOf(r.pass), r.detail);
{
  // the mark's own write failed ⇒ memory takes it back (the row says what the disk will say after a restart)
  const dir = path.join(ROOT, 'mark-write'); fs.mkdirSync(dir, { recursive: true });
  const failing = { dirty() { }, durable() { return Promise.resolve(false); } };
  const w1 = await DR.noteDoorAnswer(dir, 'acct-x', { understood: false, atMs: 7000, code: 'timeout' }, { writer: failing, log: () => { } });
  ok('A MARK WHOSE WRITE FAILED is taken back (r5868): false, and the record says nothing (memory as the disk)', w1 === false && DR.todayOf(DR.readDoorReads(dir, 'acct-x'), 8000).unreadAt === null);
}

// ── ⑦ NEGATIVE CONTROLS ─────────────────────────────────────────────────────
console.log('⑦ negative controls (patched copies outside the tree)');
{
  const M = mutantCopies('agy-usage', REPO);
  const PSRC = read('src/harnesses/antigravity-usage.js');
  const GUESS_FIND = "      const rf = b.remaining_fraction;";
  ok('control guess-fraction: the line exists', verdictOf(PSRC.includes(GUESS_FIND)));
  const guess = M.load('src/harnesses/antigravity-usage.js', editAnchor(PSRC, GUESS_FIND, "      const rf = typeof b.remaining_fraction === 'number' ? b.remaining_fraction : 1; // a GUESS: no fraction ⇒ full", "src/harnesses/antigravity-usage.js"), 'guess-fraction');
  const redG = parserLegs(guess).filter((r) => !r.pass);
  ok(`control guess-fraction (a missing fraction read as "full"): the NEVER GUESSED leg is RED (${redG.length} red)`, verdictOf(redG.some((r) => /^NEVER GUESSED/.test(r.name) && /remaining_fraction missing → reading/.test(r.detail || ''))), redG.map((r) => r.detail).join(' | ').slice(0, 300));
  const DSRC = read('src/server/cli-usage-door.js');
  const STOP_FIND = "    if (j.verdict === 'turn-started') {";
  ok('control no-stop: the STOP line exists', verdictOf(DSRC.includes(STOP_FIND)));
  const noStop = M.load('src/server/cli-usage-door.js', editAnchor(editAnchor(editAnchor(DSRC, STOP_FIND, "    if (false && j.verdict === 'turn-started') {", "src/server/cli-usage-door.js"), "    if (j.verdict !== 'reading') {", "    if (j.verdict !== 'reading' && j.verdict !== 'turn-started') {", "src/server/cli-usage-door.js"), "    const set = { ...j.reading, identity: id };", "    const set = { ...(j.reading || { limits: [{ limitId: 'x', windows: [] }] }), identity: id };", "src/server/cli-usage-door.js"), 'no-stop');
  const redS = (await doorLegs(noStop)).filter((r) => !r.pass).map((r) => r.name);
  ok(`control no-stop (a turn-shaped answer written): THE STOP leg is RED (${redS.length} red)`, verdictOf(redS.some((n) => /^THE STOP/.test(n))), redS.join(' | ').slice(0, 300));
  const PACE_FIND = "      if (since < paceMs) return";
  ok('control no-pace: the pace line exists', verdictOf(DSRC.includes(PACE_FIND)));
  const noPace = M.load('src/server/cli-usage-door.js', editAnchor(DSRC, PACE_FIND, "      if (false && since < paceMs) return", "src/server/cli-usage-door.js"), 'no-pace');
  const redP = (await doorLegs(noPace)).filter((r) => !r.pass).map((r) => r.name);
  ok(`control no-pace (every press runs agy): the "inside the minute" leg is RED (${redP.length} red)`, verdictOf(redP.some((n) => /inside the minute/.test(n))), redP.join(' | ').slice(0, 300));
  // ⑧'s reds (主开发 r5799): the release's parser; a parser reading ANY fraction at the epoch; the release's door; a door with no mark
  const NS_FIND = "      const notStarted = rf === 1 && (reset === 0 || noReset);";
  const relParser = M.load('src/harnesses/antigravity-usage.js', editAnchor(PSRC, "(reset <= 0 && !notStarted)", "reset <= 0", "src/harnesses/antigravity-usage.js"), 'release-parser');
  const redR = captureLegs(relParser).filter((r) => !r.pass).map((r) => r.name);
  ok(`control release-parser (a reset at the epoch refused, as on 6b620ab1f): THE 1.5.19 CAPTURE leg is RED — the parser answers null (${redR.length} red)`, gateOf(redR.some((n) => /^THE 1\.5\.19 CAPTURE/.test(n))) && relParser.readingOfUsageGroups(FIX2.envelope, { measuredAt: AT2 }) === null, redR.join(' | ').slice(0, 300));
  const loose = M.load('src/harnesses/antigravity-usage.js', editAnchor(PSRC, NS_FIND, "      const notStarted = reset === 0 || noReset;", "src/harnesses/antigravity-usage.js"), 'epoch-any-fraction');
  const redL = captureLegs(loose).filter((r) => !r.pass);
  ok(`control epoch-any-fraction (the epoch read as «not started» beside a used fraction): the STAYS UNPARSED leg is RED (${redL.length} red)`, verdictOf(redL.some((r) => /EVERYTHING ELSE STAYS UNPARSED/.test(r.name) && /0\.6\) → reading/.test(r.detail || ''))), redL.map((r) => r.detail).join(' | ').slice(0, 300));
  // ⑧c's reds (主开发 r11691): the release's judge — a window with NO reset field never «not started» — over the capture and at the door
  const rel1530 = M.load('src/harnesses/antigravity-usage.js', editAnchor(PSRC, NS_FIND, "      const notStarted = rf === 1 && reset === 0;", "src/harnesses/antigravity-usage.js"), 'release-no-reset-field');
  const red3 = capture3Legs(rel1530).filter((r) => !r.pass).map((r) => r.name);
  ok(`control release-no-reset-field (no reset field read as not understood, as at f5ee5ca0f): THE 1.5.30 CAPTURE leg is RED — unparsed (${red3.length} red)`, verdictOf(red3.some((n) => /^THE 1\.5\.30 CAPTURE/.test(n))), red3.join(' | ').slice(0, 300));
  const red3d = (await unreadLegs(DOOR, 'release-1530', { cap: 'capture3', ver: '1.5.30', judgeWith: rel1530 })).filter((r) => !r.pass).map((r) => r.name);
  ok(`control release-no-reset-field at the door: a press answered in the 1.5.30 shape writes nothing, the mark and the stop stand — the CLEARS leg is RED (${red3d.length} red)`, verdictOf(red3d.some((n) => /1\.5\.30 shape writes the reading, CLEARS the mark/.test(n))), red3d.join(' | ').slice(0, 300));
  const relDoor = M.load('src/server/cli-usage-door.js', editAnchor(DSRC, "    if (j.verdict === 'unparsed') {", "    if (false && j.verdict === 'unparsed') {", "src/server/cli-usage-door.js"), 'release-door');
  const redD = (await unreadLegs(relDoor, 'release-door')).filter((r) => !r.pass);
  ok(`control release-door (an answer not understood stops nothing, as on 6b620ab1f): the LAW 2 leg is RED — three reads (${redD.length} red)`, verdictOf(redD.some((r) => /^LAW 2/.test(r.name) && /"runs":3/.test(r.detail || ''))), redD.map((r) => r.detail).join(' | ').slice(0, 300));
  const noMark = M.load('src/server/cli-usage-door.js', editAnchor(DSRC, "      noteAnswer(id, false, at, 'unparsed');\n", "", "src/server/cli-usage-door.js"), 'no-mark');
  const redM = (await unreadLegs(noMark, 'no-mark')).filter((r) => !r.pass).map((r) => r.name);
  ok(`control no-mark (the door keeps no mark of an answer not understood): the LAW 3 record leg is RED (${redM.length} red)`, verdictOf(redM.some((n) => /^LAW 3/.test(n))), redM.join(' | ').slice(0, 300));
  const neverClear = M.load('src/server/cli-usage-door.js', editAnchor(DSRC, "    noteAnswer(id, true, at);", "", "src/server/cli-usage-door.js"), 'never-clears');
  const redC = (await unreadLegs(neverClear, 'never-clears')).filter((r) => !r.pass).map((r) => r.name);
  ok(`control never-clears (an answer read leaves the mark standing): the CLEARS the mark leg is RED (${redC.length} red)`, verdictOf(redC.some((n) => /CLEARS the mark/.test(n))), redC.join(' | ').slice(0, 300));
  const stopsPress = M.load('src/server/cli-usage-door.js', editAnchor(DSRC, "      if (caller !== 'person' && stopped.has(id)) return", "      if (stopped.has(id)) return", "src/server/cli-usage-door.js"), 'stops-press');
  const redP2 = (await unreadLegs(stopsPress, 'stops-press')).filter((r) => !r.pass).map((r) => r.name);
  ok(`control stops-press (the stop refuses a person's press too): the PERSON'S PRESS leg is RED (${redP2.length} red)`, verdictOf(redP2.some((n) => /A PERSON'S PRESS still reads once/.test(n))), redP2.join(' | ').slice(0, 300));
  // the follow's reds (主开发 r5868)
  const noLift = M.load('src/server/cli-usage-door.js', editAnchor(DSRC, "    if (stopped.get(id) === UNREAD_WHY) { stopped.delete(id);", "    if (false) { stopped.delete(id);", "src/server/cli-usage-door.js"), 'no-lift');
  const redNL = (await unreadLegs(noLift, 'no-lift')).filter((r) => !r.pass).map((r) => r.name);
  ok(`control no-lift (a good read leaves the «not understood» stop, as at 611238103): the LIFTS leg is RED (${redNL.length} red)`, verdictOf(redNL.some((n) => /LIFTS the «not understood» stop/.test(n))), redNL.join(' | ').slice(0, 300));
  const liftsAny = M.load('src/server/cli-usage-door.js', editAnchor(DSRC, "if (stopped.get(id) === UNREAD_WHY) {", "if (stopped.has(id)) {", "src/server/cli-usage-door.js"), 'lifts-any');
  const redLA = (await causeLegs(liftsAny, 'lifts-any')).filter((r) => !r.pass).map((r) => r.name);
  ok(`control lifts-any (a good read lifts a TURN's stop too): the A TURN'S STOP leg is RED (${redLA.length} red)`, verdictOf(redLA.some((n) => /A TURN'S STOP IS NEVER LIFTED/.test(n))), redLA.join(' | ').slice(0, 300));
  const noTimeout = M.load('src/server/cli-usage-door.js', editAnchor(DSRC, "    if (r.timedOut && j.verdict !== 'reading') {", "    if (false) {", "src/server/cli-usage-door.js"), 'no-timeout');
  const redNT = (await causeLegs(noTimeout, 'no-timeout')).filter((r) => !r.pass).map((r) => r.name);
  ok(`control no-timeout (the bound's kill read as «no answer», as on the release): the CAUSE timeout leg is RED (${redNT.length} red)`, gateOf(redNT.some((n) => /^CAUSE timeout:/.test(n))) && !redNT.some((n) => /^CAUSE (not-installed|spawn-failed|error):/.test(n)), redNT.join(' | ').slice(0, 300));
  const DRSRC = read('src/door-reads.js');
  const keepLost = M.load('src/door-reads.js', editAnchor(DRSRC, "  const unmark = () => { if (mem.get(f) === next) mem.set(f, prev); return false; };", "  const unmark = () => false;", "src/door-reads.js"), 'keep-lost-mark');
  const kdir = path.join(ROOT, 'mark-write-red'); fs.mkdirSync(kdir, { recursive: true });
  const kw = await keepLost.noteDoorAnswer(kdir, 'acct-y', { understood: false, atMs: 7000, code: 'timeout' }, { writer: { dirty() { }, durable() { return Promise.resolve(false); } }, log: () => { } });
  ok('control keep-lost-mark (memory keeps a mark its write lost): the record still says it — the leg\'s condition is RED', kw === false && keepLost.todayOf(keepLost.readDoorReads(kdir, 'acct-y'), 8000).unreadAt === 7000);
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 3 })) ok(r.name, verdictOf(r.pass), r.detail);
}

console.log(`\n${fail ? fail + ' FAILED (' + pass + ' passed)' : 'ALL PASS (' + pass + ')'}`);
process.exit(fail ? 1 : 0);
