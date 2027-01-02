#!/usr/bin/env node
// AN ANTIGRAVITY USAGE WALL BECOMES A READING (lane agy-wall-signal; the owner 2026-11-02: «antigravity会话撞墙了但是用量
// 一直没刷新出来，一直显示0%，我刚才手动刷新才刷出来»). The incident's three wrapper records (the notice, the prompt_end, the
// usage — userW's account shape agy-<12hex>, model gemini-4-argon-high) and the fake agy answering the on-demand read are
// the ONLY inputs: no real agy, no vendor, no timer.
//   ① the parser (src/harnesses/antigravity-wall.js): the notice and the prompt_end → ONE typed signal each (the Gemini
//     group, the weekly window, resetsAt = ts + «90h39m34s», 100 %, source 'stream'); everything else → null;
//   ② the duration grammar («90h39m34s» «4h12m» «59s» «1d2h») — any other spelling is NO signal ('unread'), never a guess;
//   ③ the group: gemini-* ⇒ Gemini Models, claude-* / gpt-* ⇒ Claude and GPT models, anything else ⇒ no signal;
//   ④ the window rule at 5 h ± 1 s;  ⑤ the notice + its prompt_end are ONE wall;
//   ⑥ THE WRITE (src/server/stream-wall.js → the one write path): the walled window at 100 % until its reset, the 5h window
//     and the other group UNTOUCHED, agy's window names carried, the session's ACCOUNT (never the machine login);
//     a newer measured reading wins, a late wall changes nothing;
//   ⑦ THE ROOM SENTENCE: only with the other group's weekly window READ under 90 %; the notice card carries the facts;
//     en / zh / ja say it;
//   ⑧ THE ONE-SHOT (the owner's ruling «A»): one spawn of the on-demand argv per account per wall, the reading replaces
//     the 100 %; the same wall twice ⇒ one; a second window ⇒ a second; 'turn-started' ⇒ nothing written + disarmed;
//     'auth-required' ⇒ one line, no retry; a harness without `onDemand.onWallSignal` ⇒ zero spawns; 24 h with no wall
//     ⇒ zero spawns; a replayed (not live) wall ⇒ zero spawns;
//   ⑨ THE REAL CONSUMER (src/server/stdout/acp-events.js) fed the incident's three records writes the wall;
//   ⑩ the gauge law: a window that states no spend draws no donut (onDemandUsageView).
// Run: node scripts/test-agy-wall-signal.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';   // r6398: the tip's road and the latest-read rule's copies, outside the tree (§51)
import { verdictOf, gateOf } from './lib/check.mjs';
import { zhQuoted } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } return !!c; };
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.error('src/lib/build-version.js is missing — run `npm run build` first'); process.exit(1); }

const AW = require(path.join(REPO, 'src/harnesses/antigravity-wall.js'));
const SW = require(path.join(REPO, 'src/server/stream-wall.js'));
const QM = require(path.join(REPO, 'src/quota-model.js'));
const U = require(path.join(REPO, 'src/harnesses/antigravity-usage.js'));
const W = require(path.join(REPO, 'src/usage-cache-write.js'));
const harnesses = require(path.join(REPO, 'src/harnesses'));
const clone = (o) => JSON.parse(JSON.stringify(o));
const G = AW.GEMINI_GROUP, C = AW.CLAUDE_GPT_GROUP;
// THE INCIDENT (brief facts; the conversation id and account are shapes only)
const TS = '2026-11-02T13:21:36.043Z', T = Date.parse(TS);
const TEXT = 'Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 90h39m34s.';
const NOTICE = { ts: TS, type: 'acp', kind: 'notice', level: 'error', text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): ' + TEXT, noticeKind: 'agy-error' };
const PEND = { ts: '2026-11-02T13:21:36.045Z', type: 'acp', kind: 'prompt_end', promptId: 'p39-3287287', stopReason: 'error', error: { message: TEXT, status: 'ERROR' } };
const USAGE = { ts: '2026-11-02T13:21:36.053Z', type: 'acp', kind: 'usage', sessionId: '00000000-0000-4000-8000-000000000000', total: {}, turn: {}, last: {}, model: 'gemini-4-argon-high', modelFrom: 'agy', durationSeconds: 808712.58 };
const RESET = 1793952070; // the re-check's Gemini weekly reset — exactly ts + 90h39m34s
const EARLIER = T - 2 * 86400e3; // the account's Re-check TWO DAYS before the wall (ms — r3: it was 172.8 s)
const MODEL = { model: 'gemini-4-argon-high' };

console.log('① the three record shapes → one signal each (or none)');
{
  const n = AW.signalFromStream(NOTICE, MODEL), e = AW.signalFromStream(PEND, MODEL);
  ok('the notice → the Gemini group\'s WEEKLY window, 100 %, resetsAt = ts + 90h39m34s (the re-check\'s own reset, to the second), source stream', gateOf(n) && n.kind === 'exhausted' && n.source === 'stream' && n.limitId === G && n.window === '7d' && n.usedPct === 100 && n.resetsAt === RESET && n.measuredAt === T, JSON.stringify(n));
  ok('…the prompt_end → the same wall (its promptId kept)', gateOf(e) && e.limitId === G && e.window === '7d' && e.resetsAt === RESET && e.promptId === 'p39-3287287', JSON.stringify(e));
  ok('the usage record, an ordinary turn end, another notice kind, a non-quota error → null', verdictOf([USAGE, { ...PEND, stopReason: 'end_turn', error: null }, { ...NOTICE, noticeKind: 'agy-system' }, { ...NOTICE, text: 'Antigravity: UNAVAILABLE (code 503): try again. Resets in 5m.' }, { ...PEND, error: { message: 'stream disconnected' } }, null, {}].every((r) => AW.signalFromStream(r, MODEL) === null)));
  ok('the descriptor carries it: antigravity\'s quota.signalFromStream IS the parser (not NULL_QUOTA\'s)', harnesses.get('antigravity').quota.signalFromStream === AW.signalFromStream && verdictOf(harnesses.hasLimitSignal(harnesses.get('antigravity').quota)));
}

console.log('② the duration grammar');
{
  const pins = { '90h39m34s': 326374, '4h12m': 15120, '59s': 59, '1d2h': 93600, '90h39m34s.': 326374 };
  ok('pinned spellings parse exactly', verdictOf(Object.entries(pins).every(([k, v]) => AW.parseResetDuration(k) === v)), JSON.stringify(Object.fromEntries(Object.keys(pins).map((k) => [k, AW.parseResetDuration(k)]))));
  const bad = ['', 'soon', '90h39m34', '1.5h', '90 h', 'h', '-5s', '5x', '2h1d', 'tomorrow', '3600'];
  ok('every other spelling → null (never a guess)', verdictOf(bad.every((s) => AW.parseResetDuration(s) === null)), JSON.stringify(bad.map((s) => AW.parseResetDuration(s))));
  const u = AW.signalFromStream({ ...NOTICE, text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): Individual quota reached. Resets in a while.' }, MODEL);
  ok('a wall whose countdown is unreadable → kind unread (why duration), no limit, no reset', gateOf(u) && u.kind === 'unread' && u.why === 'duration' && !('resetsAt' in u), JSON.stringify(u));
}

console.log('③ the model group');
{
  ok('gemini-* ⇒ Gemini Models; claude-* / gpt-* ⇒ Claude and GPT models (the names the on-demand reading uses)', AW.modelGroupOf('gemini-4-argon-high') === G && AW.modelGroupOf('Gemini-3.1-pro') === G && AW.modelGroupOf('claude-sonnet-4-6') === C && AW.modelGroupOf('gpt-oss-120b') === C);
  const fx = JSON.parse(read('scripts/fixtures/antigravity-usage-1.4.3.json'));
  ok('…both names are the capture\'s own group names', JSON.stringify(fx.envelope.command.data.groups.map((g) => g.name)) === JSON.stringify([G, C]));
  ok('an unknown model / none ⇒ null', verdictOf([null, '', 'default', 'llama-3', 'models/gemini-x', 'agemini-x'].every((m) => AW.modelGroupOf(m) === null)));
  const u = AW.signalFromStream(NOTICE, { model: 'llama-3' }), v = AW.signalFromStream(NOTICE, {});
  ok('…and the wall is then NO signal (why model) — never the wrong bucket', gateOf(u) && u.kind === 'unread' && u.why === 'model' && gateOf(v) && v.why === 'model', JSON.stringify([u, v]));
}

console.log('④ the window rule: a reset more than 5 h away is the weekly window');
{
  ok('5 h − 1 s and 5 h ⇒ 5h; 5 h + 1 s ⇒ 7d', AW.windowKindFor(17999) === '5h' && AW.windowKindFor(18000) === '5h' && AW.windowKindFor(18001) === '7d');
  const at = (d) => AW.signalFromStream({ ...NOTICE, text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): Individual quota reached. Resets in ' + d + '.' }, MODEL);
  ok('…through the parser: «5h» → 5h, «5h0m1s» → 7d, «4h12m» → 5h (its reset at ts + 15120 s)', at('5h').window === '5h' && at('5h0m1s').window === '7d' && at('4h12m').window === '5h' && at('4h12m').resetsAt === Math.floor((T + 15120e3) / 1000));
}

console.log('⑤ one wall, said twice');
{
  const n = AW.signalFromStream(NOTICE, MODEL), e = AW.signalFromStream(PEND, MODEL);
  ok('the notice and its prompt_end (2 ms apart) are ONE wall', verdictOf(SW.sameWall(n, e)));
  const later = AW.signalFromStream({ ...NOTICE, ts: new Date(T + 3000).toISOString() }, MODEL);
  ok('3 s apart with no shared prompt → two walls; another window → two walls', !SW.sameWall(n, later) && !SW.sameWall(n, { ...e, window: '5h' }));
  ok('the same prompt id → one wall whatever the gap', verdictOf(SW.sameWall({ ...e, measuredAt: T + 60000 }, e)));
}

// ── the world for ⑥ – ⑨: a real accounts store, the real door, the fake agy ──
const ROOT = scratch('agy-wall');
fs.rmSync(ROOT, { recursive: true, force: true });
const MACHINE = path.join(ROOT, 'machine-home'), DATA = path.join(ROOT, 'data'), CACHE = path.join(DATA, 'usage-cache'), LOG = path.join(ROOT, 'agy.log'), ENV_FILE = path.join(ROOT, 'incident-usage.json');
for (const d of [MACHINE, CACHE]) fs.mkdirSync(d, { recursive: true });
process.env.HOME = MACHINE;
const STUB = path.join(REPO, 'scripts/fixtures/antigravity-agy');
const AGY = require(path.join(REPO, 'src/harnesses/antigravity.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const am = new AccountManager({ dataDir: DATA });
const mkAcct = (name) => { const a = am.createHomeSubscription('antigravity', { name }); fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(a.id); return a; };
const A = mkAcct('Personal Ultra'), B = mkAcct('Second'), Cc = mkAcct('Third'), D = mkAcct('Fourth');
const runs = () => { try { return fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.argv && x.argv[0] === '-p'); } catch { return []; } };
// the on-demand envelope (agy 1.4.3's usage-groups shape) at the incident's numbers
const FIX = JSON.parse(read('scripts/fixtures/antigravity-usage-1.4.3.json'));
function envelope({ g7, g7r, g5, g5r, c7, c7r, c5, c5r }) {
  const env = clone(FIX.envelope);
  const set = (g, win, used, r) => { const b = env.command.data.groups.find((x) => x.name === g).buckets.find((x) => x.window === win); b.remaining_fraction = Math.round((1 - used / 100) * 1e4) / 1e4; b.reset_time = new Date(r * 1000).toISOString(); };
  set(G, 'weekly', g7, g7r); set(G, '5h', g5, g5r); set(C, 'weekly', c7, c7r); set(C, '5h', c5, c5r);
  return env;
}
const sec = (ms) => Math.floor(ms / 1000);
const INCIDENT = envelope({ g7: 99.22, g7r: RESET, g5: 27.51, g5r: sec(T) + 3 * 3600, c7: 0, c7r: sec(T) + 7 * 86400, c5: 0, c5r: sec(T) + 5 * 3600 });
fs.writeFileSync(ENV_FILE, JSON.stringify(INCIDENT));
// the reading the account held BEFORE the wall (a Re-check two days earlier)
const seed = (key, at, env) => { const j = U.judgeUsageAnswer({ code: 0, stdout: JSON.stringify(env), measuredAt: at }); return W.writeReading({ cacheDir: CACHE, key, set: { ...j.reading, identity: key }, extras: { backend: 'antigravity' }, source: 'cli-usage', backend: 'antigravity' }); };
const BEFORE = envelope({ g7: 40, g7r: RESET, g5: 10, g5r: sec(T) + 3600, c7: 0, c7r: sec(EARLIER) + 7 * 86400, c5: 0, c5r: sec(T) + 4 * 3600 });
const disk = (key) => W.readCacheObject(CACHE, key);
const lim = (o, id) => (o && o.limits || []).find((l) => l.limitId === id);
const win = (o, id, k) => QM.windowOfKind(lim(o, id), k);

const clock = { t: T + 50 };
let usageMode = 'file:' + ENV_FILE;
const logs = [];
const DOOR = require(path.join(REPO, 'src/server/cli-usage-door.js'));
const mkDoor = (harnessOf = (id) => harnesses.get(id)) => DOOR.createCliUsageDoor({
  accounts: am, harnessOf, cacheDir: CACHE,
  cliCmds: { check: async (be, o) => (be === 'antigravity' && o && o.force === true ? STUB : null) },
  agentEnv: () => ({ PATH: process.env.PATH, AGY_STUB_LOG: LOG, AGY_STUB_USAGE: usageMode }),
  setting: () => 'manual', now: () => clock.t, log: (l) => logs.push(l),
});
const door = mkDoor();
const mkRoad = (o = {}) => SW.createStreamWallRoad({ harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, door, now: () => clock.t, log: (l) => logs.push(l), ...o });
const sess = (acct, model = 'gemini-4-argon-high') => ({ backend: 'antigravity', _accountId: acct ? acct.id : null, _spawnModel: model });
const modelOf = (s) => () => s._spawnModel;

console.log('⑥ THE WRITE: the walled window, nothing else');
{
  seed(A.id, EARLIER, BEFORE);
  const before = disk(A.id);
  const road = mkRoad({ door: null });
  const s = sess(A);
  const r = road.onRecord(s, NOTICE, { modelOf: modelOf(s) });
  const after = disk(A.id);
  const g7 = win(after, G, '7d');
  ok('the Gemini weekly window: 100 %, its reset the one agy named, measured at the wall', gateOf(g7) && g7.usedPct === 100 && g7.resetsAt === RESET && g7.measuredAt === T && g7.state === 'running', JSON.stringify(g7));
  ok('…the Gemini 5h window UNTOUCHED (the merge is per window)', JSON.stringify(win(after, G, '5h')) === JSON.stringify(win(before, G, '5h')));
  ok('…the Claude and GPT limit UNTOUCHED (the merge is per limit)', JSON.stringify(lim(after, C)) === JSON.stringify(lim(before, C)));
  ok('…the Gemini limit says who measured it last (stream) and the file keeps the backend + agy\'s window names', lim(after, G).source === 'stream' && after.backend === 'antigravity' && after.windowNames?.['Gemini Models/7d'] === 'Weekly Limit Remaining' && after.source === 'stream');
  // THE AGE RULE (r2): the row's age label is the file's fetchedAt — a wall never moves it (it stamps only its own window)
  const MA0 = await import(path.join(REPO, 'src/lib/manage-agents.js'));
  ok('…the file\'s fetchedAt (the row\'s age label) stays the STALE reading\'s — the untouched windows keep their age; the walled window carries the wall\'s own measuredAt', after.fetchedAt === before.fetchedAt && after.fetchedAt === EARLIER && MA0.onDemandUsageView({ limits: after.limits, fetchedAt: after.fetchedAt }).fetchedAt === EARLIER, JSON.stringify([before.fetchedAt, after.fetchedAt]));
  ok('the answer names the room (the other group\'s weekly window read at 0 %)', gateOf(r) && gateOf(r.wallRoom) && r.wallRoom.name === C && r.wallRoom.usedPct === 0, JSON.stringify(r && r.wallRoom));
  const mid = fs.readFileSync(W.cacheFileFor(CACHE, A.id), 'utf8');
  ok('the prompt_end of the same wall writes nothing more', road.onRecord(s, PEND, { modelOf: modelOf(s) }) === null && fs.readFileSync(W.cacheFileFor(CACHE, A.id), 'utf8') === mid);
  // the machine's own login: no account row reads it
  const m0 = fs.readdirSync(CACHE).length, n0 = logs.length;
  const road2 = mkRoad({ door: null });
  ok('a session on the machine\'s own login (no account): nothing written, ONE line', road2.onRecord(sess(null), NOTICE, { modelOf: () => 'gemini-4-argon-high' }) === null && road2.onRecord(sess(null), { ...NOTICE, ts: new Date(T + 9000).toISOString() }, { modelOf: () => 'gemini-4-argon-high' }) === null && fs.readdirSync(CACHE).length === m0 && logs.slice(n0).filter((l) => /machine's own login/.test(l)).length === 1, logs.slice(n0).join(' | '));
  // an unknown model: nothing, one line
  const n1 = logs.length, b0 = fs.readFileSync(W.cacheFileFor(CACHE, A.id), 'utf8');
  const road3 = mkRoad({ door: null });
  road3.onRecord(sess(A, 'llama-3'), NOTICE, { modelOf: () => 'llama-3' }); road3.onRecord(sess(A, 'llama-3'), PEND, { modelOf: () => 'llama-3' });
  ok('a model of no known group: nothing written, the refusal said ONCE', fs.readFileSync(W.cacheFileFor(CACHE, A.id), 'utf8') === b0 && logs.slice(n1).filter((l) => /not read \(model\)/.test(l)).length === 1, logs.slice(n1).join(' | '));
  // the stream's model when the session names none: the last `usage` record
  const road4 = mkRoad({ door: null });
  const s4 = sess(B, null);
  road4.onRecord(s4, USAGE, { modelOf: () => null });
  road4.onRecord(s4, NOTICE, { modelOf: () => null });
  ok('a session with no chosen model: the model agy\'s own usage record named decides the group', win(disk(B.id), G, '7d')?.usedPct === 100);
}

console.log('⑥b provenance: the newest measurement wins, a late wall changes nothing');
{
  // a measured reading taken AFTER a wall: written later, newer ⇒ it replaces the 100 %
  const after = U.judgeUsageAnswer({ code: 0, stdout: JSON.stringify(INCIDENT), measuredAt: T + 5000 });
  W.writeReading({ cacheDir: CACHE, key: A.id, set: { ...after.reading, identity: A.id }, extras: { backend: 'antigravity', windowNames: after.reading.extra.windowNames }, source: 'cli-usage', backend: 'antigravity' });
  ok('a measured reading after the wall REPLACES its 100 % (Gemini weekly 99.22 %, source cli-usage)', win(disk(A.id), G, '7d').usedPct === 99.22 && lim(disk(A.id), G).source === 'cli-usage');
  // a LATE wall record (stamped before that reading) arrives now: nothing changes
  const road = mkRoad({ door: null });
  const b = fs.readFileSync(W.cacheFileFor(CACHE, A.id), 'utf8');
  const r = road.onRecord(sess(A), { ...NOTICE, ts: new Date(T + 1000).toISOString() }, { modelOf: () => 'gemini-4-argon-high' });
  const g = win(disk(A.id), G, '7d');
  ok('a wall stamped BEFORE the stored reading never overwrites it (and says so)', r === null && g.usedPct === 99.22 && g.measuredAt === T + 5000 && verdictOf(logs.some((l) => /a newer reading of Gemini Models 7d stands/.test(l))), JSON.stringify(g));
  ok('…the file\'s other limits are as they were', JSON.stringify(lim(disk(A.id), C)) === JSON.stringify(lim(JSON.parse(b), C)));
  // a wall whose reset already passed says nothing about now
  clock.t = T + 3600e3; // read an hour after a wall that lifted 59 s after it
  ok('a wall whose reset is already past (59 s, read 1 h later) writes nothing', mkRoad({ door: null }).onRecord(sess(D), { ...NOTICE, text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): Individual quota reached. Resets in 59s.' }, { modelOf: () => 'gemini-4-argon-high' }) === null && disk(D.id) === null);
  clock.t = T + 50;
}

console.log('⑦ the room sentence');
{
  const lims = (c7, c7r, at = T) => { const j = U.judgeUsageAnswer({ code: 0, stdout: JSON.stringify(envelope({ g7: 99, g7r: RESET, g5: 1, g5r: sec(T) + 3600, c7, c7r, c5: 0, c5r: sec(T) + 3600 })), measuredAt: at }); return j.reading.limits; };
  ok('the other group\'s weekly window read at 0 % → «Claude and GPT models», 0', JSON.stringify(SW.roomOf(lims(0, sec(T) + 7 * 86400), G, T)) === JSON.stringify({ name: C, usedPct: 0 }));
  ok('…at 42.6 % → 43 (a whole percent)', SW.roomOf(lims(42.6, sec(T) + 3 * 86400), G, T)?.usedPct === 43);
  ok('…at 90 % or more → no sentence', SW.roomOf(lims(90, sec(T) + 3 * 86400), G, T) === null && SW.roomOf(lims(97, sec(T) + 3 * 86400), G, T) === null);
  ok('…its reset already LANDED (shown reset, unconfirmed) → no sentence (never a guess)', SW.roomOf(lims(10, sec(T) - 3600, T - 6 * 86400), G, T) === null);
  ok('…no other group read, or only the walled one → no sentence', SW.roomOf([], G, T) === null && SW.roomOf(lims(0, sec(T) + 86400).filter((l) => l.limitId === G), G, T) === null);
  // the normalizer carries the facts onto the notice card; garbage never rides
  const { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
  const mm = new AcpMessageManager();
  mm._processNotice({ ...NOTICE, wallRoom: { name: C, usedPct: 0 } }, false);
  mm._processNotice({ ...NOTICE, wallRoom: { name: '<b>x</b>'.repeat(30), usedPct: 'NaN' } }, false);
  mm._processNotice({ ...NOTICE }, false);
  const all = [...(mm.messages || mm._messages || mm.getMessages?.() || [])];
  const [c1, c2, c3] = all.slice(-3);
  ok('the wall notice card keeps its words and carries { name, usedPct } — and nothing for a malformed or absent room', gateOf(c1) && c1.noticeKind === 'agy-error' && c1.status === 'error' && c1.content[0].text === 'Error: ' + NOTICE.text && JSON.stringify(c1.content[0].wallRoom) === JSON.stringify({ name: C, usedPct: 0 }) && gateOf(c2) && !('wallRoom' in c2.content[0]) && gateOf(c3) && !('wallRoom' in c3.content[0]), JSON.stringify(all.slice(-3).map((m) => m && m.content)));
  // the words: en literal = the zh / ja key; both translated
  const KEY = '{name}: weekly limit {pct} % used — switch this conversation’s model to continue';
  const CR = read('src/lib/chat-renderers.js');
  ok('the client says it through t() with the one key (beside the wall notice and as its own line)', gateOf(CR.includes(`t('${KEY}'`)) && gateOf(/const room = msg\.content\?\.\[0\]\?\.wallRoom;/.test(CR)) && verdictOf(/msg\.noticeKind === 'usage-wall-room' && msg\.content\?\.\[0\]\?\.wallRoom/.test(CR)));
  const zh = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, ja = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  const zt = zh && zh[KEY], jt = ja && ja[KEY];
  ok('en / zh / ja keys load, each with both placeholders', typeof zt === 'string' && typeof jt === 'string' && verdictOf([zt, jt].every((s) => s.includes('{name}') && s.includes('{pct}'))), JSON.stringify([zt, jt]));
  const rn = SW.roomNotice({ name: C, usedPct: 0 });
  ok('the after-read line is a notice record the journal shape knows (info, usage-wall-room) with the brief\'s English', rn.type === 'acp' && rn.kind === 'notice' && rn.level === 'info' && rn.noticeKind === 'usage-wall-room' && rn.text === "Claude and GPT models: weekly limit 0 % used — switch this conversation's model to continue");
}

console.log('⑧ THE ONE-SHOT (owner\'s ruling A): one read per account per wall');
{
  fs.rmSync(LOG, { force: true });
  for (const a of [A, B, Cc, D]) fs.rmSync(W.cacheFileFor(CACHE, a.id), { force: true });
  seed(A.id, EARLIER, BEFORE);
  clock.t = T + 50;
  const said = [];
  const road = mkRoad();
  const s = sess(A);
  const r1 = road.onRecord(s, NOTICE, { modelOf: modelOf(s), say: (x) => said.push(x) });
  const r2 = road.onRecord(s, PEND, { modelOf: modelOf(s), say: (x) => said.push(x) });
  await (r1 && r1.oneShot);
  const run = runs();
  ok('a wall ⇒ EXACTLY ONE spawn of the on-demand argv, in the account\'s own HOME root', run.length === 1 && JSON.stringify(run[0].argv) === JSON.stringify(U.USAGE_ARGV) && run[0].home === A.dir && run[0].bus === 'disabled:', JSON.stringify(run));
  ok('…the notice\'s prompt_end fires nothing more', r2 === null);
  const g7 = win(disk(A.id), G, '7d'), g5 = win(disk(A.id), G, '5h');
  ok('…the reading REPLACES the stream\'s 100 % — every window as agy says (Gemini weekly 99.22 %, 5h 27.51 %, the same reset)', g7.usedPct === 99.22 && g7.resetsAt === RESET && g5.usedPct === 27.51 && lim(disk(A.id), G).source === 'cli-usage', JSON.stringify([g7, g5]));
  ok('…the room was known at the wall, so the notice carries it and no second line is said', gateOf(r1.wallRoom) && r1.wallRoom.name === C && said.length === 0);
  // a retry hitting the SAME wall later (agy counts down: the same reset instant, ±1 s) — nothing
  clock.t = T + 10 * 60e3;
  const retry = road.onRecord(s, { ...NOTICE, ts: new Date(T + 10 * 60e3).toISOString(), text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): Individual quota reached. Resets in 90h29m35s.' }, { modelOf: modelOf(s) });
  await (retry && retry.oneShot);
  ok('a retry on the SAME wall (same reset) ⇒ the wall rewritten, NO second spawn', runs().length === 1 && gateOf(retry) && !retry.oneShot && win(disk(A.id), G, '7d').usedPct === 100, JSON.stringify(runs().length));
  // a SECOND window (the Gemini 5h wall) — another wall ⇒ a second spawn (the door's minute has passed)
  clock.t = T + 12 * 60e3;
  const w5 = road.onRecord(s, { ...NOTICE, ts: new Date(clock.t).toISOString(), text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): Individual quota reached. Resets in 2h48m.' }, { modelOf: modelOf(s) });
  await (w5 && w5.oneShot);
  ok('a SECOND window (the 5h wall) ⇒ a second spawn', runs().length === 2 && gateOf(w5) && !!w5.oneShot, String(runs().length));
  // the room unknown at the wall, known after the read ⇒ ONE line said into the chat
  const s2 = sess(B), said2 = [];
  clock.t = T + 50;
  const rb = road.onRecord(s2, NOTICE, { modelOf: modelOf(s2), say: (x) => said2.push(x) });
  await (rb && rb.oneShot);
  ok('an account with NO earlier reading: no room at the wall; the one-shot reads it and ONE room line is said (the 0 % group)', gateOf(rb) && rb.wallRoom === null && said2.length === 1 && said2[0].noticeKind === 'usage-wall-room' && said2[0].wallRoom.name === C && said2[0].wallRoom.usedPct === 0 && runs().length === 3, JSON.stringify(said2));
}

console.log('⑧b the judge\'s STOP, a refusal, the capability row, no timer, no replay');
{
  // 'turn-started' ⇒ nothing written, the one-shot disarmed for that account, said by name
  usageMode = 'turn';
  const road = mkRoad();
  const s = sess(Cc);
  clock.t = T + 50;
  const r = road.onRecord(s, NOTICE, { modelOf: modelOf(s) });
  const before = fs.readFileSync(W.cacheFileFor(CACHE, Cc.id), 'utf8');
  await (r && r.oneShot);
  ok('a turn-shaped answer ⇒ the stream\'s wall stands (nothing more written) and the road says STOP / DISARMED', runs().length === 4 && fs.readFileSync(W.cacheFileFor(CACHE, Cc.id), 'utf8') === before && verdictOf(logs.some((l) => /STOP — the wall re-check is DISARMED until the hub restarts/.test(l))));
  clock.t = T + 30 * 60e3;
  const r2 = road.onRecord(s, { ...NOTICE, ts: new Date(clock.t).toISOString(), text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): Individual quota reached. Resets in 3h.' }, { modelOf: modelOf(s) });
  ok('…a NEW wall on that account still writes, but fires NOTHING (disarmed until the hub restarts)', gateOf(r2) && r2.oneShot === null && runs().length === 4 && win(disk(Cc.id), G, '5h')?.usedPct === 100);
  // 'auth-required' ⇒ nothing, one line, no retry; a later wall may try again
  usageMode = 'auth';
  const s4 = sess(D);
  clock.t = T + 50;
  const n0 = logs.length;
  const a1 = road.onRecord(s4, NOTICE, { modelOf: modelOf(s4) });
  await (a1 && a1.oneShot);
  const d0 = fs.readFileSync(W.cacheFileFor(CACHE, D.id), 'utf8');
  ok('agy says not signed in ⇒ nothing written beyond the wall, ONE line naming it', runs().length === 5 && logs.slice(n0).filter((l) => /re-check read nothing \(login-needed/.test(l)).length === 1, logs.slice(n0).join(' | '));
  clock.t = T + 5 * 60e3;
  const a2 = road.onRecord(s4, { ...NOTICE, ts: new Date(clock.t).toISOString(), text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): Individual quota reached. Resets in 90h34m36s.' }, { modelOf: modelOf(s4) });
  ok('…the same wall again ⇒ NO retry', gateOf(a2) && a2.oneShot === null && runs().length === 5);
  usageMode = 'file:' + ENV_FILE;
  clock.t = T + 20 * 60e3;
  const a3 = road.onRecord(s4, { ...NOTICE, ts: new Date(clock.t).toISOString(), text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): Individual quota reached. Resets in 4h.' }, { modelOf: modelOf(s4) });
  await (a3 && a3.oneShot);
  ok('…a NEW wall may try again (one attempt never decides for ever)', runs().length === 6 && fs.readFileSync(W.cacheFileFor(CACHE, D.id), 'utf8') !== d0);
  // the capability row: a harness WITH a stream wall but WITHOUT onDemand.onWallSignal ⇒ written, zero spawns
  const fake = { id: 'fake-wall', quota: { ...harnesses.get('antigravity').quota, onDemand: { ...harnesses.get('antigravity').quota.onDemand, onWallSignal: undefined } } };
  const fakeAcct = { id: 'fake-acct-1' };
  const road2 = mkRoad({ harnessOf: (id) => (id === 'fake-wall' ? fake : harnesses.get(id)) });
  clock.t = T + 50;
  const f1 = road2.onRecord({ backend: 'fake-wall', _accountId: fakeAcct.id }, NOTICE, { modelOf: () => 'gemini-4-argon-high' });
  ok('a harness whose onDemand does NOT declare onWallSignal: the wall written, ZERO spawns (the capability row, never a name)', gateOf(f1) && f1.oneShot === null && win(disk(fakeAcct.id), G, '7d')?.usedPct === 100 && runs().length === 6);
  // claude / codex accounts: their signal never reads an agy-shaped record; the door refuses a wall read for them
  const claudeRoad = mkRoad();
  ok('a claude or codex session fed the same records: no signal, nothing written, nothing spawned', gateOf(['claude', 'codex'].every((be) => claudeRoad.onRecord({ backend: be, _accountId: 'acct-' + be }, NOTICE, { modelOf: () => 'gemini-4-argon-high' }) === null && claudeRoad.onRecord({ backend: be, _accountId: 'acct-' + be }, PEND, {}) === null && disk('acct-' + be) === null)) && runs().length === 6);
  const doorNo = mkDoor((id) => (id === 'antigravity' ? fake : harnesses.get(id)));
  clock.t = T + 3 * 3600e3;
  const dn = await doorNo.read(A.id, { wall: true });
  ok('…and the DOOR refuses a wall read where the descriptor does not declare it (400 no-wall-read), agy never runs', dn.status === 400 && dn.code === 'no-wall-read' && runs().length === 6, JSON.stringify(dn));
  const da = await door.read(A.id, {});
  ok('…a call that is neither a person nor a wall is refused 403 as before', da.status === 403 && runs().length === 6);
  // never a timer: 24 h of records that are no wall ⇒ zero spawns; the road holds no timer
  const road3 = mkRoad();
  const s5 = sess(B);
  const answers = [];
  for (let h = 0; h < 24; h++) { clock.t = T + 4 * 3600e3 + h * 3600e3; answers.push(road3.onRecord(s5, { ...USAGE, ts: new Date(clock.t).toISOString() }, {}), road3.onRecord(s5, { ...PEND, ts: new Date(clock.t).toISOString(), stopReason: 'end_turn', error: null }, {})); }
  await new Promise((r) => setImmediate(r));
  ok('a fake clock advanced 24 h with no wall ⇒ ZERO spawns (48 records, no answer, no read); the road and the door hold no interval / no timer of their own', gateOf(answers.every((x) => x === null)) && runs().length === 6 && !/setInterval|setTimeout/.test(read('src/server/stream-wall.js')) && !/setInterval/.test(read('src/server/cli-usage-door.js')));
  // a REPLAYED wall (stamped long ago, its reset still ahead): written, never a trigger
  fs.rmSync(W.cacheFileFor(CACHE, B.id), { force: true });
  const s6 = sess(B);
  const road4 = mkRoad();
  clock.t = T + 6 * 60e3;
  const old = road4.onRecord(s6, NOTICE, { modelOf: modelOf(s6) });
  ok('a wall record stamped longer ago than the live bound (a replay) ⇒ written, NO spawn', gateOf(old) && old.oneShot === null && win(disk(B.id), G, '7d')?.usedPct === 100 && runs().length === 6, JSON.stringify(old));
}

console.log('⑨ THE REAL CONSUMER (acp-events) under server.js\'s REAL engine literal');
{
  // r2 (the acceptance's MAJOR): the consumer gets the engine server.js HANDS it — its literal's keys, parsed from the shipped
  // file (never a hand-made engine that happens to carry what the road reads). Each key is a no-op except the model accessor,
  // which answers the pool engine's own ladder (lock › newest pick › spawn) — and only when the literal carries it.
  const srv = read('server.js');
  const i = srv.indexOf("require('./src/server/session-stdout.js').create({"), j = srv.indexOf('engine: {', i);
  let d = 0, k = j + 8; for (; k < srv.length; k++) { if (srv[k] === '{') d++; else if (srv[k] === '}' && !--d) break; }
  const KEYS = [...new Set((srv.slice(j + 9, k).replace(/\/\/.*$/gm, '').match(/[A-Za-z_$][\w$]*/g) || []))];
  const LADDER = (s) => (s._modelLocked && s._lockedModel) || s._pickedModel || s._spawnModel || null;
  const engineOf = (keys) => Object.fromEntries(keys.map((n) => [n, n === 'sessionModelFor' ? LADDER : () => { }]));
  ok('server.js\'s session-stdout literal parsed (' + KEYS.length + ' keys) and it CARRIES sessionModelFor', KEYS.length > 20 && gateOf(KEYS.includes('sessionModelFor')) && verdictOf(KEYS.includes('noteTurnEnd')), KEYS.join(','));
  const { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
  const AE = require(path.join(REPO, 'src/server/stdout/acp-events.js'));
  const drive = (s, recs, keys = KEYS) => {
    const consumer = AE.create({ engine: engineOf(keys), noteHarnessModels() { }, deliverRef: {}, permissionRulesRef: {} });
    const fed = [], pty = { onData(fn) { this.fn = fn; } };
    consumer.attach(s, 'w-' + Math.random().toString(36).slice(2, 8), pty, { feedLive: (_s, m) => fed.push(m), broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => null, writeSessionMeta() { }, updateSessionTodos() { } });
    pty.fn(recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
    return fed;
  };
  const rooms = (fed) => new AcpMessageManager('x').convertHistory(fed).filter((m) => m && m.content && m.content[0] && m.content[0].wallRoom);
  const fresh = (acct, extra = {}) => ({ backend: 'antigravity', _accountId: acct.id, buffer: '', name: 'wall', ...extra });
  SW.configure({ harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, door: null, now: () => clock.t, log: (l) => logs.push(l) });
  clock.t = T + 50;
  // the FIRST wall of a session (a restart / a new conversation on an exhausted account): no `usage` record has spoken yet
  fs.rmSync(W.cacheFileFor(CACHE, A.id), { force: true }); seed(A.id, EARLIER, BEFORE);
  const fed = drive(fresh(A, { _spawnModel: 'gemini-4-argon-high' }), [NOTICE, PEND, USAGE]);
  const g7 = win(disk(A.id), G, '7d');
  ok('THE FIRST WALL of a session (notice → prompt_end → usage: no usage record yet) is WRITTEN — the session\'s own model names the group', gateOf(g7) && g7.usedPct === 100 && g7.resetsAt === RESET, JSON.stringify(g7));
  const n = fed.find((m) => m.kind === 'notice');
  ok('…the three records all reach the normalizer; the notice keeps its words and carries the room facts', fed.length === 3 && gateOf(n) && n.text === NOTICE.text && gateOf(n.wallRoom) && n.wallRoom.name === C && n.wallRoom.usedPct === 0, JSON.stringify(fed.map((m) => m.kind)));
  ok('…EXACTLY ONE room line through the real normalizer (notice first)', rooms(fed).length === 1);
  // the same, without the engine key at all: the session record itself is read (a missing key never drops a wall)
  fs.rmSync(W.cacheFileFor(CACHE, B.id), { force: true });
  drive(fresh(B, { _spawnModel: 'gemini-4-argon-high' }), [NOTICE, PEND], KEYS.filter((x) => x !== 'sessionModelFor'));
  ok('…and with an engine that LACKS the accessor, the session record\'s own model still writes the wall (the fallback)', win(disk(B.id), G, '7d')?.usedPct === 100);
  // the prompt_end FIRST (agy\'s stdout result read before its stderr line): the room rides the prompt_end, said once
  fs.rmSync(W.cacheFileFor(CACHE, Cc.id), { force: true }); seed(Cc.id, EARLIER, BEFORE);
  const fed2 = drive(fresh(Cc, { _spawnModel: 'gemini-4-argon-high' }), [PEND, NOTICE, USAGE]);
  const pe = fed2.find((m) => m.kind === 'prompt_end');
  ok('PROMPT_END FIRST: the prompt_end carries the room, the later notice none — EXACTLY ONE room line through the real normalizer', gateOf(pe) && gateOf(pe.wallRoom) && pe.wallRoom.name === C && !fed2.find((m) => m.kind === 'notice').wallRoom && rooms(fed2).length === 1, JSON.stringify(rooms(fed2).map((m) => m.content[0])));
  // a MODEL SWITCH before the wall: the NEW model\'s group (never the group the last usage record named)
  fs.rmSync(W.cacheFileFor(CACHE, D.id), { force: true });
  const s4 = fresh(D, { _spawnModel: 'claude-sonnet-4-6' });
  drive(s4, [{ ...USAGE, model: 'claude-sonnet-4-6', ts: new Date(T - 600e3).toISOString() }]);   // the previous turn ran claude
  s4._pickedModel = 'gemini-4-argon-high'; s4._pickedModelAt = T - 60e3;                               // the person switched
  drive(s4, [NOTICE, PEND]);
  ok('A WALL AFTER A MODEL SWITCH lands on the NEW model\'s group (Gemini), the old group untouched', win(disk(D.id), G, '7d')?.usedPct === 100 && !lim(disk(D.id), C), JSON.stringify(disk(D.id)?.limits?.map((l) => l.limitId)));
  // r3 — THE SERVED MODEL FIRST: the wall records' own `servedModel` (the wrapper's agy init.model) — a Default-model
  // conversation after a hub restart names nothing on the session; a pick during the running turn moves only the pick
  const served = (r, m) => ({ ...r, servedModel: m });
  fs.rmSync(W.cacheFileFor(CACHE, A.id), { force: true });
  drive(fresh(A), [served(NOTICE, 'gemini-3.8-flash-medium'), served(PEND, 'gemini-3.8-flash-medium')]);
  ok('r3: a DEFAULT-model conversation after a restart (no lock / pick / spawn, no usage record yet): the wall records\' servedModel names the group — WRITTEN', win(disk(A.id), G, '7d')?.usedPct === 100);
  fs.rmSync(W.cacheFileFor(CACHE, B.id), { force: true });
  const s5 = fresh(B, { _spawnModel: 'claude-sonnet-4-6' });
  s5._pickedModel = 'gemini-4-argon-high'; s5._pickedModelAt = T - 5e3;   // picked DURING the turn: the wrapper restarts only after it
  drive(s5, [served(NOTICE, 'claude-sonnet-4-6'), served(PEND, 'claude-sonnet-4-6')]);
  ok('r3: a PICK DURING THE TURN, then the wall ⇒ the OLD model\'s group (Claude and GPT — what the turn ran on); Gemini untouched', win(disk(B.id), C, '7d')?.usedPct === 100 && !lim(disk(B.id), G), JSON.stringify(disk(B.id)?.limits?.map((l) => l.limitId)));
  clock.t = T + 20 * 60e3;
  const later = (r) => ({ ...r, ts: new Date(T + 20 * 60e3).toISOString(), ...(r.promptId ? { promptId: 'p40-1' } : {}) });
  drive(s5, [served(later(NOTICE), 'gemini-4-argon-high'), served(later(PEND), 'gemini-4-argon-high')]);
  ok('r3: …after the wrapper\'s restart (its new process inits on the pick), the next wall ⇒ the NEW model\'s group', win(disk(B.id), G, '7d')?.usedPct === 100);
  clock.t = T + 50;
  // an OLDER wrapper (no servedModel field — every conversation running when the hub updates): the wrapper's own sidecar
  const sidecars = {};
  SW.configure({ harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, door: null, now: () => clock.t, log: (l) => logs.push(l), wrapperMetaOf: (x) => sidecars[x._webuiId] || null });
  fs.rmSync(W.cacheFileFor(CACHE, Cc.id), { force: true });
  const s6 = fresh(Cc, { _webuiId: 'w-old-wrapper', _pickedModel: 'claude-sonnet-4-6' });
  sidecars['w-old-wrapper'] = { agy: { model: 'gemini-4-argon-high' } };   // the model the old wrapper's agy init named
  drive(s6, [NOTICE, PEND]);
  ok('r3: an OLDER wrapper (no servedModel) — the wrapper\'s sidecar agy.model is the witness, ahead of the session\'s pick (Gemini written)', win(disk(Cc.id), G, '7d')?.usedPct === 100 && !lim(disk(Cc.id), C));
  ok('r3: the hub\'s sidecar dir is server.js\'s BUFFERS_DIR (data/session-buffers)', verdictOf(/const BUFFERS_DIR = path\.join\(__dirname, 'data', 'session-buffers'\);/.test(read('server.js'))));
  // r4: THE SIDECAR IS READ FOR A WALL RECORD ONLY, ONCE PER WALL — and bounded, local-only
  let reads = 0;
  SW.configure({ harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, door: null, now: () => clock.t, log: (l) => logs.push(l), wrapperMetaOf: (x) => { reads++; return sidecars[x._webuiId] || null; } });
  const s7 = fresh({ id: 'agy-sidecar-count' }, { _webuiId: 'w-old-wrapper' });
  drive(s7, [{ ...PEND, stopReason: 'end_turn', error: null }, USAGE, { ...PEND, promptId: 'p2', stopReason: 'end_turn', error: null }, { ...NOTICE, noticeKind: 'agy-system', level: 'info', text: 'step' }, { ...PEND, promptId: 'p3', stopReason: 'cancelled', error: null }, { ...NOTICE, noticeKind: 'command_applied', level: 'info', text: 'Model → x' }]);
  ok('r4: records that are NO wall (turn ends, usage, other notices) ⇒ ZERO sidecar reads', reads === 0, String(reads));
  drive(fresh({ id: 'agy-sidecar-count' }, { _webuiId: 'w-old-wrapper' }), [NOTICE, PEND]);
  ok('r4: one wall said twice (the notice + its prompt_end, an older wrapper: no servedModel) ⇒ ONE sidecar read, the wall written', reads === 1 && win(disk('agy-sidecar-count'), G, '7d')?.usedPct === 100, String(reads));
  {
    const dirS = path.join(ROOT, 'sidecars'); fs.mkdirSync(dirS, { recursive: true });
    const said = [];
    fs.writeFileSync(path.join(dirS, 'w-small.json'), JSON.stringify({ agy: { model: 'gemini-4-argon-high' } }));
    fs.writeFileSync(path.join(dirS, 'w-big.json'), JSON.stringify({ agy: { model: 'gemini-4-argon-high' }, pad: 'x'.repeat(1024 * 1024) }));
    const small = SW.readWrapperSidecar(dirS, { _webuiId: 'w-small' }, { log: (l) => said.push(l) });
    const big = SW.readWrapperSidecar(dirS, { _webuiId: 'w-big' }, { log: (l) => said.push(l) });
    const out = SW.readWrapperSidecar(dirS, { _webuiId: '../sidecars-escape' }, { log: (l) => said.push(l) });
    ok('r4: the reader — a small sidecar parsed; a 1 MB one SKIPPED by name (over the 256 KB cap); an id that resolves outside the dir refused', small?.agy?.model === 'gemini-4-argon-high' && big === null && out === null && gateOf(said.some((l) => /w-big\.json is \d+ bytes — over the 262144-byte cap, not read/.test(l))) && verdictOf(said.some((l) => /resolves outside .* — not read/.test(l))), JSON.stringify(said));
    // r6050 (lane hub-loop-stalls, 主开发 r6052): the hub's reader is THE SAME BOUNDS held in memory (stream-wall.js heldWrapperSidecar →
    // src/server/side-facts.js: read off the loop, never in the wall's synchronous road); readWrapperSidecar above is its bounds' own leg
    ok('r4: the hub configures THAT reader (bounded, local-only — r6050: held in memory, read off the loop) over data/session-buffers', gateOf(/wrapperMetaOf: \(s\) => require\('\.\/stream-wall\.js'\)\.heldWrapperSidecar\(path\.join\(rootDir, 'data', 'session-buffers'\), s\)/.test(read('src/server/account-usage-routes.js'))) && !/readFileSync\(path\.join\(rootDir, 'data', 'session-buffers'/.test(read('src/server/account-usage-routes.js')));
  }
  // r6160 (2) (主开发; lane hub-loop-stalls): THE HELD COPY IS THE RUNNING PROCESS's OWN OR NONE. An old wrapper (no servedModel) sets
  // agy.model at its process's init, writes its side file at each turn's START, and restarts its process only BETWEEN turns (a set-model
  // during a turn waits for that turn's end; one while idle restarts at once); it records config at the ask and prompt_start at each turn.
  // The REAL held copy (src/server/side-facts.js) over real side files in a scratch buffers folder, through the REAL acp-events consumer.
  // r6398 MUST 2: every await below is on the promise the PRODUCT's prime or renew returned (captured at the wiring), never a load of the
  // suite's own — with the product's prime or renew taken out, the legs go red
  {
    const SF = require(path.join(REPO, 'src/server/side-facts.js'));
    const BUFS = path.join(ROOT, 'wall-buffers'); fs.mkdirSync(BUFS, { recursive: true });
    const sideOf = (id) => path.resolve(BUFS, id + '.json');
    // the renew's wait is an UNREF'd timer (a hub never stays up for it): a suite awaiting it holds its own loop open meanwhile
    const alive = async (p) => { const k = setInterval(() => { }, 20); try { return await p; } finally { clearInterval(k); } };
    const side = (id, model) => fs.writeFileSync(sideOf(id), JSON.stringify({ agy: { model } }));
    const primed = new Map(), renewed = new Map();
    const wire = ({ prime = false, renew = false } = {}) => SW.configure({ harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, door: null, now: () => clock.t, log: (l) => logs.push(l),
      wrapperMetaOf: (x) => SW.heldWrapperSidecar(BUFS, x),
      ...(prime ? { wrapperMetaPrime: (x) => { const p = SW.primeWrapperSidecar(BUFS, x); primed.set(x, p); return p; } } : {}),
      ...(renew ? { wrapperMetaRenew: (x) => { const p = SW.renewWrapperSidecar(BUFS, x, { afterMs: 30 }); renewed.set(x, p); return p; } } : {}) });
    const theirs = (m, s, what) => { const p = m.get(s); if (!(p instanceof Promise)) throw new Error(`the product's ${what} was not called for this conversation`); m.delete(s); return alive(p); };
    // the consumer attached once (as session-stdout attaches it at a restore or a spawn); its records fed later, the product's read awaited between
    const attachRoad = (s) => {
      const consumer = AE.create({ engine: engineOf(KEYS), noteHarnessModels() { }, deliverRef: {}, permissionRulesRef: {} });
      const pty = { onData(fn) { this.fn = fn; } };
      consumer.attach(s, s._webuiId, pty, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => null, writeSessionMeta() { }, updateSessionTodos() { } });
      return (recs) => pty.fn(recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
    };
    const CONFIG = { ts: TS, type: 'acp', kind: 'config', source: 'set_model', model: 'gemini-4-argon-high' };
    const START = { ts: TS, type: 'acp', kind: 'prompt_start', promptId: 'p39-3287287' };
    const turn2 = (r) => ({ ...r, ts: new Date(T + 20 * 60e3).toISOString(), ...(r.promptId ? { promptId: 'p40-3287287' } : {}) });
    const lanes = (key) => ({ G: win(disk(key), G, '7d')?.usedPct === 100, C: win(disk(key), C, '7d')?.usedPct === 100 });
    clock.t = T + 50;
    // (ii) THE FIRST WALL AFTER A HUB START — a turn already running at the attach: the process runs Gemini (its side file says so); the
    // conversation's pick moved to Claude during the turn (the wrapper applies it after the turn): PRIMED at the attach, the wall reads it
    {
      wire({ prime: true, renew: true });
      const s = fresh({ id: 'agy-r6160-ii' }, { _webuiId: 'w-r6160-ii', _pickedModel: 'claude-sonnet-4-6' });
      side('w-r6160-ii', 'gemini-4-argon-high');
      const feed = attachRoad(s);
      await theirs(primed, s, 'prime');
      feed([NOTICE, PEND]);
      const l = lanes('agy-r6160-ii');
      ok('r6160 (ii): the FIRST wall after a hub start (a turn running at the attach) — the copy the PRODUCT primed when the hub attached the records: the running process\'s model (Gemini written), not the pick that moved during the turn', gateOf(l.G) && !l.C, JSON.stringify(l));
      wire({});   // RED: the release's form — no prime: the first ask finds none, the next witness is the pick
      const r = fresh({ id: 'agy-r6160-ii-red' }, { _webuiId: 'w-r6160-ii-red', _pickedModel: 'claude-sonnet-4-6' });
      side('w-r6160-ii-red', 'gemini-4-argon-high');
      attachRoad(r)([NOTICE, PEND]);
      const lr = lanes('agy-r6160-ii-red');
      ok('r6160 (ii) RED — the release\'s form (no prime): the first wall after a start finds no copy and is filed on the PICK\'s lane (Claude), the turn ran on Gemini', gateOf(lr.C) && !lr.G, JSON.stringify(lr));
    }
    // r6398 MUST 1: A HUB RESTART BETWEEN AN IDLE SET-MODEL AND THE NEXT TURN — the process already restarted on Gemini, its file still
    // names Claude (an old wrapper writes it only at the next turn's start), the new hub never saw the config record: the attach marks the
    // conversation, so that first turn's start renews the copy after the wrapper's write — the wall on Gemini's lane
    {
      wire({ prime: true, renew: true });
      const s = fresh({ id: 'agy-r6398-m1' }, { _webuiId: 'w-r6398-m1', _pickedModel: 'gemini-4-argon-high' });
      side('w-r6398-m1', 'claude-sonnet-4-6');
      const feed = attachRoad(s);
      await theirs(primed, s, 'prime');
      const before = SF.heldSideFile(sideOf('w-r6398-m1'))?.agy?.model;
      side('w-r6398-m1', 'gemini-4-argon-high');   // the first turn's start: the wrapper writes the running process's model
      feed([START]);
      await theirs(renewed, s, 'renew');
      feed([NOTICE, PEND]);
      const l = lanes('agy-r6398-m1');
      ok('r6398 MUST 1: a hub restart between an idle set-model and the next turn (primed on Claude, no config record seen) — the first turn start after the attach renews the copy: the wall on Gemini\'s lane', before === 'claude-sonnet-4-6' && gateOf(l.G) && !l.C, JSON.stringify({ before, ...l }));
      // RED: the tip (3eb4a7a39) — the attach marks nothing: that turn's start renews nothing and the wall goes to the OLD model's lane
      const M = mutantCopies('wall-r6398-m1', REPO);
      const MW = M.load('src/server/stream-wall.js', anchored(read('src/server/stream-wall.js'), "    restarted.add(session);\n  }\n  /** r6398 (b)", "  }\n  /** r6398 (b)", 'the attach\'s mark'), 'no-attach-mark');
      const rp = new Map(), rr = new Map();
      const road = MW.createStreamWallRoad({ harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, door: null, now: () => clock.t, log: (l) => logs.push(l),
        wrapperMetaOf: (x) => MW.heldWrapperSidecar(BUFS, x),
        wrapperMetaPrime: (x) => { const p = MW.primeWrapperSidecar(BUFS, x); rp.set(x, p); return p; },
        wrapperMetaRenew: (x) => { const p = MW.renewWrapperSidecar(BUFS, x, { afterMs: 30 }); rr.set(x, p); return p; } });
      const r = fresh({ id: 'agy-r6398-m1-red' }, { _webuiId: 'w-r6398-m1-red', _pickedModel: 'gemini-4-argon-high' });
      side('w-r6398-m1-red', 'claude-sonnet-4-6');
      road.onAttach(r);
      await theirs(rp, r, 'prime');
      side('w-r6398-m1-red', 'gemini-4-argon-high');
      for (const rec of [START, NOTICE, PEND]) road.onRecord(r, rec, { modelOf: () => LADDER(r) });
      const lr = lanes('agy-r6398-m1-red');
      ok('r6398 MUST 1 RED — the tip (the attach marks nothing): no renew at that turn\'s start, the wall filed on Claude\'s lane though the process runs Gemini', gateOf(lr.C) && !lr.G && !rr.has(r), JSON.stringify({ ...lr, renewed: rr.has(r) }));
    }
    // (i) THE PROCESS STARTED AGAIN ON ANOTHER MODEL — the copy primed on Claude; a set-model (config), the wrapper restarts between
    // turns and writes Gemini at the next turn's start; that turn's prompt_start RENEWS the copy: the wall reads Gemini
    {
      wire({ prime: true, renew: true });
      const s = fresh({ id: 'agy-r6160-i' }, { _webuiId: 'w-r6160-i', _pickedModel: 'gemini-4-argon-high' });
      side('w-r6160-i', 'claude-sonnet-4-6');
      const feed = attachRoad(s);
      await theirs(primed, s, 'prime');
      const before = SF.heldSideFile(sideOf('w-r6160-i'))?.agy?.model;
      feed([CONFIG]);
      side('w-r6160-i', 'gemini-4-argon-high');   // the restarted process's init named Gemini; the wrapper wrote it at the turn's start
      feed([START]);
      const dropped = SF.heldSideFile(sideOf('w-r6160-i'));
      await theirs(renewed, s, 'renew');
      feed([NOTICE, PEND]);
      const l = lanes('agy-r6160-i');
      ok('r6160 (i): a set-model, the process started again on Gemini, then a wall — the copy (Claude) DROPPED at that turn\'s prompt_start and read afresh after the wrapper\'s turn-start write: Gemini written, Claude untouched', before === 'claude-sonnet-4-6' && dropped === null && gateOf(l.G) && !l.C, JSON.stringify({ before, dropped, ...l }));
      wire({ prime: true });   // RED: the release's form — the copy is never renewed: it names the OLD process's model
      const r = fresh({ id: 'agy-r6160-i-red' }, { _webuiId: 'w-r6160-i-red', _pickedModel: 'gemini-4-argon-high' });
      side('w-r6160-i-red', 'claude-sonnet-4-6');
      const fr = attachRoad(r);
      await theirs(primed, r, 'prime');
      fr([CONFIG]); side('w-r6160-i-red', 'gemini-4-argon-high'); fr([START]); fr([NOTICE, PEND]);
      const lr = lanes('agy-r6160-i-red');
      ok('r6160 (i) RED — the release\'s form (no renew): the held copy still names the OLD model and the wall is filed on Claude\'s lane, the turn ran on Gemini', gateOf(lr.C) && !lr.G, JSON.stringify(lr));
    }
    // A SET-MODEL DURING A TURN — the wrapper restarts only after it, so that turn's wall is the OLD process's: the copy stands for it;
    // the next turn's prompt_start renews it (the first turn after the attach renews too, r6398: awaited before the turn's records)
    {
      wire({ prime: true, renew: true });
      const s = fresh({ id: 'agy-r6160-d' }, { _webuiId: 'w-r6160-d', _pickedModel: 'gemini-4-argon-high' });
      side('w-r6160-d', 'claude-sonnet-4-6');
      const feed = attachRoad(s);
      await theirs(primed, s, 'prime');
      feed([START]);
      await theirs(renewed, s, 'renew');   // the first turn after the attach: renewed after the wrapper's turn-start write (Claude)
      feed([CONFIG]);
      const stands = SF.heldSideFile(sideOf('w-r6160-d'))?.agy?.model;
      feed([NOTICE, PEND]);   // the pick asked during the turn, then the turn's wall
      const l1 = lanes('agy-r6160-d');
      side('w-r6160-d', 'gemini-4-argon-high');   // after the turn: the restart; the next turn's start writes Gemini
      clock.t = T + 20 * 60e3;
      feed([turn2(START)]);
      await theirs(renewed, s, 'renew');
      feed([turn2(NOTICE), turn2(PEND)]);
      const l2 = lanes('agy-r6160-d');
      clock.t = T + 50;
      ok('r6160: a set-model DURING a turn — the copy still held right after its config record, that turn\'s wall on the old process\'s model (Claude), and the next turn\'s wall reads the restarted one (Gemini)', stands === 'claude-sonnet-4-6' && gateOf(l1.C) && !l1.G && verdictOf(l2.G), JSON.stringify({ stands, l1, l2 }));
      // CONTROL — the copy dropped at the ASK (the hub's send) instead: the running turn's wall finds none and is filed on the pick's lane
      wire({ prime: true });
      const r = fresh({ id: 'agy-r6160-d-ctl' }, { _webuiId: 'w-r6160-d-ctl', _pickedModel: 'gemini-4-argon-high' });
      side('w-r6160-d-ctl', 'claude-sonnet-4-6');
      const fr = attachRoad(r);
      await theirs(primed, r, 'prime');
      fr([START, CONFIG]); SW.renewWrapperSidecar(BUFS, r, { afterMs: 5000 }); fr([NOTICE, PEND]);
      const lc = lanes('agy-r6160-d-ctl');
      ok('r6160 CONTROL — had the copy been dropped at the ask (during the turn), that turn\'s wall would go to the pick\'s lane (Gemini) though the turn ran on Claude', gateOf(lc.G) && !lc.C, JSON.stringify(lc));
    }
    // r6398 (a): ONLY THE LATEST READ COMMITS — a read still in flight when a renew overtakes it lands on nothing (a stand-in file reader
    // whose first read resolves late, after the renew's own read)
    {
      const f = sideOf('w-r6398-tok'); side('w-r6398-tok', 'claude-sonnet-4-6');
      const late = (Mod) => {
        let first = true, letGo, entered; const held = new Promise((r) => { letGo = r; }), inside = new Promise((r) => { entered = r; });
        // the first read: what the file said when it began (Claude), answered late — it says when it has ENTERED the reader (r6426: the
        // renew is ordered after that fact, never after a sleep: a renew whose read met the held first read would wait for it for ever)
        const fsp = { stat: (...x) => fs.promises.stat(...x), readFile: async (...x) => { if (first) { first = false; entered(); await held; return JSON.stringify({ agy: { model: 'claude-sonnet-4-6' } }); } return fs.promises.readFile(...x); } };
        return { facts: Mod.createSideFacts({ fsp }), letGo, inside };
      };
      const run = async (Mod) => {
        side('w-r6398-tok', 'claude-sonnet-4-6');
        const { facts, letGo, inside } = late(Mod);
        const p1 = facts.load(f);   // the first read: the file says Claude, its answer held back
        await alive(inside);   // r6426: the first read has ENTERED the reader — only then the renew
        side('w-r6398-tok', 'gemini-4-argon-high');
        await alive(facts.renew(f, { afterMs: 0 }));   // the renew's own read: Gemini
        letGo(); await alive(p1);   // the overtaken read lands now
        return facts.held(f)?.agy?.model;
      };
      const mine = await run(SF);
      ok('r6398 (a): a read still in flight when a renew overtakes it lands on NOTHING — the copy stays the renew\'s (Gemini)', mine === 'gemini-4-argon-high', String(mine));
      const M = mutantCopies('wall-r6398-tok', REPO);
      const MS = M.load('src/server/side-facts.js', anchored(read('src/server/side-facts.js'), '      if (e.tok === tok) { e.meta = meta; e.at = now(); e.reading = null; }', '      { e.meta = meta; e.at = now(); e.reading = null; }', 'the latest-read rule'), 'no-token');
      const theirsRed = await run(MS);
      ok('r6398 (a) RED — without the latest-read rule the overtaken read lands last and the copy names the PREVIOUS file\'s model (Claude)', theirsRed === 'claude-sonnet-4-6', String(theirsRed));
    }
    // r6398 (b): ONLY A HARNESS WHOSE WALLS THE STREAM NAMES — a conversation of another stream harness (NULL_QUOTA's: an ACP agent with no
    // limit signal) gets no read: no prime at its attach, no renew at its config and turn start
    {
      wire({ prime: true, renew: true });
      const o = { backend: 'opencode', _accountId: 'opencode-r6398', buffer: '', name: 'wall', _webuiId: 'w-r6398-other' };
      side('w-r6398-other', 'claude-sonnet-4-6');
      attachRoad(o)([CONFIG, START]);
      const q = harnesses.get('opencode').quota;
      ok('r6398 (b): a conversation of another stream harness (opencode: NULL_QUOTA, no limit signal) gets NO read — no prime at its attach, no renew at its turn start; the tip\'s gate admitted it (its quota carries signalFromStream)', !primed.has(o) && !renewed.has(o) && typeof q.signalFromStream === 'function' && harnesses.hasLimitSignal(q) === false && harnesses.hasLimitSignal(harnesses.get('antigravity').quota) === true, JSON.stringify({ primed: primed.has(o), renewed: renewed.has(o) }));
    }
    ok('r6160 (2) the wiring: the hub configures the prime and the renew over data/session-buffers; the ACP consumer primes at its attach and hands config and prompt_start to the road; the renew waits past the wrapper\'s 200 ms turn-start write',
      gateOf(/wrapperMetaPrime: \(s\) => require\('\.\/stream-wall\.js'\)\.primeWrapperSidecar\(path\.join\(rootDir, 'data', 'session-buffers'\), s\)/.test(read('src/server/account-usage-routes.js')))
      && gateOf(/wrapperMetaRenew: \(s\) => require\('\.\/stream-wall\.js'\)\.renewWrapperSidecar\(path\.join\(rootDir, 'data', 'session-buffers'\), s\)/.test(read('src/server/account-usage-routes.js')))
      && gateOf(/require\('\.\.\/stream-wall\.js'\)\.onAttach\(session\)/.test(read('src/server/stdout/acp-events.js')))
      && gateOf(/msg\.kind === 'config' \|\| msg\.kind === 'prompt_start'\)/.test(read('src/server/stdout/acp-events.js')))
      && gateOf(/function scheduleMeta\(\) \{ if \(!metaTimer\) metaTimer = setTimeout\(persistMeta, 200\); \}/.test(read('data/bin/agy-wrapper.js'))) && SW.TURN_WRITE_MS > 200);
  }
  SW.configure({ harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, door: null, now: () => clock.t, log: (l) => logs.push(l) });
  // no model fact anywhere ⇒ still no signal, said
  const n0 = logs.length;
  const fake = { ...A, id: 'agy-no-model-acct' };
  drive(fresh(fake), [NOTICE, PEND]);
  ok('a session that names NO model anywhere (no lock, pick, spawn or usage record) ⇒ no signal, the line — never a guess', disk(fake.id) === null && verdictOf(logs.slice(n0).some((l) => /not read \(model\)/.test(l))), logs.slice(n0).join(' | '));
}

console.log('⑨b THE TWO ROWS SAY THE TRUTH — one vendor each (the owner 2026-11-16, looking at the quota row: «fable是antigravity吗？»)');
{
  const src = read('src/lib/settings-schema.js');
  const S = await import(path.join(REPO, 'src/lib/settings-schema.js'));
  const zh = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, ja = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  const C = S.SETTINGS_SCHEMA['accounts.onDemandQuotaRefresh'], A = S.SETTINGS_SCHEMA['antigravity.autoUsageReads'];
  const words = (row) => [row.label, row.description, ...row.options.map((o) => o.label)];
  const inAll = (row, re) => [words(row), words(row).map((w) => zh[w]), words(row).map((w) => ja[w])].map((ws) => ws.some((w) => re.test(String(w))));
  // law 1: Claude's row says Claude, and only Claude
  ok('law 1: Claude\'s row is titled for Claude, its four choices are Claude\'s (⟳ · the popup · the CLI · off — «Off (never contact Anthropic)» kept as it was)',
    C.label === 'Claude usage refresh (model-scoped limits like Fable)' && JSON.stringify(C.options.map((o) => o.label)) === JSON.stringify(['Manual (⟳ button)', 'Auto on popup open (when >30 min stale)', 'Auto via the CLI (burn-aware background refresh)', 'Off (never contact Anthropic)']) && C.default === 'manual', JSON.stringify(C.options));
  ok('…and NO word of Antigravity in it — title, choices or description — in English, Chinese or Japanese', gateOf(inAll(C, /Antigravity/).every((x) => !x)) && verdictOf(words(C).every((w) => !!zh[w] && !!ja[w])), JSON.stringify(inAll(C, /Antigravity/)));
  // law 2: Antigravity's two reads have their own row, where Antigravity's settings are
  ok('law 2: Antigravity\'s row sits in its own section (Antigravity CLI), on / off, on by default', A && A.category === S.SETTINGS_SCHEMA['antigravity.defaultModel'].category && A.default === 'on' && JSON.stringify(A.options.map((o) => [o.value, o.label])) === JSON.stringify([['on', 'Automatically'], ['off', 'Only when I press Refresh usage']]), JSON.stringify(A && { cat: A.category, opts: A.options }));
  ok('…its description says when each read fires and its bounds — a usage wall; after each turn (the owner\'s ruling of 2026-12-01, which replaced the stretch of work); at most once in five minutes per account; never during a turn; never idle — and that «Refresh usage» reads either way, the row deciding only the reads that happen by themselves (U1), in three languages',
    /usage wall/.test(A.description) && /after each turn of its conversations/.test(A.description) && /at most once in five minutes per account/.test(A.description) && /never during a turn/.test(A.description) && /never for an idle account/.test(A.description) && /Either way, Refresh usage in the account's menu reads it: this row decides only the reads that happen by themselves\./.test(A.description) && words(A).every((w) => !!zh[w] && !!ja[w]), A.description);
  // U3 (主开发's bounded check, 2026-11-16; its floor restated by the owner's ruling of 2026-12-01): A ROW PROMISES ONLY WHAT THE CODE
  // DOES — the five-minute floor bounds only the read after each turn (after-turn-read.js FLOOR_MS); the wall read is once per wall
  // (stream-wall.js's ledger). The clause sits after the turn's read it bounds; the wall's clause says once per wall
  const U3 = {
    en: { wall: 'usage wall', each: 'once each time', work: 'after each turn', bound: 'at most once in five minutes per account' },
    zh: { wall: '用量上限', each: '每撞到一次', work: '每结束一轮', bound: '每账号 5 分钟最多一次' },
    ja: { wall: '使用量の上限', each: 'たびに 1 回', work: 'ターンが終わるたび', bound: 'アカウントごとに 5 分に最大 1 回' },
  };
  const bounds = (d, w) => { d = String(d); const a = d.indexOf(w.wall), b = d.indexOf(w.work), c = d.indexOf(w.bound), e = d.indexOf(w.each); return a >= 0 && e >= 0 && b > a && c > b && !/5|five|五/.test(d.slice(0, b)); };
  const descOf = { en: A.description, zh: zh[A.description], ja: ja[A.description] };
  ok('U3: the five-minute floor bounds only the read after each turn — the clause comes after that read; the wall read is once each time a wall is hit; no «5» before the turn\'s read — in English, Chinese and Japanese',
    ['en', 'zh', 'ja'].every((l) => bounds(descOf[l], U3[l])), JSON.stringify(Object.fromEntries(['en', 'zh', 'ja'].map((l) => [l, bounds(descOf[l], U3[l])]))));
  // its RED: the words this round replaced (the clause after both reads, bounding the wall read too), as they shipped in the row
  const BEFORE_U3 = {
    en: "Automatically: an account's usage is read once when a conversation hits a usage wall, and once when its stretch of work ends and 5 minutes pass with no new turn — at most once per account per 30 minutes, never during a turn, never for an idle account. Only when I press Re-check: nothing is read by itself; Re-check in the account's menu still reads it.",
    zh: '自动：对话撞到用量上限时读一次；一段工作结束且 5 分钟内没有新一轮时再读一次——每账号每 30 分钟最多一次，轮次进行中不读，闲置账号不读。仅在我按「重新检查」时：不会自己读；账号菜单里的「重新检查」仍然可以读。',
    ja: '自動：会話が使用量の上限に達した時に 1 回、作業の区切りが来て 5 分間新しいターンがない時に 1 回読み取ります——アカウントごとに 30 分に最大 1 回、ターン中は読まず、アイドルのアカウントも読みません。「再チェック」を押した時だけ：自動では読みません。アカウントのメニューの「再チェック」ではいつでも読めます。',
  };
  ok('CONTROL (U3): the words before this round fail that leg in every language — the leg goes RED on a clause that bounds both reads', gateOf(['en', 'zh', 'ja'].every((l) => !bounds(BEFORE_U3[l], U3[l]))) && !zh[BEFORE_U3.en] && !ja[BEFORE_U3.en], JSON.stringify(Object.fromEntries(['en', 'zh', 'ja'].map((l) => [l, bounds(BEFORE_U3[l], U3[l])]))));
  // 主开发 2026-11-17 03:25Z: THE NOTE UNDER THE ROW IS IN THE PERSON'S LANGUAGE — the apply note (advanced mode, and the head's
  // tooltip) said engineers' English on a Chinese screen («the CLI usage door — the wall read and the after-turn read»). It now says
  // WHO and WHEN in the description's own words, through the dictionary; a module's name never reaches the screen
  const { applyHead } = await import(path.join(REPO, 'src/lib/cli-config-chips.js'));
  const trOf = (d) => (k) => (Object.prototype.hasOwnProperty.call(d, k) ? d[k] : k);
  const MODULE_WORDS = /door|wall read|after-turn|engine|wrapper|rung/i;
  const noteOf = (apply, head) => {
    const en = head(apply, { t: (k) => k, advanced: true }), zhH = head(apply, { t: trOf(zh), advanced: true }), jaH = head(apply, { t: trOf(ja), advanced: true });
    return { en, zh: zhH, ja: jaH, ok: !MODULE_WORDS.test(en) && /usage wall/.test(en) && /after each turn/.test(en) && [zhH, jaH].every((h) => !/[A-Za-z]{3,}/.test(String(h).replace(/VibeSpace/g, ''))) };
  };
  const note1 = noteOf(A.apply, applyHead);
  ok('the note under Antigravity\'s row (advanced mode, and the head\'s tooltip) says who reads and when in the description\'s own words — «Read by VibeSpace · when a conversation hits a usage wall, and after each turn» — and on a Chinese or Japanese screen it is that language alone (no English word but VibeSpace), no module\'s name',
    note1.ok && !!zh[A.apply.how] && !!ja[A.apply.how] && /head\.title = t\(schema\.apply\.how\)/.test(read('src/lib/settings-ui.js')), JSON.stringify(note1));
  // its REDs: the words before this fix; the chip that draws the note without the dictionary (an in-memory copy of cli-config-chips.js)
  const note2 = noteOf({ ...A.apply, how: 'the CLI usage door — the wall read and the after-turn read' }, applyHead);
  const CHIPS = read('src/lib/cli-config-chips.js'), DICT_LINE = "const how = apply.how ? t(apply.how) : '';";
  const headNoDict = (await import('data:text/javascript;base64,' + Buffer.from(CHIPS.split(DICT_LINE).join("const how = apply.how || '';")).toString('base64'))).applyHead;
  const note3 = noteOf(A.apply, headNoDict);
  ok('RED (the note): the words before this fix fail that leg (a module\'s name; English on the zh and ja screens), and so does the chip that draws the note without the dictionary',
    gateOf(CHIPS.includes(DICT_LINE)) && !note2.ok && !note3.ok && verdictOf(/when a conversation hits a usage wall/.test(note3.zh)), JSON.stringify({ before: note2, noDict: note3.zh }));
  // law 6: the words — what each choice DOES, one sentence each, a few lines
  ok('law 6: each description opens a sentence per choice with the choice\'s own words, and stays a few lines (≤ 560 characters)',
    gateOf(['Manual:', 'Auto on popup open:', 'Auto via the CLI:', 'Off:'].every((c) => C.description.includes(c))) && gateOf(['Automatically:', 'Only when I press Refresh usage:'].every((c) => A.description.includes(c))) && C.description.length <= 560 && A.description.length <= 560, JSON.stringify([C.description.length, A.description.length]));
  // THE WORDS NAME THE CONTROL THE PERSON WILL FIND (主开发 2026-11-16 09:46Z): an Antigravity account's row draws no ⟳ — its own
  // read is its menu's «Refresh usage», as in every program's rows (manage-agents' home rows: doRecheck, the sign-in check then the usage read through the door).
  // The row says that word, and in each language it is the menu item's OWN dictionary word, so the two cannot drift apart
  const MA_SRC = read('src/lib/manage-agents.js');
  const offW = A.options.find((o) => o.value === 'off').label;
  ok('…the Antigravity row names the control the person will find: «Refresh usage» in the account\'s menu — the menu item\'s own word in English, Chinese and Japanese (its off choice and its description)',
    gateOf(/\{ label: t\('Refresh usage'\), title: t\('Asks \{cli\} once: is it signed in, and how much is left', \{ cli: label \}\), action: doRecheck \},/.test(MA_SRC)) && !/⟳/.test(offW) && !/⟳/.test(A.description)
      && verdictOf([[(x) => x, 'Refresh usage'], [(x) => zh[x], zh['Refresh usage']], [(x) => ja[x], ja['Refresh usage']]].every(([tr, word]) => !!word && String(tr(offW)).includes(word) && String(tr(A.description)).includes(word))),
    JSON.stringify({ zh: [zh['Refresh usage'], zh[offW]], ja: [ja['Refresh usage'], ja[offW]] }));
  // …and Claude's Off sentence says what is true in BOTH places: the popup hides its ⟳; the Agents panel keeps «Refresh usage» at Claude Code, which
  // answers Off with a toast naming the row by its title
  ok('…Claude\'s «Off» sentence is true in both places: the popup hides its ⟳ under Off, and «Refresh usage» stays and says it is off (its toast names «Claude usage refresh») — the button\'s own word in each language',
    gateOf(C.description.includes('Off: never contacts Anthropic; the popup hides its ⟳, and Refresh usage in Manage agents says it is off.')) && gateOf(/const refreshBtn = odMode === 'off' \? '' :/.test(read('src/lib/usage-meter.js')))
      && gateOf(MA_SRC.includes("showToast(t('Claude usage refresh is off'), { type: 'error', action: settingsDoor(this, 'accounts.onDemandQuotaRefresh', { label: t('Turn on…') }) || undefined });")) && gateOf(/left\.append\(iconButton\(\{ icon: UI_ICONS\.refresh, say: t\('Refresh usage'\), cls: 'agents-refresh-all', tip: t\('Refresh Claude usage'\) \+ /.test(MA_SRC))
      && gateOf(zhQuoted(zh['Refresh usage']).test(String(zh[C.description]))) && gateOf(String(ja[C.description]).includes(`「${ja['Refresh usage']}」`)) && !!zh['Claude usage refresh is off'] && !!ja['Claude usage refresh is off'],
    JSON.stringify([zh['Refresh usage'], ja['Refresh usage']]));
  ok('…and no word anywhere names the old title «On-demand quota refresh» (the explainer, the toast, the pool\'s notice name «Claude usage refresh»)',
    gateOf(['src/lib/usage-meter.js', 'src/lib/manage-agents.js', 'src/server/usage-pool-engine.js'].every((f) => !/On-demand quota refresh/.test(read(f).replace(/\/\/[^\n]*/g, '')))) && verdictOf(Object.keys(zh).every((k) => !/On-demand quota refresh/.test(k))));
  // the select's width: every option of both rows no wider than the release's manual option (which fit the 390 phone)
  const wu = (t) => [...String(t)].reduce((n, c) => n + (/[　-鿿＀-￯]/.test(c) ? 2 : 1), 0);   // width units: a full-width character counts two
  const REL = { en: wu('Manual (⟳ button) — plus ONE automatic read after a usage wall'), zh: wu('手动（⟳ 按钮）— 另外在撞到用量上限后自动读一次'), ja: wu('手動（⟳ ボタン）— 使用量の上限に達した後に 1 回だけ自動で読み取り') };
  const opts = [...C.options, ...A.options].map((o) => o.label);
  const widest = { en: Math.max(...opts.map(wu)), zh: Math.max(...opts.map((o) => wu(zh[o]))), ja: Math.max(...opts.map((o) => wu(ja[o]))) };
  ok('…every choice of both rows is no wider than the release\'s manual option in English, Chinese and Japanese (a select is as wide as its longest option)', verdictOf(['en', 'zh', 'ja'].every((l) => widest[l] <= REL[l])), JSON.stringify({ widest, release: REL }));
  const LONG = { en: wu('Manual (⟳ button) — plus Antigravity’s own reads: after a usage wall, after a stretch of work'), zh: wu('手动（⟳ 按钮）— 另外 Antigravity 自己读：撞到用量上限后、一段工作结束后'), ja: wu('手動（⟳ ボタン）— さらに Antigravity は自動で：上限到達後、作業の区切り後') };
  ok('CONTROL: the words of the hosted heavy run\'s red (the option that overflowed the 390 phone) are wider than the release\'s in every language — the leg above goes RED on them', verdictOf(['en', 'zh', 'ja'].every((l) => LONG[l] > REL[l])), JSON.stringify({ long: LONG, release: REL }));
  ok('…the door asks the row of the vendor whose account it is (test-agy-after-turn-read ⑭ drives it): Claude\'s Off still refuses there for an account on Claude\'s row, and Antigravity\'s automatic reads are refused under their own row\'s Off',
    gateOf(/if \(mode === 'off'\) return \{ ok: false, status: 403, code: 'refresh-off'/.test(read('src/server/cli-usage-door.js'))) && gateOf(/code: 'auto-reads-off'/.test(read('src/server/cli-usage-door.js'))) && gateOf(/code: 'no-auto-reads-row'/.test(read('src/server/cli-usage-door.js'))) && !src.includes('plus Antigravity’s own reads'));
}

console.log('⑩ the gauge law on the account row');
{
  const MA = await import(path.join(REPO, 'src/lib/manage-agents.js'));
  const v = MA.onDemandUsageView({ limits: [{ limitId: G, name: G, windows: [{ kind: '7d', minutes: 10080, usedPct: null, resetsAt: RESET, measuredAt: T }, { kind: '5h', minutes: 300, usedPct: 27.51, resetsAt: sec(T) + 3600, measuredAt: T }] }] });
  ok('a window that states no spend draws NO donut (Number(null) is 0 — it drew a 0 % one); a stated one still draws', gateOf(v) && v.windows.length === 1 && v.windows[0].kind === 'fiveHour', JSON.stringify(v));
  const w = MA.onDemandUsageView({ limits: [{ limitId: G, name: G, windows: [{ kind: '7d', minutes: 10080, usedPct: 100, resetsAt: RESET, measuredAt: T }] }] });
  ok('the wall as the ring draws it: 100 % with its reset', gateOf(w) && w.windows[0].utilization === 1 && w.windows[0].resetsAt === RESET);
}

console.log('⑪ AN ANSWER NOT UNDERSTOOD (主开发 r5799 law 2): the wall\'s one-shot is not asked again, said once — by the door');
{
  usageMode = 'ok';   // the stub's SUCCESS stand-in in no pinned shape: the judge says unparsed
  const E = mkAcct('Fifth');
  const road = mkRoad();
  const s = sess(E);
  clock.t = T + 50;
  const n0 = logs.length, r0 = runs().length;
  const w1 = road.onRecord(s, NOTICE, { modelOf: modelOf(s) });
  const a1 = await (w1 && w1.oneShot);
  clock.t = T + 30 * 60e3;
  const w2 = road.onRecord(s, { ...NOTICE, ts: new Date(clock.t).toISOString(), text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): Individual quota reached. Resets in 3h.' }, { modelOf: modelOf(s) });
  await (w2 && w2.oneShot);
  const mine = logs.slice(n0).filter((l) => l.includes(E.id));
  ok('the wall\'s one-shot answered in a shape not understood ⇒ unparsed; a NEW wall on that account still writes its window but asks NOTHING (agy ran once); the stop said ONCE — the door\'s line, the road adds none', gateOf(a1) && a1.code === 'unparsed' && gateOf(w2) && w2.oneShot === null && runs().length === r0 + 1 && mine.filter((l) => /not understood|stopped|read nothing|disarmed/.test(l)).length === 1 && verdictOf(mine.some((l) => /until the hub restarts/.test(l))), mine.join(' | '));
  usageMode = 'file:' + ENV_FILE;
}

console.log('⑫ THE WRITER\'s RETURNED WORDS NEVER REACH A JOURNAL LINE RAW (主开发 r12994 / r12999): the account by its journal word, a refusal by its kind');
{
  // a key that holds an address; the writer's own malformed answer, whose why holds the RAW key (record 4083)
  const ADDR = 'someone@example.test', SEEN = /example\.test|someone[@_]/;
  const malformed = (k) => ({ ok: false, why: `refusing to write ${k}: the producer's limit set is malformed`, errors: ['limits[0].window.kind must be a known kind'] });
  const CW = path.join(ROOT, 'words-cache'); fs.mkdirSync(CW, { recursive: true });
  const s = { backend: 'antigravity', _accountId: ADDR, _spawnModel: 'gemini-4-argon-high' };
  clock.t = T + 50;
  // (1) the wall's write refused (stream-wall 233)
  const n1 = logs.length;
  const roadR = mkRoad({ door: null, cacheDir: CW, usageWrite: { ...W, writeCacheObject: (a) => malformed(a.key) } });
  ok('the wall\'s write refused: nothing written', roadR.onRecord(s, NOTICE, { modelOf: modelOf(s) }) === null);
  const l1 = logs.slice(n1);
  ok('r12999 …its line says the refusal by its KIND and the account as «an account» — the address (or its file spelling) in no journal line',
    l1.some((l) => /^\[stream-wall\] the wall was not written — an account: not written — the producer's limit set is malformed/.test(l)) && !l1.some((l) => SEEN.test(l)), JSON.stringify(l1));
  // (2) the wall's re-check read nothing — the door's write refused (stream-wall 143): the door hands its journal words beside the
  // person's error (cli-usage-door.js), and the line prints the words
  const n2 = logs.length;
  const refusedDoor = { stoppedWhy: () => null, read: async () => ({ ok: false, status: 500, code: 'write-refused', error: malformed(ADDR).why, words: W.refusalWords(malformed(ADDR), ADDR) }) };
  const roadD = mkRoad({ door: refusedDoor, cacheDir: CW });
  const w2 = roadD.onRecord({ ...s }, { ...NOTICE, ts: new Date(T + 1000).toISOString() }, { modelOf: modelOf(s) });
  const a2 = await (w2 && w2.oneShot);
  const l2 = logs.slice(n2);
  ok('r12999 the wall written, its re-check\'s write refused: the line prints the door\'s journal words, its account as its journal word — the address (or its file spelling) in no journal line',
    !!w2 && !!a2 && a2.code === 'write-refused' && l2.some((l) => /\[stream-wall\] email:…: the wall re-check read nothing \(write-refused: an account: not written — the producer's limit set is malformed/.test(l)) && !l2.some((l) => SEEN.test(l)), JSON.stringify({ wrote: !!w2, code: a2 && a2.code, l2 }));
  // (3) 主开发 r13008 (3): the re-check's read THROWS a storage error quoting the reading file's path (the key's file spelling) — the
  // «re-check failed» line prints its code, never its message (another account holding an address: its own fresh wall)
  const ADDR2 = 'other@example.test', n3 = logs.length;
  const throwingDoor = { stoppedWhy: () => null, read: async () => { throw Object.assign(new Error(`EACCES: permission denied, open '${path.join(CW, W.cacheFileName(ADDR2))}'`), { code: 'EACCES' }); } };
  const roadT = mkRoad({ door: throwingDoor, cacheDir: CW });
  const w3 = roadT.onRecord({ ...s, _accountId: ADDR2 }, { ...NOTICE, ts: new Date(T + 2000).toISOString() }, { modelOf: modelOf(s) });
  const a3 = await (w3 && w3.oneShot);
  const l3 = logs.slice(n3);
  ok('r13008 (3) the wall written, its re-check\'s read THROWING a storage error that quotes the file\'s path: the line prints its code (EACCES), the account as its journal word — the file spelling in no journal line',
    !!w3 && a3 === null && l3.some((l) => /^\[stream-wall\] email:…: the wall re-check failed: EACCES$/.test(l)) && !l3.some((l) => SEEN.test(l)), JSON.stringify({ wrote: !!w3, l3 }));
}

console.log(`\n${fail ? fail + ' FAILED (' + pass + ' passed)' : 'ALL PASS (' + pass + ')'}`);
process.exit(fail ? 1 : 0);
